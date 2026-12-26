/* 시작점: 불러오기, 화면 오가기, 가게와 직접 굽기와 방송 잇기 */
import { makeRenderer, nightEnv, Fit } from './stage.js';
import { Counter } from './counter.js';
import { Home } from './home.js';
import { Live } from './live.js';
import { LINE, FILL, WHO, TOWN, EV, DECO, THEME, STAFF, REWARD, TIME, won, rnd, townOf, townName } from './data.js';
import { paySec, PAR } from './sim.js';
import { STARDOM, income, staff, move, lines, passOn, knack, knackOf, offer, due, learn } from './idle.js';
import { S, load, put, save, bump, daily, moved, today, dough, knead, left, used, most } from './save.js';
import * as shop from './shop.js';
import * as purse from './pay.js';
import * as panel from './panel.js';
import { snd, buzz } from './audio.js';
import { $, el, img, I, X, roll, app, sheet, top, busy, watch, toast, ad, adText, pass, inAd, clock, josa } from './ui.js';
import { book, quest, attend, setting, hello, renew } from './wins.js';
import { store, poor } from './store.js';
import * as play from './play.js';
import * as air from './air.js';
import { tell as scene, album, ready, arrive, TALES } from './story.js';
import { dress } from './dress.js';

const cv = $('#gl'), hud = $('#home'), up = $('#rise'), soft = matchMedia('(prefers-reduced-motion:reduce)').matches; let R, C, H, L, env, fit, mode = 'home', prev = 0, acc = 0, wiping = false, extra = false, golden = false, owed = null, told = false;
const inset = () => { const s = getComputedStyle($('#safe')); return [parseFloat(s.paddingTop) || 0, parseFloat(s.paddingBottom) || 0]; };

/* ---------- 크기 ---------- */
let trimming = false; const airh = h => Math.min(250, h * .3);
function size(w, h) {
  const [a, b] = inset(); if (H && trimming) H.size(w, h, a + 14, ($('.dress .box')?.offsetHeight || 330) + 6); else if (H && !hud.hidden && !panel.isTall()) { const p = $('#panel').offsetHeight; app.style.setProperty('--ph', p + 'px'); H.size(w, h, a + (h < 640 ? 84 : 100), p + (h < 640 ? 20 : 34)); }
  if (C?.pan) { C.size(w, h, a + (h < 640 ? 116 : 150), b + (h < 640 ? 118 : 150)); play.place(); } L?.size(w, h, a + 66, b + airh(h));
}

/* ---------- 가게 화면 ---------- */
const stage = (th = S.skin, on = S.on) => { H.build(th, S.gear, { pot: S.lv[2] > 0, mgr: staff(S, 'mgr') > 0 }); H.dress(th, on); };
function home(quiet) { mode = 'home'; panel.tall(false); hud.classList.toggle('new', S.tut < 2); play.quit(); air.quit(); snd.quiet(false); hud.hidden = false; H.shut = false; H.town(townOf(S.g)); stage(); H.focus(); panel.reset(); panel.draw(); size(fit.w, fit.h); shop.pay(); snd.music('home'); if (!quiet) greet(); }
const home1 = () => home(true), still = () => mode === 'home' && !busy() && !wiping && !inAd() && !trimming;
/* 오랜만에 온 사람에게 차례로: 새 판 안내, 비운 사이 번 돈, 단골 패스, 출석 */
function greet() {
  if (!still()) return; if (!S.tut && !S.tale && !moved) return scene(0, greet); if (moved && !told) { told = true; return renew(greet); }
  if (owed) { const a = owed; owed = null; return hello(a, () => { S.coin += a.v; S.earned += a.v; save(); }, greet); }
  if (S.tale && arrive()) return scene(S.tale, greet);
  if (passOn(S) && S.passd !== today()) { S.passd = today(); S.candy += 50; save(); snd.fx('star'); toast('단골 패스 별사탕 50개를 받았습니다'); } if (S.tut > 2 && daily().can && !told2) { told2 = true; return attend(greet); }
}
let told2 = false;
/* 화면으로 돌아왔을 때. 비운 사이 번 돈은 먼저 넣고, 가게 화면에서 보여준다 */
function wake() { const a = shop.back(); if (a) owed = owed ? { ...a, v: owed.v + a.v, sec: owed.sec + a.sec } : a; if (S.got !== today()) told2 = false; greet(); }

