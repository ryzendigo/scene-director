// A lingering cast chip must age once per NEW message, not once per onMessage() call
// (card edits, swipes and chat reloads re-run it for the same last message).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const src = readFileSync(process.env.SD_SRC || fileURLToPath(new URL('../index.js', import.meta.url)), 'utf8');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const a = src.indexOf('const nowKeys = new Set(present.map');
const b = src.indexOf('persistPresence();', a);
ok(a > 0 && b > a, 'presence aging block found');
const body = src.slice(a, b);
const castPresence = new Map(), unknownInfo = new Map();
const settings = { cast: [{ key: 'june', label: 'June' }] };
let chatLen = 1, agedIdx = -1;
// Same getter/setter pair the extension uses, so the block sees live module state.
const run = new Function('castPresence', 'unknownInfo', 'settings', 'dbg', 'PRESENCE_MISS_LIMIT_', 'present', 'S',
  'const presenceMsgIdx = () => S.len - 1; let presenceAgedIdx = S.aged;\n' + body + '; S.aged = presenceAgedIdx; return lingering.length;');
const S = { len: 1, aged: -1 };
const tick = (present) => run(castPresence, unknownInfo, settings, () => {}, () => 3, present, S);
const june = [{ member: settings.cast[0], pos: 5, strong: true }];
S.len = 1; tick(june);                                   // June speaks in message 0
S.len = 2; tick([]);                                     // message 1: first silent message
ok(castPresence.get('june')?.miss === 1, 'miss is 1 after one silent message');
tick([]); tick([]);                                      // two card edits on the same message
ok(castPresence.get('june')?.miss === 1, 'card edits do not age presence (got ' + castPresence.get('june')?.miss + ')');
S.len = 3; tick([]);                                     // message 2: second silent message
ok(castPresence.get('june')?.miss === 2, 'second real silent message ages to 2');
// Delete the last message, then regenerate: the new message lands on the same index and must still age.
// MESSAGE_DELETED has to move the aged index back, or that message is skipped.
const del = /MESSAGE_DELETED\)[^\n]*/.exec(src);
ok(del && /presenceAgedIdx\s*=\s*presenceMsgIdx\(\)/.test(del[0]), 'MESSAGE_DELETED resyncs presenceAgedIdx');
// Behaviour: after the hook resets aged to the post-delete index, the regenerated message ages by one.
S.len = 3; S.aged = 2; castPresence.set('june', { miss: 0, strong: true });
S.aged = 1;                                               // hook ran after deleting idx 2 (len 2 -> last idx 1)
S.len = 3; tick([]);                                      // regenerated message back at idx 2
ok(castPresence.get('june')?.miss === 1, 'regenerated message at the same index ages (got ' + castPresence.get('june')?.miss + ')');
console.log(fails ? fails + ' failed' : 'presence-aging-cases: ok');
process.exit(fails ? 1 : 0);
