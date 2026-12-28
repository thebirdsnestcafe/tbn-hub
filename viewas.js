"use strict";
/* ---- View as ----
   One person can look at HQ as anyone on the team, without typing their PIN. The server decides who may (viewMay in viewas.js) and refuses every change while it is on.
   Notes about HQ still save, under the name of whoever is really signed in. */

/* What HQ remembers on this device. While looking as somebody else, anything remembered goes in "over" and is thrown away afterwards,
   so half-filled checklists and "seen" marks never end up with the real person. */
const Dev=(()=>{
  let over={};
  const own=k=>Object.prototype.hasOwnProperty.call(over,k), on=()=>typeof S!=="undefined"&&!!S.view;
  return {getItem:k=>on()&&own(k)?over[k]:localStorage.getItem(k),setItem:(k,v)=>{ if(on()) over[k]=String(v); else localStorage.setItem(k,v); },removeItem:k=>{ if(on()) over[k]=null; else localStorage.removeItem(k); },
    clear:()=>{ over={}; },mode:()=>S.practice?"p|":S.view?"v|":""}; /* mode: goes in front of the name of anything kept in memory, for the same reason */
})();

const ViewAs=(()=>{
  let mine=null; /* what was on the go before, to put back afterwards */
  const first=n=>String(n||"").split(" ")[0], on=()=>!!S.view, WHY=()=>"You’re looking as "+first(S.view.name)+", so nothing was changed.";
  const sees={Director:"Everything, as a director",Manager:"What a manager sees",Chef:"What a chef sees","Kitchen assistant":"What a kitchen assistant sees",Team:"What the team sees"};
  /* The only place S.view changes */
  function set(v){
    if(!S.view&&!v) return; if(!S.view) mine={draft:S.draft,rev:S.rev,figs:S.figs};
    Dev.clear(); S.view=v||null; Object.assign(S,v?{draft:null,rev:null,figs:false}:mine,{sig:null,sun:null}); if(!v) mine=null;
  }
  async function as(m){ closeDlg(); const me=S.view?S.view.from:{id:S.me.id,name:S.me.name,looks:S.team.filter(x=>x.look).map(x=>x.id)}; /* looks: who is view-only, because only directors are sent that */ if(await Hub.swap(false,null,{id:m.id,name:m.name,role:m.role,from:me})) go("home","home"); }
  async function back(){ closeDlg(); if(await Hub.swap(false)) go("home","home"); }
  function open(){
    if(S.gate||!S.team.length){ toast("HQ is still opening. Give it a moment."); return; }
    const from=S.view?S.view.from:null, me=from?from.id:S.me.id, L=S.team.filter(m=>m.id!==me);
    openDlg("View as",[el("p",{class:"muted",text:"See HQ the way they see it. Nothing you press is saved, except notes."}),
      L.length?Who.names(L,"names",m=>el("button",{class:"btn ghost",type:"button","aria-pressed":S.view?String(m.id===S.view.id):null,onclick:()=>as(m)},el("span",{text:m.name}),el("span",{class:"small like",text:m.asks?"Everything, but changes need approval":m.look||(from&&from.looks.includes(m.id))?"Everything, view-only":sees[m.role]||sees.Team}))):emptyRow("Nobody else is on the team yet.")],
      [S.view&&el("button",{class:"btn",type:"button",text:"Back to me",onclick:back}),S.view&&el("button",{class:"btn quiet",type:"button",text:"Lock HQ",onclick:()=>{ closeDlg(); Hub.lock(); go("kitchen","today"); }}),cancelBtn()]);
  }
  /* The way in, at the top of the pop-up behind your name */
  const row=()=>S.mayView&&who()&&!S.view&&!S.practice&&!S.gate?el("button",{class:"row viewrow",type:"button",onclick:open},el("span",{class:"grow label",text:"View as somebody else"}),el("span",{class:"small muted",text:"No PIN needed"}),el("span",{class:"chev","aria-hidden":"true",text:"›"})):null;
  /* The strip along the top, on every page while it is on */
  const strip=()=>S.view?el("div",{class:"prac seeing",role:"status"},el("b",{text:"Viewing as "+first(S.view.name)}),el("span",{class:"grow",text:"Nothing you press is saved."}),!S.gate&&el("button",{class:"btn ghost",type:"button",text:"Someone else",onclick:()=>guard(open)}),el("button",{class:"btn",type:"button",text:"Back to me",onclick:back})):null;
  return {on,set,open,row,strip,back,WHY};
})();
