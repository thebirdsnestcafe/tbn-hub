/* The new look, the parts colours alone can't do: the bird banner and what comes first on the dashboard, and a word beside each status dot.
   It works on what HQ has already drawn, so no other file changes. fresh.css has the rest. */
const Fresh=(()=>{
  const SAY={"Finished":["ok","Done"],"Part done":["warn","Part done"],"Later today":["plain","Later"],"Not started":["fail","To do"]};
  const rings=box=>box.querySelectorAll("section.card:has(.ckline) .row>.cdot").forEach(d=>d.parentNode.classList.add("ckline"));
  const pills=box=>box.querySelectorAll("button.row>.cdot[aria-label]").forEach(d=>{ const s=SAY[d.getAttribute("aria-label")], r=d.parentNode, c=r.querySelector(".chev"); if(!s||r.querySelector(".tag")) return; r.classList.add("ckline"); r.insertBefore(el("span",{class:"tag "+s[0],"aria-hidden":"true",text:s[1]}),c); });
  /* The five daily lists, for a director. Everyone else has their own already, with whose part is whose. */
  function lists(k){
    const L=listsFor(k), h=new Date().getHours(), st=L.map(l=>ckState(l,k)), n=st.filter(s=>s.full).length;
    return {n,all:L.length,go:()=>openDay(k),box:el("section",{class:"card today5"},el("div",{class:"cardh"},el("h3",{text:"Today’s checks"}),el("span",{class:"count",text:n+" of "+L.length})),
      L.map((l,i)=>{ const s=st[i], late=!s.any&&h<14&&["clean","close","deep"].includes(l); return ckRow(dotOf(s.full,s.any,late),CK[l],s.week?deepSay(s.week):l==="temps"&&!s.full?"First time: "+ckItems(l).filter(x=>ckDone(l,x,k)>0).length+" of "+s.total+" done":s.done+" of "+s.total+(s.last?" · "+stamp(s.last.by,s.last.at):""),()=>openList(k,l)); }))};
  }
  function dash(m){
    const hi=m.querySelector(":scope>.hello:not(.fb)"); if(!hi) return; const q=s=>m.querySelector(":scope>"+s), k=today(), boss=!Simple.on(), quote=hi.querySelector(".homeq"), daily=q(".daily"), next=q(".nextup"), so=dayClosed(k);
    let mine=q(".today5"), say, press;
    if(boss&&!mine&&openOn(k)){ const x=lists(k); mine=x.box; say=so?"Today is closed. Closed by "+so.by+" at "+time(so.at)+".":x.n+" of "+x.all+" checklists done."; const st=!so&&!Look.on()&&Start.press(k); if(!so) press=el("button",{class:"btn",type:"button",text:st?st.text:Look.on()?"See today’s checks":x.n===x.all&&!SignOff.halves().length?"Close the day":"Carry on with checks",onclick:st?st.go:x.go}); m.querySelector(".hero")?.classList.add("inbanner"); }
    if(next) press=next; /* the next job itself moves into the banner, so what it says and does stays HQ's own */
    const loud=[...m.querySelectorAll(":scope>.banner")].filter(x=>x.compareDocumentPosition(hi)&4); /* no connection, or something that didn’t save: HQ puts these above everything, so they stay above the home rota */
    const lines=[...hi.querySelectorAll(".muted,.dayline")];
    const top=el("section",{class:"hello fb"},el("div",{class:"fbt"},el("div",{class:"grow"},hi.querySelector(".hi"),lines,say&&el("p",{class:"fbsay",text:say})),press),el("div",{class:"fbb"},m.querySelector(".hero img.drawing")||next?.querySelector("img")||Art.img("art-sip") /* the bowl when the day is closed, the bench when the café is shut */));
    hi.replaceWith(top);
    const how=q(".howcard"), first=[...m.querySelectorAll(":scope>.banner")].filter(x=>!loud.includes(x)), late=[...m.querySelectorAll(":scope>section.card")].find(x=>x.querySelector("h3")?.textContent==="Running late"), fam=Fam.first()&&[...m.querySelectorAll(":scope>.fam,:scope>:has(.fam):not(.cols)")][0], put=[...loud,fam,...first,late,mine,how].filter(Boolean); let at=top; for(const x of put){ at.after(x); at=x; }
    /* below the checks: other checks, then the quote, then the arrows to other days */
    const strip=quote&&el("section",{class:"fq"},quote,daily), bar=q(".daybar"), on=q(".staffon"), cols=q(".cols");
    if(cols){ if(strip) cols.before(strip); if(on) m.append(on); if(bar) mine?mine.after(bar):0; }
    else { const last=[...m.querySelectorAll(":scope>section.card")].filter(x=>/^(Other people|Every time)/.test(x.textContent)).pop()||mine; if(last&&strip){ (how&&last.compareDocumentPosition(how)&4?how:last).after(strip); if(bar) strip.after(bar); } else if(strip) m.append(strip); }
    const btn=q(".howto"); if(btn) (bar||top).before(btn), bar&&bar.append(btn);
  }
  const main=document.getElementById("main"), ob=new MutationObserver(()=>draw());
  function draw(){ dash(main); pills(main); rings(main); ob.takeRecords(); }
  ob.observe(main,{childList:true}); return {draw};
})();
