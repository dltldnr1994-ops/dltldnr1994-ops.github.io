/* 렌더러, 화면 크기, 주변광 */
import { T, clamp } from './gfx.js';

export function makeRenderer(cv) {
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.info.autoReset = true;
  return r;
}
/* 무쇠와 주전자에 비칠 밤거리. 따뜻한 전구와 푸른 하늘 */
export function nightEnv(r) {
  const s = new T.Scene(), g = new T.SphereGeometry(10, 24, 16), c = [], p = g.attributes.position, a = new T.Color('#0e1a3c'), b = new T.Color('#5a5a98'), d = new T.Color('#5b2a16'), q = new T.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; q.copy(b).lerp(y > 0 ? a : d, Math.min(1, Math.abs(y) * 1.8)); c.push(q.r, q.g, q.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const lamp = (x, y, z, w, h, col, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  lamp(0, 7, 1.5, 3, 3, '#ffc27a', 22); lamp(-6, 3.4, -3, 1.6, 3.2, '#ffb468', 9); lamp(6.5, 3, -2, 1.4, 3, '#ff9d5c', 8); lamp(0, 3.5, -8, 9, 1.4, '#8fb2ff', 3); lamp(0, 3, 8, 6, 2, '#6f86d8', 1.6);
  const m = new T.PMREMGenerator(r), t = m.fromScene(s, .03).texture; m.dispose(); return t;
}
/* 화면 크기에 맞춘다. 느린 폰에서는 해상도를 스스로 낮춘다 */
export class Fit {
  constructor(r, el, onSize) {
    this.r = r; this.el = el; this.cb = onSize; this.max = clamp(window.devicePixelRatio || 1, 1, 2); this.k = this.max; this.slow = 0; this.n = 0; this.sum = 0;
    new ResizeObserver(() => this.set()).observe(el); this.set();
  }
  set() { const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1; if (w === this.w && h === this.h && this.r.getPixelRatio() === this.k) return; this.w = w; this.h = h; this.r.setPixelRatio(this.k); this.r.setSize(w, h, false); this.cb(w, h); }
  /* 1초마다 평균 프레임 시간을 보고 해상도를 조절 */
  meter(ms) {
    if (ms > 120) return; this.sum += ms; if (++this.n < 60) return; const a = this.sum / this.n; this.sum = this.n = 0;
    if (a > 24 && this.k > .9) { this.k = Math.max(.85, this.k - .25); this.set(); return this.k; }
  }
}
