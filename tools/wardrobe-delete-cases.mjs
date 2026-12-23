// Deleting a message must rebuild the wardrobe, or the outfit worn only in the deleted
// message lingers in the HUD and the [WARDROBE] injection until the next message arrives.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const src = readFileSync(fileURLToPath(new URL('../index.js', import.meta.url)), 'utf8');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
ok(/MESSAGE_DELETED[\s\S]{0,200}?rebuildWardrobe\b/.test(src), 'MESSAGE_DELETED is hooked to rebuildWardrobe');
// The signature gate must see a deletion as a change, so a plain (unforced) rebuild is enough.
const g = /function wardrobeSig[\s\S]*?\n    \}\n/.exec(src)[0];
const sig = new Function('contentHash', g + '; return wardrobeSig;')(s => s.length);
ok(sig([{ mes: 'a' }, { mes: 'bb' }]) !== sig([{ mes: 'a' }]), 'sig changes when the last message is deleted');
console.log(fails ? fails + ' failed' : 'wardrobe-delete-cases: ok');
process.exit(fails ? 1 : 0);
