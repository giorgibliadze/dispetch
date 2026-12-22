import type { NextRequest } from "next/server";
import { z } from "zod";
import { api, jsonBody } from "@/server/platform/routes";
import { removeUnavailable } from "@/server/business/scheduling";
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string; periodId: string }> },
) {
  return api(async (request) => {
    const { id, periodId } = await context.params;
    z.object({ confirmed: z.literal(true) })
      .strict()
      .parse(await jsonBody(request));
    return removeUnavailable(periodId, id);
  })(req);
}
