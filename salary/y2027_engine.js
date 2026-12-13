/**
 * 2027 실수령액·연말정산 변화 시뮬레이터 — 계산 엔진 v1.0
 *
 * 기준일: 2026-12-13 (대한민국)
 * 명세서: deliverables/2027-salary-yearend-simulator-spec.md §5
 *
 * 브라우저(지훈 님 측)에서 그대로 import 해서 사용할 수 있는 ES 모듈.
 * 문서 §6 테스트 벡터 T1~T10과 원 단위까지 일치함을 확인했다.
 *
 * 주의: 2027년 고용보험 1.0%·장기요양 0.9994%·월세 1,400만원·청년 IRP 15%는
 *       2026-12-13 기준 공포 전이다. 화면에 배지로 표시할 것(§5.5).
 */

// ── 연도별 파라미터 ─────────────────────────────────────────────
export const YEAR_PARAMS = {
  2026: {
    npsRate: 0.0475,      // 국민연금 본인 (국민연금법 부칙 §4, 1만분의 475)
    healthRate: 0.0719,   // 건강보험 전체 (시행령 §44)
    ltcRatio: 0.1314,     // 장기요양/건강보험 (0.9448 ÷ 7.19, 5자리 반올림)
    empRate: 0.009,       // 고용보험 본인 (시행령 §12, 1천분의 18의 절반)
    rentLimit: 10_000_000,
    youthIrpRate: null,
    baseDedIncome: 1_000_000,
  },
  2027: {
    npsRate: 0.0500,
    healthRate: 0.0719,
    ltcRatio: 0.1390,
    empRate: 0.0100,      // 시행령 개정안(공포 전). opt.empRate2027로 덮어쓸 수 있음
    rentLimit: 14_000_000, // 국회 의결(공포 전)
    youthIrpRate: 0.15,    // 국회 의결(공포 전)
    baseDedIncome: 3_000_000,
  },
};

export const NPS_MIN = 410_000;
export const NPS_MAX = 6_590_000;
export const HEALTH_MIN = 10_080;
export const HEALTH_MAX = 4_591_740;

export const TAX_BRACKETS = [
  { upTo: 14_000_000, rate: 0.06, prog: 0 },
  { upTo: 50_000_000, rate: 0.15, prog: 1_260_000 },
  { upTo: 88_000_000, rate: 0.24, prog: 5_760_000 },
  { upTo: 150_000_000, rate: 0.35, prog: 15_440_000 },
  { upTo: 300_000_000, rate: 0.38, prog: 19_940_000 },
  { upTo: 500_000_000, rate: 0.40, prog: 25_940_000 },
  { upTo: 1_000_000_000, rate: 0.42, prog: 35_940_000 },
  { upTo: Infinity, rate: 0.45, prog: 65_940_000 },
];

export const MEAL_NON_TAXABLE = 200_000;
export const PENSION_SAVING_CAP = 6_000_000;
export const PENSION_TOTAL_CAP = 9_000_000;
export const STANDARD_CREDIT = 130_000;
export const LOCAL_TAX_RATE = 0.10;

// ── 절사 유틸 ───────────────────────────────────────────────────
const EPS = 1e-9;
export const t10 = (x) => Math.floor(x / 10 + EPS) * 10;       // 10원 미만 절사
export const f1000 = (x) => Math.floor(x / 1000 + EPS) * 1000; // 1,000원 미만 절사
export const won = (x) => Math.round(x);                        // 화면 표시용

// ── 근로소득공제 (소득세법 §47) ─────────────────────────────────
export function earnedIncomeDeduction(gross) {
  let d;
  if (gross <= 5_000_000) d = gross * 0.70;
  else if (gross <= 15_000_000) d = 3_500_000 + (gross - 5_000_000) * 0.40;
  else if (gross <= 45_000_000) d = 7_500_000 + (gross - 15_000_000) * 0.15;
  else if (gross <= 100_000_000) d = 12_000_000 + (gross - 45_000_000) * 0.05;
  else d = 14_750_000 + (gross - 100_000_000) * 0.02;
  return Math.min(d, 20_000_000);
}

// ── 산출세액 (소득세법 §55) ─────────────────────────────────────
export function progressiveTax(base) {
  const b = TAX_BRACKETS.find((x) => base <= x.upTo);
  return Math.max(0, t10(base * b.rate - b.prog));
}

