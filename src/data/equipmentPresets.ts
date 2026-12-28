import type { EquipmentItem, EquipmentProfile } from '../domain/schemas/equipment.ts'

export interface EquipmentPreset {
  profile: EquipmentProfile
  items: EquipmentItem[]
}

type ItemSpec = Omit<EquipmentItem, 'profileId' | 'createdAt' | 'updatedAt'>

function preset(
  profile: Omit<EquipmentProfile, 'createdAt' | 'updatedAt'>,
  items: ItemSpec[],
  now: string,
): EquipmentPreset {
  const stamps = { createdAt: now, updatedAt: now }
  return {
    profile: { ...profile, ...stamps },
    items: items.map((item) => ({ ...item, profileId: profile.id, ...stamps })),
  }
}

const pair = (value: number) => ({ value, unit: 'lb' as const, count: 2 })
const band = (value: number) => ({
  label: `${value} lb band`,
  resistance: { value, unit: 'lb' as const },
})

/** A starting point. Everything here can be edited or removed in the app. */
export function homePreset(now: string): EquipmentPreset {
  return preset(
    { id: 'home', name: 'Home', preset: 'home' },
    [
      {
        id: 'home-dumbbells',
        kind: 'dumbbells',
        name: 'All in Motion rubber hex dumbbells',
        url: 'https://www.target.com/p/hex-dumbbell-20lbs-black---all-in-motion--8482---rubber-fill--chrome-material--arm-workout/-/A-83368051',
        weights: [pair(15), pair(20), pair(30)],
      },
      {
        id: 'home-bands',
        kind: 'resistance_bands',
        name: 'HPYGN resistance bands with handles',
        url: 'https://www.amazon.com/dp/B08CGJFW2Y',
        bands: [10, 20, 30, 40, 50].map(band),
        hasHandles: true,
        hasDoorAnchor: false,
        notes: 'Bands stack up to 150 lb. The door anchor is off; turn it on to use it.',
      },
      {
        id: 'home-bench',
        kind: 'bench',
        name: 'HEROGIFT foldable adjustable bench',
        url: 'https://www.amazon.com/dp/B0GX5W2K3N',
        benchPositions: ['flat', 'incline', 'decline', 'upright'],
        notes: '8 backrest positions, rated to 600 lb.',
      },
      {
        id: 'home-mat',
        kind: 'mat',
        name: 'Athletic Works 10 mm fitness mat',
        url: 'https://www.walmart.com/ip/Athletic-Works-Two-Tone-Fitness-Mat-10mm-72inx24in-Blue-Color-NBR-Foam-with-Carry-Strap/813504150',
        notes: 'NBR foam, 72 x 24 in, with carry strap.',
      },
    ],
    now,
  )
}

export function publicGymPreset(now: string): EquipmentPreset {
  const item = (
    id: string,
    kind: ItemSpec['kind'],
    name: string,
    extra: Partial<ItemSpec> = {},
  ): ItemSpec => ({ id: `gym-${id}`, kind, name, ...extra })
  const machine = (id: string, name: string, capability: ItemSpec['capabilities']) =>
    item(id, 'machine', name, { capabilities: capability })

  return preset(
    { id: 'public-gym', name: 'Public Gym', preset: 'public_gym' },
    [
      item('dumbbells', 'dumbbells', 'Dumbbell rack', {
        weights: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80].map(pair),
      }),
      item('bench', 'bench', 'Flat and adjustable benches', {
        benchPositions: ['flat', 'incline', 'decline', 'upright'],
      }),
      item('barbell', 'barbell', 'Barbells and plates'),
      item('rack', 'squat_rack', 'Squat rack'),
      item('cable', 'cable_station', 'Cable station'),
      item('pull-up-bar', 'pull_up_bar', 'Pull-up bar'),
      item('dip-bars', 'other', 'Dip bars', { capabilities: ['dip_bars'] }),
      machine('lat-pulldown', 'Lat pulldown machine', ['lat_pulldown']),
      machine('row', 'Seated row machine', ['row_machine']),
      machine('chest-press', 'Chest press machine', ['chest_press_machine']),
      machine('shoulder-press', 'Shoulder press machine', ['shoulder_press_machine']),
      machine('leg-press', 'Leg press', ['leg_press']),
      machine('leg-extension', 'Leg extension machine', ['leg_extension']),
      machine('leg-curl', 'Leg curl machine', ['leg_curl']),
      item('kettlebells', 'kettlebell', 'Kettlebells'),
      item('bands', 'resistance_bands', 'Resistance bands'),
      item('mats', 'mat', 'Mats'),
    ],
    now,
  )
}
