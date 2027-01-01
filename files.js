"use strict";
/* ---- Documents: what the café must keep on top of, when each one is due, and the files themselves ----
   Files are stored in the café's own Google Drive. One is only fetched when somebody opens it, and it's forgotten when the pop-up closes. */
const Docs=(()=>{
  const GROUPS=["Policies and insurance","Servicing and tests","Risk assessments","Training","Licences and registrations","Inspections and certificates","Staff and other paperwork","Other"], OWN="Directors only"; /* OWN: the server sends these to directors and nobody else. They show on the Insurance page, not here. */
  const LAW={law:["plain","The law"],advice:["plain","Official advice"],ours:["plain","Our own rule"],ask:["plain","Check if we need it"]}, EVERY=[[0,"No set time"],[1,"Every month"],[3,"Every 3 months"],[6,"Every 6 months"],[12,"Every year"],[24,"Every 2 years"],[36,"Every 3 years"],[60,"Every 5 years"]];
  const every=m=>(EVERY.find(e=>e[0]===(m||0))||[0,"Every "+m+" months"])[1], size=b=>b>1048576?(b/1048576).toFixed(1)+" MB":Math.max(1,Math.round(b/1024))+" KB", big=8*1048576;
  const months=(k,n)=>{ const [y,m,d]=k.split("-").map(Number), t=new Date(y,m-1+n,1); t.setDate(Math.min(d,new Date(t.getFullYear(),t.getMonth()+1,0).getDate())); return dayKey(t); };
  const tag=f=>{ if(f.missing) return f.who?["plain",f.who+" does this"]:["warn","Nothing on file"]; const c=certState(f.expires), w=f.every?["Was due ","Due ","Next due "]:["Ran out ","Runs out ","In date until "]; return c?[c,w[c==="fail"?0:c==="warn"?1:2]+niceDate(f.expires)]:f.every?["warn","Needs a date"]:["plain","No end date"]; };
  const file=f=>(f.kept||[]).find(k=>k.name), rank=f=>({fail:0,warn:1})[tag(f)[0]]??2, byDate=(a,b)=>rank(a)-rank(b)||(a.expires||"9").localeCompare(b.expires||"9")||a.name.localeCompare(b.name);
  const secure=u=>/^https:\/\//.test(u||"");

  /* ----- opening a file ----- */
  let url=null; const drop=()=>{ if(url) URL.revokeObjectURL(url); url=null; };
  /* ask and back are for a file that lives somewhere else, such as a staff profile */
  async function open(f,k,ask,back){
    drop(); const box=el("div",{role:"status"},el("p",{class:"muted",text:"Fetching it from Google Drive…"}));
    openDlg(f.name,box,[back?btnTo("Back",()=>{ drop(); back(); }):null,el("button",{class:"btn quiet",type:"button",text:"Close",onclick:()=>{ closeDlg(); drop(); }})],true); $("dlg").addEventListener("close",drop,{once:true});
    const r=await Hub.ask(ask||{do:"fileGet",id:f.id,at:k.at}); if(!box.isConnected) return; if(!r){ box.replaceChildren(el("p",{text:"It couldn’t be opened. Close this and try again."})); return; }
    const raw=atob(r.data), b=new Uint8Array(raw.length); for(let i=0;i<raw.length;i++) b[i]=raw.charCodeAt(i);
    const blob=new Blob([b],{type:r.type}), F=new File([blob],r.name,{type:r.type}); url=URL.createObjectURL(blob);
    const share=matchMedia("(pointer:coarse)").matches&&navigator.canShare&&navigator.canShare({files:[F]});
    box.replaceChildren(el("div",{class:"bar"},el("a",{class:"btn",href:url,download:r.name,text:"Download"}),r.type==="application/pdf"&&!share?el("a",{class:"btn ghost",href:url,target:"_blank",text:"Open in a new tab"}):null,share?el("button",{class:"btn ghost",type:"button",text:"Open or share",onclick:()=>navigator.share({files:[F]}).catch(()=>{})}):null),
      r.type==="application/pdf"?el("p",{class:"muted",text:"It’s a PDF, "+size(b.length)+"."}):el("img",{class:"docimg",src:"data:"+r.type+";base64,"+r.data,alt:f.name}));
  }

  /* ----- adding one: a photo is made smaller first, so it goes up quickly ----- */
  const b64=blob=>new Promise((ok,no)=>{ const r=new FileReader(); r.onload=()=>ok(String(r.result).split(",")[1]||""); r.onerror=no; r.readAsDataURL(blob); });
  async function ready(f){
    if(f.type==="application/pdf"||/\.pdf$/i.test(f.name)){ if(f.size>big) throw "That PDF is over 8 MB. Try a smaller one."; return {type:"application/pdf",data:await b64(f)}; }
    let i; try{ i=new Image(); i.src="data:"+(f.type||"image/jpeg")+";base64,"+await b64(f); await i.decode(); }catch(e){ throw "Pick a PDF or a photo. That one can’t be read."; }
    const s=Math.min(1,2400/Math.max(i.naturalWidth,i.naturalHeight)), c=document.createElement("canvas"); c.width=Math.round(i.naturalWidth*s); c.height=Math.round(i.naturalHeight*s); const x=c.getContext("2d"); x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(i,0,0,c.width,c.height); return {type:"image/jpeg",data:c.toDataURL("image/jpeg",.85).split(",")[1]};
  }
  function addDlg(f){
    const day=el("input",{type:"date",value:today()}), pick=el("input",{type:"file",accept:"application/pdf,image/*"}), until=el("input",{type:"date"}), msg=el("p",{class:"small",role:"status"}), next=()=>{ const n=f.every&&day.value?months(day.value,f.every):""; return n&&(f.group===GROUPS[0]||f.group===OWN)?addDays(n,-1):n; }; /* a year of cover ends the day before the next one starts */
    until.value=certState(f.expires)==="ok"?f.expires:next(); let mine=certState(f.expires)==="ok"; const last=(f.kept||[])[0]; if(last&&!last.name&&last.until&&last.until===f.expires&&last.until>=today()){ day.value=last.day; until.value=last.until; mine=true; } /* the dates are in already and only the file is missing */
    until.oninput=()=>{ mine=true; }; day.onchange=()=>{ if(!mine) until.value=next(); };
    const go=el("button",{class:"btn",type:"button",text:"Save",onclick:async()=>{
      const F=pick.files[0]; if(!day.value){ toast("Put in the date it was done or starts."); return; } if(until.value&&until.value<=day.value){ toast("The next date needs to be after the first one."); return; }
      go.disabled=true; let up={}; try{ if(F){ msg.textContent="Getting the file ready…"; up=await ready(F); msg.textContent="Sending it to Google Drive. Keep this open…"; } }catch(e){ msg.textContent=""; go.disabled=false; toast(typeof e==="string"?e:"That file couldn’t be read."); return; }
      const ok=await Hub.docs(Object.assign({do:"fileAdd",id:f.id,day:day.value,until:until.value},up)); go.disabled=false; msg.textContent=""; if(ok&&go.isConnected){ closeDlg(); toast(F?"File saved":"Date saved"); } }});
    openDlg(f.name,[f.why&&el("p",{class:"muted",text:f.why}),field("Photo or PDF (you can add it later)",pick),field("Date it was done, or starts",day),field(f.every?"Next due, or runs out":"Runs out on (leave blank if it doesn’t)",until),msg],[go,cancelBtn()]);
  }

  /* ----- one document: its details and everything kept before ----- */
  function editDlg(f,kind){
    const d=f||{name:"",group:kind||"Other"}, name=el("input",{type:"text",maxlength:"120",value:d.name}), grp=el("select",null,(lvl()>=2?[...GROUPS,OWN]:GROUPS).map(g=>el("option",{value:g,text:g,selected:g===d.group}))), exp=el("input",{type:"date",value:d.expires||""}), link=el("input",{type:"url",maxlength:"600",value:d.link||"",placeholder:"https://"}), notes=el("textarea",{maxlength:"600"}), have=el("input",{type:"checkbox",checked:!d.missing}), who=el("input",{type:"text",maxlength:"60",value:d.who||"",placeholder:"Such as Market Hall"}), ev=[...EVERY]; if(!ev.some(e=>e[0]===(d.every||0))) ev.push([d.every,every(d.every)]);
    const often=el("select",null,ev.map(e=>el("option",{value:String(e[0]),text:e[1],selected:e[0]===(d.every||0)}))); notes.value=d.notes||"";
    openDlg(f?"Edit document":"Add document",[field("Name",name),field("Kind",grp),field("How often",often),field("Runs out, or next due (leave blank if it doesn’t)",exp),el("label",{class:"c"},have,"We have this one"),field("Someone else does this (their name)",who),field("Notes",notes),field("Link, if it’s kept somewhere else",link),
      (f&&(f.kept||[]).length)?el("div",null,el("h3",{text:"Kept so far"}),el("div",{class:"sheet"},f.kept.map(k=>el("div",{class:"row wrap"},el("div",{class:"grow"},el("div",{text:niceDate(k.day)+(k.until?" to "+niceDate(k.until):"")}),el("div",{class:"small muted",text:(k.name?size(k.size)+", added":k.paper?"Signed in HQ":"Date only, added")+" by "+k.by})),k.name&&btnTo("Open",()=>open(f,k)),k.name&&lvl()>=2&&el("button",{class:"btn quiet",type:"button",text:"Take off",onclick:()=>confirmDlg("Take this file off?","It moves to the bin in the café’s Google Drive, where it stays for 30 days.","Take it off",()=>Hub.docs({do:"fileDrop",id:f.id,at:k.at}))}))))):null],
     [el("button",{class:"btn",type:"button",text:"Save document",onclick:async()=>{ if(!name.value.trim()){toast("Type a name."); return;} if(link.value.trim()&&!secure(link.value.trim())){toast("The link needs to start with https://"); return;}
        const id=await saveDoc("files",f?f.id:null,{name:name.value.trim(),group:grp.value,open:grp.value!==OWN,every:Number(often.value),expires:exp.value,who:who.value.trim(),link:link.value.trim(),notes:notes.value.trim(),missing:!have.checked}); if(!id) return; closeDlg(); toast("Document saved"); if(!f&&S.files[id]) addDlg(Object.assign({id:id},S.files[id])); }}),
      f&&(lvl()>=2||!(f.kept||[]).length)&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove "+f.name+"?","It comes off this list, and you won’t be reminded about it. Any files stay in the café’s Google Drive.","Remove",()=>delDoc("files",f.id))}),cancelBtn()]);
  }

  /* ----- the page ----- */
  const row=f=>{ const t=tag(f), k=file(f), l=LAW[f.law], can=boss(); return el("div",{class:"row docrow"},el("div",{class:"grow"},el("div",{class:"label",text:f.name}),el("div",{class:"tags"},el("span",{class:"tag "+t[0],text:t[1]}),l&&el("span",{class:"tag "+l[0],text:l[1]}),f.every?el("span",{class:"tag plain",text:every(f.every)}):null,f.who&&!f.missing?el("span",{class:"tag plain",text:f.who+" does this"}):null),
      (f.why||secure(f.ref))&&el("details",{class:"why"},el("summary",{text:"Why it’s here"}),f.why&&el("p",{class:"small",text:f.why}),secure(f.ref)&&el("a",{class:"small",href:f.ref,target:"_blank",rel:"noopener noreferrer",text:"Read the official page"})),f.notes&&el("div",{class:"small muted",text:f.notes})),
    el("div",{class:"acts"},Papers.forFile(f.id)?btnTo("Read or sign it",()=>Papers.open(Papers.forFile(f.id))):null,k?btnTo("Open",()=>open(f,k)):secure(f.link)&&el("a",{class:"btn ghost",href:f.link,target:"_blank",rel:"noopener noreferrer",text:"Open"}),can&&el("button",{class:"btn"+(rank(f)<2&&!f.missing?"":" ghost"),type:"button","aria-label":(k?"Add the new one for ":"Add file or date for ")+f.name,text:k?"Add the new one":"Add file or date",onclick:()=>addDlg(f)}),can&&el("button",{class:"btn quiet",type:"button","aria-label":"Edit "+f.name,text:"Edit",onclick:()=>editDlg(f)}))); };
  function view(){
    const L=fileList().filter(f=>f.group!==OWN).sort(byDate), bad=L.filter(f=>rank(f)===0).length, soon=L.filter(f=>!f.missing&&rank(f)<2), miss=L.filter(f=>f.missing&&!f.who), order={law:0,advice:1}, rest=L.filter(f=>!soon.includes(f)&&!miss.includes(f));
    miss.sort((a,b)=>(order[a.law]??2)-(order[b.law]??2)||a.name.localeCompare(b.name));
    return [el("h2",{text:"Documents"}),bad?el("p",{class:"banner",text:bad+(bad===1?" is":" are")+" out of date. An inspector may ask to see "+(bad===1?"it.":"them.")}):null,
      el("p",{class:"muted",text:"HQ warns you here and on the home page from 60 days before each date. Emails go to the café’s alert address 60, 30 and 7 days before, and on the day."}),
      boss()&&el("div",{class:"bar"},btnTo("Add document",()=>editDlg(null),true)),
      soon.length?section("Sort these first",soon.length,soon.map(row),""):null,miss.length?section("Nothing on file yet",miss.length,miss.map(row),""):null,
      ...GROUPS.map(g=>{ const F=rest.filter(f=>(GROUPS.includes(f.group)?f.group:"Other")===g); return F.length?section(g,F.length,F.map(row),""):null; }),
      !L.length&&el("div",{class:"sheet"},emptyRow("No documents yet."))];
  }
  return {tag,view,open,ready,row,editDlg,byDate,rank,OWN,at:f=>["biz",f.group===OWN?"insure":"files"]};
})();
