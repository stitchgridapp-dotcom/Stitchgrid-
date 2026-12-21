import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { AppError, sendOk } from "../utils/http";
import { createPrivateMediaSignedUrl, isPrivateStoragePath } from "../services/storage";

function extractSupabaseObjectPath(value: string): string | null {
  try {
    const pathname = new URL(value).pathname;
    const match = pathname.match(/\/storage\/v1\/object\/(?:sign|public)\/[^/]+\/(.+)$/);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

function getPrivateStoragePath(value: string): string | null {
  return isPrivateStoragePath(value) ? value : extractSupabaseObjectPath(value);
}

const mediaReference = z.string().trim().min(1).max(2000).refine(value => {
  if (isPrivateStoragePath(value)) return true;
  try { const parsed = new URL(value); return parsed.protocol === "https:" || parsed.protocol === "http:"; } catch { return false; }
}, "Invalid media URL or storage path.");

async function resolveTrendyCollection<T extends { imageUrl: string; images: unknown; productLinks: unknown }>(item: T): Promise<T> {
  const resolve = (value: string) => { const storagePath = getPrivateStoragePath(value); return storagePath ? createPrivateMediaSignedUrl(storagePath) : Promise.resolve(value); };
  const images = Array.isArray(item.images) ? await Promise.all(item.images.map(value => typeof value === "string" ? resolve(value) : value)) : item.images;
  const productLinks = Array.isArray(item.productLinks) ? await Promise.all(item.productLinks.map(async value => {
    if (!value || typeof value !== "object" || !("imageUrl" in value) || typeof (value as { imageUrl?: unknown }).imageUrl !== "string") return value;
    const link = value as { imageUrl: string; [key: string]: unknown };
    return { ...link, imageUrl: await resolve(link.imageUrl) };
  })) : item.productLinks;
  return { ...item, imageUrl: await resolve(item.imageUrl), images, productLinks };
}

async function supplierOrganization(req: Request) {
  const membership = await prisma.organizationMember.findFirst({
    where: { userId: req.auth!.userId, role: "SUPPLIER", isActive: true, ...(req.auth?.organizationId ? { organizationId: req.auth.organizationId } : {}) },
    select: { organizationId: true },
    orderBy: { createdAt: "asc" },
  });
  if (!membership) throw new AppError(403, "Active supplier membership required");
  return membership.organizationId;
}

export async function getMyTrendyCollection(req: Request, res: Response, next: NextFunction) {
  try {
    const organizationId = await supplierOrganization(req);
    const item = await prisma.trendyCollection.findUnique({ where: { organizationId } });
    return sendOk(res, item ? await resolveTrendyCollection(item) : null);
  } catch (error) { next(error); }
}

export async function deleteMyTrendyCollection(req: Request, res: Response, next: NextFunction) {
  try {
    const organizationId = await supplierOrganization(req);
    await prisma.trendyCollection.deleteMany({ where: { organizationId } });
    return sendOk(res, { deleted: true });
  } catch (error) { next(error); }
}

export async function upsertMyTrendyCollection(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      imageUrl: mediaReference,
      images: z.array(mediaReference).min(1).max(3).optional(),
      imageNames: z.array(z.string().trim().min(3).max(25)).min(1).max(3),
      productLinks: z.array(z.object({
        imageUrl: mediaReference,
        productId: z.string().min(1).max(100),
      })).min(1).max(3),
      isActive: z.boolean().optional(),
    }).parse(req.body);
    const organizationId = await supplierOrganization(req);
    const [existing, organization, supplierProfile] = await Promise.all([
      prisma.trendyCollection.findUnique({ where: { organizationId } }),
      prisma.organization.findUnique({ where: { id: organizationId }, select: { name: true } }),
      prisma.supplierProfile.findUnique({ where: { organizationId }, select: { id: true } }),
    ]);
    if (!organization) throw new AppError(404, "Supplier organization not found");
    if (!supplierProfile) throw new AppError(400, "Create your supplier profile and products before linking a Trendy Collection.");
    const normalizedImageUrl = getPrivateStoragePath(input.imageUrl) || input.imageUrl;
    const nextImages = (input.images?.length ? input.images : [input.imageUrl]).map(value => getPrivateStoragePath(value) || value);
    const normalizedProductLinks = input.productLinks.map(link => ({ ...link, imageUrl: getPrivateStoragePath(link.imageUrl) || link.imageUrl }));
    const ownedPrefix = `trendy-collections/${req.auth!.userId}/`;
    const submittedMedia = [normalizedImageUrl, ...nextImages, ...normalizedProductLinks.map(link => link.imageUrl)];
    if (submittedMedia.some(value => isPrivateStoragePath(value) && !value.startsWith(ownedPrefix))) {
      throw new AppError(403, "You can only attach Trendy Collection images uploaded from your own account.");
    }
    if (input.imageNames.length !== nextImages.length) {
      throw new AppError(400, "Add a name between 3 and 25 characters for every collection image.");
    }
    if (normalizedProductLinks.length !== nextImages.length ||
        normalizedProductLinks.some((link, index) => link.imageUrl !== nextImages[index]) ||
        new Set(normalizedProductLinks.map(link => link.productId)).size !== normalizedProductLinks.length) {
      throw new AppError(400, "Link one different approved product to every collection image.");
    }
    const productIds = normalizedProductLinks.map(link => link.productId);
    const ownedProducts = await prisma.catalogItem.findMany({
      where: {
        id: { in: productIds },
        supplierProfileId: supplierProfile.id,
        isActive: true,
        moderationStatus: "APPROVED",
      },
      select: { id: true },
    });
    if (ownedProducts.length !== productIds.length) {
      throw new AppError(400, "Only your active, admin-approved catalog products can be linked to Trending Creator images.");
    }
    const existingImages = (Array.isArray(existing?.images) ? existing.images as string[] : [existing?.imageUrl].filter(Boolean) as string[]).map(value => getPrivateStoragePath(value) || value);
    const existingLinks = Array.isArray(existing?.productLinks)
      ? (existing.productLinks as { imageUrl: string; productId: string }[]).map(link => ({ ...link, imageUrl: getPrivateStoragePath(link.imageUrl) || link.imageUrl }))
      : [];
    const existingImageUrl = existing ? getPrivateStoragePath(existing.imageUrl) || existing.imageUrl : null;
    const contentChanged = !existing ||
      existingImageUrl !== normalizedImageUrl ||
      JSON.stringify(existingImages) !== JSON.stringify(nextImages) ||
      JSON.stringify(existing?.imageNames ?? []) !== JSON.stringify(input.imageNames) ||
      JSON.stringify(existingLinks) !== JSON.stringify(normalizedProductLinks);
    const item = await prisma.trendyCollection.upsert({
      where: { organizationId },
      create: { organizationId, name: organization.name, description: null, imageUrl: normalizedImageUrl, images: nextImages, imageNames: input.imageNames, productLinks: normalizedProductLinks, isActive: false, status: "PENDING" },
      update: {
        name: organization.name,
        description: null,
        imageUrl: normalizedImageUrl,
        images: nextImages,
        imageNames: input.imageNames,
        productLinks: normalizedProductLinks,
        status: contentChanged ? "PENDING" : (existing?.status ?? "PENDING"),
        isActive: !contentChanged && existing?.status === "APPROVED" ? (input.isActive ?? existing.isActive) : false,
        moderationNote: null,
      },
    });
    return sendOk(res, await resolveTrendyCollection(item), existing ? 200 : 201);
  } catch (error) { next(error); }
}

