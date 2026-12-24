// fetchBackgroundsList must expire its cache after 10 minutes, so a background uploaded
// mid-session is seen without a page reload.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const src = readFileSync(fileURLToPath(new URL('../index.js', import.meta.url)), 'utf8');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const start = src.indexOf('    let backgroundsListPromise');
const end = src.indexOf('\n    }\n', src.indexOf('function fetchBackgroundsList')) + 7;
const body = src.slice(start, end);
let now = 1000000, calls = 0, files = ['a.jpg'];
const fetch = async () => { calls++; return { ok: true, status: 200, json: async () => ({ images: files.map(f => ({ filename: f })) }) }; };
const SillyTavern = { getContext: () => ({}) };
const f = new Function('fetch', 'SillyTavern', 'dbg', 'Date', body + '; return fetchBackgroundsList;')(fetch, SillyTavern, () => {}, { now: () => now });
let l = await f();
ok(l.length === 1 && calls === 1, 'first call fetches');
files = ['a.jpg', 'b.jpg'];
now += 5 * 60000;
l = await f();
ok(calls === 1 && l.length === 1, 'within 10 min the cache is used');
now += 6 * 60000;
l = await f();
ok(calls === 2 && l.length === 2, 'after 10 min the list is refetched and sees the new file');
console.log(fails ? fails + ' failed' : 'bglist-ttl-cases: ok');
process.exit(fails ? 1 : 0);
