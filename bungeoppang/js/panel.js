/* 첫 화면 아래쪽 판: 메뉴와 설비, 식구, 추천 단추. 위쪽 돈과 길도 여기서 고친다 */
import { LINE, GEAR, STAFF, won, rnd, townName } from './data.js';
import { S, save, dough, daily, waiting, talks, claim, pay as spend } from './save.js';
import { best, lines, nextStep, cost, gearCost, afford, lineIncome, share, moveCost, road, staff, wage } from './idle.js';
import { second, buy } from './shop.js';
import { noAds } from './pay.js';
import { snd } from './audio.js';
import { $, img, toast, clock, josa } from './ui.js';

const E = { rows: $('#rows'), best: $('#best'), label: $('#best span'), fill: $('#best i'), coin: $('#coin'), ps: $('#ps'), candy: $('#candy b'), where: $('#where'), next: $('#next'), way: $('#way u'), two: $('#twice span'), bake: $('#bake small') };
let tab = 'shop', cache = {}, act = {}, shown = 0;
const set = (k, v, f) => { if (cache[k] !== v) { cache[k] = v; f(v); } };
export const use = o => act = o;
export const reset = () => { cache = {}; shown = S.coin; };
export const face = () => tab;

/* 다음 두 배 단계까지, 가진 돈으로 살 수 있는 만큼 */
const step = i => { const L = S.lv[i], room = nextStep(L) - L, n = Math.max(1, Math.min(room, afford(S, i))); return { n, c: cost(S, i, n) }; };
const prev = L => { let p = 0; for (let q = nextStep(0); q <= L; q = nextStep(q)) p = q; return p; };
const card = (id, pic, n, d, cls = '') => `<li class="row1 ${cls}" data-id="${id}">${img(pic, 52)}<div><b>${n}</b>${d}</div><button class="btn sm buy" data-b="${id}"><small></small><span></span></button></li>`;

