"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { api } from "@/services/api";

function ResetPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => setToken(params.get("token") || ""), [params]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!token) return setMessage("This password reset link is invalid. Request a new one.");
    if (password.length < 10) return setMessage("Password must be at least 10 characters.");
    if (password !== confirmPassword) return setMessage("Passwords do not match.");
    setLoading(true);
    try {
      const result = await api.post<{ message: string }>("/auth/reset-password", { token, newPassword: password });
      setMessage(result.message || "Password updated. Please sign in.");
      window.setTimeout(() => router.replace("/login"), 1800);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to reset password. Request a new link.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#FDFCF8] px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-[#E9DCCB] bg-white p-7 shadow-sm">
        <p className="mb-2 text-sm font-semibold tracking-wide text-[#D68B0E]">STITCHGRID</p>
        <h1 className="text-2xl font-semibold text-[#17181C]">Create a new password</h1>
        <p className="mt-2 text-sm text-gray-600">Choose a strong password with at least 10 characters.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-[#17181C]">New password
            <input required minLength={10} maxLength={128} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-[#E9DCCB] px-4 py-3 outline-none focus:border-[#D68B0E]" />
          </label>
          <label className="block text-sm font-medium text-[#17181C]">Confirm password
            <input required minLength={10} maxLength={128} type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-[#E9DCCB] px-4 py-3 outline-none focus:border-[#D68B0E]" />
          </label>
          {message && <p role="status" className="text-sm text-[#8A4B08]">{message}</p>}
          <button disabled={loading || !token} type="submit" className="w-full rounded-xl bg-[#D68B0E] px-4 py-3 font-semibold text-white disabled:opacity-50">{loading ? "Updating..." : "Reset password"}</button>
        </form>
      </section>
    </main>
  );
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#FDFCF8]" />}><ResetPasswordForm /></Suspense>;
}
