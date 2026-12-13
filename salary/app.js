/**
 * 2027 실수령액·연말정산 변화 시뮬레이터 — 화면 스크립트
 * 계산은 모두 y2027_engine.js(명세서 §5 참조 구현)에서 수행한다.
 */
import { compare, savingPotential, YEAR_PARAMS } from './y2027_engine.js';

/* ── 상태 ─────────────────────────────────────────── */
const DEFAULT = {
  salaryWon: 40_000_000, // 세전 연봉(원)
  meal: 200_000,         // 월 비과세 식대(원)
  dep: 0,                // 부양가족 수(본인 제외)
  child: 0,              // 자녀 수(세액공제 대상)
  rentYear: 0,           // 월세 연간 지출(원)
  pen: 0,                // 연금저축·IRP 연간 납입(원)
  irp: null,             // IRP 몫(원). null이면 연금저축 600만 우선 자동 배분
  youth: false,          // 청년 여부
  empOn: true,           // 2027 고용보험 1.0% 반영(D등급)
};
const S = { ...DEFAULT };

const MEAL_CAP = 200_000;
const PENSION_CAP = 9_000_000;
const MIN_WAGE_YEAR = 26_835_600; // 2027년 최저임금 월환산 2,236,300 × 12

/* ── 포맷 ─────────────────────────────────────────── */
// 표시용 반올림: 정확히 .5인 경우 짝수 쪽으로(은행가 반올림). 명세서 §6 검증표의 값과
// 화면 숫자가 같아지도록 맞췄다. 내부 계산값은 반올림하지 않고 그대로 쓴다.
const roundHE = (x) => {
  const f = Math.floor(x);
  const d = x - f;
  if (d > 0.5) return f + 1;
  if (d < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
};
const won = (x) => roundHE(x).toLocaleString('ko-KR').replace(/^-/, '−');
const man = (x) => Math.round(x / 10_000).toLocaleString('ko-KR');
const pct = (a, b) => (b === 0 ? 0 : (a / b) * 100);
const signed = (x) => (x > 0 ? '+' : x < 0 ? '−' : '');
const absFmt = (x) => won(Math.abs(x));
const cls = (x) => (x > 0 ? 'down' : x < 0 ? 'up' : 'zero');

const $ = (id) => document.getElementById(id);

/* ── 입력 → 계산 ──────────────────────────────────── */
function calc() {
  const input = {
    annualGross: Math.max(12_000_000, S.salaryWon),
    meal: Math.min(S.meal, MEAL_CAP),
    dependents: S.dep,
    children: S.child,
    monthlyRent: S.rentYear / 12,
    pensionTotal: Math.min(S.pen, 18_000_000),
    irpPart: S.irp,
    youth: S.youth,
    homeless: true,
  };
  const opt = S.empOn ? {} : { empRate2027: 0.009 };
  const r = compare(input, opt);
  return { input, opt, r, save: savingPotential({ ...input }, r) };
}

/* ── 렌더: 히어로 ─────────────────────────────────── */
function renderHero({ r }) {
  const a = r.y2026, b = r.y2027, d = r.diff;
  const netNow = roundHE(b.netMonth);
  const netPrev = roundHE(a.netMonth);
  const dm = roundHE(d.net);
  const rate = pct(d.net, a.netMonth);
  const dy = roundHE(d.netYear);

  $('net2027').textContent = won(netNow);
  $('net2026').textContent = won(netPrev) + '원';
  $('diffYear').textContent = (dm < 0 ? '−' : dm > 0 ? '+' : '') + absFmt(dm * 12) + '원';

  const word = dm < 0 ? '줄어요' : dm > 0 ? '늘어요' : '같아요';
  const arrow = dm < 0 ? '▼' : dm > 0 ? '▲' : '＝';
  $('heroDiff').innerHTML =
    `2026년 ${won(netPrev)}원보다 ` +
    `<b class="${cls(dm)}">월 ${absFmt(dm)}원</b>` +
    `<span class="${cls(dm)}"> (${arrow} ${Math.abs(rate).toFixed(2)}%)</span> ${word} · 연 ` +
    `<b class="${cls(dy)}">${absFmt(dy)}원</b>`;

  const badges = [`<span class="b">2027년 기준</span>`];
  badges.push(
    S.empOn
      ? `<span class="b b-d" title="고용보험 1.0%는 시행령 개정안(2026.9.22. 입법예고)으로 공포 전이에요.">고용보험 1.0% 가정</span>`
      : `<span class="b b-b" title="고용보험 0.9% 유지 시나리오로 계산했어요.">고용보험 0.9% 유지</span>`
  );
  if (b.nps >= 6_580_000) badges.push(`<span class="b" title="국민연금 기준소득월액 상한 659만원이 적용됐어요.">국민연금 상한</span>`);
  $('heroBadges').innerHTML = badges.join('');

  $('miniNet').textContent = won(netNow) + '원';
  const mi = $('miniDiff');
  mi.textContent = `${arrow} ${absFmt(dm)}`;
  mi.className = cls(dm);
}

/* ── 렌더: 워터폴 ─────────────────────────────────── */
function renderWaterfall({ r }) {
  const d = r.diff;
  const rows = [
    { k: '국민연금', v: d.nps },
    { k: '건강보험', v: d.health },
    { k: '장기요양', v: d.ltc },
    { k: '고용보험', v: d.emp },
    { k: '소득세·지방세', v: d.tax },
  ];
  const max = Math.max(1, ...rows.map((x) => Math.abs(x.v)));
  const html = rows
    .map((x) => {
      const isZero = Math.round(x.v) === 0;
      const w = isZero ? 100 : Math.max(4, (Math.abs(x.v) / max) * 100);
      const fillCls = isZero ? 'zero' : x.v > 0 ? 'plus' : 'minus';
      const val = isZero ? '0원' : signed(x.v) + absFmt(x.v) + '원';
      const extra = x.k === '건강보험' && isZero ? ' <span class="tag ok">동결</span>' : '';
      return `<div class="wf"><span class="k">${x.k}</span><span class="track"><i class="fill ${fillCls}" style="width:${isZero ? 100 : w}%"></i></span><span class="v ${cls(x.v)}">${val}${extra}</span></div>`;
    })
    .join('');
  const dm = roundHE(r.diff.net);
  $('waterfall').innerHTML =
    html +
    `<div class="wf total"><span class="k">월 실수령</span><span class="track"><i class="fill net" style="width:${Math.min(100, Math.max(6, (Math.abs(dm) / max) * 100))}%"></i></span><span class="v ${cls(dm)}">${signed(dm)}${absFmt(dm)}원</span></div>` +
    `<p class="note">막대는 <b>빠지는 돈</b>의 변화예요. 보험료가 늘어난 만큼(빨강) 실수령은 줄고, 세금이 줄어든 만큼(초록) 실수령이 늘어요.</p>`;
}

/* ── 표 공통 ──────────────────────────────────────── */
function row(label, v26, v27, opt = {}) {
  const d = v27 - v26;
  const dTxt = Math.round(d) === 0 ? '0' : signed(d) + absFmt(d);
  const dv = opt.hideDiff
    ? '<td class="d-col zero">—</td>'
    : `<td class="d-col ${cls(d)}">${dTxt}</td>`;
  const inline = opt.hideDiff || Math.round(d) === 0 ? '' : `<span class="delta-m ${cls(d)}">${dTxt}</span>`;
  const sum = opt.sum ? ' class="sum"' : '';
  return `<tr${sum}><th scope="row">${label}</th><td>${won(v26)}</td><td>${won(v27)}${inline}</td>${dv}</tr>`;
}

function renderAnnual({ r }) {
  const a = r.y2026, b = r.y2027;
  const netYear = (y) => y.netMonth * 12;
  $('annualTable').innerHTML = [
    row('연간 4대보험료(본인)', a.insYearly, b.insYearly),
    row('연간 소득세 + 지방소득세', a.taxYear, b.taxYear),
    row('연간 실수령액', netYear(a), netYear(b), { sum: true }),
    row('월평균 실수령액', a.netMonth, b.netMonth),
  ].join('');
}

function renderDetail({ r }) {
  const a = r.y2026, b = r.y2027;
  $('detailTable').innerHTML = [
    row('세전 월급', a.monthlyGross, b.monthlyGross),
    row('비과세 식대 (빠지는 금액)', -S.meal, -S.meal, { hideDiff: true }),
    row('과세 보수월액', a.monthlyTaxable, b.monthlyTaxable),
    row('국민연금', a.nps, b.nps),
    row('건강보험', a.health, b.health),
    row('장기요양보험', a.ltc, b.ltc),
    row('고용보험', a.emp, b.emp, { cls27: S.empOn ? 'down' : '' }),
    row('4대보험 계', a.insMonthly, b.insMonthly, { sum: true }),
    row('소득세 + 지방소득세 (월)', a.taxMonth, b.taxMonth),
    row('월 실수령액', a.netMonth, b.netMonth, { sum: true }),
  ].join('');
  $('planNote').textContent =
    `적용 조합 — 2026년: ${a.plan} / 2027년: ${b.plan}. 표준세액공제(13만원)와 보험료 특별소득공제 중 결정세액이 낮아지는 쪽을 자동으로 골랐어요.`;
}

function renderTax({ r }) {
  const a = r.y2026, b = r.y2027;
  $('taxTable').innerHTML = [
    row('총급여(비과세 제외)', a.gross, b.gross),
    row('근로소득공제', -a.eid, -b.eid),
    row('근로소득금액', a.earnedIncome, b.earnedIncome),
    row('연금보험료공제(국민연금)', a.deduction.nps, b.deduction.nps),
    row('특별소득공제(건강·장기요양·고용)', a.deduction.otherIns, b.deduction.otherIns),
    row('인적공제', a.deduction.personal, b.deduction.personal),
    row('소득공제 합계', a.deduction.total, b.deduction.total, { sum: true }),
    row('과세표준', a.taxBase, b.taxBase, { sum: true }),
    row('산출세액', a.calculated, b.calculated),
    row('근로소득세액공제', a.credits.earned, b.credits.earned),
    row('연금계좌 세액공제', a.credits.pension, b.credits.pension),
    row('월세 세액공제', a.credits.rent, b.credits.rent),
    row('자녀 세액공제', a.credits.child, b.credits.child),
    row('표준세액공제', a.credits.standard, b.credits.standard),
    row('세액공제 합계', a.credits.total, b.credits.total, { sum: true }),
    row('결정세액', a.determined, b.determined, { sum: true }),
    row('지방소득세', a.local, b.local),
    row('연간 세부담', a.taxYear, b.taxYear, { sum: true }),
  ].join('');
}

/* ── 렌더: 절세 카드 ──────────────────────────────── */
function renderSavings({ input, r, save }) {
  const b = r.y2027;
  const box = $('savingCards');
  const cards = [];

  const roomMan = Math.max(0, PENSION_CAP - Math.min(S.pen, PENSION_CAP));
  const realRate = b.gross <= 55_000_000 ? '16.5%' : '13.2%';

  if (b.determined <= 0) {
    cards.push(`<div class="saveCard"><h4>이미 세금이 0원이에요</h4><p>결정세액이 0이라 추가 공제로 더 돌려받을 세금은 없어요. 대신 연금계좌 납입은 노후 자산으로는 의미가 있어요.</p><p class="saveNote">세액공제는 산출세액을 넘는 부분이 환급되지 않고 사라져요.</p></div>`);
  } else {
    cards.push(`<div class="saveCard">
      <h4>연금계좌 ${man(PENSION_CAP)}만원까지 세액공제</h4>
      <p>총급여 5,500만원 이하면 15%, 넘으면 12%를 공제하고 지방소득세 10%가 함께 줄어 실제 환급 효과는 <b>${realRate}</b>예요.
      ${roomMan > 0 ? `지금 <b>${man(roomMan)}만원</b> 더 넣으면 약 <b class="amount">${won(save.pension)}원</b>을 돌려받는 계산이에요.` : `한도를 이미 채웠어요.`}</p>
      <a class="cta" data-cta="pension" href="#checklist">연금계좌 점검 체크리스트 →</a>
    </div>`);
  }

  if (S.rentYear > 0) {
    if (b.gross > 80_000_000) {
      cards.push(`<div class="saveCard"><h4>월세 세액공제 대상이 아니에요</h4><p>총급여 8,000만원을 넘으면 월세 세액공제를 받을 수 없어요. 이번 계산에는 월세 공제를 넣지 않았어요.</p></div>`);
    } else {
      const cap26 = Math.min(S.rentYear, YEAR_PARAMS[2026].rentLimit);
      const cap27 = Math.min(S.rentYear, YEAR_PARAMS[2027].rentLimit);
      const r26 = b.gross <= 55_000_000 ? 0.17 : 0.15;
      const r27 = S.youth ? 0.17 : r26;
      const c26 = Math.floor(cap26 * r26);
      const c27 = Math.floor(cap27 * r27);
      cards.push(`<div class="saveCard">
        <h4>2027년 월세 공제 한도 1,400만원</h4>
        <p>연 월세 ${man(S.rentYear)}만원이면 공제액이 <b>${won(c26)}원 → ${won(c27)}원</b>(${signed(c27 - c26)}${absFmt(c27 - c26)}원)으로 늘어요.
        ${S.youth ? '청년은 총급여와 상관없이 17%가 적용돼요.' : '청년이면 17%가 적용돼요.'}
        ${save.rent > 0 ? `남은 세금 여력 안에서 실제로 돌려받는 금액은 약 <b class="amount">${won(save.rent)}원</b>이에요.` : ''}</p>
        <a class="cta" data-cta="rent" href="#checklist">월세 공제 서류 준비 →</a>
      </div>`);
    }
  }

  if (S.youth && b.gross > 55_000_000) {
    const totalP = Math.min(S.pen, PENSION_CAP);
    const irp = S.irp !== null ? Math.min(S.irp, totalP) : Math.max(0, totalP - 6_000_000);
    cards.push(`<div class="saveCard">
      <h4>청년이면 IRP 납입분 15%</h4>
      <p>총급여 5,500만원을 넘어도 IRP에 넣은 돈은 15%가 공제돼요. 연 900만원을 IRP로 넣으면 2026년보다 <b>29만 7,000원</b>을 더 돌려받아요(지방세 포함).
      ${irp > 0 ? `지금 IRP 납입분 ${man(irp)}만원에 해당하는 우대액은 약 <b class="amount">${won(save.youthIrp)}원</b>이에요.` : '연금저축 600만원을 먼저 채우면 남은 금액을 IRP로 넣는 것이 유리해요.'}</p>
      <p class="saveNote">연금저축 600만원 부분은 종전 12%가 적용돼요.</p>
      <a class="cta" data-cta="irp" href="#checklist">IRP 납입 순서 확인 →</a>
    </div>`);
  }

  if (save.total > 0 && b.determined > 0) {
    cards.push(`<p class="saveNote" style="margin-top:10px">위 항목을 모두 채우면 올해 남은 세금 여력 <b>${won(save.taxCapacity)}원</b> 안에서 최대 <b>${won(save.total)}원</b>을 더 돌려받을 수 있어요. 한도가 겹치면 앞 항목부터 채워지도록 계산했어요.</p>`);
  }
  box.innerHTML = cards.join('');
}

/* ── 렌더: 항목별 변화 ────────────────────────────── */
function renderChanges({ r }) {
  const a = r.y2026, b = r.y2027;
  const legend = [
    ['A', '확정(법률)', '법률 조문·부칙으로 확정. 바뀌려면 법 개정 필요'],
    ['B', '확정(고시·시행령)', '고시·시행령이 이미 그 값. 개정 없이 그대로 적용'],
    ['C', '의결(시행령 대기)', '위원회 의결 완료, 시행령 개정·공포만 남음'],
    ['D', '정부안(입법예고)', '정부안·입법예고 단계. 공포 전'],
    ['E', '미고시', '아직 고시되지 않음. 직전 고시값으로 가정'],
  ];
  $('gradeLegend').innerHTML = legend
    .map(([g, t, d]) => `<span class="b b-${g.toLowerCase()}" title="${d}">${g} · ${t}</span>`)
    .join('');

  const empBadge = S.empOn ? 'd' : 'b';
  const empLabel = S.empOn ? 'D · 공포 전' : 'B · 현행 유지';

  const items = [
    {
      t: '국민연금 (본인)', g: 'a', gl: 'A · 확정',
      n26: '4.75%', n27: '5.00%', amt: [a.nps, b.nps],
      p: '국민연금법 부칙 §4 경과특례에 따라 2027년은 1만분의 500. 뉴스의 13%는 2033년 값이에요. 사업장가입자는 근로자·사용자 각 5.0%예요.',
    },
    {
      t: '건강보험 (본인)', g: 'b', gl: 'B · 확정',
      n26: '3.595%', n27: '3.595%', amt: [a.health, b.health],
      p: '요율 7.19% 동결(2026.9.8. 건정심). 현행 시행령의 1만분의 719가 그대로 적용돼 사실상 확정이에요. 근로자 50% 부담.',
    },
    {
      t: '장기요양 (건보료 대비)', g: 'c', gl: 'C · 시행령 대기',
      n26: '13.14%', n27: '13.90%', amt: [a.ltc, b.ltc],
      p: '소득 대비 0.9448% → 0.9994%(2026.10.30. 장기요양위원회 의결). 절사된 건강보험료에 비율을 곱해 계산해요.',
    },
    {
      t: '고용보험 (실업급여)', g: empBadge, gl: empLabel,
      n26: '0.90%', n27: S.empOn ? '1.00%' : '0.90%', amt: [a.emp, b.emp],
      p: S.empOn
        ? '시행령 개정안(2026.9.22. 입법예고, 공고 제2026-450호) 기준. 국무회의 의결·공포 전이라 스위치로 0.9%와 비교할 수 있어요.'
        : '현행 0.9% 유지 시나리오로 계산 중이에요. 인상안을 반영하려면 위 입력의 스위치를 켜세요.',
    },
    {
      t: '월세 세액공제 한도', g: 'd', gl: 'D · 공포 전',
      n26: '1,000만원', n27: '1,400만원', amt: [a.credits.rent, b.credits.rent],
      p: '2027.1.1. 이후 지급분부터. 2026년 귀속 연말정산(2027년 1~2월)에는 종전 1,000만원이 적용돼요.',
    },
    {
      t: '청년 월세 공제율', g: 'd', gl: 'D · 공포 전',
      n26: '—', n27: '17%', amt: null,
      p: '만 15~34세(군 복무 최대 6년 차감) 청년, 2029년 말까지. 총급여 5,500만원 초과여도 17%예요.',
    },
    {
      t: '청년 IRP 세액공제율', g: 'd', gl: 'D · 공포 전',
      n26: '12%', n27: '15%', amt: [a.credits.pension, b.credits.pension],
      p: 'IRP 등 퇴직연금계좌 납입분에 한해 소득과 무관하게 15%. 연금저축 600만원 부분은 12%가 유지되는 것으로 읽혀요.',
    },
    {
      t: '기본공제 대상자 소득요건', g: 'd', gl: 'D · 공포 전',
      n26: '100만 / 500만', n27: '300만 / 750만', amt: null,
      p: '2026.12.2. 국회 의결. 부양가족 입력값의 해석이 달라질 수 있어 부칙 확인이 필요해요.',
    },
    {
      t: '자녀세액공제 연령 기준', g: 'a', gl: 'A · 확정',
      n26: '9세 이상', n27: '10세 이상', amt: null,
      p: '2027년 귀속분부터 만 10세 이상. 1명 25만 / 2명 55만 / 3명 이상 55만 + 1명당 40만원은 그대로예요.',
    },
    {
      t: '국민연금 기준소득월액 상한', g: 'e', gl: 'E · 미고시',
      n26: '659만원', n27: '659만원(가정)', amt: null,
      p: '2027년 7월 이후 상·하한은 2027.3.31.까지 고시돼요. 상한이 오르면 고소득자의 2027년 보험료는 계산보다 더 올라요.',
    },
    {
      t: '비과세 식대', g: 'a', gl: 'A · 확정',
      n26: '월 20만원', n27: '월 20만원', amt: null,
      p: '소득세법 §12③러목·시행령 §17의2. 2027년에도 20만원이 유지돼요.',
    },
  ];

  $('changeList').innerHTML = items
    .map((it) => {
      const hasAmt = it.amt && (Math.round(it.amt[0]) !== 0 || Math.round(it.amt[1]) !== 0);
      const amt = hasAmt
        ? `<div class="chgNums"><s>${won(it.amt[0])}원</s><span>→</span><em>${won(it.amt[1])}원</em><span class="${cls(it.amt[1] - it.amt[0])}">(${signed(it.amt[1] - it.amt[0])}${absFmt(it.amt[1] - it.amt[0])}원/월)</span></div>`
        : '';
      return `<div class="chg"><div class="chgHead"><b>${it.t}</b><span class="b b-${it.g}" title="확정도 등급 안내">${it.gl}</span></div>
        <div class="chgNums"><s>${it.n26}</s><span>→</span><em>${it.n27}</em></div>${amt}<p>${it.p}</p></div>`;
    })
    .join('');
}

/* ── 전체 렌더 ────────────────────────────────────── */
let last = null;
function render() {
  const data = calc();
  last = data;
  renderHero(data);
  renderWaterfall(data);
  renderAnnual(data);
  renderDetail(data);
  renderTax(data);
  renderSavings(data);
  renderChanges(data);
  syncInputs(data);
  syncURL();
}

function syncInputs({ input }) {
  const g = input.annualGross;
  const warn = g < MIN_WAGE_YEAR;
  $('salaryHint').innerHTML = warn
    ? `<b class="down">2027년 최저임금 연환산(2,683만 5,600원)보다 낮아요.</b> 최저임금 미만 여부를 확인해 보세요.`
    : `2027년 최저임금 연환산은 2,683만 5,600원이에요.`;
  $('salaryWon').textContent =
    g >= 100_000_000
      ? `${(g / 100_000_000).toFixed(2).replace(/\.?0+$/, '')}억원`
      : `${man(g)}만원`;

  const gross = input.annualGross - Math.min(S.meal, MEAL_CAP) * 12;
  $('rentHint').textContent =
    S.rentYear > 0 && gross > 80_000_000
      ? '총급여 8,000만원 초과라 월세 세액공제 대상이 아니에요.'
      : `연 ${man(S.rentYear)}만원(월 ${man(S.rentYear / 12)}만원) · 무주택 세대주·총급여 8,000만원 이하일 때 공제돼요.`;
  const irpSet = S.irp !== null;
  $('irpHint').textContent = irpSet
    ? `IRP ${man(S.irp)}만원 · 연금저축 ${man(Math.max(0, S.pen - S.irp))}만원으로 나눠 계산해요.`
    : '비우면 연금저축 600만원을 먼저 채우고 넘는 금액을 IRP로 넣는 것으로 계산해요. 청년 우대(15%)는 IRP 몫에만 적용돼요.';
  $('penHint').textContent =
    S.pen > PENSION_CAP
      ? `900만원 초과분 ${man(S.pen - PENSION_CAP)}만원은 공제되지 않아요.`
      : `세액공제는 연 900만원까지(연금저축 600만 + IRP 합산)예요.`;
}

/* ── 입력 이벤트 ──────────────────────────────────── */
function clampNum(v, lo, hi) {
  const n = Number(String(v).replace(/[^\d]/g, ''));
  return Math.min(Math.max(Number.isFinite(n) ? n : 0, lo), hi);
}

function bind() {
  const salary = $('inpSalary'), rng = $('rngSalary');
  salary.addEventListener('input', () => {
    const v = clampNum(salary.value, 0, 100_000);
    S.salaryWon = v * 10_000;
    rng.value = Math.min(Math.max(v, 1200), 20000);
    markChips('sal', S.salaryWon / 10_000);
    render();
  });
  salary.addEventListener('blur', () => { salary.value = S.salaryWon / 10_000; });
  rng.addEventListener('input', () => {
    S.salaryWon = Number(rng.value) * 10_000;
    salary.value = rng.value;
    markChips('sal', Number(rng.value));
    render();
  });

  document.querySelectorAll('[data-sal]').forEach((b) =>
    b.addEventListener('click', () => {
      S.salaryWon = Number(b.dataset.sal) * 10_000;
      salary.value = b.dataset.sal;
      rng.value = Math.min(Math.max(Number(b.dataset.sal), 1200), 20000);
      markChips('sal', Number(b.dataset.sal));
      render();
    })
  );

  const meal = $('inpMeal');
  meal.addEventListener('input', () => {
    S.meal = clampNum(meal.value, 0, 20) * 10_000;
    markChips('meal', S.meal / 10_000);
    render();
  });
  document.querySelectorAll('[data-meal]').forEach((b) =>
    b.addEventListener('click', () => {
      S.meal = Number(b.dataset.meal) * 10_000;
      meal.value = b.dataset.meal;
      markChips('meal', Number(b.dataset.meal));
      render();
    })
  );

  document.querySelectorAll('[data-step]').forEach((b) =>
    b.addEventListener('click', () => {
      const [key, dir] = b.dataset.step.split(':');
      if (key === 'dep') S.dep = Math.min(Math.max(S.dep + Number(dir), 0), 6);
      if (key === 'child') S.child = Math.min(Math.max(S.child + Number(dir), 0), 5);
      $('depVal').textContent = S.dep;
      $('childVal').textContent = S.child;
      render();
    })
  );

  const rent = $('inpRent');
  rent.addEventListener('input', () => {
    S.rentYear = clampNum(rent.value, 0, 2400) * 10_000;
    markChips('rent', S.rentYear / 10_000);
    render();
  });
  document.querySelectorAll('[data-rent]').forEach((b) =>
    b.addEventListener('click', () => {
      S.rentYear = Number(b.dataset.rent) * 10_000;
      rent.value = b.dataset.rent;
      markChips('rent', Number(b.dataset.rent));
      if (!S.rentYear) $('adv').open = true;
      render();
    })
  );

  const pen = $('inpPen');
  pen.addEventListener('input', () => {
    S.pen = clampNum(pen.value, 0, 1800) * 10_000;
    markChips('pen', S.pen / 10_000);
  markChips('irp', S.irp === null ? 'auto' : S.irp / 10_000);
    render();
  });
  document.querySelectorAll('[data-pen]').forEach((b) =>
    b.addEventListener('click', () => {
      S.pen = Number(b.dataset.pen) * 10_000;
      pen.value = b.dataset.pen;
      markChips('pen', Number(b.dataset.pen));
      render();
    })
  );

  const irp = $('inpIrp');
  irp.addEventListener('input', () => {
    S.irp = irp.value === '' ? null : clampNum(irp.value, 0, 900) * 10_000;
    markChips('irp', S.irp === null ? 'auto' : S.irp / 10_000);
    render();
  });
  document.querySelectorAll('[data-irp]').forEach((b) =>
    b.addEventListener('click', () => {
      if (b.dataset.irp === 'auto') {
        S.irp = null;
        irp.value = '';
      } else {
        S.irp = Number(b.dataset.irp) * 10_000;
        irp.value = b.dataset.irp;
      }
      markChips('irp', S.irp === null ? 'auto' : S.irp / 10_000);
      render();
    })
  );

  $('chkYouth').addEventListener('change', (e) => { S.youth = e.target.checked; render(); });
  $('chkEmp').addEventListener('change', (e) => { S.empOn = e.target.checked; render(); });

  $('resetBtn').addEventListener('click', () => {
    Object.assign(S, DEFAULT);
    applyStateToInputs();
    render();
    toast('처음 값으로 되돌렸어요');
  });

  $('shareBtn').addEventListener('click', share);

  // 탭
  const tabs = [...document.querySelectorAll('[role=tab]')];
  const select = (tab, focus = true) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t, false));
    t.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        select(next);
      }
    });
  });

  // 테마
  const themeBtn = $('themeBtn');
  themeBtn.addEventListener('click', () => {
    const root = document.documentElement;
    const now = root.dataset.theme
      || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = now === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('salary-theme', next); } catch {}
  });

  // 모바일 요약바 → 결과로 이동, 히어로가 보이면 숨김
  $('miniBar').addEventListener('click', () => {
    document.querySelector('.hero').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      (entries) => $('miniBar').classList.toggle('hide', entries[0].isIntersecting),
      { rootMargin: '0px 0px -20% 0px' }
    ).observe(document.querySelector('.hero'));
  }
}

