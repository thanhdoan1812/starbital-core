import {
  ASTRONOMICAL_TWILIGHT_ALT_DEG,
  CIVIL_TWILIGHT_ALT_DEG,
  NAUTICAL_TWILIGHT_ALT_DEG,
  NEAR_HORIZON_ALTITUDE_DEG,
  PRACTICAL_HORIZON_ALTITUDE_DEG,
} from "./constants.js";
import type { HorizonVisibility, SkyLightState } from "./types.js";

/**
 * Classify a body's altitude into a coarse horizon state.
 *
 * NOTE: "above-horizon" means *geometrically comfortable to point at*, not
 * "good to observe" — real observability (light pollution, weather, Moon
 * interference, seeing) requires separate modeling.
 */
export function altitudeToVisibility(altitudeDeg: number): HorizonVisibility {
  if (altitudeDeg >= PRACTICAL_HORIZON_ALTITUDE_DEG) return "above-horizon";
  if (altitudeDeg >= NEAR_HORIZON_ALTITUDE_DEG) return "near-horizon";
  return "below-horizon";
}

/**
 * Classify the sky brightness at the observer from the Sun's altitude.
 * A Sun altitude below -18° means the sky is astronomically dark.
 */
export function skyLightFromSunAltitude(sunAltitudeDeg: number): SkyLightState {
  if (sunAltitudeDeg >= 0) return "daylight";
  if (sunAltitudeDeg >= CIVIL_TWILIGHT_ALT_DEG) return "civil-twilight";
  if (sunAltitudeDeg >= NAUTICAL_TWILIGHT_ALT_DEG) return "nautical-twilight";
  if (sunAltitudeDeg >= ASTRONOMICAL_TWILIGHT_ALT_DEG) return "astronomical-twilight";
  return "night";
}
