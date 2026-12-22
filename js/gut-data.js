// Gut Reset Week data: recipes, home ferments and fermenting safety notes.
// A gut reset, not a detox: real meals, enough energy and protein, about 30 different plants a week,
// fibre, polyphenols and a small fermented food every day.
// The 40 recipes (10 per slot) are kept simple and cheap: at most 5 ingredients (6 for dinners), drawn from
// one shared core of about 40 everyday foods, so a week's meals use up the same packs instead of 50+ items.
// Salt, black pepper and water are not listed. Ingredient names are spelled the same in every recipe.
// Ingredient row: [name, qty, unit, shopCat]  shopCat one of: 'fv','dairy','meat','sea','pantry','bread'

const R = (id, name, slot, mins, tags, ferment, ingredients, steps, prep = '') => ({
  id, name, slot, mins, tags, ferment,
  ingredients: ingredients.map(([name, qty, unit, cat]) => ({ name, qty, unit, cat })),
  steps, prep,
});

export const GUT_RECIPES = [
  // ---------------- BREAKFASTS ----------------
  R('gb-oats-kefir', 'Kefir overnight oats with banana & chia', 'breakfast', 5, ['weekday', 'prep'], 'Kefir', [
    ['Rolled oats', 50, 'g', 'bread'],
    ['Kefir', 150, 'ml', 'dairy'],
    ['Chia seeds', 1, 'tbsp', 'pantry'],
    ['Banana', 1, '', 'fv'],
    ['Cinnamon', 1, 'pinch', 'pantry'],
  ], [
    "Mix the oats, chia seeds, cinnamon and kefir in a jar.",
    "Close the lid and leave in the fridge overnight.",
    "In the morning stir and top with the sliced banana.",
    "Days 1–3: use half kefir, half water if your tummy is new to kefir.",
  ], 'Make 2 jars on Sunday; add the banana on the day.'),

  R('gb-eggs-kraut', 'Rye toast with eggs, spinach, tomato & sauerkraut', 'breakfast', 12, ['weekday'], 'Sauerkraut', [
    ['Egg', 2, '', 'dairy'],
    ['Rye bread', 1, 'slice', 'bread'],
    ['Spinach', 1, 'handful', 'fv'],
    ['Tomato', 1, '', 'fv'],
    ['Sauerkraut', 2, 'tbsp', 'fv'],
  ], [
    "Toast the rye bread.",
    "Wilt the spinach in a non-stick pan, then push it to the side.",
    "Scramble or fry the eggs in the same pan.",
    "Pile the spinach, eggs and sliced tomato on the toast.",
    "Serve the sauerkraut on the side (not heated, so the live cultures survive).",
  ]),

  R('gb-yoghurt-bowl', 'Yoghurt bowl with orange, toasted oats & seeds', 'breakfast', 5, ['weekday'], 'Yoghurt', [
    ['Yoghurt', 200, 'g', 'dairy'],
    ['Orange', 1, '', 'fv'],
    ['Rolled oats', 30, 'g', 'bread'],
    ['Sunflower seeds', 1, 'tbsp', 'pantry'],
    ['Chia seeds', 1, 'tsp', 'pantry'],
  ], [
    "Toast the oats and sunflower seeds in a dry pan for 3 minutes.",
    "Spoon plain yoghurt (with live cultures) into a bowl.",
    "Top with the peeled, chopped orange, the toasted mix and the chia seeds.",
  ], 'Toast a big batch of oats and seeds and keep it in a jar.'),

  R('gb-amasi-bircher', 'Amasi bircher with apple, raisins & cinnamon', 'breakfast', 5, ['weekday', 'prep'], 'Amasi', [
    ['Rolled oats', 50, 'g', 'bread'],
    ['Amasi', 150, 'ml', 'dairy'],
    ['Apple', 1, '', 'fv'],
    ['Raisins', 1, 'tbsp', 'pantry'],
    ['Cinnamon', 1, 'pinch', 'pantry'],
  ], [
    "Grate the apple (skin on) into a jar.",
    "Stir in the oats, raisins, cinnamon and amasi.",
    "Leave in the fridge overnight, or at least 20 minutes.",
  ], 'Make 2 jars on Sunday; they keep 2 days.'),

  R('gb-tofu-scramble', 'Turmeric egg scramble with spinach & kimchi on rye', 'breakfast', 10, ['weekday'], 'Kimchi', [
    ['Egg', 2, '', 'dairy'],
    ['Spinach', 1, 'handful', 'fv'],
    ['Turmeric', 1, 'pinch', 'pantry'],
    ['Rye bread', 1, 'slice', 'bread'],
    ['Kimchi', 2, 'tbsp', 'fv'],
  ], [
    "Toast the rye bread.",
    "Whisk the eggs with the turmeric, a pinch of salt and black pepper.",
    "Wilt the spinach in a non-stick pan, add the eggs and stir gently until just set.",
    "Spoon onto the toast and top with the kimchi (not heated).",
  ]),

  R('gb-shakshuka', 'Chickpea shakshuka with yoghurt', 'breakfast', 25, ['prep'], 'Yoghurt', [
    ['Chopped tomatoes', 0.5, 'tin', 'pantry'],
    ['Chickpeas', 0.5, 'tin', 'pantry'],
    ['Cumin', 1, 'tsp', 'pantry'],
    ['Egg', 2, '', 'dairy'],
    ['Yoghurt', 2, 'tbsp', 'dairy'],
  ], [
    "Toast the cumin in a small pan for 30 seconds.",
    "Add the chopped tomatoes and drained chickpeas and simmer for 10 minutes until thick.",
    "Make 2 hollows, crack in the eggs, cover and cook for 5–7 minutes until the whites set.",
    "Season and serve with a spoon of cold yoghurt on top.",
  ], 'Make the tomato-chickpea sauce on Sunday; it keeps 3 days.'),

  R('gb-green-smoothie', 'Kefir smoothie with banana, spinach & peanut butter', 'breakfast', 5, ['weekday'], 'Kefir', [
    ['Kefir', 200, 'ml', 'dairy'],
    ['Banana', 1, '', 'fv'],
    ['Spinach', 1, 'handful', 'fv'],
    ['Rolled oats', 2, 'tbsp', 'bread'],
    ['Peanut butter', 1, 'tbsp', 'pantry'],
  ], [
    "Put everything in a blender with a few ice cubes.",
    "Blend until smooth; add a splash of water if it's too thick.",
    "Tip: freeze ripe bananas in pieces for a colder, thicker smoothie.",
  ]),

  R('gb-sweet-potato-hash', 'Sweet potato & onion hash with eggs', 'breakfast', 30, [], null, [
    ['Sweet potato', 1, '', 'fv'],
    ['Onion', 0.5, '', 'fv'],
    ['Olive oil', 1, 'tbsp', 'pantry'],
    ['Spinach', 1, 'handful', 'fv'],
    ['Egg', 2, '', 'dairy'],
  ], [
    "Dice the sweet potato (skin on) and the onion.",
    "Fry in the olive oil over medium heat for 15 minutes, stirring now and then, until soft and golden.",
    "Stir in the spinach until wilted.",
    "Make 2 hollows, crack in the eggs, cover and cook for 4–5 minutes. Season and serve.",
  ]),

  R('gb-salmon-rye', 'Rye toast with smashed butter beans, tomato & lemon yoghurt', 'breakfast', 10, ['weekday'], 'Yoghurt', [
    ['Rye bread', 2, 'slice', 'bread'],
    ['Butter beans', 0.5, 'tin', 'pantry'],
    ['Tomato', 1, '', 'fv'],
    ['Lemon', 0.25, '', 'fv'],
    ['Yoghurt', 2, 'tbsp', 'dairy'],
  ], [
    "Toast the rye bread.",
    "Drain the butter beans and smash them with a fork, a squeeze of lemon, salt and pepper.",
    "Mix the yoghurt with a little lemon juice.",
    "Spread the beans on the toast, top with sliced tomato and a spoon of lemon yoghurt.",
  ]),

  R('gb-oat-pancakes', 'Oat & banana pancakes with yoghurt', 'breakfast', 25, [], 'Yoghurt', [
    ['Rolled oats', 50, 'g', 'bread'],
    ['Banana', 1, '', 'fv'],
    ['Egg', 2, '', 'dairy'],
    ['Cinnamon', 1, 'pinch', 'pantry'],
    ['Yoghurt', 3, 'tbsp', 'dairy'],
  ], [
    "Blend the oats, banana, eggs and cinnamon into a thick batter.",
    "Cook small pancakes in a hot non-stick pan, about 2 minutes a side.",
    "Serve warm with the yoghurt on top.",
  ]),

  // ---------------- LUNCHES ----------------
  R('gl-lentil-jar', 'Lentil, roast butternut & sauerkraut jar salad', 'lunch', 10, ['weekday', 'prep'], 'Sauerkraut', [
    ['Brown lentils', 0.5, 'tin', 'pantry'],
    ['Butternut', 150, 'g', 'fv'],
    ['Spinach', 1, 'handful', 'fv'],
    ['Olive oil', 1, 'tbsp', 'pantry'],
    ['Sauerkraut', 2, 'tbsp', 'fv'],
  ], [
    "Roast cubed butternut with half the olive oil at 200 °C for 25 minutes (do this on Sunday).",
    "Layer in a jar: drained lentils, butternut, spinach, then the sauerkraut on top.",
    "Drizzle with the rest of the olive oil, season and shake into a bowl to eat.",
  ], 'Roast a whole tray of butternut on Sunday for jars and the curry.'),

  R('gl-chicken-kimchi-bowl', 'Chicken, brown rice & kimchi bowl', 'lunch', 15, ['weekday', 'prep'], 'Kimchi', [
    ['Chicken', 120, 'g', 'meat'],
    ['Brown rice', 60, 'g', 'pantry'],
    ['Carrot', 1, '', 'fv'],
    ['Cabbage', 1, 'handful', 'fv'],
    ['Kimchi', 2, 'tbsp', 'fv'],
  ], [
    "Cook the rice (or use rice cooked on Sunday).",
    "Pan-fry the chicken, seasoned, for 6–7 minutes a side until cooked through, then slice.",
    "Grate the carrot and finely shred the cabbage.",
    "Build the bowl: rice, chicken, carrot and cabbage, with the kimchi on top.",
  ], 'Cook a pot of brown rice and a few chicken fillets on Sunday.'),

  R('gl-tuna-butter-bean', 'Tuna & butter bean salad with lemon & fermented carrots', 'lunch', 10, ['weekday'], 'Fermented carrots', [
    ['Tuna', 1, 'tin', 'sea'],
    ['Butter beans', 0.5, 'tin', 'pantry'],
    ['Tomato', 1, '', 'fv'],
    ['Lemon', 0.5, '', 'fv'],
    ['Fermented carrots', 3, 'tbsp', 'fv'],
  ], [
    "Drain the tuna and butter beans and tip into a bowl.",
    "Add the chopped tomato and the fermented carrots.",
    "Squeeze over the lemon, season with salt and black pepper, and toss.",
  ]),

  R('gl-miso-soup', 'Kimchi, egg & brown rice soup with spinach', 'lunch', 15, ['weekday'], 'Kimchi', [
    ['Brown rice', 50, 'g', 'pantry'],
    ['Garlic', 1, 'clove', 'fv'],
    ['Spinach', 1, 'handful', 'fv'],
    ['Egg', 1, '', 'dairy'],
    ['Kimchi', 2, 'tbsp', 'fv'],
  ], [
    "Bring 400 ml water to the boil with the crushed garlic and a pinch of salt.",
    "Add cooked brown rice (from Sunday) and the spinach and simmer for 2 minutes.",
    "Stir in the beaten egg so it sets in ribbons.",
    "Take off the heat and let it cool a little before adding the kimchi, so the live cultures survive.",
  ]),

  R('gl-sardine-rye', 'Sardines on rye with tomato, lemon & sauerkraut', 'lunch', 10, ['weekday'], 'Sauerkraut', [
    ['Rye bread', 2, 'slice', 'bread'],
    ['Sardines', 1, 'tin', 'sea'],
    ['Tomato', 1, '', 'fv'],
    ['Lemon', 0.25, '', 'fv'],
    ['Sauerkraut', 2, 'tbsp', 'fv'],
  ], [
    "Toast the rye bread.",
    "Top with sliced tomato, then the sardines.",
    "Squeeze over lemon, add black pepper and serve with the sauerkraut on the side.",
  ]),

  R('gl-tzatziki-pita', 'Chickpea wraps with garlic yoghurt & cabbage', 'lunch', 10, ['weekday'], 'Yoghurt', [
    ['Tortillas', 2, '', 'bread'],
    ['Chickpeas', 0.5, 'tin', 'pantry'],
    ['Yoghurt', 3, 'tbsp', 'dairy'],
    ['Garlic', 1, 'clove', 'fv'],
    ['Cabbage', 1, 'handful', 'fv'],
  ], [
    "Mix the yoghurt with the grated garlic and a pinch of salt.",
    "Drain the chickpeas and lightly crush with a fork.",
    "Warm the tortillas, spread with garlic yoghurt, add the chickpeas and shredded cabbage, and roll up.",
  ]),

  R('gl-quinoa-bean-hike', 'Brown rice, chickpea & carrot salad', 'lunch', 15, ['weekday', 'prep', 'hike'], null, [
    ['Brown rice', 60, 'g', 'pantry'],
    ['Chickpeas', 0.5, 'tin', 'pantry'],
    ['Carrot', 1, '', 'fv'],
    ['Lemon', 0.5, '', 'fv'],
    ['Olive oil', 1, 'tbsp', 'pantry'],
  ], [
    "Use brown rice cooked on Sunday and chilled.",
    "Mix with the drained chickpeas and grated carrot.",
    "Dress with lemon juice, olive oil, salt and pepper.",
    "Hike tip: pack it cold from the fridge in a sealed tub; no mayo or dairy, so it travels well for a few hours.",
  ], 'Cook and cool the rice on Sunday.'),

  R('gl-chickpea-wrap-hike', 'Smashed butter bean, carrot & cumin wraps', 'lunch', 10, ['weekday', 'hike'], null, [
    ['Tortillas', 2, '', 'bread'],
    ['Butter beans', 0.5, 'tin', 'pantry'],
    ['Carrot', 1, '', 'fv'],
    ['Lemon', 0.25, '', 'fv'],
    ['Cumin', 0.5, 'tsp', 'pantry'],
  ], [
    "Drain the butter beans and smash with the lemon juice, cumin, salt and pepper.",
    "Spread over the tortillas and top with grated carrot.",
    "Roll tightly and wrap in foil or wax wrap; packs well without a fridge for a few hours.",
  ]),

  R('gl-pb-date-sandwich-hike', 'Peanut butter, banana & raisin rye sandwich', 'lunch', 5, ['weekday', 'hike'], null, [
    ['Rye bread', 2, 'slice', 'bread'],
    ['Peanut butter', 1.5, 'tbsp', 'pantry'],
    ['Banana', 1, '', 'fv'],
    ['Raisins', 1, 'tbsp', 'pantry'],
    ['Cinnamon', 1, 'pinch', 'pantry'],
  ], [
    "Spread both slices with peanut butter.",
    "Add sliced banana, raisins and a pinch of cinnamon, then close the sandwich.",
    "Wrap tightly; it keeps well in a backpack all morning.",
  ]),

  R('gl-egg-potato-salad', 'Egg, potato & spinach salad with kefir-lemon dressing', 'lunch', 25, ['weekday', 'prep'], 'Kefir', [
    ['Potato', 2, '', 'fv'],
    ['Egg', 2, '', 'dairy'],
    ['Spinach', 1, 'handful', 'fv'],
    ['Kefir', 3, 'tbsp', 'dairy'],
    ['Lemon', 0.25, '', 'fv'],
  ], [
    "Boil the potatoes (skin on, cubed) for 15 minutes, adding the eggs for the last 9 minutes.",
    "Cool, then peel and quarter the eggs.",
    "Whisk the kefir with lemon juice, salt and pepper.",
    "Toss the potatoes and spinach with the dressing and top with the eggs. Cooling the potatoes adds resistant starch, which feeds good gut bacteria.",
  ], 'Boil potatoes and eggs on Sunday; they keep 3 days in the fridge.'),

  // ---------------- DINNERS (2 portions: tonight + leftover) ----------------
  R('gd-salmon-tray', 'Sheet-pan hake, sweet potato & cabbage with kimchi', 'dinner', 30, ['weekday', 'recovery'], 'Kimchi', [
    ['Hake', 300, 'g', 'sea'],
    ['Sweet potato', 2, '', 'fv'],
    ['Cabbage', 0.25, 'head', 'fv'],
    ['Olive oil', 1, 'tbsp', 'pantry'],
    ['Lemon', 0.5, '', 'fv'],
    ['Kimchi', 4, 'tbsp', 'fv'],
  ], [
    "Heat the oven to 220 °C. Cube the sweet potato (skin on), toss with half the oil and roast for 12 minutes.",
    "Add the cabbage cut into wedges and the hake, drizzle with the rest of the oil, season and add lemon slices.",
    "Roast for another 12–15 minutes until the fish flakes.",
    "Serve with the kimchi on the side. Pack the second portion for tomorrow.",
  ]),

  R('gd-chicken-stirfry', 'Chicken, cabbage & carrot stir-fry with brown rice & kimchi', 'dinner', 25, ['weekday'], 'Kimchi', [
    ['Brown rice', 120, 'g', 'pantry'],
    ['Chicken', 300, 'g', 'meat'],
    ['Cabbage', 0.25, 'head', 'fv'],
    ['Carrot', 2, '', 'fv'],
    ['Olive oil', 1, 'tbsp', 'pantry'],
    ['Kimchi', 4, 'tbsp', 'fv'],
  ], [
    "Cook the rice (or reheat rice cooked on Sunday).",
    "Slice the chicken into strips and stir-fry in the hot oil for 5–6 minutes until cooked.",
    "Add the shredded cabbage and sliced carrot and stir-fry for 3–4 minutes; they should still have crunch.",
    "Season and serve on the rice with the kimchi on top (off the heat).",
  ]),

  R('gd-lentil-dahl', 'Red lentil & spinach dahl with yoghurt', 'dinner', 30, ['weekday', 'prep'], 'Yoghurt', [
    ['Onion', 1, '', 'fv'],
    ['Garlic', 2, 'clove', 'fv'],
    ['Cumin', 2, 'tsp', 'pantry'],
    ['Red lentils', 150, 'g', 'pantry'],
    ['Spinach', 2, 'handful', 'fv'],
    ['Yoghurt', 4, 'tbsp', 'dairy'],
  ], [
    "Soften the chopped onion and garlic in a pot with a splash of water for 5 minutes.",
    "Add the cumin and cook for 1 minute.",
    "Add the rinsed lentils and 600 ml water and simmer for 18–20 minutes, stirring, until soft.",
    "Stir in the spinach to wilt, season, and serve with a spoon of yoghurt on top.",
  ], 'Doubles easily and freezes well.'),

  R('gd-hake-tacos', 'Hake tacos with cabbage slaw & lemon yoghurt', 'dinner', 25, ['weekday'], 'Yoghurt', [
    ['Hake', 300, 'g', 'sea'],
    ['Cumin', 1, 'tsp', 'pantry'],
    ['Tortillas', 4, '', 'bread'],
    ['Cabbage', 0.25, 'head', 'fv'],
    ['Lemon', 1, '', 'fv'],
    ['Yoghurt', 4, 'tbsp', 'dairy'],
  ], [
    "Season the hake with the cumin, salt and pepper and pan-fry for 3–4 minutes a side.",
    "Finely shred the cabbage and toss with half the lemon juice and a pinch of salt.",
    "Mix the yoghurt with the rest of the lemon juice.",
    "Warm the tortillas, then fill with flaked hake, slaw and lemon yoghurt.",
  ]),

  R('gd-beef-bean-chilli', 'Chicken & lentil chilli with sweet potato & amasi', 'dinner', 40, ['prep', 'recovery'], 'Amasi', [
    ['Chicken', 250, 'g', 'meat'],
    ['Cumin', 2, 'tsp', 'pantry'],
    ['Chopped tomatoes', 1, 'tin', 'pantry'],
    ['Brown lentils', 1, 'tin', 'pantry'],
    ['Sweet potato', 2, '', 'fv'],
    ['Amasi', 4, 'tbsp', 'dairy'],
  ], [
    "Cut the chicken into small pieces and brown in a pot for 5 minutes.",
    "Add the cumin, chopped tomatoes, drained lentils and the cubed sweet potato with 150 ml water.",
    "Simmer, covered, for 25–30 minutes until the sweet potato is soft.",
    "Season and serve with a spoon of cold amasi on top.",
  ], 'Make on Sunday; it tastes even better the next day and freezes well.'),

  R('gd-lamb-kofta', 'Hake & potato fishcakes with spinach & lemon yoghurt', 'dinner', 40, ['recovery'], 'Yoghurt', [
    ['Potato', 3, '', 'fv'],
    ['Hake', 300, 'g', 'sea'],
    ['Egg', 1, '', 'dairy'],
    ['Lemon', 0.5, '', 'fv'],
    ['Spinach', 2, 'handful', 'fv'],
    ['Yoghurt', 4, 'tbsp', 'dairy'],
  ], [
    "Boil the peeled, cubed potatoes for 15 minutes, then drain and mash.",
    "Poach the hake in a little water for 5 minutes, drain and flake into the mash.",
    "Add the egg, lemon zest, salt and pepper, shape into 6 cakes and pan-fry for 3–4 minutes a side.",
    "Wilt the spinach in the same pan and serve with yoghurt mixed with lemon juice.",
  ]),

  R('gd-tempeh-peanut-curry', 'Chickpea, butternut & spinach peanut curry', 'dinner', 30, ['weekday', 'prep'], null, [
    ['Cumin', 2, 'tsp', 'pantry'],
    ['Chopped tomatoes', 1, 'tin', 'pantry'],
    ['Peanut butter', 2, 'tbsp', 'pantry'],
    ['Butternut', 300, 'g', 'fv'],
    ['Chickpeas', 1, 'tin', 'pantry'],
    ['Spinach', 2, 'handful', 'fv'],
  ], [
    "Toast the cumin in a pot for 30 seconds.",
    "Add the chopped tomatoes, peanut butter and 200 ml water and stir until smooth.",
    "Add the cubed butternut and drained chickpeas and simmer, covered, for 20 minutes until soft.",
    "Stir in the spinach, season, and serve on its own or with leftover brown rice.",
  ], 'Freezes well; use roasted butternut from Sunday to make it faster.'),

  R('gd-prawn-pasta', 'Butternut & red lentil soup with rye toast', 'dinner', 30, ['weekday'], null, [
    ['Onion', 1, '', 'fv'],
    ['Garlic', 2, 'clove', 'fv'],
    ['Cumin', 1, 'tsp', 'pantry'],
    ['Butternut', 300, 'g', 'fv'],
    ['Red lentils', 100, 'g', 'pantry'],
    ['Rye bread', 2, 'slice', 'bread'],
  ], [
    "Soften the chopped onion and garlic in a pot with a splash of water for 5 minutes.",
    "Add the cumin, cubed butternut, rinsed lentils and 800 ml water.",
    "Simmer for 20 minutes until everything is soft, then blend or mash. Season.",
    "Serve with toasted rye bread.",
  ]),

  R('gd-roast-chicken-tray', 'Roast chicken with potatoes, carrots & onion', 'dinner', 55, ['recovery'], 'Sauerkraut', [
    ['Chicken', 400, 'g', 'meat'],
    ['Potato', 4, '', 'fv'],
    ['Carrot', 3, '', 'fv'],
    ['Onion', 1, '', 'fv'],
    ['Olive oil', 2, 'tbsp', 'pantry'],
    ['Sauerkraut', 4, 'tbsp', 'fv'],
  ], [
    "Heat the oven to 200 °C. Cut the potatoes, carrots and onion into chunks and toss with the oil, salt and pepper.",
    "Put the chicken pieces on top and roast for 45 minutes until golden and cooked through.",
    "Serve with the sauerkraut on the side. Keep leftovers for a lunch bowl.",
  ]),

  R('gd-miso-tofu-rice', 'Kimchi fried rice with sardines, egg & spinach', 'dinner', 20, ['weekday', 'recovery'], 'Kimchi', [
    ['Brown rice', 120, 'g', 'pantry'],
    ['Garlic', 2, 'clove', 'fv'],
    ['Sardines', 2, 'tin', 'sea'],
    ['Spinach', 2, 'handful', 'fv'],
    ['Egg', 2, '', 'dairy'],
    ['Kimchi', 4, 'tbsp', 'fv'],
  ], [
    "Use brown rice cooked on Sunday (cold rice fries best).",
    "Fry the sliced garlic in a little oil from the sardine tins, then add the rice and fry for 4 minutes.",
    "Fold in the sardines and spinach until hot and wilted.",
    "Push to one side, scramble the eggs, then mix through. Off the heat, top with the kimchi.",
  ], 'Cook a big pot of brown rice on Sunday.'),

  // ---------------- SNACKS ----------------
  R('gs-trail-mix-hike', 'Peanut, seed & raisin trail mix', 'snack', 5, ['weekday', 'prep', 'hike'], null, [
    ['Peanuts', 30, 'g', 'pantry'],
    ['Sunflower seeds', 15, 'g', 'pantry'],
    ['Raisins', 20, 'g', 'pantry'],
  ], [
    "Mix the peanuts, sunflower seeds and raisins.",
    "Portion into small bags or tubs; no fridge needed.",
  ], 'Mix a week of bags on Sunday.'),

  R('gs-energy-balls-hike', 'Oat, peanut butter & raisin energy balls', 'snack', 15, ['weekday', 'prep', 'hike'], null, [
    ['Rolled oats', 100, 'g', 'bread'],
    ['Peanut butter', 4, 'tbsp', 'pantry'],
    ['Raisins', 40, 'g', 'pantry'],
    ['Chia seeds', 1, 'tbsp', 'pantry'],
    ['Cinnamon', 1, 'pinch', 'pantry'],
  ], [
    "Mix everything in a bowl; add a spoon of water if it's too dry to hold together.",
    "Roll into about 10 balls.",
    "Chill for 20 minutes to firm up. Keeps a week in the fridge and a few hours in a backpack.",
  ], 'Roll a batch on Sunday.'),

  R('gs-roast-chickpeas-hike', 'Crunchy roast chickpeas with cumin', 'snack', 30, ['prep', 'hike'], null, [
    ['Chickpeas', 1, 'tin', 'pantry'],
    ['Olive oil', 1, 'tbsp', 'pantry'],
    ['Cumin', 1, 'tsp', 'pantry'],
  ], [
    "Heat the oven to 200 °C. Drain the chickpeas and pat them very dry.",
    "Toss with the oil, cumin and salt.",
    "Roast for 25–30 minutes, shaking halfway, until crunchy. Cool completely before packing.",
  ], 'Roast on Sunday; keep in a jar (not the fridge).'),

  R('gs-yoghurt-kiwi', 'Yoghurt with orange, sunflower & chia seeds', 'snack', 5, ['weekday'], 'Yoghurt', [
    ['Yoghurt', 150, 'g', 'dairy'],
    ['Orange', 1, '', 'fv'],
    ['Sunflower seeds', 1, 'tbsp', 'pantry'],
    ['Chia seeds', 1, 'tsp', 'pantry'],
  ], [
    "Spoon the yoghurt into a bowl.",
    "Top with the peeled, chopped orange, sunflower seeds and chia seeds.",
  ]),

  R('gs-amasi-banana', 'Amasi cup with banana, oats & peanuts', 'snack', 5, ['weekday'], 'Amasi', [
    ['Amasi', 150, 'ml', 'dairy'],
    ['Banana', 1, '', 'fv'],
    ['Rolled oats', 2, 'tbsp', 'bread'],
    ['Peanuts', 1, 'tbsp', 'pantry'],
  ], [
    "Pour the amasi into a cup or bowl.",
    "Top with sliced banana, the oats and chopped peanuts.",
  ]),

  R('gs-kraut-bean-dip', 'Butter bean & sauerkraut dip with carrot sticks', 'snack', 10, ['weekday', 'prep'], 'Sauerkraut', [
    ['Butter beans', 1, 'tin', 'pantry'],
    ['Garlic', 1, 'clove', 'fv'],
    ['Lemon', 0.5, '', 'fv'],
    ['Sauerkraut', 3, 'tbsp', 'fv'],
    ['Carrot', 2, '', 'fv'],
  ], [
    "Blend or mash the drained butter beans with the garlic, lemon juice and a splash of water.",
    "Stir in the chopped sauerkraut and season.",
    "Serve with carrot sticks. Keeps 3 days in the fridge.",
  ], 'Make on Sunday for 3 snacks.'),

  R('gs-avo-kimchi-rye', 'Rye toast with mashed egg & kimchi', 'snack', 5, ['weekday'], 'Kimchi', [
    ['Rye bread', 1, 'slice', 'bread'],
    ['Egg', 1, '', 'dairy'],
    ['Kimchi', 1, 'tbsp', 'fv'],
  ], [
    "Toast the rye bread.",
    "Mash a boiled egg with salt and pepper and spread it on the toast.",
    "Top with the kimchi.",
  ], 'Boil a few eggs on Sunday.'),

  R('gs-apple-tahini-kefir', 'Apple with peanut butter & a small kefir', 'snack', 5, ['weekday'], 'Kefir', [
    ['Apple', 1, '', 'fv'],
    ['Peanut butter', 1, 'tbsp', 'pantry'],
    ['Cinnamon', 1, 'pinch', 'pantry'],
    ['Kefir', 150, 'ml', 'dairy'],
  ], [
    "Slice the apple (skin on) and dust with cinnamon.",
    "Dip in the peanut butter and drink the kefir alongside.",
  ]),

  R('gs-beet-hummus-carrots', 'Quick hummus with fermented carrot sticks', 'snack', 10, ['weekday', 'prep'], 'Fermented carrots', [
    ['Chickpeas', 1, 'tin', 'pantry'],
    ['Garlic', 1, 'clove', 'fv'],
    ['Lemon', 0.5, '', 'fv'],
    ['Olive oil', 2, 'tbsp', 'pantry'],
    ['Fermented carrots', 1, 'handful', 'fv'],
  ], [
    "Blend the drained chickpeas with the garlic, lemon juice, olive oil and 2–3 tbsp water until smooth. Season.",
    "Serve with the fermented carrot sticks for dipping. Keeps 4 days in the fridge.",
  ], 'Make on Sunday for 3–4 snacks.'),

  R('gs-edamame', 'Apple & orange fruit cup with cinnamon & sunflower seeds', 'snack', 5, ['weekday'], null, [
    ['Apple', 1, '', 'fv'],
    ['Orange', 1, '', 'fv'],
    ['Cinnamon', 1, 'pinch', 'pantry'],
    ['Sunflower seeds', 1, 'tbsp', 'pantry'],
  ], [
    "Chop the apple (skin on) and the peeled orange into a bowl.",
    "Dust with cinnamon and scatter over the sunflower seeds.",
  ]),
];

