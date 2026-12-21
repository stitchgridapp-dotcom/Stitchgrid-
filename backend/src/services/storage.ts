import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { env } from "../config/env";

let client: SupabaseClient | null = null;

function getStorageClient(): SupabaseClient {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !env.SUPABASE_STORAGE_BUCKET) {
    throw new Error("Supabase Storage is not configured. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_STORAGE_BUCKET.");
  }
  if (!client) {
    client = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  return client;
}

const FOLDER_BY_LABEL: Record<string, string> = {
  SUPPLIER_REEL: "supplier-reels",
  RFQ_SAMPLE_IMAGE: "rfq-samples",
  QC_REPORT: "qc-reports",
  QC_PHOTO: "qc-reports",
  "QC Inspection Photo": "qc-reports",
  "QC Defect Photo": "defective-photos",
  DEFECTIVE_PHOTO: "defective-photos",
  SAMPLE_PHOTO: "samples",
  PAYMENT_PROOF: "payment-proofs",
  CHAT_ATTACHMENT: "chat-attachments",
  DOCUMENT: "documents",
  SUPPLIER_CERTIFICATE: "certifications",
  COMPANY_LOGO: "business/logos",
  COVER_PHOTO: "business/covers",
  COMPANY_PHOTO: "business/gallery",
  FACTORY_PHOTO: "business/factory-photos",
  WORK_PROCESS: "business/work-process",
  PRODUCT_PORTFOLIO: "product-portfolio",
  TRENDY_COLLECTION: "trendy-collections",
};

export function getStorageFolder(label?: string): string {
  if (label?.startsWith("CAPABILITY_")) return "capability-images";
  return FOLDER_BY_LABEL[label || ""] || "attachments";
}

export async function uploadPrivateMedia(input: {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  label?: string;
  userId: string;
}): Promise<{ path: string; signedUrl: string }> {
  const supabase = getStorageClient();
  const bucket = env.SUPABASE_STORAGE_BUCKET!;
  const extension = path.extname(input.filename).toLowerCase().replace(/[^.a-z0-9]/g, "");
  const safeName = `${Date.now()}-${randomUUID()}${extension}`;
  const objectPath = `${getStorageFolder(input.label)}/${input.userId}/${safeName}`;

  const { error } = await supabase.storage.from(bucket).upload(objectPath, input.buffer, {
    contentType: input.mimeType,
    upsert: false,
    cacheControl: "3600",
  });
  if (error) throw new Error(`Supabase Storage upload failed: ${error.message}`);

  const { data, error: signedError } = await supabase.storage.from(bucket).createSignedUrl(objectPath, 60 * 60);
  if (signedError || !data?.signedUrl) {
    await supabase.storage.from(bucket).remove([objectPath]).catch(() => undefined);
    throw new Error("Unable to create a temporary media URL.");
  }
  return { path: objectPath, signedUrl: data.signedUrl };
}

export function isPrivateStoragePath(value: string): boolean {
  if (!value || value.length > 1024 || value.startsWith("/") || value.includes("\\") || value.includes("..")) return false;
  const segments = value.split("/");
  return segments.length >= 3 && segments.every(segment => /^[a-zA-Z0-9._-]+$/.test(segment));
}

export async function createPrivateMediaSignedUrl(objectPath: string, expiresInSeconds = 60 * 60): Promise<string> {
  if (!isPrivateStoragePath(objectPath)) throw new Error("Invalid private media object path.");
  const supabase = getStorageClient();
  const { data, error } = await supabase.storage
    .from(env.SUPABASE_STORAGE_BUCKET!)
    .createSignedUrl(objectPath, Math.min(Math.max(expiresInSeconds, 60), 60 * 60));
  if (error || !data?.signedUrl) throw new Error("Unable to create a media access URL.");
  return data.signedUrl;
}

export async function resolvePrivateMediaUrl(value: string): Promise<string> {
  return isPrivateStoragePath(value) ? createPrivateMediaSignedUrl(value) : value;
}
