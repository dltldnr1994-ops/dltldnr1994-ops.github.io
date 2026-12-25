/* 첫 화면: 스스로 도는 붕어빵 노점. 손님이 걸어와 사 가고, 설비를 들일 때마다 가게가 커진다 */
import { T, Kit, felt, paint, metal, glow, SPH, BALL, CYL, CONE, torus, caps, rbox, lathe, tube, canvas, halo, drop, lerp, rand, clamp, smooth, ease } from './gfx.js';
import { fishGeo, fishMat } from './fish.js';
import { animal } from './animals.js';
import { Backdrop, TOWNS } from './town.js';
import { Puffs, Weather } from './fx.js';
import { THEMES, potKit, brothKit, skewer, paperBag } from './counter.js';
import { sign, lamps, prop, bossId } from './deco.js';
import { DECO } from './data.js';

const WHOLE = { x: 0, y: 1.72, z: 0, w: 4.7, h: 3.8 }, WIDE = { x: .06, y: 1.78, z: 0, w: 5.6, h: 4 };
const SPOT = { sign: { x: 0, y: 3.2, z: 1.2, w: 3.1, h: 1.5 }, light: { x: 0, y: 2.55, z: 1.2, w: 4.1, h: 1.7 }, yard: { x: .02, y: .84, z: 1.6, w: 2.35, h: 1.5 }, roof: { x: 0, y: 3.35, z: .6, w: 4.3, h: 1.8 }, wear: { x: 0, y: 2.0, z: -.4, w: 1.9, h: 1.65 } }; // 꾸밀 때 가까이 볼 곳
/* 손님이 서는 자리. d: 어느 쪽에서 오는지 */
const SEAT = [{ x: -1.42, z: 1.75, r: .5, d: -1 }, { x: 1.5, z: 1.85, r: -.55, d: 1 }, { x: -.5, z: 2.35, r: .1, d: -1 }], SK = .86, SY = .46;
const V = (x, y, z) => new T.Vector3(x, y, z);

/* 말풍선에 넣을 그림 한 장. 한 번 그린 것은 다시 쓴다 */
const BUB = {}; export function bubble(pic, n = 0) {
  const k = pic + n; if (BUB[k]) return BUB[k]; const i = new Image(), t = BUB[k] = canvas(224, 192, () => {}), c = t.image, g = c.getContext('2d');
  const draw = () => { g.clearRect(0, 0, 224, 192); g.fillStyle = '#43200f'; g.beginPath(); g.roundRect(8, 8, 208, 146, 46); g.moveTo(88, 150); g.lineTo(112, 188); g.lineTo(136, 150); g.fill(); g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect(17, 17, 190, 128, 38); g.moveTo(96, 143); g.lineTo(112, 172); g.lineTo(128, 143); g.fill(); if (i.naturalWidth) g.drawImage(i, n ? 18 : 48, 17, 128, 128); if (n) { g.fillStyle = '#43200f'; g.font = '74px Jua,sans-serif'; g.textBaseline = 'middle'; g.fillText(n, 146, 84); } t.needsUpdate = true; };
  i.onload = draw; i.src = `img/${pic}.webp`; draw(); return t;
}

