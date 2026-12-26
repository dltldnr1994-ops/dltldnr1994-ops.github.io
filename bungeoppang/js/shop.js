/* 스스로 도는 가게. 화면이 무엇을 보여주든 돈이 쌓이고 손님이 온다. 장면과 판은 hear로 소식을 듣는다 */
import { LINE, GEAR, WHO, TIME } from './data.js';
import { S, save, bump, talks } from './save.js';
import { run, best, grow, equip, income, boost, staff, knack, nextStep, lines, away as rest } from './idle.js';

let on = {}, wait = 1.2, auto = 0, keep = 10, gift = TIME.cat[0], seen = [];
export const hear = o => on = o;
/* 아직 화면에 보여 주지 않은 매출. 손님이 값을 치를 때마다 이만큼 떠오른다 */
let till = 0; export const pay = () => { const v = till; till = 0; return v; };
export const second = () => income(S) * boost(S);
/* 북적이는 시간: 가끔 손님이 몰려와 매출이 세 배가 되고, 노점을 누르면 더 판다 */
export const CROWD = 12; let crowd = 0, next = 45, taps = 0;
export const crowded = () => crowd, crowdMul = () => 3 * (1 + knack(S, 'crowd'));
export const soon = s => { if (!crowd) next = Math.min(next, s); };
export function hit() { if (!crowd || taps < 1) return 0; taps--; const v = Math.max(1, second() * .5 * (1 + knack(S, 'crowd'))); S.coin += v; S.earned += v; return v; }
/* 손님이 오는 간격(초). 설비가 늘수록 북적인다 */
export const gap = () => 3.4 - .15 * S.gear;
const open = k => { const [g, n] = WHO[k].at; return S.g > g || S.g === g && S.lv.filter(Boolean).length >= n; };
/* 지금 올 수 있는 손님. 한 번 온 손님은 이사해도 찾아온다 */
export const folk = () => Object.keys(WHO).filter(k => S.met.includes(k) || open(k));
const menu = () => { const l = LINE.map((_, i) => i).filter(i => S.lv[i]), a = l.slice(-3); return a[Math.floor(Math.random() * a.length)] ?? 0; };

function visit() {
  const l = folk(), fresh = l.filter(k => !S.met.includes(k)), p = l.filter(k => !seen.includes(k)), id = fresh[0] || p[Math.floor(Math.random() * p.length)] || l[0]; seen = [...seen, id].slice(-Math.min(3, l.length - 1)); if (l.length < 2) seen = [];
  const talk = talks().length; S.guests++; S.love[id] = (S.love[id] || 0) + 1; bump('guest'); if (fresh[0]) { S.met.push(id); save(); } const i = menu(); on.come?.(id, LINE[i].pic, 1 + Math.floor(Math.random() * 3)); if (fresh[0]) on.fresh?.(id); if (talks().length > talk) on.talk?.(id);
}
/* 하나를 키운다. 추천한 것을 그대로 받아서 산다 */
export function buy(b) {
  if (b.k === 'gear') { const x = GEAR[S.gear]; if (!equip(S)) return false; save(); on.gear?.(x); return true; }
  if (b.k !== 'line') return false; const L = S.lv[b.i]; if (!grow(S, b.i, b.n)) return false; const to = S.lv[b.i], step = nextStep(L); S.top = Math.max(S.top, to); bump('grow', b.n); save(); on.line?.(b.i, L, to, to >= step ? step : 0); return true;
}
/* 추천한 것을 살 수 있으면 산다 */
export function push() { const b = best(S); return b.k !== 'save' && b.k !== 'move' && b.c <= S.coin && buy(b); }

export function step(dt) {
  till += run(S, dt * (crowd ? crowdMul() : 1)); taps = Math.min(8, taps + dt * 9);
  if (crowd) { if ((crowd -= dt) <= 0) { crowd = 0; next = 150 + Math.random() * 60; on.crowd?.(false); } else wait = Math.min(wait, .7); } else if ((next -= dt) <= 0) { if (on.can?.() === false) next = 3; else { crowd = CROWD; on.crowd?.(true); } }
  if ((wait -= dt) <= 0) { wait += gap() * (.8 + Math.random() * .4); if (wait < 0) wait = 1; visit(); }
  if (S.auto && staff(S, 'mgr') && (auto -= dt) <= 0) { auto = 1.4; if (push()) on.auto?.(); }
  if ((gift -= dt) <= 0) { gift = TIME.cat[0] + Math.random() * TIME.cat[1]; on.gift?.(); } if ((keep -= dt) <= 0) { keep = 10; save(); }
}
/* 자리를 비운 사이 번 돈을 넣고, 다녀간 손님만큼 단골과 정이 든다. 보여줄 것이 있으면 돌려준다 */
export function back(now = Date.now()) {
  const sec = (now - S.last) / 1000; if (!(sec > 1)) return null; const a = rest(S, now); S.last = now; if (!a) { S.coin += income(S) * boost(S, now) * sec; return null; }
  S.coin += a.v; S.earned += a.v; const n = Math.floor(a.sec / gap() / 2), l = S.met; S.guests += n; if (l.length) for (const k of l) S.love[k] = (S.love[k] || 0) + Math.floor(n / l.length); bump('guest', n); save(); return a.sec >= 180 ? a : null;
}
/* 시간을 건너뛴다 */
export const skip = h => { const v = income(S) * h * 3600; S.coin += v; S.earned += v; return v; };
export const more = () => lines(S.g) > S.lv.filter(Boolean).length;
