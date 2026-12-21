import { env } from "../config/env";

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export function isValidIndianGstin(gstin?: string | null): boolean {
  if (!gstin) return false;
  return GSTIN_REGEX.test(gstin.trim().toUpperCase());
}

export function extractStateCodeFromGstin(gstin?: string | null): string | null {
  if (!gstin) return null;
  const clean = gstin.trim().toUpperCase();
  return GSTIN_REGEX.test(clean) ? clean.slice(0, 2) : null;
}

export function calculateGstBreakup(params: {
  taxableAmount: number;
  gstRate: number;
  sellerStateCode?: string | null;
  buyerStateCode?: string | null;
  isMarketplaceCollectedPayment?: boolean;
}) {
  const taxable = Math.max(0, Number(params.taxableAmount.toFixed(2)));
  const rate = Math.max(0, params.gstRate);
  const isIntraState =
    Boolean(params.sellerStateCode && params.buyerStateCode) &&
    params.sellerStateCode === params.buyerStateCode;

  const cgstRate = isIntraState ? Number((rate / 2).toFixed(2)) : 0;
  const sgstRate = isIntraState ? Number((rate / 2).toFixed(2)) : 0;
  const igstRate = isIntraState ? 0 : rate;

  const cgstAmount = Number(((taxable * cgstRate) / 100).toFixed(2));
  const sgstAmount = Number(((taxable * sgstRate) / 100).toFixed(2));
  const igstAmount = Number(((taxable * igstRate) / 100).toFixed(2));
  const totalGst = Number((cgstAmount + sgstAmount + igstAmount).toFixed(2));

  // Section 52 CGST Act TCS applies only where the e-commerce operator collects consideration on behalf of supplier.
  const tcsRate = params.isMarketplaceCollectedPayment ? env.PLATFORM_TCS_RATE : 0;
  const tcsAmount = Number(((taxable * tcsRate) / 100).toFixed(2));

  const commissionRate = env.PLATFORM_COMMISSION_RATE;
  const commissionAmount = Number(((taxable * commissionRate) / 100).toFixed(2));
  const commissionGstAmount = Number(((commissionAmount * 18) / 100).toFixed(2));

  return {
    taxableAmount: taxable,
    isIntraState,
    cgstRate,
    cgstAmount,
    sgstRate,
    sgstAmount,
    igstRate,
    igstAmount,
    totalGst,
    tcsRate,
    tcsAmount,
    commissionAmount,
    commissionGstAmount,
    totalInvoiceAmount: Number((taxable + totalGst).toFixed(2)),
  };
}
