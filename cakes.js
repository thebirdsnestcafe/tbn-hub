"use strict";
/* The front door is public, so the bakery’s name comes from the server with the list. */
/* ---- Every cake the bakery sells, with its allergens ready ----
   Only for people who sign off the cakes. The list comes from the server when this is opened and is never kept on the device.
   A cake that is switched off isn't on any page for staff. Switching one on shows its warnings at once, and it reads "Not checked" until someone has checked the box and signed it off. */
const Cakes=(()=>{
  let got=null, q="", only="";
  const names=L=>L.map(aName).join(", "), date=()=>new Date(got.given+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"});
  const months=()=>Math.floor((Date.now()-new Date(got.given+"T12:00:00"))/(30.4*864e5)), mayChange=()=>!!S.me&&!!S.me.signsCakes;
  const dishOf=c=>c.on&&S.dishes.find(d=>d.id===c.on), signed=c=>{ const d=dishOf(c); return !!d&&!!d.checkedAt; };
  const tag=(cls,text)=>el("span",{class:"tag "+cls,text:text}), state=c=>!c.on?tag("plain","Hidden"):signed(c)?tag("ok","On"):tag("warn","On, not checked");
  const guide=()=>el("p",{class:months()>=3?"banner":"small muted",text:"These allergens are from the "+got.by+" guide you gave HQ on "+date()+"."+(months()>=3?" That’s "+months()+" months ago, and recipes change. Ask "+got.by+" for their newest guide.":"")});
  async function load(){ const r=await Hub.ask({do:"cakeList"}); if(!r||!r.cakes) return false; got=r; return true; }
  async function open(){ q=""; only=""; if(await load()) list(); }
  function list(){
    const box=el("div",{class:"sheet cakelist"}), count=el("p",{class:"small muted","aria-live":"polite"}), on=got.cakes.filter(c=>c.on).length;
    const fill=()=>{ const t=q.trim().toLowerCase(), L=got.cakes.filter(c=>(!only||(only==="on")===!!c.on)&&(!t||(c.n+" "+c.c+" "+c.o).toLowerCase().includes(t))).sort((a,b)=>a.n.localeCompare(b.n));
      count.textContent=L.length+(L.length===1?" cake":" cakes"); box.replaceChildren(...(L.length?L.map(c=>el("button",{class:"row wrap",type:"button","data-cake":c.c,onclick:()=>one(c)},el("span",{class:"grow"},el("span",{class:"label",text:c.n}),el("span",{class:"small muted",style:"display:block",text:"Contains "+names(c.contains)}),c.x?el("span",{class:"small",style:"display:block",text:got.by+"’ two lists differ. Tap to read."}):null),state(c))):[emptyRow("No cake matches that.")])); };
    const pick=(k,t)=>el("button",{class:"chip pick",type:"button","aria-pressed":String(only===k),text:t,onclick:()=>{ only=k; list(); }});
    openDlg(got.by+" cakes",[el("p",{text:"Staff only see the ones that are switched on. Tap a cake to see its allergens or switch it on."}),guide(),el("input",{type:"text",value:q,placeholder:"Search by name or code","aria-label":"Search by name or code",autocomplete:"off",oninput:e=>{ q=e.target.value; fill(); }}),
      el("div",{class:"chips",role:"group","aria-label":"Which cakes"},pick("","All "+got.cakes.length),pick("on","On "+on),pick("off","Hidden "+(got.cakes.length-on))),count,box],[el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true); fill();
  }
  const again=async c=>{ if(!await load()) return closeDlg(); const n=got.cakes.find(x=>x.c===c.c); n?one(n):list(); };
  function one(c){
    const d=dishOf(c), w=d&&Alg.waitFor("dishes",d.id), is=signed(c), src=d?{contains:d.contains||[],may:d.may||[]}:c;
    const boxes=algPick(k=>({floor:src.contains.includes(k)?"yes":src.may.includes(k)?"may":"",why:"",none:is?"Not in it":"Not listed by "+got.by})).node;
    openDlg(c.n,[el("p",null,state(c)," ",el("span",{class:"small muted",text:"Product "+c.c+(c.o?" or "+c.o:"")})),
      el("p",{class:"banner"+(is?" good":""),text:is?"Checked by "+d.checkedBy+" on "+new Date(d.checkedAt).toLocaleDateString("en-GB")+".":c.on?"Staff can see this cake now. It says “Not checked” until someone has checked the box and signed it off.":"Staff can’t see this cake. Its allergens are ready for when you sell it."}),
      guide(),boxes,el("p",null,el("b",{text:"Notes: "}),d&&d.notes||c.notes),
      c.i.length?el("details",{class:"more"},el("summary",{text:"Ingredients"}),c.i.map((t,i)=>el("p",{class:"small",text:(c.i.length>1?"Version "+(i+1)+": ":"")+t}))):el("p",{class:"small muted",text:got.by+"’ ingredients list doesn’t have this product code, so its allergens are from the guide alone."})],
     [!mayChange()?null:!c.on?btnTo("Switch it on",()=>confirmOn(c),true):w&&Alg.canSign(w)?btnTo("Sign it off",()=>Alg.decide(w,true,()=>again(c)),true):null,
      mayChange()&&c.on?btnTo("Switch it off",()=>confirmOff(c)):null,el("button",{class:"btn quiet",type:"button",text:"Back to the list",onclick:list})],true);
  }
  function confirmOn(c){
    openDlg("Switch on "+c.n+"?",[el("p",{text:"Staff will see it under Cakes straight away, with its warnings showing."}),el("p",{text:"It says “Not checked” until you’ve compared the box with HQ and signed it off."}),guide()],
     [btnTo("Switch it on",async()=>{ if(await save([{op:"cakeOn",c:c.c}])){ await again(c); toast("Switched on. Check the box, then sign it off."); } },true),el("button",{class:"btn quiet",type:"button",text:"Cancel",onclick:()=>one(c)})]);
  }
  function confirmOff(c){
    openDlg("Switch off "+c.n+"?",[el("p",{text:"It disappears from the allergen list for everyone. Its allergens stay here, ready for next time."}),el("p",{text:"It will need checking and signing off again when you switch it back on."})],
     [el("button",{class:"btn danger",type:"button",text:"Switch it off",onclick:async()=>{ if(await save([{op:"cakeOff",c:c.c}])){ await again(c); toast("Switched off"); } }}),el("button",{class:"btn quiet",type:"button",text:"Cancel",onclick:()=>one(c)})]);
  }
  return {open};
})();
