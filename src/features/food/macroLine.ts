import type { Macros } from '../../domain/schemas/nutrition.ts'

export const macroLine = ({ calories, protein, carbs, fat }: Macros) =>
  `${calories} kcal · P ${protein} g · C ${carbs} g · F ${fat} g`
