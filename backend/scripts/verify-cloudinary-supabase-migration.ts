import "dotenv/config";
import { readFile, writeFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

type UploadedAsset = {
  originalUrl: string;
  objectPath: string;
  contentType: string;
  size: number;
};

type MigrationReport = {
  bucket: string;
  uploadedCount: number;
  failedCount: number;
  uploaded: UploadedAsset[];
};

async function main() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucketName = process.env.SUPABASE_STORAGE_BUCKET;
  if (!supabaseUrl || !serviceKey || !bucketName) {
    throw new Error("Missing Supabase Storage environment configuration.");
  }

  const report = JSON.parse(
    await readFile("reports/cloudinary-supabase-migration-map.json", "utf8")
  ) as MigrationReport;

  if (report.bucket !== bucketName || !Array.isArray(report.uploaded) || report.uploaded.length === 0) {
    throw new Error("Migration report is missing, empty, or belongs to a different bucket.");
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
  if (bucketError) throw new Error("Unable to list Storage buckets: " + bucketError.message);
  const bucket = buckets.find(item => item.name === bucketName);
  if (!bucket) throw new Error("Configured Storage bucket does not exist.");
  if (bucket.public) throw new Error("Safety check failed: destination bucket is PUBLIC.");

  let verified = 0;
  const failures: Array<{ objectPath: string; reason: string }> = [];

  for (const asset of report.uploaded) {
    const { data, error } = await supabase.storage.from(bucketName).createSignedUrl(asset.objectPath, 60);
    if (error || !data?.signedUrl) {
      failures.push({ objectPath: asset.objectPath, reason: error?.message || "Signed URL was not returned." });
    } else {
      verified++;
    }
    if ((verified + failures.length) % 25 === 0) {
      console.log(`Verified ${verified + failures.length}/${report.uploaded.length} | passed ${verified} | failed ${failures.length}`);
    }
  }

  const result = {
    generatedAt: new Date().toISOString(),
    bucket: bucketName,
    bucketPrivate: !bucket.public,
    expectedUploaded: report.uploaded.length,
    verifiedSignedUrls: verified,
    verificationFailures: failures.length,
    failures,
  };
  await writeFile("reports/cloudinary-supabase-verification.json", JSON.stringify(result, null, 2) + "\n");

  console.log("Storage verification complete.");
  console.log(`Bucket private: ${result.bucketPrivate ? "yes" : "NO"}`);
  console.log(`Objects with working signed URLs: ${verified}/${report.uploaded.length}`);
  console.log(`Verification failures: ${failures.length}`);
  console.log("Verification report: reports/cloudinary-supabase-verification.json");

  if (failures.length > 0) process.exitCode = 1;
}

main().catch(error => {
  console.error("Storage verification failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
