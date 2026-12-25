/* 소리. 첫 손길이 닿은 뒤에만 켜진다 */
import { CUE, LEN, PAD } from './cues.js';
import { S } from './save.js';
const B = {}, RAW = {}; let c = null, lv = .42, out, mus, fxg, siz, shift = 0, now = '', live = [], fev, last = {};
const get = n => RAW[n] ??= fetch(`audio/${n}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).catch(() => null);
async function buf(n) { if (B[n]) return B[n]; const a = await get(n); if (!a || !c) return null; try { B[n] = await c.decodeAudioData(a.slice(0)); } catch (e) { return null; } if (n === 'fx') { const d = B.fx.getChannelData(0); let i = 0; while (i < d.length && d[i] < .4) i++; shift = i < B.fx.sampleRate * .2 ? i / B.fx.sampleRate - .03 : 0; } return B[n]; }
const src = (n, g, rate = 1) => { const s = c.createBufferSource(); s.buffer = B[n]; s.loop = true; s.loopStart = PAD / 2; s.loopEnd = PAD / 2 + LEN[n]; s.playbackRate.value = rate; s.connect(g); return s; };
const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
export const snd = {
  /* 미리 받아둔다 */
  warm() { return Promise.all(['fx', 'home'].map(get)).then(() => { get('play'); get('fever'); get('sizzle'); }); },
  /* 클릭 안에서 부른다 */
  async unlock() {
    if (c) { if (c.state !== 'running' && !document.hidden) c.resume().catch(() => {}); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { c = new A({ latencyHint: 'interactive' }); } catch (e) { return; }
    const z = c.createDynamicsCompressor(); z.threshold.value = -14; z.ratio.value = 5; z.connect(c.destination); out = G(1, z); mus = G(S.off.m ? 0 : lv, out); fxg = G(S.off.f ? 0 : .9, out); siz = G(0, fxg); c.resume().catch(() => {});
    await buf('fx'); await buf(now === 'play' ? 'play' : 'home'); this.music(now, true); buf('home'); await buf('play'); await buf('fever'); if (now === 'play' && live.length < 2) this.music(now, true); if (await buf('sizzle')) src('sizzle', siz).start(0, PAD);
  },
  fx(n, o = {}) {
    if (!c || !B.fx || S.off.f || c.state !== 'running') return; const t = c.currentTime, q = CUE[n]; if (!q || t - (last[n] || -1) < .025) return; last[n] = t;
    const s = c.createBufferSource(), g = G(o.vol ?? 1, fxg); s.buffer = B.fx; s.playbackRate.value = o.rate || 1; s.connect(g); s.start(t + (o.at || 0), q[0] + shift, q[1]); s.onended = () => g.disconnect();
  },
  /* 동물 말소리 */
  talk(p = 1, n = 3, o = {}) { for (let i = 0; i < n; i++) this.fx('v' + 'abcd'[Math.floor(Math.random() * 4)], { rate: p * (.92 + Math.random() * .2) * (o.down ? 1 - i * .07 : 1 + (i === n - 1 ? .1 : 0)), at: i * .095, vol: o.vol ?? .55 }), last['va'] = last['vb'] = last['vc'] = last['vd'] = -1; },
  music(n, force) {
    if (n === now && !force) return; now = n; if (!c) return; const t = c.currentTime; live.forEach(([s, g]) => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .14); s.stop(t + .8); }); live = []; fev = null; if (!n || !B[n]) { if (n) buf(n).then(b => b && now === n && !live.length && this.music(n, true)); return; }
    const g = G(0, mus), s = src(n, g), at = t + .06; g.gain.setTargetAtTime(1, at, .12); s.start(at, PAD); live.push([s, g]); if (n === 'play' && B.fever) { fev = G(0, mus); const f = src('fever', fev); f.start(at, PAD); live.push([f, fev]); }
  },
  fever(on) { if (!c) return; const t = c.currentTime; if (fev) fev.gain.setTargetAtTime(on ? 1.05 : 0, t, on ? .05 : .25); if (live[0]) live[0][1].gain.setTargetAtTime(on ? .75 : 1, t, .1); },
  /* 방송 중에는 먹는 소리가 들리게 음악을 줄인다 */
  quiet(on) { lv = on ? .2 : .42; this.apply(); },
  /* 마지막 10초는 조금 빨라진다 */
  hurry(on) { live.forEach(([s]) => s.playbackRate.setTargetAtTime(on ? 1.09 : 1, c.currentTime, .3)); },
  duck(sec = 1.6) { if (!c || S.off.m) return; const t = c.currentTime; mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(.1, t, .05); mus.gain.setTargetAtTime(lv, t + sec, .4); },
  sizzle(v) { if (siz) siz.gain.setTargetAtTime(Math.min(1, v) * .8, c.currentTime, .12); },
  apply() { if (!c) return; const t = c.currentTime; mus.gain.cancelScheduledValues(t); mus.gain.setTargetAtTime(S.off.m ? 0 : lv, t, .05); fxg.gain.setTargetAtTime(S.off.f ? 0 : .9, t, .02); },
  sleep(on) { if (c) on ? c.suspend().catch(() => {}) : c.resume().catch(() => {}); },
  get on() { return !!c && c.state === 'running'; } };
export const buzz = p => { if (!S.off.v) try { navigator.vibrate?.(p); } catch (e) {} };
