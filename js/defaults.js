// Starting content. Everything here can be edited inside the app;
// your edits are saved to your database and replace these defaults.

export const AREAS = [
  { id: 'wealth', name: 'Wealth', icon: 'piggy', tone: 'stone' },
  { id: 'health', name: 'Health', icon: 'dice', tone: 'sage' },
  { id: 'family', name: 'Family', icon: 'family', tone: 'rose' },
  { id: 'love', name: 'Love', icon: 'hands', tone: 'rose' },
  { id: 'career', name: 'Career', icon: 'ola', tone: 'stone' },
  { id: 'spirit', name: 'Spirituality', icon: 'world', tone: 'lav' },
  { id: 'growth', name: 'Personal Development', icon: 'book', tone: 'sage' },
];

export const MODES = {
  low: { label: 'Low', sub: '2-minute versions', note: 'Low day: the 2-minute version is a full win. Showing up is the habit.' },
  med: { label: 'Medium', sub: 'steady', note: 'Medium day: steady and kind. Do the normal version and stop there.' },
  high: { label: 'High', sub: 'go big', note: 'High day: energy is here. Stretch a little, and still leave some in the tank.' },
};

export const DEFAULT_HABITS = [
  { id: 'gratitude', name: 'Gratitude', area: 'spirit', anchor: 'After I pour my morning water',
    versions: { low: 'Name one thing I’m grateful for', med: 'Write three gratitudes', high: 'Write three gratitudes and why each matters' } },
  { id: 'eating', name: 'Healthy Eating', area: 'health', anchor: 'When I make breakfast',
    versions: { low: 'Add one plant to a meal', med: 'Two plant-rich meals today', high: 'Eat from my meal plan all day' } },
  { id: 'mindful', name: 'Mindfulness', area: 'spirit', anchor: 'After I brush my teeth',
    versions: { low: 'Three slow breaths', med: 'Five-minute body scan', high: 'Fifteen-minute mindful walk' } },
  { id: 'reading', name: 'Reading', area: 'growth', anchor: 'After my tarot pull', minutes: true, reading: true,
    versions: { low: 'Read one page', med: 'Read for 15 minutes', high: 'Read 30 minutes and note one idea' } },
  { id: 'nightread', name: 'Read at night', area: 'growth', anchor: 'Instead of starting a series after dinner', minutes: true, reading: true,
    versions: { low: 'Read one page in bed', med: 'Read for 20 minutes', high: 'Read for 45 minutes, screens off' } },
];
export const NIGHT_READ = DEFAULT_HABITS[4];

// Two morning routines: hair-wash day and no-wash day.
// Times are worked out from the wake-up time plus each block's minutes,
// so moving a block or changing its minutes shifts everything after it.
export const ROUTINE_TIMES = { wake: '04:45', out: '07:30' };
const B = {
  wake: m => ({ id: 'wake', name: 'Wake up', minutes: m, versions: { low: 'Glass of water, open the curtains', med: 'Water, curtains, make the bed', high: 'Water, curtains, bed, quick stretch' } }),
  meditation: m => ({ id: 'meditation', name: 'Meditation', kind: 'meditation', minutes: m, timer: { low: 2, med: 10, high: 20 }, versions: { low: '2-minute breathing', med: '10-minute meditation', high: '20-minute meditation' } }),
  workout: m => ({ id: 'workout', name: 'Workout', minutes: m, versions: { low: '10-minute stretch or walk', med: '30-minute session', high: m >= 60 ? '1-hour session' : `${m}-minute session` } }),
  cleanup: m => ({ id: 'cleanup', name: 'Clean-up time', minutes: m, versions: { low: 'One cleaning task', med: 'Today’s daily cleaning tasks', high: 'Daily tasks plus one weekly task' } }),
  tarot: m => ({ id: 'tarot', name: 'Tarot card pull', kind: 'tarot', minutes: m, versions: { low: 'Pull a card, read its keywords', med: 'Pull a card and write one line', high: 'Pull a card and journal on it' } }),
  read: m => ({ id: 'read', name: 'Reading & journaling', minutes: m, versions: { low: 'One page, one sentence', med: 'Read a little, write a few lines', high: 'Read and journal properly' } }),
};
export const DEFAULT_ROUTINES = {
  nowash: [B.wake(10), B.meditation(20), B.workout(60),
    { id: 'shower', name: 'Shower (no hair wash)', minutes: 20, versions: { low: 'Quick shower', med: 'Shower and skincare', high: 'Shower, skincare, body care' } },
    B.cleanup(15), B.tarot(10), B.read(25)],
  wash: [B.wake(10), B.meditation(10), B.workout(45),
    { id: 'shower', name: 'Shower, wash & dry hair', minutes: 60, versions: { low: 'Wash, quick blow-dry', med: 'Wash, treatment, blow-dry', high: 'Full hair ritual and skincare' } },
    B.cleanup(10), B.tarot(5), B.read(10)],
};
export const OUT_DOOR = { low: 'Keys, bag, go', med: 'Keys, bag, water bottle, go', high: 'Bag packed, lunch, water, go' };

