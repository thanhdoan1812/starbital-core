import { describe, expect, it } from "vitest";
import { getObjectHorizontalPosition } from "./coordinates.js";
import type { AstroObserver } from "./types.js";

// Greenwich observatory at Sun-transit on the equinox: the Sun should be
// almost due south and at an altitude close to (90° - latitude).
const greenwich: AstroObserver = { latitude: 51.4779, longitude: -0.0015 };
const equinoxNoon = new Date(Date.UTC(2024, 2, 20, 12, 6, 0)); // 2024-03-20 12:06 UTC (near solar transit)

describe("getObjectHorizontalPosition", () => {
  it("puts the Sun near the meridian at Greenwich equinox noon", () => {
    const p = getObjectHorizontalPosition({ object: "sun", observer: greenwich, date: equinoxNoon });
    // Azimuth ~180° (south), altitude ~ (90 - 51.48) = 38.5°
    expect(p.azimuthDeg).toBeGreaterThan(175);
    expect(p.azimuthDeg).toBeLessThan(185);
    expect(p.altitudeDeg).toBeGreaterThan(36);
    expect(p.altitudeDeg).toBeLessThan(41);
  });

  it("is deterministic for a fixed observer + date", () => {
    const a = getObjectHorizontalPosition({ object: "jupiter", observer: greenwich, date: equinoxNoon });
    const b = getObjectHorizontalPosition({ object: "jupiter", observer: greenwich, date: equinoxNoon });
    expect(a).toEqual(b);
  });

  it("returns altitudes inside [-90, 90] for all supported bodies", () => {
    const bodies = ["moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune"] as const;
    for (const object of bodies) {
      const p = getObjectHorizontalPosition({ object, observer: greenwich, date: equinoxNoon });
      expect(p.altitudeDeg).toBeGreaterThanOrEqual(-90);
      expect(p.altitudeDeg).toBeLessThanOrEqual(90);
      expect(p.azimuthDeg).toBeGreaterThanOrEqual(0);
      expect(p.azimuthDeg).toBeLessThan(360);
    }
  });
});
