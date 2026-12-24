#!/usr/bin/env node
// getNeutralVariants gets its folder from spriteFolderAndExt(img.src). img.src is the DOM
// property, so it is an ABSOLUTE url. The folder must still reduce to the bare character name
// for /api/sprites/get, or the idle neutral-variant swap never finds a variant.
//   node tools/neutral-variants-url-cases.mjs [path/to/index.js]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(process.argv[2] || join(root, 'index.js'), 'utf8');
function grab(name) {
  const m = new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n    \\}').exec(src);
  if (!m) { console.error(name + ' not found'); process.exit(2); }
  return m[0];
}
const asked = [];
const mod = eval(`(function(){
  const neutralVariantCache = {};
  const spriteList = async (n) => { asked.push(n); return n === 'Rachel' ? [{label:'neutral',path:'/a.png'},{label:'neutral',path:'/b.png'}] : []; };
  ${grab('spriteFolderAndExt')}
  ${grab('getNeutralVariants')}
  return { spriteFolderAndExt, getNeutralVariants };
})()`);
let fails = 0;
for (const [label, url] of [
  ['relative src', '/characters/Rachel/neutral.png?t=1'],
  ['absolute src', 'https://st.example:8326/characters/Rachel/neutral.png?t=1'],
]) {
  asked.length = 0;
  const { folder, ext } = mod.spriteFolderAndExt(url);
  const out = await mod.getNeutralVariants(folder, ext);
  if (out.length !== 2) { fails++; console.log(`FAIL ${label}: variants ${out.length}, asked ${JSON.stringify(asked)}`); }
  else console.log(`ok ${label}`);
}
process.exit(fails ? 1 : 0);
