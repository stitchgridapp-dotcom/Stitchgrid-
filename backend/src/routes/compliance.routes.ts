import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authenticate, optionalAuthenticate, requireRole } from "../middleware/auth";
import {
  getLegalConfig,
  getMyConsents,
  withdrawMyConsent,
  grantOptionalConsent,
  listMyPrivacyRequests,
  createPrivacyRequest,
  listMyGrievances,
  createGrievance,
  createCopyrightReport,
  listMyCopyrightReports,
  listMyReturns,
  createReturnRequest,
  supplierReviewReturnRequest,
  getOrderTaxInvoice,
  adminListPolicies,
  adminUpsertPolicyVersion,
  adminListConsents,
  adminListPrivacyRequests,
  adminUpdatePrivacyRequest,
  adminListGrievances,
  adminUpdateGrievance,
  adminListCopyrightReports,
  adminReviewCopyrightReport,
  adminListSecurityIncidents,
  adminCreateSecurityIncident,
  adminUpdateSecurityIncident,
  adminListDarkPatternAudits,
  adminCreateDarkPatternAudit,
  adminVerifyOrganizationGst,
} from "../controllers/compliance.controller";

const router = Router();

const publicReportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: (req) => req.method === "OPTIONS" || process.env.NODE_ENV === "test",
});

// Public compliance & legal configuration
router.get("/legal-config", getLegalConfig);
router.post("/copyright-reports", publicReportLimiter, optionalAuthenticate, createCopyrightReport);

// Authenticated user compliance routes
router.get("/consents", authenticate, getMyConsents);
router.post("/consents/withdraw", authenticate, withdrawMyConsent);
router.post("/consents/grant", authenticate, grantOptionalConsent);
router.get("/privacy-requests", authenticate, listMyPrivacyRequests);
router.post("/privacy-requests", authenticate, createPrivacyRequest);
router.get("/grievances", authenticate, listMyGrievances);
router.post("/grievances", authenticate, createGrievance);
router.get("/copyright-reports/mine", authenticate, listMyCopyrightReports);
router.get("/returns", authenticate, listMyReturns);
router.post("/returns", authenticate, createReturnRequest);
router.patch("/returns/:id/supplier-review", authenticate, supplierReviewReturnRequest);
router.get("/orders/:orderId/tax-invoice", authenticate, getOrderTaxInvoice);

// Admin compliance dashboard routes
router.get("/admin/policies", authenticate, requireRole("ADMIN"), adminListPolicies);
router.post("/admin/policies", authenticate, requireRole("ADMIN"), adminUpsertPolicyVersion);
router.get("/admin/consents", authenticate, requireRole("ADMIN"), adminListConsents);
router.get("/admin/privacy-requests", authenticate, requireRole("ADMIN"), adminListPrivacyRequests);
router.patch("/admin/privacy-requests/:id", authenticate, requireRole("ADMIN"), adminUpdatePrivacyRequest);
router.get("/admin/grievances", authenticate, requireRole("ADMIN"), adminListGrievances);
router.patch("/admin/grievances/:id", authenticate, requireRole("ADMIN"), adminUpdateGrievance);
router.get("/admin/copyright-reports", authenticate, requireRole("ADMIN"), adminListCopyrightReports);
router.patch("/admin/copyright-reports/:id", authenticate, requireRole("ADMIN"), adminReviewCopyrightReport);
router.get("/admin/security-incidents", authenticate, requireRole("ADMIN"), adminListSecurityIncidents);
router.post("/admin/security-incidents", authenticate, requireRole("ADMIN"), adminCreateSecurityIncident);
router.patch("/admin/security-incidents/:id", authenticate, requireRole("ADMIN"), adminUpdateSecurityIncident);
router.get("/admin/dark-pattern-audits", authenticate, requireRole("ADMIN"), adminListDarkPatternAudits);
router.post("/admin/dark-pattern-audits", authenticate, requireRole("ADMIN"), adminCreateDarkPatternAudit);
router.patch("/admin/organizations/:organizationId/gst", authenticate, requireRole("ADMIN"), adminVerifyOrganizationGst);

export default router;
