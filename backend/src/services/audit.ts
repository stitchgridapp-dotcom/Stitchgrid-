import { Request } from "express";
import { prisma } from "../config/prisma";
import { COMPLIANCE_SLA } from "../config/legal";

export async function audit(
  action: string,
  entityType: string,
  entityId?: string,
  actorUserId?: string,
  organizationId?: string,
  metadata?: object,
  req?: Request
) {
  const retentionUntil = new Date(Date.now() + COMPLIANCE_SLA.CERTIN_LOG_RETENTION_DAYS * 86400000);
  const ipAddress = req
    ? (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() || req.ip || req.socket?.remoteAddress
    : undefined;
  const userAgent = req ? (req.get("user-agent") || "").slice(0, 500) || undefined : undefined;

  await prisma.auditLog.create({
    data: {
      action,
      entityType,
      entityId,
      actorUserId,
      organizationId,
      metadata,
      ipAddress,
      userAgent,
      retentionUntil,
    },
  });
}