export async function listPublicTrendyCollections(req: Request, res: Response, next: NextFunction) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(24, Math.max(1, Number(req.query.limit) || 8));
    const seed = String(req.query.seed || "stitchgrid").slice(0, 80);
    const where = {
      status: "APPROVED" as const,
      isActive: true,
      organization: { verificationStatus: "APPROVED" as const, members: { some: { role: "SUPPLIER" as const, isActive: true } } },
    };
    // A public Trending Creator tile represents one linked catalog product.
    // Legacy image-only collections remain stored but are not published as product tiles.
    const eligible = await prisma.trendyCollection.findMany({
      where,
      include: {
        organization: {
          select: {
            id: true, name: true, city: true, country: true,
            supplierProfile: {
              select: {
                catalogItems: {
                  where: { isActive: true, moderationStatus: "APPROVED" },
                  select: { id: true },
                },
              },
            },
          },
        },
      },
    });
    const cards = eligible.flatMap(collection => {
      const links = Array.isArray(collection.productLinks) ? collection.productLinks as { imageUrl?: string; productId?: string }[] : [];
      const approvedProductIds = new Set(collection.organization.supplierProfile?.catalogItems.map(product => product.id) || []);
      return links
        .filter(link => Boolean(link.imageUrl && link.productId && approvedProductIds.has(link.productId)))
        .map((link, index) => ({
          id: `${collection.id}:${link.productId}`,
          collectionId: collection.id,
          productId: link.productId!,
          imageUrl: link.imageUrl!,
          name: (Array.isArray(collection.imageNames) ? collection.imageNames as string[] : [])[index] || collection.name,
          description: collection.description,
          organization: {
            id: collection.organization.id,
            name: collection.organization.name,
            city: collection.organization.city,
            country: collection.organization.country,
          },
          imageIndex: index,
        }));
    });
    const seededScore = (value: string) => {
      let hash = 2166136261;
      const input = seed + ":" + value;
      for (let index = 0; index < input.length; index += 1) {
        hash ^= input.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
      }
      return hash >>> 0;
    };
    cards.sort((a, b) => seededScore(a.id) - seededScore(b.id));
    const total = cards.length;
    const items = await Promise.all(cards.slice((page - 1) * limit, page * limit).map(async card => ({
      ...card,
      imageUrl: getPrivateStoragePath(card.imageUrl) ? await createPrivateMediaSignedUrl(getPrivateStoragePath(card.imageUrl)!) : card.imageUrl,
    })));
    return sendOk(res, { items, page, limit, total, hasMore: page * limit < total, rotationSeed: seed });
  } catch (error) { next(error); }
}

