"use strict";
/* ---- The EHO inspection page ----
   One place for whatever an inspector asks for: the PDF, the file Google makes each month, and what still needs putting right.
   Chefs, managers and directors only. The server refuses everyone else, whatever this page shows. */
const EhoPage=(()=>{
  let info=null, forWho="", asking=false, url=null, failed=false; const key=()=>(S.me?S.me.id:"")+"/"+(S.practice?1:0)+"/"+(S.as||"");
  const drop=()=>{ if(url) URL.revokeObjectURL(url); url=null; }, vals=o=>Object.keys(o||{}).map(id=>Object.assign({id:id},o[id])), size=b=>b>1048576?(b/1048576).toFixed(1)+" MB":Math.max(1,Math.round(b/1024))+" KB";
  async function load(q){ const k=key(), r=await Hub.ask(Object.assign({do:"eho"},q)); if(k!==key()) return null; failed=!r; if(r){ info=r; forWho=k; } return r; }
  /* Everything the list and the PDF are worked out from */
  function facts(){ const closed={}; Object.values(S.signoffs).forEach(s=>{ if(s.kind==="day") closed[s.day]=1; }); const recent={}; for(const k in S.days) if(k>=dayKey(daysAgo(35))) recent[k]=S.days[k];
    return {today:today(),plan:vals(S.plan),files:info.docs||fileList(),gear:vals(S.gear),suppliers:Inspect.suppliers(Object.values(S.suppliers),S.ingredients),team:S.team,training:info.training,dishes:allergenItems(),unclosed:Inspect.unsigned(recent,closed,addDays(today(),-28),today()),open:Inspect.open(recent)}; }
  /* for the PDF: the facts, and what was removed or opened again between those dates */
  async function about(from,to){ const r=await load({from:from,to:to}); return r?{facts:facts(),trail:r.trail}:null; }
  const month=m=>keyDate(m+"-01").toLocaleDateString("en-GB",{month:"long",year:"numeric"});

  async function openFile(f){
    drop(); const title="Inspection pack, "+month(f.m), box=el("div",{role:"status"},el("p",{class:"muted",text:"Fetching it from Google Drive…"}));
    openDlg(title,box,[el("button",{class:"btn quiet",type:"button",text:"Close",onclick:()=>{ closeDlg(); drop(); }})]); $("dlg").addEventListener("close",drop,{once:true});
    const r=await Hub.ask({do:"ehoFile",month:f.m}); if(!box.isConnected) return; if(!r){ box.replaceChildren(el("p",{text:"It couldn’t be opened. Close this and try again, or make a new pack."})); return; }
    const b=Uint8Array.from(atob(r.data),c=>c.charCodeAt(0)), F=new File([b],r.name,{type:r.type}); url=URL.createObjectURL(F); const share=matchMedia("(pointer:coarse)").matches&&navigator.canShare&&navigator.canShare({files:[F]});
    box.replaceChildren(el("p",{class:"muted",text:f.pages+" pages, "+size(b.length)+". To print it, open it first."}),el("div",{class:"bar"},el("a",{class:"btn",href:url,download:r.name,text:"Download"}),share?el("button",{class:"btn ghost",type:"button",text:"Open or share",onclick:()=>navigator.share({files:[F]}).catch(()=>{})}):el("a",{class:"btn ghost",href:url,target:"_blank",text:"Open in a new tab"})));
  }
  function sendDlg(){
    const n=info&&info.to, now=today().slice(0,7), sel=el("select",null,[0,1,2,3].map(i=>{ let k=monthOf(today()); for(let j=0;j<i;j++) k=monthOf(addDays(k,-1)); k=k.slice(0,7); return el("option",{value:k,text:month(k)+(k===now?" so far":""),selected:i===1}); })), say=el("p",{class:"small",role:"status"});
    const go=el("button",{class:"btn",type:"button",text:n?"Make it and email it":"Make it",onclick:async()=>{ go.disabled=true; say.textContent="Google is making it. This can take a minute…"; const m=sel.value, r=await Hub.ask({do:"ehoSend",month:m}); go.disabled=false; say.textContent=""; if(!r) return; info=Object.assign({},r); forWho=key(); if(go.isConnected) closeDlg(); toast(r.sent?"Made and emailed":"Made. No email was sent."); render(); }});
    openDlg("Make a month’s inspection pack",[el("p",{class:"muted",text:"Google does this on the 1st of each month. Use this if you need one sooner, or if records were added late. It replaces the one kept for that month."}),field("Month",sel),el("p",{class:"small muted",text:n?"It goes to the "+(n===1?"address":n+" addresses")+" under Business, Set-up, Email alerts.":"No email address is set, so it will only be kept here. Add one under Business, Set-up, Email alerts."}),say],[go,cancelBtn()]);
  }
  const may=tab=>NAV.some(g=>g[2].some(t=>t[0]===tab&&mayOpen(t))); /* no button to a page this person can’t open */
  const WORD={ok:"Ready",warn:"Check",fail:"To sort"};
  function row(x){ return el("div",{class:"row wrap"},el("div",{class:"grow"},el("div",{class:"label",text:x.name}),el("div",{class:"small muted",text:x.say})),el("span",{class:"tag "+x.s,text:WORD[x.s]}),may(x.go[1])&&el("button",{class:"btn "+(x.s==="ok"?"quiet":"ghost"),type:"button","aria-label":x.act+": "+x.name,text:x.act,onclick:()=>go(...x.go)})); }
  function view(){
    if(!sees("eho")) return [el("p",{class:"muted",text:"Ask a chef, manager or director to open this."})];
    if(forWho!==key()&&!asking&&!failed){ info=null; asking=true; load().finally(()=>{ asking=false; if(S.tab==="records") render("bg"); }); }
    const out=[el("div",{class:"head"},el("h2",{text:"EHO inspection"})),el("p",{class:"muted",text:"If an inspector comes in, start here. Make a pack for any dates, or open a month that’s ready."}),el("div",{class:"bar"},btnTo("Make an inspection pack",()=>Rep.dlg(),true))];
    if(forWho!==key()){ out.push(failed?el("p",{class:"banner"},"The rest of this page couldn’t be loaded. ",btnTo("Try again",()=>{ failed=false; render(); })):el("p",{class:"muted",role:"status",text:"Getting the list…"})); return out; }
    const L=Inspect.ready(facts()), todo=L.filter(x=>x.s!=="ok").sort((a,b)=>(a.s==="fail"?0:1)-(b.s==="fail"?0:1)), done=L.filter(x=>x.s==="ok"), F=info.files, dir=lvl()>1&&!S.me.look;
    out.push(section("Monthly inspection packs",null,F.map(f=>el("div",{class:"row wrap"},el("div",{class:"grow"},el("div",{class:"label",text:month(f.m)}),el("div",{class:"small muted",text:f.pages+" pages, "+f.days+(f.days===1?" day":" days")+" of records. Made "+niceDate(dayKey(new Date(f.at)))})),el("button",{class:"btn ghost",type:"button","aria-label":"Open the pack for "+month(f.m),text:"Open",onclick:()=>openFile(f)}))),S.practice?"Practice has no monthly packs.":"The first one will show here on the 1st of the month, with the whole month before it.",dir&&!S.practice?btnTo(F.length?"Make one again":"Make one now",sendDlg):null),
      dir&&!S.practice&&!info.to?el("p",{class:"banner"},"No email address is set, so the monthly pack won’t be emailed. ",btnTo("Add one",()=>go("biz","setup"))):null,
      section("Still to sort",todo.length,todo.map(row),"Nothing. You’re ready."),section("Ready to show",done.length,done.map(row),"Nothing yet."),
      el("p",{class:"small muted",text:"Staff sickness records stay private and aren’t on this page or in the pack."}));
    return out.filter(Boolean);
  }
  return {view,about};
})();
