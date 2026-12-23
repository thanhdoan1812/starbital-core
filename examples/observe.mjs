import assert from "node:assert/strict";
import { getMoonSnapshot, getObjectHorizontalPosition } from "starbital-core";
import { azimuthToCompass, formatLocalTime, resolveObservingNight } from "starbital-core/astronomy";
import { magnification, exitPupilMm } from "starbital-core/equipment";
import { observerLocationSchema } from "starbital-core/schemas";

const observer = observerLocationSchema.parse({
  latitude: 10.7769, longitude: 106.7009, timezone: "Asia/Ho_Chi_Minh",
});
const date = new Date("2026-12-23T20:00:00+07:00");
const moon = getObjectHorizontalPosition({ object: "moon", observer, date });
const night = resolveObservingNight({ observer, now: date });
const local = (d) => formatLocalTime(d, observer.timezone, "vi");
const scope = { apertureMm: 127, focalLengthMm: 1500 };
const power = magnification(scope, { focalLengthMm: 25 });

assert.equal(power, 60);
assert.ok(night.start < night.end);
assert.ok(moon.altitudeDeg >= -90 && moon.altitudeDeg <= 90);
assert.ok(moon.azimuthDeg >= 0 && moon.azimuthDeg < 360);

console.log("Ho Chi Minh City · 23 Dec 2026 ·", local(date));
console.log("Moon:", moon.altitudeDeg.toFixed(1) + "° altitude,",
  moon.azimuthDeg.toFixed(1) + "°", azimuthToCompass(moon.azimuthDeg).point,
  getMoonSnapshot(date).phaseKey);
console.log("Night:", local(night.start), "–", local(night.end), night.boundarySource);
console.log("Telescope:", power + "×,", exitPupilMm(scope, power).toFixed(2), "mm exit pupil");
