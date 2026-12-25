/* 동네 배경. 한 번 그려서 흐리게 만든 뒤 그림처럼 쓴다. 그래서 게임 중에는 거의 공짜다 */
import { T, Kit, felt, glow, SPH, BALL, CYL, CONE, torus, rbox, lathe, tube, seeded, lerp, canvas } from './gfx.js';

export const TOWNS = [
  { sky: ['#0d1a44', '#3d4d94', '#7c78b8'], fog: '#46549a', near: 9, ground: '#9fb1e6', moon: 1, wx: 1, hemi: ['#8fa6f5', '#8a5a40'], k: 1.05 },
  { sky: ['#0b1636', '#2a3c78', '#6d5a9a'], fog: '#2f3f7c', near: 8, ground: '#39457c', moon: 0, wx: 0, hemi: ['#8ea0ee', '#7a4a5a'], k: 1 },
  { sky: ['#3d3a80', '#a86a9c', '#ffb08a'], fog: '#b47a9c', near: 9, ground: '#7a6a8c', moon: 0, wx: 2, hemi: ['#e0a9d4', '#8a5648'], k: 1.15 },
  { sky: ['#08232f', '#17505c', '#3d8076'], fog: '#1c545c', near: 9, ground: '#3b4a4e', moon: 1, wx: 3, hemi: ['#7cc6c4', '#8a5230'], k: 1 },
  { sky: ['#0a1440', '#27418c', '#b0688a'], fog: '#33488c', near: 14, ground: '#4a4468', moon: 1, wx: 4, hemi: ['#8c9ff0', '#8a5236'], k: 1.05 }];

