import { SearchHourAngle, SearchRiseSet } from "astronomy-engine";
import { BODY_BY_ID, toEngineObserver } from "./_engine.js";
import { EVENT_SEARCH_WINDOW_DAYS } from "./constants.js";
import type { AstroObserver, ObjectEvents, SolarSystemObjectId } from "./types.js";

/**
 * Next rise / transit / set for a Solar System body from `startDate`.
 * Any field is `undefined` if no such event occurs within the search window
 * (e.g. circumpolar bodies at high latitudes, polar day for the Sun).
 */
export function getObjectEvents(args: {
  object: SolarSystemObjectId;
  observer: AstroObserver;
  startDate: Date;
}): ObjectEvents {
  const obs = toEngineObserver(args.observer);
  const body = BODY_BY_ID[args.object];

  const rise = SearchRiseSet(body, obs, +1, args.startDate, EVENT_SEARCH_WINDOW_DAYS);
  const set = SearchRiseSet(body, obs, -1, args.startDate, EVENT_SEARCH_WINDOW_DAYS);
  // Hour angle 0 = upper culmination = transit.  SearchHourAngle looks
  // forward, so this is the next culmination after startDate.
  const transitInfo = SearchHourAngle(body, obs, 0, args.startDate, +1);

  return {
    rise: rise ? rise.date : undefined,
    set: set ? set.date : undefined,
    transit: transitInfo ? transitInfo.time.date : undefined,
    transitAltitudeDeg: transitInfo ? transitInfo.hor.altitude : undefined,
  };
}

/**
 * The most useful "next event" for a given observer / body pair:
 * - if the body is currently up, this is its upcoming set
 * - if it's currently down, this is its upcoming rise
 * - if we can't determine either, returns null
 *
 * Callers pass current altitude so we don't recompute it.
 */
export function getNextVisibilityEvent(args: {
  events: ObjectEvents;
  currentAltitudeDeg: number;
}): { type: "rise" | "set"; date: Date } | null {
  if (args.currentAltitudeDeg >= 0) {
    return args.events.set ? { type: "set", date: args.events.set } : null;
  }
  return args.events.rise ? { type: "rise", date: args.events.rise } : null;
}
