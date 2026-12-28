// Scenery workshop. A Kit bakes many small coloured shapes into two meshes: `solid` (toon + self-lit parts, one atlas) and `air` (soft glows, light shafts, blob shadows).
// Author everything for the RIGHT side (x > 0 = away from the track, z from 0 to -LEN). With flip=true the kit mirrors it for the left side and keeps text readable.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../../vendor/jsm/geometries/RoundedBoxGeometry.js';
import { toon, canvasTex } from '../shared/look.js';

export const LEN = 24, SLOTS = 6;
const col = () => new THREE.Color();
/** Shared by every scenery material. uS = sky colours from the horizon up; distant things melt into exactly this gradient. */
export const U = { uT: { value: 0 }, uPulse: { value: 0 }, uDist: { value: 0 }, uS: { value: [col(), col(), col(), col()] }, uMood: { value: new THREE.Vector3(1, 1, 1) } };
export const SKY_GLSL = `uniform vec3 uS[4];
vec3 skyG(float s){ vec3 c=mix(uS[0],uS[1],smoothstep(-.13,.05,s)); c=mix(c,uS[2],smoothstep(.02,.26,s)); return mix(c,uS[3],smoothstep(.17,.5,s)); }\n`;

export function rng(seed) { let a = seed * 7919 + 13; const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.r = (a1, b) => a1 + (b - a1) * f(); f.pick = (arr) => arr[Math.floor(f() * arr.length)]; return f; }

// ---------- materials
const VERT_HEAD = 'attribute vec4 aFx; varying float vGl; varying vec3 vDir; uniform float uT, uPulse, uLift;\n';
const MOVE = `#include <begin_vertex>
vGl = aFx.x; transformed.y += uLift*smoothstep(.2, 5.5, position.y); transformed.x += sin(uT*1.4+aFx.z)*aFx.y; transformed.z += cos(uT*1.1+aFx.z)*aFx.y*.6;`;
const SINK = `#include <project_vertex>
{ float sd = max(0., -mvPosition.z - 88.) / 26.; mvPosition.y -= sd*sd*9.; gl_Position = projectionMatrix * mvPosition; }`;
const DIR = '#include <fog_vertex>\nvDir = (vec4(mvPosition.xyz,0.)*viewMatrix).xyz;';
const slope = 'vDir.y/max(.01,length(vDir.xz))';
const wire = (s, lift) => Object.assign(s.uniforms, U, { uLift: lift ?? NOLIFT });
const NOLIFT = { value: 0 }; // things over the track share one { value } and rise when a boss comes

