/* 붕어빵과 붕어빵 틀 */
import { T, Kit, clamp, smooth, relief, NOISE, metal, tube, rbox, CYL } from './gfx.js';

/* 옆선. u: 주둥이(0)에서 꼬리 끝(1), 값: 절반 높이 */
const OUT = [[0, 0], [.012, .125], [.045, .245], [.1, .36], [.17, .45], [.26, .525], [.36, .56], [.46, .545], [.56, .475], [.65, .365], [.73, .255], [.79, .22], [.85, .265], [.92, .375], [1, .47]];
const half = u => {
  let i = 1; while (i < OUT.length - 1 && u > OUT[i][0]) i++;
  const [a, b] = [OUT[i - 1], OUT[i]], p = OUT[i - 2] || a, n = OUT[i + 1] || b, h = b[0] - a[0], t = clamp((u - a[0]) / h);
  const m0 = i < 2 ? (b[1] - a[1]) / h * 1.5 : (b[1] - p[1]) / (b[0] - p[0]), m1 = (n[1] - a[1]) / (n[0] - a[0]), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * m0 + (3 * t2 - 2 * t3) * b[1] + (t3 - t2) * h * m1;
};
export const LEN = 1.76, TALL = 1.12;
const X = (u, v) => -.87 + 1.68 * u + .14 * smooth(.76, 1, u) * v * v;
const thick = u => .2 * Math.sqrt(1 - (1 - clamp(u / .2)) ** 2) * (1 - .5 * smooth(.55, .84, u)) * Math.sqrt(1 - clamp((u - .94) / .06) ** 2 * .97);
const uv = (x, y) => [(x + 1) / 2, (y / .625 + 1) / 2];

/* 비늘, 눈, 지느러미 무늬. x -1~1, y -.625~.625 */
function drawRelief(g, w, h) {
  const k = w / 2, px = x => (x + 1) * k, py = y => h / 2 - y * k; g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round';
  const line = (pts, c, lw) => { g.strokeStyle = c; g.lineWidth = lw * k; g.beginPath(); pts.forEach((p, i) => i ? (p.length > 2 ? g.quadraticCurveTo(px(p[0]), py(p[1]), px(p[2]), py(p[3])) : g.lineTo(px(p[0]), py(p[1]))) : g.moveTo(px(p[0]), py(p[1]))); g.stroke(); };
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(px(x), py(y), r * k, 0, 7); g.fill(); };
  const edge = (f, c, lw) => { g.strokeStyle = c; g.lineWidth = lw * k; g.beginPath(); for (let i = 0; i <= 80; i++) { const u = i / 80; g[i ? 'lineTo' : 'moveTo'](px(X(u, f)), py(half(u) * f)); } for (let i = 80; i >= 0; i--) { const u = i / 80; g.lineTo(px(X(u, f)), py(-half(u) * f)); } g.closePath(); g.stroke(); };
  edge(.86, '#5a5a5a', .022); edge(.93, '#a8a8a8', .02);
  /* 비늘 */
  g.save(); g.beginPath(); for (let i = 0; i <= 60; i++) { const u = .3 + i / 60 * .44; g[i ? 'lineTo' : 'moveTo'](px(X(u, .8)), py(half(u) * .76)); } for (let i = 60; i >= 0; i--) { const u = .3 + i / 60 * .44; g.lineTo(px(X(u, .8)), py(-half(u) * .76)); } g.closePath(); g.clip();
  for (let c = 7; c >= 0; c--) for (let r = -4; r <= 4; r++) { const x = -.36 + c * .118, y = (r + (c % 2) / 2) * .168; g.fillStyle = '#8e8e8e'; g.beginPath(); g.arc(px(x), py(y), .098 * k, -1.7, 1.7); g.fill(); g.strokeStyle = '#3c3c3c'; g.lineWidth = .024 * k; g.stroke(); g.strokeStyle = '#b4b4b4'; g.lineWidth = .014 * k; g.beginPath(); g.arc(px(x), py(y), .076 * k, -1.35, 1.35); g.stroke(); }
  g.restore();
  /* 아가미, 가슴지느러미 */
  line([[-.42, .38], [-.27, 0, -.42, -.38]], '#2f2f2f', .036); line([[-.45, .34], [-.32, 0, -.45, -.34]], '#bdbdbd', .024);
  g.fillStyle = '#b8b8b8'; g.beginPath(); g.moveTo(px(-.3), py(-.05)); g.quadraticCurveTo(px(-.05), py(-.03), px(-.04), py(-.21)); g.quadraticCurveTo(px(-.2), py(-.25), px(-.3), py(-.05)); g.fill();
  [[-.08, -.11], [-.08, -.17], [-.12, -.215]].forEach(p => line([[-.26, -.075], p], '#4a4a4a', .016));
  /* 등, 배 지느러미 */
  for (let i = 0; i < 7; i++) { const u = .3 + i * .052, y = half(u); line([[X(u, 0), y * .82], [X(u, 0) + .05, y * .96]], '#454545', .018); if (i > 1 && i < 6) line([[X(u, 0), -y * .82], [X(u, 0) + .05, -y * .96]], '#454545', .018); }
  /* 꼬리 */
  for (let i = -3; i <= 3; i++) line([[.46, i * .042], [.66, i * .075, .88 + Math.abs(i) * .012, i * .122]], '#383838', .024);
  line([[.44, .2], [.4, 0, .44, -.2]], '#444', .03);
  /* 얼굴 */
  dot(-.585, .135, .1, '#4a4a4a'); dot(-.585, .135, .078, '#c8c8c8'); dot(-.585, .135, .05, '#3a3a3a'); dot(-.585, .135, .032, '#e8e8e8');
  line([[-.83, -.06], [-.76, -.15, -.665, -.115]], '#2e2e2e', .028);
}
let REL; const rel = () => REL ??= relief(1024, 640, drawRelief, 5.5, 3);