/* ---------- 설비 모형 ---------- */
const dark = '#3a3640', own = m => { m.geometry.userData.own = 1; return m; };
export const MAKE = {
  rack(G) { const k = new Kit().add(rbox(.95, .08, .62, .03), '#8c5231', { p: [0, 0, 0] }).add(rbox(.95, .18, .05, .02), '#c98a58', { p: [0, .03, .3] }); G.position.set(-.95, 1.35, .38); G.add(k.mesh(paint())); G.shelf = [[0, .17, .12], [0, .17, -.12]]; },
  /* 온장고: 불 켜진 유리 진열장 */
  case(G) {
    const k = new Kit(), w = 1.02, h = .5, d = .56, c = '#fff3df', r = '#d8402c'; k.add(rbox(w + .06, .07, d + .06, .02), r, { p: [0, 0, 0] }).add(rbox(w + .08, .09, d + .08, .03), r, { p: [0, h + .07, 0] }).add(rbox(w - .02, .02, d - .06, .008), '#d9dce4', { p: [0, .27, -.02] }); for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(rbox(.035, h, .035, .01), c, { p: [x * w / 2, h / 2 + .03, z * d / 2] });
    const b = own(new T.Mesh(rbox(w - .04, h - .02, .02, .005), new T.MeshBasicMaterial({ color: '#ffc46a', toneMapped: false }))); b.position.set(0, h / 2 + .03, -d / 2 + .02); b.material.userData.own = 1; const q = halo('#ffb050', 1.5, .5); q.position.set(0, .3, d / 2 + .02); const gl = own(new T.Mesh(rbox(w - .03, h - .02, .008, .002), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .1, depthWrite: false }))); gl.material.userData.own = 1; gl.position.set(0, h / 2 + .03, d / 2); gl.renderOrder = 3; G.add(k.mesh(paint({ roughness: .4 })), b, q, gl); G.position.set(-.97, 1.35, .3); G.shelf = [[0, .12, .08], [0, .37, .06]]; },
  stove(G) { const k = new Kit(); k.add(CYL, '#a8432f', { p: [0, .3, 0], s: [.2, .5, .2] }).add(CYL, '#4a3a38', { p: [0, .57, 0], s: [.23, .045, .23] }).add(CYL, '#4a3a38', { p: [0, .04, 0], s: [.23, .06, .23] }); const g = own(new T.Mesh(rbox(.2, .15, .04, .02), new T.MeshBasicMaterial({ color: '#ff9a3a', toneMapped: false }))); g.position.set(0, .27, .19); const h = halo('#ff7a2a', 1.15, .6); h.position.set(0, .32, .24); G.position.set(.02, 0, 1.5); G.add(k.mesh(felt({}, .5)), g, h); G.tick = t => { h.material.opacity = .5 + .12 * Math.sin(t * 7) + .06 * Math.sin(t * 17); }; },
  /* 파라솔 자리에는 늘 누군가 앉아서 먹고 있다 */
  table(G, t) {
    const k = new Kit(), u = new Kit(), n = 8, R = .92; k.add(CYL, '#fff3df', { p: [0, .62, 0], s: [.4, .05, .4] }).add(torus(.4, .022), t.a, { p: [0, .62, 0], r: [Math.PI / 2, 0, 0] }).add(CYL, '#d9dce4', { p: [0, 1.2, 0], s: [.028, 2.4, .028] }).add(CYL, '#8d94a3', { p: [0, .04, 0], s: [.26, .07, .26] }); k.add(BALL, t.b, { p: [0, 2.44, 0], s: .055 });
    for (let i = 0; i < n; i++) { const g = new T.ConeGeometry(R, .46, 6, 1, true, i / n * Math.PI * 2, Math.PI * 2 / n); u.add(g, i % 2 ? t.b : t.a, { p: [0, 2.17, 0] }); const a = (i + .5) / n * Math.PI * 2; u.add(rbox(R * .74, .09, .02, .008), i % 2 ? t.b : t.a, { p: [Math.sin(a) * R * .925, 1.91, Math.cos(a) * R * .925], r: [0, a, 0] }); } G.add(k.mesh(paint({ roughness: .5 })), u.mesh(felt({ side: T.DoubleSide }, .4))); G.position.set(2.3, 0, -.62);
    const f = new Kit(); f.add(CYL, '#fff', { p: [-.14, .65, .16], s: [.13, .015, .13] }); G.add(f.mesh(paint())); G.who = ''; G.sit = id => { if (G.a) G.a.G.removeFromParent(); G.who = id; const a = G.a = animal(id); a.G.scale.multiplyScalar(.8); a.G.position.set(-.22, .42, .62); a.G.rotation.y = -.3; a.set('eat'); const m = fishMat(), b = new T.Mesh(fishGeo(1), m); m.u.uA.value = m.u.uB.value = 1; b.position.set(0, .3, .5); b.rotation.set(-.2, 0, .5); b.scale.setScalar(.24); a.G.add(b); G.add(a.G); }; G.tick = (t, dt) => { if (!G.a) return; G.a.step(dt); if (Math.sin(t * .8) > .6) G.a.set('happy'); else G.a.set('eat'); }; },
  /* 하늘에 뜬 붕어 풍선 */
  balloon(G) {
    const f = own(new T.Mesh(fishGeo(1).clone(), new T.MeshStandardMaterial({ color: '#ff8a3c', roughness: .28, metalness: 0, emissive: '#c2410c', emissiveIntensity: .35, envMapIntensity: 1.3 }))), e = new Kit(); f.scale.set(.56, .62, 1.15); f.position.y = 1.28; f.castShadow = false; f.material.userData.own = 1; for (const z of [-1, 1]) e.add(BALL, '#fff', { p: [-.33, 1.37, z * .19], s: [.075, .075, .03] }).add(BALL, '#2a1712', { p: [-.345, 1.37, z * .21], s: [.045, .045, .022] }); const b = new T.Group(); b.add(f, e.mesh(paint({ roughness: .3 }), 0)); const s = own(new T.Mesh(tube([[0, 0, 0], [.05, .35, 0], [-.04, .7, 0], [.02, 1.02, 0]], .011, 20, 6), new T.MeshBasicMaterial({ color: '#fff3df' }))); s.material.userData.own = 1; G.add(b, s); G.position.set(-1.5, 3.05, .35); G.tick = t => { b.position.x = Math.sin(t * .8) * .1; b.position.y = Math.sin(t * 1.3) * .05; b.rotation.y = .35 + Math.sin(t * .5) * .4; b.rotation.z = Math.sin(t * .8) * .06; s.rotation.z = -Math.sin(t * .8) * .09; }; },
  alba(G) { stand(G, 'helper', [-1.0, 1.42, -.42], .8, .18); }, call(G) { stand(G, 'mack', [1.02, 1.42, -.42], .8, -.18); }, mgr(G) { stand(G, 'panda', [-2.14, .46, .72], .84, .42); const k = new Kit().add(rbox(.26, .34, .03, .012), '#a8693c', { p: [.12, .02, .5], r: [-.5, 0, .1] }).add(rbox(.22, .28, .012, .004), '#fffaf0', { p: [.12, .03, .518], r: [-.5, 0, .1] }); G.a.G.add(k.mesh(paint())); G.a.hold = 1; },
  /* 배달 오토바이: 가끔 앞길을 지나간다 */
  bike(G) {
    const k = new Kit(), r = '#e2432f', m = '#d9dce4'; for (const x of [-.52, .5]) k.add(torus(.17, .062, Math.PI * 2, 24), dark, { p: [x, .23, 0] }).add(CYL, m, { p: [x, .23, 0], s: [.09, .08, .09], r: [Math.PI / 2, 0, 0] }); k.add(rbox(.78, .1, .26, .04), r, { p: [0, .32, 0] }).add(rbox(.5, .3, .28, .09), r, { p: [-.36, .5, 0] }).add(rbox(.46, .09, .25, .04), dark, { p: [-.24, .69, 0] }).add(rbox(.09, .62, .3, .04), r, { p: [.42, .6, 0], r: [0, 0, .28] }).add(tube([[.4, .85, 0], [.33, 1.0, 0], [.28, 1.04, 0]], .025, 10, 8), m).add(CYL, dark, { p: [.29, 1.04, 0], s: [.024, .5, .024], r: [Math.PI / 2, 0, 0] }).add(SPH, '#fff6cf', { p: [.47, .87, 0], s: [.075, .085, .085] }).add(rbox(.18, .1, .24, .04), r, { p: [.52, .42, 0], r: [0, 0, -.5] });
    k.add(rbox(.5, .46, .44, .05), '#ffcf4a', { p: [-.62, .98, 0] }).add(rbox(.51, .06, .45, .02), '#d8402c', { p: [-.62, 1.15, 0] }).add(rbox(.3, .06, .3, .02), dark, { p: [-.6, .72, 0] }); const b = new T.Group(); b.add(k.mesh(paint({ roughness: .4 }))); const e = own(new T.Mesh(fishGeo(1), fishMat())); e.geometry = fishGeo(1); e.material.u.uA.value = e.material.u.uB.value = 1; e.scale.set(.17, .17, .1); e.position.set(-.62, .95, .235); b.add(e); const a = G.a = animal('turtle'); a.G.scale.multiplyScalar(.62); a.G.position.set(-.16, 1.02, 0); a.G.rotation.y = 1.05; b.add(a.G); const h = halo('#ffe9a0', 1.1, .7); h.position.set(.58, .87, .06); b.add(h); G.b = b; G.add(b); G.visible = false; G.go = 0; G.wait = .4; } };
