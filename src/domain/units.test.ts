import { expect, it } from 'vitest'
import {
  cmToFeetInches,
  convertWeight,
  feetInchesToCm,
  formatWeight,
  toUnit,
} from './units.ts'

it('converts between kg and lb', () => {
  expect(toUnit({ value: 30, unit: 'lb' }, 'kg')).toBe(13.6)
  expect(toUnit({ value: 100, unit: 'kg' }, 'lb')).toBe(220.5)
  expect(convertWeight(convertWeight(15, 'lb', 'kg'), 'kg', 'lb')).toBeCloseTo(15, 10)
  expect(formatWeight({ value: 15, unit: 'lb' }, 'lb')).toBe('15 lb')
})

it('converts height between cm and feet and inches', () => {
  expect(cmToFeetInches(feetInchesToCm(5, 11))).toEqual({ feet: 5, inches: 11 })
  // 182.6 cm is 71.9 in, which must carry to 6 ft rather than show 5 ft 12
  expect(cmToFeetInches(182.6)).toEqual({ feet: 6, inches: 0 })
})
