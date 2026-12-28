"use strict";
/* ---- Lateness, returning to work, and the extra parts of a staff file ----
   A manager gets one page: write down lateness, and fill in a return to work form. Both go straight on to the person's file, and a manager only ever gets back what they wrote.
   The rest is for directors, inside a staff profile: files, uniform and keys, and what is coming up.
   What a manager wrote is fetched when the page opens and forgotten when HQ locks. */
const Away=(()=>{
  const FILE={contract:"Contract",rtw:"Right to work",cert:"Certificate",sick:"Fit note",letter:"Letter",other:"Something else"}, KIT=["T-shirt","Jumper","Apron","Chef jacket","Keys"];
  const kb=b=>b>1048576?(b/1048576).toFixed(1)+" MB":Math.max(1,Math.round(b/1024))+" KB", inp=(o,v)=>{ const n=el("input",o); n.value=v==null?"":String(v); return n; };

  /* ----- the manager's page ----- */
  let got=null, busy=false; const key=()=>(S.me?S.me.id:"")+(S.practice?"p":"")+(S.as||"");
  const fresh=()=>got&&got.key===key()&&Date.now()-got.at<60000;
  async function fetchMine(){ if(busy||fresh()) return; busy=true; const k=key(), r=await Hub.ask({do:"lates"}); busy=false; if(k!==key()) return; got={key:k,at:Date.now(),L:r?r.lates:got&&got.key===k?got.L:null}; if(S.tab==="absence") render("bg"); }
  function view(){
    fetchMine(); const L=got&&got.key===key()?got.L:null, waiting=!got||got.key!==key(), F=Hr.returns();
    const row=n=>el(n.can?"button":"div",{class:"row wrap",type:n.can?"button":null,onclick:n.can?()=>lateDlg(draft(n)):null},el("span",{class:"grow"},el("span",{class:"label",text:n.name+": "+n.mins+(n.mins===1?" minute late":" minutes late")}),n.text&&el("div",{class:"pre",text:n.text}),n.agreed&&el("div",{class:"pre"},el("b",{text:"What you agreed: "}),n.agreed),el("div",{class:"small muted",text:niceDate(n.day)+(n.can?" · you can change it today":"")})),n.can&&el("span",{class:"muted","aria-hidden":"true",text:"›"}));
    return [el("div",{class:"head"},el("h2",{text:"Lateness and absence"}),el("div",{class:"bar"},btnTo("Write down lateness",()=>lateDlg(draft()),true),F.can&&btnTo("Fill in a return to work form",()=>Hr.fill("hr3")))),
      el("p",{class:"muted",text:"What you write goes straight on to the person’s file. Stick to what happened, because they can ask to read it."}),
      section("Return to work forms",F.logs.length,F.logs.map(Hr.logRow),F.can?"None yet. Fill one in with someone on their first day back.":"A director has switched this form off for you."),
      section("Lateness you’ve written down",L?L.length:null,L?L.map(row):[],waiting?"Fetching it…":L?"Nothing in the last 12 months.":"It couldn’t be fetched. Open this page again to try once more.")];
  }
  const draft=n=>({title:(n?"the lateness note about ":"a lateness note")+(n?n.name:""),id:n&&n.id,v:n&&n.v,name:n&&n.name,x:n?{who:n.who,day:n.day,mins:String(n.mins),text:n.text||"",agreed:n.agreed||""}:{who:"",day:today(),mins:"",text:"",agreed:""}});
  function lateDlg(d){
    const x=d.x, bind=(n,k)=>{ n.value=x[k]; n.addEventListener("input",()=>{ x[k]=n.value; }); return n; }, who=el("select",{onchange:e=>{ x.who=e.target.value; }},el("option",{value:"",text:"Choose…"}),S.team.filter(m=>m.id!==S.me.id&&m.role!=="Director").map(m=>el("option",{value:m.id,text:m.name,selected:m.id===x.who})));
    Hr.show(Hr.start(d,lateDlg),d.id?"Change this note":"Write down lateness",[el("p",{class:"muted",text:"They can ask to read this, so keep to what happened and what you both said."}),d.id?el("p",{},el("b",{text:d.name})):field("Who was late?",who),
      el("div",{class:"two"},field("Day",bind(el("input",{type:"date",max:today()}),"day")),field("How many minutes late?",bind(el("input",{type:"text",inputmode:"numeric",maxlength:"4"}),"mins"))),
      field("What they said (optional)",bind(el("textarea",{maxlength:"2000",rows:"3"}),"text")),field("What you agreed (optional)",bind(el("textarea",{maxlength:"2000",rows:"3"}),"agreed")),el("p",{class:"small muted",text:"Leave out health details. If it’s about their health, speak to a director instead."})],
      [btnTo("Save note",async()=>{ if(!x.who){ toast("Pick who was late."); who.focus(); return; } const m=num(x.mins); if(!(m>0)){ toast("Type how many minutes late."); return; } if(await save([{op:"lateSave",id:d.id||undefined,v:d.v,data:{who:x.who,day:x.day,mins:m,text:x.text,agreed:x.agreed}}])){ got=null; closeDlg(); toast("Saved on their file"); render(); } },true),cancelBtn()]);
  }

  /* ----- inside a profile: files ----- */
  function files(id,name,L,back){
    return [el("div",{class:"head"},el("h3",{text:"Contract and other files"}),btnTo("Add a file",()=>fileDlg(id,name,back))),
      el("div",{class:"sheet"},L.length?L.map(f=>el("div",{class:"row wrap"},el("div",{class:"grow"},el("div",{class:"label",text:f.name}),el("div",{class:"small muted",text:[f.name!==FILE[f.kind]&&FILE[f.kind],niceDate(f.day),kb(f.size),"added by "+f.by].filter(Boolean).join(" · ")})),
        btnTo("Open",()=>Docs.open({name:name+": "+f.name},null,{do:"sFileGet",id:f.id},back)),el("button",{class:"btn quiet",type:"button",text:"Take off",onclick:()=>confirmDlg("Take “"+f.name+"” off?","It moves to the bin in the café’s Google Drive, where it stays for 30 days.","Take it off",async()=>{ if(await Hub.docs({do:"sFileDrop",id:f.id})) toast("Taken off"); })}))):emptyRow("No files yet."))];
  }
  function fileDlg(id,name,back){
    const kind=el("select",null,Object.keys(FILE).map(k=>el("option",{value:k,text:FILE[k]}))), nm=inp({type:"text",maxlength:"80",placeholder:"Such as Contract 2026"}), day=inp({type:"date",max:today()},today()), until=inp({type:"date"}), pick=el("input",{type:"file",accept:"application/pdf,image/*"}), msg=el("p",{class:"small",role:"status"}), dayBox=field("Date signed",day), endBox=field("Right to work runs out (leave blank if it doesn’t)",until);
    const draw=()=>{ const k=kind.value; endBox.hidden=k!=="rtw"; dayBox.firstChild.textContent=k==="contract"?"Date signed":k==="rtw"?"Date you checked it":"Date on it"; }; kind.addEventListener("change",draw); draw();
    const go=el("button",{class:"btn",type:"button",text:"Save",onclick:async()=>{ const F=pick.files[0]; if(!F){ toast("Pick the file first."); return; } if(!day.value){ toast("Put in the date."); return; }
      go.disabled=true; let up; try{ msg.textContent="Getting the file ready…"; up=await Docs.ready(F); msg.textContent="Sending it to Google Drive. Keep this open…"; }catch(e){ msg.textContent=""; go.disabled=false; toast(typeof e==="string"?e:"That file couldn’t be read."); return; }
      const ok=await Hub.docs(Object.assign({do:"sFileAdd",who:id,kind:kind.value,name:nm.value.trim(),day:day.value,until:kind.value==="rtw"?until.value:""},up)); go.disabled=false; msg.textContent=""; if(ok&&go.isConnected)back(); /* the file shows on the profile, so no message is needed */ }});
    Hr.show({},"Add a file for "+name,[el("p",{class:"muted",text:"Only you and the other director can open it. Leave out anything with bank details on it."}),field("What is it?",kind),field("Name (optional)",nm),dayBox,endBox,field("Photo or PDF",pick),msg],[go,btnTo("Back",back)]);
  }

  /* ----- inside a profile: uniform and keys ----- */
  function kit(id,P,back){
    const K=P.kit||[], out=k=>!k.back;
    return [el("div",{class:"head"},el("h3",{text:"Uniform and keys"}),btnTo(K.length?"Change uniform and keys":"Add uniform or keys",()=>kitDlg({title:P.name+"’s uniform and keys",id:id,v:P.v||0,kit:K.map(k=>({what:k.what,n:String(k.n),out:k.out||"",back:k.back||""}))},back))),
      el("div",{class:"sheet"},K.length?K.map(k=>el("div",{class:"row wrap"},el("div",{class:"grow"},el("div",{class:"label",text:(k.n>1?k.n+" × ":"")+k.what}),el("div",{class:"small muted",text:[k.out&&"given "+niceDate(k.out),k.back&&"came back "+niceDate(k.back)].filter(Boolean).join(" · ")})),el("span",{class:"tag "+(out(k)?P.left?"warn":"plain":"ok"),text:out(k)?P.left?"Not back yet":"They have it":"Back"}))):emptyRow("Nothing written down yet."))];
  }
  function kitDlg(d,back){
    const again=x=>kitDlg(x,()=>People.open(x.id)), box=el("div",{class:"stack"}), add=what=>{ d.kit.push({what:what,n:"1",out:today(),back:""}); draw(); };
    const draw=()=>box.replaceChildren(...(d.kit.length?d.kit.map((k,i)=>{ const b=(n,f)=>{ n.addEventListener("input",()=>{ k[f]=n.value; }); return n; };
      return el("div",{class:"card in kitrow"},el("div",{class:"two"},field("What",b(inp({type:"text",maxlength:"80"},k.what),"what")),field("How many",b(inp({type:"text",inputmode:"numeric",maxlength:"2"},k.n),"n"))),el("div",{class:"two"},field("Given to them on",b(inp({type:"date"},k.out),"out")),field("Came back on",b(inp({type:"date"},k.back),"back"))),el("button",{class:"btn quiet",type:"button",text:"Remove","aria-label":"Remove "+k.what,onclick:()=>{ d.kit.splice(i,1); draw(); }})); }):[emptyRow("Nothing yet. Tap what you gave them.")])); draw();
    Hr.show(Hr.start(d,again),d.title,[el("div",{class:"bar"},KIT.map(t=>btnTo("Add "+t.toLowerCase(),()=>add(t))),btnTo("Add something else",()=>add(""))),box],
      [btnTo("Save",async()=>{ if(await save([{op:"kitSave",id:d.id,v:d.v,kit:d.kit.map(k=>({what:k.what.trim(),n:num(k.n),out:k.out,back:k.back}))}]))back(); },true),btnTo("Back",back)],true);
  }

  /* ----- school age: two weeks off in a row, in the school holidays, every calendar year -----
     Shropshire Council's holidays of two weeks or more. Add each new year's from shropshire.gov.uk when they come out. Schools can differ by a few days. */
  const HOLS=[["2027-03-26","2027-04-11"],["2027-07-22","2027-09-01"],["2027-12-18","2028-01-03"],["2028-04-08","2028-04-23"],["2028-07-22","2028-08-31"]], least=L=>L.reduce((a,b)=>a<b?a:b);
  const kids=()=>S.team.filter(m=>(S.people[m.id]||{}).school).map(m=>{ const P=S.people[m.id], t=today(), y=addDays(t,13).slice(0,4), from=(P.rests||[]).find(d=>d.slice(0,4)===y)||"", known=HOLS.some(h=>h[0].slice(0,4)===y);
      /* the parts of each holiday they could still use: this year, still school age, and two weeks long */
      const fits=HOLS.map(h=>[h[0]<y+"-01-01"?y+"-01-01":h[0],least([h[1],y+"-12-31",P.school])]).filter(h=>addDays(h[0],13)<=h[1]), can=fits.filter(h=>addDays(h[1],-13)>=t).map(h=>[h[0]<t?t:h[0],h[1]]);
      return {id:m.id,name:m.name,y:y,until:P.school,from:from,known:known,can:can,inside:!from||!known||HOLS.some(h=>h[0]<=from&&h[1]>=addDays(from,13)),last:can.length?addDays(can[can.length-1][1],-13):""}; });
  const span=(a,b)=>niceDate(a)+" to "+niceDate(b), sats=from=>{ let d=from; while(keyDate(d).getDay()!==6) d=addDays(d,1); return niceDate(d)+" and "+niceDate(addDays(d,7)); };
  function kidRow(k,name){ const bad=!k.from&&k.known&&!k.can.length;
    return el("div",{class:"row wrap"},el("div",{class:"grow"},el("div",{class:"label",text:name?k.name:"Two weeks off in the school holidays"}),
        el("div",{class:"small muted",text:k.from?"Off "+span(k.from,addDays(k.from,13))+", so no shifts on Saturdays "+sats(k.from)+".":bad?"There’s no two-week school holiday left to use before they pass school age or the year ends. Ask the council what to do.":k.can.length?"Could be in "+k.can.map(h=>span(h[0],h[1])).join(", or ")+".":"Pick two weeks when their school is on holiday."}),
        k.from&&!k.inside&&el("div",{class:"small",text:"That isn’t all inside Shropshire’s school holidays, so check it with their school."}),el("div",{class:"small muted",text:"School age until "+niceDate(k.until)+"."})),
      el("span",{class:"tag "+(k.from?k.inside?"ok":"warn":bad?"fail":"warn"),text:k.from?"Set for "+k.y:"Not set for "+k.y}),btnTo(k.from?"Change the two weeks":"Add the two weeks",()=>restDlg(k))); }
  function restDlg(k){ const d=inp({type:"date",min:k.y+"-01-01",max:k.y+"-12-18"},k.from||(k.can[0]||[""])[0]), say=el("p",{class:"small",role:"status"}), look=()=>{ say.textContent=d.value?"Off "+span(d.value,addDays(d.value,13))+". That covers Saturdays "+sats(d.value)+".":""; }; d.addEventListener("input",look); look();
    openDlg(k.name+"’s two weeks off in "+k.y,[el("p",{class:"muted",text:"They can’t work at all in these two weeks, so leave them off the rota."}),field("First day off",d),say,k.can.length?el("p",{class:"small muted",text:"Shropshire’s school holidays they can use: "+k.can.map(h=>span(h[0],h[1])).join(", or ")+". Some schools differ, so check with theirs."}):null],
      [btnTo("Save",async()=>{ if(!d.value){ toast("Pick the first day."); return; } if(await save([{op:"restSave",id:k.id,from:d.value}])){ closeDlg(); toast("Saved"); } },true),k.from&&el("button",{class:"btn quiet",type:"button",text:"Take off",onclick:async()=>{ if(await save([{op:"restSave",id:k.id,year:k.y,from:""}])){ closeDlg(); toast("Taken off"); } }}),cancelBtn()]); }
  function schoolAge(){ if(lvl()<2) return []; const K=kids(), no=S.team.filter(m=>m.role!=="Director"&&(S.people[m.id]||{noDob:true}).noDob).map(m=>m.name.split(" ")[0]); if(!K.length&&!no.length) return [];
    return [el("h3",{text:"School-age staff",style:"margin:1.6rem 0 .4rem"}),el("p",{class:"muted",text:"Anyone still of school age must have two weeks in a row with no work in the school holidays, every calendar year. For someone who only works Saturdays, that’s two Saturdays in a row."}),
      el("div",{class:"sheet"},K.length?K.map(k=>kidRow(k,true)):emptyRow("Nobody with a date of birth in HQ is school age.")),no.length?el("p",{class:"small muted",text:"HQ works this out from dates of birth. It hasn’t got one for "+no.join(", ")+"."}):null]; }
  const rest=id=>{ const k=lvl()<2?null:kids().find(k=>k.id===id); return k?kidRow(k):null; };

  /* ----- what's coming up, for the bell and the dashboard. Directors only: the server sends these dates to nobody else. ----- */
  function due(){ const out=[]; if(lvl()<2) return out; const t=today();
    S.team.forEach(m=>{ const d=(S.people[m.id]||{}).due||{};
      if(d.rtwUntil&&d.rtwUntil<=addDays(t,60)) out.push({id:m.id,name:m.name,k:"right to work",day:d.rtwUntil,from:addDays(d.rtwUntil,-60),bad:d.rtwUntil<t,say:d.rtwUntil<t?"right to work ran out on ":"right to work runs out on "});
      if(d.probation&&d.probation>=addDays(t,-30)&&d.probation<=addDays(t,30)) out.push({id:m.id,name:m.name,k:"probation",day:d.probation,from:addDays(d.probation,-30),bad:false,say:d.probation<t?"probation ended on ":"probation ends on "});
      if(d.review&&d.review<=addDays(t,30)) out.push({id:m.id,name:m.name,k:"review",day:d.review,from:addDays(d.review,-30),bad:false,say:d.review<t?"review was due on ":"review is due on "}); });
    kids().forEach(k=>{ if(!k.from&&k.last&&addDays(k.last,-60)<=t) out.push({id:k.id,name:k.name,k:"school",day:k.last,from:addDays(k.last,-60),bad:false,say:"two weeks off in the school holidays need to start by "}); });
    return out.sort((a,b)=>a.day.localeCompare(b.day)); }
  /* what managers have added in the last two weeks */
  function news(){ if(lvl()<2) return []; const cut=Date.now()-14*864e5, boss=new Set(S.team.filter(m=>m.role==="Director").map(m=>m.name));
    return Object.values(S.people).flatMap(p=>(p.news||[]).map(n=>({at:n.at,by:n.by,t:"a lateness note"}))).concat(Object.values(S.hrlog).filter(d=>d.form==="hr3"&&d.done&&d.at>cut&&!boss.has(d.by)).map(d=>({at:d.at,by:d.by,t:"a return to work form"}))); }
  return {view,files,kit,schoolAge,rest,due,news,forget:()=>{ got=null; }};
})();
