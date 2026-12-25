/* 3D 공용 도구: 도형 합치기, 재질, 텍스처 */
import * as T from '../lib/three.module.min.js';
export { T };

export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
/* 언제나 같은 순서로 나오는 난수. 배경 배치에 쓴다 */
export const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const ease = {
  out: t => 1 - (1 - t) ** 3, in: t => t * t * t, io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2,
  back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  bounce: t => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + .75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + .9375 : n * (t -= 2.625 / d) * t + .984375; } };

/* ---------- 기본 도형 ---------- */
export const SPH = new T.SphereGeometry(1, 24, 17), BALL = new T.SphereGeometry(1, 16, 12);
export const CYL = new T.CylinderGeometry(1, 1, 1, 28), CONE = new T.ConeGeometry(1, 1, 24), DISC = new T.CircleGeometry(1, 32);
export const torus = (r, t, arc = Math.PI * 2, n = 30) => new T.TorusGeometry(r, t, 10, n, arc);
export const caps = (r, l) => new T.CapsuleGeometry(r, l, 8, 18);
export const lathe = (pts, n = 32) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n);
export const tube = (pts, r, n = 24, seg = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, seg);
/* 모서리가 둥근 상자 */
export function rbox(w, h, d, r = .05, n = 3) {
  const g = new T.BoxGeometry(w, h, d, n * 2, n * 2, n * 2), p = g.attributes.position, q = g.attributes.normal, v = new T.Vector3(), c = new T.Vector3();
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, snap = (x, H, R) => { const k = Math.round((x / H + 1) * n) - n; return Math.sign(k) * (Math.abs(k) === n ? R + r : Math.abs(k) === 0 ? 0 : R + r * Math.sin(Math.PI / 2 * (Math.abs(k) - 1) / (n - 1 || 1) * .8)); };
  for (let i = 0; i < p.count; i++) {
    v.set(snap(p.getX(i), w / 2, hx), snap(p.getY(i), h / 2, hy), snap(p.getZ(i), d / 2, hz));
    c.set(clamp(v.x, -hx, hx), clamp(v.y, -hy, hy), clamp(v.z, -hz, hz)); v.sub(c);
    if (v.lengthSq() > 1e-9) v.normalize(); else v.fromBufferAttribute(q, i);
    q.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
  }
  return g;
}

/* ---------- 여러 도형을 색까지 넣어 하나로 합친다. 그리기 호출을 줄이려는 것 ---------- */
const M = new T.Matrix4(), N3 = new T.Matrix3(), V = new T.Vector3(), Q = new T.Quaternion(), EU = new T.Euler(), COL = new T.Color();
export class Kit {
  constructor() { this.l = []; }
  /* col: 색 또는 (x,y,z)=>색. o: p 위치, s 크기, r 회전 */
  add(geo, col, o = {}) {
    const p = o.p || [0, 0, 0], s = o.s === undefined ? [1, 1, 1] : o.s.length ? o.s : [o.s, o.s, o.s], r = o.r || [0, 0, 0];
    const m = new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...s));
    if (o.m) m.premultiply(o.m);
    this.l.push([geo, col, m]); return this;
  }
  /* 좌우 대칭으로 두 개 */
  two(geo, col, o) {
    const p = o.p, r = o.r || [0, 0, 0];
    this.add(geo, col, o); return this.add(geo, col, { ...o, p: [-p[0], p[1], p[2]], r: [r[0], -r[1], -r[2]] });
  }
  geo() {
    let nv = 0, ni = 0;
    for (const [g] of this.l) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let a = 0, b = 0;
    for (const [g, col, m] of this.l) {
      const p = g.attributes.position, n = g.attributes.normal, flip = m.determinant() < 0; N3.getNormalMatrix(m);
      const fn = typeof col === 'function'; if (!fn) COL.set(col);
      for (let i = 0; i < p.count; i++) {
        V.fromBufferAttribute(p, i).applyMatrix4(m); V.toArray(P, (a + i) * 3);
        if (fn) COL.set(col(V.x, V.y, V.z)); COL.toArray(C, (a + i) * 3);
        V.fromBufferAttribute(n, i).applyMatrix3(N3).normalize().toArray(N, (a + i) * 3);
      }
      const c = g.index ? g.index.count : p.count, at = i => g.index ? g.index.getX(i) : i;
      for (let i = 0; i < c; i += 3) { I[b++] = a + at(i); I[b++] = a + at(i + (flip ? 2 : 1)); I[b++] = a + at(i + (flip ? 1 : 2)); }
      a += p.count;
    }
    const o = new T.BufferGeometry();
    o.setAttribute('position', new T.BufferAttribute(P, 3)); o.setAttribute('normal', new T.BufferAttribute(N, 3)); o.setAttribute('color', new T.BufferAttribute(C, 3)); o.setIndex(new T.BufferAttribute(I, 1));
    return o;
  }
  mesh(mat, shadow = 3) { const m = new T.Mesh(this.geo(), mat); m.geometry.userData.own = 1; m.castShadow = !!(shadow & 1); m.receiveShadow = !!(shadow & 2); return m; }
}

