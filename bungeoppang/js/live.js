/* 한입 방송 장면: 북극곰이 큰 붕어빵을 들고 있다. 누른 곳을 베어 문다 */
import { T, Kit, felt, paint, metal, SPH, BALL, CYL, torus, caps, rbox, lathe, tube, canvas, halo, drop, lerp, rand, clamp, ease } from './gfx.js';
import { BiteFish } from './bite.js';
import { fishGeo, fishMat, goldMat } from './fish.js';
import { animal } from './animals.js';
import { Backdrop, TOWNS } from './town.js';
import { Puffs } from './fx.js';
import { FILL, DECO } from './data.js';
import { THEMES } from './counter.js';
import { lamps, bossId } from './deco.js';

const K = .64, REST = { x: -.02, y: .13, z: .74, rx: -.1, ry: 0, rz: .02 }, MOUTH = [0, .5, .7], TOP = -.34; // 붕어빵 크기, 들고 있는 자리, 입, 상판 높이
const V = (x, y, z) => new T.Vector3(x, y, z);

/* 튀는 부스러기 */
class Crumbs {
  constructor(n = 44) { this.n = n; this.m = new T.InstancedMesh(new T.DodecahedronGeometry(1), new T.MeshStandardMaterial({ roughness: .9 }), n); this.m.frustumCulled = false; this.p = Array.from({ length: n }, () => ({ l: 0, p: V(0, -9, 0), v: V(0, 0, 0), s: 0, r: 0 })); this.i = 0; this.o = new T.Object3D(); this.c = new T.Color(); for (let i = 0; i < n; i++) this.m.setColorAt(i, this.c.set('#d98a3a')); }
  burst(x, y, z, n, col) { for (let i = 0; i < n; i++) { const q = this.p[this.i = (this.i + 1) % this.n], a = rand(6.28); q.l = rand(.7, 1.5); q.p.set(x + rand(-.1, .1), y + rand(-.1, .08), z + rand(.02, .1)); q.v.set(Math.cos(a) * rand(.2, .9), rand(.3, 1.6), rand(.1, .9)); q.s = rand(.006, .017); q.r = rand(6); this.m.setColorAt(this.i, this.c.set(i % 4 === 0 ? col : ['#e09a45', '#c9752a', '#f3c47a'][i % 3])); } this.m.instanceColor.needsUpdate = true; }
  step(dt) { this.p.forEach((q, i) => { if (q.l > 0) { q.l -= dt; q.v.y -= 5.4 * dt; q.p.addScaledVector(q.v, dt); q.r += dt * 6; if (q.p.y < TOP + .012 && q.p.z < 1.75) { q.p.y = TOP + .012; q.v.set(q.v.x * .4, Math.abs(q.v.y) * .22, q.v.z * .4); } } const k = q.s * clamp(q.l * 4); this.o.position.copy(q.p); this.o.rotation.set(q.r, q.r * .7, 0); this.o.scale.setScalar(Math.max(k, 1e-5)); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); }); this.m.instanceMatrix.needsUpdate = true; }
}

