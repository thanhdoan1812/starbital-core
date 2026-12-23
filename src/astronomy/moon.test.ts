import { describe, expect, it } from "vitest";
import { getMoonSnapshot, moonPhaseLabel } from "./moon.js";

describe("getMoonSnapshot", () => {
  it("returns near-new around a known new moon (2024-01-11 11:57 UTC)", () => {
    const snap = getMoonSnapshot(new Date(Date.UTC(2024, 0, 11, 11, 57, 0)));
    expect(snap.illuminatedFraction).toBeLessThan(0.02);
    expect(snap.phaseKey).toBe("new");
  });

  it("returns near-full around a known full moon (2024-01-25 17:54 UTC)", () => {
    const snap = getMoonSnapshot(new Date(Date.UTC(2024, 0, 25, 17, 54, 0)));
    expect(snap.illuminatedFraction).toBeGreaterThan(0.98);
    expect(snap.phaseKey).toBe("full");
  });

  it("returns a value in [0, 1] for arbitrary dates", () => {
    const snap = getMoonSnapshot(new Date(Date.UTC(2024, 5, 15, 3, 0, 0)));
    expect(snap.illuminatedFraction).toBeGreaterThanOrEqual(0);
    expect(snap.illuminatedFraction).toBeLessThanOrEqual(1);
  });
});

describe("moonPhaseLabel", () => {
  it("produces human labels", () => {
    expect(moonPhaseLabel("new")).toBe("New Moon");
    expect(moonPhaseLabel("waxing-crescent")).toBe("Waxing Crescent");
    expect(moonPhaseLabel("waning-gibbous")).toBe("Waning Gibbous");
  });
});