/* 앞뒷면이 있는 붕어빵. side 속성으로 면마다 따로 익는다 */
function build(U, V) {
  const P = [], N = [], UV = [], I = [], vs = [];
  for (let j = 0; j <= V; j++) { const t = j / V * 2 - 1; vs.push(Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.7)); }
  const pt = (u, v, s) => { const w = 1 + .018 * Math.sin(u * 37) + .014 * Math.sin(u * 71 + v), z = thick(u) * Math.pow(Math.max(0, 1 - Math.abs(v) ** 3.4), .46); return [X(u, v), half(u) * v * (Math.abs(v) > .985 ? w : 1), s * (z + .006)]; };
  for (const s of [1, -1]) {
    const o = P.length / 3;
    for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) {
      const u = (i / U) ** 1.25, v = vs[j], p = pt(u, v, s), e = .004, a = pt(clamp(u + e), v, s), b = pt(clamp(u - e), v, s), c = pt(u, clamp(v + e, -1, 1), s), d = pt(u, clamp(v - e, -1, 1), s);
      const n = new T.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]).cross(new T.Vector3(c[0] - d[0], c[1] - d[1], c[2] - d[2]));
      if (n.lengthSq() < 1e-12) n.set(-1, 0, s * .4); if (n.z * s < 0) n.negate(); n.normalize();
      P.push(...p); N.push(n.x, n.y, n.z); UV.push(...uv(p[0], p[1] * s));
      if (i < U && j < V) { const k = o + i * (V + 1) + j, m = k + V + 1; s > 0 ? I.push(k, m, k + 1, k + 1, m, m + 1) : I.push(k, k + 1, m, k + 1, m + 1, m); }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); return g;
}
let HI, LO, BIG; export const fishGeo = lo => lo === 2 ? BIG ??= build(112, 48) : lo ? LO ??= build(22, 10) : HI ??= build(44, 20);
/* 옆에서 본 한 점: u 주둥이에서 꼬리까지, v 배(-1)에서 등(1), h 절반 두께, e 가장자리까지 거리(바깥이면 음수) */
export function at(x, y) {
  let u = clamp((x + .87) / 1.68), v = 0; for (let i = 0; i < 10; i++) { v = y / Math.max(.004, half(u)); u += (clamp((x + .87 - .14 * smooth(.76, 1, u) * Math.min(1, v * v)) / 1.68) - u) * .8; }
  const H = half(u), w = Math.min(1, Math.abs(y) / Math.max(.004, H)); return { u, v: y / Math.max(.004, H), h: thick(u) * Math.max(0, 1 - w ** 3.4) ** .46 + .006, e: Math.min(H - Math.abs(y), x - X(0, 0) + .02, X(1, Math.min(1, Math.abs(v))) - x) };
}

