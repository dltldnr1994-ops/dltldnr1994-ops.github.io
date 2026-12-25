/* 직접 굽는 화면: 노점 안쪽에서 손님을 바라본다 */
import { T, Kit, felt, paint, metal, SPH, BALL, CYL, torus, rbox, lathe, tube, canvas, drop, clamp, lerp, smooth, rand, ease } from './gfx.js';
import { fishGeo, fishMat, goldMat, ringMesh, pan, spots, scaleOf, GRID } from './fish.js';
import { animal } from './animals.js';
import { Backdrop, TOWNS } from './town.js';
import { Puffs, Weather } from './fx.js';
import { lamps } from './deco.js';

export const THEMES = {
  red: { a: '#d8402c', b: '#fff0d8', w: '#a5663a', l: '#ffb45e' }, navy: { a: '#2c4a86', b: '#f4efe2', w: '#8d5f41', l: '#ffd08a' }, mint: { a: '#2f9d86', b: '#fdf6e3', w: '#b57a4a', l: '#ffc879' },
  pink: { a: '#ef86a4', b: '#fff6f2', w: '#c08a68', l: '#ffb9a0' }, xmas: { a: '#b3262f', b: '#1f6b46', w: '#8a4f2f', l: '#ffd25e' }, gold: { a: '#e0a021', b: '#fff7dc', w: '#7a4a2c', l: '#ffdf8a' }, moon: { a: '#4a3c8f', b: '#ffeeb4', w: '#74609c', l: '#ffe9a0' } };
