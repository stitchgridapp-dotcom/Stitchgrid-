-- STITCHGRID Indian Legal Compliance, DPDP Act 2023, CPA 2019, IT Rules 2021 & CERT-In Directions 2022
-- Safe, additive, backward-compatible PostgreSQL migration.

-- 1. New Enums
CREATE TYPE "PrivacyRequestType" AS ENUM ('ACCESS', 'CORRECTION', 'ERASURE', 'WITHDRAWAL', 'GRIEVANCE');
CREATE TYPE "PrivacyRequestStatus" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'ACTION_REQUIRED', 'COMPLETED', 'PARTIALLY_COMPLETED', 'REJECTED');
CREATE TYPE "GrievanceStatus" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED');
CREATE TYPE "IpReportType" AS ENUM ('COPYRIGHT', 'TRADEMARK', 'COUNTERFEIT');
CREATE TYPE "CopyrightReportStatus" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'CONTENT_REMOVED', 'REJECTED', 'COUNTER_NOTICE');
CREATE TYPE "ReturnRequestStatus" AS ENUM ('REQUESTED', 'APPROVED', 'REJECTED', 'PICKUP_SCHEDULED', 'RECEIVED', 'REFUNDED', 'CLOSED');
CREATE TYPE "IncidentSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE "SecurityIncidentStatus" AS ENUM ('DETECTED', 'CONTAINED', 'REPORTED', 'RESOLVED', 'CLOSED');

-- 2. Additive Columns on Existing Tables
ALTER TABLE "Organization"
  ADD COLUMN IF NOT EXISTS "gstVerificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS "gstVerifiedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "stateCode" VARCHAR(10),
  ADD COLUMN IF NOT EXISTS "copyrightStrikeCount" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "CatalogItem"
  ADD COLUMN IF NOT EXISTS "mrp" DECIMAL(12, 2),
  ADD COLUMN IF NOT EXISTS "previous30DayLowestPrice" DECIMAL(12, 2),
  ADD COLUMN IF NOT EXISTS "hsnCode" VARCHAR(20),
  ADD COLUMN IF NOT EXISTS "gstRate" DECIMAL(5, 2),
  ADD COLUMN IF NOT EXISTS "gstInclusive" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "countryOfOrigin" VARCHAR(100),
  ADD COLUMN IF NOT EXISTS "manufacturerDetails" TEXT,
  ADD COLUMN IF NOT EXISTS "importerDetails" TEXT,
  ADD COLUMN IF NOT EXISTS "netQuantity" VARCHAR(120),
  ADD COLUMN IF NOT EXISTS "consumerCareDetails" TEXT,
  ADD COLUMN IF NOT EXISTS "isSponsored" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "sponsoredLabel" VARCHAR(80),
  ADD COLUMN IF NOT EXISTS "returnWindowDays" INTEGER,
  ADD COLUMN IF NOT EXISTS "cancellationAllowed" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "PurchaseOrder"
  ADD COLUMN IF NOT EXISTS "cancellationReason" TEXT,
  ADD COLUMN IF NOT EXISTS "cancelledByUserId" TEXT,
  ADD COLUMN IF NOT EXISTS "cancelledAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "taxableAmount" DECIMAL(12, 2),
  ADD COLUMN IF NOT EXISTS "gstAmount" DECIMAL(12, 2),
  ADD COLUMN IF NOT EXISTS "tcsAmount" DECIMAL(12, 2);

ALTER TABLE "AuditLog"
  ADD COLUMN IF NOT EXISTS "userAgent" VARCHAR(500),
  ADD COLUMN IF NOT EXISTS "retentionUntil" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "AuditLog_createdAt_action_idx" ON "AuditLog"("createdAt", "action");
CREATE INDEX IF NOT EXISTS "AuditLog_actorUserId_createdAt_idx" ON "AuditLog"("actorUserId", "createdAt");

