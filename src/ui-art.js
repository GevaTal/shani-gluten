// Drawing helpers, the hero in 2D and the logo, for ui.js. All SVG, as strings.
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const C = { ink: '#2b1631', bean: '#6cc644', beanLight: '#a9e86b', beanDark: '#2f7d32', corn: '#ffd93b', chair: '#ffc414', navy: '#1d2a5e', pink: '#ff3f7f', crust: '#d98a3d', crustDark: '#9c5220', dough: '#f6dfb2', cream: '#fff6e0', tee: '#28386f', gold: '#ffc93c', sauce: '#e23e2b', denim: '#5f8fc9' };

// ---------------------------------------------------------------- drawing helpers
let uid = 0;
export const shape = (d, fill, w = 5, more = '') => `<path d="${d}" fill="${fill}" stroke="${C.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${more}/>`;
export const line = (d, color = C.ink, w = 5, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const limb = (d, color, w = 26) => line(d, C.ink, w + 10) + line(d, color, w);
export const oval = (x, y, rx, ry, fill, w = 5, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${w ? `stroke="${C.ink}" stroke-width="${w}"` : ''} ${more}/>`;
export const at = (x, y, body, scale = 1, rot = 0, cls = '') => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">${cls ? `<g class="${cls}">${body}</g>` : body}</g>`;
export const svg = (w, h, body, cls = '', more = 'aria-hidden="true"') => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" ${more}>${body}</svg>`;
export const pod = (d, w = 14, color = C.bean) => line(d, C.ink, w + 8) + line(d, C.beanDark, w) + line(d, color, w - 4, 'transform="translate(-1 -1.5)"') + line(d, C.beanLight, w * 0.5, `stroke-dasharray="0 ${w * 1.25}" transform="translate(-1 -2)"`);
export const burstPoints = (cx, cy, n, outer, inner) => Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n - Math.PI / 2, r = i % 2 ? inner : outer; return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`; }).join(' ');
export const burst = (cx, cy, outer, inner, fill, n = 14, w = 6) => `<polygon points="${burstPoints(cx, cy, n, outer, inner)}" fill="${fill}" stroke="${C.ink}" stroke-width="${w}" stroke-linejoin="round"/>`;
export const rays = (cx, cy, n, fill) => Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n, b = a + Math.PI / n; return `<path d="M${cx},${cy} L${(cx + Math.cos(a) * 700).toFixed(0)},${(cy + Math.sin(a) * 700).toFixed(0)} L${(cx + Math.cos(b) * 700).toFixed(0)},${(cy + Math.sin(b) * 700).toFixed(0)}Z" fill="${fill}"/>`; }).join('');
export const halftone = (color, opacity = 0.25) => { const id = 'ht' + ++uid; return `<defs><pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="7" cy="7" r="3.6" fill="${color}"/></pattern></defs><rect x="-60" y="-120" width="520" height="720" fill="url(#${id})" opacity="${opacity}"/>`; };
export const wheat = (x, y, rot, scale = 1) => at(x, y, line('M0,0 V-44', C.ink, 9) + line('M0,0 V-44', C.crust, 4) + [-12, -24, -36].map((h) => shape(`M0,${h} q-17,-5 -13,-20 q14,4 13,20Z`, C.gold, 3) + shape(`M0,${h} q17,-5 13,-20 q-14,4 -13,20Z`, C.gold, 3)).join('') + shape('M0,-44 q-9,-12 0,-24 q9,12 0,24Z', C.gold, 3), scale, rot);
export const crumbs = (list) => list.map(([x, y, r]) => shape(`M${x - r},${y} l${r * 0.6},${-r} l${r},${r * 0.3} l${r * 0.4},${r} l${-r * 1.1},${r * 0.6}Z`, C.crust, 3)).join('');
export const clipped = (d, body) => { const id = 'cl' + ++uid; return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${body}</g>`; };

// ---------------------------------------------------------------- text in markup. Copy can hold the player's name, so it never goes into innerHTML: the markup gets a mark, put() sets the words as text.
let words = [];
export const txt = (s) => `<!--t${words.push(String(s ?? '')) - 1}-->`;
export const label = (s) => `data-label="${words.push(String(s ?? '')) - 1}"`;
/** Sets the markup of `node`, then the words made by txt() and label() since the last put(). */
export function put(node, html) {
  const list = words; words = []; node.innerHTML = html;
  const walk = document.createTreeWalker(node, NodeFilter.SHOW_COMMENT), marks = []; while (walk.nextNode()) marks.push(walk.currentNode);
  for (const m of marks) if (/^t\d+$/.test(m.data)) m.replaceWith(document.createTextNode(list[+m.data.slice(1)] ?? ''));
  for (const e of node.querySelectorAll('[data-label]')) { e.setAttribute('aria-label', list[+e.dataset.label] ?? ''); e.removeAttribute('data-label'); }
  return node;
}

// ---------------------------------------------------------------- colours made from the player's colours
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (a) => '#' + a.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };
const dim = (a, k) => hex(rgb(a).map((v, i) => v * (Array.isArray(k) ? k[i] : k)));
const light = (a) => { const [r, g, b] = rgb(a); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };

// ---------------------------------------------------------------- the hero's head, from player.look. Centred on 0,0; about 120 units wide.
// Every number is set so that MODEL gives the drawing the game was made with.
const TALL = ['short', 'curly', 'afro', 'buzz', 'bald']; // the forehead shows: the skull is drawn up to its top
const LOOSE = ['long', 'bob', 'ponytail']; // this hair hangs behind the body
const blob = (list, fill, ink = 5) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + ink / 2}" fill="${C.ink}"/>`).join('') + list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r - ink / 2}" fill="${fill}"/>`).join('');
function tones(look) {
  const hair = look.hairColor, pale = light(hair) > 0.42, dark = light(look.skin) < 0.5;
  return { skin: look.skin, shade: dim(look.skin, [0.935, 0.847, 0.798]), hair, shine: pale ? mix(hair, '#ffffff', 0.55) : mix(hair, '#ffbeae', 0.42), part: dim(hair, pale ? 0.68 : 0.39), brow: light(hair) < 0.12 ? '#24130f' : pale ? mix(dim(hair, 0.62), '#5a3420', 0.45) : dim(hair, 0.62), lips: mix(look.skin, '#b42a44', 0.4), lipInk: dark ? dim(mix(look.skin, '#b42a44', 0.4), 0.45) : '#8f3f3c', spot: dark ? '#1c0d08' : '#5c3022' };
}
/** Hair that hangs behind the shoulders. Draw it before the body, at the same place as the head. */
export function hairBack(look) {
  if (look.hat === 'hijab' || !LOOSE.includes(look.hair)) return '';
  const t = tones(look), w = look.wave * 9, wide = 0.86 + 0.28 * look.faceWidth, end = look.hair === 'bob' ? 60 : 112;
  if (look.hair === 'ponytail') return `<g transform="scale(${wide} 1)">` + shape(`M18,-76 C64,-104 ${98 + w},-56 ${88 - w},-14 C${84 + w * 2},10 ${96 + w},40 ${70 - w},78 C${66 - w},50 ${72 - w * 2},30 66,8 C60,-22 48,-44 18,-56Z`, t.hair) + line(`M44,-78 C80,-64 ${84 + w},-30 ${76 - w},4 q${w},20 0,38`, t.shine, 3) + '</g>';
  const side = (s) => { const n = look.hair === 'bob' ? 2 : 3, step = (end + 14) / n; return Array.from({ length: n }, (_, i) => { const y0 = -14 + i * step, y1 = y0 + step, out = (66 + (i % 2 ? w : -w * 0.4)) * s, x1 = (64 + (look.hair === 'long' ? i * 2 : 0)) * s; return { y0, y1, out: out + s * w * 0.9, x1 }; }); };
  const l = side(-1), r = side(1), down = l.map((p) => `Q${p.out},${(p.y0 + p.y1) / 2} ${p.x1},${p.y1}`).join(' '), up = r.slice().reverse().map((p, i, a) => `Q${p.out},${(p.y0 + p.y1) / 2} ${i === a.length - 1 ? 60 : a[i + 1].x1},${p.y0}`).join(' ');
  return `<g transform="scale(${wide} 1)">` + shape(`M-60,-14 ${down} Q${-34},${end + 10 + w} -22,${end * 0.62} H22 Q34,${end + 10 + w} ${r.at(-1).x1},${end} ${up} C62,-88 -62,-88 -60,-14Z`, t.hair) + line(`M-58,20 Q${-62 - w},${end * 0.5} -56,${end - 8} M58,20 Q${62 + w},${end * 0.5} 56,${end - 8}`, t.shine, 2.6) + '</g>';
}
const HAT_LIFT = { afro: -40, curly: -15, bun: -3 };
function hatArt(look, t) {
  if (look.hat === 'kippah') return at(1, HAT_LIFT[look.hair] ?? 0, shape('M-34,-66 C-32,-90 -14,-95 1,-95 C18,-95 34,-90 36,-66 Q1,-82 -34,-66Z', '#2456dd') + line('M-29,-75 Q1,-91 31,-75', '#fff', 3.5, 'stroke-dasharray="5 6"') + line('M-20,-86 Q1,-96 22,-86', C.corn, 3, 'stroke-dasharray="3 6"'));
  if (look.hat === 'cap') return shape('M-58,-22 C-66,-74 -40,-96 1,-96 C44,-96 68,-74 60,-22 Q1,-46 -58,-22Z', C.sauce) + line('M1,-95 V-42 M-32,-86 Q-42,-60 -40,-34 M36,-86 Q46,-60 44,-34', dim(C.sauce, 0.72), 2.6) + oval(1, -96, 6, 4, C.corn, 4) + at(1, -62, shape('M0,-15 C9,-12 9,7 0,14 C-9,7 -9,-12 0,-15Z', C.corn, 3.5) + shape('M0,16 C-12,13 -13,3 -9,-3 C-7,6 -4,10 0,16Z', C.bean, 3) + shape('M0,16 C12,13 13,3 9,-3 C7,6 4,10 0,16Z', C.bean, 3)) + shape('M-62,-20 C-46,-50 48,-50 64,-20 C44,-32 -42,-32 -62,-20Z', '#a81f1f');
  if (look.hat === 'scarf') return shape('M52,-44 C78,-58 98,-40 94,-18 C84,-28 72,-24 58,-26Z', '#ff7fb0', 4.5) + shape('M54,-34 C76,-22 84,2 74,26 C66,10 56,-2 48,-16Z', '#e2417f', 4.5) + shape('M-58,-4 C-72,-66 -42,-98 2,-98 C48,-98 72,-66 59,-4 C50,-30 28,-43 1,-43 C-26,-43 -49,-30 -58,-4Z', '#ff5d96') + line('M-55,-26 C-40,-60 30,-72 58,-34 M-50,-48 C-30,-80 26,-88 52,-56', '#ffd0e0', 5) + line('M-57,-14 C-44,-46 30,-56 58,-20', C.corn, 3.5) + oval(56, -30, 9, 10, '#e2417f', 4.5);
  if (look.hat === 'hijab') return `<path fill-rule="evenodd" d="M0,-92 C-58,-92 -78,-44 -71,14 C-68,56 -72,86 -52,106 Q0,128 52,106 C72,86 68,56 71,14 C78,-44 58,-92 0,-92Z M0,-45 C34,-45 49,-20 48,8 C47,46 26,73 0,73 C-26,73 -47,46 -48,8 C-49,-20 -34,-45 0,-45Z" fill="#2aa79b" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>` + line('M-60,-20 C-56,-62 -24,-76 14,-76 M-60,20 C-58,54 -40,82 -6,90 M60,30 C54,64 30,86 -20,102 M46,90 C28,102 10,108 -10,110', '#17766d', 3.5) + line('M-46,-50 Q-26,-82 6,-84', '#8fe6dc', 3.5);
  return '';
}
function hairFront(look, t) {
  const hat = look.hat, wave = look.wave, sides = wave < 0.12 ? '' : line('M-55,10 q-11,18 -5,36 q3,10 -2,18 M55,10 q10,16 5,34 q-4,12 2,20 M-51,16 q-1,14 5,24' + (wave > 0.8 ? ' M-58,20 q-10,10 -2,20 q6,8 -4,14 M59,20 q10,10 2,20 q-6,8 4,14' : ''), t.hair, 2.6);
  const fringe = `<path d="M-55,-8 C-62,-98 62,-98 55,-8 C50,-32 30,-46 0,-48 C-30,-46 -50,-32 -55,-8Z" fill="${t.hair}"/>`; // hair from the skull's top down to the curls
  if (hat === 'hijab' || look.hair === 'bald') return '';
  if (hat === 'cap' || hat === 'scarf') return look.hair === 'curly' || look.hair === 'afro' ? blob([-1, 1].flatMap((s) => (look.hair === 'afro' ? [[62, -22, 20], [68, 4, 18], [60, 24, 13]] : [[56, -16, 13], [60, 4, 13], [57, 22, 10]]).map(([x, y, r]) => [x * s, y, r])), t.hair) : look.hair === 'buzz' ? '' : shape('M-55,22 C-60,-4 -58,-26 -50,-40 L-40,-34 C-47,-20 -50,0 -50,20Z', t.hair, 4) + shape('M55,22 C60,-4 58,-26 50,-40 L40,-34 C47,-20 50,0 50,20Z', t.hair, 4) + (look.hair === 'short' ? '' : sides);
  if (look.hair === 'buzz') return `<path d="M-52,0 C-60,-52 -36,-74 0,-74 C36,-74 60,-52 52,0 C51,-18 47,-31 38,-38 Q22,-46 0,-46 Q-22,-46 -38,-38 C-47,-31 -51,-18 -52,0Z" fill="${mix(t.hair, t.skin, 0.28)}"/>` + line('M-52,0 C-60,-52 -36,-74 0,-74 C36,-74 60,-52 52,0', C.ink, 5) + line('M-30,-54 h2 M-14,-60 h2 M4,-62 h2 M20,-58 h2 M34,-50 h2 M-22,-50 h2 M-4,-54 h2 M12,-52 h2 M-42,-36 h2 M42,-36 h2', t.part, 3);
  if (look.hair === 'short') { const k = wave * 7; return shape(`M-55,10 C-66,-50 -42,-86 -4,-84 Q${8 + k},${-92 - k} 24,-82 C58,-78 64,-38 55,10 C53,-8 50,-20 43,-31 C34,-27 24,-28 16,-33 C10,-29 0,-29 -8,-36 C-16,-30 -30,-28 -43,-29 C-50,-20 -53,-6 -55,10Z`, t.hair) + line(`M-34,-40 C-32,-62 -10,-${74 + k} 16,-74 M-8,-42 C-4,-56 14,-66 34,-62 M20,-40 C26,-50 36,-52 46,-46`, t.shine, 3); }
  if (look.hair === 'afro') return fringe + line('M-52,-8 C-50,-34 -30,-50 0,-50 C30,-50 50,-34 52,-8', C.ink, 9) + blob([[-52, -20, 11], [-42, -37, 11], [-25, -47, 11], [-6, -51, 11], [13, -50, 11], [31, -44, 11], [45, -32, 11], [53, -14, 10], [-55, -4, 9], [55, 0, 8]], t.hair, 0) ;
  if (look.hair === 'curly') { const b = 1 + wave * 0.16, l = [[-56, 12, 11], [-58, -8, 14], [-52, -29, 15], [-38, -44, 15], [-18, -48, 15], [2, -46, 14], [22, -48, 15], [40, -42, 15], [53, -27, 15], [58, -6, 14], [56, 14, 11]].map(([x, y, r]) => [x, y, r * b]); return fringe + blob(l, t.hair, 4) + `<path d="M-54,-28 C-50,-80 50,-80 54,-28 Q30,-44 0,-46 Q-30,-44 -54,-28Z" fill="${t.hair}"/>` + l.slice(1, -1).map(([x, y]) => line(`M${x - 6},${y + 2} q0,-9 7,-8 q6,2 3,7`, t.shine, 2.6)).join(''); }
  return shape('M-55,18 C-66,-44 -40,-77 2,-77 C44,-77 66,-44 55,18 C53,-6 46,-25 29,-36 C19,-42 9,-45 5,-50 C-1,-44 -18,-42 -31,-33 C-46,-22 -52,-4 -55,18Z', t.hair) + line('M-7,-68 Q-34,-60 -47,-30 M18,-68 Q42,-58 50,-28', t.shine, 2.6) + line('M5,-70 V-54', t.part, 4) + sides;
}
function hairTop(look, t) { // what stands on or behind the skull
  if (look.hat === 'hijab') return ''; const low = look.hat === 'cap' || look.hat === 'scarf', cap = oval(0, -10, 60, 64, t.hair);
  if (look.hair === 'bun') return low ? cap : line('M-26,-100 q-6,-13 -19,-9 M26,-104 q8,-9 20,-3 M34,-88 q9,-4 14,1', t.hair, 4) + shape('M-33,-70 C-46,-98 -20,-113 3,-111 C32,-113 46,-95 34,-70Z', t.hair) + line('M-27,-86 Q-14,-104 14,-102 M-12,-88 Q8,-97 27,-86', t.shine, 3) + line('M-27,-74 Q2,-88 29,-74', C.ink, 13) + line('M-26,-75 Q2,-88 28,-75', '#ffc23c', 7) + cap;
  if (LOOSE.includes(look.hair)) return cap + (look.hair === 'ponytail' && !low ? line('M22,-76 Q36,-72 44,-60', C.ink, 14) + line('M22,-76 Q36,-72 44,-60', C.pink, 8) : '');
  if (low) return '';
  if (look.hair === 'afro') { const n = 17, l = Array.from({ length: n }, (_, i) => { const a = (-205 + (i * 230) / (n - 1)) * Math.PI / 180; return [Math.cos(a) * 76, -34 + Math.sin(a) * 72, 21 + (i % 3) * 1.5]; }); return blob(l, t.hair) + `<circle cx="0" cy="-34" r="80" fill="${t.hair}"/>` + l.filter((_, i) => i % 2).map(([x, y]) => line(`M${(x * 0.94 - 6).toFixed(1)},${(y + 3).toFixed(1)} q1,-10 9,-8`, t.shine, 3)).join('') + line('M-44,-72 q2,-9 10,-8 M-14,-88 q2,-9 10,-8 M24,-84 q2,-9 10,-8 M44,-62 q2,-9 10,-8', t.shine, 3); }
  if (look.hair === 'curly') { const l = [[-60, -30, 17], [-54, -54, 18], [-36, -72, 18], [-12, -80, 18], [14, -80, 18], [38, -71, 18], [55, -52, 18], [60, -28, 17], [-63, -4, 15], [63, -2, 15], [-61, 20, 13], [61, 22, 13]]; return blob(l, t.hair) + `<circle cx="0" cy="-32" r="56" fill="${t.hair}"/>` + l.slice(1, 7).map(([x, y]) => line(`M${x - 7},${y + 2} q0,-10 8,-9 q7,2 3,8`, t.shine, 2.8)).join(''); }
  return '';
}
function beardArt(look, t, face) {
  const kind = look.beard, color = light(t.hair) > 0.42 ? dim(t.hair, 0.86) : t.hair; if (kind === 'none') return '';
  const cheeks = 'C44,22 40,33 30,36 Q16,31 2,36 Q-14,31 -29,36 C-40,33 -45,22 -50,2Z';
  if (kind === 'stubble') return clipped(face, `<path d="M-50,2 C-60,40 -46,90 0,90 C46,90 60,40 50,2 ${cheeks}" fill="${color}" opacity=".3"/>` + Array.from({ length: 26 }, (_, i) => { const x = -42 + ((i * 31 + (i % 4) * 9) % 85), y = 42 + ((i * i * 7 + i * 5) % 32); return `<circle cx="${x}" cy="${y}" r="1.300" fill="${color}" opacity=".7"/>`; }).join(''));
  const lip = `<ellipse cx="3" cy="53" rx="${17 + look.mouthWidth * 9}" ry="7.500" fill="${mix(t.skin, t.lips, 0.3)}"/>`, tash = shape('M2,40 C-7,35 -20,38 -32,49 C-20,53 -7,51 2,47 C11,51 25,53 36,48 C24,37 11,35 2,40Z', color, 3.5);
  if (kind === 'moustache') return shape('M2,40 C-8,33 -24,37 -31,48 Q-37,53 -43,46 C-42,60 -14,57 2,48 C18,57 45,59 47,44 Q41,52 35,47 C27,36 12,33 2,40Z', color, 3.5);
  if (kind === 'goatee') return shape('M-26,48 C-24,62 -20,86 2,90 C24,86 28,62 30,48 C26,52 22,60 2,61 C-18,60 -22,52 -26,48Z', color, 3.5) + lip + tash;
  const j = look.jaw - 0.4, a = 44 + j * 14, b = 32 + j * 19, big = kind === 'full'; // the outer edge follows the jaw
  const outer = big ? `M-50,2 C-62,34 ${-a - 14},66 ${-b - 2},86 Q-18,104 0,106 Q18,104 ${b + 2},86 C${a + 14},66 62,34 50,2` : `M-50,2 C-56,30 -56,38 ${-a},56 C${-b},74 -14,82 0,82 C14,82 ${b},74 ${a},56 C56,38 56,30 50,2`;
  return shape(`${outer} ${cheeks}`, color, 4) + line(big ? 'M-34,62 q6,14 16,20 M34,62 q-6,14 -16,20 M-8,76 q4,12 8,16 M14,74 q0,8 -4,14 M-46,34 q2,14 8,22 M46,34 q-2,14 -8,22' : 'M-30,62 q8,8 14,10 M30,62 q-8,8 -14,10 M-3,72 h6', t.shine, 2.6) + lip + (big ? tash : '');
}
function glassesArt(look) {
  if (look.glasses === 'none') return ''; const c = look.glassesColor, two = (d) => line(d, C.ink, 8) + line(d, c, 4.5);
  const lens = { round: (s) => { const x = 23 * s; return `M${x - 19},3 a19,19 0 1 0 38,0 a19,19 0 1 0 -38,0Z`; }, square: (s) => { const x = 24 * s; return `M${x - 20},-12 H${x + 20} Q${x + 21},14 ${x + 14},19 H${x - 14} Q${x - 21},14 ${x - 20},-12Z`; }, cat: (s) => `M${4 * s},-5 Q${22 * s},-14 ${50 * s},-21 Q${48 * s},17 ${24 * s},19 Q${6 * s},17 ${4 * s},-5Z` }[look.glasses];
  return [-1, 1].map((s) => `<path d="${lens(s)}" fill="#dff4ff" opacity=".22"/>`).join('') + two(`M${look.glasses === 'cat' ? '-4,-4 Q0,-8 4,-4' : '-4,0 Q0,-5 4,0'} M-44,-3 L-53,2 M44,-3 L53,2`) + two(lens(-1)) + two(lens(1)) + line('M-32,-4 l7,-6 M14,-4 l7,-6', '#fff', 3);
}
/** mood: smug laugh brave dazed. `back` false: the hair behind the shoulders was drawn already. g 'm': stronger jaw and brows, no lashes, no lip colour. */
export function heroHead(look, mood = 'smug', back = true, g = 'f') {
  const man = g === 'm'; if (man) look = { ...look, jaw: Math.min(1.15, look.jaw + 0.4), browThick: look.browThick * 0.8 + 0.42, browArch: look.browArch * 0.5 };
  const t = tones(look); if (man) Object.assign(t, { lips: mix(look.skin, '#a0403c', 0.14), lipInk: dim(look.skin, light(look.skin) < 0.5 ? 0.42 : [0.52, 0.4, 0.36]) });
  const wide = 0.86 + 0.28 * look.faceWidth, j = look.jaw - 0.4, hairy = !['none', 'stubble'].includes(look.beard), outer = (body) => (body ? `<g transform="scale(${wide} 1)">${body}</g>` : '');
  const eye = (x, out) => { // out: which side the outer corner is on
    let art;
    if (mood === 'laugh') art = line(`M${x - 13},5 Q${x},-8 ${x + 13},5`, C.ink, 5.5);
    else if (mood === 'dazed') art = line(`M${x},3 q5,-5 7,1 q-1,9 -10,7 q-9,-6 -3,-15 q10,-8 18,2`, C.ink, 4);
    else { const top = mood === 'brave' ? -9 : -11, lid = `M${x - out * 13},5 Q${x + out * 2},${top} ${x + out * 15},-1`, see = x + (mood === 'smug' ? -2 : 0);
      art = clipped(`${lid} Q${x + out * 3},14 ${x - out * 13},5Z`, `<rect x="${x - 20}" y="-20" width="40" height="40" fill="#fff"/>` + oval(see, 2.5, 7.8, 7.8, look.eyeColor, 0) + oval(see, 2.5, 4, 4, '#0c0809', 0)) + oval(see - 3, 0, 2.3, 2.3, '#fff', 0) + line(lid, C.ink, man ? 4.2 : 5) + (man ? '' : line(`M${x + out * 10},-3 l${out * 2},-3 M${x + out * 14},-1.500 l${out * 3},-2.500`, C.ink, 2)); }
    return `<g transform="translate(${x} 2) rotate(${((0.5 - look.eyeTilt) * 30 * out).toFixed(2)}) scale(${(0.74 + 0.52 * look.eyeSize).toFixed(3)}) translate(${-x} -2)">${art}</g>`;
  };
  const mouth = {
    smug: line('M-13,48 Q8,56 23,43', t.lipInk, 5) + line('M-3,57 Q6,60 13,56', t.lips, 4) + (hairy ? '' : line('M22,38 q6,2 6,8', t.shade, 3.5)),
    laugh: shape('M-26,40 Q0,45 26,38 Q24,66 1,67 Q-22,66 -26,40Z', t.lips, 4.5) + '<path d="M-20,43 Q0,49 20,42 Q18,62 1,62 Q-16,62 -20,43Z" fill="#7a1230"/><path d="M-20,43 Q0,49 20,42 L18,49 Q0,55 -18,50Z" fill="#fffaf0"/>',
    brave: shape('M-20,45 Q4,50 27,35 Q24,59 4,61 Q-13,60 -20,45Z', t.lips, 4.5) + '<path d="M-14,48.500 Q5,53 22,41.500 Q18,55 4,56 Q-8,56 -14,48.500Z" fill="#fffaf0"/>' + (hairy ? '' : line('M29,31 q4,3 4,9', t.shade, 3.5)),
    dazed: line('M-16,50 q8,-8 15,0 t17,-2', t.lipInk, 5.5),
  }[mood];
  const arch = look.browArch - 0.35, up = (y) => (y - arch * 11).toFixed(1), brow = (a, b, bx, qx, qy, cx, cy) => `M${a},${(b - arch * 5).toFixed(1)} L${bx[0]},${up(bx[1])} Q${qx},${up(qy)} ${cx},${cy}`;
  const brows = { smug: brow(-10, -15, [-28, -18], -36, -19, -42, -11) + ' ' + brow(11, -18, [28, -24], 37, -25, 43, -15), laugh: brow(-10, -18, [-28, -22], -36, -23, -42, -15) + ' ' + brow(10, -18, [28, -22], 36, -23, 42, -15), brave: brow(-10, -11, [-28, -17], -36, -19, -42, -11) + ' ' + brow(10, -11, [28, -18], 37, -20, 43, -11), dazed: brow(-10, -21, [-28, -18], -36, -16, -42, -9) + ' ' + brow(10, -21, [28, -18], 36, -16, 42, -9) }[mood];
  const a = 42 + j * 13, b = 31 + j * 19, c = 55 + j * 5, top = TALL.includes(look.hair) || look.hat === 'scarf' || look.hat === 'cap' ? -92 : -58;
  const face = `M-49,-20 C-54,8 ${-c},34 ${-a},53 ${man ? `C${-b},72 -19,80 0,80 C19,80 ${b},72` : `C${-b},69 -14,76 0,76 C14,76 ${b},69`} ${a},53 C${c},34 54,8 49,-20 C${top < -60 ? 52 : 44},${top} ${top < -60 ? -52 : -44},${top} -49,-20Z`;
  const ring = (x) => (look.ears === 'hoops' ? `<ellipse cx="${x}" cy="35" rx="7.500" ry="10" fill="none" stroke="${C.ink}" stroke-width="7.500"/><ellipse cx="${x}" cy="35" rx="7.500" ry="10" fill="none" stroke="#ffc23c" stroke-width="3.500"/>` : look.ears === 'studs' ? oval(x * 0.95, 27, 5, 5, '#ffe37a', 3) + oval(x * 0.95 - 1.3, 25.6, 1.4, 1.4, '#fff', 0) : '');
  const ny = look.noseLength < 0.7 ? (look.noseLength - 0.7) * 20 : (look.noseLength - 0.7) * 8, nw = 0.62 + 0.76 * look.noseWidth, mw = 0.64 + 0.48 * look.mouthWidth, drop = hairy ? 5 : 0;
  const freckles = look.freckles > 0.04 ? [[-36, 20], [-27, 25], [-19, 19], [-31, 30], [28, 20], [36, 26], [20, 24], [31, 31], [-12, 23], [15, 18], [-40, 27], [41, 21], [-23, 32], [24, 32], [-4, 14], [5, 12]].slice(0, Math.ceil(4 + look.freckles * 12)).map(([x, y]) => oval(x, y, 1.6 + look.freckles, 1.4 + look.freckles, light(t.skin) < 0.5 ? dim(t.skin, 0.5) : '#b0663c', 0, `opacity="${(0.5 + look.freckles * 0.4).toFixed(2)}"`)).join('') : '';
  const ears = look.hat === 'hijab' ? '' : oval(-52, 14, 8, 13, t.skin, 4.5) + oval(52, 14, 8, 13, t.skin, 4.5) + ring(-58) + ring(58);
  return (back ? hairBack(look) : '') + outer(hairTop(look, t) + ears + shape(face, t.skin) + `<path d="M47,-16 C52,8 ${c - 3},34 ${a - 2},52 C${b - 1},67 14,73 3,73 C29,60 44,34 42,-10Z" fill="${t.shade}" opacity=".6"/>` + (top < -60 && look.hair === 'bald' && !hatArt(look, t) ? line('M-26,-58 Q-14,-68 2,-69', '#fff', 5, 'opacity=".7"') : ''))
    + oval(-31, 27, 12, 9, '#f07c68', 0, `opacity="${man ? '.09' : '.32'}"`) + oval(32, 27, 12, 9, '#f07c68', 0, `opacity="${man ? '.09' : '.32'}"`) + freckles
    + outer(beardArt(look, t, face) + hairFront(look, t)) + outer(look.hat === 'hijab' ? hatArt(look, t) : '')
    + line(brows, t.brow, 3 + 6 * look.browThick) + eye(-23, -1) + eye(23, 1)
    + `<g transform="translate(1 0) scale(${nw.toFixed(3)} 1) translate(-1 0)">` + line(`M7,3 Q8,18 11,${26 + ny}`, t.shade, 4) + line(`M-10,${30 + ny} q-2,6 4,6 Q1,${41 + ny} 8,${36 + ny} q6,0 4,-6`, C.ink, 3.2) + '</g>'
    + (look.mark === 'none' ? '' : oval((look.mark === 'left' ? 41 : -41) * wide, 15, 2.8, 2.8, t.spot, 0)) + `<g transform="translate(3 ${drop}) scale(${mw.toFixed(3)} 1) translate(-3 0)">${mouth}</g>` + glassesArt(look) + outer(look.hat === 'hijab' ? '' : hatArt(look, t));
}

// ---------------------------------------------------------------- outfits: colours, and a pattern around the neck (0,0), about 80 wide
const tigerBars = [6, 26, 46, 66, 86, 106].map((y, i) => `<path d="M-60,${y} Q-34,${y - 2} ${i % 2 ? -8 : -20},${y + 9} Q-34,${y + 8} -60,${y + 8}Z M60,${y + 8} Q34,${y + 4} ${i % 2 ? 18 : 6},${y + 16} Q34,${y + 15} 60,${y + 16}Z" fill="#1b1020"/>`).join('');
const kernels = Array.from({ length: 11 }, (_, r) => Array.from({ length: 11 }, (_, c) => `<rect x="${-62 + c * 12 + (r % 2) * 6}" y="${-10 + r * 12}" width="9" height="9.500" rx="4" fill="#ffef9a" stroke="#e39a16" stroke-width="1.600"/>`).join('')).join('');
const WEAR = {
  beans: { top: C.tee, sleeve: C.tee, leg: C.denim },
  tiger: { top: '#ff8a1c', sleeve: null, leg: '#a9cdf0', print: () => tigerBars },
  sail: { top: '#2456dd', sleeve: '#2456dd', leg: '#2456dd', smooth: true, skirt: true, print: () => sailboat(-24, 26, 0.9) + palm(20, 30, 0.9) + palm(-20, 66, 1) + sailboat(24, 70, 1) + sailboat(-24, 104, 1) + palm(24, 106, 1) + palm(-46, 40, 0.8) + sailboat(48, 42, 0.8) + line('M0,8 V130', '#163a9e', 2.5) + [22, 42, 62, 82, 102].map((y) => oval(0, y, 2.6, 2.6, '#fff', 0)).join('') },
  overalls: { top: '#fff6e0', sleeve: '#fff6e0', stripe: '#28386f', leg: '#e3a21c', long: true, print: () => [-8, 8, 24, 40, 56, 72, 88, 104].map((y) => `<path d="M-70,${y} H70 V${y + 7} H-70Z" fill="#28386f"/>`).join(''), over: () => shape('M-21,30 H21 L27,64 H60 V140 H-60 V64 H-27Z', '#e3a21c', 4) + line('M-24,-4 L-17,34 M24,-4 L17,34', C.ink, 13) + line('M-24,-4 L-17,34 M24,-4 L17,34', '#e3a21c', 7) + oval(-17, 36, 4, 4, '#fff3b0', 2.5) + oval(17, 36, 4, 4, '#fff3b0', 2.5) + line('M-11,46 H11 V58 Q0,64 -11,58Z', '#a86f0c', 2.6) },
  corn: { top: C.corn, sleeve: '#4aa63a', leg: '#4aa63a', smooth: true, skirt: true, print: () => kernels, collar: () => [-66, -34, 0, 34, 66].map((r) => at(0, 2, shape('M-9,0 C-14,16 -8,32 0,42 C8,32 14,16 9,0Z', r % 68 ? C.bean : '#4aa63a', 3.5) + line('M0,6 V32', C.beanDark, 2), 1, r * -1)).join('') },
};
const MAN_WEAR = { tiger: { sleeve: '#ff8a1c', stripe: '#1b1020' }, sail: { leg: '#eadfc4', skirt: false }, corn: { skirt: false } }; // the dress is a shirt with shorts, the top is a t-shirt
/** Everything the drawings need from the player. `man`: broad shoulders, a straight waist, a thicker neck. */
export function createHero(player) {
  const look = player.look, man = player.g === 'm', wear = { ...(WEAR[player.outfit] ?? WEAR.beans), ...(man && MAN_WEAR[player.outfit]) }, skin = look.skin;
  const foot = shape('M-10,-9 H8 Q15,1 30,5 Q37,11 31,16 H-9 Q-15,5 -10,-9Z', skin, 5) + line('M23,15 v-5 M29,14 v-4', C.ink, 2.5);
  return {
    skin, man, head: (mood, back) => heroHead(look, mood, back, player.g), back: () => hairBack(look),
    torso: (d, w, x, y, k) => shape(d, wear.top, w) + (wear.print ? clipped(d, at(x, y, wear.print() + (wear.over?.() ?? ''), k)) + line(d, C.ink, w) : ''),
    collar: (x, y, k) => (wear.collar ? at(x, y, wear.collar(), k) : ''),
    sleeve: (d, w) => (wear.sleeve ? limb(d, wear.sleeve, w) + (wear.stripe ? line(d, wear.stripe, w, `stroke-dasharray="6 9"`).replace('stroke-linecap="round"', 'stroke-linecap="butt"') : '') : limb(d, skin, w * 0.78)),
    skirt: (d) => (wear.skirt ? shape(d, wear.leg, 6) : ''),
    /** Leg with loose knee-length shorts; points are [x, y]; dir -1 turns the foot to the left. */
    leg(hip, knee, ankle, dir, footTurn = 0) {
      const dx = knee[0] - hip[0], dy = knee[1] - hip[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
      const p = (along, side) => `${(hip[0] + ux * along - uy * side).toFixed(1)},${(hip[1] + uy * along + ux * side).toFixed(1)}`;
      const fray = [-21, -14, -7, 0, 7, 14, 21].map((k, n) => `M${p(len - 1, k)} L${p(len + 5 + (n % 3) * 2, k + 1)}`).join(' ');
      if (wear.long) return at(...ankle, `<g transform="scale(${dir} 1)">${foot}</g>`, 1.05, footTurn) + limb(`M${hip} L${knee} L${ankle[0] + (knee[0] - ankle[0]) * 0.12},${ankle[1] + (knee[1] - ankle[1]) * 0.22}`, wear.leg, 33);
      return limb(`M${p(len * 0.5, 0)} L${knee} L${ankle}`, skin, 19) + at(...ankle, `<g transform="scale(${dir} 1)">${foot}</g>`, 1.05, footTurn)
        + (wear.skirt ? '' : shape(`M${p(-6, -19)} L${p(len, -25)} L${p(len, 25)} L${p(-6, 19)}Z`, wear.leg) + (wear.smooth ? line(`M${p(len - 8, -21)} L${p(len - 8, 21)}`, dim(wear.leg, 0.7), 2.5) : line(`M${p(len - 9, -21)} L${p(len - 9, 21)}`, '#3f6da6', 2.5, 'stroke-dasharray="5 5"') + line(fray, '#dcecff', 3)));
    },
  };
}

// Outfits on a hanger, 120 x 130
const hanger = line('M60,14 V9 Q60,2 66,3 Q72,6 66,10', C.ink, 4) + line('M60,14 L30,27 M60,14 L90,27', C.ink, 9) + line('M60,14 L30,27 M60,14 L90,27', C.gold, 4);
const shortsArt = (color) => shape('M37,79 H83 L92,118 L64,121 L60,99 L56,121 L28,118Z', color, 5) + line('M60,82 V97 M42,88 q7,5 10,-4 M78,88 q-7,5 -10,-4', '#3f6da6', 2.5) + line('M30,119 v6 M36,120 v7 M43,120 v5 M50,121 v7 M68,121 v6 M75,120 v7 M82,120 v5 M89,119 v6', '#dcecff', 3);
const sailboat = (x, y, k = 1) => at(x, y, '<path d="M-1,-13 V1 H-10Z M2,-10 V1 H9Z M-11,3 H11 L7,9 H-7Z" fill="#fff"/>', k);
const palm = (x, y, k = 1) => at(x, y, line('M0,10 Q3,2 0,-5 M0,-5 q-8,-5 -11,2 M0,-5 q8,-5 11,2 M0,-5 q-5,-9 -10,-6 M0,-5 q5,-9 10,-6', '#fff', 2.6), k);
const OUTFIT_ART = {
  beans: () => shortsArt(C.denim) + shape('M42,22 Q60,38 78,22 L104,37 L95,56 L84,50 V82 H36 V50 L25,56 L16,37Z', C.tee, 5) + line('M43,24 Q60,40 77,24', '#3a4c96', 3),
  tiger: () => { const top = 'M39,20 L46,20 Q47,40 60,41 Q73,40 74,20 L81,20 Q80,40 89,50 V83 H31 V50 Q40,40 39,20Z'; const stripes = ['M28,50 Q44,51 50,60 Q40,59 28,58Z', 'M92,48 Q78,51 70,59 Q82,58 92,56Z', 'M28,66 Q46,64 56,73 Q42,72 28,74Z', 'M92,64 Q76,65 66,75 Q80,72 92,72Z', 'M56,42 Q62,50 60,60 Q54,51 52,43Z', 'M28,80 Q42,77 50,84 L28,88Z', 'M92,79 Q80,78 74,85 L92,88Z', 'M36,30 L48,34 L38,37Z', 'M84,28 L72,33 L82,36Z'];
    return shortsArt('#a9cdf0') + shape(top, '#ff8a1c', 5) + clipped(top, stripes.map((d) => `<path d="${d}" fill="#1b1020"/>`).join('')) + line(top, C.ink, 5); },
  sail: () => { const dress = 'M43,20 L60,33 L77,20 L105,38 L96,57 L84,51 L86,70 L99,122 Q60,130 21,122 L34,70 L36,51 L24,57 L15,38Z';
    return shape(dress, '#2456dd', 5) + clipped(dress, sailboat(46, 54, 0.8) + palm(75, 52, 0.8) + palm(38, 90, 0.95) + sailboat(77, 92, 0.95) + sailboat(43, 116, 0.85) + palm(76, 116, 0.9) + palm(24, 43, 0.6) + sailboat(96, 43, 0.6)) + line('M60,34 V124', '#163a9e', 2.5) + [44, 58, 84, 98, 112].map((y) => oval(60, y, 2.8, 2.8, '#fff', 0)).join('')
      + shape('M34,67 H86 L87,75 H33Z', '#1a44b8', 3.5) + shape('M43,20 L60,33 L49,43 L35,24Z', '#4a78f2', 4) + shape('M77,20 L60,33 L71,43 L85,24Z', '#4a78f2', 4) + line(dress, C.ink, 5); },
  overalls: () => shape('M42,22 Q60,38 78,22 L103,36 L95,54 L84,48 V84 H36 V48 L25,54 L17,36Z', '#fff6e0', 5) + clipped('M42,22 Q60,38 78,22 L103,36 L95,54 L84,48 V84 H36 V48 L25,54 L17,36Z', [28, 40, 52, 64].map((y) => `<path d="M10,${y} H110 V${y + 5} H10Z" fill="#28386f"/>`).join('')) + line('M42,22 Q60,38 78,22 L103,36 L95,54 L84,48 V84 H36 V48 L25,54 L17,36Z', C.ink, 5)
    + shape('M43,50 H77 L82,72 H86 L91,123 H64 L60,94 L56,123 H29 L34,72 H38Z', '#e3a21c', 5) + line('M40,26 L46,52 M80,26 L74,52', C.ink, 10) + line('M40,26 L46,52 M80,26 L74,52', '#e3a21c', 5) + oval(47, 54, 3, 3, '#fff3b0', 2) + oval(73, 54, 3, 3, '#fff3b0', 2) + line('M51,62 H69 V71 Q60,76 51,71Z M60,82 V94 M31,115 H55 M65,115 H89', '#a86f0c', 2.5),
  corn: () => { const cob = 'M60,22 C88,22 92,60 86,96 Q80,124 60,125 Q40,124 34,96 C28,60 32,22 60,22Z';
    return shape('M36,42 L14,58 L22,74 L40,60Z', '#4aa63a', 5) + shape('M84,42 L106,58 L98,74 L80,60Z', '#4aa63a', 5) + shape(cob, C.corn, 5) + clipped(cob, at(60, 24, kernels, 0.92)) + line(cob, C.ink, 5) + shape('M36,100 C22,92 22,70 28,58 C38,74 44,96 50,122 C44,122 38,112 36,100Z', C.bean, 4) + shape('M84,100 C98,92 98,70 92,58 C82,74 76,96 70,122 C76,122 82,112 84,100Z', C.bean, 4) + [-58, -20, 20, 58].map((r) => at(60, 25, shape('M-7,0 C-10,12 -6,20 0,27 C6,20 10,12 7,0Z', r % 40 ? '#4aa63a' : C.bean, 3.5), 1, r)).join(''); },
};
const SHIRT = 'M42,22 Q60,36 78,22 L106,36 L97,57 L85,51 V86 H35 V51 L23,57 L14,36Z';
const MAN_ART = {
  tiger: () => shortsArt('#a9cdf0') + shape(SHIRT, '#ff8a1c', 5) + clipped(SHIRT, at(60, 22, tigerBars, 0.62) + '<path d="M10,40 l20,4 -18,5Z M110,40 l-20,4 18,5Z" fill="#1b1020"/>') + line(SHIRT, C.ink, 5) + line('M43,23 Q60,38 77,23', '#b3540a', 3),
  sail: () => shortsArt('#eadfc4') + shape(SHIRT, '#2456dd', 5) + clipped(SHIRT, sailboat(46, 56, 0.75) + palm(75, 52, 0.75) + palm(46, 78, 0.7) + sailboat(74, 78, 0.75) + palm(24, 43, 0.5) + sailboat(97, 43, 0.5)) + line('M60,34 V86', '#163a9e', 2.5) + [46, 59, 72].map((y) => oval(60, y, 2.6, 2.6, '#fff', 0)).join('') + shape('M42,21 L60,34 L49,43 L35,25Z', '#4a78f2', 4) + shape('M78,21 L60,34 L71,43 L85,25Z', '#4a78f2', 4) + line(SHIRT, C.ink, 5),
};
export const outfitArt = (id, g) => svg(120, 130, hanger + ((g === 'm' && MAN_ART[id]) || OUTFIT_ART[id])(), 'outfit-art');

// ---------------------------------------------------------------- the logo: hand-drawn letters built from thick strokes
const GLYPH = {
  ה: { w: 76, d: ['M8,13 Q40,5 70,14 Q78,50 72,90', 'M16,56 Q12,74 16,90'], drip: [[72, 90, 12], [40, 10, 0]] }, ג: { w: 48, d: ['M12,14 Q26,8 36,14 Q46,50 42,90', 'M39,64 Q22,68 12,90'], drip: [[12, 90, 14]] },
  ל: { w: 62, d: ['M14,-36 Q9,-10 15,14 Q38,8 56,15 Q62,56 32,90'], drip: [[32, 90, 20]] }, ו: { w: 26, d: ['M5,16 Q14,9 21,14 Q26,50 21,90'], drip: [[21, 90, 8]] },
  ט: { w: 82, d: ['M13,12 Q6,58 16,82 Q42,98 68,82 Q84,46 68,17 Q54,4 45,26'], drip: [[30, 88, 16], [56, 88, 26]] }, ן: { w: 26, d: ['M5,16 Q14,9 21,14 Q28,70 19,132'], drip: [[19, 132, 10]] },
  ש: { w: 94, d: ['M10,10 Q8,58 24,82 Q48,98 72,82 Q90,54 86,10', 'M49,12 Q52,52 24,80'] }, נ: { w: 44, d: ['M14,12 H28 Q40,48 34,87 Q20,91 6,88'] }, י: { w: 24, d: ['M5,12 H18 Q23,30 15,46'] },
  א: { w: 84, d: ['M12,12 L72,90', 'M70,12 Q72,36 52,52', 'M28,38 Q8,56 12,90'] }, ב: { w: 78, d: ['M12,14 Q40,7 56,15 Q64,50 58,86', 'M6,88 Q40,92 74,87'] }, ד: { w: 74, d: ['M6,14 Q40,8 70,13', 'M56,14 Q62,50 56,90'] }, ז: { w: 38, d: ['M5,14 Q18,8 34,14', 'M19,14 Q28,50 18,90'] },
  ח: { w: 80, d: ['M14,90 Q6,50 12,14 Q40,6 68,14 Q76,50 70,90'] }, כ: { w: 70, d: ['M10,13 Q60,2 62,50 Q60,96 8,87'] }, ך: { w: 66, d: ['M8,14 Q36,7 56,14 Q63,60 54,120'] }, מ: { w: 92, d: ['M8,12 Q14,26 24,36', 'M12,90 Q10,50 26,34 Q52,0 72,20 Q86,44 78,87 Q64,92 50,88'] },
  ם: { w: 80, d: ['M12,14 Q40,7 68,14 Q74,50 68,87 Q38,93 14,87 Q7,50 12,14Z'] }, ס: { w: 84, d: ['M6,13 Q40,8 68,15 Q86,60 46,90 Q4,80 14,18'] }, ע: { w: 80, d: ['M12,12 Q18,56 40,76', 'M66,12 Q74,74 8,94'] }, פ: { w: 82, d: ['M12,16 Q66,-2 72,48 Q70,96 8,87', 'M12,16 Q7,34 14,50 Q24,53 32,50'] },
  ף: { w: 78, d: ['M12,16 Q64,-2 68,48 Q68,90 62,120', 'M12,16 Q7,34 14,50 Q24,53 32,50'] }, צ: { w: 82, d: ['M12,12 Q18,40 46,58', 'M68,12 Q72,40 46,58', 'M46,58 Q74,76 62,87 Q38,93 8,88'] }, ץ: { w: 78, d: ['M12,12 Q18,40 40,56', 'M66,12 Q70,44 40,58 Q40,90 36,120'] }, ק: { w: 80, d: ['M8,14 Q40,6 68,15 Q78,48 50,80', 'M16,50 Q20,84 16,118'] },
  ר: { w: 66, d: ['M8,14 Q56,2 58,46 Q60,70 56,90'] }, ת: { w: 86, d: ['M16,14 Q46,6 70,14 Q80,50 74,90', 'M24,16 Q30,56 24,84 Q16,92 4,89'] },
  '׳': { w: 18, d: ['M13,8 L6,30'] }, '״': { w: 46, d: ['M13,8 L6,30', 'M42,8 L35,30'] }, '-': { w: 40, d: ['M8,52 H32'] }, '־': { w: 40, d: ['M8,16 H32'] }, '.': { w: 16, d: ['M8,88 V89'] }, ' ': { w: 14, d: [] },
  A: { w: 84, d: ['M8,90 L42,12 L76,90', 'M22,64 H62'] }, B: { w: 74, d: ['M12,12 V90', 'M12,12 Q62,6 60,30 Q58,49 14,50 Q68,50 66,72 Q62,94 12,90'] }, C: { w: 76, d: ['M68,26 Q54,6 30,15 Q6,30 9,60 Q18,96 50,89 Q62,85 69,74'] }, D: { w: 80, d: ['M12,12 V90 Q72,92 72,50 Q70,10 12,12'] }, E: { w: 68, d: ['M62,12 H12 V90 H64', 'M12,51 H54'] },
  F: { w: 64, d: ['M60,12 H12 V92', 'M12,54 H50'] }, G: { w: 84, d: ['M70,24 Q54,6 30,15 Q6,30 9,60 Q18,94 48,90 Q76,86 74,56 H50'] }, H: { w: 80, d: ['M12,12 V90', 'M68,12 V90', 'M12,52 H68'] }, I: { w: 22, d: ['M11,12 V90'] }, J: { w: 56, d: ['M46,12 V64 Q44,92 24,90 Q8,87 8,70'] }, K: { w: 78, d: ['M12,12 V90', 'M66,12 L14,58', 'M32,46 L70,90'] },
  L: { w: 62, d: ['M12,12 V90 H58'] }, M: { w: 102, d: ['M10,90 L16,12 L51,66 L86,12 L92,90'] }, N: { w: 84, d: ['M12,90 V12 L72,90 V12'] }, O: { w: 86, d: ['M43,11 Q8,12 9,51 Q10,91 43,91 Q76,90 77,51 Q76,12 43,11Z'] }, P: { w: 72, d: ['M12,92 V12 Q64,6 62,34 Q60,62 14,60'] }, Q: { w: 88, d: ['M43,11 Q8,12 9,51 Q10,91 43,91 Q76,90 77,51 Q76,12 43,11Z', 'M52,68 L82,96'] },
  R: { w: 76, d: ['M12,92 V12 Q64,6 62,34 Q60,58 14,58', 'M36,58 L68,92'] }, S: { w: 70, d: ['M60,24 Q44,4 20,15 Q2,34 32,48 Q70,58 60,78 Q42,98 9,80'] }, T: { w: 74, d: ['M6,12 H68', 'M37,12 V90'] }, U: { w: 80, d: ['M11,12 V56 Q14,92 40,91 Q66,90 69,56 V12'] }, V: { w: 80, d: ['M8,12 L40,90 L72,12'] }, W: { w: 112, d: ['M8,12 L28,90 L56,30 L84,90 L104,12'] },
  X: { w: 76, d: ['M10,12 L66,90', 'M66,12 L10,90'] }, Y: { w: 76, d: ['M10,12 L38,52 L66,12', 'M38,52 V90'] }, Z: { w: 74, d: ['M10,12 H64 L10,90 H66'] },
};
const HEB = /[\u05d0-\u05ea]/;
/** The letters of a name, first one first; a letter without a drawing is set in type. */
const spell = (name) => [...name.normalize('NFC')].map((ch) => GLYPH[ch] ?? GLYPH[ch.toUpperCase()] ?? GLYPH[ch.normalize('NFD')[0].toUpperCase()] ?? { w: 60, d: [], type: ch });
/** Right to left, x going down from 0. Latin words inside, or a whole Latin name, keep their own direction. */
function layWord(word, gap) {
  const letters = [...word.normalize('NFC')], runs = []; for (const ch of letters) { const own = !HEB.test(ch) && !/[׳״ .\-־]/.test(ch), r = runs.at(-1); if (r && (r.own === own || (r.own && ch === ' ' && !HEB.test(word)))) r.text.push(ch); else runs.push({ own, text: [ch] }); }
  const order = runs.flatMap((r) => (r.own ? r.text.reverse() : r.text)); let x = 0; const out = [];
  for (const g of HEB.test(word) ? spell(order.join('')) : spell([...word.normalize('NFC')].reverse().join(''))) { x -= g.w; out.push({ g, x }); x -= gap; } return out;
}
const FACE = 'font-family="Karantina, Rubik, sans-serif" font-weight="700"';
/** Without a name: only "against the gluten". */
export function logo(S, name) {
  const strokes = (list, w, color, dripW = 0, more = '') => `<g ${more}>` + list.map(({ g, x }, i) => `<g transform="translate(${x} 0)"><g class="wob" style="--i:${i}">${g.type ? `<text x="${g.w / 2}" y="90" text-anchor="middle" ${FACE} font-size="128" fill="${color}" stroke="${color}" stroke-width="${Math.max(0, w - 22)}" stroke-linejoin="round">${txt(g.type)}</text>` : g.d.map((d) => line(d, color, w)).join('')}${dripW ? (g.drip ?? []).filter((d) => d[2]).map(([a, b, len], k) => `<g class="drip" style="--i:${i + k}">${line(`M${a},${b} v${len}`, color, dripW)}</g>`).join('') : ''}</g></g>`).join('') + '</g>';
  // Up to about four letters the name stands beside "against". A longer one gets the whole row, and "against" moves down to the left.
  const word = layWord(name, 27), dough = layWord(S.gluten, 27), wide = -(word.at(-1)?.x ?? -1), row = wide > 262, fat = HEB.test(name) || row ? 1 : 0.86;
  const k = row ? Math.min(1.12, 560 / wide) : Math.min(1.3, 350 / wide), right = row ? 320 + (wide * k) / 2 + 2 : wide < 216 ? 463 + (wide * k) / 2 : 604, tall = Math.max(k, 0.74), base = row ? 72 - 50 * tall + (/ל/.test(name) ? 12 : 0) : 62;
  const thin = (HEB.test(name) ? 1 : 0.86) * (k < 0.6 ? 0.9 : 1), w = (v) => v * thin;
  const top = row ? `translate(${right} ${base + 14}) rotate(-2.500) scale(${k} ${tall})` : `translate(${right} ${base}) rotate(-4) scale(${k})`, low = 'translate(606 234) rotate(1.5) scale(1.26)';
  const bean = !name ? 'M626,122 C604,36 520,34 502,96 C484,156 430,150 404,112 M236,112 C210,150 156,156 138,96 C120,34 36,36 14,122' : row ? 'M628,64 C644,150 560,176 486,152 C420,130 372,186 306,160 C262,142 226,150 212,172 C204,190 226,200 236,186' : 'M622,34 C560,2 520,70 566,118 C604,158 520,176 486,132 C452,90 430,170 372,150 C330,136 344,70 300,58 C262,50 238,84 262,104 C280,116 296,98 284,88';
  const [bx, by, bk] = !name ? [320, 96, 1.16] : row ? [92, 184, 0.74] : [158, 124, 1], sign = (body) => at(bx, by, body, bk);
  return svg(640, 432, // sticker backing with its hard shadow, then letters
    ['shadow', 'paper'].map((s) => { const c = s === 'paper' ? '#fff' : C.ink; return `<g ${s === 'shadow' ? 'transform="translate(-7 9)"' : ''}><g transform="${top}">${strokes(word, w(56), c)}</g><g transform="${low}">${strokes(dough, 58, c, 34)}</g>${line(bean, c, 40)}${sign(`<polygon points="${burstPoints(0, 0, 14, 92, 72)}" fill="${c}" stroke="${c}" stroke-width="8" stroke-linejoin="round"/>`)}</g>`; }).join('')
    + pod(bean, 17) + `<g transform="${top}">${strokes(word, w(38), C.ink)}${strokes(word, w(27), '#c01f5b')}${strokes(word, w(21), C.pink, 0, 'transform="translate(-1.5 -2.5)"')}${strokes(word.map((l) => (l.g.type ? { g: { w: 0, d: [] }, x: l.x } : l)), 5, '#ffb3cd', 0, 'transform="translate(-6 -7)"')}</g>`
    + `<g transform="${low}">${strokes(dough, 41, C.ink, 21)}${strokes(dough, 31, C.crust, 12)}${strokes(dough, 24, C.dough, 7, 'transform="translate(-2 -3)"')}${strokes(dough, 5, '#fffaf0', 0, 'transform="translate(-6 -8)"')}`
    + `<g transform="translate(${dough[4].x} 0)"><g class="logo-eyes">${oval(32, 84, 8.5, 9.5, '#fff', 3.5) + oval(53, 84, 8.5, 9.5, '#fff', 3.5) + oval(34, 81, 4, 5, C.ink, 0) + oval(55, 81, 4, 5, C.ink, 0)}</g></g>` + `${wheat(dough[0].x + 62, 4, 24, 0.62)}${wheat(dough[5].x + 3, 10, -34, 0.6)}</g>`
    + sign(`<g class="throb">${burst(0, 0, 84, 66, C.corn)}<text x="0" y="28" text-anchor="middle" font-family="Karantina" font-weight="700" font-size="92" fill="${C.ink}" transform="rotate(-9)">${txt(S.vs)}</text></g>`), 'logo', `role="img" ${label(S.title)}`);
}
