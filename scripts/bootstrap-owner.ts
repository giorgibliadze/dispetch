import { db } from "../src/lib/db";
import { hashPassword } from "../src/server/platform/passwords";
import { email, phone, password } from "../src/schemas/platform";
async function main() {
  const address = email.parse(process.env.OWNER_BOOTSTRAP_EMAIL),
    telephone = phone.parse(process.env.OWNER_BOOTSTRAP_PHONE),
    secret = password.parse(process.env.OWNER_BOOTSTRAP_PASSWORD);
  const hash = await hashPassword(secret);
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(7721964)`;
    if (await tx.user.count({ where: { role: "OWNER" } }))
      throw new Error("An owner already exists. Bootstrap refused.");
    const owner = await tx.user.create({
      data: {
        email: address,
        phone: telephone,
        passwordHash: hash,
        firstName: process.env.OWNER_BOOTSTRAP_FIRST_NAME || "Owner",
        lastName: process.env.OWNER_BOOTSTRAP_LAST_NAME || "Account",
        role: "OWNER",
      },
    });
    await tx.auditLog.create({
      data: {
        actorId: owner.id,
        action: "OWNER_BOOTSTRAPPED",
        resourceType: "User",
        resourceId: owner.id,
      },
    });
  });
  console.log("Owner account created. Sign in at /management/login.");
}
main()
  .catch(() => {
    console.error(
      "Owner bootstrap failed. Check required environment variables, uniqueness and existing owner.",
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
