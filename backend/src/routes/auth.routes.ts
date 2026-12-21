import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  signup,
  login,
  googleLogin,
  completeGoogleOnboarding,
  switchContext,
  me,
  updateProfile,
  forgotPassword,
  resetPassword,
  refreshSession,
  logout,
  legacyVerifyOtp,
  legacyResendOtp,
} from "../controllers/auth.controller";
import { authenticate } from "../middleware/auth";

const router = Router();

// Dedicated rate limiter for authentication endpoints: max 30 requests per 1 minute per IP.
// Keep this stricter than the general API limiter to slow credential stuffing and signup abuse.
const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      message: "Too many authentication requests from this IP. Please try again in 1 minute.",
      code: "RATE_LIMITED",
    },
  },
  skip: (req) => req.method === "OPTIONS" || process.env.NODE_ENV === "test",
});

router.post("/signup", authLimiter, signup);
router.post("/login", authLimiter, login);
router.post("/google", authLimiter, googleLogin);
router.post("/google/onboarding", authenticate, completeGoogleOnboarding);
const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, error: { message: "Too many password reset attempts. Please try again later.", code: "PASSWORD_RESET_RATE_LIMITED" } },
  skip: (req) => req.method === "OPTIONS" || process.env.NODE_ENV === "test",
});

router.post("/forgot-password", passwordResetLimiter, forgotPassword);
router.post("/reset-password", passwordResetLimiter, resetPassword);
router.post("/refresh", authLimiter, refreshSession);
router.post("/logout", authenticate, logout);
router.post("/switch-context", authenticate, switchContext);
router.get("/me", authenticate, me);
router.patch("/profile", authenticate, updateProfile);

// Deprecated routes kept to avoid 404s for cached or legacy clients
router.post("/verify-otp", authLimiter, legacyVerifyOtp);
router.post("/resend-otp", authLimiter, legacyResendOtp);

export default router;
