import { z } from "zod";

export const opticalDesignSchema = z.enum([
  "refractor",
  "newtonian",
  "dobsonian",
  "maksutov-cassegrain",
  "schmidt-cassegrain",
  "ritchey-chretien",
  "other",
]);

export const mountTypeSchema = z.enum(["alt-az", "equatorial", "dobsonian", "other"]);

export const cameraTypeSchema = z.enum([
  "smartphone",
  "action-camera",
  "mirrorless",
  "dslr",
  "planetary",
  "astronomy-camera",
]);

export const experienceLevelSchema = z.enum(["beginner", "intermediate", "advanced"]);

const positive = z.number().finite().positive();

export const telescopeSchema = z.object({
  id: z.string().min(1),
  manufacturer: z.string().min(1),
  model: z.string().min(1),
  opticalDesign: opticalDesignSchema,
  apertureMm: positive,
  focalLengthMm: positive,
  focalRatio: positive.optional(),
  mountType: mountTypeSchema.optional(),
  goto: z.boolean().optional(),
  tracking: z.boolean().optional(),
  custom: z.boolean().optional(),
});

export const customTelescopeInputSchema = z.object({
  manufacturer: z.string().trim().min(1, "Manufacturer required").default("Custom"),
  model: z.string().trim().min(1, "Model required"),
  opticalDesign: opticalDesignSchema,
  apertureMm: z.coerce.number().finite().positive("Aperture must be > 0"),
  focalLengthMm: z.coerce.number().finite().positive("Focal length must be > 0"),
  mountType: mountTypeSchema.optional(),
  goto: z.boolean().optional(),
  tracking: z.boolean().optional(),
});

export const eyepieceSchema = z.object({
  id: z.string().min(1),
  manufacturer: z.string().optional(),
  model: z.string().min(1),
  focalLengthMm: positive,
  apparentFovDeg: z.number().finite().positive().max(120).optional(),
  barrelSize: z.union([z.literal(1.25), z.literal(2), z.literal(0.965)]).optional(),
  notes: z.string().optional(),
  custom: z.boolean().optional(),
});

export const customEyepieceInputSchema = z.object({
  model: z.string().trim().min(1, "Name required"),
  focalLengthMm: z.coerce.number().finite().positive("Focal length must be > 0"),
  apparentFovDeg: z.coerce
    .number()
    .finite()
    .positive()
    .max(120)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  barrelSize: z.union([z.literal(1.25), z.literal(2), z.literal(0.965)]).optional(),
});

export const barlowSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  magnificationFactor: positive,
  custom: z.boolean().optional(),
});

export const customBarlowInputSchema = z.object({
  name: z.string().trim().min(1, "Name required"),
  magnificationFactor: z.coerce.number().finite().positive("Multiplier must be > 0"),
});

export const cameraSchema = z.object({
  id: z.string().min(1),
  manufacturer: z.string().optional(),
  model: z.string().min(1),
  type: cameraTypeSchema,
  sensorWidthMm: positive.optional(),
  sensorHeightMm: positive.optional(),
  resolutionWidth: z.number().int().positive().optional(),
  resolutionHeight: z.number().int().positive().optional(),
  pixelSizeMicron: positive.optional(),
  custom: z.boolean().optional(),
});

export const customCameraInputSchema = z.object({
  manufacturer: z.string().trim().optional(),
  model: z.string().trim().min(1, "Model required"),
  type: cameraTypeSchema,
  sensorWidthMm: z.coerce.number().finite().positive().optional(),
  sensorHeightMm: z.coerce.number().finite().positive().optional(),
});

export const timezoneSourceSchema = z.enum(["device", "manual"]);
export const locationSourceSchema = z.enum(["device", "manual"]);

export const observerLocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  elevationMeters: z.number().finite().optional(),
  timezone: z.string().optional(),
  timezoneSource: timezoneSourceSchema.optional(),
  locationSource: locationSourceSchema.optional(),
  name: z.string().optional(),
  bortleClass: z.number().int().min(1).max(9).optional(),
});
