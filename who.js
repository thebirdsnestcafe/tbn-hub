"use strict";
/* ---- The names on the login page, in groups, and everything to do with typing a PIN ---- */
const Who=(()=>{
  const GROUPS=[["management","Management"],["chefs","Chefs"],["floor","Floor team"]], USUAL={Director:"management",Manager:"management",Chef:"chefs","Kitchen assistant":"chefs"};
  const rank={Director:0,Manager:1}, usual=role=>USUAL[role]||"floor", of=m=>GROUPS.some(g=>g[0]===m.under)?m.under:usual(m.role);
  /* The names under their headings. make(m) gives the button for one person. */
  const names=(L,box,make)=>GROUPS.map(([k,t])=>[k,t,L.filter(m=>of(m)===k).sort((a,b)=>(rank[a.role]??2)-(rank[b.role]??2)||a.name.localeCompare(b.name))]).filter(g=>g[2].length).map(([k,t,P])=>el("section",{class:"whog","data-g":k,"aria-label":t},el("h3",{text:t}),el("div",{class:box},P.map(make))));
  const under=v=>el("select",null,[["","Wherever their role puts them"],...GROUPS].map(([k,t])=>el("option",{value:k,text:t,selected:(v||"")===k})));

  /* A box for a PIN or code with a button to see what's been typed. It starts hidden every time. */
  function box(label,input,word){
    const w=word||"PIN", b=el("button",{class:"pinshow",type:"button","aria-pressed":"false",text:"Show "+w});
    b.addEventListener("click",()=>{ const on=input.type==="password"; input.type=on?"text":"password"; b.textContent=(on?"Hide ":"Show ")+w; b.setAttribute("aria-pressed",String(on)); input.focus(); const n=input.value.length; try{ input.setSelectionRange(n,n); }catch(e){} });
    return el("div",{class:"pinbox"},field(label,input),b);
  }
  /* A chef, manager or director can't sign in without a PIN, so say so rather than ask for one they haven't got */
  function tap(m,then){
    if(m.hello&&!S.practice) return Welcome.open(m,then);
    if(S.practice||(!m.pinHash&&!ROLES[m.role]&&S.settings.pinAll!==true)) return setWho(m,"",then);
    if(!m.pinHash){ toast(m.name.split(" ")[0]+" hasn’t been introduced to HQ yet. A director does that under HR, Staff profiles."); return; } pinDlg(m,then);
  }

  /* ---------- your own PIN ---------- */
  const has=()=>!!(S.team.find(m=>m.id===S.me.id)||{}).pinHash;
  function change(){
    const least=ROLES[S.me.role]?6:4, mk=()=>el("input",{type:"password",inputmode:"numeric",autocomplete:"new-password",maxlength:"12"}), a=mk(), n=mk(), again=mk(), go=el("button",{class:"btn",type:"button",text:"Save my PIN"});
    const ok=async()=>{ if(go.disabled) return; const v=n.value.trim();
      if(!a.value.trim()){ toast("Type the PIN you use now."); a.focus(); return; } if(!/^\d+$/.test(v)||v.length<least){ toast("Use at least "+least+" numbers."); n.focus(); return; } if(v!==again.value.trim()){ toast("The two new PINs don’t match."); again.focus(); return; }
      go.disabled=true; const done=await Hub.newPin(a.value.trim(),v); go.disabled=false; if(done&&go.isConnected) closeDlg(); if(done) toast("Your PIN is saved"); };
    go.addEventListener("click",ok); [a,n,again].forEach(x=>x.addEventListener("keydown",e=>{ if(e.key==="Enter") ok(); }));
    openDlg("Change your PIN",[el("p",{class:"muted pinchange",text:"At least "+least+" numbers, and nothing easy to guess. If you forget it, a director can let you pick a new one, but nobody can look it up."}),box("The PIN you use now",a),box("New PIN",n),box("New PIN again",again),
      el("p",{class:"small muted",text:"Anywhere else you’re signed in will ask for the new one."})],[go,cancelBtn()]); a.focus();
  }
  const row=()=>who()&&has()&&!S.practice&&!S.view&&!S.me.look&&!S.gate?el("button",{class:"row pinrow",type:"button",onclick:change},el("span",{class:"grow label",text:"Change your PIN"}),el("span",{class:"chev","aria-hidden":"true",text:"›"})):null;
  /* for the lock after a few quiet minutes, so a list of names or a half-typed PIN doesn't keep someone signed in */
  const shut=()=>{ if(!$("dlg").open||!document.querySelector("#dlg .names,#dlg .pinchange")) return false; closeDlg(); return true; };
  return {names,under,box,tap,row,change,shut,of};
})();
