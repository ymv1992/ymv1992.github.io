/* The Sculpt Project — reference data: ingredient nutrition database, convenience foods,
   exercise library, workout templates, schedule, and vocabulary lists.
   Nutrition values are typical per-100 g estimates (USDA-style generic values), not brand labels.
   No retail prices are included: prices are entered by the user. */
(function (SP) {
  'use strict';
  const D = {};

  /* ingredient(id, name, aisle, kcal, protein, carbs, fat, fiber, opts)
     opts: form (raw|cooked|dry|prepared), density g/ml (for volume->weight), each [grams, label], allergens, aliases */
  function ing(id, name, aisle, kcal, p, c, f, fiber, o) {
    o = o || {};
    return { id: id, name: name, aisle: aisle, per100: { kcal: kcal, p: p, c: c, f: f, fiber: fiber }, form: o.form || '', density: o.density || null,
      eachG: o.each ? o.each[0] : null, eachLabel: o.each ? o.each[1] : '', allergens: o.allergens || [], aliases: o.aliases || [], sample: true, source: 'estimate' };
  }
  D.ingredients = [
    ing('chicken-breast-raw', 'Chicken breast, raw', 'meat', 120, 22.5, 0, 2.6, 0, { form: 'raw', aliases: ['chicken breast', 'chicken breasts', 'raw chicken breast', 'chicken tenders', 'chicken tenderloins'] }),
    ing('chicken-breast-cooked', 'Chicken breast, cooked', 'meat', 165, 31, 0, 3.6, 0, { form: 'cooked', aliases: ['cooked chicken', 'rotisserie chicken breast', 'shredded chicken'] }),
    ing('chicken-thigh-raw', 'Chicken thigh, boneless skinless, raw', 'meat', 135, 19.5, 0, 5.9, 0, { form: 'raw', aliases: ['chicken thighs'] }),
    ing('ground-chicken-raw', 'Ground chicken breast, lean, raw', 'meat', 120, 23, 0, 3, 0, { form: 'raw', aliases: ['lean ground chicken'] }),
    ing('ground-turkey-93-raw', 'Ground turkey 93/7, raw', 'meat', 150, 18.7, 0, 8.3, 0, { form: 'raw', aliases: ['ground turkey', 'lean ground turkey'] }),
    ing('ground-turkey-99-raw', 'Ground turkey 99% lean, raw', 'meat', 112, 24, 0, 1.5, 0, { form: 'raw', aliases: ['99/1 ground turkey', 'extra lean ground turkey'] }),
    ing('ground-beef-96-raw', 'Ground beef 96/4, raw', 'meat', 137, 21.5, 0, 4.5, 0, { form: 'raw', aliases: ['96/4 lean ground beef', 'extra lean ground beef'] }),
    ing('ground-beef-93-raw', 'Ground beef 93/7, raw', 'meat', 152, 20.9, 0, 7, 0, { form: 'raw', aliases: ['93/7 ground beef', 'lean ground beef'] }),
    ing('sirloin-raw', 'Top sirloin steak, lean, raw', 'meat', 143, 22, 0, 5.5, 0, { form: 'raw', aliases: ['sirloin', 'steak', 'topside beef'] }),
    ing('pork-tenderloin-raw', 'Pork tenderloin, raw', 'meat', 120, 21, 0, 3.5, 0, { form: 'raw' }),
    ing('turkey-bacon', 'Turkey bacon', 'meat', 226, 17, 3, 16, 0, { each: [14, 'slice'] }),
    ing('center-cut-bacon', 'Center cut bacon, raw', 'meat', 330, 13, 1, 30, 0, { each: [12, 'slice'], aliases: ['bacon'] }),
    ing('deli-turkey', 'Turkey breast deli slices', 'meat', 105, 18, 3, 1.7, 0, { each: [28, 'slice'], aliases: ['deli turkey'] }),
    ing('shrimp-raw', 'Shrimp, peeled, raw', 'meat', 85, 20.1, 0, 0.5, 0, { form: 'raw', allergens: ['shellfish'], aliases: ['shrimp', 'prawns'] }),
    ing('salmon-raw', 'Salmon fillet, raw', 'meat', 190, 20, 0, 12, 0, { form: 'raw', allergens: ['fish'] }),
    ing('cod-raw', 'Cod / white fish, raw', 'meat', 82, 18, 0, 0.7, 0, { form: 'raw', allergens: ['fish'], aliases: ['cod', 'tilapia', 'white fish'] }),
    ing('tuna-canned', 'Tuna in water, drained', 'pantry', 116, 25.5, 0, 0.8, 0, { allergens: ['fish'], aliases: ['canned tuna', 'tuna'] }),
    ing('egg', 'Egg, whole, large', 'dairy', 143, 12.6, 0.7, 9.5, 0, { each: [50, 'large egg'], allergens: ['egg'], aliases: ['eggs', 'large egg', 'large eggs'] }),
    ing('egg-whites', 'Liquid egg whites', 'dairy', 52, 10.9, 0.7, 0.2, 0, { density: 1.03, allergens: ['egg'], aliases: ['egg whites', 'egg white'] }),
    ing('greek-yogurt-nonfat', 'Greek yogurt, plain nonfat', 'dairy', 59, 10.2, 3.6, 0.4, 0, { density: 1.04, allergens: ['dairy'], aliases: ['plain nonfat greek yogurt', 'non fat greek yogurt', 'fat free yogurt', 'greek yogurt'] }),
    ing('cottage-cheese-2', 'Cottage cheese 2%', 'dairy', 81, 10.5, 4.8, 2.3, 0, { density: 0.95, allergens: ['dairy'], aliases: ['cottage cheese', 'low fat cottage cheese'] }),
    ing('skim-milk', 'Skim milk', 'dairy', 34, 3.4, 5, 0.1, 0, { density: 1.035, allergens: ['dairy'], aliases: ['skimmed milk', 'fat free milk', 'nonfat milk'] }),
    ing('uf-milk', 'Ultra-filtered milk, fat-free', 'dairy', 33, 5.4, 2.5, 0, 0, { density: 1.03, allergens: ['dairy'], aliases: ['fairlife', 'ultra filtered milk'] }),
    ing('almond-milk', 'Almond milk, unsweetened', 'dairy', 15, 0.6, 0.6, 1.1, 0.2, { density: 1.03, allergens: ['treenut'], aliases: ['unsweetened almond milk', 'unsweetened vanilla almond milk'] }),
    ing('mozzarella-ps', 'Mozzarella, part-skim, shredded', 'dairy', 254, 24.3, 2.8, 15.9, 0, { density: 0.48, allergens: ['dairy'], aliases: ['part skim mozzarella', 'light shredded mozzarella', 'mozzarella'] }),
    ing('cheddar-rf', 'Cheddar, reduced-fat', 'dairy', 300, 25, 2, 20, 0, { density: 0.48, allergens: ['dairy'], aliases: ['low fat cheddar', 'reduced fat cheddar'] }),
    ing('parmesan', 'Parmesan, grated', 'dairy', 420, 30, 4, 28, 0, { density: 0.38, allergens: ['dairy'], aliases: ['parmigiano reggiano', 'grated parmesan'] }),
    ing('feta', 'Feta cheese', 'dairy', 264, 14.2, 4.1, 21.3, 0, { allergens: ['dairy'] }),
    ing('cream-cheese-light', 'Cream cheese, light', 'dairy', 201, 7.9, 8.1, 15.3, 0, { allergens: ['dairy'], aliases: ['light cream cheese', '50% fat cream cheese', 'reduced fat cream cheese'] }),
    ing('string-cheese-light', 'String cheese, light', 'dairy', 179, 21.4, 3.6, 8.9, 0, { each: [28, 'stick'], allergens: ['dairy'] }),
    ing('butter', 'Butter', 'dairy', 717, 0.9, 0.1, 81, 0, { density: 0.911, allergens: ['dairy'] }),
    ing('whey', 'Protein powder (whey/casein blend)', 'misc', 400, 78, 8, 6, 0, { each: [31, 'scoop'], allergens: ['dairy'], aliases: ['whey protein', 'protein powder', 'vanilla whey', 'whey/casein blend protein powder'] }),
    ing('vegan-protein', 'Protein powder, plant-based', 'misc', 390, 70, 12, 7, 4, { each: [32, 'scoop'], aliases: ['vegan protein powder'] }),
    ing('oats', 'Rolled / quick oats, dry', 'pantry', 379, 13.2, 67.7, 6.5, 10.1, { form: 'dry', density: 0.34, aliases: ['rolled oats', 'quick oats', 'old fashioned oats', 'oat flour'] }),
    ing('rice-white-dry', 'White / jasmine rice, dry', 'pantry', 365, 7.1, 80, 0.7, 1.3, { form: 'dry', density: 0.78, aliases: ['uncooked rice', 'jasmine rice', 'basmati rice'] }),
    ing('rice-white-cooked', 'White / jasmine rice, cooked', 'pantry', 130, 2.7, 28.2, 0.3, 0.4, { form: 'cooked', density: 0.67, aliases: ['cooked rice', 'cooked jasmine rice', 'leftover cooked rice'] }),
    ing('rice-brown-cooked', 'Brown rice, cooked', 'pantry', 123, 2.7, 25.6, 1, 1.6, { form: 'cooked', density: 0.82 }),
    ing('quinoa-cooked', 'Quinoa, cooked', 'pantry', 120, 4.4, 21.3, 1.9, 2.8, { form: 'cooked', density: 0.78 }),
    ing('pasta-dry', 'Pasta, dry', 'pantry', 371, 13, 74.7, 1.5, 3.2, { form: 'dry', aliases: ['uncooked pasta', 'macaroni', 'uncooked macaroni', 'penne', 'spaghetti', 'orzo'] }),
    ing('pasta-cooked', 'Pasta, cooked', 'pantry', 158, 5.8, 30.9, 0.9, 1.8, { form: 'cooked', aliases: ['cooked pasta'] }),
    ing('protein-pasta-dry', 'Chickpea / protein pasta, dry', 'pantry', 339, 19.6, 62.5, 6.3, 14.3, { form: 'dry', aliases: ['chickpea pasta', 'protein pasta', 'lentil pasta'] }),
    ing('potato-raw', 'Potato (russet / gold), raw', 'produce', 77, 2, 17.5, 0.1, 2.2, { form: 'raw', each: [213, 'medium potato'], aliases: ['potatoes', 'russet potato', 'uncooked potatoes'] }),
    ing('sweet-potato-raw', 'Sweet potato, raw', 'produce', 86, 1.6, 20.1, 0.1, 3, { form: 'raw', each: [130, 'medium'], aliases: ['sweet potatoes'] }),
    ing('tortilla-low-cal', 'Low-calorie / low-carb tortilla', 'pantry', 180, 11, 45, 5, 25, { each: [45, 'tortilla'], allergens: ['gluten'], aliases: ['low carb tortilla', 'low calorie tortilla wraps', 'low carb tortillas'] }),
    ing('tortilla-ww', 'Whole wheat tortilla', 'pantry', 300, 9, 49, 7.5, 7, { each: [45, 'tortilla'], allergens: ['gluten'] }),
    ing('corn-tortilla', 'Corn tortilla', 'pantry', 218, 5.7, 44.6, 2.9, 6.3, { each: [26, 'tortilla'] }),
    ing('bread-ww', 'Whole wheat bread', 'pantry', 252, 12.5, 42.7, 3.5, 6, { each: [32, 'slice'], allergens: ['gluten'], aliases: ['bread'] }),
    ing('english-muffin', 'English muffin, whole wheat', 'pantry', 203, 8.8, 40, 2.1, 6.7, { each: [66, 'muffin'], allergens: ['gluten'] }),
    ing('pita', 'Pita, whole wheat', 'pantry', 262, 9.8, 55, 2.6, 7.4, { each: [64, 'pita'], allergens: ['gluten'] }),
    ing('flour-ap', 'All-purpose flour', 'pantry', 364, 10.3, 76.3, 1, 2.7, { density: 0.53, allergens: ['gluten'], aliases: ['all purpose flour', 'self rising flour'] }),
    ing('black-beans', 'Black beans, canned, drained', 'pantry', 120, 7.5, 21, 0.4, 7.5, { aliases: ['black beans'] }),
    ing('kidney-beans', 'Kidney beans, canned, drained', 'pantry', 110, 7.5, 19, 0.5, 6, { aliases: ['red kidney beans', 'habichuelas'] }),
    ing('chickpeas', 'Chickpeas, canned, drained', 'pantry', 139, 7, 22.5, 2.7, 7.6, { aliases: ['garbanzo beans'] }),
    ing('broccoli', 'Broccoli', 'produce', 34, 2.8, 6.6, 0.4, 2.6, { aliases: ['broccoli florets'] }),
    ing('bell-pepper', 'Bell pepper', 'produce', 31, 1, 6, 0.3, 2.1, { each: [120, 'pepper'], aliases: ['red pepper', 'green pepper', 'peppers'] }),
    ing('onion', 'Onion', 'produce', 40, 1.1, 9.3, 0.1, 1.7, { each: [110, 'onion'], aliases: ['red onion', 'white onion', 'yellow onion'] }),
    ing('garlic', 'Garlic', 'produce', 149, 6.4, 33, 0.5, 2.1, { each: [3, 'clove'], aliases: ['garlic cloves', 'minced garlic'] }),
    ing('spinach', 'Spinach', 'produce', 23, 2.9, 3.6, 0.4, 2.2, { density: 0.13 }),
    ing('romaine', 'Romaine / lettuce', 'produce', 17, 1.2, 3.3, 0.3, 2.1, { density: 0.2, aliases: ['lettuce', 'shredded lettuce'] }),
    ing('tomato', 'Tomato', 'produce', 18, 0.9, 3.9, 0.2, 1.2, { each: [123, 'tomato'], aliases: ['tomatoes', 'cherry tomatoes', 'grape tomatoes'] }),
    ing('cucumber', 'Cucumber', 'produce', 15, 0.7, 3.6, 0.1, 0.5, { each: [300, 'cucumber'] }),
    ing('zucchini', 'Zucchini', 'produce', 17, 1.2, 3.1, 0.3, 1, { each: [200, 'zucchini'] }),
    ing('carrot', 'Carrot', 'produce', 41, 0.9, 9.6, 0.2, 2.8, { each: [61, 'carrot'], aliases: ['carrots'] }),
    ing('cabbage', 'Cabbage / coleslaw mix', 'produce', 25, 1.3, 5.8, 0.1, 2.5, { aliases: ['coleslaw mix', 'green cabbage', 'purple cabbage'] }),
    ing('green-onion', 'Green onion', 'produce', 32, 1.8, 7.3, 0.2, 2.6, { each: [15, 'stalk'], aliases: ['scallions'] }),
    ing('avocado', 'Avocado', 'produce', 160, 2, 8.5, 14.7, 6.7, { each: [136, 'avocado'] }),
    ing('banana', 'Banana', 'produce', 89, 1.1, 22.8, 0.3, 2.6, { each: [118, 'medium banana'] }),
    ing('apple', 'Apple', 'produce', 52, 0.3, 13.8, 0.2, 2.4, { each: [182, 'medium apple'] }),
    ing('berries', 'Berries (blueberry/strawberry/mixed)', 'produce', 50, 0.7, 12, 0.3, 2.5, { density: 0.63, aliases: ['blueberries', 'strawberries', 'raspberries', 'mixed berries', 'frozen berries'] }),
    ing('lemon-lime-juice', 'Lemon or lime juice', 'produce', 24, 0.4, 7.7, 0.2, 0.3, { density: 1.03, each: [30, 'fruit (juiced)'], aliases: ['lemon juice', 'lime juice'] }),
    ing('olive-oil', 'Olive oil', 'pantry', 884, 0, 0, 100, 0, { density: 0.91, aliases: ['avocado oil', 'oil'] }),
    ing('sesame-oil', 'Sesame oil', 'pantry', 884, 0, 0, 100, 0, { density: 0.92, allergens: ['sesame'] }),
    ing('honey', 'Honey', 'pantry', 304, 0.3, 82.4, 0, 0.2, { density: 1.42 }),
    ing('maple-syrup', 'Maple syrup', 'pantry', 260, 0, 67, 0.1, 0, { density: 1.32 }),
    ing('sf-syrup', 'Sugar-free syrup', 'pantry', 15, 0, 4, 0, 0, { density: 1.1, aliases: ['sugar free maple syrup'] }),
    ing('brown-sugar', 'Brown sugar', 'pantry', 380, 0.1, 98, 0, 0, { density: 0.93 }),
    ing('peanut-butter', 'Peanut butter', 'pantry', 588, 25, 20, 50, 6, { density: 1.08, allergens: ['peanut'] }),
    ing('pb-powder', 'Powdered peanut butter', 'pantry', 462, 46, 38, 11.5, 15, { density: 0.44, allergens: ['peanut'], aliases: ['powdered pb', 'pb2'] }),
    ing('cocoa', 'Cocoa powder, unsweetened', 'pantry', 228, 19.6, 57.9, 13.7, 37, { density: 0.37, aliases: ['black cocoa powder', 'unsweetened baking cocoa'] }),
    ing('choc-chips', 'Chocolate chips', 'pantry', 479, 4.2, 63.9, 30, 5.9, { density: 0.71, aliases: ['mini chocolate chips'] }),
    ing('sweetener-zero', 'Zero-calorie sweetener', 'pantry', 0, 0, 0, 0, 0, { density: 0.8, aliases: ['zero cal sweetener', 'monk fruit', 'erythritol', 'stevia'] }),
    ing('chia', 'Chia seeds', 'pantry', 486, 16.5, 42, 30.7, 34.4, { density: 0.81 }),
    ing('almonds', 'Almonds', 'pantry', 579, 21.2, 21.6, 49.9, 12.5, { allergens: ['treenut'] }),
    ing('soy-sauce', 'Soy sauce, reduced sodium', 'condiments', 53, 8.1, 4.9, 0.6, 0.8, { density: 1.08, allergens: ['soy', 'gluten'], aliases: ['soy sauce', 'light soy sauce', 'dark soy sauce'] }),
    ing('gochujang', 'Gochujang', 'condiments', 210, 4.6, 44, 1.6, 2, { density: 1.25, allergens: ['soy'] }),
    ing('sriracha', 'Sriracha', 'condiments', 93, 1.9, 19, 0.9, 2.2, { density: 1.1 }),
    ing('hot-sauce', 'Hot sauce (buffalo style)', 'condiments', 10, 0.5, 0.5, 0.5, 0, { density: 1.0, aliases: ['buffalo hot sauce', 'buffalo sauce'] }),
    ing('salsa', 'Salsa', 'condiments', 36, 1.5, 7, 0.2, 1.8, { density: 1.06 }),
    ing('marinara', 'Marinara / pizza sauce', 'condiments', 50, 1.4, 8, 1.5, 1.9, { density: 1.06, aliases: ['pizza sauce', 'marinara sauce'] }),
    ing('bbq-sauce-rs', 'BBQ sauce, reduced sugar', 'condiments', 80, 1, 18, 0.5, 0.5, { density: 1.1, aliases: ['bbq sauce'] }),
    ing('dijon', 'Mustard', 'condiments', 66, 4.4, 5.8, 4, 3.3, { density: 1.05, aliases: ['dijon mustard', 'yellow mustard'] }),
    ing('tomato-paste', 'Tomato paste', 'pantry', 82, 4.3, 18.9, 0.5, 4.1, { density: 1.1 }),
    ing('diced-tomatoes', 'Diced tomatoes, canned', 'pantry', 24, 1.1, 4.4, 0.2, 1.9, { density: 1.02 }),
    ing('broth', 'Chicken broth, low sodium', 'pantry', 6, 1, 0.4, 0.2, 0, { density: 1.0, aliases: ['chicken broth', 'low sodium chicken broth'] }),
    ing('coconut-milk-light', 'Coconut milk, light', 'pantry', 72, 0.6, 2.5, 6.8, 0, { density: 1.0 }),
    ing('corn', 'Corn kernels', 'frozen', 86, 3.3, 19, 1.4, 2.7, { density: 0.65, aliases: ['frozen corn'] }),
    ing('peas', 'Green peas', 'frozen', 81, 5.4, 14.5, 0.4, 5.1, { density: 0.6, aliases: ['frozen peas'] }),
    ing('mixed-veg', 'Mixed vegetables, frozen', 'frozen', 65, 2.9, 13, 0.5, 4, { density: 0.6, aliases: ['mixed veg', 'stir fry vegetables'] }),
    ing('cauli-rice', 'Cauliflower rice', 'frozen', 25, 1.9, 5, 0.3, 2, { density: 0.5 }),
    ing('edamame', 'Edamame, shelled', 'frozen', 121, 11.9, 8.9, 5.2, 5.2, { allergens: ['soy'] }),
    ing('plantain', 'Plantain', 'produce', 122, 1.3, 31.9, 0.4, 2.3, { each: [179, 'plantain'], aliases: ['plantains', 'green plantain'] }),
    ing('salt', 'Salt', 'condiments', 0, 0, 0, 0, 0, { density: 1.2, aliases: ['sea salt', 'kosher salt'] }),
    ing('spices', 'Dried spices & herbs (generic)', 'condiments', 290, 11, 55, 8, 30, { density: 0.5, aliases: ['paprika', 'smoked paprika', 'garlic powder', 'onion powder', 'cumin', 'oregano', 'chili powder', 'chilli flakes', 'black pepper', 'cinnamon', 'italian herbs', 'italian seasoning', 'taco seasoning', 'cajun seasoning', 'red pepper flakes', 'adobo', 'sazon', 'parsley', 'basil', 'dried basil', 'dried oregano', 'nutmeg', 'pumpkin spice'] }),
    ing('fresh-herbs', 'Fresh herbs (cilantro/parsley)', 'produce', 30, 2.5, 4, 0.6, 3, { density: 0.07, aliases: ['cilantro', 'fresh parsley', 'fresh cilantro'] }),
    ing('vanilla', 'Vanilla extract', 'pantry', 288, 0, 12.7, 0.1, 0, { density: 0.88 }),
    ing('baking-powder', 'Baking powder', 'pantry', 53, 0, 28, 0, 0.2, { density: 0.9 }),
    ing('pudding-mix-sf', 'Sugar-free pudding mix', 'pantry', 330, 0, 80, 0, 1, { density: 0.6, aliases: ['sugar free fat free pudding mix', 'sf/ff pudding mix'] })
  ];

  /* Convenience foods for quick-add, macro rescue and emergency meals.
     Typical label values per listed serving — estimates; replace with your own brands. */
  function food(id, name, serving, kcal, p, c, f, fiber, o) {
    o = o || {};
    return { id: id, name: name, brand: o.brand || '', serving: serving, n: { kcal: kcal, p: p, c: c, f: f, fiber: fiber }, storage: o.storage || 'cold', aisle: o.aisle || 'dairy',
      tags: o.tags || [], convenience: o.convenience !== false, allergens: o.allergens || [], sample: true, estimated: true };
  }
  D.foods = [
    food('f-rtd-shake', 'Protein shake, ready-to-drink', '1 bottle (11.5 fl oz)', 160, 30, 5, 3, 1, { storage: 'shelf', tags: ['shake'], allergens: ['dairy'], aisle: 'misc' }),
    food('f-whey-scoop', 'Protein powder shake with water', '1 scoop (31 g)', 124, 24, 2.5, 1.9, 0, { storage: 'shelf', tags: ['shake'], allergens: ['dairy'], aisle: 'misc' }),
    food('f-greek-cup', 'Greek yogurt cup, nonfat', '1 cup (150 g)', 90, 15, 6, 0, 0, { storage: 'cold', allergens: ['dairy'] }),
    food('f-skyr', 'Skyr / high-protein yogurt', '1 cup (150 g)', 110, 16, 9, 0, 0, { storage: 'cold', allergens: ['dairy'] }),
    food('f-cottage-cup', 'Cottage cheese cup 2%', '1 cup (113 g)', 90, 12, 5, 2.5, 0, { storage: 'cold', allergens: ['dairy'] }),
    food('f-string', 'Light string cheese', '1 stick (28 g)', 50, 6, 1, 2.5, 0, { storage: 'cold', allergens: ['dairy'] }),
    food('f-eggs-hb', 'Hard-boiled eggs', '2 eggs', 140, 12, 1, 10, 0, { storage: 'cold', allergens: ['egg'] }),
    food('f-turkey-deli', 'Deli turkey breast', '3 oz (85 g)', 90, 15, 3, 1.5, 0, { storage: 'cold', aisle: 'meat' }),
    food('f-rotisserie', 'Rotisserie chicken breast, skinless', '4 oz (113 g)', 185, 35, 0, 4, 0, { storage: 'cold', aisle: 'meat', tags: ['grocery-hot'] }),
    food('f-tuna-pouch', 'Tuna pouch', '1 pouch (2.6 oz)', 70, 17, 0, 0.5, 0, { storage: 'shelf', aisle: 'pantry', allergens: ['fish'] }),
    food('f-chicken-pouch', 'Chicken breast pouch', '1 pouch (2.6 oz)', 70, 15, 0, 1, 0, { storage: 'shelf', aisle: 'pantry' }),
    food('f-jerky', 'Beef jerky', '1 oz (28 g)', 80, 11, 6, 1, 0, { storage: 'shelf', aisle: 'pantry' }),
    food('f-protein-bar', 'Protein bar', '1 bar (60 g)', 200, 20, 22, 7, 8, { storage: 'shelf', aisle: 'misc', allergens: ['dairy'] }),
    food('f-edamame-cup', 'Edamame, shelled', '1 cup (155 g)', 190, 18, 13, 8, 8, { storage: 'cold', aisle: 'frozen', allergens: ['soy'] }),
    food('f-rice-cup', 'Microwave rice cup', '1 cup (125 g cooked)', 160, 3, 36, 0.5, 0.5, { storage: 'shelf', aisle: 'pantry' }),
    food('f-oatmeal-cup', 'Instant oatmeal packet', '1 packet (40 g)', 150, 5, 27, 3, 4, { storage: 'shelf', aisle: 'pantry' }),
    food('f-banana', 'Banana', '1 medium', 105, 1.3, 27, 0.4, 3.1, { storage: 'shelf', aisle: 'produce' }),
    food('f-apple', 'Apple', '1 medium', 95, 0.5, 25, 0.3, 4.4, { storage: 'shelf', aisle: 'produce' }),
    food('f-rice-cakes', 'Rice cakes', '2 cakes', 70, 1.4, 15, 0.5, 0.8, { storage: 'shelf', aisle: 'pantry' }),
    food('f-hummus-cup', 'Hummus snack cup', '1 cup (57 g)', 100, 4, 8, 6, 3, { storage: 'cold', aisle: 'dairy', allergens: ['sesame'] }),
    food('f-baby-carrots', 'Baby carrots', '1 cup (128 g)', 45, 1, 10, 0, 3.6, { storage: 'cold', aisle: 'produce' }),
    food('f-milk-uf', 'Ultra-filtered milk, fat-free', '1 cup (240 ml)', 80, 13, 6, 0, 0, { storage: 'cold', allergens: ['dairy'] }),
    food('f-sushi-pack', 'Grocery-store sushi roll (e.g. California)', '8 pieces', 300, 9, 50, 7, 3, { storage: 'cold', aisle: 'misc', allergens: ['fish', 'soy'] })
  ];

  /* Exercise library */
  function ex(id, name, group, o) {
    o = o || {};
    return { id: id, name: name, group: group, secondary: o.secondary || [], unilateral: !!o.uni, equipment: o.eq || '', repMin: o.min || 8, repMax: o.max || 12,
      increment: o.inc === undefined ? 5 : o.inc, e1rm: o.e1rm !== false, timed: !!o.timed, technique: o.tech || '', sample: true };
  }
  D.exercises = [
    ex('hip-thrust', 'Barbell hip thrust', 'glutes', { secondary: ['hamstrings'], eq: 'barbell + bench', min: 6, max: 12, inc: 10, tech: 'Chin tucked, ribs down, shins vertical at lockout; pause 1 s at the top.' }),
    ex('rdl', 'Romanian deadlift', 'hamstrings', { secondary: ['glutes', 'back'], eq: 'barbell or dumbbells', min: 6, max: 10, inc: 10, tech: 'Soft knees, push hips back, bar close to legs; stop when hips stop moving back.' }),
    ex('bss', 'Bulgarian split squat', 'quads', { secondary: ['glutes'], uni: true, eq: 'dumbbells + bench', min: 8, max: 12, inc: 5, tech: 'Slight forward torso lean and longer stance to bias glutes.' }),
    ex('squat', 'Back squat', 'quads', { secondary: ['glutes'], eq: 'barbell', min: 5, max: 8, inc: 5, tech: 'Brace, knees track over toes, hit consistent depth.' }),
    ex('goblet-squat', 'Goblet squat', 'quads', { secondary: ['glutes'], eq: 'dumbbell', min: 8, max: 15, inc: 5 }),
    ex('leg-press-glute', 'Leg press (glute-biased, high/wide feet)', 'glutes', { secondary: ['quads'], eq: 'machine', min: 10, max: 15, inc: 10, tech: 'Feet high and slightly wide; full depth without the low back rounding.' }),
    ex('step-up', 'Step-up', 'glutes', { secondary: ['quads'], uni: true, eq: 'dumbbells + box', min: 8, max: 12, inc: 5, tech: 'Drive through the heel of the working leg; minimize push from the back leg.' }),
    ex('cable-kickback', 'Cable glute kickback', 'glutes', { uni: true, eq: 'cable', min: 12, max: 20, inc: 2.5 }),
    ex('hip-abduction', 'Hip abduction (machine)', 'glutes', { eq: 'machine', min: 12, max: 25, inc: 5, tech: 'Lean forward slightly to bias upper glutes.' }),
    ex('back-ext', '45° back extension (glute-biased)', 'glutes', { secondary: ['hamstrings'], eq: 'roman chair', min: 10, max: 20, inc: 5, tech: 'Round upper back slightly, toes out, squeeze glutes to rise.' }),
    ex('ham-curl', 'Seated hamstring curl', 'hamstrings', { eq: 'machine', min: 10, max: 15, inc: 5 }),
    ex('walking-lunge', 'Walking lunge', 'quads', { secondary: ['glutes'], uni: true, eq: 'dumbbells', min: 10, max: 16, inc: 5 }),
    ex('lat-pulldown', 'Lat pulldown', 'back', { eq: 'cable', min: 8, max: 12, inc: 5 }),
    ex('cable-row', 'Seated cable row', 'back', { eq: 'cable', min: 10, max: 12, inc: 5 }),
    ex('assisted-pullup', 'Assisted pull-up', 'back', { eq: 'machine / band', min: 6, max: 10, inc: -5, e1rm: false, tech: 'Log the assistance as a negative weight (e.g. −40).' }),
    ex('db-bench', 'Dumbbell bench press', 'chest', { secondary: ['shoulders', 'arms'], eq: 'dumbbells', min: 8, max: 12, inc: 5 }),
    ex('push-up', 'Push-up', 'chest', { eq: 'bodyweight', min: 6, max: 15, inc: 0, e1rm: false }),
    ex('db-ohp', 'Dumbbell shoulder press', 'shoulders', { secondary: ['arms'], eq: 'dumbbells', min: 8, max: 12, inc: 5 }),
    ex('lateral-raise', 'Lateral raise', 'shoulders', { eq: 'dumbbells', min: 12, max: 20, inc: 2.5 }),
    ex('face-pull', 'Face pull', 'shoulders', { secondary: ['back'], eq: 'cable', min: 12, max: 20, inc: 2.5 }),
    ex('biceps-curl', 'Dumbbell biceps curl', 'arms', { eq: 'dumbbells', min: 10, max: 15, inc: 2.5 }),
    ex('triceps-pushdown', 'Triceps pushdown', 'arms', { eq: 'cable', min: 10, max: 15, inc: 2.5 }),
    ex('cable-crunch', 'Cable crunch', 'core', { eq: 'cable', min: 10, max: 15, inc: 5 }),
    ex('dead-bug', 'Dead bug', 'core', { eq: 'bodyweight', min: 8, max: 12, inc: 0, e1rm: false }),
    ex('plank', 'Plank (seconds)', 'core', { eq: 'bodyweight', min: 30, max: 60, inc: 0, e1rm: false, timed: true }),
    ex('hanging-knee-raise', 'Hanging knee raise', 'core', { eq: 'pull-up bar', min: 8, max: 15, inc: 0, e1rm: false }),
    ex('pallof', 'Pallof press', 'core', { eq: 'cable', min: 10, max: 12, inc: 2.5, e1rm: false })
  ];

  function tpl(id, name, dayType, items) {
    return { id: id, name: name, dayType: dayType, sample: true, items: items.map((x) => ({ exerciseId: x[0], sets: x[1], repMin: x[2], repMax: x[3], restSec: x[4] || 90 })) };
  }
  D.templates = [
    tpl('t-glute-strength', 'Lower — Glute strength', 'lower', [['hip-thrust', 4, 6, 10, 150], ['squat', 3, 5, 8, 150], ['bss', 3, 8, 12, 90], ['hip-abduction', 3, 12, 25, 60], ['cable-crunch', 3, 10, 15, 60]]),
    tpl('t-upper-a', 'Upper A', 'upper', [['lat-pulldown', 3, 8, 12, 90], ['db-bench', 3, 8, 12, 90], ['cable-row', 3, 10, 12, 90], ['db-ohp', 3, 8, 12, 90], ['lateral-raise', 3, 12, 20, 60], ['dead-bug', 3, 8, 12, 45]]),
    tpl('t-posterior', 'Lower — Posterior chain', 'lower', [['rdl', 4, 6, 10, 150], ['back-ext', 3, 10, 20, 90], ['ham-curl', 3, 10, 15, 75], ['step-up', 3, 8, 12, 90], ['plank', 3, 30, 60, 45]]),
    tpl('t-upper-b', 'Upper B', 'upper', [['assisted-pullup', 3, 6, 10, 120], ['db-ohp', 3, 8, 12, 90], ['cable-row', 3, 10, 12, 90], ['face-pull', 3, 12, 20, 60], ['biceps-curl', 2, 10, 15, 60], ['triceps-pushdown', 2, 10, 15, 60], ['pallof', 3, 10, 12, 45]]),
    tpl('t-glute-hyp', 'Lower — Glute hypertrophy', 'lower', [['hip-thrust', 3, 10, 15, 90], ['leg-press-glute', 3, 10, 15, 90], ['walking-lunge', 3, 10, 16, 90], ['cable-kickback', 3, 12, 20, 45], ['hip-abduction', 3, 15, 25, 45], ['hanging-knee-raise', 3, 8, 15, 60]])
  ];

  // index = day of week (0 Sunday)
  D.schedule = [
    { dow: 0, dayType: 'recovery', templateId: null, label: 'Active recovery or rest', commute: false },
    { dow: 1, dayType: 'lower', templateId: 't-glute-strength', label: 'Lower body — glute strength', commute: false },
    { dow: 2, dayType: 'upper', templateId: 't-upper-a', label: 'Upper body', commute: false },
    { dow: 3, dayType: 'lower', templateId: 't-posterior', label: 'Lower body — posterior chain', commute: false },
    { dow: 4, dayType: 'upper', templateId: 't-upper-b', label: 'Upper body', commute: false },
    { dow: 5, dayType: 'lower', templateId: 't-glute-hyp', label: 'Lower body — glute hypertrophy', commute: false },
    { dow: 6, dayType: 'recovery', templateId: null, label: 'Active recovery / ~3-mile run', commute: false }
  ];

  D.DAY_TYPES = { lower: 'Lower body / glute', upper: 'Upper body', recovery: 'Active recovery / cardio' };
  D.DAY_SHORT = { lower: 'Lower', upper: 'Upper', recovery: 'Recovery' };
  D.GOAL_MODES = { recomp: 'Body recomposition', fatloss: 'Controlled fat loss', glutes: 'Glute-focused muscle growth', maintain: 'Maintenance', reverse: 'Gradual post-deficit calorie increase' };
  D.SLOTS = ['breakfast', 'pre', 'lunch', 'snack', 'post', 'dinner'];
  D.SLOT_LABEL = { breakfast: 'Breakfast', pre: 'Pre-workout', lunch: 'Lunch', snack: 'Snacks', post: 'Post-workout', dinner: 'Dinner' };
  D.AISLES = { produce: 'Produce', meat: 'Meat & seafood', dairy: 'Dairy & refrigerated', pantry: 'Pantry & grains', frozen: 'Frozen foods', condiments: 'Seasonings & condiments', misc: 'Supplements & miscellaneous' };
  D.AISLE_KEYWORDS = [
    ['meat', /chicken|turkey|beef|steak|sirloin|pork|bacon|sausage|ham\b|shrimp|prawn|salmon|cod|tilapia|fish|pepperoni|meatball|jerky|topside|brisket|tenders/i],
    ['dairy', /egg|yogurt|milk|cheese|mozzarella|cheddar|parmesan|parmigiano|feta|cream|butter|cottage|skyr|provolone|laughing cow|tortilla|wrap|lavash|tofu|hummus/i],
    ['frozen', /frozen|ice\b|cauliflower rice|edamame|peas\b|corn\b|mixed veg/i],
    ['produce', /lettuce|romaine|spinach|kale|cabbage|onion|garlic|ginger|pepper(?!oni| flakes|corn)|jalape|tomato|cucumber|zucchini|carrot|broccoli|cauliflower|mushroom|avocado|banana|apple|berr|lemon|lime|orange|mango|pineapple|cilantro|parsley|basil|dill|mint|potato|plantain|celery|squash|pumpkin(?! spice)|\bfruit\b|fresh herb|\bherbs?\b|scallion|green onion|pickle/i],
    ['misc', /protein powder|whey|casein|vegan protein|collagen|creatine|cookie butter powder|pescience|flex brands|supplement/i],
    ['condiments', /salt|pepper flakes|black pepper|paprika|cumin|oregano|cinnamon|nutmeg|seasoning|spice|powder|sauce|sriracha|ketchup|mustard|mayo|vinegar|soy|gochujang|salsa|dressing|syrup|honey|extract|herbs|chili|chilli|adobo|sazon|marinade|paste/i],
    ['pantry', /.*/]
  ];
  D.CATEGORIES = [
    ['glute-fuel', 'High-carb glute fuel'], ['lean-protein', 'Lean high-protein'], ['recovery', 'Lower-carb recovery'], ['dessert', 'High-protein desserts'],
    ['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snack', 'Snacks'], ['pre-workout', 'Pre-workout'], ['post-workout', 'Post-workout'],
    ['no-cook', 'No-cook'], ['microwave', 'Microwave-friendly'], ['commute', 'Commute-friendly'], ['freezer', 'Freezer-friendly'], ['budget', 'Budget-friendly'], ['under-30', 'Under 30 minutes'], ['component', 'Sauces & components']
  ];
  D.FEEDBACK_DIMS = [['taste', 'Taste'], ['texture', 'Texture'], ['portion', 'Portion satisfaction'], ['satiety', 'Fullness & satiety'], ['ease', 'Ease of preparation'], ['affordability', 'Ingredient affordability'], ['reheat', 'Reheating quality'], ['portability', 'Portability'], ['mealprep', 'Meal-prep suitability']];
  D.FEEDBACK_TAGS = ['Too bland', 'Too dry', 'Too spicy', 'Too sweet', 'Not filling enough', 'Too heavy', 'Too expensive', 'Too much preparation', "Doesn't reheat well", 'Gets boring quickly', 'Loved the flavor', 'Excellent for meal prep', 'Restaurant quality', 'Perfect portion', 'Worth making again'];
  D.RATING_LABEL = { 0: 'Haven’t tried', 1: 'Never again', 2: 'Didn’t enjoy', 3: 'Decent', 4: 'Really enjoyed', 5: 'Obsessed' };
  D.PLAN_MODES = { comfort: 'Comfort Week', balanced: 'Balanced Rotation', foodie: 'Foodie Week', budget: 'Budget Week', busy: 'Busy Week', mealprep: 'Meal Prep Week', surprise: 'Surprise Me', restaurant: 'Restaurant at Home' };
  D.REPLACE_REASONS = { craving: 'I’m craving something different', recent: 'I’ve eaten this too recently', ingredients: 'I don’t have the ingredients', time: 'I don’t have time to cook', expensive: 'It’s too expensive', disliked: 'I didn’t enjoy it last time', filling: 'I want something more filling', sweet: 'I want something sweet', savory: 'I want something savory' };
  D.ALLERGENS = { dairy: 'Dairy', egg: 'Egg', fish: 'Fish', shellfish: 'Shellfish', peanut: 'Peanut', treenut: 'Tree nuts', soy: 'Soy', gluten: 'Gluten / wheat', sesame: 'Sesame' };
  // keyword patterns used to detect allergens in free-text ingredient names (imported recipes)
  D.ALLERGEN_PATTERNS = {
    dairy: /milk(?! chocolate chips)|cheese|yogurt|yoghurt|butter(?!nut| powder| spray)|cream|whey|casein|mozzarella|cheddar|parmesan|parmigiano|feta|ricotta|skyr|provolone|laughing cow|ghee/i,
    egg: /\begg|mayo|meringue/i, fish: /salmon|tuna|cod\b|tilapia|fish|anchov|halibut|mahi/i, shellfish: /shrimp|prawn|crab|lobster|scallop|mussel|clam|oyster sauce/i,
    peanut: /peanut|\bpb\b|pb2|powdered pb|pb party/i, treenut: /almond|cashew|pecan|walnut|pistachio|hazelnut|macadamia|coconut/i, soy: /soy|tofu|edamame|miso|tempeh/i,
    gluten: /flour(?! tortilla free)|bread|tortilla|pasta|macaroni|noodle|wrap|bun\b|buns|panko|cracker|pita|bagel|muffin|ramen|orzo|couscous|soy sauce|biscuit|brioche|lavash|graham|oreo|cereal|wheat/i, sesame: /sesame|tahini|hummus/i
  };
  D.MUSCLES = { glutes: 'Glutes', hamstrings: 'Hamstrings', quads: 'Quads', back: 'Back', chest: 'Chest', shoulders: 'Shoulders', arms: 'Arms', core: 'Core' };

  SP.D = D;
})(window.SP = window.SP || {});
