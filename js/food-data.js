// Food: your 30-a-week list, shopping groups, themes and a starter recipe library.
// Everything is editable in the app; your edits replace these.

export const FOOD30 = {
  'Fruits & vegetables': ['Cucumber', 'Lettuce', 'Rocket', 'Spinach', 'Tomato', 'Green pepper', 'Red pepper', 'Yellow pepper', 'Onion', 'Potato', 'Carrot', 'Cabbage', 'Chickpeas', 'Beetroot', 'Sweetcorn', 'Black beans', 'Green beans', 'Peas', 'Avocado', 'Tofu', 'Cauliflower', 'Broccoli', 'Celery', 'Kalamata olives', 'Green olives', 'Caperberries', 'Lemon', 'Orange', 'Strawberries', 'Blueberries', 'Apple', 'Pear', 'Mango', 'Melon', 'Pineapple', 'Pawpaw', 'Granadilla', 'Cherries', 'Raspberries', 'Gooseberries'],
  Dairy: ['Milk', 'Feta', 'Coconut cream', 'Cottage cheese', 'Paneer', 'Mozzarella'],
  Probiotic: ['Yoghurt', 'Sauerkraut', 'Kimchi', 'Sourdough'],
  Meat: ['Beef', 'Chicken', 'Lamb', 'Pork', 'Egg', 'Salmon', 'Prawns', 'Calamari'],
  'Herbs & spices': ['Parsley', 'Coriander', 'Basil', 'Mint', 'Garlic', 'Ginger', 'Turmeric', 'Cayenne pepper', 'Olive oil', 'Balsamic', 'Chilli', 'Honey'],
  'Nuts & seeds': ['Cashews', 'Hazelnuts', 'Pecans', 'Pistachios', 'Walnuts', 'Brazil nuts', 'Macadamias', 'Chestnuts', 'Peanuts', 'Chia seeds', 'Flax seeds', 'Hemp seeds', 'Pumpkin seeds', 'Sesame seeds', 'Sunflower seeds', 'Poppy seeds'],
  Fillers: ['Couscous', 'Rice / brown rice', 'Quinoa', 'Polenta', 'Rye bread'],
};

// Smart Shopper groups
export const SHOP_CATS = {
  fv: 'Fruits & Vegetables', dairy: 'Dairy & Eggs', meat: 'Meat & Poultry', sea: 'Seafood',
  pantry: 'Pantry Staples', bread: 'Breads & Grains', bev: 'Beverages', snack: 'Snacks & Sweets', house: 'Household Items',
};

