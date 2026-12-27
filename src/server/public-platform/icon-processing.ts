import sharp from "sharp";
import { createHash } from "node:crypto";
import { AppError, ensure } from "../platform/errors";
import { sanitizeSvg, UnsafeSvgError } from "./svg-sanitize";

export const MAX_ICON_BYTES = 512 * 1024;
export const ICON_TYPES = ["image/svg+xml", "image/png", "image/webp"] as const;

const digest = (data: Uint8Array) =>
  createHash("sha256").update(data).digest("hex");

/**
 * True when every visible pixel has (nearly) the same colour and the image has real
 * transparency, so it can safely be recoloured through a CSS mask. Photos, gradients and
 * multicolour artwork return false and keep their original appearance.
 */
async function rasterMonochrome(image: ReturnType<typeof sharp>) {
  const { data, info } = await image
    .clone()
    .ensureAlpha()
    .resize(64, 64, { fit: "inside" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  let visible = 0,
    transparent = 0;
  const sum = [0, 0, 0],
    sq = [0, 0, 0];
  for (let i = 0; i < data.length; i += info.channels) {
    if (data[i + 3] < 48) {
      transparent++;
      continue;
    }
    visible++;
    for (let c = 0; c < 3; c++) {
      sum[c] += data[i + c];
      sq[c] += data[i + c] ** 2;
    }
  }
  if (!visible || transparent < (visible + transparent) * 0.05) return false;
  const spread = sum.map((s, c) =>
    Math.sqrt(sq[c] / visible - (s / visible) ** 2),
  );
  return Math.max(...spread) < 18;
}

/** Validates an uploaded vehicle-category icon and returns storable bytes. */
export async function normalizeIcon(file: File) {
  ensure(
    file.size > 0 && file.size <= MAX_ICON_BYTES,
    400,
    "INVALID_ICON_SIZE",
  );
  ensure(
    (ICON_TYPES as readonly string[]).includes(file.type),
    400,
    "INVALID_ICON_TYPE",
  );
  const raw = Buffer.from(await file.arrayBuffer());
  if (file.type === "image/svg+xml") {
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(raw);
    } catch {
      throw new AppError(400, "INVALID_ICON");
    }
    ensure(/<svg[\s>]/i.test(text), 400, "INVALID_ICON_TYPE");
    try {
      const { svg, monochrome } = sanitizeSvg(text);
      const data = new TextEncoder().encode(svg);
      // The sanitized document must still render as an image.
      const meta = await sharp(Buffer.from(data), {
        limitInputPixels: 16000000,
      }).metadata();
      ensure(meta.width && meta.height, 400, "INVALID_ICON");
      return {
        data,
        mimeType: "image/svg+xml",
        byteSize: data.byteLength,
        width: Math.min(meta.width, 4096),
        height: Math.min(meta.height, 4096),
        sha256: digest(data),
        monochrome,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        400,
        error instanceof UnsafeSvgError ? "UNSAFE_SVG" : "INVALID_ICON",
      );
    }
  }
  const png = raw
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    webp =
      raw.subarray(0, 4).toString() === "RIFF" &&
      raw.subarray(8, 12).toString() === "WEBP";
  ensure(
    (file.type === "image/png" && png) || (file.type === "image/webp" && webp),
    400,
    "INVALID_ICON_TYPE",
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
      "INVALID_ICON",
    );
    const resized = processor.resize({
      width: 256,
      height: 256,
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      withoutEnlargement: false,
    });
    const monochrome = await rasterMonochrome(resized);
    const { data, info } = await resized
      .webp({ quality: 90, alphaQuality: 100 })
      .toBuffer({ resolveWithObject: true });
    return {
      data: new Uint8Array(data),
      mimeType: "image/webp",
      byteSize: data.length,
      width: info.width,
      height: info.height,
      sha256: digest(data),
      monochrome,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(400, "INVALID_ICON");
  }
}
