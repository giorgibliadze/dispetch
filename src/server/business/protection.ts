import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from "node:crypto";
import { AppError } from "../platform/errors";

// Versioned envelope. Keep this key outside the database and back it up separately.
function key() {
  const value = process.env.DATA_PROTECTION_KEY;
  if (!value || !/^[a-f0-9]{64}$/i.test(value))
    throw new AppError(503, "PRIVACY_NOT_CONFIGURED");
  return Buffer.from(value, "hex");
}
export function protect(value: Uint8Array, context: string) {
  const nonce = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key(), nonce);
  cipher.setAAD(Buffer.from(context));
  const data = Buffer.concat([cipher.update(value), cipher.final()]);
  return Buffer.concat([Buffer.from([1]), nonce, cipher.getAuthTag(), data]);
}
export function reveal(value: Uint8Array, context: string) {
  const data = Buffer.from(value);
  if (data.length < 29 || data[0] !== 1)
    throw new AppError(500, "PRIVATE_DATA_UNAVAILABLE");
  const cipher = createDecipheriv("aes-256-gcm", key(), data.subarray(1, 13));
  cipher.setAAD(Buffer.from(context));
  cipher.setAuthTag(data.subarray(13, 29));
  return Buffer.concat([cipher.update(data.subarray(29)), cipher.final()]);
}
export function identity(value: string) {
  if (!/^\d{11}$/.test(value)) throw new AppError(400, "INVALID_PERSONAL_ID");
  return {
    personalIdCipher: protect(Buffer.from(value), "personal-id").toString(
      "base64",
    ),
    personalIdLookup: createHmac("sha256", key())
      .update("personal-id:" + value)
      .digest("hex"),
    personalIdLast4: value.slice(-4),
  };
}
