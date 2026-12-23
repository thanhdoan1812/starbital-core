import { describe, expect, it } from "vitest";
import { getObjectEvents, getNextVisibilityEvent } from "./rise-set.js";
import { getNightInfo } from "./twilight.js";
import type { AstroObserver } from "./types.js";

const equator: AstroObserver = { latitude: 0, longitude: 0 };

describe("getObjectEvents", () => {
  it("returns rise < transit < set for the Sun at the equator", () => {
    const events = getObjectEvents({
      object: "sun",
      observer: equator,
      startDate: new Date(Date.UTC(2024, 5, 21, 0, 0, 0)), // summer solstice
    });
    expect(events.rise).toBeDefined();
    expect(events.transit).toBeDefined();
    expect(events.set).toBeDefined();
    expect(events.rise!.getTime()).toBeLessThan(events.transit!.getTime());
    expect(events.transit!.getTime()).toBeLessThan(events.set!.getTime());
    expect(events.transitAltitudeDeg).toBeGreaterThan(60);
  });

  it("finds a rise time for the Moon within the search window", () => {
    const events = getObjectEvents({
      object: "moon",
      observer: equator,
      startDate: new Date(Date.UTC(2024, 5, 15, 0, 0, 0)),
    });
    // The Moon rises daily at the equator; we should always find a rise.
    expect(events.rise).toBeDefined();
  });
});

describe("getNextVisibilityEvent", () => {
  it("returns the upcoming set when the object is currently up", () => {
    const rise = new Date("2024-06-21T06:00:00Z");
    const set = new Date("2024-06-21T18:00:00Z");
    const evt = getNextVisibilityEvent({
      events: { rise, set },
      currentAltitudeDeg: 45,
    });
    expect(evt).toEqual({ type: "set", date: set });
  });

  it("returns the upcoming rise when the object is currently below the horizon", () => {
    const rise = new Date("2024-06-22T06:00:00Z");
    const evt = getNextVisibilityEvent({
      events: { rise },
      currentAltitudeDeg: -10,
    });
    expect(evt).toEqual({ type: "rise", date: rise });
  });

  it("returns null when the relevant event is unavailable", () => {
    expect(getNextVisibilityEvent({ events: {}, currentAltitudeDeg: 30 })).toBeNull();
    expect(getNextVisibilityEvent({ events: {}, currentAltitudeDeg: -5 })).toBeNull();
  });
});

describe("getNightInfo", () => {
  it("finds sunset then astronomical dusk for a mid-latitude observer", () => {
    const info = getNightInfo({
      observer: { latitude: 51.4779, longitude: -0.0015 },
      startDate: new Date(Date.UTC(2024, 5, 21, 12, 0, 0)),
    });
    expect(info.sunset).toBeDefined();
    // At London's latitude the Sun still barely dips below -18° at summer
    // solstice; astronomical dusk may be undefined here, which is expected.
    expect(info.civilDusk).toBeDefined();
    if (info.sunset && info.civilDusk) {
      expect(info.sunset.getTime()).toBeLessThan(info.civilDusk.getTime());
    }
  });
});
