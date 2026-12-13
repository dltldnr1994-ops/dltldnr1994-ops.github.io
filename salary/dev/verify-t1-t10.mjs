/**
 * 2027 실수령액 시뮬레이터 — 명세서 Part 2 §6 검증 벡터 T1~T10 대조 스크립트
 *
 * 실행: node salary/dev/verify-t1-t10.mjs
 * 기준: 명세서 part1 §4·§5 로직 / part2 §6 기대값 (식대 월 20만원, 2027 고용보험 1.0% 반영, 지방소득세 포함)
 *
 * 값은 모두 원 단위. 표의 기대값과 계산 엔진의 내부값을 반올림해 비교한다.
 */
import { compare } from '../y2027_engine.js';

const BASE = { meal: 200_000 };

/** 기대값: [2026, 2027] */
const VECTORS = [
  {
    id: 'T1', title: '연봉 3,000만 / 부양가족 0 / 월세·연금 없음',
    input: { annualGross: 30_000_000, ...BASE },
    expect: {
      monthlyTaxable: [2_300_000, 2_300_000],
      nps: [109_250, 115_000],
      health: [82_680, 82_680],
      ltc: [10_860, 11_490],
      emp: [20_700, 23_000],
      insMonthly: [223_490, 232_170],
      gross: [27_600_000, 27_600_000],
      eid: [9_390_000, 9_390_000],
      taxBase: [15_399_000, 15_330_000],
      calculated: [1_049_850, 1_039_500],
      'credits.total': [707_417, 701_725],
      taxYear: [376_673, 371_545],
      netMonth: [2_245_121, 2_236_868],
    },
    plan: ['표준세액공제', '표준세액공제'],
    diffNet: -8_253,
  },
  {
    id: 'T2', title: '연봉 4,000만 / 부양가족 0 (기본 시나리오)',
    input: { annualGross: 40_000_000, ...BASE },
    expect: {
      monthlyTaxable: [3_133_333, 3_133_333],
      nps: [148_810, 156_650],
      health: [112_640, 112_640],
      ltc: [14_800, 15_650],
      emp: [28_200, 31_330],
      insMonthly: [304_450, 316_270],
      gross: [37_600_000, 37_600_000],
      eid: [10_890_000, 10_890_000],
      taxBase: [21_556_600, 21_414_760],
      calculated: [1_973_490, 1_952_210],
      'credits.total': [703_200, 703_200],
      'credits.earned': [703_200, 703_200],
      taxYear: [1_397_310, 1_373_910],
      netMonth: [2_912_441, 2_902_571],
    },
    plan: ['보험료공제', '보험료공제'],
    diffNet: -9_870,
    diffNetYear: -118_440,
  },
  {
    id: 'T3', title: '연봉 5,000만 / 부양가족 2 / 자녀 2',
    input: { annualGross: 50_000_000, dependents: 2, children: 2, ...BASE },
    expect: {
      insMonthly: [385_410, 400_380],
      gross: [47_600_000, 47_600_000],
      taxBase: [26_345_080, 26_165_440],
      calculated: [2_691_760, 2_664_810],
      'credits.total': [1_210_000, 1_210_000],
      taxYear: [1_629_930, 1_600_290],
      netMonth: [3_645_429, 3_632_929],
    },
    diffNet: -12_500,
  },
  {
    id: 'T4', title: '연봉 6,000만 / 월세 월 80만 / 연금계좌 600만',
    input: { annualGross: 60_000_000, monthlyRent: 800_000, pensionTotal: 6_000_000, ...BASE },
    expect: {
      insMonthly: [466_430, 484_540],
      gross: [57_600_000, 57_600_000],
      taxBase: [37_872_840, 37_655_520],
      calculated: [4_420_920, 4_388_320],
      'credits.total': [2_820_000, 2_820_000],
      'credits.rent': [1_440_000, 1_440_000],
      'credits.pension': [720_000, 720_000],
      taxYear: [1_761_010, 1_725_150],
      netMonth: [4_386_819, 4_371_698],
    },
    diffNet: -15_122,
  },
  {
    id: 'T5', title: '연봉 8,000만 / 기본',
    input: { annualGross: 80_000_000, ...BASE },
    expect: {
      nps: [307_130, 323_300],
      insMonthly: [628_340, 652_740],
      taxBase: [54_929_920, 54_637_120],
      calculated: [7_423_180, 7_352_900],
      'credits.total': [500_000, 500_000],
      taxYear: [7_615_490, 7_538_190],
      netMonth: [5_403_702, 5_385_744],
    },
    // 2026년 월 실수령 내부값은 5,403,702.5원(정확히 .5). 명세서 기대값은 파이썬 round()의
    // 은행가 반올림(짝수 선택) 결과이고, JS Math.round는 5,403,703을 낸다. 변화액(−17,958)은
    // 두 방식 모두 같다. 원 단위 반올림 경계 사례로 ±1원만 허용한다(명세서 §5.4 주의).
    tolerance: { netMonth: 1 },
    diffNet: -17_958,
  },
  {
    id: 'T6', title: '연봉 1억 / 기본',
    input: { annualGross: 100_000_000, ...BASE },
    expect: {
      nps: [313_020, 329_500],
      insMonthly: [717_030, 743_860],
      taxBase: [72_865_640, 72_543_680],
      calculated: [11_727_750, 11_650_480],
      'credits.total': [500_000, 500_000],
      taxYear: [12_350_520, 12_265_520],
      netMonth: [6_587_093, 6_567_347],
    },
    diffNet: -19_747,
  },
  {
    id: 'T7', title: '연봉 2,400만 / 기본 (표준세액공제가 유리한 구간)',
    input: { annualGross: 24_000_000, ...BASE },
    expect: {
      insMonthly: [174_910, 181_700],
      taxBase: [10_584_000, 10_530_000],
      calculated: [635_040, 631_800],
      'credits.total': [479_272, 477_490],
      taxYear: [171_338, 169_740],
      netMonth: [1_810_812, 1_804_155],
    },
    plan: ['표준세액공제', '표준세액공제'],
    diffNet: -6_657,
  },
  {
    id: 'T8', title: '연봉 5,000만 / 월세 월 100만 / 연금계좌 900만 (절세 최대)',
    input: { annualGross: 50_000_000, monthlyRent: 1_000_000, pensionTotal: 9_000_000, ...BASE },
    expect: {
      insMonthly: [385_410, 400_380],
      calculated: [3_141_760, 3_114_810],
      'credits.total': [3_710_000, 4_050_000],
      determined: [0, 0],
      taxYear: [0, 0],
      netMonth: [3_781_257, 3_766_287],
    },
    diffNet: -14_970,
  },
  {
    id: 'T9', title: '연봉 6,000만 / 청년 / IRP 900만 (2027년 역전 사례)',
    input: {
      annualGross: 60_000_000,
      youth: true,
      pensionTotal: 9_000_000,
      irpPart: 9_000_000,
      ...BASE,
    },
    expect: {
      insMonthly: [466_430, 484_540],
      'credits.pension': [1_080_000, 1_350_000],
      taxYear: [2_949_010, 2_616_150],
      netMonth: [4_287_819, 4_297_448],
    },
    diffNet: 9_628,
  },
  {
    id: 'T10', title: '연봉 1.5억 / 기본 (국민연금 상한)',
    input: { annualGross: 150_000_000, ...BASE },
    expect: {
      nps: [313_020, 329_500],
      insMonthly: [924_000, 956_140],
      taxBase: [119_310_000, 118_924_320],
      calculated: [26_318_500, 26_183_510],
      taxYear: [28_730_350, 28_581_860],
      netMonth: [9_181_804, 9_162_038],
    },
    diffNet: -19_766,
  },
];

