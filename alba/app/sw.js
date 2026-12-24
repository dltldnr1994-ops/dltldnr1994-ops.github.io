// 빌드할 때 파일 목록이 채워진다 (vite.config.ts)
const CACHE = 'sigeup-jangbu-ce97f15533';
const FILES = ["./","./assets/index-CgOx_yMZ.js","./assets/esm-Cv8N8gzs.js","./assets/esm-D2DFIEOV.js","./assets/esm-DUBtRMLZ.js","./assets/esm-Ls9iMss4.js","./assets/esm-VomtLvA0.js","./assets/licenses-BTTSFldS.js","./assets/web-BhnBslKZ.js","./assets/web-CqI_xQte.js","./assets/web-D0nopgHv.js","./assets/web-DqDFRaTe.js","./assets/web-JkdDZW_1.js","./assets/Pretendard-ExtraBold.subset-C8ahUYWx.woff2","./assets/Pretendard-Regular.subset-BZqc2FCe.woff2","./assets/Pretendard-SemiBold.subset-DdMYyxPR.woff2","./assets/index-DCKHUqI8.css","./icon-192.png","./icon-512.png","./icon-mask-512.png","./manifest.webmanifest"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('sigeup-jangbu-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});
// 같은 주소의 다른 서비스 워커가 저장본을 지우기도 하므로, 받은 파일은 그때마다 다시 넣어 둔다
const get = async (req, key) => {
  const r = await fetch(req);
  if (r.ok) {
    const copy = r.clone();
    caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {});
  }
  return r;
};
const saved = (key) => caches.match(key, { ignoreVary: true });
const refill = async () => {
  const c = await caches.open(CACHE);
  if ((await c.keys()).length < FILES.length) await c.addAll(FILES);
};
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/config.json')) return;
  // 화면은 새 버전을 먼저 찾고, 끊겼을 때 저장본을 쓴다
  if (e.request.mode === 'navigate') {
    if (u.pathname !== new URL('./', location.href).pathname) return;
    e.respondWith(get(e.request, './').catch(() => saved('./')));
    e.waitUntil(refill().catch(() => {}));
  } else e.respondWith(saved(e.request).then((r) => r || get(e.request, e.request)));
});
