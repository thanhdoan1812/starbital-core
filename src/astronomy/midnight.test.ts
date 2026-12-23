import { describe, expect, it } from "vitest";
import { getObjectEvents, getNextVisibilityEvent } from "./rise-set.js";
import { getNightInfo } from "./twilight.js";
import { formatLocalDateTime, formatLocalTime } from "./time.js";
import type { AstroObserver } from "./types.js";

/**
 * Deterministic tests proving the app correctly represents astronomy events
 * that occur *after local midnight*. Observing nights routinely span two
 * calendar dates; nothing in the domain layer may implicitly assume
 * `Tonight = 00:00–23:59`.
 *
 * Observer used throughout: Biên Hòa, Đồng Nai (UTC+7). Local wall-clock
 * dates below are in `Asia/Ho_Chi_Minh`.
 */

const bienHoa: AstroObserver = { latitude: 10.95, longitude: 106.85, elevationMeters: 20 };
const HCM = "Asia/Ho_Chi_Minh";

describe("midnight — Venus rises on the next local date", () => {
  // 2024-10-15T14:00Z = 2024-10-15 21:00 local (evening, Venus is below the
  // horizon). Venus's next rise is at 2024-10-16T01:08Z = 08:08 next local day.
  const startUtc = new Date("2024-10-15T14:00:00Z");

  it("returns a rise Date whose UTC value is later than the start", () => {
    const events = getObjectEvents({ object: "venus", observer: bienHoa, startDate: startUtc });
    expect(events.rise).toBeDefined();
    expect(events.rise!.getTime()).toBeGreaterThan(startUtc.getTime());
  });

  it("the rise falls on the next local calendar day", () => {
    const events = getObjectEvents({ object: "venus", observer: bienHoa, startDate: startUtc });
    const local = new Intl.DateTimeFormat("en-CA", { timeZone: HCM }).format(events.rise!);
    expect(local).toBe("2024-10-16");
    // Sanity-check the time-of-day the user would see for the event.
    expect(formatLocalTime(events.rise!, HCM)).toBe("08:08");
  });

  it("getNextVisibilityEvent picks the rise (Venus is currently below the horizon)", () => {
    const events = getObjectEvents({ object: "venus", observer: bienHoa, startDate: startUtc });
    // At startUtc Venus is well below the horizon (≈-19°).
    const next = getNextVisibilityEvent({ events, currentAltitudeDeg: -18.78 });
    expect(next?.type).toBe("rise");
    expect(next?.date.getTime()).toBe(events.rise!.getTime());
  });
});

describe("midnight — astronomical dusk and dawn on different local dates", () => {
  // 2024-06-21T12:00Z = 19:00 local. Dusk ~19:35 local same day; dawn ~04:13
  // next local day. Verifies the observing night interval crosses midnight.
  const startUtc = new Date("2024-06-21T12:00:00Z");

  it("dusk precedes dawn as absolute Dates", () => {
    const night = getNightInfo({ observer: bienHoa, startDate: startUtc });
    expect(night.astronomicalDusk).toBeDefined();
    expect(night.astronomicalDawn).toBeDefined();
    expect(night.astronomicalDusk!.getTime()).toBeLessThan(night.astronomicalDawn!.getTime());
  });

  it("dusk is on the local calendar date N and dawn is on N+1", () => {
    const night = getNightInfo({ observer: bienHoa, startDate: startUtc });
    const localDate = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: HCM }).format(d);
    expect(localDate(night.astronomicalDusk!)).toBe("2024-06-21");
    expect(localDate(night.astronomicalDawn!)).toBe("2024-06-22");
  });

  it("formats the dawn as a next-day wall-clock reading in the observer timezone", () => {
    const night = getNightInfo({ observer: bienHoa, startDate: startUtc });
    expect(formatLocalDateTime(night.astronomicalDawn!, HCM)).toMatch(
      /Sat[,\s]+22 Jun[,\s]+04:1\d/,
    );
  });
});

describe("midnight — currently visible object sets after local midnight", () => {
  // 2024-10-15T14:00Z = 21:00 local. Saturn is high (~70°). Its next set is
  // 2024-10-15T20:11Z = 2024-10-16 03:11 local — after midnight.
  const startUtc = new Date("2024-10-15T14:00:00Z");

  it("getNextVisibilityEvent picks the post-midnight set", () => {
    const events = getObjectEvents({ object: "saturn", observer: bienHoa, startDate: startUtc });
    const next = getNextVisibilityEvent({ events, currentAltitudeDeg: 70.12 });
    expect(next?.type).toBe("set");
    expect(next?.date).toBeDefined();
    // Set is on the next local calendar day.
    const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: HCM }).format(next!.date);
    expect(localDate).toBe("2024-10-16");
    expect(formatLocalTime(next!.date, HCM)).toBe("03:11");
  });
});
