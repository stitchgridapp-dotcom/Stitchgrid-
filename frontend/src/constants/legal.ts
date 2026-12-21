export interface LegalSection {
  title: string;
  body: string[];
}

export interface LegalPolicyDoc {
  key: string;
  title: string;
  version: string;
  effectiveDate: string;
  path: string;
  summary: string;
  sections: LegalSection[];
}

export const LEGAL_ENTITY_PLACEHOLDERS = {
  brandName: "STITCHGRID",
  legalEntityName: process.env.NEXT_PUBLIC_LEGAL_ENTITY_NAME || "[CONFIGURE_LEGAL_ENTITY_NAME]",
  cin: process.env.NEXT_PUBLIC_LEGAL_CIN || "[CONFIGURE_CIN]",
  gstin: process.env.NEXT_PUBLIC_LEGAL_GSTIN || "[CONFIGURE_PLATFORM_GSTIN]",
  registeredAddress:
    process.env.NEXT_PUBLIC_LEGAL_REGISTERED_ADDRESS || "[CONFIGURE_REGISTERED_OFFICE_ADDRESS_INDIA]",
  customerCareEmail: process.env.NEXT_PUBLIC_CUSTOMER_CARE_EMAIL || "officialsocialure@gmail.com",
  customerCarePhone: process.env.NEXT_PUBLIC_CUSTOMER_CARE_PHONE || "[CONFIGURE_CUSTOMER_CARE_PHONE]",
  grievanceOfficerName:
    process.env.NEXT_PUBLIC_GRIEVANCE_OFFICER_NAME || "[CONFIGURE_GRIEVANCE_OFFICER_NAME]",
  grievanceOfficerDesignation: "Grievance Officer & Nodal Compliance Officer",
  grievanceOfficerEmail:
    process.env.NEXT_PUBLIC_GRIEVANCE_OFFICER_EMAIL || "[CONFIGURE_GRIEVANCE_OFFICER_EMAIL]",
  grievanceOfficerPhone:
    process.env.NEXT_PUBLIC_GRIEVANCE_OFFICER_PHONE || "[CONFIGURE_GRIEVANCE_OFFICER_PHONE]",
  grievanceOfficerAddress:
    process.env.NEXT_PUBLIC_GRIEVANCE_OFFICER_ADDRESS || "[CONFIGURE_GRIEVANCE_OFFICE_ADDRESS_INDIA]",
};

