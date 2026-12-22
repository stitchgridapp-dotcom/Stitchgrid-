"use client";

import React, { useEffect, useMemo, useState } from "react";
import { api } from "@/services/api";
import { computePriceInfo, resolveMediaUrl, type MarketplaceProduct } from "./homeConfig";
import { BuyerMobileHeader } from "./BuyerMobileHeader";
import { BuyerMobileBottomNav } from "./BuyerMobileBottomNav";
import { OptimizedImage } from "@/components/common/OptimizedImage";
import type { PdpReview } from "./ProductDetailModals";

export type StorefrontTab = "Overview" | "Products" | "Capabilities" | "Factory" | "Reviews";

interface SupplierStorefrontModalProps {
  open: boolean;
  initialTab: "Overview" | "Products" | "Reviews";
  organizationId: string;
  fallbackOrgName: string;
  buyerOrgId: string;
  productId: string;
  productReviews: PdpReview[];
  supplierReviews: PdpReview[];
  supplierRating?: { average: number | null; count: number } | null;
  cartCount?: number;
  wishlistCount?: number;
  guestMode?: boolean;
  onSelectProduct: (p: MarketplaceProduct) => void;
  onSendDirectRfq: () => void;
  onMessageSupplier: () => void;
  onReviewSubmitted: () => void;
  onClose: () => void;
}

const TABS: StorefrontTab[] = ["Overview", "Products", "Capabilities", "Factory", "Reviews"];
const CATEGORY_ORDER = ["Garments", "Fabrics", "Trims", "Sampling"] as const;

function getProductCategory(item: any): string {
  const value = String(item?.businessCategory || item?.itemType || "").trim().toLowerCase();
  return CATEGORY_ORDER.find((c) => c.toLowerCase() === value) || "Garments";
}

