import type { NextRequest } from "next/server";
import { AppError, ensure } from "@/server/platform/errors";
export async function boundedForm(req: NextRequest, maxBytes: number) {
  ensure(
    req.headers.get("content-type")?.startsWith("multipart/form-data;"),
    400,
    "INVALID_UPLOAD",
  );
  const reader = req.body?.getReader();
  ensure(reader, 400, "INVALID_UPLOAD");
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const item = await reader.read();
    if (item.done) break;
    total += item.value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new AppError(413, "PAYLOAD_TOO_LARGE");
    }
    chunks.push(item.value);
  }
  try {
    return await new Response(Buffer.concat(chunks), {
      headers: { "content-type": req.headers.get("content-type")! },
    }).formData();
  } catch {
    throw new AppError(400, "INVALID_UPLOAD");
  }
}
export function files(form: FormData, name: string, max: number) {
  const values = form.getAll(name);
  ensure(
    values.length <= max && values.every((value) => value instanceof File),
    400,
    "INVALID_UPLOAD",
  );
  return values as File[];
}
