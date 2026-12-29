// All DOM and SVG UI. Load ui.css in the page. Copy comes from S (shared/strings.js), read at the moment of use.
import { C, shape, line, limb, oval, at, svg, pod, burst, rays, halftone, wheat, crumbs, clamp, txt, label, put, heroHead, createHero, outfitArt, logo } from './ui-art.js';
import { OPTIONS, COLORS, RANGES, OUTFITS, DEFAULT, cleanLook, cleanName, cleanPlayer } from './shared/player.js';

const EMERALD = '#0f8a5f', SATIN = '#35c794', TROUSERS = '#eef2ff';
const rose = (x, y, rot = 0, scale = 1) => at(x, y, limb('M0,0 Q4,30 -2,64', C.beanDark, 4) + shape('M0,34 q20,-14 28,2 q-14,10 -28,-2Z', C.bean, 4) + oval(0, -8, 21, 19, C.sauce, 5) + line('M-10,-8 q2,-12 12,-10 q10,4 6,12 q-6,8 -12,2 q-2,-6 4,-6', C.ink, 3.5), scale, rot);

// ---------------------------------------------------------------- characters (heads are centred on 0,0; about 120 units wide)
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
const heroTorso = (h) => (h.man ? h.torso('M0,334 C4,256 56,234 108,226 H194 C246,234 298,256 302,334Z', 7, 150, 236, 2.2) + shape('M106,186 H196 V230 Q150,266 106,230Z', h.skin, 6) : h.torso('M20,330 C24,262 74,238 118,232 H186 C232,238 280,262 284,330Z', 7, 150, 236, 2.2) + shape('M116,190 H184 V232 Q150,268 116,232Z', h.skin, 6)) + h.collar(150, 240, 2);
const portrait = (h, mood) => `<svg viewBox="-10 -44 320 340" aria-hidden="true">${at(150, 118, h.back(), 1.24)}${heroTorso(h)}${at(150, 118, h.head(mood, false), 1.24)}</svg>`;
const heroBust = (h, mood) => svg(300, 320, at(150, 118, h.back(), 1.24) + heroTorso(h)
  + ['M236,330 C232,240 262,150 236,60 C228,24 200,16 190,30', 'M248,330 C250,240 286,160 280,70 C276,30 252,8 236,18', 'M226,330 C214,250 238,170 214,96 C206,70 188,70 184,84'].map((d) => pod(d, 13)).join('') + limb('M52,316 Q120,318 222,298', h.skin, 30) + oval(234, 294, 26, 23, h.skin, 6) + line('M222,284 q16,-4 30,2 M222,296 q16,-3 31,2', C.ink, 4) + at(150, 118, h.head(mood, false), 1.24), 'bust');
const bossBust = { challah: () => svg(300, 320, [[36, 292, 58, 60], [264, 292, 58, 120], [90, 262, 50, 20], [212, 262, 50, 160], [150, 292, 60, 0], [110, 318, 50, 40], [196, 318, 50, 140]].map((b) => braidLump(...b)).join('') + at(150, 144, challahHead(), 1.42), 'bust'),
  spagthulhu: () => svg(300, 320, at(150, 160, spagHead(), 1.28) + shape('M30,264 H270 L256,340 H44Z', '#c9d3e6', 7) + shape('M16,246 H284 V272 H16Z', '#eef3ff', 7) + line('M64,290 L70,322', '#fff', 9), 'bust'),
  ex: () => svg(300, 320, shape('M6,340 C14,258 70,240 112,228 H190 C238,240 288,258 294,340Z', EMERALD, 7) + line('M44,272 Q34,296 34,320 M258,268 Q270,292 270,318', SATIN, 7) + shape('M108,206 H194 L172,340 H128Z', C.dough, 6) + shape('M108,214 L70,250 L116,300Z', SATIN, 6) + shape('M194,214 L232,250 L184,300Z', SATIN, 6) + line('M112,242 Q150,300 190,242', C.ink, 11) + line('M112,242 Q150,300 190,242', C.gold, 6) + shape('M150,296 C134,282 138,268 150,277 C162,268 166,282 150,296Z', C.gold, 4) + at(150, 124, exHead('flirt'), 1.25) + rose(232, 222, 26, 1.25), 'bust') };

