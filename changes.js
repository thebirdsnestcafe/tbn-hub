/* What the team changed, for directors: who, what, when, and what it was before. The list comes from the server and is never kept on the device. */
const Changes=(()=>{
  const KEEP=60000, SHOW=5; let got=null, at=0, asking=false, whose="";
  const shown=(d,v)=>d.money&&!figs()?"£•••":d.money&&!isNaN(parseFloat(v))?money(parseFloat(v)):v;
  function diff(d){
    if(d.t) return d.f+": "+d.t;
    if(!d.a&&!d.b) return d.f+" changed";
    return d.f+": "+(shown(d,d.a)||"something else")+" before, now "+(shown(d,d.b)||"something else");
  }
  const day=w=>w.slice(0,10)===today()?"Today":niceDate(w.slice(0,10));
  function row(c){
    const what=c.people?"a record under "+c.where:(c.name||"something")+(c.name?"":" in "+c.where);
    return el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:c.who+" "+c.what+" "+what}),
      (c.diff||[]).map(d=>el("div",{class:"small muted",text:diff(d).replace(/^./,x=>x.toUpperCase())})),el("div",{class:"small muted",text:day(c.when)+", "+c.when.slice(11,16)})));
  }
  const none=t=>el("div",{class:"sheet"},el("div",{class:"empty",text:t}));
  function fill(box){
    box.replaceChildren(!got?none("Looking…"):!got.length?none("Nobody else has changed anything in the last two weeks."):el("div",{class:"sheet"},got.slice(0,SHOW).map(row)),
      ...(got&&got.length>SHOW?[el("div",{class:"bar"},btnTo("See all "+got.length,all))]:[]));
  }
  function all(){ openDlg("What the team changed",[el("p",{class:"muted",text:"The last two weeks, newest first. Daily records such as checks, temperatures, stock, orders and cash-up have their own pages, so they aren’t here."}),el("div",{class:"sheet"},got.map(row))],[el("button",{class:"btn",type:"button",text:"Close",onclick:closeDlg})]); }
  async function load(){
    if(asking||Date.now()-at<KEEP) return; asking=true; const me=S.me&&S.me.id;
    let r=null; try{ r=await Hub.ask({do:"changes"}); }finally{ asking=false; }
    if(!S.me||S.me.id!==me) return; at=Date.now(); if(r) got=r.changes; const box=document.getElementById("changesBox"); if(box) r||got?fill(box):box.replaceChildren(none("Couldn’t load this. It will try again when you come back to this page."));
  }
  function card(){
    const id=S.me.id+(S.practice?"p":""); if(whose!==id){ whose=id; got=null; at=0; }
    const box=el("div",{id:"changesBox"}); fill(box); setTimeout(load,0);
    return el("section",null,el("h2",{text:"What the team changed"}),box);
  }
  return {card};
})();
