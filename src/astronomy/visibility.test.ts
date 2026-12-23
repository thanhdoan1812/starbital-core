import { describe, expect, it } from "vitest";
import { altitudeToVisibility, skyLightFromSunAltitude } from "./visibility.js";

describe("altitudeToVisibility", () => {
  it("classifies practical altitudes", () => {
    expect(altitudeToVisibility(20)).toBe("above-horizon");
    expect(altitudeToVisibility(10)).toBe("above-horizon");
    expect(altitudeToVisibility(9.999)).toBe("near-horizon");
    expect(altitudeToVisibility(5)).toBe("near-horizon");
    expect(altitudeToVisibility(0)).toBe("near-horizon");
    expect(altitudeToVisibility(-0.01)).toBe("below-horizon");
    expect(altitudeToVisibility(-45)).toBe("below-horizon");
  });
});

describe("skyLightFromSunAltitude", () => {
  it("reports daylight when the Sun is above the horizon", () => {
    expect(skyLightFromSunAltitude(30)).toBe("daylight");
    expect(skyLightFromSunAltitude(0)).toBe("daylight");
  });

  it("reports twilight bands as the Sun descends", () => {
    expect(skyLightFromSunAltitude(-3)).toBe("civil-twilight");
    expect(skyLightFromSunAltitude(-6)).toBe("civil-twilight");
    expect(skyLightFromSunAltitude(-9)).toBe("nautical-twilight");
    expect(skyLightFromSunAltitude(-15)).toBe("astronomical-twilight");
  });

  it("reports night once the Sun is below -18°", () => {
    expect(skyLightFromSunAltitude(-18.5)).toBe("night");
    expect(skyLightFromSunAltitude(-90)).toBe("night");
  });
});