function stand(G, id, p, k, r) { const a = G.a = animal(id); a.G.scale.setScalar(k); a.G.position.set(...p); a.G.rotation.y = r; G.add(a.G); G.tick = (t, dt) => a.step(dt); }

export class Home {
  constructor(r, env) {
    this.r = r; const s = this.s = new T.Scene(); s.environment = env; s.environmentIntensity = .45; this.cam = new T.PerspectiveCamera(34, .5, .1, 80); this.t = 0;
    this.bd = new Backdrop(r); s.add(this.bd.view); this.wx = new Weather(); this.wx.u.lo.value.set(-5, 0, -4); this.wx.u.sz.value.set(10, 7, 9.5); s.add(this.wx.m); this.puff = new Puffs(56, false); s.add(this.puff.m);
    this.hemi = new T.HemisphereLight('#8fa6f5', '#8a5a40', .95); s.add(this.hemi); const k = this.key = new T.SpotLight('#ffc888', 46, 18, .9, .8, 2); k.position.set(.25, 3.0, 3.1); k.target.position.set(0, .4, -.2); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -.0008; k.shadow.normalBias = .02; k.shadow.radius = 3; k.shadow.camera.near = .4; s.add(k, k.target);
    const f = this.front = new T.DirectionalLight('#ffd9b8', 1.75); f.position.set(-2.5, 4, 7); s.add(f); this.rim = new T.DirectionalLight('#9db6ff', 1.8); this.rim.position.set(3, 4, -6); s.add(this.rim); const w = new T.PointLight('#ffb060', 3.2, 6, 1.8); w.position.set(0, 2.5, .75); s.add(w);
    this.ground = new T.Mesh(new T.CircleGeometry(16, 48), new T.MeshStandardMaterial({ color: '#c9d6f7', roughness: 1 })); this.ground.rotation.x = -Math.PI / 2; this.ground.receiveShadow = true; s.add(this.ground);
    this.cart = new T.Group(); this.yard = new T.Group(); this.trim = new T.Group(); this.act = new T.Group(); s.add(this.cart, this.yard, this.trim, this.act); this.ticks = []; this.star = new Puffs(70, true); s.add(this.star.m); this.view = { ...WHOLE }; this.aim = this.all = WHOLE;
    this.part = {}; this.walk = []; this.line = []; this.tw = []; this.bagM = paperBag(); this.look = 0; this.see = 0; this.fish = { t: 0 };
  }

