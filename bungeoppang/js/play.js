/* 직접 굽기 화면. 규칙(sim)과 3D(counter)를 잇는다. 화면 어디든 한 번 누르면 한 판이 모두 뒤집히거나 나온다 */
import { FILL, WHO, TOWN, EV, DECO, won, man, townOf } from './data.js';
import { Day, DAY, RUSH, HALF, CORE, BURN, FEVER, NEED } from './sim.js';
import { S, bump, save } from './save.js';
import { snd, buzz } from './audio.js';
import { $, el, img, roll } from './ui.js';

const root = $('#play'), P = { x: $('#pops'), t: $('#thief'), c: $('#cmb'), m: $('#meter'), n: $('#meter .scale b'), tap: $('#tap') }, HUD = { e: $('#earn'), g: $('#goal'), bar: $('#gbar'), t: $('#sec'), ring: $('#ring'), f: $('#fbar'), clock: $('#clock') };
let G = null, C = null, A = null, shown = 0, over = () => {}, wait = 0, low = false, cache = {}, seats = [], tray = {}, hint = '', soft = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const day = () => G;
const set = (k, v, f) => { if (cache[k] !== v) { cache[k] = v; f(v); } }, later = (ms, f) => { const g = G; setTimeout(() => g === G && G && f(), ms); };
{ const z = BURN, p = v => v / z * 100 + '%', q = (e, a, b) => { e.style.left = p(a); e.style.width = p(b - a); }; q($('#meter .ok'), 1 - HALF, 1 + HALF); q($('#meter .core'), 1 - CORE, 1 + CORE); q($('#meter .hot'), 1.3, z); }

/* 글자나 그림이 튀어 오른다 */
function pop(x, y, html, cls = '', ms = 760) { const e = el('div', 'pop ' + cls, html); e.style.left = x + 'px'; e.style.top = y + 'px'; P.x.append(e); const a = e.animate(soft ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'translate(-50%,-30%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-70%) scale(1.18)', opacity: 1, offset: .18 }, { transform: 'translate(-50%,-80%) scale(1)', opacity: 1, offset: .62 }, { transform: 'translate(-50%,-150%) scale(.95)', opacity: 0 }], { duration: ms, easing: 'ease-out' }); a.onfinish = () => e.remove(); }
function coins(x, y, n) {
  const g = $('.goal img').getBoundingClientRect(), r = root.getBoundingClientRect(), tx = g.left - r.left + 11, ty = g.top - r.top + 11; if (soft) return; for (let i = 0; i < n; i++) { const e = el('div', 'fly', img('coin', 26)); P.x.append(e); const a = Math.random() * 6.28, d = 22 + Math.random() * 34, mx = x + Math.cos(a) * d, my = y + Math.sin(a) * d; e.animate([{ transform: `translate(${x - 13}px,${y - 13}px) scale(.3)`, opacity: 0 }, { transform: `translate(${mx - 13}px,${my - 13}px) scale(1)`, opacity: 1, offset: .28, easing: 'ease-in' }, { transform: `translate(${tx - 13}px,${ty - 13}px) scale(.6)`, opacity: 1 }], { duration: 560 + i * 60, easing: 'ease-out', fill: 'both' }).onfinish = () => { e.remove(); if (!i) HUD.e.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 180); }; }
}
function say(i, t) { const q = A.seat[i]; pop(q.x, q.y + 14, t, 'say', 1250); }
/* 틀 한가운데 */
const mid = () => { const l = A.mold, a = l[0], b = l.at(-1); return { x: C.w / 2, y: (a.y + b.y) / 2, top: a.y - a.h / 2 }; };

/* ---------- 손님 ---------- */
/* 단골이 줄을 서 있다가 한 판이 나올 때마다 받아 간다. 기다리다 가는 손님은 없다 */
function call(i) { const l = (S.met.length > 3 ? S.met : ['rabbit', 'cat', 'bear', 'dog']).filter(k => !seats.includes(k)), id = l[Math.floor(Math.random() * l.length)]; seats[i] = id; C.seat(i, id); snd.fx('bell', { vol: .3 }); }
function serve(gold, two) {
  const n = G.cells > 6 ? 3 : 2, l = [0, 1, 2].sort(() => Math.random() - .5).slice(0, n); let said = false; for (const i of l) { const id = seats[i]; if (!id) continue; seats[i] = ''; C.served(i, gold); S.guests++; S.love[id] = (S.love[id] || 0) + 1; bump('guest'); if (!said) { said = true; const w = WHO[id]; snd.talk(w.pitch, 3, { vol: .35 }); if (two) later(320, () => say(i, w.ok[Math.floor(Math.random() * w.ok.length)])); } later(1250 + i * 130, () => G.run && !seats[i] && call(i)); }
}