function markChips(kind, val) {
  document.querySelectorAll(`[data-${kind}]`).forEach((b) => {
    const raw = b.dataset[kind];
    const on = raw === 'auto' || val === 'auto' ? raw === val : Number(raw) === Number(val);
    b.setAttribute('aria-pressed', String(on));
  });
}

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.textContent = ''), 2600);
}

async function share() {
  const d = last;
  const dm = Math.round(d.r.diff.net);
  const line = `내 2027년 월 실수령액은 ${won(d.r.y2027.netMonth)}원. 올해보다 월 ${absFmt(dm)}원 ${dm < 0 ? '줄어든대요' : '늘어난대요'}. (연봉 ${man(S.salaryWon)}만원 기준)`;
  const url = location.href.split('#')[0];
  try {
    if (navigator.share) {
      await navigator.share({ title: '2027 실수령액 계산기', text: line, url });
      return;
    }
    await navigator.clipboard.writeText(`${line}\n${url}`);
    toast('공유 문구를 복사했어요');
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    toast('복사가 안 됐어요. 주소창의 링크를 복사해 주세요.');
  }
}

/* ── URL 상태 ─────────────────────────────────────── */
function syncURL() {
  const p = new URLSearchParams();
  p.set('salary', String(S.salaryWon));
  p.set('meal', String(S.meal));
  p.set('dep', String(S.dep));
  p.set('child', String(S.child));
  p.set('rent', String(S.rentYear));
  p.set('pen', String(S.pen));
  if (S.irp !== null) p.set('irp', String(S.irp));
  p.set('youth', S.youth ? '1' : '0');
  p.set('emp', S.empOn ? '1' : '0');
  history.replaceState(null, '', `${location.pathname}?${p.toString()}`);
}