  /* ---------- 가게 ---------- */
  /* th: 천막, g: 갖춘 설비 수, o: {pot 어묵을 파는지, mgr 점장이 있는지} */
  build(th, g = 0, o = {}) {
    const t = THEMES[th] || THEMES.red; this.g = g; this.stall(th, t, !!o.pot); this.plate(g > 3); const put = (k, on, key = '') => this.fit1(k, on ? k + key : '', G => MAKE[k](G, t));
    put('rack', g < 3); put('case', g > 2); put('alba', g > 0); put('stove', g > 1); put('table', g > 4, th); put('call', g > 5); put('bike', g > 6); put('balloon', g > 7); put('mgr', o.mgr); if (this.part.table && !this.part.table.who) this.part.table.sit('hamster'); this.shelf(g > 2 ? 'case' : 'rack');
    this.all = g > 4 || o.mgr ? WIDE : WHOLE; if (this.aim === WHOLE || this.aim === WIDE) this.aim = this.all; if (!this.go0) { this.go0 = true; this.view = { ...this.aim }; if (this.w) this.frame(); }
  }
  /* 하나를 새로 놓거나 치운다. 장사 중에 들인 것은 톡 튀어나온다 */
  fit1(k, key, make) {
    const a = this.part[k]; if ((a?.key || '') === key) return; if (a) { a.removeFromParent(); drop(a); delete this.part[k]; } if (!key) return; const G = this.part[k] = new T.Group(); G.key = key; make(G); this.s.add(G); if (this.go0 && this.t > 1) { G.scale.setScalar(.01); this.go(.45, q => G.scale.setScalar(Math.max(.01, ease.back(q)))); }
  }
  stall(th, t, pot) {
    const key = th + pot; if (this.key0 === key) return; this.key0 = key; const C = drop(this.cart), k = new Kit(), W = 3.3, D = 1.35;
    /* 몸통: 판자 */
    for (let i = 0; i < 9; i++) k.add(rbox(W / 9 - .012, .86, .08, .02), i % 2 ? t.a : new T.Color(t.a).multiplyScalar(.9), { p: [(i - 4) * W / 9, .78, D / 2] }); k.add(rbox(W, .84, D - .06, .03), new T.Color(t.a).multiplyScalar(.6), { p: [0, .78, -.03] }).add(rbox(W + .1, .1, .12, .03), t.w, { p: [0, .37, D / 2 + .01] }).add(rbox(W + .34, .12, D + .4, .04), new T.Color(t.w).lerp(new T.Color('#fff'), .22), { p: [0, 1.25, .04] }).add(rbox(W + .36, .05, .05, .02), t.b, { p: [0, 1.17, D / 2 + .22] });
    /* 바퀴 */
    for (const x of [-1.08, 1.08]) { k.add(torus(.33, .055), '#3a2a24', { p: [x, .38, D / 2 + .13] }).add(CYL, '#d9b06a', { p: [x, .38, D / 2 + .13], s: [.07, .1, .07], r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 4; i++) k.add(rbox(.035, .62, .035, .012), '#a9743f', { p: [x, .38, D / 2 + .13], r: [0, 0, i * Math.PI / 4] }); }
    for (const x of [-1, 1]) for (const z of [-.55, .62]) k.add(CYL, t.w, { p: [x * 1.6, 2.1, z], s: [.05, 1.75, .05] });
    /* 물결 천막 */
    const n = 11, w = 3.96 / n, sh = new T.Shape(); sh.moveTo(-w / 2, .3); sh.lineTo(w / 2, .3); sh.lineTo(w / 2, 0); sh.absarc(0, 0, w / 2, 0, Math.PI, true); sh.lineTo(-w / 2, .3); const vg = new T.ExtrudeGeometry(sh, { depth: .025, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 2, curveSegments: 12 }), f = new Kit();
    for (let i = 0; i < n; i++) { const c = i % 2 ? t.b : t.a, x = (i - (n - 1) / 2) * w; f.add(vg, c, { p: [x, 2.72, 1.14 + (i % 2) * .008] }).add(rbox(w + .004, .05, 1.36, .02), c, { p: [x, 3.27, .53], r: [.42, 0, 0] }).add(rbox(w + .004, .05, 1.1, .02), c, { p: [x, 3.34, -.56], r: [-.42, 0, 0] }); } C.add(f.mesh(felt({}, .5)), k.mesh(paint({ roughness: .66 })));
    /* 어묵 냄비와 주전자 */
    if (pot) { const q = new T.Group(), a = new Kit(), g = skewer(); [[-.2, .1], [0, .13], [.2, .09], [-.1, -.1], [.12, -.11]].forEach(([x, z], i) => a.add(g, '#e0a04c', { p: [x, .33, z], r: [-.1, 0, (i % 2 ? .1 : -.08) - x * .3], s: .95 })); q.add(potKit().mesh(metal({ roughness: .36, metalness: .5 })), brothKit().mesh(paint({ roughness: .14 }), 2), a.mesh(paint({ roughness: .42 }))); q.scale.setScalar(.66); q.position.set(1.2, 1.22, .4); C.add(q); } this.pot = pot;
    const kx = pot ? 1.36 : 1.2, kz = pot ? -.14 : .3, m = new Kit().add(lathe([[0, 0], [.2, 0], [.25, .1], [.24, .2], [.17, .28], [.12, .31], [0, .33]]), '#f2b52c', { p: [kx, 1.31, kz] }).add(tube([[.2, .1, 0], [.33, .14, 0], [.4, .28, 0]], .035, 10, 8), '#f2b52c', { p: [kx, 1.31, kz], r: [0, -.5, 0] }).add(torus(.2, .016, Math.PI, 18), '#5a3420', { p: [kx, 1.58, kz] }); C.add(m.mesh(metal({ roughness: .36, metalness: .8 })));
  }
  /* 붕어빵 틀. 앞으로 기울여서 익는 모습이 보인다 */
  plate(big) {
    if (this.big === big) return; const had = this.big !== undefined; this.big = big; if (this.panG) { this.panG.removeFromParent(); drop(this.panG); } const G = this.panG = new T.Group(), c = big ? 4 : 3, w = big ? 1.42 : 1.12, d = .66, k = new Kit(), b = new Kit(); G.position.set(big ? .3 : .1, 1.5, .24);
    b.add(rbox(w - .06, .2, d - .16, .04), '#4a4650', { p: [G.position.x, 1.39, .16] }); for (let i = 0; i < c + 1; i++) b.add(BALL, '#ff8a3a', { p: [G.position.x + (i - c / 2) * w / (c + 1.6), 1.36, .43], s: [.045, .03, .02] }); if (this.panB) { this.panB.removeFromParent(); drop(this.panB); } this.panB = new T.Group(); this.panB.add(b.mesh(paint({ roughness: .5 }))); this.s.add(this.panB);
    const P = new T.Group(); P.rotation.x = -Math.PI / 2 + .86; k.add(rbox(w, d, .08, .03), '#34313a').add(rbox(w + .05, .05, .11, .02), '#24222a', { p: [0, -d / 2, .01] }).add(rbox(w + .05, .05, .11, .02), '#24222a', { p: [0, d / 2, .01] }); this.pf = []; const s = (w - .1) / c / 1.92; for (let i = 0; i < c * 2; i++) { const x = (i % c - (c - 1) / 2) * (w - .06) / c, y = (.5 - (i / c | 0)) * d * .47; k.add(SPH, '#1c1a20', { p: [x, y, .035], s: [s * .92, s * .6, .012] }); this.pf.push({ x, y }); } P.add(k.mesh(metal({ roughness: .42, metalness: .7 })));
    this.fm ??= fishMat(); const im = this.pan = new T.InstancedMesh(fishGeo(1), this.fm, c * 2); im.frustumCulled = false; im.castShadow = true; P.add(im); this.fs = s; G.add(P); this.s.add(G); this.fish.t = 0; if (had) { G.scale.setScalar(.6); this.go(.4, q => G.scale.setScalar(.6 + .4 * ease.back(q))); }
  }
  /* 진열한 붕어빵 */
  shelf(k) { const G = this.part[k]; if (!G || G.im) return; const L = G.shelf, n = 7, im = G.im = new T.InstancedMesh(fishGeo(1), fishMat(), L.length * n), o = new T.Object3D(); im.material.u.uA.value = im.material.u.uB.value = 1; L.forEach((p, j) => { for (let i = 0; i < n; i++) { o.position.set(p[0] + (i - (n - 1) / 2) * .13, p[1], p[2]); o.rotation.set(0, Math.PI / 2 - .5, -.1 + (i % 3) * .06, 'YXZ'); o.scale.setScalar(k === 'case' ? .2 : .25); o.updateMatrix(); im.setMatrixAt(j * n + i, o.matrix); } }); im.castShadow = true; G.add(im); }

  /* ---------- 꾸미기 ---------- */
  dress(th, on = []) {
    const id = bossId(on); if (this.boss?.id !== id) { this.boss?.G.removeFromParent(); const b = this.boss = animal(id); b.G.position.set(0, 1.28, -.42); b.G.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); this.s.add(b.G); }
    const key = th + on; if (this.key1 === key) return; this.key1 = key; const t = THEMES[th] || THEMES.red, G = drop(this.trim), use = s => on.find(k => DECO[k].s === s); this.ticks = []; const put = g => { G.add(g); if (g.tick) this.ticks.push(g.tick); return g; };
    const sg = put(sign(use('sign'), t)); sg.position.set(0, 3.27, 1.27); sg.rotation.x = -.06;
    const wire = q => [lerp(-1.98, 1.98, q), 2.68 - .17 * (1 - Math.abs(((q * 2) % 1) * 2 - 1) ** 2), 1.24], c = new Kit(); for (let i = 0; i < 2; i++) c.add(tube([0, .25, .5, .75, 1].map(q => wire((i + clamp(q, .001, .999)) / 2)), .012, 24, 6), '#2a1a16'); G.add(c.mesh(paint(), 0)); put(lamps(use('light'), Array.from({ length: 8 }, (_, i) => wire((i + .5) / 8)), .052, t.l));
    for (const k of on) if (DECO[k].tab === 'yard' || DECO[k].tab === 'roof') put(prop(k));
  }
  /* 꾸미는 동안 그 자리를 가까이 본다 */
  focus(k) { this.aim = SPOT[k] || this.all; if (this.still) { this.view = { ...this.aim }; this.frame(); } }
  shine(k) { const a = SPOT[k] || this.all; for (let i = 0; i < 26; i++) this.star.add({ p: [a.x + rand(-a.w, a.w) * .36, a.y + rand(-a.h, a.h) * .3, a.z + .25], v: [rand(-.25, .25), rand(.1, .7), rand(.1)], l: rand(.5, 1.1), s0: rand(.05, .13), s1: .01, k: 1, c: i % 3 ? '#ffd86a' : '#fff', r: rand(3), w: rand(-3, 3) }); }
  /* 키웠을 때 틀에서, 설비를 들였을 때 그 자리에서 반짝인다 */
  cheer(k, n = 8) { const at = k ? { alba: [-1, 2, 0], stove: [0, .6, 1.8], case: [-.97, 1.7, .7], pan: [.3, 1.7, .7], table: [2.1, 1.6, .3], call: [1, 2, 0], bike: [0, 1, 2.6], balloon: [-1.5, 4.2, .6], mgr: [-2.14, 1.2, 1.1] }[k] : [.15, 1.75, .6]; for (let i = 0; i < n; i++) { const a = rand(6.28), v = rand(.5, 1.3); this.star.add({ p: [at[0] + Math.cos(a) * .2, at[1], at[2]], v: [Math.cos(a) * v, rand(.4, 1.4), .15], g: 2.2, l: rand(.4, .8), s0: rand(.06, .14), s1: .01, k: 1, c: i % 3 ? '#ffd86a' : '#fff', r: rand(3), w: 4 }); } }
  town(i) { if (this.ti === i) return; this.ti = i; const t = TOWNS[i]; this.wx.set(t.wx); this.hemi.color.set(t.hemi[0]); this.hemi.groundColor.set(t.hemi[1]); this.rim.color.set(t.hemi[0]); this.ground.material.color.set(['#c9d6f7', '#a9b5dc', '#a58aa8', '#6f7d78', '#877a98'][i]); this.dirty = true; this.snow(i < 2); }
  /* 눈 오는 동네의 눈사람과 눈더미 */
  snow(on) {
    const G = drop(this.yard); if (!on) return; const k = new Kit(); k.add(SPH, '#f4f7ff', { p: [-2.32, .3, -1.25], s: [.38, .34, .38] }).add(SPH, '#f4f7ff', { p: [-2.32, .82, -1.25], s: .27 }).add(CONE, '#ff9a3a', { p: [-2.3, .82, -.93], s: [.035, .16, .035], r: [Math.PI / 2, 0, 0] }).add(BALL, '#2a1a16', { p: [-2.41, .89, -1.01], s: .03 }).add(BALL, '#2a1a16', { p: [-2.22, .89, -1.01], s: .03 }).add(torus(.2, .055), '#d8402c', { p: [-2.32, .62, -1.25], r: [Math.PI / 2, 0, 0] }).add(CYL, '#2f3a6a', { p: [-2.32, 1.06, -1.25], s: [.25, .03, .25] }).add(CYL, '#2f3a6a', { p: [-2.32, 1.17, -1.25], s: [.16, .2, .16] }); for (let i = 0; i < 9; i++) k.add(SPH, '#dfe8ff', { p: [rand(-4, 4), -.05, rand(-1.8, 3)], s: [rand(.3, .8), rand(.08, .16), rand(.25, .5)] }); G.add(k.mesh(felt({}, .5)));
  }

