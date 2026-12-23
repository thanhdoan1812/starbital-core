import { Body, SearchAltitude, SearchRiseSet } from "astronomy-engine";
import { toEngineObserver } from "./_engine.js";
import {
  ASTRONOMICAL_TWILIGHT_ALT_DEG,
  CIVIL_TWILIGHT_ALT_DEG,
  EVENT_SEARCH_WINDOW_DAYS,
  NAUTICAL_TWILIGHT_ALT_DEG,
} from "./constants.js";
import type { AstroObserver, NightInfo } from "./types.js";

/**
 * Sunset, twilight boundaries, and sunrise around the given moment.
 *
 * We look forward from `startDate`, so calling this early in the evening
 * returns tonight's events; calling it after midnight returns tomorrow's.
 * Any event that doesn't occur within the search window is `undefined`
 * (e.g. astronomical twilight during summer at high latitudes).
 */
export function getNightInfo(args: {
  observer: AstroObserver;
  startDate: Date;
}): NightInfo {
  const obs = toEngineObserver(args.observer);
  const start = args.startDate;
  const window = EVENT_SEARCH_WINDOW_DAYS;

  const sunsetT = SearchRiseSet(Body.Sun, obs, -1, start, window);
  const sunriseT = SearchRiseSet(Body.Sun, obs, +1, start, window);

  const civilDuskT = SearchAltitude(Body.Sun, obs, -1, start, window, CIVIL_TWILIGHT_ALT_DEG);
  const nauticalDuskT = SearchAltitude(Body.Sun, obs, -1, start, window, NAUTICAL_TWILIGHT_ALT_DEG);
  const astroDuskT = SearchAltitude(Body.Sun, obs, -1, start, window, ASTRONOMICAL_TWILIGHT_ALT_DEG);

  const civilDawnT = SearchAltitude(Body.Sun, obs, +1, start, window, CIVIL_TWILIGHT_ALT_DEG);
  const nauticalDawnT = SearchAltitude(Body.Sun, obs, +1, start, window, NAUTICAL_TWILIGHT_ALT_DEG);
  const astroDawnT = SearchAltitude(Body.Sun, obs, +1, start, window, ASTRONOMICAL_TWILIGHT_ALT_DEG);

  return {
    sunset: sunsetT?.date,
    civilDusk: civilDuskT?.date,
    nauticalDusk: nauticalDuskT?.date,
    astronomicalDusk: astroDuskT?.date,
    astronomicalDawn: astroDawnT?.date,
    nauticalDawn: nauticalDawnT?.date,
    civilDawn: civilDawnT?.date,
    sunrise: sunriseT?.date,
  };
}

/**
 * Boundaries of a single "observing night".
 *
 * `hasAstronomicalDarkness` — true when the pair chosen bracketed real
 * astronomical darkness (Sun below −18°). False for twilight-only
 * fallbacks (nautical / civil / sunset↔sunrise) which are still valid
 * for bright targets like the Moon and planets but should not be
 * treated as "full darkness" by callers.
 *
 * `boundarySource` — which twilight tier produced the interval.
 */
export type ObservingNightBoundarySource =
  | "astronomical"
  | "nautical"
  | "civil"
  | "sunset-sunrise"
  | "fallback";

export interface ObservingNightResolution {
  start: Date;
  end: Date;
  hasAstronomicalDarkness: boolean;
  boundarySource: ObservingNightBoundarySource;
  /** True when we could not find any suitable dusk/dawn pair. */
  isFallback: boolean;
}

/**
 * Resolve the boundaries of the current-or-upcoming observing night.
 *
 * `getNightInfo` uses `SearchAltitude`, which only returns the FIRST
 * boundary crossing AFTER the given start date. Called with `startDate:
 * now` while the observer is already inside tonight's night, that
 * returns tomorrow's dusk paired with tonight's remaining dawn, so
 * `dawn < dusk` and the legacy consumer fell back to `now-1h..now+11h`.
 *
 * This resolver instead runs the following per-tier algorithm:
 *
 *   1. Look up the next dusk and the next dawn AFTER `now`.
 *   2. If `nextDawn < nextDusk`, the observer is currently inside a
 *      night. The night's start is the last dusk BEFORE `now`; find
 *      it by searching forward from `now − 24 h` and taking the first
 *      dusk that returns (which must be within the last 24 h if
 *      day-to-day boundaries exist at this latitude).
 *   3. Otherwise (dusk first, then dawn), the observer is NOT in a
 *      night. Pair `nextDusk` with the first dawn AFTER `nextDusk`.
 *
 * Tier fallback order preserves earlier behaviour for high latitudes
 * where astronomical darkness never occurs:
 *
 *   astronomical → nautical → civil → sunset↔sunrise
 *
 * When no tier produces a coherent pair — persistent daylight, or a
 * mid-summer polar case — we surface `isFallback: true` so the UI can
 * render an appropriate empty state rather than manufacturing a
 * daytime "night".
 */