function formatDateIN(iso?: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export default function SupplierStorefrontModal({
  open,
  initialTab,
  organizationId,
  fallbackOrgName,
  buyerOrgId,
  productId,
  supplierReviews,
  supplierRating,
  cartCount = 0,
  wishlistCount = 0,
  guestMode = false,
  onSelectProduct,
  onSendDirectRfq,
  onMessageSupplier,
  onReviewSubmitted,
  onClose,
}: SupplierStorefrontModalProps) {
  const [tab, setTab] = useState<StorefrontTab>(initialTab);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedProdCat, setSelectedProdCat] = useState<string>("");
  const [selectedCapCat, setSelectedCapCat] = useState<string>("");

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewDone, setReviewDone] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (!open || !organizationId) return;
    const path = `/suppliers/${encodeURIComponent(organizationId)}/profile`;
    const cached = api.getCached<any>(path);
    if (cached) {
      setProfile(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError("");
    const controller = new AbortController();
    api
      .get<any>(path, { signal: controller.signal, cacheTtlMs: 60_000 })
      .then((res) => {
        if (!controller.signal.aborted) setProfile(res);
      })
      .catch((err: any) => {
        if (err?.name !== "AbortError" && !cached) {
          setError(err?.message || "Unable to load supplier storefront.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [open, organizationId]);

  const media: any[] = profile?.businessMedia || [];
  const coverMedia =
    media.find((m) => m.mediaType === "COVER_PHOTO") ||
    media.find((m) => m.mediaType === "FACTORY_PHOTO") ||
    media.find((m) => m.mediaType === "COMPANY_PHOTO");
  const logoMedia = media.find((m) => m.mediaType === "COMPANY_LOGO");
  const factoryPhotos = media.filter((m) =>
    ["FACTORY_PHOTO", "COMPANY_PHOTO", "WORK_PROCESS"].includes(m.mediaType)
  );

  const sp = profile?.supplierProfile || {};
  const catalogItems: MarketplaceProduct[] = sp.catalogItems || [];
  const categories: Array<{ id?: string; category: string; imageUrl?: string | null }> =
    sp.categories || [];
  const capabilities: Array<{ id?: string; capabilityGroup?: string; value: string }> =
    sp.capabilities || [];
  const certifications: Array<{ id: string; name: string; issuer?: string | null; status?: string }> =
    sp.certifications || [];
  const workforceResources: Array<{
    id?: string;
    resource: string;
    availability: string;
    headcount?: number | null;
  }> = sp.workforceResources || [];

  const trendy = profile?.trendyCollection || null;

  const availableProdCats = useMemo(
    () => CATEGORY_ORDER.filter((cat) => catalogItems.some((item) => getProductCategory(item) === cat)),
    [catalogItems]
  );

  useEffect(() => {
    if (availableProdCats.length > 0 && !availableProdCats.includes(selectedProdCat as any)) {
      setSelectedProdCat(availableProdCats[0]);
    }
  }, [availableProdCats, selectedProdCat]);

  const visibleProducts = useMemo(() => {
    if (!selectedProdCat) return catalogItems;
    return catalogItems.filter((item) => getProductCategory(item) === selectedProdCat);
  }, [catalogItems, selectedProdCat]);

  const availableCapCats = useMemo(
    () =>
      CATEGORY_ORDER.filter(
        (cat) =>
          catalogItems.some((item) => getProductCategory(item) === cat) ||
          categories.some((c) => c.category.trim().toLowerCase() === cat.toLowerCase()) ||
          (cat === "Garments" && (capabilities.length > 0 || workforceResources.length > 0))
      ),
    [catalogItems, categories, capabilities.length, workforceResources.length]
  );

  useEffect(() => {
    if (availableCapCats.length > 0 && !availableCapCats.includes(selectedCapCat as any)) {
      setSelectedCapCat(availableCapCats[0]);
    }
  }, [availableCapCats, selectedCapCat]);

  const allReviews: Array<{
    id: string;
    rating: number;
    comment?: string | null;
    createdAt?: string;
    reviewerName: string;
  }> = useMemo(() => {
    const pub = Array.isArray(profile?.publicReviews) ? profile.publicReviews : [];
    const test = Array.isArray(profile?.supplierTestimonials)
      ? profile.supplierTestimonials.map((t: any) => ({
          id: t.id,
          rating: Number(t.rating || 5),
          comment: t.comment,
          createdAt: t.createdAt,
          reviewerName: t.customerName || "Verified Buyer",
        }))
      : [];
    const fallback = Array.isArray(supplierReviews)
      ? supplierReviews.map((r: any) => ({
          id: r.id,
          rating: Number(r.rating || 5),
          comment: r.comment,
          createdAt: r.createdAt,
          reviewerName: r.reviewerName || r.buyer?.name || "Verified Buyer",
        }))
      : [];
    return pub.length > 0 ? pub : test.length > 0 ? test : fallback;
  }, [profile?.publicReviews, profile?.supplierTestimonials, supplierReviews]);

  const avgRating = profile?.publicRating?.average ?? supplierRating?.average ?? null;
  const reviewCount = profile?.publicRating?.count ?? supplierRating?.count ?? allReviews.length;

  const ratingBreakdown = useMemo(() => {
    if (Array.isArray(profile?.publicRating?.breakdown) && profile.publicRating.breakdown.length > 0) {
      return [5, 4, 3, 2, 1].map((star) => {
        const found = profile.publicRating.breakdown.find((b: any) => Number(b.rating) === star);
        const count = Number(found?.count || 0);
        const pct = reviewCount > 0 ? Math.round((count / reviewCount) * 100) : 0;
        return { star, count, pct };
      });
    }
    return [5, 4, 3, 2, 1].map((star) => {
      const count = allReviews.filter((r) => Math.round(Number(r.rating)) === star).length;
      const pct = allReviews.length > 0 ? Math.round((count / allReviews.length) * 100) : 0;
      return { star, count, pct };
    });
  }, [profile?.publicRating?.breakdown, reviewCount, allReviews]);

  const totalTeamHeadcount = useMemo(
    () => workforceResources.reduce((sum, w) => sum + (Number(w.headcount) || 0), 0),
    [workforceResources]
  );

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerOrgId) return;
    setReviewBusy(true);
    setReviewError("");
    try {
      await api.post(`/products/${encodeURIComponent(productId)}/reviews`, {
        buyerOrgId,
        rating: reviewRating,
        comment: reviewComment.trim(),
        photoUrls: [],
      });
      setReviewDone(true);
      setReviewComment("");
      onReviewSubmitted();
    } catch (err: any) {
      setReviewError(
        err?.message || "A completed order with this supplier is required to review this product."
      );
    } finally {
      setReviewBusy(false);
    }
  };

  if (!open) return null;

  const orgName = profile?.name || fallbackOrgName;
  const isVerified = profile?.verificationStatus === "APPROVED";
  const locationText =
    [profile?.city, profile?.state, profile?.country].filter(Boolean).join(", ") ||
    "Location not provided";

  const coverUrl = coverMedia?.url ? resolveMediaUrl(coverMedia.url) : "";
  const logoUrl = logoMedia?.url ? resolveMediaUrl(logoMedia.url) : "";

  return (
    <div
      className="fixed inset-0 z-[120] flex flex-col bg-[#FDFCF8] text-[#17181C]"
      role="dialog"
      aria-modal="true"
      aria-label={`${orgName} Supplier Storefront`}
    >
      {/* Top Mobile Header with Back/Close */}
      <div className="mx-auto w-full max-w-[516px] shrink-0 bg-white">
        <BuyerMobileHeader
          cartCount={cartCount}
          wishlistCount={wishlistCount}
          guestMode={guestMode}
          onLogoPress={onClose}
        />
        <div className="flex h-11 items-center justify-between border-b border-[#E9DCCB] px-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#17181C]"
          >
            <span className="material-symbols-outlined text-[20px]">arrow_back</span>
            <span>Back to Product</span>
          </button>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#D68B0E]">
            Supplier Storefront
          </span>
        </div>
      </div>

      {/* Scrollable Storefront Body */}
      <div className="mx-auto flex-1 w-full max-w-[516px] overflow-y-auto pb-24">
        {/* A. Hero / Factory Banner & Identity Card */}
        <section className="mx-4 mt-3 overflow-hidden rounded-[20px] border border-[#E9DCCB] bg-white shadow-sm">
          <div className="relative h-40 w-full bg-[#F8E0C8]">
            {coverUrl ? (
              <OptimizedImage
                src={coverUrl}
                alt={`${orgName} factory banner`}
                preset="banner"
                fill
                priority
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-[#A66B08]">
                <span className="material-symbols-outlined text-[34px]">factory</span>
                <span className="text-[12px] font-semibold">Manufacturing &amp; Production</span>
              </div>
            )}
          </div>

          <div className="p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#E9DCCB] bg-white shadow-sm">
                {logoUrl ? (
                  <OptimizedImage src={logoUrl} alt={`${orgName} logo`} preset="logo" width={96} height={96} priority className="h-full w-full object-contain p-1" />
                ) : (
                  <span className="text-[18px] font-extrabold text-[#D68B0E]">
                    {orgName.slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h1 className="truncate text-[21px] font-bold leading-tight text-[#17181C]">
                    {orgName}
                  </h1>
                  {isVerified && (
                    <span
                      className="material-symbols-outlined text-[19px] text-[#D68B0E]"
                      title="Verified Supplier"
                    >
                      verified
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[13px] text-[#77736D]">
                  {profile?.businessType || "Garment Manufacturer"}
                </p>
                {isVerified && (
                  <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#E8F6EF] px-2.5 py-0.5 text-[11px] font-bold text-[#008F55]">
                    <span className="material-symbols-outlined text-[13px]">check_circle</span>
                    <span>Verified Supplier</span>
                  </span>
                )}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#77736D]">
              <span className="inline-flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px] text-[#77736D]">
                  location_on
                </span>
                <span>{locationText}</span>
              </span>
            </div>

            <div className="mt-1.5 flex items-center gap-1.5 text-[13px]">
              <span className="font-bold text-[#D68B0E]">
                ★ {avgRating != null ? Number(avgRating).toFixed(1) : "New"}
              </span>
              <span className="text-[#77736D]">
                ({reviewCount} {reviewCount === 1 ? "review" : "reviews"})
              </span>
            </div>

            {/* B. Primary Actions */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSendDirectRfq();
                }}
                className="flex h-[48px] items-center justify-center gap-1.5 rounded-[14px] bg-[#D68B0E] px-3 text-[13.5px] font-bold text-white shadow-sm transition active:scale-[0.99]"
              >
                <span className="material-symbols-outlined text-[18px]">send</span>
                <span>Send Direct RFQ</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onMessageSupplier();
                }}
                className="flex h-[48px] items-center justify-center gap-1.5 rounded-[14px] border border-[#D68B0E] bg-white px-3 text-[13.5px] font-bold text-[#D68B0E] transition active:scale-[0.99]"
              >
                <span className="material-symbols-outlined text-[18px]">chat_bubble_outline</span>
                <span>Message</span>
              </button>
            </div>
          </div>
        </section>

        {/* C. Business Statistics (3 equal cards) */}
        <section className="mx-4 mt-3 grid grid-cols-3 gap-2.5">
          <div className="flex flex-col items-center justify-center rounded-[16px] border border-[#E9DCCB] bg-white px-2 py-3 text-center shadow-sm">
            <span className="material-symbols-outlined text-[20px] text-[#D68B0E]">
              calendar_month
            </span>
            <span className="mt-1 text-[11px] font-medium text-[#77736D]">Experience</span>
            <strong className="mt-0.5 text-[14px] font-bold text-[#17181C]">
              {sp.yearsInBusiness != null ? `${sp.yearsInBusiness}+ Yrs` : "—"}
            </strong>
          </div>
          <div className="flex flex-col items-center justify-center rounded-[16px] border border-[#E9DCCB] bg-white px-2 py-3 text-center shadow-sm">
            <span className="material-symbols-outlined text-[20px] text-[#D68B0E]">layers</span>
            <span className="mt-1 text-[11px] font-medium text-[#77736D]">Capacity</span>
            <strong className="mt-0.5 text-[14px] font-bold text-[#17181C]">
              {sp.productionCapacity != null
                ? `${Number(sp.productionCapacity).toLocaleString("en-IN")}/mo`
                : "—"}
            </strong>
          </div>
          <div className="flex flex-col items-center justify-center rounded-[16px] border border-[#E9DCCB] bg-white px-2 py-3 text-center shadow-sm">
            <span className="material-symbols-outlined text-[20px] text-[#D68B0E]">
              inventory_2
            </span>
            <span className="mt-1 text-[11px] font-medium text-[#77736D]">Low MOQ</span>
            <strong className="mt-0.5 text-[14px] font-bold text-[#17181C]">
              {sp.minimumOrderQuantity != null ? `${sp.minimumOrderQuantity} pcs` : "—"}
            </strong>
          </div>
        </section>

        {/* D. Sticky Navigation Tabs */}
        <div className="sticky top-0 z-20 mt-3 border-b border-[#E9DCCB] bg-white/95 backdrop-blur-sm">
          <div className="flex overflow-x-auto px-2 no-scrollbar">
            {TABS.map((t) => {
              const active = tab === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`relative shrink-0 px-3.5 py-3 text-[13.5px] font-semibold transition ${
                    active ? "text-[#D68B0E]" : "text-[#77736D]"
                  }`}
                >
                  <span>{t === "Reviews" ? `Reviews (${reviewCount})` : t}</span>
                  {active && (
                    <span className="absolute bottom-0 left-2 right-2 h-[2.5px] rounded-full bg-[#D68B0E]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className="space-y-3 px-4 pt-3">
          {error && !profile ? (
            <div className="rounded-[16px] border border-red-200 bg-red-50 p-4 text-[13px] text-red-700">
              {error}
            </div>
          ) : loading && !profile ? (
            <div className="space-y-3">
              <div className="h-36 animate-pulse rounded-[16px] bg-white" />
              <div className="h-44 animate-pulse rounded-[16px] bg-white" />
            </div>
          ) : tab === "Overview" ? (
            <>
              {/* About the Manufacturer + Core Specializations */}
              <div className="rounded-[18px] border border-[#E9DCCB] bg-white p-4 shadow-sm">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F8E0C8] text-[#D68B0E]">
                    <span className="material-symbols-outlined text-[19px]">description</span>
                  </span>
                  <h2 className="text-[16px] font-bold text-[#17181C]">About the Manufacturer</h2>
                </div>
                <p className="mt-3 text-[13.5px] leading-6 text-[#5C5852]">
                  {sp.description ||
                    "Verified garment and textile manufacturer supplying B2B buyers across India and global markets."}
                </p>

                {(capabilities.length > 0 || categories.length > 0) && (
                  <div className="mt-4 border-t border-[#E9DCCB] pt-3">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[18px] text-[#D68B0E]">
                        layers
                      </span>
                      <h3 className="text-[14px] font-bold text-[#17181C]">Core Specializations</h3>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {(capabilities.length > 0
                        ? capabilities.slice(0, 10).map((c) => c.value)
                        : categories.map((c) => c.category)
                      ).map((label, idx) => (
                        <span
                          key={`${label}-${idx}`}
                          className="rounded-full bg-[#F8E0C8]/70 px-3 py-1 text-[12px] font-semibold text-[#8A5700]"
                        >
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Certifications if available */}
              {certifications.length > 0 && (
                <div className="rounded-[18px] border border-[#E9DCCB] bg-white p-4 shadow-sm">
                  <h3 className="text-[15px] font-bold text-[#17181C]">Certifications</h3>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {certifications.map((cert) => (
                      <span
                        key={cert.id}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E9DCCB] bg-[#FDFCF8] px-3 py-1 text-[12px] font-semibold text-[#17181C]"
                      >
                        <span className="material-symbols-outlined text-[15px] text-[#008F55]">
                          verified
                        </span>
                        <span>{cert.name}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Trendy Collection */}
              {trendy && (
                <div className="rounded-[18px] border border-[#E9DCCB] bg-white p-4 shadow-sm">
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-[#17181C]">
                    TRENDY COLLECTION
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab("Products")}
                    className="mt-2.5 block w-full text-left"
                  >
                    {trendy.imageUrl && (
                      <div className="relative h-44 w-full overflow-hidden rounded-[14px] bg-[#FDFCF8]">
                        <OptimizedImage
                          src={resolveMediaUrl(trendy.imageUrl)}
                          alt={trendy.name || "Featured Collection"}
                          preset="productCard"
                          fill
                          className="object-cover"
                        />
                      </div>
                    )}
                    <p className="mt-2.5 text-[15px] font-bold text-[#17181C]">
                      {trendy.name || "Featured Collection"}
                    </p>
                    {trendy.description && (
                      <p className="mt-0.5 text-[12.5px] text-[#77736D]">{trendy.description}</p>
                    )}
                  </button>
                </div>
              )}

              {/* Products & Catalog Preview */}
              {catalogItems.length > 0 && (
                <div className="pt-1">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-[14px] font-extrabold uppercase tracking-wide text-[#17181C]">
                      PRODUCTS &amp; CATALOG
                    </h3>
                    <button
                      type="button"
                      onClick={() => setTab("Products")}
                      className="text-[13px] font-bold text-[#D68B0E]"
                    >
                      View all
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {catalogItems.slice(0, 4).map((p) => {
                      const photo = resolveMediaUrl(p.imageUrl || p.images?.[0]?.imageUrl || "");
                      const { price, unit } = computePriceInfo(p);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectProduct(p);
                          }}
                          className="flex flex-col overflow-hidden rounded-[16px] border border-[#E9DCCB] bg-white text-left shadow-sm"
                        >
                          <div className="relative aspect-square w-full bg-[#FDFCF8] p-2">
                            {photo ? (
                              <OptimizedImage
                                src={photo}
                                alt={p.name}
                                preset="productCard"
                                fill
                                className="object-contain p-2"
                                fallbackIcon="checkroom"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[#D68B0E]">
                                <span className="material-symbols-outlined text-[28px]">
                                  checkroom
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="p-2.5">
                            <p className="truncate text-[13px] font-bold text-[#17181C]">{p.name}</p>
                            <p className="mt-0.5 truncate text-[11.5px] text-[#77736D]">
                              {p.itemType}
                            </p>
                            <p className="mt-1 text-[12px] font-bold text-[#D68B0E]">
                              {price} <span className="font-normal text-[#77736D]">/ {unit}</span>
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : tab === "Products" ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-[14px] font-extrabold uppercase tracking-wide text-[#17181C]">
                  PRODUCTS ({catalogItems.length})
                </h2>
              </div>

              {availableProdCats.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {availableProdCats.map((cat) => {
                    const count = catalogItems.filter((i) => getProductCategory(i) === cat).length;
                    const active = selectedProdCat === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedProdCat(cat)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] font-bold transition ${
                          active
                            ? "bg-[#D68B0E] text-white shadow-sm"
                            : "border border-[#E9DCCB] bg-white text-[#17181C]"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[15px]">checkroom</span>
                        <span>
                          {cat} ({count})
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {visibleProducts.length === 0 ? (
                <div className="rounded-[16px] border border-[#E9DCCB] bg-white p-6 text-center text-[13px] text-[#77736D]">
                  No public catalog items listed in this category.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {visibleProducts.map((p) => {
                    const photo = resolveMediaUrl(p.imageUrl || p.images?.[0]?.imageUrl || "");
                    const { price, unit } = computePriceInfo(p);
                    const moqVal = Math.max(1, Number(p.moq || 1));
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectProduct(p);
                        }}
                        className="flex flex-col overflow-hidden rounded-[16px] border border-[#E9DCCB] bg-white text-left shadow-sm"
                      >
                        <div className="relative aspect-square w-full bg-[#FDFCF8] p-2">
                          {photo ? (
                            <OptimizedImage
                              src={photo}
                              alt={p.name}
                              preset="productCard"
                              fill
                              className="object-contain p-2"
                              fallbackIcon="checkroom"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[#D68B0E]">
                              <span className="material-symbols-outlined text-[28px]">
                                checkroom
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="p-2.5">
                          <p className="truncate text-[13px] font-bold text-[#17181C]">{p.name}</p>
                          <p className="mt-0.5 truncate text-[11.5px] text-[#77736D]">{p.itemType}</p>
                          <p className="mt-1 text-[12px] font-bold text-[#D68B0E]">
                            {price} <span className="font-normal text-[#77736D]">/ {unit}</span>
                          </p>
                          <p className="text-[11px] text-[#77736D]">MOQ: {moqVal}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : tab === "Capabilities" ? (
            <>
              <h2 className="text-[14px] font-extrabold uppercase tracking-wide text-[#17181C]">
                MANUFACTURING CAPABILITIES
              </h2>
              {availableCapCats.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {availableCapCats.map((cat) => {
                    const active = selectedCapCat === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCapCat(cat)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] font-bold transition ${
                          active
                            ? "bg-[#D68B0E] text-white shadow-sm"
                            : "border border-[#E9DCCB] bg-white text-[#17181C]"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[15px]">
                          {cat === "Sampling" ? "content_cut" : "checkroom"}
                        </span>
                        <span>{cat}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Capability Cards (Categories / Specializations) */}
              {categories.length > 0 && (
                <div>
                  <h3 className="mb-2 text-[14px] font-bold text-[#17181C]">
                    {selectedCapCat || "Garments"} Capabilities
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {categories.map((cat, idx) => (
                      <div
                        key={cat.id || idx}
                        className="overflow-hidden rounded-[16px] border border-[#E9DCCB] bg-white shadow-sm"
                      >
                        <div className="relative flex h-32 w-full items-center justify-center bg-[#FDFCF8] p-2">
                          {cat.imageUrl ? (
                            <OptimizedImage
                              src={resolveMediaUrl(cat.imageUrl)}
                              alt={cat.category}
                              preset="category"
                              fill
                              className="object-contain p-2"
                            />
                          ) : (
                            <span className="material-symbols-outlined text-[30px] text-[#D68B0E]">
                              image
                            </span>
                          )}
                        </div>
                        <p className="border-t border-[#E9DCCB] px-2.5 py-2 text-center text-[13px] font-bold text-[#17181C]">
                          {cat.category}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Capacity & MOQ Card */}
              <div className="space-y-2.5 rounded-[18px] border border-[#E9DCCB] bg-white p-4 shadow-sm">
                <div>
                  <p className="text-[12px] text-[#77736D]">Production Capacity</p>
                  <p className="text-[15px] font-bold text-[#17181C]">
                    {sp.productionCapacity != null
                      ? `${Number(sp.productionCapacity).toLocaleString("en-IN")} pcs / month`
                      : "Not provided"}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#77736D]">Minimum Order Quantity – Pieces (PCS)</p>
                  <p className="text-[15px] font-bold text-[#17181C]">
                    {sp.minimumOrderQuantity != null ? `${sp.minimumOrderQuantity} pcs` : "Not provided"}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#77736D]">Minimum Order Quantity – Fabric (Meters)</p>
                  <p className="text-[15px] font-bold text-[#17181C]">
                    {sp.fabricMinimumOrderQuantity != null
                      ? `${sp.fabricMinimumOrderQuantity} meters`
                      : "Not provided"}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#77736D]">Sample Development</p>
                  <p className="text-[15px] font-bold text-[#17181C]">
                    {sp.sampleDevelopment ? "Available" : "On request"}
                  </p>
                </div>
              </div>

              {/* Workforce & Team Availability */}
              {workforceResources.length > 0 && (
                <div className="overflow-hidden rounded-[18px] border border-[#E9DCCB] bg-white shadow-sm">
                  <div className="flex items-start gap-3 bg-[#D68B0E] p-4 text-white">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
                      <span className="material-symbols-outlined text-[22px]">groups</span>
                    </span>
                    <div>
                      <h3 className="text-[16px] font-bold">Workforce &amp; Team Availability</h3>
                      <p className="mt-0.5 text-[12px] text-white/90">
                        Skilled teams and current availability for your production needs.
                      </p>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E9DCCB] bg-[#FDFCF8] p-3">
                      <div>
                        <p className="text-[13px] font-bold text-[#17181C]">Total Team Size</p>
                        <p className="text-[11px] text-[#77736D]">
                          Approximate number of team members
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#D68B0E] bg-white px-3 py-1.5 text-[15px] font-bold text-[#17181C]">
                        <span className="material-symbols-outlined text-[18px] text-[#D68B0E]">
                          groups
                        </span>
                        <span>{totalTeamHeadcount || "—"}</span>
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2.5">
                      {workforceResources.map((w, idx) => {
                        const avail = String(w.availability || "").toUpperCase();
                        const badgeClass =
                          avail === "IN_HOUSE"
                            ? "bg-[#E8F6EF] text-[#008F55]"
                            : avail === "OUTSOURCED"
                              ? "bg-[#FFF3DE] text-[#9A5B00]"
                              : "bg-[#FDECEC] text-[#B42318]";
                        const availLabel =
                          avail === "IN_HOUSE"
                            ? "In-house"
                            : avail === "OUTSOURCED"
                              ? "Outsourced"
                              : "Not available";
                        return (
                          <div
                            key={w.id || idx}
                            className="rounded-xl border border-[#E9DCCB] bg-white p-2.5"
                          >
                            <p className="text-[12.5px] font-bold text-[#17181C]">{w.resource}</p>
                            <div className="mt-2 flex items-center justify-between gap-1">
                              <span className="text-[11px] text-[#77736D]">
                                Team size: {w.headcount ?? "—"}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}
                              >
                                {availLabel}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : tab === "Factory" ? (
            <>
              <h2 className="text-[14px] font-extrabold uppercase tracking-wide text-[#17181C]">
                FACTORY &amp; INFRASTRUCTURE
              </h2>
              {factoryPhotos.length > 0 ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {factoryPhotos.map((m) => (
                    <div
                      key={m.id}
                      className="relative h-32 overflow-hidden rounded-[14px] border border-[#E9DCCB] bg-white"
                    >
                      <OptimizedImage
                        src={resolveMediaUrl(m.url)}
                        alt="Supplier factory facility"
                        preset="productCard"
                        fill
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-[16px] border border-[#E9DCCB] bg-white p-4 text-[13px] text-[#77736D]">
                  No factory photos uploaded by this supplier yet.
                </div>
              )}

              <div className="space-y-2 rounded-[18px] border border-[#E9DCCB] bg-white p-4 shadow-sm">
                <div className="flex justify-between text-[13px]">
                  <span className="text-[#77736D]">Location</span>
                  <strong className="text-[#17181C]">{locationText}</strong>
                </div>
                <div className="flex justify-between text-[13px]">
                  <span className="text-[#77736D]">Experience</span>
                  <strong className="text-[#17181C]">
                    {sp.yearsInBusiness != null ? `${sp.yearsInBusiness}+ yrs` : "—"}
                  </strong>
                </div>
                <div className="flex justify-between text-[13px]">
                  <span className="text-[#77736D]">Monthly Capacity</span>
                  <strong className="text-[#17181C]">
                    {sp.productionCapacity != null
                      ? `${Number(sp.productionCapacity).toLocaleString("en-IN")} pcs/mo`
                      : "—"}
                  </strong>
                </div>
                <div className="flex justify-between text-[13px]">
                  <span className="text-[#77736D]">Factory MOQ</span>
                  <strong className="text-[#17181C]">
                    {sp.minimumOrderQuantity != null ? `${sp.minimumOrderQuantity} pcs` : "—"}
                  </strong>
                </div>
              </div>

              <h3 className="pt-1 text-[14px] font-extrabold uppercase tracking-wide text-[#17181C]">
                CERTIFICATIONS
              </h3>
              {certifications.length > 0 ? (
                <div className="flex flex-wrap gap-2 rounded-[16px] border border-[#E9DCCB] bg-white p-4">
                  {certifications.map((cert) => (
                    <span
                      key={cert.id}
                      className="inline-flex items-center gap-1 rounded-full bg-[#E8F6EF] px-3 py-1 text-[12px] font-bold text-[#008F55]"
                    >
                      <span className="material-symbols-outlined text-[14px]">verified</span>
                      <span>{cert.name}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[13px] text-[#77736D]">No verified certifications available.</p>
              )}
            </>
          ) : (
            /* Reviews Tab */
            <>
              <div className="rounded-[18px] border border-[#E9DCCB] bg-white p-4 shadow-sm">
                <div className="text-center">
                  <p className="text-[28px] font-extrabold text-[#D68B0E]">
                    ★ {avgRating != null ? Number(avgRating).toFixed(1) : "—"}/5
                  </p>
                  <p className="text-[12.5px] text-[#77736D]">
                    Based on {reviewCount} verified {reviewCount === 1 ? "review" : "reviews"}
                  </p>
                </div>

                <div className="mt-4 space-y-2">
                  {ratingBreakdown.map((row) => (
                    <div key={row.star} className="flex items-center gap-2.5 text-[12px]">
                      <span className="w-7 font-semibold text-[#77736D]">{row.star} ★</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E9DCCB]/60">
                        <div
                          className="h-full rounded-full bg-[#D68B0E]"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                      <span className="w-9 text-right text-[#77736D]">{row.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>

              <h3 className="pt-1 text-[14px] font-extrabold uppercase tracking-wide text-[#17181C]">
                VERIFIED BUYER REVIEWS
              </h3>
              {allReviews.length === 0 ? (
                <div className="rounded-[16px] border border-[#E9DCCB] bg-white p-5 text-center text-[13px] text-[#77736D]">
                  No buyer reviews yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {allReviews.map((rev) => (
                    <article
                      key={rev.id}
                      className="rounded-[16px] border border-[#E9DCCB] bg-white p-4 shadow-sm"
                    >
                      <p className="text-[14px] font-bold text-[#17181C]">{rev.reviewerName}</p>
                      <p className="mt-1 text-[13px] text-[#D68B0E]">
                        {"★".repeat(Math.max(1, Math.min(5, Math.round(rev.rating))))}
                      </p>
                      <p className="mt-1.5 text-[13.5px] leading-5 text-[#17181C]">
                        {rev.comment || "Buyer left a rating without a comment."}
                      </p>
                      {rev.createdAt && (
                        <p className="mt-2 text-[11.5px] text-[#77736D]">
                          {formatDateIN(rev.createdAt)}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              )}

              {buyerOrgId && (
                <form
                  onSubmit={handleSubmitReview}
                  className="space-y-3 rounded-[18px] border border-[#E9DCCB] bg-white p-4 shadow-sm"
                >
                  <h4 className="text-[14px] font-bold text-[#17181C]">Write a Product Review</h4>
                  {reviewError && <p className="text-[12px] text-red-700">{reviewError}</p>}
                  {reviewDone && (
                    <p className="text-[12px] font-semibold text-[#008F55]">
                      Review submitted successfully!
                    </p>
                  )}
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className={`text-[22px] ${
                          star <= reviewRating ? "text-[#D68B0E]" : "text-[#E9DCCB]"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share your experience with this supplier's quality and delivery..."
                    className="w-full rounded-xl border border-[#E9DCCB] p-3 text-[13px] outline-none focus:border-[#D68B0E]"
                  />
                  <button
                    type="submit"
                    disabled={reviewBusy}
                    className="h-11 w-full rounded-xl bg-[#D68B0E] text-[13px] font-bold text-white disabled:opacity-60"
                  >
                    {reviewBusy ? "Submitting..." : "Submit Review"}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      {/* Persistent Buyer Bottom Navigation */}
      <BuyerMobileBottomNav guestMode={guestMode} />
    </div>
  );
}