export function buildTown(i, moon = [7.5, 15.5, -38]) {
  const t = TOWNS[i], S = new T.Scene(), R = seeded(i * 977 + 5), k = new Kit(), g = new Kit(), rr = (a, b) => a + (b - a) * R(), pick = a => a[R() * a.length | 0];
  S.fog = new T.Fog(t.fog, t.near, 46);
  /* 하늘 */
  { const G = new T.SphereGeometry(60, 32, 24), p = G.attributes.position, c = [], A = t.sky.map(x => new T.Color(x)), q = new T.Color(); for (let j = 0; j < p.count; j++) { const y = p.getY(j) / 60; y > .28 ? q.copy(A[1]).lerp(A[0], Math.min(1, (y - .28) * 2.2)) : q.copy(A[2]).lerp(A[1], Math.max(0, y / .28)); c.push(q.r, q.g, q.b); } G.setAttribute('color', new T.Float32BufferAttribute(c, 3)); S.add(new T.Mesh(G, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false }))); }
  const hot = (c, m) => { const q = new T.Color(c); q.multiplyScalar(m); return q; }, L = (c, m = 5) => { const q = hot(c, m); return () => q; };
  if (t.moon) { const m = new T.Mesh(SPH, new T.MeshBasicMaterial({ color: hot('#fff0cf', 2.2), fog: false })); m.position.set(...moon); m.scale.setScalar(1.7); S.add(m); }
  for (let j = 0; j < 90; j++) { const a = rr(-1.2, 1.2), h = rr(.3, 1.1); g.add(BALL, L('#cfe0ff', rr(.6, 2)), { p: [Math.sin(a) * 50, Math.sin(h) * 46, -Math.cos(a) * 50 * Math.cos(h * .6)], s: rr(.05, .11) }); }
  /* 땅 */
  k.add(new T.PlaneGeometry(90, 70, 1, 1), t.ground, { p: [0, -1.6, -25], r: [-Math.PI / 2, 0, 0] });
  const win = (x, y, z, w, h, c, m = 4, ry = 0) => g.add(rbox(w, h, .04, .01, 1), L(c, m), { p: [x, y, z], r: [0, ry, 0] });
  const lamp = (x, z, h = 3.4, c = '#ffc46b') => { k.add(CYL, '#1d2342', { p: [x, h / 2 - 1.6, z], s: [.05, h, .05] }).add(CONE, '#1d2342', { p: [x, h - 1.45, z], s: [.3, .22, .3] }); g.add(SPH, L(c, 14), { p: [x, h - 1.68, z], s: .16 }); const l = new T.PointLight(c, 26, 14, 1.7); l.position.set(x, h - 1.8, z + .3); S.add(l); };
  const house = (x, z, w, h, d, c, roof, snow) => { k.add(rbox(w, h, d, .06), c, { p: [x, h / 2 - 1.6, z] }); const e = new T.CylinderGeometry(0, 1, 1, 4, 1); e.rotateY(Math.PI / 4); k.add(e, roof, { p: [x, h - 1.6 + .5, z], s: [w * .82, 1.1, d * .84] }); if (snow) k.add(e, '#eef3ff', { p: [x, h - 1.6 + .66, z], s: [w * .8, 1, d * .82] }); const n = Math.max(1, Math.round(w / 1.3)); for (let a = 0; a < n; a++) for (let b = 0; b < Math.max(1, Math.round(h / 1.7)); b++) if (R() < .82) win(x + (a - (n - 1) / 2) * 1.2, -.7 + b * 1.45, z + d / 2 + .03, .56, .62, pick(['#ffb552', '#ffc977', '#ff9d45']), rr(2.4, 5)); };
  const tower = (x, z, w, h, d, c, cs = ['#ffcf86', '#ffe3b0', '#9fd0ff'], p = .6) => { k.add(rbox(w, h, d, .05), c, { p: [x, h / 2 - 1.6, z] }); const nx = Math.round(w / .62), ny = Math.round(h / .72); for (let a = 0; a < nx; a++) for (let b = 1; b < ny; b++) if (R() < p) win(x + (a - (nx - 1) / 2) * .6, -1.6 + b * .72, z + d / 2 + .03, .3, .36, pick(cs), rr(1.6, 4.6)); };
  const pine = (x, z, h, snow) => { k.add(CYL, '#3a2a30', { p: [x, -1.3, z], s: [.12, .8, .12] }); for (let a = 0; a < 4; a++) k.add(CONE, (X, Y) => (Math.sin(X * 9 + Y * 7) > .1 && snow ? '#e8f0ff' : '#2b5a58'), { p: [x, -1.1 + h * (.2 + a * .2), z], s: [h * (.34 - a * .068), h * .36, h * (.34 - a * .068)] }); };
  const puff = (x, z, h, cs, w = 1) => { k.add(tube([[x, -1.6, z], [x + .1, -.4, z], [x - .1, h * .5 - 1, z], [x + .2, h * .7 - 1, z]], .13, 10, 7), '#4a2f35'); for (let a = 0; a < 26; a++) { const q = a * 2.4, r = Math.sqrt(a / 26) * w * 1.5; k.add(BALL, pick(cs), { p: [x + Math.cos(q) * r, h * .74 - 1 + Math.sin(a * 1.7) * .62 * w + (1.5 * w - r) * .35, z + Math.sin(q) * r * .7], s: rr(.42, .72) * w }); } };
  const bulbs = (a, b, n, sag, cs, m = 9, s = .07) => { for (let q = 0; q <= n; q++) { const u = q / n, y = lerp(a[1], b[1], u) - sag * 4 * u * (1 - u); g.add(BALL, L(cs[q % cs.length], m), { p: [lerp(a[0], b[0], u), y, lerp(a[2], b[2], u)], s }); } };
  const board = (x, y, z, w, h, c, m = 3) => { k.add(rbox(w + .14, h + .14, .16, .05), '#141a30', { p: [x, y, z - .06] }); win(x, y, z + .05, w, h, c, m); };
  if (i === 0) {
    [[-6.4, -12, 3.6, 3.4, 3, '#6a5a86', '#3c3560'], [-2.2, -15, 3.2, 3, 3, '#5a6a9a', '#3a4270'], [2.4, -14, 3.4, 3.8, 3, '#7a5a72', '#4a3458'], [6.8, -11.5, 3.8, 3.2, 3, '#5f5f94', '#393a6a'], [-9.8, -17, 4, 5, 3, '#545a90', '#363a68'], [10.4, -17, 4, 5.4, 3, '#5a5488', '#393460']].forEach(h => house(...h, 1));
    for (let j = 0; j < 9; j++) tower(-16 + j * 4 + rr(-.6, .6), -30 + rr(-3, 2), rr(2, 3), rr(7, 13), 2, '#3f4a88', undefined, .42);
    lamp(-3.6, -8.2); lamp(4.2, -9); pine(-5.2, -7.6, 3.2, 1); pine(5.9, -7.4, 2.7, 1); pine(.5, -11, 2.6, 1);
    bulbs([-5.2, 1.9, -7.4], [-5.5, -1, -7], 9, .1, ['#ff5a4a', '#ffd257', '#6adf8a'], 6, .06); bulbs([-3.6, 1.6, -8.1], [4.2, 1.6, -8.9], 17, .55, ['#ffd98a', '#ff8a5a', '#ffe9b8'], 8);
    for (let j = 0; j < 12; j++) k.add(SPH, '#dfe8ff', { p: [rr(-8, 8), -1.55, rr(-10, -6)], s: [rr(.7, 1.6), rr(.16, .34), rr(.4, .8)] });
  } else if (i === 1) {
    [[-6.6, -12, 4, 9, 3, '#2c3568'], [-10.6, -15, 3.6, 13, 3, '#26305e'], [6.8, -12, 4.2, 10.5, 3, '#2f3468'], [11, -15, 3.8, 12, 3, '#262d5a'], [-2.6, -20, 3.4, 13, 3, '#28346a'], [2.4, -21, 3.6, 15, 3, '#2c3870']].forEach(b => tower(...b, undefined, .55));
    for (let j = 0; j < 9; j++) tower(-18 + j * 4.4, -34, rr(2.4, 3.4), rr(9, 20), 2, '#2c3a74', undefined, .4);
    board(-5.6, 1.3, -10.3, .9, 3, '#ff4d7a', 4); board(-7.4, 2.6, -10.3, 1.1, 1.1, '#ffd23f', 4); board(5.4, 1.9, -10.3, .9, 3.4, '#3fd9ff', 3.4); board(7.2, .4, -10.3, 1.7, .9, '#ff8a3c', 4); board(7.6, 3.2, -10.3, 1.5, .8, '#8dff8a', 3); board(-6.7, -.2, -10.3, 2, .7, '#fff0c8', 3);
    k.add(rbox(3.8, .22, 1.8, .08), '#dfe5ff', { p: [0, .9, -11] }).add(CYL, '#8fa0d8', { p: [-1.7, -.4, -10.4], s: [.07, 2.5, .07] }).add(CYL, '#8fa0d8', { p: [1.7, -.4, -10.4], s: [.07, 2.5, .07] }); win(0, -.45, -11.9, 3.2, 2.1, '#ffe2ac', 2.6); board(0, 1.35, -10.4, 2.3, .55, '#2fae7e', 2.6);
    for (let j = 0; j < 7; j++) { const x = rr(-9, 9); g.add(BALL, L(j % 2 ? '#fff3d0' : '#ff4a3a', 12), { p: [x, -1.05, rr(-10, -7.5)], s: .11 }).add(BALL, L(j % 2 ? '#fff3d0' : '#ff4a3a', 12), { p: [x + .7, -1.05, -8.6], s: .11 }); }
    lamp(-3.3, -8, 3.7, '#ffe0a8'); lamp(3.7, -8.4, 3.7, '#ffe0a8'); g.add(BALL, L('#ff4030', 12), { p: [2.9, 2, -9], s: .15 }).add(BALL, L('#4dff8a', 6), { p: [2.9, 1.55, -9], s: .12 });
  } else if (i === 2) {
    k.add(rbox(9.6, 3.6, 3, .08), '#8a5a72', { p: [0, .2, -17] }).add(rbox(10, .3, 3.3, .08), '#f0dcd0', { p: [0, 2.05, -17] }).add(rbox(2, 7, 2.2, .06), '#9c6880', { p: [0, 1.9, -16.4] }); const e = new T.CylinderGeometry(0, 1, 1, 4, 1); e.rotateY(Math.PI / 4); k.add(e, '#5a4a80', { p: [0, 6.4, -16.4], s: [1.7, 2.2, 1.7] }); g.add(CYL, L('#fff0c8', 2.6), { p: [0, 4.1, -15.25], s: [.6, .06, .6], r: [Math.PI / 2, 0, 0] });
    for (let a = -3; a <= 3; a++) for (let b = 0; b < 2; b++) if (a) win(a * 1.3, -.55 + b * 1.45, -15.45, .6, .8, '#ffd98a', 3.4); win(0, -.6, -15.2, 1, 1.6, '#ffc870', 3);
    const p = ['#ffc2d8', '#ffa9c8', '#ffd9e6', '#f78fb4']; puff(-4.6, -8.6, 4.7, p, 1.15); puff(4.9, -8.2, 4.4, p, 1.1); puff(-7.8, -11.5, 5, p, 1.2); puff(8.2, -11.5, 5.2, p, 1.2); puff(-2.3, -13, 3.8, p, .8); puff(2.6, -13, 3.8, p, .8);
    lamp(-2.9, -8, 3, '#ffd59a'); lamp(3.1, -8.2, 3, '#ffd59a'); for (let j = 0; j < 7; j++) tower(-17 + j * 5.6, -34, rr(2.4, 3.6), rr(5, 9), 2, '#8a6a9c', ['#ffe0a8'], .35);
    bulbs([-4.6, 2.4, -8], [4.9, 2.4, -8], 15, .7, ['#ffe9b8', '#ffd08a'], 8);
  } else if (i === 3) {
    const st = [[-5.2, -9, '#e8513f'], [-1.7, -11, '#2f9c8f'], [1.9, -11, '#f0a63c'], [5.4, -9, '#c94f86']];
    st.forEach(([x, z, c]) => { k.add(rbox(2.9, 1.1, 1.4, .06), '#5a3a2c', { p: [x, -1.05, z] }).two; k.add(CYL, '#2a2020', { p: [x - 1.3, -.1, z + .6], s: [.05, 3, .05] }).add(CYL, '#2a2020', { p: [x + 1.3, -.1, z + .6], s: [.05, 3, .05] }); for (let a = 0; a < 6; a++) k.add(rbox(.5, .1, 1.7, .03), a % 2 ? '#fff1da' : c, { p: [x - 1.25 + a * .5, 1.35, z + .3], r: [.24, 0, 0] }); win(x, .1, z - .3, 2.6, 1.5, '#ffb765', 2.8); for (let a = 0; a < 5; a++) k.add(BALL, pick(['#ffcf5a', '#ff7a4a', '#8fd36b', '#fff']), { p: [x - 1 + a * .5, -.4, z + .4], s: .17 }); });
    for (let a = 0; a < 5; a++) for (let b = 0; b < 7; b++) { const x = -7.5 + b * 2.5, y = 2.3 + a * .75 - .5 * Math.sin((b / 6) * Math.PI), z = -7.5 - a * 2.6; g.add(SPH, L(pick(['#ff5a35', '#ffb03a', '#ff7f45']), 3.4), { p: [x, y, z], s: [.28, .32, .28] }); k.add(CYL, '#3a1d12', { p: [x, y + .33, z], s: [.12, .07, .12] }).add(CYL, '#3a1d12', { p: [x, y - .33, z], s: [.12, .07, .12] }); }
    for (let j = 0; j < 16; j++) { const x = rr(-8, 8), z = rr(-14, -8.5), h = rr(.9, 1.3); k.add(SPH, pick(['#1f4a50', '#2a3f4a', '#3d3a52']), { p: [x, -.95, z], s: [.32, h * .65, .28] }).add(SPH, pick(['#3a2a30', '#5a3f38', '#2a3038']), { p: [x, h - .95, z], s: .25 }); }
    puff(-8.6, -8.4, 5.2, ['#1f5a4c', '#2a6a54', '#184a42'], 1.3); puff(8.8, -8.6, 5.4, ['#1f5a4c', '#2a6a54', '#184a42'], 1.3); for (let j = 0; j < 7; j++) tower(-17 + j * 5.6, -32, rr(2.4, 3.6), rr(6, 11), 2, '#20505a', ['#ffe0a8'], .4);
  } else {
    k.add(new T.PlaneGeometry(90, 30), '#1f3a86', { p: [0, -1.5, -28], r: [-Math.PI / 2, 0, 0] }); for (let j = 0; j < 17; j++) { const h = rr(4, 11); tower(-24 + j * 3, -40, rr(1.8, 2.7), h, 2, '#2b4590', ['#ffd98a', '#fff0c8', '#9fd0ff'], .55); }
    for (let j = 0; j < 64; j++) win(rr(-20, 20), -1.44, rr(-36, -14), rr(.1, .24), .02, pick(['#ffca6a', '#ff9a5a', '#8fc0ff', '#ffe6b0']), rr(2, 6)); const sp = (x, z, l) => { const m = new T.Mesh(new T.PlaneGeometry(.22, l), new T.MeshBasicMaterial({ color: hot(pick(['#ffc56a', '#ff9a5a', '#9fc4ff']), 1.6), transparent: true, opacity: .75 })); m.rotation.x = -Math.PI / 2; m.position.set(x, -1.45, z); S.add(m); }; for (let j = 0; j < 30; j++) sp(rr(-18, 18), rr(-32, -18), rr(2, 6));
    k.add(rbox(60, .34, 1.4, .05), '#c7d0f2', { p: [0, .35, -21] }); for (let a = -4; a <= 4; a++) { k.add(rbox(.6, 2.2, .9, .08), '#8d99cc', { p: [a * 5, -.7, -21] }); for (let q = 0; q <= 14; q++) { const u = q / 14 * Math.PI; g.add(BALL, L('#ffc04a', 7), { p: [a * 5 + 2.5 + Math.cos(u) * 2.4, .6 + Math.sin(u) * 1.35, -20.4], s: .09 }); } } bulbs([-24, .62, -20.2], [24, .62, -20.2], 60, 0, ['#fff0c8'], 6, .05);
    k.add(SPH, '#1c2f66', { p: [-9, -1.6, -38], s: [10, 5.5, 4] }).add(CYL, '#cfd8f5', { p: [-9, 5, -37], s: [.16, 3.2, .16] }).add(CYL, '#cfd8f5', { p: [-9, 5.9, -37], s: [.55, .4, .55] }); g.add(CYL, L('#6ab0ff', 5), { p: [-9, 5.6, -36.6], s: [.5, .14, .5] }).add(BALL, L('#ff4a3a', 10), { p: [-9, 7.1, -36.6], s: .15 });
    const m = ['#e8632f', '#f29a35', '#d8442c', '#f7bf4a']; puff(-5.3, -8, 4.9, m, 1.15); puff(6, -8.4, 4.6, m, 1.1); puff(9.4, -12, 5, m, 1.2); puff(-9.6, -12, 5, m, 1.2); lamp(-2.9, -8.4, 3.3); lamp(3.5, -8.8, 3.3); k.add(rbox(16, .1, .1, .03), '#8d99cc', { p: [0, -.6, -10] }).add(rbox(16, .1, .1, .03), '#8d99cc', { p: [0, -1, -10] }); for (let a = -8; a <= 8; a++) k.add(CYL, '#8d99cc', { p: [a, -1.05, -10], s: [.04, 1, .04] });
  }
  const a = new T.Mesh(k.geo(), new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); S.add(a, new T.Mesh(g.geo(), new T.MeshBasicMaterial({ vertexColors: true, fog: false })));
  S.add(new T.HemisphereLight(t.hemi[0], t.hemi[1], 1.5)); const d = new T.DirectionalLight('#a9bcff', i === 2 ? 1.6 : .9); d.position.set(5, 9, 6); S.add(d);
  return S;
}

