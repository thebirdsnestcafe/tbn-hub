"use strict";
/* ---- View-only sign-ins ----
   A director whose sign-in is view-only sees everything and changes nothing, except the home rota they share and notices they put up.
   The server refuses every change by itself (LOOK_OPS in server.js). This file only tidies the screen: it takes away the buttons that would be refused and greys out the boxes. */
const Look=(()=>{
  const on=()=>typeof S!=="undefined"&&!!(S.me&&S.me.look), WHY="Your sign-in is view-only, so you can look but not change this.";
  /* Ticks on jobs save at once, so todoStep and todoDone are only here to be let through. A sign-in whose changes wait for approval (waits.js) is view-only everywhere except on these pages, where saving sends the change to be approved. The lists match src/waits.js. */
  const asks=()=>on()&&!!S.me.asks, PAGES=["todos","requests","social","suppliers","gear","files","onmenu","recipes","subs","ingredients","tocheck","allergens"], WAIT=/^(archive|todo|todoMove|todoStep|todoDone|answer|gearSave|gearLog|gearDel|tweakSend|tweakBack|algSave|waitBack)$/, DOCS={suppliers:["set","merge","del"],files:["set","merge","del"],ingredients:["set","merge","del"],recipes:["merge"],todos:["del"]};
  const opens=root=>asks()&&(PAGES.includes(S.tab)||(root.id==="dlg"&&/^(Change this job|Add a job|Remove this job)/.test((root.querySelector("h2")||{}).textContent||""))), why=()=>asks()?"That one can’t wait for approval, so ask "+Waits.boss()+" to do it.":WHY;
  const may=o=>asks()&&(WAIT.test(o.op)||(DOCS[o.col]||[]).includes(o.op))||["bellSeen","accSend","colourSet","dashSet","postSave","postSeen","postDel","glitchSend","glitchTold","glitchAgain","glitchDel"].includes(o.op)||/^fam/.test(o.op)&&o.op!=="famWith";
  /* Words that start a button which changes something. A new button that isn't matched still can't save. */
  const DOES=/^(\+|✕$|add\b|new (notice|sauce)|save\b|edit\b|change\b|remove\b|delete\b|clear\b|take (it |off)|throw |mark (it|as)|approve|decline|sign (off|and)|don’t sign|send\b|report a (café problem|problem|fault)|add to the accident|use the accident|make (a|the practice)|start (someone|it again|next|the weekly)|set someone|give it|stop asking|ask (for|to)\b|share out|say (how|what)|write (the|my|down)|log (a|waste)|count\b|cash up|close the day|open this .* again|arrived|a delivery has|bring |import |use (these|my|the)|copy last|keep ready|fill (it )?in\b|plan all|back up|choose what|update its|not (banked|fixed)|it’s (sorted|posted)|seen$|got it$|i’ve read|put (it )?back|check the next|finish$|clock |day off|something’s wrong|same item|the label shows)/i;
  const FORM=/^(save|add|send|finish|sign|log|approve|close the day|mark|use these|import)\b/i;
  const words=b=>(b.textContent||"").trim()||b.getAttribute("aria-label")||"";
  /* The home rota stays as it is for everyone, wherever it shows */
  const home=n=>!!n.closest(".fam,.lookok")||(n.closest("#dlg")?!!$("dlg").dataset.home||!!$("dlg").querySelector(".lookok"):S.tab==="family"); /* .lookok: notices, which they can put up and mark as read */
  /* Places where the choices themselves save as soon as they're tapped */
  const taps=root=>root.id==="main"?S.tab==="roles":/^who can open/i.test((root.querySelector("h2")||{}).textContent||"");
  /* On those pages, only what can't wait is taken away */
  const NEVER=/^(sign (off|and)|mark (it )?(as )?checked|add (a |the )?(file|pdf|photo|invoice|cake)|upload|import |bring |report a (café problem|problem|fault)|remove this entry|start the weekly|print and sign)/i;
  function trim(root){ root.querySelectorAll("button,label.btn").forEach(b=>{ if(!home(b)&&NEVER.test(words(b))) b.hidden=true; }); root.querySelectorAll("input[type=file]").forEach(i=>{ i.disabled=true; }); }
  function tidy(root){
    if(opens(root)){ trim(root); return; } if(root.querySelector(".waitcard")||root.querySelector(".wlist")) root.querySelectorAll(".waitcard button,.dlg button").forEach(b=>{ b.dataset.keep="1"; });
    if(taps(root)) root.querySelectorAll(".chip,.yn button,.seg button,select").forEach(b=>{ b.disabled=true; });
    root.querySelectorAll("button,label.btn").forEach(b=>{ if(home(b)||b.dataset.keep||b.classList.contains("fab")) return;
      if(b.matches(".tick,.ptap,.switch,[role=switch]")){ if(!(asks()&&b.matches(".tick"))) b.disabled=true; return; }
      if(b.matches(".btn,.fab")&&DOES.test(words(b))) b.hidden=true; });
    const all=root.id==="main"&&["setup","sunday"].includes(S.tab); /* pages that are one big form */
    root.querySelectorAll("input,select,textarea").forEach(i=>{ if(all){ i.disabled=true; return; } if(home(i)||i.type==="search"||(root.id==="main"&&!i.closest("label"))) return; /* on a page, a box with no label of its own is a search or a filter */ const box=i.closest(".dlg")||i.closest(".card,.sheet,form")||i.parentElement.parentElement;
      if(i.type==="checkbox"||i.type==="file"||(box&&[...box.querySelectorAll(".btn[hidden]")].some(b=>FORM.test(words(b))))) i.disabled=true; });
    const h=root.querySelector(".dlg h2"); if(h&&!home(h)&&/^Edit /.test(h.textContent)){ const t=h.textContent.slice(5); h.textContent=t.charAt(0).toUpperCase()+t.slice(1); }
    /* yes, no and allergen answers in a form that can't be saved */
    root.querySelectorAll(".dlg .seg button,.dlg .yn button,.dlg .chip").forEach(b=>{ if(!home(b)&&[...b.closest(".dlg").querySelectorAll(".btn[hidden]")].some(x=>FORM.test(words(x)))) b.disabled=true; });
  }
  let due=false; const soon=()=>{ if(due||!on()) return; due=true; queueMicrotask(()=>{ due=false; if(on()) ["main","dlg"].forEach(id=>tidy($(id))); }); };
  new MutationObserver(soon).observe(document.body,{childList:true,subtree:true});
  const tag=()=>on()?el("span",{class:"tag plain looktag",text:asks()?"Needs approval":"View only"}):null;
  const line=()=>on()?el("div",{class:"lookline"},el("span",{class:"tag plain",text:asks()?"Changes need approval":"View only"})):null; /* a phone has no room for it beside the name */
  const foot=()=>asks()?el("div",{class:"lookfoot"},el("span",{class:"tag plain",text:"Changes need approval"})):null; /* the same words again at the end of each page, on every screen */
  return {on,asks,may,tag,line,foot,WHY,why};
})();