export const MOODS = [
  { id: 1, label: 'Heavy', f: 0 },
  { id: 2, label: 'Low', f: 0.22 },
  { id: 3, label: 'Okay', f: 0.5 },
  { id: 4, label: 'Good', f: 0.78 },
  { id: 5, label: 'Glowing', f: 1 },
];

export const CYCLE = [
  { id: 'menstrual', label: 'Menstrual', hint: 'Rest and reflect week. Gentle movement, light plans, extra warmth. A Low day is wise.', mode: 'low' },
  { id: 'follicular', label: 'Follicular', hint: 'Rising energy. Great time to start new things, plan and learn.', mode: 'med' },
  { id: 'ovulatory', label: 'Ovulatory', hint: 'High-energy week: plan big tasks, hard workouts and social things.', mode: 'high' },
  { id: 'luteal', label: 'Luteal', hint: 'Winding down. Finish tasks rather than start them, cosy routines, be kind to yourself.', mode: 'med' },
];

export const AFFIRMATIONS = [
  'I am becoming the woman I picture on my vision board, one small choice at a time.',
  'Small steps still move me forward.',
  'I am allowed to rest and still be on track.',
  'Every habit I keep is a vote for who I am becoming.',
  'I trust my timing. What is meant for me is finding me.',
  'My energy is precious and I spend it on what matters.',
  'I am calm, capable and creative.',
  'Money flows to me easily, and I take good care of it.',
  'My body is strong and I treat it with love.',
  'I lead my brand with confidence and fresh ideas.',
  'I welcome adventure, wonder and new places.',
  'I learn something new every day, and it compounds.',
  'I am worthy of deep, easy, joyful love.',
  'I don’t need a perfect day. I need a kind one.',
  'Missing once is human. Coming back is my superpower.',
  'I release what I can’t control and focus on my next small step.',
  'I am proud of how far I’ve come.',
  'My home is a calm space that supports me.',
  'I listen to my body and give it what it needs.',
  'The universe is working with me, not against me.',
  'I create space for good things to arrive.',
  'I am consistent, not perfect, and that is enough.',
  'My ideas are valuable and I share them with confidence.',
  'I choose progress over pressure.',
  'Today I will do one thing future me will thank me for.',
  'I am grounded like a mountain and open like the sky.',
  'I attract opportunities that light me up.',
  'I am gentle with myself and fierce about my dreams.',
  'My story is still being written, and it is a good one.',
  'I glow when I keep promises to myself.',
];

