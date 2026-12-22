import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
const parameters = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, parameters, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );
}
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `scrypt$32768$8$1$${salt.toString("hex")}$${key.toString("hex")}`;
}
export async function verifyPassword(password: string, encoded: string) {
  const [name, n, r, p, salt, key] = encoded.split("$");
  if (
    name !== "scrypt" ||
    n !== "32768" ||
    r !== "8" ||
    p !== "1" ||
    !salt ||
    !key ||
    !/^[a-f0-9]{32}$/.test(salt) ||
    !/^[a-f0-9]{128}$/.test(key)
  )
    return false;
  const actual = await derive(password, Buffer.from(salt, "hex"));
  return timingSafeEqual(actual, Buffer.from(key, "hex"));
}
let dummy: Promise<string> | undefined;
export function dummyPasswordHash() {
  return (dummy ??= hashPassword("unusable-account-enumeration-padding"));
}
