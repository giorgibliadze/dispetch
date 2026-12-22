import { db } from "../src/lib/db";
if (process.env.NODE_ENV === "production") throw new Error("Development only");
try {
  for (const mail of await db.emailOutbox.findMany({
    where: { sentAt: null },
    orderBy: { createdAt: "desc" },
    take: 10,
  }))
    console.log(mail.recipient, mail.text);
} finally {
  await db.$disconnect();
}