export const GUT_FERMENTS = [
  {
    id: 'gf-carrots',
    name: 'Fermented carrot sticks (or mixed veg)',
    first: true,
    optional: false,
    makes: '1 × 1 L jar',
    time: 'Hands-on 15 min',
    ready: [5, 10],
    equipment: ['1 L glass jar with lid (or airlock lid)', 'Small glass weight, zip bag of brine or a clean stone to hold veg down', 'Kitchen scale', 'Jug for the brine'],
    ingredients: [
      ['Carrot', 500, 'g'],
      ['Garlic', 2, 'cloves'],
      ['Dill', 1, 'bunch'],
      ['Non-iodised salt', 15, 'g'],
      ['Water', 600, 'ml'],
    ],
    steps: [
      "Make a 2.5% brine: stir 15 g salt into 600 ml water until dissolved (2% = 20 g per litre, 3% = 30 g per litre).",
      "Peel and cut the carrots into sticks a bit shorter than the jar. You can add green beans, cauliflower or red pepper.",
      "Pack the carrots upright into the clean jar with the garlic and dill.",
      "Pour over brine to cover by 2–3 cm, leaving 2–3 cm space at the top. Weigh the carrots down so none float.",
      "Close loosely (or use an airlock) and leave at room temperature out of the sun. Burp the lid daily if it is tight.",
      "Taste from day 5. When you like it, close tightly and move to the fridge.",
    ],
    readyHow: 'The brine turns cloudy, you see small bubbles, it smells pleasantly sour and the carrots taste tangy but are still crunchy.',
    store: 'Keep in the fridge in the brine, veg kept under. Keeps 1–2 months.',
    shopBought: 'Hard to find in SA shops; look in the fridge section at Woolworths or health shops for refrigerated fermented veg or pickles saying "naturally fermented", "live cultures" or "unpasteurised". Shelf-stable vinegar pickles (on the normal shelf) usually have no live bacteria.',
  },
  {
    id: 'gf-sauerkraut',
    name: 'Sauerkraut',
    first: false,
    optional: false,
    makes: '1 × 1 L jar',
    time: 'Hands-on 25 min',
    ready: [7, 21],
    equipment: ['1 L glass jar with lid (or airlock lid)', 'Big mixing bowl', 'Kitchen scale', 'Glass weight or a small zip bag filled with brine', 'Wooden spoon or tamper to pack it down'],
    ingredients: [
      ['Cabbage', 1, 'kg'],
      ['Non-iodised salt', 20, 'g'],
      ['Caraway or cumin seeds (optional)', 1, 'tsp'],
    ],
    steps: [
      "Take off 1–2 outer cabbage leaves and keep one. Weigh the rest of the cabbage after coring.",
      "Use 2% salt by weight: 20 g salt per 1 kg cabbage (for 800 g cabbage, 16 g salt).",
      "Shred the cabbage finely, put it in a bowl, add the salt and massage hard for 5–10 minutes until it is limp and wet.",
      "Pack it tightly into the jar a handful at a time, pressing down until the liquid rises above the cabbage.",
      "Lay the saved leaf on top and add a weight so everything stays under its own brine. Leave 3 cm space at the top.",
      "Close loosely and leave at room temperature out of the sun. Press down and check daily for the first week.",
    ],
    readyHow: 'Ready from about 1 week when it smells sour (not rotten), tastes tangy and the cabbage has turned pale and soft-crunchy. Longer (2–3 weeks) gives a deeper flavour.',
    store: 'Move to the fridge when you like the taste. Keeps 2–6 months in the fridge if kept under the brine and you use a clean spoon.',
    shopBought: 'Look in the fridge section at Woolworths, Checkers or health shops for refrigerated sauerkraut that says "raw", "unpasteurised" or "live cultures". Jars or tins of sauerkraut on the normal shelf are usually pasteurised, so no live bacteria.',
  },
  {
    id: 'gf-kimchi',
    name: 'Simple kimchi',
    first: false,
    optional: false,
    makes: '1 × 1 L jar',
    time: 'Hands-on 40 min (plus 1–2 h salting)',
    ready: [7, 14],
    equipment: ['1 L glass jar with lid', 'Big bowl', 'Kitchen scale', 'Colander', 'Gloves (for the chilli paste)', 'Weight or zip bag of brine'],
    ingredients: [
      ['Chinese cabbage', 1, 'kg'],
      ['Non-iodised salt', 30, 'g'],
      ['Carrot', 1, ''],
      ['Spring onion', 4, ''],
      ['Garlic', 4, 'cloves'],
      ['Ginger', 1, 'tbsp'],
      ['Chilli flakes', 2, 'tbsp'],
      ['Fish sauce or soy sauce', 1, 'tbsp'],
      ['Sugar', 1, 'tsp'],
    ],
    steps: [
      "Cut the cabbage into bite-size pieces. Toss with 30 g salt (3% of 1 kg) and leave 1–2 hours, turning now and then.",
      "Rinse the cabbage 3 times in cold water and drain well; taste – it should be pleasantly salty, not harsh.",
      "Blend or mash garlic, ginger, chilli flakes, fish or soy sauce and sugar into a paste.",
      "Wearing gloves, mix the paste through the cabbage with grated carrot and chopped spring onion.",
      "Pack tightly into the jar, pressing until the liquid covers the veg. Leave 3 cm space and weigh it down.",
      "Leave at room temperature 1–3 days (press down daily), then move to the fridge to keep fermenting slowly.",
    ],
    readyHow: 'It bubbles, smells sour and garlicky and tastes tangy. Eat from about 1 week; it gets more sour over time.',
    store: 'Keep in the fridge, pressed under its liquid. Keeps 1–3 months; it just gets more sour.',
    shopBought: 'Most Woolworths, Checkers and Asian supermarkets sell kimchi in the fridge section. Check the label for "live cultures" or "unpasteurised" and that it is kept refrigerated; shelf-stable or tinned kimchi usually has no live bacteria.',
  },
  {
    id: 'gf-yoghurt',
    name: 'Homemade yoghurt',
    first: false,
    optional: false,
    makes: 'About 1 L',
    time: 'Hands-on 20 min (plus 8–12 h setting)',
    ready: [0.5, 1],
    equipment: ['Medium pot', 'Kitchen thermometer (or the finger test)', 'Clean 1 L glass jar or container', 'Thermos, cooler bag, oven with the light on or a yoghurt maker to keep it warm', 'Clean tea towel'],
    ingredients: [
      ['Full-cream milk', 1, 'L'],
      ['Plain yoghurt with live cultures (starter)', 2, 'tbsp'],
    ],
    steps: [
      "Heat the milk to about 85 °C (steaming, small bubbles at the edge) and hold it there 5 minutes, stirring.",
      "Cool to 43–45 °C – warm, but you can keep a clean finger in it for 10 seconds.",
      "Mix 2 tbsp shop yoghurt (plain, live cultures) with a little warm milk, then stir it into the rest.",
      "Pour into a clean jar, close and keep warm (about 40 °C) without moving it for 8–12 hours.",
      "When set, chill in the fridge for a few hours. Keep 2 tbsp aside as the starter for the next batch.",
    ],
    readyHow: 'It has set like soft custard, pulls away from the side when you tilt the jar and smells fresh and tangy. Longer setting makes it more sour.',
    store: 'Fridge, lid on, up to 10–14 days. Strain through a cloth for thick Greek-style yoghurt.',
    shopBought: 'Plain double-cream, Greek or full-cream yoghurt (Woolworths, Clover, Danone, store brands) and plain amasi are easy options. Pick plain with no added sugar and check the label for "live cultures", "active cultures" or "probiotic".',
  },
  {
    id: 'gf-kefir',
    name: 'Milk kefir',
    first: false,
    optional: true,
    makes: 'About 500 ml a day',
    time: 'Hands-on 5 min a day',
    ready: [1, 2],
    equipment: ['Milk kefir grains (from a friend, health shop or online)', '1 L glass jar', 'Plastic or stainless sieve', 'Paper towel or cloth and an elastic band', 'Bottle with lid for the finished kefir'],
    ingredients: [
      ['Milk kefir grains', 1, 'tbsp'],
      ['Full-cream milk', 500, 'ml'],
    ],
    steps: [
      "Put the grains in the clean jar and pour over the milk.",
      "Cover with a cloth or paper towel held on with an elastic band.",
      "Leave at room temperature out of the sun for 18–36 hours (faster in summer).",
      "Strain into a bottle, gently stirring with a spoon; the grains stay in the sieve.",
      "Put the grains straight into fresh milk to start the next batch, and put the kefir in the fridge.",
    ],
    readyHow: 'The milk has thickened like drinking yoghurt, smells sour and yeasty, and may start to separate into curds and clear whey (that just means stir and strain sooner next time).',
    store: 'Strained kefir keeps 1–2 weeks in the fridge. To take a break, keep the grains in fresh milk in the fridge for up to a week.',
    shopBought: 'Shop kefir (for example in the Woolworths, Checkers or Pick n Pay fridge section) or plain amasi works just as well. Choose plain, unsweetened, kept refrigerated, and check the label for "live cultures" or "kefir cultures".',
  },
];

export const GUT_SAFETY = [
  'Wash jars, lids, weights and tools in hot soapy water and rinse well; start with clean hands.',
  'Keep the veg under the brine at all times – anything sticking out can grow mould.',
  'Use a weight (glass weight, small jar or a zip bag filled with brine) to hold the veg down.',
  'Use non-iodised salt (sea salt, kosher or pickling salt); iodised salt and anti-caking agents can slow fermenting.',
  'A thin, flat white film on top is usually kahm yeast: harmless – skim it off and keep the veg under.',
  'Fuzzy, raised mould, or pink, black, blue or green spots, a slimy texture or a rotten smell: throw the whole batch out.',
  'Start with about 1 tablespoon a day on days 1–3, then build up slowly if your tummy is happy.',
];
