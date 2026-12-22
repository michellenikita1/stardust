// "Old love, new love": spot an old relationship pattern and practise a new one. Built on the exercise template.
// Inspired by Joe Hudson's Art of Accomplishment episodes (see SOURCES), in our own words. Not made or endorsed by him.
// Entries live in private storage: this device only, behind the Therapy PIN if you set one.
import { uid } from './ui.js';
import * as D from './dates.js';
import { getP, updateP } from './private.js';
import { tagStep } from './dbt.js';

export const SOURCES = [
  ['How Love Gets Confused', 'https://artofaccomplishment.com/podcast/how-love-gets-confused'],
  ['How Relationships Reveal Us', 'https://artofaccomplishment.com/podcast/how-relationships-reveal-us'],
  ['How To Fight Well', 'https://www.artofaccomplishment.com/podcast/how-to-fight-well'],
];

const LEARNED = ['Being criticised', 'Having to earn it', 'Being good or quiet', 'Looking after others', 'Someone distant', 'Being controlled', 'Shouting or conflict', 'Never knowing what mood', 'Being compared', 'Worry', 'Money or gifts', 'Feelings weren’t talked about', 'Mostly warm and safe'];
const REPEATS = ['I choose unavailable people', 'I pull away when it gets close', 'I over-give', 'I try to fix them', 'I hide what I need', 'I test them', 'I wait for them to change', 'I lose myself in it', 'I pick critical people', 'I keep the peace', 'I get bored when it’s calm', 'I stay too long', 'I leave first'];
const HARD = ['I feel unseen', 'I try to change them', 'I defend myself', 'I go quiet', 'I explain and explain', 'I blame them', 'I blame myself', 'I manage their mood', 'I act like I’m fine'];
const UNDER = ['Heartbreak', 'Fear', 'Shame', 'Anger', 'Loneliness', 'Grief', 'Helplessness', 'Wanting', 'Joy (it felt risky)'];
const NEEDS = ['To feel safe', 'To be seen', 'To be chosen', 'Closeness', 'Freedom', 'Honesty', 'Play', 'Rest', 'Respect', 'To matter'];

const tags = (key, list) => (b, e, s) => tagStep(b, e, s, key, list);

export const LOVE = {
  id: 'love-map',
  title: 'Old love, new love',
  credit: 'Inspired by Joe Hudson (The Art of Accomplishment)',
  intro: 'We tend to look for the kind of love we first learned, even when it hurt. Find one old pattern, feel what’s underneath it, and choose a small new move to practise.',
  steps: [
    { title: 'What came with love?', help: 'As a child, whatever came along with love can start to feel like love. What was mixed in with yours? This isn’t about blaming anyone.', render: tags('learned', LEARNED),
      fields: [{ k: 'learnedText', label: 'What it looked like', hint: 'e.g. I got attention when I did well, and silence when I didn’t', long: true }] },
    { title: 'What keeps repeating?', help: 'Think of your last two or three relationships, dates or crushes. What did they have in common?', render: tags('repeats', REPEATS),
      fields: [{ k: 'repeatsText', label: 'The pattern, in one sentence', hint: 'e.g. I work hard to win over someone who’s half in', long: true }] },
    { title: 'How do I keep it going?', help: 'There are three common ways to keep a pattern alive. Fill in any that ring true and skip the rest. Be curious, not harsh.',
      fields: [
        { k: 'pick', label: 'I pick people who fit it', hint: 'e.g. I like the ones who take days to reply', long: true },
        { k: 'invite', label: 'I bring it out in people', hint: 'e.g. I keep asking if they’re annoyed, until they are', long: true },
        { k: 'prove', label: 'I only notice the proof', hint: 'e.g. I remember the one cancelled date, not the five good ones', long: true },
      ] },
    { title: 'When it gets hard', help: 'What do you do when you feel hurt or far apart?', render: tags('hard', HARD),
      fields: [{ k: 'hardText', label: 'What I want them to do differently', hint: 'e.g. I want them to just know when I’m upset', long: true }] },
    { title: 'The feeling underneath', help: 'If you couldn’t blame them, or yourself, what would you have to feel? Take three slow breaths and notice where it sits in your body. If it’s too much, tap “save & close” and come back another day.', render: tags('under', UNDER),
      fields: [{ k: 'underText', label: 'What I’ve been trying not to feel', hint: 'e.g. How sad I am that I had to try so hard', long: true }] },
    { title: 'What do I really need?', help: 'Start with what you want, then ask “what’s the need behind that?” until it feels simple and true.', render: tags('needs', NEEDS),
      fields: [
        { k: 'want', label: 'I want…', hint: 'e.g. A text from them every day' },
        { k: 'behind', label: 'The need behind that', hint: 'e.g. To know I’m on their mind' },
        { k: 'deeper', label: 'And behind that', hint: 'e.g. To feel I matter' },
      ] },
    { title: 'Love for the younger me', help: 'Picture yourself at about three years old. How did that child want to be loved? Say it to them now.',
      fields: [
        { k: 'young', label: 'What I’d tell them', hint: 'e.g. You don’t have to do anything to be loved. I’m here.', long: true },
        { k: 'dontNeed', label: 'To be loved, I don’t need to…', hint: 'e.g. accept being criticised' },
      ] },
    { title: 'My boundary', help: 'A boundary says what you will do. It isn’t a rule for the other person, and you can hold one with an open heart.',
      fields: [{ k: 'boundary', label: 'If this happens, I will…', hint: 'e.g. If plans stay vague for two weeks, I’ll say I’m looking for something steady and step back', long: true }] },
    { title: 'My new pattern', help: 'Pick something different, even if it’s tiny. It may feel wrong or scary at first. That can simply mean it’s new.',
      fields: [
        { k: 'when', label: 'When…', hint: 'e.g. someone kind shows steady interest' },
        { k: 'instead', label: 'instead of…', hint: 'e.g. losing interest and going quiet' },
        { k: 'will', label: 'I will…', hint: 'e.g. stay for one more date and say what I enjoyed' },
        { k: 'next', label: 'One small experiment this week (goes to Do Hard Things)', hint: 'e.g. Tell a friend one thing I need' },
      ] },
  ],
};

export const newEntry = () => ({
  id: uid(), started: D.today(), step: 0, status: 'draft', learned: [], repeats: [], hard: [], under: [], needs: [],
  ...Object.fromEntries(LOVE.steps.flatMap(s => s.fields).map(f => [f.k, ''])), hardId: null, log: [],
});
export const entries = () => getP('lovemap', []);
export const saveEntry = e => updateP('lovemap', l => { const i = l.findIndex(x => x.id === e.id); if (i < 0) l.unshift(e); else l[i] = e; }, []);
export const deleteEntry = id => updateP('lovemap', l => l.filter(x => x.id !== id), []);
/** kind: 'saw' (noticed the old pattern) or 'new' (did the new one) */
export const logPractice = (id, kind, note = '') => updateP('lovemap', l => { l.find(x => x.id === id)?.log.unshift({ id: uid(), date: D.today(), kind, note }); }, []);
export const undoPractice = (id, logId) => updateP('lovemap', l => { const e = l.find(x => x.id === id); if (e) e.log = e.log.filter(x => x.id !== logId); }, []);
