"use strict";
/* ---- "How to" on every page ----
   A button by the page title opens a small panel with the steps for that page, for the person signed in.
   Opening or closing it never redraws the page, and while it is open a background refresh waits, so nothing half typed is lost.
   The words are in how-words.js. */
const How=(()=>{
  let panel=null, from=null, typed=null, waiting=false, shownFor="";
  /* The page someone is looking at, by name. null means no help here. */
  function key(){
    if(S.gate) return null; if(RecipePage.on()) return RecipePage.reading()?"recipe":"recipeedit"; if(S.tab==="home"&&document.querySelector("#main .daybar.past")) return "past";
    if(S.tab==="today"){ const c=S.ck; if(c.page==="delivery"?(S.deliveries[c.id]||{}).done:c.page==="list"&&!canFill(c.day)) return "locked"; return c.page==="weekly"?"weekly":c.page==="dishes"?"dishchecks":c.page==="start"?["clean","close"].includes(c.list)?"areas":"start":c.page==="delivery"?"delivery":c.page==="review"?"review":c.page==="day"?c.close?"close":"day":c.page==="list"?c.list==="deep"?"deepclean":QLISTS.includes(c.list)?"q":c.list==="temps"?Fridges.on()?"fridges":"temps":"food":"week"; }
    if(Sees.at()) return "sees"; if(!Simple.on()) return S.tab; const w=Simple.where(); /* the team has its own home page */
    return !S.me&&S.tab!=="allergens"?null:w==="home"?"now":w||S.tab;
  }
  /* Only the jobs this person can really do: by role, by any extra permission the page needs, and nothing that changes a record for a view-only sign-in */
  const jobs=k=>((HOW_WORDS[k]||{}).jobs||[]).filter(j=>(j.who||"TKCMD").includes(role())&&(!j.when||j.when())&&!(j.change&&S.me&&S.me.look));
  const list=s=>el("ol",{class:"how"},s.map(t=>el("li",{text:t})));
  const open=()=>!!panel, box=n=>!!n&&n.isConnected&&/INPUT|TEXTAREA|SELECT/.test(n.tagName)&&!/checkbox|radio/.test(n.type);
  function shut(back){ if(!panel) return; panel.remove(); panel=null; shownFor=""; document.querySelectorAll(".howto").forEach(b=>b.setAttribute("aria-expanded","false")); const f=[typed,from].find(box)||from, w=waiting; from=null; waiting=false;
    if(back) (f&&f.isConnected?f:document.querySelector(".howto")||document.body).focus({preventScroll:true}); /* back in the box they were typing in, which also keeps a refresh off it */
    if(back&&w) render(true); }
  function show(e){
    if(panel) return shut(true);
    const k=key(), J=jobs(k), keys=!!e&&e.detail===0, ae=document.activeElement; if(!J.length) return;
    from=ae&&ae!==document.body&&ae.closest("#main")?ae:null; shownFor=k+"/"+(S.me?S.me.id:"-");
    const h=el("h2",{id:"howT",tabindex:"-1",text:HOW_WORDS[k].title});
    panel=el("aside",{id:"howto","aria-labelledby":"howT"},el("div",{class:"howtop"},h,el("button",{class:"howx",type:"button","aria-label":"Close",text:"×",onclick:()=>shut(true)})),
      el("div",{class:"howin"},J.length===1?[J[0].name&&el("h3",{text:J[0].name}),list(J[0].steps)]:J.map((j,i)=>el("details",{open:i===0},el("summary",{text:j.name}),list(j.steps)))),
      el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Got it",onclick:()=>shut(true)})));
    document.body.append(panel); document.querySelectorAll(".howto").forEach(b=>b.setAttribute("aria-expanded","true"));
    if(keys) h.focus({preventScroll:true}); else if(from&&/INPUT|TEXTAREA/.test(from.tagName)&&matchMedia("(pointer:coarse)").matches) from.blur(); /* puts a phone's keyboard away so the steps can be seen */
  }
  /* After every draw: put the button by the title, and close the panel if the page has changed */
  function put(){
    const k=key(), main=$("main"); if(panel&&shownFor!==k+"/"+(S.me?S.me.id:"-")) shut(); if(!jobs(k).length) return;
    const b=el("button",{class:"howto",type:"button","aria-expanded":String(open()),"aria-controls":"howto",onclick:show},el("span",{"aria-hidden":"true",text:"?"}),"How to");
    b.addEventListener("mousedown",e=>e.preventDefault()); /* the cursor stays in the box someone is typing in */
    const hello=main.querySelector(".hello"), h=[...main.querySelectorAll("h2")].find(x=>!x.closest(".card,.howcard,details,.sheet")); hello?hello.after(b):h?h.before(b):main.prepend(b);
  }
  document.getElementById("main").addEventListener("input",e=>{ typed=e.target; });
  document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&panel&&!document.querySelector("dialog[open]")) shut(true); });
  /* A background refresh must not redraw the page while the steps are open over something half typed. It catches up when they close. What the person does themselves still shows at once. */
  const hold=()=>!!panel&&[typed,from].some(box)&&(waiting=true);
  return {put,shut,hold,jobs,list,key,title:k=>HOW_WORDS[k].title};
})();
