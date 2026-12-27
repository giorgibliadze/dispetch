import type { ReactNode } from "react";
// Column hidden while the table container is narrower than: "lg" 900px, "md" 700px, "sm" 460px.
export type Breakpoint = "lg" | "md" | "sm";
export type DisclosureLevel = "always" | Breakpoint;
export type DetailItem = {
  label: string;
  value: ReactNode;
  // Set when the same value has a column that is hidden only at this width.
  level?: Breakpoint;
};
export function RowDetails({ items }: { items: DetailItem[] }) {
  return (
    <dl className="mg-row-details">
      {items.map((item, i) => (
        <div
          key={i}
          className={item.level ? `mg-detail-${item.level}` : undefined}
        >
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function ExpandHeader({
  label,
  level = "always",
}: {
  label: string;
  level?: DisclosureLevel;
}) {
  return (
    <th
      className={
        "mg-expand-cell" + (level === "always" ? "" : ` mg-show-${level}`)
      }
    >
      <span className="sr-only">{label}</span>
    </th>
  );
}
// Column class for a cell that moves into the detail row at the given width.
export const col = (level?: Breakpoint, extra = "") =>
  [extra, level && `mg-col-${level}`].filter(Boolean).join(" ") || undefined;
