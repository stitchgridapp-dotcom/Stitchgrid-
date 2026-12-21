const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const backupFile = path.resolve(
  __dirname,
  "../reports/recovery-backup/broken-media-db-backup-2026-12-19T11-17-15-211Z.json"
);

function removeFailed(value, failedSet) {
  if (typeof value === "string") return failedSet.has(value) ? undefined : value;
  if (Array.isArray(value)) {
    return value.map((item) => removeFailed(item, failedSet)).filter((item) => item !== undefined);
  }
  if (value && typeof value === "object") {
    const next = {};
    for (const [key, item] of Object.entries(value)) {
      const cleaned = removeFailed(item, failedSet);
      if (cleaned !== undefined) next[key] = cleaned;
    }
    return next;
  }
  return value;
}

async function main() {
  if (!fs.existsSync(backupFile)) throw new Error("Verified database backup file is missing.");
  const backup = JSON.parse(fs.readFileSync(backupFile, "utf8"));
  const failedSet = new Set(backup.failedUrls || []);
  if (failedSet.size !== 27) throw new Error(`Expected 27 failed URLs; found ${failedSet.size}. Aborting.`);

  const result = await prisma.$transaction(async (tx) => {
    const counts = {
      paymentMilestones: 0,
      qualityCheckReports: 0,
      supplierCertifications: 0,
      supplierReels: 0,
      trendyCollections: 0,
    };

    for (const item of backup.paymentMilestones) {
      const current = await tx.paymentMilestone.findUnique({ where: { id: item.id } });
      if (current && current.proofUrl && failedSet.has(current.proofUrl)) {
        await tx.paymentMilestone.update({ where: { id: item.id }, data: { proofUrl: null } });
        counts.paymentMilestones++;
      }
    }

    for (const item of backup.qualityReports) {
      const current = await tx.qualityCheckReport.findUnique({ where: { id: item.id } });
      if (!current) continue;
      const photos = removeFailed(current.photos, failedSet);
      const defectivePhotos = current.defectivePhotos == null
        ? current.defectivePhotos
        : removeFailed(current.defectivePhotos, failedSet);
      const changed =
        JSON.stringify(photos) !== JSON.stringify(current.photos) ||
        JSON.stringify(defectivePhotos) !== JSON.stringify(current.defectivePhotos);
      if (changed) {
        await tx.qualityCheckReport.update({
          where: { id: item.id },
          data: { photos, defectivePhotos },
        });
        counts.qualityCheckReports++;
      }
    }

    for (const item of backup.certifications) {
      const current = await tx.supplierCertification.findUnique({ where: { id: item.id } });
      if (current?.documentUrl && failedSet.has(current.documentUrl)) {
        await tx.supplierCertification.update({
          where: { id: item.id },
          data: { documentUrl: null },
        });
        counts.supplierCertifications++;
      }
    }

    for (const item of backup.reels) {
      const current = await tx.supplierReel.findUnique({ where: { id: item.id } });
      if (current?.videoUrl && failedSet.has(current.videoUrl)) {
        await tx.supplierReel.update({
          where: { id: item.id },
          data: { videoUrl: "", isActive: false },
        });
        counts.supplierReels++;
      }
    }

    for (const item of backup.trendyCollections) {
      const current = await tx.trendyCollection.findUnique({ where: { id: item.id } });
      if (!current) continue;
      const images = removeFailed(current.images, failedSet);
      const productLinks = removeFailed(current.productLinks, failedSet);
      const imageUrl = current.imageUrl && failedSet.has(current.imageUrl)
        ? (Array.isArray(images) && typeof images[0] === "string" ? images[0] : "")
        : current.imageUrl;
      const imageNames = Array.isArray(current.imageNames)
        ? current.imageNames.slice(0, Array.isArray(images) ? images.length : 0)
        : current.imageNames;
      const changed =
        imageUrl !== current.imageUrl ||
        JSON.stringify(images) !== JSON.stringify(current.images) ||
        JSON.stringify(productLinks) !== JSON.stringify(current.productLinks);
      if (changed) {
        await tx.trendyCollection.update({
          where: { id: item.id },
          data: {
            imageUrl,
            images,
            imageNames,
            productLinks,
            isActive: imageUrl ? current.isActive : false,
          },
        });
        counts.trendyCollections++;
      }
    }

    return counts;
  }, { timeout: 20000 });

  const [remainingPayments, remainingCerts, remainingReels, remainingCollections, allQc] = await Promise.all([
    prisma.paymentMilestone.findMany({ where: { proofUrl: { in: [...failedSet] } }, select: { id: true } }),
    prisma.supplierCertification.findMany({ where: { documentUrl: { in: [...failedSet] } }, select: { id: true } }),
    prisma.supplierReel.findMany({ where: { videoUrl: { in: [...failedSet] } }, select: { id: true } }),
    prisma.trendyCollection.findMany({ where: { imageUrl: { in: [...failedSet] } }, select: { id: true } }),
    prisma.qualityCheckReport.findMany(),
  ]);
  const remainingQc = allQc.filter((row) =>
    JSON.stringify(row.photos).match(/res\.cloudinary\.com/) ||
    JSON.stringify(row.defectivePhotos).match(/res\.cloudinary\.com/)
  ).filter((row) => {
    const containsFailed = (value) => {
      if (typeof value === "string") return failedSet.has(value);
      if (Array.isArray(value)) return value.some(containsFailed);
      if (value && typeof value === "object") return Object.values(value).some(containsFailed);
      return false;
    };
    return containsFailed(row.photos) || containsFailed(row.defectivePhotos);
  });

  console.log(JSON.stringify({
    updated: result,
    remainingFailedReferences: {
      paymentMilestones: remainingPayments.length,
      qualityCheckReports: remainingQc.length,
      supplierCertifications: remainingCerts.length,
      supplierReels: remainingReels.length,
      trendyCollections: remainingCollections.length,
    },
    backupFile,
  }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
