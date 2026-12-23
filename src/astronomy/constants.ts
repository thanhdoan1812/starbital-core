/**
 * Named thresholds used by the astronomy domain layer.
 * Kept in one place so we can tune the whole application from a single file.
 */

/** Altitude above which we consider an object comfortably observable (main list). */
export const PRACTICAL_HORIZON_ALTITUDE_DEG = 10;

/** Altitude below which an object is treated as "near the horizon" (secondary list). */
export const NEAR_HORIZON_ALTITUDE_DEG = 0;

/** Sun-altitude thresholds for the twilight bands. */
export const CIVIL_TWILIGHT_ALT_DEG = -6;
export const NAUTICAL_TWILIGHT_ALT_DEG = -12;
export const ASTRONOMICAL_TWILIGHT_ALT_DEG = -18;

/**
 * Longest window we ask the underlying library to search when hunting for
 * the next rise / transit / set. 1.5 days lets us find *tonight's* event
 * even when the calling clock is mid-afternoon UTC while still covering
 * circumpolar-adjacent cases within a single sidereal day.
 */
export const EVENT_SEARCH_WINDOW_DAYS = 1.5;

/** How often the Tonight snapshot refreshes on-screen. */
export const SNAPSHOT_REFRESH_INTERVAL_MS = 60_000;
