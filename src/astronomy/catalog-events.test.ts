import { describe, expect, it } from "vitest";
import { getCatalogTargetEvents } from "./catalog-events.js";
import type { AstroObserver } from "./types.js";

const london: AstroObserver = { latitude: 51.4779, longitude: -0.0015, elevationMeters: 0 };
const equator: AstroObserver = { latitude: 0, longitude: 0 };
const svalbard: AstroObserver = { latitude: 78, longitude: 15, elevationMeters: 0 };

// Vega (α Lyrae) — RA 18h 36m ≈ 18.62h, Dec +38.78° — never sets from Svalbard, always rises from London.
const vega = { raHours: 18.6156, decDeg: 38.7837 };
// Sirius — RA 6h 45m, Dec -16.72° — rises and sets from London.
const sirius = { raHours: 6.7525, decDeg: -16.7161 };

describe("getCatalogTargetEvents", () => {
  it("finds rise < transit < set for Sirius from London in winter", () => {
    // 2024-01-15 12:00 UTC — mid-day, Sirius will rise later in the evening.
    const events = getCatalogTargetEvents({
      target: sirius,
      observer: london,
      startDate: new Date("2024-01-15T12:00:00Z"),
    });
    expect(events.rise).toBeDefined();
    expect(events.transit).toBeDefined();
    expect(events.set).toBeDefined();
    expect(events.rise!.getTime()).toBeLessThan(events.transit!.getTime());
    expect(events.transit!.getTime()).toBeLessThan(events.set!.getTime());
  });

  it("still finds a transit for a circumpolar star (no rise/set)", () => {
    const events = getCatalogTargetEvents({
      target: vega,
      observer: svalbard,
      startDate: new Date("2024-06-21T12:00:00Z"),
    });
    expect(events.transit).toBeDefined();
    expect(events.transitAltitudeDeg).toBeGreaterThan(30);
    // At Svalbard in summer, Vega is circumpolar → no rise/set within the
    // search window.
    expect(events.rise).toBeUndefined();
    expect(events.set).toBeUndefined();
  });

  it("returns undefined events for a target that never rises for this observer", () => {
    // Far-southern declination viewed from Svalbard.
    const events = getCatalogTargetEvents({
      target: { raHours: 6.75, decDeg: -70 },
      observer: svalbard,
      startDate: new Date("2024-06-21T12:00:00Z"),
    });
    expect(events.rise).toBeUndefined();
    expect(events.set).toBeUndefined();
  });

  it("computes reasonable transit altitude at the equator for Vega", () => {
    const events = getCatalogTargetEvents({
      target: vega,
      observer: equator,
      startDate: new Date("2024-06-21T00:00:00Z"),
    });
    // Transit altitude for Vega at the equator ≈ 90 - |Dec| ≈ 51°.
    expect(events.transitAltitudeDeg).toBeGreaterThan(45);
    expect(events.transitAltitudeDeg).toBeLessThan(55);
  });
});
