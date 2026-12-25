/* 단골 수첩, 할 일, 출석, 설정, 다시 왔을 때의 창 */
import { FILL, WHO, LOVE, TALE, TOWN, QUEST, ACH, REWARD, won } from './data.js';
import { S, save, quests, feat, daily, take, heart, talks, wipe, moved } from './save.js';
import { HEART } from './idle.js';
import { snd, buzz } from './audio.js';
import { WEB } from './pay.js';
import { $, img, I, X, sheet, bar, sugar, josa, toast, ad, adText, clock, tell } from './ui.js';

const candy = (n, w = 22) => `<em class="sg">${img('candy', w)}${n.toLocaleString('ko-KR')}</em>`;

/* ---------- 단골 수첩 ---------- */
const hearts = id => `<span class="hearts" role="img" aria-label="이야기 ${heart(id)}개">${[0, 1, 2].map(i => `<i class="${heart(id) > i ? 'on' : ''}">${I.heart}</i>`).join('')}</span>`;
const when = k => { const [g, n] = WHO[k].at; return g > S.g ? `${TOWN[g].n}에서 만납니다` : `메뉴 ${n}가지부터 옵니다`; };
export function book(done) {
  const all = Object.keys(WHO).sort((a, b) => WHO[a].at[0] * 10 + WHO[a].at[1] - WHO[b].at[0] * 10 - WHO[b].at[1]);
  const view = () => { const y = $('.list', s.b)?.scrollTop || 0, t = talks(); s.html(bar('단골 수첩', `<span class="purse plain">${S.met.length} / ${all.length}명</span>`) + `<div class="list grid">${all.map(k => S.met.includes(k) ? `<button class="photo ${t.includes(k) ? 'new' : ''}" data-a="who:${k}"><span class="ph">${img('w_' + k, 88)}</span><b>${WHO[k].n}</b>${t.includes(k) ? '<em>할 말이 있대요</em>' : hearts(k)}</button>` : `<div class="photo off"><span class="ph">${img('w_' + k, 88)}</span><b>아직 모르는 손님</b><small>${when(k)}</small></div>`).join('')}</div>`); $('.list', s.b).scrollTop = y; };
  const out = () => { s.close(); done?.(); }, s = sheet('', { x: out, who: k => person(k, view) }, { full: true, cls: 'book', esc: out }); view();
}
function person(k, done) {
  const w = WHO[k]; snd.talk(w.pitch, 4);
  const view = () => { const l = S.love[k] || 0, h = heart(k), nx = LOVE[h], ok = nx && l >= nx; s.html(`${X}<div class="pic">${img('w_' + k, 132)}</div><h2>${w.n}</h2>${hearts(k)}<p class="like">${img('fish' + w.like, 30)} ${josa(FILL[w.like].n, '을', '를')} 제일 좋아합니다</p>${ok ? `<button class="btn gold wide" data-a="hear"><span>이야기 듣기</span>${candy(TALE[h])}</button>` : nx ? `<div class="gauge"><i style="width:${Math.min(100, l / nx * 100)}%"></i></div><small>${(nx - l).toLocaleString('ko-KR')}번 더 오면 이야기를 들려줍니다</small>` : '<small>이야기를 모두 들었습니다</small>'}<ol class="tale">${w.s.map((t, i) => i < h ? `<li>${t}</li>` : `<li class="off">${I.lock} ${i === h && ok ? '들려줄 이야기가 있습니다' : '더 친해지면 들려줍니다'}</li>`).join('')}</ol>`); };
  const out = () => { s.close(); done?.(); }, s = sheet('', { x: out, hear: () => { const h = heart(k); if (!((S.love[k] || 0) >= LOVE[h])) return; S.told[k] = h + 1; S.candy += TALE[h]; save(); tale(k, h, view); } }, { cls: 'person', esc: out }); view();
}
/* 새로 들은 이야기 */
function tale(k, i, done) { const w = WHO[k]; snd.fx('page'); setTimeout(() => snd.talk(w.pitch, 5), 260); const s = sheet(`<small class="cap">단골 수첩에 새 이야기</small><div class="pic">${img('w_' + k, 132)}</div><h2>${w.n}</h2>${hearts(k)}<p class="say">${w.s[i]}</p><p class="gain">${candy(TALE[i], 26)}<span>모든 매출 +${HEART * 100}%</span></p><button class="btn wide" data-a="ok">간직하기</button>`, { ok: () => { s.close(); snd.fx('star'); done(); } }, { cls: 'person tale1', esc: () => s.acts.ok() }); }

