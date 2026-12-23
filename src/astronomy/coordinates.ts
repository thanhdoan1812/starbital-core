import {
  computeEquatorial,
  computeHorizontal,
  computeHorizontalFromEquatorial,
  computeHorizontalFromEquatorialJ2000,
} from "./_engine.js";
import type {
  AstroObserver,
  EquatorialTarget,
  HorizontalCoordinates,
  SolarSystemObjectId,
} from "./types.js";

/**
 * Horizontal (alt/az) position of a Solar System body at a given moment.
 * Azimuth convention: 0° North, clockwise through East. Altitude is
 * *apparent* (refracted) — matches what a naked-eye observer sees.
 */
export function getObjectHorizontalPosition(args: {
  object: SolarSystemObjectId;
  observer: AstroObserver;
  date: Date;
}): HorizontalCoordinates {
  return computeHorizontal(args.object, args.observer, args.date);
}

/**
 * Horizontal position of a target expressed in **equator-of-date** RA/Dec.
 *
 * Do NOT pass static catalog coordinates here — those live in J2000/ICRS
 * and must go through `equatorialJ2000ToHorizontal()` to be precessed to
 * the sample date. Passing J2000 coordinates into this function skips the
 * precession step and produces positions that drift by ~9 arc-minutes per
 * 25 years since J2000 (visible on a phone-pointing display).
 *
 * Kept as a thin primitive for callers who genuinely hold equator-of-date
 * coordinates (e.g. from `Equator()` on a solar-system body).
 */
export function equatorialToHorizontal(args: {
  target: EquatorialTarget;
  observer: AstroObserver;
  date: Date;
}): HorizontalCoordinates {
  return computeHorizontalFromEquatorial(
    args.observer,
    args.date,
    args.target.raHours,
    args.target.decDeg,
  );
}

/**
 * Horizontal position of a target expressed in **J2000/ICRS** RA/Dec.
 * Use this for every static catalog target (Messier / bright stars / double
 * stars / meteor radiants) — those coordinates are frozen in J2000/ICRS.
 *
 * Internally: J2000 vector → `Rotation_EQJ_EQD(date)` → equator-of-date →
 * `Horizon(..., "normal")`. Refraction convention: apparent altitude.
 */
export function equatorialJ2000ToHorizontal(args: {
  target: EquatorialTarget;
  observer: AstroObserver;
  date: Date;
}): HorizontalCoordinates {
  return computeHorizontalFromEquatorialJ2000(
    args.observer,
    args.date,
    args.target.raHours,
    args.target.decDeg,
  );
}

/** Apparent equatorial (equator-of-date) coordinates for a Solar-System body. */
export function getObjectEquatorialPosition(args: {
  object: SolarSystemObjectId;
  observer: AstroObserver;
  date: Date;
}): EquatorialTarget {
  return computeEquatorial(args.object, args.observer, args.date);
}

/**
 * Great-circle angular separation between two equatorial coordinates in
 * degrees. Uses the haversine form for numerical stability at small angles.
 * Both operands must be in the same frame (compare J2000 with J2000, EQD
 * with EQD).
 */
export function angularSeparationDeg(a: EquatorialTarget, b: EquatorialTarget): number {
  const toRad = Math.PI / 180;
  const ra1 = a.raHours * 15 * toRad;
  const ra2 = b.raHours * 15 * toRad;
  const dec1 = a.decDeg * toRad;
  const dec2 = b.decDeg * toRad;
  const dRa = ra2 - ra1;
  const dDec = dec2 - dec1;
  const h =
    Math.sin(dDec / 2) ** 2 +
    Math.cos(dec1) * Math.cos(dec2) * Math.sin(dRa / 2) ** 2;
  const c = 2 * Math.asin(Math.min(1, Math.sqrt(h)));
  return c / toRad;
}
