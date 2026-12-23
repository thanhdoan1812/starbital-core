/**
 * Astronomy core boundary.
 *
 * Every astronomy calculation lives beneath this folder and hides its
 * dependency on `astronomy-engine` behind our own domain types. Consumers
 * (React components, hooks, other domain code) import from
 * `starbital-core/astronomy` — never `astronomy-engine` directly.
 *
 * Coordinate conventions used throughout:
 *
 *   azimuth  — 0° North, 90° East, 180° South, 270° West
 *   altitude — 0° horizon, 90° zenith, negative = below horizon
 *
 * Coordinate frames:
 *   - Static catalog RA/Dec and meteor radiants are J2000/ICRS.
 *   - Solar-system positions from `Equator()` are equator-of-date.
 *   - `equatorialToHorizontal()` expects equator-of-date input.
 *   - `equatorialJ2000ToHorizontal()` handles the precession step for
 *     catalog / meteor coordinates.
 *
 * Horizontal coordinates are apparent (refracted, "normal") throughout.
 *
 * Time conventions:
 *   - all calculations use absolute UTC (JS `Date`)
 *   - all UI formatting uses the observer's timezone (see `time.ts`)
 */

export * from "./types.js";
export * from "./constants.js";
export * from "./directions.js";
export * from "./visibility.js";
export * from "./coordinates.js";
export * from "./pointing.js";
export * from "./rise-set.js";
export * from "./catalog-events.js";
export * from "./twilight.js";
export * from "./moon.js";
export * from "./solar-system.js";
export * from "./time.js";
