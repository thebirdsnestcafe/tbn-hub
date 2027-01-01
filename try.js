"use strict";
/* ---- Trying HQ out ----
   Two things only directors see: practice mode, which is a separate set of made-up records, and notes, where you point at something on the page and say what should change. */
const Try=(()=>{
  const KINDS={change:"Change this",broken:"Not working",idea:"New idea"};
  let on=false, hot=null, kind="change";
  const btn=(text,fn,cls)=>el("button",{class:"btn "+(cls||""),type:"button",text:text,onclick:fn});
  const notes=()=>Object.keys(S.feedback||{}).map(id=>Object.assign({id:id},S.feedback[id])).sort((a,b)=>b.at-a.at);
  const box=()=>$("noteDlg"), shut=()=>{ if(box().open) box().close(); };
  function show(title,body,actions){ box().replaceChildren(el("div",{class:"dlg"},el("h2",{text:title}),body,el("div",{class:"bar"},actions))); if(!box().open) box().showModal(); }

  /* the bar along the bottom, and the practice strip along the top */
  function bar(){
    const kids=[];
    if(S.practice) kids.push(el("div",{class:"prac"},el("b",{text:"Practice"}),el("span",{class:"grow",text:"Made-up data. Nothing here touches the real HQ."}),!S.gate&&btn("See it as…",()=>guard(()=>pickWho()),"ghost"),btn("Leave practice",leave,"ghost")));
    if(S.view) kids.push(ViewAs.strip());
    if(S.mayNote&&!S.gate) kids.push(on?el("div",{class:"noting"},el("span",{class:"grow",text:"Tap anything you want to change."}),btn("Whole page",()=>write(null),"ghost"),btn("Stop",()=>start(false),"ghost")):el("button",{class:"notepill",type:"button","aria-label":"Notes and practice",onclick:menu},"Notes",el("span",{class:"long",text:" and practice"})));
    $("try").replaceChildren(...kids); document.body.classList.toggle("notemode",on);
  }
  /* pop-ups cover the page, so they carry their own button */
  function strip(){ return S.mayNote?el("button",{class:"notelink",type:"button",text:"Add a note about this box",onclick:()=>write($("dlg").querySelector(".dlg"))}):null; }
  function start(v){ on=v; if(hot) hot.classList.remove("hot"); hot=null; bar(); }
  function menu(){
    const N=notes(), open=N.filter(n=>n.status!=="done").length;
    show("Notes and practice",[el("p",{class:"muted",text:"Tap something on the page and say what should change. Claude reads your notes and works through them."}),
      el("div",{class:"bar"},btn("Point at something",()=>{ shut(); start(true); }),btn("My notes ("+open+")",list,"ghost")),
      ...S.view?[]:[el("h3",{text:"Practice"}),el("p",{class:"muted",text:S.practice?"You’re in practice now. Change anything you like.":"A separate copy with made-up December sales, checks, rota and jobs. Your real records stay exactly as they are."}),
      el("div",{class:"bar"},S.practice?btn("Leave practice",()=>{ shut(); leave(); },"ghost"):S.practiceMade?btn("Open practice",enter,"ghost"):btn("Make the practice set",make,"ghost"),
        !S.practice&&S.practiceMade&&btn("Start it again",()=>ask("Start practice again?","Everything you changed in practice goes, and a fresh made-up set takes its place. The real HQ isn’t touched.","Start again",make),"quiet"),
        !S.practice&&S.practiceMade&&btn("Remove it",()=>ask("Remove the practice set?","All the made-up records go. The real HQ and your notes stay.","Remove",async()=>{ if(await Hub.ask({do:"practice",step:"remove"})){ S.practiceMade=""; toast("Practice set removed"); } shut(); }),"quiet"))]],[btn("Close",shut,"quiet")]);
  }
  function ask(title,text,word,fn){ show(title,el("p",{text:text}),[el("button",{class:"btn danger",type:"button",text:word,onclick:fn}),btn("Cancel",menu,"quiet")]); }
  async function enter(){ shut(); if(await Hub.swap(true)) go("home","home"); }
  async function leave(){ start(false); if(await Hub.swap(false)) go("home","home"); }
  async function make(){
    const say=t=>show("Making the practice set",[el("p",{text:t}),el("p",{class:"muted",text:"This can take a minute or two. Keep this open."})],[]);
    const words={start:"Copying your menu and set-up…",days:"Making up December’s checks and temperatures…",rest:"Making up sales, rota, orders and jobs…"}; let step="start";
    while(step){ say(words[step]); const r=await Hub.ask({do:"practice",step:step}); if(!r){ shut(); return; } step=r.next; }
    S.practiceMade=today(); await enter(); toast("You’re in practice");
  }

  /* pointing */
  const PICK="button,a,label,input,select,textarea,summary,.tag,h1,h2,h3,h4,th,td,.row,.card,.sheet,.banner,.chart,svg,img,p,li";
  const target=e=>{ const t=e.target.closest&&e.target.closest(PICK); return t&&!t.closest("#try,#noteDlg,#toast")?t:null; };
  document.addEventListener("pointerover",e=>{ if(!on) return; const t=target(e); if(hot&&hot!==t) hot.classList.remove("hot"); hot=t; if(t) t.classList.add("hot"); });
  ["pointerdown","mousedown","touchstart"].forEach(k=>document.addEventListener(k,e=>{ if(on&&!(e.target.closest&&e.target.closest("#try,#noteDlg"))){ e.stopPropagation(); if(k==="mousedown") e.preventDefault(); } },{capture:true,passive:false}));
  document.addEventListener("click",e=>{ if(!on||(e.target.closest&&e.target.closest("#try,#noteDlg"))) return; e.preventDefault(); e.stopPropagation(); write(target(e)); },true);
  /* What was tapped, in words. Never what someone typed into a box. */
  function describe(n){ if(Fam.hush(n)) return "Something on the home rota";
    if(!n) return "The whole page"; const tidy=s=>String(s||"").replace(/\s+/g," ").trim();
    const f=n.matches("input,select,textarea")?n.closest("label"):null; const t=n.matches(".dlg")?"Pop-up: "+tidy(n.querySelector("h2").textContent):f?"Box: "+tidy((f.querySelector("span")||{}).textContent):tidy(n.getAttribute("aria-label")||n.innerText||n.getAttribute("alt")||"");
    return (t||(n.closest("svg,.chart")?"The chart":n.tagName.toLowerCase())).slice(0,160);
  }
  function path(n){ const out=[]; for(;n&&n!==document.body&&out.length<6;n=n.parentElement){ out.unshift(n.tagName.toLowerCase()+(n.id?"#"+n.id:typeof n.className==="string"&&n.className?"."+n.className.replace(/\bhot\b/,"").trim().split(/\s+/).join("."):"")); } return out.join(" > "); }
  const pageName=()=>{ const g=NAV.find(x=>x[0]===S.group), t=g&&g[2].find(x=>x[0]===S.tab), d=$("dlg").open&&$("dlg").querySelector("h2"); return (g?g[1]:"")+(t&&t[1]!==(g&&g[1])?", "+t[1]:"")+(d?", "+(Fam.hush()?"home rota":d.textContent):""); };
  function write(n){
    if(hot) hot.classList.remove("hot"); const what=describe(n), where=path(n), page=pageName(), t=el("textarea",{maxlength:"2000",rows:"5",placeholder:"What should change, or what went wrong?"});
    const kinds=el("div",{class:"chips"}), draw=()=>kinds.replaceChildren(...Object.keys(KINDS).map(k=>el("button",{class:"chip",type:"button","aria-pressed":String(k===kind),text:KINDS[k],onclick:()=>{ kind=k; draw(); }}))); draw();
    show("Add a note",[el("p",{class:"notewhat"},el("b",{text:page}),el("br"),n?"“"+what+"”":what),kinds,field("Your note",t)],
      [btn("Save note",async e=>{ if(!t.value.trim()){ toast("Type your note first."); t.focus(); return; } const b=e.currentTarget; b.disabled=true;
        const r=await save([{op:"note",data:{text:t.value.trim(),kind:kind,page:page,what:what,path:where,seenAs:S.me?S.me.name+", "+S.me.role:"",screen:innerWidth+" x "+innerHeight+(matchMedia("(pointer:coarse)").matches?", touch":", mouse")}}]);
        b.disabled=false; if(r){ shut(); toast(on?"Note saved. Tap the next thing, or Stop.":"Note saved"); } }),btn("Cancel",shut,"quiet")]); t.focus();
  }
  function list(){
    const N=notes(), row=n=>el("div",{class:"row",style:"flex-wrap:wrap"},el("div",{class:"grow"},el("div",{text:n.text}),el("div",{class:"small muted",text:[KINDS[n.kind],n.page,n.what&&n.what!=="The whole page"&&"“"+n.what.slice(0,70)+"”",shortDate(dayKey(new Date(n.at)))].filter(Boolean).join(" · ")}),n.reply&&el("div",{class:"say",text:n.reply})),
      el("span",{class:"tag "+(n.status==="done"?"ok":"warn"),text:n.status==="done"?"Done":"To do"}),n.status==="done"&&btn("Not fixed",async()=>{ if(await save([{op:"note",id:n.id,data:{status:"open"}}])) list(); },"quiet"),btn("Remove",()=>ask("Remove this note?",n.text,"Remove",async()=>{ await save([{op:"note",id:n.id,gone:true}]); list(); }),"quiet"));
    const o=N.filter(n=>n.status!=="done"), d=N.filter(n=>n.status==="done");
    show("My notes",[el("div",{class:"sheet"},o.length?o.map(row):emptyRow("No notes waiting.")),d.length&&el("details",null,el("summary",{text:"Done ("+d.length+")"}),el("div",{class:"sheet"},d.map(row)))],[btn("Back",menu,"ghost"),btn("Close",shut,"quiet")]);
  }
  return {bar,strip,stop:()=>{ on=false; if(hot) hot.classList.remove("hot"); hot=null; }};
})();