// ---------- Tarot (78 cards with learning keywords) ----------
const MAJORS = [
  ['The Fool', 'new beginnings, leap of faith, innocence'],
  ['The Magician', 'manifestation, skill, willpower'],
  ['The High Priestess', 'intuition, inner knowing, mystery'],
  ['The Empress', 'abundance, nurturing, creativity'],
  ['The Emperor', 'structure, authority, stability'],
  ['The Hierophant', 'tradition, learning, guidance'],
  ['The Lovers', 'love, alignment, choices from the heart'],
  ['The Chariot', 'determination, direction, victory'],
  ['Strength', 'courage, gentle power, patience'],
  ['The Hermit', 'reflection, solitude, inner guidance'],
  ['Wheel of Fortune', 'cycles, change, luck turning'],
  ['Justice', 'truth, fairness, cause and effect'],
  ['The Hanged Man', 'pause, surrender, new perspective'],
  ['Death', 'endings, transformation, making space'],
  ['Temperance', 'balance, moderation, healing'],
  ['The Devil', 'attachments, habits, temptation'],
  ['The Tower', 'sudden change, revelation, breakthrough'],
  ['The Star', 'hope, renewal, inspiration'],
  ['The Moon', 'intuition, dreams, uncertainty'],
  ['The Sun', 'joy, success, vitality'],
  ['Judgement', 'awakening, reflection, a calling'],
  ['The World', 'completion, wholeness, travel'],
];
const SUITS = [
  ['Wands', 'fire: passion, creativity, action'],
  ['Cups', 'water: emotions, love, relationships'],
  ['Swords', 'air: thoughts, truth, decisions'],
  ['Pentacles', 'earth: money, body, work, home'],
];
const RANKS = [
  ['Ace', 'a fresh start, a seed of'],
  ['Two', 'balance and choices in'],
  ['Three', 'growth and collaboration in'],
  ['Four', 'stability and rest in'],
  ['Five', 'challenge or loss in'],
  ['Six', 'harmony, giving and moving on in'],
  ['Seven', 'perseverance and assessment in'],
  ['Eight', 'movement and mastery in'],
  ['Nine', 'near-completion and resilience in'],
  ['Ten', 'completion and culmination of'],
  ['Page', 'curiosity and a new message in'],
  ['Knight', 'pursuit and bold action in'],
  ['Queen', 'nurturing mastery of'],
  ['King', 'leadership and control of'],
];
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];

export const TAROT = [
  ...MAJORS.map(([name, kw], i) => ({ id: 'M' + i, name, num: ROMAN[i], arcana: 'Major Arcana', keywords: kw, suit: null })),
  ...SUITS.flatMap(([suit, sk]) => RANKS.map(([rank, rk], i) => ({
    id: suit[0] + i, name: `${rank} of ${suit}`, num: i < 10 ? String(i + 1) : rank[0], arcana: suit, suit,
    keywords: `${rk} ${sk.split(': ')[1].split(',')[0]}`, element: sk,
  }))),
];
export const REVERSED_HINT = 'Reversed: the energy is blocked, turned inward or delayed. Ask what is holding it back.';

export const SPREADS = [
  { id: 'ppf', name: 'Past · Present · Future', positions: ['Past', 'Present', 'Future'] },
  { id: 'sao', name: 'Situation · Action · Outcome', positions: ['Situation', 'Action', 'Outcome'] },
  { id: 'mbs', name: 'Mind · Body · Spirit', positions: ['Mind', 'Body', 'Spirit'] },
  { id: 'yno', name: 'You · The other · The connection', positions: ['You', 'The other', 'The connection'] },
];

