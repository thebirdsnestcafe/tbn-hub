"use strict";
/* ---- A code by email when the owner signs in somewhere new ----
   The server decides everything, see src/twostep.js. This device only keeps what it is remembered by, which is no use without the PIN, and for ten minutes the ticket for a code that is on its way, so closing HQ to read the email doesn't mean starting again. */
const TwoStep=(()=>{
  const K="tbn-known", D="tbn-today", W="tbn-code", get=k=>{ try{ const v=JSON.parse(localStorage.getItem(k)||"{}"); return v&&typeof v==="object"?v:{}; }catch(e){ return {}; } }, put=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const all=()=>{ const L=Object.values(get(K)).concat(Object.values(get(D))).slice(-5); return L.length?L:undefined; };
  /* r.trust: this device is remembered. r.dayPass: one code covers it for the rest of the day. Neither: nothing new, so leave what is there. */
  const keep=(id,r)=>{ try{ localStorage.removeItem(W); }catch(e){} if(!r.trust&&!r.dayPass) return; for(const [k,t] of [[K,r.trust],[D,r.dayPass]]){ const v=get(k); delete v[id]; if(t) v[id]=t; put(k,v); } };
  const key=m=>m.id||String(m.name).trim().toLowerCase(), waiting=m=>{ const w=get(W); return w.who===key(m)&&Date.now()-w.at<6e5?w.t:undefined; };
  /* a name its owner keeps off other people's sign-in pages */
  const shown=m=>S.practice||!m.hide||!!(S.me&&S.me.id===m.id)||Object.hasOwn(get(K),m.id);
  const link=then=>S.practice||!(S.me?S.team.some(m=>!shown(m)):S.settings.someone===true)?null:el("button",{class:"someone",type:"button",text:"Someone else",onclick:()=>other(then)});
  const press=(b,...L)=>L.forEach(x=>x.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); b.click(); } }));
  const act=(t,fn,cls)=>{ const b=el("button",{class:cls||"btn",type:"button",text:t}); b.addEventListener("click",async()=>{ if(b.disabled) return; b.disabled=true; try{ await fn(); }finally{ b.disabled=false; } }); return b; };
  const pinIn=()=>el("input",{type:"password",inputmode:"numeric",autocomplete:"off",maxlength:"12"});
  const tick=(t,small,on)=>{ const i=el("input",{type:"checkbox",checked:!!on}); return {i,box:el("label",{class:"twotick"},i,el("span",null,el("span",{text:t}),small&&el("span",{class:"small muted",text:small})))}; };
  function other(then){
    const n=el("input",{type:"text",autocomplete:"off",autocapitalize:"words",maxlength:"60"}), p=pinIn(), mine=tick("This is my own phone or computer","Show my name here next time. On a café tablet, leave it empty."), b=act("Unlock",async()=>{ if(!n.value.trim()){ toast("Type your name."); n.focus(); return; } if(!p.value.trim()){ toast("Type your PIN."); p.focus(); return; }
      if(!await setWho({name:n.value.trim(),keep:mine.i.checked||undefined},p.value.trim(),then)&&p.isConnected){ p.value=""; p.focus(); } });
    press(b,n,p); openDlg("Someone else",[field("Your name",n),Who.box("Enter your PIN",p),mine.box],[b,cancelBtn()]); n.focus();
  }

  /* ---------- typing a code ----------
     o: {title, to, sent, yes: the button, own: offer to remember this device, go(what was typed) true when it worked, again(): a new ticket or null} */
  function codeBox(o){
    let spare=!o.sent&&!o.fresh; const own=o.own?tick("This is my own phone or computer","Don’t ask for a code here again for 90 days. On a café tablet, leave it empty and one code lasts until the end of the day."):null;
    const draw=()=>{
      const i=spare?el("input",{type:"text",autocomplete:"off",autocapitalize:"none",spellcheck:"false",maxlength:"14"}):el("input",{type:"text",inputmode:"numeric",autocomplete:"one-time-code",maxlength:"7",class:"twocode"});
      const yes=act(o.yes,async()=>{ const v=i.value.trim(); if(spare?v.replace(/[^a-z0-9]/gi,"").length!==10:!/^\d{6}$/.test(v.replace(/\s/g,""))){ toast(spare?"A backup code is 10 letters and numbers.":"The code is 6 numbers."); i.focus(); return; }
        const done=await o.go(Object.assign(spare?{backup:v}:{code:v},{keep:!!own&&own.i.checked})); if(!done&&i.isConnected){ i.value=""; i.focus(); } });
      press(yes,i);
      openDlg(o.title,[el("p",{text:spare?(o.sent?"":"The email couldn’t be sent just now. ")+"Type one of the backup codes you saved. Each works once.":"We’ve emailed a 6-number code to "+o.to+". It works for 10 minutes. If it isn’t there, look in your junk mail."}),field(spare?"Backup code":"Code from the email",i),own&&own.box,
        el("div",{class:"twomore"},!spare&&act("Send it again",async()=>{ const r=await o.again(); if(!r) return; o.sent=r.sent; if(!r.sent){ toast("The email couldn’t be sent just now."); if(!o.fresh){ spare=true; draw(); } return; } toast("Sent again"); },"btn quiet"),!o.fresh&&act(spare?"Use the emailed code":"Use a backup code",()=>{ spare=!spare; draw(); },"btn quiet"))],[yes,cancelBtn()]); i.focus();
    };
    draw();
  }
  /* Part of signing in. True once they're in. If they close the box it is never answered, and nothing happens. */
  function step(m,pin,r){
    const hold=x=>put(W,{who:key(m),t:x.ticket,at:Date.now()}); let t=r.ticket; hold(r); const P=m.id?m:{id:r.id,name:m.name};
    return new Promise(res=>codeBox({title:"Check your email",to:r.to,sent:r.sent,yes:"Sign in",own:true,
      go:async x=>{ const ok=await Hub.login(P,pin,Object.assign({ticket:t},x)); if(ok) res(true); return ok; },
      again:async()=>{ const a=await Hub.login(P,pin,{ticket:t,again:true}); if(!a||a===true) return null; t=a.ticket; hold(a); return a; }}));
  }

  /* ---------- the owner's settings, behind their name ---------- */
  const DO={on:["Turn on the email code","Turn it on"],off:["Turn off the email code","Turn it off"],codes:["New backup codes","Make new codes"],forget:["Sign out my other devices","Sign them out"]};
  const SAY={off:"Signing in will only need your PIN, and your name goes back on every sign-in page.",codes:"The backup codes you have now stop working.",forget:"Every other phone, tablet and computer is signed out, and asks for a code next time. Do this if you lose your phone."};
  /* the same for the other director. They have no emailed code. */
  const others=()=>S.team.filter(m=>m.role==="Director"&&m.id!==S.me.id&&m.pinHash).map(m=>{ const n=m.name.split(" ")[0], t=tick("Keep "+n+"’s name off them too",n+" taps “Someone else” and types their name and PIN.",m.hide); t.i.addEventListener("change",async()=>{ const v=t.i.checked; t.i.disabled=true; const r=await Hub.ask({do:"twoHide",who:m.id,on:v}); t.i.disabled=false; if(r){ Hub.sync(); toast(n+(v?"’s name is hidden":"’s name shows again")); } else t.i.checked=!v; }); return t.box; });
  function prove(use){
    const on=use==="on", p=pinIn(), e=el("input",{type:"email",autocomplete:"email",maxlength:"120"}), h=on?tick("Keep my name off other people’s sign-in pages","On your own devices it still shows. Anywhere else, tap “Someone else” and type it.",true):null;
    const ask=()=>Hub.ask({do:"twoAsk",use:use,pin:p.value.trim(),to:on?e.value.trim():undefined});
    const b=act("Email me a code",async()=>{ if(on&&!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(e.value.trim())){ toast("Check the email address."); e.focus(); return; } if(!p.value.trim()){ toast("Type your PIN."); p.focus(); return; }
      let r=await ask(); if(!b.isConnected) return; if(!r){ p.value=""; p.focus(); return; }
      codeBox({title:DO[use][0],to:r.to,sent:r.sent,fresh:on,yes:DO[use][1],own:on||use==="forget",again:async()=>{ const a=await ask(); if(a) r=a; return a; },
        go:async x=>{ const d=await Hub.renew(Object.assign({do:"twoDo",ticket:r.ticket,to:on?e.value.trim():undefined,hide:!!h&&h.i.checked},x)); if(!d) return false; keep(S.me.id,d); if(d.codes) show(d.codes,on); else { closeDlg(); toast(use==="off"?"The email code is off":"Your other devices are signed out"); } return true; }}); });
    press(b,e,p); openDlg(DO[use][0],[el("p",{text:on?"On a new phone or computer, HQ will ask for your PIN and then a code it emails you. Use an email only you can open, not one staff can get into.":SAY[use]}),on&&field("Your email",e),Who.box("The PIN you sign in with",p),h&&h.box,on&&others()],[b,btnTo("Back",on?closeDlg:open)]); (on?e:p).focus();
  }
  function show(L,on){
    openDlg(on?"The email code is on":"Your new backup codes",[el("p",{text:"Save these backup codes now. They get you in if an email doesn’t arrive, and they won’t be shown again."}),el("ul",{class:"twolist"},L.map(c=>el("li",{text:c}))),el("p",{class:"small muted",text:"Each works once. Keep them on paper at home or in your phone’s passwords, not in the same email."})],
      [act("Copy them",async()=>{ try{ await navigator.clipboard.writeText("TBN HQ backup codes\n"+L.join("\n")); toast("Copied"); }catch(e){ toast("Couldn’t copy. Write them down instead."); } }),el("button",{class:"btn ghost",type:"button",text:"I’ve saved them",onclick:closeDlg})]);
  }
  function open(){
    const T=S.two; if(!T) return; if(!T.on) return prove("on");
    const h=tick("Keep my name off other people’s sign-in pages","",T.hide); h.i.addEventListener("change",async()=>{ const v=h.i.checked; h.i.disabled=true; const r=await Hub.ask({do:"twoHide",on:v}); h.i.disabled=false; if(r){ S.two=r.two; Hub.sync(); toast(v?"Your name is hidden":"Your name shows again"); } else h.i.checked=!v; });
    openDlg("Email code",[el("p",{text:"On. Codes go to "+T.to+" when you sign in somewhere new."}),el("p",{class:T.left<3?"banner":"muted",text:T.left?"You have "+T.left+" backup code"+(T.left===1?"":"s")+" left.":"You have no backup codes left. Make new ones."}),h.box,others(),
      el("div",{class:"twoacts"},["codes","forget","off"].map(u=>el("button",{class:"btn ghost",type:"button",text:DO[u][0],onclick:()=>prove(u)}))),el("p",{class:"small muted",text:"To use another email, turn it off and on again."})],[btnTo("Close",closeDlg)]);
  }
  const row=()=>who()&&S.two&&!S.practice&&!S.view&&!S.gate?el("button",{class:"row pinrow",type:"button",onclick:open},el("span",{class:"grow label",text:"Email code: "+(S.two.on?"on":"off")}),el("span",{class:"chev","aria-hidden":"true",text:"›"})):null;
  return {all,keep,waiting,shown,link,step,row};
})();