/* ---------- 할 일과 업적 ---------- */
export function quest(done) {
  const ready = () => quests().filter(q => q.n >= q.v && !q.got).length * REWARD.quest + (!S.qall && quests().every(q => q.n >= q.v) ? REWARD.all : 0) + ACH.reduce((a, x) => a + (feat(x).ok ? feat(x).c : 0), 0);
  const li = (ok, got, n, v, t, c) => `<li class="card ${got ? 'done' : ''} ${ok && !got ? 'hot' : ''}"><i class="chk ${ok || got ? 'on' : ''}"></i><div><b>${t}</b>${got ? '' : `<span class="gauge"><i style="width:${Math.min(100, n / v * 100)}%"></i></span><span>${Math.min(n, v).toLocaleString('ko-KR')} / ${v.toLocaleString('ko-KR')}</span>`}</div>${got ? '<span class="max">받음</span>' : candy(c)}</li>`;
  const view = () => { const l = quests(), n = ready(), y = $('.list', s.b)?.scrollTop || 0, d = l.filter(q => q.n >= q.v).length; s.html(bar('할 일', sugar()) + `<ul class="list todo"><li class="sep">오늘<small>밤 12시에 바뀝니다</small></li>${l.map(q => li(q.n >= q.v, q.got, q.n, q.v, QUEST.find(x => x.k === q.k).n(q.v), REWARD.quest)).join('')}${li(d > 2, S.qall, d, 3, '세 가지 모두 하기', REWARD.all)}<li class="sep">업적</li>${ACH.map(a => ({ a, f: feat(a) })).sort((p, q) => q.f.ok - p.f.ok || p.f.end - q.f.end).map(({ a, f }) => f.end ? `<li class="card done"><i class="chk on"></i><div><b>${a.n(a.v.at(-1))}</b></div><span class="max">모두 받음</span></li>` : li(f.ok, false, f.n, f.v, a.n(f.v), f.c)).join('')}</ul><footer><button class="btn wide ${n ? 'gold' : 'no'}" data-a="all">${n ? `<span>모두 받기</span>${candy(n)}` : '<span>아직 받을 것이 없습니다</span>'}</button></footer>`); $('.list', s.b).scrollTop = y; };
  const out = () => { s.close(); done?.(); }, s = sheet('', { x: out, all: () => { let n = 0; for (let v; (v = ready()); n += v) { for (const q of quests()) if (q.n >= q.v) q.got = true; if (quests().every(q => q.got)) S.qall = true; for (const a of ACH) if (feat(a).ok) S.ach[a.id] = feat(a).i + 1; } if (!n) { snd.fx('raw', { vol: .5 }); return; } S.candy += n; save(); snd.fx('win', { vol: .8 }); buzz(20); toast(`별사탕 ${n}개를 받았습니다`); view(); $('.list', s.b).scrollTop = 0; } }, { full: true, cls: 'clip', esc: out }); view();
}

/* ---------- 출석 ---------- */
export function attend(done) {
  const d = daily(); let v = 0; const view = () => s.html(`${X}<h2>출석 선물</h2><p>${v ? `별사탕 ${v}개를 받았습니다. 내일 또 오세요.` : d.can ? `${d.i + 1}일째 출석입니다.` : '오늘 선물은 받았습니다. 내일 또 오세요.'}</p><ol class="days">${REWARD.daily.map((k, i) => `<li class="${i < d.i || i === d.i && (v || !d.can) ? 'got' : i === d.i ? 'now' : ''}"><small>${i + 1}일</small>${img(i === 6 ? 'm_gift' : 'candy', i === 6 ? 44 : 34)}<b>${k}개</b></li>`).join('')}</ol>${v ? adText('한 번 더 받기', '', 'two') : d.can ? '<button class="btn wide" data-a="get">선물 받기</button>' : ''}`);
  const out = () => { s.close(); done?.(); }, s = sheet('', { x: out, get: () => { v = take(); save(); snd.fx('win'); view(); }, two: (_, b) => ad(b, () => { S.candy += v; save(); snd.fx('sell'); toast(`별사탕 ${v}개를 더 받았습니다`); out(); }) }, { cls: 'att', esc: out }); view();
}

