import { tbilisiDay } from "./time";
import "server-only";
import { z } from "zod";
import { renderInvoicePdf } from "./invoice-pdf";
import { db } from "@/lib/db";
import { requirePermission, requireOwner } from "../platform/access";
import { ensure } from "../platform/errors";
import { translator, type Locale } from "@/lib/platform-i18n";
import { company } from "@/lib/company";
export async function invoice(id: string, language: Locale) {
  const actor = await requirePermission("BOOKING_READ"),
    t = translator(language);
  const issued = await db.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id"=${id} FOR UPDATE`;
      const booking = await tx.booking.findUnique({
        where: { id },
        select: {
          reference: true,
          status: true,
          customerName: true,
          customerEmail: true,
          customerPhone: true,
          vehicle: true,
          pickup: true,
          destination: true,
          completionDate: true,
          createdAt: true,
          transportationDate: true,
          invoiceNote: true,
          assignedDriverId: true,
          priceSnapshot: true,
          priceCurrency: true,
          statusHistory: {
            where: { toStatus: "COMPLETED" },
            orderBy: { createdAt: "desc" },
            take: 1,
            select: { createdAt: true },
          },
          assignmentHistory: {
            where: { nextDriverId: { not: null } },
            orderBy: { createdAt: "desc" },
            select: { createdAt: true, nextDriverId: true },
          },
          transactions: {
            where: { type: "REVENUE" },
            select: { paymentStatus: true },
          },
          service: {
            select: {
              nameKa: true,
              nameEn: true,
              nameRu: true,
              requiresVehicle: true,
            },
          },
        },
      });
      ensure(booking, 404, "NOT_FOUND");
      ensure(booking.status === "COMPLETED", 409, "INVOICE_COMPLETED_ONLY");
      const existing = await tx.invoice.findFirst({
        where: { bookingId: id, voidedAt: null },
        select: { id: true, number: true, pdf: true },
      });
      if (existing) return existing;
      const config = await tx.businessSettings.findUnique({
        where: { id: "default" },
      });
      ensure(
        config?.invoiceLegalConfirmed &&
          config.legalName &&
          config.legalAddress,
        503,
        "INVOICE_LEGAL_NOT_CONFIGURED",
      );
      ensure(
        booking.priceSnapshot !== null && booking.completionDate,
        409,
        "PRICE_NOT_CONFIGURED",
      );
      const next = await tx.$queryRaw<
        { number: string }[]
      >`SELECT nextval('invoice_number_seq')::text AS number`;
      const number = `GAT-${tbilisiDay().slice(0, 4)}-${next[0].number.padStart(6, "0")}`,
        issuedAt = new Date(),
        revision =
          (
            await tx.invoice.aggregate({
              where: { bookingId: id },
              _max: { revision: true },
            })
          )._max.revision ?? 0;
      const info = company(language),
        service = booking.service
          ? language === "ka"
            ? booking.service.nameKa
            : language === "ru"
              ? booking.service.nameRu
              : booking.service.nameEn
          : t("service1");
      // Dates follow the booking's own changes: the latest switch to COMPLETED and the
      // assignment of the driver who did the job (completionDate is set by that switch).
      const completedAt =
          booking.statusHistory[0]?.createdAt ?? booking.completionDate,
        assignedAt =
          booking.assignmentHistory.find(
            (row) => row.nextDriverId === booking.assignedDriverId,
          )?.createdAt ?? null,
        paid = booking.transactions.length
          ? booking.transactions.every((r) => r.paymentStatus === "PAID")
          : null;
      const day = (value: Date, timeZone = "Asia/Tbilisi") =>
        new Intl.DateTimeFormat(language, {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone,
        }).format(value);
      const money = (value: string) =>
        new Intl.NumberFormat(language === "en" ? "en-US" : language, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(Number(value)) +
        " " +
        booking.priceCurrency;
      const snapshot = {
        number,
        revision: revision + 1,
        language,
        issuedAt: issuedAt.toISOString(),
        legalName: config.legalName,
        registrationNumber: config.registrationNumber,
        legalAddress: config.legalAddress,
        taxLabel: config.taxLabel,
        taxRate: config.taxRate?.toString() || null,
        companyPhone: info.phone,
        companyEmail: info.email,
        reference: booking.reference,
        customerName: booking.customerName,
        customerEmail: booking.customerEmail,
        customerPhone: booking.customerPhone,
        service,
        vehicle:
          booking.service?.requiresVehicle === false ? null : booking.vehicle,
        pickup: booking.pickup,
        destination: booking.destination,
        orderedAt: booking.createdAt.toISOString(),
        assignedAt: assignedAt?.toISOString() ?? null,
        completedAt: completedAt.toISOString(),
        transportationDate: booking.transportationDate
          .toISOString()
          .slice(0, 10),
        paid,
        note: booking.invoiceNote,
        total: booking.priceSnapshot.toFixed(2),
        currency: booking.priceCurrency,
      };
      const bytes = await renderInvoicePdf({
        labels: {
          title: t("invoiceTitle"),
          from: t("invoiceFrom"),
          billTo: t("invoiceBillTo"),
          number: t("invoiceNumber"),
          issuedAt: t("issuedAt"),
          booking: t("invoiceBooking"),
          payment: t("invoicePayment"),
          timeline: t("invoiceTimeline"),
          orderPlaced: t("orderPlaced"),
          driverAssigned: t("driverAssigned"),
          serviceCompleted: t("serviceCompleted"),
          description: t("invoiceDescription"),
          route: t("invoiceRoute"),
          serviceDate: t("invoiceServiceDate"),
          amount: t("invoiceAmount"),
          subtotal: t("invoiceSubtotal"),
          totalDue: t("invoiceTotalDue"),
          note: t("invoiceNote"),
          thanks: t("invoiceThanks"),
          questions: t("invoiceQuestions"),
          registrationNumber: t("invoiceRegistration"),
          vehicle: t("vehicle"),
          page: t("invoicePage"),
        },
        number,
        issuedAt: day(issuedAt),
        reference: booking.reference,
        payment:
          paid === null ? null : { label: t(paid ? "PAID" : "UNPAID"), paid },
        seller: {
          name: config.legalName,
          address: config.legalAddress,
          registrationNumber: config.registrationNumber,
          phone: info.phone,
          email: info.email,
        },
        customer: {
          name: booking.customerName,
          phone: booking.customerPhone,
          email: booking.customerEmail,
        },
        timeline: [
          { label: t("orderPlaced"), date: day(booking.createdAt) },
          {
            label: t("driverAssigned"),
            date: assignedAt ? day(assignedAt) : null,
          },
          { label: t("serviceCompleted"), date: day(completedAt) },
        ],
        service,
        vehicle: snapshot.vehicle,
        route: { from: booking.pickup, to: booking.destination || null },
        // A calendar date stored at UTC midnight: format it in UTC so it never shifts a day.
        serviceDate: day(booking.transportationDate, "UTC"),
        amount: money(snapshot.total),
        tax:
          config.taxLabel && config.taxRate
            ? `${config.taxLabel}: ${config.taxRate.mul(100).toFixed(2)}%`
            : null,
        note: booking.invoiceNote,
      });
      const result = await tx.invoice.create({
        data: {
          bookingId: id,
          number,
          revision: revision + 1,
          language,
          snapshot,
          pdf: new Uint8Array(bytes),
          issuedAt,
        },
        select: { id: true, number: true, pdf: true },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: "INVOICE_ISSUED",
          resourceType: "Invoice",
          resourceId: result.id,
          metadata: { number },
        },
      });
      return result;
    },
    { timeout: 15000 },
  );
  await db.auditLog.create({
    data: {
      actorId: actor.id,
      action: "INVOICE_DOWNLOADED",
      resourceType: "Invoice",
      resourceId: issued.id,
    },
  });
  return new Response(new Uint8Array(issued.pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="invoice-${issued.number}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
export async function voidInvoice(id: string, input: unknown) {
  const actor = await requireOwner(),
    data = z
      .object({
        reason: z.string().trim().min(3).max(1000),
        confirmed: z.literal(true),
      })
      .strict()
      .parse(input);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id"=${id} FOR UPDATE`;
    const row = await tx.invoice.findFirst({
      where: { bookingId: id, voidedAt: null },
      select: { id: true },
    });
    ensure(row, 404, "NOT_FOUND");
    await tx.invoice.update({
      where: { id: row.id },
      data: { voidedAt: new Date(), voidReason: data.reason },
    });
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "INVOICE_VOIDED",
        resourceType: "Invoice",
        resourceId: row.id,
      },
    });
    return { ok: true };
  });
}

