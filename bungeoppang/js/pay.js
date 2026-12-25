/* 결제. 앱에서는 구글 플레이 결제를 쓴다. 시험판은 돈을 받지 않고 산 것처럼만 해 준다 */
import { S, save, wear } from './save.js';

/* 누구나 여는 웹판(tools/web.sh가 만든다). 광고도, 돈 내고 사는 상품도 없다 */
export const WEB = globalThis.document?.documentElement?.dataset?.web === 'free';
export const noAds = () => WEB || !!S.buy.noads;

/* 스토어에 올리기 전에 false로 바꾼다. 순서는 README의 '결제 켜기'에 있다 */
export const TRIAL = true;
/* 전자상거래법에 따라 상점에 보여야 하는 판매자 정보. 출시 전에 채운다 */
export const SELLER = { 상호: '', 대표자: '', 주소: '', 연락처: '', 사업자등록번호: '', 통신판매업신고: '' };
const HOUR = 36e5;
/* 이름은 플레이 콘솔의 상품 ID와 같아야 한다. once: 한 번만 살 수 있는 것, won: 스토어 값을 못 받았을 때 보여줄 값 */
export const ITEM = {
  first_pack: { n: '첫 묶음', won: 3300, once: 'first', candy: 400, hours: 8 }, no_ads: { n: '광고 없애기', won: 7900, once: 'noads' }, double_income: { n: '평생 매출 두 배', won: 9900, once: 'twice' }, pass_30: { n: '30일 단골 패스', won: 4900, days: 30 }, moon_set: { n: '달토끼 세트', won: 3900, once: 'moon' },
  candy_100: { n: '별사탕 100개', won: 1500, candy: 100 }, candy_550: { n: '별사탕 550개', won: 6900, candy: 550 }, candy_1200: { n: '별사탕 1,200개', won: 14000, candy: 1200 }, candy_3000: { n: '별사탕 3,000개', won: 29000, candy: 3000 } };
const plug = () => window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.NativePurchases : null, tag = {};
export const cost = id => tag[id] || ITEM[id].won.toLocaleString('ko-KR') + '원';
export const has = id => !!S.buy[ITEM[id].once];

/* 산 것을 준다. v: 1 진짜, 2 시험 */
export function give(id, v = 1) {
  const x = ITEM[id], t = Date.now(); if (x.candy) S.candy += x.candy; if (x.hours) S.boost = Math.max(t, S.boost) + x.hours * HOUR; if (x.days) S.pass = Math.max(t, S.pass) + x.days * 24 * HOUR; if (x.once) S.buy[x.once] = v; if (id === 'moon_set') moon(); save();
}
function moon() { if (!S.skins.includes('moon')) S.skins.push('moon'); S.skin = 'moon'; for (const k of ['moon', 'bunny']) if (!S.decos.includes(k)) wear(k); }
/* 영수증 하나를 한 번만 처리한다. 먼저 주고 저장한 뒤에 구글에 받았다고 알린다. 그 사이에 꺼져도 다음에 켤 때 이어서 한다 */
async function settle(t) {
  const id = t?.productIdentifier, x = ITEM[id], k = t?.purchaseToken; if (!x || !k || String(t.purchaseState ?? 1) !== '1') return ''; let got = ''; if (!S.tok.includes(k)) { S.tok.push(k); if (!x.once || S.buy[x.once] !== 1) { give(id); got = id; } else save(); }
  try { if (!x.once) await plug().consumePurchase({ purchaseToken: k }); else if (!t.isAcknowledged) await plug().acknowledgePurchase({ purchaseToken: k }); } catch (e) { console.warn('pay finish', e); } return got;
}
/* 산다. ok 받음, cancel 그만둠, wait 승인 기다림, none 살 수 없는 곳, fail 실패 */
let busy = false; export async function buy(id) {
  if (busy) return 'cancel'; if (ITEM[id].once && has(id)) return 'cancel'; if (TRIAL) { give(id, 2); return 'ok'; } const p = plug(); if (!p) return 'none'; busy = true;
  try { const t = await p.purchaseProduct({ productIdentifier: id, productType: 'inapp', quantity: 1, isConsumable: !ITEM[id].once, autoAcknowledgePurchases: false }); if (String(t?.purchaseState ?? 1) === '2') return 'wait'; await settle(t); return 'ok'; }
  catch (e) { const c = String(e?.code || ''), m = c + ' ' + (e?.message || ''); if (/CANCEL/i.test(m)) return 'cancel'; if (/PENDING/i.test(m)) return 'wait'; if (/OWNED/i.test(m)) return (await restore()) ? 'ok' : 'fail'; console.warn('pay', e); return /NOT_FOUND|UNAVAILABLE|NOT_SUPPORTED/i.test(m) ? 'none' : 'fail'; } finally { busy = false; }
}
/* 끝맺지 못한 결제와 한 번만 사는 상품을 되찾는다. 새로 받은 것의 이름을 돌려준다. 확인하지 못했으면 null */
export async function restore() { const p = plug(); if (TRIAL || !p) return []; try { const { purchases = [] } = await p.getPurchases({ productType: 'inapp' }), r = []; for (const t of purchases) { const g = await settle(t); if (g) r.push(g); } return r; } catch (e) { console.warn('pay restore', e); return null; } }
/* 켤 때 한 번: 시험으로 산 것은 정식판에서 거두고, 스토어의 값을 받아 온다 */
export async function start() {
  if (!TRIAL) { let n = 0; for (const k in S.buy) if (S.buy[k] === 2) { delete S.buy[k]; n++; } if (n) { if (!S.buy.moon) { S.skins = S.skins.filter(k => k !== 'moon'); if (S.skin === 'moon') S.skin = 'red'; S.decos = S.decos.filter(k => k !== 'moon' && k !== 'bunny'); S.on = S.on.filter(k => k !== 'moon' && k !== 'bunny'); } save(); } } const p = plug(); if (TRIAL || !p) return [];
  try { const { products = [] } = await p.getProducts({ productIdentifiers: Object.keys(ITEM), productType: 'inapp' }); for (const x of products) if (ITEM[x.identifier] && x.priceString) tag[x.identifier] = x.priceString; } catch (e) { console.warn('pay products', e); } return (await restore()) || [];
}
