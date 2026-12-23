import { describe, expect, it } from "vitest";
import { getTargetHorizontalPosition } from "./pointing.js";
import type { AstroObserver } from "./types.js";

/**
 * Sky-Finder-readiness: obtaining a target's current Alt/Az must NOT
 * require the observability engine, weather, equipment, or Best Tonight.
 * A fast pointing loop calls `getTargetHorizontalPosition()` on
 * every phone-orientation tick — if it accidentally drags in scoring code
 * we'll see 60Hz recomputation of Best Tonight, which is unacceptable.
 *
 * This test statically imports only the pointing module + astronomy types
 * and verifies concrete results — no observability layer required.
 */

const observer: AstroObserver = { latitude: 39.7392, longitude: -104.9903, elevationMeters: 1609 };
const date = new Date("2026-08-13T04:00:00Z");

describe("getTargetHorizontalPosition — no observability required", () => {
  it("returns a valid alt/az for a solar-system body (Saturn)", () => {
    const pos = getTargetHorizontalPosition({
      target: { kind: "solar-system", id: "saturn" },
      observer,
      date,
    });
    expect(pos.altitudeDeg).toBeGreaterThan(-90);
    expect(pos.altitudeDeg).toBeLessThanOrEqual(90);
    expect(pos.azimuthDeg).toBeGreaterThanOrEqual(0);
    expect(pos.azimuthDeg).toBeLessThan(360);
  });

  it("returns a valid alt/az for a J2000 catalog RA/Dec (Vega)", () => {
    const pos = getTargetHorizontalPosition({
      target: { kind: "j2000", ra: { raHours: 18.61564, decDeg: 38.78369 } },
      observer,
      date,
    });
    expect(pos.altitudeDeg).toBeGreaterThan(0);
    expect(pos.altitudeDeg).toBeLessThan(90);
  });

  it("agrees with equatorialJ2000ToHorizontal directly (no hidden extra transformation)", async () => {
    const { equatorialJ2000ToHorizontal } = await import("./coordinates.js");
    const ra = { raHours: 6.752481, decDeg: -16.716116 };
    const direct = equatorialJ2000ToHorizontal({ target: ra, observer, date });
    const viaPointing = getTargetHorizontalPosition({
      target: { kind: "j2000", ra },
      observer,
      date,
    });
    expect(viaPointing.altitudeDeg).toBeCloseTo(direct.altitudeDeg, 6);
    expect(viaPointing.azimuthDeg).toBeCloseTo(direct.azimuthDeg, 6);
  });
});
