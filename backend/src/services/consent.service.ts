import { Request } from "express";
import { prisma } from "../config/prisma";
import { LEGAL_POLICIES } from "../config/legal";

export type ConsentInput = {
  acceptedTerms: boolean;
  acceptedPrivacy: boolean;
  marketingConsent?: boolean;
  promotionalNotificationsConsent?: boolean;
  policyVersion?: string;
};

export type AgeEligibilityInput = {
  declared18Plus: boolean;
  birthYear?: number;
};

function getClientMeta(req?: Request) {
  if (!req) return { ipAddress: undefined, userAgent: undefined };
  const ipAddress =
    (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() ||
    req.ip ||
    req.socket?.remoteAddress ||
    undefined;
  const userAgent = (req.get("user-agent") || "").slice(0, 500) || undefined;
  return { ipAddress, userAgent };
}

export function getActivePolicyVersion(policyKey: string): string {
  return LEGAL_POLICIES.find((p) => p.key === policyKey)?.version || "2.0.0";
}

export function validateAdultEligibility(input: AgeEligibilityInput): void {
  if (!input.declared18Plus) {
    throw new Error("AGE_UNDER_18_RESTRICTED");
  }
  if (input.birthYear !== undefined) {
    const currentYear = new Date().getFullYear();
    if (currentYear - input.birthYear < 18) {
      throw new Error("AGE_UNDER_18_RESTRICTED");
    }
  }
}

export async function recordRegistrationConsents(params: {
  userId: string;
  organizationId?: string;
  source: string;
  consents: ConsentInput;
  ageEligibility: AgeEligibilityInput;
  req?: Request;
}) {
  const { ipAddress, userAgent } = getClientMeta(params.req);
  const termsVersion = params.consents.policyVersion || getActivePolicyVersion("terms-and-conditions");
  const privacyVersion = params.consents.policyVersion || getActivePolicyVersion("privacy-policy");

  const records = [
    {
      userId: params.userId,
      organizationId: params.organizationId,
      policyKey: "terms-and-conditions",
      policyVersion: termsVersion,
      purpose: "PLATFORM_TERMS_ACCEPTANCE",
      lawfulBasis: "CONTRACT",
      source: params.source,
      granted: Boolean(params.consents.acceptedTerms),
      ipAddress,
      userAgent,
    },
    {
      userId: params.userId,
      organizationId: params.organizationId,
      policyKey: "privacy-policy",
      policyVersion: privacyVersion,
      purpose: "PERSONAL_DATA_PROCESSING",
      lawfulBasis: "CONSENT",
      source: params.source,
      granted: Boolean(params.consents.acceptedPrivacy),
      ipAddress,
      userAgent,
    },
    {
      userId: params.userId,
      organizationId: params.organizationId,
      policyKey: "privacy-policy",
      policyVersion: privacyVersion,
      purpose: "MARKETING_COMMUNICATIONS",
      lawfulBasis: "CONSENT",
      source: params.source,
      granted: Boolean(params.consents.marketingConsent),
      ipAddress,
      userAgent,
    },
    {
      userId: params.userId,
      organizationId: params.organizationId,
      policyKey: "privacy-policy",
      policyVersion: privacyVersion,
      purpose: "PROMOTIONAL_NOTIFICATIONS",
      lawfulBasis: "CONSENT",
      source: params.source,
      granted: Boolean(params.consents.promotionalNotificationsConsent),
      ipAddress,
      userAgent,
    },
  ];

  await prisma.$transaction([
    prisma.consentRecord.createMany({ data: records }),
    prisma.ageEligibilityRecord.upsert({
      where: { userId: params.userId },
      create: {
        userId: params.userId,
        declared18Plus: params.ageEligibility.declared18Plus,
        birthYear: params.ageEligibility.birthYear,
        verificationMethod: params.ageEligibility.birthYear ? "SELF_DECLARATION_WITH_BIRTH_YEAR" : "SELF_DECLARATION",
        status: "VERIFIED_ADULT",
        verifiedAt: new Date(),
        ipAddress,
        source: params.source,
      },
      update: {
        declared18Plus: params.ageEligibility.declared18Plus,
        birthYear: params.ageEligibility.birthYear,
        verifiedAt: new Date(),
        ipAddress,
        source: params.source,
      },
    }),
  ]);
}

export async function recordCheckoutConsent(params: {
  userId: string;
  organizationId?: string;
  source: string;
  purpose: string;
  req?: Request;
}) {
  const { ipAddress, userAgent } = getClientMeta(params.req);
  await prisma.consentRecord.create({
    data: {
      userId: params.userId,
      organizationId: params.organizationId,
      policyKey: "buyer-agreement",
      policyVersion: getActivePolicyVersion("buyer-agreement"),
      purpose: params.purpose,
      lawfulBasis: "CONTRACT",
      source: params.source,
      granted: true,
      ipAddress,
      userAgent,
    },
  });
}

export async function withdrawUserConsent(params: {
  userId: string;
  purpose: string;
  reason?: string;
  source: string;
  req?: Request;
}) {
  const { ipAddress } = getClientMeta(params.req);
  const latest = await prisma.consentRecord.findFirst({
    where: { userId: params.userId, purpose: params.purpose, granted: true, withdrawnAt: null },
    orderBy: { grantedAt: "desc" },
  });
  if (!latest) return null;

  return prisma.$transaction(async (tx) => {
    const updated = await tx.consentRecord.update({
      where: { id: latest.id },
      data: { withdrawnAt: new Date() },
    });
    await tx.consentWithdrawal.create({
      data: {
        consentRecordId: latest.id,
        userId: params.userId,
        policyKey: latest.policyKey,
        purpose: latest.purpose,
        reason: params.reason,
        source: params.source,
        ipAddress,
      },
    });
    return updated;
  });
}
