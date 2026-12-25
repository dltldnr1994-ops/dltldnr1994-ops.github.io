/* 상점: 돈 내고 사는 것, 별사탕으로 사는 것, 광고 보고 받는 것 */
import { REWARD, TIME, won } from './data.js';
import { S, save, left, used, most, pay as spend } from './save.js';
import { income, passOn } from './idle.js';
import { skip } from './shop.js';
import { TRIAL, SELLER, ITEM, WEB, noAds, cost, has, buy, restore } from './pay.js';
import { snd, buzz } from './audio.js';
import { $, img, I, X, sheet, bar, sugar, toast, ad, clock } from './ui.js';

/* 상품마다 그림과 짧은 설명 두세 줄 */
const TEXT = {
  first_pack: ['s_first', '별사탕 400개', '매출 두 배 8시간', '한 번만 판매'], double_income: ['s_twice', '언제나 매출 2배', '이사해도 그대로'], no_ads: ['s_noads', '광고 없이 보상 받기', '뜨는 광고도 없음'],
  pass_30: ['s_pass', '매일 별사탕 50개', '반죽 통 5개까지', '꺼 두어도 6시간 더'], moon_set: ['t_moon', '천막, 달 등, 토끼 귀', '모든 매출 +7%'] };
const CANDY = [['candy_100', 's_candy1'], ['candy_550', 's_candy2'], ['candy_1200', 's_candy3'], ['candy_3000', 's_candy4']];

