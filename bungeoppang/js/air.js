/* 한입 방송 진행: 시청자, 채팅, 요청, 후원, 결과 카드 */
import { FILL, WHO, AIR, FAN, won } from './data.js';
import { S, save, bump, gift, fans } from './save.js';
import { staff } from './idle.js';
import { snd, buzz } from './audio.js';
import { WEB } from './pay.js';
import { $, el, img, I, roll, sheet, ad, adText, toast, busy, josa, tell, HERE } from './ui.js';

const root = $('#live'), box = { chat: $('#chat'), ask: $('#ask'), hint: $('#lhint'), like: $('#likes'), eyes: $('#eyes'), won: $('#dona') }, soft = matchMedia('(prefers-reduced-motion:reduce)').matches;
const one = l => l[Math.floor(Math.random() * l.length)], ZONE = ['', '머리', '등', '배', '꼬리'], num = n => n < 1e4 ? Math.round(n).toLocaleString('ko-KR') : n < 1e8 ? (n / 1e4).toFixed(n < 1e5 ? 1 : 0) + '만' : (n / 1e8).toFixed(1) + '억';
let L = null, G = null, bag = {};
export const on = () => !!G;
/* 같은 말이 이어지지 않게 한 바퀴 다 돌고 섞는다 */
const say = (k, l) => { const b = bag[k] ??= []; if (!b.length) b.push(...[...l].sort(() => Math.random() - .5)); return b.pop(); };

/* 머리 1, 등 2, 배 3, 꼬리 4를 칠한 작은 그림 */
const part = z => `<svg class="zone" viewBox="0 0 64 40" aria-hidden="true"><path class="b" d="M3 21C6 9 17 4 28 4c10 0 17 6 22 12l10-8c-2 8-2 15 1 24l-11-8c-5 7-12 12-22 12C16 36 6 32 3 21z"/><path class="${z === 1 ? 'z' : 'n'}" d="M3 21C5.500 10.500 11 7 17 5.300 21 15 21 25 17 34.700 10 32.800 5 28 3 21z"/><path class="${z === 2 ? 'z' : 'n'}" d="M20 4.700C32 2.500 42 7.500 49 15v5H22.500c.2-5-.6-10-2.500-15.300z"/><path class="${z === 3 ? 'z' : 'n'}" d="M22.500 21H49v4.500C43 32 34 36.500 20 35.300c1.700-4.500 2.500-9.500 2.500-14.300z"/><path class="${z === 4 ? 'z' : 'n'}" d="M50.500 16.200L60 8c-2 8-2 15 1 24l-10.500-7.600z"/></svg>`;

