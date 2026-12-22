import { db } from "../src/lib/db";
import { hashPassword } from "../src/server/platform/passwords";
import { permissions } from "../src/schemas/platform";
if (
  !new URL(process.env.DATABASE_URL!).pathname.endsWith(
    "/dispech_multirole_e2e",
  )
)
  throw new Error("Fixtures require isolated test database");
try {
  const passwordHash = await hashPassword("Test-Only-Passphrase-2026");
  for (const [email, role] of [
    ["owner@test.invalid", "OWNER"],
    ["dispatcher@test.invalid", "DISPATCHER"],
  ] as const) {
    await db.user.upsert({
      where: { email },
      update: { passwordHash, isActive: true },
      create: {
        email,
        role,
        passwordHash,
        firstName: role,
        lastName: "Test",
        phone: role === "OWNER" ? "+995555100001" : "+995555100002",
        permissions: role === "DISPATCHER" ? [...permissions] : [],
      },
    });
  }
  console.log("Isolated test accounts ready");
} finally {
  await db.$disconnect();
}
