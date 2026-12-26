/* 직접 굽기 규칙. 판 하나가 한 묶음이라 한 번 누르면 모두 뒤집거나 꺼낸다. 화면과 소리는 모르고, 일어난 일은 ev에 쌓아 알린다 */
import { EV } from './data.js';

export const DAY = 45, RUSH = 10, NEED = 8, FEVER = 4; // 시간, 마감 손님이 몰리는 때, 피버까지 필요한 완벽, 피버 길이
export const PAR = 33; // 보통 솜씨의 점수(test/sim.test.mjs가 확인한다)
/* 보통 솜씨로 한 판 구우면 가게가 이만큼(초) 버는 돈을 번다. 처음에는 적게, 구울수록 10분치까지 */
export const paySec = plays => Math.min(600, 90 + 45 * plays);
export const EASY = [.05, .3, .7, 1.35], AIM = [.2, .55, .9, 1.35]; // EASY: 처음 세 판, 그리고 별을 하나라도 딸 때까지. 별 셋과 왕관을 보통 솜씨에 견준 비율
export const HALF = .13, CORE = .045; // 완벽과 딱 좋음의 너비. 익은 정도 1이 한가운데
const RATE = [1, 1.12, .92, 1.06, .88, 1.18, .96, 1.26], T = { pour: .5, flip: .36, out: .4 }, RAW = .6; // 속마다 익는 빠르기가 다르다
export const BURN = 1.62;
const VAL = [0, .5, 1, 1.25]; // 1 덜 익음/탐, 2 완벽, 3 딱 좋음

