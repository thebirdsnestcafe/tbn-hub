"use strict";
/* ---- View-only sign-ins ----
   A director whose sign-in is view-only sees everything and changes nothing, except the home rota they share and notices they put up.
   The server refuses every change by itself (LOOK_OPS in server.js). This file only tidies the screen: it takes away the buttons that would be refused and greys out the boxes. */
const Look=(()=>{
  const on=()=>typeof S!=="undefined"&&!!(S.me&&S.me.look), WHY="Your sign-in is view-only, so you can look but not change this.";
  const may=o=>["bellSeen","colourSet","postSave","postSeen","postDel"].includes(o.op)||/^fam/.test(o.op)&&o.op!=="famWith";
  /* Words that start a button which changes something. A new button that isn't matched still can't save. */
  const DOES=/^(\+|✕$|add\b|new (notice|sauce)|save\b|edit\b|change\b|remove\b|delete\b|clear\b|take (it |off)|throw |mark (it|as)|approve|decline|sign (off|and)|don’t sign|send\b|report a (problem|fault)|make (a|the practice)|start (someone|it again|next|the weekly)|set someone|give it|stop asking|ask (for|to)\b|share out|say (how|what)|write (the|my|down)|log (a|waste)|count\b|cash up|close the day|open this .* again|arrived|a delivery has|bring |import |use (these|my|the)|copy last|keep ready|fill (it )?in\b|plan all|back up|choose what|update its|not (banked|fixed)|it’s (sorted|posted)|seen$|got it$|i’ve read|put (it )?back|check the next|finish$|clock |day off|something’s wrong|same item|the label shows)/i;
  const FORM=/^(save|add|send|finish|sign|log|approve|close the day|mark|use these|import)\b/i;
  const words=b=>(b.textContent||"").trim()||b.getAttribute("aria-label")||"";
  /* The home rota stays as it is for everyone, wherever it shows */
  const home=n=>!!n.closest(".fam,.lookok")||(n.closest("#dlg")?!!$("dlg").dataset.home||!!$("dlg").querySelector(".lookok"):S.tab==="family"); /* .lookok: notices, which they can put up and mark as read */
  /* Places where the choices themselves save as soon as they're tapped */
  const taps=root=>root.id==="main"?S.tab==="roles":/^who can open/i.test((root.querySelector("h2")||{}).textContent||"");
  function tidy(root){
    if(taps(root)) root.querySelectorAll(".chip,.yn button,.seg button,select").forEach(b=>{ b.disabled=true; });
    root.querySelectorAll("button,label.btn").forEach(b=>{ if(home(b)||b.classList.contains("fab")) return;
      if(b.matches(".tick,.ptap,.switch,[role=switch]")){ b.disabled=true; return; }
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
  const tag=()=>on()?el("span",{class:"tag plain looktag",text:"View only"}):null;
  const line=()=>on()?el("div",{class:"lookline"},el("span",{class:"tag plain",text:"View only"})):null; /* a phone has no room for it beside the name */
  return {on,may,tag,line,WHY};
})();
