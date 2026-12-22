import { parameter, jsonBody } from "@/server/platform/routes";
import {
  configureCapability,
  capabilityConfig,
} from "@/server/business/capabilities";
export const GET = parameter((id) => capabilityConfig(id));
export const PUT = parameter(async (id, req) =>
  configureCapability(id, await jsonBody(req)),
);