/* 손님이 치른 값이 머리 위로 떠오른다 */
function rise(w) { const v = shop.pay(); if (v < 1 || !still()) return; const p = H.head(w), e = el('b', '', '+' + won(rnd(v))); e.style.left = Math.max(54, Math.min(fit.w - 54, p.x)) + 'px'; e.style.top = p.y + 'px'; up.append(e); e.animate(soft ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'translate(-50%,0) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-14px) scale(1.12)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-22px) scale(1)', opacity: 1, offset: .65 }, { transform: 'translate(-50%,-46px)', opacity: 0 }], { duration: 1250, easing: 'ease-out' }).onfinish = () => e.remove(); snd.fx('coin', { vol: .16 }); }
/* 가게 위에 잠깐 뜨는 소식. 겹치면 차례로 보여준다 */
const line = []; let showing = false; function news(pic, t, d = '', cls = '') { if (line.length > 3) line.shift(); line.push([pic, t, d, cls]); if (!showing) next(); }
function next() { const n = line.shift(); showing = !!n; if (!n) return; const e = el('div', 'news ' + n[3], `${img(n[0], 52)}<p><b>${n[1]}</b>${n[2] ? `<span>${n[2]}</span>` : ''}</p>`); up.append(e); e.animate([{ transform: 'translate(-50%,-24px) scale(.85)', opacity: 0 }, { transform: 'translate(-50%,0)', opacity: 1, offset: .1 }, { transform: 'translate(-50%,0)', opacity: 1, offset: .88 }, { transform: 'translate(-50%,-14px)', opacity: 0 }], { duration: 2100, easing: 'ease-out' }).onfinish = () => { e.remove(); next(); }; }
shop.hear({
  come(id, pic, n) { if (mode !== 'home' || document.hidden || trimming || top()?.full) return void shop.pay(); H.come(id, pic, n, rise); },
  fresh(id) { if (mode === 'home') { news('w_' + id, WHO[id].n, '처음 온 손님입니다'); snd.fx('bell', { vol: .5 }); } }, talk(id) { if (mode === 'home') news('w_' + id, WHO[id].n, '들려줄 이야기가 있답니다'); },
  line(i, from, to, step) {
    if (mode !== 'home') return; panel.after({ k: 'line', i, fresh: !from }, step); if (!from) { stage(); snd.fx('win', { vol: .7 }); buzz(25); news(LINE[i].pic, LINE[i].n, '새 메뉴를 팝니다', 'gold'); H.cheer('', 22); }
    else if (step) { snd.fx('star', { vol: .8 }); buzz(25); news(LINE[i].pic, '매출 두 배!', `${LINE[i].n} ${to}단계`, 'gold'); H.cheer('', 20); } else { snd.fx('coin', { rate: 1 + (to % 10) * .05, vol: .55 }); buzz(8); H.cheer('', 5); }
  },
  can: () => still() && !panel.isTall() && !H.shut && S.tut > 0, crowd,
  gear(x) { if (ready() && TALES[S.tale].g === S.g && TALES[S.tale].gear === S.gear) setTimeout(() => mode === 'home' && news('w_boss', '새 이야기', TALES[S.tale]?.n || ''), 2500); if (S.gear === 1 && !S.g) shop.soon(1.5); if (mode !== 'home') return; panel.after({ k: 'gear' }); stage(); size(fit.w, fit.h); snd.fx('win', { vol: .8 }); buzz([20, 30, 30]); news('g_' + x.id, x.n, `모든 매출 ${x.m}배`, 'gold'); H.cheer(x.id, 26); },
  gift() { if (!still() || H.cat || S.tut < 3) return; H.gift(true); cat = TIME.gift; snd.fx('meow', { vol: .6 }); }
});
panel.use({
  tap() { panel.tick(); if (due(S) === 1 && S.pick.length < 9) setTimeout(() => still() && due(S) && !shop.crowded() && choose(), 1500); }, knack: () => choose(), sweet: n => { if (mode === 'home') toast(`별사탕 ${n}개가 들어왔습니다. 지금 ${S.candy.toLocaleString('ko-KR')}개`); }, poor: n => poor(n, () => market('sg')), move: moving,
  crew(k) { const w = STAFF[k], l = staff(S, k); stage(); H.cheer(k === 'mgr' ? 'mgr' : 'alba', 20); news('w_' + w.pic, l > 1 ? `${w.n} ${l}단계` : w.n, w.v ? `${w.t} ${w.v(l)}` : w.t, 'gold'); }
});

