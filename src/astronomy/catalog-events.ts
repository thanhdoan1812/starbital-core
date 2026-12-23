import { EVENT_SEARCH_WINDOW_DAYS } from "./constants.js";
// Callers pass static catalog / meteor-radiant coordinates in J2000/ICRS.
// The alt/az scanner needs equator-of-date coordinates, so we route through
// the precession-aware wrapper.
import { equatorialJ2000ToHorizontal } from "./coordinates.js";
import type {
  AstroObserver,
  EquatorialTarget,
  HorizontalCoordinates,
  ObjectEvents,
} from "./types.js";

/**
 * Rise / transit / set for an arbitrary RA/DEC target.
 *
 * We iterate the altitude curve at a coarse step and detect sign changes
 * for rise/set, and the maximum for transit. Then we refine the endpoints
 * with a short binary search to arc-minute precision. This handles
 * circumpolar targets (never sets) and never-rising targets naturally by
 * returning `undefined` for the missing events.
 *
 * For a static-RA/DEC target the altitude curve is well-behaved (roughly
 * sinusoidal over a day) so this is cheap and stable.
 */
const SAMPLE_STEP_MINUTES = 15;

export function getCatalogTargetEvents(args: {
  target: EquatorialTarget;
  observer: AstroObserver;
  startDate: Date;
  /** Search window; defaults to the shared EVENT_SEARCH_WINDOW_DAYS. */
  windowDays?: number;
}): ObjectEvents {
  const windowDays = args.windowDays ?? EVENT_SEARCH_WINDOW_DAYS;
  const startMs = args.startDate.getTime();
  const endMs = startMs + windowDays * 86_400_000;
  const stepMs = SAMPLE_STEP_MINUTES * 60_000;

  // Collect every horizon crossing (rise + set) and every local maximum
  // (transit candidate) inside the window. We then pick coherent events
  // that represent a single arc — the target either rises next, or is
  // currently up and will set next; transit belongs to whichever arc
  // contains the current time or comes first after it.
  const rises: Date[] = [];
  const sets: Date[] = [];
  const localMaxima: Array<{ time: Date; alt: number }> = [];

  let prevPrevAlt = altAt(args, new Date(startMs - stepMs));
  let prevAlt = altAt(args, args.startDate);
  for (let t = startMs + stepMs; t <= endMs; t += stepMs) {
    const time = new Date(t);
    const alt = altAt(args, time);

    if (prevAlt < 0 && alt >= 0) {
      rises.push(bisectHorizonCrossing(args, new Date(t - stepMs), time, prevAlt, alt));
    }
    if (prevAlt >= 0 && alt < 0) {
      sets.push(bisectHorizonCrossing(args, new Date(t - stepMs), time, prevAlt, alt));
    }
    if (prevAlt > prevPrevAlt && prevAlt > alt) {
      localMaxima.push({ time: new Date(t - stepMs), alt: prevAlt });
    }
    prevPrevAlt = prevAlt;
    prevAlt = alt;
  }

  // Pick a coherent arc:
  //   - if the target is currently above the horizon (or rose during this
  //     window), the arc's set is the first set after the start of the arc.
  //   - transit sits between rise and set for that arc (or, if we started
  //     mid-arc, the first upcoming local maximum).
  const currentlyUp = altAt(args, args.startDate) >= 0;

  const rise = rises[0];
  let set: Date | undefined;
  if (currentlyUp) {
    set = sets[0];
  } else if (rise) {
    set = sets.find((s) => s.getTime() > rise.getTime());
  }

  let transit: Date | undefined;
  if (currentlyUp) {
    const upperBound = set?.getTime() ?? Infinity;
    transit = localMaxima.find((m) => m.time.getTime() <= upperBound)?.time;
  } else if (rise) {
    const lower = rise.getTime();
    const upperBound = set?.getTime() ?? Infinity;
    transit = localMaxima.find(
      (m) => m.time.getTime() >= lower && m.time.getTime() <= upperBound,
    )?.time;
  } else {
    // Never rises within the window — still surface any local maximum as a
    // best-attempt transit (useful for circumpolar-adjacent low-latitude
    // observers) but leave it undefined if there is nothing to report.
    transit = localMaxima[0]?.time;
  }

  // Refine transit — coarse sample is only ±SAMPLE_STEP_MINUTES accurate.
  let transitAltitudeDeg: number | undefined;
  if (transit) {
    const refined = refineTransit(args, transit, stepMs);
    transit = refined.time;
    transitAltitudeDeg = refined.altitude;
  }

  return { rise, set, transit, transitAltitudeDeg };
}

function altAt(
  args: { target: EquatorialTarget; observer: AstroObserver },
  date: Date,
): number {
  const h: HorizontalCoordinates = equatorialJ2000ToHorizontal({
    target: args.target,
    observer: args.observer,
    date,
  });
  return h.altitudeDeg;
}

function bisectHorizonCrossing(
  args: { target: EquatorialTarget; observer: AstroObserver },
  lo: Date,
  hi: Date,
  loAlt: number,
  hiAlt: number,
): Date {
  let loMs = lo.getTime();
  let hiMs = hi.getTime();
  let loAltCur = loAlt;
  let hiAltCur = hiAlt;
  // 8 iterations from 15 min ⇒ ~3.5 s of precision, more than enough.
  for (let i = 0; i < 8; i++) {
    const midMs = (loMs + hiMs) / 2;
    const midAlt = altAt(args, new Date(midMs));
    if ((loAltCur < 0 && midAlt < 0) || (loAltCur >= 0 && midAlt >= 0)) {
      loMs = midMs;
      loAltCur = midAlt;
    } else {
      hiMs = midMs;
      hiAltCur = midAlt;
    }
  }
  void hiAltCur;
  return new Date((loMs + hiMs) / 2);
}

function refineTransit(
  args: { target: EquatorialTarget; observer: AstroObserver },
  approx: Date,
  stepMs: number,
): { time: Date; altitude: number } {
  // Ternary search inside ±one sample width.
  let lo = approx.getTime() - stepMs;
  let hi = approx.getTime() + stepMs;
  for (let i = 0; i < 30; i++) {
    const m1 = lo + (hi - lo) / 3;
    const m2 = hi - (hi - lo) / 3;
    if (altAt(args, new Date(m1)) < altAt(args, new Date(m2))) {
      lo = m1;
    } else {
      hi = m2;
    }
  }
  const time = new Date((lo + hi) / 2);
  return { time, altitude: altAt(args, time) };
}