/** Lit scenery. far: things that never scroll (landmarks): fogScale < 1 and no sinking at the horizon. */
export function solidMat(map, { far = false, fogScale = 1, rim = 0.22, rimColor = 0xb8c4ff, lift } = {}) {
  const m = toon(0xffffff, { own: true, map, vertexColors: true, rim, rimColor }), prev = m.onBeforeCompile, fs = fogScale.toFixed(3);
  m.onBeforeCompile = (s) => { prev(s); wire(s, lift);
    s.vertexShader = VERT_HEAD + s.vertexShader.replace('#include <begin_vertex>', MOVE + `
      if (aFx.x > .5) vColor.rgb *= 1. + aFx.w*(sin(uT*3.1+aFx.z)*.35 + uPulse*.6 - .15); else transformed.y += aFx.w*(abs(sin(uT*4.1+aFx.z))*.7+uPulse*.3);`).replace('#include <fog_vertex>', DIR);
    if (!far) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', SINK);
    s.fragmentShader = 'varying float vGl; varying vec3 vDir; uniform vec3 uMood;\n' + SKY_GLSL + s.fragmentShader
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight*uMood, diffuseColor.rgb, vGl);\n#include <opaque_fragment>')
      .replace('#include <fog_fragment>', `float ff = smoothstep(fogNear, fogFar, vFogDepth)*${fs}*(1.-.3*vGl*(1.-smoothstep(80.,108.,vFogDepth))); gl_FragColor.rgb = mix(gl_FragColor.rgb, skyG(${slope}), ff);`);
  };
  m.customProgramCacheKey = () => 'wsolid' + far + fs + (rim > 0); return m;
}
/** The world upside down under a wet or polished floor: unlit, dimmer. */
export function mirrorMat(map, dim = 0.7) {
  const m = new THREE.MeshBasicMaterial({ map, vertexColors: true }), d = dim.toFixed(2);
  m.onBeforeCompile = (s) => { wire(s);
    s.vertexShader = VERT_HEAD + s.vertexShader.replace('#include <begin_vertex>', MOVE + 'if (aFx.x < .5) transformed.y += aFx.w*(abs(sin(uT*4.1+aFx.z))*.7+uPulse*.3); transformed.x += sin(transformed.y*3.1+uT*1.7+aFx.z)*.07;').replace('#include <fog_vertex>', DIR).replace('#include <project_vertex>', SINK);
    s.fragmentShader = 'varying float vGl; varying vec3 vDir; uniform vec3 uMood;\n' + SKY_GLSL + s.fragmentShader
      .replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, vMapUv, 3.2);')
      .replace('#include <opaque_fragment>', `outgoingLight *= mix(uMood*${d}, vec3(1.), vGl);\n#include <opaque_fragment>`)
      .replace('#include <fog_fragment>', `float ms = ${slope}; if (ms < -.15) ms = -ms - .27; gl_FragColor.rgb = mix(gl_FragColor.rgb, skyG(ms), smoothstep(16., 43., vFogDepth));`);
  };
  m.customProgramCacheKey = () => 'wmirror' + d; return m;
}
/** Soft light and soft shadow in one pass: colour is added, alpha darkens. */
export function airMat({ far = false, lift } = {}) {
  const m = new THREE.MeshBasicMaterial({ map: fxAtlas(), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (s) => { wire(s, lift);
    s.vertexShader = VERT_HEAD + s.vertexShader.replace('#include <begin_vertex>', MOVE + 'vColor.rgb *= 1. + aFx.w*(sin(uT*2.3+aFx.z)*.4 + uPulse*.7 - .2);').replace('#include <fog_vertex>', DIR);
    if (!far) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', SINK);
    s.fragmentShader = 'varying float vGl; varying vec3 vDir;\n' + s.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', 'diffuseColor *= vColor * texture2D(map, vMapUv).r;')
      .replace('#include <fog_fragment>', (far ? '' : 'gl_FragColor *= 1.-smoothstep(fogNear*.4, fogFar, vFogDepth);') + 'gl_FragColor *= mix(1., smoothstep(6., 20., vFogDepth), vGl);');
  };
  m.customProgramCacheKey = () => 'wair' + far; return m;
}
/** Floor strip that scrolls with uDist. mode: 'matte' | 'wet' (alpha of the texture lets the mirror world through) | 'disco'. */
export function floorMesh({ w, x = 0, y = 0, tile, tex, mode = 'matte', segX = 2, color = 0xffffff, order = -5, tileX = w }) {
  const g = new THREE.PlaneGeometry(w, 156, segX, 64); g.rotateX(-Math.PI / 2); g.translate(x, y, -66);
  const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x) / tileX + 0.5, -p.getZ(i) / tile);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8;
  const see = mode !== 'matte', m = toon(color, { own: true, map: tex, rim: 0, transparent: see });
  m.onBeforeCompile = (s) => { wire(s);
    s.vertexShader = 'varying vec3 vDir; varying vec2 vG; uniform float uDist;\n' + s.vertexShader.replace('#include <fog_vertex>', DIR + '\nvG = vec2(position.x, uDist - position.z);');
    s.fragmentShader = 'varying vec3 vDir; varying vec2 vG; uniform float uT, uPulse; uniform vec3 uMood;\n' + SKY_GLSL + s.fragmentShader
      .replace('#include <opaque_fragment>', `${mode === 'wet' && w > 20 ? 'if (abs(vG.x) < 3.68) discard;' : ''} outgoingLight *= mix(vec3(1.), uMood, .6);
        ${mode === 'disco' ? `vec2 q = vG/1.1 + vec2(3.,0.); vec2 id = floor(q), f = fract(q)-.5; float on = step(abs(vG.x), 3.3);
        float h = fract(sin(dot(id, vec2(12.9898,78.233)))*43758.5), h2 = fract(h*57.31);
        float wave = .5+.5*sin(uT*2.2 + h*6.283 + id.y*.55); float lit = on*smoothstep(.55,.1,max(abs(f.x),abs(f.y)))*(.16+.5*wave*wave)*(.6+.7*uPulse);
        vec3 dc = mix(vec3(.10,.12,.85), vec3(.75,.05,.62), h2); dc = mix(dc, vec3(.03,.5,.75), step(.8,h)); outgoingLight += dc*lit*.85; diffuseColor.a = mix(diffuseColor.a, 1., lit*.5);` : ''}
        ${see ? 'diffuseColor.a *= 1. - .38*smoothstep(8., 55., vFogDepth);' : ''}
        #include <opaque_fragment>`)
      .replace('#include <fog_fragment>', `float ff = smoothstep(fogNear, fogFar, vFogDepth); gl_FragColor.rgb = mix(gl_FragColor.rgb, skyG(${slope}), ff); ${see ? 'gl_FragColor.a = mix(gl_FragColor.a, 1., ff);' : ''}`);
  };
  m.customProgramCacheKey = () => 'wfloor' + mode + (w > 20);
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = order; o.frustumCulled = false;
  o.userData.scroll = (dist) => { tex.offset.y = (dist / tile) % 1; }; return o;
}