// ── 근로소득세액공제 (소득세법 §59) ─────────────────────────────
export function earnedTaxCredit(calculated, gross) {
  const calc =
    calculated <= 1_300_000
      ? calculated * 0.55
      : 715_000 + (calculated - 1_300_000) * 0.30;

  let limit;
  if (gross <= 33_000_000) limit = 740_000;
  else if (gross <= 70_000_000)
    limit = Math.max(660_000, 740_000 - (gross - 33_000_000) * 0.008);
  else if (gross <= 120_000_000)
    limit = Math.max(500_000, 660_000 - (gross - 70_000_000) * 0.5);
  else limit = Math.max(200_000, 500_000 - (gross - 120_000_000) * 0.5);

  return Math.floor(Math.min(calc, limit));
}

// ── 자녀세액공제 (소득세법 §59의2) ──────────────────────────────
export function childCredit(n) {
  if (n <= 0) return 0;
  if (n === 1) return 250_000;
  if (n === 2) return 550_000;
  return 550_000 + (n - 2) * 400_000;
}

/**
 * 한 해 계산.
 * @param {object} i  입력
 *   { annualGross, meal=200000, dependents=0, monthlyRent=0,
 *     pensionTotal=0, irpPart=null, youth=false, children=0, homeless=true }
 * @param {2026|2027} year
 * @param {object} opt  { empRate2027 }  // 2027년 고용보험 요율 오버라이드(0.009 | 0.01)
 */
export function simulateYear(i, year, opt = {}) {
  const p = YEAR_PARAMS[year];
  const monthlyGross = i.annualGross / 12;
  const monthlyTaxable =
    monthlyGross - Math.min(i.meal ?? MEAL_NON_TAXABLE, MEAL_NON_TAXABLE);
  const gross = monthlyTaxable * 12; // 연간 총급여

  // 1) 국민연금
  const npsBase = Math.min(Math.max(f1000(monthlyTaxable), NPS_MIN), NPS_MAX);
  const nps = t10(npsBase * p.npsRate);

  // 2) 건강보험 (본인 50%)
  const health = Math.min(
    Math.max(t10(monthlyTaxable * p.healthRate * 0.5), HEALTH_MIN),
    HEALTH_MAX
  );

  // 3) 장기요양 (절사된 건강보험료 기준)
  const ltc = t10(health * p.ltcRatio);

  // 4) 고용보험
  const empRate = year === 2027 && opt.empRate2027 != null ? opt.empRate2027 : p.empRate;
  const emp = t10(monthlyTaxable * empRate);

  const insMonthly = nps + health + ltc + emp;

  // 5) 소득공제
  const eid = earnedIncomeDeduction(gross);
  const earnedIncome = gross - eid;
  const dedNps = nps * 12;
  const dedOtherIns = (health + ltc + emp) * 12;
  const dedPersonal = 1_500_000 * (1 + (i.dependents ?? 0));

  // 6) 연금계좌 세액공제
  const total = Math.min(i.pensionTotal ?? 0, PENSION_TOTAL_CAP);
  let savingsPart, irpPart;
  if (i.irpPart == null) {
    // 최적 배분 가정: 연금저축 600만 우선, 초과분 IRP
    savingsPart = Math.min(total, PENSION_SAVING_CAP);
    irpPart = Math.max(0, total - savingsPart);
  } else {
    savingsPart = Math.min(
      Math.max(0, (i.pensionTotal ?? 0) - i.irpPart),
      PENSION_SAVING_CAP
    );
    irpPart = Math.min(i.irpPart, PENSION_TOTAL_CAP - savingsPart);
  }
  const pensionRate = gross <= 55_000_000 ? 0.15 : 0.12;
  const irpRate =
    year === 2027 && i.youth && p.youthIrpRate ? p.youthIrpRate : pensionRate;
  const creditPension = Math.floor(savingsPart * pensionRate + irpPart * irpRate);

  // 7) 월세 세액공제
  let creditRent = 0;
  if ((i.monthlyRent ?? 0) > 0 && gross <= 80_000_000 && i.homeless !== false) {
    const base = Math.min(i.monthlyRent * 12, p.rentLimit);
    let rate;
    if (gross <= 55_000_000) rate = 0.17;
    else if (year === 2027 && i.youth) rate = 0.17;
    else rate = 0.15;
    creditRent = Math.floor(base * rate);
  }

  const creditChild = childCredit(i.children ?? 0);

  // 8) 표준세액공제 vs 보험료 특별소득공제 — 3개 후보 중 결정세액 최소
  const evaluate = (useSpecial, useStandard, rent) => {
    const totalDed = Math.min(
      dedNps + (useSpecial ? dedOtherIns : 0) + dedPersonal,
      earnedIncome
    );
    const taxBase = Math.max(0, Math.floor(earnedIncome - totalDed));
    const calculated = progressiveTax(taxBase);
    const cEarned = earnedTaxCredit(calculated, gross);
    const cStandard = useStandard ? STANDARD_CREDIT : 0;
    const credits = cEarned + creditPension + rent + creditChild + cStandard;
    const determined = Math.max(0, calculated - credits);
    const local = t10(determined * LOCAL_TAX_RATE);
    return {
      totalDed, taxBase, calculated, cEarned, cRent: rent, cStandard,
      credits, determined, local,
      plan: useSpecial ? '보험료공제' : useStandard ? '표준세액공제' : '월세만',
    };
  };

  const best = [
    evaluate(true, false, creditRent),
    evaluate(false, true, 0),
    evaluate(false, false, creditRent),
  ].reduce((a, b) => (b.determined < a.determined ? b : a));

  const taxYear = best.determined + best.local;
  const taxMonth = taxYear / 12;
  const netMonth = monthlyGross - insMonthly - taxMonth;

  return {
    year,
    monthlyGross, monthlyTaxable, gross,
    nps, health, ltc, emp,
    insMonthly, insYearly: insMonthly * 12,
    eid, earnedIncome,
    deduction: { nps: dedNps, otherIns: dedOtherIns, personal: dedPersonal, total: best.totalDed },
    taxBase: best.taxBase,
    calculated: best.calculated,
    credits: {
      earned: best.cEarned, pension: creditPension, rent: best.cRent,
      child: creditChild, standard: best.cStandard, total: best.credits,
    },
    plan: best.plan,
    determined: best.determined, local: best.local,
    taxYear, taxMonth,
    netMonth, netYear: netMonth * 12,
  };
}

