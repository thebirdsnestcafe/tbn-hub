"use strict";
/* ---- Report a glitch ----
   A button on every page for saying that something in HQ isn't working. The page and the kind of device go with it, and never anything typed elsewhere.
   Directors who can change things already have "Notes", so they report from the Glitches page instead.
   Who is sent which reports, and who may answer, is decided by the server. */
const Glitch=(()=>{
  const ST={new:["warn","Waiting to be looked at"],fixed:["ok","Fixed"],no:["plain","Nothing wrong"]}, OTHER="Somewhere else in HQ";
  const all=()=>Object.keys(S.glitches||{}).map(id=>Object.assign({id:id},S.glitches[id])).sort((a,b)=>b.at-a.at), first=n=>String(n||"").split(" ")[0];
  const judge=()=>!!(S.me&&S.me.hols), isMine=g=>!!S.me&&g.byId===S.me.id, worst=L=>L.slice().sort((a,b)=>(b.stop?1:0)-(a.stop?1:0)||a.at-b.at);
  const open=()=>worst(all().filter(g=>g.status==="new")), waiting=()=>judge()?open():[], news=()=>all().filter(g=>isMine(g)&&g.status!=="new"&&!g.told);
  const btn=(g,t,fn,cls)=>el("button",{class:"btn "+(cls||""),type:"button",text:t,"aria-label":t+": "+g.text,onclick:fn});

  /* the last thing the browser itself complained about, if it was in the last ten minutes */
  let bad=null; const note=m=>{ bad={at:Date.now(),t:String(m||"").slice(0,200)}; };
  window.addEventListener("error",e=>{ if(e.message) note(e.message); }); window.addEventListener("unhandledrejection",e=>note(e.reason&&e.reason.message||e.reason));
  const device=()=>{ const u=navigator.userAgent, touch=matchMedia("(pointer:coarse)").matches, os=/iPhone/.test(u)?"iPhone":/iPad/.test(u)||(/Mac/.test(u)&&touch)?"iPad":/Android/.test(u)?"Android":/Windows/.test(u)?"Windows":/Mac/.test(u)?"Mac":"Other", br=/Edg/.test(u)?"Edge":/CriOS|Chrome/.test(u)?"Chrome":/FxiOS|Firefox/.test(u)?"Firefox":/Safari/.test(u)?"Safari":"other browser"; return os+", "+br+", "+innerWidth+" x "+innerHeight; };

  /* every page this person has, in the menu's own words, and the one they are on */
  function places(){
    const L=[], add=(id,n)=>{ if(n&&!L.some(x=>x[1]===n)) L.push([id,n]); }; add("home",Menu.nameOf("home")); add("checks",Menu.nameOf("checks"));
    NAV.forEach(g=>g[2].filter(mayOpen).forEach(t=>{ if(t[0]!=="glitches"&&t[0]!=="family") add(t[0],Menu.nameOf(t[0])); })); return L;
  }
  function here(){ const w=Simple.on()?Simple.where():"", id=w==="home"||w==="checks"?w:S.tab==="today"&&(S.ck.page==="day"||S.ck.page==="list")?"checks":S.tab, p=places().find(x=>x[0]===id); return p?p[1]:""; }

  function ask(){
    const at=here(), t=el("textarea",{maxlength:"1000",rows:"4"}), pick=el("select",null,[!at&&["","Choose a page"],...places().map(x=>[x[1],x[1]]),[OTHER,OTHER]].filter(Boolean).map(([v,n])=>el("option",{value:v,text:n}))); pick.value=at;
    let stop=null; const say=el("p",{class:"banner",hidden:true,text:"Tell whoever is in charge now too. If it’s a check or a temperature, write it on paper until this is fixed."}), chips=el("div",{class:"chips",role:"group","aria-label":"Can you carry on working?"});
    const draw=()=>{ chips.replaceChildren(...[[false,"Yes, I can carry on"],[true,"No, I’m stuck"]].map(([v,n])=>el("button",{class:"chip",type:"button","aria-pressed":String(stop===v),text:n,onclick:()=>{ stop=v; draw(); const b=chips.querySelector('[aria-pressed="true"]'); if(b) b.focus(); }}))); say.hidden=stop!==true; }; draw();
    openDlg("Report a glitch",[el("p",{class:"muted lookok",text:"For something in HQ that isn’t working. If it’s a fridge or a machine, put it under Problems instead."}),
      field("What went wrong?",t),field("Which page?",pick),el("div",{class:"f glitchq"},el("span",{text:"Can you carry on working?"}),chips),say],
      [el("button",{class:"btn",type:"button",text:"Send report",onclick:async e=>{
        if(!t.value.trim()){ toast("Say what went wrong first."); t.focus(); return; } if(!pick.value){ toast("Choose a page, or “"+OTHER+"”."); pick.focus(); return; } if(stop===null){ toast("Can you carry on working? Tap Yes or No."); chips.firstChild.focus(); return; }
        const b=e.currentTarget; b.disabled=true; const r=await save([{op:"glitchSend",data:{text:t.value.trim(),page:pick.value,stop:stop,device:device(),err:bad&&Date.now()-bad.at<6e5?bad.t:""}}]); b.disabled=false;
        if(r){ bad=null; closeDlg(); toast("Sent. Thank you."); } }}),cancelBtn()]); t.focus();
  }
  const draw=()=>{ const b=$("glitchBtn"), f=$("glitchFoot"); b.onclick=f.firstChild.onclick=ask; b.hidden=f.hidden=!S.me||!!S.gate||!!S.mayNote; }; /* a phone has no room beside the name, so there it sits at the end of the page */

  function answer(g,st){
    const ok=st==="fixed", t=el("textarea",{maxlength:"500"});
    openDlg(ok?"Is it fixed?":"Nothing wrong?",[el("p",null,el("b",{text:first(g.by)+": "}),g.text),field(ok?"Add a note (optional)":"What should they do instead? (optional, but it helps)",t),el("p",{class:"small muted",text:first(g.by)+" will see your answer, and can say if it’s still happening."})],
      [el("button",{class:"btn",type:"button",text:ok?"Mark as fixed":"Send answer",onclick:async()=>{ if(await save([{op:"glitchDecide",id:g.id,status:st,from:g.status,text:t.value.trim()}])){ closeDlg(); toast(ok?"Marked as fixed":"Answer sent"); } }}),cancelBtn()]); t.focus();
  }
  const undo=g=>async()=>{ if(await save([{op:"glitchDecide",id:g.id,status:"new",from:g.status}])) toast("Back to waiting"); };
  const again=g=>async()=>{ if(await save([{op:"glitchAgain",id:g.id}])) toast("Sent back to be looked at"); };
  function row(g){
    const j=judge(), st=ST[g.status]||ST.new, me=isMine(g), wait=g.status==="new", dir=lvl()>=2;
    return el("div",{class:"row req"+(me?" lookok":"")},el("div",{class:"grow"},el("div",{class:"small muted",text:[!me&&g.by,"Glitch",g.page,shortDate(dayKey(new Date(g.at)))].filter(Boolean).join(" · ")}),el("div",{class:"label",text:g.text}),
        dir&&(g.device||g.err)&&el("div",{class:"small muted",text:[g.device,g.err&&"The browser said: "+g.err].filter(Boolean).join(". ")}),
        g.reply&&el("div",{class:"say"+(j?" me":"")},el("b",{text:first(g.decidedBy)+": "}),g.reply)),
      el("div",{class:"tags"},wait&&g.stop&&el("span",{class:"tag fail",text:me?"You’re stuck":"They’re stuck"}),wait&&g.again>0&&el("span",{class:"tag warn",text:"Still happening"}),!(j&&wait)&&el("span",{class:"tag "+st[0],text:st[1]})),
      el("div",{class:"acts"},j&&wait&&[btn(g,"Fixed",()=>answer(g,"fixed")),btn(g,"Nothing wrong",()=>answer(g,"no"),"ghost")],
        me&&!wait&&!g.told&&btn(g,"Got it",()=>save([{op:"glitchTold",id:g.id}])),me&&!wait&&btn(g,"Still happening",again(g),"ghost"),j&&!wait&&!me&&btn(g,"Undo",undo(g),"quiet"),
        me&&wait&&btn(g,"Remove",()=>remove(g),"quiet")));
  }
  function remove(g){ openDlg("Remove this report?",el("p",{class:"lookok",text:g.text}),[el("button",{class:"btn danger",type:"button",text:"Remove",onclick:async()=>{ closeDlg(); await save([{op:"glitchDel",id:g.id}]); }}),cancelBtn()]); }
  const sheet=(L,none)=>el("div",{class:"sheet"},L.length?L.map(row):emptyRow(none));
  const older=(t,k,L)=>L.length>0&&el("details",{class:"donebox","data-k":k},el("summary",{text:t+" ("+L.length+")"}),sheet(L,""));
  const copy=L=>copyText("Glitches in HQ, to fix:\n"+L.map((g,n)=>(n+1)+". "+g.text+"\n   Page: "+g.page+(g.stop?"\n   They can’t carry on until it’s fixed":"")+(g.again?"\n   Still happening after a fix":"")+"\n   When: "+new Date(g.at).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})+(g.device?"\n   On: "+g.device:"")+(g.err?"\n   The browser said: "+g.err:"")).join("\n"),"List copied");

  function team(){
    const L=all().filter(isMine), now=L.filter(g=>g.status==="new"||!g.told), done=L.filter(g=>!now.includes(g));
    return [el("h2",{text:"Report a glitch"}),el("p",{class:"muted",text:"Something in HQ not working? Tell us here, or use the button on any page."}),el("div",{class:"bar"},btnTo("Report a glitch",ask,true)),
      el("h3",{class:"ideah",text:"Your reports"}),sheet(now,L.length?"Nothing waiting.":"You haven’t reported anything."),older("Finished","glitchDone",done),el("p",{class:"small muted",text:"Only you and the directors can see your reports."})];
  }
  function boss(){
    const L=open(), by=s=>all().filter(g=>g.status===s);
    return [el("h2",{text:"Glitches"}),el("p",{class:"muted",text:"What the team says isn’t working in HQ."}),el("div",{class:"bar"},btnTo("Report a glitch",ask,true),L.length>0&&btnTo("Copy this list",()=>copy(L))),
      el("h3",{class:"ideah",text:"To look at"}),sheet(L,"No glitches reported."),older("Fixed","glitchFixed",by("fixed")),older("Nothing wrong","glitchNo",by("no"))];
  }
  return {view:()=>lvl()>=2?boss():team(),waiting,news,row,draw};
})();
