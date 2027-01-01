"use strict";
/* ---- Accident book ----
   Everyone signed in can add to it. Only the owner who looks after HQ and the manager can read it, and the server decides that.
   Entries are only fetched when one of those two opens the page. They are never kept on the device and never shown under Problems. */
const Accident=(()=>{
  const RIDDOR="https://www.hse.gov.uk/riddor/types-of-reportable-incidents.htm";
  const WHO=[["me","Me"],["team","Someone else on the team"],["customer","A customer"],["other","Someone else"]], WAS={me:"On the team",team:"On the team",customer:"A customer",other:"Someone else"};
  const OFF=[["","Not known yet"],["none","No time off"],["short","3 days or fewer"],["over3","More than 3 days in a row"],["over7","More than 7 days in a row"]], TOLD=[["","Not decided yet"],["no","No, it didn’t need to be"],["yes","Yes"]];
  const may=()=>!!S.me&&(!!S.me.hols||role()==="M"); /* only what the page shows. The server checks again */
  let list=null, whose="", asking=false, failed=false;
  /* a row of choices, one at a time */
  function pick(label,L,on){ let v=null; const box=el("div",{class:"chips",role:"group","aria-label":label}), draw=()=>box.replaceChildren(...L.map(([k,t])=>el("button",{class:"chip",type:"button","aria-pressed":String(v===k),text:t,onclick:()=>{ v=k; draw(); const b=box.querySelector('[aria-pressed="true"]'); if(b) b.focus(); if(on) on(k); }}))); draw(); return {node:el("div",{class:"f"},el("span",{text:label}),box),get:()=>v,set:k=>{ v=k; draw(); if(on) on(k); }}; }
  const inp=(max,more)=>el("input",Object.assign({type:"text",maxlength:String(max)},more)), big=(max,rows)=>el("textarea",{maxlength:String(max),rows:String(rows||3)});

  function add(){
    if(!needWho(add)) return; const id="acc"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
    const day=el("input",{type:"date",value:today(),max:today(),min:dayKey(daysAgo(400))}), at=el("input",{type:"time"}), place=inp(120), hurt=inp(80,{autocomplete:"off"}), addr=big(300,2), job=inp(80), how=big(2000,4), injury=big(600,2), did=big(1000,2), share=el("input",{type:"checkbox"}), right=el("input",{type:"checkbox"});
    const hurtF=field("Their name",hurt), addrF=field("Their address (leave blank if you don’t know it)",addr), jobF=field("Their job here",job), shareF=el("label",{class:"c"},share,"The person hurt is happy for this to be shared with a safety representative");
    const who=pick("Who was hurt?",WHO,k=>{ hurtF.hidden=k==="me"; addrF.hidden=false; jobF.hidden=shareF.hidden=!(k==="me"||k==="team"); addrF.firstChild.textContent=k==="me"?"Your address (leave blank if HQ has it)":"Their address (leave blank if you don’t know it)"; jobF.firstChild.textContent=k==="me"?"Your job here":"Their job here"; });
    const hosp=pick("Did they go straight to hospital?",[["yes","Yes"],["no","No"]]), people=el("div",{class:"stack",hidden:true},who.node,hurtF,addrF,jobF), body=el("div",{class:"stack",hidden:true},field("What was the injury, and where on the body?",injury),hosp.node);
    hurtF.hidden=addrF.hidden=jobF.hidden=shareF.hidden=true;
    const kind=pick("What are you writing down?",[["accident","Someone was hurt"],["near","A near miss, nobody was hurt"]],k=>{ people.hidden=body.hidden=k!=="accident"; if(k!=="accident") shareF.hidden=true; else shareF.hidden=!["me","team"].includes(who.get()); });
    const wait=el("p",{class:"banner",role:"status",hidden:true,text:"Not saved yet. Keep HQ open until it says it’s saved. An accident isn’t kept on this device if HQ is closed."});
    openDlg("Add to the accident book",[el("p",{class:"muted lookok",text:"Look after the person first. If it’s serious, call 999."}),kind.node,el("div",{class:"two"},field("Which day?",day),field("About what time?",at)),field("Where exactly?",place),people,field("What happened?",how),body,field("What was done about it?",did),shareF,el("label",{class:"c"},right,"This is right, as far as I know"),el("p",{class:"small muted",text:"Only the owner who looks after HQ and the manager can read this. Your name goes on it."}),wait],
     [el("button",{class:"btn",type:"button",text:"Save to the accident book",onclick:async e=>{
        const k=kind.get(), bad=(t,n)=>{ toast(t); if(n) n.focus(); }; if(!k) return bad("Say if someone was hurt."); if(!day.value) return bad("Say which day it happened.",day); if(!at.value) return bad("Say about what time it was.",at); if(!place.value.trim()) return bad("Say where it happened.",place);
        if(k==="accident"){ if(!who.get()) return bad("Say who was hurt."); if(who.get()!=="me"&&!hurt.value.trim()) return bad("Type the name of who was hurt.",hurt); } if(!how.value.trim()) return bad("Say what happened.",how);
        if(k==="accident"){ if(!injury.value.trim()) return bad("Say what the injury was.",injury); if(!hosp.get()) return bad("Say if they went straight to hospital."); } if(!right.checked) return bad("Tick to say it’s right, as far as you know.",right);
        const b=e.currentTarget; b.disabled=true; const slow=setTimeout(()=>{ wait.hidden=false; wait.scrollIntoView({block:"nearest"}); },4000); const r=await save([{op:"accSend",id:id,data:{kind:k,day:day.value,time:at.value,place:place.value.trim(),who:who.get(),hurt:hurt.value.trim(),addr:addr.value.trim(),job:job.value.trim(),how:how.value.trim(),injury:injury.value.trim(),did:did.value.trim(),hosp:hosp.get(),share:share.checked,right:true}}]); clearTimeout(slow); wait.hidden=true; b.disabled=false;
        if(r){ list=null; closeDlg(); toast("Saved to the accident book"); render(true); } }}),cancelBtn()]);
  }

  function load(){ if(asking) return; asking=true; const me=S.me.id; Hub.ask({do:"accidents"}).then(r=>{ asking=false; if(!S.me||S.me.id!==me) return; failed=!r; list=r?r.list:null; whose=r?me:""; if(S.tab==="accidents") render("bg"); }); }
  /* What the law asks next, in plain words */
  function next(a){
    if(a.was||a.kind==="near"||a.told) return ""; if(a.off==="over7") return "Off for more than 7 days in a row because of an accident at work has to be reported to HSE, within 15 days of the accident.";
    if((a.who==="customer"||a.who==="other")&&a.hosp==="yes") return "If they were hurt because of our work and went straight to hospital for treatment, it has to be reported to HSE."; return "";
  }
  const line=(t,v)=>v?el("p",null,el("b",{text:t+": "}),v):null, word=(L,v)=>(L.find(x=>x[0]===v)||L[0])[1];
  function open(a){
    openDlg(a.kind==="near"?"Near miss":"Accident",[line("When",longDate(a.day)+(a.time?", about "+a.time:"")),line("Where",a.place),line("Who was hurt",a.hurt&&a.hurt+(WAS[a.who]?" ("+WAS[a.who].toLowerCase()+(a.job?", "+a.job:"")+")":"")),line("Address",a.addr),el("p",{class:"pre"},el("b",{text:"What happened: "}),a.how),line("Injury",a.injury),line("Straight to hospital",a.hosp==="yes"?"Yes":a.hosp==="no"?"No":""),a.did&&el("p",{class:"pre"},el("b",{text:"What was done: "}),a.did),
      a.kind!=="near"&&!a.was&&(a.who==="me"||a.who==="team")&&line("Can be shared with a safety representative",a.share?"Yes":"No"),el("p",{class:"small muted",text:"Written down by "+(a.by||"someone")+", "+shortDate(dayKey(new Date(a.at)))+" "+time(a.at)+(a.was?". This one was under Problems before HQ had an accident book.":".")}),
      next(a)&&el("p",{class:"banner"},next(a)+" ",el("a",{href:RIDDOR,target:"_blank",rel:"noopener",text:"What HSE says has to be reported"})),
      !a.was&&a.kind!=="near"&&(a.off||a.told||a.more)?[el("h3",{text:"Afterwards"}),line("Time off, or not able to do their normal job",word(OFF,a.off)),line("Reported to HSE",word(TOLD,a.told)+(a.toldOn?", on "+niceDate(a.toldOn):"")+(a.ref?", reference "+a.ref:"")),a.more&&el("p",{class:"pre"},el("b",{text:"Notes: "}),a.more)]:null],
     [!a.was&&a.kind!=="near"&&btnTo("Add what happened afterwards",()=>after(a),true),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true);
  }
  function after(a){
    const sel=(L,v)=>el("select",null,L.map(([k,t])=>el("option",{value:k,text:t,selected:k===(v||"")}))), off=sel(OFF,a.off), told=sel(TOLD,a.told), on=el("input",{type:"date",value:a.toldOn||"",max:today()}), ref=inp(80,{value:a.ref||""}), more=big(2000,3), two=el("div",{class:"two"},field("Which day was it reported?",on),field("Reference number",ref)); more.value=a.more||"";
    const draw=()=>{ two.hidden=told.value!=="yes"; }; told.addEventListener("change",draw); draw();
    openDlg("What happened afterwards",[el("p",{class:"muted",text:"What was first written down can’t be changed. This is kept with it."}),field("Were they off work, or not able to do their normal job?",off),field("Was it reported to HSE?",told),two,field("Anything else (optional)",more)],
     [el("button",{class:"btn",type:"button",text:"Save",onclick:async()=>{ if(await save([{op:"accAfter",id:a.id,v:a.v||0,data:{off:off.value,told:told.value,toldOn:on.value,ref:ref.value.trim(),more:more.value.trim()}}])){ list=null; closeDlg(); toast("Saved"); render(true); } }}),btnTo("Back",()=>open(a))]);
  }
  function view(){
    const out=[el("h2",{text:"Accident book"}),el("p",{class:"muted",text:"If someone is hurt here, or nearly was, write it down the same day."}),el("div",{class:"bar"},el("span",{class:"lookok"},btnTo("Add to the accident book",add,true)))];
    if(!may()) return out.concat(el("p",{class:"muted",text:"Only the owner who looks after HQ and the manager can read what’s in it."}));
    if(whose!==S.me.id){ list=null; failed=false; } if(!list&&!failed) load();
    if(!list) return out.concat(el("p",{class:"muted",text:failed?"Couldn’t open the accident book. Check the connection.":"Opening the accident book…"}),failed?btnTo("Try again",()=>{ failed=false; render(true); }):null);
    return out.concat(section("What’s been written down",list.length,list.map(a=>el("button",{class:"row wrap",type:"button",onclick:()=>open(a)},el("span",{class:"grow"},el("span",{class:"label",text:shortDate(a.day)+(a.place?", "+a.place:"")}),el("span",{class:"small muted",style:"display:block",text:[a.hurt,cut(a.how)].filter(Boolean).join(": ")})),a.kind==="near"?el("span",{class:"tag plain",text:"Near miss"}):next(a)?el("span",{class:"tag warn",text:"May need reporting"}):null)),"Nothing has been written down."),
      el("p",{class:"small muted",text:"Only you two can read this. It isn’t in the EHO inspection pack. Keep each entry for at least 3 years."}));
  }
  const cut=t=>{ t=String(t||""); return t.length>90?t.slice(0,88)+"…":t; };
  return {add,view,may,forget:()=>{ list=null; whose=""; failed=false; }};
})();
