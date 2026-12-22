// What you actually buy: pack sizes and prices, so the shopping list says "1 kg bag of tomatoes", not "3 tomatoes".
// Prices are starting estimates (Checkers and Woolworths, late 2026; a few from the shops' pages, most estimated).
// Tap any price on the Shopping tab to change it to what's on your till slip.
import * as store from './store.js';

// key: ingredient name as used in recipes (lower case)
// base: the unit the pack is counted in · size: how many of those in one pack · keeps: days it lasts once bought
// staple: pantry items that last for weeks (oil, spices, rice, nuts): you pay for the whole pack once, and what's left carries into the next weeks
const P = (label, base, size, checkers, woolworths, keeps, extra = {}) => ({ label, base, size, checkers, woolworths, keeps, ...extra });
export const PACKS = {
  'oats': P('500 g bag', 'g', 500, 44.99, 39.99, 180, { staple: true }),
  'milk': P('1 L', 'ml', 1000, 22.99, 27.99, 7),
  'chia seeds': P('250 g bag', 'g', 250, 64.99, 99.99, 365, { staple: true }),
  'blueberries': P('125 g punnet', 'g', 125, 34.99, 44.99, 5),
  'strawberries': P('250 g punnet', 'g', 250, 34.99, 44.99, 4),
  'honey': P('375 g bottle', 'g', 375, 79.99, 99.99, 365, { staple: true }),
  'yoghurt': P('500 g tub', 'g', 500, 32.99, 42.99, 10),
  'mango': P('1 mango', 'each', 1, 19.99, 29.99, 5),
  'granadilla': P('punnet (≈5)', 'each', 5, 34.99, 44.99, 10),
  'walnuts': P('100 g bag', 'g', 100, 44.99, 54.99, 90, { staple: true }),
  'pumpkin seeds': P('100 g bag', 'g', 100, 24.99, 44.99, 90, { staple: true }),
  'flax seeds': P('250 g bag', 'g', 250, 34.99, 49.99, 180, { staple: true }),
  'egg': P('6 eggs', 'each', 6, 29.99, 42.99, 21),
  'avocado': P('2-pack', 'each', 2, 34.99, 44.99, 4),
  'sourdough': P('loaf (≈14 slices)', 'slice', 14, 39.99, 44.99, 4, { freeze: true }),
  'tomato': P('1 kg bag (≈7)', 'each', 7, 32.99, 49.99, 7),
  'chilli': P('punnet (≈6)', 'each', 6, 14.99, 21.99, 7, { pinch: 0.1 }),
  'lettuce': P('1 head', 'head', 1, 19.99, 26.99, 6),
  'rocket': P('100 g bag', 'g', 100, 24.99, 32.99, 4),
  'cucumber': P('1 English cucumber', 'each', 1, 15.99, 19.99, 7),
  'beetroot': P('250 g cooked (≈4)', 'each', 4, 24.99, 34.99, 14),
  'chickpeas': P('400 g tin', 'tin', 1, 21.99, 24.99, 3, { tin: true }),
  'feta': P('200 g tub', 'g', 200, 42.99, 54.99, 7),
  'sunflower seeds': P('150 g bag', 'g', 150, 27.99, 34.99, 180, { staple: true }),
  'olive oil': P('500 ml bottle', 'ml', 500, 129.99, 169.99, 365, { staple: true }),
  'balsamic': P('250 ml bottle', 'ml', 250, 44.99, 59.99, 365, { staple: true }),
  'chicken': P('breast fillets ≈450 g', 'g', 450, 64.99, 79.99, 2, { freeze: true }),
  'rice / brown rice': P('1 kg bag', 'g', 1000, 39.99, 49.99, 365, { staple: true }),
  'black beans': P('400 g tin', 'tin', 1, 24.99, 29.99, 3, { tin: true }),
  'sweetcorn': P('410 g tin', 'tin', 1, 19.99, 24.99, 3, { tin: true }),
  'red pepper': P('1 pepper', 'each', 1, 14.99, 19.99, 7),
  'yellow pepper': P('1 pepper', 'each', 1, 14.99, 19.99, 7),
  'green pepper': P('1 pepper', 'each', 1, 9.99, 14.99, 7),
  'coriander': P('30 g pack', 'bunch', 1, 16.99, 21.99, 5),
  'lemon': P('small bag (≈6)', 'each', 6, 14.99, 29.99, 21),
  'cayenne pepper': P('50 g jar', 'g', 50, 29.99, 39.99, 365, { staple: true }),
  'carrot': P('1 kg bag (≈8)', 'each', 8, 17.99, 26.99, 21),
  'cauliflower': P('1 head', 'head', 1, 29.99, 39.99, 7),
  'cabbage': P('1 head', 'head', 1, 19.99, 24.99, 14),
  'onion': P('1 kg bag (≈7)', 'each', 7, 19.99, 29.99, 30),
  'tortillas': P('6 wraps', 'each', 6, 32.99, 39.99, 7, { freeze: true }),
  'beef': P('500 g mince', 'g', 500, 49.99, 74.99, 2, { freeze: true }),
  'chopped tomatoes': P('400 g tin', 'tin', 1, 17.99, 22.99, 3, { tin: true }),
  'garlic': P('3 bulbs (≈30 cloves)', 'clove', 30, 19.99, 29.99, 30),
  'prawns': P('400 g frozen', 'g', 400, 149.99, 179.99, 90, { frozen: true }),
  'pita': P('6 pitas', 'each', 6, 24.99, 32.99, 5, { freeze: true }),
  'kalamata olives': P('250 g tub', 'g', 250, 49.99, 59.99, 30),
  'lamb': P('500 g mince', 'g', 500, 99.99, 129.99, 2, { freeze: true }),
  'couscous': P('500 g box', 'g', 500, 34.99, 44.99, 365, { staple: true }),
  'parsley': P('30 g pack', 'bunch', 1, 14.99, 21.99, 5),
  'mint': P('20 g pack', 'bunch', 1, 14.99, 21.99, 5),
  'salmon': P('2 frozen fillets (250 g)', 'fillet', 2, 189.99, 249.99, 90, { frozen: true }),
  'potato': P('1 kg bag', 'g', 1000, 24.99, 34.99, 21),
  'green beans': P('250 g punnet', 'g', 250, 24.99, 34.99, 5),
  'spinach': P('200 g baby spinach', 'g', 200, 29.99, 36.99, 4),
  'rye bread': P('loaf (≈12 slices)', 'slice', 12, 39.99, 49.99, 7, { freeze: true }),
  'pasta': P('500 g bag', 'g', 500, 19.99, 29.99, 365, { staple: true }),
  'basil': P('20 g pack', 'bunch', 1, 16.99, 21.99, 4),
  'mozzarella': P('125 g fresh ball', 'g', 125, 39.99, 49.99, 5),
  'polenta': P('500 g bag', 'g', 500, 29.99, 39.99, 365, { staple: true }),
  'pork': P('500 g mince', 'g', 500, 54.99, 69.99, 2, { freeze: true }),
  'broccoli': P('1 head', 'head', 1, 29.99, 36.99, 6),
  'calamari': P('400 g frozen', 'g', 400, 84.99, 109.99, 90, { frozen: true }),
  'caperberries': P('jar (≈30)', 'each', 30, 59.99, 69.99, 90, { staple: true }),
  'coconut cream': P('400 ml tin', 'tin', 1, 34.99, 39.99, 3, { tin: true }),
  'ginger': P('≈120 g piece', 'thumb', 6, 14.99, 24.99, 21),
  'turmeric': P('50 g jar', 'g', 50, 24.99, 34.99, 365, { staple: true }),
  'tofu': P('250 g block', 'g', 250, 39.99, 49.99, 7),
  'cashews': P('100 g bag', 'g', 100, 42.99, 49.99, 90, { staple: true }),
  'soy sauce': P('250 ml bottle', 'ml', 250, 29.99, 39.99, 365, { staple: true }),
  'kimchi': P('350 g jar', 'g', 350, 79.99, 69.99, 30),
  'peas': P('500 g frozen', 'g', 500, 29.99, 39.99, 90, { frozen: true }),
  'sesame seeds': P('100 g bag', 'g', 100, 24.99, 34.99, 180, { staple: true }),
  'noodles': P('250 g egg noodles', 'g', 250, 24.99, 34.99, 365, { staple: true }),
  'peanuts': P('200 g bag', 'g', 200, 24.99, 39.99, 90, { staple: true }),
  // Gut Reset Week
  'kefir': P('1 L bottle', 'ml', 1000, 39.99, 49.99, 14),
  'amasi': P('1 L bottle', 'ml', 1000, 26.99, 32.99, 10),
  'sauerkraut': P('500 g jar', 'g', 500, 49.99, 64.99, 60),
  'fermented carrots': P('500 g jar (or your own jar: free)', 'g', 500, 54.99, 59.99, 60),
  'banana': P('bunch (≈6)', 'each', 6, 22.99, 32.99, 6),
  'apple': P('1.5 kg bag (≈9)', 'each', 9, 32.99, 44.99, 21),
  'orange': P('1.5 kg bag (≈8)', 'each', 8, 29.99, 39.99, 21),
  'sweet potato': P('1 kg bag (≈4)', 'each', 4, 24.99, 34.99, 14),
  'butternut': P('1 butternut (≈1 kg)', 'g', 1000, 19.99, 29.99, 30),
  'raisins': P('250 g bag', 'g', 250, 29.99, 39.99, 180, { staple: true }),
  'cinnamon': P('30 g jar', 'g', 30, 24.99, 34.99, 365, { staple: true, pinch: 0.3 }),
  'cumin': P('50 g jar', 'g', 50, 24.99, 34.99, 365, { staple: true }),
  'peanut butter': P('400 g jar', 'g', 400, 39.99, 54.99, 90, { staple: true }),
  'butter beans': P('400 g tin', 'tin', 1, 18.99, 24.99, 3, { tin: true }),
  'brown lentils': P('400 g tin', 'tin', 1, 17.99, 23.99, 3, { tin: true }),
  'red lentils': P('500 g bag', 'g', 500, 34.99, 44.99, 365, { staple: true }),
  'tuna': P('170 g tin', 'tin', 1, 29.99, 36.99, 3, { tin: true }),
  'sardines': P('120 g tin', 'tin', 1, 19.99, 26.99, 3, { tin: true }),
  'hake': P('800 g frozen fillets', 'g', 800, 99.99, 129.99, 90, { frozen: true }),
};