/* ---------- 북적이는 시간 ---------- */
const cbox = $('#crowd'), cbar = $('#crowd u'); let run0 = 0;
function crowd(on) {
  cbox.hidden = !on || mode !== 'home'; hud.classList.toggle('busy', on); if (!on) { if (run0 > 0 && mode === 'home') news('coin', '+' + won(rnd(run0)), '눌러서 더 번 돈', 'gold'); run0 = 0; return; }
  run0 = 0; coach(''); if (mode !== 'home') return; snd.fx('fever', { vol: .8 }); buzz([20, 30, 40]); H.cheer('', 26); if (!soft) cbox.animate([{ transform: 'translateX(-50%) scale(.4)' }, { transform: 'translateX(-50%) scale(1.1)', offset: .6 }, { transform: 'translateX(-50%)' }], 360);
}
let nth = 0; function punch(x, y) {
  const v = shop.hit(); if (!v) return; run0 += v; nth++; const e = el('b', '', '+' + won(rnd(v))); e.style.left = Math.max(54, Math.min(fit.w - 54, x)) + 'px'; e.style.top = y - 16 + 'px'; up.append(e); e.animate([{ transform: 'translate(-50%,0) scale(.5)', opacity: 0 }, { transform: 'translate(-50%,-18px) scale(1.2)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-58px)', opacity: 0 }], { duration: 620, easing: 'ease-out' }).onfinish = () => e.remove(); H.cheer('', 3); snd.fx('sell', { rate: 1 + (nth % 12) * .05, vol: .5 }); buzz(6);
}

/* ---------- 비법 고르기 ---------- */
/* 고르면 지금 매출이 얼마가 되는지 함께 보여준다. 나중에 커지는 것도 있어서 답은 하나가 아니다 */
function choose() {
  if (!still() || !due(S)) return; panel.tall(false); snd.fx('page'); const now = income(S), l = offer(S), note = k => { S.pick.push(k); const v = income(S); S.pick.pop(); return v > now * 1.001 ? `지금 매출 +${Math.round((v / now - 1) * 100)}%` : '지금 매출은 그대로'; };
  const s = sheet(`${X}<h2>비법 고르기</h2><p>이 동네에 있는 동안 이어집니다.</p><div class="knacks">${l.map(k => { const q = knackOf(k), n = knack(S, k); return `<button data-a="k:${k.replace(':', '-')}">${img(q.pic, 56)}<span><b>${q.n}${n ? ` ${n + 1}번째` : ''}</b>${q.t}<em>${note(k)}</em>${q.z ? `<small>${q.z}</small>` : ''}</span></button>`; }).join('')}</div>`, { x: () => s.close(), k: k => { k = k.replace('-', ':'); if (!learn(S, k)) return; s.close(); save(); snd.fx('win', { vol: .8 }); buzz([20, 30, 30]); H.cheer('', 24); const q = knackOf(k); news(q.pic, q.n, q.t, 'gold'); panel.draw(); if (due(S)) setTimeout(choose, 500); } }, { cls: 'person', esc: () => s.close() });
}

/* ---------- 길고양이의 선물 ---------- */
let cat = 0; function present() {
  if (!H.cat || H.cat.st !== 'sit') return; const v = Math.round(income(S) * TIME.gift); H.gift(false); cat = 0; S.coin += v; S.earned += v; save(); snd.fx('meow');
  const s = sheet(`<div class="pic">${img('w_stray', 128)}</div><h2>길고양이의 선물</h2><p>골목에서 주운 돈을 물고 왔습니다.</p><strong class="sum">${won(v)}</strong>${adText('다섯 배 받기')}<button class="btn wood wide" data-a="ok">고맙게 받기</button>`, { ok: () => { s.close(); snd.fx('sell'); }, ad: (_, b) => ad(b, () => { S.coin += v * (TIME.five - 1); S.earned += v * (TIME.five - 1); save(); s.close(); snd.fx('win'); toast(`${won(v * TIME.five)}을 받았습니다`); }) }, { cls: 'person', esc: () => s.acts.ok() });
}

