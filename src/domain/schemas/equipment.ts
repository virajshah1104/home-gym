import { z } from 'zod'
import { idSchema, timestamps, urlSchema, weightSchema } from './common.ts'
import { keysOf } from './keys.ts'

/** What an exercise can require. Equipment items provide these. */
export const capabilityLabels = {
  dumbbells: 'Dumbbells',
  bench: 'Flat bench',
  incline_bench: 'Incline bench',
  decline_bench: 'Decline bench',
  mat: 'Mat',
  bands: 'Resistance bands',
  band_anchor: 'High anchor for bands',
  pull_up_bar: 'Pull-up bar',
  dip_bars: 'Dip bars',
  barbell: 'Barbell and plates',
  squat_rack: 'Squat rack',
  cable: 'Cable station',
  lat_pulldown: 'Lat pulldown machine',
  row_machine: 'Seated row machine',
  chest_press_machine: 'Chest press machine',
  shoulder_press_machine: 'Shoulder press machine',
  leg_press: 'Leg press',
  leg_extension: 'Leg extension machine',
  leg_curl: 'Leg curl machine',
  kettlebell: 'Kettlebell',
}

export const capabilitySchema = z.enum(keysOf(capabilityLabels))
export type Capability = z.infer<typeof capabilitySchema>

export const equipmentKindLabels = {
  dumbbells: 'Dumbbells',
  resistance_bands: 'Resistance bands',
  bench: 'Bench',
  mat: 'Mat',
  pull_up_bar: 'Pull-up bar',
  barbell: 'Barbell and plates',
  squat_rack: 'Squat rack',
  cable_station: 'Cable station',
  machine: 'Weight machine',
  kettlebell: 'Kettlebell',
  other: 'Other / custom',
}

export const benchPositionLabels = {
  flat: 'Flat',
  incline: 'Incline',
  decline: 'Decline',
  upright: 'Upright',
}

export const equipmentKindSchema = z.enum(keysOf(equipmentKindLabels))
export type EquipmentKind = z.infer<typeof equipmentKindSchema>

export const dumbbellWeightSchema = z.strictObject({
  ...weightSchema.shape,
  /** 2 means a pair. */
  count: z.number().int().min(1).max(10),
})

export const bandSchema = z.strictObject({
  label: z.string().trim().min(1).max(40),
  resistance: weightSchema.optional(),
})

/** Everything about an item that a person, or an AI proposal, can fill in. */
export const equipmentDetails = {
  name: z.string().trim().min(1).max(120),
  url: urlSchema.optional(),
  notes: z.string().max(500).optional(),
  /** Dumbbells: the fixed weights owned. */
  weights: z.array(dumbbellWeightSchema).max(50).optional(),
  /** Resistance bands. */
  bands: z.array(bandSchema).max(30).optional(),
  hasHandles: z.boolean().optional(),
  hasDoorAnchor: z.boolean().optional(),
  /** Benches. */
  benchPositions: z.array(z.enum(keysOf(benchPositionLabels))).optional(),
  /** Machines and custom items: what they let you do. */
  capabilities: z.array(capabilitySchema).max(20).optional(),
}

export const equipmentItemSchema = z.strictObject({
  id: idSchema,
  profileId: idSchema,
  kind: equipmentKindSchema,
  ...equipmentDetails,
  ...timestamps,
})

export const equipmentProfileSchema = z.strictObject({
  id: idSchema,
  name: z.string().trim().min(1).max(60),
  preset: z.enum(['home', 'public_gym', 'custom']),
  ...timestamps,
})

export type EquipmentItem = z.infer<typeof equipmentItemSchema>
export type EquipmentProfile = z.infer<typeof equipmentProfileSchema>
export type DumbbellWeight = z.infer<typeof dumbbellWeightSchema>
export type Band = z.infer<typeof bandSchema>
