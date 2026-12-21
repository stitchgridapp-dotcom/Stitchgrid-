import "dotenv/config";
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

type Inventory = {
  uniqueCloudinaryUrls: string[];
  cloudinaryReferenceCount: number;
  uniqueCloudinaryUrlCount: number;
  scanErrors: unknown[];
};

async function main() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucketName = process.env.SUPABASE_STORAGE_BUCKET;
  if (!supabaseUrl || !serviceKey || !bucketName) {
    throw new Error("Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or SUPABASE_STORAGE_BUCKET in backend/.env");
  }
  if (/\/rest\/v1\/?$/i.test(supabaseUrl)) {
    throw new Error("SUPABASE_URL must be the project root URL, without /rest/v1.");
  }

  const inventory = JSON.parse(await readFile("reports/cloudinary-media-inventory.json", "utf8")) as Inventory;
  if (!Array.isArray(inventory.uniqueCloudinaryUrls) || inventory.uniqueCloudinaryUrls.length === 0) {
    throw new Error("Inventory report is missing uniqueCloudinaryUrls. Re-run inventory first.");
  }
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const { data: buckets, error } = await supabase.storage.listBuckets();
  if (error) throw new Error("Unable to list Supabase Storage buckets: " + error.message);
  const bucket = buckets.find(item => item.name === bucketName);
  if (!bucket) throw new Error("Bucket '" + bucketName + "' does not exist. Create it in Supabase Storage first.");
  if (bucket.public) throw new Error("Bucket '" + bucketName + "' is PUBLIC. Migration requires a PRIVATE bucket.");

  let checked = 0;
  let cursor = 0;
  const failures: Array<{ status: string; url: string }> = [];
  const workers = Array.from({ length: 8 }, async () => {
    while (cursor < inventory.uniqueCloudinaryUrls.length) {
      const url = inventory.uniqueCloudinaryUrls[cursor++];
      try {
        const response = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(20000) });
        if (!response.ok) failures.push({ status: String(response.status), url });
      } catch (error) {
        failures.push({
          status: error instanceof Error ? error.message : "Fetch failed",
          url,
        });
      }
      checked++;
    }
  });
  await Promise.all(workers);

  console.log("Supabase Storage migration preflight (read-only)");
  console.log("Bucket exists: yes");
  console.log("Bucket private: yes");
  console.log("Unique Cloudinary URLs checked: " + checked);
  console.log("Source URL failures: " + failures.length);
  console.log("Database references in inventory: " + inventory.cloudinaryReferenceCount);
  console.log("Unique media files in inventory: " + inventory.uniqueCloudinaryUrlCount);
  if (failures.length) {
    console.log("All source failures and affected database references:");
    for (const failure of failures) {
      const refs = (inventory as Inventory & { cloudinaryReferences?: Array<{
        table: string;
        column: string;
        primaryKey: Record<string, unknown> | null;
        jsonPath: string | null;
        url: string;
      }> }).cloudinaryReferences?.filter(item => item.url === failure.url) ?? [];
      console.log(" - " + failure.status + " " + failure.url);
      for (const ref of refs) {
        console.log("   -> " + ref.table + "." + ref.column +
          " PK=" + JSON.stringify(ref.primaryKey) +
          (ref.jsonPath ? " JSONPath=" + ref.jsonPath : ""));
      }
    }
    console.log("No files uploaded and no database rows changed.");
    process.exitCode = 2;
  } else {
    console.log("Preflight passed. No files uploaded and no database rows changed.");
  }
}

main().catch(error => {
  console.error("Preflight failed:", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