/* ---------- 점수 ---------- */
/* 막대는 별 사이를 네 칸으로 똑같이 나눈다 */
const level = v => { const a = G.aim; let i = 0; while (i < 3 && v >= a[i]) i++; const lo = i ? a[i - 1] : 0; return Math.min(1, (i + (v - lo) / (a[i] - lo)) / 4); };
const aimText = () => { const n = G.stars, e = G.earn, to = (w, v) => [`${w}까지 ${man(v)}`, `${w} ${man(v).slice(0, -1)}`]; return n < 4 ? to(['별', '별 둘', '별 셋', '왕관'][n], G.aim[n] - e) : ['최고입니다!', '최고!']; };
/* 번 돈과 남은 돈이 한 줄에 들어가도록 글자를 고른다 */
const cx = document.createElement('canvas').getContext('2d'), wide = (t, f) => { cx.font = f + 'px Jua'; return cx.measureText(t).width; };
function fit() {
  const s = C.w <= 340, f = s ? 18 : 21, q = s ? 13 : 14, W = (HUD.g.parentNode.clientWidth || 999) - 36, t = aimText(), a = won(G.earn), b = man(G.earn);
  const [m, z, k] = [[won, f, 0], [won, f - 3, 0], [won, f, 1], [won, f - 3, 1], [man, f, 0], [man, f, 1], [man, f - 3, 1]].find(([m, z, k]) => wide(m === won ? a : b, z) + wide(t[k], q) <= W) || [man, f - 3, 1];
  HUD.e.style.fontSize = z + 'px'; set('aim', t[k], v => HUD.g.textContent = v); return m;
}
function money() {
  if (!G) return; const a = shown; shown = G.earn; roll(HUD.e, a, shown, 420, fit()); HUD.bar.style.transform = `scaleX(${level(shown)})`; const n = G.stars;
  if (n > (cache.st || 0)) { cache.st = n; const e = root.querySelectorAll('.goal s'); for (let i = 0; i < n; i++) e[i].classList.add('on'); snd.fx(n > 3 ? 'win' : 'star', { rate: n > 3 ? 1 : .9 + n * .1 }); if (n > 3) { buzz([30, 40, 60]); banner('왕관!', '더 바랄 게 없는 솜씨입니다', 'gold', 1500); } else pop(C.w / 2, A.seat[1].y - 6, ['별 하나!', '별 두 개!', '별 세 개!'][n - 1], 'star big', 1300); }
}
/* 연속 표시: 몇 번째인지, 값이 얼마나 올랐는지 */
function combo() { const n = G.chain; set('cmb', n, () => { const k = Math.round(Math.min(15, n) * 4 * (EV[G.event]?.combo || 1)); if (n < 2) { if (!P.c.hidden && !P.c.classList.contains('off')) { P.c.classList.add('off'); later(420, () => { if (G.chain < 2) P.c.hidden = true; }); } return; } P.c.hidden = false; P.c.classList.remove('off'); P.c.innerHTML = `${n}연속<i>값 +${k}%</i>`; P.c.dataset.k = n > 11 ? 3 : n > 5 ? 2 : 1; if (!soft) P.c.animate([{ transform: 'scale(1.3)' }, { transform: 'none' }], 200); }); }

