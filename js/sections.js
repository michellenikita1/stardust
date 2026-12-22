// The app's sections. The phone tab bar, the PC sidebar, the section pages and "back" links all come from this one list.
// item: [link, name, icon, description]  ·  routes: which pages belong to the section  ·  side: links shown in the PC sidebar
export const SECTIONS = [
  { id: 'today', label: 'Daily rhythm', tab: 'Today', icon: 'today', home: 'today', script: 'daily rhythm',
    routes: ['today', 'planner', 'habits', 'home', 'tarot', 'settings'],
    side: [['today', 'Today', 'today'], ['planner', 'Weekly planner', 'timeline'], ['habits', 'Habits', 'habits'], ['home', 'Cleaning', 'broom'], ['tarot', 'Tarot journal', 'world']],
    items: [
      ['today', 'Today', 'today', 'check-in, cycle, routine, tarot, habits, weekend list'],
      ['planner', 'Weekly planner', 'timeline', 'week goal, 04:45–21:30 time blocks'],
      ['habits', 'Habit tracker', 'habits', 'weekly grid, habit stacking'],
      ['home', 'Cleaning checklist', 'broom', 'daily, weekly, monthly, yearly'],
      ['tarot', 'Tarot journal', 'world', 'daily pulls, question spreads, 78 cards'],
      ['settings/reminders', 'Reminders & weekly email', 'moon', 'phone nudges, your Sunday summary'],
      ['settings', 'Settings & sync', 'gear', 'sign in, cycle, routine times, backup'],
    ] },
  { id: 'goals', label: 'Goals & trackers', tab: 'Goals', icon: 'mountains', home: 'hub/goals', script: 'my goals',
    routes: ['goals', 'challenge', 'badhabits', 'fitness', 'trackers'],
    side: [['goals', 'Yearly goals', 'mountains'], ['fitness', 'Fitness', 'dice'], ['challenge', '30-day challenge', 'sparkle'], ['badhabits', 'Bad habits', 'leaf'], ['trackers', 'Trackers', 'book']],
    items: [
      ['goals', 'Yearly goals', 'mountains', 'Wealth (bond), Health, Family, Love, Career…'],
      ['fitness', 'Fitness', 'dice', '5 sessions, body areas, six-pack'],
      ['challenge', '30-day challenge', 'sparkle', 'motivation, effort, growth stars'],
      ['badhabits', 'Break a bad habit', 'leaf', 'days strong, urge log, inversion'],
      ['trackers/reading', 'Reading shelf', 'book', '12 books this year, read-next list'],
      ['trackers/adventures', 'Adventures', 'whaleshark', 'bucket list, adventure a month'],
      ['trackers/creativity', 'Creativity', 'flower', 'weekly time log'],
      ['trackers/therapy', 'Therapy', 'leaf', 'pattern finder, sessions · this device only'],
      ['trackers/income', 'Second income', 'piggy', 'ideas, next steps, Rand'],
      ['trackers/love', 'Finding love', 'hands', 'intention, old patterns and new ones'],
      ['trackers/ai', 'Learned with AI', 'sparkle', 'weekly learning log'],
    ] },
  { id: 'food', label: 'Food', tab: 'Food', icon: 'egg', home: 'food', script: 'nourish',
    routes: ['food'],
    side: [['food', 'Food', 'egg']],
    items: [
      ['food/30', '30 a week', 'egg', 'tap what you ate, resets Monday'],
      ['food/stats', 'Nutrients', 'leaf', 'weekly nutrients, activity and tips'],
      ['food/plan', 'Meal planner', 'flower', '4-week rotation, themed weeks'],
      ['food/recipes', 'Recipes & themes', 'book', 'recipes for one, favourites'],
      ['food/shop', 'Shopping list', 'home', 'built from your meal plan'],
      ['food/gut', 'Gut Reset Week', 'leaf', '7 days, 30+ plants, a ferment a day'],
    ] },
  { id: 'money', label: 'Money', tab: 'Money', icon: 'piggy', home: 'hub/money', script: 'abundance',
    routes: ['budget'],
    side: [['budget', 'Budget', 'piggy'], ['budget/jar', 'Adventure Jar', 'whaleshark']],
    items: [
      ['budget', 'Budget', 'piggy', '50/30/20, planned vs actual in rand'],
      ['budget/payslip', 'Payslip & benefits', 'book', 'commission, pension, medical aid'],
      ['budget/jar', 'Adventure Jar', 'whaleshark', 'a yearly savings goal, full of stars'],
      ['budget/nospend', 'No-spend days', 'leaf', 'a calendar of days you spent nothing'],
      ['budget/impulse', 'Impulse log', 'drop', 'what you bought, and what set it off'],
    ] },
  { id: 'heart', label: 'Heart & mind', tab: 'Heart', icon: 'heart', home: 'hub/heart', script: 'heart & mind',
    routes: ['manifest', 'heart', 'hard'],
    side: [['manifest', 'Manifestation', 'moon'], ['heart', 'Motivation', 'heart'], ['hard', 'Do Hard Things', 'mountains']],
    items: [
      ['manifest', 'Manifestation', 'moon', 'I see / I have / I feel, look back'],
      ['heart/dopamine', 'Dopamine menu', 'sparkle', 'starters, mains, sides, desserts'],
      ['hard', 'Do Hard Things', 'mountains', 'small brave steps, planned or done'],
      ['heart/wins', 'Wins jar', 'heart', 'every win, big or tiny'],
      ['heart/review', 'Weekly review', 'growth', 'your week in numbers + reflection'],
      ['heart/reset', 'Sunday reset', 'broom', 'set up the week ahead'],
      ['heart/dump', 'Brain dump', 'meditate', 'get it out of your head'],
    ] },
];

/** Which section a page belongs to */
export function sectionOf(name, param) {
  if (name === 'hub') return SECTIONS.find(s => s.id === param) || null;
  return SECTIONS.find(s => s.routes.includes(name)) || null;
}
