import { Body, Illumination, MoonPhase } from "astronomy-engine";
import type { MoonPhaseKey, MoonSnapshot } from "./types.js";

const PHASE_LABELS: Record<MoonPhaseKey, string> = {
  new: "New Moon",
  "waxing-crescent": "Waxing Crescent",
  "first-quarter": "First Quarter",
  "waxing-gibbous": "Waxing Gibbous",
  full: "Full Moon",
  "waning-gibbous": "Waning Gibbous",
  "last-quarter": "Last Quarter",
  "waning-crescent": "Waning Crescent",
};

function phaseKeyFromAngle(deg: number): MoonPhaseKey {
  const a = ((deg % 360) + 360) % 360;
  if (a < 22.5 || a >= 337.5) return "new";
  if (a < 67.5) return "waxing-crescent";
  if (a < 112.5) return "first-quarter";
  if (a < 157.5) return "waxing-gibbous";
  if (a < 202.5) return "full";
  if (a < 247.5) return "waning-gibbous";
  if (a < 292.5) return "last-quarter";
  return "waning-crescent";
}

export function getMoonSnapshot(date: Date = new Date()): MoonSnapshot {
  const illum = Illumination(Body.Moon, date);
  const phaseAngleDeg = MoonPhase(date);
  return {
    illuminatedFraction: illum.phase_fraction,
    phaseAngleDeg,
    phaseKey: phaseKeyFromAngle(phaseAngleDeg),
  };
}

export function moonPhaseLabel(key: MoonPhaseKey): string {
  return PHASE_LABELS[key];
}