/** Painted sky dome. Below the horizon it shows its own reflection, for the wet floors. */
export function skyMesh() {
  const u = { ...U, uGlow: { value: new THREE.Vector4(0, 0, 0.3, 0) }, uGlowC: { value: col() }, uStars: { value: 0 }, uCloud: { value: new THREE.Vector4(1, 1, 1, 0) }, uYaw: { value: 0 } };
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=(projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.)).xyww; gl_Position.z*=.99999; }',
    fragmentShader: SKY_GLSL + `varying vec3 vP; uniform vec4 uGlow,uCloud; uniform vec3 uGlowC,uMood; uniform float uStars,uT,uYaw;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+7.)*.15+n(p*8.7)*.08;}
    void main(){ vec3 d=normalize(vP); float s=d.y/length(d.xz); if(s<-.15) s=-s-.27; float az=atan(d.x,-d.z)+uYaw;
      vec3 c=skyG(s); vec2 g=vec2(az-uGlow.x,s-uGlow.y); c+=uGlowC*uGlow.w*exp(-dot(g,g*vec2(1.,1.6))/(uGlow.z*uGlow.z));
      if(uCloud.w>0.){ float k=fb(vec2(az*3.+uT*.008,s*11.+az)); float k2=fb(vec2(az*3.+uT*.008+.12,s*11.+az+.35)); float a=smoothstep(.48,.72,k)*uCloud.w*smoothstep(-.12,.06,s)*smoothstep(.75,.25,s); c=mix(c,uCloud.rgb*(.75+1.1*clamp(k-k2+.25,0.,1.)),a); }
      if(uStars>0.){ for(int i=0;i<2;i++){ float z=i==0?46.:90.; vec2 q=vec2(az,s)*z, id=floor(q); float r=h(id+float(i)*17.); if(r>.86){ vec2 o=vec2(h(id+3.),h(id+9.))*.7+.15; float dd=length(fract(q)-o); c+=mix(vec3(.75,.85,1.),vec3(1.,.85,.65),h(id+5.))*smoothstep(i==0?.1:.13,.0,dd)*(i==0?1.7:.8)*(.65+.35*sin(uT*2.5+r*90.))*uStars*smoothstep(.0,.22,s); } }
        float mw=exp(-pow((s-.55-az*.55)/.16,2.)); c+=vec3(.38,.25,.5)*mw*fb(vec2(az,s)*9.)*.45*uStars; }
      c*=mix(vec3(1.),uMood,.55); c+=(h(gl_FragCoord.xy+fract(uT))-.5)/200.; gl_FragColor=vec4(max(c,0.),1.); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(100, 24, 16), m); o.renderOrder = 100; /* last of the solid things: only the open pixels are painted */ o.frustumCulled = false; return o;
}
/** Drifting specks (dust, petals, embers) that also scroll with the world. */
export function dustMesh({ n = 260, color = 0xffd9a0, size = 0.09, fall = 0, box = [9, 9, 56], bright = 1.6 }) {
  const r = rng(77), p = new Float32Array(n * 3), k = new Float32Array(n), c = new Float32Array(n * 3), cs = [].concat(color).map((x) => new THREE.Color(x));
  for (let i = 0; i < n; i++) { p.set([r.r(-box[0], box[0]), r() * box[1], r() * box[2]], i * 3); k[i] = r(); const q = r.pick(cs); c.set([q.r * bright, q.g * bright, q.b * bright], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.BufferAttribute(k, 1)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const m = new THREE.PointsMaterial({ size, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: softTex() });
  m.onBeforeCompile = (s) => { wire(s);
    s.vertexShader = 'attribute float aK; uniform float uT, uDist; varying float vA;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position; transformed.z = mod(position.z + uDist, ${box[2].toFixed(1)}) - ${(box[2] - 4).toFixed(1)};
      transformed.x += sin(uT*(.3+aK)+aK*40.)*.7; transformed.y = mod(position.y ${fall ? `- uT*${fall.toFixed(2)}*(.6+aK)` : ''} + sin(uT*(.4+aK*.5)+aK*20.)*.5, ${box[1].toFixed(1)}) + .2; vA = (.45+.55*sin(uT*(1.+aK*2.)+aK*60.));`)
      .replace('gl_PointSize = size;', 'gl_PointSize = size*(.5+aK);');
    s.fragmentShader = 'varying float vA;\n' + s.fragmentShader.replace('#include <fog_fragment>', 'gl_FragColor.a *= vA*(1.-smoothstep(30.,52.,vFogDepth))*smoothstep(2.,5.,vFogDepth);'); };
  m.customProgramCacheKey = () => 'wdust' + fall + box; const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = -3; return o;
}

