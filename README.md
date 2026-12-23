# starbital-core

TypeScript tools for planning a night at the telescope, extracted from
[Starbital](https://starbital.com). Compute a target's position for an observer,
find a dark observing window and choose an eyepiece. All calculations run locally.
The library requires no browser, account, network service or UI framework.

## Try it from source

Use Node.js 22.14+ and npm. From the root of this repository:

```sh
npm ci
npm run check
npm pack
```

The check runs strict type checking, Vitest, a clean build and the example in
`examples/observe.mjs`. The build emits ES modules and TypeScript declarations.
To install the generated tarball in a sibling project:

```sh
npm install ../starbital-core/starbital-core-0.1.0.tgz
```

## Where is the Moon?

```ts
import { getObjectHorizontalPosition, azimuthToCompass } from "starbital-core/astronomy";

const observer = { latitude: 10.7769, longitude: 106.7009 };
const date = new Date("2026-12-23T20:00:00+07:00");
const moon = getObjectHorizontalPosition({ object: "moon", observer, date });
console.log(moon.altitudeDeg.toFixed(1), azimuthToCompass(moon.azimuthDeg).point);
// 39.7 ENE
```

## Which eyepiece?

```ts
import { magnification, exitPupilMm } from "starbital-core/equipment";

const scope = { apertureMm: 127, focalLengthMm: 1500 };
const power = magnification(scope, { focalLengthMm: 25 });
console.log(power, exitPupilMm(scope, power).toFixed(2)); // 60 2.12
```

## Public API

| Entry point | Contents |
| --- | --- |
| `starbital-core` | Astronomy and equipment functions and types |
| `starbital-core/astronomy` | Sun, Moon and planet snapshots, J2000 and equator-of-date conversions, rise, transit, set, twilight, compass and time helpers |
| `starbital-core/equipment` | Telescope optics, camera field of view, eyepiece suggestions, formatting and equipment types |
| `starbital-core/schemas` | Zod validators for observer location, telescope, eyepiece, Barlow and camera input |

Validate untrusted input before using the math functions, for example
`observerLocationSchema.parse({ latitude: 10.78, longitude: 106.7 })`.
Use positive focal lengths and apertures in millimetres.

- Latitude is positive north and longitude positive east. Elevation is in metres.
  Azimuth runs clockwise from north. Apparent altitude includes standard refraction.
- For catalog positions pass RA in hours and declination in degrees to
  `equatorialJ2000ToHorizontal`. Use `equatorialToHorizontal` for equator-of-date values.
- Use explicit offsets or UTC in dates. Pass an IANA zone to `formatLocalTime` for a remote site.
- `getNightInfo({ observer, startDate })` finds each next crossing independently.
  For a single current or upcoming night use `resolveObservingNight({ observer, now })`.
  Check `isFallback` and `hasAstronomicalDarkness` at high latitudes.
- An event may be absent when a target never rises or sets in the search window.
  Horizon visibility does not account for obstacles or weather. Eyepiece limits are estimates.

## Development

Run `npm test` for the unit suite and `npm run check` before submitting changes.
For a position bug, include UTC time, approximate coordinates, reference frame,
expected value, source and tolerance. Synthetic observing locations are welcome.

This extraction contains the astronomy and equipment layers only. The app's
catalog data, UI, persistence, sensor integration and weather scoring remain separate.

## License and credits

MIT. See [LICENSE](LICENSE). Solar system positions and frame transformations
use [Astronomy Engine](https://github.com/cosinekitty/astronomy) by Don Cross.
Input schemas use [Zod](https://github.com/colinhacks/zod).