export const MEALS = [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner']];

export const DEFAULT_THEMES = [
  { id: 'mexican', name: 'Mexican' },
  { id: 'greek', name: 'Greek' },
  { id: 'italian', name: 'Italian' },
  { id: 'asian', name: 'Asian' },
  { id: 'everyday', name: 'Everyday' },
];
export const DEFAULT_WEEK_THEMES = { 1: 'mexican', 2: 'greek', 3: 'italian', 4: 'asian' };

// [name, quantity, unit, shop group]. Dinners make 2 portions: tonight + tomorrow's lunch.
const r = (id, name, theme, meal, mins, ingredients, method) => ({ id, name, theme, meal, mins, serves: meal === 'dinner' ? 2 : 1, ingredients: ingredients.map(([n, q, u, c]) => ({ name: n, qty: q, unit: u, cat: c })), method, fav: false, rating: 0 });

export const DEFAULT_RECIPES = [
  // ---------- Everyday breakfasts & lunch ----------
  r('b-oats', 'Overnight oats with berries & chia', 'everyday', 'breakfast', 5, [['Oats', 50, 'g', 'bread'], ['Milk', 150, 'ml', 'dairy'], ['Chia seeds', 1, 'tbsp', 'pantry'], ['Blueberries', 60, 'g', 'fv'], ['Strawberries', 60, 'g', 'fv'], ['Honey', 1, 'tsp', 'pantry']],
    'Stir oats, milk and chia in a jar. Fridge overnight. Top with berries and honey.'),
  r('b-yog', 'Yoghurt bowl with nuts & mango', 'everyday', 'breakfast', 5, [['Yoghurt', 150, 'g', 'dairy'], ['Mango', 0.5, '', 'fv'], ['Granadilla', 1, '', 'fv'], ['Walnuts', 15, 'g', 'pantry'], ['Pumpkin seeds', 1, 'tbsp', 'pantry'], ['Flax seeds', 1, 'tsp', 'pantry']],
    'Spoon yoghurt into a bowl, top with fruit, nuts and seeds.'),
  r('b-egg', 'Eggs & avocado on sourdough', 'everyday', 'breakfast', 10, [['Egg', 2, '', 'dairy'], ['Avocado', 0.5, '', 'fv'], ['Sourdough', 1, 'slice', 'bread'], ['Tomato', 1, '', 'fv'], ['Chilli', 1, 'pinch', 'pantry']],
    'Toast the sourdough, smash avocado on top, add eggs your way, sliced tomato and a pinch of chilli.'),
  r('l-jar', 'Rainbow salad jar', 'everyday', 'lunch', 10, [['Lettuce', 0.25, 'head', 'fv'], ['Rocket', 30, 'g', 'fv'], ['Cucumber', 0.25, '', 'fv'], ['Beetroot', 1, 'cooked', 'fv'], ['Chickpeas', 0.5, 'tin', 'pantry'], ['Feta', 30, 'g', 'dairy'], ['Sunflower seeds', 1, 'tbsp', 'pantry'], ['Olive oil', 1, 'tbsp', 'pantry'], ['Balsamic', 1, 'tsp', 'pantry']],
    'Dressing at the bottom, then chickpeas, beetroot, cucumber, feta, leaves and seeds on top. Shake into a bowl at lunch.'),

  // ---------- Mexican week: beans, corn, peppers, avocado, coriander shared ----------
  r('mx-bowl', 'Chicken burrito bowls', 'mexican', 'dinner', 30, [['Chicken', 300, 'g', 'meat'], ['Rice / brown rice', 120, 'g', 'pantry'], ['Black beans', 1, 'tin', 'pantry'], ['Sweetcorn', 1, 'small tin', 'pantry'], ['Red pepper', 1, '', 'fv'], ['Avocado', 1, '', 'fv'], ['Tomato', 2, '', 'fv'], ['Coriander', 0.5, 'bunch', 'fv'], ['Lemon', 1, '', 'fv'], ['Cayenne pepper', 1, 'tsp', 'pantry']],
    'Cook rice. Season chicken with cayenne and pan-fry with sliced pepper. Warm half the beans and corn. Build bowls with tomato, avocado, coriander and lemon. Pack the second bowl for lunch (avocado on the day).'),
  r('mx-tacos', 'Roasted cauliflower & black bean tacos', 'mexican', 'dinner', 35, [['Cauliflower', 0.5, 'head', 'fv'], ['Black beans', 0.5, 'tin', 'pantry'], ['Cabbage', 0.25, 'head', 'fv'], ['Onion', 1, '', 'fv'], ['Tortillas', 4, '', 'bread'], ['Yoghurt', 4, 'tbsp', 'dairy'], ['Chilli', 1, '', 'fv'], ['Coriander', 0.5, 'bunch', 'fv'], ['Lemon', 0.5, '', 'fv']],
    'Roast cauliflower florets with chilli and oil, 25 min at 200°C. Quick slaw: shredded cabbage, onion, lemon. Warm tortillas, fill with beans, cauliflower, slaw, yoghurt and coriander.'),
  r('mx-chilli', 'Beef & bean chilli', 'mexican', 'dinner', 40, [['Beef', 250, 'g mince', 'meat'], ['Black beans', 0.5, 'tin', 'pantry'], ['Chopped tomatoes', 1, 'tin', 'pantry'], ['Onion', 1, '', 'fv'], ['Garlic', 2, 'cloves', 'fv'], ['Green pepper', 1, '', 'fv'], ['Cayenne pepper', 1, 'tsp', 'pantry'], ['Rice / brown rice', 120, 'g', 'pantry'], ['Yoghurt', 2, 'tbsp', 'dairy']],
    'Soften onion, garlic and pepper. Brown the mince, add cayenne, tomatoes and beans. Simmer 25 min. Serve on rice with a spoon of yoghurt.'),
  r('mx-fajita', 'Prawn fajitas, three peppers', 'mexican', 'dinner', 20, [['Prawns', 250, 'g', 'sea'], ['Red pepper', 1, '', 'fv'], ['Yellow pepper', 1, '', 'fv'], ['Green pepper', 1, '', 'fv'], ['Onion', 1, '', 'fv'], ['Tortillas', 4, '', 'bread'], ['Avocado', 1, '', 'fv'], ['Lemon', 0.5, '', 'fv'], ['Cayenne pepper', 0.5, 'tsp', 'pantry']],
    'Sizzle sliced peppers and onion on high heat. Add prawns and cayenne for 3 min. Squeeze lemon over. Wrap in warm tortillas with smashed avocado.'),
  r('mx-huevos', 'Huevos rancheros', 'mexican', 'dinner', 20, [['Egg', 4, '', 'dairy'], ['Black beans', 0.5, 'tin', 'pantry'], ['Chopped tomatoes', 1, 'tin', 'pantry'], ['Chilli', 1, '', 'fv'], ['Sweetcorn', 0.5, 'small tin', 'pantry'], ['Feta', 40, 'g', 'dairy'], ['Coriander', 0.25, 'bunch', 'fv'], ['Sourdough', 2, 'slices', 'bread']],
    'Simmer tomatoes, chilli, beans and corn into a salsa. Make wells and crack in the eggs, lid on 6 min. Crumble feta and coriander over. Sourdough to dip.'),

  // ---------- Greek week: cucumber, tomato, feta, olives, lemon, yoghurt shared ----------
  r('gr-souv', 'Chicken souvlaki with tzatziki', 'greek', 'dinner', 30, [['Chicken', 300, 'g', 'meat'], ['Yoghurt', 150, 'g', 'dairy'], ['Cucumber', 0.5, '', 'fv'], ['Garlic', 2, 'cloves', 'fv'], ['Lemon', 1, '', 'fv'], ['Pita', 2, '', 'bread'], ['Tomato', 2, '', 'fv'], ['Lettuce', 0.5, 'head', 'fv'], ['Olive oil', 2, 'tbsp', 'pantry']],
    'Marinate chicken in lemon, garlic and oil, then grill. Tzatziki: grated cucumber, yoghurt, garlic, lemon. Serve in pitas with lettuce and tomato.'),
  r('gr-salad', 'Big Greek salad with chickpeas', 'greek', 'dinner', 15, [['Cucumber', 0.5, '', 'fv'], ['Tomato', 3, '', 'fv'], ['Feta', 80, 'g', 'dairy'], ['Kalamata olives', 60, 'g', 'pantry'], ['Onion', 0.5, '', 'fv'], ['Chickpeas', 1, 'tin', 'pantry'], ['Green pepper', 0.5, '', 'fv'], ['Olive oil', 2, 'tbsp', 'pantry'], ['Lemon', 0.5, '', 'fv']],
    'Chop everything chunky, toss with chickpeas, oil and lemon, and top with a slab of feta. Keep the dressing separate for tomorrow’s lunch.'),
  r('gr-kofta', 'Lamb kofta with herby couscous', 'greek', 'dinner', 30, [['Lamb', 250, 'g mince', 'meat'], ['Couscous', 120, 'g', 'pantry'], ['Parsley', 0.5, 'bunch', 'fv'], ['Mint', 0.5, 'bunch', 'fv'], ['Yoghurt', 100, 'g', 'dairy'], ['Cucumber', 0.25, '', 'fv'], ['Garlic', 1, 'clove', 'fv'], ['Lemon', 0.5, '', 'fv']],
    'Mix lamb with garlic and half the herbs, shape into koftas and pan-fry. Pour boiling water over couscous, fluff with the rest of the herbs and lemon. Serve with yoghurt and cucumber.'),
  r('gr-salmon', 'Lemon salmon, potatoes & green beans', 'greek', 'dinner', 35, [['Salmon', 2, 'fillets', 'sea'], ['Potato', 400, 'g', 'fv'], ['Lemon', 1, '', 'fv'], ['Green beans', 150, 'g', 'fv'], ['Garlic', 2, 'cloves', 'fv'], ['Olive oil', 2, 'tbsp', 'pantry'], ['Kalamata olives', 30, 'g', 'pantry']],
    'Roast potato wedges with lemon, garlic and oil for 20 min. Add salmon, green beans and olives to the tray for the last 12 min.'),
  r('gr-bake', 'Spinach & feta egg bake', 'greek', 'dinner', 30, [['Egg', 4, '', 'dairy'], ['Spinach', 150, 'g', 'fv'], ['Feta', 60, 'g', 'dairy'], ['Onion', 0.5, '', 'fv'], ['Mint', 0.25, 'bunch', 'fv'], ['Rye bread', 2, 'slices', 'bread'], ['Tomato', 1, '', 'fv']],
    'Wilt spinach with onion. Whisk eggs, stir in spinach, feta and mint. Bake 20 min at 180°C. Rye bread and tomato on the side.'),

  // ---------- Italian week: tomato, basil, mozzarella, rocket, garlic shared ----------
  r('it-pasta', 'Tomato, basil & chicken pasta', 'italian', 'dinner', 25, [['Pasta', 160, 'g', 'pantry'], ['Chicken', 250, 'g', 'meat'], ['Tomato', 4, '', 'fv'], ['Garlic', 2, 'cloves', 'fv'], ['Basil', 1, 'bunch', 'fv'], ['Spinach', 60, 'g', 'fv'], ['Olive oil', 2, 'tbsp', 'pantry']],
    'Cook pasta. Fry chicken, then garlic and chopped tomatoes until saucy. Stir through spinach, basil and the pasta.'),
  r('it-caprese', 'Caprese, rocket & chickpea salad', 'italian', 'dinner', 10, [['Mozzarella', 125, 'g', 'dairy'], ['Tomato', 3, '', 'fv'], ['Basil', 0.5, 'bunch', 'fv'], ['Rocket', 60, 'g', 'fv'], ['Chickpeas', 1, 'tin', 'pantry'], ['Balsamic', 1, 'tbsp', 'pantry'], ['Olive oil', 1, 'tbsp', 'pantry'], ['Sourdough', 2, 'slices', 'bread']],
    'Layer mozzarella and tomato, add rocket, chickpeas and basil, and drizzle with balsamic and oil. Toasted sourdough on the side.'),
  r('it-polenta', 'Creamy polenta, garlicky spinach & egg', 'italian', 'dinner', 25, [['Polenta', 100, 'g', 'pantry'], ['Milk', 200, 'ml', 'dairy'], ['Spinach', 120, 'g', 'fv'], ['Garlic', 2, 'cloves', 'fv'], ['Mozzarella', 60, 'g', 'dairy'], ['Egg', 2, '', 'dairy'], ['Chilli', 1, 'pinch', 'pantry']],
    'Whisk polenta into simmering milk and water until thick, then stir in mozzarella. Sauté spinach with garlic and chilli. Top with a fried egg.'),
  r('it-meatball', 'Pork meatballs in tomato sauce & broccoli', 'italian', 'dinner', 35, [['Pork', 250, 'g mince', 'meat'], ['Chopped tomatoes', 1, 'tin', 'pantry'], ['Onion', 1, '', 'fv'], ['Garlic', 2, 'cloves', 'fv'], ['Basil', 0.5, 'bunch', 'fv'], ['Broccoli', 1, 'head', 'fv'], ['Parsley', 0.25, 'bunch', 'fv']],
    'Mix pork with grated onion, garlic and parsley, roll into balls and brown. Add tomatoes and simmer 15 min, finishing with basil. Serve with steamed broccoli.'),
  r('it-calamari', 'Lemony calamari, rocket & sourdough', 'italian', 'dinner', 15, [['Calamari', 250, 'g', 'sea'], ['Rocket', 60, 'g', 'fv'], ['Lemon', 1, '', 'fv'], ['Garlic', 1, 'clove', 'fv'], ['Parsley', 0.25, 'bunch', 'fv'], ['Caperberries', 6, '', 'pantry'], ['Sourdough', 2, 'slices', 'bread'], ['Tomato', 2, '', 'fv']],
    'Flash-fry calamari with garlic for 2 min, then add lemon, parsley and caperberries. Pile onto rocket and tomato with sourdough.'),

  // ---------- Asian week: ginger, garlic, chilli, rice, sesame, carrot, cabbage shared ----------
  r('as-curry', 'Thai coconut chicken curry', 'asian', 'dinner', 30, [['Chicken', 300, 'g', 'meat'], ['Coconut cream', 1, 'tin', 'pantry'], ['Green beans', 120, 'g', 'fv'], ['Red pepper', 1, '', 'fv'], ['Ginger', 1, 'thumb', 'fv'], ['Garlic', 2, 'cloves', 'fv'], ['Chilli', 1, '', 'fv'], ['Rice / brown rice', 120, 'g', 'pantry'], ['Coriander', 0.5, 'bunch', 'fv'], ['Turmeric', 1, 'tsp', 'pantry']],
    'Fry ginger, garlic, chilli and turmeric. Add chicken, then coconut cream, pepper and beans. Simmer 15 min. Serve on rice with coriander.'),
  r('as-tofu', 'Tofu, broccoli & cashew stir-fry', 'asian', 'dinner', 20, [['Tofu', 250, 'g', 'fv'], ['Broccoli', 1, 'head', 'fv'], ['Carrot', 2, '', 'fv'], ['Cashews', 40, 'g', 'pantry'], ['Ginger', 1, 'thumb', 'fv'], ['Garlic', 2, 'cloves', 'fv'], ['Soy sauce', 2, 'tbsp', 'pantry'], ['Rice / brown rice', 120, 'g', 'pantry'], ['Honey', 1, 'tsp', 'pantry']],
    'Crisp cubed tofu in a hot pan and set aside. Stir-fry broccoli, carrot, ginger and garlic, then add soy and honey. Toss the tofu and cashews back in. Serve on rice.'),
  r('as-kimchi', 'Kimchi fried rice with egg', 'asian', 'dinner', 15, [['Rice / brown rice', 120, 'g cooked x2', 'pantry'], ['Kimchi', 100, 'g', 'dairy'], ['Egg', 2, '', 'dairy'], ['Peas', 80, 'g', 'fv'], ['Sesame seeds', 1, 'tbsp', 'pantry'], ['Onion', 0.5, '', 'fv'], ['Carrot', 1, '', 'fv']],
    'Fry onion and carrot, add day-old rice, kimchi and peas until crispy. Top with a fried egg and sesame seeds.'),
  r('as-salmon', 'Sesame salmon rice bowls', 'asian', 'dinner', 25, [['Salmon', 2, 'fillets', 'sea'], ['Rice / brown rice', 120, 'g', 'pantry'], ['Cucumber', 0.5, '', 'fv'], ['Carrot', 1, '', 'fv'], ['Avocado', 1, '', 'fv'], ['Sesame seeds', 1, 'tbsp', 'pantry'], ['Soy sauce', 2, 'tbsp', 'pantry'], ['Ginger', 0.5, 'thumb', 'fv']],
    'Glaze salmon with soy and ginger and bake 12 min at 200°C. Bowl it up with rice, ribboned cucumber and carrot, avocado and sesame.'),
  r('as-noodle', 'Crunchy cabbage & peanut noodle salad', 'asian', 'dinner', 20, [['Cabbage', 0.25, 'head', 'fv'], ['Carrot', 1, '', 'fv'], ['Noodles', 120, 'g', 'pantry'], ['Peanuts', 40, 'g', 'pantry'], ['Coriander', 0.5, 'bunch', 'fv'], ['Mint', 0.5, 'bunch', 'fv'], ['Chicken', 200, 'g', 'meat'], ['Lemon', 1, '', 'fv'], ['Chilli', 1, '', 'fv']],
    'Cook noodles and rinse cold. Shred cabbage and carrot. Poach or grill the chicken. Toss everything with lemon, chilli and herbs, and top with peanuts.'),
];
