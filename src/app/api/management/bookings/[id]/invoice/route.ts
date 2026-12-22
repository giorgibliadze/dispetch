import { parameter, jsonBody } from "@/server/platform/routes";
import { invoice, voidInvoice } from "@/server/business/invoices";
import { locale } from "@/server/platform/locale";
export const GET = parameter(async (id) => invoice(id, await locale()));
export const DELETE = parameter(async (id, req) =>
  voidInvoice(id, await jsonBody(req)),
);
