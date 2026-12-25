/* 광고 연결부. 앱에서는 AdMob 광고를 띄우고, 웹에서는 광고가 들어갈 자리만 보여준다.
   아래 ID는 구글이 공개한 테스트용이라 수익이 나지 않는다. 출시 전에 본인 광고 단위 ID로 바꾼다. */
const AD_ID = {
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
};
const FRESH = 55 * 60 * 1000; // 받아둔 광고는 1시간이면 만료된다

const Ads = {
  cache: {},
  get plug() {
    return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins.AdMob : null;
  },

  /* 개인정보 동의를 확인하고 초기화한다. 실패하면 다음 요청 때 다시 시도한다. */
  init() {
    return this.boot ??= (async () => {
      const p = this.plug;
      let c = await p.requestConsentInfo({});
      if (c.isConsentFormAvailable && c.status === 'REQUIRED') c = await p.showConsentForm({});
      if (!c.canRequestAds) throw Error('no consent');
      await p.initialize({ maxAdContentRating: 'General' }); // 전체이용가 게임에 맞는 광고만 받는다
    })().catch(e => { this.boot = null; throw e; });
  },

  load(kind) {
    const old = this.cache[kind];
    if (old && Date.now() - old.at < FRESH) return old.done;
    const c = this.cache[kind] = { at: Date.now(), ready: false };
    const method = kind === 'rewarded' ? 'prepareRewardVideoAd' : 'prepareInterstitial';
    c.done = this.init()
      .then(() => this.plug[method]({ adId: AD_ID[kind] }))
      .then(() => { c.ready = true; c.at = Date.now(); });
    c.done.catch(e => {
      console.warn('ad load', kind, e);
      if (this.cache[kind] === c) delete this.cache[kind];
    });
    return c.done;
  },

  /* 미리 받아둔다. */
  warm() {
    if (this.plug) for (const kind in AD_ID) this.load(kind).catch(() => {});
  },

  /* 광고를 띄우고 닫힐 때까지 기다린다. 보상형은 끝까지 봤을 때만 true. */
  async play(kind, method, event) {
    const p = this.plug, on = [];
    let ok = false;
    delete this.cache[kind];
    await new Promise(done => {
      for (const e of ['Dismissed', 'FailedToShow']) on.push(p.addListener(event + e, done));
      p[method]({}).then(() => { ok = true; }, done);
    });
    await new Promise(r => setTimeout(r, 150));
    on.forEach(x => x.remove());
    this.warm();
    return ok;
  },

  async rewarded() {
    if (!this.plug) return webAd();
    try {
      await Promise.race([this.load('rewarded'), new Promise((_, no) => setTimeout(no, 12000, Error('timeout')))]);
      return await this.play('rewarded', 'showRewardVideoAd', 'onRewardedVideoAd');
    } catch (e) {
      console.warn('ad', e);
      return false;
    }
  },

  /* 이미 받아둔 것만 띄운다. 화면이 넘어간 뒤 늦게 뜨는 전면 광고는 정책 위반이 될 수 있다. */
  async interstitial() {
    const c = this.cache.interstitial;
    if (!this.plug || !c?.ready || Date.now() - c.at > FRESH) return;
    try { await this.play('interstitial', 'showInterstitial', 'interstitialAd'); } catch (e) { console.warn('ad', e); }
  },
};

/* 웹 미리보기용 자리 표시 */
function webAd() {
  return new Promise(done => {
    const d = document.createElement('div');
    let n = 3;
    const draw = () => { d.textContent = `광고가 나올 자리입니다. ${n}초`; };
    d.className = 'adslot';
    draw();
    document.querySelector('#app').append(d);
    const timer = setInterval(() => {
      if (--n) return draw();
      clearInterval(timer);
      d.remove();
      done(true);
    }, 1000);
  });
}
