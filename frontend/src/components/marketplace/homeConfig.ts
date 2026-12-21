import { API_BASE_URL } from "@/constants";

export type MarketplaceCategory = {
  id: string;
  slug: string;
  name: string;
  categoryGroup: "SUPPLIER_SOURCING" | "PRODUCT_GARMENT";
  filterType: "ALL" | "BUSINESS_CATEGORY" | "SUBCATEGORY" | "GENDER" | "KEYWORD" | "NONE";
  filterValue?: string | null;
  businessCategory?: string | null;
  gender?: string | null;
  imageRef?: string | null;
  displayOrder: number;
};

export type PromotionalBanner = {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  ctaLabel?: string;
  ctaDestination?: string;
  ctaParams?: Record<string, string> | null;
  assetRef?: string | null;
  imageUrl?: string | null;
  animationType:
    | "FABRIC_TO_FASHION"
    | "FLOATING_PRODUCTS"
    | "SLIDING_COLLECTION"
    | "STITCHING_MANUFACTURING"
    | "CARDS_3D_SHOWCASE"
    | string;
};

export type TrendingCreatorItem = {
  id: string;
  productId: string;
  name?: string | null;
  imageUrl: string;
  images?: string[] | null;
  organization: {
    id: string;
    name: string;
    city?: string | null;
    country?: string | null;
  };
};

export type PriceTier = {
  minQuantity: number;
  maxQuantity?: number | null;
  unitPrice: number | string;
};

export type ProductOffer = {
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number | string;
  startsAt: string;
  endsAt: string;
  minQuantity?: number | null;
  message?: string | null;
  isActive: boolean;
};

export type CartVariantLine = {
  variantKey: string;
  attributes: Record<string, string>;
  quantity: number;
  unitPrice?: number;
};

export type CartVariantSelections = {
  category?: string;
  unit?: string;
  purchaseType?: string;
  lines: CartVariantLine[];
};

export type MarketplaceProduct = {
  id: string;
  name: string;
  itemType?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  images?: { id?: string; imageUrl?: string | null; sortOrder?: number }[];
  moq?: number | null;
  unitPrice?: number | string | null;
  maxUnitPrice?: number | string | null;
  currency?: string;
  gender?: string | null;
  material?: string | null;
  gsm?: number | null;
  sizes?: string | null;
  colors?: string | null;
  customization?: boolean;
  manufacturingType?: string | null;
  businessCategory?: string | null;
  fabricDetails?: Record<string, any> | null;
  trimDetails?: Record<string, any> | null;
  productDetails?: Record<string, any> | null;
  priceTiers?: PriceTier[];
  offer?: ProductOffer | null;
  supplierProfile?: {
    id?: string;
    organization?: {
      id?: string;
      name?: string | null;
      city?: string | null;
      country?: string | null;
      verificationStatus?: string | null;
    } | null;
  } | null;
};

export type CartEntry = {
  id: string;
  catalogItemId: string;
  quantity: number;
  variantSelections?: CartVariantSelections | null;
  product: MarketplaceProduct;
};

export type QuickFilter =
  | "ALL"
  | "NEWEST"
  | "LOW_MOQ"
  | "POPULAR"
  | "PRICE_LOW"
  | "PRICE_HIGH";

export const SORT_OPTIONS: { label: string; value: QuickFilter }[] = [
  { label: "Recommended", value: "ALL" },
  { label: "Newest First", value: "NEWEST" },
  { label: "Lowest MOQ", value: "LOW_MOQ" },
  { label: "Most Popular", value: "POPULAR" },
  { label: "Price: Low to High", value: "PRICE_LOW" },
  { label: "Price: High to Low", value: "PRICE_HIGH" },
];

export const SUBCATEGORY_OPTIONS: Record<string, string[]> = {
  Garments: [
    "T-Shirts",
    "Shirts",
    "Polo T-Shirts",
    "Hoodies",
    "Sweatshirts",
    "Dresses",
    "Tops",
    "Jeans",
    "Trousers",
    "Shorts",
    "Skirts",
    "Co-ord Sets",
    "Jackets",
    "Tracksuits",
    "Activewear",
    "Kidswear",
    "Ethnic Wear",
    "Uniforms",
  ],
  Fabrics: [
    "Cotton",
    "Denim",
    "Knitted",
    "Polyester",
    "Linen",
    "Silk",
    "Woven",
    "Fleece",
    "Rayon / Viscose",
    "Wool",
    "Nylon",
    "Blended Fabric",
  ],
  Trims: [
    "Buttons",
    "Zippers",
    "Threads",
    "Labels & Tags",
    "Elastic Bands",
    "Laces & Ribbons",
    "Drawstrings",
    "Buckles & Fasteners",
    "Hooks & Eyelets",
    "Patches & Badges",
    "Interlining",
    "Velcro",
  ],
  Sampling: [
    "Proto Sample",
    "Fit Sample",
    "Size Set Sample",
    "Pre-Production Sample",
    "Salesman Sample",
    "Wash Test Sample",
    "Strike-Off Sample",
    "Lab Dip",
  ],
};