// ---------- soft shapes atlas: 4 x 2 cells
const FX = ['soft', 'shaft', 'streak', 'steam', 'flare', 'disc', 'shadow', 'beam']; let _fx, _soft;
function fxAtlas() { if (_fx) return _fx;
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), im = x.createImageData(512, 256), r = rng(5), pf = Array.from({ length: 9 }, () => [r.r(0.3, 0.7), r.r(0.3, 0.7), r.r(0.12, 0.24)]);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 512; i++) { const cell = Math.floor(i / 128) + 4 * Math.floor(j / 128), u = ((i % 128) + 0.5) / 128, v = ((j % 128) + 0.5) / 128, dx = u * 2 - 1, dy = v * 2 - 1, d = Math.hypot(dx, dy); let a = 0;
    const edge = Math.min(1, (1 - Math.abs(dx)) * 8) * Math.min(1, (1 - Math.abs(dy)) * 8);
    if (cell === 0) a = Math.max(0, Math.exp(-d * d * 4.2) - 0.015); else if (cell === 1) { const w = 0.3 + 0.68 * v; a = Math.max(0, 1 - Math.abs(dx) / w) ** 1.1 * (1 - v) ** 1.25 * Math.min(1, v * 14); }
    else if (cell === 2) a = Math.exp(-dx * dx * 9) * Math.sin(Math.PI * v) ** 1.2; else if (cell === 3) { for (const [px, py, pr] of pf) a += Math.exp(-((u - px) ** 2 + (v - py) ** 2) / (pr * pr)) * 0.28; a = Math.min(1, a) * Math.max(0, 1 - d) ** 0.6; }
    else if (cell === 4) a = Math.min(1, Math.exp(-Math.abs(dx) * 26) * Math.exp(-Math.abs(dy) * 4.5) + Math.exp(-Math.abs(dy) * 26) * Math.exp(-Math.abs(dx) * 4.5) + Math.exp(-d * d * 30)) * edge; else if (cell === 5) a = d < 0.86 ? 1 : Math.max(0, 1 - (d - 0.86) / 0.1);
    else if (cell === 6) a = Math.max(0, 1 - d) ** 0.8 * Math.min(1, (1 - d) * 3); else a = Math.max(0, 1 - Math.abs(dx) / (0.12 + 0.8 * v)) * (1 - v) ** 0.8;
    const o = (j * 512 + i) * 4, b = Math.max(0, Math.min(255, a * 255)); im.data[o] = im.data[o + 1] = im.data[o + 2] = b; im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); _fx = new THREE.CanvasTexture(c); _fx.generateMipmaps = false; _fx.minFilter = THREE.LinearFilter; return _fx; }
