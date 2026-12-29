// When a joke may be shown, so that nobody has to read and dodge at the same moment. No three.js and no DOM here: Node tests use it.
export const CALM = 3.3, CARD_AT = -20, CARD_LAST = -12, CARD_SEC = 2.4, CARD_SLOW = 0.06, CARD_IN = 0.3, CARD_OUT = 0.35, CARD_GUARD = 0.25;
const CARD_LEAD = 1.8, CHAT_GAP = 9, CHAT_WAIT = 6, ALONE = 0.9;

/** Kinds she has met, as saved. An old or broken save gives an empty list. */
export const cleanMet = (met, kinds) => (Array.isArray(met) ? [...new Set(met)].filter((k) => kinds.includes(k)) : []);

/** True if no foe reaches her in the next CALM seconds. A kind she has not met needs more room, because its card comes first. end: when the boss comes. */
export const calm = (items, rt, end, met) => rt + CALM < end && !items.some((i) => i.kind === 'foe' && i.t > rt - 0.15 && i.t < rt + CALM + (met.includes(i.type) ? 0 : CARD_LEAD));

/** The foe that should get its entrance card now: a new kind, close enough to see, with nobody else near it. */
export function newcomer(foes, met, speed) {
  for (const f of foes) {
    if (f.gone || f.passed || f.crowd || f.z < CARD_AT || f.z > CARD_LAST || met.includes(f.type)) continue;
    if (foes.every((o) => o === f || o.gone || o.passed || o.at - f.at > speed * ALONE)) return f;
  }
  return null;
}

/** How deep the entrance is, 0..1. t: seconds since it began; out: seconds since it began to end, or -1. */
export const cardDepth = (t, out) => { const k = Math.min(1, t / CARD_IN) * (out < 0 ? 1 : Math.max(0, 1 - out / CARD_OUT)); return k * k * (3 - 2 * k); };

/** His messages. threads: all he sent in this world, for the phone. */
export const newChats = (wait) => ({ in: wait, threads: [] });
/** Returns the one line to show now, or ''. With no calm moment for CHAT_WAIT seconds, the thread goes to the phone unseen. next(): the next thread. */
export function stepChats(c, dt, quiet, next) {
  c.in -= dt; if (c.in > 0 || (!quiet && c.in > -CHAT_WAIT)) return '';
  const thread = next(); c.threads.push(thread); c.in = CHAT_GAP; return quiet ? thread.reduce((a, b) => (b.length > a.length ? b : a)) : ''; // the longest line says most by itself
}

// --- cards of known kinds
export const AGAIN = 3, CARD_GAP = 8;
/** Known kinds that get a card again in this world, with a joke she has not read: up to AGAIN, once she has met all of them, none that had a card in this game. here: the kinds of this world. fresh(kind): is a joke left? */
export function comeBack(here, met, shown, fresh, rand) {
  if (!here.every((k) => met.includes(k))) return []; const left = here.filter((k) => !shown.has(k) && fresh(k)), out = [];
  while (left.length && out.length < AGAIN) out.push(...left.splice(Math.floor(rand() * left.length), 1)); return out;
}

/** His line for a hit: one about this kind while a new one is left, then those and the common ones by turns. */
export const hitLine = (vary, kind, S, rand) => { const own = S.hitBy[kind]; return own && (vary.fresh('hitBy.' + kind, own.length) || rand() < 0.5) ? vary.pick('hitBy.' + kind, own) : vary.pick('hit', S.hit); };