export const ALL_SUBCATEGORIES = Array.from(
  new Set(Object.values(SUBCATEGORY_OPTIONS).flat())
);

export const MARKETPLACE_CATEGORY_IMAGE_URLS: Record<string, string> = {
  "all-categories": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/all-categories.png",
  garments: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/garments.png",
  fabrics: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/fabrics.png",
  trims: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/trims.png",
  sampling: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/sampling.png",
  printing: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/printing.png",
  embroidery: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/embroidery.png",
  "labels-and-tags": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/labels-and-tags.png",
  "buttons-and-zippers": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/buttons-and-zippers.png",
  "laces-and-ribbons": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/laces-and-ribbons.png",
  packaging: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/packaging.png",
  "textile-accessories": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/textile-accessories.png",
  denim: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/denim.png",
  "knitted-fabrics": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/knitted-fabrics.png",
  "woven-fabrics": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/woven-fabrics.png",
  "leather-and-synthetic": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/leather-and-synthetic.png",
  "home-textiles": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/home-textiles.png",
  "sustainable-materials": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/sustainable-materials.png",
  "textile-machinery": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/textile-machinery.png",
  "washing-and-finishing": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/washing-and-finishing.png",
  "mens-wear": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/mens-wear.png",
  "womens-wear": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/womens-wear.png",
  "kids-wear": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/kids-wear.png",
  "t-shirts": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/t-shirts.png",
  shirts: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/shirts.png",
  "hoodies-and-sweatshirts": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/hoodies-and-sweatshirts.png",
  "jackets-and-coats": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/jackets-and-coats.png",
  "jeans-and-denim-wear": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/jeans-and-denim-wear.png",
  "dresses-and-kurtis": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/dresses-and-kurtis.png",
  "sportswear-and-activewear": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/sportswear-and-activewear.png",
  "uniforms-and-workwear": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/uniforms-and-workwear.png",
  "innerwear-and-loungewear": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/innerwear-and-loungewear.png",
  "ethnic-wear": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/ethnic-wear.png",
  "casual-wear": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/casual-wear.png",
  "formal-wear": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/formal-wear.png",
  "winter-wear": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/winter-wear.png",
  nightwear: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/nightwear.png",
  "baby-clothing": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/baby-clothing.png",
  "bags-and-backpacks": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/bags-and-backpacks.png",
  "caps-and-hats": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/caps-and-hats.png",
  socks: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/socks.png",
  "scarves-and-stoles": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/scarves-and-stoles.png",
  "towels-and-bath-linen": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/towels-and-bath-linen.png",
  "bedsheets-and-home-furnishing": "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/categories/bedsheets-and-home-furnishing.png",
};

export function getCategoryImageUrl(slug: string, imageRef?: string | null): string | null {
  if (MARKETPLACE_CATEGORY_IMAGE_URLS[slug]) {
    return MARKETPLACE_CATEGORY_IMAGE_URLS[slug];
  }
  if (imageRef) {
    const filename = imageRef.split("/").pop()?.replace(/\.png$/i, "");
    if (filename && MARKETPLACE_CATEGORY_IMAGE_URLS[filename]) {
      return MARKETPLACE_CATEGORY_IMAGE_URLS[filename];
    }
  }
  return null;
}

