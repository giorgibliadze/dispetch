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
  children,
}: {
  label: MapLabel;
  x: number;
  y: number;
  tier: number;
  children: string;
}) {
  return (
    <text
      className={`gm-label gm-tier-${tier}`}
      x={x + label.dx}
      y={y + label.dy}
      textAnchor={label.anchor}
    >
      {children}
    </text>
  );
}

/** Map of Georgia with its main cities. Decorative routes do not represent scheduled services. */
export function GeorgiaMap({
  language,
  title,
}: {
  language: Locale;
  title: string;
}) {
  const names = mapCities.map((city) => city.name[language]).join(", ");
  return (
    <svg
      className="georgia-map"
      viewBox={mapViewBox}
      role="img"
      aria-labelledby="georgia-map-title"
      preserveAspectRatio="xMidYMid meet"
    >
      <title id="georgia-map-title">{`${title}: ${names}`}</title>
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
        {mapCities.map((city) => (
          <g key={city.id} className={`gm-city gm-tier-${city.tier}`}>
            {city.tier === 0 && (
              <circle cx={city.x} cy={city.y} r={22} fill="url(#gm-glow)" />
            )}
            {city.tier < 2 && (
              <circle
                className="gm-ring"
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
