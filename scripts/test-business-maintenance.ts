import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import sharp from "sharp";
import { protect } from "../src/server/business/protection";
if (
  new URL(process.env.DATABASE_URL || "").pathname !==
  "/dispech_business_expansion_e2e"
)
  throw new Error(
    "Maintenance tests require the isolated business test database",
  );
const { db } = await import("../src/lib/db");
const key = randomBytes(32).toString("hex");
process.env.DATA_PROTECTION_KEY = key;
try {
  const profile = await db.dispatcherProfile.findFirstOrThrow({
    select: { id: true },
  });
  const id = randomUUID(),
    image = await sharp({
      create: { width: 32, height: 32, channels: 3, background: "#338899" },
    })
      .webp()
      .toBuffer();
  await db.privateDocument.create({
    data: {
      id,
      scope: "DISPATCHER",
      kind: "IDENTITY_BACK",
      dispatcherId: profile.id,
      encryptedData: new Uint8Array(protect(image, "document:" + id)),
      byteSize: image.length,
      expiresAt: new Date(0),
    },
  });
  async function command(apply = false) {
    const child = spawn(
      process.execPath,
      [
        "--import",
        "tsx",
        "scripts/expire-private-documents.ts",
        ...(apply ? ["--apply"] : []),
      ],
      { env: process.env, stdio: ["ignore", "pipe", "pipe"] },
    );
    let output = "";
    child.stdout.on("data", (data) => {
      output += data.toString();
    });
    child.stderr.on("data", (data) => {
      output += data.toString();
    });
    const code = await new Promise<number | null>((resolve, reject) => {
      child.on("error", reject);
      child.on("exit", resolve);
    });
    assert(
      !output.includes(key),
      "Maintenance output must never contain encryption keys",
    );
    assert.equal(
      code,
      0,
      "Explicit retention command must complete successfully",
    );
  }
  await command();
  assert(
    (await db.privateDocument.findUniqueOrThrow({ where: { id } }))
      .encryptedData,
    "Dry run must retain encrypted bytes",
  );
  await command(true);
  const purged = await db.privateDocument.findUniqueOrThrow({ where: { id } });
  assert.equal(purged.encryptedData, null);
  assert(purged.purgedAt);
  assert.equal(purged.dispatcherId, profile.id);
  assert(
    (await db.auditLog.count({
      where: { action: "EXPIRED_DOCUMENT_BYTES_PURGED" },
    })) > 0,
  );
  console.log(
    "Maintenance passed: explicit dry-run/apply commands, expired encrypted-byte purge, preserved document metadata and audit record. Synthetic data only.",
  );
} finally {
  await db.$disconnect();
}