/** 두 해 비교 + 변화 분해 */
export function compare(input, opt = {}) {
  const a = simulateYear(input, 2026);
  const b = simulateYear(input, 2027, opt);
  const diff = {
    nps: b.nps - a.nps,
    health: b.health - a.health,
    ltc: b.ltc - a.ltc,
    emp: b.emp - a.emp,
    ins: b.insMonthly - a.insMonthly,
    tax: b.taxMonth - a.taxMonth,
    net: b.netMonth - a.netMonth,
    netYear: (b.netMonth - a.netMonth) * 12,
  };
  return { y2026: a, y2027: b, diff };
}

/** "연간 절세 가능액" — §7.4.1 */
export function savingPotential(input, cmp = compare(input)) {
  const b = cmp.y2027;
  let capacity = b.determined; // 추가 공제로 줄일 수 있는 최대치

  const pensionRoom = Math.max(0, PENSION_TOTAL_CAP - Math.min(input.pensionTotal ?? 0, PENSION_TOTAL_CAP));
  const pensionRate = b.gross <= 55_000_000 ? 0.15 : 0.12;
  const pensionSave = Math.min(pensionRoom * pensionRate * 1.1, capacity);
  capacity -= pensionSave;

  const rentBase = (input.monthlyRent ?? 0) * 12;
  const rentGap = Math.max(0, Math.min(rentBase, 14_000_000) - Math.min(rentBase, 10_000_000));
  const rentRate = b.gross <= 55_000_000 || input.youth ? 0.17 : 0.15;
  const rentSave = Math.min(rentGap * rentRate * 1.1, capacity);
  capacity -= rentSave;

  let youthSave = 0;
  if (input.youth && b.gross > 55_000_000) {
    const totalP = Math.min(input.pensionTotal ?? 0, PENSION_TOTAL_CAP);
    const irp =
      input.irpPart == null
        ? Math.max(0, totalP - PENSION_SAVING_CAP)
        : Math.min(input.irpPart, PENSION_TOTAL_CAP);
    youthSave = Math.min(irp * 0.03 * 1.1, capacity);
  }

  return {
    total: Math.round(pensionSave + rentSave + youthSave),
    pension: Math.round(pensionSave),
    rent: Math.round(rentSave),
    youthIrp: Math.round(youthSave),
    taxCapacity: b.determined,
  };
}

export const PENDING_FLAGS_2027 = [
  { key: 'employmentInsurance', label: '고용보험 1.0%', status: '입법예고·공포 전' },
  { key: 'longTermCare', label: '장기요양 0.9994%', status: '시행령 개정 대기' },
  { key: 'rentCredit', label: '월세 공제 1,400만원', status: '국회 의결·공포 전' },
  { key: 'youthIrp', label: '청년 IRP 15%', status: '국회 의결·공포 전' },
];