  /* ---------- 손님 ---------- */
  get room() { return this.g > 4 ? 3 : 2; }
  /* 손님이 온다. pic: 주문 그림, n: 개수, pay(손님): 값을 치를 때. 자리가 없으면 false */
  come(id, pic, n, pay) {
    if (this.shut) return false; const used = this.walk.filter(w => w.st !== 'out').map(w => w.i), free = [...Array(this.room).keys()].filter(i => !used.includes(i)); if (!free.length || this.walk.some(w => w.id === id)) return false; const i = free[Math.floor(Math.random() * free.length)], s = SEAT[i], a = animal(id), G = a.G; G.scale.multiplyScalar(SK); G.traverse(o => { if (o.isMesh) o.receiveShadow = false; }); const x0 = s.d * 3.55; G.position.set(x0, SY, s.z + .3); G.rotation.y = -s.d * 1.05; this.act.add(G);
    this.walk.push({ id, a, i, s, x0, st: 'in', t: 0, T: Math.abs(x0 - s.x) / 1.5, hold: rand(.8, 1.3), pic, n, pay, h: G.scale.y }); return true;
  }
  stepWalk(dt) {
    let see = 0; for (const w of [...this.walk]) {
      w.t += dt; const { a, s } = w, G = a.G, hop = this.still ? 0 : Math.abs(Math.sin(w.t * 9)), roll = this.still ? 0 : Math.sin(w.t * 9) * .07;
      if (w.st === 'in') { const k = clamp(w.t / w.T), e = smooth(.72, 1, k); G.position.set(lerp(w.x0, s.x, k), SY + hop * .075 * (1 - e), lerp(s.z + .3, s.z, e)); G.rotation.set(0, lerp(-s.d * 1.05, s.r, e), roll * (1 - e)); if (k === 1) { w.st = 'wait'; w.t = 0; w.b = new T.Sprite(new T.SpriteMaterial({ map: bubble(w.pic, w.n), depthTest: false, toneMapped: false, transparent: true })); w.b.renderOrder = 6; w.b.center.set(.5, 0); w.b.position.set(s.x, SY + w.h * (HIGH[w.id] || 1.36), s.z); this.act.add(w.b); } }
      else if (w.st === 'wait') { see = s.d * .42; const q = ease.back(clamp(w.t / .28)); w.b.scale.set(.66 * q + .001, .566 * q + .001, 1); if (w.t > w.hold) { w.st = 'give'; w.t = 0; w.g = this.bagM.clone(); this.act.add(w.g); this.boss.set('happy'); this.bt = .55; } }
      else if (w.st === 'give') { see = s.d * .42; const k = ease.out(clamp(w.t / .34)), g = w.g; g.position.set(lerp(s.x * .5, s.x + Math.sin(s.r) * .42, k), lerp(1.62, SY + .18, k) + Math.sin(Math.PI * k) * .38, lerp(.72, s.z + Math.cos(s.r) * .42, k)); g.rotation.y = lerp(3, s.r, k); g.scale.setScalar(.55 + .2 * k); if (w.t > .34) { w.st = 'got'; w.t = 0; a.set('happy'); w.b.material.dispose(); w.b.removeFromParent(); G.attach(g); for (let i = 0; i < 4; i++) this.star.add({ p: [s.x + rand(-.3, .3), SY + .8 + rand(.3), s.z + .3], v: [rand(-.3, .3), rand(.5, .9), .1], l: rand(.6, 1), s0: .08, s1: .13, k: 2, c: '#ff7a8c', d: 1 }); w.pay?.(w); } }
      else if (w.st === 'got') { if (w.t > .75) { w.st = 'out'; w.t = 0; a.set('eat'); } }
      else { const k = w.t / w.T, e = smooth(0, .22, k); G.position.set(lerp(s.x, w.x0, k * k * .25 + k * .75), SY + hop * .075, s.z + .4 * e); G.rotation.set(0, lerp(s.r, s.d * 1.05, e), roll); if (k >= 1) { G.removeFromParent(); this.walk.splice(this.walk.indexOf(w), 1); } }
      a.step(dt);
    } this.see = see;
  }
  /* 화면 위 자리. 돈 표시와 누를 곳에 쓴다 */
  proj(x, y, z) { const v = V(x, y, z).project(this.cam); return { x: (v.x * .5 + .5) * this.w, y: (.5 - v.y * .5) * this.h }; }
  head(w) { const p = w.a.G.position; return this.proj(p.x, p.y + w.h * 1.45, p.z); }
  /* 누른 동물이 폴짝 뛴다. 누구인지 돌려준다 */
  poke(x, y) {
    let b = null, m = 52; for (const a of [this.boss, ...this.walk.map(w => w.a), ...Object.values(this.part).map(p => p.visible && p.a).filter(Boolean)]) { const v = V(0, 0, 0); a.head.getWorldPosition(v); v.y += .72 * a.G.scale.y; const p = this.proj(v.x, v.y, v.z), d = Math.hypot(p.x - x, p.y - y); if (d < m) { m = d; b = a; v.w0 = p; b.at = v; } } if (!b) return null; const v = b.at; b.hop = .7; for (let i = 0; i < 5; i++) this.star.add({ p: [v.x + rand(-.2, .2), v.y + .3, v.z + .2], v: [rand(-.4, .4), rand(.6, 1.1), .1], l: rand(.6, .9), s0: .09, s1: .14, k: 2, c: '#ff7a8c', d: 1 }); return b.id;
  }
  /* 선물을 문 길고양이. on: 나타남, 아니면 돌아감 */
  gift(on) {
    if (on) { if (this.cat) return; const a = animal('stray'); a.G.scale.multiplyScalar(1.05); a.G.position.set(3.4, .4, 2.5); this.act.add(a.G); this.cat = { a, t: 0, st: 'in' }; } else if (this.cat && this.cat.st !== 'out') { this.cat.st = 'out'; this.cat.t = 0; this.cat.a.set('happy'); this.cat.b?.removeFromParent(); }
  }
  giftAt() { const c = this.cat; if (!c || c.st !== 'sit') return null; const p = c.a.G.position; return this.proj(p.x, p.y + .5, p.z); }
  stepCat(dt) {
    const c = this.cat; if (!c) return; c.t += dt; const G = c.a.G, hop = Math.abs(Math.sin(c.t * 9)) * .07; if (c.st === 'in') { const k = clamp(c.t / 2.2); G.position.set(lerp(3.4, .5, k), .4 + hop * (1 - smooth(.9, 1, k)), 2.5); G.rotation.y = lerp(-1.1, -.15, smooth(.8, 1, k)); if (k === 1) { c.st = 'sit'; const b = c.b = new T.Sprite(new T.SpriteMaterial({ map: bubble('m_gift'), depthTest: false, toneMapped: false, transparent: true })); b.renderOrder = 6; b.center.set(.5, 0); b.position.set(.5, 1.5, 2.5); this.act.add(b); } }
    else if (c.st === 'sit') { const q = .74 + Math.sin(c.t * 5) * .03; c.b.scale.set(q, q * .857, 1); } else { const k = clamp(c.t / 2.4); G.position.set(lerp(.5, -3.6, k * k * .4 + k * .6), .4 + hop, 2.55); G.rotation.y = lerp(-.15, -1.1, smooth(0, .2, k)); if (k === 1) { G.removeFromParent(); this.cat = null; return; } } c.a.step(dt);
  }
  stepBike(dt) {
    const G = this.part.bike; if (!G) return; if (!G.go) { if ((G.wait -= dt) > 0 || this.shut) return; G.go = 1; G.k = 0; G.visible = true; G.scale.setScalar(1); this.onride?.(); } G.k += dt / 2.9; const k = G.k; G.position.set(lerp(-4.4, 4.6, k), 0, 2.95); G.b.position.y = this.still ? 0 : Math.abs(Math.sin(this.t * 14)) * .022; G.b.rotation.z = Math.sin(this.t * 5) * .012; G.a.step(dt); if (Math.random() < dt * 14) this.puff.add({ p: [G.position.x - .95, .2, 2.95], v: [-.5, rand(.1, .3), 0], l: rand(.4, .8), s0: .05, s1: .24, o: .35, k: 3, c: '#e8ecff', r: rand(6) }); if (k >= 1) { G.go = 0; G.visible = false; G.wait = rand(11, 17); }
  }