/* deco: 세트를 산 뒤 노점을 다시 꾸미는 함수 */
export function store(done, at = '', deco) {
  if (S.tip.store !== 1 && S.earned > 5e6) { S.tip.store = 1; save(); }
  const card = id => { const [pic, ...t] = TEXT[id], own = has(id), on = id === 'pass_30' && passOn(S); return `<li class="card pay ${own ? 'done' : ''} ${id === 'first_pack' ? 'hero' : ''}">${img(pic, 72)}<div><b>${ITEM[id].n}</b>${t.map(x => `<span>${x}</span>`).join('')}${on ? `<span class="on">${clock((S.pass - Date.now()) / 1000)} 남음</span>` : ''}</div>${own ? '<span class="max">쓰는 중</span>' : `<button class="btn sm real" data-a="buy:${id}">${on ? '<small>이어 사기</small>' : ''}<span>${cost(id)}</span></button>`}</li>`; };
  const view = () => {
    const y = $('.list', s.b)?.scrollTop || 0, free = left('candy', 5), list = ['first_pack', 'double_income', 'no_ads', 'pass_30', 'moon_set'].filter(k => k !== 'first_pack' || !has(k)); list.sort((a, b) => has(a) - has(b));
    const gift = WEB ? `<li class="card">${img('candy', 60)}<div><b>별사탕 ${REWARD.ad}개</b><span>오늘 ${free}번 남음</span></div><button class="btn sm gold" data-a="free" ${free ? '' : 'disabled'}><span>받기</span></button></li>` : `<li class="tiles"><button class="tile" data-a="free" ${free ? '' : 'disabled'}><b>${REWARD.ad}개</b>${img('candy', 60)}<small>오늘 ${free}번 남음</small><span class="btn sm gold">${noAds() ? '' : I.ad}<span>받기</span></span></button>${CANDY.map(([id, pic]) => `<button class="tile" data-a="buy:${id}"><b>${ITEM[id].candy.toLocaleString('ko-KR')}개</b>${img(pic, 76)}<span class="btn sm real">${cost(id)}</span></button>`).join('')}</li>`;
    s.html(bar('상점', sugar()) + `<ul class="list">${WEB ? '' : (TRIAL ? '<li class="trial">시험판입니다. 눌러도 돈이 나가지 않고, 산 것처럼 써 볼 수 있습니다.</li>' : '') + list.map(card).join('')}<li class="sep" id="sg">별사탕</li>${gift}<li class="sep">별사탕으로 시간 건너뛰기</li>${TIME.skip.map(([h, c], i) => `<li class="card">${img('s_time', 60)}<div><b>${h}시간 건너뛰기</b><span>${won(income(S) * h * 3600)}을 바로 법니다</span></div><button class="btn sm sugar ${S.candy < c ? 'no' : ''}" data-a="skip:${i}">${img('candy', 20)}<span>${c}</span></button></li>`).join('')}${WEB ? '' : '<li class="legal"><button class="link" data-a="back">산 상품 되찾기</button><button class="link" data-a="info">환불과 판매자 안내</button></li>'}</ul>`); $('.list', s.b).scrollTop = y;
  };
  const got = id => { snd.fx('win'); buzz([20, 40, 30]); if (id === 'moon_set') deco?.(); view(); const x = ITEM[id]; toast(x.candy && !x.once ? `${x.n}를 받았습니다` : `${x.n} 상품을 받았습니다`); };
  const out = () => { s.close(); done?.(); }, s = sheet('', {
    x: out, buy: async (id, b) => { if (id === 'pass_30' && passOn(S) || has(id)) { if (has(id)) return; } b.disabled = true; const r = await buy(id); b.disabled = false; if (r === 'ok') got(id); else if (r === 'wait') toast('결제 승인을 기다리는 중입니다. 승인되면 자동으로 들어옵니다'); else if (r === 'none') toast('여기서는 살 수 없습니다. 구글 플레이에서 받은 앱에서 사 주세요'); else if (r === 'fail') toast('결제하지 못했습니다. 잠시 뒤에 다시 해 주세요'); },
    free: (_, b) => { if (!left('candy', 5)) return; ad(b, () => { used('candy'); S.candy += REWARD.ad; save(); snd.fx('sell'); toast(`별사탕 ${REWARD.ad}개를 받았습니다`); view(); }); },
    skip: i => { const [h, c] = TIME.skip[+i]; if (!spend(c)) { snd.fx('raw', { vol: .5 }); toast(`별사탕이 ${c - S.candy}개 모자랍니다`); return; } const v = skip(h); save(); snd.fx('sell'); buzz(20); toast(`${won(v)} 벌었습니다`); view(); },
    back: async (_, b) => { if (TRIAL) return toast('시험판에는 되찾을 상품이 없습니다'); b.disabled = true; const r = await restore(); b.disabled = false; if (r === null) toast('구글 플레이에 연결하지 못했습니다'); else { deco?.(); view(); toast(r.length ? `상품 ${r.length}개를 되찾았습니다` : '되찾을 상품이 없습니다'); } }, info
  }, { full: true, cls: 'shop', esc: out }); view(); if (at) $('#sg', s.b)?.scrollIntoView({ block: 'start' });
}
/* 사기 전에 볼 수 있어야 하는 안내 */
function info() {
  const l = Object.entries(SELLER).filter(([, v]) => v), s = sheet(`${X}<h2>안내</h2><div class="terms"><b>환불</b><p>산 뒤 7일 안에 쓰지 않은 상품은 구글 플레이 주문 내역에서 환불을 요청할 수 있습니다. 이미 쓴 별사탕과 지나간 시간은 환불되지 않습니다.</p><b>미성년자 결제</b><p>보호자의 동의 없이 결제했다면 본인이나 보호자가 취소할 수 있습니다.</p><b>별사탕</b><p>게임 안에서만 쓰며 현금으로 바꿀 수 없습니다. 이 폰에만 저장되어 앱을 지우면 사라집니다. 무작위로 뽑는 상품은 팔지 않습니다.</p><b>판매자</b><p>${l.length ? l.map(([k, v]) => `${k} ${v}`).join('<br>') : '시험판이라 아직 판매하지 않습니다.'}</p></div><button class="btn wide" data-a="x">닫기</button>`, { x: () => s.close() }, { cls: 'set', esc: () => s.close() });
}
/* 별사탕이 모자랄 때 */
export function poor(n, go) { const s = sheet(`${X}<div class="pic">${img('candy', 104)}</div><h2>별사탕이 모자랍니다</h2><p>${(n - S.candy).toLocaleString('ko-KR')}개가 더 필요합니다. 할 일과 출석, 이사로 받을 수 있습니다.</p><button class="btn wide" data-a="go">상점에서 받기</button>`, { x: () => s.close(), go: () => { s.close(); go(); } }, { cls: 'person', esc: () => s.close() }); }
