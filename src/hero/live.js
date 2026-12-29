// A geometry that is filled again and again on the live hero. It keeps its buffers, so changing the look never leaks.
import * as THREE from 'three';
import { HC, max } from './geo.js';

const SIZE = { position: 3, normal: 3, uv: 2, color: 3, skinIndex: 4, skinWeight: 4 };
export function liveGeometry(names) {
  const geo = new THREE.BufferGeometry(); let capV = 0, capI = 0; const o = { s: 1, d: 0 };
  const grow = (v, i) => { if (v > capV) { geo.dispose(); capV = Math.ceil(v * 1.25) + 64; for (const n of names) geo.setAttribute(n, new THREE.BufferAttribute(n === 'skinIndex' ? new Uint16Array(capV * 4) : new Float32Array(capV * SIZE[n]), SIZE[n]).setUsage(THREE.DynamicDrawUsage)); }
    if (i > capI) { geo.dispose(); capI = Math.ceil(i * 1.25) + 192; geo.setIndex(new THREE.BufferAttribute(new Uint32Array(capI), 1).setUsage(THREE.DynamicDrawUsage)); } };
  return { geo,
    /** parts: [{g, warp, paint}]. warp = widen with the face; paint(array, from, count) = change the colours in place */
    fill(parts) {
      parts = parts.filter((p) => p?.g); let nv = 0, ni = 0; for (const { g } of parts) { nv += g.attributes.position.count; ni += g.index.count; } grow(max(nv, 3), max(ni, 3)); const I = geo.index.array; let v = 0, k = 0;
      for (const { g, warp, paint } of parts) { const n = g.attributes.position.count, ix = g.index.array;
        for (const name of names) { const a = geo.attributes[name].array, src = g.attributes[name], z = SIZE[name]; if (src) a.set(src.array, v * z); else a.fill(1, v * z, (v + n) * z); if (name === 'color' && paint) paint(a, v, n); }
        for (let i = 0; i < ix.length; i++) I[k + i] = ix[i] + v;
        if (warp && !warp.none) { const P = geo.attributes.position.array, N = geo.attributes.normal?.array; for (let i = v * 3, e = (v + n) * 3; i < e; i += 3) { const y = P[i + 1] - HC.y, x = P[i]; warp.at(y, o); P[i] = x * o.s; P[i + 1] += (y > 0 ? y : max(y, -.284)) * warp.tall; if (N) { const a = N[i] / o.s, b = N[i + 1] - N[i] * x * o.d / o.s, c = N[i + 2], L = Math.hypot(a, b, c) || 1; N[i] = a / L; N[i + 1] = b / L; N[i + 2] = c / L; } } }
        v += n; k += ix.length; }
      for (const n of names) { const a = geo.attributes[n]; a.clearUpdateRanges(); a.addUpdateRange(0, nv * SIZE[n]); a.needsUpdate = true; } geo.index.clearUpdateRanges(); geo.index.addUpdateRange(0, ni); geo.index.needsUpdate = true; geo.setDrawRange(0, ni); geo.userData.n = ni; return geo;
    },
    dispose() { geo.dispose(); } };
}
/** hair is built with r = dark to middle, g = shine, b = kind; here it gets its colours */
export const paintHair = (C, tie) => (a, v, n) => { const [D, M, S] = C.hair, P = C.part; for (let i = v * 3, e = (v + n) * 3; i < e; i += 3) { const r = a[i], g = a[i + 1], b = a[i + 2]; let x, y, z;
  if (b > 2.5) { x = tie.r; y = tie.g; z = tie.b; } else if (b > .5) { const t = b - 1; x = P.r + (M.r - P.r) * t; y = P.g + (M.g - P.g) * t; z = P.b + (M.b - P.b) * t; } else { x = D.r + (M.r - D.r) * r; y = D.g + (M.g - D.g) * r; z = D.b + (M.b - D.b) * r; x += (S.r - x) * g; y += (S.g - y) * g; z += (S.b - z) * g; }
  a[i] = x; a[i + 1] = y; a[i + 2] = z; } };
