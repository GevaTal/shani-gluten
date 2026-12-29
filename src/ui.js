// All DOM and SVG UI. Load ui.css in the page. Copy comes from S (shared/strings.js).
const C = { ink: '#2b1631', bean: '#6cc644', beanLight: '#a9e86b', beanDark: '#2f7d32', corn: '#ffd93b', chair: '#ffc414', navy: '#1d2a5e', pink: '#ff3f7f', crust: '#d98a3d', crustDark: '#9c5220', dough: '#f6dfb2', cream: '#fff6e0', tee: '#28386f', skin: '#f5caa8', skinShade: '#e5ab86', hair: '#1f1516', hairShine: '#7d5c56', gold: '#ffc93c', sauce: '#e23e2b', denim: '#5f8fc9' };

// ---------------------------------------------------------------- drawing helpers
let uid = 0;
const shape = (d, fill, w = 5, more = '') => `<path d="${d}" fill="${fill}" stroke="${C.ink}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${more}/>`;
const line = (d, color = C.ink, w = 5, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const limb = (d, color, w = 26) => line(d, C.ink, w + 10) + line(d, color, w);
const oval = (x, y, rx, ry, fill, w = 5, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${w ? `stroke="${C.ink}" stroke-width="${w}"` : ''} ${more}/>`;
const at = (x, y, body, scale = 1, rot = 0, cls = '') => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">${cls ? `<g class="${cls}">${body}</g>` : body}</g>`;
const svg = (w, h, body, cls = '', more = 'aria-hidden="true"') => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" ${more}>${body}</svg>`;
const pod = (d, w = 14, color = C.bean) => line(d, C.ink, w + 8) + line(d, C.beanDark, w) + line(d, color, w - 4, 'transform="translate(-1 -1.5)"') + line(d, C.beanLight, w * 0.5, `stroke-dasharray="0 ${w * 1.25}" transform="translate(-1 -2)"`);
const burstPoints = (cx, cy, n, outer, inner) => Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n - Math.PI / 2, r = i % 2 ? inner : outer; return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`; }).join(' ');
const burst = (cx, cy, outer, inner, fill, n = 14, w = 6) => `<polygon points="${burstPoints(cx, cy, n, outer, inner)}" fill="${fill}" stroke="${C.ink}" stroke-width="${w}" stroke-linejoin="round"/>`;
const rays = (cx, cy, n, fill) => Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n, b = a + Math.PI / n; return `<path d="M${cx},${cy} L${(cx + Math.cos(a) * 700).toFixed(0)},${(cy + Math.sin(a) * 700).toFixed(0)} L${(cx + Math.cos(b) * 700).toFixed(0)},${(cy + Math.sin(b) * 700).toFixed(0)}Z" fill="${fill}"/>`; }).join('');
const halftone = (color, opacity = 0.25) => { const id = 'ht' + ++uid; return `<defs><pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="7" cy="7" r="3.6" fill="${color}"/></pattern></defs><rect x="-60" y="-120" width="520" height="720" fill="url(#${id})" opacity="${opacity}"/>`; };
const wheat = (x, y, rot, scale = 1) => at(x, y, line('M0,0 V-44', C.ink, 9) + line('M0,0 V-44', C.crust, 4) + [-12, -24, -36].map((h) => shape(`M0,${h} q-17,-5 -13,-20 q14,4 13,20Z`, C.gold, 3) + shape(`M0,${h} q17,-5 13,-20 q-14,4 -13,20Z`, C.gold, 3)).join('') + shape('M0,-44 q-9,-12 0,-24 q9,12 0,24Z', C.gold, 3), scale, rot);
const crumbs = (list) => list.map(([x, y, r]) => shape(`M${x - r},${y} l${r * 0.6},${-r} l${r},${r * 0.3} l${r * 0.4},${r} l${-r * 1.1},${r * 0.6}Z`, C.crust, 3)).join('');
const EMERALD = '#0f8a5f', SATIN = '#35c794', TROUSERS = '#eef2ff';
const rose = (x, y, rot = 0, scale = 1) => at(x, y, limb('M0,0 Q4,30 -2,64', C.beanDark, 4) + shape('M0,34 q20,-14 28,2 q-14,10 -28,-2Z', C.bean, 4) + oval(0, -8, 21, 19, C.sauce, 5) + line('M-10,-8 q2,-12 12,-10 q10,4 6,12 q-6,8 -12,2 q-2,-6 4,-6', C.ink, 3.5), scale, rot);

// ---------------------------------------------------------------- characters (heads are centred on 0,0; about 120 units wide)
function shaniHead(mood = 'smug') {
  // Likeness: long oval face, thick straight brows near narrow almond eyes, long straight nose, wide smile, mark on her left cheek.
  const eye = (x, out) => { // out: which side the outer corner is on
    if (mood === 'laugh') return line(`M${x - 13},5 Q${x},-8 ${x + 13},5`, C.ink, 5.5);
    if (mood === 'dazed') return line(`M${x},3 q5,-5 7,1 q-1,9 -10,7 q-9,-6 -3,-15 q10,-8 18,2`, C.ink, 4);
    const top = mood === 'brave' ? -9 : -11, lid = `M${x - out * 13},5 Q${x + out * 2},${top} ${x + out * 15},-1`, look = x + (mood === 'smug' ? -2 : 0);
    return clipped(`${lid} Q${x + out * 3},14 ${x - out * 13},5Z`, `<rect x="${x - 20}" y="-20" width="40" height="40" fill="#fff"/>` + oval(look, 2.5, 7.8, 7.8, '#57301b', 0) + oval(look, 2.5, 4, 4, '#0c0809', 0)) + oval(look - 3, 0, 2.3, 2.3, '#fff', 0)
      + line(lid, C.ink, 5) + line(`M${x + out * 10},-3 l${out * 2},-3 M${x + out * 14},-1.500 l${out * 3},-2.500`, C.ink, 2);
  };
  const lips = '#db8a80', teeth = '#fffaf0', inkLip = '#8f3f3c';
  const mouth = {
    smug: line('M-13,48 Q8,56 23,43', inkLip, 5) + line('M-3,57 Q6,60 13,56', lips, 4) + line('M22,38 q6,2 6,8', C.skinShade, 3.5),
    laugh: shape('M-26,40 Q0,45 26,38 Q24,66 1,67 Q-22,66 -26,40Z', lips, 4.5) + '<path d="M-20,43 Q0,49 20,42 Q18,62 1,62 Q-16,62 -20,43Z" fill="#7a1230"/><path d="M-20,43 Q0,49 20,42 L18,49 Q0,55 -18,50Z" fill="#fffaf0"/>',
    brave: shape('M-20,45 Q4,50 27,35 Q24,59 4,61 Q-13,60 -20,45Z', lips, 4.5) + `<path d="M-14,48.500 Q5,53 22,41.500 Q18,55 4,56 Q-8,56 -14,48.500Z" fill="${teeth}"/>` + line('M29,31 q4,3 4,9', C.skinShade, 3.5),
    dazed: line('M-16,50 q8,-8 15,0 t17,-2', inkLip, 5.5),
  }[mood];
  const brows = { smug: 'M-10,-15 L-28,-18 Q-36,-19 -42,-11 M11,-18 L28,-24 Q37,-25 43,-15', laugh: 'M-10,-18 L-28,-22 Q-36,-23 -42,-15 M10,-18 L28,-22 Q36,-23 42,-15', brave: 'M-10,-11 L-28,-17 Q-36,-19 -42,-11 M10,-11 L28,-18 Q37,-20 43,-11', dazed: 'M-10,-21 L-28,-18 Q-36,-16 -42,-9 M10,-21 L28,-18 Q36,-16 42,-9' }[mood];
  const hoop = (x) => `<ellipse cx="${x}" cy="35" rx="7.500" ry="10" fill="none" stroke="${C.ink}" stroke-width="7.500"/><ellipse cx="${x}" cy="35" rx="7.500" ry="10" fill="none" stroke="#ffc23c" stroke-width="3.500"/>`;
  return line('M-26,-100 q-6,-13 -19,-9 M26,-104 q8,-9 20,-3 M34,-88 q9,-4 14,1', C.hair, 4) + shape('M-33,-70 C-46,-98 -20,-113 3,-111 C32,-113 46,-95 34,-70Z', C.hair) + line('M-27,-86 Q-14,-104 14,-102 M-12,-88 Q8,-97 27,-86', C.hairShine, 3)
    + line('M-27,-74 Q2,-88 29,-74', C.ink, 13) + line('M-26,-75 Q2,-88 28,-75', '#ffc23c', 7) + oval(0, -10, 60, 64, C.hair) + oval(-52, 14, 8, 13, C.skin, 4.5) + oval(52, 14, 8, 13, C.skin, 4.5) + hoop(-58) + hoop(58)
    + shape('M-49,-20 C-54,8 -55,34 -42,53 C-31,69 -14,76 0,76 C14,76 31,69 42,53 C55,34 54,8 49,-20 C44,-58 -44,-58 -49,-20Z', C.skin) + `<path d="M47,-16 C52,8 52,34 40,52 C30,67 14,73 3,73 C29,60 44,34 42,-10Z" fill="${C.skinShade}" opacity=".6"/>`
    + oval(-31, 27, 12, 9, '#f07c68', 0, 'opacity=".32"') + oval(32, 27, 12, 9, '#f07c68', 0, 'opacity=".32"')
    + shape('M-55,18 C-66,-44 -40,-77 2,-77 C44,-77 66,-44 55,18 C53,-6 46,-25 29,-36 C19,-42 9,-45 5,-50 C-1,-44 -18,-42 -31,-33 C-46,-22 -52,-4 -55,18Z', C.hair) + line('M-7,-68 Q-34,-60 -47,-30 M18,-68 Q42,-58 50,-28', C.hairShine, 2.6) + line('M5,-70 V-54', '#0c0809', 4)
    + line('M-55,10 q-11,18 -5,36 q3,10 -2,18 M55,10 q10,16 5,34 q-4,12 2,20 M-51,16 q-1,14 5,24', C.hair, 2.6) + line(brows, '#24130f', 7.5) + eye(-23, -1) + eye(23, 1)
    + line('M7,3 Q8,18 11,26', C.skinShade, 4) + line('M-10,30 q-2,6 4,6 Q1,41 8,36 q6,0 4,-6', C.ink, 3.2) + oval(41, 15, 2.8, 2.8, '#5c3022', 0) + mouth;
}
function exHead(mood = 'flirt') {
  const lid = { cry: 'M-37,-10 Q-24,-20 -8,-20 M8,-20 Q24,-20 37,-10', flirt: 'M-38,-8 H-8 M8,-8 H38', angry: 'M-38,-14 L-7,-3 M7,-3 L38,-14', hurt: 'M-37,-14 L-10,-20 M10,-20 L37,-14' }[mood];
  const brow = { cry: 'M-42,-19 L-12,-36 M12,-36 L42,-19', flirt: 'M-42,-21 Q-24,-30 -9,-21 M10,-32 Q26,-46 42,-28', angry: 'M-44,-30 L-8,-14 M8,-14 L44,-30', hurt: 'M-42,-22 L-12,-38 M12,-38 L42,-22' }[mood];
  const mouth = {
    cry: shape('M-24,50 Q0,22 25,50 Q14,60 8,53 Q0,47 -8,53 Q-16,60 -24,50Z', '#7a1230', 5) + shape('M4,39 h8 v8 h-8Z', C.gold, 2),
    flirt: shape('M-26,31 Q4,42 34,22 Q30,54 4,55 Q-18,54 -26,31Z', '#fff', 5) + line('M4,38 V54 M18,34 V50 M-10,37 V52', C.ink, 2) + shape('M10,40 h9 v9 h-9Z', C.gold, 2),
    angry: shape('M-30,34 Q0,24 30,34 L26,54 Q0,46 -26,54Z', '#fff', 5) + line('M-14,30 V50 M0,28 V48 M14,30 V50', C.ink, 3),
    hurt: oval(0, 44, 15, 14, '#7a1230', 5),
  }[mood];
  const tear = '<g class="tear">' + shape('M-28,14 q-12,18 0,24 q12,-6 0,-24Z', '#8fe0ff', 3.5) + '</g><g class="tear late">' + shape('M29,14 q-12,18 0,24 q12,-6 0,-24Z', '#8fe0ff', 3.5) + '</g>';
  return wheat(-44, -48, -68, 0.8) + wheat(50, -46, 60, 0.8) + wheat(-34, -60, -48, 0.95) + wheat(-10, -72, -24, 1.05) + wheat(18, -72, 8, 1.05) + wheat(38, -58, 38, 0.95)
    + shape('M-54,-26 C-58,-84 58,-84 55,-26 C54,4 60,24 54,42 C50,60 48,84 40,84 C32,84 34,66 25,68 C14,72 12,98 2,98 C-8,98 -5,72 -16,69 C-28,66 -26,80 -36,80 C-46,78 -48,58 -54,42 C-62,22 -53,4 -54,-26Z', C.dough, 6)
    + `<path d="M38,-62 C60,-40 46,0 54,34 C50,52 46,72 41,77 C38,60 30,58 24,62 C44,30 34,-20 38,-62Z" fill="${C.crust}" opacity=".45"/>`
    + shape('M-52,-42 C-44,-76 10,-86 52,-46 C28,-56 -14,-62 -52,-42Z', C.gold, 5) + line('M-32,-56 Q4,-70 36,-55', C.crustDark, 3)
    + oval(-23, -3, 15, 16, '#fff', 4.5) + oval(23, -3, 15, 16, '#fff', 4.5) + oval(-20, 1, 7.5, 9, '#3b7a4b', 0) + oval(20, 1, 7.5, 9, '#3b7a4b', 0) + oval(-20, 1, 3.8, 5, C.ink, 0) + oval(20, 1, 3.8, 5, C.ink, 0) + oval(-23, -3, 2.6, 2.6, '#fff', 0) + oval(17, -3, 2.6, 2.6, '#fff', 0)
    + line(lid, C.ink, 7) + line(brow, '#7a3f18', 11) + shape('M-7,8 Q-16,25 0,27 Q14,26 7,8', C.dough, 4) + oval(-38, 24, 10, 6, '#ff8f6b', 0, 'opacity=".6"') + oval(40, 22, 10, 6, '#ff8f6b', 0, 'opacity=".6"')
    + mouth + (mood === 'cry' ? tear : '');
}
const braidLump = (x, y, r, rot) => at(x, y, oval(0, 0, r, r * 0.62, C.crust, 5) + `<path d="M${-r * 0.62},${-r * 0.2} Q0,${-r * 0.62} ${r * 0.6},${-r * 0.18}" fill="none" stroke="#ffcf7d" stroke-width="${r * 0.2}" stroke-linecap="round"/>` + [-0.3, 0.05, 0.4].map((k) => oval(r * k, r * 0.18, 3.6, 2.2, C.cream, 0)).join(''), 1, rot);
function challahHead(mood = 'angry') {
  const row = (y, n, r, gap) => Array.from({ length: n }, (_, i) => braidLump((i - (n - 1) / 2) * gap, y + Math.abs(i - (n - 1) / 2) * 5, r, i % 2 ? 32 : -32)).join('');
  return row(-76, 3, 26, 32) + braidLump(-62, -34, 28, 65) + braidLump(62, -34, 28, -65) + braidLump(-66, 6, 26, 105) + braidLump(66, 6, 26, 75) + oval(-74, -8, 15, 19, C.dough) + oval(74, -8, 15, 19, C.dough)
    + shape('M-56,-34 C-50,-70 50,-70 56,-34 C62,12 58,66 0,70 C-58,66 -62,12 -56,-34Z', C.crust, 6) + shape('M-52,22 C-54,-8 -22,-6 0,-3 C22,-6 54,-8 52,22 C54,62 26,78 0,78 C-26,78 -54,62 -52,22Z', C.dough, 5)
    + row(-46, 4, 21, 27) + oval(-22, -17, 12, 12, '#fff', 4) + oval(22, -17, 12, 12, '#fff', 4) + oval(-18, -15, 5, 6, C.ink, 0) + oval(18, -15, 5, 6, C.ink, 0)
    + line(mood === 'hurt' ? 'M-40,-24 L-9,-37 M9,-37 L40,-24' : 'M-41,-37 L-7,-22 M7,-22 L41,-37', C.crustDark, 12) + oval(-11, 10, 6, 5, C.ink, 0) + oval(11, 10, 6, 5, C.ink, 0)
    + shape(mood === 'hurt' ? 'M-18,48 Q0,26 18,48 Q0,62 -18,48Z' : 'M-35,30 Q0,22 35,30 Q34,62 0,64 Q-34,62 -35,30Z', '#7a1230', 5) + (mood === 'hurt' ? '' : '<path d="M-31,31 l7,14 7,-16Z M31,31 l-7,14 -7,-16Z M-26,58 l6,-13 7,16Z M26,58 l-6,-13 -7,16Z M-12,27 h24 v9 h-24Z" fill="#fff"/>')
    + [[-34, 2], [36, 0], [-42, 36], [42, 40], [0, 72], [-28, -30], [4, -30]].map(([x, y]) => oval(x, y, 4.5, 2.8, C.cream, 0)).join('');
}
function spagHead(mood = 'angry') {
  const strands = ['M-70,70 C-92,10 -60,-52 0,-50 C62,-52 92,10 70,72', 'M-52,76 C-70,20 -42,-34 4,-32 C48,-34 72,20 52,78', 'M-34,80 C-52,30 -28,-16 0,-14 C30,-16 52,30 34,82', 'M-66,30 C-30,54 28,56 66,26', 'M-60,6 C-30,-24 34,-28 62,4', 'M-16,82 C-28,44 -10,12 2,12 C18,12 28,44 16,84'];
  const tentacles = ['M-60,60 C-104,60 -112,16 -92,-6 C-78,-20 -64,-2 -78,8', 'M60,60 C104,66 116,20 98,-6 C84,-22 66,-4 80,8', 'M-40,80 C-60,104 -96,94 -98,70', 'M42,80 C62,106 98,96 100,70'];
  const noodle = (d, w = 12) => limb(d, '#ffd87a', w) + line(d, '#fff0b8', w * 0.3, 'transform="translate(-2 -2)"');
  const eye = (x) => { const look = x < 0 ? 5 : -5; return noodle(`M${x * 0.6},-30 Q${x * 0.8},-54 ${x},-66`, 11) + oval(x, -72, 28, 27, '#8a4526', 6) + [[-14, -86], [-18, -66], [14, -90], [16, -58]].map(([a, b]) => oval(x + a, b, 4, 3, '#5d2a16', 0)).join('') + oval(x + look, -70, 15, 15, '#fff', 4) + oval(x + look * 1.8, -68, 6, 8, C.ink, 0) + line(mood === 'hurt' ? `M${x - 24},-90 L${x + 24},-94` : x < 0 ? `M${x - 24},-96 L${x + 22},-82` : `M${x - 22},-82 L${x + 24},-96`, C.ink, 8); };
  return tentacles.map((d) => noodle(d, 14)).join('') + shape('M-72,74 C-94,8 -56,-54 0,-52 C58,-54 94,8 72,76 C40,98 -40,98 -72,74Z', '#f0b34a', 6) + strands.map((d) => noodle(d)).join('')
    + shape('M-58,-26 C-40,-60 42,-60 58,-24 C62,-6 48,-6 46,-20 C42,-30 32,-22 32,-4 C30,14 18,10 18,-8 C16,-24 0,-24 -2,-10 C-4,4 -16,2 -16,-12 C-18,-26 -34,-24 -36,-10 C-40,2 -62,-4 -58,-26Z', C.sauce, 5) + line('M-30,-38 Q0,-50 26,-38', '#ff8a73', 6)
    + shape('M-34,34 Q0,20 34,34 Q30,68 0,70 Q-30,68 -34,34Z', '#5b0f1c', 5) + line('M-18,30 V50 M-4,27 V54 M10,27 V48 M22,30 V46', '#ffd87a', 6) + eye(-36) + eye(38) + shape('M-6,-54 q-4,-26 16,-30 q10,20 -16,30Z', C.bean, 4);
}
const BOSS_HEAD = { challah: challahHead, spagthulhu: spagHead, ex: exHead };
const bossFace = (id, mood) => svg(230, 230, at(115, 126, (BOSS_HEAD[id] ?? exHead)(mood), id === 'spagthulhu' ? 0.95 : id === 'ex' ? 0.86 : 1), 'face');

// Busts for the "versus" card, 300 x 320, cut off at the bottom.
const shaniBust = (mood) => svg(300, 320, shape('M20,330 C24,262 74,238 118,232 H186 C232,238 280,262 284,330Z', C.tee, 7) + shape('M116,190 H184 V232 Q150,268 116,232Z', C.skin, 6)
  + ['M236,330 C232,240 262,150 236,60 C228,24 200,16 190,30', 'M248,330 C250,240 286,160 280,70 C276,30 252,8 236,18', 'M226,330 C214,250 238,170 214,96 C206,70 188,70 184,84'].map((d) => pod(d, 13)).join('') + limb('M52,316 Q120,318 222,298', C.skin, 30) + oval(234, 294, 26, 23, C.skin, 6) + line('M222,284 q16,-4 30,2 M222,296 q16,-3 31,2', C.ink, 4) + at(150, 118, shaniHead(mood), 1.24), 'bust');
const bossBust = { challah: () => svg(300, 320, [[36, 292, 58, 60], [264, 292, 58, 120], [90, 262, 50, 20], [212, 262, 50, 160], [150, 292, 60, 0], [110, 318, 50, 40], [196, 318, 50, 140]].map((b) => braidLump(...b)).join('') + at(150, 144, challahHead(), 1.42), 'bust'),
  spagthulhu: () => svg(300, 320, at(150, 160, spagHead(), 1.28) + shape('M30,264 H270 L256,340 H44Z', '#c9d3e6', 7) + shape('M16,246 H284 V272 H16Z', '#eef3ff', 7) + line('M64,290 L70,322', '#fff', 9), 'bust'),
  ex: () => svg(300, 320, shape('M6,340 C14,258 70,240 112,228 H190 C238,240 288,258 294,340Z', EMERALD, 7) + line('M44,272 Q34,296 34,320 M258,268 Q270,292 270,318', SATIN, 7) + shape('M108,206 H194 L172,340 H128Z', C.dough, 6) + shape('M108,214 L70,250 L116,300Z', SATIN, 6) + shape('M194,214 L232,250 L184,300Z', SATIN, 6) + line('M112,242 Q150,300 190,242', C.ink, 11) + line('M112,242 Q150,300 190,242', C.gold, 6) + shape('M150,296 C134,282 138,268 150,277 C162,268 166,282 150,296Z', C.gold, 4) + at(150, 124, exHead('flirt'), 1.25) + rose(232, 222, 26, 1.25), 'bust') };

// ---------------------------------------------------------------- comic panels: 400 wide, y -60 to 500; keep what matters in x 40..360, y 20..420
const panel = (body) => `<svg class="panel-art" viewBox="0 -60 400 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
const bareFoot = shape('M-10,-9 H8 Q15,1 30,5 Q37,11 31,16 H-9 Q-15,5 -10,-9Z', C.skin, 5) + line('M23,15 v-5 M29,14 v-4', C.ink, 2.5);
/** Leg with loose knee-length shorts; points are [x, y]; dir -1 turns the foot to the left. */
function bareLeg(hip, knee, ankle, dir, footTurn = 0) {
  const dx = knee[0] - hip[0], dy = knee[1] - hip[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  const p = (along, side) => `${(hip[0] + ux * along - uy * side).toFixed(1)},${(hip[1] + uy * along + ux * side).toFixed(1)}`;
  const fray = [-21, -14, -7, 0, 7, 14, 21].map((k, n) => `M${p(len - 1, k)} L${p(len + 5 + (n % 3) * 2, k + 1)}`).join(' ');
  return limb(`M${p(len * 0.5, 0)} L${knee} L${ankle}`, C.skin, 19) + at(...ankle, `<g transform="scale(${dir} 1)">${bareFoot}</g>`, 1.05, footTurn)
    + shape(`M${p(-6, -19)} L${p(len, -25)} L${p(len, 25)} L${p(-6, 19)}Z`, C.denim) + line(`M${p(len - 9, -21)} L${p(len - 9, 21)}`, '#3f6da6', 2.5, 'stroke-dasharray="5 5"') + line(fray, '#dcecff', 3);
}
const PANELS = {
  breakup: () => panel(`<rect x="-60" y="-120" width="520" height="720" fill="#ff7a9c"/>` + rays(130, 170, 14, '#ff94ae') + halftone(C.pink, 0.4)
    + `<path d="M-20,356 Q200,322 420,362 V600 H-20Z" fill="${C.navy}" stroke="${C.ink}" stroke-width="6"/>` + `<ellipse cx="308" cy="400" rx="104" ry="22" fill="${C.dough}" stroke="${C.ink}" stroke-width="5"/>`
    // her, leaving
    + '<g transform="translate(2 0)">' + bareLeg([130, 284], [156, 334], [188, 364], 1, 34) + bareLeg([108, 284], [92, 342], [84, 398], -1)
    + limb('M148,206 Q172,236 156,270', C.skin, 18) + limb('M144,208 Q156,216 161,228', C.tee, 25) + shape('M80,196 C92,182 144,182 158,196 C164,226 156,252 156,284 Q118,296 84,284 C84,250 74,226 80,196Z', C.tee, 6) + shape('M104,176 H134 V192 Q118,204 104,192Z', C.skin, 5)
    + limb('M86,206 Q44,202 40,154', C.skin, 18) + limb('M92,208 Q74,208 60,199', C.tee, 25) + oval(38, 138, 15, 16, C.skin, 5) + limb('M28,130 L20,112 M38,126 L38,104 M48,130 L56,112', C.skin, 6)
    + at(118, 111, shaniHead('smug'), 0.8, -4) + '</g>'
    // him, on his knees
    + '<g transform="translate(-14 0)">' + limb('M322,346 Q360,392 284,398', TROUSERS, 34) + line('M340,364 Q346,394 286,404', C.gold, 5) + shape('M262,372 C254,300 280,274 312,274 C348,274 366,304 360,372 Q312,390 262,372Z', EMERALD, 6) + line('M352,316 Q356,340 350,362', SATIN, 6) + shape('M292,276 H334 L314,342Z', C.dough, 5) + line('M292,278 L313,340 L334,278', SATIN, 5) + line('M294,286 Q314,316 332,286', C.gold, 5)
    + at(312, 212, exHead('cry'), 0.8, -8) + limb('M276,312 Q244,322 222,290', C.dough, 20) + limb('M284,306 Q272,316 258,314', EMERALD, 25) + rose(212, 250, -14, 1.05) + oval(220, 290, 14, 13, C.dough, 5) + line('M228,302 q-2,30 4,44', C.dough, 7) + line('M240,310 q2,18 0,26', C.dough, 5) + '</g>' + crumbs([[250, 420, 7], [180, 414, 5], [380, 330, 7]])),
  phone: (S) => { const msgs = [S.chats[0][0], S.chats[0][1], S.chats[2][0], S.chats[5][0]];
    return panel(`<rect x="-60" y="-120" width="520" height="720" fill="${C.corn}"/>` + rays(200, 220, 16, '#ffe773') + halftone('#ff9f1c', 0.35) + limb('M430,470 Q360,420 300,372', C.tee, 84) + limb('M330,392 Q318,340 292,318', C.skin, 60)
      + at(196, 226, shape('M-92,-164 Q-92,-184 -72,-184 H72 Q92,-184 92,-164 V164 Q92,184 72,184 H-72 Q-92,184 -92,164Z', C.ink, 10) + `<rect x="-80" y="-168" width="160" height="336" rx="12" fill="#f3e2c8"/><path d="M-80,-120 V-156 Q-80,-168 -68,-168 H68 Q80,-168 80,-156 V-120Z" fill="#1f6b57"/>`
        + at(58, -143, `<circle r="18" fill="${C.pink}"/>` + exHead('flirt'), 0.24) + `<text x="-14" y="-137" text-anchor="middle" font-family="Rubik" font-weight="700" font-size="15" fill="#fff">${S.chatName.split(' (')[0]}</text>`
        + msgs.map((m, i) => { const w = 34 + m.length * 9, y = -106 + i * 50; return `<rect x="${70 - w}" y="${y}" width="${w}" height="38" rx="12" fill="#fff" stroke="${C.ink}" stroke-width="3"/><text x="${70 - w / 2}" y="${y + 25}" text-anchor="middle" font-family="Rubik" font-weight="700" font-size="17" fill="${C.ink}">${m}</text>`; }).join('')
        + at(38, 118, `<rect x="-32" y="-18" width="64" height="36" rx="14" fill="#fff" stroke="${C.ink}" stroke-width="3"/><g class="dots"><circle cx="-15" r="5"/><circle r="5"/><circle cx="15" r="5"/></g>`) + crumbs([[-50, -20, 7], [-60, 70, 9], [-20, 146, 7], [-66, 130, 6]]), 1, -7, 'buzz')
      + limb('M112,318 Q92,316 88,308 M112,350 Q92,350 86,342 M116,380 Q98,382 92,374', C.skin, 20) + at(86, 38, burst(0, 0, 66, 48, C.pink) + '<text y="22" text-anchor="middle" font-family="Rubik" font-weight="900" font-size="58" fill="#fff">47</text>', 1, -10, 'throb') + crumbs([[340, 90, 11], [36, 200, 8], [330, 230, 10], [84, 404, 9], [300, 10, 8]])); },
  beans: () => { const fan = ['M262,150 C250,70 200,30 130,34 C70,40 40,90 48,140', 'M264,150 C262,60 220,-10 130,-90', 'M268,150 C276,70 262,10 230,-100', 'M272,150 C296,80 312,30 306,-100', 'M276,152 C318,90 360,70 384,110 C396,140 384,176 372,190', 'M270,150 C300,60 350,0 440,-20', 'M258,152 C230,90 170,80 128,100 C104,114 104,146 112,160'];
    return panel(`<rect x="-60" y="-120" width="520" height="720" fill="#3a1d78"/>` + rays(200, 210, 18, '#5a2fb0') + `<circle cx="200" cy="216" r="150" fill="${C.corn}"/><circle cx="200" cy="216" r="122" fill="#fff3b0"/>` + halftone('#ff9f1c', 0.28)
      + `<path d="M-20,408 Q200,376 420,408 V600 H-20Z" fill="${C.beanDark}" stroke="${C.ink}" stroke-width="6"/>`
      + bareLeg([178, 326], [152, 376], [134, 420], -1) + bareLeg([216, 326], [242, 376], [260, 420], 1)
      + fan.map((d) => pod(d, 13)).join('') + limb('M232,246 Q276,226 266,170', C.skin, 21) + limb('M228,250 Q246,244 256,232', C.tee, 27) + oval(266, 160, 19, 18, C.skin, 5) + line('M254,154 q12,-4 24,1 M254,164 q12,-3 24,1', C.ink, 3.5) + ['M258,176 q-6,18 -14,26', 'M268,178 q0,18 4,28', 'M274,176 q8,12 16,20'].map((d) => pod(d, 10)).join('')
      + limb('M160,246 Q118,266 156,304', C.skin, 21) + limb('M164,250 Q148,254 139,264', C.tee, 27) + shape('M152,240 C166,224 226,224 240,240 C248,274 236,300 236,332 Q196,346 158,332 C158,300 144,274 152,240Z', C.tee, 6) + line('M236,250 Q242,276 230,320', C.corn, 5) + shape('M180,216 H212 V234 Q196,248 180,234Z', C.skin, 5)
      + at(196, 153, shaniHead('brave'), 0.82, 3)); },
};

// ---------------------------------------------------------------- icons, 64 x 64
const riceShape = 'M32,5 C46,4 58,14 59,30 C61,47 48,59 32,59 C15,60 4,48 5,31 C5,15 17,5 32,5Z';
const ricePuffs = [[22, 20], [36, 17], [46, 28], [30, 31], [17, 34], [42, 42], [27, 46]].map(([x, y]) => oval(x, y, 5.6, 4.8, '#fffdf4', 0) + line(`M${x - 4},${y + 4} q4,3 8,0`, '#cfa869', 2)).join('');
const ICON = {
  rice: shape(riceShape, '#f4dfb0', 4.5) + ricePuffs,
  bitten: shape('M30,6 C24,14 32,18 30,25 C40,24 38,34 47,33 C50,40 55,36 59,39 C55,52 45,59 32,59 C15,60 4,48 5,31 C5,16 16,6 30,6Z', '#a892a6', 4.5) + [[20, 24], [17, 38], [31, 42], [30, 51], [44, 45]].map(([x, y]) => oval(x, y, 4.5, 3.6, '#c5b3c2', 0)).join('') + crumbs([[46, 16, 4], [55, 25, 3]]).replaceAll(C.crust, '#c5b3c2'),
  corn: at(32, 32, shape('M0,-29 C16,-24 15,12 0,26 C-15,12 -16,-24 0,-29Z', C.corn, 4.5) + [-16, -7, 2, 11].map((y) => [-6, 1, 8].map((x) => oval(x - 1, y, 2.9, 3.3, '#fff2a0', 0) + line(`M${x - 3},${y + 4} h4`, '#e39a16', 1.6)).join('')).join('') + shape('M0,29 C-20,24 -24,4 -17,-7 C-13,8 -7,14 0,29Z', C.bean, 4) + shape('M0,29 C20,24 24,4 17,-7 C13,8 7,14 0,29Z', C.beanDark, 4), 1, 16),
  popcorn: at(32, 32, shape('M-9,18 Q0,40 9,18Z', '#ff8a1c', 3.5) + shape('M-18,-8 H18 L12,20 H-12Z', '#fff', 4) + `<path d="M-13,-6 h7 l2,24 h-5Z M4,-6 h7 l-3,24 h-5Z" fill="${C.sauce}"/>` + shape('M-19,-8 C-28,-18 -16,-24 -12,-20 C-10,-32 6,-32 7,-23 C18,-28 26,-16 19,-8Z', '#fff3c4', 4) + line('M-10,-14 q4,-4 7,0 M5,-15 q4,-3 7,1', '#e0a93a', 2.6), 1, 14),
  tahini: line('M15,53 V30 Q15,13 32,13 Q49,13 49,30 V53', C.ink, 22) + line('M15,53 V30 Q15,13 32,13 Q49,13 49,30 V53', C.sauce, 14, 'stroke-linecap="butt"') + line('M15,46 V54 M49,46 V54', '#fff', 14, 'stroke-linecap="butt"') + shape('M6,27 Q5,3 32,3 Q59,3 58,26 Q57,34 51,31 Q47,27 45,35 Q41,42 37,34 Q36,24 30,25 Q25,25 25,40 Q23,48 18,41 Q17,30 12,32 Q7,34 6,27Z', '#f3dcae', 3.5) + line('M15,16 Q22,9 33,9', '#fff', 4),
  stamp: burst(32, 32, 30, 25, C.bean, 16, 4) + '<circle cx="32" cy="32" r="18" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 3"/>' + line('M23,33 L30,40 L42,24', C.ink, 10) + line('M23,33 L30,40 L42,24', '#fff', 5.5),
  megabean: burst(32, 32, 31, 20, C.corn, 9, 3.5) + pod('M17,49 C22,30 32,40 47,14', 14),
  taami: at(32, 33, shape('M-29,-12 H-10 V12 H-29 Q-32,0 -29,-12Z', '#6b3318', 4) + line('M-25,-6 h10 M-25,5 h10', '#a45c33', 4) + line('M-20,-11 V11', '#3f1a0b', 2.5)
    + shape('M-14,-14 L-9,-9 L-14,-4 L-8,1 L-14,6 L-9,10 L-13,14 H25 L30,10 L26,5 L30,0 L26,-5 L30,-10 L25,-14Z', '#e0202f', 4) + '<path d="M-12,-12 H25 L27,-9 H-10Z M-10,9 H27 L25,12 H-12Z" fill="#ffc93c"/>'
    + `<text x="9" y="7.5" text-anchor="middle" font-family="Karantina" font-weight="700" font-size="22" fill="#fff3c4">טעמי</text>`, 1.02, -24),
  pause: '<path d="M20,15 h8 v34 h-8Z M36,15 h8 v34 h-8Z" fill="currentColor" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>',
  sound: '<path d="M10,25 h10 L33,13 V51 L20,39 H10Z" fill="currentColor" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M42,23 q8,9 0,18 M49,15 q15,17 0,34" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
  mute: '<path d="M10,25 h10 L33,13 V51 L20,39 H10Z" fill="currentColor" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M42,24 l15,16 M57,24 l-15,16" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
  lock: shape('M20,30 V21 Q20,9 32,9 Q44,9 44,21 V30', 'none', 6) + shape('M13,29 H51 V56 H13Z', C.corn, 5) + oval(32, 41, 4.5, 4.5, C.ink, 0),
};
const icon = (name, cls = '') => svg(64, 64, ICON[name] ?? ICON.stamp, 'icon ' + cls);
// Outfits on a hanger, 120 x 130
const hanger = line('M60,14 V9 Q60,2 66,3 Q72,6 66,10', C.ink, 4) + line('M60,14 L30,27 M60,14 L90,27', C.ink, 9) + line('M60,14 L30,27 M60,14 L90,27', C.gold, 4);
const clipped = (d, body) => { const id = 'cl' + ++uid; return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${body}</g>`; };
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
};
const outfitArt = (id) => svg(120, 130, hanger + OUTFIT_ART[id](), 'outfit-art');
const WORLD_ART = [
  () => svg(180, 150, `<g class="jump-toast">${shape('M58,70 V34 Q50,14 74,14 H108 Q130,14 122,34 V70Z', C.dough, 6)}${oval(80, 40, 4, 6, C.ink, 0)}${oval(102, 40, 4, 6, C.ink, 0)}${line('M84,52 q7,7 14,0')}</g>` + shape('M22,72 Q22,58 38,58 H142 Q158,58 158,72 V126 H22Z', '#c9d3e6', 6) + line('M36,72 H100', '#fff', 7) + shape('M156,84 h14 v12 h-14Z', C.sauce) + line('M50,94 l22,8 M126,94 l-22,8', C.ink, 7) + line('M74,116 q14,-9 28,0') + line('M34,130 h14 M132,130 h14', C.ink, 10)),
  () => svg(180, 150, shape('M8,104 C2,52 44,12 92,14 C140,14 178,54 172,102 C168,126 142,122 140,104 C138,82 118,66 92,66 C64,66 44,82 42,106 C38,126 12,126 8,104Z', C.crust, 6) + line('M58,24 Q52,50 60,74 M92,14 V66 M126,24 Q132,50 122,74 M22,60 Q38,70 46,90 M160,62 Q144,70 136,90', C.crustDark, 6) + line('M36,46 Q58,26 82,24', '#ffd28a', 6) + oval(78, 44, 8, 9, '#fff', 3.5) + oval(107, 44, 8, 9, '#fff', 3.5) + oval(76, 46, 3.5, 4.5, C.ink, 0) + oval(105, 46, 3.5, 4.5, C.ink, 0) + line('M68,30 l16,5 M116,29 l-15,6', C.ink, 6)),
  () => svg(180, 150, shape('M22,104 H158 V142 H22Z', '#fff', 6) + shape('M46,66 H134 V104 H46Z', '#ffd5e4', 6) + shape('M66,34 H114 V66 H66Z', '#fff', 6) + line('M22,106 q11,18 23,0 t23,0 t23,0 t23,0 t23,0 t21,0', C.pink, 7) + line('M46,68 q11,14 22,0 t22,0 t22,0 t22,0', C.gold, 6) + oval(80, 18, 9, 10, C.dough) + oval(101, 18, 9, 10, C.dough) + shape('M72,12 h16 v-10 h-16Z', C.ink, 3) + shape('M94,10 q14,-14 18,20', '#fff', 3.5) + oval(77, 82, 5, 7, C.ink, 0) + oval(103, 82, 5, 7, C.ink, 0) + line('M82,94 q8,-7 16,0', C.ink, 4)),
];

// ---------------------------------------------------------------- the logo: hand-drawn letters built from thick strokes
const GLYPH = {
  ה: { w: 76, d: ['M8,13 Q40,5 70,14 Q78,50 72,90', 'M16,56 Q12,74 16,90'], drip: [[72, 90, 12], [40, 10, 0]] }, ג: { w: 48, d: ['M12,14 Q26,8 36,14 Q46,50 42,90', 'M39,64 Q22,68 12,90'], drip: [[12, 90, 14]] },
  ל: { w: 62, d: ['M14,-36 Q9,-10 15,14 Q38,8 56,15 Q62,56 32,90'], drip: [[32, 90, 20]] }, ו: { w: 26, d: ['M5,16 Q14,9 21,14 Q26,50 21,90'], drip: [[21, 90, 8]] },
  ט: { w: 82, d: ['M13,12 Q6,58 16,82 Q42,98 68,82 Q84,46 68,17 Q54,4 45,26'], drip: [[30, 88, 16], [56, 88, 26]] }, ן: { w: 26, d: ['M5,16 Q14,9 21,14 Q28,70 19,132'], drip: [[19, 132, 10]] },
  ש: { w: 94, d: ['M10,10 Q8,58 24,82 Q48,98 72,82 Q90,54 86,10', 'M49,12 Q52,52 24,80'] }, נ: { w: 44, d: ['M14,12 H28 Q40,48 34,87 Q20,91 6,88'] }, י: { w: 24, d: ['M5,12 H18 Q23,30 15,46'] },
};
function layWord(word, gap) { let x = 0; const out = []; for (const ch of word) { const g = GLYPH[ch]; x -= g.w; out.push({ g, x }); x -= gap; } return out; }
function logo(S) {
  const [first, versus, last] = S.title.split(' ');
  const strokes = (list, w, color, dripW = 0, more = '') => list.map(({ g, x }, i) => `<g transform="translate(${x} 0)"><g class="wob" style="--i:${i}">${g.d.map((d) => line(d, color, w)).join('')}${dripW ? (g.drip ?? []).filter((d) => d[2]).map(([a, b, len], k) => `<g class="drip" style="--i:${i + k}">${line(`M${a},${b} v${len}`, color, dripW)}</g>`).join('') : ''}</g></g>`).join('').replace(/^/, `<g ${more}>`) + '</g>';
  const shani = layWord(first, 27), dough = layWord(last, 27);
  const top = 'translate(604 62) rotate(-4) scale(1.3)', low = 'translate(606 234) rotate(1.5) scale(1.26)';
  const bean = 'M622,34 C560,2 520,70 566,118 C604,158 520,176 486,132 C452,90 430,170 372,150 C330,136 344,70 300,58 C262,50 238,84 262,104 C280,116 296,98 284,88';
  const front = 'cf' + ++uid;
  return svg(640, 432, `<defs><clipPath id="${front}"><rect x="522" y="60" width="62" height="58"/><rect x="455" y="100" width="58" height="80"/><rect x="230" y="30" width="118" height="100"/></clipPath></defs>`
    // sticker backing with its hard shadow, then letters
    + ['shadow', 'paper'].map((k) => { const c = k === 'paper' ? '#fff' : C.ink; return `<g ${k === 'shadow' ? 'transform="translate(-7 9)"' : ''}><g transform="${top}">${strokes(shani, 56, c)}</g><g transform="${low}">${strokes(dough, 58, c, 34)}</g>${line(bean, c, 40)}${`<polygon points="${burstPoints(158, 124, 14, 92, 72)}" fill="${c}" stroke="${c}" stroke-width="8" stroke-linejoin="round"/>`}</g>`; }).join('')
    + pod(bean, 17) + `<g transform="${top}">${strokes(shani, 38, C.ink)}${strokes(shani, 27, '#c01f5b')}${strokes(shani, 21, C.pink, 0, 'transform="translate(-1.5 -2.5)"')}${strokes(shani, 5, '#ffb3cd', 0, 'transform="translate(-6 -7)"')}</g>` + `<g clip-path="url(#${front})">${pod(bean, 17)}</g>`
    + `<g transform="${low}">${strokes(dough, 41, C.ink, 21)}${strokes(dough, 31, C.crust, 12)}${strokes(dough, 24, C.dough, 7, 'transform="translate(-2 -3)"')}${strokes(dough, 5, '#fffaf0', 0, 'transform="translate(-6 -8)"')}`
    + `<g transform="translate(${dough[4].x} 0)"><g class="logo-eyes">${oval(32, 84, 8.5, 9.5, '#fff', 3.5) + oval(53, 84, 8.5, 9.5, '#fff', 3.5) + oval(34, 81, 4, 5, C.ink, 0) + oval(55, 81, 4, 5, C.ink, 0)}</g></g>` + `${wheat(dough[0].x + 62, 4, 24, 0.62)}${wheat(dough[5].x + 3, 10, -34, 0.6)}</g>`
    + `<g class="throb">${burst(158, 124, 84, 66, C.corn)}<text x="158" y="152" text-anchor="middle" font-family="Karantina" font-weight="700" font-size="92" fill="${C.ink}" transform="rotate(-9 158 124)">${versus}</text></g>`, 'logo', `role="img" aria-label="${S.title}"`);
}

// ---------------------------------------------------------------- UI
const UPRIGHT_LIFT = 46; // px between a speech bubble and the head under it
const SCREEN_GUARD_MS = 420; // a whip press as the screen opens must not press a button
const LTR = (v) => `<bdi dir="ltr" class="num">${v}</bdi>`; // figures are in Rubik: Karantina's 8 and 0 look alike
const num = (n) => LTR(Math.floor(n ?? 0).toLocaleString('en-US'));
const el = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const restart = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };

export function createUI(root, S) {
  root.classList.add('ui'); root.dir = 'rtl'; root.lang = 'he'; root.replaceChildren();
  const isTouch = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
  root.classList.toggle('touch', isTouch);
  const handlers = {}; const emit = (event, value) => (handlers[event] ?? []).forEach((fn) => fn(value));
  let muted = false, quality = 'high', current = 'none', openedAt = 0, introStep = 0;
  const beanBar = (cls) => svg(300, 26, `<path class="bean-back" d="M10,13 Q80,5 150,13 T290,13" pathLength="100"/><path class="bean-ink" d="M10,13 Q80,5 150,13 T290,13" pathLength="100"/><path class="bean-fill" d="M10,13 Q80,5 150,13 T290,13" pathLength="100"/><path class="bean-bumps" d="M10,13 Q80,5 150,13 T290,13"/>`, 'bean-bar ' + cls, 'aria-hidden="true" preserveAspectRatio="none"');
  // SVG x runs left to right, so the bar is mirrored in CSS to grow from the right.

  // --- HUD
  const hud = el('hud', `<div class="hud-stats"><div class="hud-top"><div class="hud-score"></div><div class="hud-double">${LTR('×2')}</div></div><div class="hud-lives" role="img"></div><div class="hud-row"><div class="hud-corn">${icon('corn')}<b></b></div><div class="hud-combo"><b></b></div></div></div>
    <div class="hud-tools"><button class="tool" data-do="pause" aria-label="${S.paused}">${icon('pause')}</button><button class="tool mute" data-do="mute"></button><div class="hud-power"></div></div>
    <div class="hud-progress">${beanBar('')}<i class="runner">${svg(150, 190, at(75, 116, shaniHead('brave')))}</i></div><div class="boss-bar"><div class="boss-face"></div><div class="boss-body"><b></b><div class="boss-track"><i class="lag"></i><i class="hp"></i></div></div></div>`);
  const $ = (sel, from = hud) => from.querySelector(sel);
  const chat = el('chat'), hint = el('hint'), speech = el('speech', '<div class="speech-in"><p></p><i></i></div>'), card = el('card-layer'), pops = el('pops'), screenEl = el('screen');
  const popPool = Array.from({ length: 14 }, () => { const p = el('pop', '<b></b>'); pops.append(p); p.addEventListener('animationend', (e) => { if (e.animationName === 'pop-life') p.className = 'pop'; }); return p; }); let popNext = 0;
  chat.setAttribute('role', 'log'); hint.setAttribute('role', 'status');
  root.append(card, hud, pops, speech, chat, hint, screenEl);
  // Life ends by animation, not by timer, so a paused game also holds these.
  const endWith = (node, name) => node.addEventListener('animationend', (e) => { if (e.target === node && e.animationName === name) node.classList.remove('on'); });
  endWith(chat, 'chat-life'); endWith(hint, 'hint-life'); endWith(speech, 'speech-life');
  card.addEventListener('animationend', (e) => { if (e.animationName === 'card-life' || e.animationName === 'foe-bye') card.replaceChildren(); });

  // --- building blocks
  const button = (action, label, kind = '', extra = '') => `<button class="btn ${kind}" data-do="${action}" ${extra}><span>${label}</span></button>`;
  const settings = () => `<div class="settings"><button class="tool mute" data-do="mute"></button><button class="chip" data-do="quality"></button></div>`;
  const controls = () => `<dl class="controls">${(isTouch ? S.controlsTouch : S.controls).map(([key, what]) => `<div><dt>${isTouch ? `<kbd class="word">${key}</kbd>` : `<bdi dir="ltr">${key.split(' ').map((k) => `<kbd>${k}</kbd>`).join('')}</bdi>`}</dt><dd>${what}</dd></div>`).join('')}</dl>`;
  const wardrobe = ({ current: worn, unlocked = [] }) => `<div class="wardrobe" role="group" aria-label="${S.outfitTitle}"><b class="wardrobe-title">${S.outfitTitle}</b><div class="rail">${Object.keys(S.outfits).map((id) => { const open = id === 'beans' || unlocked.includes(id);
    return `<button class="outfit" data-do="outfit" data-id="${id}" ${open ? `aria-pressed="${id === worn}"` : 'aria-disabled="true"'} aria-label="${S.outfits[id]}${open ? '' : ', ' + S.outfitLocked[id]}">${outfitArt(id)}${open ? `<i class="worn">${icon('stamp')}</i>` : icon('lock')}<span>${open ? S.outfits[id] : S.outfitLocked[id]}</span></button>`; }).join('')}</div></div>`;
  const receipt = (d) => `<div class="receipt-wrap"><section class="receipt"><h3>${S.title}</h3><dl>${[[S.corn, d.corn], [S.splats, d.splats], [S.bestCombo, d.combo], [S.best, d.best]].map(([k, v]) => `<div><dt>${k}</dt><i></i><dd>${num(v)}</dd></div>`).join('')}</dl><div class="total"><span>${S.score}${d.isBest ? `<em>${S.best}!</em>` : ''}</span><b>${num(d.score)}</b></div><div class="barcode"></div></section></div>`;
  const endFace = (mood) => svg(200, 200, burst(100, 104, 98, 82, C.bean, 18, 6) + at(100, 118, shaniHead(mood), 0.93));
  const phoneLine = (text) => `<p class="phone-line" dir="auto">${text}</p>`;
  const SCREENS = {
    loading: () => `<div class="loading"><div class="loading-label"><b>${S.loading}</b>${beanBar('big')}</div></div>`,
    title: (d) => `<div class="stage title"><header>${logo(S)}<p class="tagline">${S.tagline}</p></header><nav class="menu">${button('play', S.play, 'primary')}
      <div class="menu-row">${d.canContinue ? button('continue', S.cont, 'yellow small') : ''}${d.endless ? button('endless', S.endless, 'green small') : `<div class="locked">${icon('lock')}<div><b>${S.endless}</b><small>${S.endlessLocked}</small></div></div>`}</div>
      <div class="menu-foot">${d.outfits ? wardrobe(d.outfits) : ''}${settings()}${d.best ? `<div class="best"><span>${S.best}</span><b>${num(d.best)}</b></div>` : ''}</div></nav></div>${isTouch ? '' : controls()}`,
    intro: () => `<div class="intro"><div class="panels" data-do="advance">${S.intro.map((p, i) => `<figure class="panel" style="--i:${i}"><div class="frame">${PANELS[p.art](S)}</div><figcaption>${p.text}</figcaption></figure>`).join('')}</div><nav class="intro-nav">${button('skip', S.skip, 'plain small')}${button('advance', S.next, 'primary')}</nav></div>`,
    pause: () => `<div class="scrim"></div><div class="stage center"><div class="pause-card"><div class="pause-art">${icon('rice')}</div><h2>${S.paused}</h2><nav class="menu">${button('resume', S.resume, 'primary')}<div class="menu-row">${button('again', S.again, 'yellow small')}${button('home', S.home, 'plain small')}</div></nav>${settings()}${controls()}</div></div>`,
    over: (d) => `<div class="scrim side"></div><div class="stage end over"><header><div class="end-face">${endFace('dazed')}</div><div><h2>${d.title ?? S.gameOver[0].t}</h2><p>${d.sub ?? S.gameOver[0].s}</p></div></header>${receipt(d)}<nav class="menu">${button(d.canContinue ? 'continue' : 'again', d.canContinue ? S.cont : S.again, 'primary')}<div class="menu-row">${d.canContinue ? button('again', S.again, 'yellow small') : ''}${button('home', S.home, 'plain small')}</div></nav>${d.tip ? `<p class="tip">${d.tip}</p>` : ''}</div>`,
    phone: (d) => { const lines = d.threads.flat(); return `<div class="scrim"></div><div class="stage phone-stage" data-do="fill"><header><h2>${S.phone.title}<em>${num(lines.length + d.last.length)}</em></h2><div class="phone-reader">${endFace(d.lost ? 'dazed' : 'smug')}</div></header>
      <section class="phone"><div class="phone-head"><i class="phone-face">${bossFace('ex', d.lost ? 'flirt' : 'cry')}${svg(100, 100, line('M22,78 L78,22', C.ink, 24) + line('M22,78 L78,22', C.pink, 14), 'phone-ban')}</i><div><b>${S.chatName}</b><small>${S.phone.typing}</small></div></div>
        <div class="phone-scroll"><div class="phone-list">${d.threads.filter((t) => t.length).map((t) => `<div class="phone-thread">${t.map((m) => phoneLine(m)).join('')}</div>`).join('')}<div class="phone-thread new"></div></div></div>
        <i class="glass">${svg(120, 150, crumbs([[20, 126, 9], [44, 138, 6], [14, 98, 5], [66, 130, 4], [34, 112, 4], [88, 141, 7]]))}</i><i class="glass top">${svg(90, 60, crumbs([[18, 20, 6], [40, 34, 4], [62, 16, 5]]))}</i></section>
      <nav class="menu">${button('block', S.phone.block, 'primary')}</nav></div>`; },
    win: (d) => `<div class="scrim side"></div><div class="stage end win"><header><div class="end-face">${endFace('laugh')}</div><div><h2>${d.title ?? S.win.t}</h2><p>${d.sub ?? S.win.s}</p></div></header>${receipt(d)}
      <section class="his-phone"><div class="his-head"><i>${svg(170, 200, at(85, 118, shaniHead('smug')))}</i><b>${S.title.split(' ')[0]}</b></div><i class="his-face">${svg(230, 260, shape('M22,262 C28,214 70,200 92,196 H138 C160,200 202,214 208,262Z', EMERALD, 7) + shape('M92,196 H138 L115,250Z', C.dough, 5) + line('M92,198 L115,248 L138,198', SATIN, 7) + at(115, 126, exHead('cry'), 0.86), 'face')}</i>${S.win.last.slice(0, -1).map((m) => `<p class="sent">${m}<s>✓</s></p>`).join('')}<small>${S.win.last.at(-1)}</small></section>
      <p class="tip">${S.win.end}</p><nav class="menu">${button('endless', S.endless, 'primary')}<div class="menu-row">${button('again', S.again, 'yellow small')}${button('home', S.home, 'plain small')}</div></nav></div>`,
  };
  function paintSettings() {
    root.querySelectorAll('.mute').forEach((b) => { b.innerHTML = icon(muted ? 'mute' : 'sound'); b.setAttribute('aria-label', S.sound); b.setAttribute('aria-pressed', String(!muted)); });
    root.querySelectorAll('.chip').forEach((b) => { b.innerHTML = `<span>${S.quality}</span><b>${quality === 'high' ? S.qHigh : S.qLow}</b>`; });
  }
  function paintIntro() { screenEl.querySelectorAll('.panel').forEach((p, i) => { p.classList.toggle('shown', i <= introStep); p.classList.toggle('now', i === introStep); }); }
  function wear(b) {
    if (b.ariaDisabled === 'true') { restart(b, 'no'); return; } if (b.ariaPressed === 'true') return;
    screenEl.querySelectorAll('.outfit[aria-pressed]').forEach((o) => o.setAttribute('aria-pressed', String(o === b))); restart(b, 'yes'); emit('outfit', b.dataset.id);
  }
  // --- the phone: messages are typed one by one; the end of each CSS animation starts the next step
  let phone = null;
  const phoneNew = () => $('.phone-thread.new', screenEl);
  function typeNext() {
    if (!phone.queue.length) { phone.step = 'read'; openedAt = performance.now(); $('.phone', screenEl).classList.remove('typing-now'); return; }
    phoneNew().insertAdjacentHTML('beforeend', `<div class="phone-line phone-dots" style="--dur:${(0.6 + phone.queue[0].length * 0.022).toFixed(2)}s"><i></i><i></i><i></i></div>`);
  }
  function phoneStep(name) {
    if (name === 'phone-typing') { $('.phone-dots', screenEl).remove(); phoneNew().insertAdjacentHTML('beforeend', phoneLine(phone.queue.shift())); phoneNew().lastChild.classList.add(phone.queue.length ? 'fresh' : 'fresh-last'); if (!phone.queue.length) typeNext(); }
    else if (name === 'phone-gap') typeNext();
    else if (name === 'phone-bye' && phone.step === 'blocked') { phone.step = 'gone'; emit('phoneDone'); }
  }
  /** One press does one thing: fill in what is still typing, then block, then leave. */
  function phonePress(onButton) {
    if (phone.step === 'typing') { $('.phone-dots', screenEl)?.remove(); phoneNew().insertAdjacentHTML('beforeend', phone.queue.splice(0).map(phoneLine).join('')); $('.phone-scroll', screenEl).scrollTop = 0; typeNext(); }
    else if (phone.step === 'read' && onButton) { phone.step = 'blocked'; openedAt = performance.now(); $('.phone-stage', screenEl).classList.add('blocked'); $('.btn span', screenEl).textContent = S.phone.blocked; }
    else if (phone.step === 'blocked') phoneStep('phone-bye');
  }
  screenEl.addEventListener('animationend', (e) => { if (current === 'phone' && phone) phoneStep(e.animationName); });

  function act(action, b) {
    if (action === 'fill' || action === 'block') { phonePress(action === 'block'); return; }
    if (action === 'outfit') { wear(b); return; }
    if (action === 'mute') { muted = !muted; paintSettings(); emit('mute', muted); return; }
    if (action === 'quality') { quality = quality === 'high' ? 'low' : 'high'; paintSettings(); emit('quality', quality); return; }
    if (action === 'advance') { if (introStep < S.intro.length - 1) { introStep++; paintIntro(); } else emit('next'); return; }
    emit(action);
  }
  const tooSoon = () => ['over', 'win', 'phone'].includes(current) && performance.now() - openedAt < SCREEN_GUARD_MS;
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (!b || (screenEl.contains(b) && tooSoon())) return; if (hud.contains(b)) b.blur(); act(b.dataset.do, b); });
  addEventListener('pointerdown', () => root.classList.remove('keys'), true);
  addEventListener('keydown', (e) => {
    root.classList.add('keys');
    if (current === 'none' || current === 'loading' || e.ctrlKey || e.metaKey || e.altKey) return;
    const list = [...screenEl.querySelectorAll('button')].filter((b) => b.offsetParent); if (!list.length) return;
    if (current === 'phone' && (e.code === 'ArrowUp' || e.code === 'ArrowDown')) { $('.phone-scroll', screenEl).scrollBy(0, e.code === 'ArrowUp' ? -90 : 90); e.preventDefault(); e.stopPropagation(); return; }
    const here = list.indexOf(document.activeElement); const step = { ArrowDown: 1, ArrowLeft: 1, ArrowUp: -1, ArrowRight: -1 }[e.code]; // RTL: left is forward
    if (step) { list[here < 0 ? 0 : (here + step + list.length) % list.length].focus(); } else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { if (!e.repeat && !tooSoon()) (list[here] ?? screenEl.querySelector('.primary') ?? list[0]).click(); } else return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  addEventListener('keyup', (e) => { if (e.code === 'Space' && screenEl.contains(document.activeElement)) e.preventDefault(); }, true); // no second native click

  // --- HUD state, written to the DOM only on change
  const last = {}; const changed = (key, value) => last[key] !== value && ((last[key] = value), true);
  let speechSize = [0, 0], speechAt = [0.5, 0.5];
  /** Wide window: the bubble stands to the right of the point, tail to the left. Upright: above the point, tail down. */
  function placeSpeech() {
    const W = root.clientWidth, H = root.clientHeight, [w, h] = speechSize, m = 10, px = speechAt[0] * W, py = speechAt[1] * H, side = W > H; speech.classList.toggle('side', side);
    const left = side ? clamp(px + 20, m, W - w - m) : clamp(px - w / 2, m, W - w - m), top = side ? clamp(py - h / 2, H * 0.12, H - h - m) : clamp(py - h - UPRIGHT_LIFT, m, H - h - m);
    speech.style.transform = `translate3d(${left}px, ${top}px, 0)`; speech.style.setProperty('--tail', `${clamp(px - left, 26, w - 26)}px`);
  }
  const bossId = (d) => d.id ?? Object.keys(S.bosses).find((k) => S.bosses[k].name === d.name) ?? 'ex';

  const ui = {
    isTouch,
    on(event, fn) { (handlers[event] ??= []).push(fn); return ui; },
    setMuted(v) { muted = !!v; paintSettings(); },
    setQuality(v) { quality = v === 'low' ? 'low' : 'high'; paintSettings(); },
    screen(name, data = {}) {
      if (name === 'loading' && current === 'loading') { screenEl.style.setProperty('--p', clamp(data.p ?? 0, 0, 1) * 100); return; }
      current = name; openedAt = performance.now(); introStep = 0; screenEl.className = 'screen is-' + name; root.dataset.screen = name;
      screenEl.style.setProperty('--p', clamp(data.p ?? 0, 0, 1) * 100);
      if (screenEl.contains(document.activeElement)) document.activeElement.blur();
      if (name === 'phone') data = { threads: data.threads ?? [], last: data.last ?? [], lost: !!data.lost };
      screenEl.innerHTML = SCREENS[name]?.(data) ?? ''; if (name === 'phone') { phone = { step: 'typing', queue: [...data.last] }; $('.phone', screenEl).classList.add('typing-now'); typeNext(); } paintSettings(); if (name === 'intro') paintIntro();
      root.classList.toggle('held', name === 'pause');
      if (!['none', 'pause'].includes(name)) { [chat, speech, hint].forEach((n) => n.classList.remove('on')); card.replaceChildren(); popPool.forEach((p) => (p.className = 'pop')); }
      screenEl.querySelector('.primary')?.focus({ preventScroll: true });
    },
    showHud(on) { hud.classList.toggle('on', !!on); },
    hud(h) {
      if (changed('score', Math.floor(h.score))) $('.hud-score').innerHTML = num(h.score);
      if (changed('lives', h.lives + '/' + h.maxLives)) { const box = $('.hud-lives'), before = last.livesN; box.innerHTML = Array.from({ length: h.maxLives }, (_, i) => icon(i < h.lives ? 'rice' : 'bitten', before > h.lives && i === h.lives ? 'lost' : before < h.lives && i === h.lives - 1 ? 'gained' : '')).join(''); box.setAttribute('aria-label', `${h.lives}/${h.maxLives}`); box.classList.toggle('low', h.lives === 1); last.livesN = h.lives; }
      if (changed('corn', h.corn)) { $('.hud-corn b').innerHTML = num(h.corn); restart($('.hud-corn'), 'bump'); }
      if (changed('combo', h.combo)) { const box = $('.hud-combo'), on = h.combo >= 2; box.classList.toggle('on', on); if (on) { $('b', box).innerHTML = LTR('×' + h.combo); box.dataset.heat = h.combo >= 35 ? 3 : h.combo >= 20 ? 2 : h.combo >= 10 ? 1 : 0; restart(box, 'bump'); } }
      const p = Math.round(clamp(h.progress ?? 0, 0, 1) * 200) / 2; if (changed('progress', p)) $('.hud-progress').style.setProperty('--p', p);
      const kind = h.power?.kind ?? null, box = $('.hud-power');
      if (changed('power', kind)) { box.classList.toggle('on', !!kind); hud.classList.toggle('rush', kind === 'taami'); if (kind) box.innerHTML = icon(kind); }
      if (kind) { const left = Math.round(clamp(h.power.left, 0, 1) * 100); if (changed('left', left)) { box.style.setProperty('--left', left + '%'); box.classList.toggle('ending', left < 25); } }
    },
    bossBar(d) {
      const bar = $('.boss-bar'); if (changed('bossOn', !!d)) { root.classList.toggle('has-boss', !!d); bar.classList.toggle('on', !!d); } if (!d) { last.bossFace = last.hp = null; return; }
      const id = bossId(d), hp = clamp(d.hp, 0, 1), hurt = last.hp != null && hp < last.hp;
      if (changed('bossName', d.name)) $('.boss-body b').textContent = d.name;
      if (changed('bossFace', id + (hp < 0.4))) $('.boss-face').innerHTML = bossFace(id, hp < 0.4 ? 'hurt' : id === 'ex' ? 'flirt' : 'angry');
      if (changed('hp', hp)) { bar.style.setProperty('--hp', hp); if (hurt) restart(bar, 'hurt'); }
    },
    worldCard(i) { const w = S.worlds[i]; if (w) card.innerHTML = `<div class="world-card w${i}"><div class="tag"><div class="world-art">${WORLD_ART[i]()}</div><div class="world-text"><h2>${w.name}</h2><p>${w.sub}</p></div></div></div>`; },
    bossCard(id) { const b = S.bosses[id]; if (b) card.innerHTML = `<div class="boss-card b-${id}"><div class="half hers">${shaniBust('brave')}</div><div class="half his">${bossBust[id]()}</div><div class="slash"></div><div class="versus">${svg(160, 160, burst(80, 80, 76, 56, C.corn))}<b>${S.title.split(' ')[1]}</b></div><div class="boss-name"><h2>${b.name}</h2><p>${b.sub}</p></div></div>`; },
    outfitNew(id) { if (OUTFIT_ART[id]) card.innerHTML = `<div class="outfit-card"><div class="outfit-show">${svg(300, 300, `<g class="spin">${burst(150, 150, 148, 108, C.corn, 16, 7)}</g>`)}${outfitArt(id)}</div><h2>${S.outfitNew}</h2><p>${S.outfits[id]}</p></div>`; },
    /** x, y is the point (0..1). Style 'joke': a long line on a sticker that sits above the point. */
    pop(text, x, y, style = 'score') {
      if (style === 'joke') popPool.forEach((p) => { if (p.classList.contains('joke')) p.className = 'pop'; }); // one joke at a time
      const p = popPool[popNext++ % popPool.length], b = p.firstChild; b.textContent = text; b.dir = /[֐-׿]/.test(text) ? 'rtl' : 'ltr'; p.className = 'pop'; // measured, so a long line stays on screen
      const W = root.clientWidth, half = Math.min(b.offsetWidth * (style === 'combo' ? 1.5 : 1.1), W - 16) / 2;
      if (style === 'joke') { p.classList.add('joke'); const H = root.clientHeight, w = p.offsetWidth / 2 + 16, h = p.offsetHeight; p.style.left = clamp(x * W, w, W - w) + 'px'; p.style.top = clamp(y * H - h - 14, H * 0.17, H - h - 16) + 'px'; p.classList.add('on'); return; }
      p.style.left = clamp(x * W, half + 8, W - half - 8) + 'px'; p.style.top = clamp(y, 0.12, 0.9) * 100 + '%'; p.classList.add('on', style);
    },
    chat(lines) {
      if (!lines?.length) { chat.classList.remove('on'); return; }
      chat.innerHTML = `<div class="chat-head"><i>${bossFace('ex', 'flirt')}</i><b>${S.chatName}</b></div>${lines.map((m, i) => `<div class="bubble" style="--i:${i}"><p>${m}</p><span class="typing"><i></i><i></i><i></i></span></div>`).join('')}`;
      chat.style.setProperty('--n', lines.length); restart(chat, 'on');
    },
    speech(text, x = speechAt[0], y = speechAt[1]) {
      if (!text) { speech.classList.remove('on'); return; }
      $('p', speech).textContent = text; speechAt = [x, y]; restart(speech, 'on'); speechSize = [speech.offsetWidth, speech.offsetHeight]; placeSpeech();
    },
    speechMove(x, y) { if (!speech.classList.contains('on')) return; speechAt = [x, y]; placeSpeech(); },
    /** Entrance of a foe, from S.foes. Stays until foeCard(null). */
    foeCard(kind) {
      const old = $('.foe-card', card), text = S.foes[kind]; if (!text) { old?.classList.add('bye'); return; }
      card.innerHTML = `<div class="foe-card"><i class="foe-lines"></i><div class="foe-slab"><h2>${text[0]}</h2><p class="foe-joke">${text[1]}</p><p class="foe-tip">${text[2]}</p></div></div>`;
    },
    hint(text) { if (!text) { hint.classList.remove('on'); return; } hint.innerHTML = `<p></p>`; hint.firstChild.textContent = text; restart(hint, 'on'); },
  };
  paintSettings(); return ui;
}
