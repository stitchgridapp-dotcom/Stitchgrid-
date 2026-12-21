import { api } from "./api";

export const complianceService = {
  getLegalConfig: () => api.get("/compliance/legal-config"),

  // Consents
  getMyConsents: () => api.get("/compliance/consents"),
  withdrawConsent: (purpose: "MARKETING_COMMUNICATIONS" | "PROMOTIONAL_NOTIFICATIONS", reason?: string) =>
    api.post("/compliance/consents/withdraw", { purpose, reason }),
  grantOptionalConsent: (purpose: "MARKETING_COMMUNICATIONS" | "PROMOTIONAL_NOTIFICATIONS") =>
    api.post("/compliance/consents/grant", { purpose }),

  // DPDP Privacy Requests
  listMyPrivacyRequests: () => api.get("/compliance/privacy-requests"),
  createPrivacyRequest: (requestType: "ACCESS" | "CORRECTION" | "ERASURE" | "WITHDRAWAL" | "GRIEVANCE", details?: string) =>
    api.post("/compliance/privacy-requests", { requestType, details }),

  // Grievances (CPA 2019 / E-Commerce Rules)
  listMyGrievances: () => api.get("/compliance/grievances"),
  createGrievance: (payload: {
    category: string;
    subject: string;
    description: string;
    purchaseOrderId?: string;
    nchReferenceId?: string;
  }) => api.post("/compliance/grievances", payload),

  // Copyright / IP Reports
  createCopyrightReport: (payload: {
    reporterName: string;
    reporterEmail: string;
    reportType: "COPYRIGHT" | "TRADEMARK" | "COUNTERFEIT";
    targetType: "CATALOG_ITEM" | "SUPPLIER_REEL" | "TRENDY_COLLECTION" | "ORGANIZATION";
    targetId: string;
    workDescription: string;
    ownershipProofUrl?: string;
  }) => api.post("/compliance/copyright-reports", payload),

  // Returns
  listMyReturns: () => api.get("/compliance/returns"),
  createReturnRequest: (payload: { purchaseOrderId: string; reason: string; description: string }) =>
    api.post("/compliance/returns", payload),

  // Tax Invoice
  getOrderTaxInvoice: (orderId: string) => api.get(`/compliance/orders/${orderId}/tax-invoice`),

  // Admin Compliance
  adminListPolicies: () => api.get("/compliance/admin/policies"),
  adminUpsertPolicy: (payload: {
    policyKey: string;
    version: string;
    title: string;
    effectiveDate: string;
    summary?: string;
    isActive?: boolean;
  }) => api.post("/compliance/admin/policies", payload),
  adminListConsents: () => api.get("/compliance/admin/consents"),
  adminListPrivacyRequests: () => api.get("/compliance/admin/privacy-requests"),
  adminUpdatePrivacyRequest: (id: string, payload: { status: string; resolutionNote?: string; retentionHoldReason?: string }) =>
    api.patch(`/compliance/admin/privacy-requests/${id}`, payload),
  adminListGrievances: () => api.get("/compliance/admin/grievances"),
  adminUpdateGrievance: (id: string, payload: { status: string; resolutionNote?: string; nchReferenceId?: string }) =>
    api.patch(`/compliance/admin/grievances/${id}`, payload),
  adminListCopyrightReports: () => api.get("/compliance/admin/copyright-reports"),
  adminReviewCopyrightReport: (id: string, payload: { status: string; issueStrike: boolean; resolutionNote?: string }) =>
    api.patch(`/compliance/admin/copyright-reports/${id}`, payload),
  adminListSecurityIncidents: () => api.get("/compliance/admin/security-incidents"),
  adminCreateSecurityIncident: (payload: {
    title: string;
    severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    category: string;
    description: string;
    affectedSystems?: string;
  }) => api.post("/compliance/admin/security-incidents", payload),
  adminUpdateSecurityIncident: (id: string, payload: { status: string; certInReference?: string; containmentNotes?: string }) =>
    api.patch(`/compliance/admin/security-incidents/${id}`, payload),
  adminListDarkPatternAudits: () => api.get("/compliance/admin/dark-pattern-audits"),
  adminCreateDarkPatternAudit: (payload: {
    auditYear: number;
    auditorName: string;
    status: "DRAFT" | "COMPLETED" | "CERTIFIED";
    checklistResults: Record<string, boolean>;
    findings?: string;
    remediationNotes?: string;
  }) => api.post("/compliance/admin/dark-pattern-audits", payload),
  adminVerifyOrganizationGst: (organizationId: string, payload: { status: "APPROVED" | "REJECTED"; taxId?: string }) =>
    api.patch(`/compliance/admin/organizations/${organizationId}/gst`, payload),
};
