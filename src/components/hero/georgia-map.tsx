import type { Locale } from "@/lib/platform-i18n";
import {
  georgiaOutline,
  mapCities,
  mapRoutes,
  mapViewBox,
  type MapLabel,
} from "./georgia-map-data";

const markerRadius = [7, 5.5, 4] as const;

function Label({
  label,
  x,
  y,
  tier,
  muted,
  children,
}: {
  muted?: boolean;
  label: MapLabel;
  x: number;
  y: number;
  tier: number;
  children: string;
}) {
  return (
    <text
      className={`gm-label gm-tier-${tier}${muted ? " gm-muted" : ""}`}
      x={x + label.dx}
      y={y + label.dy}
      textAnchor={label.anchor}
    >
      {children}
    </text>
  );
}

/**
 * Map of Georgia with its main cities. The animated routes are decorative and do not
 * represent scheduled services. With `covered`, only those cities glow and pulse as served;
 * every other city keeps a quiet marker.
 */
export function GeorgiaMap({
  language,
  title,
  covered,
}: {
  language: Locale;
  title: string;
  /** Map city ids with confirmed coverage (active service locations). */
  covered?: readonly string[];
}) {
  const served = covered ? new Set(covered) : null,
    state = (id: string) =>
      served ? (served.has(id) ? " gm-served" : " gm-muted") : "",
    named = served
      ? mapCities.filter((city) => served.has(city.id))
      : mapCities,
    names = named.map((city) => city.name[language]).join(", ");
  return (
    <svg
      className={`georgia-map${served ? " gm-coverage" : ""}`}
      viewBox={mapViewBox}
      role="img"
      // aria-label rather than <title>: screen readers still hear the cities, without a hover tooltip.
      aria-label={names ? `${title}: ${names}` : title}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id="gm-land" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1b3156" />
          <stop offset="1" stopColor="#142645" />
        </linearGradient>
        <radialGradient id="gm-glow">
          <stop offset="0" stopColor="#ff9c42" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff9c42" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path className="gm-land" d={georgiaOutline} fill="url(#gm-land)" />
      <g className="gm-routes">
        {mapRoutes.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g className="gm-flow">
        {mapRoutes.map((d, index) => (
          <path
            key={d}
            d={d}
            style={{ animationDelay: `${(index % 4) * -1.6}s` }}
          />
        ))}
      </g>
      <g className="gm-markers">
        {mapCities.map((city, index) => (
          <g
            key={city.id}
            className={`gm-city gm-tier-${city.tier}${state(city.id)}`}
          >
            {(served ? served.has(city.id) : city.tier === 0) && (
              <circle cx={city.x} cy={city.y} r={22} fill="url(#gm-glow)" />
            )}
            {(city.tier < 2 || served?.has(city.id)) && (
              <circle
                className="gm-ring"
                style={{ animationDelay: `${(index % 6) * -0.5}s` }}
                cx={city.x}
                cy={city.y}
                r={markerRadius[city.tier] + 4}
              />
            )}
            <circle
              className="gm-dot"
              cx={city.x}
              cy={city.y}
              r={markerRadius[city.tier]}
            />
          </g>
        ))}
      </g>
      <g className="gm-labels gm-labels-full" aria-hidden="true">
        {mapCities.map((city) => (
          <Label
            key={city.id}
            muted={served !== null && !served.has(city.id)}
            label={city.label}
            x={city.x}
            y={city.y}
            tier={city.tier}
          >
            {city.name[language]}
          </Label>
        ))}
      </g>
      <g className="gm-labels gm-labels-compact" aria-hidden="true">
        {mapCities.map(
          (city) =>
            city.mobile && (
              <Label
                key={city.id}
                muted={served !== null && !served.has(city.id)}
                label={city.mobile}
                x={city.x}
                y={city.y}
                tier={city.tier}
              >
                {city.name[language]}
              </Label>
            ),
        )}
      </g>
    </svg>
  );
}
