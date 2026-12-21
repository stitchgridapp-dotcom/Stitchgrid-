import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../..");
const BUCKET = "stitchgrid-static";
const APPLY = process.argv.includes("--apply");
const SOURCE_DIRS = ["frontend/src", "mobile-app/src"];
const EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".json", ".css", ".scss"]);
const CLOUDINARY_URL = /https:\/\/res\.cloudinary\.com\/[A-Za-z0-9_-]+\/(?:image|video)\/upload\/[^"'\s)]+/g;
const MIME_BY_EXTENSION: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
};

type AssetResult = {
  originalUrl: string;
  objectPath: string;
  publicUrl?: string;
  status: "DRY_RUN" | "UPLOADED" | "FAILED";
  error?: string;
  bytes?: number;
};

async function collectFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === ".next" || entry.name === ".expo" || entry.name === "dist" || entry.name === "build") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await collectFiles(full));
    else if (EXTENSIONS.has(path.extname(entry.name).toLowerCase())) files.push(full);
  }
  return files;
}

function getObjectPath(url: string): string {
  const parsed = new URL(url);
  const marker = "/stitchgrid/static/";
  const index = parsed.pathname.indexOf(marker);
  if (index < 0) throw new Error("URL is not in the expected stitchgrid/static asset namespace.");
  const relative = parsed.pathname.slice(index + marker.length)
    .split("/")
    .map(segment => decodeURIComponent(segment))
    .join("/");
  const normalized = path.posix.normalize(relative);
  if (!normalized || normalized.startsWith("../") || normalized === ".." || normalized.startsWith("/")) {
    throw new Error("Unsafe static asset path.");
  }
  return `assets/${normalized}`;
}

async function main() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured in backend/.env.");
  if (/\/rest\/v1\/?$/i.test(supabaseUrl)) throw new Error("SUPABASE_URL must be the project root URL.");

  const files = (await Promise.all(SOURCE_DIRS.map(async relative => {
    const absolute = path.join(ROOT, relative);
    return await collectFiles(absolute);
  }))).flat();

  const fileContents = new Map<string, string>();
  const urls = new Set<string>();
  for (const file of files) {
    const source = await readFile(file, "utf8");
    fileContents.set(file, source);
    for (const match of source.matchAll(CLOUDINARY_URL)) {
      const url = match[0].replace(/[),.;]+$/, "");
      if (url.includes("/stitchgrid/static/")) urls.add(url);
    }
  }

  const uniqueUrls = [...urls];
  console.log(`Source files scanned: ${files.length}`);
  console.log(`Unique static Cloudinary URLs: ${uniqueUrls.length}`);
  console.log(`Mode: ${APPLY ? "APPLY (uploads + source edits)" : "DRY RUN (no changes)"}`);
  if (!APPLY) {
    console.log("Review the count, then rerun with --apply to create the public bucket, migrate assets and update source references.");
    return;
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: buckets, error: listError } = await supabase.storage.listBuckets();
  if (listError) throw new Error("Could not inspect Supabase Storage buckets: " + listError.message);
  const existing = buckets.find(bucket => bucket.name === BUCKET);
  if (!existing) {
    const { error } = await supabase.storage.createBucket(BUCKET, {
      public: true,
      fileSizeLimit: 50 * 1024 * 1024,
      allowedMimeTypes: Object.values(MIME_BY_EXTENSION),
    });
    if (error) throw new Error("Could not create public static bucket: " + error.message);
  } else if (!existing.public) {
    const { error } = await supabase.storage.updateBucket(BUCKET, {
      public: true,
      fileSizeLimit: 50 * 1024 * 1024,
      allowedMimeTypes: Object.values(MIME_BY_EXTENSION),
    });
    if (error) throw new Error("Existing static bucket is private and could not be made public: " + error.message);
  }

  const results: AssetResult[] = [];
  const replacements = new Map<string, string>();
  for (let index = 0; index < uniqueUrls.length; index++) {
    const originalUrl = uniqueUrls[index];
    let objectPath = "";
    try {
      objectPath = getObjectPath(originalUrl);
      const extension = path.posix.extname(objectPath).toLowerCase();
      const contentType = MIME_BY_EXTENSION[extension];
      if (!contentType) throw new Error(`Unsupported static asset extension: ${extension || "(none)"}`);

      const response = await fetch(originalUrl);
      if (!response.ok) throw new Error(`Cloudinary source returned HTTP ${response.status}`);
      const buffer = Buffer.from(await response.arrayBuffer());
      if (!buffer.length) throw new Error("Cloudinary returned an empty file.");
      if (buffer.length > 50 * 1024 * 1024) throw new Error("Static asset exceeds the 50 MB bucket limit.");

      const { error: uploadError } = await supabase.storage.from(BUCKET).upload(objectPath, buffer, {
        contentType,
        upsert: true,
        cacheControl: "31536000",
      });
      if (uploadError) throw new Error("Supabase upload failed: " + uploadError.message);

      const { data } = supabase.storage.from(BUCKET).getPublicUrl(objectPath);
      replacements.set(originalUrl, data.publicUrl);
      results.push({ originalUrl, objectPath, publicUrl: data.publicUrl, status: "UPLOADED", bytes: buffer.length });
      console.log(`[${index + 1}/${uniqueUrls.length}] Uploaded ${objectPath}`);
    } catch (error) {
      results.push({
        originalUrl,
        objectPath,
        status: "FAILED",
        error: error instanceof Error ? error.message : String(error),
      });
      console.error(`[${index + 1}/${uniqueUrls.length}] Failed: ${originalUrl} — ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupDir = path.join(ROOT, "backend/reports/static-cloudinary-source-backup", timestamp);
  const changedFiles: string[] = [];
  for (const [file, original] of fileContents) {
    let updated = original;
    for (const [from, to] of replacements) updated = updated.split(from).join(to);
    if (updated === original) continue;
    const relative = path.relative(ROOT, file);
    const backup = path.join(backupDir, relative);
    await mkdir(path.dirname(backup), { recursive: true });
    await copyFile(file, backup);
    await writeFile(file, updated, "utf8");
    changedFiles.push(relative);
  }

  const report = {
    generatedAt: new Date().toISOString(),
    bucket: BUCKET,
    bucketPublic: true,
    scannedFiles: files.length,
    uniqueSourceUrls: uniqueUrls.length,
    uploaded: results.filter(item => item.status === "UPLOADED").length,
    failed: results.filter(item => item.status === "FAILED").length,
    changedFiles,
    assets: results,
  };
  const reportPath = path.join(ROOT, "backend/reports/static-cloudinary-supabase-migration.json");
  await mkdir(path.dirname(reportPath), { recursive: true });
  await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", "utf8");

  console.log("\nStatic asset migration summary:");
  console.log(`Uploaded: ${report.uploaded}/${report.uniqueSourceUrls}`);
  console.log(`Failed: ${report.failed}`);
  console.log(`Source files updated: ${changedFiles.length}`);
  console.log(`Report: ${path.relative(ROOT, reportPath)}`);
  console.log("Cloudinary originals were not deleted.");
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