/**
 * Saves the owner's extra invoice details. An issued invoice never changes silently:
 * if one is active it is voided (audited), and the next download issues a corrected
 * revision with a new number that carries the new details.
 */
export async function updateInvoiceDetails(id: string, input: unknown) {
  const actor = await requireOwner(),
    data = z
      .object({
        invoiceNote: z.string().trim().max(2000).default(""),
        confirmed: z.literal(true),
      })
      .strict()
      .parse(input);
  return db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Booking" WHERE "id"=${id} FOR UPDATE`;
    const booking = await tx.booking.findUnique({
      where: { id },
      select: { invoiceNote: true },
    });
    ensure(booking, 404, "NOT_FOUND");
    if (booking.invoiceNote === data.invoiceNote) return { ok: true };
    await tx.booking.update({
      where: { id },
      data: { invoiceNote: data.invoiceNote },
    });
    const active = await tx.invoice.findFirst({
      where: { bookingId: id, voidedAt: null },
      select: { id: true, number: true },
    });
    if (active) {
      await tx.invoice.update({
        where: { id: active.id },
        data: { voidedAt: new Date(), voidReason: "Invoice details updated" },
      });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: "INVOICE_VOIDED",
          resourceType: "Invoice",
          resourceId: active.id,
          metadata: { number: active.number, reason: "details-updated" },
        },
      });
    }
    await tx.auditLog.create({
      data: {
        actorId: actor.id,
        action: "INVOICE_DETAILS_UPDATED",
        resourceType: "Booking",
        resourceId: id,
        metadata: { reissue: !!active, length: data.invoiceNote.length },
      },
    });
    return { ok: true };
  });
}

/** The booking's active invoice, for the management panel. */
export async function activeInvoice(id: string) {
  await requirePermission("BOOKING_READ");
  return db.invoice.findFirst({
    where: { bookingId: id, voidedAt: null },
    select: { number: true, issuedAt: true },
  });
}
