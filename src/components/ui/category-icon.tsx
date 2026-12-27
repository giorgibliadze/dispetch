import type { CSSProperties } from "react";
import { CarFront } from "lucide-react";
import { iconPalette, type IconColor } from "@/lib/icon-palette";
import "./category-icon.css";

export type CategoryIconSource = {
  iconImageId?: string | null;
  iconColor?: string | null;
  iconMonochrome?: boolean | null;
};

/**
 * One consistent tile for vehicle-category icons. Monochrome uploads take the chosen brand
 * colour through a CSS mask; multicolour uploads keep their artwork; no upload falls back to
 * a default vehicle glyph.
 */
export function CategoryIcon({
  category,
  size = "md",
  label,
}: {
  category: CategoryIconSource;
  size?: "sm" | "md" | "lg";
  /** Accessible name; omit when the category name is printed next to the icon. */
  label?: string;
}) {
  const color =
    category.iconColor && category.iconColor in iconPalette
      ? iconPalette[category.iconColor as IconColor]
      : null;
  const src = category.iconImageId
    ? `/api/media/${category.iconImageId}`
    : null;
  const a11y = label
    ? ({ role: "img", "aria-label": label } as const)
    : ({ "aria-hidden": true } as const);
  const style = {
    "--category-icon-color": color ?? undefined,
  } as CSSProperties;
  return (
    <span
      className={`category-icon category-icon-${size}${color ? " is-tinted" : ""}${color === iconPalette.white ? " on-dark" : ""}`}
      style={style}
      {...a11y}
    >
      {src && category.iconMonochrome && color ? (
        <span
          className="category-icon-mask"
          style={{ maskImage: `url(${src})`, WebkitMaskImage: `url(${src})` }}
        />
      ) : src ? (
        // eslint-disable-next-line @next/next/no-img-element -- served by the media API, not optimizable
        <img src={src} alt="" loading="lazy" decoding="async" />
      ) : (
        <CarFront strokeWidth={1.8} />
      )}
    </span>
  );
}
