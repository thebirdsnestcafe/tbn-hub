"use strict";
/* ---- The food safety report ----
   A PDF to show or send an inspector: a front page, one page a day, and the signed weekly and monthly reviews.
   It is made on the device from the records already in HQ. Gaps, late entries and problems are always shown.
   Google makes the monthly one from this same file: tools/build.sh puts it inside Code.gs without its "async" and "await", and src/eho.js hands it HOST, which stands in for the browser. So nothing outside dlg() may use the page. */
const Rep=(()=>{
  const HOST=typeof RepHost==="undefined"?null:RepHost;
  const W=595,H=842,M=40,INK="0.10 0.18 0.17",MUTE="0.36 0.43 0.42",TEAL="0.118 0.42 0.392",SOFT="0.863 0.914 0.898",LINE="0.82 0.85 0.84",RED="0.66 0.21 0.15",AMB="0.98 0.94 0.82",WHITE="1 1 1";
  /* ---------- a very small PDF writer ---------- */
  const ODD={"€":128,"‚":130,"„":132,"…":133,"•":149,"–":150,"—":151,"‘":145,"’":146,"“":147,"”":148,"−":45,"\u00a0":32};
  const code=c=>{ const n=c.charCodeAt(0); return n>=32&&n<127||n>=160&&n<256?n:ODD[c]||(c.normalize("NFD").charCodeAt(0)<127&&n>32?c.normalize("NFD").charCodeAt(0):63); };
  const esc=s=>[...String(s)].map(c=>{ const n=code(c); return n===40||n===41||n===92?"\\"+String.fromCharCode(n):String.fromCharCode(n); }).join("");
  const pen=HOST?null:document.createElement("canvas").getContext("2d");
  const wide=(s,size,bold)=>{ if(HOST) return HOST.wide(String(s),bold,code)*size/1000; pen.font=(bold?"bold ":"")+"100px Helvetica, Arial, 'Liberation Sans', sans-serif"; return pen.measureText(String(s).replace(/−/g,"-")).width*size/100; };
  const fit=(s,w,size,bold)=>{ s=String(s==null?"":s); if(wide(s,size,bold)<=w) return s; while(s.length>1&&wide(s+"…",size,bold)>w) s=s.slice(0,-1); return s.trimEnd()+"…"; };
  function wrap(s,w,size,bold){ const out=[]; String(s==null?"":s).split(/\n/).forEach(p=>{ let line=""; p.split(/\s+/).forEach(word=>{ while(wide(word,size,bold)>w){ let n=word.length-1; while(n>1&&wide(word.slice(0,n),size,bold)>w) n--; if(line){ out.push(line); line=""; } out.push(word.slice(0,n)); word=word.slice(n); } const t=line?line+" "+word:word; if(wide(t,size,bold)>w){ out.push(line); line=word; } else line=t; }); out.push(line); }); return out; }
  const n2=v=>(Math.round(v*100)/100).toString();
  const bytes=s=>{ const b=new Uint8Array(s.length); for(let i=0;i<s.length;i++) b[i]=s.charCodeAt(i)&255; return b; };
  async function squash(b){ if(HOST) return HOST.squash(b); if(typeof CompressionStream==="undefined") return null; try{ return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer()); }catch(e){ return null; } }
  async function logo(){ if(HOST) return HOST.logo(); try{ const i=new Image(); i.src="logo-wide.png"; await i.decode(); const c=document.createElement("canvas"); c.width=i.naturalWidth; c.height=i.naturalHeight; const x=c.getContext("2d"); x.drawImage(i,0,0); x.globalCompositeOperation="source-in"; x.fillStyle="#1A2E2B"; x.fillRect(0,0,c.width,c.height); x.globalCompositeOperation="destination-over"; x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); return {w:c.width,h:c.height,b:bytes(atob(c.toDataURL("image/jpeg",.9).split(",")[1]))}; }catch(e){ return null; } }
  async function build(pages,title,art,size,key){ /* key: a second picture, drawn with /K */
    const parts=[], at=[]; let len=0; const put=x=>{ const b=typeof x==="string"?bytes(x):x; parts.push(b); len+=b.length; }, obj=(n,x)=>{ at[n]=len; put(n+" 0 obj\n"); [].concat(x).forEach(put); put("\nendobj\n"); };
    put("%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n"); obj(1,"<</Type/Catalog/Pages 2 0 R/Lang(en-GB)>>");
    obj(3,"<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>"); obj(4,"<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>"); obj(5,"<</Title("+esc(title)+")/Producer(TBN HQ)>>");
    if(art) obj(6,["<</Type/XObject/Subtype/Image/Width "+art.w+"/Height "+art.h+"/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length "+art.b.length+">>stream\n",art.b,"\nendstream"]);
    if(key) obj(7,["<</Type/XObject/Subtype/Image/Width "+key.w+"/Height "+key.h+"/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length "+key.b.length+">>stream\n",key.b,"\nendstream"]);
    const kids=[]; let n=key?8:7;
    for(const p of pages){ const raw=bytes(p.join("\n")), z=await squash(raw), b=z||raw; obj(n,["<<"+(z?"/Filter/FlateDecode":"")+"/Length "+b.length+">>stream\n",b,"\nendstream"]); obj(n+1,"<</Type/Page/Parent 2 0 R/MediaBox[0 0 "+(size||[W,H]).join(" ")+"]/Contents "+n+" 0 R/Resources<</Font<</R 3 0 R/B 4 0 R>>"+(art||key?"/XObject<<"+(art?"/L 6 0 R":"")+(key?"/K 7 0 R":"")+">>":"")+">>>>"); kids.push((n+1)+" 0 R"); n+=2; }
    obj(2,"<</Type/Pages/Count "+kids.length+"/Kids["+kids.join(" ")+"]>>"); const x=len; let t="xref\n0 "+n+"\n0000000000 65535 f \n"; for(let i=1;i<n;i++) t+=at[i]==null?"0000000000 65535 f \n":String(at[i]).padStart(10,"0")+" 00000 n \n";
    put(t+"trailer\n<</Size "+n+"/Root 1 0 R/Info 5 0 R>>\nstartxref\n"+x+"\n%%EOF"); return new Blob(parts,{type:"application/pdf"});
  }
  /* ---------- laying things out ---------- */
  function sheet(foot){
    const pages=[]; let p=null, y=0, head=null; const d={
      get y(){return y;}, set y(v){y=v;}, pages,
      page(h){ if(h!==undefined) head=h; p=[]; pages.push(p); y=M; if(S.practice){ d.box(0,0,W,20,AMB); d.text("PRACTICE ONLY. MADE-UP DATA, NOT A REAL RECORD.",M,14,9,true,RED); y=M+4; } if(head) head(pages.length); },
      need(h){ if(y+h>H-38){ d.page(); return true; } return false; },
      text(s,x,ty,size,bold,col){ p.push("BT /"+(bold?"B":"R")+" "+size+" Tf "+(col||INK)+" rg "+n2(x)+" "+n2(H-ty)+" Td ("+esc(s)+") Tj ET"); },
      right(s,x,ty,size,bold,col){ d.text(s,x-wide(s,size,bold),ty,size,bold,col); },
      box(x,ty,w,h,col){ p.push(col+" rg "+n2(x)+" "+n2(H-ty-h)+" "+n2(w)+" "+n2(h)+" re f"); },
      line(x1,x2,ty,col){ p.push((col||LINE)+" RG 0.6 w "+n2(x1)+" "+n2(H-ty)+" m "+n2(x2)+" "+n2(H-ty)+" l S"); },
      tick(x,ty){ p.push(TEAL+" RG 1.5 w 1 J 1 j "+n2(x)+" "+n2(H-ty+3)+" m "+n2(x+2.6)+" "+n2(H-ty)+" l "+n2(x+8)+" "+n2(H-ty+7)+" l S 0 J 0 j"); },
      art(x,ty,w,h){ p.push("q "+n2(w)+" 0 0 "+n2(h)+" "+n2(x)+" "+n2(H-ty-h)+" cm /L Do Q"); },
      ink(sig,x,ty,k){ const c=String(sig).replace(/([ML])/g," $1 ").trim().split(/\s+/), out=[]; let op="m"; for(let i=0;i<c.length;){ if(c[i]==="M"||c[i]==="L"){ op=c[i]==="M"?"m":"l"; i++; continue; } const a=+c[i], b=+c[i+1]; if(!isFinite(a)||!isFinite(b)) break; out.push(n2(x+a*k)+" "+n2(H-ty-b*k)+" "+op); op="l"; i+=2; } if(out.length) p.push(INK+" RG 1.2 w 1 J 1 j "+out.join(" ")+" S 0 J 0 j"); },
      para(s,o){ o=o||{}; const size=o.size||9.5, x=o.x||M, w=o.w||W-M-x; wrap(s,w,size,o.bold).forEach(l=>{ d.need(size+4); y+=size+3; d.text(l,x,y,size,o.bold,o.col); }); y+=o.after==null?3:o.after; },
      title(s,note){ d.need(76); /* room for the headings and a first row too */ y+=7; d.box(M,y,W-2*M,18,SOFT); d.text(s,M+8,y+13,11,true,TEAL); if(note) d.right(fit(note,W-2*M-32-wide(s,11,true),7.5),W-M-8,y+12.5,7.5,false,MUTE); y+=18; },
      /* cols: [heading, width, right?]. A row is a list of cells, or {bad:true, cells:[…], note:"…"}. strike puts a line through the first cell */
      table(cols,rows){
        const top=()=>{ let x=M; y+=11; cols.forEach(c=>{ d.text(c[0],x+(x===M?8:3),y,8,true,MUTE); x+=c[1]; }); y+=4; d.line(M,W-M,y); }; d.need(34); top();
        rows.forEach(r=>{ const cells=r.cells||r, L=cells.map((c,i)=>typeof c==="object"&&c?c:wrap(c,cols[i][1]-10,9,r.bad)), note=r.note?wrap(r.note,W-2*M-24,8.5):[], h=Math.max(...L.map(l=>Array.isArray(l)?l.length:1))*10.5+2.5+note.length*10.5; if(d.need(h+4)) top();
          let x=M; cells.forEach((c,i)=>{ if(L[i].tick!=null){ if(L[i].tick) d.tick(x+6,y+9.7); else d.text("No",x+3,y+10.5,9,true,RED); } else L[i].forEach((t,k)=>{ const tx=x+(i?3:8), ty=y+10+k*10.5; d.text(t,tx,ty,9,r.bad,r.bad?RED:INK); if(r.strike&&!i) d.line(tx,tx+wide(t,9,r.bad),ty-3,INK); }); x+=cols[i][1]; });
          note.forEach((t,k)=>d.text(t,M+16,y+h-3-(note.length-1-k)*10.5,8.5,false,MUTE)); y+=h; d.line(M,W-M,y); });
        y+=3; },
      finish(){ pages.forEach((q,i)=>{ p=q; d.line(M,W-M,H-32); d.text(foot,M,H-20,8,false,MUTE); d.right("Page "+(i+1)+" of "+pages.length,W-M,H-20,8,false,MUTE); }); }
    }; return d;
  }
  /* ---------- what goes in it ---------- */
  const CKN=["open","close","clean","deep"], LISTN=n=>n+(n===1?" time":" times"), when=(at,day)=>time(at)+(dayKey(new Date(at))!==day?", "+shortDate(dayKey(new Date(at))):"");
  const late=e=>e.received?"Sent to HQ at "+e.received.slice(11)+(e.received.slice(0,10)!==e.when?.slice(0,10)?" on "+niceDate(e.received.slice(0,10)):"")+".":"";
  const has=k=>dayClosed(k)||entriesOf(k).some(e=>!["clock","prep","waste"].includes(e.kind));
  const inDay=(at,k)=>at&&dayKey(new Date(at))===k;
  /* every kind of temperature, so none is left out of the count or the problems list */
  const FOODT=e=>e.kind==="probe"||e.kind==="cool"&&e.type==="finish"||e.kind==="log"&&e.value!=null, isOut=e=>e.kind==="log"?e.value!=null&&judge(e.type==="delivery"?"delivery":"cooling",e.value)==="fail":["temp","probe","cool"].includes(e.kind)&&e.status==="fail";
  const what=e=>e.label+(e.kind==="probe"&&PROBE_TYPES[e.type]?", "+PROBE_TYPES[e.type].toLowerCase():e.kind==="cool"?(e.type==="finish"?", cooling":", start of cooling"):""), reads=e=>deg(e.value)+(e.kind==="cool"&&e.qty?" after "+e.qty:"");
  /* "27 Dec at 09:10" from the time Google wrote down, which is already café time */
  const onAt=(t,k)=>t.slice(11,16)+(t.slice(0,10)!==k?", "+shortDate(t.slice(0,10)):"");
  const againSay=(x,k)=>"Opened again by "+x.by+", "+onAt(x.at,k)+(x.signedBy?", after "+x.signedBy+" signed it, "+when(x.signedAt,k):"")+".";
  function dayPages(d,k,full,trail){
    const en=entriesOf(k), so=dayClosed(k), gone=trail?trail.gone.filter(e=>e.day===k):[], again=trail?trail.again.filter(x=>x.kind==="day"&&x.day===k):[];
    d.page(()=>{ d.y+=8; d.text(longDate(k)+" "+k.slice(0,4),M,d.y+4,16,true); d.right("The Bird’s Nest Café",W-M,d.y+3,9,true,TEAL); d.y+=7; });
    d.title("Checklists");
    d.table([["",20],["Checklist",190],["Answered",85],["Last answer",80],["Who",140]],CKN.map(l=>{ const a=en.filter(e=>e.kind==="check"&&e.list===l), st=ckState(l,k), n=Math.max(st.total,a.length), last=a[a.length-1]; if(l==="deep"&&!a.length) return null; return [{tick:n>0&&a.length>=n},CK[l],a.length+" of "+n,last?when(last.at,k):"–",last?[...new Set(a.map(e=>e.by))].join(", "):"Not done"]; }).filter(Boolean));
    if(full) CKN.forEach(l=>{ const a=en.filter(e=>e.kind==="check"&&e.list===l); if(!a.length) return; d.title(CK[l]+": every question"); d.table([["Question",330],["Answer",85],["Time",100]],a.map(e=>({bad:e.status==="fail",cells:[e.label,{ok:"Yes",fail:"No",na:"Not applicable"}[e.status||"ok"],when(e.at,k)],note:[e.reason,late(e)].filter(Boolean).join(" ")}))); });
    const temps=en.filter(e=>e.kind==="temp"), off=en.filter(e=>e.kind==="off"&&e.list==="temps");
    [["fridge","Fridges","8°C or colder, which is the legal limit."],["freezer","Freezers","-18°C or colder. Up to -15°C is only for short spells, such as defrosting."],["hot","Hot holding equipment","63°C or hotter."]].forEach(([ty,name,goal])=>{
      const units=S.units.filter(u=>u.type===ty), ids=[...new Set(units.map(u=>u.id).concat(temps.filter(e=>e.type===ty).map(e=>e.unit)))]; if(!ids.length) return;
      /* two readings to a line; anything out of range, or with a note, gets a line of its own */
      const rows=[]; ids.forEach(id=>{ const r=temps.filter(e=>e.unit===id&&e.type===ty), u=units.find(x=>x.id===id), say=e=>deg(e.value)+" at "+when(e.at,k)+", "+e.by; let name=(r[0]||{}).label||(u||{}).name, half=null;
        r.forEach(e=>{ const note=[e.action&&"What was done: "+e.action.replace(/\.?$/,"."),late(e)].filter(Boolean).join(" "); if(e.status==="fail"||note){ rows.push({bad:e.status==="fail",cells:[e.label,(e.status==="fail"?"Problem: ":"")+say(e),""],note}); half=null; } else if(half){ half[2]=say(e); half=null; } else rows.push(half=[name,say(e),""]); });
        if(!r.length){ const o=off.find(e=>e.unit===id); rows.push(o&&o.reason?{cells:[name,"Not in use",""],note:o.reason}:[name,o?"Not in use":"No reading",""]); } });
      d.title(name,goal); d.table([["Fridge or freezer",145],["Reading",185],["Next reading",185]],rows); });
    const probe=en.filter(e=>e.kind==="probe"); if(probe.length){ d.title("Food temperatures","Cooked or reheated to 75°C or hotter for 30 seconds. Hot food held at 63°C or hotter. Chilled deliveries at 8°C or colder."); d.table([["Food",195],["Temperature",85],["Time",75],["What and who",160]],probe.map(e=>({bad:e.status==="fail",cells:[e.label,deg(e.value),when(e.at,k),(PROBE_TYPES[e.type]||"")+(e.qty?", "+e.qty:"")+", "+e.by],note:[e.action&&"What was done: "+e.action.replace(/\.?$/,"."),late(e)].filter(Boolean).join(" ")}))); }
    const cool=en.filter(e=>e.kind==="cool"&&e.type!=="finish"); if(cool.length){ d.title("Cooling","8°C or colder within 90 minutes."); d.table([["Food",125],["Started",95],["Finished",95],["Took",70],["Who",130]],cool.map(e=>{ const f=enOf(k)["cf_"+e.key.slice(3)]; return {bad:!!f&&f.status==="fail",cells:[e.label,deg(e.value)+" at "+time(e.at),f?deg(f.value)+" at "+time(f.at):"Not recorded",f?f.qty||"":"–",(f||e).by],note:f&&f.action?"What was done: "+f.action:""}; })); }
    const notMade=en.filter(e=>e.kind==="off"&&["cook","cool","hothold"].includes(e.list)&&!en.some(x=>x.unit===e.unit&&(e.list==="cool"?x.kind==="cool":x.kind==="probe"&&(x.type==="hot")===(e.list==="hothold")))); /* a reading always beats “Not today” */ if(notMade.length){ d.title("Marked as not needed that day"); d.table([["Food",325],["Time",75],["Who",115]],notMade.map(e=>[e.label,when(e.at,k),e.by])); }
    const dl=Object.values(S.deliveries).filter(x=>dayKey(new Date(x.at))===k).sort((a,b)=>a.at-b.at); d.title("Deliveries",dl.some(x=>deliveryReads(x).length)?"Chilled food at 8°C or colder. Frozen food at −18°C or colder, and never warmer than −15°C when it arrives.":""); if(dl.length) d.table([["Supplier",140],["Time",50],["Temperatures",125],["Checked by",100],["Questions answered",100]],dl.map(x=>{ const no=(x.answers||[]).filter(a=>a.s==="fail"); return {bad:!!no.length,cells:[x.supplier,time(x.at),deliveryReads(x).map(r=>(r.k==="f"?"Frozen ":"Chilled ")+deg(r.v)).join(", ")||"–",x.by,(x.answers||[]).length+(x.done?", finished":", not finished")],note:no.map(a=>"No: "+a.t+" "+(a.d||"")+" "+(a.x||"")).join(" ")}; })); else d.para("No deliveries were checked.",{x:M+8,col:MUTE});
    const made=en.filter(e=>["problem","log"].includes(e.kind)||["check","temp","probe","cool"].includes(e.kind)&&e.status==="fail"); d.title("Problems and actions"); if(made.length) d.table([["What happened",325],["Time",75],["Who",115]],made.map(e=>({cells:[what(e)+(e.value!=null?": "+reads(e):""),when(e.at,k),e.by],note:[e.type==="recall"&&(e.unit==="none"||e.unit==="batch")&&"This didn’t affect us.",e.reason&&"What was wrong: "+e.reason+".",e.action&&"What was done: "+e.action+".",e.resolved===false?"Still open.":e.resolvedAt?"Sorted by "+e.resolvedBy+", "+when(e.resolvedAt,k)+".":""].filter(Boolean).join(" ").replace(/\.\./g,".")}))); else d.para("None recorded.",{x:M+8,col:MUTE});
    const sorted=[]; Object.keys(S.days).forEach(o=>{ if(o!==k) entriesOf(o).forEach(e=>{ if(e.resolved&&inDay(e.resolvedAt,k)) sorted.push([o,e]); }); }); if(sorted.length){ d.para("Sorted today, from earlier days:",{x:M+8,bold:true}); sorted.forEach(([o,e])=>d.para(e.label+" (from "+shortDate(o)+"), sorted by "+e.resolvedBy+".",{x:M+8})); }
    if(gone.length){ d.title("Removed afterwards","Not counted in the totals."); d.table([["What it said",325],["Recorded",190]],gone.map(e=>({strike:true,cells:[what(e)+(e.value!=null?": "+reads(e):""),(e.at?when(e.at,k)+", ":"")+e.by],note:"Removed by "+e.offBy+", "+onAt(e.offAt,k)+"."+(isOut(e)?" It was outside the safe limit.":"")+(e.action?" What was done: "+e.action:"")}))); }
    again.forEach(x=>d.para(againSay(x,k),{x:M+8,col:RED}));
    (so&&Array.isArray(so.answers)?so.answers:[]).filter(a=>a.id!=="notes").forEach(a=>{ d.para(a.t,{bold:true,size:10}); d.para([a.a?ANS[a.a]:"",a.d].filter(Boolean).join(". "),{after:4,...(a.id==="gaps"||a.a==="no"?{col:RED}:{})}); });
    signed(d,DAYQ,so&&Array.isArray(so.answers)&&so.answers.some(a=>a.id==="gaps")?Object.assign({},so,{missed:0}):so,"This day has not been closed.");
  }
  function signed(d,q,so,none){
    d.need(so?84+wrap(ANS[so.answer]+(so.details?". "+so.details:""),W-2*M,9.5).length*12.5+(so.missed?16:0):40); d.y+=6; d.para(q,{bold:true,size:10}); if(!so){ d.para(none,{col:RED,bold:true}); return; } d.para(ANS[so.answer]+(so.details?". "+so.details:""),{after:2}); if(so.missed) d.para(so.missed+" list"+(so.missed>1?"s were":" was")+" not finished when this was signed.",{col:RED});
    d.need(56); const y=d.y+1; if(so.signature&&so.signature!=="name") d.ink(so.signature,M,y,.32); else d.text(so.by,M+2,y+28,17,false); d.line(M,M+190,y+38); d.text(so.by,M,y+49,9,true); d.text("Signed "+niceDate(dayKey(new Date(so.at)))+" at "+time(so.at),M+wide(so.by,9,true)+8,y+49,9,false,MUTE); d.y=y+52;
  }
  function review(d,so,trail){ d.page(()=>{ d.y+=14; d.text((so.kind==="week"?"Weekly review: ":"Monthly review: ")+revName(so.kind,so.day),M,d.y+4,16,true); d.y+=16; });
    const A=(so.answers||[]).filter(a=>so.kind!=="week"||(a.id!=="notes"&&a.id!=="stock")); if(A.length) d.table([["Question",375],["Answer",140]],A.map(a=>({cells:[a.t,a.a?ANS[a.a]:"See below"],note:a.d&&/because they were ill/.test(a.t)?"The details are private and kept by the café.":a.d||""}))); (trail?trail.again:[]).filter(x=>x.kind===so.kind&&x.day===so.day).forEach(x=>d.para(againSay(x,so.day),{col:RED})); signed(d,"Has everything that went wrong this "+so.kind+" been put right?",so.kind==="week"&&A.some(a=>a.id==="wgaps")?Object.assign({},so,{missed:0}):so,""); }
  async function make(o){
    const days=[]; for(let k=o.from;k<=o.to;k=addDays(k,1)) if(has(k)) days.push(k);
    const endOf=x=>x.kind==="week"?addDays(x.day,6):x.kind==="month"?addDays(monthOf(addDays(x.day,31)),-1):x.day, near=x=>endOf(x)>=o.from&&x.day<=o.to;
    const revs=Object.values(S.signoffs).filter(x=>x.kind!=="day").map(x=>Object.assign({end:endOf(x)},x)).filter(near);
    /* what was removed or opened again. A day left with nothing but a removed reading still gets its page */
    const trail=o.trail?{gone:o.trail.gone,again:o.trail.again.filter(near)}:null, show=[...new Set(days.concat(trail?trail.gone.concat(trail.again.filter(x=>x.kind==="day")).map(x=>x.day):[]))].sort();
    const span=niceDate(o.from)+" to "+niceDate(o.to), d=sheet("The Bird’s Nest Café, Shrewsbury Market Hall. Food safety records, "+span), art=await logo();
    /* front page */
    d.page(null); if(art){ d.art(M,d.y+4,150,150*art.h/art.w); d.y+=150*art.h/art.w+20; }
    d.y+=18; d.text(o.eho?"Inspection pack":"Food safety records",M,d.y,24,true); d.y+=22; d.text(span,M,d.y,13,false,TEAL); d.y+=16; d.para("Made on "+longDate(today())+" "+today().slice(0,4)+" at "+time(Date.now())+(who()?" by "+who().name:"")+"."+(o.eho?" Inside: documents, training, suppliers and probe checks"+(o.alg?", allergens":"")+", the food safety plan, then a page for each day.":""),{col:MUTE});
    const all=days.flatMap(k=>entriesOf(k).map(e=>[k,e])), T=all.filter(x=>x[1].kind==="temp"), food=all.filter(x=>FOODT(x[1])), bad=all.filter(x=>isOut(x[1])).map(([k,e])=>({k,at:e.at,by:e.by,what:what(e),read:reads(e),did:e.action})), closed=days.filter(k=>dayClosed(k)), gaps=[]; for(let k=o.from;k<=o.to&&k<today();k=addDays(k,1)) if(openOn(k)&&!days.includes(k)) gaps.push(k);
    const open=days.flatMap(k=>entriesOf(k).filter(e=>e.resolved===false).map(e=>[k,e])), dls=Object.values(S.deliveries).filter(x=>{ const k=dayKey(new Date(x.at)); return k>=o.from&&k<=o.to; }), came=dls.flatMap(x=>deliveryReads(x).map(r=>({k:dayKey(new Date(x.at)),at:x.at,by:r.by||x.by,what:r.what+" from "+x.supplier,read:deg(r.v),did:r.x,out:r.out})));
    came.filter(r=>r.out).forEach(r=>bad.push(r)); bad.sort((a,b)=>a.at-b.at);
    d.title("At a glance"); d.table([["",330],["",185]],[["Days with records",String(days.length)],["Days closed and signed",closed.length+" of "+days.length],["Usual open days with no records (shut, or nothing entered)",String(gaps.length)],["Fridge and freezer readings",String(T.length)],["Food temperatures: cooking, reheating, hot holding, cooling, deliveries",String(food.length+came.length)],["Readings outside the safe limit, all kinds",String(bad.length)],["Deliveries checked",String(dls.length)],["Actions still open",String(open.length)],["Weekly and monthly reviews signed",String(revs.length)]].concat(trail?[["Records removed afterwards (each is on its own day)",String(trail.gone.length)],["Signed days and reviews opened again",String(trail.again.length)]]:[]));
    if(bad.length){ d.title("Readings outside the safe limit"); d.table([["What",195],["Temperature",130],["When",190]],bad.map(e=>({cells:[e.what,e.read,shortDate(e.k)+", "+time(e.at)+", "+e.by],note:e.did?"What was done: "+e.did:""}))); }
    if(open.length){ d.title("Actions still open"); d.table([["What",325],["Since",190]],open.map(([k,e])=>({cells:[e.label,shortDate(k)+", "+e.by],note:e.action||""}))); }
    if(trail&&trail.again.length){ d.title("Signed, then opened again"); d.table([["Which",325],["Now",190]],trail.again.map(x=>({cells:[x.kind==="day"?longDate(x.day):(x.kind==="week"?"Weekly review: ":"Monthly review: ")+revName(x.kind,x.day),S.signoffs[x.kind+"-"+x.day]?"Signed again":"Not signed again"],note:againSay(x,"")}))); }
    if(gaps.length&&gaps.length<60){ d.title("Usual open days with no records"); d.para(gaps.map(shortDate).join(", ")+".",{x:M+8}); }
    if(o.eho){ const pests=days.flatMap(k=>entriesOf(k).filter(e=>e.kind==="log"&&e.type==="pest").map(e=>({day:k,label:e.label,by:e.by,action:e.action,open:e.resolved===false})));
      Inspect.records(d,o.eho,{from:o.from,to:o.to,day:niceDate,deg:deg,pests:pests}); }
    if(o.alg){ d.title("Allergens on the menu","From the recipes and ingredient labels in HQ today."); d.table([["Dish",210],["Contains",165],["May contain",140]],allergenItems().sort((a,b)=>a.name.localeCompare(b.name)).map(x=>x.checked?[x.name,x.contains.map(aName).join(", ")||"None of the 14",x.may.map(aName).join(", ")||"–"]:[x.name,"Not checked yet","Not checked yet"])); }
    if(o.eho) Inspect.plan(d,o.eho,{day:niceDate,dayOf:at=>dayKey(new Date(at))});
    /* the days, with each review after its last day */
    const line=show.map(k=>[k+"a",()=>dayPages(d,k,o.full,trail)]).concat(revs.map(r=>[r.end+(r.kind==="week"?"b":"c"),()=>review(d,r,trail)])).sort((a,b)=>a[0].localeCompare(b[0]));
    for(let i=0;i<line.length;i++){ line[i][1](); if(i%20===19){ if(o.say) o.say("Making page "+d.pages.length+"…"); if(!HOST) await new Promise(r=>setTimeout(r)); } }
    d.finish(); return {blob:await build(d.pages,"Food safety records, "+span,art),pages:d.pages.length,days:days.length,name:(S.practice?"PRACTICE-":"")+(o.eho?"Birds-Nest-inspection-pack-":"Birds-Nest-food-safety-")+o.from+"-to-"+o.to+".pdf"};
  }
  /* ---------- choosing and downloading ---------- */
  function dlg(){
    const from=el("input",{type:"date",max:today(),value:addDays(today(),-27)}), to=el("input",{type:"date",max:today(),value:today()}), full=el("input",{type:"checkbox"}), docs=el("input",{type:"checkbox",checked:true}), alg=el("input",{type:"checkbox",checked:true}), out=el("p",{class:"muted",role:"status"});
    const quick=[["Last 4 weeks",()=>addDays(today(),-27)],["Last 3 months",()=>addDays(today(),-91)],["This year",()=>today().slice(0,4)+"-01-01"],["Last 12 months",()=>addDays(today(),-364)]];
    const go=el("button",{class:"btn",type:"button",text:"Make the pack",onclick:async()=>{
      if(!from.value||!to.value||to.value<from.value||to.value>today()){ toast("Check the dates."); return; } if(from.value<addDays(today(),-399)){ toast("Pick up to 13 months at a time."); return; } go.disabled=true; out.textContent="Getting the records…";
      try{ if(from.value<dayKey(daysAgo(34))&&!Hub.covers(from.value)&&!await Hub.history(from.value)){ out.textContent=""; return; }
        const got=await EhoPage.about(from.value,to.value); if(!got){ out.textContent=""; return; }
        const r=await make({from:from.value,to:to.value,full:full.checked,eho:docs.checked?got.facts:null,trail:got.trail,alg:alg.checked,say:t=>{out.textContent=t;}}); if(!r.days){ out.textContent="There are no records between those dates."; return; }
        const url=URL.createObjectURL(r.blob), f=new File([r.blob],r.name,{type:"application/pdf"}), share=matchMedia("(pointer:coarse)").matches&&navigator.canShare&&navigator.canShare({files:[f]});
        out.replaceChildren(r.pages+" pages, "+r.days+" days. ",el("a",{class:"btn",href:url,download:r.name,text:"Download the PDF"})," ",share?el("button",{class:"btn ghost",type:"button",text:"Share or save",onclick:()=>navigator.share({files:[f]}).catch(()=>{})}):""); out.querySelector("a").focus();
      }catch(e){ console.error(e); out.textContent="Couldn’t make the pack. Try fewer days."; } finally{ go.disabled=false; } }});
    openDlg("Make an inspection pack",[el("p",{class:"muted",text:"Pick any dates, up to 13 months. You get a PDF with a page for each day: checklists, every temperature, deliveries, problems and who signed. Gaps and late entries are shown as they are."}),
      el("div",{class:"chips"},quick.map(([t,f])=>el("button",{class:"chip pick",type:"button",text:t,onclick:()=>{ from.value=f(); to.value=today(); out.textContent=""; }}))),el("div",{class:"two"},field("From",from),field("To",to)),
      el("label",{class:"c"},full,"Add every checklist question and answer (longer)"),el("label",{class:"c"},docs,"Add the food safety plan, documents, training, suppliers and probe checks"),el("label",{class:"c"},alg,"Add the allergen list"),out],[go,el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})]);
  }
  return {dlg,make,kit:{esc,wide,wrap,build,logo}}; /* kit: the PDF writer, also used by algpdf.js */
})();