export const LEGAL_POLICIES_LIST: LegalPolicyDoc[] = [
  {
    key: "privacy-policy",
    title: "Privacy Policy",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/privacy-policy",
    summary:
      "Explains how STITCHGRID collects, processes, stores, shares, and protects personal data in accordance with the Digital Personal Data Protection Act, 2023 (DPDP Act) and applicable Indian laws.",
    sections: [
      {
        title: "1. Data Fiduciary & Scope",
        body: [
          `This Privacy Policy applies to STITCHGRID (${LEGAL_ENTITY_PLACEHOLDERS.legalEntityName}, CIN: ${LEGAL_ENTITY_PLACEHOLDERS.cin}, Registered Office: ${LEGAL_ENTITY_PLACEHOLDERS.registeredAddress}) across our website, mobile application, and APIs.`,
          "This policy is drafted to align with the Digital Personal Data Protection Act, 2023 (DPDP Act), Digital Personal Data Protection Rules, 2025, and the Information Technology Act, 2000.",
        ],
      },
      {
        title: "2. Categories of Personal Data & Purpose",
        body: [
          "Account & Identity Data: Full name, email address, mobile number, password hash, organization role, and 18+ age eligibility declaration.",
          "Google Sign-In Data: When you choose Continue with Google (OAuth 2.0 / OpenID Connect), we receive only your basic profile name, verified email address, and Google account identifier (`sub`) strictly for authentication. We never request Gmail, Google Drive, or unrelated Google permissions.",
          "Business & KYC Data: Organization name, legal name, GSTIN, business address, factory/service locations, and supplier certifications.",
          "Transaction, Payment & Technical Data: RFQs, quotations, purchase orders, Razorpay payment references (we never store raw card numbers or CVV), consent timestamps, IP address, user-agent, and security audit logs retained for 180 days under CERT-In Directions, 2022.",
        ],
      },
      {
        title: "3. Lawful Basis, Consent & Bot Protection",
        body: [
          "We process personal data only for specified, explicit, and lawful purposes based on free, specific, informed, unconditional, and unambiguous consent or legitimate contractual/legal obligations.",
          "Marketing communications and promotional notifications are strictly optional and unbundled from mandatory account registration.",
          "Authentication, password reset, and public reporting forms may use Google reCAPTCHA or equivalent bot protection; any third-party verification is limited to abuse prevention.",
        ],
      },
      {
        title: "4. Your Rights Under DPDP Act, 2023",
        body: [
          "You have the right to request Access to your personal data, Correction/updating of inaccurate data, Erasure of eligible personal data, Withdrawal of optional consent, and Grievance Redressal.",
          "To exercise these rights, visit your Account Privacy Center (/buyer/privacy-rights or Settings) or email our Grievance Officer. Note that transaction, GST invoice, payment, and security audit records cannot be deleted where retention is mandated by Indian tax, accounting, or cybersecurity laws.",
        ],
      },
      {
        title: "5. Google Account Revocation & Deletion",
        body: [
          "If you signed in with Google, you may revoke STITCHGRID's access at any time from your Google Account Security settings (myaccount.google.com/permissions) and request account deletion through our Privacy Center.",
        ],
      },
    ],
  },
  {
    key: "terms-and-conditions",
    title: "Terms & Conditions",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/legal/terms-and-conditions",
    summary:
      "Governs access to and use of the STITCHGRID B2B and B2C marketplace for garments, fabrics, trims, and sampling.",
    sections: [
      {
        title: "1. Eligibility (18+ Only)",
        body: [
          "Use of STITCHGRID is strictly restricted to individuals aged 18 years or older who are legally competent to contract under the Indian Contract Act, 1872.",
          "Persons under 18 years of age are prohibited from registering or transacting on STITCHGRID.",
        ],
      },
      {
        title: "2. Marketplace Role & Account Responsibilities",
        body: [
          "STITCHGRID operates an online e-commerce marketplace connecting buyers with verified garment, fabric, trim, and sampling suppliers.",
          "Users must provide accurate registration, organization, and tax information and maintain the confidentiality of their credentials.",
        ],
      },
      {
        title: "3. Prohibited Conduct & Governing Law",
        body: [
          "Users shall not upload counterfeit goods, infringing intellectual property, misleading product claims, or engage in unfair trade practices.",
          "These Terms are governed by the laws of India, subject to the exclusive jurisdiction of courts at [CONFIGURE_JURISDICTION_CITY], India.",
        ],
      },
    ],
  },
  {
    key: "terms-of-service",
    title: "Terms of Service",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/legal/terms-of-service",
    summary:
      "Operational rules for platform availability, RFQs, quotations, purchase orders, quality checks, and account suspension.",
    sections: [
      {
        title: "1. Platform Services",
        body: [
          "STITCHGRID provides digital discovery, RFQ submission, quotation management, sample tracking, milestone payment coordination, and messaging tools.",
        ],
      },
      {
        title: "2. Service Availability & Suspension",
        body: [
          "We may suspend or restrict accounts involved in fraud, repeated IP infringement, non-compliance with Indian laws, or security abuse.",
        ],
      },
    ],
  },
  {
    key: "buyer-agreement",
    title: "Buyer Agreement",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/legal/buyer-agreement",
    summary:
      "Contractual terms applicable to B2B and B2C buyers placing RFQs, sample orders, and purchase orders on STITCHGRID.",
    sections: [
      {
        title: "1. Order Placement & Acceptance",
        body: [
          "Submitting a cart RFQ or accepting a supplier quotation creates a binding commercial request subject to supplier acceptance and agreed payment milestones.",
        ],
      },
      {
        title: "2. Inspection, Delivery & Disputes",
        body: [
          "Buyers must review PP samples and QC reports within agreed timelines and raise any quality or delivery disputes through the STITCHGRID dispute or return workflow.",
        ],
      },
    ],
  },
  {
    key: "supplier-agreement",
    title: "Supplier Agreement",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/legal/supplier-agreement",
    summary:
      "Written marketplace agreement required under Consumer Protection (E-Commerce) Rules, 2020 for all suppliers listing on STITCHGRID.",
    sections: [
      {
        title: "1. Accurate Disclosures & Authenticity",
        body: [
          "Suppliers warrant that all listed garments, fabrics, trims, and samples are authentic, accurately described (including Country of Origin, HSN, GST rate, MRP/unit price, and Legal Metrology declarations where applicable), and free of third-party IP infringement.",
        ],
      },
      {
        title: "2. GST, Tax & Fulfillment Obligations",
        body: [
          "Suppliers must provide valid GSTIN where applicable, issue compliant GST tax invoices, honor accepted purchase orders, and cooperate in return, refund, and grievance resolution.",
        ],
      },
    ],
  },
  {
    key: "shipping-delivery-policy",
    title: "Shipping & Delivery Policy",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/legal/shipping-delivery-policy",
    summary:
      "Discloses dispatch timelines, delivery address confirmation, tracking, and freight responsibilities.",
    sections: [
      {
        title: "1. Dispatch & Tracking",
        body: [
          "Suppliers dispatch orders only after quality check approval and buyer delivery address confirmation. Tracking details are recorded on the Purchase Order.",
        ],
      },
      {
        title: "2. Shipping Charges",
        body: [
          "Any applicable freight, logistics, or customs charges are disclosed transparently in the quotation and checkout summary prior to order confirmation.",
        ],
      },
    ],
  },
  {
    key: "return-refund-policy",
    title: "Return & Refund Policy",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/legal/return-refund-policy",
    summary:
      "Transparent rules for defective, damaged, or non-conforming goods, return windows, and refund timelines.",
    sections: [
      {
        title: "1. Eligibility for Return",
        body: [
          "Buyers may submit a Return Request after delivery for damaged, defective, or non-conforming goods within the product's disclosed return window.",
        ],
      },
      {
        title: "2. Refund Processing",
        body: [
          "Approved refunds are processed back to the original payment method via Razorpay or the authorized payment partner, with full transaction and refund audit records.",
        ],
      },
    ],
  },
  {
    key: "cancellation-policy",
    title: "Cancellation Policy",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/legal/cancellation-policy",
    summary:
      "Explains when an RFQ or Purchase Order can be cancelled and applicable pre-dispatch restrictions.",
    sections: [
      {
        title: "1. Pre-Dispatch Cancellation",
        body: [
          "Orders may be cancelled prior to dispatch subject to custom manufacturing/sample stage terms. Once dispatched or delivered, orders cannot be cancelled and must follow the Return & Refund Policy.",
        ],
      },
    ],
  },
  {
    key: "cookie-policy",
    title: "Cookie Policy",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/legal/cookie-policy",
    summary:
      "Details essential session cookies, local storage tokens, and user controls.",
    sections: [
      {
        title: "1. Essential & Security Storage",
        body: [
          "STITCHGRID uses essential browser storage and cookies strictly for authentication sessions, security/CSRF protection, and user preferences. We do not deploy unauthorized behavioural tracking for minors.",
        ],
      },
    ],
  },
  {
    key: "grievance-redressal-policy",
    title: "Grievance Redressal Policy",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/legal/grievance-redressal-policy",
    summary:
      "Statutory grievance redressal mechanism under the Consumer Protection Act, 2019, E-Commerce Rules, 2020, and IT Rules, 2021.",
    sections: [
      {
        title: "1. Grievance Officer Details",
        body: [
          `Name: ${LEGAL_ENTITY_PLACEHOLDERS.grievanceOfficerName}`,
          `Designation: ${LEGAL_ENTITY_PLACEHOLDERS.grievanceOfficerDesignation}`,
          `Email: ${LEGAL_ENTITY_PLACEHOLDERS.grievanceOfficerEmail}`,
          `Phone: ${LEGAL_ENTITY_PLACEHOLDERS.grievanceOfficerPhone}`,
          `Office Address: ${LEGAL_ENTITY_PLACEHOLDERS.grievanceOfficerAddress}`,
        ],
      },
      {
        title: "2. Statutory Timelines & National Consumer Helpline",
        body: [
          "Every consumer or user grievance receives an acknowledgement and unique ticket reference within 48 hours of receipt.",
          "Complaints are resolved within one (1) month (30 days) from the date of receipt, subject to applicable statutory rules.",
          "STITCHGRID maintains convergence readiness with the National Consumer Helpline (NCH - 1915 / consumerhelpline.gov.in).",
        ],
      },
    ],
  },
  {
    key: "payment-policy",
    title: "Payment Policy",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/legal/payment-policy",
    summary:
      "Covers authorized payment service providers (Razorpay), milestone payments, GST/TCS, and card data security.",
    sections: [
      {
        title: "1. Authorized Payment Processing",
        body: [
          "Online payments are processed through authorized payment service providers (Razorpay). STITCHGRID never stores raw debit/credit card numbers or CVV.",
          "STITCHGRID does not operate an unauthorized wallet or unregulated escrow.",
        ],
      },
      {
        title: "2. Supplier Settlements & Tax Compliance",
        body: [
          "Supplier settlements require verified bank account details and are subject to applicable GST, TDS, and Section 52 TCS rules where applicable.",
        ],
      },
    ],
  },
  {
    key: "supplier-code-of-conduct",
    title: "Supplier Code of Conduct",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/legal/supplier-code-of-conduct",
    summary:
      "Ethical, labor, safety, quality, and fair-trade standards required of all STITCHGRID suppliers.",
    sections: [
      {
        title: "1. Fair Labor & Legal Compliance",
        body: [
          "Suppliers must comply with all applicable Indian labor, wage, workplace safety, environmental, and anti-child-labor laws.",
        ],
      },
      {
        title: "2. Anti-Counterfeit & Fair Pricing",
        body: [
          "Suppliers must not engage in bait-and-switch pricing, fake reviews, or deceptive product claims.",
        ],
      },
    ],
  },
  {
    key: "intellectual-property-policy",
    title: "Intellectual Property Policy",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/legal/intellectual-property-policy",
    summary:
      "Protects trademarks, garment designs, product photography, reels, and copyrights on STITCHGRID.",
    sections: [
      {
        title: "1. Ownership & Upload Declarations",
        body: [
          "Suppliers uploading product images, videos, reels, or collection photos warrant that they own or hold valid licenses for all uploaded content.",
        ],
      },
      {
        title: "2. Repeat Infringer Policy",
        body: [
          "STITCHGRID maintains a strike-based repeat infringer policy that may result in content removal and account suspension.",
        ],
      },
    ],
  },
  {
    key: "copyright-infringement-policy",
    title: "Copyright Infringement Reporting Policy",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/legal/copyright-infringement-policy",
    summary:
      "Notice-and-takedown procedure under the Copyright Act, 1957 and IT (Intermediary Guidelines) Rules, 2021.",
    sections: [
      {
        title: "1. Submitting a Takedown Notice",
        body: [
          "Rights holders may submit a Copyright, Trademark, or Counterfeit report through our IP Reporting form (/legal/report-ip) with work description, target URL/ID, and ownership proof.",
        ],
      },
      {
        title: "2. Review, Evidence Preservation & Counter-Notice",
        body: [
          "STITCHGRID preserves an evidence snapshot of reported content, reviews claims promptly, removes confirmed infringing listings, and records strikes.",
        ],
      },
    ],
  },
  {
    key: "marketplace-disclaimer",
    title: "Marketplace Disclaimer",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/legal/marketplace-disclaimer",
    summary:
      "Clarifies intermediary status, seller responsibility for goods, and ranking/sponsored listing transparency.",
    sections: [
      {
        title: "1. Marketplace Intermediary Notice",
        body: [
          "Products listed on STITCHGRID are manufactured and sold by independent third-party suppliers unless explicitly stated otherwise. Legal Metrology, quality, and statutory tax compliance for listed goods rest with the respective seller.",
        ],
      },
      {
        title: "2. Search Ranking & Sponsored Listings",
        body: [
          "Organic search results are ranked by relevance, price, MOQ, or popularity as selected by the user. Any sponsored or promoted placement is clearly labeled as Sponsored.",
        ],
      },
    ],
  },
  {
    key: "data-retention-deletion-policy",
    title: "Data Retention and Deletion Policy",
    version: "2.0.0",
    effectiveDate: "21 December 2026",
    path: "/legal/data-retention-deletion-policy",
    summary:
      "Defines retention schedules under DPDP Act, 2023, GST/Income Tax laws, and CERT-In Directions, 2022.",
    sections: [
      {
        title: "1. Statutory Retention Schedules",
        body: [
          "Security & ICT Audit Logs: Retained for a minimum of 180 days in India-compliant storage per CERT-In Directions, 2022.",
          "Financial, GST Invoice, Payment & Order Records: Retained for up to 8 years as required under Indian GST, Income Tax, and accounting laws.",
        ],
      },
      {
        title: "2. Erasure & Anonymization",
        body: [
          "Upon a verified DPDP Erasure Request, eligible profile data is deleted or anonymized while legally mandated tax, transaction, and security records are preserved under statutory retention holds.",
        ],
      },
    ],
  },
];

export function getLegalPolicyBySlug(slug: string): LegalPolicyDoc | undefined {
  return LEGAL_POLICIES_LIST.find((p) => p.key === slug);
}
