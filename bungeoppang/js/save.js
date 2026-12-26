/* 저장. 예전 판의 기록도 이어받는다. v: 물건 이름은 data.js를 따른다 */
import { LINE, GEAR, STAFF, THEME, KNACK, QUEST, ACH, REWARD, WHO, LOVE, FAN, DECO, dress, rnd } from './data.js';
import { income, lines, passOn } from './idle.js';
const KEY = 'bungeoppang3', OLD = ['bungeoppang2', 'bungeoppang1'], HOUR = 36e5;
export const DOUGH = 20 * 6e4; // 반죽 한 통이 차는 시간
export const today = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const blank = () => ({ v: 3,
  g: 0, coin: 0, lv: LINE.map((_, i) => i ? 0 : 1), gear: 0, pick: [], earned: 0, guests: 0, top: 1, boost: 0, // 가게: 이사 횟수, 돈, 메뉴 단계, 설비, 두 배 매출이 끝나는 때
  candy: 0, staff: {}, auto: true, decos: [], on: [], skins: ['red'], skin: 'red', // 별사탕과 이사해도 남는 것
  buy: {}, tok: [], pass: 0, passd: '', add: '', adn: {}, // 산 것(1 진짜, 2 시험), 처리한 영수증, 패스가 끝나는 때, 오늘 본 광고 수
  dough: 3, dt: 0, plays: 0, stars: 0, crown: 0, best: 0, skill: 0, sold: 0, paw: 0, star3: '', // 직접 굽기
  fan: 0, fanm: 0, aired: 0, air: 0, bite: [0, 0, 0, 0], love: {}, told: {}, met: [], // 방송과 단골
  streak: 0, got: '', qdate: '', quest: [], qall: false, ach: {}, off: { m: false, f: false, v: false }, tut: 0, tale: 0, tip: {}, last: Date.now() }); // tale: 본 이야기 수
export const S = blank();
const num = (v, d = 0) => Number.isFinite(v) ? Math.max(0, v) : d, int = (v, d = 0) => Math.floor(num(v, d)), str = v => typeof v === 'string' ? v.slice(0, 300) : '';
/* 무엇이 들어와도 쓸 수 있는 기록으로 바꾼다 */
export function put(o) {
  const b = blank(); if (o && typeof o === 'object') {
    for (const k of ['coin', 'earned', 'best', 'skill', 'last', 'boost', 'pass', 'dt']) b[k] = num(o[k], b[k]); for (const k of ['g', 'guests', 'candy', 'plays', 'stars', 'crown', 'sold', 'paw', 'fan', 'aired', 'streak', 'tut', 'tale']) b[k] = int(o[k], b[k]); for (const k of ['passd', 'add', 'star3', 'got', 'qdate']) b[k] = str(o[k]);
    const n = lines(b.g); b.lv = b.lv.map((v, i) => i < n ? Math.min(2000, int(o.lv?.[i], v)) : 0); b.lv[0] = Math.max(1, b.lv[0]); for (let i = 1; i < n; i++) if (!b.lv[i - 1]) b.lv[i] = 0; b.gear = Math.min(GEAR.length, int(o.gear)); if (Array.isArray(o.pick)) b.pick = o.pick.filter(k => typeof k === 'string' && (Object.hasOwn(KNACK, k) || /^l:[0-8]$/.test(k))).slice(0, b.gear); b.top = Math.max(int(o.top, 1), ...b.lv); b.dough = Math.min(5, int(o.dough, 3)); b.air = o.air ? 1 : 0; b.auto = o.auto !== false;
    for (const k in STAFF) if (int(o.staff?.[k])) b.staff[k] = Math.min(STAFF[k].max, int(o.staff[k])); for (const k of ['noads', 'twice', 'first', 'moon']) if ([1, 2].includes(o.buy?.[k])) b.buy[k] = o.buy[k]; if (Array.isArray(o.tok)) b.tok = o.tok.filter(t => typeof t === 'string').slice(-60); for (const k of ['candy', 'dough']) if (int(o.adn?.[k])) b.adn[k] = int(o.adn[k]); for (const k in o.tip || {}) if (o.tip[k] === 1) b.tip[k] = 1;
    b.decos = Object.keys(DECO).filter(k => o.decos?.includes?.(k)); b.on = b.decos.filter(k => o.on?.includes?.(k)).reduce((l, k) => l.some(x => DECO[x].s === DECO[k].s) ? l : [...l, k], []); b.skins = Object.keys(THEME).filter(k => k === 'red' || o.skins?.includes?.(k)); if (b.skins.includes(o.skin)) b.skin = o.skin;
    b.fanm = Math.min(FAN.length, int(o.fanm)); b.bite = b.bite.map((_, i) => int(o.bite?.[i])); for (const k in WHO) { if (num(o.love?.[k])) b.love[k] = num(o.love[k]); if (int(o.told?.[k])) b.told[k] = Math.min(3, int(o.told[k])); } b.met = Object.keys(WHO).filter(k => o.met?.includes?.(k));
    if (b.qdate && Array.isArray(o.quest)) { b.quest = o.quest.filter(q => QUEST.some(x => x.k === q?.k)).map(q => ({ k: q.k, v: num(q.v, 1), n: num(q.n), got: !!q.got })); b.qall = !!o.qall; if (b.quest.length !== 3) b.qdate = ''; } for (const a of ACH) if (int(o.ach?.[a.id])) b.ach[a.id] = Math.min(a.v.length, int(o.ach[a.id])); for (const k in b.off) b.off[k] = !!o.off?.[k];
  } return Object.assign(S, b);
}

