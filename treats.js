"use strict";
/* ---- Treat codes, and the menu card that gives them ----
   view: for anyone at the counter. They type a code and are told what it's for and if it still works. Nothing about the customer is ever sent here.
   setup: for directors, from the Reviews page. */
const Treats=(()=>{
  const clean=v=>String(v||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,6), may=()=>lvl()>=2&&!Look.on();
  let typed="", got=null, who="";
  async function check(){ const c=clean(typed); if(c.length!==6) return toast("A code is six letters and numbers."); const me=S.me.id, r=await Hub.ask({do:"treatCheck",code:c}); if(!S.me||S.me.id!==me) return; got=r?Object.assign({code:c},r):null; render(true); }
  async function use(){ const c=got&&got.code, r=await save([{op:"treatUse",code:c}]); if(r){ got=Object.assign({},got,{state:"done"}); typed=""; render(true); } else check(); }
  function view(){
    if(who!==S.me.id){ who=S.me.id; typed=""; got=null; }
    const i=el("input",{class:"tcode",type:"text",maxlength:"9",autocomplete:"off",autocapitalize:"characters",spellcheck:"false",value:typed,oninput:e=>{ typed=e.target.value; got=null; document.querySelectorAll(".tans,.tuse").forEach(n=>n.remove()); },onkeydown:e=>{ if(e.key==="Enter") check(); }}), g=got, no=g&&["none","used","ended"].includes(g.state);
    return [el("h2",{text:"Treat codes"}),el("p",{class:"muted",text:"A customer with a treat shows you a code in an email. Type it in."}),field("The code",i),el("div",{class:"bar"},btnTo("Check the code",check)),
      g&&el("div",{class:"tans"+(no?" no":""),role:"status"},g.state==="none"?[el("b",{text:"Not one of ours"}),el("p",{text:"Check it letter by letter and try again."})]:g.state==="done"?[el("b",{text:"Done"}),el("p",{text:g.what+". The code is used now."})]:g.state==="used"?[el("b",{text:"Already used"}),el("p",{text:g.what+", used "+niceDate(dayKey(new Date(g.usedAt)))+" at "+time(g.usedAt)+"."})]:g.state==="ended"?[el("b",{text:"Run out"}),el("p",{text:"It ended on "+niceDate(g.until)+". It’s up to whoever is in charge."})]:[el("b",{text:g.what}),el("p",{text:"This code works, until "+niceDate(g.until)+"."})]),
      g&&g.state==="ok"&&el("div",{class:"bar tuse"},btnTo("Use it now",use))];
  }

  /* ---------- for directors ---------- */
  const url=k=>new URL("feedback.html",location.href.split("#")[0]).href+"#"+k;
  async function key(){ const r=await Hub.ask({do:"cardKey"}); return r?r.key:""; }
  /* All three to choose from, and a director picks the one on offer. Anything else can be typed */
  const PICKS=[["A hot drink","A hot drink on us"],["A slice of cake","A slice of cake on us"],["10% off","10% off your next visit"]];
  function setup(){
    const t=S.settings.treat||{}, on=el("input",{type:"checkbox",checked:!!t.on}), what=el("input",{type:"text",maxlength:"80",value:t.what||"",placeholder:"such as a hot drink on us"}), days=el("input",{type:"text",inputmode:"numeric",value:String(t.days||60)}), g=el("input",{type:"url",maxlength:"400",value:t.google||""}), r=el("input",{type:"url",maxlength:"400",value:t.trip||""});
    const chips=el("div",{class:"chips",role:"group","aria-label":"Pick the treat"}), draw=()=>chips.replaceChildren(...PICKS.map(([n,w],i)=>el("button",{class:"chip",type:"button","aria-pressed":String(what.value.trim()===w),text:n,onclick:()=>{ what.value=w; what.dispatchEvent(new Event("input",{bubbles:true})); chips.children[i].focus(); }}))); what.addEventListener("input",draw); draw();
    const news=Reviews.said().filter(d=>d.news&&d.email).map(d=>d.email).filter((m,i,a)=>a.indexOf(m)===i), sent=async()=>{ const ok=await save([{op:"treatSave",data:{on:on.checked,what:what.value.trim(),days:num(days.value),google:g.value.trim(),trip:r.value.trim()}}]); if(ok){ const old=t.what&&t.what!==what.value.trim(); closeDlg(); setup(); toast(old?"Saved. Print new cards, because the treat is written on them.":"Saved"); } };
    const same=()=>{ const ok=on.checked===!!t.on&&what.value.trim()===(t.what||"")&&num(days.value)===(t.days||60)&&g.value.trim()===(t.google||"")&&r.value.trim()===(t.trip||""); if(!ok) toast("Save your changes first."); return ok; };
    openDlg("Menu card and treats",[el("p",{text:"Customers scan the card, tell you how you did, and get a treat by email whatever they say. Then everyone is offered your Google and TripAdvisor pages, with nothing for doing it."}),
      el("label",{class:"c"},on,"Cards are in use"),el("div",{class:"f"},el("span",{text:"Pick the treat"}),chips),field("What the card says",what),field("How many days does a code last?",days),field("Your Google review link",g),field("Your TripAdvisor page",r),
      el("div",{class:"bar"},t.what&&may()&&btnTo("Print the cards",()=>same()&&cards(),true),t.what&&btnTo("See what customers see",()=>same()&&look(),true),news.length>0&&may()&&btnTo("Copy the news list ("+news.length+")",()=>copyText(news.join("\n"),news.length+(news.length===1?" email":" emails")+" copied"),true)),
      news.length>0&&el("p",{class:"small muted",text:"The news list is only people who ticked the box. Say how to stop in anything you send, and put their addresses in Bcc."})].filter(Boolean),[may()&&el("button",{class:"btn",type:"button",text:"Save",onclick:sent}),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})].filter(Boolean));
  }
  async function cards(){
    if(S.practice) return toast("Leave practice first, so the code on the card is the real one."); const k=await key(); if(!k) return; const q=qrcode(0,"M"); q.addData(url(k)); q.make(); const src=q.createDataURL(8,16), t=S.settings.treat||{};
    const one=()=>el("div",null,el("img",{class:"cl",src:"logo-stack.png",alt:""}),el("h3",{text:"How did we do?"}),el("p",{text:"Scan, tell us, and we’ll email you a treat:"}),el("p",null,el("b",{text:t.what})),el("img",{class:"cq",src,alt:"Code to scan"}),el("p",{text:"Good or bad, we want to know."}),el("p",{class:"small",text:"Same treat whatever you say. One per person every 30 days."}));
    openDlg("Cards for the tables",[!t.on&&el("p",{class:"banner noprint",text:"The cards are switched off, so anyone who scans one is told you aren’t collecting feedback. Switch it on before you put them out."}),el("p",{class:"small muted noprint",text:"Four to a sheet. Scan one with your own phone before you print a pile."}),el("div",{class:"paper"},el("div",{class:"cards"},[1,2,3,4].map(one)))].filter(Boolean),[el("button",{class:"btn",type:"button",text:"Print the cards",onclick:()=>Paper.print()}),el("button",{class:"btn quiet",type:"button",text:"Make new cards",onclick:fresh}),el("button",{class:"btn quiet",type:"button",text:"Back",onclick:setup})],true);
  }
  const fresh=()=>openDlg("Make new cards?",el("p",{text:"Do this if a card has ended up online. Every card printed so far stops working straight away, and you’ll need to print new ones. Treat codes already sent still work."}),[el("button",{class:"btn danger",type:"button",text:"Make new cards",onclick:async()=>{ if(await save([{op:"cardNew"}])) cards(); }}),el("button",{class:"btn quiet",type:"button",text:"Back",onclick:cards})]);
  /* Exactly the page a customer gets, except that nothing is sent */
  function look(){
    const t=S.settings.treat||{}, box=el("div",{class:"cu"}); openDlg("What customers see",[el("p",{class:"small muted",text:"Try it. Nothing you type here is saved or sent."}),box],[el("button",{class:"btn quiet",type:"button",text:"Back",onclick:setup})]);
    Customer.mount(box,async b=>b.do==="cardOpen"?{ok:true,what:t.what,google:t.google,trip:t.trip}:{ok:true},"look");
  }
  return {view,setup};
})();
