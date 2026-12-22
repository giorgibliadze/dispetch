import { z } from "zod";
export const localDate = z.iso.date();
export function tbilisiDay(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tbilisi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
export function localInstant(day: string, minute: number) {
  return new Date(new Date(day + "T00:00:00+04:00").getTime() + minute * 60000);
}
export function dayMinute(time: Date) {
  const shifted = new Date(time.getTime() + 4 * 3600000);
  return {
    day: shifted.toISOString().slice(0, 10),
    minute: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}
export function weekday(day: string) {
  return new Date(day + "T00:00:00Z").getUTCDay();
}
export function clock(minute: number) {
  return `${Math.floor(minute / 60)
    .toString()
    .padStart(2, "0")}:${(minute % 60).toString().padStart(2, "0")}`;
}
export function fitsWindow(
  start: Date,
  end: Date,
  windows: {
    weekday: number;
    startMinute: number;
    endMinute: number;
    enabled: boolean;
  }[],
) {
  const local = dayMinute(start),
    localEnd = dayMinute(new Date(end.getTime() - 1));
  return (
    end > start &&
    local.day === localEnd.day &&
    windows.some(
      (w) =>
        w.enabled &&
        w.weekday === weekday(local.day) &&
        w.startMinute <= local.minute &&
        localInstant(local.day, w.endMinute) >= end,
    )
  );
}