function loadURL() {
  const p = new URLSearchParams(location.search);
  const num = (k, lo, hi, def) => {
    if (!p.has(k)) return def;
    const v = Number(p.get(k));
    return Number.isFinite(v) ? Math.min(Math.max(v, lo), hi) : def;
  };
  S.salaryWon = num('salary', 0, 1_000_000_000, DEFAULT.salaryWon);
  S.meal = num('meal', 0, MEAL_CAP, DEFAULT.meal);
  S.dep = num('dep', 0, 6, DEFAULT.dep);
  S.child = num('child', 0, 5, DEFAULT.child);
  S.rentYear = num('rent', 0, 24_000_000, DEFAULT.rentYear);
  S.pen = num('pen', 0, 18_000_000, DEFAULT.pen);
  S.irp = p.has('irp') ? num('irp', 0, 9_000_000, 0) : null;
  S.youth = p.get('youth') === '1';
  S.empOn = p.get('emp') !== '0';
  if (S.rentYear > 0 || S.pen > 0 || S.youth || S.irp !== null) $('adv').open = true;
}

function applyStateToInputs() {
  $('inpSalary').value = Math.round(S.salaryWon / 10_000);
  $('rngSalary').value = Math.min(Math.max(S.salaryWon / 10_000, 1200), 20000);
  $('inpMeal').value = S.meal / 10_000;
  $('depVal').textContent = S.dep;
  $('childVal').textContent = S.child;
  $('inpRent').value = S.rentYear / 10_000;
  $('inpPen').value = S.pen / 10_000;
  $('inpIrp').value = S.irp === null ? '' : Math.round(S.irp / 10_000);
  $('chkYouth').checked = S.youth;
  $('chkEmp').checked = S.empOn;
  markChips('sal', S.salaryWon / 10_000);
  markChips('meal', S.meal / 10_000);
  markChips('rent', S.rentYear / 10_000);
  markChips('pen', S.pen / 10_000);
  markChips('irp', S.irp === null ? 'auto' : S.irp / 10_000);
}

/* ── 시작 ─────────────────────────────────────────── */
try {
  const saved = localStorage.getItem('salary-theme');
  if (saved) document.documentElement.dataset.theme = saved;
} catch {}

loadURL();
applyStateToInputs();
bind();
render();
