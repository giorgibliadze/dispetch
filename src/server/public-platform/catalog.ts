import {z} from "zod";
import "server-only";
import { db } from "@/lib/db";
import { requireOwner } from "@/server/platform/access";
import { ensure } from "@/server/platform/errors";
import * as schema from "@/schemas/public-platform";
import {
  categorySelect,
  publicDriverSelect,
  publicDriverWhere,
} from "./projections";
export async function publicCategories() {
  return db.vehicleCategory.findMany({
    where: { isActive: true },
    select: categorySelect,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
}
export async function manageCategories() {
  await requireOwner();
  return db.vehicleCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });
}
export async function createCategory(input: unknown) {
  const actor = await requireOwner(),
    data = schema.categoryCreate.parse(input);
  ensure(
    !data.isActive || Boolean(data.builtinImage),
    400,
    "CATEGORY_IMAGE_REQUIRED",
  );
  return db.$transaction(async (tx) => {
    const category = await tx.vehicleCategory.create({
      data,
      select: { id: true },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "CATEGORY_CREATED",
        resourceType: "VehicleCategory",
        resourceId: category.id,
      },
    });
    return { ok: true, id: category.id };
  });
}
export async function editCategory(id: string, input: unknown) {
  const actor = await requireOwner(),
    { version, confirmed, ...data } = schema.categoryEdit.parse(input);
  void confirmed;
  return db.$transaction(async (tx) => {
    const current = await tx.vehicleCategory.findUnique({
      where: { id },
      select: { imageId: true },
    });
    ensure(current, 404, "NOT_FOUND");
    ensure(
      !data.isActive || Boolean(data.builtinImage || current.imageId),
      400,
      "CATEGORY_IMAGE_REQUIRED",
    );
    const changed = await tx.vehicleCategory.updateMany({
      where: { id, version },
      data: { ...data, version: { increment: 1 } },
    });
    ensure(changed.count === 1, 409, "CONFLICT");
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "CATEGORY_UPDATED",
        resourceType: "VehicleCategory",
        resourceId: id,
      },
    });
    return { ok: true };
  });
}
export async function publicDrivers(input: unknown = {}) {
  const filters = schema.directoryQuery.parse(input);
  const where = {
    ...publicDriverWhere(filters.categoryId),
    availability: filters.availability,
    serviceAreas: filters.serviceArea
      ? { has: filters.serviceArea }
      : undefined,
    OR: filters.q
      ? [
          {
            publicDisplayName: {
              contains: filters.q,
              mode: "insensitive" as const,
            },
          },
          {
            publicDescription: {
              contains: filters.q,
              mode: "insensitive" as const,
            },
          },
          {
            vehicleDescription: {
              contains: filters.q,
              mode: "insensitive" as const,
            },
          },
        ]
      : undefined,
  };
  const [items, total] = await db.$transaction([
    db.driverProfile.findMany({
      where,
      select: publicDriverSelect,
      orderBy: { publicDisplayName: "asc" },
      skip: (filters.page - 1) * 12,
      take: 12,
    }),
    db.driverProfile.count({ where }),
  ]);
  return {
    items,
    total,
    page: filters.page,
    pages: Math.max(1, Math.ceil(total / 12)),
  };
}
export async function publicDriver(id: string) {
  const driver = await db.driverProfile.findFirst({
    where: { id, ...publicDriverWhere() },
    select: publicDriverSelect,
  });
  ensure(driver, 404, "NOT_FOUND");
  return driver;
}
export async function publicServiceAreas() {
  const rows = await db.driverProfile.findMany({
    where: publicDriverWhere(),
    select: { serviceAreas: true },
  });
  return [...new Set(rows.flatMap((row) => row.serviceAreas))].sort();
}

export async function categoryTable(input:unknown){await requireOwner();const f=z.object({q:z.string().max(160).default(""),isActive:z.enum(["true","false"]).optional(),sort:z.enum(["newest","oldest","name","priceAsc","priceDesc"]).default("newest"),page:z.coerce.number().int().min(1).default(1)}).parse(input);const where={isActive:f.isActive===undefined?undefined:f.isActive==="true",OR:f.q?[{nameEn:{contains:f.q,mode:"insensitive" as const}},{nameKa:{contains:f.q,mode:"insensitive" as const}},{nameRu:{contains:f.q,mode:"insensitive" as const}},{slug:{contains:f.q,mode:"insensitive" as const}}]:undefined};const [items,total]=await db.$transaction([db.vehicleCategory.findMany({where,include:{prices:{where:{service:{code:"TRANSPORT"},transporterTypeId:null,routeKey:"",isActive:true},select:{id:true,amount:true,isTemporary:true}}},orderBy:[f.sort==="name"?{nameEn:"asc"}:f.sort==="oldest"?{createdAt:"asc"}:{sortOrder:"asc"},{id:"asc"}],skip:(f.page-1)*25,take:25}),db.vehicleCategory.count({where})]);return {items,total,page:f.page,pages:Math.max(1,Math.ceil(total/25))};}
export async function deleteCategory(id:string,input:unknown){const actor=await requireOwner();const data=z.object({version:z.number().int().min(0),confirmed:z.literal(true)}).strict().parse(input);return db.$transaction(async tx=>{await tx.$queryRaw`SELECT id FROM "VehicleCategory" WHERE id=${id} FOR UPDATE`;const row=await tx.vehicleCategory.findUnique({where:{id},select:{version:true,_count:{select:{bookings:true,drivers:true,prices:true}}}});ensure(row&&row.version===data.version,409,"CONFLICT");const archived=Object.values(row._count).some(n=>n>0);if(archived)await tx.vehicleCategory.update({where:{id},data:{isActive:false,version:{increment:1}}});else await tx.vehicleCategory.delete({where:{id}});await tx.auditLog.create({data:{actorId:actor.id,action:archived?"CATEGORY_ARCHIVED":"CATEGORY_DELETED",resourceType:"VehicleCategory",resourceId:id}});return {ok:true,archived};});}
