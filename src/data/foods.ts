import type { Food, Foods } from '../domain/nutrition.ts'

/**
 * Approximate values per 100 g or ml, or per piece, from common food tables. Grains,
 * dals and beans are measured dry. Brands vary, so treat totals as estimates.
 */
function food(
  name: string,
  aisle: Food['aisle'],
  [calories, protein, carbs, fat]: [number, number, number, number],
  options: { per?: Food['per']; animal?: Food['animal'] } = {},
): Food {
  return { name, aisle, calories, protein, carbs, fat, per: 'g', ...options }
}

const dairy = { animal: 'dairy' } as const
const piece = { per: 'piece' } as const

export const foods: Foods = {
  paneer: food('Paneer', 'protein', [290, 19, 4, 22], dairy),
  tofu: food('Firm tofu', 'protein', [125, 13, 3, 7]),
  greekYogurt: food('Greek yogurt, plain', 'protein', [75, 10, 4, 2], dairy),
  dahi: food('Dahi (curd)', 'protein', [62, 3.5, 5, 3], dairy),
  milk: food('Milk, toned / 2%', 'protein', [55, 3.2, 4.8, 2.5], {
    per: 'ml',
    animal: 'dairy',
  }),
  soyMilk: food('Soy milk, unsweetened', 'protein', [40, 3.3, 2, 2], { per: 'ml' }),
  egg: food('Eggs', 'protein', [72, 6.3, 0.4, 4.8], { per: 'piece', animal: 'egg' }),
  soyaChunks: food('Soya chunks (dry)', 'protein', [345, 52, 33, 0.5]),
  toorDal: food('Toor dal (dry)', 'protein', [343, 22, 63, 1.5]),
  moongDal: food('Moong dal (dry)', 'protein', [348, 24, 60, 1.2]),
  masoorDal: food('Masoor dal (dry)', 'protein', [352, 25, 60, 1]),
  rajma: food('Rajma (dry)', 'protein', [333, 23, 60, 1]),
  chickpeas: food('Chickpeas / kabuli chana (dry)', 'protein', [364, 20, 61, 6]),
  kalaChana: food('Kala chana (dry)', 'protein', [360, 20, 61, 5]),
  sprouts: food('Sprouted moong', 'protein', [105, 7.5, 18, 0.5]),
  roastedChana: food('Roasted chana', 'protein', [370, 20, 58, 6]),

  onion: food('Onions', 'produce', [40, 1.1, 9, 0.1]),
  tomato: food('Tomatoes', 'produce', [18, 0.9, 3.9, 0.2]),
  spinach: food('Spinach (palak)', 'produce', [23, 2.9, 3.6, 0.4]),
  mixedVeg: food('Mixed vegetables', 'produce', [55, 2.5, 10, 0.3]),
  capsicum: food('Capsicum / bell pepper', 'produce', [26, 1, 5, 0.3]),
  cucumber: food('Cucumber', 'produce', [15, 0.7, 3.6, 0.1]),
  peas: food('Green peas', 'produce', [81, 5.4, 14, 0.4]),
  banana: food('Bananas', 'produce', [105, 1.3, 27, 0.4], piece),
  apple: food('Apples', 'produce', [95, 0.5, 25, 0.3], piece),
  lemon: food('Lemons', 'produce', [17, 0.6, 5, 0.2], piece),

  atta: food('Whole wheat flour (atta)', 'pantry', [340, 13, 72, 2.5]),
  rice: food('Rice (dry)', 'pantry', [356, 8, 78, 0.8]),
  oats: food('Rolled oats', 'pantry', [389, 17, 66, 7]),
  poha: food('Poha', 'pantry', [350, 7, 77, 1]),
  rava: food('Rava (semolina)', 'pantry', [360, 13, 73, 1]),
  besan: food('Besan (gram flour)', 'pantry', [387, 22, 58, 7]),
  bread: food('Whole wheat bread (slices)', 'pantry', [80, 4, 14, 1], piece),
  dosaBatter: food('Dosa batter', 'pantry', [140, 4.5, 28, 1]),
  peanuts: food('Peanuts', 'pantry', [567, 26, 16, 49]),
  peanutButter: food('Peanut butter', 'pantry', [590, 25, 20, 50]),
  almonds: food('Almonds', 'pantry', [579, 21, 22, 50]),
  oil: food('Cooking oil', 'pantry', [884, 0, 0, 100]),
  ghee: food('Ghee', 'pantry', [900, 0, 0, 100], dairy),
}
