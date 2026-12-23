import { describe, expect, it } from "vitest";
import {
  cameraFieldOfViewDeg,
  exitPupilMm,
  focalRatio,
  magnification,
  maxUsefulMagnification,
  minUsefulMagnification,
  summarizeCombination,
  trueFieldOfViewDeg,
  withDerivedFocalRatio,
} from "./calculations.js";
import type { Barlow, Camera, Eyepiece, Telescope } from "./types.js";

const nex127: Telescope = {
  id: "celestron-nexstar-127slt",
  manufacturer: "Celestron",
  model: "NexStar 127SLT",
  opticalDesign: "maksutov-cassegrain",
  apertureMm: 127,
  focalLengthMm: 1500,
  mountType: "alt-az",
  goto: true,
  tracking: true,
};

const ep25: Eyepiece = {
  id: "generic-25mm",
  model: "25mm Plossl",
  focalLengthMm: 25,
  apparentFovDeg: 52,
};

const ep9: Eyepiece = {
  id: "generic-9mm",
  model: "9mm",
  focalLengthMm: 9,
  apparentFovDeg: 50,
};

const barlow2x: Barlow = {
  id: "barlow-2x",
  name: "2x Barlow",
  magnificationFactor: 2,
};

describe("focalRatio", () => {
  it("computes f-number from focal length / aperture", () => {
    expect(focalRatio(nex127)).toBeCloseTo(11.811, 3);
  });
});

describe("magnification", () => {
  it("1500mm + 25mm = 60x", () => {
    expect(magnification(nex127, ep25)).toBe(60);
  });

  it("1500mm + 9mm ≈ 166.667x", () => {
    expect(magnification(nex127, ep9)).toBeCloseTo(166.667, 3);
  });

  it("1500mm + 25mm + 2x Barlow = 120x", () => {
    expect(magnification(nex127, ep25, barlow2x)).toBe(120);
  });

  it("ignores null / undefined barlow", () => {
    expect(magnification(nex127, ep25, null)).toBe(60);
    expect(magnification(nex127, ep25, undefined)).toBe(60);
  });
});

describe("exitPupilMm", () => {
  it("127mm aperture at 60x ≈ 2.117mm", () => {
    expect(exitPupilMm(nex127, 60)).toBeCloseTo(2.117, 3);
  });

  it("127mm aperture at 120x ≈ 1.058mm", () => {
    expect(exitPupilMm(nex127, 120)).toBeCloseTo(1.058, 3);
  });
});

describe("trueFieldOfViewDeg", () => {
  it("returns apparentFov / magnification when data is present", () => {
    expect(trueFieldOfViewDeg(ep25, 60)).toBeCloseTo(52 / 60, 6);
  });

  it("returns undefined when apparentFov is missing", () => {
    expect(trueFieldOfViewDeg({ apparentFovDeg: undefined }, 60)).toBeUndefined();
  });

  it("returns undefined at non-positive magnification", () => {
    expect(trueFieldOfViewDeg(ep25, 0)).toBeUndefined();
  });
});

describe("useful magnification range", () => {
  it("max ≈ 2 * aperture", () => {
    expect(maxUsefulMagnification(nex127)).toBe(254);
  });

  it("min ≈ aperture / 7", () => {
    expect(minUsefulMagnification(nex127)).toBeCloseTo(18.14, 2);
  });
});

describe("cameraFieldOfViewDeg", () => {
  it("computes horizontal and vertical FOV from sensor size", () => {
    const camera: Camera = {
      id: "cam-1",
      model: "APS-C generic",
      type: "mirrorless",
      sensorWidthMm: 23.5,
      sensorHeightMm: 15.6,
    };
    const fov = cameraFieldOfViewDeg(nex127, camera);
    expect(fov.horizontalDeg).toBeCloseTo(0.898, 2);
    expect(fov.verticalDeg).toBeCloseTo(0.596, 2);
  });

  it("returns undefined for missing sensor dimensions", () => {
    const camera: Camera = { id: "cam-2", model: "unknown", type: "smartphone" };
    const fov = cameraFieldOfViewDeg(nex127, camera);
    expect(fov.horizontalDeg).toBeUndefined();
    expect(fov.verticalDeg).toBeUndefined();
  });
});

describe("summarizeCombination", () => {
  it("bundles values consistently", () => {
    const s = summarizeCombination(nex127, ep25, barlow2x);
    expect(s.magnification).toBe(120);
    expect(s.exitPupilMm).toBeCloseTo(1.058, 3);
    expect(s.trueFovDeg).toBeCloseTo(52 / 120, 6);
    expect(s.withinUsefulRange).toBe(true);
    expect(s.barlowFactor).toBe(2);
  });

  it("flags magnifications outside useful range", () => {
    const tiny: Eyepiece = { id: "e", model: "3mm", focalLengthMm: 3 };
    const s = summarizeCombination(nex127, tiny, barlow2x);
    expect(s.magnification).toBe(1000);
    expect(s.withinUsefulRange).toBe(false);
  });
});

describe("withDerivedFocalRatio", () => {
  it("derives focal ratio when missing", () => {
    const { focalRatio: _fr, ...rest } = nex127;
    void _fr;
    const t = withDerivedFocalRatio(rest);
    expect(t.focalRatio).toBeCloseTo(11.811, 3);
  });

  it("keeps provided focal ratio", () => {
    const t = withDerivedFocalRatio({ ...nex127, focalRatio: 12 });
    expect(t.focalRatio).toBe(12);
  });
});