export function resolveObservingNight(args: {
  observer: AstroObserver;
  now: Date;
}): ObservingNightResolution {
  const { observer, now } = args;
  const obs = toEngineObserver(observer);
  const nowMs = now.getTime();
  const window = EVENT_SEARCH_WINDOW_DAYS;

  const tiers: Array<{
    altitudeDeg: number | null; // null → sunset/sunrise (use SearchRiseSet)
    source: ObservingNightBoundarySource;
    hasAstronomicalDarkness: boolean;
  }> = [
    {
      altitudeDeg: ASTRONOMICAL_TWILIGHT_ALT_DEG,
      source: "astronomical",
      hasAstronomicalDarkness: true,
    },
    {
      altitudeDeg: NAUTICAL_TWILIGHT_ALT_DEG,
      source: "nautical",
      hasAstronomicalDarkness: false,
    },
    {
      altitudeDeg: CIVIL_TWILIGHT_ALT_DEG,
      source: "civil",
      hasAstronomicalDarkness: false,
    },
    {
      altitudeDeg: null,
      source: "sunset-sunrise",
      hasAstronomicalDarkness: false,
    },
  ];

  const findDuskAfter = (start: Date, alt: number | null): Date | undefined => {
    if (alt == null) {
      return SearchRiseSet(Body.Sun, obs, -1, start, window)?.date;
    }
    return SearchAltitude(Body.Sun, obs, -1, start, window, alt)?.date;
  };
  const findDawnAfter = (start: Date, alt: number | null): Date | undefined => {
    if (alt == null) {
      return SearchRiseSet(Body.Sun, obs, +1, start, window)?.date;
    }
    return SearchAltitude(Body.Sun, obs, +1, start, window, alt)?.date;
  };

  for (const tier of tiers) {
    const nextDusk = findDuskAfter(now, tier.altitudeDeg);
    const nextDawn = findDawnAfter(now, tier.altitudeDeg);
    if (!nextDawn) continue; // The night has no defined dawn — skip tier.

    if (!nextDusk || nextDawn.getTime() < nextDusk.getTime()) {
      // Currently inside a night. The dusk that started it is the
      // last one BEFORE now. Search forward from now − 24 h; the
      // first descending crossing after that start must be the
      // relevant dusk when boundaries exist daily.
      const lookback = new Date(nowMs - 24 * 3600_000);
      const priorDusk = findDuskAfter(lookback, tier.altitudeDeg);
      if (priorDusk && priorDusk.getTime() <= nowMs && priorDusk.getTime() < nextDawn.getTime()) {
        return {
          start: priorDusk,
          end: nextDawn,
          hasAstronomicalDarkness: tier.hasAstronomicalDarkness,
          boundarySource: tier.source,
          isFallback: false,
        };
      }
      // Fall through to the next tier if we couldn't locate a
      // matching prior dusk.
      continue;
    }

    // Not currently in a night; the next night starts at `nextDusk`.
    const dawnAfterDusk = findDawnAfter(nextDusk, tier.altitudeDeg);
    if (!dawnAfterDusk || dawnAfterDusk.getTime() <= nextDusk.getTime()) continue;
    return {
      start: nextDusk,
      end: dawnAfterDusk,
      hasAstronomicalDarkness: tier.hasAstronomicalDarkness,
      boundarySource: tier.source,
      isFallback: false,
    };
  }

  // Truly no boundaries — persistent daylight, or the search window is
  // empty. Return a null-ish interval so the caller can render an
  // appropriate empty state rather than manufacturing a daytime "night".
  return {
    start: now,
    end: now,
    hasAstronomicalDarkness: false,
    boundarySource: "fallback",
    isFallback: true,
  };
}
