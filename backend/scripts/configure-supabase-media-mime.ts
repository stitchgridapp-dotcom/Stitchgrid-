import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

async function main() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucketName = process.env.SUPABASE_STORAGE_BUCKET;
  if (!url || !key || !bucketName) throw new Error("Missing Supabase Storage environment configuration.");
  if (/\/rest\/v1\/?$/i.test(url)) throw new Error("SUPABASE_URL must be the project root URL.");

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: buckets, error: listError } = await supabase.storage.listBuckets();
  if (listError) throw new Error("Unable to read bucket settings: " + listError.message);
  const bucket = buckets.find(item => item.name === bucketName);
  if (!bucket) throw new Error("Configured bucket was not found.");
  if (bucket.public) throw new Error("Refusing to modify a PUBLIC bucket; expected PRIVATE.");

  const requiredTypes = [
    "image/jpeg", "image/png", "image/webp", "image/gif", "image/avif",
    "video/mp4", "video/quicktime", "video/webm", "application/pdf",
  ];
  const currentTypes = bucket.allowed_mime_types ?? [];
  const nextTypes = [...new Set([...currentTypes, ...requiredTypes])];

  console.log("Bucket: " + bucketName);
  console.log("Public: no (private)");
  console.log("Existing allowed MIME types: " + (currentTypes.length ? currentTypes.join(", ") : "unrestricted"));
  console.log("Adding required media MIME types: " + requiredTypes.join(", "));

  const { error: updateError } = await supabase.storage.updateBucket(bucketName, {
    allowedMimeTypes: nextTypes,
  });
  if (updateError) throw new Error("Unable to update bucket MIME policy: " + updateError.message);

  const { data: verifyBuckets, error: verifyError } = await supabase.storage.listBuckets();
  if (verifyError) throw new Error("Updated policy but could not verify it: " + verifyError.message);
  const verified = verifyBuckets.find(item => item.name === bucketName);
  if (!verified || verified.public) throw new Error("Bucket verification failed: bucket missing or public.");
  const missing = requiredTypes.filter(type => !(verified.allowed_mime_types ?? []).includes(type));
  if (missing.length) throw new Error("MIME policy verification failed for: " + missing.join(", "));

  console.log("MIME policy updated and verified.");
  console.log("Bucket remains PRIVATE.");
  console.log("Existing file-size limit was not changed: " + (bucket.file_size_limit ?? "not set"));
  console.log("No media files uploaded and no database rows changed.");
}

main().catch(error => {
  console.error("Bucket configuration failed:", error instanceof Error ? error.message : "Unknown error");
  process.exitCode = 1;
});
