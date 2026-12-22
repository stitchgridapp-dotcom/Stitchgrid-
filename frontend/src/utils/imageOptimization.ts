import { resolveMediaUrl } from "@/components/marketplace/homeConfig";

export type ImagePresetKey =
  | "thumbnail"
  | "avatar"
  | "logo"
  | "category"
  | "productCard"
  | "productDetail"
  | "banner"
  | "fullscreen";

export const IMAGE_PRESETS: Record<
  ImagePresetKey,
  { width: number; height: number; sizes: string; quality: number }
> = {
  thumbnail: {
    width: 160,
    height: 160,
    sizes: "(max-width: 640px) 96px, 140px",
    quality: 75,
  },
  avatar: {
    width: 128,
    height: 128,
    sizes: "80px",
    quality: 75,
  },
  logo: {
    width: 256,
    height: 256,
    sizes: "(max-width: 640px) 96px, 160px",
    quality: 80,
  },
  category: {
    width: 240,
    height: 240,
    sizes: "(max-width: 640px) 96px, 140px",
    quality: 78,
  },
  productCard: {
    width: 480,
    height: 600,
    sizes: "(max-width: 640px) 48vw, (max-width: 1024px) 30vw, 280px",
    quality: 78,
  },
  productDetail: {
    width: 1080,
    height: 1200,
    sizes: "(max-width: 768px) 100vw, 640px",
    quality: 82,
  },
  banner: {
    width: 1440,
    height: 540,
    sizes: "(max-width: 640px) 100vw, 1280px",
    quality: 82,
  },
  fullscreen: {
    width: 1600,
    height: 1600,
    sizes: "100vw",
    quality: 85,
  },
};

const OPTIMIZABLE_HOSTS = [
  "lh3.googleusercontent.com",
  "images.unsplash.com",
];

const PRIVATE_SENSITIVE_SEGMENTS = [
  "/payment-proofs/",
  "/qc-reports/",
  "/defective-photos/",
  "/documents/",
  "/certifications/",
  "/chat-attachments/",
];

const NON_IMAGE_EXTENSIONS = /\.(mp4|mov|webm|m4v|pdf|svg)(\?.*)?$/i;

export function resolveOptimizedSrc(raw?: string | null): string {
  if (!raw) return "";
  return resolveMediaUrl(raw);
}

export function isPrivateSensitiveMedia(url: string): boolean {
  if (!url) return false;
  return PRIVATE_SENSITIVE_SEGMENTS.some((seg) => url.includes(seg));
}

export function isOptimizableImageSrc(url: string): boolean {
  if (!url) return false;
  if (/^(data:|blob:)/i.test(url)) return false;
  if (NON_IMAGE_EXTENSIONS.test(url)) return false;
  if (url.startsWith("/")) return true;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    if (host.endsWith(".supabase.co") && parsed.pathname.includes("/storage/v1/object/")) {
      return !isPrivateSensitiveMedia(url);
    }
    return OPTIMIZABLE_HOSTS.includes(host);
  } catch {
    return false;
  }
}
