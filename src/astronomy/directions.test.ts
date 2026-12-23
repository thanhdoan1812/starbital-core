import { describe, expect, it } from "vitest";
import { azimuthToCompass } from "./directions.js";

describe("azimuthToCompass", () => {
  const cardinals: [number, string][] = [
    [0, "N"],
    [45, "NE"],
    [90, "E"],
    [135, "SE"],
    [180, "S"],
    [225, "SW"],
    [270, "W"],
    [315, "NW"],
    [359, "N"],
    [360, "N"],
  ];

  it.each(cardinals)("maps %d° to %s", (deg, point) => {
    expect(azimuthToCompass(deg).point).toBe(point);
  });

  it("normalises negative azimuths", () => {
    expect(azimuthToCompass(-90).point).toBe("W");
    expect(azimuthToCompass(-45).point).toBe("NW");
  });

  it("handles boundary between sectors — 11.25° rounds up to NNE", () => {
    // 11.25 is the exact boundary between N and NNE; we push the boundary
    // into the higher sector (NNE) for stable behaviour.
    expect(azimuthToCompass(11.25).point).toBe("NNE");
    expect(azimuthToCompass(11.24).point).toBe("N");
  });

  it("returns a long label suitable for beginners", () => {
    expect(azimuthToCompass(135).longLabel).toBe("South-East");
    expect(azimuthToCompass(0).longLabel).toBe("North");
  });
});
