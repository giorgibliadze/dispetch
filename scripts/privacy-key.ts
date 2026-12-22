import { randomBytes } from "node:crypto";
import { open, readFile, chmod } from "node:fs/promises";
// Explicit developer command. Never print keys and never replace an existing key.
const path = new URL("../.env", import.meta.url);
const previous = await readFile(path, "utf8");
if (/^\s*DATA_PROTECTION_KEY\s*=/m.test(previous)) {
  console.log("DATA_PROTECTION_KEY is already configured; nothing changed.");
} else {
  await chmod(path, 0o600);
  const file = await open(path, "a", 0o600);
  try {
    await file.write(
      `\nDATA_PROTECTION_KEY=${randomBytes(32).toString("hex")}\n`,
    );
  } finally {
    await file.close();
  }
  await chmod(path, 0o600);
  console.log(
    "Private key added to .env. Back up this file securely, separately from PostgreSQL. Never commit it.",
  );
}