export const BANNER_ASSETS = {
  fabricToFashion: {
    video: "/images/home/banners/fabric-to-fashion/fabric-to-fashion.mp4",
    poster: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/auth/welcome-fabrics.jpg",
  },
  floatingProducts: [
    { label: "Garments", image: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/floating-products/showcase-garments.jpg" },
    { label: "Fabrics", image: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/floating-products/showcase-fabrics.jpg" },
    { label: "Shirts", image: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/floating-products/showcase-shirts.jpg" },
    { label: "Trims", image: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/floating-products/showcase-trims.jpg" },
  ],
  newCollection: [
    "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/new-collection/model-pink-overshirt.png",
    "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/new-collection/model-puffer-jacket.png",
    "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/new-collection/model-olive-overshirt.png",
    "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/new-collection/model-knit-sweater.png",
  ],
  manufacturing: {
    video: "/images/home/banners/manufacturing/sewing-machine.mp4",
    poster: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/manufacturing/sewing-machine-stitching.jpg",
  },
  trendingPairs: [
    [
      { label: "Hoodies", image: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/trending-products/photo-garments.jpg" },
      { label: "Denim", image: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/trending-products/photo-fabrics.jpg" },
    ],
    [
      { label: "Zippers & Trims", image: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/trending-products/photo-trims.jpg" },
      { label: "Woven Shirts", image: "https://cjcgjaaltiwhiyfxoesi.supabase.co/storage/v1/object/public/stitchgrid-static/assets/frontend/frontend/home/banners/trending-products/photo-shirts.jpg" },
    ],
  ],
};

export function resolveMediaUrl(value?: string | null): string {
  if (!value) return "";
  if (/^(https?:|data:|\/images\/)/i.test(value)) return value;
  const origin = API_BASE_URL.replace(/\/api\/?$/, "");
  return `${origin}${value.startsWith("/") ? "" : "/"}${value}`;
}

export function formatInrNumber(value: number): string {
  return Number.isInteger(value)
    ? value.toLocaleString("en-IN")
    : value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function supportsCustomization(product: MarketplaceProduct): boolean {
  if (product.customization) return true;
  if (product.businessCategory === "Fabrics") {
    return Boolean(product.fabricDetails?.customization || product.fabricDetails?.customPrint);
  }
  if (product.businessCategory === "Trims") {
    return Boolean(product.trimDetails?.customization || product.trimDetails?.customLogo);
  }
  return Boolean(product.productDetails?.customization);
}

export function isReadyStockProduct(product: MarketplaceProduct): boolean {
  const stockType =
    product.fabricDetails?.stockType ||
    product.trimDetails?.stockType ||
    product.productDetails?.stockType;
  return String(stockType || "").toUpperCase() === "READY_STOCK";
}

export function computePriceInfo(product: MarketplaceProduct) {
  const tierPrices = (product.priceTiers || [])
    .map((t) => Number(t.unitPrice))
    .filter((v) => v > 0);
  const low =
    product.unitPrice != null
      ? Number(product.unitPrice)
      : tierPrices.length
        ? Math.min(...tierPrices)
        : 0;
  const high =
    product.maxUnitPrice != null
      ? Number(product.maxUnitPrice)
      : tierPrices.length
        ? Math.max(...tierPrices)
        : low;
  const unit =
    product.businessCategory === "Fabrics"
      ? String(product.fabricDetails?.priceUnit || "meter").toLowerCase()
      : product.businessCategory === "Trims"
        ? String(product.trimDetails?.priceUnit || "pc").toLowerCase()
        : "pc";
  const price = low
    ? low === high
      ? `₹${formatInrNumber(low)}`
      : `₹${formatInrNumber(low)} – ₹${formatInrNumber(high)}`
    : "Price on request";
  return { price, unit, hasPrice: low > 0, low };
}

export function computeHighlightBadge(
  product: MarketplaceProduct,
  customizationOnly: boolean
) {
  const stockType =
    product.fabricDetails?.stockType ||
    product.trimDetails?.stockType ||
    product.productDetails?.stockType;
  const leadTime = product.fabricDetails?.leadTime || product.trimDetails?.leadTime;
  const customizable = supportsCustomization(product);

  if (customizationOnly && customizable) {
    return { tone: "amber" as const, icon: "spark" as const, label: "Customization supported" };
  }
  if (stockType === "READY_STOCK") {
    return {
      tone: "green" as const,
      icon: "shield" as const,
      label: leadTime ? `Ready · ${String(leadTime)}` : "Ready Stock Available",
    };
  }
  if (leadTime) {
    return { tone: "green" as const, icon: "shield" as const, label: `Lead time: ${String(leadTime)}` };
  }
  if ((product.priceTiers?.length || 0) > 0) {
    return {
      tone: "amber" as const,
      icon: "tag" as const,
      label: `Bulk pricing (${product.priceTiers!.length} tiers)`,
    };
  }
  if (customizable) {
    return { tone: "amber" as const, icon: "spark" as const, label: "Custom branding available" };
  }
  return { tone: "amber" as const, icon: "spark" as const, label: "Request instant quote" };
}

const GUEST_WISHLIST_KEY = "sg_guest_product_wishlist";
const GUEST_CART_KEY = "sg_guest_product_cart";

export function readGuestWishlistIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? [...new Set(parsed.filter((v): v is string => typeof v === "string"))] : [];
  } catch {
    return [];
  }
}

export function writeGuestWishlistIds(ids: string[]): string[] {
  const unique = [...new Set(ids)];
  if (typeof window !== "undefined") {
    if (unique.length) localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(unique));
    else localStorage.removeItem(GUEST_WISHLIST_KEY);
    window.dispatchEvent(new CustomEvent("sg-wishlist-updated"));
  }
  return unique;
}

export function readGuestCartEntries(): CartEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeGuestCartEntries(items: CartEntry[]): CartEntry[] {
  if (typeof window !== "undefined") {
    if (items.length) localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
    else localStorage.removeItem(GUEST_CART_KEY);
    window.dispatchEvent(new CustomEvent("sg-cart-updated"));
  }
  return items;
}
