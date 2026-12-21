"use client";

import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { complianceService } from "@/services/compliance.service";

type TabKey = "GRIEVANCES" | "PRIVACY" | "CONSENTS" | "COPYRIGHT" | "INCIDENTS" | "DARK_PATTERNS" | "POLICIES";

const DARK_PATTERN_ITEMS = [
  { key: "noFalseUrgency", label: "No false urgency or fake countdown timers" },
  { key: "noBasketSneaking", label: "No basket sneaking or pre-added items" },
  { key: "noConfirmShaming", label: "No confirm shaming or manipulative copy" },
  { key: "noPreTickedCheckboxes", label: "No pre-ticked consent or remember-me checkboxes" },
  { key: "noHiddenCharges", label: "No hidden charges or drip pricing at checkout" },
  { key: "clearSponsoredLabels", label: "Sponsored listings clearly distinguished from organic results" },
  { key: "easyCancellationWithdrawal", label: "Transparent cancellation and consent withdrawal flows" },
];

export default function AdminCompliancePage() {
  const [tab, setTab] = useState<TabKey>("GRIEVANCES");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [grievances, setGrievances] = useState<any[]>([]);
  const [privacyRequests, setPrivacyRequests] = useState<any[]>([]);
  const [consents, setConsents] = useState<any[]>([]);
  const [ageRecords, setAgeRecords] = useState<any[]>([]);
  const [copyrightReports, setCopyrightReports] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [darkAudits, setDarkAudits] = useState<any[]>([]);
  const [policies, setPolicies] = useState<any[]>([]);

  // Forms
  const [incTitle, setIncTitle] = useState("");
  const [incSeverity, setIncSeverity] = useState<"LOW" | "MEDIUM" | "HIGH" | "CRITICAL">("HIGH");
  const [incCategory, setIncCategory] = useState("Unauthorized Access");
  const [incDesc, setIncDesc] = useState("");
  const [auditAuditor, setAuditAuditor] = useState("");
  const [auditChecks, setAuditChecks] = useState<Record<string, boolean>>({});

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const [g, p, c, cr, si, dp, pol]: any[] = await Promise.all([
        complianceService.adminListGrievances(),
        complianceService.adminListPrivacyRequests(),
        complianceService.adminListConsents(),
        complianceService.adminListCopyrightReports(),
        complianceService.adminListSecurityIncidents(),
        complianceService.adminListDarkPatternAudits(),
        complianceService.adminListPolicies(),
      ]);
      setGrievances(g?.data?.grievances || []);
      setPrivacyRequests(p?.data?.requests || []);
      setConsents(c?.data?.consents || []);
      setAgeRecords(c?.data?.ageRecords || []);
      setCopyrightReports(cr?.data?.reports || []);
      setIncidents(si?.data?.incidents || []);
      setDarkAudits(dp?.data?.audits || []);
      setPolicies(pol?.data?.policies || pol?.data?.defaults || []);
    } catch (err: any) {
      setError(err?.message || "Failed to load compliance dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function resolveGrievance(id: string) {
    const note = window.prompt("Enter grievance resolution note:");
    if (!note) return;
    await complianceService.adminUpdateGrievance(id, { status: "RESOLVED", resolutionNote: note });
    setMessage("Grievance marked resolved.");
    await loadAll();
  }

  async function completePrivacyRequest(id: string, status: "COMPLETED" | "PARTIALLY_COMPLETED" | "REJECTED") {
    const note = window.prompt(`Enter note for ${status}:`) || undefined;
    await complianceService.adminUpdatePrivacyRequest(id, { status, resolutionNote: note });
    setMessage(`Privacy request updated to ${status}.`);
    await loadAll();
  }

  async function reviewCopyright(id: string, status: "CONTENT_REMOVED" | "REJECTED", issueStrike: boolean) {
    const note = window.prompt("Enter review note:") || undefined;
    await complianceService.adminReviewCopyrightReport(id, { status, issueStrike, resolutionNote: note });
    setMessage(`Copyright report updated (${status}).`);
    await loadAll();
  }

  async function createIncident(e: React.FormEvent) {
    e.preventDefault();
    await complianceService.adminCreateSecurityIncident({
      title: incTitle,
      severity: incSeverity,
      category: incCategory,
      description: incDesc,
    });
    setIncTitle("");
    setIncDesc("");
    setMessage("CERT-In security incident logged with 6-hour reporting deadline.");
    await loadAll();
  }

  async function markIncidentReported(id: string) {
    const certInReference = window.prompt("Enter CERT-In acknowledgement/reference ID:") || undefined;
    await complianceService.adminUpdateSecurityIncident(id, { status: "REPORTED", certInReference });
    setMessage("Incident marked reported to CERT-In.");
    await loadAll();
  }

  async function submitDarkAudit(e: React.FormEvent) {
    e.preventDefault();
    await complianceService.adminCreateDarkPatternAudit({
      auditYear: new Date().getFullYear(),
      auditorName: auditAuditor,
      status: "CERTIFIED",
      checklistResults: auditChecks,
    });
    setAuditAuditor("");
    setMessage("Annual dark pattern self-audit recorded.");
    await loadAll();
  }

  const tabs: { key: TabKey; label: string }[] = [
    { key: "GRIEVANCES", label: `Grievances (${grievances.length})` },
    { key: "PRIVACY", label: `DPDP Requests (${privacyRequests.length})` },
    { key: "CONSENTS", label: `Consents & Age (${consents.length})` },
    { key: "COPYRIGHT", label: `IP / Copyright (${copyrightReports.length})` },
    { key: "INCIDENTS", label: `CERT-In Incidents (${incidents.length})` },
    { key: "DARK_PATTERNS", label: `Dark Pattern Audits (${darkAudits.length})` },
    { key: "POLICIES", label: `Policies (${policies.length})` },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#17181C]">Indian Legal &amp; Security Compliance</h1>
          <p className="text-sm text-slate-600">
            DPDP Act 2023, Consumer Protection (E-Commerce) Rules 2020 &amp; 2026, IT Rules 2021, and CERT-In 2022 oversight.
          </p>
        </div>

        {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{message}</div>}
        {error && <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                tab === t.key ? "bg-[#D68B0E] text-white" : "border border-[#E9DCCB] bg-white text-slate-700 hover:border-[#D68B0E]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="rounded-2xl border border-[#E9DCCB] bg-white p-8 text-sm text-slate-500">Loading compliance records...</div>
        ) : (
          <div className="rounded-2xl border border-[#E9DCCB] bg-white p-6 shadow-sm">
            {tab === "GRIEVANCES" && (
              <div className="space-y-3">
                <h2 className="text-lg font-semibold">Consumer Grievances (48h Ack / 30-Day Resolution SLA)</h2>
                {grievances.map((g) => (
                  <div key={g.id} className="rounded-xl border border-[#E9DCCB] p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">{g.referenceNumber} · {g.subject} ({g.category})</span>
                      <span className="rounded-full bg-[#F8E0C8] px-2.5 py-0.5 font-semibold">{g.status}</span>
                    </div>
                    <p className="mt-1 text-slate-600">{g.description}</p>
                    <p className="mt-1 text-slate-400">Resolution Due: {new Date(g.resolutionDueAt).toLocaleDateString("en-IN")}</p>
                    {g.status !== "RESOLVED" && (
                      <button onClick={() => resolveGrievance(g.id)} className="mt-2 rounded-lg bg-[#D68B0E] px-3 py-1 font-semibold text-white">
                        Resolve Grievance
                      </button>
                    )}
                  </div>
                ))}
                {grievances.length === 0 && <p className="text-sm text-slate-500">No grievance tickets recorded.</p>}
              </div>
            )}

            {tab === "PRIVACY" && (
              <div className="space-y-3">
                <h2 className="text-lg font-semibold">DPDP Privacy Requests</h2>
                {privacyRequests.map((r) => (
                  <div key={r.id} className="rounded-xl border border-[#E9DCCB] p-4 text-xs">
                    <div className="flex justify-between font-bold">
                      <span>{r.referenceNumber} · {r.requestType}</span>
                      <span>{r.status}</span>
                    </div>
                    <p className="mt-1 text-slate-600">User: {r.user?.email || r.userId}</p>
                    {r.retentionHoldReason && <p className="mt-1 text-amber-800">Retention Hold: {r.retentionHoldReason}</p>}
                    <div className="mt-2 flex gap-2">
                      <button onClick={() => completePrivacyRequest(r.id, "COMPLETED")} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-white">Complete</button>
                      <button onClick={() => completePrivacyRequest(r.id, "PARTIALLY_COMPLETED")} className="rounded-lg bg-amber-600 px-2.5 py-1 text-white">Partial (Tax Hold)</button>
                      <button onClick={() => completePrivacyRequest(r.id, "REJECTED")} className="rounded-lg bg-rose-600 px-2.5 py-1 text-white">Reject</button>
                    </div>
                  </div>
                ))}
                {privacyRequests.length === 0 && <p className="text-sm text-slate-500">No privacy requests recorded.</p>}
              </div>
            )}

            {tab === "CONSENTS" && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Consent Audit Logs &amp; 18+ Age Eligibility ({ageRecords.length} verified adults)</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E9DCCB] text-slate-500">
                        <th className="py-2">User</th>
                        <th>Purpose</th>
                        <th>Policy Version</th>
                        <th>Source</th>
                        <th>Granted</th>
                        <th>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {consents.map((c) => (
                        <tr key={c.id} className="border-b border-slate-100">
                          <td className="py-2">{c.user?.email || c.userId}</td>
                          <td>{c.purpose}</td>
                          <td>{c.policyVersion}</td>
                          <td>{c.source}</td>
                          <td>{c.withdrawnAt ? "Withdrawn" : c.granted ? "Yes" : "No"}</td>
                          <td>{new Date(c.grantedAt).toLocaleString("en-IN")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === "COPYRIGHT" && (
              <div className="space-y-3">
                <h2 className="text-lg font-semibold">IP, Trademark &amp; Copyright Takedown Reports</h2>
                {copyrightReports.map((r) => (
                  <div key={r.id} className="rounded-xl border border-[#E9DCCB] p-4 text-xs">
                    <div className="flex justify-between font-bold">
                      <span>{r.referenceNumber} · {r.reportType} ({r.targetType}: {r.targetId})</span>
                      <span>{r.status}</span>
                    </div>
                    <p className="mt-1 text-slate-600">{r.workDescription}</p>
                    <div className="mt-2 flex gap-2">
                      <button onClick={() => reviewCopyright(r.id, "CONTENT_REMOVED", true)} className="rounded-lg bg-rose-600 px-2.5 py-1 text-white">Remove Content &amp; Issue Strike</button>
                      <button onClick={() => reviewCopyright(r.id, "REJECTED", false)} className="rounded-lg bg-slate-600 px-2.5 py-1 text-white">Reject Claim</button>
                    </div>
                  </div>
                ))}
                {copyrightReports.length === 0 && <p className="text-sm text-slate-500">No IP/copyright reports submitted.</p>}
              </div>
            )}

            {tab === "INCIDENTS" && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold">CERT-In Cyber Security Incident Tracker (6-Hour Reporting SLA)</h2>
                <form onSubmit={createIncident} className="grid gap-3 rounded-xl border border-[#E9DCCB] bg-[#FDFCF8] p-4 sm:grid-cols-2">
                  <input required value={incTitle} onChange={(e) => setIncTitle(e.target.value)} placeholder="Incident Title" className="rounded-lg border border-[#E9DCCB] px-3 py-2 text-xs" />
                  <select value={incSeverity} onChange={(e) => setIncSeverity(e.target.value as any)} className="rounded-lg border border-[#E9DCCB] px-3 py-2 text-xs">
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="CRITICAL">CRITICAL</option>
                  </select>
                  <input required value={incCategory} onChange={(e) => setIncCategory(e.target.value)} placeholder="Category (e.g. Data Breach, DDoS)" className="rounded-lg border border-[#E9DCCB] px-3 py-2 text-xs sm:col-span-2" />
                  <textarea required minLength={10} value={incDesc} onChange={(e) => setIncDesc(e.target.value)} placeholder="Incident details & affected systems..." className="rounded-lg border border-[#E9DCCB] px-3 py-2 text-xs sm:col-span-2" />
                  <button type="submit" className="rounded-lg bg-[#17181C] px-4 py-2 text-xs font-semibold text-white sm:w-fit">Log Security Incident</button>
                </form>
                {incidents.map((inc) => (
                  <div key={inc.id} className="rounded-xl border border-[#E9DCCB] p-4 text-xs">
                    <div className="flex justify-between font-bold">
                      <span>{inc.referenceNumber} · [{inc.severity}] {inc.title}</span>
                      <span>{inc.status}</span>
                    </div>
                    <p className="mt-1 text-slate-600">{inc.description}</p>
                    <p className="mt-1 text-rose-700">6-Hour CERT-In Due: {new Date(inc.certInDueAt).toLocaleString("en-IN")}</p>
                    {inc.status !== "REPORTED" && (
                      <button onClick={() => markIncidentReported(inc.id)} className="mt-2 rounded-lg bg-[#D68B0E] px-3 py-1 font-semibold text-white">
                        Mark Reported to CERT-In
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {tab === "DARK_PATTERNS" && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Annual Dark Pattern Self-Audit (E-Commerce Amendment Rules, 2026)</h2>
                <form onSubmit={submitDarkAudit} className="space-y-3 rounded-xl border border-[#E9DCCB] bg-[#FDFCF8] p-4 text-xs">
                  <input required value={auditAuditor} onChange={(e) => setAuditAuditor(e.target.value)} placeholder="Auditor / Compliance Officer Name" className="w-full rounded-lg border border-[#E9DCCB] px-3 py-2" />
                  <div className="space-y-2">
                    {DARK_PATTERN_ITEMS.map((item) => (
                      <label key={item.key} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={Boolean(auditChecks[item.key])}
                          onChange={(e) => setAuditChecks((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                        />
                        <span>{item.label}</span>
                      </label>
                    ))}
                  </div>
                  <button type="submit" className="rounded-lg bg-[#D68B0E] px-4 py-2 font-semibold text-white">Record Self-Audit Certification</button>
                </form>
                {darkAudits.map((a) => (
                  <div key={a.id} className="rounded-xl border border-[#E9DCCB] p-3 text-xs">
                    <strong>{a.auditYear}</strong> · Auditor: {a.auditorName} · Status: {a.status}
                  </div>
                ))}
              </div>
            )}

            {tab === "POLICIES" && (
              <div className="space-y-2">
                <h2 className="text-lg font-semibold">Published Legal Policy Versions</h2>
                {policies.map((p: any) => (
                  <div key={p.key || p.id} className="flex items-center justify-between rounded-xl border border-[#E9DCCB] p-3 text-xs">
                    <span className="font-semibold">{p.title} ({p.key || p.policyKey})</span>
                    <span className="text-[#B87409]">v{p.version}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
