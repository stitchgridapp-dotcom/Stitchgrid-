"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/services/api";
import { isMobileWebViewport } from "@/services/buyerCheckout.service";
import {
  computePriceInfo,
  readGuestCartEntries,
  readGuestWishlistIds,
  resolveMediaUrl,
  writeGuestCartEntries,
  writeGuestWishlistIds,
  type CartEntry,
  type MarketplaceProduct,
} from "./homeConfig";
import { BuyerMobileHeader } from "./BuyerMobileHeader";
import { OptimizedImage } from "@/components/common/OptimizedImage";

const CartDrawerModal = dynamic(
  () => import("./HomeModals").then((m) => m.CartDrawerModal),
  { ssr: false }
);
import { BuyerMobileBottomNav } from "./BuyerMobileBottomNav";
import {
  CATEGORY_MODULE_SCREENS,
  resolveCategoryScreenKey,
  type CategoryActionTarget,
  type CategoryScreenConfig,
  type CategoryScreenKey,
  type CategorySectionBlock,
  type CategoryTileItem,
} from "./categoryConfig";
import "@/app/guest-marketplace.css";
import "@/app/categories.css";

type CategoryHubSummary = {
  categories?: any[];
  productCounts?: Record<string, number>;
  supplierCounts?: Record<string, number>;
  capabilityCounts?: Record<string, number>;
};

type ServiceModalState = {
  title: string;
  subtitle: string;
  searchTerm: string;
  businessCategory?: string;
} | null;

type AuthSnapshot = {
  isAuthenticated: boolean;
  isBuyer: boolean;
  buyerOrgId: string;
};

function readAuthSnapshot(): AuthSnapshot {
  if (typeof window === "undefined") {
    return { isAuthenticated: false, isBuyer: false, buyerOrgId: "" };
  }
  const token = localStorage.getItem("sg_token");
  if (!token) return { isAuthenticated: false, isBuyer: false, buyerOrgId: "" };
  try {
    const rawMem = localStorage.getItem("sg_membership");
    const membership = rawMem ? JSON.parse(rawMem) : null;
    const role = String(membership?.role || "").toUpperCase();
    const orgId = String(membership?.organizationId || membership?.organization?.id || "");
    return {
      isAuthenticated: true,
      isBuyer: role === "BUYER" && Boolean(orgId),
      buyerOrgId: orgId,
    };
  } catch {
    return { isAuthenticated: true, isBuyer: false, buyerOrgId: "" };
  }
}

function formatListingLabel(count: number | undefined): string | null {
  if (typeof count !== "number" || Number.isNaN(count)) return null;
  if (count === 0) return "Custom Sourcing";
  return count === 1 ? "1 listing" : `${count} listings`;
}