/* ---------- 이사 ---------- */
function moving() {
  const g = S.g + 1, more = lines(g) > lines(S.g); snd.fx('tap');
  const s = sheet(`${X}<div class="pic">${img(S.skin === 'red' ? 'm_cart' : 't_' + S.skin, 128)}</div><h2>${josa(townName(g), '으로', '로')} 이사</h2><p>메뉴와 설비는 새로 갖춥니다. 식구와 단골, 꾸미기는 함께 갑니다.</p><dl class="gains"><div><dt>모든 매출</dt><dd>+${STARDOM * 100}%</dd></div>${more ? `<div><dt>새 메뉴</dt><dd>${LINE[lines(g) - 1].n}</dd></div>` : ''}<div><dt>이사 선물</dt><dd><em class="sg">${img('candy', 22)}${REWARD.move}</em></dd></div></dl><button class="btn wide" data-a="go">이사하기</button>`, { x: () => s.close(), go: () => { s.close(); if (!move(S)) return; S.candy += REWARD.move; save(); wipe(() => { H.clear(); home(true); }, () => { snd.fx('win'); const t = townOf(S.g); news('m_cart', townName(S.g), TOWN[t].say, 'gold'); toast(`이사 선물로 별사탕 ${REWARD.move}개를 받았습니다`); setTimeout(greet, 2600); }); } }, { cls: 'person', esc: () => s.close() });
}
/* 김이 화면을 덮는 사이에 장면을 바꾼다. 걷히기 시작하면 바로 누를 수 있다 */
let veil = 0; function wipe(f, then) { if (wiping) return; wiping = true; const n = ++veil, v = $('#veil'); v.hidden = false; v.classList.remove('off'); void v.offsetWidth; v.classList.add('on'); snd.fx('steam'); setTimeout(() => { f(); requestAnimationFrame(() => requestAnimationFrame(() => { v.classList.replace('on', 'off'); wiping = false; setTimeout(() => { if (n === veil) { v.hidden = true; v.classList.remove('off'); } then?.(); }, 520); })); }, 430); }