/* ---------- 채팅 ---------- */
function who() { const l = S.met.filter(k => WHO[k]); if (l.length && Math.random() < .3) { const k = one(l); return { n: WHO[k].n, p: img('w_' + k, 24), k }; } const n = say('name', AIR.name), h = [...n].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7); return { n, p: `<i class="face" style="background:${AIR.col[h % AIR.col.length]}">${n[0]}</i>` }; }
function chat(t, o = {}) {
  const w = o.w || who(), e = el('li', o.v ? 'gift' : o.cls || '', `${w.p}<p><b>${w.n}</b> ${o.v ? `<strong>${won(o.v)}</strong> ` : ''}${t}</p>`); box.chat.append(e); while (box.chat.children.length > 9) box.chat.firstChild.remove(); if (!soft) e.animate([{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'ease-out' });
}
const later = (ms, f) => { const g = G; setTimeout(() => g === G && G && !G.end && f(), ms); };
function hearts(n) { if (soft) return; for (let i = 0; i < n; i++) later(i * 90 + Math.random() * 60, () => { if (box.like.children.length > 16) return; const e = el('i', '', I.heart), x = (Math.random() - .5) * 46; e.style.color = one(['#ff5a6e', '#ff8fb0', '#ffc53d', '#ff7a4a']); e.style.right = 14 + Math.random() * 26 + 'px'; box.like.append(e); e.animate([{ transform: 'translateY(0) scale(.3)', opacity: 0 }, { transform: `translate(${x * .4}px,-60px) scale(1.1)`, opacity: 1, offset: .25 }, { transform: `translate(${x}px,-230px) scale(.8)`, opacity: 0 }], { duration: 1700 + Math.random() * 500, easing: 'ease-out' }).onfinish = () => e.remove(); if (i % 3 === 0) snd.fx('like', { rate: .9 + Math.random() * .5, vol: .5 }); }); }
function give(v, t, w) { G.sum += v; const a = G.sum - v; roll(box.won, a, G.sum, 420, n => num(n) + '원'); chat(t, { v, w }); snd.fx('dona', { rate: 1 + Math.min(G.row, 6) * .03, vol: .8 }); }

/* ---------- 요청 ---------- */
function ask() {
  if (!G || G.end || G.ask || L.phase === 'in') return; const r = L.fish.zones(), l = [1, 2, 3, 4].filter(z => r[z] > .42 && z !== G.lastAsk); if (!l.length) return; const z = one(l), w = who(), v = gift(.06); G.lastAsk = z; G.ask = { z, w, v, t: 7, max: 7 };
  box.ask.hidden = false; box.ask.className = ''; box.ask.innerHTML = `${part(z)}<p><small>${w.n}</small><b>${say('ask' + z, AIR.ask[z])}</b></p><strong>${won(pay(v))}</strong><i></i>`; if (!soft) box.ask.animate([{ transform: 'translateY(-16px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,1.5,.4,1)' }); snd.fx('bell', { vol: .5, rate: 1.15 });
}
/* 연달아 들어줄수록, 여우 가수를 키울수록 후원이 커진다 */
const star = () => 1 + .25 * staff(S, 'fox'), pay = v => Math.round(v * (1 + .25 * Math.min(4, G.row)) * star() / 100) * 100;
function answer(ok) {
  const q = G.ask; if (!q) return; G.ask = null; G.gap = ok ? 1.1 : 1.8; box.ask.classList.add(ok ? 'ok' : 'no'); setTimeout(() => { if (!G?.ask) box.ask.hidden = true; }, 420);
  if (ok) { G.row++; G.best = Math.max(G.best, G.row); G.ok++; bump('ask'); const v = pay(q.v); later(260, () => { give(v, say('ok', AIR.ok), q.w); hearts(7); L.joy = Math.max(L.joy || 0, .5); }); G.eyes *= 1.16; if (G.row > 1) later(700, () => flash(`${G.row}번 연속!`)); } else { G.row = 0; G.eyes *= .96; later(300, () => chat(say('miss', AIR.miss), { w: q.w, cls: 'sad' })); }
}
function flash(t) { const e = el('b', 'flash', t); root.append(e); e.animate([{ transform: 'translate(-50%,0) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-10px) scale(1.15)', opacity: 1, offset: .2 }, { transform: 'translate(-50%,-14px) scale(1)', opacity: 1, offset: .7 }, { transform: 'translate(-50%,-40px)', opacity: 0 }], 900).onfinish = () => e.remove(); }

/* ---------- 한입 ---------- */
function eat(x, y) {
  if (!G || G.end || !L.bite(x, y, done)) return; const z = L.fish.zoneAt(x, y); G.tap = z; box.hint.hidden = true; snd.fx('page', { vol: .25, rate: 1.4 });
}
function done(r) {
  if (!G) return; snd.fx('bite' + 'abc'[G.n % 3], { rate: .94 + Math.random() * .14 }); snd.fx('chew', { at: .16, vol: .9 }); buzz([14, 20, 10]); G.n++; const f = L.q.f, z = r.zone || G.tap; G.eyes *= 1 + (.035 + Math.random() * .03); hearts(2);
  if (!G.first) { G.first = G.tap || z; S.bite[G.first - 1]++; later(620, () => { try { G.photo = L.photo(); } catch (e) {} }); later(300, () => chat(say('z' + G.first, AIR.first[G.first]))); later(1000, () => chat(say('z' + G.first, AIR.first[G.first]))); G.gap = 1.9; }
  else if (G.ask) answer(G.tap === G.ask.z || z === G.ask.z); else if (Math.random() < .62) later(240, () => chat(Math.random() < .42 ? say('f' + f, AIR.fill[f]) : say('bite', AIR.bite)));
  if (Math.random() < .24) later(620, () => give(Math.round(gift((.012 + Math.random() * .018) * star()) / 100) * 100, say('bite', AIR.bite)));
  if (r.last) { if (G.ask) { G.ask = null; box.ask.hidden = true; } G.i++; L.joy = 1.4; hearts(9); later(260, () => chat(say('done', AIR.done))); later(1250, () => G.i < G.l.length ? put() : finish()); }
}
function put() { const q = G.l[G.i]; L.next(q); L.wait(G.l.slice(G.i + 1)); snd.fx('flip'); G.gap = G.i ? 1.2 : 99; if (q.gold) { flash('황금 붕어빵!'); snd.fx('gold'); hearts(10); G.eyes *= 1.4; for (let i = 0; i < 3; i++) later(300 + i * 420, () => chat(say('gold', AIR.gold))); } else if (G.i) later(500, () => chat(`이번엔 ${josa(FILL[q.f].n, '이다', '다')}`)); }

/* ---------- 시작과 끝 ---------- */
/* l: [{f, gold}], done: 마치고 할 일 */
export function open(live, l, over) {
  L = live; bag = {}; G = { l, i: 0, n: 0, sum: 0, eyes: 14 + 1.6 * S.fan ** .62, top: 0, row: 0, best: 0, ok: 0, first: 0, gap: 99, t: 0, talk: .5, over }; G.top = G.eyes; G.show = 0; box.chat.innerHTML = ''; box.like.innerHTML = ''; box.ask.hidden = true; box.hint.hidden = false; box.won.textContent = '0원'; box.eyes.textContent = '0'; root.hidden = false; put(); snd.fx('air'); for (let i = 0; i < 4; i++) later(700 + i * 520, () => chat(say('hi', AIR.hi)));
}
export function step(dt, stop) {
  L.step(stop ? 0 : dt); if (!G || stop) return; G.t += dt; G.show += (G.eyes - G.show) * Math.min(1, dt * 2.2); G.top = Math.max(G.top, G.show); if ((G.et = (G.et || 0) - dt) < 0) { G.et = .3; box.eyes.textContent = num(G.show * (1 + (Math.random() - .5) * .02)); } if (G.end) return;
  if (G.ask) { G.ask.t -= dt; box.ask.lastChild.style.transform = `scaleX(${Math.max(0, G.ask.t / G.ask.max)})`; if (G.ask.t <= 0 && L.free) answer(false); } else if ((G.gap -= dt) < 0) { G.gap = 1.5; ask(); }
  if ((G.talk -= dt) < 0) { G.talk = 2.6 + Math.random() * 2.4; if (G.n) chat(say('bite', AIR.bite)); }
}
export function quit() { G = null; root.hidden = true; L?.close(); }
function finish() {
  if (!G || G.end) return; G.end = true; box.ask.hidden = box.hint.hidden = true; L.joy = 3; snd.fx('win', { vol: .7 }); hearts(8); const g = G, add = Math.round((12 + 2.6 * S.fan ** .6) * (.7 + .12 * g.ok)), a = S.fan; S.fan += add; S.coin += g.sum; S.earned += g.sum; S.aired++; const got = fans(); save(); setTimeout(() => { if (G !== g) return; result(g, a, add, got); }, 1300);
}
/* 요청대로 많이 먹을수록 구독자가 는다. 다음 선물까지 막대로 보여준다 */
function result(g, a, add, got) {
  const z = g.first || 1, nx = FAN.find(x => x > S.fan), pv = [...FAN].reverse().find(x => x <= S.fan) || 0, T = AIR.type[z]; let two = false; const pic = g.photo ? poster(g.photo, z) : '';
  const s = sheet(`${pic ? `<button class="shot" data-a="pic" aria-label="카드 크게 보기"><img src="${pic}" alt="첫 한입은 ${ZONE[z]}부터. ${T[0]}"></button>` : ''}<div class="tell"><h2>방송을 마쳤습니다</h2><dl><div><dt>최고 시청자</dt><dd>${num(g.top)}명</dd></div><div><dt>들어준 요청</dt><dd>${g.ok}번</dd></div><div class="big"><dt>받은 후원</dt><dd id="sumv">${won(g.sum)}</dd></div></dl><p class="fan"><span>구독자 <b id="fanv">${num(a)}명</b> <em>+${num(add)}</em></span><i class="gauge"><i style="width:${nx ? Math.max(3, (S.fan - pv) / (nx - pv) * 100) : 100}%"></i></i><small>${got.length ? `구독자 ${num(got.at(-1).n)}명 선물로 별사탕 ${got.reduce((x, q) => x + q.v, 0)}개를 받아 모두 ${S.candy.toLocaleString('ko-KR')}개입니다` : nx ? `${num(nx)}명이 되면 별사탕 선물이 옵니다` : '받을 수 있는 선물을 모두 받았습니다'}</small></p>${adText('후원 두 배 받기')}<button class="btn wide" data-a="ok">방송 끄기</button></div>`,
    { ok: () => out(), pic: () => big(pic), ad: (_, b) => ad(b, () => { two = true; S.coin += g.sum; S.earned += g.sum; save(); snd.fx('sell'); b.remove(); roll($('#sumv', s.b), g.sum, g.sum * 2, 700, won, true); }) }, { cls: 'aired', esc: () => out() });
  const out = () => { s.close(); snd.fx('tap'); g.over(two); }; roll($('#fanv', s.b), a, S.fan, 900, n => num(n) + '명'); if (got.length) setTimeout(() => snd.fx('star'), 700);
}
/* 카드를 크게 보여준다. 길게 눌러 저장하거나 바로 보낸다 */
export function big(src, alt = '첫 한입 카드') {
  const cap = window.Capacitor?.Plugins, file = WEB && navigator.canShare ? new File([Uint8Array.from(atob(src.split(',')[1]), c => c.charCodeAt(0))], 'bungeoppang.jpg', { type: 'image/jpeg' }) : null, can = file ? navigator.canShare({ files: [file] }) : !!(cap?.Share && cap?.Filesystem), s = sheet(`<img class="keep" src="${src}" alt="${alt}">${can ? '<button class="btn wide" data-a="send">' + (WEB ? '그림 보내기' : '친구에게 보내기') + '</button>' : '<p>그림을 길게 누르면 저장할 수 있습니다.</p>'}${WEB ? '<button class="btn wide" data-a="tell">친구에게 게임 보내기</button>' : ''}<button class="btn wood wide" data-a="ok">닫기</button>`, { ok: () => s.close(), tell, send: async (_, b) => { b.disabled = true; try { if (file) await navigator.share({ files: [file], title: '붕어빵 굽는 밤', text: HERE }); else { const f = await cap.Filesystem.writeFile({ path: 'bungeoppang.jpg', data: src.split(',')[1], directory: 'CACHE' }); await cap.Share.share({ title: '붕어빵 굽는 밤', files: [f.uri] }); } } catch (e) { if (e?.name !== 'AbortError' && !/cancel/i.test(e?.message || '')) toast('보내지 못했습니다'); } b.disabled = false; } }, { cls: 'keepw', esc: () => s.close() });
}
/* 첫 한입 카드. 방송 화면을 오려 붙인다 */
export function poster(photo, z) {
  const W = 900, H = 1300, c = document.createElement('canvas'), g = c.getContext('2d'), T = AIR.type[z], n = S.bite[z - 1], all = S.bite.reduce((a, b) => a + b, 0); c.width = W; c.height = H; const R = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#fff6e2'); q.addColorStop(1, '#ffe3ae'); g.fillStyle = q; g.fillRect(0, 0, W, H); const w = W / 9; for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#fff8ea' : '#e2432f'; g.fillRect(i * w, 0, w + 1, 54); g.beginPath(); g.arc((i + .5) * w, 54, w / 2, 0, Math.PI); g.fill(); }
  g.save(); g.translate(W / 2, 532); g.rotate(-.018); g.shadowColor = '#5a231466'; g.shadowBlur = 30; g.shadowOffsetY = 12; g.fillStyle = '#fff'; R(-350, -386, 700, 772, 26); g.fill(); g.shadowColor = 'transparent'; R(-324, -360, 648, 720, 14); g.clip(); g.drawImage(photo, -324, -360, 648, 720); g.restore();
  g.textAlign = 'center'; g.fillStyle = '#7d5539'; g.font = '38px Jua'; g.fillText('나의 첫 한입은', W / 2, 984); g.fillStyle = '#e2432f'; g.font = '116px "Yeon Sung"'; g.fillText(`${ZONE[z]}부터`, W / 2, 1092); g.fillStyle = '#43200f'; g.font = '37px Jua'; g.fillText(T[1], W / 2, 1156); g.fillStyle = '#a07650'; g.font = '30px Jua'; g.fillText(all > 1 ? `방송 ${all}번 가운데 ${n}번` : '첫 방송', W / 2, 1204); g.fillStyle = '#43200f'; g.font = '44px "Yeon Sung"'; g.fillText('붕어빵 굽는 밤', W / 2, 1266); return c.toDataURL('image/jpeg', .9);
}
/* 그만두기: 받은 후원은 챙긴다 */
export function stop() { if (!G || G.end || busy()) return; if (!G.n) { const f = G.over; G.end = true; S.air = 1; save(); f(false); return; } const s = sheet(`<h2>방송을 끌까요?</h2><p>지금까지 받은 후원 ${won(G.sum)}은 챙깁니다.</p><button class="btn wide" data-a="no">계속 먹기</button><button class="btn wood wide" data-a="ok">방송 끄기</button>`, { no: () => s.close(), ok: () => { s.close(); finish(); } }, { cls: 'person', esc: () => s.close() }); }

/* ---------- 손길 ---------- */
root.addEventListener('pointerdown', e => { if (!G || G.end || busy() || e.button > 0 || e.target.closest('button')) return; const r = root.getBoundingClientRect(), p = L.pick((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); if (p) { e.preventDefault(); eat(...p); } });
$('#lout').onclick = () => { snd.fx('tap'); stop(); };
/* 키보드: 1 머리, 2 등, 3 배, 4 꼬리. 화면 읽기 도구는 숨은 단추를 쓴다 */
const zone = z => { if (!G || G.end || busy()) return; const p = L.fish.spot(z) || L.fish.near(0, 0); if (p) eat(...p); };
document.addEventListener('keydown', e => { if (!G || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const n = +e.key; if (n >= 1 && n <= 4) zone(n); else if (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); zone(G.ask?.z || 3); } });
$('#zones').addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (b) zone(+b.dataset.z); });