export function softTex() { return (_soft ??= canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.3, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); })); }

/** Picture atlas for one world. cells: {name: [w, h, draw(ctx,w,h)]} in pixels. Cell 'white' is always there. */
export function atlas(W, H, cells) {
  const rects = {}, P = 4; let x = 0, y = 0, row = 0; const jobs = [['white', [16, 16, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); }]], ...Object.entries(cells)].sort((a, b) => b[1][1] - a[1][1]);
  const tex = canvasTex(W, H, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
    for (const [n, [w, h, draw]] of jobs) { if (x + w + 2 * P > W) { x = 0; y += row; row = 0; } if (y + h + 2 * P > H) console.warn('atlas full', n);
      c.save(); c.beginPath(); c.rect(x, y, w + 2 * P, h + 2 * P); c.clip(); c.translate(x + P, y + P); draw(c, w, h); c.restore(); rects[n] = [(x + P + 1) / W, 1 - (y + P + h - 1) / H, (x + P + w - 1) / W, 1 - (y + P + 1) / H]; x += w + 2 * P; row = Math.max(row, h + 2 * P); } });
  return { tex, rects };
}

// ---------- shapes (cached by arguments)
const shapes = new Map(), memo = (n, f) => (...a) => { const k = n + a.join(); if (!shapes.has(k)) shapes.set(k, f(...a)); return shapes.get(k); };
const V = (a) => new THREE.Vector3(...a);
export const G = {
  box: memo('box', (w, h, d, sz = 1) => new THREE.BoxGeometry(w, h, d, 1, 1, sz)),
  rbox: memo('rbox', (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 1, r)),
  cyl: memo('cyl', (a, b, h, s = 14, open = false, hs = 1) => new THREE.CylinderGeometry(a, b, h, s, hs, open)),
  sph: memo('sph', (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b)),
  dome: memo('dome', (r, a = 16, b = 6) => new THREE.SphereGeometry(r, a, b, 0, 6.2832, 0, 1.5708)),
  tor: memo('tor', (R, r, a = 8, b = 20, arc = 6.2832) => new THREE.TorusGeometry(R, r, a, b, arc)),
  cap: memo('cap', (r, h, a = 4, b = 10) => new THREE.CapsuleGeometry(r, h, a, b)),
  pln: memo('pln', (w, h, a = 1, b = 1) => new THREE.PlaneGeometry(w, h, a, b)),
  circ: memo('circ', (r, s = 20) => new THREE.CircleGeometry(r, s)),
  cone: memo('cone', (r, h, s = 12) => new THREE.ConeGeometry(r, h, s)),
};
/** pts: [[r,y],...] turned around y. Sharp corners: repeat the point. */
export const lathe = (pts, seg = 18) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
export const tube = (pts, r, seg = 16, rs = 6, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V), closed), seg, r, rs, closed);
/** A tube whose radius follows rad(t 0..1), along path(t)->[x,y,z] in the xy plane mostly. Bread is made of these. */
export function sausage(path, rad, seg = 24, rs = 10) {
  const g = new THREE.BufferGeometry(), P = [], uv = [], I = [], a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i <= seg; i++) { const u = i / seg; a.set(...path(Math.max(0, u - 0.01))); b.set(...path(Math.min(1, u + 0.01))); t.subVectors(b, a).normalize(); n.crossVectors(z, t).normalize(); const c = path(u), r = rad(u), bi = new THREE.Vector3().crossVectors(t, n);
    for (let j = 0; j <= rs; j++) { const w = (j / rs) * 6.2832, cs = Math.cos(w) * r, sn = Math.sin(w) * r; P.push(c[0] + n.x * cs + bi.x * sn, c[1] + n.y * cs + bi.y * sn, c[2] + n.z * cs + bi.z * sn); uv.push(u, j / rs); if (i < seg && j < rs) { const o = i * (rs + 1) + j; I.push(o, o + rs + 1, o + 1, o + 1, o + rs + 1, o + rs + 2); } } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals();
  const no = g.attributes.normal, p = g.attributes.position; g.computeBoundingBox(); // outward check on one ring in the middle
  const k = Math.floor(seg / 2) * (rs + 1), c = path(Math.floor(seg / 2) / seg); if ((p.getX(k) - c[0]) * no.getX(k) + (p.getY(k) - c[1]) * no.getY(k) + (p.getZ(k) - c[2]) * no.getZ(k) < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); for (let i = 0; i < no.array.length; i++) no.array[i] *= -1; }
  return g;
}
const cC = new Map(), C = (h) => { if (h?.isColor) return h; if (!cC.has(h)) cC.set(h, new THREE.Color(h)); return cC.get(h); };
export const mix = (a, b, t) => new THREE.Color().lerpColors(C(a), C(b), t);

