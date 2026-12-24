// The thought-tooltip cache must not serve stale text after a regex setting changes.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const src = readFileSync(fileURLToPath(new URL('../index.js', import.meta.url)), 'utf8');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const start = src.indexOf('    const thoughtCache');
const end = src.indexOf('    let tipTimer');
const body = src.slice(start, end);
const chat = [{ is_user: false, mes: 'She wondered why. She felt afraid.', swipe_id: 0 }];
const SillyTavern = { getContext: () => ({ chat }) };
const memberExtract = (raw) => ({ parts: raw.split('. ').map(t => ({ text: t, kind: 'narration', w: 1 })) });
const compileRegex = (s) => (s ? new RegExp(s, 'i') : null);
const contentHash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return String(h); };
const f = new Function('SillyTavern', 'memberExtract', 'compileRegex', 'contentHash', 'MoodEngine', 'ownColorHex',
  body + '; return thoughtsFor;')(SillyTavern, memberExtract, compileRegex, contentHash, {}, () => '');
const settings = { interiorityRegex: 'wondered', cast: [{ key: 'c1', nameRegex: 'x' }] };
ok(/wondered/.test(f('c1', null, null, settings)), 'first regex matches');
settings.interiorityRegex = 'afraid';
const out = f('c1', null, null, settings);
ok(/afraid/.test(out) && !/wondered/.test(out), 'after the regex edit the tooltip follows it, got: ' + out);
console.log(fails ? fails + ' failed' : 'thought-cache-cases: ok');
process.exit(fails ? 1 : 0);
