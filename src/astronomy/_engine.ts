/**
 * PRIVATE — Astronomy Engine adapter.
 *
 * The rest of the codebase must import from `starbital-core/astronomy` (the barrel).
 * Body mappings and coordinate transforms are kept behind the public API.
 *
 * Reference frames handled here:
 *
 *   `EQJ`  — mean equator/equinox of J2000.0 (essentially ICRS at the
 *            ~mas level; our static catalog values live in this frame).
 *   `EQD`  — equator/equinox of date (what `Horizon()` expects if you want
 *            arc-minute accuracy from a modern date).
 *   `HOR`  — horizontal (Alt/Az) for a specific observer at a specific date.
 *
 * `Horizon(date, obs, raHours, decDeg, "normal")` treats the RA/Dec input
 * as *equator-of-date*. Passing raw J2000 values into it introduces a
 * precession error that reaches ~0.15° by 2026 — small, but too much for
 * precise pointing. Use
 * `computeHorizontalFromEquatorialJ2000` for catalog coordinates.
 */

import {
  Body,
  EquatorFromVector,
  Equator,
  Horizon,
  Observer,
  RotateVector,
  Rotation_EQJ_EQD,
  Spherical,
  VectorFromSphere,
} from "astronomy-engine";
import type {
  AstroObserver,
  EquatorialTarget,
  HorizontalCoordinates,
  SolarSystemObjectId,
} from "./types.js";

export const BODY_BY_ID: Record<SolarSystemObjectId, Body> = {
  sun: Body.Sun,
  moon: Body.Moon,
  mercury: Body.Mercury,
  venus: Body.Venus,
  mars: Body.Mars,
  jupiter: Body.Jupiter,
  saturn: Body.Saturn,
  uranus: Body.Uranus,
  neptune: Body.Neptune,
};

export function toEngineObserver(observer: AstroObserver): Observer {
  return new Observer(observer.latitude, observer.longitude, observer.elevationMeters ?? 0);
}

/**
 * Compute apparent horizontal coordinates for a solar-system body.
 * Solar-system positions from `Equator(..., true, true)` are already
 * equator-of-date, so no J2000 precession step is needed.
 * `refraction: "normal"` applies standard atmospheric refraction near the
 * horizon, matching what a naked-eye observer would perceive.
 */
export function computeHorizontal(
  id: SolarSystemObjectId,
  observer: AstroObserver,
  date: Date,
): HorizontalCoordinates {
  const obs = toEngineObserver(observer);
  const body = BODY_BY_ID[id];
  const equ = Equator(body, date, obs, true, true);
  const hor = Horizon(date, obs, equ.ra, equ.dec, "normal");
  return { altitudeDeg: hor.altitude, azimuthDeg: hor.azimuth };
}

/**
 * Convert arbitrary RA/DEC (equator of date) coordinates to horizontal
 * coordinates for a given observer. Primitive used by callers who already
 * hold equator-of-date coordinates (e.g. `Equator()` output).
 */
export function computeHorizontalFromEquatorial(
  observer: AstroObserver,
  date: Date,
  raHours: number,
  decDeg: number,
): HorizontalCoordinates {
  const obs = toEngineObserver(observer);
  const hor = Horizon(date, obs, raHours, decDeg, "normal");
  return { altitudeDeg: hor.altitude, azimuthDeg: hor.azimuth };
}

/**
 * Convert a J2000/ICRS RA/DEC catalog coordinate to horizontal (Alt/Az)
 * coordinates for a given observer at a given moment.
 *
 * Pipeline: J2000 vector → `Rotation_EQJ_EQD` → equator-of-date vector →
 * RA/Dec of date → `Horizon(..., "normal")`. The rotation matrix already
 * incorporates precession + nutation to the requested date, so the result
 * is astrometrically consistent with the static-catalog contract.
 */
export function computeHorizontalFromEquatorialJ2000(
  observer: AstroObserver,
  date: Date,
  raHoursJ2000: number,
  decDegJ2000: number,
): HorizontalCoordinates {
  const obs = toEngineObserver(observer);
  const raDegJ2000 = raHoursJ2000 * 15;
  // `Spherical` uses (lat, lon, dist) — for equatorial coords lat=Dec, lon=RA (deg).
  const sphere = new Spherical(decDegJ2000, raDegJ2000, 1);
  const timeArg = date;
  const vectorJ2000 = VectorFromSphere(sphere, timeArg);
  const rot = Rotation_EQJ_EQD(timeArg);
  const vectorOfDate = RotateVector(rot, vectorJ2000);
  const equOfDate = EquatorFromVector(vectorOfDate);
  const hor = Horizon(date, obs, equOfDate.ra, equOfDate.dec, "normal");
  return { altitudeDeg: hor.altitude, azimuthDeg: hor.azimuth };
}

/**
 * Apparent topocentric equatorial coordinates for a Solar-System body
 * (RA in hours, Dec in degrees, equator of date). Used by the moon-impact
 * engine to compute angular separations.
 */
export function computeEquatorial(
  id: SolarSystemObjectId,
  observer: AstroObserver,
  date: Date,
): EquatorialTarget {
  const obs = toEngineObserver(observer);
  const equ = Equator(BODY_BY_ID[id], date, obs, true, true);
  return { raHours: equ.ra, decDeg: equ.dec };
}
