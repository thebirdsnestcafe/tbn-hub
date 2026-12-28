"use strict";
/* ---- Filling in staff profiles from a file ----
   For directors. They pick one file from their own computer. It holds people's details, dates and papers, and it is read here and nowhere else: nothing in it is part of HQ.
   Only empty boxes are filled in. Anything already on a profile stays as it is, and a paper that is already there isn't added twice, so it can safely be run again.
   The first paper is opened again and compared before the rest go on. */
const Fill=(()=>{
  const KEYS={full:"full name",phone:"phone",email:"email",address:"address",dob:"date of birth",ecName:"emergency contact",ecRel:"how they know them",ecPhone:"emergency contact’s phone",medical:"health information for an emergency",started:"first day of work",probation:"probation end date",contract:"contract date"}, DAYS=["dob","started","probation","contract"];
  const KINDS=["contract","rtw","cert","sick","letter","other"], low=s=>String(s||"").trim().toLowerCase(), many=(n,w)=>n+" "+w+(n===1?"":"s"), okDay=d=>/^\d{4}-\d\d-\d\d$/.test(d||"");
  const can=()=>lvl()>=2&&!S.practice&&!S.view&&!Look.on();
  const up=n=>n.isConnected&&$("dlg").open; /* still on the screen */
  const button=()=>can()?btnTo("Fill in from a file",pickDlg):null;

  /* Full name first, then a first name only one person has */
  function match(p){ const names=[p.name].concat(p.also||[]).map(low).filter(Boolean), one=L=>L.length===1?L[0]:null; let m=one(S.team.filter(t=>names.includes(low(t.name)))); if(m) return m;
    const first=names.map(n=>n.split(" ")[0]); return one(S.team.filter(t=>!low(t.name).includes(" ")&&first.includes(low(t.name)))); }
  function read(text){
    let d; try{ d=JSON.parse(text); }catch(e){ return null; } if(!d||d.kind!=="tbn-profiles"||!Array.isArray(d.people)) return null;
    return d.people.filter(p=>p&&p.name).map(p=>({name:String(p.name),also:Array.isArray(p.also)?p.also:[],data:Object.fromEntries(Object.keys(KEYS).map(k=>[k,String((p.data||{})[k]||"").trim()]).filter(([k,v])=>v&&(!DAYS.includes(k)||okDay(v)))),
      files:(p.files||[]).filter(f=>f&&KINDS.includes(f.kind)&&f.name&&okDay(f.day)&&f.data).map(f=>({kind:f.kind,name:String(f.name).slice(0,80),day:f.day,type:f.type||"application/pdf",data:f.data}))}));
  }
  const has=(L,f)=>(L||[]).some(x=>x.kind===f.kind&&x.day===f.day&&low(x.name)===low(f.name));
  const ask=id=>Hub.ask({do:"profile",id:id});

  function pickDlg(){
    if(!needWho(pickDlg)) return; const file=el("input",{type:"file",accept:".json,application/json"}), msg=el("p",{class:"small",role:"status"}), go=el("button",{class:"btn",type:"button",text:"Look at it first",onclick:async()=>{
      const F=file.files[0]; if(!F){ toast("Pick the file first."); return; } go.disabled=true; msg.textContent="Reading the file…"; let P=null; try{ P=read(await F.text()); }catch(e){}
      if(!P||!P.length){ go.disabled=false; msg.textContent="That isn’t a staff profiles file."; return; }
      const plan=[]; for(let i=0;i<P.length;i++){ if(!up(msg)) return; msg.textContent="Checking what’s already there: "+(i+1)+" of "+P.length+"."; lastTouch=Date.now(); const p=P[i], m=match(p), x={p:p,m:m}; plan.push(x); if(!m) continue;
        const r=await ask(m.id); if(!r||!r.item){ go.disabled=false; msg.textContent="It stopped. Nothing has been changed. Try again."; return; }
        x.add=Object.keys(p.data).filter(k=>!r.item[k]); x.differ=Object.keys(p.data).filter(k=>r.item[k]&&low(r.item[k])!==low(p.data[k])); x.files=p.files.filter(f=>!has(r.files,f)); }
      if(up(msg)) planDlg(plan); }});
    openDlg("Fill in from a file",[el("p",{class:"muted",text:"This fills in everyone’s details and papers in one go. You see what it will do before anything changes."}),dropField("Staff profiles file",file),msg],[go,cancelBtn()]);
  }
  const say=x=>!x.m?"Not on the team in HQ, so they’re left out.":[x.add.length&&"Add "+x.add.map(k=>KEYS[k]).join(", ")+".",x.files.length&&"Papers: "+x.files.map(f=>f.name).join(", ")+".",x.differ.length&&"HQ already has a different "+x.differ.map(k=>KEYS[k]).join(", ")+", so that stays as it is."].filter(Boolean).join(" ")||"Already filled in.";
  function planDlg(plan){
    const todo=plan.filter(x=>x.m&&(x.add.length||x.files.length)), papers=todo.reduce((n,x)=>n+x.files.length,0), rows=new Map(), msg=el("p",{class:"small",role:"status"});
    const list=el("div",{class:"sheet"},plan.map(x=>{ const t=el("span",{class:"tag "+(x.m?"plain":"warn"),text:!x.m?"Left out":todo.includes(x)?"Ready":"Nothing to add"}); rows.set(x,t); return el("div",{class:"row wrap"},el("div",{class:"grow"},el("div",{class:"label",text:x.m?x.m.name:x.p.name}),el("div",{class:"small muted",text:say(x)})),t); }));
    const go=el("button",{class:"btn",type:"button",text:"Fill in "+many(todo.length,"profile"),onclick:async()=>{ go.disabled=true; const why=await run(todo,rows,msg); if(!up(msg)){ toast(why||"All filled in"); return; } if(why){ msg.textContent=why+" What’s already gone on is kept. Pick the file again to carry on where it stopped."; go.hidden=true; return; } go.hidden=true; msg.textContent="All filled in. You can delete the file from your computer now."; render("bg"); }});
    openDlg("What it will fill in",[el("p",{class:"muted",text:todo.length?many(todo.length,"person").replace("persons","people")+" and "+many(papers,"paper")+". It only fills in empty boxes. Keep this open while it works.":"There’s nothing left to add."}),msg,list],[todo.length?go:null,el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true);
  }
  /* Says why it stopped, or nothing if it all went on */
  async function run(todo,rows,msg){
    const total=todo.reduce((n,x)=>n+x.files.length,0); let n=0, checked=false; const gone="It stopped because the window was closed.";
    for(const x of todo){
      const tag=rows.get(x); tag.textContent="Working…"; lastTouch=Date.now(); if(!up(msg)) return gone;
      if(x.add.length){ msg.textContent="Filling in "+x.m.name+"’s details."; const r=await ask(x.m.id); if(!r||!r.item) return "It couldn’t open "+x.m.name+"’s profile."; const P=r.item, m=S.team.find(t=>t.id===x.m.id)||x.m, d={title:m.title||""};
        ["full","phone","email","address","ecName","ecRel","ecPhone","medical","dob","started","probation","reviewed","review","contract","rtw","rtwUntil","left","keep"].forEach(k=>{ d[k]=P[k]||x.p.data[k]||""; });
        if(!await save([{op:"profileSave",id:x.m.id,v:P.v||0,data:d}])) return "It couldn’t save "+x.m.name+"’s details."; }
      for(const f of x.files){ if(!up(msg)) return gone; n++; lastTouch=Date.now(); msg.textContent="Paper "+n+" of "+total+": "+x.m.name+", "+f.name+". Each one takes a few seconds.";
        if(!await Hub.docs({do:"sFileAdd",who:x.m.id,kind:f.kind,name:f.name,day:f.day,until:"",type:f.type,data:f.data})) return "It couldn’t add “"+f.name+"” for "+x.m.name+".";
        if(!checked){ msg.textContent="Opening the first paper again to check it."; const r=await ask(x.m.id), k=r&&(r.files||[]).find(y=>has([y],f)), g=k&&await Hub.ask({do:"sFileGet",id:k.id}); if(!g||g.data!==f.data) return "The first paper didn’t come back the same, so no more were added."; checked=true; } }
      tag.textContent="Done"; tag.className="tag ok";
    }
    return "";
  }
  return {button,read,match};
})();
