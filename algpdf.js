"use strict";
/* ---- The allergen list as a PDF, before anyone signs in ----
   One button on the login page, the café code page and the lost connection page. It asks the server for the public list (src/algpdf.js), which needs no sign-in, and makes the PDF on the device.
   If the latest can't be fetched it uses the list this device kept (kept.js), and says how old that is on every page. With neither, it says so and makes nothing.
   Every dish shows all 14, in words. A gap is only ever "No" once the dish is checked and nothing is waiting. Until then it says "Ask". */
const AlgPdf=(()=>{
  const FSA=["celery","gluten","crustaceans","eggs","fish","lupin","milk","molluscs","mustard","nuts","peanuts","sesame","soya","sulphites"], WAIT=30000;
  const W=842,H=595,M=28,NAME=156,COL=(W-2*M-NAME)/14, INK="0.10 0.18 0.17",MUTE="0.36 0.43 0.42",TEAL="0.118 0.42 0.392",SOFT="0.863 0.914 0.898",LINE="0.82 0.85 0.84",RED="0.62 0.16 0.12",PINK="0.985 0.89 0.87",AMB="0.99 0.94 0.80",BROWN="0.42 0.28 0.02",GREY="0.94 0.945 0.94";
  const word=(d,k)=>d.c.includes(k)?"Contains":d.m.includes(k)?"May contain":d.ok&&!d.w?"No":"Ask";
  const stamp=at=>new Date(at).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"Europe/London"})+", "+new Date(at).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/London"});
  const age=at=>{ const m=Math.max(0,Math.floor((Date.now()-at)/6e4)), n=(x,w)=>x+" "+w+(x===1?"":"s"); return m<60?n(Math.max(1,m),"minute"):m<2880?n(Math.floor(m/60),"hour"):n(Math.floor(m/1440),"day"); };
  const good=r=>r&&r.at>0&&Array.isArray(r.dishes)&&r.dishes.every(d=>typeof d.n==="string"&&Array.isArray(d.c)&&Array.isArray(d.m));

  /* Asks on its own, sending nothing about this device or who uses it. null when it can't get through. */
  async function latest(){
    if(!window.TBN_API) return null; const c=new AbortController(), t=setTimeout(()=>c.abort(),WAIT);
    try{ const r=await fetch(window.TBN_API,{method:"POST",body:JSON.stringify({do:"allergenList"}),credentials:"omit",redirect:"follow",signal:c.signal}); if(!r.ok) return null; const x=JSON.parse(await r.text()); return x.ok&&good(x)?{at:x.at,dishes:x.dishes,old:false}:null; }catch(e){ return null; }finally{ clearTimeout(t); }
  }
  const kept=()=>{ const k=Kept.list(); return good(k)?{at:k.at,dishes:k.dishes,old:true}:null; };

  /* ---------- the PDF ---------- */
  /* The Food Standards Agency's own icons (Open Government Licence), one square each in alg-icons.png, in the same order as FSA. Each sits over its own column, with the name under it.
     null if the picture can't be read: the names are still there, so the list is still right. */
  const ICON=25, UP=6;
  async function icons(){ try{ const i=new Image(); i.src="alg-icons.png"; await i.decode(); const s=i.naturalHeight; if(i.naturalWidth!==s*FSA.length) return null; const c=document.createElement("canvas"); c.width=COL*FSA.length*UP; c.height=ICON*UP; const x=c.getContext("2d"); x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.imageSmoothingQuality="high"; FSA.forEach((k,n)=>x.drawImage(i,n*s,0,s,s,(n*COL+(COL-ICON)/2)*UP,0,ICON*UP,ICON*UP)); return {w:c.width,h:c.height,b:Uint8Array.from(atob(c.toDataURL("image/jpeg",.92).split(",")[1]),q=>q.charCodeAt(0))}; }catch(e){ return null; } }
  async function make(L){
    const {esc,wide,wrap,build,logo}=Rep.kit, n2=v=>(Math.round(v*100)/100).toString(), pages=[], art=await logo(), key=await icons(); let p=null, y=0;
    const say=(s,x,ty,size,bold,col)=>p.push("BT /"+(bold?"B":"R")+" "+size+" Tf "+(col||INK)+" rg "+n2(x)+" "+n2(H-ty)+" Td ("+esc(s)+") Tj ET"), box=(x,ty,w,h,col)=>p.push(col+" rg "+n2(x)+" "+n2(H-ty-h)+" "+n2(w)+" "+n2(h)+" re f"), mid=(s,x,w,ty,size,bold,col)=>say(s,x+(w-wide(s,size,bold))/2,ty,size,bold,col), rule=ty=>p.push(LINE+" RG 0.6 w "+n2(M)+" "+n2(H-ty)+" m "+n2(W-M)+" "+n2(H-ty)+" l S");
    const para=(s,size,bold,col)=>wrap(s,W-2*M,size,bold).forEach(l=>{ y+=size+3; say(l,M,y,size,bold,col); });
    const un=L.dishes.filter(d=>!d.ok||d.w).length, all=L.dishes.length;
    const heads=()=>{ const h=30; if(key){ p.push("q "+n2(COL*FSA.length)+" 0 0 "+ICON+" "+n2(M+NAME)+" "+n2(H-y-ICON)+" cm /K Do Q"); y+=ICON+3; } box(M,y,W-2*M,h,TEAL); say("Dish",M+6,y+18,9,true,"1 1 1"); FSA.forEach((k,i)=>{ const t=wrap(aName(k),COL-2,6.8,true); t.forEach((s,j)=>mid(s,M+NAME+i*COL,COL,y+(h-t.length*8)/2+6.6+j*8,6.8,true,"1 1 1")); }); y+=h; };
    function page(){
      p=[]; pages.push(p); y=M-6;
      if(L.old){ box(0,0,W,24,RED); mid("NOT THE LATEST. This list is "+age(L.at)+" old. HQ couldn’t be reached. Check with the kitchen before you use it.",0,W,16,10.5,true,"1 1 1"); y=34; }
      if(pages.length===1){
        if(art){ const w=120, h=w*art.h/art.w; p.push("q "+n2(w)+" 0 0 "+n2(h)+" "+n2(W-M-w)+" "+n2(H-y-h)+" cm /L Do Q"); }
        y+=20; say("Allergens on the menu",M,y,20,true); y+=17; say((L.old?"From ":"Up to date at ")+stamp(L.at),M,y,11,true,L.old?RED:TEAL); y+=14; say("The Bird’s Nest Café, Shrewsbury Market Hall",M,y,9,false,MUTE); y+=5;
        para("Contains: it’s in there. May contain: it could have traces. No: checked, and not in there. Ask: not settled yet, so ask the kitchen and read the packets.",9);
        if(un){ y+=5; const t=wrap((un===all?"None of the "+all+" dishes and cakes have":un+" of the "+all+" dishes and cakes "+(un===1?"hasn’t":"haven’t"))+" been fully checked and signed off. Each one says so under its name, and it may have allergens that aren’t shown here.",W-2*M-16,9.5,true); box(M,y,W-2*M,t.length*12.5+8,AMB); t.forEach((s,i)=>say(s,M+8,y+14+i*12.5,9.5,true,BROWN)); y+=t.length*12.5+8; }
        para("Always ask the kitchen before you serve a customer with an allergy. Ask us which cereals or which nuts are in a dish.",9); y+=8;
      } else { y+=14; say("Allergens on the menu",M,y,12,true); const s=(L.old?"From ":"Up to date at ")+stamp(L.at); say(s,W-M-wide(s,9,true),y,9,true,L.old?RED:TEAL); y+=8; }
      heads();
    }
    page(); let sec="";
    const band=(t,more)=>{ box(M,y,W-2*M,17,SOFT); say(t+(more?", continued":""),M+6,y+12,10,true,TEAL); y+=17; };
    const row=d=>{
      const name=wrap(d.n,NAME-12,9,true), sub=[!d.ok&&!d.w&&"Not checked yet",d.w&&"Waiting for sign-off",d.note&&"Has a note: ask the kitchen"].filter(Boolean), h=Math.max(22,name.length*10.5+sub.length*9+6);
      if(y+h>H-34){ page(); band(sec,true); } name.forEach((s,i)=>say(s,M+6,y+11.5+i*10.5,9,true)); sub.forEach((s,i)=>say(s,M+6,y+name.length*10.5+10+i*9,7.5,!s.startsWith("Has"),s.startsWith("Has")?MUTE:RED));
      FSA.forEach((k,i)=>{ const x=M+NAME+i*COL, w=word(d,k), c=y+h/2; if(w==="Contains"){ box(x+1,y+1,COL-2,h-2,PINK); mid(w,x,COL,c+2.8,8.2,true,RED); } else if(w==="May contain"){ box(x+1,y+1,COL-2,h-2,AMB); mid("May",x,COL,c-1.4,8,false,BROWN); mid("contain",x,COL,c+7.2,8,false,BROWN); } else if(w==="Ask"){ box(x+1,y+1,COL-2,h-2,GREY); mid(w,x,COL,c+2.8,8,false,MUTE); } else mid(w,x,COL,c+2.8,8,false,MUTE); });
      y+=h; rule(y);
    };
    Alg.SECTIONS.concat("Everything else").forEach(t=>{ const D=L.dishes.filter(d=>Alg.secOf({section:d.s})===t).sort((a,b)=>a.n.localeCompare(b.n)); if(!D.length) return; if(y+17+40>H-34) page(); sec=t; band(t); D.forEach(row); });
    if(!all) para("Nothing is on the menu yet. Read the packet of every ingredient before you answer a customer.",11,true,RED);
    pages.forEach((q,i)=>{ p=q; const s="Page "+(i+1)+" of "+pages.length; say("Don’t keep old copies. Download a new one each time. "+Notice.text(),M,H-14,7.5,false,MUTE); say(s,W-M-wide(s,7.5),H-14,7.5,false,MUTE); });
    const d=new Date(L.at).toLocaleString("sv-SE",{timeZone:"Europe/London"}).slice(0,16).replace(" ","-").replace(":","");
    return {blob:await build(pages,"Allergens on the menu, "+stamp(L.at),art,[W,H],key),pages:pages.length,un:un,name:"Birds-Nest-allergens-"+(L.old?"OLD-":"")+d+".pdf"};
  }

  /* ---------- the button ---------- */
  let url="";
  /* look: they pressed “Print the whole allergen sheet” on the Allergens page, so it opens to read or print instead of downloading by itself */
  async function open(look){ look=look===true;
    const out=el("div",{role:"status"},el("p",{text:"Getting the latest allergens…"})), shut=el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg}); openDlg(look?"Full allergen sheet":"Allergen list",[out],[shut]);
    const L=await latest()||kept(); if(!out.isConnected) return;
    if(!L){ out.replaceChildren(el("p",{class:"banner",text:"HQ couldn’t get the allergen list, and there’s no copy on this device. Ask the kitchen and read the packet of every ingredient before you answer a customer."}),el("button",{class:"btn",type:"button",text:"Try again",onclick:()=>open(look)})); return; }
    let r; try{ r=await make(L); }catch(e){ console.error(e); if(out.isConnected) out.replaceChildren(el("p",{class:"banner",text:"Couldn’t make the PDF. Ask the kitchen, and tell a director."})); return; } if(!out.isConnected) return;
    if(url) URL.revokeObjectURL(url); url=URL.createObjectURL(r.blob); const F=new File([r.blob],r.name,{type:"application/pdf"}), share=matchMedia("(pointer:coarse)").matches&&navigator.canShare&&navigator.canShare({files:[F]}), a=el("a",{class:"btn",href:url,download:r.name,text:"Download the PDF"}), icon=navigator.standalone||matchMedia("(display-mode:standalone)").matches;
    /* opened from the Home Screen there are no tabs, so there it goes through the phone’s own list, which has Print in it */
    const bar=look?[icon&&share?el("button",{class:"btn",type:"button",text:"Open or print",onclick:()=>navigator.share({files:[F]}).catch(()=>{})}):el("a",{class:"btn",href:url,target:"_blank",text:"Open or print"}),el("a",{class:"btn ghost",href:url,download:r.name,text:"Download"})]:[a,share&&el("button",{class:"btn ghost",type:"button",text:"Open or share",onclick:()=>navigator.share({files:[F]}).catch(()=>{})})];
    out.replaceChildren(...[L.old?el("p",{class:"banner algold"},el("b",{text:"Not the latest. "}),"HQ couldn’t be reached, so this is the list this device kept, from "+stamp(L.at)+". It’s "+age(L.at)+" old. Check with the kitchen before you use it."):el("p",{class:"algnow"},el("b",{text:"Up to date at "+stamp(L.at)+"."})),
      r.un?el("p",{text:r.un+" of the "+L.dishes.length+" dishes and cakes "+(r.un===1?"isn’t":"aren’t")+" fully checked yet. The PDF says which, so ask the kitchen about those."}):null,
      el("p",{class:"muted",text:look?"Every dish and cake on the menu, with all 14 allergens. Open it to read or print it.":"If the PDF didn’t download by itself, press the button."}),el("div",{class:"bar"},bar)].filter(Boolean)); if(!look) a.click();
  }
  /* Only for someone who isn't signed in, and never in practice, where the dishes are made up */
  const button=()=>S.me||S.practice||S.view?null:el("button",{class:"btn ghost algget",type:"button",onclick:()=>open()},el("span",{class:"algget1",text:"Download the allergen list"}),el("span",{class:"small muted",text:"PDF, no sign-in needed"}));
  /* With the big buttons at the top of the Allergens page, signed in or not. Not in practice, because the sheet always reads the real HQ. */
  const sheet=()=>S.practice?null:el("button",{class:"mfbig algtab algprint",type:"button",onclick:()=>open(true)},el("span",{class:"mfic","aria-hidden":"true"},el("span",{class:"ic","data-g":"alg-print"})),el("span",{class:"grow"},el("b",{text:"Print the whole allergen sheet"})," ",el("span",{class:"small",text:"Every dish and cake, as a PDF"})));
  return {button,sheet,open,make,latest,word};
})();