// ---------- the baker
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3(), _c = new THREE.Color();
const buf = () => ({ P: [], N: [], T: [], C: [], F: [], I: [], S: [], J: [] });
export class Kit {
  constructor(rects = { white: [0, 0, 0, 0] }, flip = false) { this.R = rects; this.flip = flip; this.solid = buf(); this.air = buf(); this.lights = []; this.amb = [1, 1, 1]; this.M = new THREE.Matrix4(); this.stack = []; }
  /** Everything put inside fn is moved, turned (ry) and scaled together. */
  at(x, y, z, ry, s, fn) { this.stack.push(this.M.clone()); this.M.multiply(_m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s))); fn(this); this.M = this.stack.pop(); return this; }
  /** o: rx ry rz, s (number or [x,y,z]), c2 (colour at the foot), cf(v,n,u)->Color, cell, text (never mirrored), g = self-lit strength, sway + piv (y it hangs from), ph, b (bounce, or twinkle when self-lit), rep (cell from texture stays, no use here) */
  put(geo, color, x = 0, y = 0, z = 0, o = {}) {
    const B = this.solid, s = o.s ?? 1; _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s)).premultiply(this.M); _nm.getNormalMatrix(_m);
    const p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv, base = B.P.length / 3, r = this.R[o.cell ?? 'white'] ?? this.R.white, one = !o.cell, fx = this.flip ? -1 : 1, turn = o.text && this.flip, k = o.g ?? 0; if (!geo.boundingBox) geo.computeBoundingBox();
    const y0 = geo.boundingBox.min.y, yh = Math.max(1e-4, geo.boundingBox.max.y - y0), a = C(color), b = o.c2 !== undefined ? C(o.c2) : null, ph = o.ph ?? 0, wu = (r[0] + r[2]) / 2, wv = (r[1] + r[3]) / 2;
    for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i); _n.fromBufferAttribute(n, i); const uu = u ? u.getX(i) : 0, vv = u ? u.getY(i) : 0;
      if (o.cf) _c.copy(o.cf(_v, _n, uu, vv)); else if (b) _c.lerpColors(b, a, (_v.y - y0) / yh); else _c.copy(a); if (k) _c.multiplyScalar(k);
      _v.applyMatrix4(_m); _n.applyMatrix3(_nm).normalize(); B.P.push(_v.x * fx, _v.y, _v.z); B.N.push(_n.x * fx, _n.y, _n.z); B.C.push(_c.r, _c.g, _c.b);
      if (one) B.T.push(wu, wv); else { const q = turn ? 1 - uu : uu; B.T.push(r[0] + (r[2] - r[0]) * q, r[1] + (r[3] - r[1]) * vv); }
      B.S.push(o.seam ? 1 : 0); B.F.push(k ? 1 : 0, o.sway ? o.sway * Math.min(1.5, Math.abs((o.piv ?? _v.y + 1) - _v.y)) : 0, ph, o.b ?? 0); }
    const ix = geo.index, cnt = ix ? ix.count : p.count, mir = this.flip !== _m.determinant() < 0; for (let i = 0; i < cnt; i += 3) { const A = base + (ix ? ix.getX(i) : i), Bb = base + (ix ? ix.getX(i + 1) : i + 1), D = base + (ix ? ix.getX(i + 2) : i + 2); const t = mir ? [A, D, Bb] : [A, Bb, D]; B.I.push(...t); if (!o.nm) B.J.push(...t); }
    return this;
  }
  /** Soft card. o: cell, rx ry rz, a (darkness 0..1), near (1 = fades out close to the camera), sway piv ph, b (beat). Facing +z; `floor` for one lying down. */
  card(x, y, z, w, h, color, k = 1, o = {}) {
    const B = this.air, seg = o.seg ?? (o.floor ? Math.max(1, Math.ceil(h / 2.5)) : 1), g = G.pln(1, 1, 1, seg), i0 = FX.indexOf(o.cell ?? 'soft'), u0 = (i0 % 4) / 4 + 0.004, v0 = 1 - (Math.floor(i0 / 4) + 1) / 2 + 0.008; _c.copy(C(color)).multiplyScalar(k);
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set((o.rx ?? 0) - (o.floor ? Math.PI / 2 : 0), o.ry ?? 0, o.rz ?? 0)), _s.set(w, h, 1)).premultiply(this.M);
    const p = g.attributes.position, u = g.attributes.uv, base = B.P.length / 3, fx = this.flip ? -1 : 1;
    for (let i = 0; i < p.count; i++) { _v.fromBufferAttribute(p, i).applyMatrix4(_m); B.P.push(_v.x * fx, _v.y, _v.z); B.T.push(u0 + u.getX(i) * 0.242, v0 + u.getY(i) * 0.484); B.C.push(_c.r, _c.g, _c.b, o.a ?? 0); B.F.push(o.near ?? 0, o.sway ? o.sway * Math.abs((o.piv ?? _v.y + 1) - _v.y) : 0, o.ph ?? 0, o.b ?? 0); }
    for (let i = 0; i < g.index.count; i++) B.I.push(base + g.index.getX(i)); return this;
  }
  pool(x, z, w, d, color, k, o = {}) { return this.card(x, o.y ?? 0.035, z, w, d, color, k, { floor: true, ...o }); }
  shadow(x, z, w, d = w, a = 0.55, y = 0.025) { return this.card(x, y, z, w, d, 0x05020f, 1, { floor: true, cell: 'shadow', a }); }
  /** A lamp that is baked into the colours of everything near it, in this kit. */
  light(x, y, z, color, power, radius) { _v.set(x, y, z).applyMatrix4(this.M); this.lights.push([_v.x * (this.flip ? -1 : 1), _v.y, _v.z, C(color), power, radius]); return this; }
  done() {
    const B = this.solid, { P, N, C: K, F } = B;
    for (let i = 0; i < P.length / 3; i++) { if (F[i * 4]) continue; let [r, g, b] = this.amb; const e = B.S[i] ? Math.min(1, Math.max(0, Math.min(-P[i * 3 + 2], LEN + P[i * 3 + 2]) / 3)) : 1; for (const [x, y, z, c, w, R] of this.lights) { const dx = x - P[i * 3], dy = y - P[i * 3 + 1], dz = z - P[i * 3 + 2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > R * R) continue; const d = Math.sqrt(d2), f = (1 - d / R) ** 1.6 * w * e * (0.35 + 0.65 * Math.max(0, (dx * N[i * 3] + dy * N[i * 3 + 1] + dz * N[i * 3 + 2]) / (d + 1e-3))); r += c.r * f; g += c.g * f; b += c.b * f; } K[i * 3] *= r; K[i * 3 + 1] *= g; K[i * 3 + 2] *= b; }
    const mk = (q, cs) => { if (!q.I.length) return null; const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', f(q.P, 3)); if (q.N.length) g.setAttribute('normal', f(q.N, 3)); g.setAttribute('uv', f(q.T, 2)); g.setAttribute('color', f(q.C, cs)); g.setAttribute('aFx', f(q.F, 4)); g.setIndex(q.P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(q.I, 1) : new THREE.Uint16BufferAttribute(q.I, 1)); return g; };
    const out = { solid: mk(this.solid, 3), air: mk(this.air, 4), mirror: null };
    if (out.solid) { const m = out.mirror = new THREE.BufferGeometry(); for (const n of ['position', 'uv', 'color', 'aFx']) m.setAttribute(n, out.solid.attributes[n]); m.setIndex(P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(B.J, 1) : new THREE.Uint16BufferAttribute(B.J, 1)); } this.solid = this.air = null; return out;
  }
}