/* ---------- 직접 굽기 ---------- */
const fish = () => LINE.flatMap((l, i) => S.lv[i] && l.f >= 0 ? [l.f] : []).slice(-4);
function bake() {
  dough(); if (!still()) return; snd.fx('tap'); if (!knead()) return empty(); save(); if (S.tut < 3) { S.tut = 3; coach(''); } const l = Object.keys(EV), event = S.plays > 1 && Math.random() < .5 ? l[Math.floor(Math.random() * l.length)] : '';
  const o = { menu: fish(), cells: S.gear > 3 ? 9 : 6, unit: income(S) * paySec(S.plays) / PAR * (1 + .25 * staff(S, 'rabbit')) * 1.6 ** knack(S, 'hand'), event, tut: S.tip.bake !== 1 }; wipe(() => { mode = 'play'; arm(); hud.hidden = true; extra = false; play.begin(counter(), o, close); size(fit.w, fit.h); snd.music('play', true); if (o.tut) rules(play.open); else play.open(); });
}
/* 처음 굽는 사람에게 규칙을 먼저 보여준다. 닫을 때까지 시간이 멈춘다 */
function rules(go) {
  const s = sheet(`<h2>직접 굽기</h2><ol class="rules"><li><i class="r1"><b></b></i><span>바늘이 <em>초록 칸</em>에 오면 화면을 한 번 누릅니다. 뒤집을 때 한 번, 꺼낼 때 한 번입니다.</span></li><li><i class="r2">+4%</i><span>연속으로 맞히면 값이 계속 오릅니다.</span></li><li><i class="r3">${I.star}</i><span>판 돈이 쌓이면 별이 켜집니다. 첫 별을 받으면 <em class="sg">${img('candy', 20)}${REWARD.star1}</em></span></li></ol><p>두 판은 연습이라 시간이 안 갑니다.</p><button class="btn wide" data-a="ok">굽기 시작</button>`, { ok: () => { s.close(); snd.fx('tap'); go(); } }, { cls: 'person', esc: () => s.acts.ok() });
}
function empty() {
  const n = left('dough', 5), s = sheet(`${X}<div class="pic">${img('dough', 112)}</div><h2>반죽이 떨어졌습니다</h2><p>${clock(dough() / 1000)} 뒤에 한 통이 찹니다. 최대 ${most()}통까지 모입니다.</p>${n ? adText('반죽 한 통 받기') + `<small>오늘 ${n}번 남았습니다</small>` : '<small>오늘 받을 수 있는 반죽을 다 받았습니다</small>'}`, { x: () => s.close(), ad: (_, b) => ad(b, () => { used('dough'); S.dough++; save(); s.close(); setTimeout(bake, 60); }) }, { cls: 'person', esc: () => s.close() });
}
/* 별까지 아깝게 모자라면 한 번 더 기회를 준다 */
function close(G) {
  if (!G) return; const n = G.stars, next = n < 4 ? G.aim[n] : 0, lack = next - G.earn; if (!next || extra || S.tip.first !== 1 || !(n ? lack < next * .12 : G.earn > next * .5)) return settle(G); snd.duck();
  const s = sheet(`<small class="cap">시간이 다 됐습니다</small><h2>${['별 하나', '별 둘', '별 셋', '왕관'][n]}까지 ${won(lack)}</h2><p>한두 판이면 됩니다.</p>${adText('20초 더 굽기')}<button class="btn wood wide" data-a="ok">여기서 마치기</button>`, { ad: (_, b) => ad(b, () => { extra = true; s.close(); play.more(20); }), ok: () => { s.close(); settle(G); } }, { cls: 'person', esc: () => s.acts.ok() });
}
function settle(G) {
  const n = Math.min(3, G.stars), king = G.stars > 3, sum = G.earn, score = Math.round(sum / (PAR * G.unit * (EV[G.event]?.pr || 1)) * 100), rec = score > S.best && S.plays > 0, three = n > 2 && S.star3 !== today(); let dbl = extra;
  S.coin += sum; S.earned += sum; S.paw += G.stole; S.crown += king ? 1 : 0; S.best = Math.max(S.best, score); S.plays++; S.sold += G.batch * G.cells; S.stars += n; S.air = 1; S.tip.first = 1; golden = G.golds > 0; const one = n > 0 && S.tip.star1 !== 1; if (one) { S.tip.star1 = 1; S.candy += REWARD.star1; } if (three) { S.star3 = today(); S.candy += REWARD.star3; } bump('play'); bump('stars', n); save();
  const rows = [['구운 붕어빵', G.batch * G.cells + '개'], ['완벽한 판', `${G.perfect}번`], ['최고 연속', G.best + '번'], ...(G.golds ? [['황금 붕어빵', G.golds * G.cells + '개']] : []), ...(G.caught || G.stole ? [['길고양이', G.stole ? '<span class="w">하나 물고 감</span>' : '쫓아냄']] : []), ['솜씨', `${score}점${rec ? '' : S.best ? ` <small>최고 ${S.best}</small>` : ''}`], ...(one ? [['처음 받은 별', `<em class="sg">${img('candy', 20)}${REWARD.star1}</em>`]] : []), ...(three ? [['오늘 첫 별 세 개', `<em class="sg">${img('candy', 20)}${REWARD.star3}</em>`]] : [])];
  const tip = n > 2 ? '' : G.burnt > 2 ? '늦으면 탑니다. 버튼이 초록색이 되면 바로 누르세요.' : G.perfect < G.batch / 2 ? '바늘이 초록 칸 한가운데에 있을 때 누르면 값을 더 받습니다.' : '연속으로 맞힐수록 값이 오릅니다.';
  const s = sheet(`<div class="paper"><h2>오늘의 영수증</h2><small class="cap">${townName(S.g)}</small><dl>${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><div class="total"><span>합계</span><b>0원</b></div><div class="aim"><span>${king ? '왕관까지 받았습니다' : `${['별 하나', '별 둘', '별 셋', '왕관'][n]}까지 ${won(G.aim[n] - sum)} 모자랐습니다`}</span>${rec ? '<em>신기록</em>' : ''}</div><div class="stamps" role="img" aria-label="별 ${n}개${king ? ', 왕관' : ''}">${[0, 1, 2].map(i => `<i class="${i < n ? 'y' : ''}">${I.star}</i>`).join('')}${king ? `<i class="y cr">${I.crown}</i>` : ''}</div>${tip ? `<p class="tip">${tip}</p>` : ''}</div><div class="acts">${adText('두 배 받기')}<div class="two"><button class="btn wood air" data-a="air">한입 방송</button><button class="btn" data-a="ok">가게로</button></div></div>`,
    { ad: (_, b) => ad(b, () => { dbl = true; S.coin += sum; S.earned += sum; save(); snd.fx('sell'); b.remove(); roll($('.total b', s.b), sum, sum * 2, 800, won, true); }), air: () => { s.close(); onair(); }, ok: () => { s.close(); after(dbl); } }, { cls: 'bill', esc: () => s.acts.ok() });
  const l = [...s.b.querySelectorAll('dl>div')], st = [...s.b.querySelectorAll('.stamps i')]; snd.duck(2.6); l.forEach((r, i) => setTimeout(() => { r.classList.add('on'); snd.fx('tick', { vol: .35, rate: 1.1 }); }, 160 + i * 90)); setTimeout(() => roll($('.total b', s.b), 0, sum, 650, won, true).then(() => { for (let i = 0; i < n + (king ? 1 : 0); i++) setTimeout(() => { st[i].classList.add('on'); snd.fx('stamp'); snd.fx('star', { rate: .9 + i * .13, vol: .7 }); buzz(25); }, i * 240); setTimeout(() => snd.fx(n ? 'win' : 'lose', { vol: .8 }), n * 240 + 60); }), 240 + l.length * 90);
}
/* seen: 방금 보상형 광고를 봤다면 전면 광고는 건너뛴다 */
function after(seen) { const go = () => wipe(() => home(true), thanks); !seen && S.plays > 3 ? pass().finally(go) : go(); }
/* 붕어빵을 물고 갔던 길고양이가 은혜를 갚는다 */
function thanks() { if (!still()) return; if (S.paw < 5) return greet(); S.paw -= 5; S.candy += 15; save(); snd.fx('meow'); const s = sheet(`<div class="pic">${img('w_stray', 128)}</div><h2>문 앞에 놓인 선물</h2><p>붕어빵을 물고 가던 길고양이가 은혜를 갚았습니다.</p><strong class="sum"><em class="sg">${img('candy', 34)}15</em></strong><button class="btn wide" data-a="ok">고맙게 받기</button>`, { ok: () => { s.close(); snd.fx('star'); greet(); } }, { cls: 'person', esc: () => s.acts.ok() }); }

