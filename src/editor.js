// The player's character: loading it from the save, the start of the first visit, and one visit to the editor. No DOM and no three.js here: Node tests use it.
import { cleanPlayer, cleanName, savedPlayer, playerFromLink, randomLook, threeRandom, OUTFITS } from './shared/player.js';

const parse = (text) => { try { return JSON.parse(text); } catch { return null; } };
/** What the address asks for (tests): ?player=<json> and ?outfit=<id> go over the saved player; ?new=1 forgets the saved one. Null: a first visit. */
export function askedPlayer(save, query) {
  const saved = query.get('new') === '1' ? null : savedPlayer(save?.player), p = parse(query.get('player')), o = query.get('outfit'), asks = p && typeof p === 'object'; if (!saved && !asks && !o) return null;
  return cleanPlayer({ ...saved, ...(asks ? p : {}), ...(o && { outfit: o }) });
}

/** Who plays: the address (?player=) wins over a link, a link over the save. keep: the link's player is the first one on this device, so it is saved. Null player: a first visit. */
export function whoPlays(save, query, hash) {
  const asks = askedPlayer(null, query), link = asks ? null : playerFromLink(hash); if (!link) return { player: askedPlayer(save, query), keep: false };
  return { player: link, keep: !savedPlayer(save?.player) };
}

/** What changed (the strongest one): 'outfit', 'pick' (hair, hat, a colour...), 'slide' (a slider moved), 'words' (name or address) or ''. */
export function changeOf(a, b) {
  if (a.outfit !== b.outfit) return 'outfit'; const keys = Object.keys(b.look).filter((k) => a.look[k] !== b.look[k]);
  if (keys.length) return keys.some((k) => typeof b.look[k] === 'string') ? 'pick' : 'slide'; return a.name !== b.name || a.g !== b.g ? 'words' : '';
}

const WHY = { noface: 'noface', busy: 'busyday' };
/**
 * show(player, what, fromUi): put it on the screen; what as in changeOf, or 'photo'. fromUi: the ui made this change, so it needs no news of it.
 * keep(player): save it. close(): leave the editor. photoState(name, data). analyse(file, look) as in photo.js.
 * makeUrl(file): a link to the picture, for a group photo where the player picks one of the people. The ui lets it go.
 */
export function createEditor({ show, keep, close, photoState, analyse, rand = Math.random, makeUrl = (f) => URL.createObjectURL(f) }) {
  let on = false, before = null, now = null, ask = 0, group = null; // group: {people, choose} of the last picture, if several people are in it
  const set = (p, what, fromUi) => { const old = now; now = cleanPlayer(p); const w = what ?? changeOf(old, now); show(now, w, fromUi && w !== 'words'); }; // name and address change words all over, also in the editor
  const shut = () => { on = false; ask++; group = null; }, leave = () => { shut(); close(); };
  /** Waits for an answer about a photo. One that comes after the editor closed, or after a newer photo, is dropped. Name, address and clothes stay the player's own. */
  async function answer(asking, file) {
    const mine = ++ask; photoState('busy'); let r; try { r = await asking(); } catch { r = { ok: false }; }
    if (mine !== ask) return; if (!r.ok) { photoState(WHY[r.why] ?? 'fail'); return; }
    if (r.people) { group = r; photoState('who', { url: makeUrl(file), people: r.people }); return; }
    set({ ...now, look: r.look }, 'photo', false); photoState('done');
  }
  return {
    get on() { return on; }, get player() { return now; },
    open(player) { on = true; ask++; group = null; before = now = cleanPlayer(player); },
    change(p) { if (on) set(p, undefined, true); },
    dice() { if (on) set({ ...now, look: randomLook(rand, now.g), outfit: OUTFITS[Math.floor(rand() * OUTFITS.length)] }, 'pick', false); },
    done() { if (!on) return; show(now, '', false); keep(now); leave(); },
    cancel() { if (!on) return; set(before, 'words', false); leave(); },
    /** Closes without a word and gives back the player from before. */
    abort() { shut(); return before; },
    async photo(file) { if (!on || !file) return; group = null; await answer(() => analyse(file, now.look), file); },
    async who(i) { const g = group; if (on && g?.people[i]) await answer(() => g.choose(i)); },
  };
}

/**
 * The first visit, also for "new player": 1 name and address, 2 a surprise, the editor or a photo. Nothing is kept before the end.
 * screen(step, {player, back}): 1 or 2; player null before there is a name; back: there is a way back. choices(list): three to pick from. show(player): on the hero. edit(player, tab): opens the editor.
 * finish(player): the character is made. leave(old): out of step 1, back to the character from before. Only when open() was told of one, or that there is a way back.
 */
export function createStart({ screen, choices, show, edit, finish, leave, rand = Math.random }) {
  let step = 0, old = null, way = false, now = null, three = null, editing = false; // step 0: not open; 3: the three surprises are on the screen
  const someone = (g) => ({ look: randomLook(rand, g), outfit: OUTFITS[Math.floor(rand() * OUTFITS.length)] });
  const go = (n) => { step = n; three = null; editing = false; screen(n, { player: now.name ? cleanPlayer(now) : null, back: n > 1 || way }); };
  const put = (p) => { now = { ...now, ...p }; show(cleanPlayer(now)); }, end = (p) => { step = 0; editing = false; finish(cleanPlayer(p)); };
  const at = (...steps) => steps.includes(step) && !editing;
  return {
    get on() { return step > 0; }, get step() { return step; }, get old() { return old; },
    open(before = null, back = !!before) { old = before; way = back; const g = rand() < 0.5 ? 'f' : 'm'; now = { name: '', g: null, ...someone(g) }; show(cleanPlayer({ ...now, g }), true); go(1); },
    name(d) { const name = cleanName(d?.name); if (!at(1) || !name || !['f', 'm'].includes(d.g)) return; put({ name, g: d.g, ...(d.g !== now.g && someone(d.g)) }); go(2); },
    random() { if (!at(2, 3)) return; three = threeRandom(now.g, rand); step = 3; choices(three); put(three[0]); },
    pick(i) { if (at(3) && three[i]) put(three[i]); },
    ok() { if (at(3)) end(now); },
    edit(tab) { if (!at(2, 3)) return; step = 2; three = null; editing = true; edit(cleanPlayer(now), tab); },
    /** The editor closed: with a finished player, or null after cancel. */
    edited(p) { if (!editing) return; if (p) end(p); else go(2); },
    back() { if (at(3)) go(2); else if (at(2)) { go(1); } else if (at(1) && way) { step = 0; leave(old); } },
    /** From step 1 again, with the same way back. */
    again() { this.open(old, way); },
    close() { step = 0; editing = false; },
  };
}