/* ---------- 예전 판에서 옮기기 ---------- */
/* 단골, 꾸미기, 구독자, 기록은 그대로 온다. 키워 둔 설비와 속재료는 별사탕으로 바꾼다 */
export let moved = 0;
function fromTwo(o) {
  const up = Object.values(o.up || {}).reduce((a, v) => a + num(v), 0), own = Math.max(0, (o.own?.length || 1) - 1); moved = Math.min(500, Math.round(50 + up * 4 + own * 12 + Math.min(60, num(o.day, 1)) + Math.min(150, Math.sqrt(num(o.coin)) / 12)));
  const love = {}; for (const k in WHO) { const t = Math.min(3, int(o.told?.[k])); love[k] = Math.max(t ? LOVE[t - 1] : 0, num(o.love?.[k])); }
  return { candy: moved, coin: Math.min(2e6, num(o.coin)), decos: o.decos, on: o.on, skins: o.skins, skin: o.skin, love, told: o.told, met: o.met, fan: o.fan, fanm: o.fanm, aired: o.aired, bite: o.bite, plays: o.plays, stars: o.stars, crown: o.crown, sold: o.sold, paw: o.paw, streak: o.streak, got: o.got, off: o.off };
}
/* 맨 처음 판 */
const fromOne = o => fromTwo({ day: o.day, coin: o.coin, up: o.up, own: [0, 1, 2, 3].filter(i => i === 0 || o.fill?.[i]), off: { m: !!o.mute, f: !!o.mute }, sold: o.sold, plays: num(o.day, 1) - 1 });
export function load() {
  let o = null; const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  o = get(KEY); if (!o) { const two = get(OLD[0]), one = get(OLD[1]); if (two && (two.plays || two.day > 1)) o = fromTwo(two); else if (one?.up) o = fromOne(one); } return put(o);
}
export function save() { S.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
/* 처음부터. 돈을 내고 산 것은 남긴다 */
export function wipe() { const keep = { buy: S.buy, tok: S.tok, pass: S.pass, off: S.off }; moved = 0; put(keep); try { OLD.forEach(k => localStorage.removeItem(k)); } catch (e) {} save(); }

/* ---------- 별사탕과 하루 일 ---------- */
export const pay = n => { if (S.candy < n) return false; S.candy -= n; return true; };
/* 오늘 할 일 세 가지. 날짜가 바뀌면 새로 뽑는다 */
export function quests() {
  const t = today(); if (S.qdate !== t) { const lv = S.g < 1 ? 0 : S.g < 4 ? 1 : 2, h = [...t].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7), l = QUEST.filter(q => !q.ok || q.ok(S)); S.qdate = t; S.qall = false; S.quest = []; for (let i = 0; i < 3; i++) { const q = l.splice((h >>> i * 5) % l.length, 1)[0]; S.quest.push({ k: q.k, v: q.v[lv], n: 0, got: false }); } } return S.quest;
}
export const bump = (k, n = 1) => quests().forEach(q => { if (q.k === k) q.n = Math.min(q.v, q.n + n); });
/* 업적: 지금 받을 수 있는 것과 다음 목표 */
export const feat = a => { const i = S.ach[a.id] || 0, n = a.get(S); return { i, n, v: a.v[i], c: a.c[i], end: i >= a.v.length, ok: i < a.v.length && n >= a.v[i] }; };
export const waiting = () => S.quest.some(q => q.n >= q.v && !q.got) || S.quest.length === 3 && S.quest.every(q => q.got) && !S.qall || ACH.some(a => feat(a).ok);
/* 출석: 이어지면 7일까지 커지고, 하루 빠지면 처음부터 */
export function daily() { const t = today(), y = today(new Date(Date.now() - 24 * HOUR)); return { can: S.got !== t, i: S.got === t ? (S.streak - 1) % 7 : S.got === y ? S.streak % 7 : 0 }; }
export function take() { const d = daily(); if (!d.can) return 0; S.streak = d.i + 1; S.got = today(); const v = REWARD.daily[d.i]; S.candy += v; return v; }
/* 하루에 몇 번까지만 되는 광고 */
export const left = (k, max) => (S.add !== today() ? max : Math.max(0, max - (S.adn[k] || 0)));
export const used = k => { if (S.add !== today()) { S.add = today(); S.adn = {}; } S.adn[k] = (S.adn[k] || 0) + 1; };

