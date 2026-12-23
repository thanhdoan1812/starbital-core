import type { Barlow, Camera, Eyepiece, Telescope } from "./types.js";

/**
 * Pure equipment math. No React, no I/O, no side effects.
 * All formulas operate on millimetres / degrees unless a suffix says otherwise.
 */

export function focalRatio(telescope: Pick<Telescope, "focalLengthMm" | "apertureMm">): number {
  return telescope.focalLengthMm / telescope.apertureMm;
}

export function magnification(
  telescope: Pick<Telescope, "focalLengthMm">,
  eyepiece: Pick<Eyepiece, "focalLengthMm">,
  barlow?: Pick<Barlow, "magnificationFactor"> | null,
): number {
  const base = telescope.focalLengthMm / eyepiece.focalLengthMm;
  return barlow ? base * barlow.magnificationFactor : base;
}

export function exitPupilMm(
  telescope: Pick<Telescope, "apertureMm">,
  mag: number,
): number {
  return telescope.apertureMm / mag;
}

/**
 * Approximate true field of view. Assumes the classic apparent-FOV / magnification
 * heuristic. Real TFOV depends on eyepiece field stop, which is often unpublished.
 */
export function trueFieldOfViewDeg(
  eyepiece: Pick<Eyepiece, "apparentFovDeg">,
  mag: number,
): number | undefined {
  if (!eyepiece.apparentFovDeg || mag <= 0) return undefined;
  return eyepiece.apparentFovDeg / mag;
}

/**
 * Highest useful magnification, ~2x aperture in mm (Dawes-adjacent rule of thumb).
 * Above this, image dims and reveals no more detail.
 */
export function maxUsefulMagnification(telescope: Pick<Telescope, "apertureMm">): number {
  return telescope.apertureMm * 2;
}

/** Minimum useful magnification, keeps exit pupil <= ~7mm (dark-adapted pupil). */
export function minUsefulMagnification(telescope: Pick<Telescope, "apertureMm">): number {
  return telescope.apertureMm / 7;
}

/**
 * Prime-focus camera field of view (rectilinear approximation).
 * horizontal_deg = 2 * atan( sensorWidth / (2 * focalLength) )
 */
export function cameraFieldOfViewDeg(
  telescope: Pick<Telescope, "focalLengthMm">,
  camera: Pick<Camera, "sensorWidthMm" | "sensorHeightMm">,
): { horizontalDeg?: number; verticalDeg?: number } {
  const f = telescope.focalLengthMm;
  const toDeg = (mm: number | undefined) =>
    mm && mm > 0 ? (2 * Math.atan(mm / (2 * f)) * 180) / Math.PI : undefined;
  return {
    horizontalDeg: toDeg(camera.sensorWidthMm),
    verticalDeg: toDeg(camera.sensorHeightMm),
  };
}

export interface EquipmentCombinationSummary {
  magnification: number;
  exitPupilMm: number;
  trueFovDeg?: number;
  withinUsefulRange: boolean;
  /** null when no barlow used */
  barlowFactor: number | null;
}

export function summarizeCombination(
  telescope: Telescope,
  eyepiece: Eyepiece,
  barlow?: Barlow | null,
): EquipmentCombinationSummary {
  const mag = magnification(telescope, eyepiece, barlow);
  return {
    magnification: mag,
    exitPupilMm: exitPupilMm(telescope, mag),
    trueFovDeg: trueFieldOfViewDeg(eyepiece, mag),
    withinUsefulRange:
      mag >= minUsefulMagnification(telescope) && mag <= maxUsefulMagnification(telescope),
    barlowFactor: barlow?.magnificationFactor ?? null,
  };
}

/** Ensure a telescope always has a numeric focal ratio, deriving it when missing. */
export function withDerivedFocalRatio<T extends Telescope>(telescope: T): T & { focalRatio: number } {
  return {
    ...telescope,
    focalRatio: telescope.focalRatio ?? focalRatio(telescope),
  };
}