export async function listAdminTrendyCollections(req: Request, res: Response, next: NextFunction) {
  try {
    const status = typeof req.query.status === "string" ? req.query.status.toUpperCase() : "";
    const allowed = ["PENDING", "APPROVED", "REJECTED", "HIDDEN"];
    const items = await prisma.trendyCollection.findMany({
      where: allowed.includes(status) ? { status: status as any } : {},
      include: { organization: { select: { id: true, name: true, verificationStatus: true } } },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
      take: 200,
    });
    return sendOk(res, await Promise.all(items.map(item => resolveTrendyCollection(item))));
  } catch (error) { next(error); }
}

export async function moderateTrendyCollection(req: Request, res: Response, next: NextFunction) {
  try {
    const input = z.object({
      status: z.enum(["APPROVED", "REJECTED", "HIDDEN"]),
      moderationNote: z.string().trim().max(500).optional(),
    }).parse(req.body);
    const existing = await prisma.trendyCollection.findUnique({
      where: { id: String(req.params.collectionId) },
      include: { organization: { select: { verificationStatus: true } } },
    });
    if (!existing) throw new AppError(404, "Trendy Collection not found");
    if (input.status === "APPROVED" && existing.organization.verificationStatus !== "APPROVED") {
      throw new AppError(409, "Supplier organization must be verified before its Trendy Collection can be approved");
    }
    if (input.status === "APPROVED") {
      const links = Array.isArray(existing.productLinks) ? existing.productLinks as { productId?: string }[] : [];
      if (!links.length || links.some(link => !link.productId)) {
        throw new AppError(409, "Link an approved catalog product to every Trendy Collection image before approval.");
      }
      const productIds = [...new Set(links.map(link => link.productId!))];
      const supplierProfile = await prisma.supplierProfile.findUnique({
        where: { organizationId: existing.organizationId },
        select: { id: true },
      });
      const approvedProducts = supplierProfile ? await prisma.catalogItem.count({
        where: {
          id: { in: productIds },
          supplierProfileId: supplierProfile.id,
          isActive: true,
          moderationStatus: "APPROVED",
        },
      }) : 0;
      if (approvedProducts !== productIds.length) {
        throw new AppError(409, "Every linked product must remain active and admin-approved before the collection can be published.");
      }
    }
    const item = await prisma.trendyCollection.update({
      where: { id: existing.id },
      data: { status: input.status, moderationNote: input.moderationNote || null, isActive: input.status === "APPROVED" },
    });
    return sendOk(res, await resolveTrendyCollection(item));
  } catch (error) { next(error); }
}
