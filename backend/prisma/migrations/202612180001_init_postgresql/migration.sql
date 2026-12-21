-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "MembershipRole" AS ENUM ('BUYER', 'SUPPLIER', 'ADMIN');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "RfqStatus" AS ENUM ('DRAFT', 'OPEN', 'CLOSED', 'CANCELLED', 'AWARDED');

-- CreateEnum
CREATE TYPE "InvitationStatus" AS ENUM ('INVITED', 'VIEWED', 'RESPONDED', 'DECLINED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "QuoteStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'REVISED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PO_CREATED', 'PENDING_ACCEPTANCE', 'ACCEPTED', 'SAMPLE_PENDING', 'SAMPLE_APPROVED', 'PRODUCTION_STARTED', 'IN_PRODUCTION', 'QC_PENDING', 'QC', 'READY_TO_DISPATCH', 'DISPATCHED', 'DELIVERED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "SampleStatus" AS ENUM ('REQUESTED', 'IN_PROGRESS', 'DISPATCHED', 'APPROVED', 'REJECTED', 'REVISION_REQUIRED');

-- CreateEnum
CREATE TYPE "MilestoneStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "PaymentPlanStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PaymentMilestoneStatus" AS ENUM ('UPCOMING', 'DUE', 'PAYMENT_PENDING', 'PAID', 'PROOF_SUBMITTED', 'APPROVED', 'REJECTED', 'RELEASE_PENDING', 'RELEASED', 'DISPUTED', 'REFUNDED', 'FAILED');

-- CreateEnum
CREATE TYPE "SupplierPaymentSetupStatus" AS ENUM ('NOT_STARTED', 'PENDING', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "TrendyCollectionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'HIDDEN');

-- CreateEnum
CREATE TYPE "SupplierReelStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'HIDDEN');

-- CreateEnum
CREATE TYPE "BusinessMediaType" AS ENUM ('COMPANY_LOGO', 'COVER_PHOTO', 'COMPANY_PHOTO', 'FACTORY_PHOTO', 'WORK_PROCESS');

-- CreateEnum
CREATE TYPE "MarketplaceCategoryGroup" AS ENUM ('SUPPLIER_SOURCING', 'PRODUCT_GARMENT');

-- CreateEnum
CREATE TYPE "PromotionalBannerAnimation" AS ENUM ('FABRIC_TO_FASHION', 'FLOATING_PRODUCTS', 'SLIDING_COLLECTION', 'STITCHING_MANUFACTURING', 'CARDS_3D_SHOWCASE', 'FADE_SLIDE');

-- CreateEnum
CREATE TYPE "CatalogModerationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "CatalogOfferDiscountType" AS ENUM ('PERCENTAGE', 'FIXED');

-- CreateEnum
CREATE TYPE "CertificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "QualityCheckStatus" AS ENUM ('SUBMITTED', 'APPROVED', 'RECHECK_REQUESTED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "passwordHash" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "phoneVerified" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "legalName" TEXT,
    "businessType" TEXT,
    "taxId" TEXT,
    "address" TEXT,
    "city" TEXT,
    "serviceableRegions" TEXT,
    "country" TEXT,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "verificationArchivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrendyCollection" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" VARCHAR(500),
    "imageUrl" VARCHAR(2000) NOT NULL,
    "images" JSONB,
    "imageNames" JSONB,
    "productLinks" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "status" "TrendyCollectionStatus" NOT NULL DEFAULT 'PENDING',
    "moderationNote" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrendyCollection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierReel" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "videoUrl" VARCHAR(2000) NOT NULL,
    "durationSeconds" INTEGER NOT NULL,
    "status" "SupplierReelStatus" NOT NULL DEFAULT 'PENDING',
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "moderationNote" VARCHAR(500),
    "impressionCount" INTEGER NOT NULL DEFAULT 0,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierReel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierReelProduct" (
    "id" TEXT NOT NULL,
    "reelId" TEXT NOT NULL,
    "catalogItemId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplierReelProduct_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierReelEvent" (
    "id" TEXT NOT NULL,
    "eventKey" TEXT NOT NULL,
    "reelId" TEXT NOT NULL,
    "viewerKey" VARCHAR(120) NOT NULL,
    "eventType" VARCHAR(20) NOT NULL,
    "watchSeconds" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplierReelEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrganizationMember" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "role" "MembershipRole" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrganizationMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RefreshToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierProfile" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "description" TEXT,
    "yearsInBusiness" INTEGER,
    "productionCapacity" INTEGER,
    "minimumOrderQuantity" INTEGER,
    "fabricMinimumOrderQuantity" INTEGER,
    "sampleDevelopment" BOOLEAN NOT NULL DEFAULT false,
    "machineryEquipment" JSONB,
    "fabricManufacturingCapabilities" JSONB,
    "trimManufacturingCapabilities" JSONB,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',

    CONSTRAINT "SupplierProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierBusinessCategory" (
    "id" TEXT NOT NULL,
    "supplierProfileId" TEXT NOT NULL,
    "category" VARCHAR(40) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplierBusinessCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierCapability" (
    "id" TEXT NOT NULL,
    "supplierProfileId" TEXT NOT NULL,
    "capabilityGroup" VARCHAR(30) NOT NULL,
    "value" VARCHAR(100) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplierCapability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierWorkforceResource" (
    "id" TEXT NOT NULL,
    "supplierProfileId" TEXT NOT NULL,
    "resource" VARCHAR(100) NOT NULL,
    "availability" VARCHAR(20) NOT NULL,
    "headcount" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierWorkforceResource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessMedia" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "mediaType" "BusinessMediaType" NOT NULL,
    "url" VARCHAR(2000) NOT NULL,
    "fileName" VARCHAR(255),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessMedia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierCategory" (
    "id" TEXT NOT NULL,
    "supplierProfileId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "imageUrl" VARCHAR(2000),

    CONSTRAINT "SupplierCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarketplaceCategory" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "categoryGroup" "MarketplaceCategoryGroup" NOT NULL,
    "imageRef" VARCHAR(255) NOT NULL,
    "displayOrder" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "filterType" VARCHAR(30) NOT NULL DEFAULT 'SUBCATEGORY',
    "filterValue" VARCHAR(120),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MarketplaceCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PromotionalBanner" (
    "id" TEXT NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "title" VARCHAR(140) NOT NULL,
    "subtitle" VARCHAR(220),
    "ctaLabel" VARCHAR(60) NOT NULL,
    "ctaDestination" VARCHAR(240) NOT NULL,
    "ctaParams" JSONB,
    "assetRef" VARCHAR(255) NOT NULL,
    "imageUrl" VARCHAR(2000),
    "displayOrder" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "animationType" "PromotionalBannerAnimation" NOT NULL DEFAULT 'FADE_SLIDE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PromotionalBanner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatalogItem" (
    "id" TEXT NOT NULL,
    "supplierProfileId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "itemType" TEXT NOT NULL,
    "businessCategory" VARCHAR(40),
    "moq" INTEGER,
    "unitPrice" DECIMAL(12,2),
    "maxUnitPrice" DECIMAL(12,2),
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "moderationStatus" "CatalogModerationStatus" NOT NULL DEFAULT 'PENDING',
    "moderationNote" TEXT,
    "imageUrl" VARCHAR(2000),
    "gender" VARCHAR(30),
    "material" VARCHAR(120),
    "gsm" INTEGER,
    "sizes" TEXT,
    "colors" TEXT,
    "manufacturingType" VARCHAR(80),
    "customization" BOOLEAN NOT NULL DEFAULT false,
    "fabricDetails" JSONB,
    "trimDetails" JSONB,
    "productDetails" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CatalogItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatalogItemPriceTier" (
    "id" TEXT NOT NULL,
    "catalogItemId" TEXT NOT NULL,
    "minQuantity" INTEGER NOT NULL,
    "maxQuantity" INTEGER,
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CatalogItemPriceTier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatalogItemOffer" (
    "id" TEXT NOT NULL,
    "catalogItemId" TEXT NOT NULL,
    "discountType" "CatalogOfferDiscountType" NOT NULL DEFAULT 'PERCENTAGE',
    "discountValue" DECIMAL(10,2) NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "minQuantity" INTEGER,
    "message" VARCHAR(180),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CatalogItemOffer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatalogItemImage" (
    "id" TEXT NOT NULL,
    "catalogItemId" TEXT NOT NULL,
    "imageUrl" VARCHAR(2000) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CatalogItemImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CatalogItemReview" (
    "id" TEXT NOT NULL,
    "catalogItemId" TEXT NOT NULL,
    "buyerOrgId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "photoUrls" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CatalogItemReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierCertification" (
    "id" TEXT NOT NULL,
    "supplierProfileId" TEXT NOT NULL,
    "name" VARCHAR(180) NOT NULL,
    "issuer" VARCHAR(180),
    "category" VARCHAR(120),
    "certificateNumber" VARCHAR(120),
    "documentUrl" VARCHAR(2000),
    "issuedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "status" "CertificationStatus" NOT NULL DEFAULT 'PENDING',
    "reviewNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierCertification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CartItem" (
    "id" TEXT NOT NULL,
    "buyerOrgId" TEXT NOT NULL,
    "catalogItemId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "variantSelections" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CartItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuyerProductFavorite" (
    "id" TEXT NOT NULL,
    "buyerOrgId" TEXT NOT NULL,
    "catalogItemId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BuyerProductFavorite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RfqSubmissionGroup" (
    "id" TEXT NOT NULL,
    "buyerOrgId" TEXT NOT NULL,
    "deliveryLocation" TEXT,
    "targetDate" TIMESTAMP(3),
    "targetPrice" DECIMAL(12,2),
    "instructions" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RfqSubmissionGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Rfq" (
    "id" TEXT NOT NULL,
    "buyerOrgId" TEXT NOT NULL,
    "submissionGroupId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "sampleImageUrl" TEXT,
    "garmentType" TEXT,
    "fabricSpec" TEXT,
    "targetPrice" DECIMAL(12,2),
    "targetQuantity" INTEGER NOT NULL,
    "targetDate" TIMESTAMP(3),
    "status" "RfqStatus" NOT NULL DEFAULT 'OPEN',
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Rfq_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RfqItem" (
    "id" TEXT NOT NULL,
    "rfqId" TEXT NOT NULL,
    "catalogItemId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "specifications" TEXT,
    "quantity" INTEGER NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'pieces',

    CONSTRAINT "RfqItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RfqInvitation" (
    "id" TEXT NOT NULL,
    "rfqId" TEXT NOT NULL,
    "supplierOrgId" TEXT NOT NULL,
    "status" "InvitationStatus" NOT NULL DEFAULT 'INVITED',
    "invitedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RfqInvitation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Quotation" (
    "id" TEXT NOT NULL,
    "rfqId" TEXT NOT NULL,
    "supplierOrgId" TEXT NOT NULL,
    "buyerOrgId" TEXT NOT NULL,
    "totalAmount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "leadTimeDays" INTEGER NOT NULL,
    "sampleCost" DECIMAL(12,2),
    "sampleLeadDays" INTEGER,
    "moq" INTEGER,
    "validityUntil" TIMESTAMP(3),
    "terms" TEXT,
    "status" "QuoteStatus" NOT NULL DEFAULT 'SUBMITTED',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Quotation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuotationItem" (
    "id" TEXT NOT NULL,
    "quotationId" TEXT NOT NULL,
    "rfqItemId" TEXT,
    "description" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "QuotationItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseOrder" (
    "id" TEXT NOT NULL,
    "poNumber" TEXT NOT NULL,
    "buyerOrgId" TEXT NOT NULL,
    "supplierOrgId" TEXT NOT NULL,
    "quotationId" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING_ACCEPTANCE',
    "totalAmount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "expectedDate" TIMESTAMP(3),
    "dispatchDate" TIMESTAMP(3),
    "trackingNumber" TEXT,
    "deliveryDate" TIMESTAMP(3),
    "deliveryAddressStatus" VARCHAR(24) NOT NULL DEFAULT 'NOT_REQUESTED',
    "deliveryRecipientName" VARCHAR(160),
    "deliveryPhone" VARCHAR(30),
    "deliveryAddressLine" TEXT,
    "deliveryCity" VARCHAR(120),
    "deliveryState" VARCHAR(120),
    "deliveryPostalCode" VARCHAR(20),
    "deliveryCountry" VARCHAR(100),
    "deliveryLatitude" DOUBLE PRECISION,
    "deliveryLongitude" DOUBLE PRECISION,
    "deliveryAddressRequestedAt" TIMESTAMP(3),
    "deliveryAddressSubmittedAt" TIMESTAMP(3),
    "qcNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PurchaseOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QualityCheckReport" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "supplierUserId" TEXT NOT NULL,
    "status" "QualityCheckStatus" NOT NULL DEFAULT 'SUBMITTED',
    "totalQuantity" INTEGER NOT NULL,
    "inspectedQuantity" INTEGER NOT NULL,
    "passedQuantity" INTEGER NOT NULL,
    "defectiveQuantity" INTEGER NOT NULL,
    "checklist" JSONB NOT NULL,
    "photos" JSONB NOT NULL,
    "defectivePhotos" JSONB,
    "remarks" TEXT,
    "buyerFeedback" TEXT,
    "reviewedByUserId" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QualityCheckReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseOrderItem" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "PurchaseOrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderMilestone" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" "MilestoneStatus" NOT NULL DEFAULT 'PENDING',
    "dueDate" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "OrderMilestone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderEvent" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "note" TEXT,
    "actorUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sample" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "status" "SampleStatus" NOT NULL DEFAULT 'REQUESTED',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Sample_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Conversation" (
    "id" TEXT NOT NULL,
    "buyerOrgId" TEXT NOT NULL,
    "supplierOrgId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConversationReadState" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lastReadAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConversationReadState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "senderUserId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentTransaction" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "paymentMilestoneId" TEXT,
    "provider" TEXT NOT NULL DEFAULT 'RAZORPAY',
    "providerRef" TEXT,
    "razorpayOrderId" TEXT,
    "razorpayPaymentId" TEXT,
    "transferId" TEXT,
    "paymentMethod" TEXT,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "signatureVerified" BOOLEAN NOT NULL DEFAULT false,
    "commissionAmount" DECIMAL(12,2),
    "capturedAt" TIMESTAMP(3),
    "settledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentPlan" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "totalAmount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "status" "PaymentPlanStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentMilestone" (
    "id" TEXT NOT NULL,
    "paymentPlanId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "percentage" DECIMAL(5,2) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "status" "PaymentMilestoneStatus" NOT NULL DEFAULT 'UPCOMING',
    "dueDate" TIMESTAMP(3),
    "proofUrl" TEXT,
    "completionNote" TEXT,
    "submittedAt" TIMESTAMP(3),
    "approvedAt" TIMESTAMP(3),
    "rejectedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "releasedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentMilestone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierPaymentProfile" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "razorpayAccountId" TEXT,
    "status" "SupplierPaymentSetupStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "kycStatus" TEXT NOT NULL DEFAULT 'NOT_STARTED',
    "settlementStatus" TEXT NOT NULL DEFAULT 'NOT_STARTED',
    "accountHolderName" TEXT,
    "bankName" TEXT,
    "bankAccountLast4" TEXT,
    "ifscMasked" TEXT,
    "rejectionReason" TEXT,
    "submittedAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierPaymentProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentWebhookEvent" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "signatureValid" BOOLEAN NOT NULL DEFAULT false,
    "processedAt" TIMESTAMP(3),
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentWebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentRefund" (
    "id" TEXT NOT NULL,
    "paymentTransactionId" TEXT NOT NULL,
    "providerRefundId" TEXT,
    "amount" DECIMAL(12,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentRefund_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Dispute" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "raisedByUserId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "resolution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Dispute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "reviewerOrgId" TEXT NOT NULL,
    "reviewedOrgId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierTestimonial" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "customerName" VARCHAR(150) NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierTestimonial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorUserId" TEXT,
    "organizationId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "metadata" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

-- CreateIndex
CREATE INDEX "Organization_verificationStatus_createdAt_idx" ON "Organization"("verificationStatus", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "TrendyCollection_organizationId_key" ON "TrendyCollection"("organizationId");

-- CreateIndex
CREATE INDEX "TrendyCollection_status_isActive_updatedAt_idx" ON "TrendyCollection"("status", "isActive", "updatedAt");

-- CreateIndex
CREATE INDEX "SupplierReel_status_isActive_createdAt_idx" ON "SupplierReel"("status", "isActive", "createdAt");

-- CreateIndex
CREATE INDEX "SupplierReel_organizationId_createdAt_idx" ON "SupplierReel"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "SupplierReel_impressionCount_status_isActive_idx" ON "SupplierReel"("impressionCount", "status", "isActive");

-- CreateIndex
CREATE INDEX "SupplierReelProduct_catalogItemId_idx" ON "SupplierReelProduct"("catalogItemId");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierReelProduct_reelId_catalogItemId_key" ON "SupplierReelProduct"("reelId", "catalogItemId");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierReelEvent_eventKey_key" ON "SupplierReelEvent"("eventKey");

-- CreateIndex
CREATE INDEX "SupplierReelEvent_viewerKey_eventType_createdAt_idx" ON "SupplierReelEvent"("viewerKey", "eventType", "createdAt");

-- CreateIndex
CREATE INDEX "SupplierReelEvent_reelId_eventType_createdAt_idx" ON "SupplierReelEvent"("reelId", "eventType", "createdAt");

-- CreateIndex
CREATE INDEX "OrganizationMember_userId_idx" ON "OrganizationMember"("userId");

-- CreateIndex
CREATE INDEX "OrganizationMember_organizationId_idx" ON "OrganizationMember"("organizationId");

-- CreateIndex
CREATE INDEX "OrganizationMember_role_isActive_idx" ON "OrganizationMember"("role", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "OrganizationMember_userId_organizationId_role_key" ON "OrganizationMember"("userId", "organizationId", "role");

-- CreateIndex
CREATE UNIQUE INDEX "RefreshToken_tokenHash_key" ON "RefreshToken"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierProfile_organizationId_key" ON "SupplierProfile"("organizationId");

-- CreateIndex
CREATE INDEX "SupplierBusinessCategory_category_idx" ON "SupplierBusinessCategory"("category");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierBusinessCategory_supplierProfileId_category_key" ON "SupplierBusinessCategory"("supplierProfileId", "category");

-- CreateIndex
CREATE INDEX "SupplierCapability_supplierProfileId_capabilityGroup_idx" ON "SupplierCapability"("supplierProfileId", "capabilityGroup");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierCapability_supplierProfileId_capabilityGroup_value_key" ON "SupplierCapability"("supplierProfileId", "capabilityGroup", "value");

-- CreateIndex
CREATE INDEX "SupplierWorkforceResource_supplierProfileId_availability_idx" ON "SupplierWorkforceResource"("supplierProfileId", "availability");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierWorkforceResource_supplierProfileId_resource_key" ON "SupplierWorkforceResource"("supplierProfileId", "resource");

-- CreateIndex
CREATE INDEX "BusinessMedia_organizationId_mediaType_sortOrder_idx" ON "BusinessMedia"("organizationId", "mediaType", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierCategory_supplierProfileId_category_key" ON "SupplierCategory"("supplierProfileId", "category");

-- CreateIndex
CREATE UNIQUE INDEX "MarketplaceCategory_slug_key" ON "MarketplaceCategory"("slug");

-- CreateIndex
CREATE INDEX "MarketplaceCategory_categoryGroup_isActive_displayOrder_idx" ON "MarketplaceCategory"("categoryGroup", "isActive", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "PromotionalBanner_slug_key" ON "PromotionalBanner"("slug");

-- CreateIndex
CREATE INDEX "PromotionalBanner_isActive_displayOrder_idx" ON "PromotionalBanner"("isActive", "displayOrder");

-- CreateIndex
CREATE INDEX "CatalogItem_supplierProfileId_createdAt_idx" ON "CatalogItem"("supplierProfileId", "createdAt");

-- CreateIndex
CREATE INDEX "CatalogItem_supplierProfileId_businessCategory_idx" ON "CatalogItem"("supplierProfileId", "businessCategory");

-- CreateIndex
CREATE INDEX "CatalogItemPriceTier_catalogItemId_minQuantity_idx" ON "CatalogItemPriceTier"("catalogItemId", "minQuantity");

-- CreateIndex
CREATE UNIQUE INDEX "CatalogItemOffer_catalogItemId_key" ON "CatalogItemOffer"("catalogItemId");

-- CreateIndex
CREATE INDEX "CatalogItemOffer_isActive_startsAt_endsAt_idx" ON "CatalogItemOffer"("isActive", "startsAt", "endsAt");

-- CreateIndex
CREATE INDEX "CatalogItemImage_catalogItemId_sortOrder_idx" ON "CatalogItemImage"("catalogItemId", "sortOrder");

-- CreateIndex
CREATE INDEX "CatalogItemReview_catalogItemId_createdAt_idx" ON "CatalogItemReview"("catalogItemId", "createdAt");

-- CreateIndex
CREATE INDEX "CatalogItemReview_buyerOrgId_createdAt_idx" ON "CatalogItemReview"("buyerOrgId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "CatalogItemReview_catalogItemId_buyerOrgId_key" ON "CatalogItemReview"("catalogItemId", "buyerOrgId");

-- CreateIndex
CREATE INDEX "SupplierCertification_supplierProfileId_status_createdAt_idx" ON "SupplierCertification"("supplierProfileId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "SupplierCertification_status_createdAt_idx" ON "SupplierCertification"("status", "createdAt");

-- CreateIndex
CREATE INDEX "CartItem_buyerOrgId_updatedAt_idx" ON "CartItem"("buyerOrgId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CartItem_buyerOrgId_catalogItemId_key" ON "CartItem"("buyerOrgId", "catalogItemId");

-- CreateIndex
CREATE INDEX "BuyerProductFavorite_buyerOrgId_createdAt_idx" ON "BuyerProductFavorite"("buyerOrgId", "createdAt");

-- CreateIndex
CREATE INDEX "BuyerProductFavorite_catalogItemId_idx" ON "BuyerProductFavorite"("catalogItemId");

-- CreateIndex
CREATE UNIQUE INDEX "BuyerProductFavorite_buyerOrgId_catalogItemId_key" ON "BuyerProductFavorite"("buyerOrgId", "catalogItemId");

-- CreateIndex
CREATE INDEX "RfqSubmissionGroup_buyerOrgId_createdAt_idx" ON "RfqSubmissionGroup"("buyerOrgId", "createdAt");

-- CreateIndex
CREATE INDEX "Rfq_buyerOrgId_status_idx" ON "Rfq"("buyerOrgId", "status");

-- CreateIndex
CREATE INDEX "Rfq_submissionGroupId_idx" ON "Rfq"("submissionGroupId");

-- CreateIndex
CREATE INDEX "RfqItem_catalogItemId_idx" ON "RfqItem"("catalogItemId");

-- CreateIndex
CREATE INDEX "RfqInvitation_supplierOrgId_status_idx" ON "RfqInvitation"("supplierOrgId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "RfqInvitation_rfqId_supplierOrgId_key" ON "RfqInvitation"("rfqId", "supplierOrgId");

-- CreateIndex
CREATE INDEX "Quotation_rfqId_supplierOrgId_idx" ON "Quotation"("rfqId", "supplierOrgId");

-- CreateIndex
CREATE INDEX "Quotation_buyerOrgId_status_idx" ON "Quotation"("buyerOrgId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrder_poNumber_key" ON "PurchaseOrder"("poNumber");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseOrder_quotationId_key" ON "PurchaseOrder"("quotationId");

-- CreateIndex
CREATE INDEX "PurchaseOrder_buyerOrgId_createdAt_idx" ON "PurchaseOrder"("buyerOrgId", "createdAt");

-- CreateIndex
CREATE INDEX "PurchaseOrder_supplierOrgId_createdAt_idx" ON "PurchaseOrder"("supplierOrgId", "createdAt");

-- CreateIndex
CREATE INDEX "QualityCheckReport_purchaseOrderId_status_submittedAt_idx" ON "QualityCheckReport"("purchaseOrderId", "status", "submittedAt");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");

-- CreateIndex
CREATE INDEX "Conversation_buyerOrgId_createdAt_idx" ON "Conversation"("buyerOrgId", "createdAt");

-- CreateIndex
CREATE INDEX "Conversation_supplierOrgId_createdAt_idx" ON "Conversation"("supplierOrgId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_buyerOrgId_supplierOrgId_key" ON "Conversation"("buyerOrgId", "supplierOrgId");

-- CreateIndex
CREATE INDEX "ConversationReadState_userId_lastReadAt_idx" ON "ConversationReadState"("userId", "lastReadAt");

-- CreateIndex
CREATE UNIQUE INDEX "ConversationReadState_conversationId_userId_key" ON "ConversationReadState"("conversationId", "userId");

-- CreateIndex
CREATE INDEX "Message_conversationId_createdAt_idx" ON "Message"("conversationId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentTransaction_providerRef_key" ON "PaymentTransaction"("providerRef");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentTransaction_razorpayOrderId_key" ON "PaymentTransaction"("razorpayOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentTransaction_razorpayPaymentId_key" ON "PaymentTransaction"("razorpayPaymentId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentTransaction_transferId_key" ON "PaymentTransaction"("transferId");

-- CreateIndex
CREATE INDEX "PaymentTransaction_purchaseOrderId_status_idx" ON "PaymentTransaction"("purchaseOrderId", "status");

-- CreateIndex
CREATE INDEX "PaymentTransaction_paymentMilestoneId_idx" ON "PaymentTransaction"("paymentMilestoneId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentPlan_purchaseOrderId_key" ON "PaymentPlan"("purchaseOrderId");

-- CreateIndex
CREATE INDEX "PaymentMilestone_paymentPlanId_status_idx" ON "PaymentMilestone"("paymentPlanId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentMilestone_paymentPlanId_sequence_key" ON "PaymentMilestone"("paymentPlanId", "sequence");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierPaymentProfile_organizationId_key" ON "SupplierPaymentProfile"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierPaymentProfile_razorpayAccountId_key" ON "SupplierPaymentProfile"("razorpayAccountId");

-- CreateIndex
CREATE INDEX "SupplierPaymentProfile_status_updatedAt_idx" ON "SupplierPaymentProfile"("status", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentWebhookEvent_eventId_key" ON "PaymentWebhookEvent"("eventId");

-- CreateIndex
CREATE INDEX "PaymentWebhookEvent_eventType_createdAt_idx" ON "PaymentWebhookEvent"("eventType", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentRefund_providerRefundId_key" ON "PaymentRefund"("providerRefundId");

-- CreateIndex
CREATE INDEX "PaymentRefund_paymentTransactionId_status_idx" ON "PaymentRefund"("paymentTransactionId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Review_purchaseOrderId_key" ON "Review"("purchaseOrderId");

-- CreateIndex
CREATE INDEX "SupplierTestimonial_organizationId_createdAt_idx" ON "SupplierTestimonial"("organizationId", "createdAt");

-- AddForeignKey
ALTER TABLE "TrendyCollection" ADD CONSTRAINT "TrendyCollection_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierReel" ADD CONSTRAINT "SupplierReel_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierReelProduct" ADD CONSTRAINT "SupplierReelProduct_reelId_fkey" FOREIGN KEY ("reelId") REFERENCES "SupplierReel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierReelProduct" ADD CONSTRAINT "SupplierReelProduct_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierReelEvent" ADD CONSTRAINT "SupplierReelEvent_reelId_fkey" FOREIGN KEY ("reelId") REFERENCES "SupplierReel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrganizationMember" ADD CONSTRAINT "OrganizationMember_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierProfile" ADD CONSTRAINT "SupplierProfile_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierBusinessCategory" ADD CONSTRAINT "SupplierBusinessCategory_supplierProfileId_fkey" FOREIGN KEY ("supplierProfileId") REFERENCES "SupplierProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierCapability" ADD CONSTRAINT "SupplierCapability_supplierProfileId_fkey" FOREIGN KEY ("supplierProfileId") REFERENCES "SupplierProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierWorkforceResource" ADD CONSTRAINT "SupplierWorkforceResource_supplierProfileId_fkey" FOREIGN KEY ("supplierProfileId") REFERENCES "SupplierProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessMedia" ADD CONSTRAINT "BusinessMedia_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierCategory" ADD CONSTRAINT "SupplierCategory_supplierProfileId_fkey" FOREIGN KEY ("supplierProfileId") REFERENCES "SupplierProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CatalogItem" ADD CONSTRAINT "CatalogItem_supplierProfileId_fkey" FOREIGN KEY ("supplierProfileId") REFERENCES "SupplierProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CatalogItemPriceTier" ADD CONSTRAINT "CatalogItemPriceTier_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CatalogItemOffer" ADD CONSTRAINT "CatalogItemOffer_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CatalogItemImage" ADD CONSTRAINT "CatalogItemImage_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CatalogItemReview" ADD CONSTRAINT "CatalogItemReview_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CatalogItemReview" ADD CONSTRAINT "CatalogItemReview_buyerOrgId_fkey" FOREIGN KEY ("buyerOrgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierCertification" ADD CONSTRAINT "SupplierCertification_supplierProfileId_fkey" FOREIGN KEY ("supplierProfileId") REFERENCES "SupplierProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_buyerOrgId_fkey" FOREIGN KEY ("buyerOrgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuyerProductFavorite" ADD CONSTRAINT "BuyerProductFavorite_buyerOrgId_fkey" FOREIGN KEY ("buyerOrgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuyerProductFavorite" ADD CONSTRAINT "BuyerProductFavorite_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RfqSubmissionGroup" ADD CONSTRAINT "RfqSubmissionGroup_buyerOrgId_fkey" FOREIGN KEY ("buyerOrgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Rfq" ADD CONSTRAINT "Rfq_buyerOrgId_fkey" FOREIGN KEY ("buyerOrgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Rfq" ADD CONSTRAINT "Rfq_submissionGroupId_fkey" FOREIGN KEY ("submissionGroupId") REFERENCES "RfqSubmissionGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RfqItem" ADD CONSTRAINT "RfqItem_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "Rfq"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RfqItem" ADD CONSTRAINT "RfqItem_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RfqInvitation" ADD CONSTRAINT "RfqInvitation_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "Rfq"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_rfqId_fkey" FOREIGN KEY ("rfqId") REFERENCES "Rfq"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_supplierOrgId_fkey" FOREIGN KEY ("supplierOrgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuotationItem" ADD CONSTRAINT "QuotationItem_quotationId_fkey" FOREIGN KEY ("quotationId") REFERENCES "Quotation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_buyerOrgId_fkey" FOREIGN KEY ("buyerOrgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_supplierOrgId_fkey" FOREIGN KEY ("supplierOrgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrder" ADD CONSTRAINT "PurchaseOrder_quotationId_fkey" FOREIGN KEY ("quotationId") REFERENCES "Quotation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QualityCheckReport" ADD CONSTRAINT "QualityCheckReport_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseOrderItem" ADD CONSTRAINT "PurchaseOrderItem_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderMilestone" ADD CONSTRAINT "OrderMilestone_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderEvent" ADD CONSTRAINT "OrderEvent_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sample" ADD CONSTRAINT "Sample_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConversationReadState" ADD CONSTRAINT "ConversationReadState_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentTransaction" ADD CONSTRAINT "PaymentTransaction_paymentMilestoneId_fkey" FOREIGN KEY ("paymentMilestoneId") REFERENCES "PaymentMilestone"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentPlan" ADD CONSTRAINT "PaymentPlan_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "PurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentMilestone" ADD CONSTRAINT "PaymentMilestone_paymentPlanId_fkey" FOREIGN KEY ("paymentPlanId") REFERENCES "PaymentPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierPaymentProfile" ADD CONSTRAINT "SupplierPaymentProfile_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentRefund" ADD CONSTRAINT "PaymentRefund_paymentTransactionId_fkey" FOREIGN KEY ("paymentTransactionId") REFERENCES "PaymentTransaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierTestimonial" ADD CONSTRAINT "SupplierTestimonial_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

