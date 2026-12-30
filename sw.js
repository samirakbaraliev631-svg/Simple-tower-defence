const PAGE = `<!doctype html><html lang="ru"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Нет интернета</title>
<style>
body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#141b2d;color:#ffe9a8;font:18px system-ui,sans-serif;text-align:center;padding:16px}
button{background:#d99a20;color:#1d1503;border:0;border-bottom:4px solid #96670c;border-radius:10px;padding:12px 24px;font:700 18px system-ui}
.i{font-size:72px}
</style>
<div class="i">🏰</div>
<h1>Нет интернета</h1>
<p>Башня ждёт вас. Проверьте связь и попробуйте снова.</p>
<button onclick="location.reload()">Повторить</button>
</html>`;

const UPDATE = `<!doctype html><html lang="ru"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Обновление</title>
<style>
body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#141b2d;color:#ffe9a8;font:18px system-ui,sans-serif;text-align:center;padding:16px}
.s{width:48px;height:48px;border:6px solid #fff2;border-top-color:#f2c230;border-radius:50%;animation:r 1s linear infinite}
@keyframes r{to{transform:rotate(360deg)}}
</style>
<div class="s"></div>
<h1>Загрузка</h1>
<p>Устанавливаем обновление…</p>
<script>
const check = async () => {
  const u = new URL(location.href); u.searchParams.set('t', Date.now());
  try { if ((await fetch(u, { cache: 'no-store' })).ok) location.replace(u); } catch {}
};
setInterval(check, 5000); check();
</scr` + `ipt>
</html>`;

const html = body => new Response(body, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request, { cache: 'no-store' })
    .then(res => res.status === 404 ? html(UPDATE) : res)
    .catch(() => html(PAGE)));
});
