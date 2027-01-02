"use strict";
/* ---- Food recalls ----
   A maker, a supplier or the Food Standards Agency says a food isn't safe. One form asks what it is, whether we have it, and what we did.
   It is saved as an ordinary log entry (type "recall"), so it stays under "Still to fix" until it's sorted and goes in the EHO inspection pack like any other.
   unit holds the answer to "Do we have it?": have, gone, batch or none. The last two aren't counted as problems. */
const Recall=(()=>{
  const FROM=["Food Standards Agency alert","Our supplier","Somewhere else"], HAVE=[["have","Yes, we have it"],["gone","We had it, but it’s all gone"],["batch","Ours is a different batch"],["none","No, we don’t have it"]], ATE=[["no","No"],["yes","Yes"],["maybe","Not sure"]];
  const is=e=>!!e&&e.kind==="log"&&e.type==="recall", clean=h=>h==="none"||h==="batch", counts=e=>is(e)&&!clean(e.unit);
  const chips=(label,L,then)=>{ let v=""; const box=el("div",{class:"chips",role:"group","aria-label":label}), draw=()=>box.replaceChildren(...L.map(([k,t])=>el("button",{class:"chip",type:"button","aria-pressed":String(v===k),text:t,onclick:()=>{ v=k; draw(); box.querySelector('[aria-pressed="true"]').focus(); then(); }}))); draw(); return {node:el("div",{class:"f glitchq"},el("span",{text:label}),box),box,get:()=>v}; };
  function add(){
    if(!needWho(add)) return;
    const inp=(max,more)=>el("input",Object.assign({type:"text",maxlength:String(max),autocomplete:"off"},more)), tick=()=>el("input",{type:"checkbox"});
    const what=inp(120), ours=inp(80,{list:"recallfoods"}), why=inp(150), batch=inp(120), from=el("select",null,el("option",{value:"",text:"Choose"}),FROM.map(t=>el("option",{value:t,text:t}))), amount=inp(60), out=tick(), aside=tick(), did=el("textarea",{maxlength:"300",rows:"3"}), done=tick();
    const dishes=el("p",{class:"banner",role:"status"}), eaten=el("div",{class:"banner",role:"status"},el("p",null,el("b",{text:"Tell whoever is in charge now. "}),"If someone is having a reaction, call 999."),el("p",null,"Then ring Shropshire Council’s food safety team for advice: ",el("a",{href:"tel:03456789067",text:"0345 678 9067"}),"."));
    const haveF=el("div",{class:"stack"},field("How much do we have?",amount),el("label",{class:"c"},out,"It’s out of use, and so is anything made with it"),el("label",{class:"c"},aside,"It’s put aside and marked “Do not use”")), moreF=el("div",{class:"stack"}), didL=el("span"), didF=el("label",{class:"f"},didL,did), doneF=dealtBox(done), stays=el("p",{class:"muted",text:"This will stay on the Problems list until someone marks it as sorted."});
    const risk=()=>["yes","maybe"].includes(ate.get()), draw=()=>{ const h=have.get(); haveF.hidden=h!=="have"; moreF.hidden=!h||clean(h); eaten.hidden=!risk(); doneF.hidden=moreF.hidden||risk(); stays.hidden=moreF.hidden||!risk(); didF.hidden=!h; didL.textContent=clean(h)?"Anything to add? (optional)":"What did you do with it, or what still needs doing?";
      const L=S.ingredients.filter(x=>x.name.toLowerCase()===ours.value.trim().toLowerCase()), on=S.recipes.filter(r=>onMenu(r)&&L.some(i=>recipeCalc(r).ids.has(i.id))).map(r=>r.menuName||r.name).sort(); /* some names are on the list twice */
      dishes.textContent=on.length?"HQ’s recipes use it in: "+on.join(", ")+". Don’t serve these with it, and check anything else it may be in.":L.length?"HQ’s recipes don’t show it in anything on the menu, but they can have gaps. Check your dishes, prep and bought-in food too.":"HQ can’t tell which dishes this is in yet. Pick it from the list, or check every dish and any prep it could be in."; };
    const have=chips("Do we have it? Look in the fridges, freezers, dry store and prep",HAVE,draw), ate=chips("Could a customer have eaten it?",ATE,draw);
    moreF.append(field("Which of our ingredients is it? Pick it from the list",ours),el("datalist",{id:"recallfoods"},S.ingredients.map(i=>el("option",{value:i.name}))),dishes,haveF,ate.node,eaten); ours.addEventListener("input",draw); draw();
    openDlg("Log a food recall",[el("p",{class:"muted",text:"For when a food is called back because it isn’t safe. Write it down even if we don’t have it, so there’s proof we looked."}),
      field("What’s being recalled? Put the brand and the size",what),field("What’s wrong with it?",why),field("Batch code or date on the notice (if it gives one)",batch),field("Who told us?",from),have.node,moreF,didF,doneF,stays],
     [el("button",{class:"btn",type:"button",text:"Save recall",onclick:async ev=>{
        const h=have.get(), bad=(t,n)=>{ toast(t); n.focus(); }, V=n=>n.value.trim();
        if(!V(what)) return bad("Say what’s being recalled.",what); if(!DayGaps.says(V(why))) return bad("Say what’s wrong with it.",why); if(!from.value) return bad("Say who told us.",from); if(!h) return bad("Say if we have it.",have.box.firstChild);
        if(!clean(h)){ if(h==="have"&&!V(amount)) return bad("Say how much we have.",amount); if(!ate.get()) return bad("Say if a customer could have eaten it.",ate.box.firstChild); if(!DayGaps.says(V(did))) return bad("Say what you did, or what needs doing.",did); if(h==="have"&&done.checked&&!risk()&&!(out.checked&&aside.checked)) return bad("It isn’t dealt with until it’s out of use and put aside. Tick both, or untick “This is dealt with”.",out.checked?aside:out); }
        const ok=clean(h)||(done.checked&&!risk()), b=ev.currentTarget, action=clean(h)?[h==="none"?"Checked. We don’t have it.":"Checked. Ours is a different batch"+(V(amount)?" ("+V(amount)+")":"")+".",V(did)].filter(Boolean).join(" "):[h==="have"?"We have it: "+V(amount)+".":"We had it, but it’s all gone.",h==="have"&&(out.checked?"Out of use.":"NOT yet out of use."),h==="have"&&(aside.checked?"Put aside, marked “Do not use”.":"NOT yet put aside."),"Could a customer have eaten it? "+ATE.find(x=>x[0]===ate.get())[1]+".",V(did)].filter(Boolean).join(" ");
        b.disabled=true; const r=await logEntry("l_"+Date.now(),{kind:"log",type:"recall",unit:h,label:"Food recall: "+V(what),reason:V(why)+(V(batch)?". Batch or date: "+V(batch):"")+". Told by: "+from.value+(V(ours)?". Our ingredient: "+V(ours).slice(0,80):""),action:action,status:ok?"ok":"fail",resolved:ok}); b.disabled=false;
        if(r){ closeDlg(); toast(ok?"Recall saved":"Saved. It stays on the Problems list until it’s sorted"); } }}),cancelBtn()]); what.focus();
  }
  const link=()=>el("p",{class:"small muted"},"Has a food been recalled? ",el("button",{class:"linkb",type:"button",text:"Log a food recall",onclick:add}));
  /* Ones we never had. The rest show as problems. */
  const clear=e=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{class:"label",text:e.label}),el("div",{class:"small",text:e.reason}),el("div",{class:"small",text:e.action}),el("div",{class:"small muted",text:"Logged by "+stamp(e.by,e.at)})),el("span",{class:"tag ok",text:"Not affected"}));
  return {add,is,counts,link,clear};
})();
