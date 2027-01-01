"use strict";
/* Asks for the page of names and the public allergen list while the rest of HQ's files are still arriving, so nobody waits for one and then the other. It only asks what HQ would ask anyway with nobody signed in. Used once, by post() in app.js. */
(()=>{ try{
  const device=localStorage.getItem("tbn-device"); if(!device||!window.TBN_API) return;
  const got=k=>{ try{ const v=JSON.parse(localStorage.getItem(k)||"{}"); return v&&typeof v==="object"?Object.values(v):[]; }catch(e){ return []; } }, trust=got("tbn-known").concat(got("tbn-today")).slice(-5); /* as TwoStep.all */
  const c=new AbortController(), t=setTimeout(()=>c.abort(),45000);
  window.TBN_EARLY={device,at:Date.now(),ask:fetch(window.TBN_API,{method:"POST",body:JSON.stringify({device,trust:trust.length?trust:undefined,do:"sync",session:null,known:null}),credentials:"omit",redirect:"follow",signal:c.signal}).then(r=>{ if(!r.ok) throw new Error("http "+r.status); return r.text(); }).then(JSON.parse).finally(()=>clearTimeout(t))};
  window.TBN_EARLY.ask.catch(()=>{}); /* said again where it is used */
}catch(e){} })();
