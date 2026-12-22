import { api } from "@/server/platform/routes";
import { serviceConfig } from "@/server/business/services";
export const GET = api(() => serviceConfig());
