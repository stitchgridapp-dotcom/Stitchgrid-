"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { complianceService } from "@/services/compliance.service";

export default function PrivacyRightsPage() {
  const [consents, setConsents] = useState<any[]>([]);
  const [privacyRequests, setPrivacyRequests] = useState<any[]>([]);
  const [grievances, setGrievances] = useState<any[]>([]);
  const [dataExport, setDataExport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [reqType, setReqType] = useState<"ACCESS" | "CORRECTION" | "ERASURE" | "WITHDRAWAL" | "GRIEVANCE">("ACCESS");
  const [reqDetails, setReqDetails] = useState("");
  const [grvCategory, setGrvCategory] = useState("Order / Delivery");
  const [grvSubject, setGrvSubject] = useState("");
  const [grvDescription, setGrvDescription] = useState("");

  async function loadAll() {
    setLoading(true);
    try {
      const [cRes, pRes, gRes]: any[] = await Promise.all([
        complianceService.getMyConsents(),
        complianceService.listMyPrivacyRequests(),
        complianceService.listMyGrievances(),
      ]);
      setConsents(cRes?.data?.consents || []);
      setPrivacyRequests(pRes?.data?.requests || []);
      setGrievances(gRes?.data?.grievances || []);
    } catch (err: any) {
      setError(err?.message || "Please sign in to manage your privacy rights and grievances.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function handleConsentToggle(purpose: "MARKETING_COMMUNICATIONS" | "PROMOTIONAL_NOTIFICATIONS", currentlyActive: boolean) {
    setError(null);
    setMessage(null);
    try {
      if (currentlyActive) {
        await complianceService.withdrawConsent(purpose, "Withdrawn by user in Privacy Center");
        setMessage(`Withdrawn consent for ${purpose.replace(/_/g, " ").toLowerCase()}.`);
      } else {
        await complianceService.grantOptionalConsent(purpose);
        setMessage(`Opted in to ${purpose.replace(/_/g, " ").toLowerCase()}.`);
      }
      await loadAll();
    } catch (err: any) {
      setError(err?.message || "Could not update consent preference.");
    }
  }

  async function handlePrivacySubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const res: any = await complianceService.createPrivacyRequest(reqType, reqDetails || undefined);
      if (res?.data?.dataExport) setDataExport(res.data.dataExport);
      setMessage(`Privacy request submitted (${res?.data?.request?.referenceNumber}).`);
      setReqDetails("");
      await loadAll();
    } catch (err: any) {
      setError(err?.message || "Could not submit privacy request.");
    }
  }

  async function handleGrievanceSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      const res: any = await complianceService.createGrievance({
        category: grvCategory,
        subject: grvSubject,
        description: grvDescription,
      });
      setMessage(res?.data?.message || "Grievance submitted.");
      setGrvSubject("");
      setGrvDescription("");
      await loadAll();
    } catch (err: any) {
      setError(err?.message || "Could not submit grievance.");
    }
  }

  const isPurposeActive = (purpose: string) =>
    consents.some((c) => c.purpose === purpose && c.granted && !c.withdrawnAt);

  return (
    <main className="min-h-screen bg-[#FDFCF8] px-4 py-8 text-[#17181C] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/buyer/account" className="text-xs font-semibold text-[#B87409]">← Back to Account</Link>
            <h1 className="mt-2 text-2xl font-bold">Privacy Rights &amp; Grievance Center</h1>
            <p className="text-sm text-slate-600">
              Manage your DPDP Act, 2023 consent preferences, data requests, and Consumer Protection grievances.
            </p>
          </div>
          <Link href="/privacy-policy" className="rounded-xl border border-[#E9DCCB] bg-white px-3 py-2 text-xs font-semibold hover:border-[#D68B0E]">
            View Privacy Policy
          </Link>
        </div>

        {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{message}</div>}
        {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        {/* Optional Consent Preferences */}
        <section className="rounded-2xl border border-[#E9DCCB] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Optional Communication Consents</h2>
          <p className="mt-1 text-xs text-slate-500">You may withdraw optional consents at any time without affecting core marketplace access.</p>
          <div className="mt-4 space-y-3">
            {(["MARKETING_COMMUNICATIONS", "PROMOTIONAL_NOTIFICATIONS"] as const).map((purpose) => {
              const active = isPurposeActive(purpose);
              return (
                <div key={purpose} className="flex items-center justify-between rounded-xl border border-[#E9DCCB] p-3">
                  <div>
                    <p className="text-sm font-semibold">{purpose === "MARKETING_COMMUNICATIONS" ? "Marketing Communications" : "Promotional Notifications"}</p>
                    <p className="text-xs text-slate-500">Status: {active ? "Opted In" : "Not Opted In / Withdrawn"}</p>
                  </div>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleConsentToggle(purpose, active)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${active ? "bg-slate-100 text-slate-800 hover:bg-slate-200" : "bg-[#D68B0E] text-white hover:bg-[#B87409]"}`}
                  >
                    {active ? "Withdraw Consent" : "Opt In"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* DPDP Privacy Request */}
        <section className="rounded-2xl border border-[#E9DCCB] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">DPDP Data Principal Rights Request</h2>
          <form onSubmit={handlePrivacySubmit} className="mt-4 space-y-3">
            <select value={reqType} onChange={(e) => setReqType(e.target.value as any)} className="w-full rounded-xl border border-[#E9DCCB] px-3 py-2 text-sm">
              <option value="ACCESS">Access My Personal Data (Instant Export)</option>
              <option value="CORRECTION">Correction of Inaccurate Personal Data</option>
              <option value="ERASURE">Erasure of Eligible Personal Data</option>
              <option value="WITHDRAWAL">Consent Withdrawal Record</option>
              <option value="GRIEVANCE">Data Protection Grievance</option>
            </select>
            <textarea
              rows={3}
              value={reqDetails}
              onChange={(e) => setReqDetails(e.target.value)}
              placeholder="Provide details (required for correction or erasure requests)..."
              className="w-full rounded-xl border border-[#E9DCCB] px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-xl bg-[#D68B0E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B87409]">
              Submit Privacy Request
            </button>
          </form>

          {dataExport && (
            <div className="mt-4 rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-700">Personal Data Export (JSON)</p>
              <pre className="mt-2 max-h-60 overflow-auto text-[11px] text-slate-700">{JSON.stringify(dataExport, null, 2)}</pre>
            </div>
          )}

          {privacyRequests.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Your Privacy Requests</p>
              {privacyRequests.map((r) => (
                <div key={r.id} className="rounded-xl border border-[#E9DCCB] p-3 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{r.referenceNumber} · {r.requestType}</span>
                    <span className="text-[#B87409]">{r.status}</span>
                  </div>
                  {r.retentionHoldReason && <p className="mt-1 text-amber-800">{r.retentionHoldReason}</p>}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Consumer Grievance Redressal */}
        <section className="rounded-2xl border border-[#E9DCCB] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Consumer Grievance Redressal (48h Ack / 30-Day SLA)</h2>
          <form onSubmit={handleGrievanceSubmit} className="mt-4 space-y-3">
            <select value={grvCategory} onChange={(e) => setGrvCategory(e.target.value)} className="w-full rounded-xl border border-[#E9DCCB] px-3 py-2 text-sm">
              <option>Order / Delivery</option>
              <option>Payment / Refund</option>
              <option>Product Quality / Misrepresentation</option>
              <option>Supplier Conduct</option>
              <option>Privacy / Security</option>
            </select>
            <input required value={grvSubject} onChange={(e) => setGrvSubject(e.target.value)} placeholder="Subject" className="w-full rounded-xl border border-[#E9DCCB] px-3 py-2 text-sm" />
            <textarea required minLength={10} rows={3} value={grvDescription} onChange={(e) => setGrvDescription(e.target.value)} placeholder="Describe your grievance..." className="w-full rounded-xl border border-[#E9DCCB] px-3 py-2 text-sm" />
            <button type="submit" className="rounded-xl bg-[#17181C] px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
              Submit Grievance Ticket
            </button>
          </form>

          {grievances.length > 0 && (
            <div className="mt-4 space-y-2">
              {grievances.map((g) => (
                <div key={g.id} className="rounded-xl border border-[#E9DCCB] p-3 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{g.referenceNumber} · {g.subject}</span>
                    <span className="text-[#B87409]">{g.status}</span>
                  </div>
                  <p className="mt-1 text-slate-600">{g.description}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
