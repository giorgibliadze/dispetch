const googleUrl = (value: string | undefined) => {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      [
        "google.com",
        "www.google.com",
        "maps.google.com",
        "maps.app.goo.gl",
      ].includes(url.hostname)
      ? url
      : null;
  } catch {
    return null;
  }
};
export function resolveOfficeMap(
  info: { map: string | null; address: string },
  settings: { embedUrl?: string; directionsUrl?: string },
) {
  const configured = googleUrl(settings.embedUrl);
  const embed =
    configured &&
    (((configured.pathname === "/maps/embed" ||
      configured.pathname.startsWith("/maps/embed/")) &&
      configured.hostname !== "maps.app.goo.gl") ||
      (configured.hostname === "maps.google.com" &&
        configured.pathname === "/maps" &&
        configured.searchParams.get("output") === "embed"))
      ? configured.toString()
      : info.map;
  const directions = googleUrl(settings.directionsUrl)?.toString();
  const verifiedCoordinates =
    info.map && embed === info.map
      ? new URL(info.map).searchParams.get("q")
      : null;
  return {
    embed,
    directions: embed
      ? directions ||
        `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(verifiedCoordinates || info.address)}`
      : null,
  };
}
