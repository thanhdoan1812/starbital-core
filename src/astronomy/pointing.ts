/**
 * Unified pointing-geometry API.
 *
 * A sky finder needs a single, deterministic way to ask
 * "where is this target in the sky right now?" without knowing whether the
 * target is a planet, a fixed catalog RA/Dec (star / DSO), or a
 * date-resolved meteor radiant.
 *
 * This module intentionally does NOT touch weather, observability scoring,
 * equipment, or Best-Tonight ranking. A live pointing loop must be able to
 * update on every phone-orientation tick without triggering any of that
 * slow domain work.
 *
 * The meteor-radiant case takes a pre-resolved J2000 equatorial coordinate
 * supplied by the caller instead of
 * importing the events module — that keeps this file cycle-free and
 * self-contained inside the astronomy layer.
 *
 * All returned altitudes are apparent (refracted, `"normal"` refraction).
 */

import type {
  AstroObserver,
  EquatorialTarget,
  HorizontalCoordinates,
  SolarSystemObjectId,
} from "./types.js";
import { equatorialJ2000ToHorizontal, getObjectHorizontalPosition } from "./coordinates.js";

export type PointingTarget =
  | { kind: "solar-system"; id: SolarSystemObjectId }
  /** Any fixed RA/Dec target in the J2000/ICRS frame (star, DSO, resolved meteor radiant). */
  | { kind: "j2000"; ra: EquatorialTarget };

/**
 * Current (or requested-time) horizontal position of any supported target
 * kind. Independent of weather, observability, and equipment — safe to
 * call from a fast pointing loop.
 */
export function getTargetHorizontalPosition(args: {
  target: PointingTarget;
  observer: AstroObserver;
  date: Date;
}): HorizontalCoordinates {
  const { target, observer, date } = args;
  switch (target.kind) {
    case "solar-system":
      return getObjectHorizontalPosition({ object: target.id, observer, date });
    case "j2000":
      return equatorialJ2000ToHorizontal({ target: target.ra, observer, date });
  }
}
