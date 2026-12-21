import { isDeepStrictEqual } from "node:util";
import type { DemoSession } from "@prisma/client";
import { listingSchema } from "@/schemas/workspace";
import type { z } from "zod";
type Listing = z.infer<typeof listingSchema>;
export function mayChangeListing(
  s: Pick<DemoSession, "role" | "driver">,
  before: Listing | undefined,
  after: Listing | undefined,
) {
  if (s.role === "admin") return true;
  if (s.role === "customer")
    return (
      (!before
        ? after?.status === "open"
        : before.status === after?.status ||
          (before.status === "open" &&
            ["assigned", "cancelled"].includes(after?.status || "")) ||
          (before.status === "assigned" && after?.status === "open")) &&
      !!after &&
      after.mine &&
      after.owner === "GAT Logistics (დემო)" &&
      (!before || before.mine) &&
      (!before || !["transit", "delivered"].includes(before.status))
    );
  if (s.role !== "driver" || !before || !after) return false;
  if (before.status === "open" && after.status === "open")
    return (
      isDeepStrictEqual({ ...before, offers: [] }, { ...after, offers: [] }) &&
      isDeepStrictEqual(
        before.offers.filter((o) => o.driver !== s.driver),
        after.offers.filter((o) => o.driver !== s.driver),
      ) &&
      after.offers.every(
        (o) =>
          o.driver === s.driver ||
          before.offers.some((b) => JSON.stringify(b) === JSON.stringify(o)),
      )
    );
  const next =
    before.status === "open"
      ? "assigned"
      : before.status === "assigned"
        ? "transit"
        : before.status === "transit"
          ? "delivered"
          : null;
  return (
    after.driver === s.driver &&
    (before.status === "open" || before.driver === s.driver) &&
    after.status === next &&
    isDeepStrictEqual(
      { ...before, status: "", driver: "" },
      { ...after, status: "", driver: "" },
    )
  );
}

const equal = isDeepStrictEqual;
export function mayChangeAncillary(
  s: Pick<DemoSession, "role" | "driver">,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) {
  if (s.role === "admin") return true;
  const oldDrivers = (before["autoload-drivers-v3"] || []) as Array<
    Record<string, unknown>
  >;
  const newDrivers = after["autoload-drivers-v3"] as
    Array<Record<string, unknown>> | undefined;
  if (newDrivers) {
    if (newDrivers.length !== oldDrivers.length) return false;
    for (const d of newDrivers) {
      const old = oldDrivers.find((x) => x.id === d.id);
      if (!old) return false;
      if (!equal(old, d) && !(s.role === "driver" && d.key === s.driver)) {
        if (
          s.role !== "customer" ||
          !equal({ ...old, reviews: [] }, { ...d, reviews: [] })
        )
          return false;
      }
    }
  }
  const docs = after["autoload-docs-v2"] as
    | {
        identities: Record<string, boolean>;
        docs: Array<Record<string, unknown>>;
        requests: unknown[];
      }
    | undefined;
  const oldDocs = before["autoload-docs-v2"] as typeof docs;
  if (docs && oldDocs) {
    for (const key of new Set([
      ...Object.keys(docs.identities),
      ...Object.keys(oldDocs.identities),
    ])) {
      if (
        docs.identities[key] !== oldDocs.identities[key] &&
        !(s.role === "driver" && key === s.driver)
      )
        return false;
    }
    if (!equal(docs.requests, oldDocs.requests) && s.role !== "customer")
      return false;
    for (const d of docs.docs) {
      const old = oldDocs.docs.find((x) => x.code === d.code);
      if (equal(old, d)) continue;
      if (s.role === "terminal") {
        if (
          !old ||
          old.used ||
          old.revoked ||
          Number(old.expires) < Date.now() ||
          !equal({ ...old, used: true }, d)
        )
          return false;
      } else if (s.role === "customer") {
        const loads = before["autoload-demo-v1"] as Listing[];
        if (old) {
          if (!equal({ ...old, revoked: true }, d)) return false;
        } else if (
          d.used ||
          d.revoked ||
          Number(d.expires) > Date.now() + 72 * 3600000 + 60000 ||
          Number(d.expires) < Date.now()
        )
          return false;
        if (
          !loads.some(
            (l) =>
              l.id === d.loadId &&
              l.mine &&
              l.driver === d.driver &&
              l.vin === d.vin,
          )
        )
          return false;
      } else return false;
    }
    if (docs.docs.length < oldDocs.docs.length) return false;
  }
  const suite = after["autoload-suite-v4"] as
    Record<string, unknown> | undefined;
  const oldSuite = before["autoload-suite-v4"] as
    Record<string, unknown> | undefined;
  if (suite && oldSuite) {
    for (const key of ["commission", "blocked", "complaints"])
      if (!equal(suite[key], oldSuite[key])) return false;
    for (const key of ["payments", "insurance", "bookings", "referrals"])
      if (!equal(suite[key], oldSuite[key]) && s.role !== "customer")
        return false;
    if (!equal(suite.port, oldSuite.port) && s.role !== "terminal")
      return false;
  }
  return true;
}
