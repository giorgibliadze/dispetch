import { parameter } from "@/server/platform/routes";
import { serveImage } from "@/server/public-platform/media";
export const GET = parameter((id) => serveImage(id));
