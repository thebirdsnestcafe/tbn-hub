"use strict";
/* ---- Changes that wait for approval ----
   For a director whose sign-in is set that way: what they save is sent to a full director first, and nothing changes until it is approved. The rules live on the server, in src/waits.js.
   This is the card on the home page for both of them, and the box that shows what it was and what it would become. */
const Waits=(()=>{
  const first=n=>String(n||"").split(" ")[0], asks=()=>!!(S.me&&S.me.asks), boss=()=>first((S.team.find(m=>m.role==="Director"&&!m.look&&m.pinHash)||{}).name)||"a director", mayAnswer=()=>lvl()>=2&&!S.me.look&&!S.view;
  const all=()=>Object.keys(S.waits||{}).map(id=>Object.assign({id:id},S.waits[id])), waiting=()=>all().filter(x=>x.status==="waiting").sort((a,b)=>a.at-b.at);
  const news=()=>S.me&&asks()?all().filter(x=>x.byId===S.me.id&&(x.status==="yes"||x.status==="no")&&x.decidedAt>Date.now()-7*864e5).sort((a,b)=>b.decidedAt-a.decidedAt):[];
  const WHAT={todos:"job",requests:"request",gear:"equipment",suppliers:"supplier",files:"document",ingredients:"ingredient",recipes:"recipe"}, DOES={add:"Add a new ",change:"Change a ",remove:"Remove a "};
  const kind=x=>x.col==="requests"?"Answer a request":(DOES[x.what]+(WHAT[x.col]||"record")).replace(/ a (equipment)/," $1").replace("new equipment","equipment").replace(/ a (ingredient)/," an $1");
  const stamp=ms=>shortDate(dayKey(new Date(ms)))+", "+time(ms), up=t=>t.replace(/^./,c=>c.toUpperCase());
  const val=(v,s)=>!v?(s?"nothing":"Nothing"):(!isNaN(parseFloat(v))&&/^[\d.]+$/.test(v))&&s==="£"?money(parseFloat(v)):String(v).replace(/\b\d{4}-\d\d-\d\d\b/g,k=>niceDate(k));
  /* One line for each thing that would change. Every word is shown: nothing is cut short on the way to an approval. */
  const lines=x=>(x.say||[]).map(d=>el("div",{class:"wline"},el("div",{class:"small muted",text:up(d.f)}),x.what==="change"&&!/^also /.test(d.f)&&(d.a||x.col!=="recipes")&&!/^(history|reply)$/.test(d.f)&&el("div",{class:"wwas pre"},el("b",{text:"Was: "}),val(d.a,d.money&&"£")),el("div",{class:"pre"},x.what==="change"&&el("b",{text:"Now: "}),val(d.b,d.money&&"£"))));
  const more=x=>x.what==="remove"?"It would be taken out of HQ.":(x.say||[]).filter(d=>d.b!==x.name).slice(0,3).map(d=>{ const v=val(d.b,d.money?"£":"n"); return up(d.f)+(v.length>40?"":": "+v); }).join(" · ")+(x.say.length>3?" and "+(x.say.length-3)+" more":"");
  function open(x){
    x=all().find(y=>y.id===x.id)||x; const can=mayAnswer()&&x.status==="waiting", mine=x.byId===S.me.id, wait=x.status==="waiting";
    openDlg(kind(x),[el("p",null,el("b",{text:x.name})),el("p",{class:"small muted",text:"Sent by "+(mine?"you":x.by)+", "+stamp(x.at)+". "+(wait?"Nothing has changed yet.":(x.status==="yes"?"Approved":"Turned down")+" by "+first(x.decidedBy)+", "+stamp(x.decidedAt)+".")}),
      x.what==="remove"?el("p",{class:"banner",text:"This would be taken out of HQ."}):el("div",{class:"wlist"},lines(x)),x.note&&el("p",null,el("b",{text:first(x.decidedBy)+": "}),x.note)],
      [can&&el("button",{class:"btn",type:"button",text:"Approve",onclick:()=>yes(x)}),can&&el("button",{class:"btn ghost",type:"button",text:"Say no",onclick:()=>no(x)}),wait&&mine&&el("button",{class:"btn ghost",type:"button",text:"Take it back",onclick:()=>back(x)}),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})]);
  }
  async function yes(x){ if(await save([{op:"waitDecide",id:x.id,v:x.v,yes:true}])){ closeDlg(); toast("Approved. It’s changed now."); } else if($("dlg").open&&S.waits[x.id]&&S.waits[x.id].v!==x.v) { const t=toastBox.textContent; open(x); toast(t); } }
  function no(x){ const t=el("textarea",{maxlength:"500"}); openDlg("Say no to this?",[el("p",null,el("b",{text:x.name})),field("Why? "+first(x.by)+" will see this",t)],[el("button",{class:"btn",type:"button",text:"Send the answer",onclick:async()=>{ if(!t.value.trim()){ toast("Say why, so "+first(x.by)+" knows."); t.focus(); return; } if(await save([{op:"waitDecide",id:x.id,v:x.v,yes:false,note:t.value.trim()}])){ closeDlg(); toast("Turned down. Nothing changed."); } }}),el("button",{class:"btn ghost",type:"button",text:"Back",onclick:()=>open(x)})]); t.focus(); }
  async function back(x){ if(await save([{op:"waitBack",id:x.id}])){ closeDlg(); toast("Taken back"); } }
  const row=x=>el("button",{class:"row waitrow",type:"button",onclick:()=>open(x)},el("span",{class:"grow"},el("div",{class:"small muted",text:[x.byId!==S.me.id&&x.by,kind(x),stamp(x.at)].filter(Boolean).join(" · ")}),el("span",{class:"label",text:x.name}),el("div",{class:"small",text:x.status==="no"&&x.note?first(x.decidedBy)+": "+x.note:more(x)})),
    x.status!=="waiting"&&el("span",{class:"tag "+(x.status==="yes"?"ok":"fail"),text:x.status==="yes"?"Approved":"Turned down"}),el("span",{class:"chev","aria-hidden":"true",text:"›"}));
  function list(){ openDlg("Changes to approve",[el("div",{class:"sheet"},waiting().map(row))],[el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})]); }
  /* For whoever approves: what to answer. The other side: what is waiting, and the answers from the last week. */
  function card(){
    if(!S.me||lvl()<2) return null; const W=waiting().filter(x=>!asks()||x.byId===S.me.id), N=news(); if(!W.length&&!N.length&&!asks()) return null;
    return el("section",{class:"card waitcard"},el("div",{class:"cardh"},el("h3",{text:asks()?"Waiting for "+boss():"Changes to approve"}),W.length>0&&el("span",{class:"count",text:String(W.length)})),
      W.length?W.slice(0,5).map(row):emptyRow(asks()?"Nothing is waiting. Anything you change goes to "+boss()+" to approve first.":"Nothing is waiting."),N.length>0&&el("details",{class:"donebox","data-k":"waits",open:N.some(x=>x.status==="no")},el("summary",{text:"Answered this week ("+N.length+")"}),N.slice(0,10).map(row)),
      W.length>5&&el("div",{class:"cardf"},btnTo("See all "+W.length,list)));
  }
  /* A small mark beside something with a change waiting, so it doesn't look as if the save was lost */
  const tag=(col,id)=>lvl()>=2&&waiting().some(x=>x.col===col&&x.item===id)?el("span",{class:"tag plain",text:"Change waiting"}):null;
  /* The page that sent it says “Saved” first, so this comes just after and takes its place */
  const sent=()=>setTimeout(()=>toast("Sent to "+boss()+" to approve. Nothing changes until then."),30);
  return {card,tag,sent,open,list,waiting,news,asks,boss,kind,mayAnswer};
})();