/** A row of recycled chunks. variants: [{solid, air}]. Chunk n always gets the same variant, so a distance always looks the same. */
export class Row {
  constructor(parent, variants, mats, { seed = 1, slots = SLOTS, mirror = null, mirrorTo = -36, avoid = null } = {}) {
    this.avoid = avoid; // the row across the street: never the same piece on both sides
    this.v = variants; this.n = slots; this.mirrorTo = mirrorTo; this.mirrorOn = !!mirror; this.seq = []; this.r = rng(seed); this.slot = [];
    for (let i = 0; i < slots; i++) { const g = new THREE.Group(); const mk = (m, o, gm) => { const x = new THREE.Mesh(gm, m); x.frustumCulled = false; x.renderOrder = o; g.add(x); return x; };
      const s = { g, id: null, solid: mk(mats.solid, 0, variants[0].solid), air: mk(mats.air, -4, variants[0].air), mir: mirror && mk(mirror, 0.5, variants[0].mirror) }; s.solid.receiveShadow = false; if (s.mir) s.mir.scale.y = -1; parent.add(g); this.slot.push(s); }
  }
  variant(n) { const V = this.v.length; while (this.seq.length <= n) { const k = this.seq.length, across = this.avoid?.variant(k); let c; do c = Math.floor(this.r() * V); while (V > 2 && (c === this.seq[k - 1] || (V > 3 && (c === this.seq[k - 2] || c === across)))); this.seq.push(c); } return this.seq[n]; }
  update(dist) {
    const first = Math.ceil((dist - 9) / LEN - 1);
    for (let n = first; n < first + this.n; n++) { const s = this.slot[((n % this.n) + this.n) % this.n];
      if (s.id !== n) { s.id = n; const v = this.v[this.variant(n + 2)]; s.solid.visible = !!v.solid; s.air.visible = !!v.air; if (v.solid) { s.solid.geometry = v.solid; if (s.mir) s.mir.geometry = v.mirror; } if (v.air) s.air.geometry = v.air; }
      s.g.position.z = dist - n * LEN; if (s.mir) s.mir.visible = this.mirrorOn && s.solid.visible && s.g.position.z > this.mirrorTo; }
  }
}