/* ---------- 규칙에서 일어난 일 ---------- */
const UPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], pitch = n => 2 ** (UPS[Math.min(n, UPS.length - 1)] / 12);
function grade(e) {
  const p = mid(), y = p.y - 16; if (e.g > 1) { const n = G.chain; snd.fx('perfect', { rate: pitch((n - 1) % 11) }); buzz(e.g > 2 ? [12, 20, 16] : 12); pop(p.x, y, e.g > 2 ? '딱 좋다!' : '완벽!', 'good big', 720); C.burst(Math.floor(G.cells / 2), e.g > 2 ? 9 : 3); } else { snd.fx('ok'); pop(p.x, y, e.late ? '조금 탔다' : '덜 익었다', 'soso big', 720); }
}
const ON = {
  pour(e) { C.pourAll(FILL[e.f], e.gold, G.fever > 0 ? .28 : .48); snd.fx('pour', { rate: .95 + Math.random() * .12 }); if (e.gold) { const p = mid(); pop(p.x, p.y, '황금 반죽! 값 세 배', 'gold', 1100); snd.fx('gold', { vol: .7 }); } },
  ready() { if (G.tut) snd.fx('ok', { rate: 1.2 }); },
  flip(e) { C.flipAll(e.g > 1 ? 2 : 1); snd.fx('flip'); grade(e); },
  out(e) {
    const i = G.menu.indexOf(e.f), fast = G.fever > 0; C.outAll(FILL[e.f], e.g > 1 ? 3 : 1, e.gold); snd.fx('out'); grade(e); if (e.two) bump('perfect'); if (e.gold) snd.fx('gold'); later(fast ? 160 : 420, () => { tray[e.f] = 5; C.stock(tray); }); later(fast ? 240 : 560, () => { serve(e.gold, e.two); tray[e.f] = 0; C.stock(tray); });
    const p = A.lane[i]; later(fast ? 200 : 460, () => { snd.fx('sell', { rate: 1 + Math.min(G.chain, 12) * .02 }); pop(Math.max(80, Math.min(C.w - 80, p.x)), p.y - 14, `+${won(e.v)}`, e.gold ? 'gold won' : 'won', 1000); coins(p.x, p.y, e.gold ? 12 : 6); }); later(fast ? 460 : 860, money);
  },
  snap(e) { snd.fx('sad', { vol: .45, rate: 1.25 }); pop(C.w / 2, mid().top - 18, `${e.n}연속 끝`, 'soso', 900); },
  rush() { root.classList.add('rush'); banner('마감 10초', '지금부터 값 1.5배', 'hot', 1200); snd.fx('fever', { vol: .6, rate: 1.12 }); buzz([20, 30, 20]); },
  sneak() { C.sneak(Math.random() < .5 ? 1 : -1); P.t.hidden = false; snd.fx('meow', { rate: 1.25, vol: .8 }); if (!S.tip.thief) later(1300, () => { if (!G.th || hint) return; const p = C.thiefAt(); if (p) teach('thief', '길고양이가 붕어빵을 노립니다. 눌러서 쫓으면 돈을 더 받습니다!', p.x, p.y + 8); }); },
  steal(e) { const p = C.away('eat', FILL[e.f]); P.t.hidden = true; snd.fx('meow', { rate: 1.1 }); snd.fx('sad', { vol: .5 }); if (p) pop(p.x, p.y - 30, '하나 물고 갔다!', 'bad', 1200); },
  shoo(e) { const p = C.away('shock') || { x: C.w / 2, y: C.h / 2 }; P.t.hidden = true; snd.fx('meow', { rate: 1.6 }); snd.fx('sell', { rate: 1.2 }); buzz(25); pop(p.x, p.y - 34, `들켰다! +${won(e.v)}`, 'won', 1200); coins(p.x, p.y, 5); later(480, money); },
  raw() { snd.fx('raw', { vol: .5 }); const p = mid(); pop(p.x, p.y, '아직', 'bad', 480); if (!soft) P.m.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 160); },
  burn() { for (let i = 0; i < G.cells; i++) C.dump(i); snd.fx('burn'); buzz(60); const p = mid(); pop(p.x, p.y, '다 탔다!', 'bad big'); C.shake = .8; },
  fever(e) { root.classList.toggle('fev', e.on); snd.fever(e.on); if (e.on) { snd.fx('fever'); buzz([30, 30, 60]); banner('피버 타임', '손을 떼도 됩니다. 매출 두 배!', 'hot', 1400); C.shake = 1; } else { snd.fx('cool', { vol: .6 }); } },
  tick() { snd.fx('tick'); if (!soft) HUD.clock.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], 260); },
  end() { root.classList.remove('fev', 'rush'); P.t.hidden = true; if (C.tf) C.away('idle'); snd.fever(false); snd.sizzle(0); finish(); } };