-- 3. New Compliance Tables
CREATE TABLE IF NOT EXISTS "PolicyVersion" (
  "id" TEXT NOT NULL,
  "policyKey" VARCHAR(80) NOT NULL,
  "version" VARCHAR(32) NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "effectiveDate" TIMESTAMP(3) NOT NULL,
  "contentHash" VARCHAR(128),
  "summary" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "publishedByUserId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PolicyVersion_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "PolicyVersion_policyKey_version_key" ON "PolicyVersion"("policyKey", "version");
CREATE INDEX IF NOT EXISTS "PolicyVersion_policyKey_isActive_idx" ON "PolicyVersion"("policyKey", "isActive");

CREATE TABLE IF NOT EXISTS "ConsentRecord" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "organizationId" TEXT,
  "policyKey" VARCHAR(80) NOT NULL,
  "policyVersion" VARCHAR(32) NOT NULL,
  "purpose" VARCHAR(120) NOT NULL,
  "lawfulBasis" VARCHAR(40) NOT NULL DEFAULT 'CONSENT',
  "source" VARCHAR(80) NOT NULL,
  "granted" BOOLEAN NOT NULL,
  "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "withdrawnAt" TIMESTAMP(3),
  "ipAddress" VARCHAR(64),
  "userAgent" VARCHAR(500),
  CONSTRAINT "ConsentRecord_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ConsentRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "ConsentRecord_userId_policyKey_purpose_idx" ON "ConsentRecord"("userId", "policyKey", "purpose");
CREATE INDEX IF NOT EXISTS "ConsentRecord_grantedAt_idx" ON "ConsentRecord"("grantedAt");

CREATE TABLE IF NOT EXISTS "ConsentWithdrawal" (
  "id" TEXT NOT NULL,
  "consentRecordId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "policyKey" VARCHAR(80) NOT NULL,
  "purpose" VARCHAR(120) NOT NULL,
  "reason" VARCHAR(500),
  "source" VARCHAR(80) NOT NULL,
  "withdrawnAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ipAddress" VARCHAR(64),
  CONSTRAINT "ConsentWithdrawal_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ConsentWithdrawal_consentRecordId_fkey" FOREIGN KEY ("consentRecordId") REFERENCES "ConsentRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ConsentWithdrawal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "ConsentWithdrawal_userId_withdrawnAt_idx" ON "ConsentWithdrawal"("userId", "withdrawnAt");

CREATE TABLE IF NOT EXISTS "AgeEligibilityRecord" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "declared18Plus" BOOLEAN NOT NULL,
  "verificationMethod" VARCHAR(60) NOT NULL DEFAULT 'SELF_DECLARATION',
  "birthYear" INTEGER,
  "status" VARCHAR(32) NOT NULL DEFAULT 'VERIFIED_ADULT',
  "verifiedAt" TIMESTAMP(3),
  "ipAddress" VARCHAR(64),
  "source" VARCHAR(80) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AgeEligibilityRecord_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AgeEligibilityRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "AgeEligibilityRecord_userId_key" ON "AgeEligibilityRecord"("userId");

CREATE TABLE IF NOT EXISTS "PrivacyRequest" (
  "id" TEXT NOT NULL,
  "referenceNumber" VARCHAR(40) NOT NULL,
  "userId" TEXT NOT NULL,
  "organizationId" TEXT,
  "requestType" "PrivacyRequestType" NOT NULL,
  "status" "PrivacyRequestStatus" NOT NULL DEFAULT 'SUBMITTED',
  "details" TEXT,
  "retentionHoldReason" TEXT,
  "resolutionNote" TEXT,
  "dueAt" TIMESTAMP(3) NOT NULL,
  "resolvedAt" TIMESTAMP(3),
  "handledByUserId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PrivacyRequest_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PrivacyRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "PrivacyRequest_referenceNumber_key" ON "PrivacyRequest"("referenceNumber");
CREATE INDEX IF NOT EXISTS "PrivacyRequest_userId_createdAt_idx" ON "PrivacyRequest"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "PrivacyRequest_status_dueAt_idx" ON "PrivacyRequest"("status", "dueAt");

CREATE TABLE IF NOT EXISTS "GrievanceTicket" (
  "id" TEXT NOT NULL,
  "referenceNumber" VARCHAR(40) NOT NULL,
  "userId" TEXT NOT NULL,
  "organizationId" TEXT,
  "purchaseOrderId" TEXT,
  "category" VARCHAR(80) NOT NULL,
  "subject" VARCHAR(200) NOT NULL,
  "description" TEXT NOT NULL,
  "status" "GrievanceStatus" NOT NULL DEFAULT 'OPEN',
  "acknowledgedAt" TIMESTAMP(3),
  "acknowledgementDueAt" TIMESTAMP(3) NOT NULL,
  "resolutionDueAt" TIMESTAMP(3) NOT NULL,
  "resolvedAt" TIMESTAMP(3),
  "nchReferenceId" VARCHAR(80),
  "resolutionNote" TEXT,
  "assignedAdminId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "GrievanceTicket_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "GrievanceTicket_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "GrievanceTicket_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "GrievanceTicket_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "GrievanceTicket_referenceNumber_key" ON "GrievanceTicket"("referenceNumber");
CREATE INDEX IF NOT EXISTS "GrievanceTicket_userId_createdAt_idx" ON "GrievanceTicket"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "GrievanceTicket_status_resolutionDueAt_idx" ON "GrievanceTicket"("status", "resolutionDueAt");

CREATE TABLE IF NOT EXISTS "CopyrightReport" (
  "id" TEXT NOT NULL,
  "referenceNumber" VARCHAR(40) NOT NULL,
  "reporterUserId" TEXT,
  "reporterName" VARCHAR(160) NOT NULL,
  "reporterEmail" VARCHAR(160) NOT NULL,
  "reportType" "IpReportType" NOT NULL,
  "targetType" VARCHAR(60) NOT NULL,
  "targetId" VARCHAR(80) NOT NULL,
  "targetOrganizationId" VARCHAR(80),
  "workDescription" TEXT NOT NULL,
  "ownershipProofUrl" VARCHAR(2000),
  "status" "CopyrightReportStatus" NOT NULL DEFAULT 'SUBMITTED',
  "strikeIssued" BOOLEAN NOT NULL DEFAULT false,
  "evidenceSnapshot" JSONB,
  "resolutionNote" TEXT,
  "reviewedByUserId" TEXT,
  "reviewedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CopyrightReport_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CopyrightReport_reporterUserId_fkey" FOREIGN KEY ("reporterUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "CopyrightReport_referenceNumber_key" ON "CopyrightReport"("referenceNumber");
CREATE INDEX IF NOT EXISTS "CopyrightReport_status_createdAt_idx" ON "CopyrightReport"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "CopyrightReport_targetOrganizationId_status_idx" ON "CopyrightReport"("targetOrganizationId", "status");

CREATE TABLE IF NOT EXISTS "ReturnRequest" (
  "id" TEXT NOT NULL,
  "referenceNumber" VARCHAR(40) NOT NULL,
  "purchaseOrderId" TEXT NOT NULL,
  "buyerOrgId" TEXT NOT NULL,
  "supplierOrgId" TEXT NOT NULL,
  "reason" VARCHAR(120) NOT NULL,
  "description" TEXT NOT NULL,
  "evidenceUrls" JSONB,
  "status" "ReturnRequestStatus" NOT NULL DEFAULT 'REQUESTED',
  "supplierNote" TEXT,
  "adminNote" TEXT,
  "resolvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ReturnRequest_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ReturnRequest_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ReturnRequest_buyerOrgId_fkey" FOREIGN KEY ("buyerOrgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "ReturnRequest_supplierOrgId_fkey" FOREIGN KEY ("supplierOrgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "ReturnRequest_referenceNumber_key" ON "ReturnRequest"("referenceNumber");
CREATE INDEX IF NOT EXISTS "ReturnRequest_purchaseOrderId_createdAt_idx" ON "ReturnRequest"("purchaseOrderId", "createdAt");
CREATE INDEX IF NOT EXISTS "ReturnRequest_buyerOrgId_status_idx" ON "ReturnRequest"("buyerOrgId", "status");

CREATE TABLE IF NOT EXISTS "SecurityIncident" (
  "id" TEXT NOT NULL,
  "referenceNumber" VARCHAR(40) NOT NULL,
  "title" VARCHAR(200) NOT NULL,
  "severity" "IncidentSeverity" NOT NULL,
  "category" VARCHAR(80) NOT NULL,
  "description" TEXT NOT NULL,
  "affectedSystems" TEXT,
  "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "certInDueAt" TIMESTAMP(3) NOT NULL,
  "reportedToCertInAt" TIMESTAMP(3),
  "certInReference" VARCHAR(120),
  "status" "SecurityIncidentStatus" NOT NULL DEFAULT 'DETECTED',
  "containmentNotes" TEXT,
  "reportedByUserId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SecurityIncident_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "SecurityIncident_referenceNumber_key" ON "SecurityIncident"("referenceNumber");
CREATE INDEX IF NOT EXISTS "SecurityIncident_status_certInDueAt_idx" ON "SecurityIncident"("status", "certInDueAt");

CREATE TABLE IF NOT EXISTS "DarkPatternAudit" (
  "id" TEXT NOT NULL,
  "auditYear" INTEGER NOT NULL,
  "auditorName" VARCHAR(160) NOT NULL,
  "status" VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
  "checklistResults" JSONB NOT NULL,
  "findings" TEXT,
  "remediationNotes" TEXT,
  "certifiedAt" TIMESTAMP(3),
  "createdByUserId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DarkPatternAudit_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "DarkPatternAudit_auditYear_status_idx" ON "DarkPatternAudit"("auditYear", "status");

CREATE TABLE IF NOT EXISTS "TaxInvoice" (
  "id" TEXT NOT NULL,
  "invoiceNumber" VARCHAR(60) NOT NULL,
  "purchaseOrderId" TEXT NOT NULL,
  "paymentTransactionId" TEXT,
  "sellerOrgId" TEXT NOT NULL,
  "buyerOrgId" TEXT NOT NULL,
  "sellerGstin" VARCHAR(30),
  "buyerGstin" VARCHAR(30),
  "hsnCode" VARCHAR(20),
  "taxableAmount" DECIMAL(12, 2) NOT NULL,
  "cgstRate" DECIMAL(5, 2) NOT NULL DEFAULT 0,
  "cgstAmount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "sgstRate" DECIMAL(5, 2) NOT NULL DEFAULT 0,
  "sgstAmount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "igstRate" DECIMAL(5, 2) NOT NULL DEFAULT 0,
  "igstAmount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "tcsRate" DECIMAL(5, 2) NOT NULL DEFAULT 0,
  "tcsAmount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "commissionAmount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "commissionGstAmount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "totalInvoiceAmount" DECIMAL(12, 2) NOT NULL,
  "currency" VARCHAR(10) NOT NULL DEFAULT 'INR',
  "placeOfSupply" VARCHAR(100),
  "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TaxInvoice_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TaxInvoice_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "TaxInvoice_invoiceNumber_key" ON "TaxInvoice"("invoiceNumber");
CREATE INDEX IF NOT EXISTS "TaxInvoice_purchaseOrderId_idx" ON "TaxInvoice"("purchaseOrderId");
CREATE INDEX IF NOT EXISTS "TaxInvoice_sellerOrgId_issuedAt_idx" ON "TaxInvoice"("sellerOrgId", "issuedAt");
