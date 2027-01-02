"use strict";
/* ---- Printing ----
   Every Print button comes through Paper.print(), so none of them can do nothing without saying so.
   On iOS 27, a page opened from its Home Screen icon can't print: the press is ignored, with no error (bugs.webkit.org 327504). So there, and anywhere else the browser doesn't start printing, HQ makes a PDF of the very same page, and the phone's own Share button prints it.
   The PDF is drawn from the page itself, laid out with the print styles in app.css. Nothing is written out a second time, so the paper can't say something the page doesn't. */
const Paper=(()=>{
  const MM=96/25.4, PT=.75, WAIT=1200, FONT='Helvetica,Arial,"Liberation Sans",sans-serif';
  const icon=()=>navigator.standalone===true&&navigator.maxTouchPoints>1; /* only an iPhone or iPad says this */

  /* ---------- what goes on the paper: the open box, or the recipe being read ---------- */
  function page(){
    const d=$("dlg").open&&$("dlg").querySelector(".dlg"), r=RecipePage.paper(), from=d||r; if(!from) return null;
    const c=from.cloneNode(true), A=from.querySelectorAll("select,input,textarea"), B=c.querySelectorAll("select,input,textarea"); /* a copy forgets what was picked */
    A.forEach((a,i)=>{ if(a.tagName==="SELECT") B[i].selectedIndex=a.selectedIndex; else { B[i].value=a.value; if("checked" in a) B[i].checked=a.checked; } }); return d?c:el("div",{class:"dlg"},c);
  }

  /* ---------- the same page, laid out at the width of the paper ---------- */
  function styles(){
    const walk=R=>[...R].map(r=>{ if(r.type===4){ const m=r.media.mediaText; if(/screen|dark/.test(m)) return ""; return /print|light/.test(m)?walk(r.cssRules):"@media "+m+"{"+walk(r.cssRules)+"}"; } return r.type===5||r.type===6?"":r.cssText; }).join("\n");
    return [...document.styleSheets].map(s=>{ try{ return walk(s.cssRules); }catch(e){ return ""; } }).join("\n"); /* Google's font list can't be read, and isn't needed */
  }
  /* Words the styles add, such as the "Practice only" strip, are made real, because only real words can be read back */
  const LOOKS=["display","color","background-color","font-weight","font-size","text-transform","text-align","padding","margin","border","width","position","white-space"];
  function words2(p,d){ const V=d.defaultView, L=[]; [p,...p.querySelectorAll("*")].forEach(e=>["::before","::after"].forEach(w=>{ const c=V.getComputedStyle(e,w), t=/^"((?:[^"\\]|\\.)+)"$/.exec(c.content); if(t&&c.display!=="none") L.push([e,w,t[1].replace(/\\(.)/g,"$1"),LOOKS.map(k=>k+":"+c.getPropertyValue(k)).join(";")]); }));
    L.forEach(([e,w,t,st])=>{ const s=d.createElement("span"); s.textContent=t; s.style.cssText=st+";white-space:pre-wrap"; e.dataset[w==="::before"?"pxb":"pxa"]="1"; w==="::before"?e.prepend(s):e.append(s); }); const x=d.createElement("style"); x.textContent="[data-pxb]::before,[data-pxa]::after{content:none!important;display:none!important}"; d.head.append(x); }
  let frame=null;
  async function lay(node,w){
    const f=el("iframe",{"aria-hidden":"true",tabindex:"-1",style:"position:fixed;left:-9999px;top:0;border:0;visibility:hidden;width:"+w+"px;height:1200px"}); document.body.append(f); frame=f; try{ const d=f.contentDocument, H=d.documentElement;
    [...document.documentElement.attributes].forEach(a=>{ if(a.name!=="data-theme") H.setAttribute(a.name,a.value); }); [...document.body.attributes].forEach(a=>d.body.setAttribute(a.name,a.value));
    const st=d.createElement("style"); st.textContent=styles()+"\n*,*::before,*::after{font-family:"+FONT+"!important;font-style:normal!important;letter-spacing:0!important;font-kerning:none!important;font-variant-ligatures:none!important;hyphens:none!important;overflow-wrap:break-word;animation:none!important;transition:none!important} html,body{min-height:0!important;height:auto!important;background:#fff!important} body{margin:0!important;padding:0!important}"; d.head.append(st);
    const p=d.createElement("div"); p.id="print"; p.append(d.importNode(node,true)); d.body.append(p);
    p.querySelectorAll("select,input,textarea").forEach((x,i)=>{ const o=node.querySelectorAll("select,input,textarea")[i], t=o.type==="checkbox"||o.type==="radio"?(o.checked?"☑ ":"☐ "):o.tagName==="SELECT"?(o.selectedOptions[0]||{}).text||"":o.type==="date"&&o.value?niceDate(o.value):o.value; if(o.type==="hidden"||o.type==="file"){ x.remove(); return; } const s=d.createElement("span"); s.textContent=t; s.style.whiteSpace="pre-wrap"; s.hidden=o.hidden; x.replaceWith(s); });
    words2(p,d); await Promise.all([...p.querySelectorAll("img")].map((x,i)=>{ x.src=node.querySelectorAll("img")[i].src; return x.decode().catch(e=>{ if(!x.classList.contains("algi")) throw e; x.remove(); }); /* an allergen icon is only a picture of the name beside it, so the chart prints without it */ })); return {f:f,d:d,root:p}; }catch(e){ f.remove(); throw e; }
  }

  /* ---------- colours, and letters the PDF's own font hasn't got ---------- */
  const cv=document.createElement("canvas"), pen=cv.getContext("2d",{willReadFrequently:true});
  const seen=new Map(); function rgb(c){ if(!seen.has(c)){ cv.width=cv.height=1; pen.clearRect(0,0,1,1); pen.fillStyle=c; pen.fillRect(0,0,1,1); const p=pen.getImageData(0,0,1,1).data; seen.set(c,p[3]?[p[0],p[1],p[2],p[3]/255]:null); } return seen.get(c); }
  const over=(c,b)=>c.slice(0,3).map((v,i)=>Math.round(v*c[3]+b[i]*(1-c[3]))), ink=c=>c.map(v=>(v/255).toFixed(3)).join(" ");
  const ODD={"€":128,"‚":130,"„":132,"…":133,"•":149,"–":150,"—":151,"‘":145,"’":146,"“":147,"”":148,"™":153,"−":45};
  const code=c=>{ const n=c.charCodeAt(0); return c.length===1&&(n>=32&&n<127||n>=160&&n<256)?n:ODD[c]; };
  /* null when a letter can't be written, such as ✓. It must never come out as "?", which means "not checked" on an allergen chart. */
  const plain=s=>{ let o=""; for(const c of s){ const n=code(c); if(!n) return null; o+=(n===40||n===41||n===92?"\\":"")+String.fromCharCode(n); } return o; };
  const parts=s=>typeof Intl!=="undefined"&&Intl.Segmenter?[...new Intl.Segmenter("en",{granularity:"grapheme"}).segment(s)].map(x=>x.segment):s.match(/[^\p{M}\u200d\ufe0f](?:[\p{M}\ufe0f]|\u200d[^\p{M}])*|[^]/gu)||[];
  const bytes=s=>{ const b=new Uint8Array(s.length); for(let i=0;i<s.length;i++) b[i]=s.charCodeAt(i)&255; return b; };
  function shot(w,h,bg,draw){ const k=4; cv.width=Math.max(1,Math.ceil(w*k)); cv.height=Math.max(1,Math.ceil(h*k)); if(cv.width*cv.height>9e6) throw Error("picture too big"); pen.setTransform(1,0,0,1,0,0); pen.fillStyle="rgb("+bg.join()+")"; pen.fillRect(0,0,cv.width,cv.height); pen.setTransform(k,0,0,k,0,0); draw(pen); const b=bytes(atob(cv.toDataURL("image/jpeg",.95).split(",")[1])), r={w:cv.width,h:cv.height,b:b}; pen.setTransform(1,0,0,1,0,0); return r; }

  /* ---------- reads the laid out page into a list of things to draw ---------- */
  async function read(L){
    const {d,root}=L, V=d.defaultView, out=[], keep=[], cuts=[], heads=[], pics=[], got=new Map(), rng=d.createRange();
    /* phones round the width of small letters, so each word is stretched to the width it has on the page */
    const stretch=(s,size,bold,w)=>{ const f=pen.font; pen.font=(bold?"bold ":"")+"100px "+FONT; const z=w/(pen.measureText(s).width*size/100)*100; pen.font=f; return z>80&&z<125?z:100; };
    const pic=(key,make)=>{ if(!got.has(key)){ got.set(key,pics.length); pics.push(make()); } return got.get(key); };
    /* a drawing, such as a signature, has to be turned into a picture first */
    const art=new Map(); for(const s of root.querySelectorAll("svg")){ const r=s.getBoundingClientRect(); if(r.width<1||r.height<1) continue; const c=s.cloneNode(true); c.setAttribute("xmlns","http://www.w3.org/2000/svg"); c.setAttribute("width",r.width); c.setAttribute("height",r.height); c.style.color=V.getComputedStyle(s).color; const i=new Image(); i.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(c)); await i.decode(); art.set(s,i); }
    function words(t,cs,bg){
      const size=parseFloat(cs.fontSize), bold=+cs.fontWeight>=600, col=over(rgb(cs.color)||[0,0,0,1],bg), up=cs.writingMode.startsWith("vertical"), struck=(e=>{ for(;e&&e!==root;e=e.parentElement) if(V.getComputedStyle(e).textDecorationLine.includes("line-through")) return true; return false; })(t.parentElement);
      const font=(bold?"bold ":"")+size+"px "+FONT; pen.font=font; const m=pen.measureText("Hg"), A=m.fontBoundingBoxAscent, D=m.fontBoundingBoxDescent;
      const put=(s,r)=>{
        if(r.width<.1||r.height<.1) return; s=s.normalize("NFC").replace(/\u00ad/g,""); if(!s) return; if(cs.textTransform==="uppercase") s=s.toUpperCase(); else if(cs.textTransform==="lowercase") s=s.toLowerCase(); const p=plain(s), o={x:r.left,y:r.top,w:r.width,h:r.height};
        if(p!==null) out.push(Object.assign(o,{k:"t",s:p,size:size,bold:bold,col:col,up:up,z:stretch(s,size,bold,up?r.height:r.width),base:up?r.right-(r.width-A-D)/2-D:r.top+(r.height-A-D)/2+A,struck:struck}));
        else { const e=/\p{M}/u.test(s)?r.height*.25:0; o.y-=e; o.h+=2*e; /* room for a tall accent */ out.push(Object.assign(o,{k:"i",n:pic([s,font,col,bg,Math.round(r.width*4)].join("|"),()=>shot(r.width,r.height+2*e,bg,g=>{ g.font=font; g.fillStyle="rgb("+col.join()+")"; g.fillText(s,0,e+(r.height-A-D)/2+A); }))})); }
        keep.push([r.top,r.bottom]);
      };
      for(const w of t.data.matchAll(/\S+/g)){ rng.setStart(t,w.index); rng.setEnd(t,w.index+w[0].length); const R=[...rng.getClientRects()].filter(r=>r.width>.1); if(R.length===1){ put(w[0],R[0]); continue; } if(!R.length) continue;
        /* a word over two lines is drawn a line at a time, and never cut inside a letter and its accent */
        const G=parts(w[0]), at=(a,b)=>{ rng.setStart(t,a); rng.setEnd(t,b); return [...rng.getClientRects()].filter(r=>r.width>.1); }; let a=w.index, b=a, y=null; const flush=()=>{ if(b>a){ const r=at(a,b)[0]; if(r) put(t.data.slice(a,b),r); } a=b; };
        for(const c of G){ const r=at(b,b+c.length)[0], k=r&&(up?r.left:r.top); if(r&&y!==null&&Math.abs(k-y)>2) flush(); if(r) y=k; b+=c.length; } flush(); }
    }
    function walk(e,bg){
      const cs=V.getComputedStyle(e); if(cs.display==="none"||cs.visibility!=="visible"||+cs.opacity===0) return; const r=e.getBoundingClientRect(), tag=e.tagName.toLowerCase(); if(cs.display!=="contents"&&cs.display!=="inline"&&r.width<=2&&r.height<=2) return; /* words only for a screen reader */
      if(tag==="svg"){ const i=art.get(e); if(i){ out.push({k:"i",x:r.left,y:r.top,w:r.width,h:r.height,n:pics.push(shot(r.width,r.height,bg,g=>g.drawImage(i,0,0,r.width,r.height)))-1}); keep.push([r.top,r.bottom]); } return; }
      const mask=(cs.maskImage||cs.webkitMaskImage||"none")!=="none", b=rgb(cs.backgroundColor); if(b&&!mask){ bg=over(b,bg); out.push({k:"b",x:r.left,y:r.top,w:r.width,h:r.height,col:bg}); }
      ["Top","Right","Bottom","Left"].forEach((s,i)=>{ const w=parseFloat(cs["border"+s+"Width"]), c=rgb(cs["border"+s+"Color"]); if(!(w>0)||!c||/none|hidden/.test(cs["border"+s+"Style"])) return; const j=cs.borderCollapse==="collapse"&&/^t[dh]$/.test(tag)?w/2:0; /* cells share a line */ out.push({k:"b",line:true,x:i===1?r.right-w+j:r.left-j,y:i===2?r.bottom-w+j:r.top-j,w:i%2?w:r.width+2*j,h:i%2?r.height+2*j:w,col:over(c,bg)}); });
      if(tag==="img"){ if(r.width>1&&r.height>1){ out.push({k:"i",x:r.left,y:r.top,w:r.width,h:r.height,n:pic("img"+e.src+Math.round(r.width)+bg+(cs.objectFit==="cover"?cs.objectPosition:""),()=>shot(r.width,r.height,bg,g=>{ if(cs.objectFit!=="cover") return g.drawImage(e,0,0,r.width,r.height); /* one part of a strip, such as an allergen icon */ const z=Math.min(e.naturalWidth/r.width,e.naturalHeight/r.height), w=r.width*z, h=r.height*z, P=cs.objectPosition.split(" ").map(v=>parseFloat(v)/100); g.drawImage(e,(e.naturalWidth-w)*P[0],(e.naturalHeight-h)*P[1],w,h,0,0,r.width,r.height); }))}); keep.push([r.top,r.bottom]); } return; }
      if(tag==="tr"||e.classList.contains("banner")||/avoid/.test(cs.breakInside)) keep.push([r.top,r.bottom]); if(/^(page|always)$/.test(cs.breakAfter)) cuts.push(r.bottom);
      if(/^h[2-4]$/.test(tag)&&e.nextElementSibling){ const n=e.nextElementSibling.getBoundingClientRect(); keep.push([r.top,Math.min(n.bottom,n.top+60)]); }
      if(tag==="thead"&&cs.display==="table-header-group"){ const t=e.closest("table").getBoundingClientRect(); heads.push({top:r.top,bottom:r.bottom,end:t.bottom}); }
      if(tag==="li"&&cs.display==="list-item"&&cs.listStyleType!=="none"){ const n=parseFloat(cs.fontSize), ol=e.parentElement.tagName==="OL", s=ol?[...e.parentElement.children].indexOf(e)+1+".":"•", y=r.top+parseFloat(cs.paddingTop)+parseFloat(cs.lineHeight||n*1.5)/2+n*.35; pen.font=n+"px "+FONT; const w=pen.measureText(s).width; out.push({k:"t",s:plain(s),x:r.left-w-n*.4,y:y-n,w:w,h:n*1.2,base:y,size:n,bold:false,col:over(rgb(cs.color),bg)}); }
      if(tag==="details"&&!e.open){ const s=e.querySelector("summary"); if(s) walk(s,bg); return; }
      e.childNodes.forEach(n=>{ if(n.nodeType===3){ if(n.data.trim()) words(n,cs,bg); } else if(n.nodeType===1) walk(n,bg); });
    }
    walk(root,[255,255,255]); const hi=Math.max(1,...out.map(o=>o.y+o.h)), wide=Math.max(1,...out.map(o=>o.x+o.w)); return {out,keep,cuts,heads,pics,hi,wide,sheet:Math.max(0,...[...root.querySelectorAll(".psheet")].map(x=>x.getBoundingClientRect().height))};
  }

  /* ---------- cuts it into pages, never through a line, a row or a picture ---------- */
  function split(R,H){
    const P=[]; let y=0; const end=R.hi+.5;
    while(y<end){
      const head=R.heads.find(h=>h.bottom<=y+.5&&h.end>y+2), lead=head?head.bottom-head.top:0, room=H-lead; let to=Math.min(y+room,end); const c=R.cuts.filter(v=>v>y+1&&v<to+.5).sort((a,b)=>a-b)[0];
      if(c) to=c; else if(to<end){ for(let again=true;again;){ again=false; for(const [a,b] of R.keep) if(a<to-.1&&b>to+.1&&b-a<=room&&a>y+1){ to=a; again=true; } } }
      const last=R.out.some(o=>o.y>=to-.1&&(o.k!=="b"||o.line)); if(!last) to=Math.max(to,end); P.push({y:y,to:to,head:head,lead:lead}); y=to; if(P.length>400) throw Error("too many pages");
    } return P;
  }

  /* ---------- the PDF ---------- */
  const n2=v=>(Math.round(v*100)/100).toString();
  async function squash(b){ if(typeof CompressionStream==="undefined") return null; try{ return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer()); }catch(e){ return null; } }
  async function write(R,P,W,H,m,k,title){
    const parts=[], at=[]; let len=0; const put=x=>{ const b=typeof x==="string"?bytes(x):x; parts.push(b); len+=b.length; }, obj=(n,x)=>{ at[n]=len; put(n+" 0 obj\n"); [].concat(x).forEach(put); put("\nendobj\n"); }, stream=async s=>{ const raw=bytes(s), z=await squash(raw), b=z||raw; return ["<<"+(z?"/Filter/FlateDecode":"")+"/Length "+b.length+">>stream\n",b,"\nendstream"]; };
    const X=x=>n2((m+x*k)*PT), Y=y=>n2((H-m-y*k)*PT), S1=v=>n2(v*k*PT);
    const box=(x,y,w,h,col)=>"/A BMC "+ink(col)+" rg "+X(x)+" "+Y(y+h)+" "+S1(w)+" "+S1(h)+" re f EMC";
    const draw=(o,dy)=>o.k==="b"?box(o.x,o.y+dy,o.w,o.h,o.col):o.k==="i"?"q "+S1(o.w)+" 0 0 "+S1(o.h)+" "+X(o.x)+" "+Y(o.y+dy+o.h)+" cm /I"+o.n+" Do Q":"BT /"+(o.bold?"B":"R")+" "+S1(o.size)+" Tf "+n2(o.z||100)+" Tz "+ink(o.col)+" rg "+(o.up?"0 1 -1 0 "+X(o.base)+" "+Y(o.y+dy+o.h):"1 0 0 1 "+X(o.x)+" "+Y(o.base+dy))+" Tm ("+o.s+" ) Tj ET"+(o.struck?" "+box(o.x,o.base+dy-o.size*.3,o.w,1,o.col):"");
    const slice=(a,b,dy)=>R.out.flatMap(o=>{ if(o.k==="b"&&!(o.line&&o.h<=8)){ const t=Math.max(o.y,a), e=Math.min(o.y+o.h,b); return e-t>.05?[box(o.x,t+dy,o.w,e-t,o.col)]:[]; } return o.y>=a-.1&&o.y<b-.1||o.line&&o.y<a&&o.y+o.h>a?[draw(o,dy)]:[]; });
    put("%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n"); obj(1,"<</Type/Catalog/Pages 2 0 R/Lang(en-GB)>>"); obj(3,"<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>"); obj(4,"<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>"); obj(5,"<</Title("+(plain(title)||"TBN HQ")+")/Producer(TBN HQ)>>");
    let n=6; const I=R.pics.map(p=>{ obj(n,["<</Type/XObject/Subtype/Image/Width "+p.w+"/Height "+p.h+"/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length "+p.b.length+">>stream\n",p.b,"\nendstream"]); return n++; }), res="<</Font<</R 3 0 R/B 4 0 R>>/XObject<<"+I.map((v,i)=>"/I"+i+" "+v+" 0 R").join("")+">>>>", kids=[];
    for(let i=0;i<P.length;i++){ const p=P[i], s=slice(p.y,p.to,p.lead-p.y).concat(p.head?slice(p.head.top,p.head.bottom,-p.head.top):[]), t="Page "+(i+1)+" of "+P.length; if(P.length>1) s.push("BT /R 7.5 Tf 0.36 0.43 0.42 rg "+n2(W*PT-70)+" "+n2(Math.min(m*PT*.5,14))+" Td ("+t+") Tj ET"); obj(n,await stream(s.join("\n"))); obj(n+1,"<</Type/Page/Parent 2 0 R/MediaBox[0 0 "+n2(W*PT)+" "+n2(H*PT)+"]/Contents "+n+" 0 R/Resources"+res+">>"); kids.push(n+1+" 0 R"); n+=2; }
    obj(2,"<</Type/Pages/Count "+kids.length+"/Kids["+kids.join(" ")+"]>>"); const x=len; let t="xref\n0 "+n+"\n0000000000 65535 f \n"; for(let i=1;i<n;i++) t+=String(at[i]).padStart(10,"0")+" 00000 n \n"; put(t+"trailer\n<</Size "+n+"/Root 1 0 R/Info 5 0 R>>\nstartxref\n"+x+"\n%%EOF"); return new Blob(parts,{type:"application/pdf"});
  }
  async function make(node){
    const title=(((node.querySelector("h2")||{}).textContent||"TBN HQ")+(node.querySelector(".aname")?", "+node.querySelector(".aname").textContent:"")).trim(), name=title.replace(/[\\/:*?"<>|]+/g," ").replace(/\s+/g," ").slice(0,80)+".pdf";
    if(node.querySelector(".ksheet")){ const r=await fetch("kitchen-sheet.pdf"); if(!r.ok) throw Error("kitchen sheet "+r.status); return {blob:new Blob([await r.arrayBuffer()],{type:"application/pdf"}),name:name}; }
    /* the same paper sizes as the @page rules in app.css */
    const flat=!!node.querySelector("table.mx,.psheet"), W=(flat?297:210)*MM, H=(flat?210:297)*MM, m=(node.querySelector(".psheet")?7:node.querySelector("table.mx")?9:12)*MM, foot=4*MM, L=await lay(node,Math.floor(W-2*m));
    try{ const R=await read(L), k=Math.min(1,(W-2*m)/R.wide,R.sheet?(H-2*m-1)/R.sheet:1); return {blob:await write(R,split(R,(H-2*m-(R.sheet?0:foot))/k),W,H,m,k,title),name:name}; }finally{ L.f.remove(); }
  }

  /* ---------- the box that says what to do next ---------- */
  let box=null, url="", job=0, late=false; /* job: goes up each time, so nothing old opens after HQ locks or another box is up */
  function shut(){ job++; if(frame) frame.remove(); frame=null; if(box&&box.open) box.close(); }
  function wipe(){ if(url) URL.revokeObjectURL(url); url=""; if(box) box.replaceChildren(); }
  async function pdf(node,say){ /* say: the words in the box, when it is a file they want and not a print */
    say=say||{h:"Print",can:"It’s ready. Press “Print or share”, then scroll down the list and choose “Print”.",no:"This browser didn’t start printing. Save it as a PDF, then open that and print it.",share:"Print or share",bad:"HQ couldn’t get this ready to print. Open HQ in Safari or Chrome, not from its icon, and press Print there."};
    node=node||page(); if(!node){ toast("There’s nothing open to print."); return; }
    if(!box){ box=el("dialog",{id:"paperDlg"}); box.addEventListener("click",e=>{ if(e.target===box) box.close(); }); box.addEventListener("close",wipe); document.body.append(box); }
    wipe(); const out=el("div",{role:"status"},el("p",{text:"Getting it ready…"})), bar=el("div",{class:"bar"}), no=el("button",{class:"btn quiet",type:"button",text:"Close",onclick:shut}); bar.append(no); box.replaceChildren(el("div",{class:"dlg"},el("h2",{text:say.h}),out,bar)); if(!box.open) box.showModal();
    let r; try{ r=await make(node); }catch(e){ console.error(e); if(out.isConnected) out.replaceChildren(el("p",{class:"banner",text:say.bad})); return; } if(!out.isConnected||!box.open) return;
    url=URL.createObjectURL(r.blob); const F=new File([r.blob],r.name,{type:"application/pdf"}), can=!!(navigator.canShare&&navigator.canShare({files:[F]})), save=el("a",{class:"btn"+(can?" ghost":""),href:url,download:r.name,text:"Save as a PDF"});
    const share=can&&el("button",{class:"btn",type:"button",text:say.share,onclick:async()=>{ share.disabled=true; try{ await navigator.share({files:[F]}); share.disabled=false; }catch(e){ share.disabled=false; if(e.name!=="AbortError") out.replaceChildren(el("p",{class:"banner",text:"That didn’t open. Press “Save as a PDF”, then print it from there."})); } }});
    out.replaceChildren(el("p",{text:can?say.can:say.no})); bar.replaceChildren(...[share,save,no].filter(Boolean)); (share||save).focus();
  }

  /* ---------- the button ---------- */
  function print(){
    late=false; if(icon()) return pdf(); let began=false; const on=()=>{ began=true; }, node=page(), mine=++job, me=S.me&&S.me.id; addEventListener("beforeprint",on); try{ window.print(); }catch(e){}
    setTimeout(()=>{ removeEventListener("beforeprint",on); if(!began&&mine===job&&me===(S.me&&S.me.id)){ pdf(node); late=true; } },WAIT);
  }
  addEventListener("beforeprint",()=>{ if(late){ late=false; shut(); } /* it was only slow */ const c=page(); $("print").replaceChildren(...(c?[c]:[])); }); addEventListener("afterprint",()=>$("print").replaceChildren());
  return {print,pdf,make,page,shut,icon};
})();
