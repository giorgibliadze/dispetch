import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { digest } from "./access";
import { ensure } from "./errors";

// The existing unique submissionKey arbitrates concurrent requests in PostgreSQL.
// Scope the fingerprint to the creator so one account cannot replay another's key.
export async function bookingSubmission<T>(
  key: string | undefined,
  payload: unknown,
  create: (identity: {
    submissionKey?: string;
    submissionPayloadHash?: string;
  }) => Promise<T>,
  replay: (booking: {
    id: string;
    reference: string;
    status: "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  }) => T,
) {
  if (!key) return create({}); // Existing API clients remain compatible.
  const hash = digest(JSON.stringify(payload));
  const find = () =>
    db.booking.findUnique({
      where: { submissionKey: key },
      select: {
        id: true,
        reference: true,
        status: true,
        submissionPayloadHash: true,
      },
    });
  const existing = await find();
  if (existing) {
    ensure(
      existing.submissionPayloadHash === hash,
      409,
      "IDEMPOTENCY_CONFLICT",
    );
    return replay(existing);
  }
  try {
    return await create({ submissionKey: key, submissionPayloadHash: hash });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const concurrent = await find();
      if (concurrent) {
        ensure(
          concurrent.submissionPayloadHash === hash,
          409,
          "IDEMPOTENCY_CONFLICT",
        );
        return replay(concurrent);
      }
    }
    throw error;
  }
}
