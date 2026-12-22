import sharp from "sharp";
import { createHash } from "node:crypto";
import { AppError, ensure } from "../platform/errors";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export async function normalizeImage(file: File) {
  ensure(
    file.size > 0 && file.size <= MAX_IMAGE_BYTES,
    400,
    "INVALID_IMAGE_SIZE",
  );
  ensure(
    ["image/jpeg", "image/png", "image/webp"].includes(file.type),
    400,
    "INVALID_IMAGE_TYPE",
  );
  const raw = Buffer.from(await file.arrayBuffer());
  const png = raw
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    jpeg = raw[0] === 255 && raw[1] === 216 && raw[2] === 255,
    webp =
      raw.subarray(0, 4).toString() === "RIFF" &&
      raw.subarray(8, 12).toString() === "WEBP";
  ensure(
    (file.type === "image/png" && png) ||
      (file.type === "image/jpeg" && jpeg) ||
      (file.type === "image/webp" && webp),
    400,
    "INVALID_IMAGE_TYPE",
  );
  try {
    const processor = sharp(raw, {
      limitInputPixels: 16000000,
      animated: false,
      failOn: "warning",
    });
    const meta = await processor.metadata();
    ensure(
      meta.width &&
        meta.height &&
        meta.width >= 16 &&
        meta.height >= 16 &&
        (!meta.pages || meta.pages === 1),
      400,
      "INVALID_IMAGE",
    );
    const { data, info } = await processor
      .rotate()
      .resize({
        width: 2048,
        height: 2048,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 85 })
      .toBuffer({ resolveWithObject: true });
    ensure(data.length <= MAX_IMAGE_BYTES, 400, "INVALID_IMAGE_SIZE");
    return {
      data: new Uint8Array(data),
      mimeType: "image/webp",
      byteSize: data.length,
      width: info.width,
      height: info.height,
      sha256: createHash("sha256").update(data).digest("hex"),
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(400, "INVALID_IMAGE");
  }
}
export type NormalizedImage = Awaited<ReturnType<typeof normalizeImage>>;
