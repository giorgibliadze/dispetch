import "server-only";
import { randomUUID } from "node:crypto";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import type { NormalizedImage } from "./image-processing";
import { ensure } from "@/server/platform/errors";
let s3: S3Client | undefined;
function client() {
  const region = process.env.S3_REGION || process.env.AWS_REGION;
  ensure(process.env.S3_BUCKET && region, 503, "STORAGE_UNAVAILABLE");
  const endpoint = process.env.S3_ENDPOINT;
  if (endpoint)
    ensure(
      new URL(endpoint).protocol === "https:" ||
        process.env.NODE_ENV !== "production",
      503,
      "STORAGE_UNAVAILABLE",
    );
  return (s3 ??= new S3Client({
    region,
    endpoint,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
    ...(process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY
      ? {
          credentials: {
            accessKeyId: process.env.S3_ACCESS_KEY_ID,
            secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
          },
        }
      : {}),
  }));
}
export async function stageImage(image: NormalizedImage) {
  const provider = (
    process.env.MEDIA_STORAGE_PROVIDER || "postgres"
  ).toLowerCase();
  ensure(["postgres", "s3"].includes(provider), 503, "STORAGE_UNAVAILABLE");
  // Only the two formats the processors emit: WebP rasters and sanitized SVG icons.
  const svg = image.mimeType === "image/svg+xml";
  const objectKey = `gatdispech/${randomUUID()}.${svg ? "svg" : "webp"}`;
  if (provider === "s3")
    await client().send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: objectKey,
        Body: image.data,
        ContentType: svg ? "image/svg+xml" : "image/webp",
        CacheControl: "private, no-store",
      }),
    );
  return {
    ...image,
    provider: provider === "s3" ? ("S3" as const) : ("POSTGRES" as const),
    objectKey,
    data: provider === "s3" ? null : image.data,
  };
}
export async function discardStaged(
  images: Awaited<ReturnType<typeof stageImage>>[],
) {
  for (const image of images)
    if (image.provider === "S3")
      try {
        await client().send(
          new DeleteObjectCommand({
            Bucket: process.env.S3_BUCKET,
            Key: image.objectKey,
          }),
        );
      } catch {
        console.error("New unreferenced upload requires storage cleanup");
      }
}
export async function imageBytes(image: {
  provider: "POSTGRES" | "S3";
  data: Uint8Array | null;
  objectKey: string;
}) {
  if (image.provider === "POSTGRES") {
    ensure(image.data, 503, "STORAGE_UNAVAILABLE");
    return new Uint8Array(image.data);
  }
  const response = await client().send(
    new GetObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: image.objectKey,
    }),
  );
  ensure(response.Body, 503, "STORAGE_UNAVAILABLE");
  return new Uint8Array(await response.Body.transformToByteArray());
}
