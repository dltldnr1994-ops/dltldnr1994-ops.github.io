/* 입자 효과: 김, 반짝이, 하트, 날씨 */
import { T, canvas, rand, clamp } from './gfx.js';

/* 0 둥근 점, 1 별빛, 2 하트, 3 연기 */
let ATLAS; const atlas = () => ATLAS ??= canvas(512, 128, g => {
  const r = (x, stops) => { const k = g.createRadialGradient(x, 64, 0, x, 64, 60); stops.forEach(s => k.addColorStop(s[0], `rgba(255,255,255,${s[1]})`)); g.fillStyle = k; g.fillRect(x - 64, 0, 128, 128); };
  r(64, [[0, 1], [.35, .8], [.7, .2], [1, 0]]);
  g.fillStyle = '#fff'; g.save(); g.translate(192, 64); for (const a of [0, Math.PI / 2]) { g.rotate(a); g.beginPath(); g.moveTo(0, -58); g.quadraticCurveTo(6, -6, 58, 0); g.quadraticCurveTo(6, 6, 0, 58); g.quadraticCurveTo(-6, 6, -58, 0); g.quadraticCurveTo(-6, -6, 0, -58); g.fill(); } g.restore();
  g.beginPath(); g.moveTo(320, 108); g.bezierCurveTo(250, 62, 272, 18, 302, 24); g.bezierCurveTo(314, 27, 320, 40, 320, 44); g.bezierCurveTo(320, 40, 326, 27, 338, 24); g.bezierCurveTo(368, 18, 390, 62, 320, 108); g.fill();
  for (let i = 0; i < 26; i++) { const a = i * 2.4, d = Math.sqrt(i / 26) * 34, x = 448 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, k = g.createRadialGradient(x, y, 0, x, y, 24); k.addColorStop(0, 'rgba(255,255,255,.22)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(x - 26, y - 26, 52, 52); }
}, { colorSpace: T.NoColorSpace });

export class Puffs {
  constructor(n, add) {
    this.n = n; this.p = Array.from({ length: n }, () => ({ l: 0 })); this.i = 0;
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage); this.c = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T.DynamicDrawUsage); this.k = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(T.DynamicDrawUsage);
    g.setAttribute('a', this.a); g.setAttribute('c', this.c); g.setAttribute('k', this.k); g.instanceCount = 0;
    this.m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: add ? T.AdditiveBlending : T.NormalBlending, uniforms: { map: { value: atlas() } },
      vertexShader: 'attribute vec4 a,c;attribute vec2 k;varying vec2 vU;varying vec4 vC;void main(){vC=c;vU=vec2((position.x*.5+.5+k.y)/4.,position.y*.5+.5);float s=sin(k.x),o=cos(k.x);vec4 m=modelViewMatrix*vec4(a.xyz,1.);m.xy+=mat2(o,s,-s,o)*position.xy*a.w;gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform sampler2D map;varying vec2 vU;varying vec4 vC;void main(){float t=texture2D(map,vU).a*vC.a;if(t<.004)discard;gl_FragColor=vec4(vC.rgb,t);\n#include <colorspace_fragment>\n}' }));
    this.m.frustumCulled = false; this.m.renderOrder = 5;
  }
  /* o: 위치 p, 속도 v, 수명 l, 크기 s0→s1, 색 c, 투명도 o, 모양 k, 회전 r, 중력 g */
  add(o) { const q = this.p[this.i = (this.i + 1) % this.n]; Object.assign(q, { v: [0, 0, 0], s0: .05, s1: .05, o: 1, k: 0, r: 0, w: 0, g: 0, d: 0 }, o); q.L = q.l; q.C ??= new T.Color(); q.C.set(o.c || '#fff'); q.p = [...o.p]; q.v = [...q.v]; }
  step(dt) {
    let n = 0; const a = this.a.array, c = this.c.array, k = this.k.array;
    for (const q of this.p) {
      if (q.l <= 0) continue; q.l -= dt; if (q.l <= 0) continue; const t = 1 - q.l / q.L;
      q.v[1] -= q.g * dt; for (let i = 0; i < 3; i++) { q.v[i] *= 1 - q.d * dt; q.p[i] += q.v[i] * dt; } q.r += q.w * dt;
      a.set([q.p[0], q.p[1], q.p[2], q.s0 + (q.s1 - q.s0) * t], n * 4); c.set([q.C.r, q.C.g, q.C.b, q.o * (t < .15 ? t / .15 : 1 - (t - .15) / .85)], n * 4); k.set([q.r, q.k], n * 2); n++;
    }
    this.m.geometry.instanceCount = n; this.a.needsUpdate = this.c.needsUpdate = this.k.needsUpdate = true;
  }
}

