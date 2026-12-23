import { describe, expect, it } from "vitest";
import { getTargetHorizontalPosition } from "./pointing.js";
import type { AstroObserver } from "./types.js";

/**
 * Independent Alt/Az golden tests.
 *
 * The expected values are produced by an independent Meeus-based reference
 * implementation living inside this test file (below). It does not call
 * `astronomy-engine` or any of the app's astronomy code — it implements
 * the standard formulas directly:
 *
 *   - Julian Day from a JS Date (Meeus 7.1)
 *   - GMST from JD (Meeus 12.4)
 *   - Rigorous J2000 → equator-of-date precession (Meeus 21.4)
 *   - Standard local-sidereal-time hour-angle → Alt/Az transform
 *   - Bennett atmospheric refraction correction (arc-minutes)
 *
 * The two implementations reach the same physical answer via different
 * code paths, so agreement within a fraction of a degree confirms the
 * app's precession + refraction pipeline is correct.
 *
 * Input catalog frame: J2000 / ICRS.
 * Refraction convention: apparent (Bennett correction added, standard
 *   temperature/pressure).
 * Tolerance: 0.25° on both altitude and azimuth (accommodates minor
 *   differences in aberration/nutation handling and refraction constants).
 */

// ─────────────────────────────────────────────────────────────────────────
// Independent Meeus reference implementation (test-scope only).
// ─────────────────────────────────────────────────────────────────────────

const DEG = Math.PI / 180;

/** Meeus 7.1: JD (UT1 ≈ UTC to sub-second) from a JS Date. */
function julianDay(date: Date): number {
  return date.getTime() / 86_400_000 + 2440587.5;
}

/** Meeus 12.4: Greenwich Mean Sidereal Time in degrees. */
function gmstDeg(date: Date): number {
  const jd = julianDay(date);
  const T = (jd - 2451545.0) / 36525;
  const gmst =
    280.46061837 +
    360.98564736629 * (jd - 2451545.0) +
    0.000387933 * T * T -
    (T * T * T) / 38_710_000;
  return ((gmst % 360) + 360) % 360;
}

/** Meeus 21.4 rigorous IAU-1976 precession from J2000 to the date's mean equator/equinox. */
function precessJ2000ToDate(
  raDegJ2000: number,
  decDegJ2000: number,
  date: Date,
): { raDeg: number; decDeg: number } {
  const jd = julianDay(date);
  const T = (jd - 2451545.0) / 36525;
  const zeta = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T * T * T) / 3600;
  const z = (2306.2181 * T + 1.09468 * T * T + 0.018203 * T * T * T) / 3600;
  const theta = (2004.3109 * T - 0.42665 * T * T - 0.041833 * T * T * T) / 3600;

  const a0 = raDegJ2000 * DEG;
  const d0 = decDegJ2000 * DEG;
  const zR = zeta * DEG;
  const zoR = z * DEG;
  const thR = theta * DEG;

  const A = Math.cos(d0) * Math.sin(a0 + zR);
  const B = Math.cos(thR) * Math.cos(d0) * Math.cos(a0 + zR) - Math.sin(thR) * Math.sin(d0);
  const C = Math.sin(thR) * Math.cos(d0) * Math.cos(a0 + zR) + Math.cos(thR) * Math.sin(d0);

  const raDeg = ((Math.atan2(A, B) + zoR) / DEG + 360) % 360;
  const decDeg = Math.asin(C) / DEG;
  return { raDeg, decDeg };
}

/** Meeus 13.5: geometric Alt/Az from equator-of-date RA/Dec + observer + date. */
function altAzGeometric(
  raDeg: number,
  decDeg: number,
  latDeg: number,
  lonDeg: number,
  date: Date,
): { altDeg: number; azDeg: number } {
  const gmst = gmstDeg(date);
  const lst = ((gmst + lonDeg) % 360 + 360) % 360;
  const H = ((lst - raDeg) % 360 + 360) % 360;
  const HR = H * DEG;
  const decR = decDeg * DEG;
  const latR = latDeg * DEG;

  const sinAlt = Math.sin(decR) * Math.sin(latR) + Math.cos(decR) * Math.cos(latR) * Math.cos(HR);
  const altDeg = Math.asin(Math.max(-1, Math.min(1, sinAlt))) / DEG;

  // Meeus azimuth: measured westward from south. Convert to app convention
  // (0 = North, clockwise through East) via +180°.
  const azMeeusDeg =
    Math.atan2(Math.sin(HR), Math.cos(HR) * Math.sin(latR) - Math.tan(decR) * Math.cos(latR)) / DEG;
  const azDeg = (azMeeusDeg + 180 + 360) % 360;

  return { altDeg, azDeg };
}