export class Day {
  /* o: menu 속재료 번호들, cells 틀 칸 수, unit 한 판 값, event, tut 처음이면 true */
  constructor(o, R = Math.random) {
    Object.assign(this, { event: '', tut: false, easy: false, unit: 1, cells: 6 }, o); this.R = R; this.e = EV[this.event] || {}; this.aim = (this.tut || this.easy ? EASY : AIM).map(x => x * PAR * this.unit); this.t = this.all = DAY; this.run = true; this.ev = []; this.st = 'gap'; this.w = .3; this.q = 0; this.n = 0; this.f = -1;
    this.earn = this.chain = this.best = this.perfect = this.batch = this.burnt = this.golds = this.fevers = this.fever = this.fg = this.caught = this.stole = 0; this.rush = false; this.th = 0; this.tha = this.tut ? -1 : 31 - R() * 9; this.bag = [];
  }
  say(t, o) { this.ev.push({ t, ...o }); }
  /* 뒤로 갈수록 조금씩 빨라진다 */
  get speed() { return RATE[this.f] / 1.9 * (this.e.sp || 1) * (1 + .3 * (1 - Math.max(0, this.t) / this.all)) * (this.st === 'B' ? 1.12 : 1) * (this.tut && this.n < 2 ? .72 : 1); }
  get cook() { return this.st === 'A' || this.st === 'B'; }
  get ok() { return this.cook && Math.abs(this.q - 1) < HALF; }
  /* 같은 속이 이어지지 않게 섞어서 뽑는다 */
  pick() { if (!this.bag.length) { this.bag = [...this.menu].sort(() => this.R() - .5); if (this.bag.length > 1 && this.bag.at(-1) === this.f) this.bag.unshift(this.bag.pop()); } return this.bag.pop(); }
  pour() { this.f = this.pick(); this.n++; this.gold = !this.tut && this.n > 2 && this.R() < .09; this.val = 0; this.good = 0; this.st = 'pour'; this.w = this.fever > 0 ? .3 : T.pour; this.say('pour', { f: this.f, gold: this.gold }); }
  /* 한 번 누르기. 한참 덜 익었으면 아무 일도 없다 */
  tap() { if (!this.run || !this.cook || this.fever > 0) return; if (this.q < RAW) return this.say('raw'); const d = this.q - 1; this.turn(Math.abs(d) < CORE ? 3 : Math.abs(d) < HALF ? 2 : 1, d > 0); }
  turn(g, late) {
    this.val += VAL[g] / 2; if (g > 1) { this.good++; this.chain++; this.best = Math.max(this.best, this.chain); this.charge(1); } else this.snap();
    if (this.st === 'A') { this.st = 'flip'; this.w = this.fever > 0 ? .24 : T.flip; this.say('flip', { g, late }); return; }
    const c = 1 + .04 * Math.min(15, this.chain) * (this.e.combo || 1), v = this.unit * this.val * c * (this.gold ? 3 : 1) * (this.t <= RUSH ? 1.5 : 1) * (this.fever > 0 ? 2 : 1) * (this.e.pr || 1); this.earn += v; this.batch++; if (this.good > 1) this.perfect++; if (this.gold) this.golds++;
    this.st = 'out'; this.w = this.fever > 0 ? .22 : T.out; this.say('out', { f: this.f, g, late, gold: this.gold, v, two: this.good > 1 });
  }
  snap() { const n = this.chain; this.chain = 0; this.charge(-2); if (n > 3) this.say('snap', { n }); }
  charge(n) { if (this.fever > 0 || this.tut) return; this.fg = Math.max(0, this.fg + n * (n > 0 ? this.e.fev || 1 : 1)); if (this.fg >= NEED) { this.fg = 0; this.fever = FEVER; this.fevers++; this.say('fever', { on: true }); } }
  /* 길고양이는 한 번 온다. 눌러서 쫓으면 반 판 값을 번다 */
  shoo() { if (!this.th || !this.run) return; this.th = 0; const v = this.unit * .5 * (this.e.pr || 1); this.earn += v; this.caught++; this.say('shoo', { v }); }
  more(sec) { this.t = sec; this.all = DAY; this.run = true; this.st = 'gap'; this.w = .6; this.rush = false; }
  step(dt) {
    if (!this.run) return; if (!this.tut) { const a = Math.ceil(this.t); this.t -= dt; if (this.t <= 5 && Math.ceil(this.t) < a && this.t > 0) this.say('tick'); if (this.t <= RUSH && !this.rush) { this.rush = true; this.say('rush'); } if (this.t <= 0 && !this.cook && this.st !== 'flip') { this.run = false; this.say('end'); return; } }
    if (this.fever > 0 && (this.fever -= dt) <= 0) { this.fever = 0; this.say('fever', { on: false }); }
    if (this.tha > 0 && this.t < this.tha) { this.tha = -1; this.th = .001; this.say('sneak'); } if (this.th && (this.th += dt / 5) >= 1) { this.th = 0; this.stole++; this.say('steal', { f: Math.max(0, this.f) }); }
    if (!this.cook) { if ((this.w -= dt) > 0) return; if (this.st === 'pour') { this.st = 'A'; this.q = 0; } else if (this.st === 'flip') { this.st = 'B'; this.q = 0; } else if (this.t > 0) this.pour(); return; }
    const a = this.ok; this.q += this.speed * dt * (this.fever > 0 ? 6 : 1); if (this.fever > 0) { if (this.q >= 1) this.turn(3, false); return; } if (this.tut && this.n < 2) this.q = Math.min(1, this.q); if (this.ok && !a) this.say('ready');
    if (this.q >= BURN) { if (this.tut) { this.q = BURN; return; } this.burnt++; this.snap(); this.st = 'gap'; this.w = .55; this.say('burn'); }
  }
  /* 별 개수. 왕관은 넷 */
  get stars() { return this.aim.filter(a => this.earn >= a).length; }
}
/* 사람 흉내. s: 누르는 때가 흔들리는 폭(초), slip: 딴 데를 보다 놓치는 비율 */
export function bot(s = .11, slip = .04, o = {}, R = Math.random) {
  const d = new Day({ menu: [0, 1, 2], unit: 1, ...o }, R), g = () => (R() + R() + R() + R() + R() + R() - 3) / .707 * s; let at = null, taps = 0, was = ''; while (d.run) { d.step(1 / 60); d.ev.length = 0; const k = d.st + d.n; if (k !== was) { was = k; at = d.cook ? 1 + (g() + (R() < slip ? .35 : 0)) * d.speed : null; } if (d.cook && d.fever <= 0 && at !== null && d.q >= Math.max(RAW, at)) { d.tap(); taps++; at = null; } if (d.th > .35 && R() < .05) { d.shoo(); taps++; } } return { v: d.earn, taps, d };
}
