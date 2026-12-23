/**
 * Pass absolute Date values and an explicit IANA zone for remote sites.
 * If omitted, Intl uses the host time zone. Coordinates alone do not
 * specify the presentation time zone.
 */

/**
 * BCP-47 locale used for `Intl.DateTimeFormat`. Kept small on purpose:
 * every other language falls back to `en-GB` (24-hour), which matches
 * the app's fixed non-am/pm convention.
 */
type DateFormatLocale = "en" | "vi" | string;

function intlLocale(locale?: DateFormatLocale): string {
  if (locale === "vi") return "vi-VN";
  return "en-GB";
}

export function formatLocalTime(
  date: Date,
  timezone?: string,
  locale?: DateFormatLocale,
): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: timezone,
  }).format(date);
}

export function formatLocalDateTime(
  date: Date,
  timezone?: string,
  locale?: DateFormatLocale,
): string {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: timezone,
  }).format(date);
}

/** Coordinate-friendly short label, e.g. `10.95°, 106.85°`. */
export function formatCoordinatesShort(latitudeDeg: number, longitudeDeg: number): string {
  return `${latitudeDeg.toFixed(2)}°, ${longitudeDeg.toFixed(2)}°`;
}