/* ---------- 목록 ---------- */
function list() {
  const n = lines(S.g), first = S.lv.findIndex((L, i) => i < n && !L), x = GEAR[S.gear], r = [];
  if (tab === 'crew') { for (const k in STAFF) { const w = STAFF[k], l = staff(S, k); if (w.open && !w.open(S) && !l) continue; const end = l >= w.max; r.push(`<li class="row1 ${end ? 'end' : ''}" data-id="s:${k}">${img('w_' + w.pic, 52)}<div><b>${w.n}${w.max > 1 && l ? `<i class="lv">${l}단계</i>` : ''}</b><span>${w.t}${w.v ? ` ${l ? w.v(l) : k === 'owl' ? w.v(0) : ''}${end ? '' : `${l || k === 'owl' ? ' <u>→</u>' : ''} <strong>${w.v(l + 1)}</strong>`}` : ''}</span></div>${end ? k === 'mgr' ? `<button class="sw" role="switch" aria-checked="${S.auto}" data-b="auto" aria-label="알아서 키우기"><i></i></button>` : '<span class="max">끝까지 키움</span>' : `<button class="btn sm buy sugar" data-b="s:${k}"><span>${img('candy', 20)}${wage(S, k)}</span></button>`}</li>`); } return r.join('') + '<li class="tail">식구는 이사할 때도 함께 갑니다.</li>'; }
  if (x) r.push(card('gear', 'g_' + x.id, x.n + '<em>설비</em>', `<span>${x.t}</span><span>모든 매출 <strong>${x.m}배</strong></span>`)); if (first > 0) r.push(card('new', LINE[first].pic, LINE[first].n + '<em class="new">새 메뉴</em>', `<span>초당 <strong>${won(lineIncome(S, first, 1) * share(S))}</strong></span>`));
  for (let i = (first < 0 ? n : first) - 1; i >= 0; i--) r.push(card('l:' + i, LINE[i].pic, LINE[i].n + '<i class="lv"></i>', '<span class="up"><i><u></u></i></span><span class="inc"></span>', 'line')); if (!x && first < 0) r.push('<li class="tail">설비와 메뉴를 모두 갖췄습니다. 돈을 모아 이사하세요.</li>'); return r.join('');
}
export function draw() { const y = E.rows.scrollTop; E.rows.innerHTML = list(); E.rows.scrollTop = y; for (const k in cache) if (k[0] === 'r' || k[0] === 'l') delete cache[k]; for (const b of document.querySelectorAll('#menu [data-t]')) b.setAttribute('aria-pressed', b.dataset.t === tab); tick(true); }
export function open(t) { if (tab === t) return; tab = t; E.rows.scrollTop = 0; draw(); }
/* 살 때마다 다시 그리지 않고 바뀐 칸만 고친다 */
function rows() {
  for (const li of E.rows.children) {
    const id = li.dataset.id; if (!id) continue; const [k, v] = id.split(':'), b = $('.buy', li); if (k === 's') { if (b) { const no = S.candy < wage(S, v); set('r' + id, no, () => b.classList.toggle('no', no)); } continue; } let c, t = '';
    if (k === 'gear') c = gearCost(S); else if (k === 'new') c = cost(S, S.lv.findIndex(L => !L)); else { const i = +v, L = S.lv[i], s = step(i), a = prev(L), z = nextStep(L); c = s.c; t = `+${s.n}단계`; set('l' + id, L + ':' + share(S), () => { $('.lv', li).textContent = L; $('.up u', li).style.transform = `scaleX(${(L - a) / (z - a)})`; $('.up', li).dataset.t = `${z}단계에 두 배`; $('.inc', li).innerHTML = `초당 ${won(lineIncome(S, i) * share(S))}`; }); }
    if (!b) continue; const no = S.coin < c; set('r' + id, no + t + c, () => { b.classList.toggle('no', no); $('small', b).textContent = t; $('span', b).textContent = won(c); });
  }
}
/* 추천 단추: 지금 사면 가장 좋은 것 하나. 모자라면 언제 살 수 있는지 보여준다 */
function top() {
  const b = best(S), I = second(), need = b.c - S.coin, ok = need <= 0, wait = need / I, p = Math.max(0, Math.min(1, S.coin / b.c)); let a, t = won(b.c), cls = b.k;
  if (b.k === 'move') { a = `${josa(townName(S.g + 1), '으로', '로')} 이사하기`; t = '새 메뉴가 생기고 매출이 오릅니다'; } else if (b.k === 'save') { a = '이사 비용 모으는 중'; t = `${clock(wait)} 뒤에 이사할 수 있습니다`; }
  else { a = b.k === 'gear' ? `${GEAR[b.i].n} 들이기` : S.lv[b.i] ? `${LINE[b.i].n} +${b.n}단계` : `${LINE[b.i].n} 팔기`; if (!ok) t += `, ${clock(wait)} 뒤`; }
  set('ba', a + (S.auto && staff(S, 'mgr') ? 1 : 0), () => { E.label.innerHTML = `<b>${a}</b><small></small>`; cache.bt = ''; }); set('bt', t, () => $('small', E.label).textContent = t); set('bc', cls + (ok ? ' ok' : ''), v => E.best.className = v); E.fill.style.transform = `scaleX(${p})`;
}
/* 돈은 부드럽게 올라간다 */
export function tick(all) {
  const c = S.coin; shown = c < shown || all ? c : shown + (c - shown) * .3; if (c - shown < 1) shown = c; set('coin', won(shown), v => E.coin.textContent = v); const two = S.boost > Date.now(); set('ps', won(second()) + two, () => E.ps.innerHTML = `초당 ${won(second())}${two ? '<em>2배</em>' : ''}`); set('candy', S.candy, v => E.candy.textContent = v.toLocaleString('ko-KR'));
  const m = moveCost(S.g); set('where', S.g, () => E.where.textContent = townName(S.g)); set('next', S.g + (S.coin >= m), () => E.next.textContent = S.coin >= m ? '지금 이사할 수 있습니다' : `이사 비용 ${won(m)}`); E.way.style.transform = `scaleX(${road(S)})`;
  set('two', two ? clock((S.boost - Date.now()) / 1000) : '', v => { E.two.innerHTML = v ? `매출 두 배<small>${v} 남음</small>` : `매출 두 배<small>${noAds() ? '30분 받기' : '광고 보고 30분'}</small>`; $('#twice').classList.toggle('on', !!v); });
  const w = dough(); set('bake', S.dough + '/' + (S.dough ? '' : clock(w / 1000)), () => { E.bake.textContent = S.dough ? `반죽 ${S.dough}통` : `${clock(w / 1000)} 뒤`; $('#bake').classList.toggle('no', !S.dough); });
  rows(); top(); dots();
}
export function dots() {
  const d = { quest: waiting(), gift: daily().can, book: talks().length > 0, deco: claim(), air: !!S.air, crew: Object.keys(STAFF).some(k => (!STAFF[k].open || STAFF[k].open(S)) && wage(S, k) <= S.candy), store: S.tip.store !== 1 && S.earned > 5e6 }; set('dots', JSON.stringify(d), () => { for (const k in d) $(`#home [data-m=${k}],#menu [data-t=${k}]`)?.classList.toggle('dot', d[k]); }); set('air', S.plays > 0, v => $('.side [data-m=air]').hidden = !v);
}