// Ideas for what's left over, so nothing goes off
const TIPS = {
  tomato: 'roast the rest with garlic and olive oil, blitz into a sauce and freeze',
  spinach: 'blend into a smoothie, wilt into eggs, or freeze for soups',
  rocket: 'pile onto anything on toast, or blitz into a pesto',
  lettuce: 'a side salad with tomorrow’s lunch',
  cabbage: 'quick slaw with lemon, or shred into a stir-fry; keeps 2 weeks',
  cauliflower: 'roast it all now; roasted cauliflower keeps 4 days for salads',
  cucumber: 'snack sticks with yoghurt, or a quick pickle in vinegar',
  coriander: 'blitz with oil and lemon, then freeze in an ice tray',
  parsley: 'chop into eggs or couscous, or freeze chopped in oil',
  mint: 'mint tea, or chop into yoghurt for a dip',
  basil: 'blitz into a quick pesto with nuts and oil',
  avocado: 'a squeeze of lemon keeps the other half green; eat it on toast',
  feta: 'crumble on eggs or salads; keep it covered in its brine',
  mozzarella: 'tear over toast or eggs within two days',
  yoghurt: 'breakfast bowls, or a tzatziki-style dip',
  chicken: 'freeze what you won’t cook in two days, flat in a bag',
  beef: 'freeze half on day one, flat in a bag',
  lamb: 'freeze half on day one, flat in a bag',
  pork: 'roll the rest into meatballs and freeze them',
  'chickpeas': 'roast with spices for a crunchy snack, or add to a salad jar',
  'black beans': 'mash on toast with lemon, or freeze in a small container',
  'sweetcorn': 'stir into eggs or a salad; freezes well',
  'chopped tomatoes': 'freeze the rest for a shakshuka',
  'coconut cream': 'freeze in an ice tray for smoothies and curries',
  tortillas: 'freeze them between baking paper',
  pita: 'freeze, or toast into crisps for dips',
  sourdough: 'slice and freeze; toast straight from frozen',
  'rye bread': 'slice and freeze; toast straight from frozen',
  'green beans': 'blanch and freeze, or toss into eggs',
  broccoli: 'roast the stems too; soup with the rest',
  mango: 'cube and freeze for smoothies',
  strawberries: 'freeze for smoothies before they go soft',
  blueberries: 'freeze for oats and smoothies',
  milk: 'overnight oats or a smoothie',
  tofu: 'cube and freeze; it gets chewier and soaks up sauce',
  'red pepper': 'slice for snacks with a dip, or roast and keep in oil',
  'yellow pepper': 'slice for snacks with a dip, or roast and keep in oil',
  'green pepper': 'into eggs or a stir-fry',
  chilli: 'freeze whole; grate from frozen',
  carrot: 'grated into slaw or oats, or sticks with a dip; keeps 3 weeks in the fridge',
  beetroot: 'into a salad jar or blend into a dip with yoghurt',
};
const CAT_TIP = { fv: 'use it in a weekend omelette, soup or smoothie', dairy: 'eggs, toast or a bowl at the weekend', meat: 'freeze it on day one', sea: 'keep it frozen until the day you cook it', bread: 'slice and freeze', pantry: 'it keeps, so it rolls into next week' };

