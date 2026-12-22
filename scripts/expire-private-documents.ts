import "dotenv/config";
import { db } from "../src/lib/db";
// Explicit command only, never an application startup task. Preserves metadata.
try {
  const where = { expiresAt: { lte: new Date() }, purgedAt: null };
  const count = await db.privateDocument.count({ where });
  if (!process.argv.includes("--apply"))
    console.log(
      `${count} expired documents. Re-run with --apply to purge encrypted file contents while preserving metadata.`,
    );
  else {
    const result = await db.privateDocument.updateMany({
      where,
      data: { encryptedData: null, purgedAt: new Date() },
    });
    await db.auditLog.create({
      data: {
        action: "EXPIRED_DOCUMENT_BYTES_PURGED",
        resourceType: "PrivateDocument",
        resourceId: "batch",
        metadata: { count: result.count },
      },
    });
    console.log(
      `Purged ${result.count} expired encrypted files. Business records preserved.`,
    );
  }
} finally {
  await db.$disconnect();
}
