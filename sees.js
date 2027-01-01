"use strict";
/* ---- Who sees what ----
   In Settings, for the one owner who looks after HQ: pick a person, then switch each page on or off for them. Everyone starts with what's normal for their role, and only the differences are kept (src/sees.js).
   The server decides what each person is sent and may save. This draws the switches. The list of them is SEES in shared.js. S.cat is "sees" for everyone, or "sees-" and a person's id. */
const Sees=(()=>{
  const may=()=>!!(S.me&&S.me.hols)&&!S.view&&!S.gate, at=()=>S.tab==="setup"&&/^sees(-|$)/.test(S.cat||""), one=()=>at()&&S.cat.length>5?S.cat.slice(5):"", first=n=>String(n||"").split(" ")[0];
  const crew=()=>S.team.filter(m=>m.role!=="Director"), JOB={Manager:"a manager",Chef:"a chef","Kitchen assistant":"a kitchen assistant",Team:"a team member"}, job=m=>JOB[m.role]||JOB.Team, WORD=["Off","Only look","Can change"];
  const mine=m=>(S.settings.sees||{})[m.id]||{}, norm=(m,k)=>seeNormal(k,m.role,S.settings), val=(m,k)=>{ const v=mine(m)[k]; return v!=null&&seeLevel(k,v)?v:norm(m,k); }, diff=m=>Object.keys(SEES).filter(k=>val(m,k)!==norm(m,k)), word=(k,v)=>v&&!SEES[k].look?"On":WORD[v];
  const home=()=>go("biz","setup","sees"), open=m=>go("biz","setup","sees-"+m.id);
  /* done: the last change, for the Undo button. busy: nothing else can be pressed while one is saving */
  let done=null, busy=false, focus="";
  async function put(m,set,say,was){
    if(busy) return; busy=true; done=null; draw(); const ok=await save([{op:"seesSet",who:m.id,set}]); busy=false; if(ok) done={who:m.id,say,was}; if(at()) render(); }
  const draw=()=>document.querySelectorAll("#main .sees input, #main .sees button").forEach(b=>{ b.disabled=true; });
  function change(m,k,v){ const was=val(m,k); if(v===was) return; focus=k; put(m,{[k]:v},SEES[k].n+": "+(v?word(k,v).toLowerCase():"off")+" for "+first(m.name),{[k]:was}); }
  const undoBar=m=>done&&done.who===m.id?el("div",{class:"seedone",role:"status"},el("span",{class:"grow",text:done.say}),done.was&&el("button",{type:"button",text:"Undo",onclick:()=>{ const d=done; put(m,d.was,"Put back as it was",null); }})):null;
  function row(m,k){
    const x=SEES[k], v=val(m,k), n=norm(m,k), box=el("input",{type:"checkbox",role:"switch",checked:v>0,disabled:busy||Look.on(),"aria-label":x.n+" for "+m.name,onchange:e=>change(m,k,e.target.checked?n||(x.look?1:2):0)});
    if(focus===k&&!busy) queueMicrotask(()=>{ if(box.isConnected&&document.activeElement===document.body) box.focus({preventScroll:true}); });
    return el("div",{class:"seerow","data-see":k},el("div",{class:"seetop"},el("span",{class:"grow"},el("span",{class:"label",text:x.n}),el("span",{class:"small muted",text:x.say}),v!==n&&el("span",{class:"tag warn",text:"Normally "+word(k,n).toLowerCase()+" for "+job(m)})),el("span",{class:"seeword","aria-hidden":"true",text:v?"On":"Off"}),el("label",{class:"sw"},box,el("span"))),
      v>0&&x.look?el("div",{class:"seeseg",role:"group","aria-label":"What "+m.name+" can do with "+x.n},[1,2].map(l=>el("button",{type:"button","aria-pressed":String(v===l),disabled:busy||Look.on(),text:WORD[l],onclick:()=>change(m,k,l)}))):null); }
  const fixed=()=>el("section",{class:"seefix"},el("h3",{text:"These don’t change"}),el("p",null,el("b",{text:"Always on for everyone: "}),"allergens, daily checks, reporting a problem, adding to the accident book, and urgent notices."),el("p",null,el("b",{text:"Always directors only: "}),"pay, HR files, PINs, and the café’s sales, costs and profit."));
  function person(m){
    const d=diff(m), groups=[...new Set(Object.values(SEES).map(x=>x.g))], n=first(m.name);
    return [el("h2",{text:"What "+n+" sees"}),el("p",{class:"muted",text:d.length?n+" is "+job(m)+", with "+d.length+" thing"+(d.length===1?"":"s")+" different.":"Everything is normal for "+job(m)+"."}),
      el("div",{class:"sees"},el("div",{class:"bar"},S.mayView&&!S.practice&&el("button",{class:"btn",type:"button",text:"See HQ as "+n,onclick:()=>ViewAs.as(m)}),d.length>0&&el("button",{class:"btn ghost",type:"button",text:"Put back to normal",onclick:()=>{ const was={}; d.forEach(k=>{ was[k]=val(m,k); }); put(m,null,n+" is back to normal for "+job(m),was); }})),
        groups.map(g=>[el("h3",{text:g}),el("div",{class:"sheet"},Object.keys(SEES).filter(k=>SEES[k].g===g).map(k=>row(m,k)))]),undoBar(m)),fixed()];
  }
  function view(){
    if(!may()) return [el("h2",{text:"Who sees what"}),el("p",{class:"muted",text:"Only the owner who looks after HQ can change this."})];
    const m=S.team.find(x=>x.id===one()&&x.role!=="Director"); if(m) return person(m); done=null; focus="";
    const L=crew(), G={Manager:"g-team",Chef:"kit","Kitchen assistant":"prep",Team:"people"};
    return [el("h2",{text:"Who sees what"}),el("p",{class:"muted",text:"Tap a person to choose what they can see. Something switched off isn’t sent to their phone or tablet at all. Directors see everything."}),
      L.length?Kit.squares(L.map(m=>{ const n=diff(m).length; return {id:"see-"+m.id,n:m.name,say:m.role+(n?", "+n+" different":"")+(m.off?". HQ is off for them":""),g:G[m.role]||"people",go:()=>open(m)}; })):el("div",{class:"sheet"},emptyRow("Nobody but directors is on the team yet.")),
      Lists.may()&&el("div",{class:"seeall"},Lists.parts()),fixed()];
  }
  return {view,may,at,one,home,open};
})();
