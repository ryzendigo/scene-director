// A chat switch while runMoodVerdict awaits the classifier or the sprite list must drop
// the old verdict (it would /emote the old label into the new chat), and lastPose is
// per-chat state that onChatChanged has to reset.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const src = readFileSync(fileURLToPath(new URL('../index.js', import.meta.url)), 'utf8');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const fn = /async function runMoodVerdict[\s\S]*?\n    \}\n/.exec(src)[0];
ok(/const gen = chatGen;/.test(fn), 'runMoodVerdict captures chatGen');
ok(/await classifyLocal[^\n]*\n\s*if \(gen !== chatGen\) return;/.test(fn), 'guard after classifyLocal');
ok(/await spriteList[^\n]*\n\s*if \(gen !== chatGen\) return;/.test(fn), 'guard after spriteList');
const oc = /function onChatChanged[\s\S]*?\n    (?:async )?function /.exec(src)[0];
ok(/^\s+lastPose = null;/m.test(oc), 'onChatChanged resets lastPose');
console.log(fails ? fails + ' failed' : 'mood-chat-switch-cases: ok');
process.exit(fails ? 1 : 0);
