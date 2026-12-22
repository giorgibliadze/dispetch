import { db } from "@/lib/db";
import { requireRoles, hasPermission } from "./access";
export async function operationalDashboard() {
  const actor = await requireRoles("OWNER", "DISPATCHER");
  const canBookings = hasPermission(actor, "BOOKING_READ"),
    canDrivers = hasPermission(actor, "DRIVER_READ");
  const [statuses, drivers] = await Promise.all([
    canBookings
      ? db.booking.groupBy({
          by: ["status"],
          where: { archivedAt: null },
          _count: { _all: true },
        })
      : [],
    canDrivers
      ? db.driverProfile.groupBy({
          by: ["approvalStatus"],
          where: { userId: { not: null } },
          _count: { _all: true },
        })
      : [],
  ]);
  return {
    bookings: canBookings
      ? {
          total: statuses.reduce((sum, row) => sum + row._count._all, 0),
          IN_PROGRESS:
            statuses.find((row) => row.status === "IN_PROGRESS")?._count._all ||
            0,
          COMPLETED:
            statuses.find((row) => row.status === "COMPLETED")?._count._all ||
            0,
          CANCELLED:
            statuses.find((row) => row.status === "CANCELLED")?._count._all ||
            0,
        }
      : null,
    drivers: canDrivers
      ? {
          total: drivers.reduce((sum, row) => sum + row._count._all, 0),
          APPROVED:
            drivers.find((row) => row.approvalStatus === "APPROVED")?._count
              ._all || 0,
          PENDING:
            drivers.find((row) => row.approvalStatus === "PENDING")?._count
              ._all || 0,
        }
      : null,
  };
}
