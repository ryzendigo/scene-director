// A settings change (Apply, Import, cards, the inject toggle) must defeat the rebuildWardrobe
// signature gate, or the old [WARDROBE] injection stays until the chat text changes.
// Checks that refreshStatics clears lastRebuildSig, then drives the lifted gate.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const src = readFileSync(fileURLToPath(new URL('../index.js', import.meta.url)), 'utf8');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };

const rs = /function refreshStatics\(settings\) \{([\s\S]*?)\n    \}\n/.exec(src);
ok(!!rs, 'refreshStatics found');
const resets = !!rs && /lastRebuildSig\s*=\s*null/.test(rs[1]);
ok(resets, 'refreshStatics resets lastRebuildSig');

const g = /let lastRebuildSig = null;\n    function wardrobeSig[\s\S]*?\n    \}\n/.exec(src)[0];
const gate = /function rebuildWardrobe\(force\) \{\n        try \{\n[\s\S]*?catch \(e\) \{ lastRebuildSig = null; \}/.exec(src)[0]
  .replace(/lastRebuildSig = sig;\n\s*\} catch[\s\S]*$/, 'lastRebuildSig = sig; } catch (e) {}');
let injected = 'ON'; const chat = [{ mes: 'she wears a red dress' }]; const settings = { wardrobeInject: true };
const mk = new Function('SillyTavern', 'chat', 'settings', 'setInj', 'refreshStatics', `
  function contentHash(s){return s.length}
  ${g}
  ${gate}
  setInj(settings.wardrobeInject ? 'ON' : 'OFF'); }
  const refresh = ${resets ? 'function(){ lastRebuildSig = null; }' : 'function(){}'};
  return { rebuildWardrobe, refresh };`);
const { rebuildWardrobe, refresh } = mk({ getContext: () => ({ chat }) }, chat, settings, v => { injected = v; });
rebuildWardrobe();
settings.wardrobeInject = false;
refresh(); rebuildWardrobe();
ok(injected === 'OFF', 'injection follows the untick without a new message (got ' + injected + ')');
console.log(fails ? fails + ' failed' : 'wardrobe-resync-cases: ok');
process.exit(fails ? 1 : 0);