  /* ---------- 카메라 ---------- */
  /* 위아래 여백(px)을 비워두고 노점이 가운데 오게 */
  size(w, h, top, bot) { if (this.w === w && this.h === h && this.pt === top && this.pb === bot) return; this.w = w; this.h = h; this.pt = top; this.pb = bot; this.frame(); this.dirty = true; }
  frame() { const c = this.cam, { w, h } = this; if (!w) return; const v = this.view, vh = Math.max(140, h - this.pt - this.pb), a = w / h, need = Math.max(v.h / vh, v.w / w); c.fov = 30; c.aspect = a; const d = need * h / 2 / Math.tan(15 * Math.PI / 180); const mid = (this.pt + vh / 2) / h, off = (mid - .5) * need * h; c.position.set(v.x + .5, v.y + off + d * .1, v.z + d); c.lookAt(v.x, v.y + off, v.z); c.updateProjectionMatrix(); c.updateMatrixWorld(true); this.base = c.position.clone(); this.to = V(v.x, v.y + off, v.z); }

  /* ---------- 움직임 ---------- */
  go(d, f, done) { this.tw.push({ t: 0, d, f, done }); }
  /* 틀에서 저절로 구워지는 모습: 붓고, 뒤집고, 꺼낸다 */
  cook(dt) {
    const q = this.fish, T0 = 5.2, o = q.o ??= new T.Object3D(), U = this.fm.u, n = this.pf.length; q.t += dt; if (q.t > T0) { q.t = 0; } const t = q.t, s = this.fs; U.uA.value = t < 2.2 ? .02 + t * .05 : 1; U.uB.value = clamp((t - .3) / 1.7);
    for (let i = 0; i < n; i++) { const p = this.pf[i], a = i * .07, inn = ease.back(clamp((t - .15 - a) / .3)), fl = clamp((t - 2.05 - a) / .36), out = clamp((t - 4.35 - a) / .34), hop = Math.sin(Math.PI * fl) * .26 + Math.sin(Math.PI * Math.min(1, out)) * .3; o.position.set(p.x - out * .5, p.y + out * .1, .07 + hop); o.rotation.set(Math.PI * (fl < .5 ? 2 * fl * fl : 1 - (-2 * fl + 2) ** 2 / 2), 0, 0); o.scale.setScalar(Math.max(.0001, s * inn * (1 - out * out))); o.updateMatrix(); this.pan.setMatrixAt(i, o.matrix); }
    this.pan.instanceMatrix.needsUpdate = true; if (q.f !== (q.f = t > 4.7)) { if (q.f) { const G = this.part.case || this.part.rack; if (G?.im) this.go(.3, k => { G.im.scale.setScalar(1 + Math.sin(k * Math.PI) * .06); }); } }
  }
  step(dt) {
    this.t += dt; const t = this.t; this.wx.step(dt); this.puff.step(dt); this.star.step(dt); this.ticks.forEach(f => f(t, dt)); for (const k in this.part) this.part[k].tick?.(t, dt); for (const w of [...this.tw]) { w.t += dt; const k = clamp(w.t / w.d); w.f(k); if (k === 1) { this.tw.splice(this.tw.indexOf(w), 1); w.done?.(); } }
    let mv = 0; for (const n in this.view) { const g = this.aim[n] - this.view[n]; if (Math.abs(g) > .002) { this.view[n] += g * Math.min(1, dt * 7); mv = 1; } } if (mv) this.frame();
    this.cook(dt); this.stepWalk(dt); this.stepCat(dt); this.stepBike(dt); const B = this.boss; this.look += (this.see - this.look) * Math.min(1, dt * 6); if (this.bt > 0 && (this.bt -= dt) <= 0) B.set('idle'); B.step(dt, this.look); if (!(this.bt > 0)) { B.L.rotation.x = -1.15 + Math.sin(t * 3) * .12; B.R.rotation.x = -1.15 + Math.sin(t * 3 + 2) * .12; }
    for (const a of [B, ...this.walk.map(w => w.a), ...Object.values(this.part).map(p => p.a).filter(Boolean)]) if (a.hop > 0) { a.y0 ??= a.G.position.y; a.hop -= dt; a.G.position.y = a.y0 + Math.abs(Math.sin(a.hop / .7 * Math.PI * 2)) * .16; if (a.hop <= 0) { a.G.position.y = a.y0; a.y0 = undefined; } }
    if (this.pot && Math.random() < dt * 4) this.puff.add({ p: [1.2 + rand(-.15, .15), 1.7, .4], v: [rand(-.04, .06), rand(.3, .55), .03], l: rand(1, 1.7), s0: .07, s1: .36, o: .22, k: 3, c: '#fff1df', r: rand(6), w: rand(-.5, .5) }); if (Math.random() < dt * 5) this.puff.add({ p: [(this.big ? .3 : .1) + rand(-.4, .4), 1.72, .25], v: [rand(-.05, .12), rand(.4, .7), .05], l: rand(1.4, 2.2), s0: .1, s1: .5, o: .24, k: 3, c: '#fff1df', r: rand(6), w: rand(-.5, .5) });
    if (this.base && !this.still) { this.cam.position.x = this.base.x + Math.sin(t * .22) * .3; this.cam.lookAt(this.to); this.cam.updateMatrixWorld(true); this.bd.view.material.uniforms.off.value.x = Math.sin(t * .22) * .006; }
  }
  /* 손님을 모두 돌려보낸다. 꾸미거나 이사할 때 */
  clear() { this.walk.forEach(w => { w.a.G.removeFromParent(); w.g?.removeFromParent(); w.b?.removeFromParent(); }); this.walk = []; if (this.cat) { this.cat.a.G.removeFromParent(); this.cat.b?.removeFromParent(); this.cat = null; } }
  draw() { if (this.dirty && this.w) { this.dirty = false; const c = new T.PerspectiveCamera(62, this.w / this.h, .5, 90), ny = 1 - 2 * (this.pt + (this.h - this.pt - this.pb) * .5) / this.h; c.position.set(0, 1.7, 1); c.rotation.set(-Math.atan(ny * Math.tan(31 * Math.PI / 180)) + .06, 0, 0); c.updateMatrixWorld(true); this.bd.shoot(this.ti || 0, c, this.w, this.h, .6, [-8.2, 16.6, -38]); this.wx.u.dpr.value = this.r.getPixelRatio() * this.h / 844; } this.r.render(this.s, this.cam); }
}
/* 귀나 모자가 높은 손님은 말풍선을 더 높이 띄운다 */
const HIGH = { rabbit: 1.75, squirrel: 1.45, fox: 1.42, pig: 1.62, penguin: 1.45, owl: 1.45 };
