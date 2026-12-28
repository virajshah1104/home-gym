export const weightUnits = ['kg', 'lb'] as const
export type WeightUnit = (typeof weightUnits)[number]

export interface Weight {
  value: number
  unit: WeightUnit
}

const KG_PER_LB = 0.45359237
const CM_PER_INCH = 2.54

export function convertWeight(value: number, from: WeightUnit, to: WeightUnit): number {
  if (from === to) return value
  return from === 'lb' ? value * KG_PER_LB : value / KG_PER_LB
}

/** Rounded to one decimal, which is finer than any plate or dumbbell step. */
export function toUnit({ value, unit }: Weight, target: WeightUnit): number {
  return Math.round(convertWeight(value, unit, target) * 10) / 10
}

export function formatWeight(weight: Weight, unit: WeightUnit): string {
  return `${toUnit(weight, unit)} ${unit}`
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalInches = Math.round(cm / CM_PER_INCH)
  return { feet: Math.floor(totalInches / 12), inches: totalInches % 12 }
}

export function feetInchesToCm(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) * CM_PER_INCH * 10) / 10
}
