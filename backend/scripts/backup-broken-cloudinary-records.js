const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const reportPath = path.resolve(__dirname, "../reports/recovery-backup/failed-media.csv");

function parseCsvUrls(file) {
  return fs.readFileSync(file, "utf8")
    .split(/\r?\n/)
    .slice(1)
    .map((line) => {
      const match = line.match(/^"([^"]+)"/);
      return match ? match[1] : null;
    })
    .filter(Boolean);
}

function containsFailedUrl(value, failedSet) {
  if (typeof value === "string") return failedSet.has(value);
  if (Array.isArray(value)) return value.some((item) => containsFailedUrl(item, failedSet));
  if (value && typeof value === "object") return Object.values(value).some((item) => containsFailedUrl(item, failedSet));
  return false;
}

async function main() {
  const failedUrls = parseCsvUrls(reportPath);
  const failedSet = new Set(failedUrls);

  const [paymentMilestones, qualityReports, certifications, reels, trendyCollections] = await Promise.all([
    prisma.paymentMilestone.findMany({ where: { proofUrl: { in: failedUrls } } }),
    prisma.qualityCheckReport.findMany(),
    prisma.supplierCertification.findMany({ where: { documentUrl: { in: failedUrls } } }),
    prisma.supplierReel.findMany({ where: { videoUrl: { in: failedUrls } } }),
    prisma.trendyCollection.findMany(),
  ]);

  const affectedQualityReports = qualityReports.filter((row) =>
    containsFailedUrl(row.photos, failedSet) || containsFailedUrl(row.defectivePhotos, failedSet)
  );
  const affectedTrendyCollections = trendyCollections.filter((row) =>
    failedSet.has(row.imageUrl) || containsFailedUrl(row.images, failedSet) || containsFailedUrl(row.productLinks, failedSet)
  );

  const backup = {
    createdAt: new Date().toISOString(),
    failedUrlCount: failedUrls.length,
    failedUrls,
    paymentMilestones,
    qualityReports: affectedQualityReports,
    certifications,
    reels,
    trendyCollections: affectedTrendyCollections,
  };

  const outputDir = path.dirname(reportPath);
  const backupFile = path.join(outputDir, `broken-media-db-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  fs.writeFileSync(backupFile, JSON.stringify(backup, null, 2), "utf8");

  const counts = {
    failedUrls: failedUrls.length,
    paymentMilestones: paymentMilestones.length,
    qualityCheckReports: affectedQualityReports.length,
    supplierCertifications: certifications.length,
    supplierReels: reels.length,
    trendyCollections: affectedTrendyCollections.length,
    backupFile,
  };
  console.log(JSON.stringify(counts, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