// ---------- Stage 2: goals ----------
export const DEFAULT_GOALS = {
  wealth: [{ id: 'g-w0', text: 'Pay off my bond', progress: 0, money: { kind: 'debt', start: 0, entries: [], rate: 0, monthly: 0 } }, { id: 'g-w1', text: 'Build my emergency fund', progress: 0 }, { id: 'g-w2', text: 'Start a side income', progress: 0 }],
  health: [{ id: 'g-h1', text: '5 workouts a week', progress: 0 }, { id: 'g-h2', text: 'Six-pack: core work 3× a week', progress: 0 }, { id: 'g-h3', text: 'Eat 30 plants a week', progress: 0 }],
  family: [{ id: 'g-f1', text: 'Quality time with family every month', progress: 0 }],
  love: [{ id: 'g-l1', text: 'Stay open-hearted and kind to myself', progress: 0 }],
  career: [
    { id: 'g-c1', text: 'Become a better brand manager for OLAPLEX', progress: 0 },
    { id: 'g-c2', text: 'Learn one new AI skill a week for brand work', progress: 0 },
    { id: 'g-c3', text: 'Deepen my product and education knowledge', progress: 0 },
  ],
  spirit: [{ id: 'g-s1', text: 'Daily meditation', progress: 0 }, { id: 'g-s2', text: 'Learn all 78 tarot cards', progress: 0 }],
  growth: [{ id: 'g-g1', text: 'Read 12 books', progress: 0 }, { id: 'g-g2', text: 'Therapy: keep showing up for myself', progress: 0 }],
};

// ---------- Stage 2: fitness ----------
export const FIT_TYPES = [
  { id: 'gym', label: 'Gym' },
  { id: 'home', label: 'Home workout' },
  { id: 'weekend', label: 'Weekend activity' },
];
export const WEEKEND_ACTIVITIES = ['parkrun', 'Hike', 'Other'];
export const FIT_DURATIONS = [{ id: 30, label: '30 min' }, { id: 60, label: '1 hour' }];
export const BODY_AREAS = ['Arms', 'Legs', 'Abs/Core', 'Back', 'Glutes', 'Chest/Shoulders', 'Cardio', 'Full body', 'Stretching/Mobility'];
export const FIT_TARGET = { total: 5, weekday: 4, weekend: 1, core: 3 };

// ---------- Stage 2: break a bad habit ----------
export const URGE_TRIGGERS = ['Bored', 'Stressed', 'Tired', 'Social', 'Sad', 'Hungry', 'Lonely', 'Celebrating', 'Habit / autopilot'];
export const INVERSION = [
  { id: 'invisible', law: 'Make it invisible', prompt: 'How have I removed the cues?' },
  { id: 'unattractive', law: 'Make it unattractive', prompt: 'What do I tell myself about what it really costs me?' },
  { id: 'difficult', law: 'Make it difficult', prompt: 'What friction have I added?' },
  { id: 'unsatisfying', law: 'Make it unsatisfying', prompt: 'Who holds me accountable, or what’s the consequence?' },
];

export const AI_TAGS = ['work', 'personal', 'side hustle'];

// ---------- Cleaning checklist ----------
// weekly tasks have a suggested weekday (0 = Monday … 6 = Sunday)
const t = (name, extra = {}) => ({ id: name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''), name, ...extra });
export const DEFAULT_CLEANING = {
  daily: [t('Make bed', { essential: true }), t('Clean dishes', { essential: true }), t('Pick up laundry'), t('Wipe counters', { essential: true }), t('Clean sink'), t('Pick up clutter'), t('Sweep floors'), t('Take out trash')],
  weekly: [t('Change bed sheets', { day: 6 }), t('Vacuum carpets & rugs', { day: 5 }), t('Mop floors', { day: 5 }), t('Dust furniture', { day: 0 }), t('Deep clean kitchen', { day: 6 }), t('Clean oven/microwave', { day: 2 }), t('Wipe appliances', { day: 1 }), t('Clean toilets', { day: 3 }), t('Clean shower & bath', { day: 3 }), t('Clean mirrors', { day: 4 })],
  monthly: [t('Clean fridge'), t('Wipe kitchen cabinets'), t('Clean windows & doors'), t('Declutter cabinets'), t('Wash out bins'), t('Wash pillows & blankets'), t('Clean bathroom cabinets'), t('Wash bath rugs')],
  yearly: [t('Deep clean upholstery'), t('Deep clean carpets'), t('Clean storage areas'), t('Scrub fridge & freezer'), t('Wash blinds'), t('Empty and declutter shelves'), t('Clean air conditioners'), t('Wash duvets & blankets')],
};