const R = Math.round;
const get = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);

let checks = 0;
let fails = 0;
const failLines = [];
const notes = [];

for (const v of VECTORS) {
  const r = compare(v.input);
  const years = [r.y2026, r.y2027];
  const row = [];

  for (const [field, pair] of Object.entries(v.expect)) {
    years.forEach((y, idx) => {
      const actual = R(get(y, field));
      const expected = pair[idx];
      const tol = v.tolerance?.[field] ?? 0;
      checks++;
      if (Math.abs(actual - expected) > tol) {   // 조건: |실제-기대| > 허용오차
        fails++;
        failLines.push(`${v.id} ${field} ${2026 + idx}: 기대 ${expected.toLocaleString()} / 실제 ${actual.toLocaleString()}`);
      }
    });
    row.push(field);
  }

  if (v.plan) {
    years.forEach((y, idx) => {
      checks++;
      if (y.plan !== v.plan[idx]) {
        fails++;
        failLines.push(`${v.id} plan ${2026 + idx}: 기대 ${v.plan[idx]} / 실제 ${y.plan}`);
      }
    });
  }

  checks++;
  const dNet = R(r.diff.net);
  if (dNet !== v.diffNet) {
    fails++;
    failLines.push(`${v.id} diff.net: 기대 ${v.diffNet.toLocaleString()} / 실제 ${dNet.toLocaleString()}`);
  }

  if (v.diffNetYear != null) {
    checks++;
    const dYear = R(r.diff.netYear);
    if (dYear !== v.diffNetYear) {
      fails++;
      failLines.push(`${v.id} diff.netYear: 기대 ${v.diffNetYear.toLocaleString()} / 실제 ${dYear.toLocaleString()}`);
    }
  }

  // 불변식: Δ월실수령 = 월실수령(2027) − 월실수령(2026)
  checks++;
  if (R(r.y2027.netMonth - r.y2026.netMonth) !== R(r.diff.net)) {
    fails++;
    failLines.push(`${v.id} 불변식 위반: diff.net ≠ netMonth 차`);
  }


  const mark = failLines.some((l) => l.startsWith(v.id)) ? 'FAIL' : 'PASS';
  console.log(
    `${mark}  ${v.id}  ${v.title}\n      2026 ${R(years[0].netMonth).toLocaleString()} → 2027 ${R(years[1].netMonth).toLocaleString()} (Δ ${dNet.toLocaleString()})`
  );
}

console.log(`\n검사 항목 ${checks}개 / 불일치 ${fails}개`);
if (notes.length) console.log(`\n[참고]\n- ${notes.join('\n- ')}`);
if (fails) {
  console.log(`\n[불일치]\n- ${failLines.join('\n- ')}`);
  process.exit(1);
}
console.log('\nT1~T10 전 항목 원 단위 일치 — 통과');
