// Renderer, camera and picture finish. The game and every dev page use this one, so all art is judged in the same light.
import * as THREE from 'three';
import { EffectComposer } from '../../vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '../../vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../../vendor/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from '../../vendor/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from '../../vendor/jsm/postprocessing/OutputPass.js';
import './look.js';

const Finish = {
  uniforms: { tDiffuse: { value: null }, uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uAberr: { value: 0 }, uVig: { value: 0.28 }, uFlour: { value: 0 }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec4 uFlash; uniform float uAberr,uVig,uFlour,uTime; varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){ vec2 d=vUv-.5; float r=dot(d,d); vec3 c;
    if(uAberr>.001){ vec2 o=d*r*uAberr*.12; c=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);} else c=texture2D(tDiffuse,vUv).rgb;
    c*=1.-uVig*smoothstep(.1,.6,r);
    if(uFlour>.001){ float f=n(vUv*5.+uTime*.2)*.6+n(vUv*13.-uTime*.1)*.4; c=mix(c,vec3(1.,.97,.9),clamp(smoothstep(1.-uFlour,1.35-uFlour,f+r*1.2),0.,.92)); }
    gl_FragColor=vec4(mix(c,uFlash.rgb,uFlash.a),1.); }`,
};
/** quality 'high' | 'low'. Low: no bloom, no shadows, pixel ratio 1. */
export function createRender(canvas, quality = 'high') {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality === 'low', powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = quality !== 'low'; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.1, 400);
  camera.position.set(0, 3.7, 6.6); camera.lookAt(0, 1.5, -8);
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: quality === 'low' ? 0 : 4 });
  const composer = new EffectComposer(renderer, rt); composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.45, 0.55, 1.0); composer.addPass(bloom);
  const finish = new ShaderPass(Finish); composer.addPass(new OutputPass()); composer.addPass(finish);
  const fin = finish.uniforms;
  let q = quality;
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, pr = q === 'low' ? 1 : Math.min(devicePixelRatio, 1.75);
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h); bloom.setSize(w * pr / 2, h * pr / 2);
    camera.aspect = w / h; camera.fov = w / h < 1 ? 74 : 62; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();
  return { renderer, scene, camera, composer, bloom, fin, resize, get quality() { return q; },
    setQuality(v) { q = v; bloom.enabled = v !== 'low'; renderer.shadowMap.enabled = v !== 'low'; scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); resize(); },
    render(dt = 0.016) { fin.uTime.value += dt; composer.render(dt); } };
}
/** Plain light rig for dev pages (worlds bring their own in the game). */
export function devLights(scene) {
  scene.background = new THREE.Color(0x6a4b8f); scene.add(new THREE.HemisphereLight(0xfff0dd, 0x6a4b8f, 1.25));
  const s = new THREE.DirectionalLight(0xfff0d0, 2.2); s.position.set(5, 10, 7); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); Object.assign(s.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); s.shadow.camera.updateProjectionMatrix(); s.shadow.bias = -0.0008; s.shadow.normalBias = 0.03; scene.add(s);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(200, 200, 80, 80), new THREE.MeshToonMaterial({ color: 0xb58ad0 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
}
