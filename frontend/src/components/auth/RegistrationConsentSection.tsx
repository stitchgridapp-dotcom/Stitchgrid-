"use client";

import Link from "next/link";

export interface RegistrationConsentState {
  declared18Plus: boolean;
  birthYear: string;
  acceptedTerms: boolean;
  acceptedPrivacy: boolean;
  marketingConsent: boolean;
  promotionalNotificationsConsent: boolean;
}

export const INITIAL_CONSENT_STATE: RegistrationConsentState = {
  declared18Plus: false,
  birthYear: "",
  acceptedTerms: false,
  acceptedPrivacy: false,
  marketingConsent: false,
  promotionalNotificationsConsent: false,
};

export function RegistrationConsentSection({
  value,
  onChange,
  roleLabel = "user",
}: {
  value: RegistrationConsentState;
  onChange: (next: RegistrationConsentState) => void;
  roleLabel?: "buyer" | "supplier" | "user";
}) {
  const currentYear = new Date().getFullYear();
  const parsedYear = Number(value.birthYear);
  const isUnder18ByYear = Boolean(value.birthYear.trim()) && Number.isFinite(parsedYear) && currentYear - parsedYear < 18;

  return (
    <div className="space-y-3 rounded-2xl border border-[#E9DCCB] bg-[#FDFCF8] p-4 text-xs text-slate-700">
      <p className="font-bold uppercase tracking-wide text-[#B87409]">
        Age Eligibility &amp; Legal Consents
      </p>

      {/* Age Eligibility (18+ Only) */}
      <div className="space-y-2 rounded-xl border border-[#E9DCCB] bg-white p-3">
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={value.declared18Plus}
            onChange={(e) => onChange({ ...value, declared18Plus: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#D68B0E] focus:ring-[#D68B0E]"
          />
          <span className="leading-5">
            <strong>Age Declaration (18+ Required) *:</strong> I confirm that I am at least{" "}
            <strong>18 years of age</strong> and legally competent to contract under Indian law.
          </span>
        </label>
        <div className="flex flex-wrap items-center gap-2 pl-6">
          <label htmlFor="birth-year-input" className="text-[11px] text-slate-500">
            Year of birth (optional verification):
          </label>
          <input
            id="birth-year-input"
            type="number"
            min={1900}
            max={currentYear}
            placeholder="YYYY"
            value={value.birthYear}
            onChange={(e) => onChange({ ...value, birthYear: e.target.value })}
            className="w-24 rounded-lg border border-slate-200 px-2 py-1 text-xs"
          />
        </div>
        {isUnder18ByYear && (
          <p className="pl-6 text-[11px] font-semibold text-rose-700">
            Users under 18 years of age are not permitted to register on STITCHGRID.
          </p>
        )}
      </div>

      {/* Mandatory Terms & Conditions */}
      <label className="flex items-start gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          checked={value.acceptedTerms}
          onChange={(e) => onChange({ ...value, acceptedTerms: e.target.checked })}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#D68B0E] focus:ring-[#D68B0E]"
        />
        <span className="leading-5">
          <strong>Terms &amp; Conditions *:</strong> I accept the{" "}
          <Link href="/legal/terms-and-conditions" target="_blank" className="font-semibold text-[#B87409] underline">
            Terms &amp; Conditions
          </Link>
          ,{" "}
          <Link href="/legal/terms-of-service" target="_blank" className="font-semibold text-[#B87409] underline">
            Terms of Service
          </Link>
          , and applicable{" "}
          <Link
            href={roleLabel === "supplier" ? "/legal/supplier-agreement" : "/legal/buyer-agreement"}
            target="_blank"
            className="font-semibold text-[#B87409] underline"
          >
            {roleLabel === "supplier" ? "Supplier Agreement" : "Buyer Agreement"}
          </Link>
          .
        </span>
      </label>

      {/* Mandatory Privacy Notice */}
      <label className="flex items-start gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          checked={value.acceptedPrivacy}
          onChange={(e) => onChange({ ...value, acceptedPrivacy: e.target.checked })}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#D68B0E] focus:ring-[#D68B0E]"
        />
        <span className="leading-5">
          <strong>Privacy Notice (DPDP Act, 2023) *:</strong> I have read the{" "}
          <Link href="/privacy-policy" target="_blank" className="font-semibold text-[#B87409] underline">
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link href="/legal/data-retention-deletion-policy" target="_blank" className="font-semibold text-[#B87409] underline">
            Data Retention Policy
          </Link>{" "}
          and consent to processing my personal data for account creation and marketplace operations.
        </span>
      </label>

      {/* Optional Marketing Consent */}
      <label className="flex items-start gap-2.5 cursor-pointer border-t border-[#E9DCCB] pt-2.5">
        <input
          type="checkbox"
          checked={value.marketingConsent}
          onChange={(e) => onChange({ ...value, marketingConsent: e.target.checked })}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#D68B0E] focus:ring-[#D68B0E]"
        />
        <span className="leading-5 text-slate-600">
          <strong>Marketing Communications (Optional):</strong> I agree to receive curated sourcing updates,
          product showcases, and marketplace newsletters. You can withdraw consent anytime.
        </span>
      </label>

      {/* Optional Promotional Notifications */}
      <label className="flex items-start gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          checked={value.promotionalNotificationsConsent}
          onChange={(e) => onChange({ ...value, promotionalNotificationsConsent: e.target.checked })}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#D68B0E] focus:ring-[#D68B0E]"
        />
        <span className="leading-5 text-slate-600">
          <strong>Promotional Notifications (Optional):</strong> I agree to receive promotional offers and
          campaign alerts via email/SMS/push notifications.
        </span>
      </label>
    </div>
  );
}
