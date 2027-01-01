import type { UserProfile } from '../../domain/schemas/profile.ts'
import { userProfileSchema } from '../../domain/schemas/profile.ts'
import {
  cmToFeetInches,
  feetInchesToCm,
  toUnit,
  type WeightUnit,
} from '../../domain/units.ts'

/** Form values. Numbers stay as typed text until saving. */
export interface ProfileForm {
  displayName: string
  units: WeightUnit
  heightCm: string
  heightFeet: string
  heightInches: string
  weight: string
  birthYear: string
  sex: NonNullable<UserProfile['body']['sex']>
  goal: UserProfile['goal']
  experience: UserProfile['experience']
  hasLimitations: boolean
  healthNotes: string
  daysPerWeek: number
  sessionMinutes: number
  flexible: boolean
  dietPattern: NonNullable<UserProfile['diet']>['pattern']
  cuisine: NonNullable<UserProfile['diet']>['cuisine']
}

export type UpdateForm = (changes: Partial<ProfileForm>) => void

export function emptyForm(units: WeightUnit): ProfileForm {
  return {
    displayName: '',
    units,
    heightCm: '',
    heightFeet: '',
    heightInches: '',
    weight: '',
    birthYear: '',
    sex: 'unspecified',
    goal: 'general_fitness',
    experience: 'beginner',
    hasLimitations: false,
    healthNotes: '',
    daysPerWeek: 3,
    sessionMinutes: 45,
    flexible: true,
    dietPattern: 'no_preference',
    cuisine: 'any',
  }
}

function heightFields(cm: number | undefined) {
  if (cm === undefined) return { heightCm: '', heightFeet: '', heightInches: '' }
  const { feet, inches } = cmToFeetInches(cm)
  return {
    heightCm: String(Math.round(cm)),
    heightFeet: String(feet),
    heightInches: String(inches),
  }
}

export function formFromProfile(profile: UserProfile): ProfileForm {
  const { body, diet } = profile
  return {
    ...emptyForm(profile.units),
    displayName: profile.displayName ?? '',
    ...heightFields(body.heightCm),
    weight: body.weight ? String(toUnit(body.weight, profile.units)) : '',
    birthYear: body.birthYear ? String(body.birthYear) : '',
    sex: body.sex ?? 'unspecified',
    goal: profile.goal,
    experience: profile.experience,
    hasLimitations: profile.health.hasLimitations,
    healthNotes: profile.health.notes,
    ...profile.schedule,
    dietPattern: diet?.pattern ?? 'no_preference',
    cuisine: diet?.cuisine ?? 'any',
  }
}

function heightFromForm(form: ProfileForm): number | undefined {
  if (form.units === 'kg') return form.heightCm ? Number(form.heightCm) : undefined
  if (!form.heightFeet && !form.heightInches) return undefined
  return feetInchesToCm(Number(form.heightFeet), Number(form.heightInches))
}

/** Switches units, converting anything already typed. */
export function changeUnits(form: ProfileForm, units: WeightUnit): Partial<ProfileForm> {
  if (units === form.units) return {}
  const weight = form.weight
    ? String(toUnit({ value: Number(form.weight), unit: form.units }, units))
    : ''
  return { units, weight, ...heightFields(heightFromForm(form)) }
}

export type ProfileResult =
  { ok: true; profile: UserProfile } | { ok: false; error: string }

export function profileFromForm(
  form: ProfileForm,
  existing: UserProfile | null,
  now: string,
): ProfileResult {
  // Keep stored values exactly if their fields weren't edited, avoiding rounding drift
  const unchanged = existing ? formFromProfile({ ...existing, units: form.units }) : null
  const height =
    unchanged &&
    unchanged.heightCm === form.heightCm &&
    unchanged.heightFeet === form.heightFeet &&
    unchanged.heightInches === form.heightInches
      ? existing!.body.heightCm
      : heightFromForm(form)
  const weight =
    unchanged && unchanged.weight === form.weight
      ? existing!.body.weight
      : form.weight
        ? { value: Number(form.weight), unit: form.units }
        : undefined

  const parsed = userProfileSchema.safeParse({
    id: 'user',
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    displayName: form.displayName.trim() || undefined,
    units: form.units,
    body: {
      heightCm: height,
      weight,
      birthYear: form.birthYear ? Number(form.birthYear) : undefined,
      sex: form.sex,
    },
    goal: form.goal,
    experience: form.experience,
    health: {
      hasLimitations: form.hasLimitations,
      notes: form.hasLimitations ? form.healthNotes : '',
    },
    schedule: {
      daysPerWeek: form.daysPerWeek,
      sessionMinutes: form.sessionMinutes,
      flexible: form.flexible,
    },
    diet: {
      pattern: form.dietPattern,
      cuisine: form.cuisine,
      // The eggs toggle lasts until a different diet is picked
      eggs: existing?.diet?.pattern === form.dietPattern ? existing.diet.eggs : undefined,
    },
    // Edited on its own screen
    shopping: existing?.shopping,
  })
  return parsed.success
    ? { ok: true, profile: parsed.data }
    : { ok: false, error: `Please check: ${invalidFields(parsed.error.issues)}.` }
}

const fieldNames: Record<string, string> = {
  displayName: 'name',
  heightCm: 'height',
  weight: 'body weight',
  birthYear: 'birth year',
  notes: 'health notes',
}

function invalidFields(issues: { path: PropertyKey[] }[]): string {
  const names = issues.map(({ path }) => {
    const key = String(path[0] === 'body' || path[0] === 'health' ? path[1] : path[0])
    return fieldNames[key] ?? key
  })
  return [...new Set(names)].join(', ')
}
