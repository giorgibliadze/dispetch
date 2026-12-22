import { parameter } from "@/server/platform/routes";
import { publicDriver } from "@/server/public-platform/catalog";
export const GET = parameter((id) => publicDriver(id));