/* ---------- 다시 왔을 때 ---------- */
/* a: 자리를 비운 사이 번 돈(이미 넣어 두었다). two: 두 배로 받았을 때 할 일 */
export function hello(a, two, done) {
  const get = k => { s.close(); if (k) two(); snd.fx('sell'); done(); }, s = sheet(`<div class="pic">${img('w_helper', 128)}</div><h2>${clock(a.sec)} 동안 번 돈</h2><p>${a.full ? '오래 비우셔서 여기까지만 벌었습니다. 부엉이 경비를 키우면 더 오래 법니다.' : '꺼 두신 사이에도 가게가 돌아갔습니다.'}</p><strong class="sum">${won(a.v)}</strong>${adText('두 배 받기')}<button class="btn wood wide" data-a="ok">그냥 받기</button>`, { ok: () => get(false), ad: (_, b) => ad(b, () => get(true)) }, { cls: 'person', esc: () => get(false) });
}
/* 예전 판에서 이어 하는 사람에게 한 번 */
export function renew(done) {
  const out = () => { s.close(); snd.fx('win'); done(); }, s = sheet(`<div class="pic">${img('m_crew', 128)}</div><h2>가게가 새로워졌습니다</h2><p>이제 손을 대지 않아도, 꺼 두어도 돈이 쌓입니다. 단골과 꾸미기는 그대로 가져왔고, 키워 둔 설비와 속재료는 별사탕으로 바꿨습니다.</p><strong class="sum">${candy(moved, 34)}</strong><button class="btn wide" data-a="ok">받고 시작하기</button>`, { ok: out }, { cls: 'person', esc: out });
}

/* ---------- 개인정보 안내 ---------- */
/* 스토어에 거는 주소와 같은 글을 쓴다. 고칠 때는 privacy.html만 고친다 */
async function law(_, b) {
  let t = ''; if (b) b.disabled = true; try { const d = new DOMParser().parseFromString(await (await fetch('privacy.html')).text(), 'text/html').querySelector('main'); d.querySelectorAll('h1').forEach(e => e.remove()); t = d.innerHTML; } catch (e) { console.warn('privacy', e); } if (b) b.disabled = false; if (!t) return toast('안내를 불러오지 못했습니다');
  const s = sheet(`${X}<h2>개인정보 안내</h2><div class="terms">${t}</div><button class="btn wide" data-a="x">닫기</button>`, { x: () => s.close() }, { cls: 'set', esc: () => s.close() });
}

/* ---------- 설정 ---------- */
/* quit: 굽는 중이면 여기서 마치는 함수 */
export function setting(done, quit) {
  let sure = false; const row = (k, n) => `<button class="row" role="switch" aria-checked="${!S.off[k]}" data-a="t:${k}"><span>${n}</span><i></i></button>`;
  const view = () => s.html(`${X}<h2>${quit ? '잠깐 쉬는 중' : '설정'}</h2>${row('m', '배경음악')}${row('f', '효과음')}${row('v', '진동')}${quit ? '<button class="btn wide" data-a="x">계속 굽기</button><button class="btn wood wide" data-a="quit">여기서 마치기</button><small>지금까지 번 돈은 받습니다.</small>' : sure ? '<p class="warn">돈, 별사탕, 단골 기록이 모두 지워지고 되돌릴 수 없습니다.' + (WEB ? '' : ' 돈을 내고 산 상품은 남지만 별사탕은 남지 않습니다.') + '</p><div class="two"><button class="btn wood" data-a="no">그대로 두기</button><button class="btn" data-a="wipe">모두 지우기</button></div>' : (WEB ? '<button class="btn wide" data-a="tell">친구에게 게임 보내기</button>' : '') + '<div class="legal"><button class="link" data-a="law">개인정보 안내</button><button class="link" data-a="ask">처음부터 다시 하기</button></div><small>글꼴 Jua, Yeon Sung, Gowun Dodum (OFL)<br>3D three.js (MIT)</small>'}`);
  const out = () => { s.close(); done?.(); }, s = sheet('', { x: out, t: k => { S.off[k] = !S.off[k]; save(); snd.apply(); if (k === 'v') buzz(30); snd.fx('tap'); view(); $(`[data-a="t:${k}"]`, s.b).focus({ preventScroll: true }); }, quit: () => { s.close(); quit(); }, tell, law, ask: () => { sure = true; view(); }, no: () => { sure = false; view(); }, wipe: () => { wipe(); s.close(); done?.(true); } }, { cls: 'set', esc: out }); view();
}
