/* 화면 위에 뜨는 것들의 바탕: 창, 알림, 숫자 굴리기, 광고 단추 */
import { won } from './data.js';
import { S } from './save.js';
import { noAds } from './pay.js';
import { snd } from './audio.js';

export const $ = (s, e = document) => e.querySelector(s);
export const app = $('#app');
export const el = (t, c, h = '') => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; };
export const img = (n, w = 40, a = '') => `<img src="img/${n}.webp" width="${w}" height="${w}" alt="${a}" draggable="false">`;
export const I = {
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h3.6v16H7zM13.4 4H17v16h-3.600z"/></svg>', x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/></svg>',
  gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M10 2h4l.6 2.700 1.900.8 2.400-1.500 2.800 2.800-1.500 2.400.8 1.900 2.700.6v4l-2.700.6-.8 1.900 1.500 2.400-2.800 2.800-2.400-1.500-1.900.8L14 22h-4l-.6-2.700-1.900-.8-2.400 1.500-2.800-2.800 1.500-2.400-.8-1.900L.3 14v-4l2.700-.6.8-1.900L2.300 5.100l2.800-2.800 2.400 1.500 1.900-.8zM12 8.200a3.800 3.800 0 100 7.600 3.800 3.800 0 000-7.600z"/></svg>',
  ad: '<svg class="adi" viewBox="0 0 26 20" aria-hidden="true"><rect x="1" y="1" width="24" height="18" rx="5"/><path d="M10 5.500v9l7.500-4.500z" fill="#fff"/></svg>', crown: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 13l10.500 9L24 6l9.500 16L44 13l-4.500 27h-31z"/></svg>', star: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3.500l6.200 13 14.300 1.900-10.500 9.900 2.700 14.200L24 35.500l-12.700 7 2.700-14.200L3.500 18.400l14.300-1.900z"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21S2.500 14.800 2.500 8.600C2.500 5.400 4.900 3.300 7.500 3.300c1.900 0 3.500 1 4.500 2.700 1-1.700 2.600-2.700 4.500-2.700 2.600 0 5 2.100 5 5.300C21.500 14.800 12 21 12 21z"/></svg>', lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M7 10V7.500a5 5 0 0110 0V10h1.500v11h-13V10zm2.500 0h5V7.500a2.500 2.500 0 00-5 0z"/></svg>' };
/* 숫자를 굴린다 */
export function roll(e, a, b, ms = 700, f = won, tick) { const t0 = performance.now(); cancelAnimationFrame(e._r); return new Promise(ok => { let l = 0; const go = () => { const k = Math.min(1, (performance.now() - t0) / ms), v = a + (b - a) * (1 - (1 - k) ** 3); e.textContent = f(k === 1 ? b : Math.round(v / 100) * 100); if (tick && performance.now() - l > 60 && k < 1) { l = performance.now(); snd.fx('coin', { vol: .3, rate: .9 + k * .5 }); } k < 1 ? e._r = requestAnimationFrame(go) : ok(); }; go(); }); }
export const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c % 28 ? a : b); };
/* 초를 읽기 쉬운 말로 */
export const clock = s => { s = Math.max(1, Math.ceil(s)); if (!(s < 8.64e6)) return '한참'; const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, x = s % 60, two = (a, b) => b ? `${a} ${b}` : a; return d ? two(d + '일', h && h + '시간') : h ? two(h + '시간', m && m + '분') : m ? two(m + '분', x && m < 10 && x + '초') : x + '초'; };
let tm; export function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => e.classList.remove('on'), 2200); }

/* 웹판에서 게임 주소를 보낸다. 보내기 창이 없는 브라우저에서는 주소를 복사한다 */
export const HERE = new URL('.', location.href).href;
export async function tell() { snd.fx('tap'); try { if (navigator.share) await navigator.share({ title: '붕어빵 굽는 밤', url: HERE }); else { await navigator.clipboard.writeText(HERE); toast('게임 주소를 복사했습니다'); } } catch (e) { if (e?.name !== 'AbortError') toast('보내지 못했습니다'); } }

/* ---------- 창 ---------- */
const stack = []; export const top = () => stack.at(-1); export const busy = () => stack.length > 0; let onSheet = () => {}; export const watch = f => onSheet = f;
/* acts: data-a 이름과 할 일. esc: 뒤로 가기를 눌렀을 때 */
export function sheet(html, acts = {}, { cls = '', esc, full = false } = {}) {
  const w = el('div', 'dim ' + (full ? 'full ' : '') + cls), b = el('div', 'box', html), back = document.activeElement; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.tabIndex = -1; const h = $('h2', b); if (h) b.setAttribute('aria-label', h.textContent); w.append(b); app.append(w);
  const s = { w, b, full, esc, acts, html(t) { b.innerHTML = t; }, close() { const i = stack.indexOf(s); if (i < 0) return; stack.splice(i, 1); w.classList.add('bye'); setTimeout(() => w.remove(), 180); onSheet(); try { back?.isConnected && back.focus({ preventScroll: true }); } catch (e) {} } };
  w.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (!t || t.disabled || top() !== s) return; const [n, ...v] = t.dataset.a.split(':'); s.acts[n]?.(v[0], t, s); }); stack.push(s); onSheet(); b.focus({ preventScroll: true }); return s;
}
document.addEventListener('keydown', e => { if (e.key !== 'Tab' || !busy()) return; const l = [...top().b.querySelectorAll('button:not(:disabled)')]; if (!l.length) return; const a = document.activeElement, f = l[0], z = l.at(-1); if (e.shiftKey && (a === f || a === top().b)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && a === z) { e.preventDefault(); f.focus(); } });
/* 광고 단추. 끝까지 보면 fn을 부른다. 광고 없애기를 샀으면 바로 준다 */
let adBusy = false, seen = 0; export async function ad(btn, fn) {
  if (adBusy) return; if (noAds()) return fn(); adBusy = true; if (btn) btn.disabled = true; snd.sleep(true); let ok = false; try { ok = await window.Ads.rewarded(); } finally { adBusy = false; snd.sleep(false); if (btn) btn.disabled = false; } if (ok) { seen = Date.now(); fn(); } else toast('광고를 끝까지 보지 않았거나 불러오지 못했습니다');
}
export const adText = (t, cls = '', a = 'ad') => `<button class="btn gold wide ${cls}" data-a="${a}">${noAds() ? '' : I.ad}<span>${noAds() ? '' : '광고 보고 '}${t}</span></button>`;
/* 직접 굽기를 마친 뒤의 전면 광고. 방금 광고를 봤거나 5분이 안 지났으면 건너뛴다 */
export async function pass() { if (adBusy || noAds() || Date.now() - seen < 3e5) return; adBusy = true; snd.sleep(true); try { await window.Ads.interstitial(); seen = Date.now(); } finally { adBusy = false; snd.sleep(false); } }
export const inAd = () => adBusy;
export const bar = (t, extra = '') => `<header class="bar"><h2>${t}</h2>${extra}<button class="ic" data-a="x" aria-label="닫기">${I.x}</button></header>`;
export const sugar = () => `<span class="purse">${img('candy', 24)}<b>${S.candy.toLocaleString('ko-KR')}</b></span>`;
export const X = `<button class="ic cl" data-a="x" aria-label="닫기">${I.x}</button>`;