/* ---------- 한입 방송 ---------- */
/* 직접 굽기를 한 번 마칠 때마다 한 번 켤 수 있다 */
function onair() {
  const m = fish().sort(() => Math.random() - .5), l = [{ f: m[0] }, { f: m[1] ?? m[0] }]; if (golden) l.push({ f: m[2] ?? m[0], gold: true }); golden = false; S.air = 0; save();
  wipe(() => { mode = 'live'; hud.hidden = true; play.quit(); arm(); if (!L) { L = new Live(R, env); L.still = H.still; } L.build(S.skin, townOf(S.g), S.on); L.size(fit.w, fit.h, inset()[0] + 66, inset()[1] + airh(fit.h)); snd.quiet(true); snd.music('home'); air.open(L, l, () => wipe(() => home(true), thanks)); });
}
function airing() { if (S.air) return onair(); const s = sheet(`${X}<div class="pic">${img('m_air', 112)}</div><h2>방송할 붕어빵이 없습니다</h2><p>직접 굽기를 한 번 마칠 때마다 방송을 한 번 켤 수 있습니다.</p><button class="btn wide" data-a="go">직접 구우러 가기</button>`, { x: () => s.close(), go: () => { s.close(); bake(); } }, { cls: 'person', esc: () => s.close() }); }

/* ---------- 처음 하는 사람에게 ---------- */
/* 0 추천 단추, 1 꾹 누르기, 2 직접 굽기, 3 다 배움 */
let hint = '', shownAt = 0;
/* 말풍선은 목록을 가리지 않게 판 바로 위에 띄우고, 손가락만 단추를 가리킨다 */
function coach(k, t, at) {
  if (hint === k) return; hint = k; const e = $('#tut'); e.hidden = !k; if (!k) return; shownAt = performance.now(); e.className = 'on-home'; $('p', e).textContent = t; const h = $('#hand'), b = $('.talk', e), a = app.getBoundingClientRect(), r = at.getBoundingClientRect(); hud.classList.toggle('new', S.tut < 2);
  const y = k === 'bake' ? r.top : $('#panel').getBoundingClientRect().top; b.style.top = ''; b.style.bottom = a.bottom - y + 12 + 'px'; h.hidden = false; h.style.left = r.left - a.left + r.width * .76 + 'px'; h.style.top = r.top - a.top + r.height * .5 + 'px'; snd.talk(.8, 3, { vol: .35 });
}
function lesson() {
  if (S.tut > 2) return; if (!still() || shop.crowded() || panel.isTall()) { if (hint) coach(''); return; } const b = $('#best').classList.contains('ok'), L = S.lv[0], old = performance.now() - shownAt;
  if (!S.tut) { if (L > 2 || S.gear) { S.tut = 1; coach(''); } else if (b) coach('best', '가게는 스스로 돈을 법니다. 돈이 모이면 이 단추로 키우세요.', $('#best')); else if (hint) coach(''); }
  else if (S.tut === 1) { if (S.gear || L > 11) { S.tut = 2; coach(''); hud.classList.remove('new'); shownAt = performance.now(); } else if (b && L > 3 && hint !== 'hold2') coach('hold', '꾹 누르고 있으면 살 수 있는 만큼 이어서 키웁니다.', $('#best')); if (hint === 'hold' && old > 7000) { coach(''); hint = 'hold2'; } }
  else if (due(S) < 1 && old > 2500 && hint !== 'bake2') { coach('bake', '직접 구우면 목돈이 들어옵니다. 첫 별을 받으면 별사탕도 드립니다!', $('#bake')); if (old > 14000 && hint === 'bake') { S.tut = 3; coach(''); save(); } }
}