const QUAD = new T.PlaneGeometry(2, 2), ORTHO = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
/* 사진 렌즈처럼 흐린다. 밝은 점은 둥근 빛망울이 된다 */
export class Backdrop {
  constructor(r) {
    this.r = r; this.cache = {}; this.blur = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { map: { value: null }, px: { value: new T.Vector2() }, R: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D map;uniform vec2 px;uniform float R;
vec3 aces(vec3 x){x*=.78;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=vec3(0.);float w=0.;for(int i=0;i<150;i++){float f=float(i)+.5,r=sqrt(f/150.),a=f*2.39996;vec3 s=min(texture2D(map,u+vec2(cos(a),sin(a))*r*R*px).rgb,vec3(14.));float k=1.+dot(s,vec3(.33))*.5+.35*smoothstep(.75,1.,r)*step(1.5,s.r);c+=s*k;w+=k;}
c=aces(c/w);c=mix(c,vec3(dot(c,vec3(.3,.59,.11))),-.12);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
    this.view = new T.Mesh(QUAD, new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { map: { value: null }, off: { value: new T.Vector2() }, dim: { value: 1 }, warm: { value: 0 } }, vertexShader: 'varying vec2 u;uniform vec2 off;void main(){u=(uv-.5)*.94+.5+off;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D map;uniform float dim,warm;void main(){vec3 c=texture2D(map,u).rgb;c*=dim*mix(vec3(1.),vec3(1.35,1.05,.8),warm);gl_FragColor=vec4(c,1.);}' }));
    this.view.frustumCulled = false; this.view.renderOrder = -10; this.scene = new T.Scene(); this.q = new T.Mesh(QUAD, this.blur); this.q.frustumCulled = false; this.scene.add(this.q);
  }
  /* 게임 카메라와 같은 자리에서 조금 넓게 찍는다 */
  shoot(i, cam, w, h, R = 1, moon) {
    const r = this.r, H = Math.min(1100, Math.round(h * 1.25)), W = Math.round(H * w / h), half = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float');
    const a = new T.WebGLRenderTarget(W, H, { type: half ? T.HalfFloatType : T.UnsignedByteType, samples: 4 }), S = buildTown(i, moon), c = cam.clone(); c.fov = 2 * Math.atan(Math.tan(cam.fov * Math.PI / 360) / .94) * 180 / Math.PI; c.near = .5; c.far = 120; c.updateProjectionMatrix();
    const tm = r.toneMapping, sh = r.shadowMap.enabled; r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = false; r.setRenderTarget(a); r.render(S, c);
    this.out?.dispose(); this.out = new T.WebGLRenderTarget(W, H, { depthBuffer: false }); this.blur.uniforms.map.value = a.texture; this.blur.uniforms.px.value.set(H / W, 1); this.blur.uniforms.R.value = .0125 * R; r.setRenderTarget(this.out); r.render(this.scene, ORTHO); r.setRenderTarget(null);
    r.toneMapping = tm; r.shadowMap.enabled = sh; a.dispose(); S.traverse(o => { o.geometry && o.geometry !== SPH && o.geometry.dispose(); o.material?.dispose?.(); }); this.view.material.uniforms.map.value = this.out.texture;
  }
}