const CATEGORY_IMAGE_OVERRIDES: Record<string, string> = {
  // Garments: use the matching local category photography.
  "g-blazers": "/images/categories/v2/blazers.jpg",
  "g-jeans": "/images/categories/v2/jeans.jpg",
  "g-trousers": "/images/categories/garments/trousers.png",
  "g-uniforms": "/images/categories/v2/school-uniforms.jpg",
  "g-tops": "/images/categories/v2/kurtis.jpg",
  "g-shorts": "/images/categories/v2/shorts.jpg",
  "g-skirts": "/images/categories/v2/gowns.jpg",
  "g-leggings": "/images/categories/v2/leggings.jpg",
  "g-joggers": "/images/categories/v2/joggers.jpg",
  "g-cargo-pants": "/images/categories/v2/cargo-pants.jpg",
  "g-track-pants": "/images/categories/v2/track-pants.jpg",
  "g-sweaters": "/images/categories/v2/sweaters.jpg",
  "g-cardigans": "/images/categories/v2/cardigans.jpg",
  "g-coats": "/images/categories/v2/coats.jpg",
  "g-suits": "/images/categories/v2/blazers.jpg",
  "g-ethnic": "/images/categories/ethnic-wear.png",
  "g-activewear": "/images/categories/v2/sportswear.jpg",
  "g-sportswear": "/images/categories/v2/sportswear.jpg",
  "g-innerwear": "/images/categories/innerwear-and-loungewear.png",
  "g-nightwear": "/images/categories/nightwear.png",
  "g-coords": "/images/categories/v2/overalls.jpg",
  "g-tank-tops": "/images/categories/t-shirts.png",
  "g-jumpsuits": "/images/categories/v2/jumpsuits.jpg",
  "g-overalls": "/images/categories/v2/overalls.jpg",
  "g-swimwear": "/images/categories/v2/swimwear.jpg",
  "g-maternity": "/images/categories/v2/gowns.jpg",

  // Women's Wear: remove mismatched/generic assets and use category-specific images.
  "ww-kurtis": "/images/categories/v2/kurtis.jpg",
  "ww-dresses": "/images/categories/v2/gowns.jpg",
  "ww-tops": "/images/categories/t-shirts.png",
  "ww-coords": "/images/categories/v2/overalls.jpg",
  "ww-skirts": "/images/categories/v2/gowns.jpg",
  "ww-jeans": "/images/categories/v2/jeans.jpg",
  "ww-trousers": "/images/categories/garments/trousers.png",
  "ww-tshirts": "/images/categories/t-shirts.png",
  "ww-shirts": "/images/categories/shirts.png",
  "ww-hoodies": "/images/categories/hoodies-and-sweatshirts.png",
  "ww-jackets": "/images/categories/jackets-and-coats.png",
  "ww-ethnic": "/images/categories/ethnic-wear.png",
  "ww-leggings": "/images/categories/v2/leggings.jpg",
  "ww-palazzos": "/images/categories/garments/trousers.png",
  "ww-shorts": "/images/categories/v2/shorts.jpg",
  "ww-jumpsuits": "/images/categories/v2/jumpsuits.jpg",
  "ww-gowns": "/images/categories/v2/gowns.jpg",
  "ww-sarees": "/images/categories/v2/sarees.jpg",
  "ww-lehengas": "/images/categories/v2/lehengas.jpg",
  "ww-blouses": "/images/categories/v2/kurtis.jpg",
  "ww-tunics": "/images/categories/v2/kurtis.jpg",
  "ww-activewear": "/images/categories/v2/sportswear.jpg",
  "ww-nightwear": "/images/categories/nightwear.png",
  "ww-innerwear": "/images/categories/innerwear-and-loungewear.png",
  "ww-sweaters": "/images/categories/v2/sweaters.jpg",
  "ww-coats": "/images/categories/v2/coats.jpg",
  "ww-uniforms": "/images/categories/v2/school-uniforms.jpg",

  // Sampling: each sample tile should show the sample type, not an unrelated product.
  "s-proto": "/images/categories/sampling/proto-sample.jpg",
  "s-fit": "/images/categories/sampling/fit-sample.jpg",
  "s-sizeset": "/images/categories/sampling/size-set.jpg",
  "s-wash": "/images/categories/sampling/wash-sample.jpg",
  "sc-tops": "/images/categories/sampling/tops.jpg",
  "sc-bottoms": "/images/categories/sampling/bottoms.jpg",
  "sc-dresses": "/images/categories/sampling/dresses.jpg",
  "sc-outerwear": "/images/categories/sampling/outerwear.jpg",
  "sc-fabrics": "/images/categories/v2/designer-fabrics.jpg",
  "sc-trims": "/images/categories/v2/trim-samples.jpg",

  // Men's Wear: fill icon-only tiles with the closest matching apparel photography.
  "mw-jeans": "/images/categories/v2/jeans.jpg",
  "mw-trousers": "/images/categories/garments/trousers.png",
  "mw-shorts": "/images/categories/v2/shorts.jpg",
  "mw-trackpants": "/images/categories/v2/track-pants.jpg",
  "mw-suits": "/images/categories/v2/blazers.jpg",
  "mw-blazers": "/images/categories/v2/blazers.jpg",
  "mw-ethnic": "/images/categories/ethnic-wear.png",
  "mw-innerwear": "/images/categories/innerwear-and-loungewear.png",
  "mw-winter": "/images/categories/winter-wear.png",
  "mw-uniforms": "/images/categories/uniforms-and-workwear.png",
  "mw-joggers": "/images/categories/v2/joggers.jpg",
  "mw-cargo": "/images/categories/v2/cargo-pants.jpg",
  "mw-tracksuits": "/images/categories/v2/sportswear.jpg",
  "mw-cardigans": "/images/categories/v2/cardigans.jpg",
  "mw-coats": "/images/categories/v2/coats.jpg",
  "mw-nightwear": "/images/categories/nightwear.png",
  "mw-vests": "/images/categories/v2/vests.jpg",
  "mw-workwear": "/images/uniforms-and-workwear.png",

  // Fabrics: assign matching swatch/texture images to previously icon-only tiles.
  "f-blended": "/images/categories/v2/blended-fabrics.jpg",
  "f-spandex": "/images/categories/v2/spandex-elastane.jpg",
  "f-satin": "/images/categories/v2/silk.png",
  "f-chiffon": "/images/categories/v2/chiffon.jpg",
  "f-georgette": "/images/categories/v2/chiffon.jpg",
  "f-organza": "/images/categories/v2/organza.jpg",
  "f-crepe": "/images/categories/v2/viscose.jpg",
  "f-twill": "/images/categories/v2/twill.jpg",
  "f-poplin": "/images/categories/fabrics/cotton.jpg",
  "f-canvas": "/images/categories/v2/canvas.jpg",
  "f-muslin": "/images/categories/v2/muslin.jpg",
  "f-jersey": "/images/categories/v2/jersey.jpg",
  "f-rib-knit": "/images/categories/knitted-fabrics.png",
  "f-terry": "/images/categories/fabrics/knitted.jpg",
  "f-nonwoven": "/images/categories/sustainable-materials.png",
  "f-modal": "/images/categories/fabrics/viscose.jpg",
  "f-tencel": "/images/categories/sustainable-materials.png",

  // Trims: use the actual trim photography instead of generic icons/mismatched images.
  "t-labels": "/images/categories/labels-and-tags.png",
  "t-threads": "/images/categories/v2/threads.jpg",
  "t-interlining": "/images/categories/v2/interlining-fusing.jpg",
  "t-velcro": "/images/categories/v2/velcro.jpg",
  "t-patches": "/images/categories/labels-and-tags.png",
  "t-buckles": "/images/categories/textile-accessories.png",
  "t-drawstrings": "/images/categories/trims/drawcords.jpg",
  "t-piping": "/images/categories/trims/tapes.jpg",
  "t-braids": "/images/categories/trims/ribbons.jpg",
  "t-appliques": "/images/categories/v2/appliques.jpg",

  // Kids: use dedicated kids' photography where available.
  "kw-btshirts": "/images/categories/t-shirts.png",
  "kw-bshirts": "/images/categories/shirts.png",
  "kw-bsets": "/images/categories/kids-wear.png",
  "kw-gdresses": "/images/categories/kids-wear.png",
  "kw-gtops": "/images/categories/kids-wear.png",
  "kw-gsets": "/images/categories/kids-wear.png",
  "kw-uniforms": "/images/categories/v2/school-uniforms.jpg",
  "kw-hoodies": "/images/categories/hoodies-and-sweatshirts.png",
  "kw-jeans": "/images/categories/v2/jeans.jpg",
  "kw-baby": "/images/categories/v2/baby-clothing.jpg",
  "kw-winter": "/images/categories/winter-wear.png",
  "kw-nightwear": "/images/categories/nightwear.png",
  "kwa-0-2": "/images/categories/v2/baby-clothing.jpg",
  "kwa-3-5": "/images/categories/v2/kids-3-5.jpg",
  "kwa-6-9": "/images/categories/kids-wear.png",
  "kwa-10-14": "/images/categories/kids-wear.png",
};