export class Live {
  constructor(r, env) {
    this.r = r; const s = this.s = new T.Scene(); s.environment = env; s.environmentIntensity = .5; this.cam = new T.PerspectiveCamera(28, .5, .1, 60); this.t = 0; this.bd = new Backdrop(r); s.add(this.bd.view);
    this.hemi = new T.HemisphereLight('#aab6f5', '#9a6040', 1.05); const k = this.key = new T.SpotLight('#ffd2a0', 26, 14, .8, .9, 2); k.position.set(-1.1, 2.7, 3.1); k.target.position.set(0, .25, .3); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -.0006; k.shadow.normalBias = .012; k.shadow.radius = 4; k.shadow.camera.near = .5; const f = new T.DirectionalLight('#fff0e0', 1.05); f.position.set(.8, 1.2, 5); const b = this.rim = new T.DirectionalLight('#ff9ac0', 1.7); b.position.set(3, 2.5, -4); const w = new T.PointLight('#ffb060', 2.2, 5, 1.8); w.position.set(0, 1.9, .8); s.add(this.hemi, k, k.target, f, b, w);
    this.wear(bossId());
    const arm = new Kit().add(caps(.088, .84), '#d8402c', { p: [0, .5, 0] }).geo(), paw = new Kit().add(SPH, '#fbf6ee', { s: [.115, .1, .105] }).add(SPH, '#fbf6ee', { p: [-.062, .055, .045], s: .046 }).add(SPH, '#fbf6ee', { p: [0, .072, .055], s: .049 }).add(SPH, '#fbf6ee', { p: [.062, .055, .045], s: .046 }).add(torus(.092, .032), '#fff3df', { p: [0, -.09, -.01], r: [1.35, 0, 0] }).geo(), fm = felt({}, .75);
    this.arms = [-1, 1].map(d => { const A = new T.Mesh(arm, fm), P = new T.Mesh(paw, fm); A.castShadow = P.castShadow = P.receiveShadow = true; s.add(A, P); return { d, A, P, sh: V(d * .35, .17, .0), at: V(d * .4, -.1, .75), g: [d * .5, -.4] }; });
    this.fish = new BiteFish(); this.fish.g.scale.setScalar(K); this.hold = new T.Group(); this.hold.add(this.fish.g); s.add(this.hold); this.crumbs = new Crumbs(); s.add(this.crumbs.m); this.puff = new Puffs(36, false); s.add(this.puff.m); this.set = new T.Group(); s.add(this.set); this.bag = new T.Group(); s.add(this.bag); this.ray = new T.Raycaster(); this.shut(); this.pose = { ...REST }; this.phase = ''; this.chew = 0; this.sway = 0;
  }
  /* 차림이 바뀌면 인형을 갈아입힌다 */
  wear(id) { if (this.boss?.id === id) return; this.boss?.G.removeFromParent(); const a = this.boss = animal(id); a.G.position.set(0, 0, -.12); a.L.visible = a.R.visible = false; a.G.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); this.s.add(a.G); this.head = a.head; }
  shut() { this.fish.g.visible = this.arms[0].A.visible = true; }
  /* 노점 안쪽 꾸밈: 천막 끝자락, 전구, 상판, 마이크, 방송 등 */
  build(th, ti, on = []) {
    this.wear(bossId(on)); const lt = on.find(k => DECO[k].s === 'light') || '', key = th + ti + lt; if (this.key0 === key) return; this.key0 = key; this.ti = ti; this.dirty = true; const t = THEMES[th] || THEMES.red, G = drop(this.set), k = new Kit(), f = new Kit(), C = t0 => new T.Color(t0); const q = TOWNS[ti]; this.hemi.color.set(q.hemi[0]);
    for (let i = 0; i < 7; i++) k.add(rbox(1.5, .1, 1.9, .03), C(['#b9763f', '#a96a37', '#c4824a'][i % 3]), { p: [(i - 3) * 1.51, TOP - .05, .85] }); k.add(rbox(10.6, .16, .12, .04), t.w, { p: [0, TOP - .09, 1.83] }).add(rbox(10.6, 1.2, .1, .02), C(t.a).multiplyScalar(.75), { p: [0, TOP - .75, 1.76] });
    const n = 13, w = .34, sh = new T.Shape(); sh.moveTo(-w / 2, .34); sh.lineTo(w / 2, .34); sh.lineTo(w / 2, 0); sh.absarc(0, 0, w / 2, 0, Math.PI, true); sh.lineTo(-w / 2, .34); const vg = new T.ExtrudeGeometry(sh, { depth: .02, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 12 }); for (let i = 0; i < n; i++) f.add(vg, i % 2 ? t.b : t.a, { p: [(i - (n - 1) / 2) * w, 1.92, .35 + (i % 2) * .007] });
    const L = Array.from({ length: 7 }, (_, i) => [(i - 3) * .42, 1.675 + .05 * Math.cos(i * 2.1), .42]); G.add(this.lamp = lamps(lt, L, .036, t.l)); for (const p of L) k.add(CYL, '#2a1a16', { p: [p[0], p[1] + .05, p[2]], s: [.007, .12, .007] });
    /* 마이크 */
    const m = new Kit(), mx = -.55, mz = 1.38; m.add(lathe([[0, 0], [.13, 0], [.135, .012], [.12, .026], [.03, .034], [0, .036]]), '#3a3d48', { p: [mx, TOP, mz] }).add(tube([[mx, TOP + .03, mz], [mx - .02, TOP + .12, mz], [mx + .05, TOP + .2, mz - .05]], .011, 14, 8), '#8f95a5').add(new T.CapsuleGeometry(.048, .06, 8, 24), '#c9ced9', { p: [mx + .07, TOP + .25, mz - .07], r: [-.5, 0, -.35] }).add(torus(.05, .008), '#ffc83e', { p: [mx + .06, TOP + .225, mz - .06], r: [1.1, .3, 0] }); G.add(m.mesh(metal({ roughness: .35, metalness: .7 })));
    /* 방송 등 */
    const tv = canvas(512, 176, (g, a, b) => { g.fillStyle = '#2a0f14'; g.fillRect(0, 0, a, b); g.fillStyle = '#ff5a4a'; g.beginPath(); g.arc(84, b / 2, 26, 0, 7); g.fill(); g.font = '104px Jua,sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#ffe6dc'; g.fillText('방송 중', 134, b / 2 + 6); }), sg = new T.Mesh(new T.PlaneGeometry(.52, .179), new T.MeshBasicMaterial({ map: tv, toneMapped: false })), hl = halo('#ff4a3a', 1.05, .5); sg.geometry.userData.own = sg.material.userData.own = 1; sg.position.set(-.5, 1.36, -.3); sg.rotation.y = .2; hl.position.set(-.5, 1.36, -.26); k.add(rbox(.57, .23, .05, .03), '#4a2a26', { p: [-.505, 1.36, -.335], r: [0, .2, 0] }).add(CYL, '#2a1a16', { p: [-.68, 1.62, -.33], s: [.005, .34, .005] }).add(CYL, '#2a1a16', { p: [-.34, 1.62, -.36], s: [.005, .34, .005] }); G.add(hl, sg);
    const km = k.mesh(paint({ roughness: .62 })), va = f.mesh(felt({}, .5)); km.receiveShadow = true; G.add(km, va);
  }
  /* 봉투에 남은 붕어빵 */
  wait(l) {
    const G = drop(this.bag), k = new Kit(), x = .47, z = 1.28, w = .17, h = .22, col = '#e8cfa2'; const g = new T.PlaneGeometry(1, 1, 18, 6), p = g.attributes.position; k.add(rbox(w * 2, h, .2, .02), col, { p: [x, TOP + h / 2, z] }).add(rbox(w * 1.5, .1, .012, .004), '#d8432f', { p: [x, TOP + .12, z + .104] });
    for (let i = 0; i < 9; i++) k.add(rbox(w * 2 / 9 - .004, .05 + (i % 2) * .018, .012, .003), col, { p: [x - w + (i + .5) * w * 2 / 9, TOP + h + .012, z + .098] }).add(rbox(w * 2 / 9 - .004, .05 + ((i + 1) % 2) * .018, .012, .003), '#c9ad7c', { p: [x - w + (i + .5) * w * 2 / 9, TOP + h + .012, z - .094] }); g.dispose(); G.add(k.mesh(paint({ roughness: .85 })));
    l.slice(0, 3).forEach((q, i) => { const m = fishMat(), F = FILL[q.f]; m.u.uA.value = m.u.uB.value = 1; m.u.uTint.value.set(F.c); m.u.uMix.value = F.mix; const f = new T.Mesh(fishGeo(1), q.gold ? goldMat() : m); f.material.userData.own = 1; f.scale.setScalar(.2); f.position.set(x - .075 + i * .085, TOP + h + .055 + (i % 2) * .025, z - .03 + i * .03); f.rotation.set(.1, .25, 1.45 + (i - 1) * .22); f.castShadow = true; G.add(f); });
  }
  /* 새 붕어빵을 든다 */
  next(q) { const F = FILL[q.f]; this.fish.reset(q.f, { c: F.c, mix: F.mix, gold: q.gold }); this.q = q; this.fish.body.visible = true; this.hold.visible = true; this.grip(true); this.pose = { ...REST, y: -.95 }; this.phase = 'in'; this.pt = 0; this.chew = 0; this.ate = 0; }
  /* 남은 자리 가운데 왼쪽 아래와 오른쪽 아래를 잡는다 */
  grip(now) { for (const a of this.arms) { a.to = this.fish.edge(a.d); if (now) a.g = [...a.to]; } }
  /* 화면 좌표(-1~1)로 누른 곳. 붕어빵 위가 아니면 null */
  pick(nx, ny) { this.ray.setFromCamera({ x: nx, y: ny }, this.cam); const m = this.fish.g.matrixWorld.clone().invert(), o = this.ray.ray.origin.clone().applyMatrix4(m), d = this.ray.ray.direction.clone().transformDirection(m), k = (.12 - o.z) / d.z, x = o.x + d.x * k, y = o.y + d.y * k; if (this.fish.has(x, y)) return [x, y]; const q = this.fish.near(x, y); return q && Math.hypot(q[0] - x, q[1] - y) < .22 ? q : null; }
  get free() { return this.phase === '' || this.phase === 'back' && this.pt > .12; }
  /* 한입. 물고 나면 cb(결과) */
  bite(x, y, cb) { if (!this.free || !this.fish.left) return false; this.phase = 'go'; this.pt = 0; this.from = { ...this.pose }; this.p = [x, y]; this.cb = cb; const r = clamp(-x * .22, -.2, .2), c = Math.cos(r), s = Math.sin(r), ix = x * K, iy = y * K; this.goal = { x: MOUTH[0] - (ix * c - iy * s), y: MOUTH[1] - (ix * s + iy * c), z: MOUTH[2] + .14, rx: .05, ry: clamp(x * .3, -.25, .25), rz: r }; return true; }
  size(w, h, top, bot) { if (this.w === w && this.h === h && this.pt0 === top && this.pb === bot) return; this.w = w; this.h = h; this.pt0 = top; this.pb = bot; this.dirty = true; const c = this.cam, vh = Math.max(150, h - top - bot), need = Math.max(1.98 / vh, 1.5 / w), d = need * h / 2 / Math.tan(14 * Math.PI / 180), mid = (top + vh / 2) / h, off = (mid - .5) * need * h; c.aspect = w / h; c.position.set(0, .62 + off + d * .045, d + .7); c.lookAt(0, .52 + off, .4); c.updateProjectionMatrix(); c.updateMatrixWorld(true); }
  step(dt) {
    this.t += dt; this.lamp?.tick?.(this.t); const t = this.t, a = this.boss, P = this.pose; this.pt += dt; let lean = 0, open = false;
    const mix = (A, B, k) => { for (const n in P) P[n] = lerp(A[n], B[n], k); };
    if (this.phase === 'in') { const k = clamp(this.pt / .55); mix({ ...REST, y: -.95 }, REST, 1 - (1 - k) ** 3 + Math.sin(k * Math.PI) * .06); if (k >= 1) this.phase = ''; }
    else if (this.phase === 'go') { const k = clamp(this.pt / .2); mix(this.from, this.goal, k * k * (3 - 2 * k)); lean = k; open = true; if (k >= 1) { this.phase = 'chomp'; this.pt = 0; this.chomp(); } }
    else if (this.phase === 'chomp') { const k = clamp(this.pt / .13); mix(this.goal, this.goal, 1); P.y += Math.sin(k * Math.PI * 3) * .012; P.z -= Math.sin(k * Math.PI) * .03; lean = 1 + Math.sin(k * Math.PI) * .7; if (k >= 1) { this.phase = this.fish.left ? 'back' : 'gone'; this.pt = 0; } }
    else if (this.phase === 'back') { const k = clamp(this.pt / .3), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; mix(this.goal, REST, e); lean = 1 - k; if (k >= 1) this.phase = ''; }
    const idle = this.phase === '' ? 1 : 0; this.sway = lerp(this.sway, idle, Math.min(1, dt * 5)); const sw = this.still ? 0 : this.sway, H = this.hold; H.position.set(P.x + Math.sin(t * 1.1) * .012 * sw, P.y + Math.sin(t * 1.7) * .014 * sw, P.z); H.rotation.set(P.rx, P.ry + Math.sin(t * .9) * .09 * sw, P.rz + Math.sin(t * 1.3) * .025 * sw); H.visible = this.phase !== 'gone' && this.fish.left > 0;
    if (this.chew > 0) this.chew -= dt; a.step(dt); const ch = this.chew > 0 ? Math.sin(t * 21) : 0, hd = this.head; hd.scale.set(1 + ch * .022 + (this.chew > 0 ? .035 : 0), 1 - ch * .026, 1); hd.position.z = lean * .05; hd.rotation.x = lean * .16 + (this.chew > 0 ? -.03 : 0); hd.rotation.y = Math.sin(t * .7) * .05; hd.position.y += -lean * .05 + ch * .008; a.face(this.chew > 0 || this.joy > 0 ? 'happy' : a.blink < 0 ? 'shut' : 'open', open || this.joy > 0 && this.chew <= 0 ? 'wow' : 'smile'); if (this.joy > 0) this.joy -= dt;
    H.updateMatrixWorld(true); for (const A of this.arms) { if (A.to) { A.g[0] = lerp(A.g[0], A.to[0], Math.min(1, dt * 8)); A.g[1] = lerp(A.g[1], A.to[1], Math.min(1, dt * 8)); } const e = A.at; if (H.visible) e.set(A.g[0], A.g[1], .16).applyMatrix4(this.fish.g.matrixWorld); else e.lerp(V(A.d * (this.joy > 0 ? .62 : .4), this.joy > 0 ? .55 + Math.sin(t * 14 + A.d) * .05 : -.2, .5), Math.min(1, dt * 9)); const q = V().subVectors(e, A.sh), l = q.length(); A.A.position.copy(A.sh); A.A.scale.set(1, l * .97, 1); A.A.quaternion.setFromUnitVectors(V(0, 1, 0), q.normalize()); A.P.position.copy(e); A.P.rotation.set(.2, 0, -A.d * .55 + (H.visible ? H.rotation.z : 0)); }
    this.crumbs.step(dt); this.puff.step(dt); if (this.hot > 0 && H.visible) { this.hot -= dt; if (Math.random() < dt * 14 && this.last) { const c = V(this.last.cx, this.last.cy, .1).applyMatrix4(this.fish.g.matrixWorld); this.puff.add({ p: [c.x + rand(-.08, .08), c.y + .04, c.z + .05], v: [rand(-.04, .04), rand(.2, .4), .03], l: rand(.8, 1.4), s0: .05, s1: .26, o: .2, k: 3, c: '#fff4e6', r: rand(6), w: rand(-.5, .5) }); } }
  }
  chomp() { const l0 = this.fish.left, r = this.fish.bite(...this.p); r.last = !this.fish.left; r.rest = this.fish.rest; this.last = r; this.chew = .85; this.hot = 1.6; if (r.last) this.hold.visible = false; else this.grip(); this.crumbs.burst(MOUTH[0], MOUTH[1] - .04, MOUTH[2] + .16, this.still ? 6 : 15, FILL[this.q.f].c); this.cb?.(r); }
  /* 지금 화면에서 곰과 붕어빵을 9:10으로 오려 낸다 */
  photo(px = 900) { this.draw(); const c = document.createElement('canvas'), cv = this.r.domElement, k = cv.width / this.w, vh = this.h - this.pt0 - this.pb, s = Math.min(this.w, vh * .86) * k, q = s / .9, y = (this.pt0 + vh * .5) * k - q * .53; c.width = px; c.height = px / .9; c.getContext('2d').drawImage(cv, (cv.width - s) / 2, Math.max(0, y), s, q, 0, 0, c.width, c.height); return c; }
  draw() { if (this.dirty && this.w) { this.dirty = false; const c = new T.PerspectiveCamera(50, this.w / this.h, .5, 90); c.position.set(0, 1.7, 1); c.rotation.set(.1, 0, 0); c.updateMatrixWorld(true); this.bd.shoot(this.ti || 0, c, this.w, this.h, 1.5, [-8.2, 16.6, -38]); this.bd.view.material.uniforms.dim.value = .8; } this.r.render(this.s, this.cam); }
  /* 끝나면 배경 사진을 비운다 */
  close() { this.bd.out?.dispose(); this.bd.out = null; this.dirty = true; }
}
