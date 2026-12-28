import { parameter } from "@/server/platform/routes";
import { serveImage } from "@/server/public-platform/media";
// Optional ?w= asks for a downscaled copy (snapped to MEDIA_WIDTHS); access rules are unchanged.
export const GET = parameter((id, req) => {
  const w = Number(req.nextUrl.searchParams.get("w"));
  return serveImage(id, Number.isInteger(w) && w > 0 ? w : undefined);
});
