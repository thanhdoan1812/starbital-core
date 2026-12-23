import { describe, expect, it } from "vitest";
import { formatCoordinatesShort, formatLocalDateTime, formatLocalTime } from "./time.js";

describe("formatLocalTime", () => {
  it("formats in the requested timezone, not the runner's", () => {
    // 2024-06-21T22:30:00Z is 05:30 the next morning in Ho Chi Minh City.
    const date = new Date("2024-06-21T22:30:00Z");
    expect(formatLocalTime(date, "Asia/Ho_Chi_Minh")).toBe("05:30");
    expect(formatLocalTime(date, "UTC")).toBe("22:30");
  });

  it("handles times crossing midnight correctly", () => {
    // 23:55 UTC on 2024-06-21 is 06:55 on 2024-06-22 in Ho Chi Minh City.
    const date = new Date("2024-06-21T23:55:00Z");
    expect(formatLocalTime(date, "Asia/Ho_Chi_Minh")).toBe("06:55");
    const rolled = formatLocalDateTime(date, "Asia/Ho_Chi_Minh");
    expect(rolled).toMatch(/Sat[,\s]+22 Jun[,\s]+06:55/);
  });
});

describe("formatCoordinatesShort", () => {
  it("keeps two decimals to avoid pretend-precision", () => {
    expect(formatCoordinatesShort(10.95032819482, 106.8500001)).toBe("10.95°, 106.85°");
  });
});