/* 익는 색: 반죽 → 노릇 → 갈색 → 탄색 */
const RAMP = ['#f1dcb0', '#f3cf88', '#e9a94c', '#c87328', '#8a4416', '#47200d', '#171010'].map(c => new T.Color(c));
/* cut: 물린 자리를 담은 그림(bite.js). 있으면 그 자리를 뚫는다 */
export function fishMat(o = {}, cut) {
  const u = { uA: { value: 0 }, uB: { value: 0 }, uTint: { value: new T.Color('#fff') }, uMix: { value: 0 }, uRamp: { value: RAMP }, uHot: { value: 0 }, uRim: { value: 0 }, uWet: { value: 0 }, uTime: { value: 0 } };
  const m = new T.MeshStandardMaterial({ roughness: .55, normalMap: rel(), normalScale: new T.Vector2(1, 1), ...o });
  if (cut) { m.defines.CUT = 1; Object.assign(u, cut); }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vOP;uniform float uA,uB,uMix,uHot,uRim,uWet,uTime;uniform vec3 uTint,uRamp[7];float gDone;${NOISE}
#ifdef CUT
uniform sampler2D uF;uniform float uD;
#endif
vec3 bake(float d){d=clamp(d,0.,1.8);float q[7];q[0]=0.;q[1]=.35;q[2]=.72;q[3]=1.02;q[4]=1.28;q[5]=1.5;q[6]=1.8;vec3 c=uRamp[0];for(int i=1;i<7;i++)c=mix(c,uRamp[i],smoothstep(q[i-1],q[i],d));return c;}`)
      .replace('#include <map_fragment>', `float side=smoothstep(-.05,.05,vOP.z),q=mix(uB,uA,side),ht=texture2D(normalMap,vNormalMapUv).a;
float nn=vn(vOP.xy*5.+side*7.)*.6+vn(vOP.xy*13.+3.)*.4,ed=1.-smoothstep(.0,.075,abs(vOP.z));
if(uRim>0.){float rw=mix(.012,.2,min(uRim,1.))*(.75+.5*nn);q=max(q,uRim*(1.-smoothstep(rw*.3,rw,abs(vOP.z)))*side);}
gDone=q+(ht-.5)*.62*smoothstep(.15,.7,q)+(nn-.5)*.5*smoothstep(.1,.8,q)+ed*.2*q;
vec3 bk=bake(gDone);diffuseColor.rgb=mix(bk,bk*uTint*1.25,uMix*(1.-smoothstep(1.2,1.6,q)));
if(uWet>.01){vec2 bp=vOP.xy*9.,bi=floor(bp),bf=fract(bp)-.5;float bh=h21(bi+3.),bt=fract(uTime*(.3+.4*bh)+bh*9.),br=(.12+.3*bt)*step(.3,bh),bd=length(bf-(vec2(h21(bi+7.),h21(bi+13.))-.5)*.3),bo=smoothstep(br,br-.1,bd),bn=smoothstep(br-.08,br-.2,bd);diffuseColor.rgb*=1.+((bo-bn)*.1-bn*.2)*uWet*side*(1.-smoothstep(.82,1.,bt))*(1.-smoothstep(.3,.6,q));}
#ifdef CUT
float fd=texture2D(uF,vec2(vOP.x*.5+.5,vOP.y*.8+.5)).r+(vOP.z>0.?0.:uD);if(fd<0.)discard;
diffuseColor.rgb=mix(vec3(.86,.55,.22),diffuseColor.rgb,smoothstep(.002,.02,fd+.012*nn));
#endif`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.28,.62,smoothstep(.0,.6,q))-.12*nn;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*(.10+uHot*.35);');
  };
  m.customProgramCacheKey = () => cut ? 'fishcut' : 'fish'; m.u = u; return m;
}
export const goldMat = () => new T.MeshStandardMaterial({ color: '#ffc02e', metalness: 1, roughness: .24, normalMap: rel(), emissive: '#7a4a00', emissiveIntensity: .5 });