export function banner(t, sub = '', cls = '', ms = 1500) { const e = el('div', 'banner ' + cls, `<b>${t}</b>${sub ? `<span>${sub}</span>` : ''}`); root.append(e); e.animate(soft ? [{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .85 }, { opacity: 0 }] : [{ transform: 'translateX(-110%) skewX(-8deg)' }, { transform: 'none', offset: .16, easing: 'linear' }, { transform: 'translateX(1.5%)', offset: .8, easing: 'ease-in' }, { transform: 'translateX(115%) skewX(-8deg)' }], { duration: ms, easing: 'cubic-bezier(.2,.9,.3,1)' }).onfinish = () => e.remove(); }

/* ---------- 처음 하는 사람에게 ---------- */
function teach(k, t, x, y) { hint = k; const e = $('#tut'), h = $('#hand'); e.hidden = false; e.className = 'on-play'; $('.talk', e).style.cssText = ''; h.hidden = x === undefined; $('p', e).textContent = t; if (x !== undefined) { h.style.left = x + 'px'; h.style.top = y + 'px'; } snd.talk(.8, 3, { vol: .35 }); }
function unhint() { hint = ''; $('#tut').hidden = true; }
/* 첫 두 판은 천천히 익고, 첫 판은 딱 익었을 때 멈춰서 기다린다 */
function tutor() {
  if (!G.tut || !G.run) return; if (G.n > 2) { G.tut = false; root.classList.remove('tut'); G.tha = 31 - Math.random() * 9; unhint(); S.tip.bake = 1; save(); banner('잘했습니다', `이제부터 ${DAY}초 동안 굽습니다`, '', 2200); wait = 2; return; }
  const k = G.n + G.st + (G.ok && G.q >= 1 ? 'ok' : ''); if (cache.tu === k) return; const r = P.tap.getBoundingClientRect(), o = root.getBoundingClientRect(), x = r.left - o.left + r.width * .62, y = r.top - o.top + r.height * .35; cache.tu = k;
  if (G.n === 1 && G.st === 'A') G.ok && G.q >= 1 ? teach('now', '지금! 화면을 한 번 누르면 모두 뒤집힙니다.', x, y) : teach('see', '반죽은 알아서 붓습니다. 바늘이 초록 칸에 올 때까지 기다리세요.'); else if (G.n === 1 && G.st === 'B') G.ok && G.q >= 1 ? teach('now', '한 번 더 누르면 모두 꺼냅니다.', x, y) : teach('see', '뒷면도 똑같이 기다립니다.'); else if (G.n === 2 && G.st === 'A') teach('see', '이번엔 멈추지 않습니다. 초록 칸에 오면 바로 누르세요.');
}

