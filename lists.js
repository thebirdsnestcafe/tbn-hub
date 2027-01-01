"use strict";
/* ---- Edit the checklists, and turn parts of HQ on or off ----
   Only for the one person who looks after HQ (S.me.hols). The server checks that again for every change (checkSave and partSet in owner.js).
   A record that is already filled in keeps the words it was ticked under. */
const Lists=(()=>{
  let at="open"; const may=()=>!!(S.me&&S.me.hols);
  const groups=()=>QLISTS.map(l=>[l,CK[l]]).concat(EXTRA.map(l=>[l,"Foods: "+CK[l].toLowerCase()]),[["delivery","Delivery questions"],["mq","Monthly review questions"]],PERIODIC);
  const food=()=>EXTRA.includes(at), items=()=>checkList().filter(c=>c.list===at), HINT={clean:"Start each job with its area, like “Coffee bar: ”, so it goes in the right part of the list.",close:"Start each job with its area, like “Coffee bar: ”, so it goes in the right part of the list."};
  const put=(c,data)=>saveDoc("checks",c&&c.id,Object.assign({list:at},data),c&&!c.starter?{exists:true}:null);
  function word(c){
    const t=el("textarea",{maxlength:"400",rows:"3"}); t.value=c?c.text:"";
    openDlg(c?"Change the words":food()?"Add a food":"Add a job",[field(food()?"Food":"What should staff check?",t),HINT[at]&&el("p",{class:"small muted",text:HINT[at]}),c&&el("p",{class:"small muted",text:"Days already filled in keep the old words."})],
      [el("button",{class:"btn",type:"button",text:c?"Save":"Add it",onclick:async()=>{ const v=t.value.trim(); if(!v){ toast("Type what should be checked."); t.focus(); return; } if(c&&v===c.text) return closeDlg(); if(await put(c,{text:v})){ closeDlg(); toast(c?"Changed":"Added"); } }}),cancelBtn()]); t.focus();
  }
  /* The whole list is numbered again, so the order is the same on every device */
  async function move(c,by){
    const L=items(), i=L.findIndex(x=>x.id===c.id), j=i+by; if(j<0||j>=L.length) return; L.splice(j,0,L.splice(i,1)[0]);
    if(await save(L.map((x,n)=>({op:x.starter?"set":"merge",col:"checks",id:x.id,data:x.starter?{list:at,text:x.text,pos:n+1}:{pos:n+1}})))){ const b=[...document.querySelectorAll("#main [data-move]")].find(x=>x.dataset.move===c.id+(by<0?"u":"d")); if(b&&!b.disabled) b.focus(); }
  }
  const drop=c=>confirmDlg(food()?"Remove this food?":"Remove this job?",c.text+" It stops appearing from now on. Days already filled in keep it.","Remove",()=>c.starter?saveDoc("checks",c.id,{list:at,text:c.text,hidden:true}):delDoc("checks",c.id));
  function view(){
    const G=groups(); if(!G.some(g=>g[0]===at)) at="open"; const L=items(), name=G.find(g=>g[0]===at)[1], gone=S.checks.filter(c=>c.hidden&&c.list!=="old");
    const b=(t,label,off,fn,k)=>el("button",{class:"btn quiet listmv",type:"button","aria-label":label,"data-move":k,text:t,disabled:off,onclick:fn});
    return [el("h2",{text:"Edit the checklists"}),el("p",{class:"muted",text:"Pick a list, then add, change, move or remove its jobs. It changes on every device straight away. Only you can do this."}),food()&&el("p",{class:"muted"},"Dishes come from the menu, by the checks ticked on each one. Foods you add here are extra, such as sausages. ",DishChecks.button()),
      el("div",{class:"chips",role:"group","aria-label":"Which list"},G.map(([k,t])=>el("button",{class:"chip pick",type:"button","aria-pressed":String(k===at),text:t,onclick:()=>{ at=k; render(); }}))),
      section(name,L.length,L.map((c,i)=>el("div",{class:"row wrap listrow"},el("span",{class:"grow",text:c.text}),el("span",{class:"listacts"},b("↑","Move up: "+c.text,i===0,()=>move(c,-1),c.id+"u"),b("↓","Move down: "+c.text,i===L.length-1,()=>move(c,1),c.id+"d"),
        el("button",{class:"btn ghost",type:"button","aria-label":"Change: "+c.text,text:"Change",onclick:()=>word(c)}),el("button",{class:"btn quiet",type:"button","aria-label":"Remove: "+c.text,text:"Remove",onclick:()=>drop(c)})))),"Nothing on this list yet.",btnTo(food()?"Add a food":"Add a job",()=>word(null),true)),
      gone.length>0&&el("div",{class:"bar"},el("button",{class:"btn quiet",type:"button",text:"Bring back removed starter checks ("+gone.length+")",onclick:async()=>{ if(await save(gone.map(c=>({op:"del",col:"checks",id:c.id})))) toast("They’re back"); }}))].filter(Boolean);
  }

  /* ---------- the switches, in Set-up ---------- */
  function parts(){
    if(!may()) return []; const others=todos().filter(t=>!t.done&&t.area!=="home"&&!(S.team.find(m=>m.id===t.who&&m.role==="Director")||t.who==="role:Director")).length;
    const row=(id,name,say,ask)=>{ const on=partOn(id), set=async v=>{ if(await save([{op:"partSet",id:id,on:v}])) toast(name+(v?" is on":" is off")); };
      return el("div",{class:"row"},el("span",{class:"grow"},el("span",{class:"label",text:name}),el("span",{class:"small muted",style:"display:block",text:say})),el("label",{class:"sw"},el("input",{type:"checkbox",role:"switch",checked:on,"aria-label":name,onchange:e=>{ if(e.target.checked||!ask) return set(e.target.checked); e.target.checked=true; confirmDlg("Turn it off?",ask,"Turn it off",()=>set(false)); }}),el("span"))); };
    return [el("h2",{text:"For the whole café"}),el("p",{class:"muted",text:"Turn parts of HQ on or off for everyone. Turning something off only hides it. Nothing is deleted, and it all comes back when you turn it on. Only you can change these."}),
      el("div",{class:"sheet"},row("board","Noticeboard","Notices for the team. Urgent notices still come up when this is off."),
        row("tuesday","Tuesday report","Last week’s sales and roughly what to prep, for chefs, managers and directors. Never any money. It’s under Prep."),
        row("todos","To-do list for the team","Jobs for managers, chefs and the team. Directors always keep theirs.",others?"There "+(others===1?"is 1 open job":"are "+others+" open jobs")+" for other people. They’ll stop seeing "+(others===1?"it":"them")+" until you turn this back on.":""))];
  }
  return {view,parts,may};
})();