/* ---------- 버튼 ---------- */
const market = at => store(() => home(), at, () => { stage(); }); // 닫으면 새로 산 패스의 오늘 치 별사탕을 바로 준다
function pause() { if (mode !== 'play' || busy() || !play.day()?.run) return; snd.fx('tap'); snd.sizzle(0); setting(() => {}, () => play.halt0()); }
$('#pause').onclick = pause; $('#gear').onclick = () => { snd.fx('tap'); setting(x => { if (x) { told = true; H.clear(); fresh(); home(true); } }); }; $('#candy').onclick = () => { snd.fx('tap'); market('sg'); }; $('#bake').onclick = bake; $('#stray').onclick = present;
$('#twice').onclick = e => { const t = Date.now(); if (S.boost - t > TIME.cap - TIME.twice) { snd.fx('tap'); return toast('두 배 시간은 4시간까지 모을 수 있습니다'); } snd.fx('tap'); ad(e.currentTarget, () => { S.boost = Math.max(Date.now(), S.boost) + TIME.twice; save(); snd.fx('win'); panel.tick(); news('m_two', '매출 두 배', `${clock((S.boost - Date.now()) / 1000)} 동안 이어집니다`, 'gold'); }); };
hud.addEventListener('click', e => { const b = e.target.closest('[data-m],[data-t]'); if (!b || !still()) return; snd.fx('tap'); if (b.dataset.t) return panel.open(b.dataset.t); ({ tale: album, quest, gift: attend, air: airing, book, store: () => market(), deco: decorate })[b.dataset.m](home1); });
/* 동물을 누르면 폴짝 뛴다 */
hud.addEventListener('pointerdown', e => { if (e.target !== hud || !still()) return; if (panel.isTall()) return panel.tall(false); const r = app.getBoundingClientRect(); if (shop.crowded()) return punch(e.clientX - r.left, e.clientY - r.top); const id = H.poke(e.clientX - r.left, e.clientY - r.top); if (id) { snd.talk(WHO[id]?.pitch || 1, 2, { vol: .4 }); buzz(8); } });
/* 노점 꾸미기. 아래 창을 뺀 자리에 노점을 맞춘다 */
function decorate() { hud.hidden = trimming = H.shut = true; H.clear(); cat = 0; dress(H, stage, () => { trimming = false; home(true); }, { poor: n => poor(n, () => { top()?.esc(); market('sg'); }), store: () => market() }); size(fit.w, fit.h); }
/* 뒤로 가기: 창을 닫거나 잠깐 멈춘다 */
export function back() { if (inAd() || wiping) return true; if (busy()) { top().esc?.(); return true; } if (mode === 'play') { pause(); return true; } if (mode === 'live') { air.stop(); return true; } if (panel.isTall()) { panel.tall(false); return true; } return false; }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && back()) e.preventDefault(); });
window.onBack = back; // 안드로이드 앱은 MainActivity가 부른다
let armed = false; const arm = () => { if (armed || window.Capacitor?.isNativePlatform?.()) return; try { history.pushState(1, ''); armed = true; } catch (e) {} }; watch(() => busy() && arm());
window.addEventListener('popstate', () => { armed = false; if (back() && (busy() || mode !== 'home')) arm(); });
for (const t of ['pointerdown', 'keydown']) document.addEventListener(t, () => snd.unlock(), { passive: true, capture: true }); document.addEventListener('click', () => snd.unlock(), true);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!inAd()) pause(); save(); snd.sleep(true); } else { prev = 0; if (!inAd()) snd.sleep(false); wake(); } }); window.addEventListener('pagehide', save); document.addEventListener('contextmenu', e => e.target.closest?.('.keep') || e.preventDefault());