export const norm = s => String(s || '').trim().toLowerCase();
export const foodBudget = () => store.get('food:budget', { monthly: 3000, shop: 'checkers' });
export const weeklyTarget = () => Math.round((foodBudget().monthly || 0) * 12 / 52);

/** A pack, with your own changes on top */
const ALIAS = { 'rolled oats': 'oats', bananas: 'banana', apples: 'apple', oranges: 'orange', 'sweet potatoes': 'sweet potato', rice: 'rice / brown rice', 'brown rice': 'rice / brown rice', eggs: 'egg', tomatoes: 'tomato', onions: 'onion', potatoes: 'potato', lemons: 'lemon', carrots: 'carrot', chicken: 'chicken', 'chicken breast': 'chicken', 'baby spinach': 'spinach', yogurt: 'yoghurt', 'plain yoghurt': 'yoghurt' };
export function packFor(name) {
  const k = ALIAS[norm(name)] || norm(name);
  const mine = store.get('food:packs', {})[k];
  const base = PACKS[k];
  if (!base && !mine) return null;
  const p = { ...(base || { base: 'each', size: 1, keeps: 7 }), ...(mine || {}) };
  const shop = foodBudget().shop;
  p.price = mine?.price ?? (shop === 'woolworths' ? p.woolworths : p.checkers) ?? null;
  p.mine = !!mine;
  return p;
}
const pkey = name => ALIAS[norm(name)] || norm(name);
export function savePack(name, patch) {
  store.update('food:packs', m => { m[pkey(name)] = { ...(m[pkey(name)] || {}), ...patch }; }, {});
}
export function resetPack(name) { store.update('food:packs', m => { delete m[pkey(name)]; }, {}); }
export const tipFor = (name, cat) => TIPS[norm(name)] || CAT_TIP[cat] || 'plan it into a weekend meal';

const SPOON = { tbsp: 15, tsp: 5, pinch: 0.5, cup: 200, handful: 30 };
/** Turn a recipe amount into the pack's unit (e.g. "2 cloves" → 2 clove, "1 tbsp" oil → 15 ml). null if it can't be worked out. */
export function toPackUnits(qty, unit, pack) {
  qty = +qty || 0;
  let u = norm(unit).replace(/^g .*/, 'g').replace(/^small /, '').replace(/es$|s$/, '');
  if (u === 'slic') u = 'slice';
  if (u === '' || u === 'cooked' || u === 'each') u = 'each';
  if (u === 'clov') u = 'clove';
  if (u === 'handful' && pack.base === 'bunch') return qty * 0.5;
  if (u === pack.base) return qty;
  if (SPOON[u] != null) {
    if (pack.base === 'g' || pack.base === 'ml') return qty * SPOON[u];
    if (u === 'pinch' && pack.pinch) return qty * pack.pinch;
  }
  if ((u === 'g' || u === 'ml') && (pack.base === 'g' || pack.base === 'ml')) return qty;
  return null;
}
