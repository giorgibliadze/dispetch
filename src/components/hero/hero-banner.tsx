import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import "./hero.css";

export type HeroCrumb = { label: string; href?: string };
export type HeroBannerProps = {
  title: ReactNode;
  description?: ReactNode;
  /** Short label above the title. */
  eyebrow?: ReactNode;
  /** Decorative icon shown beside (compact) or above (feature) the title. */
  icon?: ReactNode;
  breadcrumbs?: HeroCrumb[];
  breadcrumbLabel?: string;
  /** Existing page actions (buttons, links). */
  actions?: ReactNode;
  /** Small print under the actions. */
  note?: ReactNode;
  image?: {
    src: StaticImageData;
    alt: string;
    /** CSS object-position for the photograph. */
    position?: string;
    /** Optional caption badge, e.g. "Illustrative photograph". */
    label?: string;
  };
  /** Decorative side photograph for the compact variant (hidden on phones). */
  visual?: StaticImageData;
  /** feature: public pages; compact: the same design at workspace height. */
  variant?: "feature" | "compact";
  size?: "sm" | "md" | "lg";
  id?: string;
};

/** Sizes hint for photographs that span the main content column. */
const contentSizes =
  "(max-width: 980px) 100vw, (max-width: 1788px) calc(100vw - 302px), 1486px";

export function HeroBanner({
  title,
  description,
  eyebrow,
  icon,
  breadcrumbs,
  breadcrumbLabel = "Breadcrumb",
  actions,
  note,
  image,
  visual,
  variant = "feature",
  size = "md",
  id = "page-hero-title",
}: HeroBannerProps) {
  if (variant === "compact")
    // Same navy foundation as the public banners, compact for workspace pages. The `intro`
    // class keeps the established page-header hooks (spacing, analytics layout) working.
    return (
      <section
        className={`intro hero-banner hero-compact${visual ? " has-visual" : ""}`}
        aria-labelledby={id}
      >
        {visual && (
          <div className="hero-compact-visual" aria-hidden="true">
            <Image
              src={visual}
              alt=""
              fill
              placeholder="blur"
              sizes="(max-width: 680px) 1px, 520px"
            />
          </div>
        )}
        <div className="hero-compact-copy">
          {icon && <span className="hero-icon">{icon}</span>}
          <div>
            {eyebrow && <span className="hero-eyebrow">{eyebrow}</span>}
            <h1 id={id}>{title}</h1>
            {description && <p>{description}</p>}
          </div>
        </div>
        {actions}
      </section>
    );
  return (
    <section
      className={`hero-banner hero-${size}${image ? " has-image" : ""}`}
      aria-labelledby={id}
    >
      {image && (
        <Image
          src={image.src}
          alt={image.alt}
          fill
          preload
          fetchPriority="high"
          placeholder="blur"
          sizes={contentSizes}
          className="hero-banner-photo"
          style={
            image.position ? { objectPosition: image.position } : undefined
          }
        />
      )}
      <div className="hero-banner-shade" aria-hidden="true" />
      <div className="hero-banner-copy">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav className="hero-breadcrumbs" aria-label={breadcrumbLabel}>
            <ol>
              {breadcrumbs.map((crumb, index) => (
                <li key={`${crumb.label}-${index}`}>
                  {crumb.href && index < breadcrumbs.length - 1 ? (
                    <Link href={crumb.href}>{crumb.label}</Link>
                  ) : (
                    <span aria-current="page">{crumb.label}</span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        {icon && <span className="hero-icon">{icon}</span>}
        {eyebrow && <span className="hero-eyebrow">{eyebrow}</span>}
        <h1 id={id}>{title}</h1>
        {description && <p>{description}</p>}
        {actions && <div className="hero-actions">{actions}</div>}
        {note && <small className="hero-note">{note}</small>}
      </div>
      {image?.label && <span className="hero-photo-label">{image.label}</span>}
    </section>
  );
}
