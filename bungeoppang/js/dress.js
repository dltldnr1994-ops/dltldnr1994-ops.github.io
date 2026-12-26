/* 노점 꾸미기 창. 위에는 노점이 그대로 보이고, 고르면 바로 걸쳐 본다 */
import { TAB, DECO, THEME, WHO, dress as put } from './data.js';
import { S, save, deco, earned, wear } from './save.js';
import { DECOR, TENT } from './idle.js';
import { snd, buzz } from './audio.js';
import { $, img, I, sheet, sugar, toast, josa } from './ui.js';

/* H: 노점 장면, look(천막, 꾸미기): 장면에 입히기, o.poor: 별사탕이 모자랄 때, o.store: 상점 열기, done: 닫은 뒤 */
export function dress(H, look, done, o) {
  const can = l => l.some(([, d]) => d.c && d.c <= S.candy); let tab = can(Object.entries(THEME).filter(([k]) => !S.skins.includes(k))) ? 'tent' : Object.keys(TAB).find(t => t !== 'tent' && can(Object.entries(DECO).filter(([k, d]) => d.tab === t && !S.decos.includes(k)))) || 'tent', cur = ''; const ids = k => k === 'tent' ? Object.keys(THEME) : Object.keys(DECO).filter(x => DECO[x].tab === k), has = id => tab === 'tent' ? S.skins.includes(id) : S.decos.includes(id), on = id => tab === 'tent' ? S.skin === id : S.on.includes(id);
  const pic = id => tab === 'tent' ? (id === 'red' ? 'm_cart' : 't_' + id) : 'd_' + id, free = id => tab !== 'tent' && !has(id) && earned(id), of = id => (tab === 'tent' ? THEME : DECO)[id], set = id => !!of(id).set && !has(id), lock = id => tab !== 'tent' && !DECO[id].c && !has(id) && !earned(id) && !set(id);
  const note = id => { const d = of(id); return on(id) ? '쓰는 중' : has(id) ? '있음' : free(id) ? '받기' : set(id) ? '상점 세트' : d.fan ? `구독자 ${d.fan.toLocaleString('ko-KR')}` : d.love ? '단골 선물' : `<i class="sg">${img('candy', 18)}${d.c}</i>`; };
  const show = () => { const id = cur; look(tab === 'tent' && id ? id : S.skin, tab !== 'tent' && id && !S.on.includes(id) && !has(id) ? put(S.on, id) : S.on); };
  const foot = () => {
    if (!cur) return `<p class="hintline">${tab === 'tent' ? `천막을 가질 때마다 모든 매출이 ${TENT * 100}% 오릅니다.` : '고르면 노점에 바로 걸쳐 볼 수 있습니다.'}</p>`; const d = of(cur), w = d.love && WHO[d.love];
    const b = on(cur) ? tab === 'tent' ? '<span class="max">쓰는 중</span>' : '<button class="btn sm wood" data-a="use">빼기</button>' : has(cur) ? '<button class="btn sm" data-a="use">쓰기</button>' : free(cur) ? '<button class="btn sm gold" data-a="use">선물 받기</button>' : set(cur) ? '<button class="btn sm" data-a="shop">상점 가기</button>' : lock(cur) ? `<span class="max">${I.lock}</span>` : `<button class="btn sm sugar ${S.candy >= d.c ? '' : 'no'}" data-a="buy">${img('candy', 20)}<span>${d.c}</span></button>`;
    return `<div><b>${d.n}</b><span>${lock(cur) ? w ? `${w.n}의 이야기를 모두 들으면 받습니다` : `구독자가 ${d.fan.toLocaleString('ko-KR')}명이 되면 받습니다. 지금 ${S.fan.toLocaleString('ko-KR')}명` : set(cur) ? '달토끼 세트에 들어 있습니다' : tab === 'tent' ? cur === 'red' ? '처음부터 함께한 천막입니다' : `모든 매출 +${TENT * 100}%` : d.t}</span></div>${b}`;
  };
  const view = () => {
    const x = $('.shelf', s.b)?.scrollLeft || 0; s.html(`<header><h2>노점 꾸미기</h2>${sugar()}<button class="ic" data-a="x" aria-label="닫기">${I.x}</button></header><nav role="tablist">${Object.entries(TAB).map(([k, n]) => `<button role="tab" aria-selected="${k === tab}" data-a="tab:${k}" class="${k !== 'tent' && ids(k).some(i => !S.decos.includes(i) && earned(i)) ? 'dot' : ''}">${n}</button>`).join('')}</nav><div class="shelf">${ids(tab).map(id => `<button class="item ${on(id) ? 'on' : ''} ${lock(id) ? 'lock' : ''} ${free(id) ? 'free' : ''}" aria-pressed="${cur === id}" data-a="pick:${id}">${img(pic(id), 74)}<b>${(tab === 'tent' ? THEME : DECO)[id].n}</b><small>${note(id)}</small></button>`).join('')}</div><div class="foot">${foot()}</div><p class="sumline">모은 꾸미기 ${deco()} / ${Object.keys(DECO).length}개, 모든 매출 +${Math.round(deco() * DECOR * 100)}%</p>`); $('.shelf', s.b).scrollLeft = x;
  };
  const got = id => { wear(id); snd.fx('buy'); buzz(20); H.shine(tab); };
  const s = sheet('', {
    x: () => { s.close(); done(); }, tab: k => { tab = k; cur = ''; snd.fx('page'); H.focus(k); show(); view(); $('.shelf', s.b).scrollLeft = 0; $(`[data-a="tab:${k}"]`, s.b).focus({ preventScroll: true }); },
    pick: id => { const same = cur === id; cur = id; if (has(id) && !same) { if (tab === 'tent') S.skin = id; else if (!on(id)) S.on = put(S.on, id); save(); } snd.fx('tap'); show(); view(); $(`[data-a="pick:${id}"]`, s.b).focus({ preventScroll: true }); },
    use: () => { if (free(cur)) { got(cur); toast(`${josa(DECO[cur].n, '을', '를')} 받았습니다`); } else { S.on = put(S.on, cur); save(); snd.fx('tap'); } show(); view(); },
    shop: () => { s.close(); done(); o.store(); }, buy: () => { const d = of(cur); if (S.candy < d.c) { snd.fx('raw', { vol: .6 }); o.poor(d.c); return; } S.candy -= d.c; if (tab === 'tent') { S.skins.push(cur); S.skin = cur; save(); snd.fx('buy'); buzz(20); H.shine(tab); } else got(cur); show(); view(); }
  }, { cls: 'dress', esc: () => { s.close(); done(); } }); H.focus(tab); view(); return s;
}
