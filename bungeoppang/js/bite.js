/* 베어 먹는 큰 붕어빵. 물린 자리는 뚫고, 잘린 면에는 껍질과 속을 그린다 */
import { T, Kit, NOISE, clamp, smooth, rand, rbox } from './gfx.js';
import { fishGeo, fishMat, goldMat, at } from './fish.js';

const GW = 288, GH = 180, D = .12, BULGE = .035, BK = -D * .98; // 칸 수, 잘린 면이 비스듬한 정도, 속이 불룩한 정도, 뒷면까지 사라지는 깊이
const px = i => (i + .5) / GW * 2 - 1, py = j => ((j + .5) / GH * 2 - 1) * .625;
/* 붕어빵 안쪽 칸과 부위. 한 번만 계산한다. 1 머리, 2 등, 3 배, 4 꼬리 */
let MAP; const map = () => { if (MAP) return MAP; const e = new Float32Array(GW * GH), z = new Uint8Array(GW * GH); let n = 0; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = px(i), y = py(j), s = at(x, y), k = j * GW + i; e[k] = s.e; if (s.e > 0) { n++; z[k] = zone(x, y, s); } } return MAP = { e, z, n }; };
export const zone = (x, y, s = at(x, y)) => s.u < .27 ? 1 : s.u > .74 ? 4 : y > 0 ? 2 : 3;

/* 속재료마다 잘린 면의 색. a 바탕, b 알갱이, k 알갱이 크기, m 알갱이 양, r 거칠기 */
const CORE = [{ a: '#5b1f1c', b: '#8f3f38', k: 34, m: .55, r: .42 }, { a: '#ffcf45', b: '#fff0a4', k: 9, m: .35, r: .32 }, { a: '#f0a93a', b: '#8d3f8f', k: 13, m: .3, r: .5 }, { a: '#3f2013', b: '#7c4a2c', k: 10, m: .3, r: .34 }, { a: '#c93a22', b: '#ffe08a', k: 17, m: .5, r: .3 }, { a: '#ff9dbb', b: '#fff1f4', k: 10, m: .4, r: .26 }, { a: '#87b84c', b: '#d6ecac', k: 11, m: .35, r: .28 }, { a: '#dff3ff', b: '#ffffff', k: 12, m: .5, r: .2 }];

/* 폭이 좁은 칸을 찾는다. 가장자리에서 T만큼 깊은 곳이 가까이 없으면 좁은 것이다 */
const CELL = 2 / GW, THIN = .085;
function dist(on) { const d = new Float32Array(GW * GH); for (let k = 0; k < d.length; k++) d[k] = on(k) ? 0 : 99; const lo = (k, b, w) => { if (d[b] + w < d[k]) d[k] = d[b] + w; }; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i; if (i) lo(k, k - 1, 1); if (j) { lo(k, k - GW, 1); if (i) lo(k, k - GW - 1, 1.41); if (i < GW - 1) lo(k, k - GW + 1, 1.41); } } for (let j = GH - 1; j >= 0; j--) for (let i = GW - 1; i >= 0; i--) { const k = j * GW + i; if (i < GW - 1) lo(k, k + 1, 1); if (j < GH - 1) { lo(k, k + GW, 1); if (i) lo(k, k + GW - 1, 1.41); if (i < GW - 1) lo(k, k + GW + 1, 1.41); } } return d; }
function slim(on) { const a = dist(k => !on(k)), b = dist(k => a[k] * CELL >= THIN), s = new Uint8Array(a.length); for (let k = 0; k < s.length; k++) s[k] = on(k) && b[k] * CELL > THIN * 1.25 ? 1 : 0; return s; }