/* ---------- 누르기 ---------- */
/* 하나 산다. 이어서 누르고 있을 때(q)는 모자라도 조용히 기다린다 */
function press(id, q) {
  if (id === 'auto') { if (q) return false; S.auto = !S.auto; save(); snd.fx('tap'); draw(); return true; } const [k, v] = id.split(':'); let b;
  if (k === 's') { if (q) return false; const c = wage(S, v); if (S.candy < c) { snd.fx('raw', { vol: .5 }); act.poor?.(c); return false; } spend(c); S.staff[v] = staff(S, v) + 1; save(); snd.fx('buy'); act.crew?.(v); draw(); return true; }
  if (id === 'best') { b = best(S); if (b.k === 'move') { if (!q) act.move?.(); return false; } if (b.k === 'save') { if (!q) { snd.fx('tap'); toast('지금은 돈을 모으는 게 가장 빠릅니다'); } return false; } } else if (k === 'gear') b = { k, i: S.gear, c: gearCost(S) }; else if (k === 'new') { const i = S.lv.findIndex(L => !L); b = { k: 'line', i, n: 1, c: cost(S, i) }; } else { const s = step(+v); b = { k: 'line', i: +v, ...s }; }
  if (S.coin < b.c || !buy(b)) { if (!q) { snd.fx('raw', { vol: .5 }); toast(`${won(Math.max(100, rnd(b.c - S.coin)))} 모자랍니다. ${clock((b.c - S.coin) / second())} 뒤에 살 수 있습니다`); } return false; } return true;
}
/* 산 뒤에 부른다: 줄이 늘거나 설비가 바뀌면 다시 그리고, 아니면 숫자만 고친다 */
export function after(b, step) {
  if (b.k === 'gear' || b.fresh) draw(); else tick(); const id = b.k === 'gear' ? '' : 'l:' + b.i, li = id && E.rows.querySelector(`[data-id="${id}"]`); if (li && li.animate) li.animate([{ background: step ? '#ffe28a' : '#fff0c2' }, { background: '#fff' }], step ? 700 : 260);
}
/* 누르고 있으면 이어서 산다. 목록에서는 손가락을 움직이면 넘기는 것으로 본다 */
let hold = null; const stop = () => { if (hold) { clearTimeout(hold.t); hold = null; } };
const root = $('#panel'); root.addEventListener('pointerdown', e => {
  const b = e.target.closest('#best,.buy'); if (!b || e.button > 0) return; const id = b.id === 'best' ? 'best' : b.dataset.b, h = hold = { id, n: 0, x: e.clientX, y: e.clientY }; const go = () => { if (hold !== h) return; h.n++; press(id, true); h.t = setTimeout(go, h.n > 12 ? 90 : 150); }; h.t = setTimeout(go, 380);
});
root.addEventListener('pointermove', e => { if (hold && !hold.n && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 12) stop(); }); for (const n of ['pointercancel', 'blur']) window.addEventListener(n, stop);
let quiet = 0; window.addEventListener('pointerup', () => { if (hold?.n) quiet = performance.now(); stop(); });
root.addEventListener('click', e => { const b = e.target.closest('#best,[data-b]'); if (!b || performance.now() - quiet < 60) return; if (press(b.id === 'best' ? 'best' : b.dataset.b)) act.tap?.(); });
