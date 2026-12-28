// Today's date in Tbilisi as YYYY-MM-DD; dependency-free so client components can use it.
export function tbilisiDay(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tbilisi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
