/**
 * The site's public address. APP_URL wins; on Vercel without APP_URL the project's
 * production domain is used (a custom domain once one is attached), so a temporary
 * *.vercel.app address never has to be hard-coded. Locally it stays localhost:3100.
 */
const https = (host: string | undefined) =>
  host
    ? "https://" + host.replace(/^https?:\/\//, "").replace(/\/+$/, "")
    : null;

export function appUrl(env: Record<string, string | undefined> = process.env) {
  return (
    env.APP_URL?.trim() ||
    https(env.VERCEL_PROJECT_PRODUCTION_URL) ||
    "http://localhost:3100"
  );
}

/**
 * Origins allowed to send state-changing requests: the public address plus, on Vercel,
 * this deployment's own URLs. These values are set by the platform at deploy time and
 * cannot be chosen by a visitor, so the same-origin protection is unchanged.
 */
export function allowedOrigins(
  env: Record<string, string | undefined> = process.env,
) {
  const origins = new Set([new URL(appUrl(env)).origin]);
  for (const host of [
    env.VERCEL_PROJECT_PRODUCTION_URL,
    env.VERCEL_URL,
    env.VERCEL_BRANCH_URL,
  ]) {
    const url = https(host);
    if (url) origins.add(new URL(url).origin);
  }
  return origins;
}
