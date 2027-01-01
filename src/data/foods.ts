import type { Food, Foods } from '../domain/nutrition.ts'

/**
 * Approximate values per 100 g or ml, or per piece, from common food tables. Grains,
 * dals and beans are measured dry, and cup weights are for the dry food. Brands vary,
 * so treat totals as estimates.
 */
function food(
  name: string,
  aisle: Food['aisle'],
  store: Food['store'],
  [calories, protein, carbs, fat]: [number, number, number, number],
  options: Partial<
    Pick<Food, 'per' | 'animal' | 'staple' | 'cup' | 'soak' | 'batchCook'>
  > = {},
): Food {
  return { name, aisle, store, calories, protein, carbs, fat, per: 'g', ...options }
}

const dairy = { animal: 'dairy' } as const
const piece = { per: 'piece' } as const
const soakCup = (cup: number) => ({ cup, soak: true })

export const foods: Foods = {
  paneer: food('Paneer', 'protein', 'indian', [290, 19, 4, 22], dairy),
  tofu: food('Extra-firm tofu', 'protein', 'specialty', [125, 13, 3, 7]),
  greekYogurt: food('Greek yogurt, plain', 'protein', 'specialty', [75, 10, 4, 2], dairy),
  dahi: food('Dahi (curd)', 'protein', 'indian', [62, 3.5, 5, 3], dairy),
  milk: food('Milk, toned / 2%', 'protein', 'supermarket', [55, 3.2, 4.8, 2.5], {
    per: 'ml',
    animal: 'dairy',
  }),
  soyMilk: food('Soy milk, unsweetened', 'protein', 'specialty', [40, 3.3, 2, 2], {
    per: 'ml',
  }),
  egg: food('Eggs', 'protein', 'supermarket', [72, 6.3, 0.4, 4.8], {
    per: 'piece',
    animal: 'egg',
  }),
  soyaChunks: food('Soya chunks (dry)', 'protein', 'indian', [345, 52, 33, 0.5], {
    cup: 60,
  }),
  toorDal: food('Toor dal (dry)', 'protein', 'indian', [343, 22, 63, 1.5], {
    cup: 200,
    batchCook: true,
  }),
  moongDal: food('Moong dal (dry)', 'protein', 'indian', [348, 24, 60, 1.2], {
    cup: 200,
  }),
  masoorDal: food('Masoor dal (dry)', 'protein', 'indian', [352, 25, 60, 1], {
    cup: 190,
    batchCook: true,
  }),
  rajma: food('Rajma (dry)', 'protein', 'indian', [333, 23, 60, 1], soakCup(185)),
  chickpeas: food(
    'Kabuli chana (dry)',
    'protein',
    'indian',
    [364, 20, 61, 6],
    soakCup(200),
  ),
  kalaChana: food(
    'Kala chana (dry)',
    'protein',
    'indian',
    [360, 20, 61, 5],
    soakCup(180),
  ),
  sprouts: food('Sprouted moong', 'protein', 'indian', [105, 7.5, 18, 0.5]),
  roastedChana: food('Roasted chana', 'protein', 'indian', [370, 20, 58, 6]),

  onion: food('Onions', 'produce', 'supermarket', [40, 1.1, 9, 0.1]),
  tomato: food('Tomatoes', 'produce', 'supermarket', [18, 0.9, 3.9, 0.2]),
  spinach: food('Spinach (palak)', 'produce', 'supermarket', [23, 2.9, 3.6, 0.4]),
  mixedVeg: food(
    'Mixed vegetables (frozen is fine)',
    'produce',
    'specialty',
    [55, 2.5, 10, 0.3],
  ),
  capsicum: food('Capsicum / bell pepper', 'produce', 'supermarket', [26, 1, 5, 0.3]),
  cucumber: food('Cucumber', 'produce', 'supermarket', [15, 0.7, 3.6, 0.1]),
  peas: food('Green peas (frozen is fine)', 'produce', 'specialty', [81, 5.4, 14, 0.4]),
  banana: food('Bananas', 'produce', 'supermarket', [105, 1.3, 27, 0.4], piece),
  apple: food('Apples', 'produce', 'supermarket', [95, 0.5, 25, 0.3], piece),
  lemon: food('Lemons', 'produce', 'supermarket', [17, 0.6, 5, 0.2], piece),

  atta: food('Whole wheat flour (atta)', 'pantry', 'indian', [340, 13, 72, 2.5], {
    cup: 120,
  }),
  rice: food('Rice (dry)', 'pantry', 'indian', [356, 8, 78, 0.8], { cup: 185 }),
  oats: food('Rolled oats', 'pantry', 'specialty', [389, 17, 66, 7], { cup: 90 }),
  poha: food('Poha', 'pantry', 'indian', [350, 7, 77, 1], { cup: 70 }),
  rava: food('Rava (semolina)', 'pantry', 'indian', [360, 13, 73, 1], { cup: 170 }),
  besan: food('Besan (gram flour)', 'pantry', 'indian', [387, 22, 58, 7], { cup: 90 }),
  bread: food(
    'Whole wheat bread (slices)',
    'pantry',
    'supermarket',
    [80, 4, 14, 1],
    piece,
  ),
  dosaBatter: food('Dosa batter', 'pantry', 'indian', [140, 4.5, 28, 1]),
  peanuts: food('Peanuts', 'pantry', 'specialty', [567, 26, 16, 49]),
  peanutButter: food('Peanut butter', 'pantry', 'specialty', [590, 25, 20, 50]),
  almonds: food('Almonds', 'pantry', 'specialty', [579, 21, 22, 50]),
  oil: food('Cooking oil', 'pantry', 'supermarket', [884, 0, 0, 100], { staple: true }),
  ghee: food('Ghee', 'pantry', 'indian', [900, 0, 0, 100], { ...dairy, staple: true }),
}