/* ---------- 틀 ---------- */
export const GRID = { 4: [2, 2, 1.42, .985], 6: [3, 2, .95, .8], 9: [3, 3, .95, .655] };
export const spots = n => { const [c, r, w, d] = GRID[n]; return Array.from({ length: n }, (_, i) => [((i % c) - (c - 1) / 2) * w, ((i / c | 0) - (r - 1) / 2) * d]); };
export const scaleOf = n => ({ 4: .69, 6: .468, 9: .455 })[n];
/* 붕어빵 테두리를 한 바퀴 도는 점들. 꼬리 위에서 시작 */
function loop(k = 1, n = 60) {
  const a = []; for (let i = n; i >= 0; i--) a.push([X((i / n) ** 1.3, 1) , half((i / n) ** 1.3)]);
  for (let i = 1; i <= n; i++) a.push([X((i / n) ** 1.3, 1), -half((i / n) ** 1.3)]);
  for (let i = 1; i < 14; i++) { const v = i / 7 - 1; a.push([X(1, v), half(1) * v]); }
  /* 바깥으로 k만큼 벌린다 */
  return a.map((p, i) => { const q = a[(i + a.length - 1) % a.length], r = a[(i + 1) % a.length], tx = r[0] - q[0], ty = r[1] - q[1], l = Math.hypot(tx, ty) || 1; return [p[0] + ty / l * k, p[1] - tx / l * k]; });
}
/* 테두리 띠. t(0~1)를 넣어 한 바퀴 차오르는 빛을 그린다 */
function band(inner, outer, zi, zo) {
  const a = loop(inner), b = loop(outer), n = a.length, P = [], t = [], e = [], I = []; let L = [0];
  for (let i = 1; i <= n; i++) { const p = a[i % n], q = a[i - 1]; L.push(L[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1])); }
  for (let i = 0; i <= n; i++) { const p = a[i % n], q = b[i % n]; P.push(p[0], p[1], zi, q[0], q[1], zo); t.push(L[i] / L[n], L[i] / L[n]); e.push(0, 1); if (i < n) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('t', new T.Float32BufferAttribute(t, 1)); g.setAttribute('e', new T.Float32BufferAttribute(e, 1)); g.setIndex(I); return g;
}
let RING; const ringGeo = () => RING ??= band(-.005, .16, .035, .035);
export function ringMat() {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, blending: T.NormalBlending,
    uniforms: { uP: { value: 0 }, uC: { value: new T.Color('#fff') }, uFull: { value: 0 }, uTime: { value: 0 } },
    vertexShader: 'attribute float t,e;varying float vT,vE;void main(){vT=t;vE=e;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying float vT,vE;uniform float uP,uFull,uTime;uniform vec3 uC;
void main(){float on=max(uFull,1.-smoothstep(uP-.004,uP+.004,vT)),head=exp(-abs(vT-uP)*46.)*(1.-uFull);
float core=smoothstep(.03,.12,vE)*(1.-smoothstep(.34,.44,vE)),gl=pow(1.-vE,2.2);
vec3 c=mix(vec3(.02,.018,.022),uC,on);float a=core*mix(.75,1.,on)+gl*on*(.45+.4*uFull*(.6+.4*sin(uTime*11.)))+head*core*.6;
gl_FragColor=vec4(c*(1.+head*1.4),clamp(a,0.,1.));
#include <colorspace_fragment>
}` });
}
export const ringMesh = () => { const m = new T.Mesh(ringGeo(), ringMat()); m.renderOrder = 2; return m; };

/* 무쇠 판. 붕어빵 모양으로 실제로 파여 있다 */
export function panGeo(n) {
  const [cols, rows, cw, cd] = GRID[n], k = scaleOf(n), P = [], N = [], UV = [], I = [], put = (x, y, z, nx, ny, nz, u) => { P.push(x, y, z); N.push(nx, ny, nz); UV.push(...(u || [0, 0])); return P.length / 3 - 1; };
  const W = cw / 2 / k, H = cd / 2 / k, U = 40, quad = (a, b, c, d) => I.push(a, b, c, c, b, d);
  spots(n).forEach(([ox, oy]) => {
    const g = (x, y, z, nx = 0, ny = 0, nz = 1, u) => put(x * k + ox, y * k - oy, z * k, nx, ny, nz, u);
    /* 평평한 면 */
    for (const s of [1, -1]) { let p = null; for (let i = 0; i <= U; i++) { const u = (i / U) ** 1.3, x = X(u, 1), a = g(x, half(u) * s * 1.02, 0), b = g(x, H * s, 0); if (p) s > 0 ? quad(p[0], a, p[1], b) : quad(p[1], b, p[0], a); p = [a, b]; } }
    { const a = g(-W, -H, 0), b = g(X(0, 0), -H, 0), c = g(-W, H, 0), d = g(X(0, 0), H, 0); quad(a, b, c, d); }
    { let p = null; const add = (x, y) => { const a = g(x, y, 0), b = g(W, y, 0); if (p) quad(p[0], p[1], a, b); p = [a, b]; }; add(X(1, 1), -H); for (let j = 0; j <= 12; j++) { const v = j / 6 - 1; add(X(1, v), half(1) * v * 1.02); } add(X(1, 1), H); }
    /* 파인 곳 */
    const V = 16, o = P.length / 3;
    for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) {
      const u = (i / U) ** 1.3, t = j / V * 2 - 1, v = Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.6), f = (a, b) => [X(a, b), half(a) * b * 1.02, -thick(a) * .95 * Math.pow(Math.max(0, 1 - Math.abs(b) ** 4), .42)];
      const p = f(u, v), e = .006, a = f(clamp(u + e), v), b = f(clamp(u - e), v), c = f(u, clamp(v + e, -1, 1)), d = f(u, clamp(v - e, -1, 1)), nn = new T.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]).cross(new T.Vector3(c[0] - d[0], c[1] - d[1], c[2] - d[2])); if (nn.lengthSq() < 1e-12) nn.set(0, 0, 1); if (nn.z < 0) nn.negate(); nn.normalize();
      g(p[0], p[1], p[2], nn.x, nn.y, nn.z, uv(p[0], p[1])); if (i < U && j < V) { const q = o + i * (V + 1) + j; I.push(q, q + V + 1, q + 1, q + 1, q + V + 1, q + V + 2); }
    }
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); return g;
}
export function pan(n) {
  const [cols, rows, cw, cd] = GRID[n], w = cols * cw, d = rows * cd, G = new T.Group();
  const iron = new T.MeshStandardMaterial({ color: '#4a4650', metalness: .72, roughness: .46, normalMap: rel(), normalScale: new T.Vector2(.8, .8) }), hot = iron.hot = { value: 0 }, mid = { value: n > 4 ? 1 : 0 }, box = { value: new T.Vector2(w / 2, d / 2) };
  /* 연속으로 잘 구우면 틀 안쪽이 달아오른다. 큰 판은 불이 센 가운데가 늘 조금 달아 있다 */
  iron.onBeforeCompile = s => { s.uniforms.uHot = hot; s.uniforms.uMid = mid; s.uniforms.uBox = box; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;uniform float uHot,uMid;uniform vec2 uBox;').replace('#include <emissivemap_fragment>', 'float dp=.06+.94*smoothstep(-.005,-.1,vP.z),md=uMid*smoothstep(.95,.1,length(vP.xy/uBox));totalEmissiveRadiance+=vec3(1.,.2,.03)*(uHot+md*.16)*dp;'); }; iron.customProgramCacheKey = () => 'iron';
  const top = new T.Mesh(panGeo(n), iron); top.geometry.userData.own = 1; top.receiveShadow = true; G.add(top);
  const k = new Kit(), c = '#3b3840', e = .085;
  k.add(rbox(w + e * 2, e, .2, .035), c, { p: [0, d / 2 + e / 2, -.06] }).add(rbox(w + e * 2, e, .2, .035), c, { p: [0, -d / 2 - e / 2, -.06] })
    .add(rbox(e, d + e * 2, .2, .035), c, { p: [w / 2 + e / 2, 0, -.06] }).add(rbox(e, d + e * 2, .2, .035), c, { p: [-w / 2 - e / 2, 0, -.06] }).add(rbox(w + .1, d + .1, .06, .02), '#2a282d', { p: [0, 0, -.2] });
  for (const x of [-1, 1]) for (const y of [-1, 1]) k.add(CYL, '#8b8892', { p: [x * (w / 2 + e / 2), y * (d / 2 + e / 2), .045], s: [.024, .02, .024], r: [Math.PI / 2, 0, 0] });
  G.add(k.mesh(metal({ roughness: .5, metalness: .7 }))); G.iron = iron; G.w = w + e * 2; G.d = d + e * 2; return G;
}