/**
 * Bennett refraction correction (arc-minutes). Standard atmosphere. Add to
 * geometric altitude to obtain apparent altitude — matches the `"normal"`
 * refraction model used by `Horizon()` closely enough for a ≤ 0.25° test.
 */
function bennettRefractionDeg(altGeomDeg: number): number {
  if (altGeomDeg < -1) return 0;
  const arg = (altGeomDeg + 7.31 / (altGeomDeg + 4.4)) * DEG;
  return 1 / Math.tan(arg) / 60;
}

function referenceAltAzApparent(
  raJ2000Deg: number,
  decJ2000Deg: number,
  latDeg: number,
  lonDeg: number,
  date: Date,
): { altDeg: number; azDeg: number } {
  const p = precessJ2000ToDate(raJ2000Deg, decJ2000Deg, date);
  const geom = altAzGeometric(p.raDeg, p.decDeg, latDeg, lonDeg, date);
  return { altDeg: geom.altDeg + bennettRefractionDeg(geom.altDeg), azDeg: geom.azDeg };
}

/** Signed shortest angular difference between two azimuths (degrees), in [-180, 180]. */
function shortestAngleDeg(a: number, b: number): number {
  const d = ((a - b + 540) % 360) - 180;
  return Math.abs(d);
}

// ─────────────────────────────────────────────────────────────────────────
// Golden cases — every observer sits comfortably above the horizon so the
// small differences between "normal" and Bennett refraction stay < 0.25°.
// ─────────────────────────────────────────────────────────────────────────

interface GoldenCase {
  name: string;
  raJ2000Hours: number;
  decJ2000Deg: number;
  observer: AstroObserver;
  utc: string;
}

const TOLERANCE_DEG = 0.25;

// SIMBAD J2000 coordinates.
const cases: GoldenCase[] = [
  {
    name: "Vega from Greenwich, 2026-08-13 22:00 UT",
    raJ2000Hours: 18.615639,
    decJ2000Deg: 38.783690,
    observer: { latitude: 51.4779, longitude: -0.0015, elevationMeters: 0 },
    utc: "2026-08-13T22:00:00Z",
  },
  {
    name: "M57 (Ring Nebula) from Denver, 2026-08-13 06:00 UT",
    raJ2000Hours: 18.8935,
    decJ2000Deg: 33.0292,
    observer: { latitude: 39.7392, longitude: -104.9903, elevationMeters: 1609 },
    utc: "2026-08-13T06:00:00Z",
  },
  {
    name: "Albireo from Ho Chi Minh City, 2026-08-13 14:00 UT",
    raJ2000Hours: 19.5122,
    decJ2000Deg: 27.9597,
    observer: { latitude: 10.7626, longitude: 106.6602, elevationMeters: 0 },
    utc: "2026-08-13T14:00:00Z",
  },
];

describe("golden Alt/Az via independent Meeus reference", () => {
  it.each(cases)(
    "$name — app matches independent Meeus pipeline within 0.25°",
    ({ raJ2000Hours, decJ2000Deg, observer, utc }) => {
      const date = new Date(utc);

      const app = getTargetHorizontalPosition({
        target: {
          kind: "j2000",
          ra: { raHours: raJ2000Hours, decDeg: decJ2000Deg },
        },
        observer,
        date,
      });

      const reference = referenceAltAzApparent(
        raJ2000Hours * 15,
        decJ2000Deg,
        observer.latitude,
        observer.longitude,
        date,
      );

      // Sanity — reference must place the target above the horizon; a
      // sub-horizon comparison would be dominated by refraction/aberration
      // differences.
      expect(reference.altDeg).toBeGreaterThan(10);

      const altError = Math.abs(app.altitudeDeg - reference.altDeg);
      const azError = shortestAngleDeg(app.azimuthDeg, reference.azDeg);

      expect(altError).toBeLessThanOrEqual(TOLERANCE_DEG);
      expect(azError).toBeLessThanOrEqual(TOLERANCE_DEG);
    },
  );
});
