"use strict";
/* ---- The welcome page: someone's first time in HQ ----
   A director introduces them from their staff profile, which makes a welcome code. Tapping their name then opens this instead of HQ: the code, their details, and their own PIN.
   Nothing typed here is kept on the device, and it clears itself after a few quiet minutes. */
const Welcome=(()=>{
  const ASK={full:["Full name, as on your ID",{maxlength:"120"}],dob:["Date of birth",{type:"date"}],phone:["Your phone number",{type:"tel",maxlength:"40"}],email:["Your email",{type:"email",maxlength:"120"}],ecName:["Who should we call?",{maxlength:"120"}],ecRel:["How do you know them?",{maxlength:"60"}],ecPhone:["Their phone number",{type:"tel",maxlength:"60"}]};
  const first=n=>n.split(" ")[0], young=d=>{ if(!/^\d{4}-/.test(d||"")) return false; const t=today(); return (+t.slice(0,4)-18)+t.slice(4)<d; };
  const page=(d,n,title,body,acts)=>{ openDlg(title,[el("p",{class:"small muted wstep",text:"Step "+n+" of 3"}),...body],acts); if(Object.values(d.x).some(Boolean)) Typed.keep(); };
  const press=(b,...L)=>L.forEach(x=>x.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); b.click(); } }));
  const next=(t,fn)=>{ const b=el("button",{class:"btn",type:"button",text:t}); b.addEventListener("click",async()=>{ if(b.disabled) return; b.disabled=true; try{ await fn(); }finally{ b.disabled=false; } }); return b; };

  /* ---------- the person ---------- */
  function open(m,then){
    const d={m:m,then:then,x:{}}, code=el("input",{type:"password",inputmode:"numeric",autocomplete:"off",maxlength:"6"});
    const b=next("Start",async()=>{ const v=code.value.replace(/\D/g,""); if(v.length!==6){ toast("The code is 6 numbers."); code.focus(); return; }
      const r=await Hub.ask({do:"helloOpen",id:m.id,code:v}); if(!code.isConnected) return; if(!r){ code.value=""; code.focus(); return; } d.code=v; d.least=r.least; d.ask=r.ask; d.young=r.young; r.ask.length?details(d):pin(d); });
    press(b,code); page(d,1,"Welcome to HQ, "+first(m.name),[el("div",{class:"whello"},Art.img("art-fly"),el("p",{text:"HQ is where we do our checks, look up allergens and see what needs doing. This takes about two minutes, and you only do it once."})),Who.box("Welcome code",code,"code"),el("p",{class:"small muted",text:"A director gives you this. If that isn’t your name at the top, press Cancel."})],
      [b,m.pinHash&&el("button",{class:"btn ghost",type:"button",text:"Use the PIN I already have",onclick:()=>pinDlg(m,then)}),cancelBtn()]); code.focus();
  }
  function details(d){
    const I={}, has=k=>d.ask.includes(k), one=k=>{ if(!has(k)) return null; const n=I[k]=el("input",Object.assign({type:"text",autocomplete:"off"},ASK[k][1])); n.value=d.x[k]||""; n.addEventListener("input",()=>{ d.x[k]=n.value; }); return field(ASK[k][0],n); };
    const F=["full","dob","phone","email"].map(one), E=["ecName","ecRel","ecPhone"].map(one), kid=el("p",{class:"small",text:"You’re under 18, so please give a parent or guardian here."}), tell=()=>{ kid.hidden=!(has("dob")?young(d.x.dob):d.young); }; if(I.dob) I.dob.addEventListener("input",tell); tell();
    const b=next("Next",()=>{ const bad=(k,t)=>{ toast(t); I[k].focus(); }, v=k=>(d.x[k]||"").trim();
      if(has("full")&&!v("full")) return bad("full","Type your full name."); if(I.dob&&I.dob.validity.badInput) return bad("dob","Check the date of birth."); if(v("dob")&&(v("dob")>addDays(today(),-3653)||v("dob")<"1920-01-01")) return bad("dob","Check the date of birth."); if(v("email")&&!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(v("email"))) return bad("email","Check the email address."); pin(d); });
    page(d,2,"A bit about you",[el("p",{class:"muted",text:"Only the café’s directors can see this. It goes in your private staff file, and you can ask to see it or change it whenever you like."+(d.ask.length<Object.keys(ASK).length?" We already have the rest.":"")}),...F,...(E.some(Boolean)?[el("h3",{text:"In an emergency"}),kid,...E]:[]),el("p",{class:"small muted",text:(has("full")?"We need your full name. ":"")+"Leave anything else blank if you’d rather tell a director in person."})],[b,cancelBtn()]); const f=Object.values(I)[0]; if(f) f.focus();
  }
  function pin(d){
    const mk=()=>el("input",{type:"password",inputmode:"numeric",autocomplete:"new-password",maxlength:"12"}), a=mk(), c=mk();
    const b=next("Finish",async()=>{ const v=a.value.trim(); if(!/^\d+$/.test(v)||v.length<d.least){ toast("Use at least "+d.least+" numbers."); a.focus(); return; } if(v!==c.value.trim()){ toast("The two PINs don’t match."); c.focus(); return; }
      if(!await Hub.login(d.m,v,{do:"helloDone",code:d.code,data:d.x})) return; closeDlg(); if(d.then){ render(); d.then(); } else if(!Learn.arrive()) go("home","home"); toast("You’re all set, "+first(d.m.name)); });
    press(b,a,c); page(d,3,"Pick your PIN",[el("p",{text:"You’ll type this each time you tap your name, so checks and jobs are saved under you and nobody else."}),el("p",{class:"small muted",text:"At least "+d.least+" numbers, and nothing easy to guess like "+(d.least>4?"123456":"1234")+". Don’t tell anyone, even a director. If you forget it, a director can give you a new welcome code."}),Who.box("Your new PIN",a),Who.box("Your new PIN again",c)],
      [b,d.ask.length&&el("button",{class:"btn ghost",type:"button",text:"Back",onclick:()=>details(d)}),cancelBtn()]); a.focus();
  }
  setInterval(()=>{ if(Date.now()-lastTouch>5*6e4&&$("dlg").open&&document.querySelector("#dlg .wstep")) closeDlg(); },15000);

  /* ---------- the director ---------- */
  const can=m=>!!m&&lvl()>=2&&!S.practice&&!S.view&&!Look.on()&&m.id!==S.me.id;
  const button=(m,back)=>can(m)?btnTo(m.pinHash?"Let them pick a new PIN":"Introduce them to HQ",()=>invite(m,back)):null;
  function invite(m,back){
    const f=first(m.name), go=next("Make a welcome code",async()=>{ const r=await Hub.ask({do:"helloMake",id:m.id}); if(!r) return; Hub.sync(); if(go.isConnected) show(m,r,back); });
    openDlg(m.pinHash?"A new PIN for "+m.name:"Introduce "+m.name+" to HQ",[m.off&&el("p",{class:"banner",text:f+" is switched off. Making a code switches them on."}),m.hello&&el("p",{class:"banner",text:"There’s already a code waiting for "+f+". A new one replaces it."}),el("ol",{class:"wsteps"},["Make a code here when "+f+" is with you.",f+" taps their name on any café phone or tablet and types the code.","They "+(m.pinHash?"pick a new PIN":"fill in what’s missing from their staff profile and pick their own PIN")+". You never see it."].map(t=>el("li",{text:t}))),m.pinHash&&el("p",{class:"small muted",text:"The PIN they have now keeps working until they pick a new one."})],
      [go,m.hello&&el("button",{class:"btn quiet",type:"button",text:"Stop the code",onclick:async()=>{ if(!await Hub.ask({do:"helloStop",id:m.id})) return; Hub.sync(); toast("That code won’t work any more"); back?back():closeDlg(); }}),back?btnTo("Back",back):cancelBtn()]);
  }
  function show(m,r,back){ const f=first(m.name), t=new Date(r.until); openDlg("Welcome code for "+m.name,[el("p",{class:"wcode",text:r.code.slice(0,3)+" "+r.code.slice(3)}),el("p",{text:"Give this to "+f+" and nobody else. Ask them to tap their name, then type it."}),el("p",{class:"small muted",text:"It works once, until "+shortDate(dayKey(t))+" at "+t.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})+". It won’t be shown again, but you can make another."})],[btnTo("Done",back||closeDlg,true)]); }
  const tag=m=>m.hello?el("span",{class:"tag plain",text:"Welcome code waiting"}):null;

  /* ---------- Set-up ---------- */
  function setup(){
    if(Look.on()) return []; const on=el("input",{type:"checkbox",checked:S.settings.pinAll===true}), out=S.team.filter(m=>!m.pinHash).map(m=>m.name);
    return [el("h2",{text:"PINs"}),el("p",{class:"muted",text:"While this is off, a team member with no PIN gets in by tapping their name. Turn it on once everyone has been introduced."}),el("label",{class:"c"},on,"Everyone needs a PIN to sign in"),
      el("p",{class:"small "+(out.length?"":"muted"),text:out.length?"No PIN yet, so they couldn’t sign in: "+out.join(", ")+". Introduce them under HR, Staff profiles.":"Everyone has a PIN."}),el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Save PIN rule",onclick:async()=>{ if(await saveDoc("settings","main",{pinAll:on.checked})) toast("Saved"); }}))];
  }
  return {open,button,invite,tag,setup};
})();
