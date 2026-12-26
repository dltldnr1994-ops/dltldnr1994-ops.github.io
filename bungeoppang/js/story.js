/* 할아버지의 수첩: 동네를 옮기며 이어지는 이야기. 장면을 고치거나 늘리려면 TALES만 손보면 된다 */
import { WHO } from './data.js';
import { S, save } from './save.js';
import { snd } from './audio.js';
import { $, img, X, sheet } from './ui.js';
import { big } from './air.js';

/* g: 동네, gear: 갖춘 설비 수. 둘 다 채우면 차례로 열린다. 줄: [말하는 이, 말]. 말하는 이가 없으면 해설, pick이면 [고르는 말, 돌아오는 말] 둘 */
export const TALES = [
  { n: '할아버지의 수레', g: 0, gear: 0, l: [['', '눈 오는 밤, 골목 끝에 낡은 수레 하나가 섰습니다.'], ['boss', '할아버지가 남기신 건 이 수레랑 주전자, 그리고 수첩 하나예요.'], ['boss', '수첩에는 사진이 다섯 장 있어요. 첫 장이 바로 이 골목입니다. 왜 여기였을까요?']] },
  { n: '주전자의 흠집', g: 0, gear: 2, l: [['rabbit', '그 주전자, 손잡이에 흠집이 있지요?'], ['boss', '어떻게 아셨어요?'], ['rabbit', '내가 떨어뜨렸거든. 사십 년 전에.'], { pick: [['할아버지를 아세요?', '알다마다. 둘이서 이 자리에서 구웠는걸.'], ['그럼 물어내셔야죠!', '하하, 그 양반하고 똑같은 소리를 하네. 둘이서 이 자리에서 구웠어.']], w: 'rabbit' }, ['rabbit', '그런데 어느 겨울에 말도 없이 떠났어. 수첩 하나만 들고.']] },
  { n: '사진 뒤의 글씨', g: 0, gear: 5, l: [['boss', '사진 뒤에 글씨가 있어요. "반죽은 됐다. 다음은 역 앞."'], ['cat', '암호 같아요. 시험에 나오면 틀리겠다.'], ['bear', '역이면 별빛역이죠. 제 배달 구역이에요.'], ['rabbit', '가 봐요. 그 양반이 뭘 찾아다녔는지 나도 궁금하니까.']] },
  { n: '막차가 끊긴 뒤', g: 1, gear: 0, l: [['', '둘째 사진 속의 역은 지금도 그대로입니다.'], ['owl', '예전에 밤마다 여기 서던 북극곰이 있었습니다.'], ['boss', '저희 할아버지예요!'], ['owl', '막차가 끊기면 남은 붕어빵을 대합실에 두고 갔습니다. 돈은 받지 않고요.']] },
  { n: '날마다 다른 맛', g: 1, gear: 4, l: [['dog', '신입 때 그 붕어빵으로 버텼습니다. 그런데 매번 맛이 조금씩 달랐어요.'], ['boss', '달랐다고요?'], ['raccoon', '그건 시험이에요. 답이 나올 때까지 하나씩 고쳐 보는 거죠.'], ['boss', '사진 뒤에 또 있어요. "불은 됐다. 다음은 벚꽃."']] },
  { n: '꼬리가 바삭한 밤', g: 2, gear: 0, l: [['fox', '꼬리가 바삭한 밤, 하나 더 굽는 밤. 이 노래 아세요?'], ['boss', '할아버지가 흥얼거리던 노래예요!'], ['fox', '학교 앞 오래된 가게 벽에 적혀 있었어요. 옆에는 토끼 그림이 있었고요.']] },
  { n: '하나가 모자라', g: 2, gear: 4, l: [['', '토끼 할머니가 벚꽃을 맞으며 찾아왔습니다.'], { pick: [['그 노래, 할머니가 지으셨죠?', '들켰네. 반죽 저을 때 부르던 노래야.'], ['할아버지 보고 싶으세요?', '보고 싶기는. 따질 게 많아서 그렇지.']], w: 'rabbit' }, ['rabbit', '떠나기 전날 내가 그랬어. 우리 붕어빵은 뭔가 하나가 모자라다고.'], ['boss', '그걸 찾으러 가신 거군요. "노래는 됐다. 다음은 야시장."']] },
  { n: '고개를 젓는 스승', g: 3, gear: 0, l: [['pig', '그 북극곰 선생 말입니까? 제게 요리를 가르친 분입니다.'], ['boss', '할아버지가요?'], ['pig', '붕어빵 하나에 하룻밤을 쓰셨지요. 다 굽고는 늘 고개를 저으셨습니다.']] },
  { n: '남겨 둔 반쪽', g: 3, gear: 4, l: [['pig', '팥도 불도 완벽했습니다. 그런데 꼭 둘로 쪼개서 반쪽을 남기셨습니다.'], ['hamster', '아깝게 왜 남겨요?'], ['boss', '누구 주려고 남기신 거 아닐까요?'], ['boss', '마지막 글씨예요. "맛은 됐다. 마지막은 강가."']] },
  { n: '비워 둔 자리', g: 4, gear: 0, l: [['tiger', '그 자리는 비워 둔다! 북극곰 어르신의 자리다!'], ['boss', '할아버지를 아세요?'], ['tiger', '첫눈이 오면 늘 여기 앉아 계셨다. 언젠가 손주가 올 거라며 편지를 맡기셨지.']] },
  { n: '할아버지의 편지', g: 4, gear: 4, l: [['', '모자란 게 뭔지 이제야 알았다. 같이 먹을 사람이더라.'], ['', '너무 늦게 알아서 돌아가기가 부끄러웠다. 주전자를 토끼에게 보여 주렴. 흠집을 보면 알 거다.'], ['boss', '할머니께 가져다드려야겠어요.']] },
  { n: '반쪽의 주인', g: 4, gear: 7, c: 50, l: [['rabbit', '바보 같은 양반. 그 한마디를 하려고 다섯 동네를 돌았어.'], { pick: [['할머니 몫의 반쪽이에요', '사십 년 만에 받네. 아직 따뜻해.'], ['저랑 같이 드실래요?', '그래, 이런 건 같이 먹어야지. 아직 따뜻하네.']], w: 'rabbit' }, ['rabbit', '이제야 맛이 다 찼구나.'], ['', '수첩의 마지막 장은 비어 있습니다.'], ['boss', '여기는 우리 이야기로 채울게요. 다 같이 사진부터 찍어요!']] },
  { n: '새 사진 첫 장', g: 5, gear: 0, l: [['', '다시 그 골목입니다. 이번에는 손님들이 먼저 와서 기다립니다.'], ['rabbit', '늦었네, 사장님. 반죽은 내가 저어 놨어.'], ['boss', '오늘부터 여기가 2호점 첫 장이에요!']] }];
