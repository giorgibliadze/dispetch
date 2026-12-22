import { api, query, jsonBody } from "@/server/platform/routes";
import { listCustomers, createCustomer } from "@/server/business/customers";
export const GET = api((req) => listCustomers(query(req)));

export const POST = api(async (req) => createCustomer(await jsonBody(req)));
