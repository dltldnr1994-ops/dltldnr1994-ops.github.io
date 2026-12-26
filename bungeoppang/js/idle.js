/* 스스로 도는 가게의 규칙. 화면과 저장은 모른다. S: 저장된 기록 */
import { LINE, GEAR, STEP, MOVE, STAFF, WHO, DECO, THEME, KNACK, FOCUS, rnd } from './data.js';

const R = 1.2; // 한 단계마다 값이 오르는 비율
/* 동네마다 팔 수 있는 메뉴 수. 이사할 때마다 하나씩 는다 */
export const lines = g => Math.min(LINE.length, 5 + g);
/* 단계가 STEP을 넘을 때마다 그 메뉴 매출이 두 배 */
export const nextStep = L => STEP.find(s => s > L) ?? (Math.floor(L / 50) + 1) * 50;
const mulOf = L => { let n = 0; for (const s of STEP) if (s <= L) n++; const z = STEP.at(-1); return 2 ** (n + (L > z ? Math.floor((L - z) / 50) : 0)); };
export const priceOf = (i, L, n = 1) => LINE[i].c * R ** L * (R ** n - 1) / (R - 1);
/* 실제로 치르는 값. 앞 세 자리로 맞춰서 화면에 보이는 값과 꼭 같다 */
export const cost = (S, i, n = 1) => rnd(priceOf(i, S.lv[i], n) * cheap(S) * deal(S));
export const gearCost = S => GEAR[S.gear] ? rnd(GEAR[S.gear].c * cheap(S)) : Infinity;
/* 가진 돈으로 몇 단계까지 살 수 있는지 */
export function afford(S, i) { let n = 1 + Math.max(0, Math.floor(Math.log(S.coin / cheap(S) / deal(S) * (R - 1) / (LINE[i].c * R ** S.lv[i]) + 1) / Math.log(R))); while (n > 0 && cost(S, i, n) > S.coin) n--; return n; }
export const moveCost = g => g < MOVE.length ? MOVE[g] : MOVE.at(-1) * 4 ** (g - MOVE.length + 1);

/* 이사까지 얼마나 왔는지(0~1). 매출이 몇 배씩 뛰므로 자릿수로 잰다 */
export const road = S => { const M = moveCost(S.g); if (S.coin >= M) return 1; const a = Math.log(LINE[0].v * perm(S) * 1200); return Math.max(0, Math.min(.98, (Math.log(income(S) * 1200 + S.coin) - a) / (Math.log(M) - a))); };

/* ---------- 이사해도 남는 것 ---------- */
export const staff = (S, k) => S.staff[k] || 0;
export const hearts = S => Object.keys(WHO).reduce((a, k) => a + (S.told[k] || 0), 0);
export const STARDOM = .2, HEART = .04, DECOR = .02, TENT = .03, BOSS = .2; // 이사 한 번, 이야기 하나, 꾸미기 하나, 천막 하나, 사장님 솜씨 한 단계가 올리는 매출
export const perks = S => ({ fame: 1 + STARDOM * S.g, heart: 1 + HEART * hearts(S), deco: 1 + DECOR * S.decos.filter(k => DECO[k]).length + TENT * (S.skins.filter(k => THEME[k]).length - 1), boss: 1 + BOSS * staff(S, 'boss'), twice: S.buy.twice ? 2 : 1 });
export const perm = S => Object.values(perks(S)).reduce((a, x) => a * x, 1);
export const boost = (S, now = Date.now()) => S.boost > now ? 2 : 1;
export const passOn = (S, now = Date.now()) => S.pass > now;
/* 자리를 비워도 돈이 쌓이는 시간(시간). 부엉이가 늘려 주고 단골 패스가 더한다 */
export const awayHours = S => 4 + staff(S, 'owl') + (passOn(S) ? 6 : 0);
export const cheap = S => .97 ** staff(S, 'raccoon');

