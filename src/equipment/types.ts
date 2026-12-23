export type OpticalDesign =
  | "refractor"
  | "newtonian"
  | "dobsonian"
  | "maksutov-cassegrain"
  | "schmidt-cassegrain"
  | "ritchey-chretien"
  | "other";

export type MountType = "alt-az" | "equatorial" | "dobsonian" | "other";

export type BarrelSize = 1.25 | 2 | 0.965;

export type CameraType =
  | "smartphone"
  | "action-camera"
  | "mirrorless"
  | "dslr"
  | "planetary"
  | "astronomy-camera";

export type ExperienceLevel = "beginner" | "intermediate" | "advanced";

export type ObservingMode = "visual" | "photo";

export interface Telescope {
  id: string;
  manufacturer: string;
  model: string;
  opticalDesign: OpticalDesign;
  apertureMm: number;
  focalLengthMm: number;
  /** Derived. Left optional so callers may recompute if omitted. */
  focalRatio?: number;
  mountType?: MountType;
  goto?: boolean;
  tracking?: boolean;
  /** True for user-created entries not present in the static catalog. */
  custom?: boolean;
}

export interface Eyepiece {
  id: string;
  manufacturer?: string;
  model: string;
  focalLengthMm: number;
  /** Apparent field of view in degrees. Not every eyepiece publishes this. */
  apparentFovDeg?: number;
  barrelSize?: BarrelSize;
  notes?: string;
  custom?: boolean;
}

export interface Barlow {
  id: string;
  name: string;
  magnificationFactor: number;
  custom?: boolean;
}

export interface Camera {
  id: string;
  manufacturer?: string;
  model: string;
  type: CameraType;
  sensorWidthMm?: number;
  sensorHeightMm?: number;
  resolutionWidth?: number;
  resolutionHeight?: number;
  pixelSizeMicron?: number;
  custom?: boolean;
}

/**
 * Where a location's `timezone` came from.
 *
 * `device`  — the browser/device timezone (`Intl.DateTimeFormat().resolvedOptions().timeZone`).
 *             Used for the "current location" flow because GPS coordinates
 *             alone do not carry timezone information.
 * `manual`  — the user explicitly chose a timezone (not yet exposed in UI —
 *             reserved for a future manual-timezone control).
 *
 * A missing value means the field predates this addition; treat it as
 * `"device"` for display purposes.
 */
export type TimezoneSource = "device" | "manual";

/**
 * Where the observer's coordinates themselves came from — deliberately
 * separate from the timezone provenance so a manually-entered location
 * that falls back to the device timezone is not misidentified as a
 * GPS reading (F03).
 *
 * `device` — coordinates were returned by `navigator.geolocation`.
 *            The location is "already the user's real spot" so the
 *            Finder skips its confirmation step.
 * `manual` — coordinates were typed in by the user. Finder confirms
 *            physical presence before pointing anywhere.
 *
 * A missing value means the record predates this addition. Treat it
 * as `"manual"` — the safer default is to confirm rather than to
 * assume GPS provenance we have no evidence for.
 */
export type LocationSource = "device" | "manual";

export interface ObserverLocation {
  latitude: number;
  longitude: number;
  elevationMeters?: number;
  timezone?: string;
  timezoneSource?: TimezoneSource;
  locationSource?: LocationSource;
  name?: string;
  /** Optional Bortle dark-sky class 1..9. */
  bortleClass?: number;
}
