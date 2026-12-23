import type { Barlow, Eyepiece, Telescope } from "./types.js";
import { magnification, maxUsefulMagnification } from "./calculations.js";

/**
 * Stable code + parameters describing why the recommender picked this
 * combination. Presentation localises this via the message catalogue
 * key `objectDetail.suggestedEyepiece.reason.<code>`; the raw English
 * `reason` string is retained for tests / non-UI consumers.
 */
export type EyepieceSuggestionReasonCode =
  | "WITHIN_IDEAL_RANGE"
  | "BELOW_IDEAL_RANGE"
  | "ABOVE_IDEAL_RANGE";

export interface EyepieceSuggestionReason {
  code: EyepieceSuggestionReasonCode;
  bandMin: number;
  bandMax: number;
}

export interface EyepieceSuggestion {
  eyepiece: Eyepiece;
  barlow: Barlow | null;
  magnification: number;
  /** Non-technical reason we ranked this combination first (English). */
  reason: string;
  /** Stable machine code + parameters for localised presentation. */
  reasonCode: EyepieceSuggestionReason;
}

/**
 * Pick the user's best available combination for a given target magnification
 * band. Simple, deterministic, and intentionally conservative:
 *
 *   1. Enumerate every (eyepiece × {none, ...barlows}) combination.
 *   2. Drop anything above ~2× aperture (well past the useful limit).
 *   3. Score by distance to the middle of the target band, with a small
 *      penalty for combinations that fall *outside* the band at all.
 *
 * Aperture-limit clamping is a soft heuristic — atmospheric seeing
 * decides the real ceiling. We surface a reason string so the UI can be
 * honest about that.
 */
export function suggestEyepiece(args: {
  telescope: Telescope;
  eyepieces: Eyepiece[];
  barlows?: Barlow[];
  targetMagnificationBand: { min: number; max: number };
}): EyepieceSuggestion | null {
  const { telescope, eyepieces, targetMagnificationBand } = args;
  if (eyepieces.length === 0) return null;

  const barlows = args.barlows ?? [];
  const target = (targetMagnificationBand.min + targetMagnificationBand.max) / 2;
  const hardCap = maxUsefulMagnification(telescope);

  type Candidate = EyepieceSuggestion & { score: number };
  const candidates: Candidate[] = [];

  const consider = (eyepiece: Eyepiece, barlow: Barlow | null) => {
    const mag = magnification(telescope, eyepiece, barlow);
    if (mag > hardCap * 1.05) return; // beyond even the aperture-based limit
    const outsideBand =
      mag < targetMagnificationBand.min || mag > targetMagnificationBand.max;
    const distance = Math.abs(mag - target);
    // Penalty of one full band-width for combinations outside the band.
    const bandWidth = Math.max(1, targetMagnificationBand.max - targetMagnificationBand.min);
    const score = distance + (outsideBand ? bandWidth : 0);
    candidates.push({
      eyepiece,
      barlow,
      magnification: mag,
      reason: reasonFor(mag, targetMagnificationBand),
      reasonCode: reasonCodeFor(mag, targetMagnificationBand),
      score,
    });
  };

  for (const ep of eyepieces) {
    consider(ep, null);
    for (const b of barlows) consider(ep, b);
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => a.score - b.score);
  const best = candidates[0] as Candidate;
  const { score: _score, ...suggestion } = best;
  void _score;
  return suggestion;
}

function reasonFor(mag: number, band: { min: number; max: number }): string {
  if (mag >= band.min && mag <= band.max) {
    return `In the ${band.min}×–${band.max}× range that typically works well for this target.`;
  }
  if (mag < band.min) {
    return `Below the ideal range for this target — the closest option you own.`;
  }
  return `Above the ideal range — usable, but may show a dim or unsteady image if the air is turbulent.`;
}

function reasonCodeFor(
  mag: number,
  band: { min: number; max: number },
): EyepieceSuggestionReason {
  if (mag >= band.min && mag <= band.max) {
    return { code: "WITHIN_IDEAL_RANGE", bandMin: band.min, bandMax: band.max };
  }
  if (mag < band.min) {
    return { code: "BELOW_IDEAL_RANGE", bandMin: band.min, bandMax: band.max };
  }
  return { code: "ABOVE_IDEAL_RANGE", bandMin: band.min, bandMax: band.max };
}