/* ---------- 시작과 끝 ---------- */
export function place() { if (!G) return; const f = fit(); HUD.e.textContent = f(shown); A = C.anchors(); }
/* o: menu 속재료 번호, cells 틀 칸 수, unit 한 판 값, event, tut */
export function begin(counter, o, done) {
  C = counter; over = done; cache = {}; hint = ''; low = false; shown = 0; seats = ['', '', '']; tray = Object.fromEntries(o.menu.map(f => [f, 0])); C.clear(); G = new Day(o);
  C.town(townOf(S.g)); C.theme(S.skin); C.lights(S.on.find(k => DECO[k].s === 'light')); C.dim = EV[G.event]?.dim ?? 1; C.setPan(G.cells); C.setMenu(o.menu.map(i => FILL[i])); C.stock(tray); root.hidden = false; root.classList.toggle('tut', !!G.tut); root.classList.toggle('dark', !!EV[G.event]?.dim); root.classList.remove('fev', 'rush');
  HUD.e.textContent = '0원'; HUD.bar.style.transform = 'scaleX(0)'; root.querySelectorAll('.goal s').forEach((s, i) => { s.classList.remove('on'); s.style.left = (i + 1) * 25 + '%'; }); P.t.hidden = P.c.hidden = true; HUD.clock.classList.remove('low'); $('#tut').hidden = true; P.x.innerHTML = ''; wait = 99;
}
export function open() { if (!G) return; wait = G.tut ? .5 : 1.5; place(); [0, 1, 2].forEach(i => later(120 + i * 220, () => call(i))); if (!G.tut) banner('직접 굽기', G.event ? `${EV[G.event].n}. ${EV[G.event].t}` : TOWN[townOf(S.g)].n, '', G.event ? 2000 : 1500); }
export function more(sec) { root.classList.remove('rush'); G.more(sec); low = false; HUD.clock.classList.remove('low'); snd.music('play', true); [0, 1, 2].forEach(i => seats[i] || call(i)); banner('조금만 더!', `${sec}초 더 굽습니다`); }
function finish() { banner('다 팔았습니다', '', '', 1400); snd.hurry(false); later(1450, () => over(G)); }
/* 중간에 마친다 */
export function halt0() { if (!G?.run) return; G.run = false; G.ev.length = 0; ON.end(); }
export function quit() { root.hidden = true; hint = ''; G = null; C?.clear(); snd.sizzle(0); snd.fever(false); $('#tut').hidden = true; }
export function step(dt, stop) {
  if (!G) return; if (!stop) { if (wait > 0) wait -= dt; else if (hint !== 'thief') G.step(dt); for (const e of G.ev.splice(0)) { if (!G) return; ON[e.t]?.(e); } if (!G) return; tutor(); }
  combo(); if (!P.t.hidden) { const p = C.thiefAt(); if (p) P.t.style.transform = `translate(${Math.max(46, Math.min(C.w - 46, p.x))}px,${p.y}px)`; }
  const s = G.st, st = s === 'pour' || s === 'A' ? 1 : s === 'flip' || s === 'B' ? 2 : 0, q = G.cook ? G.q : 0, ok = G.ok && G.fever <= 0, m = Array.from({ length: G.cells }, () => ({ st, q, ok })); C.step(stop ? 0 : dt, { th: G.th, heat: Math.min(1, G.chain / 14), fever: G.fever, m }, HALF); if (!stop) set('hot', G.cook ? 1 : 0, h => snd.sizzle(h * .6));
  /* 굽기 눈금 */
  P.n.style.left = Math.min(1, q / BURN) * 100 + '%'; set('mt', G.fever > 0 ? 'auto' : !G.cook ? 'rest' : ok ? 'go' : q > 1 ? 'late' : 'cook', v => P.m.dataset.k = v); set('tl', G.fever > 0 ? '피버!' : s === 'A' || s === 'pour' ? '뒤집기' : s === 'flip' || s === 'B' ? '꺼내기' : '', v => { if (v) P.tap.textContent = v; });
  const t = G.tut ? DAY : Math.max(0, G.t); set('sec', G.tut ? '연습' : Math.ceil(t), x => HUD.t.textContent = x); HUD.ring.style.strokeDashoffset = 100 - Math.min(1, t / DAY) * 100; if (t <= RUSH && !low && G.run && !G.tut) { low = true; HUD.clock.classList.add('low'); snd.hurry(true); }
  HUD.f.style.transform = `scaleX(${G.fever > 0 ? G.fever / FEVER : G.fg / NEED})`;
}

/* ---------- 손길 ---------- */
let halt = () => false; export const guard = f => halt = f;
const shoo = () => { if (hint === 'thief') { S.tip.thief = 1; save(); unhint(); } G.shoo(); step(0, false); };
function hit() { if (!G || halt() || wait > 0) return; if (hint === 'thief') return; if (!soft) P.tap.animate([{ transform: 'scale(.95) translateY(3px)' }, { transform: 'none' }], 130); G.tap(); step(0, false); }
root.addEventListener('pointerdown', e => { if (e.button > 0 || e.target.closest('#pause')) return; e.preventDefault(); if (!G || halt()) return; if (e.target.closest('#thief')) return shoo(); hit(); });
/* 키보드와 화면 읽기 도구는 click으로 들어온다 */
root.addEventListener('click', e => { if (e.detail || !G || halt()) return; if (e.target.closest('#thief')) shoo(); else if (e.target.closest('#tap')) hit(); });
document.addEventListener('keydown', e => { if (!G || e.repeat || e.ctrlKey || e.metaKey || e.altKey || halt()) return; if (e.key === ' ' && document.activeElement !== P.tap) { e.preventDefault(); hit(); } else if (e.key.toLowerCase() === 'x' && G.th) shoo(); });
