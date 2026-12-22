import { api, jsonBody, query } from "@/server/platform/routes";
import {
  financialData,
  createFinancialTransaction,
} from "@/server/platform/finance";
export const GET = api((req) => financialData(query(req)));
export const POST = api(async (req) =>
  createFinancialTransaction(await jsonBody(req)),
);