const wood = canvas(512, 512, (g, w, h) => {
  for (let i = 0; i < 6; i++) { const y = i * h / 6, v = [96, 104, 92, 100, 90, 98][i]; g.fillStyle = `rgb(${v + 118},${v + 62},${v + 14})`; g.fillRect(0, y, w, h / 6); for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(90,45,18,${.05 + Math.random() * .13})`; g.lineWidth = .6 + Math.random() * 1.8; g.beginPath(); const a = y + Math.random() * h / 6; g.moveTo(0, a); g.bezierCurveTo(w * .3, a + rand(-7, 7), w * .6, a + rand(-7, 7), w, a + rand(-3, 3)); g.stroke(); } g.fillStyle = 'rgba(45,20,8,.55)'; g.fillRect(0, y, w, 2.5); g.fillStyle = 'rgba(255,225,180,.22)'; g.fillRect(0, y + 2.5, w, 2); }
}, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping });
const SLOT = [-1.36, 0, 1.36], SZ = -2.1, SY = .3, CS = 1.2, PZ = .72, TILT = .3, RZ = -.98;

/* 어묵 꼬치: 접어서 꿴 모양. 색은 익은 정도에 따라 곱한다 */
let skG; export const skewer = () => { if (skG) return skG; const k = new Kit(); for (let i = 0; i < 6; i++) k.add(rbox(.2 - (i === 5 ? .03 : 0), .052, .125, .022), '#fff', { p: [i % 2 ? .012 : -.012, .05 + i * .052, 0], r: [0, 0, i % 2 ? .26 : -.26] }); k.add(BALL, '#ffe9c0', { p: [0, .385, 0], s: [.05, .025, .045] }).add(CYL, '#ecd3a4', { p: [0, .38, 0], s: [.0115, .82, .0115] }); return skG = k.mesh(paint()).geometry; };
/* 국물이 담긴 네모 냄비. w: 가로 */
export function potKit(w = .74, d = .56) {
  const k = new Kit(), c = '#d3d7df'; for (const z of [-1, 1]) k.add(rbox(w, .46, .035, .015), c, { p: [0, .37, z * d / 2] }).add(rbox(w + .05, .035, .06, .015), '#eef0f5', { p: [0, .6, z * d / 2] }); for (const x of [-1, 1]) k.add(rbox(.035, .46, d, .015), c, { p: [x * w / 2, .37, 0] }).add(rbox(.06, .035, d + .05, .015), '#eef0f5', { p: [x * w / 2, .6, 0] }).add(torus(.075, .016, Math.PI, 14), '#aeb3bf', { p: [x * (w / 2 + .02), .47, 0], r: [0, Math.PI / 2, x * -Math.PI / 2] }); return k;
}
export function brothKit(w = .7, d = .52) {
  const k = new Kit(); k.add(rbox(w, .03, d, .01), '#e0a24a', { p: [0, .5, 0] }).add(CYL, '#f7efd8', { p: [-w * .3, .513, d * .3], s: [.075, .03, .075], r: [.12, 0, .1] }).add(CYL, '#f7efd8', { p: [w * .34, .513, -d * .22], s: [.06, .03, .06], r: [-.1, 0, .1] }); for (let i = 0; i < 9; i++) { const a = i * 2.4; k.add(torus(.017, .007, Math.PI * 2, 8), i % 2 ? '#5fa544' : '#8cc66a', { p: [Math.cos(a) * w * .36 * ((i % 4) / 6 + .4), .52, Math.sin(a) * d * .4], r: [Math.PI / 2, 0, 0] }); } return k;
}
/* 붕어빵 두 마리가 든 종이봉투 */
export function paperBag() {
    const g = new T.Group(), k = new Kit(); k.add(rbox(.4, .4, .2, .03), '#f3dfb8').add(rbox(.405, .1, .205, .02), '#d8402c', { p: [0, -.06, 0] }); g.add(k.mesh(paint({ roughness: .9 }))); const fm = fishMat(); fm.u.uA.value = fm.u.uB.value = 1; for (const [x, z, r] of [[-.08, .02, 1.75], [.08, -.03, 1.4]]) { const f = new T.Mesh(fishGeo(1), fm); f.castShadow = true; f.position.set(x, .21, z); f.rotation.set(0, .2, -r); f.scale.setScalar(.2); g.add(f); } return g;
  }
export class Counter {
  constructor(r, env) {
    this.r = r; const s = this.s = new T.Scene(); s.environment = env; s.environmentIntensity = .5; this.cam = new T.PerspectiveCamera(50, .5, .1, 60); this.tw = []; this.t = 0; this.fever = 0;
    this.bd = new Backdrop(r); s.add(this.bd.view); this.wx = new Weather(); s.add(this.wx.m);
    this.puff = new Puffs(90, false); this.spark = new Puffs(110, true); s.add(this.puff.m, this.spark.m);
    this.hemi = new T.HemisphereLight('#8fa6f5', '#8a5a40', 1.1); s.add(this.hemi);
    const k = this.key = new T.SpotLight('#ffd2a0', 105, 18, .95, .7, 2); k.position.set(.7, 4.6, 2.2); k.target.position.set(0, 0, -.7); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.camera.near = 1.5; k.shadow.camera.far = 11; k.shadow.bias = -.0008; k.shadow.normalBias = .02; k.shadow.radius = 3; s.add(k, k.target);
    this.rim = new T.DirectionalLight('#9db6ff', 1.7); this.rim.position.set(-2.4, 3.4, -5); s.add(this.rim);
    this.fire = new T.PointLight('#ff7a30', 5, 5, 1.8); this.fire.position.set(0, 1.5, -.35); s.add(this.fire);
    this.mats = { a: paint({ roughness: .8 }), wood: new T.MeshStandardMaterial({ map: wood, roughness: .62 }) };
    this.build(); this.seats = [null, null, null]; this.bag = paperBag();
  }
  build() {
    const s = this.s, top = new T.Mesh(rbox(8, .3, 7.4, .06), this.mats.wood); top.position.set(0, -.15, 2.05); top.receiveShadow = true; s.add(top); const uv = top.geometry.attributes.uv, p = top.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) * .3, p.getZ(i) * .3); this.top = top;
    const k = new Kit(); k.add(rbox(7, .13, .17, .05), '#c98a58', { p: [0, .035, -1.62] }).add(rbox(7, 1.2, .1, .03), '#7a3d24', { p: [0, -.72, -1.66] }); this.rail = k.mesh(paint({ roughness: .7 })); s.add(this.rail);
    /* 주전자 */
    const y = new Kit(), g = '#f2b52c'; y.add(lathe([[0, 0], [.3, 0], [.36, .05], [.385, .16], [.36, .3], [.27, .42], [.19, .47], [.19, .5], [0, .5]]), g).add(lathe([[0, .1], [.09, .09], [.17, .05], [.2, 0], [0, 0]]), '#ffd05a', { p: [0, .49, 0] }).add(BALL, '#4a2a1a', { p: [0, .62, 0], s: .045 }).add(tube([[.3, .16, 0], [.48, .2, 0], [.56, .36, 0], [.68, .46, 0]], .055, 16, 10), g).add(torus(.3, .022, Math.PI, 24), '#5a3420', { p: [0, .42, 0], s: [1, 1.1, 1] });
    this.kettle = y.mesh(metal({ roughness: .3, metalness: .85 })); this.kettle.scale.setScalar(.86); this.kHome = [1.62, .0, -.62]; this.kettle.position.set(...this.kHome); this.kettle.rotation.y = 2.4; s.add(this.kettle);
    this.stream = new T.Mesh(new T.CylinderGeometry(.028, .045, 1, 10), new T.MeshStandardMaterial({ color: '#ffeec4', roughness: .25, emissive: '#6b5530', emissiveIntensity: .4 })); this.stream.visible = false; s.add(this.stream);
    /* 천막 */
    this.awn = new T.Group(); s.add(this.awn); this.act = new T.Group(); s.add(this.act); // 손님, 봉투, 날아가는 붕어빵
    const wire = q => [lerp(-3, 3, q), 2.95 - .22 * (1 - Math.abs(((q * 3) % 1) * 2 - 1) ** 2), -1.35]; const c = new Kit(); for (let i = 0; i < 3; i++) { const a = i / 3, z = (i + 1) / 3; c.add(tube([wire(a + .001), wire(a + 1 / 12), wire(a + 1 / 6), wire(a + 1 / 4), wire(z - .001)], .012, 20, 6), '#2a1a16'); }
    this.pts = Array.from({ length: 10 }, (_, i) => wire((i + .5) / 10));
    s.add(c.mesh(paint(), 0)); const post = new Kit(); post.two(CYL, '#8a5230', { p: [2.42, 1.1, -1.5], s: [.075, 4.4, .075] }); s.add(post.mesh(paint({ roughness: .7 }), 1));
    /* 식힘대 */
    this.rack = new T.Group(); this.rack.position.set(0, .2, RZ); this.rack.rotation.x = .16; s.add(this.rack); this.theme('red');
  }
  theme(n) {
    if (this.tn === n) return; this.tn = n; const t = this.th = THEMES[n] || THEMES.red; drop(this.awn); const k = new Kit(), w = .5, sh = new T.Shape(); sh.moveTo(-w / 2, .5); sh.lineTo(w / 2, .5); sh.lineTo(w / 2, 0); sh.absarc(0, 0, w / 2, 0, Math.PI, true); sh.lineTo(-w / 2, .5);
    const g = new T.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 14 }); for (let i = -7; i <= 7; i++) k.add(g, i % 2 ? t.b : t.a, { p: [i * w, 3.3, -1.42 + (i % 2) * .012], r: [.1, 0, 0] }); for (let i = -7; i <= 7; i++) k.add(rbox(w, .05, 8, .015), i % 2 ? t.b : t.a, { p: [i * w, 5.7, 1.98], r: [-.5, 0, 0] });
    this.awn.add(k.mesh(felt({ side: T.DoubleSide }, .35), 0)); this.kl = ''; this.lights(this.lk); this.mats.wood.color.set(new T.Color(t.w).lerp(new T.Color('#fff'), .38));
  }
  /* 천막 아래 불빛. 꾸미기에서 고른 것이 걸린다 */
  lights(k = '') { this.lk = k; if (this.kl === k + this.tn) return; this.kl = k + this.tn; if (this.lampG) { this.lampG.removeFromParent(); drop(this.lampG); } this.s.add(this.lampG = lamps(k, this.pts, .06, this.th.l)); }
  /* 판을 새로 놓는다 */
  setPan(n) {
    if (this.n === n) return; this.n = n; if (this.panG) { this.panG.removeFromParent(); drop(this.panG); } const G = this.panG = new T.Group(), p = pan(n); this.pan = p; this.iron = p.iron; G.add(p); G.rotation.x = -Math.PI / 2 + TILT; G.position.set(0, .4, PZ); this.s.add(G);
    const st = new Kit(); st.add(rbox(p.w + .06, p.d * .94, .34, .05), '#6d7079', { p: [0, -.02, -.36] }); for (let i = -3; i <= 3; i++) st.add(BALL, '#ff8a3a', { p: [i * p.w / 7.4, -p.d / 2 + .02, -.24], s: [.05, .02, .035] }); G.add(st.mesh(metal({ roughness: .55, metalness: .55 }), 2));
    this.k = scaleOf(n); this.m = spots(n).map(([x, y]) => {
      const g = new T.Group(); g.position.set(x, -y, 0); g.scale.setScalar(this.k); p.add(g);
      const mat = fishMat(), f = new T.Mesh(fishGeo(), mat); f.castShadow = f.receiveShadow = true; f.scale.setScalar(.97); f.visible = false; const ring = ringMesh(); const blob = new T.Mesh(SPH, new T.MeshStandardMaterial({ roughness: .35 })); blob.visible = false; blob.castShadow = true; g.add(ring, f, blob); return { g, f, mat, gm: null, ring, blob, busy: 0, grow: 1 };
    });
  }
  setMenu(menu) {
    const key = menu.map(f => f.i).join(); this.menu = menu; if (this.mk === key) return; this.mk = key; drop(this.rack); const n = menu.length, w = n === 1 ? 1.5 : Math.min(.82, 2.96 / n), k = new Kit(), W = w * n + .06, cols = n === 1 ? 2 : 1; this.lw = w; this.lane = menu.map((f, i) => { const x = (i - (n - 1) / 2) * w, m = new T.InstancedMesh(fishGeo(1), fishMat(), 5 * cols); m.material.u.uA.value = 1; m.material.u.uB.value = 1; m.material.u.uTint.value.set(f.c); m.material.u.uMix.value = f.mix; m.castShadow = true; m.count = 0; m.frustumCulled = false; this.rack.add(m); return { x, m, n: 0, pop: 0, c: cols }; });
    k.add(rbox(W + .06, .07, .62, .025), '#8c5231', { p: [0, .035, 0] }).add(rbox(W + .06, .2, .05, .02), '#a8663c', { p: [0, .1, .3] }).add(rbox(W + .06, .46, .05, .02), '#a8663c', { p: [0, .22, -.3], r: [-.25, 0, 0] }); for (let i = 0; i <= n; i++) k.add(rbox(.03, .2, .6, .012), '#c98a58', { p: [(i - n / 2) * w, .13, 0] }); this.rack.add(k.mesh(paint({ roughness: .72 })));
  }
  spotFish(i, k) { const L = this.lane[i], s = Math.min(.42, this.lw / L.c / 1.86), j = k / L.c | 0; return { p: [L.x + (k % L.c - (L.c - 1) / 2) * this.lw / L.c, .3 + j * .035, .17 - j * .095], r: [-.5 - j * .02, 0, ((j + k) % 2 ? .05 : -.05)], s }; }
  stock(counts) {
    this.menu.forEach((f, i) => { const L = this.lane[i], n = Math.min(5 * L.c, counts[f.i]); if (n === L.n) return; L.n = n; for (let j = 0; j < n; j++) { const q = this.spotFish(i, j), o = new T.Object3D(); o.position.set(...q.p); o.rotation.set(...q.r); o.scale.setScalar(q.s); o.updateMatrix(); L.m.setMatrixAt(j, o.matrix); } L.m.count = n; L.m.instanceMatrix.needsUpdate = true; });
  }
  town(i) { if (this.ti === i) return; this.ti = i; const t = TOWNS[i]; this.wx.set(t.wx); this.hemi.color.set(t.hemi[0]); this.hemi.groundColor.set(t.hemi[1]); this.rim.color.set(t.hemi[0]); this.dirty = true; }

  /* ---------- 카메라 ---------- */
  size(w, h, top, bot) { const a = [this.w, this.h, this.rot, this.dist], z = (x, y) => Math.abs(x - y) < .004; this.w = w; this.h = h; this.pt = top; this.pb = bot; this.fit(); if (a[0] !== w || a[1] !== h || !z(a[2], this.rot) || !z(a[3], this.dist)) this.dirty = true; }
  fit() {
    const c = this.cam, V = new T.Vector3(), { w, h } = this; if (!w || !this.pan) return; c.aspect = w / h; const g = this.panG; g.updateMatrixWorld(true); const P = (x, y) => V.set(x, y, 0).applyMatrix4(g.matrixWorld), yb = -1 + 2 * (this.pb + 10) / h, yt = 1 - 2 * this.pt / h, E = .74;
    /* 화각은 고정하고 거리를 맞춘다. 판의 폭과 손님 머리가 모두 들어와야 한다 */
    c.fov = 50; c.updateProjectionMatrix(); const aim = d => { let a = -1.4, b = .1; c.position.set(0, .4 + Math.sin(E) * d, .5 + Math.cos(E) * d); for (let i = 0; i < 22; i++) { const m = (a + b) / 2; c.rotation.set(m, 0, 0); c.updateMatrixWorld(true); P(0, -1.08).project(c); V.y > yb ? a = m : b = m; } };
    let lo = 3, hi = 16; for (let i = 0; i < 18; i++) { const d = (lo + hi) / 2; aim(d); const x = P(1.53, -1.08).project(c).x, y = V.set(0, 1.86, SZ).project(c).y; x > .985 || y > yt ? lo = d : hi = d; } aim(hi); this.rot = c.rotation.x; this.dist = hi;
  }
  proj(x, y, z) { const v = new T.Vector3(x, y, z).project(this.cam); return [(v.x * .5 + .5) * this.w, (-v.y * .5 + .5) * this.h]; }
  /* 화면 위 좌표들: 틀, 손님, 진열칸 */
  anchors() {
    this.cam.rotation.set(this.rot, 0, 0); this.cam.updateMatrixWorld(true); this.panG.updateMatrixWorld(true); const [c, , cw, cd] = GRID[this.n], v = new T.Vector3(), at = (x, y) => { v.set(x, y, 0).applyMatrix4(this.panG.matrixWorld); return this.proj(v.x, v.y, v.z); };
    return { mold: spots(this.n).map(([x, y]) => { const a = at(x, -y), l = at(x - cw / 2, -y), r = at(x + cw / 2, -y), t = at(x, -y + cd / 2), b = at(x, -y - cd / 2); return { x: a[0], y: (t[1] + b[1]) / 2, w: r[0] - l[0], h: b[1] - t[1] }; }),
      seat: SLOT.map(x => { const t = this.proj(x, 1.78, SZ), l = this.proj(x - .66, .6, SZ), r = this.proj(x + .66, 0, -1.6); return { x: t[0], y: t[1], w: r[0] - l[0], b: r[1] }; }), lane: this.lane.map(L => { const p = this.proj(this.rack.position.x + L.x + this.lw * .3, .62, RZ - .1); return { x: p[0], y: p[1] }; }) };
  }

  /* ---------- 움직임 ---------- */
  go(d, f, e = ease.io, done) { this.tw.push({ t: 0, d, f, e, done }); }
  world(i, z = .1) { const m = this.m[i]; return m.g.localToWorld(new T.Vector3(0, 0, z / this.k)); }
  pour(i, f, gold) {
    const m = this.m[i], w = this.world(i), k = this.kettle; m.busy = 0; m.f.material = m.mat; m.f.visible = true; m.f.rotation.set(0, 0, 0); m.f.position.set(0, 0, 0); m.mat.u.uA.value = m.mat.u.uB.value = m.mat.u.uRim.value = m.mat.u.uWet.value = 0; m.ok = false; m.hop = 0; m.mat.u.uTint.value.set(f.c); m.mat.u.uMix.value = f.mix; if (gold) { m.f.material = m.gm ??= goldMat(); }
    m.blob.material.color.set(f.c); m.blob.visible = false; m.grow = 0; const from = k.position.clone(), kt = this.kt = {};
    this.go(.13, t => { if (this.kt !== kt) return; k.position.lerpVectors(from, new T.Vector3(w.x + .42, w.y + .5, w.z - .1), t); k.rotation.set(0, Math.PI * .97, lerp(0, .75, t)); }, ease.out);
    this.go(.34, t => { m.grow = smooth(.2, 1, t); const s = lerp(.25, .97, m.grow); m.f.scale.set(s, s, lerp(.35, .97, m.grow)); if (this.kt === kt) { this.stream.visible = t > .2 && t < .85; this.stream.position.set(w.x, w.y + .22, w.z); this.stream.scale.y = .5; } }, ease.io, () => { m.blob.visible = !gold; m.drop = .2; if (this.kt === kt) { this.stream.visible = false; const p = k.position.clone(); this.go(.3, t => { if (this.kt !== kt) return; k.position.lerpVectors(p, new T.Vector3(...this.kHome), t); k.position.y += Math.sin(t * Math.PI) * .15; k.rotation.set(0, lerp(Math.PI * .97, 2.4, t), lerp(.75, 0, t)); }); } });
  }
  flip(i, grade) {
    const m = this.m[i], U = m.mat.u, id = m.busy = Math.random(); m.blob.visible = false; m.done = Math.min(1.5, U.uB.value * (grade > 1 ? 1 : .9)); U.uRim.value = U.uWet.value = 0; m.flip = 1; m.f.rotation.z = 0;
    this.go(.34, t => { if (m.busy !== id) return; m.f.rotation.x = Math.PI * t; m.f.position.z = Math.sin(Math.PI * t) * 1.15; const q = 1 + Math.sin(Math.PI * t) * .1; m.f.scale.set(.97 * q, .97 * q, .97 * q); }, t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2, () => { if (m.busy !== id) return; m.f.rotation.x = 0; m.f.position.z = 0; U.uA.value = m.done; m.flip = 0; this.go(.16, t => { const q = Math.sin(t * Math.PI) * .07; m.f.scale.set(.97 + q, .97 + q, .97 - q * 2.4); }); });
    this.flash(i, grade); const w = this.world(i); for (let j = 0; j < 4; j++) this.puff.add({ p: [w.x + rand(-.2, .2), w.y, w.z + rand(-.1, .1)], v: [rand(-.2, .2), rand(.5, .9), 0], l: rand(.5, .8), s0: .1, s1: .34, o: .32, k: 3, c: '#fff3e0', r: rand(6), w: rand(-1, 1) });
  }
  /* 한 판을 한 번에 붓는다. 주전자가 틀 위를 지그재그로 지나간다 */
  pourAll(f, gold, d = .48) {
    const c = GRID[this.n][0], n = this.n, path = [...Array(n).keys()].map(i => { const r = i / c | 0; return r % 2 ? r * c + c - 1 - i % c : i; }), k = this.kettle, from = k.position.clone(), kt = this.kt = {}, at = path.map(i => this.world(i)), tilt = [.42, .5, -.1], lead = .1;
    path.forEach((i, j) => { const m = this.m[i], U = m.mat.u, id = m.busy = Math.random(); this.go(lead + d * .7 * j / n, () => {}, t => t, () => { if (m.busy !== id) return; m.f.material = gold ? m.gm ??= goldMat() : m.mat; m.f.visible = true; m.f.rotation.set(0, 0, 0); m.f.position.set(0, 0, 0); U.uA.value = U.uB.value = U.uRim.value = U.uWet.value = 0; U.uTint.value.set(f.c); U.uMix.value = f.mix; m.ok = false; m.hop = m.flip = 0; m.blob.material.color.set(f.c); m.blob.visible = false; m.grow = 0; m.f.scale.setScalar(.25);
      this.go(.24, t => { if (m.busy !== id) return; m.grow = t; const s = lerp(.25, .97, t); m.f.scale.set(s, s, lerp(.35, .97, t)); }, ease.io, () => { if (m.busy !== id) return; m.blob.visible = !gold; m.drop = .2; }); }); });
    this.go(lead + d * .8, t => { if (this.kt !== kt) return; const x = Math.max(0, (t * (lead + d * .8) - lead) / (d * .7)) * n - .5, a = clamp(x, 0, n - 1), i = Math.floor(a), p = at[i].clone().lerp(at[Math.min(n - 1, i + 1)], a - i), q = Math.min(1, t * 6); this.stream.visible = x > -.4 && t < .97; this.stream.position.set(p.x, p.y + .22, p.z); this.stream.scale.y = .5; k.position.set(lerp(from.x, p.x + tilt[0], q), lerp(from.y, p.y + tilt[1], q), lerp(from.z, p.z + tilt[2], q)); k.rotation.set(0, Math.PI * .97, .75 * q); }, t => t, () => { if (this.kt !== kt) return; this.stream.visible = false; const p = k.position.clone(); this.go(.3, t => { if (this.kt !== kt) return; k.position.lerpVectors(p, new T.Vector3(...this.kHome), t); k.position.y += Math.sin(t * Math.PI) * .15; k.rotation.set(0, lerp(Math.PI * .97, 2.4, t), lerp(.75, 0, t)); }); });
  }
  /* 한 판을 모두 뒤집거나 꺼낸다. 왼쪽부터 물결치듯 이어진다 */
  wave(f, gap) { const c = GRID[this.n][0]; this.m.forEach((m, i) => { const w = i % c + (i / c | 0) * .5; w ? this.go(w * gap, () => {}, t => t, () => f(i)) : f(i); }); }
  /* 차례를 기다리는 동안에도 익은 색을 잃지 않게 먼저 모두 표시해 둔다 */
  flipAll(grade) { this.m.forEach(m => { m.flip = 1; }); this.wave(i => this.flip(i, grade), .03); }
  outAll(f, grade, gold) { this.wave(i => { if (this.m[i].f.visible) this.out(i, f, grade, gold, Math.min(4, i)); }, .035); }
  flash(i, grade) {
    if (grade < 2) return; const w = this.world(i), n = grade > 2 ? 16 : 10; for (let j = 0; j < n; j++) { const a = j / n * 6.283 + rand(.4), v = rand(.7, 1.5); this.spark.add({ p: [w.x + Math.cos(a) * .2, w.y + .06, w.z + Math.sin(a) * .13], v: [Math.cos(a) * v, rand(.5, 1.5), Math.sin(a) * v * .6], g: 2.6, l: rand(.35, .65), s0: rand(.07, .13), s1: .01, c: j % 3 ? '#ffd45e' : '#fff6d8', k: 1, r: rand(3), w: 4 }); }
    this.spark.add({ p: [w.x, w.y + .05, w.z], l: .28, s0: .2, s1: .75, o: .55, c: '#ffcf70' });
  }
  out(i, f, grade, gold, slot) {
    const m = this.m[i]; m.f.visible = m.blob.visible = false; m.busy = 0; const li = this.menu.findIndex(x => x.i === f.i), L = this.lane[li], fm = fishMat(), a = new T.Mesh(fishGeo(1), gold ? goldMat() : fm); fm.u.uA.value = m.mat.u.uA.value; fm.u.uB.value = m.mat.u.uB.value; fm.u.uTint.value.set(f.c); fm.u.uMix.value = f.mix;
    a.castShadow = true; const p0 = this.world(i, .1), q = this.spotFish(li, Math.min(5 * L.c - 1, slot)), p1 = new T.Vector3(...q.p).add(this.rack.position), r0 = -Math.PI / 2 + TILT; a.position.copy(p0); a.scale.setScalar(this.k * .97); this.act.add(a); this.flash(i, grade);
    this.go(.36, t => { a.position.lerpVectors(p0, p1, t); a.position.y += Math.sin(Math.PI * t) * .62; a.rotation.set(lerp(r0, q.r[0], t) + Math.PI * 2 * t, 0, 0); a.scale.setScalar(lerp(this.k * .97, q.s, t)); }, t => t, () => { a.removeFromParent(); a.material.dispose(); L.pop = 1; });
  }
  dump(i) { const m = this.m[i], w = this.world(i); m.f.visible = m.blob.visible = false; m.busy = 0; for (let j = 0; j < 12; j++) this.puff.add({ p: [w.x + rand(-.25, .25), w.y, w.z + rand(-.15, .15)], v: [rand(-.4, .4), rand(.6, 1.4), rand(-.2, .2)], l: rand(.6, 1.1), s0: .14, s1: .5, o: .6, k: 3, c: j % 2 ? '#2a2226' : '#4a4044', r: rand(6), w: rand(-1, 1) }); }
  seat(i, id) {
    const o = this.seats[i]; if (o) o.a.G.removeFromParent(); const a = animal(id); a.G.scale.multiplyScalar(CS); const d = i === 1 ? (Math.random() < .5 ? -1 : 1) : i - 1; a.G.position.set(SLOT[i] + d * 1.9, SY, SZ - .3); this.act.add(a.G); const q = this.seats[i] = { a, d, st: 'in' };
    this.go(.5, t => { if (q.st !== 'in') return; a.G.position.set(lerp(SLOT[i] + d * 1.9, SLOT[i], t), SY + Math.abs(Math.sin(t * Math.PI * 2.5)) * .13 * (1 - t), lerp(SZ - .3, SZ, t)); a.G.rotation.y = -d * .6 * (1 - t); }, ease.out, () => { if (q.st === 'in') q.st = 'wait'; });
  }
  served(i, gold) {
    const q = this.seats[i]; if (!q) return; this.seats[i] = null; const a = q.a, b = this.bag.clone(); q.st = 'go'; b.position.set(SLOT[i] * .8, .35, RZ); this.act.add(b); const p0 = b.position.clone(), p1 = new T.Vector3(SLOT[i], SY + .22, SZ + .48);
    this.go(.24, t => { b.position.lerpVectors(p0, p1, t); b.position.y += Math.sin(Math.PI * t) * .4; b.scale.setScalar(.6 + .4 * t); b.rotation.y = (1 - t) * 3; }, ease.out, () => {
      a.set('happy'); for (let j = 0; j < 7; j++) this.spark.add({ p: [SLOT[i] + rand(-.4, .4), 1.15 + rand(.3), SZ + .4], v: [rand(-.5, .5), rand(.6, 1.2), .1], l: rand(.6, 1), s0: .1, s1: .16, k: gold ? 1 : 2, c: gold ? '#ffd75e' : '#ff7a8c', d: 1 });
      a.G.position.set(SLOT[i], SY, SZ); a.G.attach(b);
      this.go(.62, () => {}, t => t, () => { a.set('eat'); const x = a.G.position.x; this.go(.6, t => { a.G.position.x = x + q.d * 2.4 * t; a.G.position.z = SZ - .35 * t; a.G.position.y = SY + Math.abs(Math.sin(t * Math.PI * 3)) * .12; a.G.rotation.y = q.d * .9 * Math.min(1, t * 2); }, t => t * t, () => a.G.removeFromParent()); }); });
  }
  /* 길고양이. d: 어느 쪽에서 오는지 */
  sneak(d) { this.tf?.a.G.removeFromParent(); const a = animal('stray'); this.act.add(a.G); a.G.position.set(d * .68, -1.1, -1.8); this.tf = { a, d, st: 'in' }; }
  /* k: 나타난 뒤로 얼마나 왔는지(0~1). 고개를 내밀고, 살피고, 올라와서 앞발을 뻗는다 */
  prowl(dt, k) {
    const q = this.tf; if (!q || q.st !== 'in' || !k) return; const G = q.a.G, d = q.d, t = this.t, up = ease.back(clamp(k / .13)), hop = smooth(.44, .56, k), go = smooth(.56, .92, k), tx = this.rack.position.x + (this.lane[0]?.x || 0) * .3 + d * .32;
    G.position.set(lerp(d * .68, tx, go), lerp(-1.1, .1, up) + Math.sin(hop * Math.PI) * .3 + hop * .2, lerp(-1.76, -1.4, hop)); G.rotation.set(-.2 * up * (1 - hop) + go * .22, -d * .35 * go + (hop ? 0 : Math.sin(k * 26) * .5 * smooth(.1, .2, k)), Math.sin(t * 9) * .05 * go); q.a.set(k > .56 ? 'sly' : 'idle');
  }
  away(face, fish) {
    const q = this.tf; if (!q) return null; this.tf = null; const G = q.a.G, p = G.position.clone(), d = q.d, at = this.proj(p.x, p.y + .5, p.z); q.a.set(face); if (fish) { const m = fishMat(), b = new T.Mesh(fishGeo(1), m); m.u.uA.value = m.u.uB.value = 1; m.u.uTint.value.set(fish.c); m.u.uMix.value = fish.mix; b.castShadow = true; b.position.set(0, .5, .52); b.scale.setScalar(.42); q.a.head.add(b); }
    this.go(fish ? .16 : .3, t => { G.position.y = p.y + Math.sin(t * Math.PI) * (fish ? .1 : .42); G.rotation.set(0, 0, 0); }, t => t, () => { q.a.set(fish ? 'eat' : 'shock'); this.go(.62, t => { G.position.set(p.x + d * 2.7 * t, p.y + Math.abs(Math.sin(t * Math.PI * 3)) * .24, lerp(p.z, -1.5, t)); G.rotation.set(0, d * 1.3 * Math.min(1, t * 3), 0); }, t => t * t * .4 + t * .6, () => G.removeFromParent()); });
    for (let j = 0; j < 5; j++) this.puff.add({ p: [p.x + rand(-.2, .2), p.y + .2, p.z + .2], v: [rand(-.5, .5), rand(.2, .6), .1], l: rand(.3, .6), s0: .06, s1: .24, o: .55, k: 3, c: '#fff3e0', r: rand(6) }); return { x: at[0], y: at[1] };
  }
  thiefAt() { const p = this.tf?.a.G.position; if (!p) return null; const a = this.proj(p.x, p.y + .58, p.z + .2); return { x: a[0], y: a[1] }; }
  /* 여러 개를 한 번에 잘 구웠을 때 판을 가로지르는 불티 */
  burst(i, n) { const w = this.world(i); for (let j = 0; j < 8 + n * 2; j++) { const a = rand(6.28), v = rand(.8, 2.1); this.spark.add({ p: [w.x, w.y + .08, w.z], v: [Math.cos(a) * v, rand(.9, 2.2), Math.sin(a) * v * .6], g: 3.2, l: rand(.45, .9), s0: rand(.07, .15), s1: .01, c: j % 3 ? '#ffd45e' : '#ff8a3a', k: 1, r: rand(3), w: 5 }); } }
  clear() { this.tf = null; this.act.clear(); this.seats = [null, null, null]; this.tw = []; this.m?.forEach(m => { m.f.visible = m.blob.visible = false; m.ring.material.uniforms.uP.value = 0; m.ring.material.uniforms.uFull.value = 0; m.flip = 0; }); this.stream.visible = false; this.kettle.position.set(...this.kHome); this.kettle.rotation.set(0, 2.4, 0); }

  /* G: 게임 상태, half: 완벽 구간의 절반 폭 */
  step(dt, G, half) {
    this.t += dt; const t = this.t; this.lampG?.tick?.(t); for (const w of [...this.tw]) { w.t += dt; const k = Math.min(1, w.t / w.d); w.f(w.e(k)); if (k === 1) { this.tw.splice(this.tw.indexOf(w), 1); w.done?.(); } }
    this.fever = lerp(this.fever, G?.fever > 0 ? 1 : 0, Math.min(1, dt * 5)); const F = this.fever; this.hot = lerp(this.hot || 0, G?.heat || 0, Math.min(1, dt * 4)); if (this.iron) this.iron.hot.value = (this.hot * .5 + F * .6) * (1 + .12 * Math.sin(t * 9)); this.wx.step(dt); this.puff.step(dt); this.spark.step(dt);
    let hot = 0; G?.m.forEach((q, i) => {
      const m = this.m[i], u = m.ring.material.uniforms; u.uTime.value = t; if (!q.st) { u.uP.value = 0; u.uFull.value = 0; return; } hot++;
      const e = q.q, ok = q.ok ?? Math.abs(e - 1) < half; const U = m.mat.u; U.uTime.value = t + i * 3.7; if (q.st === 1) { U.uB.value = e; U.uA.value = Math.min(.26, e * .24); U.uRim.value = e; U.uWet.value = smooth(.06, .3, e) * (1 - .55 * smooth(.9, 1.15, e)); } else if (!m.flip) { U.uB.value = e; U.uRim.value = e > 1 ? e : 0; } U.uHot.value = ok ? .5 + .3 * Math.sin(t * 11) : 0;
      /* 다 익으면 들썩이며 김을 뿜는다 */
      if (ok && !m.ok) { m.hop = 1; const w = this.world(i); for (let j = 0; j < 3; j++) this.puff.add({ p: [w.x + rand(-.25, .25) * this.k * 1.6, w.y, w.z + rand(-.1, .1)], v: [rand(-.25, .25), rand(.7, 1.1), 0], l: rand(.5, .8), s0: .09, s1: .36, o: .42, k: 3, c: '#fff6e6', r: rand(6), w: rand(-1, 1) }); } m.ok = ok; m.hop = Math.max(0, (m.hop || 0) - dt * 2.6); if (!m.flip) { const j = this.still ? 0 : 1; m.f.position.z = (Math.abs(Math.sin(m.hop * 7.85)) * m.hop * .34 + (ok ? Math.abs(Math.sin(t * 10 + i)) * .035 : 0)) * j; m.f.rotation.z = ok ? Math.sin(t * 20 + i * 2) * .022 * j : 0; }
      u.uP.value = e / (1 - half); u.uFull.value = e >= 1 - half || ok ? 1 : 0; u.uC.value.set(ok ? '#7dff62' : e > 1 ? (e > 1.3 ? '#ff3b22' : '#ff9a3a') : q.st === 1 ? '#ffe2a6' : '#ffb347');
      if (m.blob.visible) { m.drop = Math.max(0, m.drop - dt); const s = 1 - smooth(.12, .52, e); m.blob.scale.set(.2 * s + .02, .15 * s + .02, .11 * s); m.blob.position.set(-.02, 0, .2 + m.drop * 3); if (e > .5) m.blob.visible = false; }
      if (Math.random() < dt * (e > 1.3 ? 9 : ok ? 4 : 1.8)) { const w = this.world(i); this.puff.add({ p: [w.x + rand(-.2, .2), w.y, w.z], v: [rand(-.08, .08), rand(.45, .8), -.1], l: rand(.8, 1.4), s0: .08, s1: .38, o: e > 1.3 ? .5 : ok ? .3 : .2, k: 3, c: e > 1.3 ? '#4a4044' : '#ffeedd', r: rand(6), w: rand(-.8, .8) }); } });
    this.lane?.forEach((L, i) => { if (L.pop > 0) { L.pop = Math.max(0, L.pop - dt * 5); L.m.position.y = Math.sin(L.pop * Math.PI) * .05; } });
    for (const o of this.act.children) if (o.A) o.A.step(dt); this.prowl(dt, G?.th);
    const fl = 1 + .05 * Math.sin(t * 13) + .04 * Math.sin(t * 23); this.fire.intensity = (2.5 + hot * .7 + this.hot * 7 + F * 16) * fl; this.key.intensity = 105 * (1 + F * .22); this.key.color.set('#ffd2a0').lerp(new T.Color('#ffb04a'), F); this.bd.view.material.uniforms.warm.value = F; this.bd.view.material.uniforms.dim.value = this.dim ?? 1;
    if (F > .4 && Math.random() < dt * 26) this.spark.add({ p: [rand(-1.5, 1.5), .3, rand(-.5, 1.4)], v: [rand(-.15, .15), rand(.8, 1.7), 0], l: rand(.6, 1.2), s0: rand(.03, .07), s1: .01, c: '#ffc04a', k: Math.random() < .4 ? 1 : 0, w: 2 });
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 4); const sw = this.still ? 0 : 1; this.cam.rotation.set(this.rot + Math.sin(t * .5) * .0025 * sw, Math.sin(t * .37) * .004 * sw + (this.shake ? Math.sin(t * 70) * .006 * this.shake : 0), 0); this.bd.view.material.uniforms.off.value.set(Math.sin(t * .37) * .0028 * sw, 0);
  }
  draw() { if (this.dirty && this.w) { this.dirty = false; this.fit(); this.cam.updateMatrixWorld(true); { const c = this.cam.clone(); c.fov = 74; c.position.set(0, 1.5, 1.2); const y0 = this.proj(0, 2.75, -1.4)[1], y1 = this.proj(0, .1, -1.62)[1], ny = 1 - (y0 * .45 + y1 * .55) / this.h * 2; c.rotation.set(-Math.atan(ny * Math.tan(37 * Math.PI / 180)) + .035, 0, 0); c.updateMatrixWorld(true); this.bd.shoot(this.ti || 0, c, this.w, this.h, this.blurK || .72); }; this.wx.u.dpr.value = this.r.getPixelRatio() * this.h / 844; } this.r.render(this.s, this.cam); }
}
