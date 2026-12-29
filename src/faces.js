// Reads a face from a picture, all of it in this browser: nothing is sent anywhere. MediaPipe finds 478 points on each face and the hair;
// the rest is measuring. The tool and its models (about 8 MB) load only when somebody picks a photo.
let tools = null; const at = (f) => new URL('../vendor/faces/' + f, import.meta.url).href, bytes = async (f) => { const r = await fetch(at(f)); if (!r.ok) throw new Error(f + ' ' + r.status); return new Uint8Array(await r.arrayBuffer()); };
export function load() { return tools ??= start().catch((e) => { tools = null; throw e; }); }
async function start() {
  const [{ FaceLandmarker, ImageSegmenter }, face, hair] = await Promise.all([import('../vendor/faces/vision.js'), bytes('face_landmarker.task'), bytes('hair_segmenter.tflite')]), set = { wasmLoaderPath: at('vision_wasm_internal.js'), wasmBinaryPath: at('vision_wasm_internal.wasm') };
  const f = await FaceLandmarker.createFromOptions(set, { baseOptions: { modelAssetBuffer: face, delegate: 'CPU' }, runningMode: 'IMAGE', numFaces: 12, minFaceDetectionConfidence: 0.5 });
  const h = await ImageSegmenter.createFromOptions(set, { baseOptions: { modelAssetBuffer: hair, delegate: 'CPU' }, runningMode: 'IMAGE', outputCategoryMask: false, outputConfidenceMasks: true }); return { f, h };
}
/** A square piece of a picture, `size` pixels wide; white outside the picture. */
export function piece(img, x, y, side, size) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.imageSmoothingQuality = 'high'; g.drawImage(img, (-x * size) / side, (-y * size) / side, (img.width * size) / side, (img.height * size) / side); return c; }
const rest = () => new Promise((r) => setTimeout(r)); // lets the waiting screen move between two heavy steps
const boxOf = (pts) => { let l = 1e9, t = 1e9, r = -1e9, b = -1e9; for (const p of pts) { l = Math.min(l, p.x); r = Math.max(r, p.x); t = Math.min(t, p.y); b = Math.max(b, p.y); } return { x: l, y: t, w: r - l, h: b - t }; };
/** All faces: [{x, y, w, h}] in pixels, left to right. The finder misses faces that are small in the picture, so parts of it are searched too. */
export async function findFaces(img) {
  const { f } = await load(), W = img.width, H = img.height, big = Math.max(W, H), found = [];
  const look = async (x, y, side) => { await rest(); for (const l of f.detect(piece(img, x, y, side, 768)).faceLandmarks) { const b = boxOf(l.map((p) => ({ x: x + p.x * side, y: y + p.y * side }))); const cx = b.x + b.w / 2, cy = b.y + b.h / 2; if (cx < 0 || cy < 0 || cx > W || cy > H) continue; if (!found.some((o) => Math.abs(o.x + o.w / 2 - cx) < Math.max(o.w, b.w) * 0.6 && Math.abs(o.y + o.h / 2 - cy) < Math.max(o.h, b.h) * 0.6)) found.push(b); } };
  await look((W - big) / 2, (H - big) / 2, big); const top = Math.max(0, ...found.map((b) => b.h));
  if (top < big * 0.22) for (const n of [2, 4]) { const side = big / n, step = side / 2; for (let y = 0; y < Math.max(1, H - step); y += step) for (let x = 0; x < Math.max(1, W - step); x += step) await look(Math.min(x, Math.max(0, W - side)), Math.min(y, Math.max(0, H - side)), side); if (n === 2 && found.length === 1 && found[0].h > big * 0.12) break; }
  return found.sort((a, b) => a.x - b.x);
}
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], bright = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
/** Everything measured on one face (box in pixels of the picture, a canvas), or null: {r: proportions, wide, skin, white, brow, iris, hair}. */
export async function measure(img, box) {
  const { f, h } = await load(), N = 768, side = box.h * 3, x0 = box.x + box.w / 2 - side / 2, y0 = box.y + box.h / 2 - side * 0.45, c = piece(img, x0, y0, side, N), g = c.getContext('2d'); await rest();
  const near = box.h * 1.7, xf = box.x + box.w / 2 - near / 2, yf = box.y + box.h / 2 - near / 2, fc = piece(img, xf, yf, near, N), fine = fc.getContext('2d').getImageData(0, 0, N, N).data;
  const all = f.detect(fc).faceLandmarks; if (!all.length) return null; const dist2 = (l) => (l[1].x - 0.5) ** 2 + (l[1].y - 0.5) ** 2, P = all.sort((a, b) => dist2(a) - dist2(b))[0].map((p) => [p.x * N, p.y * N, p.z * N]);
  const d = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1], P[a][2] - P[b][2]), tall = d(10, 152), wide = d(234, 454), up = [0, 1, 2].map((i) => (P[10][i] - P[152][i]) / tall), high = (a, b) => up.reduce((s, u, i) => s + u * (P[a][i] - P[b][i]), 0);
  const both = (fn) => (fn(0) + fn(1)) / 2, L = [33, 133, 159, 145, 105, 52, 107, 70], R = [263, 362, 386, 374, 334, 282, 336, 300], e = (i) => [L, R][i];
  const r = {
    faceWidth: wide / tall, jaw: d(172, 397) / wide, eyeSize: both((i) => d(e(i)[0], e(i)[1]) * 0.6 + d(e(i)[2], e(i)[3])) / wide, eyeTilt: both((i) => high(e(i)[0], e(i)[1]) / d(e(i)[0], e(i)[1])),
    browArch: both((i) => (high(e(i)[4], e(i)[6]) + high(e(i)[4], e(i)[7])) / 2 / d(e(i)[6], e(i)[7])), noseLength: d(168, 2) / tall, noseWidth: d(129, 358) / wide, mouthWidth: d(61, 291) / wide,
  };
  const px = (x, y) => { const i = (Math.round(Math.min(N - 1, Math.max(0, y))) * N + Math.round(Math.min(N - 1, Math.max(0, x)))) * 4; return [fine[i], fine[i + 1], fine[i + 2]]; };
  const patch = (x, y, s) => { const out = []; for (let j = -s; j <= s; j++) for (let i = -s; i <= s; i++) out.push(px(x + i, y + j)); return out; }, colour = (list) => [0, 1, 2].map((k) => mid(list.map((q) => q[k])));
  const s = Math.round(wide * 0.035), some15 = [50, 280, 117, 346, 205, 425, 101, 330, 151, 108, 337, 123, 352, 187, 411].flatMap((i) => patch(P[i][0], P[i][1], s)).sort((a, b) => bright(a) - bright(b)), skin = colour(some15.slice(some15.length * 0.45, some15.length * 0.55)), lit = Math.max(1, bright(skin));
  // the white of the eye: the brightest part between the lids
  const eye = []; for (const [out, inn, top, low] of [L, R]) for (let t = 0.12; t < 0.9; t += 0.02) for (let v = -0.35; v <= 0.35; v += 0.07) eye.push(px(P[out][0] + (P[inn][0] - P[out][0]) * t, P[out][1] + (P[inn][1] - P[out][1]) * t + v * (P[low][1] - P[top][1]))); eye.sort((a, b) => bright(b) - bright(a)); const white = colour(eye.slice(eye.length * 0.05, eye.length * 0.2));
  // brows: how much of the way from the eyelid to the forehead is dark
  const brow = both((i) => { const dir = [-up[0], -up[1]], from = e(i)[4], n = 40, reach = tall * 0.13; let dark = 0; for (let k = 0; k < n; k++) { const t = (k / n - 0.45) * reach, q = bright(px(P[from][0] + dir[0] * t, P[from][1] + dir[1] * t)); if (q < lit * 0.74) dark++; } return (dark / n) * reach / tall; }); r.browThick = brow; const hairs = [52, 105, 282, 334].flatMap((i) => patch(P[i][0], P[i][1], s >> 1)).sort((a, b) => bright(a) - bright(b)), browColour = colour(hairs.slice(0, Math.max(9, hairs.length >> 2)));
  const iris = [[468, 469, 471], [473, 474, 476]].map(([m, a, b]) => { const rad = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]) / 2, list = []; for (let k = 0; k < 64; k++) { const w = (k / 64) * 6.283; if (Math.abs(Math.sin(w)) > 0.75) continue; for (const q of [0.55, 0.68, 0.8]) list.push(px(P[m][0] + Math.cos(w) * rad * q, P[m][1] + Math.sin(w) * rad * q)); } return colour(list); });
  // hair: a map of the wider piece, and the face put into it
  await rest(); const res = h.segment(c), masks = res.confidenceMasks, m = masks[masks.length - 1], M = m.width, map = Float32Array.from(m.getAsFloat32Array()), data = g.getImageData(0, 0, N, N).data; res.close?.();
  const q = near / side, X = (x) => ((xf - x0) / side + (x / N) * q) * M, Y = (y) => ((yf - y0) / side + (y / N) * q) * M, face = { l: X(Math.min(P[234][0], P[454][0])), r: X(Math.max(P[234][0], P[454][0])), t: Y(P[10][1]), b: Y(P[152][1]) }, fh = face.b - face.t, fw = face.r - face.l;
  const part = (x1, y1, x2, y2) => { let n = 0, hit = 0; for (let y = Math.max(0, Math.round(y1)); y < Math.min(M, y2); y++) for (let x = Math.max(0, Math.round(x1)); x < Math.min(M, x2); x++) { n++; if (map[y * M + x] > 0.5) hit++; } return n ? hit / n : 0; };
  const hair = { top: part(face.l + fw * 0.15, face.t - fh * 0.3, face.r - fw * 0.15, face.t + fh * 0.03), high: part(face.l + fw * 0.2, face.t - fh * 0.62, face.r - fw * 0.2, face.t - fh * 0.32), ear: part(face.l - fw * 0.3, face.t + fh * 0.35, face.l, face.b - fh * 0.1) / 2 + part(face.r, face.t + fh * 0.35, face.r + fw * 0.3, face.b - fh * 0.1) / 2, neck: part(face.l - fw * 0.4, face.b, face.l + fw * 0.1, face.b + fh * 0.25) / 2 + part(face.r - fw * 0.1, face.b, face.r + fw * 0.4, face.b + fh * 0.25) / 2, low: part(face.l - fw * 0.4, face.b + fh * 0.32, face.r + fw * 0.4, face.b + fh * 0.6), side: part(face.l - fw * 0.55, face.t - fh * 0.1, face.l - fw * 0.12, face.t + fh * 0.6) / 2 + part(face.r + fw * 0.12, face.t - fh * 0.1, face.r + fw * 0.55, face.t + fh * 0.6) / 2 };
  const strands = [], k = N / M; const lum = (x, y) => { const i = (y * N + x) * 4; return data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11; };
  for (let y = 4; y < N - 4; y += 3) for (let x = 4; x < N - 4; x += 3) { const v = map[Math.min(M - 1, Math.floor(y / k)) * M + Math.min(M - 1, Math.floor(x / k))]; if (v < 0.85) continue; const i = (y * N + x) * 4; strands.push([data[i], data[i + 1], data[i + 2]]); }
  strands.sort((a, b) => bright(a) - bright(b)); const some = strands.slice(Math.floor(strands.length * 0.35), Math.floor(strands.length * 0.75)); hair.colour = some.length > 40 ? colour(some) : null;
  // how much the strands run one way, block by block: straight hair about 0.6, wavy 0.4, tight curls under 0.3
  const ways = [], B = Math.max(10, Math.round(fw * k * 0.09)), inHair = (x, y) => map[Math.min(M - 1, Math.floor(y / k)) * M + Math.min(M - 1, Math.floor(x / k))] >= 0.8;
  for (let by = B; by < N - B * 2; by += B) for (let bx = B; bx < N - B * 2; bx += B) {
    if (![[0, 0], [B, 0], [0, B], [B, B]].every(([i, j]) => inHair(bx + i, by + j))) continue; let xx = 0, yy = 0, xy = 0;
    for (let y = by; y < by + B; y++) for (let x = bx; x < bx + B; x++) { const gx = lum(x + 1, y) - lum(x - 1, y), gy = lum(x, y + 1) - lum(x, y - 1); xx += gx * gx; yy += gy * gy; xy += gx * gy; } if ((xx + yy) / (B * B) >= 12) ways.push(Math.hypot(xx - yy, 2 * xy) / (xx + yy));
  }
  hair.straight = ways.length ? mid(ways) : 0.6; hair.blocks = ways.length;
  return { r, wide, skin, white, brow: browColour, iris, hair };
}
