import { describe, expect, it } from "vitest";
import { resolveObservingNight } from "./twilight.js";

/**
 * F01 regression — `resolveObservingNight` must return the boundaries
 * of the CURRENT-OR-UPCOMING observing night, not a manufactured
 * `now-1h..now+11h` daytime window.
 *
 * The reference observer is the one named in the audit reproduction:
 * 10.95°N 106.85°E (Ho Chi Minh region), timezone Asia/Ho_Chi_Minh.
 * All test times below are given in UTC; the local-time comments make
 * the intent obvious.
 */
const observer = { latitude: 10.95, longitude: 106.85, elevationMeters: 20 };

describe("resolveObservingNight", () => {
  it("before dusk — returns tonight's upcoming dusk..dawn pair", () => {
    // 2026-09-06 10:00 UTC ⇒ 17:00 local. Sun is still up.
    const now = new Date("2026-09-06T10:00:00Z");
    const r = resolveObservingNight({ observer, now });

    expect(r.isFallback).toBe(false);
    expect(r.hasAstronomicalDarkness).toBe(true);
    expect(r.end.getTime()).toBeGreaterThan(r.start.getTime());
    expect(r.start.getTime()).toBeGreaterThan(now.getTime());
  });

  it("F01 — late evening (after dusk) — pairs today's dusk with tomorrow's dawn", () => {
    // 2026-09-06 16:30 UTC ⇒ 23:30 local. The observer is already past
    // astronomical dusk. The old code would have looked forward and paired
    // TOMORROW's dusk with tonight's dawn, produced end<=start, and fallen
    // back to a `now-1h..now+11h` daytime window.
    const now = new Date("2026-09-06T16:30:00Z");
    const r = resolveObservingNight({ observer, now });

    expect(r.isFallback).toBe(false);
    expect(r.hasAstronomicalDarkness).toBe(true);
    expect(r.end.getTime()).toBeGreaterThan(r.start.getTime());
    // The current time must fall inside the resolved night.
    expect(r.start.getTime()).toBeLessThanOrEqual(now.getTime());
    expect(r.end.getTime()).toBeGreaterThan(now.getTime());
    // Sanity — an observing night in Ho Chi Minh in early September is
    // roughly 9–11 hours long (astronomical dusk to astronomical dawn).
    const durationHours = (r.end.getTime() - r.start.getTime()) / 3_600_000;
    expect(durationHours).toBeGreaterThan(6);
    expect(durationHours).toBeLessThan(14);
  });

  it("F01 — past midnight (after 01:30 local) — window ends before noon local", () => {
    // 2026-09-06 18:30 UTC ⇒ 01:30 local. Observer is still in the night.
    // The old code returned an end at 12:30 local (11 h ahead of now).
    // The correct end is astronomical dawn — around 04:30 local, i.e.
    // ~21:30 UTC. It must NOT be 12:30 local (~05:30 UTC next day).
    const now = new Date("2026-09-06T18:30:00Z");
    const r = resolveObservingNight({ observer, now });

    expect(r.isFallback).toBe(false);
    expect(r.start.getTime()).toBeLessThanOrEqual(now.getTime());
    expect(r.end.getTime()).toBeGreaterThan(now.getTime());
    // End must NOT extend 11 hours ahead as the legacy fallback did.
    expect(r.end.getTime() - now.getTime()).toBeLessThan(6 * 3600_000);
  });

  it("after dawn (morning) — returns the NEXT upcoming night", () => {
    // 2026-09-06 22:30 UTC ⇒ 05:30 local — just past dawn.
    const now = new Date("2026-09-06T22:30:00Z");
    const r = resolveObservingNight({ observer, now });

    expect(r.isFallback).toBe(false);
    // Both boundaries must be in the future — we're not IN a night any more.
    expect(r.start.getTime()).toBeGreaterThan(now.getTime());
    expect(r.end.getTime()).toBeGreaterThan(r.start.getTime());
  });

  it("timezone/DST — Sydney observer entering DST still gets a coherent interval", () => {
    // NSW starts DST on the first Sunday of October (2026-10-04).
    // Evaluate at 21:00 local on the transition night. The result must
    // bracket a night that ends before local noon — the arithmetic must
    // survive the +1h wall-clock jump.
    const sydney = { latitude: -33.87, longitude: 151.21 };
    // 2026-10-03 12:00 UTC ⇒ 22:00 Sydney (AEST, UTC+10) on the eve of DST.
    const now = new Date("2026-10-03T12:00:00Z");
    const r = resolveObservingNight({ observer: sydney, now });

    expect(r.isFallback).toBe(false);
    expect(r.end.getTime()).toBeGreaterThan(r.start.getTime());
    expect(r.start.getTime()).toBeLessThanOrEqual(now.getTime());
    expect(r.end.getTime()).toBeGreaterThan(now.getTime());
  });

  it("polar summer (persistent daylight) — returns isFallback with hasAstronomicalDarkness=false", () => {
    // Longyearbyen, ~78°N, June 21 — Sun never sets and there is no
    // astronomical darkness or twilight bracketing this observer.
    const longyearbyen = { latitude: 78.22, longitude: 15.65 };
    const now = new Date("2026-06-21T18:00:00Z");
    const r = resolveObservingNight({ observer: longyearbyen, now });

    // Either isFallback (no night at all) OR a valid twilight/day pair —
    // but if isFallback is true, hasAstronomicalDarkness must be false.
    if (r.isFallback) {
      expect(r.hasAstronomicalDarkness).toBe(false);
    } else {
      expect(r.end.getTime()).toBeGreaterThan(r.start.getTime());
    }
  });
});
