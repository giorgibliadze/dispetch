import type { Params } from "./table-tools";
export function recordHref(
  base: string,
  params: Params,
  id: string,
  edit = false,
) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params))
    if (v && !["detail", "edit", "detailPage"].includes(k)) q.set(k, v);
  q.set("detail", id);
  if (edit) q.set("edit", "true");
  return base + "?" + q;
}
export function closeRecordHref(base: string, params: Params) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params))
    if (v && !["detail", "edit", "detailPage"].includes(k)) q.set(k, v);
  return base + (q.size ? "?" + q : "");
}
