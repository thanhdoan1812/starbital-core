import { Illumination } from "astronomy-engine";
import { BODY_BY_ID, computeHorizontal } from "./_engine.js";
import { azimuthToCompass } from "./directions.js";
import { getMoonSnapshot } from "./moon.js";
import { getObjectEvents } from "./rise-set.js";
import { getNightInfo } from "./twilight.js";
import { altitudeToVisibility, skyLightFromSunAltitude } from "./visibility.js";
import type {
  AstroObserver,
  HorizontalCoordinates,
  SolarSystemObjectId,
  SolarSystemSnapshot,
  SolarSystemTargetSnapshot,
} from "./types.js";

export const SOLAR_SYSTEM_IDS: readonly SolarSystemObjectId[] = [
  "sun",
  "moon",
  "mercury",
  "venus",
  "mars",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
] as const;

export const PLANET_IDS: readonly SolarSystemObjectId[] = [
  "mercury",
  "venus",
  "mars",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
] as const;

function magnitudeFor(id: SolarSystemObjectId, date: Date): number | undefined {
  try {
    const info = Illumination(BODY_BY_ID[id], date);
    return Number.isFinite(info.mag) ? info.mag : undefined;
  } catch {
    // Illumination() can throw for edge cases (e.g. the Earth); guard so a
    // single failing body never breaks the whole snapshot.
    return undefined;
  }
}

function snapshotFor(
  id: SolarSystemObjectId,
  observer: AstroObserver,
  date: Date,
): SolarSystemTargetSnapshot {
  const horizontal: HorizontalCoordinates = computeHorizontal(id, observer, date);
  return {
    id,
    horizontal,
    visibility: altitudeToVisibility(horizontal.altitudeDeg),
    direction: azimuthToCompass(horizontal.azimuthDeg),
    events: getObjectEvents({ object: id, observer, startDate: date }),
    magnitude: magnitudeFor(id, date),
  };
}

/** High-level snapshot of the observer's Solar-System sky. Used by Tonight. */
export function getSolarSystemSnapshot(args: {
  observer: AstroObserver;
  date?: Date;
}): SolarSystemSnapshot {
  const date = args.date ?? new Date();
  const sun = snapshotFor("sun", args.observer, date);
  const moonBase = snapshotFor("moon", args.observer, date);
  const planets = PLANET_IDS.map((id) => snapshotFor(id, args.observer, date));

  return {
    generatedAt: date,
    observer: args.observer,
    sun,
    moon: { ...moonBase, moonPhase: getMoonSnapshot(date) },
    planets,
    night: getNightInfo({ observer: args.observer, startDate: date }),
    skyLight: skyLightFromSunAltitude(sun.horizontal.altitudeDeg),
  };
}

/** Single-body snapshot used by object detail pages. */
export function getTargetSnapshot(args: {
  object: SolarSystemObjectId;
  observer: AstroObserver;
  date?: Date;
}): SolarSystemTargetSnapshot {
  return snapshotFor(args.object, args.observer, args.date ?? new Date());
}