export class BiteFish {
  constructor() {
    this.F = new Float32Array(GW * GH); this.half = new Uint16Array(GW * GH); this.tex = new T.DataTexture(this.half, GW, GH, T.RedFormat, T.HalfFloatType); this.tex.minFilter = this.tex.magFilter = T.LinearFilter;
    const cut = { uF: { value: this.tex }, uD: { value: D } }; this.g = new T.Group(); this.skin = fishMat({}, cut); this.gold = null; this.body = new T.Mesh(fishGeo(2), this.skin); this.body.castShadow = this.body.receiveShadow = true;
    const dm = this.dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dm.onBeforeCompile = s => { Object.assign(s.uniforms, cut); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;uniform sampler2D uF;').replace('#include <map_fragment>', 'if(texture2D(uF,vec2(vOP.x*.5+.5,vOP.y*.8+.5)).r<0.)discard;'); }; this.body.customDepthMaterial = dm;
    const u = this.u = { ...cut, uA: { value: new T.Color() }, uB: { value: new T.Color() }, uK: { value: new T.Vector4() }, uGold: { value: 0 } }, m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .8, envMapIntensity: .12 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aux;varying vec4 vX;varying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvX=aux;vOP=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vX;varying vec3 vOP;uniform sampler2D uF;uniform float uD,uGold;uniform vec3 uA,uB;uniform vec4 uK;float gFill,gPore;${NOISE}
float n3(vec3 p){return vn(p.xy+p.z*vec2(.73,-.61));}`)
        .replace('#include <map_fragment>', `float fd=texture2D(uF,vec2(vOP.x*.5+.5,vOP.y*.8+.5)).r;if(vX.y<0.||fd<vX.w-.014)discard;
float n1=n3(vOP*vec3(21.,21.,26.)),n2=n3(vOP*vec3(58.,58.,64.)),dc=min(vX.x-abs(vOP.z),vX.y*.85)+(n1-.5)*.012;
vec3 crust=mix(vec3(.34,.13,.03),vec3(.78,.40,.10),smoothstep(-.004,.018,dc)),crumb=mix(vec3(.88,.50,.15),vec3(1.,.73,.32),smoothstep(.016,.045,dc));
gPore=smoothstep(.55,.75,n2)*.55+smoothstep(.6,.8,n1)*.45;crumb*=mix(vec3(1.),vec3(.72,.56,.40),gPore);vec3 col=mix(crust,crumb,smoothstep(.012,.024,dc));
gFill=smoothstep(.11,.2,vX.z)*smoothstep(.79,.67,vX.z)*smoothstep(.040,.052,dc+(n1-.5)*.02);
float q=n3(vOP*uK.x),g=smoothstep(1.-uK.y-.12,1.-uK.y+.12,q);vec3 fl=mix(uA,uB,g)*(.82+.36*n3(vOP*uK.x*2.3));fl=mix(fl,vec3(1.,.62,.10)*(.8+.5*q),uGold);
diffuseColor.rgb=mix(col,fl,gFill);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.92,uK.z,gFill);')
        .replace('#include <normal_fragment_maps>', `float bh=mix(n3(vOP*46.)*.007-gPore*.006,q*.014,gFill);vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(bh)*r1+dFdy(bh)*r2));`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*mix(.24,.20+uGold*.35,gFill);');
    }; m.customProgramCacheKey = () => 'bitewall'; this.wall = new T.Mesh(new T.BufferGeometry(), m); this.wall.frustumCulled = false; this.wall.receiveShadow = true; this.g.add(this.body, this.wall); this.reset(0);
  }
  /* f: 속재료 번호, mix와 c는 반죽에 도는 색 */
  reset(f, o = {}) {
    this.F.fill(1); this.l = []; this.left = map().n; this.wall.geometry.dispose(); this.wall.geometry = new T.BufferGeometry(); this.wall.visible = false; this.sync(); const c = CORE[f] || CORE[0], u = this.skin.u; u.uA.value = u.uB.value = o.done ?? 1.02; u.uTint.value.set(o.c || '#fff'); u.uMix.value = (o.mix || 0) * .8;
    this.u.uA.value.set(c.a); this.u.uB.value.set(c.b); this.u.uK.value.set(c.k, c.m, c.r, 0); this.u.uGold.value = o.gold ? 1 : 0; if (o.gold) { this.gold ??= goldCut(this.u); this.body.material = this.gold; } else this.body.material = this.skin;
  }
  sync() { const F = this.F, h = this.half; for (let i = 0; i < F.length; i++) h[i] = T.DataUtils.toHalfFloat(clamp(F[i], -4, 4)); this.tex.needsUpdate = true; }
  /* 남은 양 0~1 */
  get rest() { return this.left / map().n; }
  has(x, y) { const i = Math.floor((x + 1) / 2 * GW), j = Math.floor((y / .625 + 1) / 2 * GH); return i >= 0 && j >= 0 && i < GW && j < GH && map().e[j * GW + i] > 0 && this.F[j * GW + i] > 0; }
  /* 누른 곳에서 가장 가까운 남은 자리 */
  near(x, y) { const m = map(), F = this.F; let b = 9, r = null; for (let k = 0; k < F.length; k++) if (m.e[k] > .03 && F[k] > .02) { const i = k % GW, X = px(i), Y = py((k - i) / GW), d = Math.hypot(X - x, Y - y); if (d < b) { b = d; r = [X, Y]; } } return r; }
  /* 부위마다 남은 양(0~1)과, 그 부위 가운데 물기 좋은 자리 */
  zones() { const m = map(), F = this.F, a = [0, 0, 0, 0, 0], b = [0, 0, 0, 0, 0]; for (let k = 0; k < F.length; k += 3) if (m.z[k]) { a[m.z[k]]++; if (F[k] > 0) b[m.z[k]]++; } return a.map((n, i) => n ? b[i] / n : 0); }
  zoneAt(x, y) { return zone(x, y); }
  spot(z) { const m = map(), F = this.F; let x = 0, y = 0, n = 0; for (let k = 0; k < F.length; k += 3) if (m.z[k] === z && F[k] > .03) { x += px(k % GW); y += py(k / GW | 0); n++; } return n ? this.near(x / n, y / n) : null; }
  /* 손으로 잡을 자리: 남은 부분의 왼쪽(-1)이나 오른쪽(1) 아래 끝 */
  edge(d) { const m = map(), F = this.F; let b = -9, r = [d * .5, -.35]; for (let j = 0; j < GH; j += 2) for (let i = 0; i < GW; i += 2) { const k = j * GW + i; if (m.e[k] <= .02 || F[k] <= .02) continue; const x = px(i), y = py(j), v = x * d * .75 - y; if (v > b) { b = v; r = [x, y]; } } return r; }
  /* (x, y)를 한입 문다. 가장자리에서 파고들게 자리를 옮긴다 */
  bite(x, y, r = .325) {
    const m = map(), F = this.F; let b = 9, ex = x, ey = y; for (let k = 0; k < F.length; k++) if (m.e[k] <= 0 || F[k] <= 0) { const i = k % GW, X = px(i), Y = py((k - i) / GW), d = Math.hypot(X - x, Y - y); if (d < b) { b = d; ex = X; ey = Y; } }
    const L = b || 1, nx = (ex - x) / L, ny = (ey - y) / L, mv = Math.max(0, b - r * .5), q = this.ring(x + nx * mv, y + ny * mv, r), n0 = this.left, zs = [0, 0, 0, 0, 0]; this.stamp(q, zs);
    for (let n = 0; n < 3 && this.thin(zs); n++); this.trim(zs); this.sync(); this.build(); return { nx, ny, x: ex, y: ey, cx: q.x, cy: q.y, ate: (n0 - this.left) / m.n, zone: zs.indexOf(Math.max(...zs)) };
  }
  ring(x, y, r) { return { x, y, r, p: rand(6.28), n: Math.max(5, Math.round(r * 27)), w: rand(6.28) }; }
  stamp(q, zs) { const m = map(), F = this.F; this.l.push(q); for (let k = 0; k < F.length; k++) { const i = k % GW, dx = px(i) - q.x, dy = py((k - i) / GW) - q.y, l = Math.hypot(dx, dy); if (l > q.r + .2) continue; const f = l - this.R(q, Math.atan2(dy, dx)); if (f < F[k]) { if (f <= 0 && F[k] > 0 && m.e[k] > 0) zs[m.z[k]]++; F[k] = f; } } }
  /* 새로 생긴 얇은 갈비를 찾아 한입 더 문다. 꼬리 끝처럼 처음부터 얇은 곳은 둔다 */
  thin(zs) {
    const m = map(), F = this.F, s = slim(k => m.e[k] > 0 && F[k] > BK); m.s ??= slim(k => m.e[k] > 0); let l = [], hit = 0; for (let k = 0; k < F.length; k++) if (s[k] && !m.s[k]) l.push(k);
    for (let n = 0; n < 4 && l.length > 30; n++) { const c = l[0], cx = px(c % GW), cy = py(c / GW | 0), g = l.filter(a => Math.hypot(px(a % GW) - cx, py(a / GW | 0) - cy) < .13); let x = 0, y = 0, far = 0; for (const a of g) { x += px(a % GW); y += py(a / GW | 0); } x /= g.length; y /= g.length; for (const a of g) far = Math.max(far, Math.hypot(px(a % GW) - x, py(a / GW | 0) - y)); if (g.length > 24) { this.stamp(this.ring(x, y, clamp(far + D * .8, .15, .25)), zs); hit = 1; } l = l.filter(a => Math.hypot(px(a % GW) - x, py(a / GW | 0) - y) > far + .01); }
    return hit;
  }
  /* 이빨 자국이 난 테두리까지의 거리 */
  R(q, a) { return q.r * (1 + .035 * Math.sin(a * 2 + q.w)) + .032 * Math.abs(Math.sin((a * q.n + q.p) / 2)) ** .8 - .012 + .004 * Math.sin(a * 37 + q.p) + .003 * Math.sin(a * 61 + q.w); }
  /* 떨어져 나간 조각은 함께 먹은 것으로 친다. 너무 조금 남으면 다 먹은 것이다 */
  trim(zs) {
    const m = map(), F = this.F, N = F.length, id = new Int32Array(N), Q = new Int32Array(N); let c = 0, best = 0, bn = 0, all = 0; const nb = [1, -1, GW, -GW], go = (a, d) => { const b = a + d, i = a % GW; return b < 0 || b >= N || (d === 1 && i === GW - 1) || (d === -1 && !i) ? -1 : b; };
    for (let k = 0; k < N; k++) { if (id[k] || m.e[k] <= 0 || F[k] <= BK) continue; c++; let n = 0, h = 0, t = 0; Q[t++] = k; id[k] = c; while (h < t) { const a = Q[h++]; if (F[a] > 0) n++; for (const d of nb) { const b = go(a, d); if (b >= 0 && !id[b] && m.e[b] > 0 && F[b] > BK) { id[b] = c; Q[t++] = b; } } } all += n; if (n > bn) { bn = n; best = c; } }
    if (bn < m.n * .13) { F.fill(-4); this.left = 0; return; }
    /* 조각 둘레의 잘린 면까지 가까운 조각에 딸려 보낸다 */
    if (c > 1) { let h = 0, t = 0; for (let k = 0; k < N; k++) if (id[k]) Q[t++] = k; while (h < t) { const a = Q[h++]; for (const d of nb) { const b = go(a, d); if (b >= 0 && !id[b] && F[b] > -.24) { id[b] = id[a]; Q[t++] = b; } } } for (let k = 0; k < N; k++) if (id[k] && id[k] !== best) { if (F[k] > 0 && m.e[k] > 0) zs[m.z[k]]++; F[k] = -4; } }
    this.left = bn;
  }
  /* 한입의 잘린 면. 한 번만 만들어 둔다 */
  wallOf(q) {
    const A = Math.round(clamp(q.r * 350, 56, 112)), K = 11, W = K + 1, n = (A + 1) * W, P = new Float32Array(n * 3), N = new Float32Array(n * 3), X = new Float32Array(n * 4);
    for (let i = 0; i <= A; i++) for (let j = 0; j <= K; j++) { const a = i / A * Math.PI * 2, t = .5 - .5 * Math.cos(j / K * Math.PI), c = Math.cos(a), s = Math.sin(a), R = this.R(q, a), r0 = Math.max(.012, R - D * t), w = at(q.x + c * r0, q.y + s * r0), z = w.h * (1 - 2 * t), core = smooth(.11, .2, w.u) * smooth(.79, .67, w.u) * smooth(.035, .075, Math.min(w.h - Math.abs(z), w.e * .85)), r = Math.max(.01, r0 - core * BULGE * (1 + .35 * Math.sin(a * 9 + q.w) * Math.sin(t * 5 + q.p))), k = i * W + j; P[k * 3] = q.x + c * r; P[k * 3 + 1] = q.y + s * r; P[k * 3 + 2] = z; X[k * 4] = w.h; X[k * 4 + 1] = w.e; X[k * 4 + 2] = w.u; X[k * 4 + 3] = r - R; }
    const I = [], v = (i, j) => (((i % A) + A) % A) * W + clamp(j, 0, K), e = new T.Vector3(), f = new T.Vector3(); for (let i = 0; i <= A; i++) for (let j = 0; j <= K; j++) { const k = i * W + j, a = v(i + 2, j) * 3, b = v(i - 2, j) * 3, c = v(i, j + 1) * 3, d = v(i, j - 1) * 3, an = i / A * Math.PI * 2; e.set(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]).cross(f.set(P[c] - P[d], P[c + 1] - P[d + 1], P[c + 2] - P[d + 2])); if (e.lengthSq() < 1e-12) e.set(-Math.cos(an), -Math.sin(an), .4); e.normalize(); if (e.x * Math.cos(an) + e.y * Math.sin(an) > 0) e.negate(); N[k * 3] = e.x; N[k * 3 + 1] = e.y; N[k * 3 + 2] = e.z; if (i < A && j < K && Math.max(X[k * 4 + 1], X[(k + 1) * 4 + 1], X[(k + W) * 4 + 1], X[(k + W + 1) * 4 + 1]) > -.004) I.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); }
    return { P, N, X, I };
  }
  build() {
    this.body.visible = this.left > 0; let v = 0, n = 0; for (const q of this.l) { q.w3 ??= this.wallOf(q); v += q.w3.P.length / 3; n += q.w3.I.length; } this.wall.visible = this.left > 0 && n > 0; if (!this.wall.visible) return;
    const P = new Float32Array(v * 3), N = new Float32Array(v * 3), X = new Float32Array(v * 4), I = new Uint32Array(n); let o = 0, k = 0; for (const { w3: w } of this.l) { P.set(w.P, o * 3); N.set(w.N, o * 3); X.set(w.X, o * 4); for (const a of w.I) I[k++] = a + o; o += w.P.length / 3; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('aux', new T.BufferAttribute(X, 4)); g.setIndex(new T.BufferAttribute(I, 1)); this.wall.geometry.dispose(); this.wall.geometry = g;
  }
}
/* 황금 붕어빵도 베어 물 수 있게 */
function goldCut(u) { const m = goldMat(); m.onBeforeCompile = s => { s.uniforms.uF = u.uF; s.uniforms.uD = u.uD; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;uniform sampler2D uF;uniform float uD;').replace('#include <map_fragment>', 'if(texture2D(uF,vec2(vOP.x*.5+.5,vOP.y*.8+.5)).r+(vOP.z>0.?0.:uD)<0.)discard;'); }; m.customProgramCacheKey = () => 'goldcut'; return m; }