/* 더 쓰지 않는 도형의 메모리를 비운다. 함께 쓰는 도형은 남긴다 */
export const drop = g => { g.traverse(o => { if (o.geometry?.userData.own) o.geometry.dispose(); if (o.material?.userData.own) { o.material.map?.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); }); g.clear(); return g; };

/* ---------- 재질 ---------- */
export const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
/* 양모 펠트 느낌: 가장자리가 보송하게 밝아지고 표면에 잔결이 있다 */
export function felt(o = {}, rim = .6, rimCol = '#ffe9d2') {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, ...o });
  const u = { uRim: { value: rim }, uRimC: { value: new T.Color(rimCol) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;uniform float uRim;uniform vec3 uRimC;' + NOISE)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat fz=vn(vOP.xy*70.+vOP.z*41.)*.6+vn(vOP.zy*38.+vOP.x*27.)*.4;diffuseColor.rgb*=.87+.24*fz;')
      .replace('#include <opaque_fragment>', 'float rm=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.4);outgoingLight+=(diffuseColor.rgb*.75+.06)*uRimC*rm*uRim*(.75+.5*fz);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'felt'; m.rim = u.uRim;
  return m;
}
export const paint = (o = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: 0, ...o });
export const metal = (o = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .9, ...o });
export const glow = (o = {}) => new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, ...o });

/* ---------- 텍스처 ---------- */
export function canvas(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; Object.assign(t, o); return t;
}
export const softDot = (() => { let t; return () => t ??= canvas(128, 128, (g, w) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,255,255,.55)'); r.addColorStop(.6, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }); })();
export function halo(col, size, op = .8) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: softDot(), color: col, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, toneMapped: false }));
  s.scale.setScalar(size); return s;
}
/* 회색 그림(밝을수록 튀어나옴)을 노멀맵으로. 알파에는 높이를 넣는다 */
export function relief(w, h, draw, k = 3, blur = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); draw(g, w, h);
  const s = g.getImageData(0, 0, w, h).data; let a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = s[i * 4] / 255;
  for (let n = 0; n < blur; n++) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; b[i] = (a[i] * 2 + a[y * w + Math.max(0, x - 1)] + a[y * w + Math.min(w - 1, x + 1)]) / 4; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; a[i] = (b[i] * 2 + b[Math.max(0, y - 1) * w + x] + b[Math.min(h - 1, y + 1) * w + x]) / 4; }
  }
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, dx = (a[y * w + Math.min(w - 1, x + 1)] - a[y * w + Math.max(0, x - 1)]) * k, dy = (a[Math.max(0, y - 1) * w + x] - a[Math.min(h - 1, y + 1) * w + x]) * k;
    const l = 1 / Math.hypot(dx, dy, 1), j = ((h - 1 - y) * w + x) * 4;
    d[j] = (-dx * l * .5 + .5) * 255; d[j + 1] = (-dy * l * .5 + .5) * 255; d[j + 2] = (l * .5 + .5) * 255; d[j + 3] = a[i] * 255;
  }
  const t = new T.DataTexture(d, w, h, T.RGBAFormat); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
