import { env } from "../config/env";
import { AppError } from "../utils/http";

export async function verifyRecaptchaIfConfigured(token?: string, remoteIp?: string): Promise<void> {
  if (!env.RECAPTCHA_SECRET_KEY) return;
  if (!token || token.trim().length < 10) {
    throw new AppError(400, "Bot protection verification is required. Please complete the challenge.", "RECAPTCHA_REQUIRED");
  }

  const body = new URLSearchParams({
    secret: env.RECAPTCHA_SECRET_KEY,
    response: token.trim(),
    ...(remoteIp ? { remoteip: remoteIp } : {}),
  });

  const resp = await fetch("https://www.google.com/recaptcha/api/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    signal: AbortSignal.timeout(6000),
  });
  if (!resp.ok) {
    throw new AppError(502, "Unable to verify bot protection token. Please try again.", "RECAPTCHA_VERIFY_FAILED");
  }
  const data = (await resp.json()) as { success?: boolean; score?: number };
  if (!data.success || (typeof data.score === "number" && data.score < env.RECAPTCHA_MIN_SCORE)) {
    throw new AppError(403, "Automated request detected. Please try again.", "RECAPTCHA_REJECTED");
  }
}
