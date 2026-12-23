/**
 * Domain-level astronomy types.
 *
 * These are deliberately independent of any external library so that UI code
 * (and any future consumer) can depend on them without pulling in
 * `astronomy-engine`. If we ever swap engines, only files inside
 * `src/astronomy/` need to change.
 *
 * Coordinate conventions:
 *   azimuth  — 0° North, 90° East, 180° South, 270° West
 *   altitude — 0° horizon, 90° zenith, negative = below horizon
 */

export interface AstroObserver {
  latitude: number;
  longitude: number;
  elevationMeters?: number;
}

export interface HorizontalCoordinates {
  altitudeDeg: number;
  azimuthDeg: number;
}

export interface EquatorialTarget {
  raHours: number;
  decDeg: number;
}

export interface ObjectEvents {
  rise?: Date;
  transit?: Date;
  set?: Date;
  /** Altitude at transit, if we could compute it. */
  transitAltitudeDeg?: number;
}

export type HorizonVisibility = "above-horizon" | "near-horizon" | "below-horizon";

export type SkyLightState =
  | "daylight"
  | "civil-twilight"
  | "nautical-twilight"
  | "astronomical-twilight"
  | "night";

export type CompassPoint =
  | "N"
  | "NNE"
  | "NE"
  | "ENE"
  | "E"
  | "ESE"
  | "SE"
  | "SSE"
  | "S"
  | "SSW"
  | "SW"
  | "WSW"
  | "W"
  | "WNW"
  | "NW"
  | "NNW";

export interface CompassDirection {
  point: CompassPoint;
  /** English long label. Kept separate from `point` so display strings can be i18n'd. */
  longLabel: string;
}

export type SolarSystemObjectId =
  | "sun"
  | "moon"
  | "mercury"
  | "venus"
  | "mars"
  | "jupiter"
  | "saturn"
  | "uranus"
  | "neptune";

/**
 * Union of anything the app can point at: a solar-system body or a catalog
 * target id (bright star, Messier, double star, meteor radiant id). Kept
 * as a widened string so the finder layer can pass through arbitrary
 * catalog ids without a coupling to the catalog package.
 */
export type AstronomyTargetId = SolarSystemObjectId | string;

export interface MoonSnapshot {
  /** 0..1 fraction of the visible disk that is illuminated */
  illuminatedFraction: number;
  /** Moon phase angle in degrees. 0 = new, 90 = first-quarter, 180 = full, 270 = last-quarter */
  phaseAngleDeg: number;
  /** Machine-friendly phase key. Display strings are looked up separately. */
  phaseKey: MoonPhaseKey;
}

export type MoonPhaseKey =
  | "new"
  | "waxing-crescent"
  | "first-quarter"
  | "waxing-gibbous"
  | "full"
  | "waning-gibbous"
  | "last-quarter"
  | "waning-crescent";

export interface SolarSystemTargetSnapshot {
  id: SolarSystemObjectId;
  horizontal: HorizontalCoordinates;
  visibility: HorizonVisibility;
  direction: CompassDirection;
  events: ObjectEvents;
  /** Apparent magnitude if the engine reports one. Not invented when missing. */
  magnitude?: number;
}

export interface NightInfo {
  sunset?: Date;
  civilDusk?: Date;
  nauticalDusk?: Date;
  astronomicalDusk?: Date;
  astronomicalDawn?: Date;
  nauticalDawn?: Date;
  civilDawn?: Date;
  sunrise?: Date;
}

export interface SolarSystemSnapshot {
  generatedAt: Date;
  observer: AstroObserver;
  sun: SolarSystemTargetSnapshot;
  moon: SolarSystemTargetSnapshot & { moonPhase: MoonSnapshot };
  planets: SolarSystemTargetSnapshot[];
  night: NightInfo;
  skyLight: SkyLightState;
}