/* ---------- 그리기 ---------- */
let pt = 0; const stray = $('#stray');
function frame(now) {
  requestAnimationFrame(frame); const ms = prev ? now - prev : 16; if (ms < 10) return; prev = now; if (document.hidden) return; if (ms > 6e4) wake(); else shop.step(ms / 1000); const dt = Math.min(.05, ms / 1000), full = top()?.full;
  if (mode === 'play') { const stop = busy() || inAd(); if (full) return; play.step(dt, stop); C.draw(); if (!stop) { if (fit.meter(ms) && fit.k < 1.1) C.key.castShadow = false; } }
  else if (mode === 'live') { const stop = busy() || inAd(); air.step(dt, stop); L.draw(); if (!stop && fit.meter(ms) && fit.k < 1.1) L.key.castShadow = false; }
  else {
    acc += dt; if (full) { acc = 0; return; } if (!trimming && (pt += ms) > 110) { pt = 0; panel.tick(); lesson(); const c = shop.crowded(); if (!cbox.hidden) cbar.style.transform = `scaleX(${c / shop.CROWD})`; if (cbox.hidden !== !c) cbox.hidden = !c; } if (acc < 1 / 32) return; H.step(acc); if (cat > 0 && (cat -= acc) <= 0) H.gift(false); acc = 0; H.draw(); const p = H.giftAt(); stray.hidden = !p; if (p) stray.style.transform = `translate(${p.x}px,${p.y}px)`;
  }
}
/* 직접 굽기 장면은 가게가 뜬 뒤에 만든다. 처음 켤 때 끊기지 않도록 재질도 미리 만들어 둔다 */
function counter() { if (!C) { C = new Counter(R, env); C.still = soft; if (soft) C.wx.m.visible = false; warm(); } return C; }
function warm() { C.setPan(6); C.setMenu(FILL.slice(0, 2)); C.town(townOf(S.g)); C.theme(S.skin); C.size(fit.w, fit.h, 150, 150); C.pour(0, FILL[1], false); C.pour(1, FILL[0], true); C.seat(0, 'rabbit'); C.seat(1, 'bear'); C.seat(2, 'dog'); C.stock([5, 5]); C.flash(0, 3); const G = { fever: 1, m: [1, 1, 0, 0, 0, 0].map(st => ({ st, q: .5, ok: true })) }; for (let i = 0; i < 4; i++) C.step(.1, G, .1); C.draw(); C.clear(); C.fever = 0; }
/* 처음 하는 사람은 바로 하나 살 수 있는 돈으로 시작한다 */
const fresh = () => { if (!S.tut && !S.earned) S.coin = Math.max(S.coin, 5e4); };
function start0(d) {
  if (d?.S) put(d.S); else load(); fresh(); $('#load').classList.add('bye'); setTimeout(() => $('#load').remove(), 500);
  H.still = soft; if (soft) H.wx.m.visible = false; const a = shop.back(); if (a) owed = a; home(); requestAnimationFrame(frame); if (!purse.noAds()) window.Ads?.warm(); purse.start().then(l => { if (l.length) { if (mode === 'home' && !trimming) home(true); toast(`상품 ${l.length}개를 받았습니다`); } });
  setTimeout(() => { if (mode === 'home') counter(); }, 2600); setTimeout(() => snd.warm(), 900);
  setTimeout(() => { for (const n of [...'fish2 fish3 fish4 fish5 fish6 fish7 odeng w_helper w_dog w_fox w_raccoon w_penguin w_hamster w_pig w_squirrel w_owl w_tiger w_stray w_panda u_fever g_stove dough'.split(' '), ...Object.keys(DECO).map(k => 'd_' + k), ...Object.keys(THEME).filter(k => k !== 'red').map(k => 't_' + k), ...'g_case g_pan g_table g_call g_bike g_balloon s_first s_twice s_noads s_pass s_time s_candy1 s_candy2 s_candy3 s_candy4'.split(' ')]) new Image().src = `img/${n}.webp`; }, 1500); // 나중에 쓸 그림은 켜진 뒤에 받아 둔다
}
export async function boot() {
  R = makeRenderer(cv); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); save(); toast('화면을 다시 불러옵니다'); setTimeout(() => location.reload(), 900); }); env = nightEnv(R); H = new Home(R, env); window.__gl = () => R.info; fit = new Fit(R, app, size); play.guard(() => busy() || inAd() || wiping);
  const h = window.claude?.hot; h?.snapshot?.(() => ({ S })); h?.ready ? h.ready(start0) : start0(h?.data);
}
