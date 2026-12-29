// The player's character: loading it from the save, and one visit to the editor. No DOM and no three.js here: Node tests use it.
import { cleanPlayer, randomLook, DEFAULT, OUTFITS } from './shared/player.js';

const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };
/** The player from a save. Saves from before the editor had only clothes: she keeps what she wore. */
export const loadPlayer = (save) => cleanPlayer(save?.player ?? { outfit: save?.outfits?.current });
/** What the address asks for (tests): ?player=<json> and ?outfit=<id> go over the saved player. */
export function askedPlayer(saved, query) { const p = parse(query.get('player')), o = query.get('outfit'); return cleanPlayer({ ...saved, ...(p && typeof p === 'object' ? p : {}), ...(o && { outfit: o }) }); }

/** What changed (the strongest one): 'outfit', 'pick' (hair, hat, a colour...), 'slide' (a slider moved), 'words' (name or address) or ''. */
export function changeOf(a, b) {
  if (a.outfit !== b.outfit) return 'outfit'; const keys = Object.keys(b.look).filter((k) => a.look[k] !== b.look[k]);
  if (keys.length) return keys.some((k) => typeof b.look[k] === 'string') ? 'pick' : 'slide'; return a.name !== b.name || a.g !== b.g ? 'words' : '';
}

const WHY = { noface: 'noface', busy: 'busyday' };
/**
 * show(player, what, fromUi): put it on the screen; what as in changeOf, or 'photo'. fromUi: the ui made this change, so it needs no news of it.
 * keep(player): save it. close(): leave the editor. photoState(name). analyse(file, look) as in photo.js.
 */
export function createEditor({ show, keep, close, photoState, analyse, rand = Math.random }) {
  let on = false, before = null, now = null, ask = 0;
  const set = (p, what, fromUi) => { const old = now; now = cleanPlayer(p); const w = what ?? changeOf(old, now); show(now, w, fromUi && w !== 'words'); }; // name and address change words all over, also in the editor
  const leave = () => { on = false; ask++; close(); };
  return {
    get on() { return on; }, get player() { return now; },
    open(player) { on = true; ask++; before = now = cleanPlayer(player); },
    change(p) { if (on) set(p, undefined, true); },
    dice() { if (on) set({ ...now, look: randomLook(rand), outfit: OUTFITS[Math.floor(rand() * OUTFITS.length)] }, 'pick', false); },
    reset() { if (on) set(DEFAULT, 'pick', false); },
    done() { if (!on) return; show(now, '', false); keep(now); leave(); },
    cancel() { if (!on) return; set(before, 'words', false); leave(); },
    /** Name, address and clothes stay the player's own. An answer that comes after the editor closed, or after a newer photo, is dropped. */
    async photo(file) {
      if (!on || !file) return; const mine = ++ask; photoState('busy'); let r; try { r = await analyse(file, now.look); } catch { r = { ok: false }; }
      if (mine !== ask) return; if (!r.ok) { photoState(WHY[r.why] ?? 'fail'); return; }
      set({ ...now, look: r.look }, 'photo', false); photoState('done');
    },
  };
}
