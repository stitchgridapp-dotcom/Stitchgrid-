import "dotenv/config";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { prisma } from "../src/config/prisma";

type InventoryEntry = {
  table: string;
  column: string;
  rowRef: string;
  primaryKey: Record<string, unknown> | null;
  jsonPath: string | null;
  url: string;
  cloudinary: boolean;
};

type Inventory = {
  cloudinaryReferenceCount: number;
  uniqueCloudinaryUrlCount: number;
  cloudinaryReferences: InventoryEntry[];
  uniqueCloudinaryUrls: string[];
};

type UploadedAsset = {
  originalUrl: string;
  objectPath: string;
  contentType: string;
  size: number;
};

function quoteIdentifier(value: string): string {
  return '"' + value.replace(/"/g, '""') + '"';
}

function safeFilename(url: string): string {
  const raw = path.posix.basename(new URL(url).pathname) || "media.bin";
  return decodeURIComponent(raw).replace(/[^a-zA-Z0-9._-]/g, "_").slice(-120);
}

function objectPathFor(url: string): string {
  const digest = createHash("sha256").update(url).digest("hex");
  return `migration/${digest.slice(0, 2)}/${digest}-${safeFilename(url)}`;
}

function jsonPointerToPath(pointer: string): string[] {
  if (!pointer) return [];
  return pointer.split("/").slice(1).map(part => part.replace(/~1/g, "/").replace(/~0/g, "~"));
}

function supportedMimeType(value: string | null, url: string): string | null {
  const mime = (value || "").split(";")[0].trim().toLowerCase();
  if (mime.startsWith("image/") || mime.startsWith("video/") || mime === "application/pdf") return mime;

  const extension = path.extname(new URL(url).pathname).toLowerCase();
  const fallback: Record<string, string> = {
    ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
    ".webp": "image/webp", ".gif": "image/gif", ".avif": "image/avif",
    ".mp4": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm",
    ".pdf": "application/pdf",
  };
  return fallback[extension] || null;
}

async function main() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucketName = process.env.SUPABASE_STORAGE_BUCKET;
  if (!supabaseUrl || !serviceKey || !bucketName) {
    throw new Error("Missing Supabase Storage environment configuration.");
  }
  if (/\/rest\/v1\/?$/i.test(supabaseUrl)) {
    throw new Error("SUPABASE_URL must be the project root URL, without /rest/v1.");
  }

  const inventory = JSON.parse(
    await readFile("reports/cloudinary-media-inventory.json", "utf8")
  ) as Inventory;
  if (!Array.isArray(inventory.uniqueCloudinaryUrls) ||
      !Array.isArray(inventory.cloudinaryReferences) ||
      inventory.uniqueCloudinaryUrls.length === 0) {
    throw new Error("Cloudinary inventory is incomplete. Re-run inventory first.");
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
  if (bucketError) throw new Error("Unable to verify Supabase Storage bucket: " + bucketError.message);
  const bucket = buckets.find(item => item.name === bucketName);
  if (!bucket) throw new Error("Configured Supabase Storage bucket does not exist.");
  if (bucket.public) throw new Error("Migration stopped: destination bucket must remain PRIVATE.");

  const columnRows = await prisma.$queryRawUnsafe<Array<{
    table_name: string; column_name: string; data_type: string;
  }>>(
    "SELECT table_name, column_name, data_type FROM information_schema.columns " +
    "WHERE table_schema = current_schema()"
  );
  const columnTypes = new Map(
    columnRows.map(row => [row.table_name + "." + row.column_name, row.data_type])
  );

  const uploaded = new Map<string, UploadedAsset>();
  const failures: Array<{ url: string; reason: string }> = [];
  let cursor = 0;
  let completed = 0;
  const worker = async () => {
    while (cursor < inventory.uniqueCloudinaryUrls.length) {
      const url = inventory.uniqueCloudinaryUrls[cursor++];
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
        if (!response.ok) {
          failures.push({ url, reason: "Source returned HTTP " + response.status });
          continue;
        }
        const contentType = supportedMimeType(response.headers.get("content-type"), url);
        if (!contentType) {
          failures.push({ url, reason: "Unsupported or unknown media MIME type." });
          continue;
        }
        const bytes = Buffer.from(await response.arrayBuffer());
        if (bucket.file_size_limit && bytes.byteLength > bucket.file_size_limit) {
          failures.push({
            url,
            reason: "File exceeds destination bucket size limit (" + bucket.file_size_limit + " bytes).",
          });
          continue;
        }
        if (bucket.allowed_mime_types?.length &&
            !bucket.allowed_mime_types.includes(contentType)) {
          failures.push({ url, reason: "MIME type is not allowed by destination bucket: " + contentType });
          continue;
        }

        const objectPath = objectPathFor(url);
        const { error } = await supabase.storage.from(bucketName).upload(objectPath, bytes, {
          contentType,
          cacheControl: "3600",
          upsert: true,
        });
        if (error) {
          failures.push({ url, reason: "Supabase upload failed: " + error.message });
          continue;
        }
        uploaded.set(url, {
          originalUrl: url,
          objectPath,
          contentType,
          size: bytes.byteLength,
        });
      } catch (error) {
        failures.push({
          url,
          reason: error instanceof Error ? error.message : "Unknown download/upload error.",
        });
      } finally {
        completed++;
        if (completed % 25 === 0 || completed === inventory.uniqueCloudinaryUrls.length) {
          console.log("Processed " + completed + "/" + inventory.uniqueCloudinaryUrls.length +
            " | uploaded " + uploaded.size + " | failed " + failures.length);
        }
      }
    }
  };

  console.log("Starting Cloudinary -> private Supabase Storage migration.");
  console.log("Source URLs: " + inventory.uniqueCloudinaryUrls.length);
  console.log("Destination bucket: private (verified)");
  await Promise.all(Array.from({ length: 4 }, () => worker()));

  const mappingPath = "reports/cloudinary-supabase-migration-map.json";
  const report: {
    generatedAt: string;
    bucket: string;
    uploadedCount: number;
    failedCount: number;
    uploaded: UploadedAsset[];
    failures: Array<{ url: string; reason: string }>;
    databaseReferencesUpdated: number;
    databaseReferencesSkipped: number;
  } = {
    generatedAt: new Date().toISOString(),
    bucket: bucketName,
    uploadedCount: uploaded.size,
    failedCount: failures.length,
    uploaded: [...uploaded.values()],
    failures,
    databaseReferencesUpdated: 0,
    databaseReferencesSkipped: inventory.cloudinaryReferences.filter(ref => !uploaded.has(ref.url)).length,
  };
  await writeFile(mappingPath, JSON.stringify(report, null, 2), "utf8");

  if (uploaded.size === 0) {
    console.log("No media files were uploaded. Database was not changed.");
    console.log("Failure count: " + failures.length);
    await prisma.$disconnect();
    return;
  }

  const refsToUpdate = inventory.cloudinaryReferences.filter(ref => uploaded.has(ref.url));
  await prisma.$transaction(async tx => {
    for (const ref of refsToUpdate) {
      if (!ref.primaryKey || Object.keys(ref.primaryKey).length === 0) {
        throw new Error("Missing primary key for " + ref.table + "." + ref.column);
      }
      const columnType = columnTypes.get(ref.table + "." + ref.column);
      if (!columnType) throw new Error("Column not found in current database: " + ref.table + "." + ref.column);

      const tableSql = quoteIdentifier(ref.table);
      const columnSql = quoteIdentifier(ref.column);
      const pkEntries = Object.entries(ref.primaryKey);
      const wherePk = pkEntries.map(([key], index) =>
        quoteIdentifier(key) + " = $" + (index + (ref.jsonPath !== null && (columnType === "json" || columnType === "jsonb") ? 3 : 2))
      ).join(" AND ");
      const oldUrlParam = pkEntries.length +
        (ref.jsonPath !== null && (columnType === "json" || columnType === "jsonb") ? 3 : 2);
      const pkValues = pkEntries.map(([, value]) => value);
      const asset = uploaded.get(ref.url)!;
      let query: string;
      let args: unknown[];

      if (columnType === "json" || columnType === "jsonb") {
        const cast = columnType === "json" ? "::json" : "";
        if (ref.jsonPath !== null) {
          const jsonPath = jsonPointerToPath(ref.jsonPath);
          query =
            "UPDATE " + tableSql + " SET " + columnSql +
            " = jsonb_set(" + columnSql + "::jsonb, $1::text[], to_jsonb($2::text), false)" + cast +
            " WHERE " + wherePk +
            " AND " + columnSql + "::jsonb #>> $1::text[] = $" + oldUrlParam;
          args = [jsonPath, asset.objectPath, ...pkValues, ref.url];
        } else {
          query =
            "UPDATE " + tableSql + " SET " + columnSql +
            " = to_jsonb($1::text)" + cast +
            " WHERE " + wherePk +
            " AND " + columnSql + "::jsonb #>> '{}' = $" + oldUrlParam;
          args = [asset.objectPath, ...pkValues, ref.url];
        }
      } else {
        query =
          "UPDATE " + tableSql + " SET " + columnSql + " = $1" +
          " WHERE " + wherePk + " AND " + columnSql + " = $" + oldUrlParam;
        args = [asset.objectPath, ...pkValues, ref.url];
      }

      const changed = await tx.$executeRawUnsafe(query, ...args);
      if (changed !== 1) {
        throw new Error(
          "Expected exactly one row update for " + ref.table + "." + ref.column +
          " PK=" + JSON.stringify(ref.primaryKey) + "; updated " + changed
        );
      }
    }
  }, { maxWait: 10000, timeout: 120000 });

  report.databaseReferencesUpdated = refsToUpdate.length;
  report.generatedAt = new Date().toISOString();
  await writeFile(mappingPath, JSON.stringify(report, null, 2), "utf8");

  console.log("Migration upload complete.");
  console.log("Files uploaded: " + uploaded.size);
  console.log("Source/upload failures preserved: " + failures.length);
  console.log("Database references updated: " + refsToUpdate.length);
  console.log("Database references left unchanged: " + report.databaseReferencesSkipped);
  console.log("Mapping/rollback reference report: " + mappingPath);
  console.log("Cloudinary originals were NOT deleted.");
  await prisma.$disconnect();
}

main().catch(async error => {
  console.error("Migration stopped:", error instanceof Error ? error.message : "Unknown error");
  await prisma.$disconnect().catch(() => undefined);
  process.exitCode = 1;
});
