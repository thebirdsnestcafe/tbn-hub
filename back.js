"use strict";
/* ---- The phone's Back button ----
   Back closes whatever is open in front, then goes to the page before, and only leaves HQ from the first page.
   It works by watching what is on the screen, so nothing else has to know about it. Each page, and anything opened in front of a page, gets its own step in the browser's history.
   A step is never followed for a different person: once someone else signs in, or HQ locks, the old steps are passed over. Nothing private is kept in a step, only which page it was. */
const Back=(()=>{
  const SUBS=["family","learn","calendar","home","area","setup","hrhome","sunday","pots","onmenu","papers"]; /* pages with pages inside them. Everywhere else S.cat is only a filter */
  const who1=()=>S.me&&!S.gate?S.me.id+"|"+(S.view?1:0)+"|"+(S.practice?1:0):"";
  const place=()=>({hq:1,w:who1(),g:S.group,t:S.tab,c:S.cat||"",k:S.tab==="today"?{page:S.ck.page,day:S.ck.day,list:S.ck.list,id:S.ck.id,close:S.ck.close,from:S.ck.from,kind:S.ck.kind,start:S.ck.start}:null,s:Simple.on()?Simple.place():null});
  const key=p=>p?JSON.stringify([p.w,p.g,p.t,SUBS.includes(p.t)?p.c:"",p.k||null,p.s||null]):"";
  const boxes=()=>[...document.querySelectorAll("dialog[open]")], inFront=()=>boxes().length>0||RecipePage.on();
  const put=(p,how)=>{ try{ history[how+"State"](p,""); }catch(e){} }; /* a browser that has had enough steps just keeps the last one */
  /* Nobody is signed in on the welcome page, so it gets one step of its own. Back asks before losing what they typed. */
  function hello(){ if(document.querySelector("#dlg[open] .wstep")&&!(history.state&&history.state.over)) put({hq:1,w:"",over:1},"push"); }
  function note(){
    if(!who1()){ hello(); return; } const p=place(), h=history.state, over=inFront();
    if(!h||!h.hq||h.w!==p.w) put(p,"replace"); else if(key(h)!==key(p)) put(p,h.over?"replace":"push"); else if(h.c!==p.c&&!h.over) put(p,"replace");
    if(over&&!history.state.over) put(Object.assign(p,{over:1}),"push");
  }
  /* The box in front closes the way Escape closes it, so anything typed is asked about first */
  function shut(L){
    const d=L.find(x=>x.id==="urgentDlg")||L.find(x=>x.id==="sureDlg")||L.find(x=>x.id==="noteDlg")||L.find(x=>x.id==="find")||L[L.length-1];
    if(d.id==="urgentDlg") return; if(d.id==="dlg") return Typed.leave(); d.close();
  }
  function pop(e){
    const L=boxes(), st=e.state, keep=()=>{ if(inFront()) put(Object.assign(place(),{over:1}),"push"); };
    if(!who1()){ if(L.length){ shut(L); return hello(); } if(st&&st.hq) history.back(); return; }
    if(L.length){ shut(L); return keep(); }
    if(RecipePage.on()){ RecipePage.leave(()=>render()); return keep(); }
    if(!st||!st.hq) return; if(st.w!==who1()||key(st)===key(place())) return history.back(); /* somebody else's step, or a box that is already shut */
    let went=false; const was=place(); guard(()=>{ went=true; if(st.k) S.ck=st.k.page==="review"&&!st.k.start?{page:"week"}:Object.assign({},st.k); /* a step from before 2 January 2027 doesn’t say which review */ if(st.s) Simple.goPlace(st.s); S.sig=null; go2(st.g,st.t,st.c); put(place(),"replace"); });
    if(!went) put(Object.assign(was,{over:1}),"push"); /* they were asked about unsaved answers, so they are still here */
  }
  const eye=new MutationObserver(note); eye.observe($("main"),{childList:true}); eye.observe(document.body,{subtree:true,attributes:true,attributeFilter:["open"]});
  addEventListener("popstate",pop);
  return {note};
})();