const LAST = TALES.findIndex(t => t.c), GIFT = 10, name = w => w === 'boss' ? '북극곰 사장님' : WHO[w].n;
export const giftOf = i => TALES[i].c || GIFT;
export const opened = i => { const t = TALES[i]; return !!t && (S.g > t.g || S.g === t.g && S.gear >= t.gear); };
/* 아직 안 본 다음 장면이 열렸는지. arrive: 처음 켰을 때와 이사한 직후에 저절로 나오는 장면인지 */
export const ready = () => opened(S.tale), arrive = () => ready() && TALES[S.tale].gear === 0 && TALES[S.tale].g === S.g;

/* 장면 하나를 보여준다. 화면 어디든 누르면 다음 줄 */
export function tell(i, done = () => {}) {
  const t = TALES[i], q = [...t.l], fresh = i === S.tale; let end = false;
  const s = sheet('', { next: () => step(), skip: () => fin(), say: v => { const p = cur.pick[+v]; q.unshift([cur.w, p[1]]); step(); } }, { cls: 'story', esc: () => fin() }); let cur;
  const fin = () => { if (end) return; end = true; s.close(); if (fresh && S.tale === i) { S.tale++; S.candy += giftOf(i); save(); snd.fx('star'); } if (i === LAST) finale(() => done(fresh)); else done(fresh); };
  const step = () => {
    cur = q.shift(); if (!cur) return fin(); const w = cur.pick ? 'boss' : cur[0], head = `<header><small>${t.n}</small><button class="skip" data-a="skip">건너뛰기</button></header>`;
    s.html(cur.pick ? `${head}<div class="line">${img('w_boss', 104)}<div class="picks">${cur.pick.map((p, k) => `<button data-a="say:${k}">${p[0]}</button>`).join('')}</div></div>` : `${head}<button class="line ${w ? '' : 'tellr'}" data-a="next">${w ? img('w_' + w, 104) : ''}<span>${w ? `<b>${name(w)}</b>` : ''}${cur[1]}</span><i aria-hidden="true"></i></button>`);
    if (w && !cur.pick) snd.talk(w === 'boss' ? .8 : WHO[w].pitch, 3, { vol: .4 }); else snd.fx('page', { vol: .5 }); $('.line', s.b).animate?.([{ transform: 'translateY(10px)', opacity: .3 }, { transform: 'none', opacity: 1 }], 160); $('.line,.picks button', s.b)?.focus?.({ preventScroll: true });
  };
  s.w.addEventListener('click', e => { if (e.target === s.w && !cur?.pick) step(); }); step();
}
/* 엔딩: 수첩 마지막 장에 붙는 단체 사진과 그동안의 기록 */
async function photo() {
  const W = 900, H = 1200, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; const pic = n => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `img/${n}.webp`; }), put = (i, x, y, s) => i && g.drawImage(i, x - s / 2, y - s, s, s);
  const [back, front, cart, boss, rabbit, fish] = [await Promise.all(['w_owl', 'w_tiger', 'w_pig', 'w_raccoon', 'w_fox', 'w_squirrel'].map(pic)), await Promise.all(['w_dog', 'w_bear', 'w_cat', 'w_penguin', 'w_hamster'].map(pic)), await pic('m_cart'), await pic('w_boss'), await pic('w_rabbit'), await pic('fish0')];
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.roundRect(48, 48, 804, 900, 12); g.clip(); const q = g.createLinearGradient(0, 48, 0, 948); q.addColorStop(0, '#1b2358'); q.addColorStop(.62, '#7a4a78'); q.addColorStop(1, '#f0a55c'); g.fillStyle = q; g.fillRect(48, 48, 804, 900);
  const h = n => { const v = Math.sin(n * 91.7) * 4375.5; return v - Math.floor(v); };
  for (let i = 0; i < 46; i++) { const x = 48 + h(i + 1) * 804, y = 60 + h(i + 60) * 560, r = 6 + h(i + 120) * 17; g.fillStyle = ['#ffd98a55', '#ffb56b44', '#fff3c455'][i % 3]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#5a3324'; g.fillRect(48, 850, 804, 98);
  put(cart, 450, 720, 660); back.forEach((i, k) => put(i, 128 + k * 129, 690, 205)); front.forEach((i, k) => put(i, 140 + k * 155, 815, 220)); put(boss, 335, 945, 285); put(rabbit, 575, 945, 285); put(fish, 455, 925, 105); g.restore();
  g.textAlign = 'center'; g.fillStyle = '#43200f'; g.font = '74px "Yeon Sung"'; g.fillText('반쪽은 같이 먹을 사람에게', W / 2, 1050); g.fillStyle = '#7d5539'; g.font = '34px Jua'; g.fillText('붕어빵 굽는 밤, 가을 한강에서 다 같이', W / 2, 1118); return c.toDataURL('image/jpeg', .9);
}
async function finale(go) {
  let src = ''; try { src = await photo(); } catch (e) {} const n = v => Math.floor(v).toLocaleString('ko-KR'), row = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`; snd.fx('win'); snd.duck(2);
  const s = sheet(`${src ? `<button class="shot" data-a="pic" aria-label="사진 크게 보기"><img src="${src}" alt="북극곰 사장님과 토끼 할머니, 단골들이 수레 앞에서 찍은 사진"></button>` : ''}<h2>할아버지의 수첩, 끝</h2><dl class="gains">${row('다녀간 손님', n(S.guests) + '명')}${row('직접 구운 붕어빵', n(S.sold) + '개')}${row('들려준 단골 이야기', Object.values(S.told).reduce((a, v) => a + v, 0) + '편')}</dl><p>가게는 계속됩니다. 다음 동네에서 2호점을 열어 보세요.</p><button class="btn wide" data-a="ok">계속하기</button>`, { pic: () => big(src, '수첩 마지막 장의 단체 사진'), ok: () => { s.close(); go(); } }, { cls: 'person finale', esc: () => s.acts.ok() });
}
/* 수첩: 본 장면을 다시 보고, 다음 장면이 언제 열리는지 본다 */
export function album(after) {
  const T = ['주택가 골목', '별빛역 앞', '벚꽃 대학가', '여름 야시장', '가을 한강', '2호점'], row = (t, i) => { const old = i < S.tale, now = i === S.tale && ready(); return old || now ? `<button class="${now ? 'now' : ''}" data-a="see:${i}"><b>${t.n}</b><span>${T[t.g]}</span>${now ? `<em class="sg">${img('candy', 20)}${giftOf(i)}</em>` : '<em>다시 보기</em>'}</button>` : i === S.tale ? `<p><b>다음 이야기</b><span>${T[t.g]}${t.gear ? `에서 설비 ${t.gear}개를 갖추면` : '에 도착하면'} 열립니다</span></p>` : ''; };
  const s = sheet(`${X}<h2>할아버지의 수첩</h2><p>${Math.min(S.tale, TALES.length)} / ${TALES.length}장</p><div class="tales">${TALES.map(row).reverse().join('')}</div>`, { x: () => { s.close(); after(); }, see: i => { s.close(); tell(+i, f => f && ready() ? album(after) : after()); } }, { cls: 'person', esc: () => s.acts.x() });
}
