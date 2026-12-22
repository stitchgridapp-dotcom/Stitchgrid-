"use client";

import React from "react";
import { OptimizedImage } from "@/components/common/OptimizedImage";
import {
  computeHighlightBadge,
  computePriceInfo,
  resolveMediaUrl,
  type MarketplaceProduct,
} from "./homeConfig";

interface MobileProductCardProps {
  product: MarketplaceProduct;
  index: number;
  isSaved: boolean;
  customizationOnly: boolean;
  onOpen: (product: MarketplaceProduct) => void;
  onToggleWishlist: (productId: string) => void;
}

export const MobileProductCard = React.memo(function MobileProductCard({
  product,
  index,
  isSaved,
  customizationOnly,
  onOpen,
  onToggleWishlist,
}: MobileProductCardProps) {
  const img = resolveMediaUrl(product.imageUrl || product.images?.[0]?.imageUrl || "");
  const { price, unit } = computePriceInfo(product);
  const badge = computeHighlightBadge(product, customizationOnly);
  const moqValue = Math.max(1, Number(product.moq || 1));

  return (
    <article className="sg-product-card" onClick={() => onOpen(product)}>
      <div className="sg-product-img-box">
        {img ? (
          <OptimizedImage
            src={img}
            alt={product.name}
            preset="productCard"
            width={240}
            height={288}
            priority={index < 2}
            fallbackIcon="checkroom"
          />
        ) : (
          <div className="sg-product-img-fallback">
            <span className="material-symbols-outlined">checkroom</span>
          </div>
        )}

        <button
          type="button"
          className={`sg-card-heart-btn ${isSaved ? "saved" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={
            isSaved
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 20.6l-1.45-1.32C5.4 14.56 2 11.48 2 7.75 2 4.72 4.42 2.4 7.45 2.4c1.74 0 3.41.81 4.55 2.09C13.14 3.21 14.81 2.4 16.55 2.4 19.58 2.4 22 4.72 22 7.75c0 3.73-3.4 6.81-8.55 11.54L12 20.6z"
              fill={isSaved ? "#EF4444" : "none"}
              stroke={isSaved ? "#EF4444" : "#374151"}
              strokeWidth="1.8"
            />
          </svg>
        </button>
      </div>

      <div className="sg-product-body">
        <h3 className="sg-product-title" title={product.name}>
          {product.name}
        </h3>
        <div className="sg-product-price-line">
          <strong>{price}</strong>
          <span> / {unit}</span>
        </div>
        <p className="sg-product-moq">
          MOQ: {moqValue} {unit}
          {moqValue > 1 && unit === "pc" ? "s" : ""}
        </p>

        <div className={`sg-product-highlight ${badge.tone}`}>
          <span className="sg-highlight-left">
            <span className="material-symbols-outlined sg-highlight-ic">
              {badge.icon === "tag"
                ? "sell"
                : badge.icon === "shield"
                  ? "verified_user"
                  : "auto_awesome"}
            </span>
            <span>{badge.label}</span>
          </span>
          <span className="sg-highlight-chevron" aria-hidden="true">
            ›
          </span>
        </div>
      </div>
    </article>
  );
});
