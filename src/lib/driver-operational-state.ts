/** Display-only classification: stored account and approval state take precedence. */
export function driverOperationalState({
  active,
  approval,
  availability,
  rest,
  configured,
  working,
}: {
  active: boolean;
  approval: string;
  availability: string;
  rest: boolean;
  configured: boolean;
  working: boolean;
}) {
  if (!active) return "inactive";
  if (approval !== "APPROVED") return approval;
  if (rest || (configured && !working)) return "restDay";
  return availability;
}