function getCategoryTileImage(item: CategoryTileItem): string | undefined {
  return CATEGORY_IMAGE_OVERRIDES[item.id] || item.image;
}

export default function BuyerCategoriesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rightScrollRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [auth, setAuth] = useState<AuthSnapshot>({
    isAuthenticated: false,
    isBuyer: false,
    buyerOrgId: "",
  });

  const urlTab = searchParams.get("tab");
  const urlSubcategory = searchParams.get("subcategory") || "";
  const isGuestQuery = searchParams.get("guest") === "1";

  const [activeKey, setActiveKey] = useState<CategoryScreenKey>(() =>
    resolveCategoryScreenKey(urlTab)
  );
  const [selectedSubcategoryLabel, setSelectedSubcategoryLabel] = useState<string>(
    urlSubcategory
  );

  // Hub summary counts
  const [summary, setSummary] = useState<CategoryHubSummary | null>(null);
  const [summaryError, setSummaryError] = useState("");

  // Category search state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Wishlist & Cart
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<MarketplaceProduct[]>([]);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartEntry[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartSubmitting, setCartSubmitting] = useState(false);

  // Service capability modal
  const [activeService, setActiveService] = useState<ServiceModalState>(null);
  const [serviceSuppliers, setServiceSuppliers] = useState<any[]>([]);
  const [serviceLoading, setServiceLoading] = useState(false);
  const [serviceError, setServiceError] = useState("");

  // Toast
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "err" } | null>(null);
  const showToast = useCallback((text: string, tone: "ok" | "err" = "ok") => {
    setToast({ text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    setAuth(readAuthSnapshot());
    if (!isMobileWebViewport()) return;
    const syncAuth = () => setAuth(readAuthSnapshot());
    window.addEventListener("storage", syncAuth);
    window.addEventListener("sg_workspace_changed", syncAuth);
    window.addEventListener("sg_session_expired", syncAuth);
    window.addEventListener("focus", syncAuth);
    return () => {
      window.removeEventListener("storage", syncAuth);
      window.removeEventListener("sg_workspace_changed", syncAuth);
      window.removeEventListener("sg_session_expired", syncAuth);
      window.removeEventListener("focus", syncAuth);
    };
  }, []);

  const guestMode =
    isMobileWebViewport() && auth.isAuthenticated && auth.isBuyer
      ? false
      : !auth.isAuthenticated || isGuestQuery;

  const activeConfig: CategoryScreenConfig = useMemo(
    () => CATEGORY_MODULE_SCREENS.find((s) => s.key === activeKey) || CATEGORY_MODULE_SCREENS[0],
    [activeKey]
  );

  // Keep active tab synced with URL parameters for browser Back/Forward navigation
  useEffect(() => {
    const nextKey = resolveCategoryScreenKey(urlTab);
    if (isMobileWebViewport() && nextKey === "manufacturing") {
      setActiveKey("all-categories");
      setSelectedSubcategoryLabel("");
      const fallbackQuery = new URLSearchParams({ tab: "all-categories" });
      if (isGuestQuery) fallbackQuery.set("guest", "1");
      router.replace(`/buyer/categories?${fallbackQuery.toString()}`);
      return;
    }
    setActiveKey(nextKey);
    setSelectedSubcategoryLabel(urlSubcategory);
  }, [urlTab, urlSubcategory, isGuestQuery, router]);

  const buildCategoriesUrl = useCallback(
    (tab: CategoryScreenKey, subcategory?: string) => {
      const qs = new URLSearchParams();
      qs.set("tab", tab);
      if (subcategory) qs.set("subcategory", subcategory);
      if (guestMode) qs.set("guest", "1");
      return `/buyer/categories?${qs.toString()}`;
    },
    [guestMode]
  );

  const buildHomeUrl = useCallback(
    (extraParams?: Record<string, string>) => {
      const qs = new URLSearchParams();
      if (extraParams) {
        Object.entries(extraParams).forEach(([k, v]) => {
          if (v) qs.set(k, v);
        });
      }
      if (guestMode) qs.set("guest", "1");
      const s = qs.toString();
      return s ? `/buyer/products?${s}` : "/buyer/products";
    },
    [guestMode]
  );

  const buildCategoryPlpUrl = useCallback(
    (params: Record<string, string>, label: string) => {
      const qs = new URLSearchParams();
      qs.set("mode", "category");
      if (label) qs.set("label", label);
      Object.entries(params).forEach(([k, v]) => {
        if (v) qs.set(k, v);
      });
      if (guestMode) qs.set("guest", "1");
      return `/buyer/products?${qs.toString()}`;
    },
    [guestMode]
  );

  // Load `/category-hub` summary with `/marketplace-categories` fallback
  const loadSummary = useCallback(async () => {
    setSummaryError("");
    try {
      const data = await api.get<CategoryHubSummary>("/category-hub");
      setSummary(data);
    } catch (err: any) {
      const msg = err?.message || "";
      if (/route not found|not found|404/i.test(msg)) {
        try {
          const fallback = await api.get<{
            categories?: any[];
            supplierSourcing?: any[];
            productGarment?: any[];
          }>("/marketplace-categories");
          setSummary({
            categories: Array.isArray(fallback?.categories)
              ? fallback.categories
              : [...(fallback?.supplierSourcing || []), ...(fallback?.productGarment || [])],
            productCounts: {},
            supplierCounts: {},
            capabilityCounts: {},
          });
        } catch (fallbackErr: any) {
          setSummaryError(fallbackErr?.message || "Unable to load category data");
        }
      } else {
        setSummaryError(msg || "Unable to load category data");
      }
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  // Wishlist & Cart loading
  const loadWishlistAndCart = useCallback(async () => {
    if (!auth.isBuyer) {
      setWishlistIds(readGuestWishlistIds());
      setCartItems(readGuestCartEntries());
      return;
    }
    try {
      const [wishRes, cartRes] = await Promise.allSettled([
        api.get<{ items?: string[] }>("/product-favorites"),
        api.get<{
          items?: Array<{
            id: string;
            quantity: number;
            variantSelections?: any;
            catalogItem: MarketplaceProduct;
          }>;
        }>(`/cart?organizationId=${encodeURIComponent(auth.buyerOrgId)}`),
      ]);
      if (wishRes.status === "fulfilled") {
        setWishlistIds(Array.isArray(wishRes.value?.items) ? wishRes.value.items : []);
      }
      if (cartRes.status === "fulfilled") {
        const mapped: CartEntry[] = (cartRes.value?.items || [])
          .filter((row) => Boolean(row?.catalogItem?.id))
          .map((row) => ({
            id: row.id,
            catalogItemId: row.catalogItem.id,
            quantity: Number(row.quantity || 1),
            variantSelections: row.variantSelections || null,
            product: row.catalogItem,
          }));
        setCartItems(mapped);
      }
    } catch {
      // preserve state
    }
  }, [auth.isBuyer, auth.buyerOrgId]);

  useEffect(() => {
    void loadWishlistAndCart();
  }, [loadWishlistAndCart]);

  useEffect(() => {
    if (!wishlistOpen || wishlistIds.length === 0) {
      if (wishlistIds.length === 0) setWishlistProducts([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get<{ items?: MarketplaceProduct[] }>("/products?limit=60");
        const pool = Array.isArray(res?.items) ? res.items : [];
        const set = new Set(wishlistIds);
        if (!cancelled) setWishlistProducts(pool.filter((p) => set.has(p.id)));
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [wishlistOpen, wishlistIds]);

  const handleSelectTab = useCallback(
    (nextKey: CategoryScreenKey, preselectSub?: string) => {
      if (isMobileWebViewport() && nextKey === "manufacturing") return;
      router.push(buildCategoriesUrl(nextKey, preselectSub));
      if (rightScrollRef.current) {
        rightScrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [buildCategoriesUrl, router]
  );

  const handleBackPress = useCallback(() => {
    if (selectedSubcategoryLabel) {
      router.push(buildCategoriesUrl(activeKey));
      return;
    }
    if (window.history.length > 1) {
      router.back();
      return;
    }
    if (activeKey !== "all-categories") {
      router.push(buildCategoriesUrl("all-categories"));
      return;
    }
    router.push(buildHomeUrl());
  }, [activeKey, buildCategoriesUrl, buildHomeUrl, router, selectedSubcategoryLabel]);

  const loadServiceSuppliers = useCallback(async (searchTerm: string) => {
    setServiceLoading(true);
    setServiceError("");
    try {
      const rows = await api.get<any[]>(`/suppliers?q=${encodeURIComponent(searchTerm)}`);
      setServiceSuppliers(Array.isArray(rows) ? rows : []);
    } catch (err: any) {
      setServiceSuppliers([]);
      setServiceError(err?.message || "Unable to load matching suppliers");
    } finally {
      setServiceLoading(false);
    }
  }, []);

  // Tile click -> navigates to Category PLP (`/buyer/products?mode=category&...`) or switches tab / service modal
  const handleTileAction = useCallback(
    (tile: CategoryTileItem) => {
      const action: CategoryActionTarget = tile.action;
      if (action.type === "tab") {
        handleSelectTab(action.tab, action.preselectSubcategory);
        return;
      }

      if (action.type === "products") {
        router.push(buildCategoryPlpUrl(action.params, action.label));
        return;
      }

      if (action.type === "rfq") {
        const rfqUrl = `/rfqs?category=${encodeURIComponent(action.category)}&productName=${encodeURIComponent(
          action.productName
        )}`;
        if (isMobileWebViewport() ? !auth.isBuyer : !auth.isAuthenticated) {
          router.push(
            isMobileWebViewport() ? `/login?redirect=${encodeURIComponent(rfqUrl)}` : "/login"
          );
          return;
        }
        router.push(rfqUrl);
        return;
      }

      if (action.type === "service_modal") {
        setActiveService({
          title: action.title,
          subtitle: action.subtitle,
          searchTerm: action.searchTerm,
          businessCategory: action.businessCategory,
        });
        void loadServiceSuppliers(action.searchTerm);
      }
    },
    [auth.isAuthenticated, buildCategoryPlpUrl, handleSelectTab, loadServiceSuppliers, router]
  );

  // Category & Subcategory Search
  const categorySearchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const hits: Array<{
      key: CategoryScreenKey;
      label: string;
      parent: string;
      item?: CategoryTileItem;
    }> = [];
    for (const screen of CATEGORY_MODULE_SCREENS) {
      if (
        screen.headerTitle.toLowerCase().includes(q) ||
        screen.sidebarLabel.toLowerCase().includes(q)
      ) {
        hits.push({ key: screen.key, label: screen.headerTitle, parent: "Category" });
      }
      for (const sec of screen.sections) {
        for (const it of sec.items) {
          if (it.label.toLowerCase().includes(q)) {
            hits.push({
              key: screen.key,
              label: it.label,
              parent: screen.headerTitle,
              item: it,
            });
          }
        }
      }
    }
    return hits.slice(0, 12);
  }, [searchQuery]);

  const handleOpenProduct = useCallback(
    (product: MarketplaceProduct) => {
      const suffix = guestMode ? "?guest=1" : "";
      router.push(`/buyer/products/${encodeURIComponent(product.id)}${suffix}`);
    },
    [guestMode, router]
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlistIds.includes(productId);
      const next = exists
        ? wishlistIds.filter((id) => id !== productId)
        : [...wishlistIds, productId];
      setWishlistIds(next);

      if (!auth.isBuyer) {
        writeGuestWishlistIds(next);
        showToast(exists ? "Removed from wishlist" : "Saved to wishlist");
        return;
      }

      try {
        if (exists) {
          await api.delete(`/product-favorites/${encodeURIComponent(productId)}`);
          showToast("Removed from wishlist");
        } else {
          await api.put(`/product-favorites/${encodeURIComponent(productId)}`, {});
          showToast("Saved to wishlist");
        }
        if (isMobileWebViewport()) {
          window.dispatchEvent(new CustomEvent("sg-wishlist-updated"));
        }
      } catch (err: any) {
        setWishlistIds(wishlistIds);
        showToast(err?.message || "Could not update wishlist", "err");
      }
    },
    [auth.isBuyer, showToast, wishlistIds]
  );

  const updateCartQty = useCallback(
    async (entry: CartEntry, nextQty: number) => {
      if (!auth.isBuyer) {
        const updated = cartItems.map((c) => (c.id === entry.id ? { ...c, quantity: nextQty } : c));
        setCartItems(updated);
        writeGuestCartEntries(updated);
        return;
      }
      try {
        await api.patch(`/cart/items/${encodeURIComponent(entry.id)}`, {
          buyerOrgId: auth.buyerOrgId,
          quantity: nextQty,
        });
        await loadWishlistAndCart();
      } catch (err: any) {
        showToast(err?.message || "Failed to update quantity", "err");
      }
    },
    [auth.buyerOrgId, auth.isBuyer, cartItems, loadWishlistAndCart, showToast]
  );

  const removeCartItem = useCallback(
    async (entry: CartEntry) => {
      if (!auth.isBuyer) {
        const updated = cartItems.filter((c) => c.id !== entry.id);
        setCartItems(updated);
        writeGuestCartEntries(updated);
        showToast("Removed from cart");
        return;
      }
      try {
        await api.delete(
          `/cart/items/${encodeURIComponent(entry.id)}?organizationId=${encodeURIComponent(
            auth.buyerOrgId
          )}`
        );
        await loadWishlistAndCart();
        if (isMobileWebViewport()) window.dispatchEvent(new CustomEvent("sg-cart-updated"));
        showToast("Removed from cart");
      } catch (err: any) {
        showToast(err?.message || "Failed to remove item", "err");
      }
    },
    [auth.buyerOrgId, auth.isBuyer, cartItems, loadWishlistAndCart, showToast]
  );

  const clearCart = useCallback(async () => {
    if (!auth.isBuyer) {
      setCartItems([]);
      writeGuestCartEntries([]);
      showToast("Cart cleared");
      return;
    }
    try {
      await api.delete(`/cart?organizationId=${encodeURIComponent(auth.buyerOrgId)}`);
      setCartItems([]);
      if (isMobileWebViewport()) window.dispatchEvent(new CustomEvent("sg-cart-updated"));
      showToast("Cart cleared");
    } catch (err: any) {
      showToast(err?.message || "Failed to clear cart", "err");
    }
  }, [auth.buyerOrgId, auth.isBuyer, showToast]);

  const submitCartRfq = useCallback(
    async ({
      deliveryLocation,
      instructions,
    }: {
      deliveryLocation: string;
      instructions: string;
    }) => {
      if (!auth.isBuyer) return;
      setCartSubmitting(true);
      try {
        await api.post("/cart/submit-rfq", {
          buyerOrgId: auth.buyerOrgId,
          deliveryLocation,
          instructions: instructions || undefined,
          items: cartItems.map((entry) => ({
            cartItemId: entry.id,
            quantity: entry.quantity,
          })),
        });
        setCartOpen(false);
        await loadWishlistAndCart();
        showToast("RFQ request sent to verified suppliers!");
      } catch (err: any) {
        showToast(err?.message || "Failed to submit RFQ", "err");
      } finally {
        setCartSubmitting(false);
      }
    },
    [auth.buyerOrgId, auth.isBuyer, cartItems, loadWishlistAndCart, showToast]
  );

  const activeCountMeta = useMemo(() => {
    if (!summary) return null;
    if (activeConfig.countCategoryKey && summary.productCounts) {
      return formatListingLabel(summary.productCounts[activeConfig.countCategoryKey]);
    }
    if (activeConfig.key === "manufacturing" && summary.supplierCounts) {
      const totalSup = Object.values(summary.supplierCounts).reduce((a, b) => a + b, 0);
      return totalSup > 0 ? `${totalSup} verified partners` : null;
    }
    return null;
  }, [activeConfig, summary]);

  const renderTileCard = (item: CategoryTileItem, section: CategorySectionBlock) => {
    const tileImage = getCategoryTileImage(item);
    const isHighlighted =
      Boolean(selectedSubcategoryLabel) &&
      selectedSubcategoryLabel.toLowerCase() === item.label.toLowerCase();

    if (section.layout === "segment2x2") {
      return (
        <button
          key={item.id}
          type="button"
          className="sg-seg-card"
          onClick={() => handleTileAction(item)}
        >
          <span className="sg-seg-text-col">
            <span className="sg-seg-title">{item.label}</span>
            <span className="sg-seg-explore">
              <span>Explore</span>
              <span aria-hidden="true">→</span>
            </span>
          </span>
          {tileImage && (
            <span className="sg-seg-img-wrap">
              <OptimizedImage src={tileImage} alt={item.label} preset="category" width={96} height={96} />
            </span>
          )}
        </button>
      );
    }

    if (section.layout === "iconRow4") {
      return (
        <button
          key={item.id}
          type="button"
          className={`sg-icon4-card ${isHighlighted ? "selected" : ""}`}
          onClick={() => handleTileAction(item)}
        >
          <span className="sg-icon4-circle">
            <span className="material-symbols-outlined">
              {item.icon || "category"}
            </span>
          </span>
          <span className="sg-grid4-label">{item.label}</span>
        </button>
      );
    }

    if (section.layout === "grid3") {
      return (
        <button
          key={item.id}
          type="button"
          className={`sg-grid3-card ${isHighlighted ? "selected" : ""}`}
          onClick={() => handleTileAction(item)}
        >
          <span className="sg-grid3-img-box">
            {tileImage ? (
              <OptimizedImage src={tileImage} alt={item.label} preset="category" width={120} height={120} />
            ) : (
              <span className="material-symbols-outlined">
                {item.icon || "category"}
              </span>
            )}
          </span>
          <span className="sg-grid3-label">{item.label}</span>
        </button>
      );
    }

    return (
      <button
        key={item.id}
        type="button"
        className={`sg-grid4-card ${isHighlighted ? "selected" : ""}`}
        onClick={() => handleTileAction(item)}
      >
        <span className="sg-grid4-img-box">
          {tileImage ? (
            <OptimizedImage src={tileImage} alt={item.label} preset="category" width={96} height={96} />
          ) : (
            <span className="sg-grid4-icon-inner">
              <span className="material-symbols-outlined">
                {item.icon || "category"}
              </span>
            </span>
          )}
        </span>
        <span className="sg-grid4-label">{item.label}</span>
      </button>
    );
  };

  return (
    <div className="sg-cat-viewport">
      <div className="sg-cat-shell">
        {/* A. FIXED TOP BRAND HEADER */}
        <BuyerMobileHeader
          cartCount={cartItems.length}
          wishlistCount={wishlistIds.length}
          guestMode={guestMode}
          onLogoPress={() => router.push(buildHomeUrl())}
        />

        {/* B. CATEGORY SUBHEADER */}
        <div className="sg-cat-subheader">
          <div className="sg-cat-subheader-left">
            {(activeConfig.showBackArrow || selectedSubcategoryLabel) && (
              <button
                type="button"
                className="sg-cat-back-btn"
                onClick={handleBackPress}
                aria-label="Back to previous category"
              >
                <span className="material-symbols-outlined">arrow_back</span>
              </button>
            )}
            <h1>{activeConfig.headerTitle}</h1>
          </div>

          <button
            type="button"
            className={`sg-cat-search-toggle ${searchOpen ? "active" : ""}`}
            onClick={() => {
              const next = !searchOpen;
              setSearchOpen(next);
              if (next) {
                window.setTimeout(() => searchInputRef.current?.focus(), 60);
              } else {
                setSearchQuery("");
              }
            }}
            aria-label="Search categories and products"
          >
            <svg viewBox="0 0 24 24" className="sg-cat-search-svg" aria-hidden="true">
              <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2.1" />
              <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* EXPANDABLE CATEGORY SEARCH BAR */}
        {searchOpen && (
          <div className="sg-cat-search-bar">
            <form
              className="sg-cat-search-input-wrap"
              onSubmit={(e) => {
                e.preventDefault();
                const q = searchQuery.trim();
                if (!q) return;
                router.push(buildCategoryPlpUrl({ q }, q));
              }}
            >
              <span className="material-symbols-outlined">search</span>
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search categories, hoodies, cotton, zippers..."
                aria-label="Search categories and subcategories"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear category search"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              )}
            </form>

            {categorySearchMatches.length > 0 && (
              <div className="sg-cat-search-chips">
                {categorySearchMatches.map((m, idx) => (
                  <button
                    key={`${m.key}-${m.label}-${idx}`}
                    type="button"
                    className="sg-cat-match-chip"
                    onClick={() => {
                      setSearchOpen(false);
                      if (m.item) {
                        handleTileAction(m.item);
                      } else {
                        handleSelectTab(m.key);
                      }
                    }}
                  >
                    <strong>{m.label}</strong>
                    <span>{m.parent}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* API ERROR STRIP */}
        {summaryError && (
          <div className="sg-cat-error-strip">
            <span>{summaryError}</span>
            <button type="button" onClick={() => void loadSummary()}>
              Retry
            </button>
          </div>
        )}

        {/* C & D. SPLIT SIDEBAR + DYNAMIC RIGHT CONTENT */}
        <div className="sg-cat-split">
          <aside className="sg-cat-sidebar" role="tablist" aria-label="Category sections">
            {CATEGORY_MODULE_SCREENS
              .filter(
                (tab) =>
                  tab.key !== "kids-wear" &&
                  tab.key !== "more" &&
                  !(isMobileWebViewport() && tab.key === "manufacturing")
              )
              .map((tab) => {
              const isActive = tab.key === activeKey;
              const isForYou = tab.key === "all-categories";
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`sg-sb-item ${isActive ? "active" : ""}`}
                  onClick={() => handleSelectTab(tab.key)}
                >
                  {isActive && <span className="sg-sb-indicator" aria-hidden="true" />}
                  <span
                    className={`sg-sb-thumb ${isActive ? "active" : ""} ${
                      isForYou && isActive ? "for-you-active" : ""
                    }`}
                  >
                    {tab.sidebarImage ? (
                      <OptimizedImage src={tab.sidebarImage} alt={tab.sidebarLabel} preset="thumbnail" width={64} height={64} />
                    ) : isForYou ? (
                      <svg viewBox="0 0 24 24" className="sg-sb-bag-svg" aria-hidden="true">
                        <path
                          d="M6.5 8h11l1.1 11.2a1.3 1.3 0 0 1-1.3 1.4H6.7a1.3 1.3 0 0 1-1.3-1.4L6.5 8Z"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M9 8V6.8a3 3 0 0 1 6 0V8"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                        />
                      </svg>
                    ) : (
                      <span className="material-symbols-outlined">
                        {tab.sidebarIcon || "category"}
                      </span>
                    )}
                  </span>
                  <span className="sg-sb-label">{tab.sidebarLabel}</span>
                </button>
              );
            })}
          </aside>

          <main ref={rightScrollRef} className="sg-cat-content">
            {activeConfig.sections
              .filter((section) => {
                if (activeConfig.key === "garments") {
                  return section.title !== "Explore More";
                }
                if (activeConfig.key === "fabrics") {
                  return section.title !== "Browse by Use";
                }
                if (activeConfig.key === "sampling") {
                  return !section.title.trim().toLowerCase().includes("why use our sampling");
                }
                return true;
              })
              .map((section, idx) => (
              <section key={`${activeConfig.key}-${section.title}`} className="sg-cat-sec-block">
                {activeConfig.key !== "garments" && (
                <div className="sg-cat-sec-head">
                  <h2>{section.title}</h2>

                </div>
                )}

                <div
                  className={
                    section.layout === "grid3"
                      ? "sg-grid3-wrap"
                      : section.layout === "segment2x2"
                        ? "sg-seg-wrap"
                        : "sg-grid4-wrap"
                  }
                >
                  {section.items.map((item) => renderTileCard(item, section))}
                </div>
              </section>
            ))}
          </main>
        </div>

        {/* E. FIXED BOTTOM NAVIGATION */}
        <BuyerMobileBottomNav
          activeTab="categories"
          guestMode={guestMode}
          onHomePress={() => router.push(buildHomeUrl())}
          onCategoriesPress={() => handleSelectTab("all-categories")}
        />

        {toast && (
          <div className={`sg-home-toast ${toast.tone}`} role="status">
            {toast.text}
          </div>
        )}
      </div>

      {/* LIVE SERVICE / SUPPLIER CAPABILITY MODAL */}
      {activeService && (
        <div className="sg-sheet-backdrop" onClick={() => setActiveService(null)}>
          <div
            className="sg-sheet-panel sg-service-modal"
            role="dialog"
            aria-modal="true"
            aria-label={activeService.title}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sg-sheet-handle" />
            <div className="sg-sheet-header">
              <div>
                <h3>{activeService.title}</h3>
                <p className="sg-svc-subtitle">{activeService.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveService(null)}
                aria-label="Close service details"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="sg-svc-body">
              {serviceLoading ? (
                <div className="sg-svc-state">
                  <p>Finding verified suppliers for {activeService.title}...</p>
                </div>
              ) : serviceError ? (
                <div className="sg-svc-state">
                  <p>{serviceError}</p>
                  <button
                    type="button"
                    onClick={() => void loadServiceSuppliers(activeService.searchTerm)}
                  >
                    Try Again
                  </button>
                </div>
              ) : serviceSuppliers.length === 0 ? (
                <div className="sg-svc-empty">
                  <span className="material-symbols-outlined">factory</span>
                  <h4>Custom Sourcing Ready</h4>
                  <p>
                    Submit an RFQ for {activeService.title} and connect with verified STITCHGRID
                    manufacturers.
                  </p>
                </div>
              ) : (
                <div className="sg-svc-list">
                  <span className="sg-svc-cap-label">
                    Verified Matching Suppliers ({serviceSuppliers.length})
                  </span>
                  {serviceSuppliers.slice(0, 6).map((sup) => {
                    const org = sup?.organization || {};
                    const orgName = org.name || "Verified STITCHGRID Supplier";
                    const loc = [org.city, org.country].filter(Boolean).join(", ") || "India";
                    return (
                      <div key={sup.id || org.id || orgName} className="sg-svc-sup-card">
                        <div>
                          <strong>{orgName}</strong>
                          <p>
                            {loc}
                            {sup?.minOrderQuantity ? ` • MOQ ${sup.minOrderQuantity}` : ""}
                            {sup?.leadTimeDays ? ` • ${sup.leadTimeDays}d lead` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const title = activeService.title;
                            const biz = activeService.businessCategory || "Manufacturing";
                            const targetUrl = `/rfqs?supplierOrgId=${encodeURIComponent(
                              org.id || ""
                            )}&productCategory=${encodeURIComponent(
                              biz
                            )}&productName=${encodeURIComponent(title)}`;
                            setActiveService(null);
                            if (isMobileWebViewport() ? !auth.isBuyer : !auth.isAuthenticated) {
                              router.push(
                                isMobileWebViewport()
                                  ? `/login?redirect=${encodeURIComponent(targetUrl)}`
                                  : "/login"
                              );
                              return;
                            }
                            router.push(targetUrl);
                          }}
                        >
                          Send RFQ
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="sg-svc-footer">
              <button
                type="button"
                className="sg-filter-cancel-btn"
                onClick={() => {
                  const current = activeService;
                  setActiveService(null);
                  router.push(
                    buildCategoryPlpUrl(
                      {
                        q: current.searchTerm,
                        ...(current.businessCategory
                          ? { businessCategory: current.businessCategory }
                          : {}),
                      },
                      current.title
                    )
                  );
                }}
              >
                Browse Catalog
              </button>
              <button
                type="button"
                className="sg-filter-apply-btn"
                onClick={() => {
                  const current = activeService;
                  const targetUrl = `/rfqs?productCategory=${encodeURIComponent(
                    current.businessCategory || "Manufacturing"
                  )}&productName=${encodeURIComponent(current.title)}`;
                  setActiveService(null);
                  if (isMobileWebViewport() ? !auth.isBuyer : !auth.isAuthenticated) {
                    router.push(
                      isMobileWebViewport()
                        ? `/login?redirect=${encodeURIComponent(targetUrl)}`
                        : "/login"
                    );
                    return;
                  }
                  router.push(targetUrl);
                }}
              >
                Request Quote
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WISHLIST DRAWER MODAL */}
      {wishlistOpen && (
        <div className="sg-sheet-backdrop" onClick={() => setWishlistOpen(false)}>
          <div
            className="sg-cart-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Saved Wishlist"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sg-sheet-header">
              <h3>Saved Wishlist ({wishlistIds.length})</h3>
              <button
                type="button"
                onClick={() => setWishlistOpen(false)}
                aria-label="Close wishlist"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {wishlistIds.length === 0 ? (
              <div className="sg-cart-empty">
                <span className="material-symbols-outlined">favorite_border</span>
                <h4>Your wishlist is empty</h4>
                <p>Tap the heart icon on any product card to shortlist suppliers and styles.</p>
              </div>
            ) : (
              <div className="sg-cart-scroll">
                <div className="sg-cart-list">
                  {wishlistProducts.map((p) => {
                    const img = resolveMediaUrl(p.imageUrl || p.images?.[0]?.imageUrl || "");
                    const { price, unit } = computePriceInfo(p);
                    return (
                      <div
                        key={p.id}
                        className="sg-cart-item"
                        style={{ cursor: "pointer" }}
                        onClick={() => {
                          setWishlistOpen(false);
                          void handleOpenProduct(p);
                        }}
                      >
                        <div className="sg-cart-thumb">
                          {img ? <OptimizedImage src={img} alt={p.name} preset="thumbnail" width={96} height={96} /> : null}
                        </div>
                        <div className="sg-cart-item-body">
                          <div className="sg-cart-item-top">
                            <h5>{p.name}</h5>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void toggleWishlist(p.id);
                              }}
                              aria-label={`Remove ${p.name}`}
                            >
                              <span className="material-symbols-outlined">delete_outline</span>
                            </button>
                          </div>
                          <p className="sg-cart-item-meta">
                            {price} / {unit}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CART DRAWER MODAL */}
      <CartDrawerModal
        open={cartOpen}
        items={cartItems}
        isBuyerAuth={auth.isBuyer}
        submitting={cartSubmitting}
        onUpdateQty={(entry, nextQty) => void updateCartQty(entry, nextQty)}
        onRemoveItem={(entry) => void removeCartItem(entry)}
        onClearCart={() => void clearCart()}
        onSubmitRfq={submitCartRfq}
        onSignIn={() => {
          const dest =
            typeof window !== "undefined"
              ? `${window.location.pathname}${window.location.search}`
              : "/buyer/categories";
          router.push(`/login?redirect=${encodeURIComponent(dest)}`);
        }}
        onClose={() => setCartOpen(false)}
      />
    </div>
  );
}
