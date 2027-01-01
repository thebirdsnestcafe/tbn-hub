"use strict";
/* ---- The menu and the prep sheet ----
   If a dish is on the menu, it's on the prep sheet. Nothing is copied: each dish on the sheet says which menu dishes it is for (rids), and what shows is worked out from what is on the menu now.
   So however a dish goes on or comes off, the sheet follows, and its jobs are still there when it comes back. "none" lists the menu dishes with nothing to prep, such as toast.
   A dish on the sheet that isn't for anything on the menu, such as Sides, always shows, as it did before. */
const PrepMenu=(()=>{
  const sheet=()=>S.prepSheet, none=()=>sheet()&&sheet().none||[], rids=g=>g.rids||[], called=r=>r.menuName||r.name, may=()=>lvl()>=1&&!(S.me&&S.me.look);
  const on=id=>{ const r=recById(id); return r&&onMenu(r)&&!none().includes(id)?r:null; }, groupOf=id=>sheet().dishes.find(g=>rids(g).includes(id));
  /* A day that has gone keeps what was marked on it, and never gains a dish that went on the menu later */
  const shows=(g,k,marked)=>!rids(g).length||(k<today()&&marked(g))||rids(g).some(id=>{ const r=on(id); return r&&!(k<today()&&r.menuDay>k); });
  const loose=()=>sheet()?S.recipes.filter(r=>onMenu(r)&&!none().includes(r.id)&&!groupOf(r.id)).sort((a,b)=>called(a).localeCompare(called(b))):[];
  const plain=(which,L)=>L.map(g=>({id:g.id,name:g.name,head:!!g.head,rids:rids(g),items:g.items.map(i=>i.t||i)}));
  /* change is given a copy of the sheet to alter. v is the sheet as it was when the box was opened */
  async function put(v,change,said){ const s=sheet(), d={shops:plain("shops",s.shops),dishes:plain("dishes",s.dishes),none:[...none()]}; change(d); if(!await save([{op:"prepSave",v:v,data:d}])) return false; if(said) toast(said); return true; }
  const leaveOff=(ids,said)=>put(sheet().v,d=>{ d.none=[...new Set([...d.none,...ids])]; },said);
  const bring=(ids,said)=>put(sheet().v,d=>{ d.none=d.none.filter(x=>!ids.includes(x)); },said);

  /* ---------- what is there to prep? ---------- */
  const heads=()=>{ let h=""; return sheet().dishes.map(g=>{ if(g.head) h=g.name; return h; }); }, low=t=>String(t||"").trim().toLowerCase();
  const under=(h,s)=>low(h)===low(s)||low(h)===low(Sections.top(s)); /* Breakfast sides go under Breakfast on the sheet */
  /* Only ever a suggestion, picked in the box for someone to look at: every word of the name on the sheet is in the dish's name, under the same heading */
  function guess(r){ const words=low(r.name+" "+called(r)).split(/[^a-z0-9]+/), H=heads(); return sheet().dishes.find((g,i)=>!g.head&&!rids(g).some(on)&&(!r.section||!H[i]||under(H[i],r.section))&&low(g.name).split(/[^a-z0-9]+/).filter(Boolean).every(w=>words.includes(w))); }
  function place(dishes,section){ const own=dishes.findIndex(g=>g.head&&low(g.name)===low(section)), at=own>=0?own:dishes.findIndex(g=>g.head&&under(g.name,section)); if(at<0) return dishes.length; let i=at+1; while(i<dishes.length&&!dishes[i].head) i++; return i; }
  function ask(r){
    const v=sheet().v, hit=guess(r), G=sheet().dishes.filter(g=>!g.head), sel=el("select",null,el("option",{value:"",text:"No, it needs its own jobs"}),G.map(g=>el("option",{value:g.id,text:"Yes, as "+g.name}))), name=el("input",{type:"text",maxlength:"40",value:called(r).slice(0,40)}), jobs=el("textarea",{rows:"6"}), has=el("p",{class:"muted"}), own=el("div",{class:"stack"},field("Name on the prep sheet",name),field("Prep jobs, one on each line",jobs));
    const draw=()=>{ const g=G.find(x=>x.id===sel.value); own.hidden=!!g; has.hidden=!g; if(g) has.textContent=g.items.length?"Its jobs: "+g.items.map(i=>i.t).join(", ")+".":"No jobs are listed under "+g.name+" yet."; }; sel.value=hit?hit.id:""; sel.addEventListener("change",draw); draw();
    const keep=async()=>{ const L=jobs.value.split("\n").map(x=>x.trim()).filter(Boolean), gid=sel.value; if(!gid&&!name.value.trim()) return toast("Type a name."); if(!gid&&!L.length) return toast("Type at least one job, or press “Nothing to prep”.");
      if(await put(v,d=>{ d.none=d.none.filter(x=>x!==r.id); d.dishes.forEach(g=>{ g.rids=g.rids.filter(x=>x!==r.id); }); if(gid) d.dishes.find(g=>g.id===gid).rids.push(r.id); else d.dishes.splice(place(d.dishes,r.section),0,{name:name.value.trim(),head:false,rids:[r.id],items:L}); },called(r)+" is on the prep sheet")) closeDlg(); };
    openDlg("What’s there to prep for "+called(r)+"?",[el("p",{class:"muted",text:"It’s on the menu, so it goes on the prep sheet."}),field("Is it on the prep sheet already?",sel),has,own],
      [el("button",{class:"btn",type:"button",text:"Save",onclick:keep}),el("button",{class:"btn ghost",type:"button",text:"Nothing to prep",onclick:async()=>{ if(await leaveOff([r.id],called(r)+" is left off the prep sheet")) closeDlg(); }}),el("button",{class:"btn quiet",type:"button",text:"Not now",onclick:closeDlg})]);
  }
  /* After a dish has been switched on or off. True if this has said so */
  function switched(id,want){
    const r=recById(id); if(!sheet()||!r||onMenu(r)!==want) return false; /* sent for approval, or not here yet */ const n=called(r), g=groupOf(id), left=none().includes(id);
    if(!onMenu(r)){ toast(n+" is off the menu"+(g&&!left&&!rids(g).some(on)?" and the prep sheet":"")); return true; }
    if(left) toast(n+" is on the menu, with nothing to prep"); else if(g) toast(n+" is on the menu and the prep sheet"); else if(may()) ask(r); else toast(n+" is on the menu"); return true;
  }

  /* ---------- on the Prep page ---------- */
  function looseCard(){
    const L=loose(), n=L.length; if(!n) return null;
    return el("details",{class:"card pnew","data-k":"prepnew",open:n<=6},el("summary",null,el("span",{class:"grow",text:"On the menu, no prep jobs yet"}),el("span",{class:"tag warn",text:String(n)})),
      el("div",{class:"plist"},L.map(r=>el("div",{class:"row wrap"},el("span",{class:"grow",text:called(r)}),may()&&btnTo("Add prep jobs",()=>ask(r)),may()&&el("button",{class:"btn quiet",type:"button","aria-label":"Nothing to prep for "+called(r),text:"Nothing to prep",onclick:()=>leaveOff([r.id],called(r)+" is left off the prep sheet")})))),
      may()&&n>6&&el("div",{class:"bar"},el("button",{class:"btn ghost",type:"button",text:"None of these "+n+" need prep",onclick:()=>confirmDlg("Leave all "+n+" off the prep sheet?","They stay on the menu. You can put any of them back under “Change the sheet”.","Leave them off",()=>leaveOff(L.map(r=>r.id),n+" dishes left off the prep sheet"))})));
  }
  /* While the sheet is being changed: what isn't on it now, and why */
  function offCard(edit){
    const off=none().map(recById).filter(r=>r&&onMenu(r)).sort((a,b)=>called(a).localeCompare(called(b))), gone=sheet().dishes.filter(g=>rids(g).length&&!rids(g).some(id=>{ const r=recById(id); return r&&onMenu(r); }));
    return [off.length>0&&section("On the menu, nothing to prep",off.length,off.map(r=>el("div",{class:"row"},el("span",{class:"grow",text:called(r)}),el("button",{class:"btn ghost",type:"button","aria-label":"Put "+called(r)+" back on the prep sheet",text:"Put it back",onclick:async()=>{ if(await bring([r.id],called(r)+" is back on the prep sheet")&&!groupOf(r.id)) ask(r); }})))),
      gone.length>0&&section("Off the menu now",gone.length,gone.map(g=>el("div",{class:"row"},el("span",{class:"grow"},g.name,el("span",{class:"small muted",style:"display:block",text:"Its jobs come back when it’s on the menu again."})),el("button",{class:"btn ghost",type:"button","aria-label":"Change "+g.name,text:"Change",onclick:()=>edit("dishes",g)}))))];
  }
  /* The box for changing one dish: which menu dishes it is for */
  function ticks(g){ const L=g?rids(g).map(id=>[id,recById(id),el("input",{type:"checkbox",checked:true})]):[]; return {node:L.length?el("fieldset",{class:"pfor"},el("legend",{text:"On the sheet while this is on the menu"}),L.map(([,r,c])=>el("label",{class:"c"},c,r?called(r):"A dish that’s been removed"))):null,ids:()=>L.filter(x=>x[2].checked).map(x=>x[0])}; }
  const paperNote=()=>{ const L=loose(); return !L.length?"":L.length<=8?"On the menu, no prep jobs yet: "+L.map(called).join(", "):L.length+" more dishes on the menu have no prep jobs yet"; };
  return {shows,loose,on,rids,none,leaveOff,switched,looseCard,offCard,ticks,paperNote,ask};
})();
