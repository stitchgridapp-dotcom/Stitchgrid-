"use client";

import { useState } from "react";
import Link from "next/link";
import { complianceService } from "@/services/compliance.service";

export default function ReportIpPage() {
  const [reporterName, setReporterName] = useState("");
  const [reporterEmail, setReporterEmail] = useState("");
  const [reportType, setReportType] = useState<"COPYRIGHT" | "TRADEMARK" | "COUNTERFEIT">("COPYRIGHT");
  const [targetType, setTargetType] = useState<"CATALOG_ITEM" | "SUPPLIER_REEL" | "TRENDY_COLLECTION" | "ORGANIZATION">("CATALOG_ITEM");
  const [targetId, setTargetId] = useState("");
  const [workDescription, setWorkDescription] = useState("");
  const [ownershipProofUrl, setOwnershipProofUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resultRef, setResultRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res: any = await complianceService.createCopyrightReport({
        reporterName,
        reporterEmail,
        reportType,
        targetType,
        targetId,
        workDescription,
        ownershipProofUrl: ownershipProofUrl.trim() || undefined,
      });
      setResultRef(res?.data?.report?.referenceNumber || "SUBMITTED");
    } catch (err: any) {
      setError(err?.message || "Unable to submit IP infringement report.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#FDFCF8] px-4 py-10 text-[#17181C] sm:px-6">
      <div className="mx-auto max-w-2xl rounded-2xl border border-[#E9DCCB] bg-white p-6 shadow-sm sm:p-8">
        <Link href="/legal/copyright-infringement-policy" className="text-sm font-semibold text-[#B87409]">
          ← Copyright Infringement Reporting Policy
        </Link>
        <h1 className="mt-4 text-2xl font-bold">Report Copyright, Trademark, or Counterfeit Infringement</h1>
        <p className="mt-2 text-sm text-slate-600">
          Submit a takedown request under the Copyright Act, 1957 and IT (Intermediary Guidelines) Rules, 2021.
        </p>

        {resultRef ? (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="font-semibold">Report Received</p>
            <p className="mt-1">Reference Number: <strong>{resultRef}</strong></p>
            <p className="mt-1">Our compliance team has preserved an evidence snapshot and will review your claim.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Your Full Name *</label>
                <input required value={reporterName} onChange={(e) => setReporterName(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E9DCCB] px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Contact Email *</label>
                <input type="email" required value={reporterEmail} onChange={(e) => setReporterEmail(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E9DCCB] px-3 py-2 text-sm" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Infringement Type *</label>
                <select value={reportType} onChange={(e) => setReportType(e.target.value as any)} className="mt-1 w-full rounded-xl border border-[#E9DCCB] px-3 py-2 text-sm">
                  <option value="COPYRIGHT">Copyright</option>
                  <option value="TRADEMARK">Trademark</option>
                  <option value="COUNTERFEIT">Counterfeit Product</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Content Type *</label>
                <select value={targetType} onChange={(e) => setTargetType(e.target.value as any)} className="mt-1 w-full rounded-xl border border-[#E9DCCB] px-3 py-2 text-sm">
                  <option value="CATALOG_ITEM">Product / Catalog Item</option>
                  <option value="SUPPLIER_REEL">Supplier Reel</option>
                  <option value="TRENDY_COLLECTION">Trendy Collection</option>
                  <option value="ORGANIZATION">Supplier Profile</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Target Listing / Item ID *</label>
              <input required value={targetId} onChange={(e) => setTargetId(e.target.value)} placeholder="e.g. clx..." className="mt-1 w-full rounded-xl border border-[#E9DCCB] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Description of Original Work &amp; Infringement *</label>
              <textarea required minLength={10} rows={4} value={workDescription} onChange={(e) => setWorkDescription(e.target.value)} className="mt-1 w-full rounded-xl border border-[#E9DCCB] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Ownership Proof URL (Optional)</label>
              <input value={ownershipProofUrl} onChange={(e) => setOwnershipProofUrl(e.target.value)} placeholder="https://..." className="mt-1 w-full rounded-xl border border-[#E9DCCB] px-3 py-2 text-sm" />
            </div>
            <button disabled={submitting} type="submit" className="w-full rounded-xl bg-[#D68B0E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#B87409] disabled:opacity-60">
              {submitting ? "Submitting Report..." : "Submit Takedown Notice"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