/* ---------- 비법 ---------- */
export const knack = (S, k) => { let n = 0; for (const x of S.pick || []) if (x === k) n++; return n; };
const deal = S => .8 ** knack(S, 'deal');
export const due = S => Math.max(0, S.gear - (S.pick?.length || 0));
/* 이번에 고를 셋: 메뉴 하나 밀기, 모든 매출, 나머지. 껐다 켜도 같은 것이 나온다 */
export function offer(S) {
  const k = S.pick.length, h = (S.g * 7 + k * 5 + 3) * 2654435761 >>> 0, own = S.lv.map((L, i) => L ? i : -1).filter(i => i >= 0), f = own.slice(-3), a = ['wide', 'all', 'pals'], b = ['crowd', 'deal', 'hand', 'night'];
  return ['l:' + f[(h >>> 4) % f.length], a[(k + S.g) % 3], b[(k + S.g) % 4]];
}
export const knackOf = k => k[0] === 'l' ? { n: `${LINE[+k.slice(2)].n} 전문`, pic: LINE[+k.slice(2)].pic, t: `${LINE[+k.slice(2)].n} 매출 ${FOCUS}배`, z: '새 메뉴가 나오면 힘이 줄어듭니다' } : KNACK[k];
export function learn(S, k) { if (!due(S) || !offer(S).includes(k)) return false; S.pick.push(k); return true; }

/* ---------- 1초 매출 ---------- */
const gears = S => GEAR.reduce((a, x, i) => S.gear > i ? a * x.m : a, 1) * 1.3 ** knack(S, 'all') * (1 + .1 * S.lv.filter(Boolean).length * knack(S, 'wide')) * (1 + .04 * (S.met?.length || 0) * knack(S, 'pals'));
export const lineIncome = (S, i, L = S.lv[i]) => LINE[i].v * L * mulOf(L) * FOCUS ** knack(S, 'l:' + i);
/* 두 배 시간은 뺀 매출 */
export const income = S => S.lv.reduce((a, L, i) => a + (L ? lineIncome(S, i) : 0), 0) * gears(S) * perm(S);
export const share = S => gears(S) * perm(S);

/* ---------- 무엇을 키우면 좋은지 ---------- */
/* 이사까지 걸리는 시간이 줄어드는 것 가운데 가장 빨리 본전을 뽑는 것. 없으면 돈을 모으는 게 낫다 */
export function best(S) {
  const I = income(S), M = moveCost(S.g), q = share(S); if (S.coin >= M) return { k: 'move', c: M }; const rest = (M - S.coin) / I; let b = null;
  const see = (o, d) => { const wait = Math.max(0, o.c - S.coin) / I; if (wait + (M - Math.max(0, S.coin - o.c)) / (I + d) >= rest) return; const s = o.c / I + o.c / d; if (!b || s < b.s) b = { ...o, d, s }; };
  for (let i = 0; i < lines(S.g); i++) { const L = S.lv[i], up = nextStep(L); for (const n of L ? [1, up - L] : [1]) see({ k: 'line', i, n, c: cost(S, i, n) }, (lineIncome(S, i, L + n) - lineIncome(S, i)) * q); if (!L) break; }
  if (S.gear < GEAR.length) see({ k: 'gear', i: S.gear, n: 1, c: gearCost(S) }, I * (GEAR[S.gear].m - 1));
  if (b?.k === 'line') { b.to = b.n; b.n = Math.max(1, Math.min(b.n, afford(S, b.i))); b.c = cost(S, b.i, b.n); } return b || { k: 'save', c: M };
}
/* 산다. 모자라면 아무 일도 없다 */
export function grow(S, i, n = 1) { const c = cost(S, i, n); if (n < 1 || i >= lines(S.g) || i && !S.lv[i - 1] || S.coin < c) return false; S.coin -= c; S.lv[i] += n; return true; }
export function equip(S) { const c = gearCost(S); if (S.coin < c) return false; S.coin -= c; S.gear++; return true; }
export function move(S) { if (S.coin < moveCost(S.g)) return false; S.g++; S.coin = 0; S.lv = LINE.map((_, i) => i ? 0 : 1); S.gear = 0; S.pick = []; return true; }
/* 별사탕으로 식구를 키우는 값 */
export const wage = (S, k) => { const w = STAFF[k], l = staff(S, k); return l >= w.max ? Infinity : Math.round(w.c * w.r ** l); };

/* ---------- 시간이 흐른다 ---------- */
export const run = (S, sec, now = Date.now()) => { const v = income(S) * boost(S, now) * sec; S.coin += v; S.earned += v; return v; };
/* 자리를 비운 사이 번 돈. 두 배 시간이 남아 있던 만큼은 두 배로 친다 */
export function away(S, now = Date.now()) {
  const sec = Math.min((now - S.last) / 1000, awayHours(S) * 3600); if (sec < 60) return null; const two = Math.max(0, Math.min(sec, (S.boost - S.last) / 1000)); return { sec, full: (now - S.last) / 1000 > awayHours(S) * 3600, v: income(S) * (sec + two) * 1.5 ** knack(S, 'night') };
}
