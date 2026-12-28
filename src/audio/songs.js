// The score. All original. One bar = 16 steps.
// melody  'D5/4 F5/2 ./2 | ...'   note/steps, '.' = rest, '~' glides from the note before, '!' accent
// degrees '1/2 5/2 8/2 a/2'       chord tones (1 3 5 7, 8 = octave up, a = half step under the next root)
// comp    'x..o..x.'              chord rhythm, held for `len` steps or until the next hit
// drums   { kick: 'x...x...|...' } X x o, volume; `fill` replaces the last bar of a section
const T = (notes, tr) => ({ mel: notes, tr }); // melody moved by tr half steps
const ST = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, Q = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], m7b5: [0, 3, 6, 10], dim: [0, 3, 6, 9], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], '7b9': [4, 7, 10, 13] };
const acc = (s) => (s === '#' ? 1 : s === 'b' ? -1 : 0);
export const note = (s) => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); if (!m) throw new Error('note? ' + s); return 12 * (+m[3] + 1) + ST[m[1]] + acc(m[2]); };
const chord = (s) => { const m = /^([A-G])([#b]?)(.*)$/.exec(s); if (!m || !Q[m[3]]) throw new Error('chord? ' + s); return { root: (ST[m[1]] + acc(m[2]) + 12) % 12, iv: Q[m[3]] }; };

// ---------------------------------------------------------------- melodies used more than once
const titleA = 'D4/2 ./2 F4/2 ./2 A4/2 G#4/2 A4/2 ./2 | D4/2 ./2 F4/2 ./2 A4/2 Bb4/2 A4/2 ./2 | G4/2 A4/2 Bb4/2 ./2 D5/2 C#5/2 D5/2 ./2 | C#5/2 ./2 A4/2 ./2 E4/2 F4/2 E4/2 ./2 | D4/2 ./2 F4/2 ./2 A4/2 G#4/2 A4/2 ./2 | D5/2 ./2 C5/2 ./2 B4/2 ./2 Bb4/2 ./2 | A4/2 ./2 E5/2 D#5/2 E5/2 ./2 C#5/2 ./2 | D5!/2 ./6 D4!/2 ./6';
const titleB = 'C5/4 A4/2 C5/2 ~F5/6 E5/2 | D5/4 Bb4/2 D5/2 ~G5/6 E5/2 | F5/2 E5/2 D5/2 C5/2 A4/4 F4/4 | E4/2 G4/2 A4/2 C#5/2 ~E5/4 ./4 | F5/4 D5/2 F5/2 ~A5/6 F5/2 | G5/4 D5/2 Bb4/2 G4/4 ./4 | G#4/2 B4/2 D5/2 E5/2 F5/2 E5/2 D5/2 B4/2 | A4/2 C#5/2 E5/2 G5/2 A5!/2 ./6';
const kitA = './4 B4/2 D5/1 E5!/3 ./2 D5/1 B4/1 ./2 | A4/2 A#4/2 B4/2 G4/2 E4/4 ./4 | ./4 C#5/2 E5/1 G5!/3 ./2 E5/1 C#5/1 ./2 | A4/2 B4/2 C#5/2 B4/2 A4/4 ./4 | ./4 B4/2 D5/1 E5!/3 ./2 D5/1 B4/1 ./2 | G5/2 E5/2 D5/2 B4/2 A4/2 B4/2 D5/2 ./2 | E5/3 D5/1 C5/2 Bb4/2 C5/4 ./4 | D#5/2 F#5/2 A5/2 F#5/2 D#5/2 B4/2 ./4';
const kitB = 'E5/6 D5/2 C5/4 E5/4 | F#5/6 E5/2 D5/4 A4/4 | B4/2 D5/2 G5/4 F#5/2 G5/2 D5/4 | E5/8 ./2 E5/2 F#5/2 G5/2 | A5/6 G5/2 F#5/4 E5/4 | D#5/4 F#5/4 B4/4 A5/4 | G5/2 F#5/2 E5/4 B4/2 D5/2 E5/4 | D#5/2 ./2 F#5/2 ./2 B5!/2 ./6';
const kitBass = 'E2/3 ./1 E3/1 ./1 D3/1 E3/1 ./2 G2/2 A2/2 A#2/1 B2/1 | E2/3 ./1 E3/1 ./1 D3/1 E3/1 ./2 B2/2 A2/2 G2/2 | A2/3 ./1 A3/1 ./1 G3/1 A3/1 ./2 E3/2 D3/2 C#3/2 | A2/3 ./1 A3/1 ./1 G3/1 A3/1 ./2 G2/2 F#2/2 F2/2 | E2/3 ./1 E3/1 ./1 D3/1 E3/1 ./2 G2/2 A2/2 A#2/1 B2/1 | E2/3 ./1 E3/1 ./1 D3/1 E3/1 ./2 B2/2 D3/2 B2/2 | C3/3 ./1 C3/1 ./1 A#2/1 C3/1 ./2 G2/2 A#2/2 B2/2 | B2/3 ./1 B2/1 ./1 A2/1 B2/1 ./2 D#3/2 F#3/2 D#3/2';
const bakA = 'A5!/3 F#5/1 G5/2 A5/2 D5/2 ./2 D5/2 Eb5/2 | F#5!/3 Eb5/1 D5/2 F#5/2 A4/2 ./2 A4/2 C5/2 | Eb5/2 D5/2 Eb5/2 G5/2 Bb5!/3 A5/1 G5/2 F5/2 | G5/1 F#5/1 Eb5/2 D5/2 C5/2 D5/4 ./4 | A5!/3 F#5/1 G5/2 A5/2 D5/2 ./2 D5/2 Eb5/2 | Bb5!/3 G5/1 A5/2 Bb5/2 D5/2 ./2 D5/2 G5/2 | C6!/2 Bb5/2 A5/2 G5/2 F#5/2 G5/2 Eb5/2 C5/2 | D5/2 F#5/1 A5/1 D6!/2 ./2 D5!/2 ./6';
const bakB = 'D5/6 Eb5/2 D5/4 Bb4/4 | ~G5/6 A5/2 Bb5/4 A5/2 G5/2 | Eb5/4 G5/4 ~C6/4 Bb5/2 G5/2 | A5/8 F#5/4 ./4 | Bb5/3 A5/1 G5/4 D5/4 G5/4 | A5/3 G5/1 F5/4 C5/4 F5/4 | G5/3 F5/1 Eb5/4 Bb4/4 Eb5/4 | F#5/2 G5/2 A5/2 Bb5/2 C6/2 Bb5/2 A5/2 F#5/2';
const wedA = 'A5/2 E5/2 C5/2 E5/2 A5/2 B5/2 C6!/4 | B5/2 A5/2 G#5/2 A5/2 E5!/4 ./4 | F5/2 D5/2 A4/2 D5/2 F5/2 G5/2 A5!/4 | G5/2 F5/2 E5/2 D5/2 E5!/4 ./4 | E5/2 G#5/2 B5/2 G#5/2 E5/2 F5/2 G#5!/4 | B5/2 A5/2 G#5/2 F5/2 E5!/4 ./4 | A5/3 C6/1 A5/2 F5/2 G#5/3 B5/1 G#5/2 E5/2 | A5!/2 ./2 E5!/2 ./2 A5!/2 ./6';
const wedB = 'C6/6 A5/2 C6/4 F5/4 | B5/6 G5/2 B5/4 D5/4 | E5/2 G5/2 C6/4 B5/2 C6/2 G5/4 | A5/8 ./2 A5/2 B5/2 C6/2 | D6/6 C6/2 A5/4 F5/4 | B5/6 A5/2 G#5/4 E5/4 | C6/2 B5/2 A5/4 E5/2 A5/2 C6/4 | B5!/2 ./2 B5!/2 ./2 G#5!/2 ./2 E5!/2 ./2';
const bossA = 'C3!/3 C3/1 ./2 Eb3/2 F#3!/3 F3/1 Eb3/2 C3/2 | C3!/3 C3/1 ./2 G3/2 F#3!/4 Eb3/2 ./2 | Db3!/3 Db3/1 ./2 F3/2 Ab3!/3 G3/1 F3/2 Db3/2 | C3!/2 ./2 C3!/2 ./2 B2!/2 ./2 C3!/4 | C3!/3 C3/1 ./2 Eb3/2 F#3!/3 F3/1 Eb3/2 C3/2 | F3!/3 F3/1 ./2 Ab3/2 B3!/3 Bb3/1 Ab3/2 F3/2 | Db3!/3 Db3/1 ./2 F3/2 Ab3!/3 G3/1 F3/2 Db3/2 | G3!/2 ./2 G3!/2 ./2 B3/2 D4/2 F4!/2 ./2';
const bossB = 'C5/6 Bb4/2 Ab4/4 C5/4 | ~Eb5/8 D5/4 C5/4 | Bb4/6 Ab4/2 G4/4 Bb4/4 | ~D5/8 B4/4 G4/4 | Eb5/6 D5/2 C5/4 G4/4 | F5/6 Eb5/2 C5/4 Ab4/4 | F#5/4 Eb5/4 D5/4 C5/4 | B4/4 D5/4 ~F5/4 ./4';
const exA = 'D5/3 Eb5/1 D5/2 C#5/2 D5/4 ~Bb5!/4 | A5/3 G5/1 F#5/2 G5/2 D5/6 ./2 | Eb5/3 F5/1 Eb5/2 D5/2 Eb5/4 ~C6!/4 | Bb5/3 A5/1 G5/2 F#5/2 A5/6 ./2 | C6/3 Bb5/1 A5/2 G5/2 F#5/4 Eb5/4 | D5/3 G5/1 Bb5/2 A5/2 G5/6 ./2 | G5/3 F5/1 E5/2 C#5/2 ~A5/4 G5/4 | F#5!/2 ./2 D5!/2 ./2 ~D6!/2 ./6';
const exB = 'Bb5/8 A5/2 G5/2 F5/2 G5/2 | A5/8 G5/2 F5/2 Eb5/2 F5/2 | G5/8 F5/2 Eb5/2 D5/2 Eb5/2 | F#5/4 A5/4 D5/6 ./2 | Eb5/2 G5/2 ~C6!/4 Bb5/2 A5/2 G5/4 | D5/2 G5/2 Bb5!/4 A5/2 G5/2 D5/4 | F#5/2 A5/2 C6/2 Eb6/2 D6!/2 C6/2 A5/2 F#5/2 | G5!/2 ./2 D5!/2 ./2 G4!/2 ./6';
const winA = 'D5/2 G5/2 B5!/4 A5/2 G5/2 B5/4 | A5/6 F#5/2 D5/4 ./4 | G5/2 F#5/2 G5/2 B5/2 E5/4 G5/4 | E5/6 D5/2 C5/4 ./4 | D5/2 G5/2 B5!/4 D6/2 B5/2 G5/4 | A5/3 B5/1 A5/2 F#5/2 D5/4 F#5/4 | E5/2 G5/2 C6!/4 A5/2 D5/2 F#5/4 | G5!/2 ./2 G5/2 B5/2 G5!/4 ./4';
const winB = 'E5/2 G5/2 E5/2 G5/2 C6!/6 B5/2 | B5/4 G5/4 D5/6 ./2 | C5/2 E5/2 A5/4 G5/2 E5/2 C5/4 | D5/2 F#5/2 A5/8 ./4 | G5/2 E5/2 G5/2 C6/2 ~E6!/6 D6/2 | D6/4 B5/4 G5/6 ./2 | A5/2 C#6/2 E6!/4 C#6/4 A5/4 | D6!/2 ./2 C6/2 ./2 A5/2 ./2 F#5/2 ./2';
const overA = 'C5/4 A4/4 F4/6 G4/2 | A4/4 F4/4 D4/8 | D4/2 F4/2 Bb4/4 A4/2 G4/2 F4/4 | G4/12 ./4 | C5/4 A4/4 F4/6 G4/2 | A4/4 C5/4 F#4/8 | Bb4/2 A4/2 G4/4 D5/2 C5/2 Bb4/4 | E4/4 G4/4 C5/4 ./4';
const overB = 'D5/6 C5/2 Bb4/4 D5/4 | F5/6 D5/2 B4/4 D5/4 | C5/6 A4/2 F4/4 A4/4 | C5/4 A4/4 F#4/8 | G4/2 A4/2 Bb4/4 D5/4 G5/4 | E5/4 D5/2 C5/2 Bb4/4 G4/4 | F4/2 A4/2 C5/4 F5/8 | E5/4 C5/4 G4/4 ./4';

// ---------------------------------------------------------------- songs. ch: instrument, vol, pan, rev(erb), echo, min = intensity at which the channel joins
export const SONGS = {
  title: { bpm: 112, swing: [8, 0.63], key: 2, minor: true, form: ['A', 'A2', 'B', 'A3'],
    ch: { pizz: { ins: 'pizz', vol: 1.1, pan: -0.15, rev: 0.25, echo: 0.12 }, bass: { ins: 'upright', vol: 0.9, rev: 0.06 }, chop: { ins: 'pizz', vol: 0.42, pan: 0.35, rev: 0.25 }, clar: { ins: 'clarinet', vol: 0.46, pan: 0.2, rev: 0.25 }, xylo: { ins: 'xylo', vol: 0.4, pan: 0.45, rev: 0.25, min: 0.3 }, bone: { ins: 'bassoon', vol: 0.5, pan: -0.35, rev: 0.15 }, drums: { ins: 'kit', vol: 0.6, rev: 0.12 } },
    sec: {
      A: { chords: 'Dm|Dm|Gm|A7|Dm|Dm7 Dm6|A7|Dm', pizz: titleA, bass: '1/4 ./4 5/4 ./4', chop: { comp: '....x.......x...', len: 1, lo: 60 }, drums: { snap: '....x.......x...', shaker: 'o...o.o.o...o.o.', fill: { snap: '....x.......X...', wood: '..........xox...', woodLo: '..x.x...........' } } },
      A2: { base: 'A', bass: '1/4 3/4 5/4 a/4', xylo: T(titleA, 12), clar: './16 | ./8 ./2 E5/2 F5/2 E5/2 | ./16 | ./8 ./2 A4/2 Bb4/2 A4/2 | ./16 | F5/8 D5/8 | C#5/8 G5/4 E5/4 | D5!/2 ./14' },
      B: { chords: 'F|C7|F|A7|Dm|Gm|E7|A7', clar: titleB, bass: '1/4 5/4 3/4 5/4 | 1/4 3/4 5/4 a/4', chop: { comp: '....x..o....x...', len: 1, lo: 60 }, bone: { comp: '........o.......', len: 6, lo: 48 }, pizz: { deg: './4 5/2 8/2 ./4 8/2 5/2', lo: 64 }, drums: { brush: '....x.......x..o', hat: 'x...x.x.x...x.x.', kickSoft: 'x.......x.......', fill: { brush: '....x...x.x.x.x.', cow: '............x...' } } },
      A3: { base: 'A2', bone: T(titleA, -12), drums: { snap: '....x.......x...', kickSoft: 'x.......x.....o.', hat: 'x...x.x.x...x.x.', brush: '....o.......o..o', fill: { snap: '....X.......X...', wood: '..x.x.....xox...', lid: '............x...' } } },
    } },
  kitchen: { bpm: 118, swing: [16, 0.56], key: 4, minor: true, form: ['A', 'A2', 'B', 'A3'],
    ch: { bass: { ins: 'slap', vol: 0.95, rev: 0.02 }, clav: { ins: 'clav', vol: 0.42, pan: -0.4, rev: 0.08 }, lead: { ins: 'muteTpt', vol: 0.5, pan: 0.15, rev: 0.2, echo: 0.15 }, vibes: { ins: 'vibes', vol: 0.5, pan: 0.35, rev: 0.25, min: 0.25 }, organ: { ins: 'organ', vol: 0.32, pan: -0.2, rev: 0.15, min: 0.45 }, brass: { ins: 'brass', vol: 0.42, pan: 0.1, rev: 0.18, min: 0.65 }, drums: { ins: 'kit', vol: 0.68, rev: 0.07 }, pans: { ins: 'kit', vol: 0.46, pan: 0.3, rev: 0.16, min: 0.15 } },
    sec: {
      A: { chords: 'Em7|Em7|A7|A7|Em7|Em7|C7|B7', bass: kitBass, clav: { comp: '..x..x.o..x..o..', len: 0.8, lo: 62 }, vibes: kitA, drums: { kickSoft: 'x.....x...x.....', brush: '....x..o.o..x..o', hat: 'x.o.x.o.x.o.x.oo', fill: { brush: '....x..o.x.xxoxx' } }, pans: { spoon: '..........x.....|......x.......o.', spoon2: '...........x....|.......x........', glass: '................', pot: '..............x.|................', fill: { spoon: 'x..x..x.........', pot: '............x.x.', lid: '..............x.' } } },
      A2: { base: 'A', vibes: null, lead: kitA, organ: { comp: 'x...............', len: 14, lo: 57 }, brass: { comp: '................|..............xx|................|..............xx', len: 1, lo: 62 }, drums: { kick: 'x.....x...x.....', snare: '....x.......x...', brush: '.......o.o.....o', hat: 'x.o.x.o.x.o.x.oo', fill: { snare: '....x..o.x.xxoxx' } } },
      B: { chords: 'Am7|D7|G|C|F#m7b5|B7|Em|B7', lead: kitB, vibes: { deg: './2 5/2 8/2 5/2 3/2 5/2 8/2 5/2', lo: 64 }, bass: '1/3 ./1 1/2 5/2 ./2 8/2 5/2 a/2', clav: { comp: 'x.x..x.x..x..x.o', len: 0.8, lo: 62 }, organ: { comp: 'x...............', len: 15, lo: 57 }, brass: { comp: '......x.........|......x...x.....', len: 1.5, lo: 62 }, drums: { kick: 'x..x......x..x..', snare: '....x.......x...', hatOpen: '..............x.', hat: 'x.x.x.x.x.x.x...', fill: { snare: '....x...x.x.xxxx', tomHi: '........x.......', tomLo: '..........x.....' } }, pans: { spoon: 'x..x..x...x.....', spoon2: '.........x..x..x', pot: '....x...........|............x...', cow: '................' } },
      A3: { base: 'A2', vibes: T(kitA, 12), pans: { spoon: '..x..x....x..x..', spoon2: '......xx......xx', pot: '........x.......|..............x.', scrape: '............x...|................', fill: { spoon: 'x..x..x..x..x...', lid: '............X...' } } },
    } },
  bakery: { bpm: 132, swing: [16, 0.52], key: 2, minor: true, form: ['A', 'A2', 'B', 'B2', 'A3'],
    ch: { acc: { ins: 'accordion', vol: 0.62, pan: -0.12, rev: 0.16 }, chop: { ins: 'accordion', vol: 0.26, pan: 0.3, rev: 0.12 }, oud: { ins: 'oud', vol: 0.5, pan: 0.35, rev: 0.12, min: 0.2 }, viol: { ins: 'violin', vol: 0.5, pan: 0.2, rev: 0.26 }, bass: { ins: 'tubaBass', vol: 0.75, rev: 0.05 }, clar: { ins: 'clarinet', vol: 0.4, pan: -0.35, rev: 0.22, min: 0.5 }, darb: { ins: 'kit', vol: 0.95, pan: -0.08, rev: 0.1 }, extra: { ins: 'kit', vol: 0.55, pan: 0.1, rev: 0.12, min: 0.7 } },
    sec: {
      A: { chords: 'D|D|Eb|D|D|Gm|Cm|D', acc: bakA, chop: { comp: '..x...x...x...x.', len: 1, lo: 57 }, bass: '1/3 ./1 1/2 ./2 5/3 ./1 1/2 ./2', darb: { dum: 'x.......x.......', tek: '..x...x.....x...', ka: '...o.o.o.oo..ooo', riq: 'x...x...x...x...', fill: { dum: 'x.....x...x.....', tek: '..xx.x..xx.xx.xx', ka: '.........o..o...' } }, extra: { kick: 'x...x...x...x...', clap: '....x.......x...' } },
      A2: { base: 'A', oud: T(bakA, -12), clar: { comp: 'x...............', len: 14, lo: 65 } },
      B: { chords: 'Gm|Gm|Cm|D7|Gm|F|Eb|D7', viol: bakB, oud: { deg: '1/2 5/1 8/1 5/2 3/2 1/2 5/1 8/1 5/2 3/2', lo: 55 }, bass: '1/2 ./2 8/2 ./2 5/2 ./2 8/2 a/2', chop: { comp: '..x...x...x.x.x.', len: 1, lo: 57 }, clar: { deg: './8 5/2 8/2 5/2 3/2', lo: 67 }, darb: { dum: 'x..x....x.......', tek: '......x.....x...', ka: '.o..oo.ooo.o.ooo', riq: '..x...x...x...x.', fill: { dum: 'x...x...x.......', tek: '..x...x...xxxxxx' } }, extra: { kick: 'x...x...x...x...', clap: '....x.......x.x.' } },
      B2: { base: 'B', acc: T(bakB, -12), viol: bakB },
      A3: { base: 'A2', viol: T(bakA, 0), extra: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..x...x...x...x.', fill: { hey: '........X.......', clap: 'x...x...x.......' } } },
    } },
  wedding: { bpm: 138, swing: [16, 0.5], key: 9, minor: true, form: ['A', 'A2', 'B', 'B2', 'A3'],
    ch: { bass: { ins: 'disco', vol: 0.62, rev: 0.02 }, clar: { ins: 'clarinet', vol: 0.56, pan: -0.12, rev: 0.22, echo: 0.1 }, strs: { ins: 'strings', vol: 0.52, pan: 0.2, rev: 0.28 }, brass: { ins: 'brass', vol: 0.42, pan: 0.15, rev: 0.18, min: 0.25 }, gtr: { ins: 'clav', vol: 0.34, pan: -0.45, rev: 0.06, min: 0.3 }, acc: { ins: 'accordion', vol: 0.3, pan: 0.4, rev: 0.15, min: 0.7 }, drums: { ins: 'kit', vol: 0.78, rev: 0.05 }, crowd: { ins: 'kit', vol: 0.55, rev: 0.22, min: 0.4 } },
    sec: {
      A: { chords: 'Am|Am|Dm|Am|E7|E7|F E7|Am', clar: wedA, bass: '1/2 8/2 1/2 8/2 1/2 8/2 5/2 8/2', brass: { comp: 'x.....x.....x...', len: 1.6, lo: 60 }, gtr: { comp: '..xo..xo..xo..xo', len: 0.7, lo: 64 }, drums: { kick: 'x...x...x...x...', hatOpen: '..x...x...x...x.', hat: 'x..ox..ox..ox..o', clap: '....x.......x...', fill: { snare: 'x...x...x.x.xxxx' } }, crowd: { riq: 'x..x..x.x..x..x.', hey: '................|............x...', fill: { hey: 'x...x...x.......' } } },
      A2: { base: 'A', acc: T(wedA, -12), strs: { comp: 'x...............', len: 15, lo: 69 } },
      B: { chords: 'F|G|C|Am|Dm|E7|Am|E7', strs: wedB, clar: { deg: './4 5/2 8/2 ./4 8/2 5/2', lo: 64 }, bass: '1/2 8/2 1/1 1/1 8/2 1/2 8/2 5/1 5/1 a/2', brass: { comp: '......x..x......|......x..x..x...', len: 1.4, lo: 60 }, gtr: { comp: 'x.xox.xox.xox.xo', len: 0.7, lo: 64 }, acc: { comp: 'x.......x.......', len: 7, lo: 60 }, drums: { kick: 'x...x...x...x...', hatOpen: '..x...x...x...x.', hat: 'x.o.x.o.x.o.x.o.', clap: '....x.......x..o', fill: { snare: 'x.x.x.x.xxxxxxxx', clap: '................' } }, crowd: { riq: 'x.x.x.x.x.x.x.x.' } },
      B2: { base: 'B', brass: T(wedB, -12), crowd: { riq: 'x.x.x.x.x.x.x.x.', clap: 'x..x..x.x..x..x.', fill: { hey: 'x...x...x...X...' } } },
      A3: { base: 'A2', brass: T(wedA, -12), crowd: { riq: 'x..x..x.x..x..x.', clap: 'x.....x.....x...', hey: '....x.......x...', fill: { hey: 'x...x...X.......' } } },
    } },
  boss: { bpm: 126, swing: [16, 0.52], key: 0, minor: true, form: ['A', 'A2', 'B', 'A3'],
    ch: { low: { ins: 'lowBrass', vol: 0.72, rev: 0.12 }, bass: { ins: 'disco', vol: 0.5, rev: 0.02 }, lead: { ins: 'brass', vol: 0.64, pan: 0.12, rev: 0.22 }, stab: { ins: 'brass', vol: 0.36, pan: -0.25, rev: 0.2, min: 0.3 }, choir: { ins: 'choir', vol: 0.5, rev: 0.35, min: 0.5 }, sneak: { ins: 'pizz', vol: 0.6, pan: 0.4, rev: 0.25, min: 0.2 }, toms: { ins: 'kit', vol: 1, rev: 0.16 }, kit: { ins: 'kit', vol: 0.62, rev: 0.08, min: 0.65 } },
    sec: {
      A: { chords: 'Cm|Cm|Db|Cm|Cm|Fm|Db|G7', low: bossA, bass: '1/3 1/1 ./2 1/2 1/3 1/1 ./2 1/2', sneak: { deg: './2 8/1 ./1 5/1 ./1 8/1 ./3 5/1 ./1 3/1 ./1 5/1 ./1', lo: 60 }, toms: { stomp: 'x.......x.......', tomLo: '...x..x....x..x.', tomMid: '............x...', timp: 'x...............', fill: { tomHi: 'x.x.............', tomMid: '....x.x.........', tomLo: '........x.x.x.x.' } }, kit: { snare: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.' } },
      A2: { base: 'A', stab: { comp: '................|..........x.x...', len: 1.5, lo: 60 }, lead: './16 | ./8 ./2 F#4/2 G4!/4 | ./16 | ./8 ./2 B4/2 C5!/4 | ./16 | ./8 ./2 B4/2 C5!/4 | Ab4/8 ~Db5/8 | D5!/2 ./2 D5!/2 ./2 F5/2 D5/2 B4!/2 ./2', choir: { comp: 'x...............', len: 15, lo: 60 } },
      B: { chords: 'Ab|Ab|Eb|G7|Cm|Fm|D7|G7', lead: bossB, low: { deg: '1/2 ./2 1/2 ./2 5/2 ./2 5/2 ./2', lo: 40 }, bass: '1/2 1/1 1/1 1/2 1/1 1/1 5/2 5/1 5/1 1/2 a/2', choir: { comp: 'x...............', len: 15, lo: 60 }, stab: { comp: '....x.......x...', len: 1.4, lo: 60 }, sneak: { deg: '1/1 3/1 5/1 8/1 5/1 3/1 1/1 3/1 5/1 8/1 5/1 3/1 1/1 3/1 5/1 8/1', lo: 60 }, toms: { stomp: 'x...x...x...x...', tomLo: '..x...xx..x...xx', timp: 'x.......x.......', fill: { tomHi: 'xxx.............', tomMid: '....xxx.........', tomLo: '........xxx.xxx.' } }, kit: { snare: '....x.......x...', hatOpen: '..x...x...x...x.' } },
      A3: { base: 'A2', stab: T(bossA, 12), kit: { snare: '....x..o.o..x..o', hat: 'xxoxxxoxxxoxxxox', crash: '................', fill: { snare: 'x.x.x.x.xxxxxxxx' } } },
    } },
  ex: { bpm: 128, swing: [16, 0.5], key: 7, minor: true, form: ['T1', 'T2', 'H1', 'H2'],
    ch: { viol: { ins: 'violin', vol: 0.68, pan: 0.12, rev: 0.32 }, band: { ins: 'bandoneon', vol: 0.4, pan: -0.25, rev: 0.18 }, gtr: { ins: 'nylon', vol: 0.55, pan: 0.38, rev: 0.16 }, bass: { ins: 'upright', vol: 0.95, rev: 0.05 }, heavy: { ins: 'heavy', vol: 0.28, pan: -0.1, rev: 0.05 }, brass: { ins: 'brass', vol: 0.46, pan: 0.2, rev: 0.2, min: 0.3 }, choir: { ins: 'choir', vol: 0.45, rev: 0.35, min: 0.7 }, soft: { ins: 'kit', vol: 0.6, rev: 0.14 }, kit: { ins: 'kit', vol: 0.72, rev: 0.07 } },
    sec: {
      T1: { chords: 'Gm|Gm|Cm|D7|D7|Gm|A7|D7', viol: exA, band: { comp: 'x...x...x...x.x.', len: 1.6, lo: 58 }, bass: '1/3 ./3 5/2 1/2 ./2 a/2 ./2', gtr: { deg: './2 5/2 8/2 5/2 ./2 3/2 5/2 3/2', lo: 55 }, soft: { kickSoft: 'x.....x.x...x...', brush: '....o.......o...', wood: '................', fill: { stomp: 'x...x...x.......' } } },
      T2: { chords: 'Gm|F|Eb|D7|Cm|Gm|D7|Gm', viol: exB, band: { comp: 'x..x..x.x..x..x.', len: 1.6, lo: 58 }, bass: '1/3 ./1 5/2 1/2 5/2 ./2 8/2 a/2', gtr: { deg: '1/1 5/1 8/1 5/1 3/1 5/1 8/1 5/1 1/1 5/1 8/1 5/1 3/1 5/1 8/1 5/1', lo: 55 }, choir: { comp: 'x...............', len: 15, lo: 58 }, soft: { kickSoft: 'x..x..x.x..x..x.', snap: '....x.......x...', shaker: 'x.o.x.o.x.o.x.o.', fill: { stomp: 'x...x...x.......', tomMid: '..........x.x...', tomLo: '.............xxx' } } },
      H1: { base: 'T1', brass: T(exA, -12), gtr: null, soft: null, heavy: { comp: 'x.xxx.xxx.xxx.x.', len: 0.9, lo: 43, power: 1 }, band: { comp: '..x...x...x...x.', len: 1.2, lo: 58 }, bass: '1/2 1/1 1/1 1/2 1/1 1/1 5/2 5/1 5/1 1/2 a/2', kit: { kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', fill: { snare: 'x...x...x.x.xxxx', kick: 'x...x...x...x...' } } },
      H2: { base: 'T2', brass: T(exB, -12), soft: null, heavy: { comp: 'xxx.xxx.xxx.x.x.', len: 0.9, lo: 43, power: 1 }, bass: '1/2 1/1 1/1 1/2 1/1 1/1 5/2 5/1 5/1 1/2 a/2', kit: { kick: 'x.x.x.x.x.x.x.x.', snare: '....x.......x..o', hatOpen: 'x...x...x...x...', fill: { snare: 'x.x.x.x.xxxxxxxx', tomLo: '............x.x.', kick: 'x...x...x.......' } } },
    } },
  win: { bpm: 126, swing: [16, 0.54], key: 7, minor: false, form: ['A', 'B', 'A2'],
    ch: { lead: { ins: 'brass', vol: 0.66, pan: 0.05, rev: 0.22 }, harm: { ins: 'brass', vol: 0.34, pan: 0.35, rev: 0.2 }, strs: { ins: 'strings', vol: 0.32, pan: -0.2, rev: 0.3 }, bass: { ins: 'slap', vol: 0.85, rev: 0.02 }, uke: { ins: 'nylon', vol: 0.42, pan: -0.4, rev: 0.1 }, bells: { ins: 'celesta', vol: 0.36, pan: 0.4, rev: 0.28 }, drums: { ins: 'kit', vol: 0.75, rev: 0.07 }, crowd: { ins: 'kit', vol: 0.5, rev: 0.24 } },
    sec: {
      A: { chords: 'G|D|Em|C|G|D|C D|G', lead: winA, bass: '1/3 ./1 5/2 8/2 ./2 5/2 3/2 a/2', uke: { comp: '..x...x...x.x.x.', len: 1.5, lo: 62 }, strs: { comp: 'x...............', len: 15, lo: 62 }, bells: { deg: '8/2 5/2 3/2 5/2 8/2 5/2 3/2 5/2', lo: 74 }, drums: { kick: 'x.....x.x.....x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', fill: { snare: '....x...x.x.xxxx' } }, crowd: { clap: '....x.......x...', riq: 'x..x..x.x..x..x.' } },
      B: { chords: 'C|G|Am|D|C|G|A7|D7', lead: winB, harm: { comp: 'x.....x.........', len: 3, lo: 59 }, bass: '1/2 1/2 5/2 8/2 ./2 5/2 3/2 a/2', uke: { comp: 'x.xxx.xxx.xxx.xx', len: 1, lo: 62 }, strs: { comp: 'x.......x.......', len: 7, lo: 62 }, drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hatOpen: '..x...x...x...x.', fill: { snare: 'x.x.x.x.xxxxxxxx', crash: '................' } }, crowd: { riq: 'x.x.x.x.x.x.x.x.', clap: '....x.......x.x.' } },
      A2: { base: 'A', harm: T(winA, -12), drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hatOpen: '..x...x...x...x.', fill: { snare: '....x...x.x.xxxx' } }, crowd: { clap: '....x.......x...', riq: 'x..x..x.x..x..x.', hey: '................|........x...x...' } },
    } },
  over: { bpm: 84, swing: [8, 0.6], key: 5, minor: false, form: ['J', 'A', 'B'], loopFrom: 1,
    ch: { bone: { ins: 'sadBone', vol: 0.62, rev: 0.2 }, cel: { ins: 'celesta', vol: 0.6, pan: 0.15, rev: 0.32, echo: 0.12 }, nyl: { ins: 'nylon', vol: 0.55, pan: -0.25, rev: 0.2 }, bass: { ins: 'upright', vol: 0.62, rev: 0.05 }, clar: { ins: 'clarinet', vol: 0.36, pan: 0.3, rev: 0.3 }, strs: { ins: 'strings', vol: 0.18, rev: 0.35 }, soft: { ins: 'kit', vol: 0.3, rev: 0.15 } },
    sec: {
      J: { bars: 2, chords: 'F|F', bone: 'D4/3 ./1 C#4/3 ./1 C4/3 ./1 ~B3/4 | ~B3/8 ./8', soft: { kickSoft: '................|........X.......', woodLo: '................|..........x.....' } },
      A: { chords: 'F|Dm|Bb|C7|F|D7|Gm|C7', cel: overA, nyl: { deg: '1/2 5/2 8/2 5/2 3/2 5/2 8/2 5/2', lo: 53 }, bass: '1/8 5/4 a/4', soft: { brush: '....x.......x...', shaker: 'x...x...x...x...' } },
      B: { chords: 'Bb|Bdim|F|D7|Gm|C7|F|C7', clar: overB, cel: { deg: '8/4 5/4 3/4 5/4', lo: 72 }, nyl: { deg: '1/2 5/2 8/2 5/2 3/2 5/2 8/2 5/2', lo: 53 }, strs: { comp: 'x...............', len: 15, lo: 60 }, bass: '1/8 5/4 a/4', soft: { brush: '....x.......x...', shaker: 'x...x...x...x...' } },
    } },
};

// chocolate rush: extra players for any song, made from its chords. Heard only while audio.rush(true).
const RUSH = { rArp: { ins: 'glass', vol: 0.42, pan: -0.3, rev: 0.25, rush: 1, cut: 2.5 }, rStab: { ins: 'brass', vol: 0.36, pan: 0.3, rev: 0.2, rush: 1 }, rKit: { ins: 'kit', vol: 0.62, rev: 0.14, rush: 1 } };
const RUSH_KIT = { clap: '....x..o....x.x.', hatOpen: '..x...x...x...x.', riq: 'xoxoxoxoxoxoxoxo', kick: 'o...o...o...o...' };
for (const id in SONGS) if (id !== 'over') Object.assign(SONGS[id].ch, RUSH);

// ---------------------------------------------------------------- score -> list of events
const VEL = { X: 1, x: 0.8, o: 0.42 };
export function compile(id) {
  const S = SONGS[id], ev = [], spans = [], [sw, amt] = S.swing, half = sw === 8 ? 0.5 : 0.25; let bar0 = 0, loopBeat = 0, seedN = 7;
  const rand = () => ((seedN = (seedN * 16807) % 2147483647) / 2147483647 - 0.5);
  const warp = (b) => { const p = b / half / 2, i = Math.floor(p), f = p - i; return (i + (f < 0.5 ? f * 2 * amt : amt + (f - 0.5) * 2 * (1 - amt))) * half * 2; };
  const resolve = (n) => { const x = S.sec[n]; return x.base ? { ...resolve(x.base), ...x } : x; };
  S.form.forEach((name, fi) => {
    if (fi === (S.loopFrom ?? 0)) loopBeat = bar0 * 4;
    const sec = resolve(name), bars = sec.bars ?? 8, ch = sec.chords.split('|').map((b) => b.trim().split(/\s+/).map(chord)); if (ch.length !== bars) throw new Error(`${id}.${name}: ${ch.length} chord bars`);
    const at = (bar, st) => { const c = ch[bar % bars]; return c[Math.min(c.length - 1, Math.floor(st / 16 * c.length))]; };
    for (let b = 0; b < bars; b++) ch[b].forEach((c, i) => spans.push({ b: (bar0 + b) * 4 + i * 4 / ch[b].length, pcs: c.iv.map((v) => (v + c.root) % 12) }));
    const push = (c, bar, st, len, n, v, x) => { const b = (bar0 + bar) * 4 + st / 4, t0 = warp(b); ev.push({ b: t0, d: Math.max(0.05, warp(b + len / 4) - t0), g: b, ch: c, n, v: v * (1 + rand() * 0.14), ...x }); };
    for (const [c, def] of Object.entries(S.ch)) {
      const p = sec[c]; if (!p) continue;
      if (def.ins === 'kit') {
        for (let b = 0; b < bars; b++) for (const [k, pat] of Object.entries(b === bars - 1 && p.fill ? { ...p, ...p.fill } : p)) { if (k === 'fill') continue; const bs = pat.split('|'), l = bs[b % bs.length]; if (l.length !== 16) throw new Error(`${id}.${name}.${c}.${k}: "${l}" is ${l.length} steps`); for (let i = 0; i < 16; i++) if (l[i] !== '.') { if (!VEL[l[i]]) throw new Error('drum? ' + l); push(c, b, i, 1, k, VEL[l[i]] * (i % 4 ? 0.92 : 1)); } }
        if (fi) push(c, 0, 0, 1, c === 'drums' || c === 'kit' || c === 'toms' ? 'crash' : 'riq', 0.5); continue;
      }
      if (p.comp) { for (let b = 0; b < bars; b++) { const bs = p.comp.split('|'), l = bs[b % bs.length]; if (l.length !== 16) throw new Error(`${id}.${name}.${c}: "${l}"`); for (let i = 0; i < 16; i++) if (l[i] !== '.') { const { root, iv } = at(b, i), up = (v) => p.lo + ((root + v - p.lo) % 12 + 24) % 12; push(c, b, i, p.len, p.power ? [up(0), up(0) + 7] : [...new Set(iv.map(up))].sort((x, y) => x - y), VEL[l[i]]); } } continue; }
      const src = p.mel ?? p.deg ?? p, degs = p.deg !== undefined || /^\s*(\.\/\d+\s+)*[\da]\//.test(src), rows = src.split('|'), lo = p.lo ?? (c === 'bass' ? 33 : 48); if (!degs && rows.length !== bars) throw new Error(`${id}.${name}.${c}: ${rows.length} bars of melody`);
      for (let b = 0; b < bars; b++) {
        let st = 0; const row = rows[b % rows.length].trim(); for (const w of row.split(/\s+/)) {
          const m = /^(~?)([^/!]+)(!?)\/(\d+)$/.exec(w); if (!m) throw new Error(`${id}.${name}.${c}: token ${w}`); const len = +m[4];
          if (m[2] !== '.') { let n; if (degs) { const { root, iv } = at(b, st), base = lo + ((root - lo) % 12 + 12) % 12, nx = at(b + 1, 0).root; n = m[2] === 'a' ? lo + ((nx - lo) % 12 + 12) % 12 - 1 : base + { 1: 0, 3: iv[1], 5: iv[2], 7: iv[3] ?? 12, 8: 12 }[m[2]]; if (m[2] === 'a' && n < lo) n += 12; } else n = note(m[2]) + (p.tr ?? 0); push(c, b, st, len, n, m[3] ? 1 : st % 8 ? 0.76 : 0.86, m[1] ? { sl: 1 } : undefined); }
          st += len;
        }
        if (st !== 16) throw new Error(`${id}.${name}.${c} bar ${b + 1}: ${st} steps: ${row}`);
      }
    }
    if (S.ch.rArp) for (let b = 0; b < bars; b++) for (let i = 0; i < 16; i++) {
      const { root, iv } = at(b, i), up = (v, lo) => lo + ((root + v - lo) % 12 + 24) % 12, tones = iv.slice(0, 3).map((v) => up(v, 74)).sort((x, y) => x - y), climb = [0, 1, 2, 3, 4, 5, 4, 3][i % 8];
      push('rArp', b, i, 1, tones[climb % 3] + (climb > 2 ? 12 : 0), i % 4 ? 0.6 : 0.9); if ([0, 3, 6, 10, 14].includes(i) && b % 2) push('rStab', b, i, 1.3, iv.slice(0, 3).map((v) => up(v, 67)).sort((x, y) => x - y), 0.75);
      for (const k in RUSH_KIT) if (RUSH_KIT[k][i] !== '.') push('rKit', b, i, 1, k, VEL[RUSH_KIT[k][i]]); if (b % 2 && i === 12) push('rKit', b, i, 1, 'hey', 0.8);
    }
    bar0 += bars;
  });
  ev.sort((a, b) => a.b - b.b); return { id, bpm: S.bpm, beats: bar0 * 4, bars: bar0, loopBeat, ev, spans };
}
