import { describe, expect, it } from "vitest";
import { getSolarSystemSnapshot, getTargetSnapshot, magnification, formatLocalTime } from "./index.js";
import { observerLocationSchema, customTelescopeInputSchema, eyepieceSchema } from "./equipment/schemas.js";

describe("Public entry points", () => {
  const date = new Date("2026-12-23T13:00:00Z");
  const observer = { latitude: 10.7769, longitude: 106.7009 };
  it("agrees between snapshot and single body for the same instant", () => {
    const sky = getSolarSystemSnapshot({ observer, date });
    expect(sky.planets).toHaveLength(7);
    expect(sky.moon.horizontal).toEqual(getTargetSnapshot({ object: "moon", observer, date }).horizontal);
    expect(sky.moon.moonPhase.illuminatedFraction).toBeGreaterThanOrEqual(0);
    expect(sky.moon.moonPhase.illuminatedFraction).toBeLessThanOrEqual(1);
  });
  it("respects the caller's time zone", () => {
    expect(formatLocalTime(date, "Asia/Ho_Chi_Minh", "vi")).toBe("20:00");
    expect(formatLocalTime(date, "UTC")).toBe("13:00");
  });
  it("rejects invalid coordinates and Bortle classes at the schema boundary", () => {
    for (const patch of [{latitude: 91}, {longitude: -181}, {bortleClass: 10}]) {
      expect(observerLocationSchema.safeParse({ ...observer, ...patch }).success).toBe(false);
    }
  });
  it("coerces text fields before calculating magnification", () => {
    const scope = customTelescopeInputSchema.parse({
      model: "127SLT", opticalDesign: "maksutov-cassegrain", apertureMm: "127", focalLengthMm: "1500",
    });
    const eyepiece = eyepieceSchema.parse({ id: "25", model: "25 mm", focalLengthMm: 25 });
    expect(magnification(scope, eyepiece)).toBe(60);
    expect(eyepieceSchema.safeParse({ ...eyepiece, focalLengthMm: 0 }).success).toBe(false);
  });
});