/* ---------- 반죽 통 ---------- */
export const most = () => passOn(S) ? 5 : 3;
/* 시간이 지난 만큼 채우고, 다음 통까지 남은 시간을 돌려준다 */
export function dough(now = Date.now()) { const m = most(); if (S.dough >= m) { S.dt = 0; return 0; } if (!S.dt || S.dt > now) S.dt = now; while (S.dough < m && now - S.dt >= DOUGH) { S.dough++; S.dt += DOUGH; } if (S.dough >= m) { S.dt = 0; return 0; } return DOUGH - (now - S.dt); }
export function knead() { dough(); if (S.dough < 1) return false; S.dough--; if (!S.dt) S.dt = Date.now(); return true; }

/* ---------- 방송, 단골, 꾸미기 ---------- */
/* 돈 선물의 기준. k: 지금 매출 10분치의 몇 배 */
export const gift = k => rnd(Math.max(100, income(S) * 600 * k));
/* 구독자가 늘 때마다 오는 별사탕. 새로 넘긴 만큼 한꺼번에 준다 */
export function fans() { const r = []; while (S.fanm < FAN.length && S.fan >= FAN[S.fanm]) { const v = REWARD.fan[S.fanm]; S.candy += v; r.push({ n: FAN[S.fanm], v }); S.fanm++; } return r; }
export const deco = () => S.decos.length;
/* 값을 치르지 않고 받는 꾸미기: 조건을 채웠는지 */
export const heart = id => S.told[id] || 0;
export const earned = k => { const d = DECO[k]; return d.fan ? S.fan >= d.fan : d.love ? heart(d.love) >= 3 : false; };
export const claim = () => Object.keys(DECO).some(k => !S.decos.includes(k) && earned(k));
export function wear(k) { if (!S.decos.includes(k)) S.decos.push(k); S.on = dress(S.on, k); save(); }
/* 들려줄 이야기가 있는 단골 */
export const talks = () => S.met.filter(k => heart(k) < 3 && (S.love[k] || 0) >= LOVE[heart(k)]);
