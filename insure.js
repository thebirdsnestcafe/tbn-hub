"use strict";
/* ---- Insurance: the café's cover in one place, for directors ----
   The certificates are kept with everything else in Documents (files.js). This page only picks them out. */
const Insure=(()=>{
  const cover=f=>f.group==="Policies and insurance"&&/insur|liabilit/i.test(f.name), none=f=>f.missing&&!f.who;
  /* ---------- several certificates at once ----------
     Reads each PDF on this device, works out which one it is and what dates it has, and shows that before anything is added.
     It knows two kinds: the employers' liability certificate, and a market traders' membership, which goes to the entry with that person's first name in it. */
  const EL="nf6", plain=t=>String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""), tight=t=>plain(t).replace(/[^a-z0-9/-]+/g,""), MONTH=["january","february","march","april","may","june","july","august","september","october","november","december"];
  const real=(y,m,d)=>{ const k=y+"-"+String(m).padStart(2,"0")+"-"+String(d).padStart(2,"0"); return +m>0&&+m<13&&+d>0&&addDays(k,0)===k?k:""; };
  function understand(lines){
    const t=tight(lines.join(" ")), long=re=>{ const x=re.exec(t); return x?real(x[3],MONTH.indexOf(x[2])+1,x[1]):""; }, W="(\\d{1,2})("+MONTH.join("|")+")(\\d{4})";
    if(t.includes("certificateofemployersliabilityinsurance")){ const day=long(new RegExp("dateofcommencementofinsurance"+W)), until=long(new RegExp("dateofexpiryofinsurance"+W)); return day&&until&&until>day?{kind:"el",day,until}:null; }
    if(t.includes("proofofmembership")){ const x=/membershipnumberexpiry[\d/]+-(\d\d)\/(\d\d)\/(\d{4})/.exec(t), n=lines.map(l=>/^\s*name:\s*(\S+)/i.exec(l)).find(Boolean), until=x?real(x[3],x[2],x[1]):""; return until&&n?{kind:"member",name:plain(n[1]),until}:null; }
    return null;
  }
  async function linesOf(f){
    const lib=await import("./vendor/pdf.min.mjs"); lib.GlobalWorkerOptions.workerSrc="vendor/pdf.worker.min.mjs"; const task=lib.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false,disableFontFace:true,useSystemFonts:false,verbosity:0});
    try{ const doc=await task.promise; if(doc.numPages>3) return []; const out=[]; for(let n=1;n<=doc.numPages;n++){ const rows=[]; (await (await doc.getPage(n)).getTextContent()).items.forEach(i=>{ if(!i.str) return; const x=i.transform[4], y=i.transform[5]; let r=rows.find(r=>Math.abs(r.y-y)<4); if(!r) rows.push(r={y,p:[]}); r.p.push([x,i.str]); }); rows.sort((a,b)=>b.y-a.y).forEach(r=>out.push(r.p.sort((a,b)=>a[0]-b[0]).map(p=>p[1]).join(""))); } return out; } finally{ task.destroy(); }
  }
  /* Where one belongs: {doc, day, until}, or say, which is why it is left out */
  function place(u){
    if(!u) return {say:"Left out. It isn’t a certificate HQ can read. Add it by hand if you need it."};
    const L=fileList(), to=u.kind==="el"?L.filter(f=>f.id===EL):L.filter(f=>f.group===Docs.OWN&&/member/i.test(f.name)&&plain(f.name).split(/[^a-z]+/).includes(u.name)); if(to.length!==1) return {say:"Left out. HQ couldn’t tell which entry it belongs to. Add it by hand."};
    const doc=to[0], same=(doc.kept||[]).filter(k=>k.until===u.until), day=u.day||(same[0]&&same[0].day)||today(); if(day>=u.until) return {say:"Left out. It has already run out."};
    return same.some(k=>k.name&&k.day===day)?{say:"Already on: "+doc.name+"."}:{doc,day,until:u.until};
  }
  function pickDlg(){
    const file=el("input",{type:"file",accept:"application/pdf",multiple:true}), msg=el("p",{class:"small",role:"status"}), list=el("div",{class:"sheet",hidden:true}), up=()=>msg.isConnected; let plan=[], turn=0;
    const go=el("button",{class:"btn",type:"button",text:"Save them",disabled:true,onclick:async()=>{
      go.disabled=file.disabled=true; let n=0; const todo=plan.filter(x=>x.doc), stop=why=>{ if(up()){ msg.textContent=why+(n?" "+n+" of "+todo.length+" went on.":""); file.disabled=false; } else toast(why); };
      for(const x of todo){ if(!up()) return stop("It stopped because the window was closed."); msg.textContent="Saving "+(n+1)+" of "+todo.length+": "+x.doc.name+". Keep this open."; x.tag.textContent="Saving…";
        let F; try{ F=await Docs.ready(x.f); }catch(e){ return stop(typeof e==="string"?e:"That file couldn’t be read."); }
        if(!await Hub.docs(Object.assign({do:"fileAdd",id:x.doc.id,day:x.day,until:x.until},F))) return stop("“"+x.doc.name+"” didn’t save.");
        /* opened again and compared, so a "Saved" here means Google really has it */
        const k=((S.files[x.doc.id]||{}).kept||[]).filter(k=>k.name&&k.day===x.day&&k.until===x.until).sort((a,b)=>b.at-a.at)[0], back=k&&await Hub.ask({do:"fileGet",id:x.doc.id,at:k.at}); if(!back||back.data!==F.data) return stop("“"+x.doc.name+"” was sent, but it didn’t open the same. Check it on the page.");
        n++; x.tag.textContent="Saved"; x.tag.className="tag ok"; }
      const done=(n===1?"It’s":"All "+n+" are")+" saved, and each one opens."; if(!up()) return toast(done); msg.textContent=done; go.hidden=true; no.textContent="Close"; }}), no=cancelBtn();
    file.onchange=async()=>{
      const my=++turn, F=[...file.files], next=[]; go.disabled=true; plan=[]; list.hidden=true; if(!F.length){ msg.textContent=""; return; } msg.textContent="Reading "+(F.length===1?"it":"them")+"…";
      for(const f of F){ let u=null; try{ u=understand(await linesOf(f)); }catch(e){ console.log("Couldn’t read a PDF"); } if(my!==turn||!up()) return; const x=Object.assign({f:f},place(u)); if(x.doc&&next.some(y=>y.doc&&y.doc.id===x.doc.id&&y.until===x.until)){ delete x.doc; x.say="Left out. It’s the same as another one you picked."; } next.push(x); }
      plan=next; const n=plan.filter(x=>x.doc).length; plan.forEach(x=>{ x.tag=el("span",{class:"tag plain",text:x.doc?"Ready":"Left out"}); });
      list.replaceChildren(...plan.map(x=>el("div",{class:"row wrap"},el("div",{class:"grow"},el("div",{class:"label",text:x.doc?x.doc.name:x.f.name}),el("div",{class:"small muted",text:x.doc?"Runs out "+niceDate(x.until)+". From "+x.f.name:x.say})),x.tag))); list.hidden=false;
      msg.textContent=n?"Check the dates, then save.":"There’s nothing to add."; go.disabled=!n; };
    openDlg("Add certificates from PDFs",[el("p",{class:"muted",text:"Pick them all at once. HQ works out which is which, and shows you before it saves anything."}),dropField("Certificates",file),msg,list],[go,no]);
  }

  function view(){
    const L=fileList().sort((a,b)=>none(a)-none(b)||Docs.byDate(a,b)), shared=L.filter(cover), own=L.filter(f=>f.group===Docs.OWN), all=shared.concat(own).filter(f=>!f.missing), out=all.filter(f=>Docs.rank(f)===0), bare=all.filter(f=>!(f.kept||[]).some(k=>k.name)&&!f.link&&f.id!=="md_public"); /* public liability is proved by the membership certificates */
    return [el("h2",{text:"Insurance"}),
      out.length?el("p",{class:"banner",text:"Out of date: "+out.map(f=>f.name).join(", ")+". Add the new certificate as soon as you have it."}):null,
      bare.length?el("p",{class:"banner",text:"The dates are in, but there’s no copy yet for: "+bare.map(f=>f.name).join(", ")+"."}):null,
      el("p",{class:"muted",text:"HQ reminds you here, on the dashboard and on the bell from 60 days before each one runs out. Emails go to the café’s alert address 60, 30 and 7 days before, and on the day."}),
      el("div",{class:"bar"},S.practice?null:btnTo("Add certificates from PDFs",()=>pickDlg(),true),btnTo("Add a certificate",()=>Docs.editDlg(null,Docs.OWN),!!S.practice)),
      section("Insurance",shared.length,shared.map(Docs.row),"None yet."),
      el("p",{class:"small muted",text:"Keep a printed copy of the employers’ liability certificate where staff can see it. That’s the law."}),
      section("Directors only",own.length,own.map(Docs.row),"None yet."),
      el("p",{class:"small muted",text:"Only directors can open these, or see that they’re here."})];
  }
  return {view,understand};
})();