// ---------------------------------------------------------------- comic panels: 400 wide, y -60 to 500; keep what matters in x 40..360, y 20..420
const panel = (body) => `<svg class="panel-art" viewBox="0 -60 400 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`;
const PANELS = {
  breakup: (S, h) => panel(`<rect x="-60" y="-120" width="520" height="720" fill="#ff7a9c"/>` + rays(130, 170, 14, '#ff94ae') + halftone(C.pink, 0.4)
    + `<path d="M-20,356 Q200,322 420,362 V600 H-20Z" fill="${C.navy}" stroke="${C.ink}" stroke-width="6"/>` + `<ellipse cx="308" cy="400" rx="104" ry="22" fill="${C.dough}" stroke="${C.ink}" stroke-width="5"/>`
    // her, leaving
    + '<g transform="translate(2 0)">' + at(118, 111, h.back(), 0.8, -4) + h.leg([130, 284], [156, 334], [188, 364], 1, 34) + h.leg([108, 284], [92, 342], [84, 398], -1)
    + limb('M148,206 Q172,236 156,270', h.skin, 18) + h.sleeve('M144,208 Q156,216 161,228', 25) + h.skirt('M86,272 L62,346 Q124,362 188,342 L154,272Z') + h.torso(h.man ? 'M71,197 C90,181 148,181 167,197 C173,228 164,256 160,286 Q118,296 80,286 C76,254 65,228 71,197Z' : 'M80,196 C92,182 144,182 158,196 C164,226 156,252 156,284 Q118,296 84,284 C84,250 74,226 80,196Z', 6, 119, 188, 0.95) + shape(h.man ? 'M99,174 H139 V192 Q118,206 99,192Z' : 'M104,176 H134 V192 Q118,204 104,192Z', h.skin, 5) + h.collar(119, 190, 0.75)
    + limb('M86,206 Q44,202 40,154', h.skin, 18) + h.sleeve('M92,208 Q74,208 60,199', 25) + oval(38, 138, 15, 16, h.skin, 5) + limb('M28,130 L20,112 M38,126 L38,104 M48,130 L56,112', h.skin, 6)
    + at(118, 111, h.head('smug', false), 0.8, -4) + '</g>'
    // him, on his knees
    + '<g transform="translate(-14 0)">' + limb('M322,346 Q360,392 284,398', TROUSERS, 34) + line('M340,364 Q346,394 286,404', C.gold, 5) + shape('M262,372 C254,300 280,274 312,274 C348,274 366,304 360,372 Q312,390 262,372Z', EMERALD, 6) + line('M352,316 Q356,340 350,362', SATIN, 6) + shape('M292,276 H334 L314,342Z', C.dough, 5) + line('M292,278 L313,340 L334,278', SATIN, 5) + line('M294,286 Q314,316 332,286', C.gold, 5)
    + at(312, 212, exHead('cry'), 0.8, -8) + limb('M276,312 Q244,322 222,290', C.dough, 20) + limb('M284,306 Q272,316 258,314', EMERALD, 25) + rose(212, 250, -14, 1.05) + oval(220, 290, 14, 13, C.dough, 5) + line('M228,302 q-2,30 4,44', C.dough, 7) + line('M240,310 q2,18 0,26', C.dough, 5) + '</g>' + crumbs([[250, 420, 7], [180, 414, 5], [380, 330, 7]])),
  phone: (S, h) => { const msgs = [S.chats[0][0], S.chats[0][1], S.chats[2][0], S.chats[5][0]];
    return panel(`<rect x="-60" y="-120" width="520" height="720" fill="${C.corn}"/>` + rays(200, 220, 16, '#ffe773') + halftone('#ff9f1c', 0.35) + h.sleeve('M430,470 Q360,420 300,372', 84) + limb('M330,392 Q318,340 292,318', h.skin, 60)
      + at(196, 226, shape('M-92,-164 Q-92,-184 -72,-184 H72 Q92,-184 92,-164 V164 Q92,184 72,184 H-72 Q-92,184 -92,164Z', C.ink, 10) + `<rect x="-80" y="-168" width="160" height="336" rx="12" fill="#f3e2c8"/><path d="M-80,-120 V-156 Q-80,-168 -68,-168 H68 Q80,-168 80,-156 V-120Z" fill="#1f6b57"/>`
        + at(58, -143, `<circle r="18" fill="${C.pink}"/>` + exHead('flirt'), 0.24) + `<text x="-14" y="-137" text-anchor="middle" font-family="Rubik" font-weight="700" font-size="15" fill="#fff">${txt(S.chatName.split(' (')[0])}</text>`
        + msgs.map((m, i) => { const w = 34 + m.length * 9, y = -106 + i * 50; return `<rect x="${70 - w}" y="${y}" width="${w}" height="38" rx="12" fill="#fff" stroke="${C.ink}" stroke-width="3"/><text x="${70 - w / 2}" y="${y + 25}" text-anchor="middle" font-family="Rubik" font-weight="700" font-size="17" fill="${C.ink}">${txt(m)}</text>`; }).join('')
        + at(38, 118, `<rect x="-32" y="-18" width="64" height="36" rx="14" fill="#fff" stroke="${C.ink}" stroke-width="3"/><g class="dots"><circle cx="-15" r="5"/><circle r="5"/><circle cx="15" r="5"/></g>`) + crumbs([[-50, -20, 7], [-60, 70, 9], [-20, 146, 7], [-66, 130, 6]]), 1, -7, 'buzz')
      + limb('M112,318 Q92,316 88,308 M112,350 Q92,350 86,342 M116,380 Q98,382 92,374', h.skin, 20) + at(86, 38, burst(0, 0, 66, 48, C.pink) + '<text y="22" text-anchor="middle" font-family="Rubik" font-weight="900" font-size="58" fill="#fff">47</text>', 1, -10, 'throb') + crumbs([[340, 90, 11], [36, 200, 8], [330, 230, 10], [84, 404, 9], [300, 10, 8]])); },
  beans: (S, h) => { const fan = ['M262,150 C250,70 200,30 130,34 C70,40 40,90 48,140', 'M264,150 C262,60 220,-10 130,-90', 'M268,150 C276,70 262,10 230,-100', 'M272,150 C296,80 312,30 306,-100', 'M276,152 C318,90 360,70 384,110 C396,140 384,176 372,190', 'M270,150 C300,60 350,0 440,-20', 'M258,152 C230,90 170,80 128,100 C104,114 104,146 112,160'];
    return panel(`<rect x="-60" y="-120" width="520" height="720" fill="#3a1d78"/>` + rays(200, 210, 18, '#5a2fb0') + `<circle cx="200" cy="216" r="150" fill="${C.corn}"/><circle cx="200" cy="216" r="122" fill="#fff3b0"/>` + halftone('#ff9f1c', 0.28)
      + `<path d="M-20,408 Q200,376 420,408 V600 H-20Z" fill="${C.beanDark}" stroke="${C.ink}" stroke-width="6"/>`
      + at(196, 153, h.back(), 0.82, 3) + h.leg([178, 326], [152, 376], [134, 420], -1) + h.leg([216, 326], [242, 376], [260, 420], 1)
      + fan.map((d) => pod(d, 13)).join('') + limb('M232,246 Q276,226 266,170', h.skin, 21) + h.sleeve('M228,250 Q246,244 256,232', 27) + oval(266, 160, 19, 18, h.skin, 5) + line('M254,154 q12,-4 24,1 M254,164 q12,-3 24,1', C.ink, 3.5) + ['M258,176 q-6,18 -14,26', 'M268,178 q0,18 4,28', 'M274,176 q8,12 16,20'].map((d) => pod(d, 10)).join('')
      + h.skirt('M160,318 L134,384 Q196,404 262,384 L234,318Z') + limb('M160,246 Q118,266 156,304', h.skin, 21) + h.sleeve('M164,250 Q148,254 139,264', 27) + h.torso(h.man ? 'M143,241 C162,223 230,223 249,241 C257,276 246,304 240,334 Q196,346 152,334 C146,304 135,276 143,241Z' : 'M152,240 C166,224 226,224 240,240 C248,274 236,300 236,332 Q196,346 158,332 C158,300 144,274 152,240Z', 6, 196, 232, 1.05) + line('M236,250 Q242,276 230,320', C.corn, 5) + shape(h.man ? 'M175,214 H217 V234 Q196,250 175,234Z' : 'M180,216 H212 V234 Q196,248 180,234Z', h.skin, 5) + h.collar(196, 236, 0.75)
      + at(196, 153, h.head('brave', false), 0.82, 3)); },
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
const EDIT_ICON = {
  gift: shape('M9,30 H55 V58 H9Z', C.pink, 4.5) + shape('M5,19 H59 V32 H5Z', '#ff7fa8', 4.5) + pod('M32,20 V57', 9) + pod('M32,19 C20,-2 4,8 14,17 C20,21 27,20 32,19 C44,-2 60,8 50,17 C44,21 37,20 32,19', 7),
  face: oval(32, 33, 24, 26, '#ffd9b0', 4.5) + oval(23, 29, 3, 4, C.ink, 0) + oval(41, 29, 3, 4, C.ink, 0) + line('M21,42 Q32,53 43,42', C.ink, 4),
  hair: at(32, 32, shape('M-26,-12 H26 V0 H-26Z', C.pink, 4) + line('M-22,2 V18 M-13,2 V18 M-4,2 V18 M5,2 V18 M14,2 V18 M22,2 V18', C.ink, 5), 1, -18),
  extras: line('M8,24 L4,20 M56,24 L60,20', C.ink, 5) + shape('M7,25 H28 Q29,46 17,46 Q6,46 7,25Z', '#8fe0ff', 5) + shape('M36,25 H57 Q58,46 47,46 Q35,46 36,25Z', '#8fe0ff', 5) + line('M28,29 Q32,25 36,29', C.ink, 5),
  clothes: line('M32,20 V15 Q32,8 38,9 Q44,13 37,17', C.ink, 4) + shape('M32,20 L58,42 Q60,49 53,49 H11 Q4,49 6,42Z', C.corn, 4.5) + line('M20,42 H44', C.ink, 3.5),
  photo: shape('M5,20 H18 L23,11 H41 L46,20 H59 V52 H5Z', '#fff', 4.5) + oval(32, 35, 12, 12, '#8fe0ff', 4.5) + oval(28, 31, 3, 3, '#fff', 0) + oval(52, 27, 2.5, 2.5, C.pink, 0),
  dice: at(32, 32, shape('M-22,-22 H22 V22 H-22Z', '#fff', 5) + [[-11, -11], [11, -11], [0, 0], [-11, 11], [11, 11]].map(([x, y]) => oval(x, y, 4.2, 4.2, C.pink, 0)).join(''), 1, 12),
  close: line('M17,17 L47,47 M47,17 L17,47', 'currentColor', 9),
};
Object.assign(ICON, EDIT_ICON);
const icon = (name, cls = '') => svg(64, 64, ICON[name] ?? ICON.stamp, 'icon ' + cls);
const WORLD_ART = [
  () => svg(180, 150, `<g class="jump-toast">${shape('M58,70 V34 Q50,14 74,14 H108 Q130,14 122,34 V70Z', C.dough, 6)}${oval(80, 40, 4, 6, C.ink, 0)}${oval(102, 40, 4, 6, C.ink, 0)}${line('M84,52 q7,7 14,0')}</g>` + shape('M22,72 Q22,58 38,58 H142 Q158,58 158,72 V126 H22Z', '#c9d3e6', 6) + line('M36,72 H100', '#fff', 7) + shape('M156,84 h14 v12 h-14Z', C.sauce) + line('M50,94 l22,8 M126,94 l-22,8', C.ink, 7) + line('M74,116 q14,-9 28,0') + line('M34,130 h14 M132,130 h14', C.ink, 10)),
  () => svg(180, 150, shape('M8,104 C2,52 44,12 92,14 C140,14 178,54 172,102 C168,126 142,122 140,104 C138,82 118,66 92,66 C64,66 44,82 42,106 C38,126 12,126 8,104Z', C.crust, 6) + line('M58,24 Q52,50 60,74 M92,14 V66 M126,24 Q132,50 122,74 M22,60 Q38,70 46,90 M160,62 Q144,70 136,90', C.crustDark, 6) + line('M36,46 Q58,26 82,24', '#ffd28a', 6) + oval(78, 44, 8, 9, '#fff', 3.5) + oval(107, 44, 8, 9, '#fff', 3.5) + oval(76, 46, 3.5, 4.5, C.ink, 0) + oval(105, 46, 3.5, 4.5, C.ink, 0) + line('M68,30 l16,5 M116,29 l-15,6', C.ink, 6)),
  () => svg(180, 150, shape('M22,104 H158 V142 H22Z', '#fff', 6) + shape('M46,66 H134 V104 H46Z', '#ffd5e4', 6) + shape('M66,34 H114 V66 H66Z', '#fff', 6) + line('M22,106 q11,18 23,0 t23,0 t23,0 t23,0 t23,0 t21,0', C.pink, 7) + line('M46,68 q11,14 22,0 t22,0 t22,0 t22,0', C.gold, 6) + oval(80, 18, 9, 10, C.dough) + oval(101, 18, 9, 10, C.dough) + shape('M72,12 h16 v-10 h-16Z', C.ink, 3) + shape('M94,10 q14,-14 18,20', '#fff', 3.5) + oval(77, 82, 5, 7, C.ink, 0) + oval(103, 82, 5, 7, C.ink, 0) + line('M82,94 q8,-7 16,0', C.ink, 4)),
];

// ---------------------------------------------------------------- UI
const UPRIGHT_LIFT = 46; // px between a speech bubble and the head under it
const SCREEN_GUARD_MS = 420; // a whip press as the screen opens must not press a button
const LTR = (v) => `<bdi dir="ltr" class="num">${v}</bdi>`; // figures are in Rubik: Karantina's 8 and 0 look alike
const num = (n) => LTR(Math.floor(n ?? 0).toLocaleString('en-US'));
const el = (cls, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; return put(e, html); };
const restart = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };

export function createUI(root, S) {
  root.classList.add('ui'); root.dir = 'rtl'; root.lang = 'he'; root.replaceChildren();
  const isTouch = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches);
  root.classList.toggle('touch', isTouch);
  const handlers = {}; const emit = (event, value) => (handlers[event] ?? []).forEach((fn) => fn(value));
  let muted = false, quality = 'high', current = 'none', openedAt = 0, introStep = 0, shown = {}, named = false, player = cleanPlayer(DEFAULT), hero = createHero(player);
  const pageTitle = document.title; // without a player's name
  const theLogo = (name = named ? player.name : '') => logo(name ? S : { ...S, title: pageTitle }, name);
  const beanBar = (cls) => svg(300, 26, `<path class="bean-back" d="M10,13 Q80,5 150,13 T290,13" pathLength="100"/><path class="bean-ink" d="M10,13 Q80,5 150,13 T290,13" pathLength="100"/><path class="bean-fill" d="M10,13 Q80,5 150,13 T290,13" pathLength="100"/><path class="bean-bumps" d="M10,13 Q80,5 150,13 T290,13"/>`, 'bean-bar ' + cls, 'aria-hidden="true" preserveAspectRatio="none"');
  // SVG x runs left to right, so the bar is mirrored in CSS to grow from the right.

  // --- HUD
  const hud = el('hud', `<div class="hud-stats"><div class="hud-top"><div class="hud-score"></div><div class="hud-double">${LTR('×2')}</div></div><div class="hud-lives" role="img"></div><div class="hud-row"><div class="hud-corn">${icon('corn')}<b></b></div><div class="hud-combo"><b></b></div></div></div>
    <div class="hud-tools"><button class="tool" data-do="pause" >${icon('pause')}</button><button class="tool mute" data-do="mute"></button><div class="hud-power"></div></div>
    <div class="hud-progress">${beanBar('')}<i class="runner"></i></div><div class="boss-bar"><div class="boss-face"></div><div class="boss-body"><b></b><div class="boss-track"><i class="lag"></i><i class="hp"></i></div></div></div>`);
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
  const button = (action, text, kind = '', extra = '') => `<button class="btn ${kind}" data-do="${action}" ${extra}><span>${txt(text)}</span></button>`;
  const settings = () => `<div class="settings"><button class="tool mute" data-do="mute"></button><button class="chip" data-do="quality"></button></div>`;
  const giftButton = (cls) => `<button class="gift-open ${cls}" data-do="giftOpen" ${label(S.gift.open)}>${icon('gift')}<span><b>${txt(S.gift.open)}</b><small>${txt(S.gift.openSub)}</small></span></button>`;
  const controls = () => `<dl class="controls">${(isTouch ? S.controlsTouch : S.controls).map(([key, what]) => `<div><dt>${isTouch ? `<kbd class="word">${txt(key)}</kbd>` : `<bdi dir="ltr">${key.split(' ').map((k) => `<kbd>${k}</kbd>`).join('')}</bdi>`}</dt><dd>${txt(what)}</dd></div>`).join('')}</dl>`;
  const receipt = (d) => `<div class="receipt-wrap"><section class="receipt"><h3>${txt(S.title)}</h3><dl>${[[S.corn, d.corn], [S.splats, d.splats], [S.bestCombo, d.combo], [S.best, d.best]].map(([k, v]) => `<div><dt>${txt(k)}</dt><i></i><dd>${num(v)}</dd></div>`).join('')}</dl><div class="total"><span>${txt(S.score)}${d.isBest ? `<em>${txt(S.best + '!')}</em>` : ''}</span><b>${num(d.score)}</b></div><div class="barcode"></div></section></div>`;
  const endFace = (mood) => svg(200, 200, burst(100, 104, 98, 82, C.bean, 18, 6) + at(100, 118, hero.head(mood), 0.93));
  const phoneLine = (text) => `<p class="phone-line" dir="auto">${txt(text)}</p>`;
  const SCREENS = {
    editor: () => editor.markup(), start: () => start.markup(), gift: (d) => link.markup(d),
    loading: () => `<div class="loading"><div class="loading-label"><b>${txt(S.loading)}</b>${beanBar('big')}</div></div>`,
    title: (d) => `<div class="stage title"><header>${theLogo()}<p class="tagline">${txt(d.tagline ?? S.tagline[0])}</p></header><nav class="menu">${button('play', S.play, 'primary')}
      <div class="menu-row">${d.canContinue ? button('continue', S.cont, 'yellow small') : ''}${d.endless ? button('endless', S.endless, 'green small') : `<div class="locked">${icon('lock')}<div><b>${txt(S.endless)}</b><small>${txt(S.endlessLocked)}</small></div></div>`}</div>
      <div class="menu-foot"><button class="btn edit-open" data-do="openEditor"><i>${svg(150, 156, at(75, 92, hero.head('smug'), player.look.hair === 'afro' ? 0.66 : 0.86))}</i><span>${txt(S.editor.open)}</span></button>${giftButton('title-gift')}${settings()}${d.best ? `<div class="best"><span>${txt(S.best)}</span><b>${num(d.best)}</b></div>` : ''}</div></nav></div>${isTouch ? '' : controls()}`,
    intro: () => `<div class="intro"><div class="panels" data-do="advance">${S.intro.map((p, i) => `<figure class="panel" style="--i:${i}"><div class="frame">${PANELS[p.art](S, hero)}</div><figcaption>${txt(p.text)}</figcaption></figure>`).join('')}</div><nav class="intro-nav">${button('skip', S.skip, 'plain small')}${button('advance', S.next, 'primary')}</nav></div>`,
    pause: () => `<div class="scrim"></div><div class="stage center"><div class="pause-card"><div class="pause-art">${icon('rice')}</div><h2>${txt(S.paused)}</h2><nav class="menu">${button('resume', S.resume, 'primary')}<div class="menu-row">${button('again', S.again, 'yellow small')}${button('home', S.home, 'plain small')}</div></nav>${settings()}${controls()}</div></div>`,
    over: (d) => `<div class="scrim side"></div><div class="stage end over"><header><div class="end-face">${endFace('dazed')}</div><div><h2>${txt(d.title ?? S.gameOver[0].t)}</h2><p>${txt(d.sub ?? S.gameOver[0].s)}</p></div></header>${receipt(d)}<nav class="menu">${button(d.canContinue ? 'continue' : 'again', d.canContinue ? S.cont : S.again, 'primary')}<div class="menu-row">${d.canContinue ? button('again', S.again, 'yellow small') : ''}${button('home', S.home, 'plain small')}</div></nav>${d.tip ? `<p class="tip">${txt(d.tip)}</p>` : ''}</div>`,
    phone: (d) => { const lines = d.threads.flat(); return `<div class="scrim"></div><div class="stage phone-stage" data-do="fill"><header><h2>${txt(S.phone.title)}<em>${num(lines.length + d.last.length)}</em></h2><div class="phone-reader">${endFace(d.lost ? 'dazed' : 'smug')}</div></header>
      <section class="phone"><div class="phone-head"><i class="phone-face">${bossFace('ex', d.lost ? 'flirt' : 'cry')}${svg(100, 100, line('M22,78 L78,22', C.ink, 24) + line('M22,78 L78,22', C.pink, 14), 'phone-ban')}</i><div><b>${txt(S.chatName)}</b><small>${txt(S.phone.typing)}</small></div></div>
        <div class="phone-scroll"><div class="phone-list">${d.threads.filter((t) => t.length).map((t) => `<div class="phone-thread">${t.map((m) => phoneLine(m)).join('')}</div>`).join('')}<div class="phone-thread new"></div></div></div>
        <i class="glass">${svg(120, 150, crumbs([[20, 126, 9], [44, 138, 6], [14, 98, 5], [66, 130, 4], [34, 112, 4], [88, 141, 7]]))}</i><i class="glass top">${svg(90, 60, crumbs([[18, 20, 6], [40, 34, 4], [62, 16, 5]]))}</i></section>
      <nav class="menu">${button('block', S.phone.block, 'primary')}</nav></div>`; },
    win: (d) => `<div class="scrim side"></div><div class="stage end win"><header><div class="end-face">${endFace('laugh')}</div><div><h2>${txt(d.title ?? S.win.t)}</h2><p>${txt(d.sub ?? S.win.s[0])}</p></div></header>${receipt(d)}
      <section class="his-phone"><div class="his-head"><i>${svg(170, 200, at(85, 118, hero.head('smug')))}</i><b>${txt(named ? player.name : '')}</b></div><i class="his-face">${svg(230, 260, shape('M22,262 C28,214 70,200 92,196 H138 C160,200 202,214 208,262Z', EMERALD, 7) + shape('M92,196 H138 L115,250Z', C.dough, 5) + line('M92,198 L115,248 L138,198', SATIN, 7) + at(115, 126, exHead('cry'), 0.86), 'face')}</i>${S.win.last.slice(0, -1).map((m) => `<p class="sent">${txt(m)}<s>✓</s></p>`).join('')}<small>${txt(S.win.last.at(-1))}</small></section>
      <p class="tip">${txt(S.win.end)}</p><nav class="menu">${button('endless', S.endless, 'primary')}<div class="menu-row">${button('again', S.again, 'yellow small')}${button('home', S.home, 'plain small')}</div></nav></div>`,
  };
  const dress = () => { root.querySelector('[data-do="pause"]').setAttribute('aria-label', S.paused); paintSettings(); };
  function paintSettings() {
    root.querySelectorAll('.mute').forEach((b) => { b.innerHTML = icon(muted ? 'mute' : 'sound'); b.setAttribute('aria-label', S.sound); b.setAttribute('aria-pressed', String(!muted)); });
    root.querySelectorAll('.chip').forEach((b) => { put(b, `<span>${txt(S.quality)}</span><b>${txt(quality === 'high' ? S.qHigh : S.qLow)}</b>`); });
  }
  function paintIntro() { screenEl.querySelectorAll('.panel').forEach((p, i) => { p.classList.toggle('shown', i <= introStep); p.classList.toggle('now', i === introStep); }); }
  // --- the phone: messages are typed one by one; the end of each CSS animation starts the next step
  let phone = null;
  const phoneNew = () => $('.phone-thread.new', screenEl);
  const phoneNode = (text) => { const p = el('phone-line', '', 'p'); p.dir = 'auto'; p.textContent = text; return p; };
  function typeNext() {
    if (!phone.queue.length) { phone.step = 'read'; openedAt = performance.now(); $('.phone', screenEl).classList.remove('typing-now'); return; }
    phoneNew().insertAdjacentHTML('beforeend', `<div class="phone-line phone-dots" style="--dur:${(0.6 + phone.queue[0].length * 0.022).toFixed(2)}s"><i></i><i></i><i></i></div>`);
  }
  function phoneStep(name) {
    if (name === 'phone-typing') { $('.phone-dots', screenEl).remove(); phoneNew().append(phoneNode(phone.queue.shift())); phoneNew().lastChild.classList.add(phone.queue.length ? 'fresh' : 'fresh-last'); if (!phone.queue.length) typeNext(); }
    else if (name === 'phone-gap') typeNext();
    else if (name === 'phone-bye' && phone.step === 'blocked') { phone.step = 'gone'; emit('phoneDone'); }
  }
  /** One press does one thing: fill in what is still typing, then block, then leave. */
  function phonePress(onButton) {
    if (phone.step === 'typing') { $('.phone-dots', screenEl)?.remove(); phoneNew().append(...phone.queue.splice(0).map(phoneNode)); $('.phone-scroll', screenEl).scrollTop = 0; typeNext(); }
    else if (phone.step === 'read' && onButton) { phone.step = 'blocked'; openedAt = performance.now(); $('.phone-stage', screenEl).classList.add('blocked'); $('.btn span', screenEl).textContent = S.phone.blocked; }
    else if (phone.step === 'blocked') phoneStep('phone-bye');
  }
  screenEl.addEventListener('animationend', (e) => { if (current === 'phone' && phone) phoneStep(e.animationName); });

  // --- the character editor. It holds a draft; every change goes out as `look` with the whole player, at most once per frame.
  const TABS = { face: ['skin', 'faceWidth', 'jaw', 'eyeColor', 'eyeSize', 'eyeTilt', 'browThick', 'browArch', 'noseLength', 'noseWidth', 'mouthWidth', 'freckles', 'mark'], hair: ['hair', 'hairColor', 'wave'], extras: ['beard', 'glasses', 'glassesColor', 'ears', 'hat'], clothes: ['outfit'] };
  const editor = (() => {
    let draft = null, tab = 'face', photo = false, state = 'idle', url = '', asked = 0, turn = 0, drawn = '', people = null, gift = false;
    const FOR_GIFT = { title: 'title', name: 'name', address: 'address', done: 'ok', photoWho: 'who' }; // these words are others when the character is for somebody else
    const word = (path) => (gift && FOR_GIFT[path] ? S.gift[FOR_GIFT[path]] : path.split('.').reduce((o, k) => o?.[k], S.editor)), live = (path, tag = 'span', cls = '') => `<${tag} class="${cls}" data-s="${path}">${txt(word(path))}</${tag}>`; // data-s: refreshed when the form of address changes
    const small = (look, mood = 'smug') => svg(170, 200, at(85, 108, heroHead(look, mood, true, draft.g), 0.79));
    const value = (key) => (key === 'outfit' ? draft.outfit : draft.look[key]);
    const picture = (key, v) => (key === 'outfit' ? outfitArt(v, draft.g) : small({ ...draft.look, [key]: v }));
    const row = {
      color: (key) => `<div class="edit-row wide" data-key="${key}">${live('labels.' + key, 'b')}<div class="swatches" role="group" ${label(S.editor.labels[key])}>${COLORS[key].map((c) => `<button class="swatch" data-do="set" data-v="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}<label class="swatch free"><input type="color" data-key="${key}" ${label(S.editor.labels[key])}></label></div></div>`,
      range: (key) => `<label class="edit-row slide" data-key="${key}">${live('labels.' + key, 'b')}<input type="range" min="0" max="1" step="0.01" data-key="${key}"></label>`,
      pick: (key, list) => `<div class="edit-row wide" data-key="${key}">${key === 'outfit' ? `<b>${txt(S.outfitTitle)}</b>` : live('labels.' + key, 'b')}<div class="picks n${list.length} ${key}" role="group">${list.map((v) => `<button class="pick" data-do="set" data-v="${v}"><i></i><span>${txt(key === 'outfit' ? S.outfits[v] : S.editor.names[v])}</span></button>`).join('')}</div></div>`,
    };
    const photoPane = () => `<div class="photo-pane" data-state="${state}"><div class="polaroid"><i class="photo-face"></i><img alt=""><i class="scan"></i></div><div class="photo-side"><p class="photo-say" role="status"></p>${`<button class="btn yellow small" data-do="photoGo">${live('photoGo')}</button>`}<p class="photo-note">${gift ? `<b>${txt(S.gift.note)}</b> ` : ''}${txt(S.editor.photoNote)}</p></div></div>`;
    const body = () => (tab === 'photo' ? `${photoPane()}<div class="photo-fix">${row.color('skin')}${['glasses', 'beard'].map((k) => row.pick(k, OPTIONS[k])).join('')}</div>` : TABS[tab].map((k) => (k === 'outfit' ? row.pick(k, OUTFITS) : OPTIONS[k] ? row.pick(k, OPTIONS[k]) : COLORS[k] ? row.color(k) : row.range(k))).join(''));
    const markup = () => `<div class="editor"><button class="tool edit-close" data-do="cancel" ${label(S.home)}>${icon('close')}</button><div class="edit-logo"></div><h2 class="edit-title">${txt(word('title'))}</h2>
      <section class="edit-panel"><div class="edit-who"><label class="edit-name">${live('name', 'b')}<input type="text" class="name" maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" dir="auto"></label><div class="edit-g" role="group" ${label(word('address'))}>${live('address', 'b')}<div>${['f', 'm'].map((g) => `<button class="seg" data-do="address" data-v="${g}">${txt(S.editor[g])}</button>`).join('')}</div></div></div>
      <div class="edit-tabs" role="tablist">${[...(photo ? ['photo'] : []), ...Object.keys(TABS)].map((id) => `<button class="edit-tab t-${id}" role="tab" data-do="tab" data-v="${id}">${icon(id)}${live(id === 'photo' ? 'photo' : 'tabs.' + id)}</button>`).join('')}</div>
      <div class="edit-body"></div><div class="edit-foot">${gift ? '' : `<button class="btn small plain" data-do="reset">${live('reset')}</button>`}<button class="btn small yellow dice" data-do="dice">${icon('dice')}${live('dice')}</button><button class="btn primary" data-do="done">${live('done')}</button></div></section><input type="file" accept="image/*" hidden></div>`;
    const all = (sel) => screenEl.querySelectorAll(sel);
    /** Controls and small pictures follow the draft. A field she is typing in is left alone. */
    function paint() {
      for (const b of all('.edit-tab')) { b.setAttribute('aria-selected', String(b.dataset.v === tab)); } for (const b of all('.seg')) b.setAttribute('aria-pressed', String(b.dataset.v === draft.g));
      for (const r of all('.edit-row')) { const key = r.dataset.key, v = value(key); let hit = false; r.querySelectorAll('[data-do="set"]').forEach((b) => { const on = b.dataset.v === v; hit ||= on; if (b.ariaPressed !== String(on)) b.setAttribute('aria-pressed', String(on)); });
        const range = r.querySelector('[type="range"]'), color = r.querySelector('[type="color"]'); if (range) { if (+range.value !== v) range.value = v; range.style.setProperty('--v', v); } if (color) { if (color.value !== v) color.value = v; color.parentElement.style.setProperty('--c', v); color.parentElement.classList.toggle('on', !hit); } }
      $('.edit-row[data-key="glassesColor"]', screenEl)?.classList.toggle('off', draft.look.glasses === 'none');
      const now = JSON.stringify(draft.look) + tab, form = draft.g; if (now + form !== drawn) { const turned = !drawn.endsWith(form); drawn = now + form; for (const b of all('.pick')) { const key = b.closest('.edit-row').dataset.key; if (key !== 'outfit' || turned || !b.firstChild.firstChild) put(b.firstChild, picture(key, b.dataset.v)); } const face = $('.photo-face', screenEl); if (face) put(face, small(draft.look, 'laugh')); }
      const box = $('.edit-logo', screenEl); if (box.dataset.name !== draft.name + draft.g) { box.dataset.name = draft.name + draft.g; put(box, logo({ ...S, title: '' }, draft.name)); }
    }
    function open(d) { draft = cleanPlayer(d.player ?? player); photo = !!d.photo; gift = !!d.gift; tab = photo && d.tab === 'photo' ? 'photo' : TABS[d.tab] ? d.tab : 'face'; state = 'idle'; drawn = ''; forget(); }
    function ready() { $('.name', screenEl).value = draft.name; turnTo(tab); $('.edit-tab[aria-selected="true"]', screenEl).focus({ preventScroll: true }); }
    function turnTo(id) { if (id !== 'photo' && state !== 'busy') forget(); tab = id; root.dataset.tab = id; const box = $('.edit-body', screenEl); put(box, body()); box.scrollTop = 0; drawn = ''; paint(); if (id === 'photo') photoPaint(); emit('editorTab', id); }
    const flush = () => { if (!asked) return; cancelAnimationFrame(asked); asked = 0; emit('look', structuredClone(draft)); ui.setPlayer(draft); }; // the drawings here follow too, whatever the game does
    function changed(now) { paint(); if (!asked) asked = requestAnimationFrame(flush); if (now) flush(); }
    function set(key, v) { if (key === 'outfit') draft.outfit = v; else draft.look[key] = v; changed(); }
    function sync(p) {
      const field = $('.name', screenEl); if (document.activeElement !== field || (cleanName(field.value) && cleanName(field.value) !== p.name)) field.value = p.name; draft = structuredClone(p);
      all('[data-s]').forEach((n) => { const w = word(n.dataset.s); if (n.textContent !== w) n.textContent = w; }); $('.edit-g', screenEl).setAttribute('aria-label', word('address'));
      all('.picks.outfit .pick span').forEach((n) => { n.textContent = S.outfits[n.parentElement.dataset.v]; }); if (tab === 'photo') photoPaint(); paint();
    }
    // the photo
    function forget() { if (url) URL.revokeObjectURL(url); url = ''; closeWho(); if (state === 'who') state = 'idle'; }
    const SAY = { idle: 'photoHint', done: 'photoDone', noface: 'photoNoFace', fail: 'photoFail' };
    function photoPaint() {
      const pane = $('.photo-pane', screenEl); if (!pane) return; pane.dataset.state = state; const img = $('img', pane); if (url && img.src !== url) img.src = url; if (!url) img.removeAttribute('src');
      $('.photo-say', pane).textContent = state === 'who' ? word('photoWho') : state === 'busy' ? S.editor.photoWait[turn % S.editor.photoWait.length] : S.editor[SAY[state]]; $('.btn', pane).disabled = state === 'busy';
    }
    function photoState(next, data) {
      if (next === 'who' && data?.people?.length) { state = 'who'; people = data.people; if (data.url && data.url !== url) { if (url) URL.revokeObjectURL(url); url = data.url; } if (tab !== 'photo') turnTo('photo'); openWho(); return; }
      closeWho(); state = next === 'busy' || SAY[next] ? next : 'fail'; if (state === 'busy') turn = 0; if (tab === 'photo') photoPaint(); else if (state !== 'busy') forget();
    }
    function take(file) {
      if (!file || state === 'busy' || !photo) return; if (tab !== 'photo') turnTo('photo'); if (file.type && !file.type.startsWith('image/')) { forget(); photoState('fail'); return; }
      forget(); url = URL.createObjectURL(file); photoState('busy'); flush(); emit('photo', file);
    }
    // several people: the picture with a numbered frame on every face, and the same faces as buttons
    const sizes = new ResizeObserver(() => placeWho());
    function closeWho() { sizes.disconnect(); $('.who', screenEl)?.remove(); people = seen = null; }
    function openWho() {
      const list = people; closeWho(); people = list; photoPaint(); const box = el('who', `<div class="who-photo"><div class="who-fit" data-do="whoNear"><i class="who-pic"><img alt=""></i>${list.map((_, i) => `<i class="who-frame" data-v="${i}"></i>`).join('')}${list.map((_, i) => `<b class="who-no" data-v="${i}">${i + 1}</b>`).join('')}</div></div>
        <div class="who-side"><h2>${txt(word('photoWho'))}</h2><div class="who-faces ${list.length > 6 ? 'many' : ''}" role="group">${list.map((_, i) => `<button class="who-face" data-do="who" data-v="${i}" ${label(word('photoWho') + ' ' + (i + 1))}><i><img alt=""></i><b>${i + 1}</b></button>`).join('')}</div><button class="btn small yellow" data-do="photoOther"><span>${txt(S.editor.photoOther)}</span></button></div><button class="tool who-close" data-do="whoClose" ${label(S.start.back)}>${icon('close')}</button>`);
      $('.editor', screenEl).append(box); const img = $('.who-pic img', box); img.onload = placeWho; for (const i of box.querySelectorAll('img')) i.src = url; sizes.observe($('.who-photo', box)); (root.classList.contains('keys') ? $('.who-face', box) : document.activeElement)?.[root.classList.contains('keys') ? 'focus' : 'blur']();
      for (const type of ['pointerover', 'focusin']) box.addEventListener(type, (e) => { const v = e.target.closest('[data-v]')?.dataset.v; box.querySelectorAll('.who-frame, .who-no').forEach((n) => n.classList.toggle('hot', n.dataset.v === v)); });
    }
    /** The part of the picture to show, in its pixels: all of it, or, when the faces fill little of it, the part around them. */
    function around(W, H) {
      const side = Math.max(...people.map((p) => Math.max(p.w * W, p.h * H))), x = Math.max(0, Math.min(...people.map((p) => p.x)) * W - side * 0.9), y = Math.max(0, Math.min(...people.map((p) => p.y)) * H - side * 1.1), X = Math.min(W, Math.max(...people.map((p) => p.x + p.w)) * W + side * 0.9), Y = Math.min(H, Math.max(...people.map((p) => p.y + p.h)) * H + side * 1.3);
      return (X - x) * (Y - y) < W * H * 0.6 ? { x, y, w: X - x, h: Y - y } : { x: 0, y: 0, w: W, h: H };
    }
    let seen = null; // that part, and where the faces are in it
    const cut = (img, W, H, a) => Object.assign(img.style, { width: (W / a.w) * 100 + '%', height: (H / a.h) * 100 + '%', left: (-a.x / a.w) * 100 + '%', top: (-a.y / a.h) * 100 + '%' });
    function placeWho() {
      const box = $('.who', screenEl), img = box && $('.who-pic img', box); if (!img?.naturalWidth) return; const W = img.naturalWidth, H = img.naturalHeight, room = $('.who-photo', box), fit = $('.who-fit', box), part = around(W, H), k = Math.min(room.clientWidth / part.w, room.clientHeight / part.h), w = part.w * k, h = part.h * k; cut(img, W, H, part); fit.style.width = w + 'px'; fit.style.height = h + 'px';
      const r = people.map((p) => ({ a: Math.max(16, p.w * W * k * 1.12), b: Math.max(16, p.h * H * k * 1.08), cx: ((p.x + p.w / 2) * W - part.x) * k, cy: ((p.y + p.h / 2) * H - part.y) * k })), done = []; seen = r; box.classList.toggle('tiny', r.some((f) => f.a < 44)); const size = Math.max(...[...box.querySelectorAll('.who-no')].map((n) => n.offsetWidth));
      box.querySelectorAll('.who-frame').forEach((n, i) => { const f = r[i]; Object.assign(n.style, { left: f.cx - f.a / 2 + 'px', top: f.cy - f.b / 2 + 'px', width: f.a + 'px', height: f.b + 'px' }); });
      const over = (x, y, q, qs) => Math.max(0, size - Math.abs(x - q.x)) * Math.max(0, size - Math.abs(y - q.y)) * qs;
      box.querySelectorAll('.who-no').forEach((n, i) => { // the number stands beside its frame, where it covers no other number and no face
        const f = r[i], dx = (f.a + size) / 2, dy = (f.b + size) / 2; let best = null;
        for (const [x, y] of [[0, -dy], [0, dy], [-dx, -dy + size], [dx, -dy + size], [-dx, dy - size], [dx, dy - size], [-dx, -dy], [dx, -dy], [-dx, dy], [dx, dy]]) {
          const X = f.cx + x, Y = f.cy + y, out = Math.max(0, size / 2 - X, X + size / 2 - w, size / 2 - Y, Y + size / 2 - h), cost = out * 200 + done.reduce((s, q) => s + over(X, Y, q, 10), 0) + r.reduce((s, q) => s + Math.max(0, (q.a + size) / 2 - Math.abs(X - q.cx)) * Math.max(0, (q.b + size) / 2 - Math.abs(Y - q.cy)), 0);
          if (!best || cost < best.cost - 0.5) best = { cost, x: X, y: Y };
        } done.push(best); n.style.left = clamp(best.x, size / 2, w - size / 2) + 'px'; n.style.top = clamp(best.y, size / 2, h - size / 2) + 'px'; });
      box.querySelectorAll('.who-face img').forEach((n, i) => { const p = people[i], s = Math.min(W, H, Math.max(p.w * W, p.h * H) * 1.5), x = clamp((p.x + p.w / 2) * W - s / 2, 0, W - s), y = clamp((p.y + p.h / 2) * H - s / 2, 0, H - s); cut(n, W, H, { x, y, w: s, h: s }); });
    }
    /** A tap on the picture means the closest face, if there is one near. */
    function nearest(e) {
      if (!seen) return -1; const at = $('.who-fit', screenEl).getBoundingClientRect(), x = e.clientX - at.left, y = e.clientY - at.top;
      const best = seen.map((f, i) => ({ i, far: Math.hypot(Math.max(0, Math.abs(x - f.cx) - f.a / 2), Math.max(0, Math.abs(y - f.cy) - f.b / 2)), mid: Math.hypot(x - f.cx, y - f.cy) })).sort((a, b) => a.far - b.far || a.mid - b.mid)[0]; return best.far < 28 ? best.i : -1;
    }
    function choose(i) { closeWho(); photoState('busy'); emit('photoWho', i); }
    screenEl.addEventListener('animationiteration', (e) => { if (e.animationName === 'photo-turn') { turn++; photoPaint(); } });
    screenEl.addEventListener('input', (e) => { if (current !== 'editor') return; const f = e.target; if (f.classList.contains('name')) { draft.name = cleanName(f.value); changed(); } else if (f.dataset.key) set(f.dataset.key, f.type === 'range' ? +f.value : f.value); });
    screenEl.addEventListener('change', (e) => { if (current !== 'editor') return; const f = e.target; if (f.type === 'file') { take(f.files[0]); f.value = ''; } else if (f.classList.contains('name')) f.value = draft.name; });
    for (const type of ['dragover', 'drop']) addEventListener(type, (e) => { if (current !== 'editor') return; e.preventDefault(); if (type === 'drop') take(e.dataTransfer?.files[0]); });
    screenEl.addEventListener('focusin', (e) => { if (e.target.classList.contains('name')) e.target.select(); });
    const isField = (n) => n instanceof HTMLInputElement && screenEl.contains(n);
    return {
      open, markup, ready, sync, leave() { cancelAnimationFrame(asked); asked = 0; forget(); }, photo: photoState, isField,
      act(action, b, e) {
        if (action === 'who') { choose(+b.dataset.v); return true; } if (action === 'whoNear') { const i = nearest(e); if (i >= 0) choose(i); return true; } if (action === 'whoClose') { forget(); photoPaint(); return true; }
        if (action === 'set') set(b.closest('.edit-row').dataset.key, b.dataset.v); else if (action === 'tab') turnTo(b.dataset.v); else if (action === 'address') { draft.g = b.dataset.v; changed(true); }
        else if (action === 'photoGo' || action === 'photoOther') $('[type="file"]', screenEl).click();
        else if (action === 'dice') { flush(); restart(b, 'roll'); emit('dice'); } else if (action === 'reset') { cancelAnimationFrame(asked); asked = 0; forget(); emit('newPlayer'); }
        else if (action === 'done') { asked ||= 1; flush(); forget(); emit('editorDone', structuredClone(draft)); } else if (action === 'cancel') { cancelAnimationFrame(asked); asked = 0; forget(); emit('editorCancel'); } else return false;
        return true;
      },
      /** true: the key belongs to a field, so neither the menu nor the game may see it. */
      key(e) {
        if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); if (isField(e.target) && e.target.type === 'text') e.target.blur(); else editor.act(people ? 'whoClose' : 'cancel'); return true; }
        if (!isField(e.target)) return false; e.stopPropagation(); if (e.target.type === 'text' && e.code.endsWith('Enter') && !e.isComposing) { e.preventDefault(); e.target.blur(); }
        return true;
      },
    };
  })();

  // --- the start: 1 who are you, 2 what do you look like
  const start = (() => {
    let step = 1, g = '', who = null, photo = false, back = false, gift = false, list = null, picked = -1, kept = null; const T = () => (gift ? { ...S.start, ...S.gift } : S.start); // gift: a character for somebody else
    const seg = () => ['f', 'm'].map((v) => `<button class="seg" data-do="startG" data-v="${v}" aria-pressed="${v === g}">${txt(S.editor[v])}</button>`).join('');
    const one = () => `<div class="start-one"><div class="start-logo">${theLogo('')}</div><div class="start-him"><i>${bossBust.ex()}</i></div><section class="start-panel"><h2>${txt(T().title)}</h2><p class="start-lead">${txt(T().lead)}</p>
      <label class="edit-name" data-need="name"><b>${txt(T().name)}</b><input type="text" class="name" maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="go" dir="auto"></label><div class="edit-g" data-need="g" role="group" ${label(T().address)}><b>${txt(T().address)}</b><div>${seg()}</div></div>
      <div class="start-foot">${back ? `<button class="btn small plain" data-do="startBack"><span>${txt(S.start.back)}</span></button>` : ''}<button class="btn primary" data-do="startGo"><span>${txt(S.start.go)}</span></button></div>${gift ? '' : giftButton('start-gift')}</section></div>`;
    const option = (id, art, words, sub) => `<button class="start-opt o-${id}" data-do="${{ random: 'startRandom', build: 'startBuild', photo: 'startPhoto' }[id]}">${icon(art)}<span><b>${txt(words)}</b><small>${txt(sub)}</small></span></button>`;
    const cards = () => `<h3>${txt(T().which)}</h3><div class="start-cards" data-need="pick" role="group" ${label(T().which)}>${list.map((c, i) => `<button class="start-card" style="--i:${i}" data-do="startPick" data-v="${i}" aria-pressed="${i === picked}" ${label(`${i + 1}. ${S.outfits[c.outfit] ?? ''}`)}><i>${portrait(createHero(cleanPlayer({ name: who.name, g: who.g, outfit: c.outfit, look: c.look })), ['smug', 'laugh', 'brave'][i % 3])}</i></button>`).join('')}<button class="start-more" data-do="startRandom">${icon('dice')}<b>${txt(S.start.more)}</b></button></div>`;
    const choices = () => (list ? cards() : option('random', 'dice', S.start.random, S.start.randomSub)) + `<div class="start-ways">${option('build', 'clothes', S.start.build, S.start.buildSub)}${photo ? option('photo', 'photo', S.start.photo, S.start.photoSub) : ''}</div>`;
    const two = () => `<div class="editor start-two"><div class="edit-logo">${theLogo(who.name)}</div><h2 class="edit-title">${txt(T().how)}</h2><section class="edit-panel"><div class="start-body">${choices()}</div><div class="edit-foot"><button class="btn small plain" data-do="startBack"><span>${txt(S.start.back)}</span></button><button class="btn primary" data-do="startOk"><span>${txt(T().ok)}</span></button></div></section></div>`;
    function paint(focus) { const box = $('.start-body', screenEl); put(box, choices()); box.classList.toggle('chosen', !!list); $('.start-two', screenEl).classList.toggle('chosen', !!list); if (root.classList.contains('keys')) $(focus, box)?.focus({ preventScroll: true }); }
    /** Friendly, without words: what is still empty shakes and stays marked. */
    function miss(id) { const box = $(`[data-need="${id}"]`, screenEl); box.classList.add('missing'); restart(box, 'shake'); (id === 'name' ? $('.name', box) : $('button', box)).focus({ preventScroll: true }); }
    const field = () => $('.name', screenEl);
    screenEl.addEventListener('input', (e) => { if (current === 'start' && e.target === field() && cleanName(e.target.value)) e.target.closest('[data-need]').classList.remove('missing'); });
    return {
      markup: () => (step === 2 ? two() : one()),
      forget() { kept = null; },
      open(d) {
        if (d.gift && !gift && step === 1 && current === 'start') kept = { name: field().value, g }; // typed, then went to make a link: it waits here
        step = d.step === 2 ? 2 : 1; who = d.player ? cleanPlayer(d.player) : null; if (step === 2 && !who) who = cleanPlayer(null); photo = !!d.photo; gift = !!d.gift; g = who?.g ?? ((!gift && kept?.g) || ''); back = gift || (d.back ?? !!d.player?.made); list = null; picked = -1;
      },
      ready() { if (step === 2) { if (root.classList.contains('keys') || !isTouch) $('.start-opt', screenEl).focus({ preventScroll: true }); return; } field().value = who?.name ?? ((!gift && kept?.name) || ''); if (!isTouch) field().focus({ preventScroll: true }); },
      choices(l) { if (current !== 'start' || step !== 2) return; const first = !list; list = l.map((c) => ({ look: cleanLook(c.look), outfit: c.outfit })); picked = 0; paint(first ? '.start-card' : '.start-more'); },
      sync(p) { if (step !== 2 || !p || p.name === who.name) return; who = { ...who, name: p.name }; put($('.edit-logo', screenEl), theLogo(p.name)); },
      act(action, b) {
        if (action === 'startG') { g = b.dataset.v; b.closest('[data-need]').classList.remove('missing'); screenEl.querySelectorAll('.seg').forEach((n) => n.setAttribute('aria-pressed', String(n === b))); }
        else if (action === 'startGo') { const name = cleanName(field().value); if (!g) miss('g'); if (!name) miss('name'); if (name && g) { field().blur(); if (!gift) kept = null; emit('startName', { name, g }); } }
        else if (action === 'startPick') { picked = +b.dataset.v; const box = b.parentElement; box.classList.remove('missing'); box.querySelectorAll('.start-card').forEach((n) => n.setAttribute('aria-pressed', String(n === b))); emit('startPick', picked); }
        else if (action === 'startOk') { if (picked < 0) miss('pick'); else emit('startOk'); } else return false;
        return true;
      },
      key(e) {
        const typing = e.target === field(); if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); if (typing && document.activeElement === e.target && isTouch) e.target.blur(); else if (step === 2 || back) emit('startBack'); return true; }
        if (!typing) return false; e.stopPropagation(); if (e.isComposing) return true; // letters, space and arrows belong to the field
        if (e.code.endsWith('Enter')) { e.preventDefault(); if (!e.repeat) start.act('startGo'); } else if (e.code === 'ArrowDown') { e.preventDefault(); $('.seg', screenEl).focus(); } return true;
      },
    };
  })();
  // --- the ready link
  const link = (() => {
    let url = '', words = {}, clear = 0; const field = () => $('.link', screenEl);
    const markup = (d) => { url = String(d.url ?? ''); words = { title: S.title, text: S.gift.text, url }; const share = typeof navigator.share === 'function';
      return `<div class="editor start-two gift-ready"><div class="edit-logo">${theLogo(cleanPlayer(d.player).name)}</div><h2 class="edit-title">${txt(S.gift.ready)}</h2><section class="edit-panel"><div class="start-body"><div class="gift-say"><i>${bossFace('ex', 'flirt')}</i><p>${txt(S.gift.readySub)}</p></div>
        <input type="text" class="link" readonly dir="ltr" spellcheck="false" ${label(S.gift.ready)}><div class="gift-do"><button class="btn primary" data-do="copy"><span role="status">${txt(S.gift.copy)}</span></button>${share ? `<button class="btn yellow" data-do="share"><span>${txt(S.gift.share)}</span></button>` : ''}</div></div>
        <div class="edit-foot"><button class="btn small plain" data-do="giftAgain"><span>${txt(S.gift.another)}</span></button><button class="btn small green" data-do="giftClose"><span>${txt(S.gift.close)}</span></button></div></section></div>`; };
    const select = () => { const f = field(); f.focus({ preventScroll: true }); f.setSelectionRange(0, f.value.length); };
    async function copy(b) {
      let ok = false; try { await navigator.clipboard.writeText(url); ok = true; } catch { if (!b.isConnected) return; select(); try { ok = document.execCommand('copy'); } catch { /* the link stays selected, to copy by hand */ } if (ok) b.focus({ preventScroll: true }); }
      if (!ok || !b.isConnected) return; b.firstChild.textContent = S.gift.copied; b.classList.add('copied'); clearTimeout(clear); clear = setTimeout(() => { b.firstChild.textContent = S.gift.copy; b.classList.remove('copied'); }, 2000);
    }
    for (const type of ['mousedown', 'click']) screenEl.addEventListener(type, (e) => { if (current === 'gift' && e.target === field()) { e.preventDefault(); select(); } }); // without the browser's own press, which would drop the selection
    return { markup, ready() { field().value = url; $('.primary', screenEl).focus({ preventScroll: true }); }, act(action, b) { if (action === 'copy') copy(b); else if (action === 'share') navigator.share(words).catch(() => {}); else return false; return true; } };
  })();
  // The part of the window above a phone's keyboard. `low`: only the fields stay.
  const view = window.visualViewport;
  function measure() { const h = view?.height ?? innerHeight, w = view?.width ?? innerWidth; if ((view?.scale ?? 1) > 1.01) return; root.style.setProperty('--view', h + 'px'); root.style.setProperty('--view-top', (view?.offsetTop ?? 0) + 'px'); root.classList.toggle('low', h < 300 || (w < 560 && h < 540)); root.classList.toggle('lowest', h < 300 && w >= 560); }
  for (const type of ['resize', 'scroll']) (view ?? window).addEventListener(type, measure); measure();

  function act(action, b, e) {
    if (action === 'fill' || action === 'block') { phonePress(action === 'block'); return; }
    if (current === 'editor' && editor.act(action, b, e)) return; if (current === 'start' && start.act(action, b)) return; if (current === 'gift' && link.act(action, b)) return;
    if (action === 'mute') { muted = !muted; paintSettings(); emit('mute', muted); return; }
    if (action === 'quality') { quality = quality === 'high' ? 'low' : 'high'; paintSettings(); emit('quality', quality); return; }
    if (action === 'advance') { if (introStep < S.intro.length - 1) { introStep++; paintIntro(); } else emit('next'); return; }
    emit(action);
  }
  const tooSoon = () => ['over', 'win', 'phone'].includes(current) && performance.now() - openedAt < SCREEN_GUARD_MS;
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (!b || (screenEl.contains(b) && tooSoon())) return; if (hud.contains(b)) b.blur(); act(b.dataset.do, b, e); });
  addEventListener('pointerdown', () => root.classList.remove('keys'), true);
  addEventListener('keydown', (e) => {
    root.classList.add('keys');
    if ((current === 'editor' && editor.key(e)) || (current === 'start' && start.key(e))) return;
    if (current === 'none' || current === 'loading' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (current === 'gift' && e.code === 'Escape') { emit('giftClose'); e.preventDefault(); e.stopPropagation(); return; }
    const list = [...($('.who', screenEl) ?? screenEl).querySelectorAll('button')].filter((b) => b.offsetParent); if (!list.length) return;
    if (current === 'phone' && (e.code === 'ArrowUp' || e.code === 'ArrowDown')) { $('.phone-scroll', screenEl).scrollBy(0, e.code === 'ArrowUp' ? -90 : 90); e.preventDefault(); e.stopPropagation(); return; }
    const here = list.indexOf(document.activeElement); const step = { ArrowDown: 1, ArrowLeft: 1, ArrowUp: -1, ArrowRight: -1 }[e.code]; // RTL: left is forward
    if (step) { list[here < 0 ? 0 : (here + step + list.length) % list.length].focus(); } else if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { if (!e.repeat && !tooSoon()) (list[here] ?? (current === 'editor' ? null : screenEl.querySelector('.primary') ?? list[0]))?.click(); } else return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  addEventListener('keyup', (e) => { if (['editor', 'start'].includes(current) && editor.isField(e.target)) { e.stopPropagation(); return; } if (e.code === 'Space' && screenEl.contains(document.activeElement)) e.preventDefault(); }, true); // no second native click

  // --- HUD state, written to the DOM only on change
  const last = {}; const changed = (key, value) => last[key] !== value && ((last[key] = value), true);
  let speechSize = [0, 0], speechTop = 10, speechAt = [0.5, 0.5];
  /** Wide window: the bubble stands to the right of the point, tail to the left. Upright: above the point, tail down. */
  function placeSpeech() {
    const W = root.clientWidth, H = root.clientHeight, [w, h] = speechSize, m = 10, px = speechAt[0] * W, py = speechAt[1] * H, side = W > H; speech.classList.toggle('side', side);
    const left = side ? clamp(px + 20, m, W - w - m) : clamp(px - w / 2, m, W - w - m), top = side ? clamp(py - h / 2, H * 0.12, H - h - m) : clamp(py - h - UPRIGHT_LIFT, speechTop, H - h - m);
    speech.style.transform = `translate3d(${left}px, ${top}px, 0)`; speech.style.setProperty('--tail', `${clamp(px - left, 26, w - 26)}px`);
  }
  const bossId = (d) => d.id ?? Object.keys(S.bosses).find((k) => S.bosses[k].name === d.name) ?? 'ex';

  let taglineAt = 0;
  const ui = {
    isTouch,
    on(event, fn) { (handlers[event] ??= []).push(fn); return ui; },
    setMuted(v) { muted = !!v; paintSettings(); },
    setQuality(v) { quality = v === 'low' ? 'low' : 'high'; paintSettings(); },
    screen(name, data = {}) {
      if (name === 'editor') { if (current === 'editor') { if (data.player) editor.sync(cleanPlayer(data.player)); return; } editor.open(data); }
      if (name !== 'editor' && current === 'editor') editor.leave(); if (name === 'start') start.open(data); else if (name === 'title') { start.forget(); taglineAt = Math.max(0, S.tagline.indexOf(data.tagline)); }
      if (name === 'loading' && current === 'loading') { screenEl.style.setProperty('--p', clamp(data.p ?? 0, 0, 1) * 100); return; }
      current = name; shown = data; openedAt = performance.now(); introStep = 0; screenEl.className = 'screen is-' + name; root.dataset.screen = name;
      screenEl.style.setProperty('--p', clamp(data.p ?? 0, 0, 1) * 100);
      if (screenEl.contains(document.activeElement)) document.activeElement.blur();
      if (name === 'phone') data = { threads: data.threads ?? [], last: data.last ?? [], lost: !!data.lost };
      put(screenEl, SCREENS[name]?.(data) ?? ''); if (name === 'phone') { phone = { step: 'typing', queue: [...data.last] }; $('.phone', screenEl).classList.add('typing-now'); typeNext(); } paintSettings(); if (name === 'intro') paintIntro();
      root.classList.toggle('held', name === 'pause');
      if (!['none', 'pause'].includes(name)) { [chat, speech, hint].forEach((n) => n.classList.remove('on')); card.replaceChildren(); popPool.forEach((p) => (p.className = 'pop')); }
      if (name === 'editor') editor.ready(); else if (name === 'start') start.ready(); else if (name === 'gift') link.ready(); else screenEl.querySelector('.primary')?.focus({ preventScroll: true });
    },
    /** The player changed: redraws the hero, the logo, the words and the page's title. Call the setPlayer() of strings.js first. null: nobody yet, the logo has no name. */
    setPlayer(p) {
      named = !!p; document.title = p ? S.title : pageTitle; player = cleanPlayer(p); hero = createHero(player); put($('.runner'), svg(150, 190, at(75, 116, hero.head('brave')))); dress();
      if (current === 'editor') editor.sync(player); else if (current === 'start') start.sync(p && player); else if (current === 'title') ui.screen('title', { ...shown, tagline: S.tagline[taglineAt] }); // the same line, in the words for this player
    },
    /** idle busy done noface fail, and who with {url, people: [{x, y, w, h}]} */
    photoState(state, data) { if (current === 'editor') editor.photo(state, data); },
    /** The answer to `startRandom`: [{look, outfit}]. */
    startChoices(list) { start.choices(list); },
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
    worldCard(i) { const w = S.worlds[i]; if (w) put(card, `<div class="world-card w${i}"><div class="tag"><div class="world-art">${WORLD_ART[i]()}</div><div class="world-text"><h2>${txt(w.name)}</h2><p>${txt(w.sub)}</p></div></div></div>`); },
    bossCard(id) { const b = S.bosses[id]; if (b) put(card, `<div class="boss-card b-${id}"><div class="half hers">${heroBust(hero, 'brave')}</div><div class="half his">${bossBust[id]()}</div><div class="slash"></div><div class="versus">${svg(160, 160, burst(80, 80, 76, 56, C.corn))}<b>${txt(S.vs)}</b></div><div class="boss-name"><h2>${txt(b.name)}</h2><p>${txt(b.sub)}</p></div></div>`); },
    /** x, y is the point (0..1). Style 'joke': a long line on a sticker, never on the road ahead: at the right edge on wide windows (the chat is on the left), under her feet on upright ones. */
    pop(text, x, y, style = 'score') {
      if (style === 'joke') popPool.forEach((p) => { if (p.classList.contains('joke')) p.className = 'pop'; }); // one joke at a time
      const p = popPool[popNext++ % popPool.length], b = p.firstChild; b.textContent = text; b.dir = /[֐-׿]/.test(text) ? 'rtl' : 'ltr'; p.className = 'pop'; // measured, so a long line stays on screen
      const W = root.clientWidth, half = Math.min(b.offsetWidth * (style === 'combo' ? 1.5 : 1.1), W - 16) / 2;
      if (style === 'joke') { p.classList.add('joke'); const H = root.clientHeight, w = p.offsetWidth / 2, h = p.offsetHeight, wide = W > H; p.style.left = (wide ? W - w - 18 : W / 2) + 'px'; p.style.top = (wide ? Math.min(H * 0.5, H - h - 20) : H * 0.92 - h) + 'px'; p.classList.add('on'); return; }
      p.style.left = clamp(x * W, half + 8, W - half - 8) + 'px'; p.style.top = clamp(y, 0.12, 0.9) * 100 + '%'; p.classList.add('on', style);
    },
    chat(lines) {
      if (!lines?.length) { chat.classList.remove('on'); return; }
      put(chat, `<div class="chat-head"><i>${bossFace('ex', 'flirt')}</i><b>${txt(S.chatName)}</b></div>${lines.map((m, i) => `<div class="bubble" style="--i:${i}"><p>${txt(m)}</p><span class="typing"><i></i><i></i><i></i></span></div>`).join('')}`);
      chat.style.setProperty('--n', lines.length); restart(chat, 'on');
    },
    speech(text, x = speechAt[0], y = speechAt[1]) {
      if (!text) { speech.classList.remove('on'); return; }
      $('p', speech).textContent = text; speechAt = [x, y]; restart(speech, 'on'); speechSize = [speech.offsetWidth, speech.offsetHeight]; const bar = $('.boss-bar'); speechTop = bar.classList.contains('on') ? bar.offsetTop + bar.offsetHeight + 6 : 10; placeSpeech(); // never over his bar
    },
    speechMove(x, y) { if (!speech.classList.contains('on')) return; speechAt = [x, y]; placeSpeech(); },
    /** Entrance of a foe, from S.foes, with the joke the game chose. Stays until foeCard(null). */
    foeCard(kind, joke) {
      const old = $('.foe-card', card), text = S.foes[kind]; if (!text) { old?.classList.add('bye'); return; }
      put(card, `<div class="foe-card"><i class="foe-lines"></i><div class="foe-slab"><h2>${txt(text[0])}</h2><p class="foe-joke">${txt(joke ?? text[1][0])}</p><p class="foe-tip">${txt(text[2])}</p></div></div>`);
    },
    hint(text) { if (!text) { hint.classList.remove('on'); return; } hint.innerHTML = `<p></p>`; hint.firstChild.textContent = text; restart(hint, 'on'); },
  };
  ui.setPlayer(null); return ui;
}
