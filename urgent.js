"use strict";
/* ---- Urgent notices ----
   An urgent notice from the noticeboard comes up in front of everything else, one at a time, until this person presses "I've read it".
   It has a box of its own, so whatever was open or half typed underneath is still there afterwards.
   Who has read what is kept on the notice itself, by the server (postSeen in more.js). While looking as somebody else nothing is saved, so it never counts as them. */
const Urgent=(()=>{
  const WAIT=1000, box=el("dialog",{id:"urgentDlg","aria-labelledby":"urgentT",closedby:"none"}); document.body.append(box); /* WAIT: the button starts off, so a tap or a key meant for the page underneath can't press it */
  const first=n=>String(n||"").split(" ")[0], key=p=>S.me.id+"|"+p.id+"|"+p.at; /* at changes when everyone is asked to read it again */
  let sent={}, shown="", under=null, armT=0; /* sent: pressed here, and still on its way to the Sheet. under: where the person was typing */
  const pressed=p=>S.view?Dev.getItem("tbn-urgent|"+key(p))==="1":!!sent[(S.practice?"p|":"")+key(p)];
  const live=()=>Object.keys(S.posts||{}).map(id=>Object.assign({id:id},S.posts[id])).filter(p=>p.urgent&&(!p.until||p.until>=today())).sort((a,b)=>a.at-b.at);
  const due=()=>S.me&&!S.gate?live().filter(p=>!(p.seen||{})[S.me.id]&&!pressed(p)):[];
  const isOpen=()=>box.open;

  function shut(){ shown=""; clearTimeout(armT); if(box.open) box.close(); const u=under, c=caret; under=null;
    if(!u||!u.isConnected||!u.getClientRects().length) return; u.blur(); u.focus({preventScroll:true}); /* blur first: the browser gives the box its focus back without the caret, and typing would go nowhere */
    if(c) try{ u.setSelectionRange(c[0],c[1]); }catch(e){} }
  let caret=null; const keep=a=>{ under=a; caret=null; try{ if(a.selectionStart!=null) caret=[a.selectionStart,a.selectionEnd]; }catch(e){} };
  /* Anything opened afterwards would sit on top, so this goes back in front of it */
  function front(){ const a=document.activeElement; if(a&&a!==document.body&&!box.contains(a)) keep(a); if(box.open) box.close(); box.showModal(); const h=box.querySelector("h2"); if(h) h.focus({preventScroll:true}); }
  async function read(p){
    if(S.view){ Dev.setItem("tbn-urgent|"+key(p),"1"); toast("You’re looking as "+first(S.view.name)+", so this doesn’t count as read."); draw(); return; }
    const k=(S.practice?"p|":"")+key(p); sent[k]=1; draw();
    const r=await Hub.save([{op:"postSeen",id:p.id,at:p.at}]); if(r[0].ok) return;
    delete sent[k]; toast(r[0].message||"Couldn’t save. Try again."); draw(); Hub.sync(); /* not saved, so it comes back */
  }
  /* Somebody who tapped the wrong name can get out without saying they've read it. Not offered if it would lose something half done. */
  const half=()=>!!(S.practice||S.draft||$("dlg").open||RecipePage.busy()||(under&&under.isConnected&&under.closest("#main")&&/INPUT|TEXTAREA|SELECT/.test(under.tagName)));
  const wrong=()=>S.view?el("button",{class:"btn quiet",type:"button",text:"Back to me",onclick:()=>ViewAs.back()}):el("button",{class:"btn quiet urgnot",type:"button",text:"Not "+first(S.me.name)+"?",onclick:()=>{ if(half()) return offer(); Hub.lock(); go("kitchen","today"); }});
  const offer=()=>{ const b=box.querySelector(".urgnot"); if(b) b.hidden=half(); }; /* looked at again whenever something opens or closes: the PIN box is still closing when a notice first comes up */
  function draw(){
    const L=due(), p=L[0]; if(!p){ if(box.open||shown) shut(); return; }
    const k=[S.view?"v":S.practice?"p":"",key(p),p.title,p.text,L.length].join("|"); if(box.open&&shown===k){ offer(); return; }
    if(!box.open){ const a=document.activeElement; under=null; if(a&&a!==document.body) keep(a); }
    const yes=el("button",{class:"btn",type:"button",disabled:true,text:"I’ve read it",onclick:()=>read(p)}), same=shown.split("|")[1]===S.me.id&&box.open; shown=k;
    box.replaceChildren(el("div",{class:"urgtop"},el("span",{"aria-hidden":"true",class:"urgbang",text:"!"}),el("span",{text:"Urgent notice"}),L.length>1&&el("span",{class:"urgn",text:"1 of "+L.length})),
      el("div",{class:"dlg"},el("h2",{id:"urgentT",tabindex:"-1",text:p.title}),p.text&&el("p",{class:"pre",text:p.text}),el("p",{class:"small muted",text:"From "+p.by+", "+niceDate(dayKey(new Date(p.at)))+" at "+time(p.at)}),
        S.view&&el("p",{class:"small muted",text:"You’re looking as "+first(S.view.name)+". Pressing this won’t count as "+first(S.view.name)+" having read it."}),el("div",{class:"bar"},yes,wrong())));
    offer(); clearTimeout(armT); armT=setTimeout(()=>{ yes.disabled=false; },WAIT);
    if(same){ box.querySelector("h2").focus({preventScroll:true}); return; } front();
  }
  let soon=false; const later=()=>{ if(soon) return; soon=true; queueMicrotask(()=>{ soon=false; try{ draw(); }catch(e){ console.error(e); } }); }; /* after the page has finished drawing */
  box.addEventListener("cancel",e=>e.preventDefault()); box.addEventListener("keydown",e=>{ if(e.key==="Escape") e.preventDefault(); });
  box.addEventListener("close",()=>{ if(!box.open&&shown) front(); }); /* some browsers close it on a second Escape, whatever the page says */
  const watch=new MutationObserver(M=>{ if(!box.open) return; if(M.some(m=>m.target.open)) front(); offer(); }); ["dlg","noteDlg"].forEach(id=>watch.observe($(id),{attributes:true,attributeFilter:["open"]}));

  /* On the home page of anyone who can put a notice up */
  function card(){
    if(!who()||!boss()||!partOn("board")) return null; const L=live().slice().reverse(), T=StaffOn.inHQ(), n=p=>T.filter(m=>(p.seen||{})[m.id]).length;
    return el("section",{class:"card lookok urgcard"},el("div",{class:"cardh"},el("h3",{text:"Noticeboard"})),
      L.slice(0,3).map(p=>el("button",{class:"row",type:"button",onclick:()=>More.readers(p)},el("span",{class:"grow"},el("span",{class:"label",text:p.title}),el("div",{class:"small muted",text:"Urgent, from "+first(p.by)})),el("span",{class:"tag "+(n(p)>=T.length?"ok":"warn"),text:"Read by "+n(p)+" of "+T.length}),el("span",{class:"chev","aria-hidden":"true",text:"›"}))),
      el("div",{class:"cardf"},el("button",{class:"btn danger",type:"button",text:"Urgent notice",onclick:()=>More.write(true)}),btnTo("New notice",()=>More.write(false)),btnTo("Open the noticeboard",()=>go("home","board"))));
  }
  return {draw:later,card,open:isOpen,under:()=>box.open&&under&&under.isConnected?under:null};
})();
