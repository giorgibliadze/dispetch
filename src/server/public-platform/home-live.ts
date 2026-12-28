import "server-only";
import { db } from "@/lib/db";
import { currentUser } from "@/server/platform/access";
import { publicDriverSelect, publicDriverWhere } from "./projections";

const serviceName = { select: { nameKa: true, nameEn: true, nameRu: true } };

/** The signed-in viewer's own summary; never another account's data. */
async function personal(user: Awaited<ReturnType<typeof currentUser>>) {
  if (user?.role === "CUSTOMER") {
    const own = { customerUserId: user.id };
    const [latest, active] = await Promise.all([
      db.booking.findFirst({
        where: own,
        orderBy: { createdAt: "desc" },
        select: {
          reference: true,
          status: true,
          transportationDate: true,
          pickup: true,
          destination: true,
          service: serviceName,
        },
      }),
      db.booking.count({ where: { ...own, status: "IN_PROGRESS" } }),
    ]);
    return { kind: "customer" as const, latest, active };
  }
  if (user?.role === "DRIVER" && user.driverProfile) {
    const assigned = {
      assignedDriverId: user.driverProfile.id,
      status: "IN_PROGRESS" as const,
    };
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const [profile, active, next] = await Promise.all([
      db.driverProfile.findUnique({
        where: { id: user.driverProfile.id },
        select: { availability: true },
      }),
      db.booking.count({ where: assigned }),
      db.booking.findFirst({
        where: { ...assigned, transportationDate: { gte: today } },
        orderBy: { transportationDate: "asc" },
        select: {
          reference: true,
          transportationDate: true,
          pickup: true,
          destination: true,
          service: serviceName,
        },
      }),
    ]);
    return {
      kind: "driver" as const,
      availability: profile?.availability ?? null,
      active,
      next,
    };
  }
  return user ? null : { kind: "guest" as const };
}

/** Real platform figures for the homepage; counts only, no booking details. */
export async function homeLive() {
  const available = {
    ...publicDriverWhere(),
    availability: "AVAILABLE" as const,
  };
  const user = await currentUser();
  const [availableCount, completed, drivers, mine] = await Promise.all([
    db.driverProfile.count({ where: available }),
    db.booking.count({ where: { status: "COMPLETED" } }),
    db.driverProfile.findMany({
      where: available,
      select: publicDriverSelect,
      orderBy: { updatedAt: "desc" },
      take: 3,
    }),
    personal(user),
  ]);
  return { availableCount, completed, drivers, mine };
}
export type HomeLive = Awaited<ReturnType<typeof homeLive>>;
