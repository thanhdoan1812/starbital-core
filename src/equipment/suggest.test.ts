import { describe, expect, it } from "vitest";
import { suggestEyepiece } from "./suggest.js";
import type { Barlow, Eyepiece, Telescope } from "./types.js";

const nex127: Telescope = {
  id: "celestron-nexstar-127slt",
  manufacturer: "Celestron",
  model: "NexStar 127SLT",
  opticalDesign: "maksutov-cassegrain",
  apertureMm: 127,
  focalLengthMm: 1500,
};

const ep25: Eyepiece = { id: "ep-25", model: "25mm", focalLengthMm: 25 };
const ep9: Eyepiece = { id: "ep-9", model: "9mm", focalLengthMm: 9 };
const ep6: Eyepiece = { id: "ep-6", model: "6mm", focalLengthMm: 6 };
const barlow2x: Barlow = { id: "b-2", name: "2x", magnificationFactor: 2 };

describe("suggestEyepiece", () => {
  it("returns null when the user owns no eyepieces", () => {
    expect(
      suggestEyepiece({
        telescope: nex127,
        eyepieces: [],
        targetMagnificationBand: { min: 100, max: 200 },
      }),
    ).toBeNull();
  });

  it("picks the 9mm at 167× for Saturn's 120–200 band", () => {
    const s = suggestEyepiece({
      telescope: nex127,
      eyepieces: [ep25, ep9],
      targetMagnificationBand: { min: 120, max: 200 },
    });
    expect(s?.eyepiece.id).toBe("ep-9");
    expect(s?.barlow).toBeNull();
    expect(s?.magnification).toBeCloseTo(166.67, 1);
  });

  it("prefers 6mm over 9mm + 2x for a 200× target because 6mm lands closer to band centre", () => {
    const s = suggestEyepiece({
      telescope: nex127,
      eyepieces: [ep6, ep9],
      barlows: [barlow2x],
      targetMagnificationBand: { min: 200, max: 300 },
    });
    // 6mm gives 250x (band centre); 9mm + 2x gives 333x (above band and past cap).
    expect(s?.eyepiece.id).toBe("ep-6");
    expect(s?.barlow).toBeNull();
    expect(s?.magnification).toBeCloseTo(250, 0);
  });

  it("still returns *something* when every option lands outside the band", () => {
    const s = suggestEyepiece({
      telescope: nex127,
      eyepieces: [ep25], // 60x only
      targetMagnificationBand: { min: 200, max: 300 },
    });
    expect(s).not.toBeNull();
    expect(s?.eyepiece.id).toBe("ep-25");
    expect(s?.reason).toMatch(/below the ideal range/i);
  });
});
