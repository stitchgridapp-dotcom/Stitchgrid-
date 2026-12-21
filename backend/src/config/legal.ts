import { env } from "./env";

export const LEGAL_POLICIES = [
  { key: "privacy-policy", title: "Privacy Policy", version: "2.0.0", effectiveDate: "2026-12-21", path: "/privacy-policy" },
  { key: "terms-and-conditions", title: "Terms & Conditions", version: "2.0.0", effectiveDate: "2026-12-21", path: "/legal/terms-and-conditions" },
  { key: "terms-of-service", title: "Terms of Service", version: "2.0.0", effectiveDate: "2026-12-21", path: "/legal/terms-of-service" },
  { key: "buyer-agreement", title: "Buyer Agreement", version: "2.0.0", effectiveDate: "2026-12-21", path: "/legal/buyer-agreement" },
  { key: "supplier-agreement", title: "Supplier Agreement", version: "2.0.0", effectiveDate: "2026-12-21", path: "/legal/supplier-agreement" },
  { key: "shipping-delivery-policy", title: "Shipping & Delivery Policy", version: "2.0.0", effectiveDate: "2026-12-21", path: "/legal/shipping-delivery-policy" },
  { key: "return-refund-policy", title: "Return & Refund Policy", version: "2.0.0", effectiveDate: "2026-12-21", path: "/legal/return-refund-policy" },
  { key: "cancellation-policy", title: "Cancellation Policy", version: "2.0.0", effectiveDate: "2026-12-21", path: "/legal/cancellation-policy" },
  { key: "cookie-policy", title: "Cookie Policy", version: "2.0.0", effectiveDate: "2026-12-21", path: "/legal/cookie-policy" },
  { key: "grievance-redressal-policy", title: "Grievance Redressal Policy", version: "2.0.0", effectiveDate: "2026-12-21", path: "/legal/grievance-redressal-policy" },
  { key: "payment-policy", title: "Payment Policy", version: "2.0.0", effectiveDate: "2026-12-21", path: "/legal/payment-policy" },
  { key: "supplier-code-of-conduct", title: "Supplier Code of Conduct", version: "2.0.0", effectiveDate: "2026-12-21", path: "/legal/supplier-code-of-conduct" },
  { key: "intellectual-property-policy", title: "Intellectual Property Policy", version: "2.0.0", effectiveDate: "2026-12-21", path: "/legal/intellectual-property-policy" },
  { key: "copyright-infringement-policy", title: "Copyright Infringement Reporting Policy", version: "2.0.0", effectiveDate: "2026-12-21", path: "/legal/copyright-infringement-policy" },
  { key: "marketplace-disclaimer", title: "Marketplace Disclaimer", version: "2.0.0", effectiveDate: "2026-12-21", path: "/legal/marketplace-disclaimer" },
  { key: "data-retention-deletion-policy", title: "Data Retention and Deletion Policy", version: "2.0.0", effectiveDate: "2026-12-21", path: "/legal/data-retention-deletion-policy" },
] as const;

export const COMPLIANCE_SLA = {
  GRIEVANCE_ACK_HOURS: 48,
  GRIEVANCE_RESOLUTION_DAYS: 30,
  PRIVACY_REQUEST_DAYS: 30,
  CERTIN_INCIDENT_HOURS: 6,
  CERTIN_LOG_RETENTION_DAYS: 180,
};

export function getPublicLegalConfig() {
  return {
    platform: {
      brandName: "STITCHGRID",
      legalEntityName: env.LEGAL_ENTITY_NAME,
      cin: env.LEGAL_CIN,
      gstin: env.LEGAL_GSTIN,
      registeredAddress: env.LEGAL_REGISTERED_ADDRESS,
      country: "India",
    },
    customerCare: {
      email: env.CUSTOMER_CARE_EMAIL,
      phone: env.CUSTOMER_CARE_PHONE,
    },
    grievanceOfficer: {
      name: env.GRIEVANCE_OFFICER_NAME,
      designation: env.GRIEVANCE_OFFICER_DESIGNATION,
      email: env.GRIEVANCE_OFFICER_EMAIL,
      phone: env.GRIEVANCE_OFFICER_PHONE,
      address: env.GRIEVANCE_OFFICER_ADDRESS,
      acknowledgementSlaHours: COMPLIANCE_SLA.GRIEVANCE_ACK_HOURS,
      resolutionSlaDays: COMPLIANCE_SLA.GRIEVANCE_RESOLUTION_DAYS,
    },
    certInPoc: {
      name: env.CERTIN_POC_NAME,
      email: env.CERTIN_POC_EMAIL,
      reportingWindowHours: COMPLIANCE_SLA.CERTIN_INCIDENT_HOURS,
      logRetentionDays: COMPLIANCE_SLA.CERTIN_LOG_RETENTION_DAYS,
    },
    nchIntegration: {
      status: "READY_FOR_CONVERGENCE_API",
      helplineNumber: "1915",
      portalUrl: "https://consumerhelpline.gov.in",
    },
    policies: LEGAL_POLICIES,
  };
}
