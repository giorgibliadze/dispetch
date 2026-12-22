import { tbilisiDay } from "./time";
import "server-only";
import { z } from "zod";
import PDFDocument from "pdfkit";
import { resolve } from "node:path";
import { db } from "@/lib/db";
import { requirePermission, requireOwner } from "../platform/access";
import { ensure } from "../platform/errors";
import { translator, type Locale } from "@/lib/platform-i18n";
import { company } from "@/lib/company";
async function pdf(lines: { text: string; heading?: boolean }[]) {
  const doc = new PDFDocument({
    size: "A4",
    margin: 48,
    info: { Title: "Service invoice", Author: "georgiandispetch" },
  });
  doc.registerFont(
    "Noto",
    resolve("assets/invoice-fonts/NotoSans-Regular.ttf"),
  );
  doc.registerFont(
    "Georgian",
    resolve("assets/invoice-fonts/NotoSansGeorgian-Regular.ttf"),
  );
  const chunks: Buffer[] = [],
    done = new Promise<Buffer>((res, rej) => {
      doc.on("data", (b) => chunks.push(b));
      doc.on("end", () => res(Buffer.concat(chunks)));
      doc.on("error", rej);
    });
  for (const line of lines) {
    doc.fontSize(line.heading ? 17 : 10);
    const parts = line.text.match(
      /[\u10A0-\u10FF\u1C90-\u1CBF]+|[^\u10A0-\u10FF\u1C90-\u1CBF]+/gu,
    ) || [" "];
    parts.forEach((part, i) =>
      doc
        .font(/[\u10A0-\u10FF\u1C90-\u1CBF]/u.test(part) ? "Georgian" : "Noto")
        .text(part, { continued: i < parts.length - 1 }),
    );
    doc.moveDown(0.55);
  }
  doc.end();
  return done;
}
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
          priceSnapshot: true,
          priceCurrency: true,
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
        completedAt: booking.completionDate.toISOString(),
        total: booking.priceSnapshot.toFixed(2),
        currency: booking.priceCurrency,
      };
      const lines = [
        { text: `${t("invoice")} ${number}`, heading: true },
        { text: config.legalName, heading: true },
        { text: config.legalAddress },
        ...(config.registrationNumber
          ? [
              {
                text: `${t("registrationNumber")}: ${config.registrationNumber}`,
              },
            ]
          : []),
        { text: `${info.phone} · ${info.email}` },
        {
          text: `${t("issuedAt")}: ${issuedAt.toLocaleDateString(language, { timeZone: "Asia/Tbilisi" })}`,
        },
        { text: `${t("reference")}: ${booking.reference}` },
        { text: `${t("customerName")}: ${booking.customerName}` },
        { text: `${t("phone")}: ${booking.customerPhone}` },
        ...(booking.customerEmail
          ? [{ text: `${t("email")}: ${booking.customerEmail}` }]
          : []),
        { text: `${t("serviceId")}: ${service}` },
        ...(snapshot.vehicle
          ? [{ text: `${t("vehicle")}: ${snapshot.vehicle}` }]
          : []),
        { text: `${t("pickup")}: ${booking.pickup}` },
        ...(booking.destination
          ? [{ text: `${t("destination")}: ${booking.destination}` }]
          : []),
        {
          text: `${t("completedAt")}: ${booking.completionDate.toLocaleDateString(language, { timeZone: "Asia/Tbilisi" })}`,
        },
        {
          text: `${t("total")}: ${snapshot.total} ${snapshot.currency}`,
          heading: true,
        },
        ...(config.taxLabel && config.taxRate
          ? [
              {
                text: `${config.taxLabel}: ${config.taxRate.mul(100).toFixed(2)}%`,
              },
            ]
          : []),
      ];
      const bytes = await pdf(lines);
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
