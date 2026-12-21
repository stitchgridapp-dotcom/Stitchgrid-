import { Request, Response, NextFunction } from "express";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { COMPLIANCE_SLA, getPublicLegalConfig } from "../config/legal";
import { AppError, sendOk } from "../utils/http";
import { audit } from "../services/audit";
import { withdrawUserConsent, getActivePolicyVersion } from "../services/consent.service";
import { verifyRecaptchaIfConfigured } from "../services/recaptcha.service";
import { calculateGstBreakup, extractStateCodeFromGstin, isValidIndianGstin } from "../services/gst.service";

function makeRef(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString("hex").toUpperCase()}`;
}

function paramStr(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] : (value || "");
}

export async function getLegalConfig(_req: Request, res: Response) {
  const dbPolicies = await prisma.policyVersion.findMany({
    where: { isActive: true },
    orderBy: { effectiveDate: "desc" },
  }).catch(() => []);

  const base = getPublicLegalConfig();
  return sendOk(res, {
    ...base,
    activePolicyVersions: dbPolicies,
  });
}

// ---------------------------------------------------------------------------
// 1. User Consent Management (DPDP Act, 2023)
// ---------------------------------------------------------------------------

export async function getMyConsents(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.auth!.userId;
    const [consents, withdrawals, ageEligibility] = await Promise.all([
      prisma.consentRecord.findMany({
        where: { userId },
        orderBy: { grantedAt: "desc" },
        take: 100,
      }),
      prisma.consentWithdrawal.findMany({
        where: { userId },
        orderBy: { withdrawnAt: "desc" },
        take: 50,
      }),
      prisma.ageEligibilityRecord.findUnique({ where: { userId } }),
    ]);

    return sendOk(res, { consents, withdrawals, ageEligibility });
  } catch (e) {
    next(e);
  }
}

export async function withdrawMyConsent(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      purpose: z.enum(["MARKETING_COMMUNICATIONS", "PROMOTIONAL_NOTIFICATIONS"]),
      reason: z.string().trim().max(500).optional(),
    }).parse(req.body);

    const updated = await withdrawUserConsent({
      userId: req.auth!.userId,
      purpose: input.purpose,
      reason: input.reason,
      source: "USER_PRIVACY_CENTER",
      req,
    });

    await audit("CONSENT_WITHDRAWN", "ConsentRecord", updated?.id, req.auth!.userId, req.auth?.organizationId, {
      purpose: input.purpose,
    }, req);

    return sendOk(res, {
      withdrawn: Boolean(updated),
      purpose: input.purpose,
      message: updated
        ? "Your consent has been withdrawn and recorded."
        : "No active consent was found for this purpose.",
    });
  } catch (e) {
    next(e);
  }
}

export async function grantOptionalConsent(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      purpose: z.enum(["MARKETING_COMMUNICATIONS", "PROMOTIONAL_NOTIFICATIONS"]),
    }).parse(req.body);

    const ipAddress = (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() || req.ip;
    const record = await prisma.consentRecord.create({
      data: {
        userId: req.auth!.userId,
        organizationId: req.auth?.organizationId,
        policyKey: "privacy-policy",
        policyVersion: getActivePolicyVersion("privacy-policy"),
        purpose: input.purpose,
        lawfulBasis: "CONSENT",
        source: "USER_PRIVACY_CENTER",
        granted: true,
        ipAddress,
        userAgent: (req.get("user-agent") || "").slice(0, 500) || undefined,
      },
    });

    await audit("CONSENT_GRANTED", "ConsentRecord", record.id, req.auth!.userId, req.auth?.organizationId, {
      purpose: input.purpose,
    }, req);

    return sendOk(res, { record, message: "Consent preference updated." }, 201);
  } catch (e) {
    next(e);
  }
}

// ---------------------------------------------------------------------------
// 2. User Privacy Requests (DPDP Act, 2023)
// ---------------------------------------------------------------------------

export async function listMyPrivacyRequests(req: Request, res: Response, next: NextFunction) {
  try {
    const requests = await prisma.privacyRequest.findMany({
      where: { userId: req.auth!.userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return sendOk(res, { requests });
  } catch (e) {
    next(e);
  }
}

export async function createPrivacyRequest(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      requestType: z.enum(["ACCESS", "CORRECTION", "ERASURE", "WITHDRAWAL", "GRIEVANCE"]),
      details: z.string().trim().min(5).max(2000).optional(),
    }).parse(req.body);

    const userId = req.auth!.userId;
    const dueAt = new Date(Date.now() + COMPLIANCE_SLA.PRIVACY_REQUEST_DAYS * 86400000);
    const referenceNumber = makeRef("DPDP");

    // Check statutory retention obligations for ERASURE requests (GST/Income Tax/Payment/Audit records)
    let retentionHoldReason: string | undefined;
    if (input.requestType === "ERASURE") {
      const [orderCount, paymentCount] = await Promise.all([
        prisma.purchaseOrder.count({
          where: {
            OR: [
              { buyer: { members: { some: { userId } } } },
              { supplier: { members: { some: { userId } } } },
            ],
          },
        }),
        prisma.paymentTransaction.count({
          where: {
            purchaseOrder: {
              OR: [
                { buyer: { members: { some: { userId } } } },
                { supplier: { members: { some: { userId } } } },
              ],
            },
          },
        }),
      ]);
      if (orderCount > 0 || paymentCount > 0) {
        retentionHoldReason =
          "Certain transaction, GST/tax invoice, payment, and security audit records must be retained under applicable Indian tax, accounting, and CERT-In laws even if account profile data is anonymized.";
      }
    }

    const requestRecord = await prisma.privacyRequest.create({
      data: {
        referenceNumber,
        userId,
        organizationId: req.auth?.organizationId,
        requestType: input.requestType,
        status: input.requestType === "ACCESS" ? "COMPLETED" : "SUBMITTED",
        details: input.details,
        retentionHoldReason,
        resolvedAt: input.requestType === "ACCESS" ? new Date() : undefined,
        resolutionNote:
          input.requestType === "ACCESS"
            ? "Personal data summary generated and provided immediately."
            : undefined,
        dueAt,
      },
    });

    await audit("PRIVACY_REQUEST_CREATED", "PrivacyRequest", requestRecord.id, userId, req.auth?.organizationId, {
      requestType: input.requestType,
      referenceNumber,
    }, req);

    // If ACCESS request, also return portable data summary
    let dataExport: Record<string, unknown> | undefined;
    if (input.requestType === "ACCESS") {
      const [user, memberships, consents, grievances] = await Promise.all([
        prisma.user.findUnique({
          where: { id: userId },
          select: { id: true, fullName: true, email: true, phone: true, emailVerified: true, phoneVerified: true, createdAt: true },
        }),
        prisma.organizationMember.findMany({
          where: { userId },
          include: { organization: { select: { id: true, name: true, legalName: true, taxId: true, city: true, country: true } } },
        }),
        prisma.consentRecord.findMany({ where: { userId }, orderBy: { grantedAt: "desc" }, take: 50 }),
        prisma.grievanceTicket.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50 }),
      ]);
      dataExport = { user, memberships, consents, grievances, exportedAt: new Date().toISOString() };
    }

    return sendOk(res, { request: requestRecord, dataExport }, 201);
  } catch (e) {
    next(e);
  }
}

// ---------------------------------------------------------------------------
// 3. Consumer Protection Grievance Redressal (CPA 2019 / E-Commerce Rules 2020)
// ---------------------------------------------------------------------------

export async function listMyGrievances(req: Request, res: Response, next: NextFunction) {
  try {
    const grievances = await prisma.grievanceTicket.findMany({
      where: { userId: req.auth!.userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return sendOk(res, { grievances });
  } catch (e) {
    next(e);
  }
}

export async function createGrievance(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      category: z.string().trim().min(2).max(80),
      subject: z.string().trim().min(3).max(200),
      description: z.string().trim().min(10).max(4000),
      purchaseOrderId: z.string().optional(),
      nchReferenceId: z.string().trim().max(80).optional(),
      recaptchaToken: z.string().optional(),
    }).parse(req.body);

    await verifyRecaptchaIfConfigured(input.recaptchaToken, req.ip);

    const now = Date.now();
    const acknowledgementDueAt = new Date(now + COMPLIANCE_SLA.GRIEVANCE_ACK_HOURS * 3600000);
    const resolutionDueAt = new Date(now + COMPLIANCE_SLA.GRIEVANCE_RESOLUTION_DAYS * 86400000);
    const referenceNumber = makeRef("GRV");

    const ticket = await prisma.grievanceTicket.create({
      data: {
        referenceNumber,
        userId: req.auth!.userId,
        organizationId: req.auth?.organizationId,
        purchaseOrderId: input.purchaseOrderId || undefined,
        category: input.category,
        subject: input.subject,
        description: input.description,
        nchReferenceId: input.nchReferenceId || undefined,
        status: "ACKNOWLEDGED",
        acknowledgedAt: new Date(),
        acknowledgementDueAt,
        resolutionDueAt,
      },
    });

    await audit("GRIEVANCE_CREATED", "GrievanceTicket", ticket.id, req.auth!.userId, req.auth?.organizationId, {
      referenceNumber,
      category: input.category,
    }, req);

    return sendOk(res, {
      ticket,
      message: `Grievance registered and acknowledged. Reference: ${referenceNumber}. Statutory resolution target: 30 days.`,
    }, 201);
  } catch (e) {
    next(e);
  }
}

// ---------------------------------------------------------------------------
// 4. Intellectual Property / Copyright / Counterfeit Reporting (IT Rules 2021)
// ---------------------------------------------------------------------------

export async function createCopyrightReport(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      reporterName: z.string().trim().min(2).max(160),
      reporterEmail: z.string().trim().email().max(160),
      reportType: z.enum(["COPYRIGHT", "TRADEMARK", "COUNTERFEIT"]),
      targetType: z.enum(["CATALOG_ITEM", "SUPPLIER_REEL", "TRENDY_COLLECTION", "ORGANIZATION"]),
      targetId: z.string().trim().min(2).max(80),
      workDescription: z.string().trim().min(10).max(4000),
      ownershipProofUrl: z.string().trim().max(2000).optional(),
      recaptchaToken: z.string().optional(),
    }).parse(req.body);

    await verifyRecaptchaIfConfigured(input.recaptchaToken, req.ip);

    let targetOrganizationId: string | undefined;
    let evidenceSnapshot: Record<string, unknown> | undefined;

    if (input.targetType === "CATALOG_ITEM") {
      const item = await prisma.catalogItem.findUnique({
        where: { id: input.targetId },
        include: { supplierProfile: { select: { organizationId: true } } },
      });
      if (item) {
        targetOrganizationId = item.supplierProfile.organizationId;
        evidenceSnapshot = { name: item.name, description: item.description, imageUrl: item.imageUrl };
      }
    } else if (input.targetType === "SUPPLIER_REEL") {
      const reel = await prisma.supplierReel.findUnique({ where: { id: input.targetId } });
      if (reel) {
        targetOrganizationId = reel.organizationId;
        evidenceSnapshot = { title: reel.title, videoUrl: reel.videoUrl };
      }
    } else if (input.targetType === "TRENDY_COLLECTION") {
      const col = await prisma.trendyCollection.findUnique({ where: { id: input.targetId } });
      if (col) {
        targetOrganizationId = col.organizationId;
        evidenceSnapshot = { name: col.name, imageUrl: col.imageUrl };
      }
    } else if (input.targetType === "ORGANIZATION") {
      targetOrganizationId = input.targetId;
    }

    const report = await prisma.copyrightReport.create({
      data: {
        referenceNumber: makeRef("IPR"),
        reporterUserId: req.auth?.userId,
        reporterName: input.reporterName,
        reporterEmail: input.reporterEmail.toLowerCase(),
        reportType: input.reportType,
        targetType: input.targetType,
        targetId: input.targetId,
        targetOrganizationId,
        workDescription: input.workDescription,
        ownershipProofUrl: input.ownershipProofUrl,
        evidenceSnapshot: evidenceSnapshot as any,
      },
    });

    await audit("COPYRIGHT_REPORT_SUBMITTED", "CopyrightReport", report.id, req.auth?.userId, targetOrganizationId, {
      referenceNumber: report.referenceNumber,
      reportType: input.reportType,
      targetType: input.targetType,
      targetId: input.targetId,
    }, req);

    return sendOk(res, { report }, 201);
  } catch (e) {
    next(e);
  }
}

export async function listMyCopyrightReports(req: Request, res: Response, next: NextFunction) {
  try {
    const reports = await prisma.copyrightReport.findMany({
      where: { reporterUserId: req.auth!.userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return sendOk(res, { reports });
  } catch (e) {
    next(e);
  }
}

// ---------------------------------------------------------------------------
// 5. Return & RMA Requests (Consumer Protection E-Commerce Rules)
// ---------------------------------------------------------------------------

export async function listMyReturns(req: Request, res: Response, next: NextFunction) {
  try {
    const orgId = req.auth?.organizationId;
    if (!orgId) return sendOk(res, { returns: [] });
    const returns = await prisma.returnRequest.findMany({
      where: { OR: [{ buyerOrgId: orgId }, { supplierOrgId: orgId }] },
      include: { purchaseOrder: { select: { poNumber: true, status: true, totalAmount: true, currency: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return sendOk(res, { returns });
  } catch (e) {
    next(e);
  }
}

export async function createReturnRequest(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      purchaseOrderId: z.string(),
      reason: z.string().trim().min(3).max(120),
      description: z.string().trim().min(10).max(3000),
      evidenceUrls: z.array(z.string().max(2000)).max(8).optional(),
    }).parse(req.body);

    const order = await prisma.purchaseOrder.findUnique({ where: { id: input.purchaseOrderId } });
    if (!order) throw new AppError(404, "Purchase order not found");
    if (order.buyerOrgId !== req.auth?.organizationId) {
      throw new AppError(403, "Only the buyer organization can request a return for this order");
    }
    if (!["DELIVERED", "COMPLETED"].includes(order.status)) {
      throw new AppError(400, "Return requests can only be submitted after delivery.");
    }

    const ret = await prisma.returnRequest.create({
      data: {
        referenceNumber: makeRef("RET"),
        purchaseOrderId: order.id,
        buyerOrgId: order.buyerOrgId,
        supplierOrgId: order.supplierOrgId,
        reason: input.reason,
        description: input.description,
        evidenceUrls: input.evidenceUrls || [],
      },
    });

    await audit("RETURN_REQUEST_CREATED", "ReturnRequest", ret.id, req.auth!.userId, order.buyerOrgId, {
      purchaseOrderId: order.id,
      referenceNumber: ret.referenceNumber,
    }, req);

    return sendOk(res, { returnRequest: ret }, 201);
  } catch (e) {
    next(e);
  }
}

export async function supplierReviewReturnRequest(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      status: z.enum(["APPROVED", "REJECTED", "PICKUP_SCHEDULED", "RECEIVED", "REFUNDED"]),
      supplierNote: z.string().trim().max(1000).optional(),
    }).parse(req.body);

    const ret = await prisma.returnRequest.findUnique({ where: { id: paramStr(req.params.id) } });
    if (!ret) throw new AppError(404, "Return request not found");
    if (ret.supplierOrgId !== req.auth?.organizationId && req.auth?.role !== "ADMIN") {
      throw new AppError(403, "Only the supplier organization or an admin can review this return");
    }

    const updated = await prisma.returnRequest.update({
      where: { id: ret.id },
      data: {
        status: input.status,
        supplierNote: input.supplierNote,
        resolvedAt: ["REJECTED", "REFUNDED"].includes(input.status) ? new Date() : undefined,
      },
    });

    await audit("RETURN_REQUEST_UPDATED", "ReturnRequest", ret.id, req.auth!.userId, req.auth?.organizationId, {
      status: input.status,
    }, req);

    return sendOk(res, { returnRequest: updated });
  } catch (e) {
    next(e);
  }
}

// ---------------------------------------------------------------------------
// 6. GST Tax Breakup & Invoice Generation
// ---------------------------------------------------------------------------

export async function getOrderTaxInvoice(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await prisma.purchaseOrder.findUnique({
      where: { id: paramStr(req.params.orderId) },
      include: {
        buyer: true,
        supplier: true,
        items: true,
        taxInvoices: { orderBy: { issuedAt: "desc" }, take: 1 },
      },
    });
    if (!order) throw new AppError(404, "Purchase order not found");

    const isParticipant =
      req.auth?.role === "ADMIN" ||
      order.buyerOrgId === req.auth?.organizationId ||
      order.supplierOrgId === req.auth?.organizationId;
    if (!isParticipant) throw new AppError(403, "Access denied to this order's tax invoice");

    if (order.taxInvoices.length > 0) {
      return sendOk(res, { invoice: order.taxInvoices[0] });
    }

    const sellerStateCode = order.supplier.stateCode || extractStateCodeFromGstin(order.supplier.taxId);
    const buyerStateCode = order.buyer.stateCode || extractStateCodeFromGstin(order.buyer.taxId);
    const gstRate = Number(req.query.gstRate || 5); // Default 5% textile/apparel GST rate unless overridden
    const breakup = calculateGstBreakup({
      taxableAmount: Number(order.totalAmount),
      gstRate: Number.isFinite(gstRate) ? gstRate : 5,
      sellerStateCode,
      buyerStateCode,
      isMarketplaceCollectedPayment: false,
    });

    const invoice = await prisma.taxInvoice.create({
      data: {
        invoiceNumber: makeRef("INV"),
        purchaseOrderId: order.id,
        sellerOrgId: order.supplierOrgId,
        buyerOrgId: order.buyerOrgId,
        sellerGstin: order.supplier.taxId,
        buyerGstin: order.buyer.taxId,
        taxableAmount: breakup.taxableAmount,
        cgstRate: breakup.cgstRate,
        cgstAmount: breakup.cgstAmount,
        sgstRate: breakup.sgstRate,
        sgstAmount: breakup.sgstAmount,
        igstRate: breakup.igstRate,
        igstAmount: breakup.igstAmount,
        tcsRate: breakup.tcsRate,
        tcsAmount: breakup.tcsAmount,
        commissionAmount: breakup.commissionAmount,
        commissionGstAmount: breakup.commissionGstAmount,
        totalInvoiceAmount: breakup.totalInvoiceAmount,
        currency: order.currency,
        placeOfSupply: order.deliveryState || order.buyer.city || "India",
      },
    });

    return sendOk(res, { invoice });
  } catch (e) {
    next(e);
  }
}

// ---------------------------------------------------------------------------
// 7. Admin Compliance Dashboard Endpoints
// ---------------------------------------------------------------------------

export async function adminListPolicies(_req: Request, res: Response, next: NextFunction) {
  try {
    const policies = await prisma.policyVersion.findMany({ orderBy: [{ policyKey: "asc" }, { createdAt: "desc" }] });
    return sendOk(res, { policies, defaults: getPublicLegalConfig().policies });
  } catch (e) {
    next(e);
  }
}

export async function adminUpsertPolicyVersion(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      policyKey: z.string().trim().min(2).max(80),
      version: z.string().trim().min(1).max(32),
      title: z.string().trim().min(2).max(160),
      effectiveDate: z.string(),
      summary: z.string().max(2000).optional(),
      isActive: z.boolean().default(true),
    }).parse(req.body);

    const policy = await prisma.policyVersion.upsert({
      where: { policyKey_version: { policyKey: input.policyKey, version: input.version } },
      create: {
        policyKey: input.policyKey,
        version: input.version,
        title: input.title,
        effectiveDate: new Date(input.effectiveDate),
        summary: input.summary,
        isActive: input.isActive,
        publishedByUserId: req.auth!.userId,
      },
      update: {
        title: input.title,
        effectiveDate: new Date(input.effectiveDate),
        summary: input.summary,
        isActive: input.isActive,
      },
    });

    await audit("POLICY_VERSION_UPSERTED", "PolicyVersion", policy.id, req.auth!.userId, req.auth?.organizationId, {
      policyKey: input.policyKey,
      version: input.version,
    }, req);

    return sendOk(res, { policy }, 201);
  } catch (e) {
    next(e);
  }
}

export async function adminListConsents(req: Request, res: Response, next: NextFunction) {
  try {
    const limit = Math.min(Number(req.query.limit || 100), 250);
    const [consents, ageRecords] = await Promise.all([
      prisma.consentRecord.findMany({
        orderBy: { grantedAt: "desc" },
        take: limit,
        include: { user: { select: { id: true, fullName: true, email: true } } },
      }),
      prisma.ageEligibilityRecord.findMany({
        orderBy: { createdAt: "desc" },
        take: limit,
        include: { user: { select: { id: true, fullName: true, email: true } } },
      }),
    ]);
    return sendOk(res, { consents, ageRecords });
  } catch (e) {
    next(e);
  }
}

export async function adminListPrivacyRequests(_req: Request, res: Response, next: NextFunction) {
  try {
    const requests = await prisma.privacyRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { user: { select: { id: true, fullName: true, email: true } } },
    });
    return sendOk(res, { requests });
  } catch (e) {
    next(e);
  }
}

export async function adminUpdatePrivacyRequest(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      status: z.enum(["SUBMITTED", "UNDER_REVIEW", "ACTION_REQUIRED", "COMPLETED", "PARTIALLY_COMPLETED", "REJECTED"]),
      resolutionNote: z.string().trim().max(2000).optional(),
      retentionHoldReason: z.string().trim().max(2000).optional(),
    }).parse(req.body);

    const updated = await prisma.privacyRequest.update({
      where: { id: paramStr(req.params.id) },
      data: {
        status: input.status,
        resolutionNote: input.resolutionNote,
        retentionHoldReason: input.retentionHoldReason,
        handledByUserId: req.auth!.userId,
        resolvedAt: ["COMPLETED", "PARTIALLY_COMPLETED", "REJECTED"].includes(input.status) ? new Date() : undefined,
      },
    });

    await audit("ADMIN_PRIVACY_REQUEST_UPDATED", "PrivacyRequest", updated.id, req.auth!.userId, req.auth?.organizationId, {
      status: input.status,
    }, req);

    return sendOk(res, { request: updated });
  } catch (e) {
    next(e);
  }
}

export async function adminListGrievances(_req: Request, res: Response, next: NextFunction) {
  try {
    const grievances = await prisma.grievanceTicket.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: { user: { select: { id: true, fullName: true, email: true } } },
    });
    return sendOk(res, { grievances });
  } catch (e) {
    next(e);
  }
}

export async function adminUpdateGrievance(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      status: z.enum(["OPEN", "ACKNOWLEDGED", "IN_PROGRESS", "ESCALATED", "RESOLVED", "CLOSED"]),
      resolutionNote: z.string().trim().max(2000).optional(),
      nchReferenceId: z.string().trim().max(80).optional(),
    }).parse(req.body);

    const updated = await prisma.grievanceTicket.update({
      where: { id: paramStr(req.params.id) },
      data: {
        status: input.status,
        resolutionNote: input.resolutionNote,
        nchReferenceId: input.nchReferenceId,
        assignedAdminId: req.auth!.userId,
        acknowledgedAt: input.status === "ACKNOWLEDGED" ? new Date() : undefined,
        resolvedAt: ["RESOLVED", "CLOSED"].includes(input.status) ? new Date() : undefined,
      },
    });

    await audit("ADMIN_GRIEVANCE_UPDATED", "GrievanceTicket", updated.id, req.auth!.userId, req.auth?.organizationId, {
      status: input.status,
    }, req);

    return sendOk(res, { grievance: updated });
  } catch (e) {
    next(e);
  }
}

export async function adminListCopyrightReports(_req: Request, res: Response, next: NextFunction) {
  try {
    const reports = await prisma.copyrightReport.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
    return sendOk(res, { reports });
  } catch (e) {
    next(e);
  }
}

export async function adminReviewCopyrightReport(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      status: z.enum(["UNDER_REVIEW", "CONTENT_REMOVED", "REJECTED", "COUNTER_NOTICE"]),
      issueStrike: z.boolean().default(false),
      resolutionNote: z.string().trim().max(2000).optional(),
    }).parse(req.body);

    const report = await prisma.copyrightReport.findUnique({ where: { id: paramStr(req.params.id) } });
    if (!report) throw new AppError(404, "Copyright report not found");

    const updated = await prisma.$transaction(async (tx) => {
      if (input.status === "CONTENT_REMOVED") {
        if (report.targetType === "CATALOG_ITEM") {
          await tx.catalogItem.updateMany({
            where: { id: report.targetId },
            data: { isActive: false, moderationStatus: "REJECTED", moderationNote: "Removed under IP/Copyright takedown." },
          });
        } else if (report.targetType === "SUPPLIER_REEL") {
          await tx.supplierReel.updateMany({
            where: { id: report.targetId },
            data: { isActive: false, status: "HIDDEN", moderationNote: "Removed under IP/Copyright takedown." },
          });
        } else if (report.targetType === "TRENDY_COLLECTION") {
          await tx.trendyCollection.updateMany({
            where: { id: report.targetId },
            data: { isActive: false, status: "HIDDEN", moderationNote: "Removed under IP/Copyright takedown." },
          });
        }
      }

      if (input.issueStrike && report.targetOrganizationId && !report.strikeIssued) {
        await tx.organization.update({
          where: { id: report.targetOrganizationId },
          data: { copyrightStrikeCount: { increment: 1 } },
        });
      }

      return tx.copyrightReport.update({
        where: { id: report.id },
        data: {
          status: input.status,
          strikeIssued: report.strikeIssued || input.issueStrike,
          resolutionNote: input.resolutionNote,
          reviewedByUserId: req.auth!.userId,
          reviewedAt: new Date(),
        },
      });
    });

    await audit("ADMIN_COPYRIGHT_REPORT_REVIEWED", "CopyrightReport", report.id, req.auth!.userId, report.targetOrganizationId || undefined, {
      status: input.status,
      issueStrike: input.issueStrike,
    }, req);

    return sendOk(res, { report: updated });
  } catch (e) {
    next(e);
  }
}

export async function adminListSecurityIncidents(_req: Request, res: Response, next: NextFunction) {
  try {
    const incidents = await prisma.securityIncident.findMany({ orderBy: { detectedAt: "desc" }, take: 200 });
    return sendOk(res, { incidents });
  } catch (e) {
    next(e);
  }
}

export async function adminCreateSecurityIncident(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      title: z.string().trim().min(3).max(200),
      severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
      category: z.string().trim().min(2).max(80),
      description: z.string().trim().min(10).max(4000),
      affectedSystems: z.string().trim().max(1000).optional(),
    }).parse(req.body);

    const detectedAt = new Date();
    const certInDueAt = new Date(detectedAt.getTime() + COMPLIANCE_SLA.CERTIN_INCIDENT_HOURS * 3600000);

    const incident = await prisma.securityIncident.create({
      data: {
        referenceNumber: makeRef("INC"),
        title: input.title,
        severity: input.severity,
        category: input.category,
        description: input.description,
        affectedSystems: input.affectedSystems,
        detectedAt,
        certInDueAt,
        reportedByUserId: req.auth!.userId,
      },
    });

    await audit("SECURITY_INCIDENT_LOGGED", "SecurityIncident", incident.id, req.auth!.userId, req.auth?.organizationId, {
      severity: input.severity,
      referenceNumber: incident.referenceNumber,
    }, req);

    return sendOk(res, { incident }, 201);
  } catch (e) {
    next(e);
  }
}

export async function adminUpdateSecurityIncident(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      status: z.enum(["DETECTED", "CONTAINED", "REPORTED", "RESOLVED", "CLOSED"]),
      certInReference: z.string().trim().max(120).optional(),
      containmentNotes: z.string().trim().max(3000).optional(),
    }).parse(req.body);

    const incident = await prisma.securityIncident.update({
      where: { id: paramStr(req.params.id) },
      data: {
        status: input.status,
        certInReference: input.certInReference,
        containmentNotes: input.containmentNotes,
        reportedToCertInAt: input.status === "REPORTED" ? new Date() : undefined,
      },
    });

    await audit("SECURITY_INCIDENT_UPDATED", "SecurityIncident", incident.id, req.auth!.userId, req.auth?.organizationId, {
      status: input.status,
    }, req);

    return sendOk(res, { incident });
  } catch (e) {
    next(e);
  }
}

export async function adminListDarkPatternAudits(_req: Request, res: Response, next: NextFunction) {
  try {
    const audits = await prisma.darkPatternAudit.findMany({ orderBy: { auditYear: "desc" }, take: 20 });
    return sendOk(res, { audits });
  } catch (e) {
    next(e);
  }
}

export async function adminCreateDarkPatternAudit(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      auditYear: z.coerce.number().int().min(2024).max(2100),
      auditorName: z.string().trim().min(2).max(160),
      status: z.enum(["DRAFT", "COMPLETED", "CERTIFIED"]).default("COMPLETED"),
      checklistResults: z.record(z.any()),
      findings: z.string().max(4000).optional(),
      remediationNotes: z.string().max(4000).optional(),
    }).parse(req.body);

    const record = await prisma.darkPatternAudit.create({
      data: {
        auditYear: input.auditYear,
        auditorName: input.auditorName,
        status: input.status,
        checklistResults: input.checklistResults as any,
        findings: input.findings,
        remediationNotes: input.remediationNotes,
        certifiedAt: input.status === "CERTIFIED" ? new Date() : undefined,
        createdByUserId: req.auth!.userId,
      },
    });

    await audit("DARK_PATTERN_AUDIT_CREATED", "DarkPatternAudit", record.id, req.auth!.userId, req.auth?.organizationId, {
      auditYear: input.auditYear,
      status: input.status,
    }, req);

    return sendOk(res, { audit: record }, 201);
  } catch (e) {
    next(e);
  }
}

export async function adminVerifyOrganizationGst(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      status: z.enum(["APPROVED", "REJECTED"]),
      taxId: z.string().trim().max(30).optional(),
    }).parse(req.body);

    const org = await prisma.organization.findUnique({ where: { id: paramStr(req.params.organizationId) } });
    if (!org) throw new AppError(404, "Organization not found");

    const gstinToCheck = (input.taxId || org.taxId || "").trim().toUpperCase();
    if (input.status === "APPROVED" && !isValidIndianGstin(gstinToCheck)) {
      throw new AppError(400, "Invalid Indian GSTIN format (expected 15-character GSTIN).", "INVALID_GSTIN");
    }

    const updated = await prisma.organization.update({
      where: { id: org.id },
      data: {
        taxId: gstinToCheck || org.taxId,
        stateCode: extractStateCodeFromGstin(gstinToCheck) || org.stateCode,
        gstVerificationStatus: input.status,
        gstVerifiedAt: input.status === "APPROVED" ? new Date() : null,
      },
    });

    await audit("ADMIN_GST_VERIFICATION", "Organization", org.id, req.auth!.userId, org.id, {
      status: input.status,
    }, req);

    return sendOk(res, { organization: updated });
  } catch (e) {
    next(e);
  }
}
