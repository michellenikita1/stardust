// One marketing AI tool to learn each week, with a 15-minute starter task.
// The list was written in 2026; tools change fast, so add your own in the AI log.
import * as store from './store.js';
import * as D from './dates.js';
import { uid } from './ui.js';

export const AI_TOOLS = [
  { id: 'claude-projects', name: 'Claude Projects', url: 'https://claude.ai', what: 'Keep your brand guide, tone of voice and product facts in one place, so every draft sounds on-brand.',
    task: 'Make a Project for one brand. Add the brand guide and three good past posts, then ask for five Instagram captions for a new launch.' },
  { id: 'chatgpt-gpts', name: 'ChatGPT custom GPTs', url: 'https://chatgpt.com', what: 'Build a small assistant for a task you repeat, like salon promo copy or WhatsApp broadcasts.',
    task: 'Create a GPT called "Salon promo writer" with your rules (Rand pricing, SA spelling, no hype words). Test it on this month’s promo.' },
  { id: 'canva-magic', name: 'Canva Magic Studio', url: 'https://www.canva.com', what: 'Resize one design into every format, write copy in your brand kit, and remove backgrounds.',
    task: 'Take one product post and use Magic Switch to turn it into a Story, a WhatsApp image and an A4 salon poster.' },
  { id: 'firefly', name: 'Adobe Firefly', url: 'https://firefly.adobe.com', what: 'Generate and extend images that are safe for commercial use: backgrounds, textures and seasonal scenes.',
    task: 'Generate three backgrounds (summer, festive, clean studio) to place a product pack shot on.' },
  { id: 'notebooklm', name: 'NotebookLM', url: 'https://notebooklm.google.com', what: 'Upload reports or training PDFs and get a summary, an FAQ or a podcast-style audio overview.',
    task: 'Upload a product training PDF and make an audio overview to share with the sales reps.' },
  { id: 'perplexity', name: 'Perplexity', url: 'https://www.perplexity.ai', what: 'Research with sources: competitors, trends and what people are saying.',
    task: 'Ask: "What hair-care trends are South African salons talking about this month?" Check three of the sources.' },
  { id: 'gemini-workspace', name: 'Gemini in Google Workspace', url: 'https://gemini.google.com', what: 'Summarise long email threads, draft replies and build tables in Sheets.',
    task: 'Summarise the longest email thread in your inbox into three actions and a draft reply.' },
  { id: 'capcut', name: 'CapCut', url: 'https://www.capcut.com', what: 'Quick Reels and TikToks with auto captions, templates and beat sync.',
    task: 'Turn a 30-second salon video into a captioned Reel using a template.' },
  { id: 'descript', name: 'Descript', url: 'https://www.descript.com', what: 'Edit video by editing the transcript, remove filler words, and fix your voice with Studio Sound.',
    task: 'Record a 1-minute product tip, delete the "ums" from the transcript, and export it.' },
  { id: 'opusclip', name: 'Opus Clip', url: 'https://www.opus.pro', what: 'Cut a long video (a webinar or education session) into short clips for social media.',
    task: 'Feed it one education session recording and pick the two best clips it suggests.' },
  { id: 'heygen', name: 'HeyGen', url: 'https://www.heygen.com', what: 'Avatar and translated videos: one script, many languages.',
    task: 'Make a 20-second "how to use" video and try an Afrikaans or isiZulu version.' },
  { id: 'elevenlabs', name: 'ElevenLabs', url: 'https://elevenlabs.io', what: 'Natural voice-overs for videos, adverts and training.',
    task: 'Generate a voice-over for a 15-second ad script in two different voices and compare them.' },
  { id: 'ideogram', name: 'Ideogram', url: 'https://ideogram.ai', what: 'Images with readable text: posters, sale banners and event invites.',
    task: 'Make an event invite poster with the date and venue spelled correctly in the image.' },
  { id: 'midjourney', name: 'Midjourney', url: 'https://www.midjourney.com', what: 'Mood boards and campaign concepts with a strong look.',
    task: 'Create a 4-image mood board for a summer campaign and save the style you like.' },
  { id: 'gamma', name: 'Gamma', url: 'https://gamma.app', what: 'Turn notes into a polished presentation in minutes.',
    task: 'Paste your notes for a salon review and let it build the first draft of the deck.' },
  { id: 'meta-ai-ads', name: 'Meta Advantage+ creative', url: 'https://www.facebook.com/business/ads', what: 'AI variations of your Facebook and Instagram ads: text, backgrounds and formats.',
    task: 'In Ads Manager, switch on creative enhancements for one small ad and compare the variations.' },
  { id: 'klaviyo-ai', name: 'Email AI (Klaviyo or Mailchimp)', url: 'https://www.klaviyo.com', what: 'Subject lines, send-time optimisation and segment ideas for email campaigns.',
    task: 'Ask for ten subject lines for a salon newsletter and A/B test the best two.' },
  { id: 'later-buffer', name: 'Later or Buffer AI assistant', url: 'https://buffer.com', what: 'Plan a month of posts, with captions and hashtags, in one sitting.',
    task: 'Draft next week’s posts for one brand and schedule them.' },
  { id: 'runway', name: 'Runway', url: 'https://runwayml.com', what: 'Turn a still product photo into a short moving clip.',
    task: 'Animate one pack shot into a 5-second loop for a Story.' },
  { id: 'chatgpt-data', name: 'AI for sales data', url: 'https://claude.ai', what: 'Upload a sales spreadsheet and ask for trends, charts and a one-page story.',
    task: 'Upload last month’s sell-in (with names removed) and ask: "Which three salons grew most, and why might that be?"' },
];

const REF = '2024-01-01';
/** This week's suggestion: one per week, skipping ones you've tried or skipped */
export function toolOfWeek(d = D.today()) {
  const st = store.get('aitools', { tried: {}, skipped: {} });
  const all = [...AI_TOOLS, ...store.get('aitools:mine', [])];
  const ws = D.weekStart(d);
  if (st.pick?.ws === ws) return all.find(t => t.id === st.pick.id) || null;
  const open = all.filter(t => !st.tried[t.id] && !st.skipped[t.id]);
  const pool = open.length ? open : all;
  const n = Math.floor(D.diffDays(REF, ws) / 7);
  return pool[((n % pool.length) + pool.length) % pool.length];
}
export const toolStatus = id => { const st = store.get('aitools', { tried: {}, skipped: {} }); return st.tried[id] ? 'tried' : st.skipped[id] ? 'skipped' : ''; };
export function markTried(t) {
  store.update('aitools', s => { s.tried = { ...s.tried, [t.id]: D.today() }; s.pick = { ws: D.weekStart(D.today()), id: t.id }; }, { tried: {}, skipped: {} });
  store.update('ailog', l => [{ id: uid(), date: D.today(), learned: `Tried ${t.name}: ${t.task}`, use: t.what, tag: 'work' }, ...l], []);
}
/** Skip this week's tool; the next one is picked straight away */
export function skipTool(t) {
  store.update('aitools', s => { s.skipped = { ...s.skipped, [t.id]: D.today() }; delete s.pick; }, { tried: {}, skipped: {} });
}
export function addMyTool(name, url, what) {
  store.update('aitools:mine', l => [...l, { id: 'mine-' + uid(), name, url, what, task: 'Spend 15 minutes trying the one feature you’re most curious about.' }], []);
}
