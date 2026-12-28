"use strict";
/* ---- Ideas for HQ ----
   Everyone can suggest something that would make HQ better, and see the answer. One person answers them. An approved idea only goes on a list to be built.
   Who is sent which ideas, and who may answer, is decided by the server. */
const Ideas=(()=>{
  const ST={new:["warn","Waiting for an answer"],yes:["ok","Approved"],no:["plain","Not this time"],built:["ok","It’s in HQ now"]};
  const all=()=>Object.keys(S.ideas||{}).map(id=>Object.assign({id:id},S.ideas[id])).sort((a,b)=>b.at-a.at), first=n=>String(n||"").split(" ")[0];
  const judge=()=>!!(S.me&&S.me.hols), isMine=i=>!!S.me&&i.byId===S.me.id;
  const waiting=()=>judge()?all().filter(i=>i.status==="new").reverse():[], news=()=>all().filter(i=>isMine(i)&&i.status!=="new"&&!i.told);
  const btn=(i,t,fn,cls)=>el("button",{class:"btn "+(cls||""),type:"button",text:t,"aria-label":t+": "+i.text,onclick:fn});
  const set=(i,st,said)=>async()=>{ if(await save([{op:"ideaDecide",id:i.id,status:st,from:i.status}])) toast(said); };

  function ask(){
    const t=el("textarea",{maxlength:"500",rows:"4"}), w=el("textarea",{maxlength:"500",rows:"2"});
    openDlg("Suggest an idea",[el("p",{class:"muted",text:"What would make HQ easier or better to use?"}),field("Your idea",t),field("Why would it help? (optional)",w)],
      [el("button",{class:"btn",type:"button",text:"Send idea",onclick:async e=>{ if(!t.value.trim()){ toast("Type your idea first."); t.focus(); return; } const b=e.currentTarget; b.disabled=true;
        const r=await save([{op:"ideaSend",data:{text:t.value.trim(),why:w.value.trim()}}]); b.disabled=false; if(r){ closeDlg(); toast("Sent. You’ll see the answer here."); } }}),cancelBtn()]); t.focus();
  }
  function answer(i,st){
    const yes=st==="yes", t=el("textarea",{maxlength:"500"});
    openDlg(yes?"Approve this idea?":"Not this time?",[el("p",null,el("b",{text:first(i.by)+": "}),i.text),field(yes?"Add a note (optional)":"Why? (optional, but it helps)",t),el("p",{class:"small muted",text:yes?"It goes on your list to build. Nothing in HQ changes yet.":first(i.by)+" will see your answer."})],
      [el("button",{class:"btn",type:"button",text:yes?"Approve":"Send answer",onclick:async()=>{ if(await save([{op:"ideaDecide",id:i.id,status:st,from:i.status,text:t.value.trim()}])){ closeDlg(); toast(yes?"On your list to build":"Answer sent"); } }}),cancelBtn()]); t.focus();
  }
  function row(i){
    const j=judge(), st=ST[i.status]||ST.new, me=isMine(i);
    return el("div",{class:"row req"},el("div",{class:"grow"},el("div",{class:"small muted",text:[!me&&i.by,"Idea for HQ",shortDate(dayKey(new Date(i.at)))].filter(Boolean).join(" · ")}),el("div",{class:"label",text:i.text}),i.why&&el("div",{class:"small",text:"Why: "+i.why}),
        i.reply&&el("div",{class:"say"+(j?" me":"")},el("b",{text:first(i.decidedBy)+": "}),i.reply)),
      el("div",{class:"tags"},!(j&&i.status==="new")&&el("span",{class:"tag "+st[0],text:st[1]})),
      el("div",{class:"acts"},j&&i.status==="new"&&[btn(i,"Approve",()=>answer(i,"yes")),btn(i,"Not this time",()=>answer(i,"no"),"ghost")],
        j&&i.status==="yes"&&[btn(i,"Mark as built",set(i,"built",first(i.by)+" will see it’s in HQ"),"ghost"),btn(i,"Undo",set(i,"new","Back to waiting"),"quiet")],
        j&&i.status==="no"&&btn(i,"Undo",set(i,"new","Back to waiting"),"quiet"),j&&i.status==="built"&&btn(i,"Not built yet",set(i,"yes","Back on your list"),"quiet"),
        me&&i.status!=="new"&&!i.told&&btn(i,"Got it",()=>save([{op:"ideaTold",id:i.id}])),
        me&&i.status==="new"&&btn(i,"Remove",()=>confirmDlg("Remove this idea?",i.text,"Remove",()=>save([{op:"ideaDel",id:i.id}])),"quiet")));
  }
  const sheet=(L,none,art)=>el("div",{class:"sheet"},L.length?L.map(row):art?Art.row(art,none):emptyRow(none));
  const older=(t,k,L)=>L.length>0&&el("details",{class:"donebox","data-k":k},el("summary",{text:t+" ("+L.length+")"}),sheet(L,""));
  const copy=L=>copyText("Approved ideas for HQ, to build:\n"+L.map((i,n)=>(n+1)+". "+i.text+(i.why?"\n   Why: "+i.why:"")+(i.reply?"\n   Note: "+i.reply:"")).join("\n"),"List copied");

  function team(){
    const L=all().filter(isMine), now=L.filter(i=>i.status==="new"||i.status==="yes"||!i.told), done=L.filter(i=>!now.includes(i)), reqs=NAV[0][2].find(t=>t[0]==="requests");
    return [el("h2",{text:"Suggest an idea"}),el("p",{class:"muted",text:"Something in HQ annoying, missing or slow? Say what would make it better."}),el("div",{class:"bar"},btnTo("Suggest an idea",ask,true)),
      el("h3",{class:"ideah",text:"Your ideas"}),sheet(now,L.length?"Nothing waiting.":"You haven’t suggested anything yet.",L.length?"":"art-two"),older("Finished","ideaDone",done),
      reqs&&mayOpen(reqs)&&el("p",{class:"small muted"},"Need something bought, fixed or decided? ",el("button",{class:"btn quiet",type:"button",text:"Use Requests",onclick:()=>go("home","requests")})),
      el("p",{class:"small muted",text:"Only you"+(S.team.filter(m=>m.role==="Director").length===1?" and ":", ")+bosses()+" can see your ideas."})];
  }
  function boss(){
    const L=all(), by=s=>L.filter(i=>i.status===s), yes=by("yes"), j=judge();
    return [el("h2",{text:"Ideas from the team"}),!j&&!S.me.look&&el("div",{class:"bar"},btnTo("Suggest an idea",ask,true)),el("h3",{class:"ideah",text:"Waiting for an answer"}),sheet(by("new").reverse(),"No ideas waiting.","art-two"),
      el("h3",{class:"ideah",text:"Approved, to build"}),sheet(yes,"Nothing approved yet."),j&&yes.length>0&&el("div",{class:"bar"},btnTo("Copy this list",()=>copy(yes))),
      older("In HQ now","ideaBuilt",by("built")),older("Not this time","ideaNo",by("no")),el("p",{class:"small muted",text:"The team only ever see their own ideas."})];
  }
  return {view:()=>lvl()>=2?boss():team(),waiting,news,row};
})();
