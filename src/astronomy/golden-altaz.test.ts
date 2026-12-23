import { describe, expect, it } from "vitest";
import { getObjectHorizontalPosition } from "./coordinates.js";
import type { AstroObserver, SolarSystemObjectId } from "./types.js";

/**
 * Golden Alt/Az regression tests.
 *
 * Purpose: catch silent behavioural changes in our thin wrapper over
 * astronomy-engine — refraction default, RA/DEC→alt/az conversion, azimuth
 * convention (0°N/90°E), observer-elevation handling, and sign errors.
 *
 * The expected values are frozen references produced with the
 * `Astronomy.Equator` + `Astronomy.Horizon(refraction="normal")` pipeline
 * (the same pipeline our wrapper uses). They were generated once and
 * hard-coded here so the tests never depend on the network and cannot drift
 * as the reference implementation is upgraded. If our wrapper regresses
 * (e.g. someone changes refraction, drops elevation, or flips azimuth
 * direction) these tests will fail loudly.
 *
 * Tolerance is 0.15° (~9 arc-minutes), tight enough to detect any of the
 * regressions above while remaining scientifically reasonable for
 * refracted horizontal coordinates.
 */

const TOLERANCE_DEG = 0.15;

interface GoldenCase {
  label: string;
  observer: AstroObserver;
  utc: string;
  object: SolarSystemObjectId;
  expectedAltitudeDeg: number;
  expectedAzimuthDeg: number;
}

const cases: GoldenCase[] = [
  {
    // Northern hemisphere, low altitude — sensitive to refraction and azimuth sign.
    label: "Saturn from Greenwich",
    observer: { latitude: 51.4779, longitude: -0.0015, elevationMeters: 0 },
    utc: "2024-08-15T22:00:00Z",
    object: "saturn",
    expectedAltitudeDeg: 15.3532,
    expectedAzimuthDeg: 122.7844,
  },
  {
    // Low latitude, high altitude — catches gross latitude/longitude sign flips.
    label: "Jupiter from Biên Hòa",
    observer: { latitude: 10.95, longitude: 106.85, elevationMeters: 20 },
    utc: "2024-11-15T20:00:00Z",
    object: "jupiter",
    expectedAltitudeDeg: 64.378,
    expectedAzimuthDeg: 299.3175,
  },
  {
    // Non-zero elevation — catches accidental elevation regressions.
    label: "Moon from Denver",
    observer: { latitude: 39.7392, longitude: -104.9903, elevationMeters: 1609 },
    utc: "2024-01-25T05:00:00Z",
    object: "moon",
    expectedAltitudeDeg: 62.1448,
    expectedAzimuthDeg: 113.3992,
  },
  {
    // Southern hemisphere, sub-horizon — catches azimuth-direction and
    // hemisphere sign bugs; near-horizon so refraction change would be
    // detected.
    label: "Venus from Sydney",
    observer: { latitude: -33.8688, longitude: 151.2093, elevationMeters: 20 },
    utc: "2024-04-15T19:00:00Z",
    object: "venus",
    expectedAltitudeDeg: -3.1759,
    expectedAzimuthDeg: 87.9346,
  },
];

describe("golden Alt/Az references (refraction=normal)", () => {
  it.each(cases)(
    "$label at $utc",
    ({ observer, utc, object, expectedAltitudeDeg, expectedAzimuthDeg }) => {
      const p = getObjectHorizontalPosition({
        object,
        observer,
        date: new Date(utc),
      });
      expect(p.altitudeDeg).toBeGreaterThanOrEqual(expectedAltitudeDeg - TOLERANCE_DEG);
      expect(p.altitudeDeg).toBeLessThanOrEqual(expectedAltitudeDeg + TOLERANCE_DEG);
      expect(p.azimuthDeg).toBeGreaterThanOrEqual(expectedAzimuthDeg - TOLERANCE_DEG);
      expect(p.azimuthDeg).toBeLessThanOrEqual(expectedAzimuthDeg + TOLERANCE_DEG);
    },
  );
});
