import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils/http";
import { prisma } from "../config/prisma";

export type AuthUser = { userId: string; organizationId?: string; role?: string; sid?: string };
declare global { namespace Express { interface Request { auth?: AuthUser } } }

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return next(new AppError(401, "Authentication required", "UNAUTHENTICATED"));
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as AuthUser;
    if (!payload?.userId) return next(new AppError(401, "Invalid access token", "INVALID_TOKEN"));
    const account = await prisma.user.findUnique({ where: { id: payload.userId }, select: { isActive: true, isDeleted: true } });
    if (!account?.isActive || account.isDeleted) return next(new AppError(401, "Account is inactive or no longer available", "ACCOUNT_INACTIVE"));
    if (!payload.sid) return next(new AppError(401, "Session is no longer valid. Please sign in again.", "SESSION_INVALID"));
    const session = await prisma.refreshToken.findFirst({ where: { id: payload.sid, userId: payload.userId, revokedAt: null, expiresAt: { gt: new Date() } }, select: { id: true } });
    if (!session) return next(new AppError(401, "Session has expired or been revoked. Please sign in again.", "SESSION_REVOKED"));

    // A signed JWT is not sufficient after an organization membership is disabled.
    // Re-check the selected workspace membership so revoked Buyer/Supplier/Admin access
    // stops working immediately instead of waiting for token expiry.
    if (payload.organizationId && payload.role) {
      const membership = await prisma.organizationMember.findFirst({
        where: {
          userId: payload.userId,
          organizationId: payload.organizationId,
          role: payload.role as any,
          isActive: true,
        },
        select: { id: true },
      });
      if (!membership) return next(new AppError(403, "Your workspace access has been revoked", "MEMBERSHIP_ACCESS_REVOKED"));
    }
    req.auth = payload;
    next();
  } catch {
    next(new AppError(401, "Invalid or expired access token", "INVALID_TOKEN"));
  }
}

export async function optionalAuthenticate(req: Request, _res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as AuthUser;
    if (payload?.userId) {
      const account = await prisma.user.findUnique({ where: { id: payload.userId }, select: { isActive: true, isDeleted: true } });
      let hasActiveMembership = true;
      const session = payload.sid ? await prisma.refreshToken.findFirst({ where: { id: payload.sid, userId: payload.userId, revokedAt: null, expiresAt: { gt: new Date() } }, select: { id: true } }) : null;
      const hasActiveSession = Boolean(session);
      if (payload.organizationId && payload.role) {
        const membership = await prisma.organizationMember.findFirst({
          where: {
            userId: payload.userId,
            organizationId: payload.organizationId,
            role: payload.role as any,
            isActive: true,
          },
          select: { id: true },
        });
        hasActiveMembership = Boolean(membership);
      }
      if (account?.isActive && !account.isDeleted && hasActiveSession && hasActiveMembership) {
        req.auth = payload;
      }
    }
  } catch {
    // Soft ignore for optional auth endpoints
  }
  next();
}
export function requireRole(...roles: string[]) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth?.role || !roles.includes(req.auth.role)) return next(new AppError(403, "Insufficient permission", "FORBIDDEN"));
    if (req.auth.role === "ADMIN" && roles.includes("ADMIN")) {
      try {
        const [user, membership] = await Promise.all([
          prisma.user.findUnique({ where: { id: req.auth.userId }, select: { isActive: true, isDeleted: true } }),
          prisma.organizationMember.findFirst({
            where: { userId: req.auth.userId, role: "ADMIN", isActive: true, ...(req.auth.organizationId ? { organizationId: req.auth.organizationId } : {}) },
            select: { id: true }
          })
        ]);
        if (!user?.isActive || !membership) return next(new AppError(403, "Active administrator membership required", "ADMIN_ACCESS_REVOKED"));
      } catch (error) { return next(error); }
    }
    next();
  };
}