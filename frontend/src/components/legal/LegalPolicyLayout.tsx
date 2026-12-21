"use client";

import Link from "next/link";
import { LEGAL_ENTITY_PLACEHOLDERS, LEGAL_POLICIES_LIST, LegalPolicyDoc } from "@/constants/legal";

export function LegalPolicyLayout({ policy }: { policy: LegalPolicyDoc }) {
  return (
    <main className="min-h-screen bg-[#FDFCF8] px-4 py-8 text-[#17181C] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="text-sm font-semibold text-[#B87409] hover:text-[#17181C]">
            ← Back to STITCHGRID
          </Link>
          <div className="flex flex-wrap gap-3 text-xs font-medium">
            <Link href="/buyer/privacy-rights" className="rounded-lg border border-[#E9DCCB] bg-white px-3 py-1.5 hover:border-[#D68B0E]">
              Privacy &amp; Grievance Center
            </Link>
            <Link href="/legal/report-ip" className="rounded-lg border border-[#E9DCCB] bg-white px-3 py-1.5 hover:border-[#D68B0E]">
              Report IP / Copyright Infringement
            </Link>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          {/* Policy Directory */}
          <aside className="rounded-2xl border border-[#E9DCCB] bg-white p-4 shadow-sm lg:sticky lg:top-6 lg:h-fit">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-[#B87409]">
              Legal &amp; Compliance
            </p>
            <nav aria-label="Legal policies" className="flex flex-col gap-1">
              {LEGAL_POLICIES_LIST.map((item) => {
                const active = item.key === policy.key;
                return (
                  <Link
                    key={item.key}
                    href={item.path}
                    className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                      active
                        ? "bg-[#F8E0C8] font-semibold text-[#17181C]"
                        : "text-slate-600 hover:bg-[#FDFCF8] hover:text-[#17181C]"
                    }`}
                  >
                    {item.title}
                  </Link>
                );
              })}
            </nav>
          </aside>

          {/* Policy Document */}
          <div className="space-y-5">
            <header className="rounded-2xl border border-[#E9DCCB] bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#B87409]">
                <span className="uppercase tracking-[0.16em]">STITCHGRID LEGAL</span>
                <span className="rounded-full bg-[#F8E0C8] px-2.5 py-0.5 text-[#17181C]">
                  Version {policy.version}
                </span>
                <span className="text-slate-500">Effective: {policy.effectiveDate}</span>
              </div>
              <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{policy.title}</h1>
              <p className="mt-3 text-sm leading-6 text-slate-600">{policy.summary}</p>
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-5 text-amber-950">
                <strong>Legal Review Notice:</strong> Entity-specific placeholders (such as CIN, GSTIN, registered
                address, and officer details) are marked for configuration and should be reviewed by an India-based
                legal professional prior to final commercial publication.
              </div>
            </header>

            {policy.sections.map((section) => (
              <section
                key={section.title}
                className="rounded-2xl border border-[#E9DCCB] bg-white p-6 shadow-sm sm:p-8"
              >
                <h2 className="text-lg font-semibold text-[#17181C]">{section.title}</h2>
                <ul className="mt-4 space-y-3">
                  {section.body.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-7 text-slate-600">
                      <span className="mt-[10px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#D68B0E]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            <section className="rounded-2xl border border-[#E9DCCB] bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-base font-semibold text-[#17181C]">
                Platform Entity &amp; Grievance Officer Disclosure
              </h2>
              <div className="mt-3 grid gap-2 text-xs leading-6 text-slate-600 sm:grid-cols-2">
                <p><strong>Entity:</strong> {LEGAL_ENTITY_PLACEHOLDERS.legalEntityName}</p>
                <p><strong>CIN / GSTIN:</strong> {LEGAL_ENTITY_PLACEHOLDERS.cin} / {LEGAL_ENTITY_PLACEHOLDERS.gstin}</p>
                <p><strong>Registered Office:</strong> {LEGAL_ENTITY_PLACEHOLDERS.registeredAddress}</p>
                <p><strong>Customer Care:</strong> {LEGAL_ENTITY_PLACEHOLDERS.customerCareEmail} ({LEGAL_ENTITY_PLACEHOLDERS.customerCarePhone})</p>
                <p><strong>Grievance Officer:</strong> {LEGAL_ENTITY_PLACEHOLDERS.grievanceOfficerName}</p>
                <p><strong>Grievance Contact:</strong> {LEGAL_ENTITY_PLACEHOLDERS.grievanceOfficerEmail} ({LEGAL_ENTITY_PLACEHOLDERS.grievanceOfficerPhone})</p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
