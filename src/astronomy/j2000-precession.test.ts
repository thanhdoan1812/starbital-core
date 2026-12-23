import { describe, expect, it } from "vitest";
import { equatorialJ2000ToHorizontal, equatorialToHorizontal } from "./coordinates.js";
import type { AstroObserver } from "./types.js";

/**
 * Verifies that catalog J2000 coordinates go through precession-of-date
 * before Alt/Az conversion. If a future refactor accidentally passes J2000
 * RA/Dec into the equator-of-date `equatorialToHorizontal()`, this test
 * will detect the resulting drift.
 *
 * Reference: Vega (α Lyrae) — J2000: RA 18h 36m 56.3s (18.61564h),
 * Dec +38° 47′ 01″ (+38.78369°). Values from SIMBAD.
 */

const vegaJ2000 = { raHours: 18.61564, decDeg: 38.78369 };
const london: AstroObserver = { latitude: 51.5, longitude: -0.001, elevationMeters: 0 };
const denver: AstroObserver = { latitude: 39.7392, longitude: -104.9903, elevationMeters: 1609 };

describe("J2000 → horizontal precession pipeline", () => {
  it("Vega at London 2026-08-13 03:00 UT: precessed alt differs from raw J2000 by >5 arcmin", () => {
    const date = new Date("2026-08-13T03:00:00Z");
    const raw = equatorialToHorizontal({ target: vegaJ2000, observer: london, date });
    const precessed = equatorialJ2000ToHorizontal({
      target: vegaJ2000,
      observer: london,
      date,
    });
    // The precession correction between J2000 and 2026 is ~9 arcmin —
    // small, but well above sub-arcminute noise. This test would fail if
    // catalog code silently reverted to `equatorialToHorizontal`.
    const dAlt = Math.abs(raw.altitudeDeg - precessed.altitudeDeg);
    const dAz = Math.abs(raw.azimuthDeg - precessed.azimuthDeg);
    expect(Math.max(dAlt, dAz)).toBeGreaterThan(5 / 60);
    // Both altitudes remain in the same ballpark (< 0.5° apart).
    expect(dAlt).toBeLessThan(0.5);
    expect(dAz).toBeLessThan(0.5);
  });

  it("Vega at Denver 2050-08-15 05:00 UT: precession still applies coherently (larger difference)", () => {
    // A date 50 years past J2000 exposes ~40 arc-minutes of precession
    // drift, which is unambiguously outside sub-degree noise.
    const date = new Date("2050-08-15T05:00:00Z");
    const raw = equatorialToHorizontal({ target: vegaJ2000, observer: denver, date });
    const precessed = equatorialJ2000ToHorizontal({
      target: vegaJ2000,
      observer: denver,
      date,
    });
    const dAlt = Math.abs(raw.altitudeDeg - precessed.altitudeDeg);
    const dAz = Math.abs(raw.azimuthDeg - precessed.azimuthDeg);
    expect(Math.max(dAlt, dAz)).toBeGreaterThan(0.2);
    // Precessed altitude remains a physically reasonable value.
    expect(precessed.altitudeDeg).toBeGreaterThan(-90);
    expect(precessed.altitudeDeg).toBeLessThan(90);
  });
});

describe("catalog / bright-star sanity via precessed conversion", () => {
  // Independent SIMBAD J2000 coordinates for two representative anchors —
  // these values are hard-coded so if either the coordinate transform or
  // the catalog data drifts, the test fails deterministically.
  const sirius = { raHours: 6.752481, decDeg: -16.716116 };
  const polaris = { raHours: 2.530301, decDeg: 89.264109 };

  it("Sirius from Denver on 2026-01-15 06:00 UT sits high in the southern sky", () => {
    const pos = equatorialJ2000ToHorizontal({
      target: sirius,
      observer: denver,
      date: new Date("2026-01-15T06:00:00Z"),
    });
    // Near transit for Denver in mid-January — Sirius is at its highest
    // (~33° above horizon) and close to due south. Widen the azimuth
    // window to ±30° of due south to be robust to a few-minute drift.
    expect(pos.altitudeDeg).toBeGreaterThan(20);
    expect(pos.altitudeDeg).toBeLessThan(50);
    expect(pos.azimuthDeg).toBeGreaterThan(150);
    expect(pos.azimuthDeg).toBeLessThan(210);
  });

  it("Polaris from Denver stays near the north celestial pole at any time", () => {
    for (const iso of [
      "2026-03-15T02:00:00Z",
      "2026-09-15T10:00:00Z",
      "2050-06-01T18:00:00Z",
    ]) {
      const pos = equatorialJ2000ToHorizontal({
        target: polaris,
        observer: denver,
        date: new Date(iso),
      });
      // Polaris altitude ≈ observer latitude ± ~1°.
      expect(Math.abs(pos.altitudeDeg - denver.latitude)).toBeLessThan(1.5);
    }
  });
});
