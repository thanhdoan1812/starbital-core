import type { CompassDirection, CompassPoint } from "./types.js";

const COMPASS_POINTS: CompassPoint[] = [
  "N",
  "NNE",
  "NE",
  "ENE",
  "E",
  "ESE",
  "SE",
  "SSE",
  "S",
  "SSW",
  "SW",
  "WSW",
  "W",
  "WNW",
  "NW",
  "NNW",
];

const LONG_LABELS: Record<CompassPoint, string> = {
  N: "North",
  NNE: "North-Northeast",
  NE: "North-East",
  ENE: "East-Northeast",
  E: "East",
  ESE: "East-Southeast",
  SE: "South-East",
  SSE: "South-Southeast",
  S: "South",
  SSW: "South-Southwest",
  SW: "South-West",
  WSW: "West-Southwest",
  W: "West",
  WNW: "West-Northwest",
  NW: "North-West",
  NNW: "North-Northwest",
};

/**
 * Convert an azimuth in degrees (0 = N, clockwise through E/S/W) to a
 * 16-point compass direction. Values outside [0, 360) are normalised.
 *
 * The 16 sectors are each 22.5° wide; the sector centred on `point` spans
 * `point ± 11.25°`. Boundary values (e.g. exactly 11.25°) fall into the
 * higher-numbered sector, which matches the way sailors describe half-winds.
 */
export function azimuthToCompass(azimuthDeg: number): CompassDirection {
  const normalized = ((azimuthDeg % 360) + 360) % 360;
  const sectorWidth = 360 / COMPASS_POINTS.length; // 22.5
  const index = Math.floor((normalized + sectorWidth / 2) / sectorWidth) % COMPASS_POINTS.length;
  const point = COMPASS_POINTS[index] as CompassPoint;
  return { point, longLabel: LONG_LABELS[point] };
}