/* 날씨: 0 눈, 1 함박눈, 2 벚꽃잎, 3 반딧불, 4 단풍잎. 움직임은 GPU가 계산한다 */
const SKY = [{ n: 150, s: 5, v: .55, c: ['#ffffff'] }, { n: 260, s: 7, v: .75, c: ['#ffffff'] }, { n: 90, s: 9, v: .42, c: ['#ffd3e2', '#ffb8d2', '#fff0f5'] }, { n: 60, s: 8, v: .06, c: ['#e9ff8a', '#fff2a0'] }, { n: 60, s: 13, v: .5, c: ['#ff8a3c', '#ffc04a', '#e2492f'] }];
export class Weather {
  constructor() {
    const N = 260, g = new T.BufferGeometry(), p = new Float32Array(N * 3), q = new Float32Array(N * 4); for (let i = 0; i < N; i++) { p.set([Math.random(), Math.random(), Math.random()], i * 3); q.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('q', new T.BufferAttribute(q, 4)); this.g = g;
    this.u = { t: { value: 0 }, v: { value: .5 }, s: { value: 5 }, k: { value: 0 }, dpr: { value: 1 }, c: { value: [0, 1, 2].map(() => new T.Color()) }, lo: { value: new T.Vector3(-5, -1.2, -8.2) }, sz: { value: new T.Vector3(10, 6.5, 6.6) } };
    this.m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: this.u,
      vertexShader: `attribute vec4 q;uniform float t,v,s,k,dpr;uniform vec3 lo,sz,c[3];varying vec3 vC;varying float vA,vR;
void main(){vec3 p=position;float y=k==3.?p.y+.05*sin(t*.5+q.x*9.):fract(p.y-t*v*(.5+q.x*.7)/sz.y);float w=k==2.||k==4.?.09:k==3.?.06:.03;
vec3 o=lo+sz*vec3(fract(p.x+w*sin(t*(.5+q.y)+q.z*20.)+(k==3.?0.:t*.012)),y,p.z);vec4 m=modelViewMatrix*vec4(o,1.);gl_Position=projectionMatrix*m;
gl_PointSize=s*dpr*(.5+q.w)*6./-m.z;int i=int(floor(q.z*2.999));vC=i==0?c[0]:i==1?c[1]:c[2];vA=(k==3.?pow(.5+.5*sin(t*(1.+q.x)+q.y*20.),3.):.92)*smoothstep(0.,.06,y)*smoothstep(1.,.9,y)*smoothstep(-.4,-1.6,m.z);vR=t*(.6+q.x*1.6)+q.y*6.3;}`,
      fragmentShader: `uniform float k;varying vec3 vC;varying float vA,vR;void main(){vec2 p=gl_PointCoord*2.-1.;float a;vec3 c=vC;
if(k<1.5)a=smoothstep(1.,.25,length(p));else if(k==3.){float d=length(p);a=smoothstep(.28,.1,d)+.4*smoothstep(1.,.0,d);}
else{float s=sin(vR),o=cos(vR);p=mat2(o,s,-s,o)*p;p.x/=.55+.4*abs(sin(vR*.7));if(k==2.){a=smoothstep(.06,-.06,length(vec2(p.x*1.5,p.y+.15*p.x*p.x))-.72);c*=.86+.14*smoothstep(-.6,.6,p.y);}
else{float g=atan(p.y,p.x),r=length(p);a=smoothstep(.05,-.05,r-(.5+.34*pow(abs(cos(g*2.5)),1.6)));c*=.78+.22*smoothstep(.7,.0,r);}}
if(a*vA<.01)discard;gl_FragColor=vec4(c,a*vA);
#include <colorspace_fragment>
}` })); this.m.frustumCulled = false; this.m.renderOrder = 4; this.set(0);
  }
  set(k) { const w = SKY[k]; this.u.k.value = k; this.u.v.value = w.v; this.u.s.value = w.s; this.u.c.value.forEach((c, i) => c.set(w.c[i % w.c.length])); this.g.setDrawRange(0, w.n); this.m.material.blending = k === 3 ? T.AdditiveBlending : T.NormalBlending; }
  step(dt) { this.u.t.value += dt; }
}
