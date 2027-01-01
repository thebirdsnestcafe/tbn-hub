"use strict";
/* ---- Kitchen ----
   On a phone, one Kitchen button along the bottom opens this page of big buttons. An iPad or laptop lists the same pages in its side menu, so it doesn't need it.
   It only lists pages. Who may open each one is still decided by mayOpen() and by the server.
   To add a page: put its id in MORE below. */
const Kit=(()=>{
  const BIG=["allergens","prep","recipes"], MORE=["calc","waste","count","sunday"];
  const WORDS={allergens:["Allergens",()=>"What’s in each dish","mfsoft"],prep:["Prep",()=>"Today’s prep sheet","mfsand"],recipes:["Menu",()=>role()==="C"&&Simple.find("calc")?"Dishes, new ideas and costs":Simple.on()?"How to make each dish":"Dishes, recipes and ingredients","mfwarm"]};
  const size=matchMedia("(max-width:43.74rem)"), phone=()=>size.matches;
  /* Turning a phone on its side swaps the bar for the side menu. Only the menu and the way back are drawn again, so nothing half typed or open is lost. */
  size.addEventListener("change",()=>{ if(!S.me||S.gate) return; if(S.tab==="kit"||Simple.on()&&Simple.where()==="more") return render(true); const bird=$("tabs").querySelector(".bird"); Menu.draw(); if(bird) $("tabs").prepend(bird); const b=$("main").querySelector(".kitback"); if(b) b.remove(); back(); });
  /* The team and managers reach the cost calculator from their Menu page, so only directors get it here */
  const has=id=>BIG.includes(id)||(MORE.includes(id)&&(id!=="calc"||!Simple.on())), list=L=>L.filter(id=>has(id)&&Simple.find(id));
  /* True when a phone is showing Kitchen or a page inside it, so that button is the one lit up */
  const on=()=>phone()&&!!S.me&&!S.gate&&(S.tab==="kit"||has(Simple.on()?Simple.under(S.tab):["onmenu","subs","ingredients","tocheck"].includes(S.tab)?"recipes":S.tab));
  const home=()=>go("kitchen","kit"), chev=()=>el("span",{class:"chev","aria-hidden":"true",text:"›"});
  /* Any page of big buttons: a list of page ids in, big squares out, two to a row. An odd one left over fills its row. Pages this person can't open are left out, and null comes back when none are left.
     opt.words: {id:[name,()=>what it's for,colour]} where the usual words don't fit. opt.wide: the first one fills the row. Colours take turns, except where words names one. */
  const TINT=["mfsoft","mfsand","mfwarm"];
  function grid(ids,opt={}){
    const P=ids.map(id=>Simple.find(id)).filter(Boolean); if(!P.length) return null;
    return el("div",{class:"mftwo kgrid"+(opt.wide?" kwide":"")},P.map((p,i)=>{ const id=p.tab, w=opt.words&&opt.words[id], a=w?[w[0],w[1]()]:Simple.about(p); return el("button",{class:"mfbig "+(w&&w[2]||TINT[i%3]),type:"button","data-k":id,onclick:()=>Menu.open(id)},el("span",{class:"mfic","aria-hidden":"true"},el("span",{class:"ic","data-g":id})),el("span",{class:"grow"},el("b",{text:a[0]}),a[1]&&el("span",{class:"small",text:a[1]})),chev()); }));
  }
  function view(){ const more=grid(list(MORE)); return [el("h2",{text:"Kitchen"}),el("div",{class:"mfront kit"},grid(list(BIG),{words:WORDS,wide:true}),more&&el("h3",{text:"Also in the kitchen"}),more)]; }
  /* The way back from a page inside Kitchen. A page that already has its own way back, such as a chef's Cost calculator, keeps just that one. */
  function back(){ const m=$("main"); if(S.tab==="kit"||!on()||RecipePage.on()||m.querySelector(".backbtn")) return; m.prepend(el("button",{class:"btn quiet backbtn kitback",type:"button",text:"‹ Kitchen",onclick:home})); }
  /* Allergens, one press from any page, beside the bell */
  const button=()=>{ const b=$("algBtn"), here=S.tab==="allergens"; b.onclick=()=>Menu.open("allergens"); b.hidden=!S.me||!!S.gate; b.setAttribute("aria-current",here?"page":"false"); };
  return {view,grid,back,button,on,has,phone};
})();
