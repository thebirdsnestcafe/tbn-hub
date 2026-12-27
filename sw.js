/* Keeps the app's own files so it opens without a connection. It never stores café data.
   Always asks for the newest copy, so an update never arrives half old and half new. */
const V="tbn-41", FILES=["./","index.html","app.css","app.js","shared.js","lightspeed.js","search.js","allergens.js","recipe.js","files.js","sheets.js","kitchen-sheet.png","kitchen-sheet.pdf","pdftext.js","invoices.js","changes.js","quotes.js","simple.js","law.js","try.js","report.js","day.js","social.js","rota.js","hr.js","people.js","more.js","holiday.js","order.js","banking.js","words.js","config.js","bird.png","logo-wide.png","logo-stack.png","thumb.png","icon-180.png","icon-512.png","manifest.webmanifest"];
self.addEventListener("install",e=>{ e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting())); });
self.addEventListener("activate",e=>{ e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())); });
self.addEventListener("fetch",e=>{ const u=new URL(e.request.url); if(e.request.method!=="GET"||u.origin!==location.origin) return;
  e.respondWith(fetch(e.request.url,{cache:"no-cache"}).then(r=>{ if(r.ok){ const c=r.clone(); caches.open(V).then(x=>x.put(e.request,c)); } return r; }).catch(()=>caches.match(e.request).then(r=>r||caches.match("index.html")))); });
