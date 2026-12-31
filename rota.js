"use strict";
/* ---- Bring in the week's rota from RotaCloud ----
   Reads the PDF that RotaCloud's rota page makes when you print it. It is read on this device and never sent anywhere.
   Nothing is saved until you have looked at it next to the original, and every time on the page has to be accounted for. */
const RotaIn=(()=>{
  /* Printing from a Mac leaves the letters as the font's own glyph numbers. These put them back for Lato, the font RotaCloud uses. */
  const CH="!\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~£’‘–—“”éèêëáàâäåãçíìîïñóòôöõøúùûüýßæœÉÁÖÜÓŁłŃńŚśŻżŹźĆćĘęĄąČčŠšŽžŘřĞğŞşİı";
  const GID="a6 cf dc d8 107 d0 ce c1 c2 c7 ea a8 bb ab b7 dd de df e0 e1 e2 105 e3 106 e4 aa a9 f1 ee f2 a7 d1 3 6 7 9 b d e f 11 13 14 15 18 19 1b 1e 20 21 22 24 26 28 29 2a 2b 2c c3 ba c4 cc be 87 2d 30 31 33 37 39 59 5a 5d 60 62 104 66 67 69 6c 6e 6f 70 74 7e 80 81 82 83 84 c5 b8 c6 cd da ae ad bc bd af b0 17e 17d 17f 181 172 171 173 175 178 174 32 18e 18d 18f 191 19a 19d 19c 19e 1a0 19f 6a 1be 1bd 1bf 1c0 1c9 72 2f 6b 12f 121 150 162 14d 16 64 148 198 157 1a7 170 1ce 16e 1cc 128 179 c 38 4 2e 12a 17b 159 1a9 16f 1cd 155 1a5 137 189 23 71 142 5f";
  const GIS="a4 cd da d6 105 ce cc bf c0 c5 e8 a6 b9 a9 b5 db dc dd de df e0 103 e1 104 e2 a8 a7 ef ec f0 a5 cf 3 6 7 9 b d e f 11 13 14 15 18 19 1b 1e 20 21 22 24 26 28 29 2a 2b 2c c1 b8 c2 ca bc 87 2d 30 31 33 37 39 59 5a 5d 60 62 102 66 67 69 6c 6e 6f 70 74 7e 80 81 82 83 84 c3 b6 c4 cb d8 ac ab ba bb ad ae 17c 17b 17d 17f 170 16f 171 173 176 172 32 18c 18b 18d 18f 198 19b 19a 19c 19e 19d 6a 1bc 1bb 1bd 1be 1c7 72 2f 6b 12d 11f 14e 160 14b 16 64 146 196 155 1a5 16e 1cc 16c 1ca 126 177 c 38 4 2e 128 179 157 1a7 16d 1cb 153 1a3 135 187 23 71 140 5f";
  const table=g=>{ const m=new Map([[1,""],[2," "]]), C=[...CH]; g.split(" ").forEach((x,i)=>m.set(parseInt(x,16),C[i])); return m; }, MAIN=table(GID), SEMI=table(GIS);
  const shift29=s=>[...s].map(c=>{ const n=c.charCodeAt(0); return n<98?String.fromCharCode(n+29):"\ufffd"; }).join(""), glyphs=(s,m)=>[...s].map(c=>m.has(c.charCodeAt(0))?m.get(c.charCodeAt(0)):"\ufffd").join("");
  const DAY=/^(?:(\d{1,2})\s*)?(Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*(?:\s*(\d{1,2}))?\b/i, MON=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
  const TIME=/^(\d{1,2})(?:[:.](\d\d))?\s*(am|pm)?\s*[-‐–—]\s*(\d{1,2})(?:[:.](\d\d))?\s*(am|pm)?$/i;
  const clock=(h,m,ap)=>{ h=+h; m=+(m||0); if(ap){ if(h<1||h>12) return null; h=h%12+(/p/i.test(ap)?12:0); } return h>23||m>59?null:pad(h)+":"+pad(m); };
  let lib=null;
  /* Every piece of text as the page draws it, by glyph number. The library's own text drops glyph 13, say, because as a letter it would be a line break. */
  function drawn(ops,O,font){
    const mul=(a,b)=>[a[0]*b[0]+a[1]*b[2],a[0]*b[1]+a[1]*b[3],a[2]*b[0]+a[3]*b[2],a[2]*b[1]+a[3]*b[3],a[4]*b[0]+a[5]*b[2]+b[4],a[4]*b[1]+a[5]*b[3]+b[5]], I=[1,0,0,1,0,0], out=[], fills=[], stack=[];
    let g={m:I,c:"",f:"",z:1,cs:0,ws:0,hs:1,ld:0}, tm=I, line=I; const five=a=>Array.from(a.length===1?a[0]:a);
    ops.fnArray.forEach((f,i)=>{ const a=ops.argsArray[i];
      if(f===O.save) stack.push(Object.assign({},g)); else if(f===O.restore) g=stack.pop()||g; else if(f===O.transform) g.m=mul(five(a),g.m);
      else if(f===O.paintFormXObjectBegin){ stack.push(Object.assign({},g)); if(a[0]) g.m=mul(Array.from(a[0]),g.m); } else if(f===O.paintFormXObjectEnd) g=stack.pop()||g;
      else if(f===O.setFillRGBColor) g.c=String(a[0]);
      else if(f===O.constructPath){ if(a[2]&&[O.fill,O.eoFill].includes(a[0])){ const b=Object.values(a[2]), m=g.m, X=[b[0]*m[0]+b[1]*m[2]+m[4],b[2]*m[0]+b[3]*m[2]+m[4]], Y=[b[0]*m[1]+b[1]*m[3]+m[5],b[2]*m[1]+b[3]*m[3]+m[5]]; fills.push({c:g.c,x:Math.min(...X),y:Math.min(...Y),w:Math.abs(X[1]-X[0]),h:Math.abs(Y[1]-Y[0])}); } }
      else if(f===O.beginText) tm=line=I; else if(f===O.setTextMatrix) tm=line=five(a); else if(f===O.moveText) tm=line=mul([1,0,0,1,a[0],a[1]],line); else if(f===O.setLeadingMoveText){ g.ld=a[1]; tm=line=mul([1,0,0,1,a[0],a[1]],line); } else if(f===O.setLeading) g.ld=a[0]; else if(f===O.nextLine) tm=line=mul([1,0,0,1,0,g.ld],line);
      else if(f===O.setFont){ g.f=font(a[0]); g.z=a[1]; } else if(f===O.setCharSpacing) g.cs=a[0]; else if(f===O.setWordSpacing) g.ws=a[0]; else if(f===O.setHScale) g.hs=a[0]/100;
      else if(f===O.showText){ const at=mul(tm,g.m); let w=0, s=""; a[0].forEach(x=>{ if(typeof x==="number"){ w-=x/1000*g.z; return; } s+=String.fromCharCode(x.originalCharCode); w+=x.width/1000*g.z+g.cs+(x.isSpace?g.ws:0); }); w*=g.hs; tm=mul([1,0,0,1,w,0],tm); const end=mul(tm,g.m); out.push({s:s,x:at[4],y:at[5],w:end[4]-at[4],size:Math.hypot(at[2],at[3])*Math.abs(g.z),font:g.f}); } });
    return {out,fills};
  }
  async function open(buf){
    if(!lib){ lib=await import("./vendor/pdf.min.mjs"); lib.GlobalWorkerOptions.workerSrc="vendor/pdf.worker.min.mjs"; }
    const doc=await lib.getDocument({data:buf,disableFontFace:true,fontExtraProperties:true,isEvalSupported:false,useSystemFonts:false,verbosity:0}).promise, pages=[];
    if(doc.numPages>12) throw new Error("long");
    for(let n=1;n<=doc.numPages;n++){
      const p=await doc.getPage(n), ops=await p.getOperatorList(), t=await p.getTextContent({disableNormalization:true}), O=lib.OPS;
      const font=n=>{ try{ return (p.commonObjs.get(n)||{}).name||""; }catch(e){ return ""; } };
      const D=drawn(ops,O,font); pages.push({fills:D.fills,items:t.items.map(i=>({s:i.str,x:i.transform[4],y:i.transform[5],w:i.width,size:Math.abs(i.transform[3]),font:font(i.fontName)})),shown:D.out});
    }
    return pages;
  }
  /* Letters into lines: pieces on one line that sit close together belong together */
  function lines(p,plain){
    const it=(plain?p.items:p.shown).map(i=>Object.assign({},i,{s:plain?i.s:/LatoLatin-Semibold/.test(i.font)?glyphs(i.s,SEMI):/LatoLatin/.test(i.font)?glyphs(i.s,MAIN):shift29(i.s)})).filter(i=>i.s.trim()).sort((a,b)=>b.y-a.y||a.x-b.x), rows=[], out=[];
    it.forEach(i=>{ const r=rows.find(r=>Math.abs(r.y-i.y)<1.2); r?r.it.push(i):rows.push({y:i.y,it:[i]}); });
    rows.forEach(r=>{ r.it.sort((a,b)=>a.x-b.x); let cur=null; r.it.forEach(i=>{ const gap=cur?i.x-(cur.x+cur.w):0; if(cur&&gap<i.size*.9){ cur.s+=(gap>i.size*.12?" ":"")+i.s; cur.w=Math.max(cur.w,i.x+i.w-cur.x); } else { cur={s:i.s,x:i.x,y:r.y,w:i.w,size:i.size}; out.push(cur); } }); });
    return out.map(l=>Object.assign(l,{s:l.s.replace(/\s+/g," ").trim()}));
  }
  const fail=m=>{ const e=new Error(m); e.plain=true; return e; };
  function weekFrom(L){ for(const l of L){ const m=l.s.match(/(\d{1,2})(?:\s+([A-Za-z]{3})[a-z]*)?(?:\s+(\d{4}))?\s*[-‐–—]\s*(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/); if(!m) continue; const e=MON.indexOf(m[5].toLowerCase()); if(e<0) continue; const end=dayKey(new Date(+m[6],e,+m[4])), mon=addDays(end,-6); if(+mon.slice(8)!==+m[1]) return null; return wday(mon)===1?mon:null; } return null; }
  async function read(buf){
    const pages=await open(buf), raw=pages.map(p=>p.items.map(i=>i.s).join(" ")).join(" "); if(!pages.some(p=>p.shown.some(i=>i.s))) throw fail("That file is a picture, so its words can’t be read. Print the rota and choose Save as PDF.");
    const plain=/monday|tuesday|wednesday|\bmon\b/i.test(raw), P=pages.map(p=>({L:lines(p,plain),fills:p.fills})), all=P.flatMap(p=>p.L), week=weekFrom(all);
    if(!week) throw fail("I couldn’t find a Monday to Sunday week on that file. Open the week’s rota in RotaCloud, print it, and choose Save as PDF.");
    /* the seven columns come from the day headings, wherever they appear */
    let cols=null; const people=[], notes=[], odd=[], says={}; let cur=null, times=0, placed=0;
    /* “10 shifts (£400.00)” is too wide for the column, so its end drops to a line of its own. The week’s own total above them does the same. A name has two letters together and no £. */
    const under=s=>/£|^shifts?\b/i.test(s)||!/\p{L}{2}/u.test(s);
    P.forEach((p,n)=>{
      const H=[]; p.L.forEach(l=>{ const m=l.s.match(DAY); if(m) H.push({i:["mon","tue","wed","thu","fri","sat","sun"].indexOf(m[2].toLowerCase()),l:l,d:+(m[1]||m[3]||0)}); });
      const top=H.filter(h=>H.filter(o=>Math.abs(o.l.y-h.l.y)<2).length>=7).slice(0,7); let y0=1e9;
      if(top.length===7){ top.sort((a,b)=>a.i-b.i); if(!top.every((h,i)=>h.i===i&&(!i||h.l.x>top[i-1].l.x)&&(!h.d||h.d===+addDays(week,i).slice(8)))) throw fail("The days on that file don’t match its dates."); cols=top.map(h=>h.l.x); y0=top[0].l.y; }
      if(!cols) throw fail("I couldn’t find the days along the top of that rota.");
      const wide=(cols[6]-cols[0])/6, colOf=x=>{ for(let i=6;i>=0;i--) if(x>=cols[i]-wide*.09) return i; return -1; };
      const body=p.L.filter(l=>l.y<y0-2), left=body.filter(l=>colOf(l.x)<0&&!/^(week\b|page\b|https?:)/i.test(l.s)&&!/^\d/.test(l.s)&&!under(l.s)).sort((a,b)=>b.y-a.y), T=body.filter(l=>TIME.test(l.s)&&colOf(l.x)>=0), used=new Set();
      times+=body.filter(l=>TIME.test(l.s)).length; const names=[]; left.forEach(l=>{ const last=names[names.length-1]; if(last&&last.low-l.y<l.size*2&&last.low-l.y>0){ last.name+=(/-$/.test(last.name)?"":" ")+l.s; last.low=l.y; } else names.push({name:l.s,y:l.y,low:l.y}); });
      /* a row runs from its own name down to the next one, over the page if it has to */
      const own=y=>{ let r=null; for(const q of names) if(q.y>=y-3) r=q; return r; }, person=q=>{ if(!q) return cur; if(!q.p){ q.p=people.find(z=>z.name===q.name); if(!q.p){ q.p={name:q.name,days:{}}; people.push(q.p); } } return q.p; };
      names.forEach(person); const prev=cur; cur=prev;
      const areaOf=(l,i)=>{ const u=body.filter(b=>b!==l&&colOf(b.x)===i&&Math.abs(b.x-l.x)<wide*.12&&l.y-b.y>0&&l.y-b.y<l.size*2.6&&!TIME.test(b.s)).sort((a,b)=>b.y-a.y)[0]; return u?u.s.slice(0,40):""; };
      /* the hours RotaCloud prints under each name, to check ours against */
      body.filter(l=>colOf(l.x)<0&&/^\d{1,2}h \d{1,2}m$/.test(l.s)).forEach(l=>{ const p=person(own(l.y)), m=l.s.match(/\d+/g); if(p&&!(p.name in says)) says[p.name]=+m[0]+m[1]/60; });
      T.sort((a,b)=>b.y-a.y).forEach(l=>{ const m=l.s.match(TIME), who=person(own(l.y)), i=colOf(l.x); let s,e; if(!m[3]&&m[6]&&+m[1]<=+m[4]&&+m[4]!==12) m[3]=m[6]; s=clock(m[1],m[2],m[3]); e=clock(m[4],m[5],m[6]); if(who&&i>=0&&s&&e&&e<=s){ const late=+e.slice(0,2)<12?pad(+e.slice(0,2)+12)+e.slice(2):""; odd.push({who:who.name,i,text:l.s,s,e:late>s?late:"",a:(areaOf(l,i)||"")}); return; } if(!who||!s||!e||e<=s){ notes.push("“"+l.s+"” on "+DAYN[i]+(who?" for "+who.name:"")); return; }
        const d=who.days[i]=who.days[i]||{parts:[]}; d.parts.push({s:s,e:e,a:areaOf(l,i)}); placed++; });
      p.fills.filter(f=>{ const h=f.c.match(/^#(..)(..)(..)$/); if(!h) return false; const [r,g,b]=h.slice(1).map(x=>parseInt(x,16)); const i=colOf(f.x+f.w*.2), cw=i<0?0:i<6?cols[i+1]-cols[i]:wide; return b>235&&b-r>12&&g>r&&f.w>cw*.7&&f.w<cw*1.3&&f.h>12; }).forEach(f=>{ const i=colOf(f.x+f.w*.2), q=names.filter(z=>z.y<=f.y+f.h+1&&z.y>=f.y-1)[0], who=q?person(q):names.length&&f.y>names[0].y||!names.length?prev:person(own(f.y+f.h*.5)); if(i<0||!who) return; const d=who.days[i]=who.days[i]||{parts:[]}; d.off=true; });
      if(names.length) cur=names[names.length-1].p;
    });
    people.forEach(p=>Object.values(p.days).forEach(d=>d.parts.sort((a,b)=>a.s.localeCompare(b.s)))); /* time off and a shift on one day: both are kept, and shown */
    const list=people.filter(p=>Object.keys(p.days).length||odd.some(o=>o.who===p.name)||/\s/.test(p.name)&&!/^open shifts?$|[£\d\ufffd]/i.test(p.name)); if(!times) throw fail("There are no shift times on that file.");
    people.forEach(p=>{ p.says=says[p.name]; }); return {week,people:list,times,placed,odd,off:list.reduce((n,p)=>n+Object.values(p.days).filter(d=>d.off).length,0),notes};
  }
  const plainName=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z]+/g," ").trim();
  function match(name){ const n=plainName(name), f=n.split(" ")[0], T=S.team.map(m=>[m,plainName(m.name)]), exact=T.filter(x=>x[1]===n); if(exact.length===1) return exact[0][0].id; const lone=T.filter(x=>x[1]===f); return lone.length===1&&T.filter(x=>x[1].split(" ")[0]===f).length===1?lone[0][0].id:""; }
  const dayVal=d=>{ if(!d) return null; if(!d.parts.length) return d.off?{off:true}:null; return {s:d.parts[0].s,e:d.parts.map(p=>p.e).sort().pop(),parts:d.parts}; };
  function dlg(given){
    const file=el("input",{type:"file",accept:"application/pdf,.pdf,.csv,text/csv"}), out=el("div",{"aria-live":"polite"}), go=el("button",{class:"btn",type:"button",text:"Save this rota",disabled:true}); let R=null, pickd={};
    const draw=()=>{
      const same=Object.values(pickd).filter(v=>v&&v!=="new"), twice=same.find((v,i)=>same.indexOf(v)!==i), miss=R.people.filter(p=>!pickd[p.name]), add=R.people.filter(p=>pickd[p.name]==="new"), left=R.odd.filter(o=>!o.done), bad=R.times!==R.placed+R.odd.length, diff=R.people.filter(p=>p.says!=null&&!R.odd.some(o=>o.who===p.name)&&Math.abs(p.says-Object.values(p.days).reduce((n,d)=>n+planHours(dayVal(d)),0))>.02), had=!!Object.values((S.rota[R.week]||{}).shifts||{}).some(d=>Object.values(d||{}).some(Boolean));
      const names=p=>{ const v=pickd[p.name]; if(v&&v!=="new"&&S.team.some(m=>m.id===v&&plainName(m.name)===plainName(p.name))) return null; return el("select",{"aria-label":"Who is "+p.name+" on HQ?",onchange:e=>{ pickd[p.name]=e.target.value; draw(); }},[["","Leave out"],...(lvl()>=2?[["new","Add to the team"]]:[]),...S.team.map(m=>[m.id,m.name])].map(([k,t])=>el("option",{value:k,text:t,selected:k===(v||"")}))); };
      out.replaceChildren(...[el("p",null,el("b",{text:shortDate(R.week)+" to "+shortDate(addDays(R.week,6))+" "+addDays(R.week,6).slice(0,4)}),": "+R.times+" shifts for "+R.people.length+" people"+(R.off?", and "+R.off+" days of holiday":"")+". Check it against RotaCloud before you save."),
        bad&&el("p",{class:"banner",text:"There are "+R.times+" shift times on the file but I could only place "+R.placed+", so this can’t be saved."+(R.notes.length?" Not understood: "+R.notes.slice(0,4).join(", ")+".":"")}),
        ...R.odd.map(o=>{ const s=el("input",{type:"time",value:o.s,"aria-label":"Starts"}), e=el("input",{type:"time",value:o.e,"aria-label":"Finishes"}); return el("div",{class:"banner rotafix"},el("p",null,el("b",{text:o.who+", "+longDate(addDays(R.week,o.i))+": "}),"RotaCloud says “"+o.text+"”, which finishes before it starts. ",o.done?"You’ve set it to "+o.done.s+" to "+o.done.e+". Put it right in RotaCloud too.":"What should it be?"),el("div",{class:"two"},field("Starts",s),field("Finishes",e)),btnTo(o.done?"Change it":"Use these times",()=>{ if(!s.value||!e.value||e.value<=s.value){ toast("The finish time must be after the start."); return; } const p=R.people.find(p=>p.name===o.who), d=p.days[o.i]=p.days[o.i]||{parts:[]}; if(o.part) d.parts.splice(d.parts.indexOf(o.part),1); o.s=s.value; o.e=e.value; o.done={s:s.value,e:e.value}; o.part={s:s.value,e:e.value,a:o.a}; d.parts.push(o.part); d.parts.sort((a,b)=>a.s.localeCompare(b.s)); draw(); })); }),
        diff.length>0&&el("p",{class:"small muted",text:"The hours HQ makes for "+diff.map(p=>p.name).join(", ")+" don’t match the total RotaCloud prints under their name. Check their shifts and breaks."}),
        had&&el("p",{class:"banner",text:"There is already a rota for this week. Saving swaps it for this one. You can undo that on the Rota page."}),
        miss.length&&el("p",{class:"banner"},miss.length+(miss.length===1?" person isn’t":" people aren’t")+" on HQ yet, so their shifts will be left out. ",lvl()>=2?btnTo("Add all "+miss.length+" to the team",()=>{ miss.forEach(p=>pickd[p.name]="new"); draw(); }):"A director can add them under HR, Staff profiles."),
        add.length&&el("p",{class:"small muted",text:add.length+" will be added to the team as Team members with no PIN. Set the right role under HR, Staff profiles, and introduce them to HQ there too."}),
        twice&&el("p",{class:"banner",text:"Two names on the file are set to the same person. Change one."}),
        el("div",{class:"scroll"},el("table",{class:"rota rotain"},el("thead",null,el("tr",null,el("th",{text:"Name"}),DAYS.map((d,i)=>el("th",{text:d+" "+(+addDays(R.week,i).slice(8))})))),el("tbody",null,R.people.map(p=>el("tr",{class:pickd[p.name]?"":"muted"},el("td",null,p.name,names(p)),DAYS.map((_,i)=>{ const d=p.days[i]; return el("td",null,d?[d.off&&el("div",null,el("span",{class:"hol",text:"Holiday"})),d.parts.map(x=>el("div",{class:roleCls(x.a).trim()||null},el("b",{text:x.s+"–"+x.e}),x.a&&el("div",{class:"small muted",text:x.a})))]:""); }))))))].filter(Boolean));
      go.disabled=bad||left.length>0||!!twice||miss.length===R.people.length;
    };
    const take=async f=>{ R=null; go.disabled=true; if(!f) return; if(/\.csv$/i.test(f.name)){ closeDlg(); Hours.dlg(f); return; } out.replaceChildren(el("p",{class:"muted",text:"Reading the rota…"}));
      try{ if(f.size>2e7) throw fail("That file is too big to be a rota."); R=await read(await f.arrayBuffer()); pickd={}; R.people.forEach(p=>{ pickd[p.name]=match(p.name); }); draw(); }
      catch(e){ try{ if(await Sage.from(f)){ closeDlg(); Hours.dlg(f); return; } }catch(s){ if(s.plain) e=s; } if(!e.plain) console.warn(e); out.replaceChildren(el("p",{class:"banner",text:e.plain?e.message:"That file couldn’t be read. Print the week’s rota in RotaCloud and choose Save as PDF."})); } }; file.addEventListener("change",()=>take(file.files[0]));
    go.addEventListener("click",async()=>{ go.disabled=true; const add=R.people.filter(p=>pickd[p.name]==="new"), have=new Set(S.team.map(m=>m.id));
      if(add.length){ if(!await save(add.map(p=>({op:"person",data:{name:p.name,role:"Team",newPin:"",staff:{rate:0,foodHygiene:"",allergen:"",notes:""}}})))){ go.disabled=false; return; } add.forEach(p=>{ const m=S.team.find(m=>!have.has(m.id)&&plainName(m.name)===plainName(p.name)); pickd[p.name]=m?m.id:""; }); if(add.some(p=>!pickd[p.name])){ draw(); toast("Some people couldn’t be added. Try again."); return; } }
      const sh={}; R.people.forEach(p=>{ const id=pickd[p.name]; if(!id) return; sh[id]={}; for(let i=0;i<7;i++){ const v=dayVal(p.days[i]); if(v) sh[id][i]=v; } });
      if(await save([{op:"rotaIn",saw:(S.rota[R.week]||{}).shifts||null,data:{week:R.week,shifts:sh}}])){ closeDlg(); S.week=Math.round(daysApart(dayKey(mondayOf(new Date())),R.week)/7); go2(); toast("Rota saved for "+shortDate(R.week)+" to "+shortDate(addDays(R.week,6))); } else draw(); });
    openDlg("Bring in a RotaCloud rota",[el("ol",{class:"small"},["Open the week’s rota in RotaCloud on a computer.","Print it, and choose Save as PDF instead of a printer.","Add that file here."].map(t=>el("li",{text:t}))),dropField("The PDF",file),el("p",{class:"small muted",text:"The file is read on this device. Only the shifts are saved."}),out],[go,cancelBtn()]); if(given) take(given);
  }
  const go2=()=>{ S.group==="team"&&S.tab==="rota"?render():go("team","rota"); };
  /* A line on the Rota page while the upload can still be undone: it can't be once a shift has been changed by hand */
  function undoLine(wk){ const d=S.rota[wk]; if(!d||!d.inAt||!boss()||Look.on()) return null; return el("div",{class:"bar"},el("span",{class:"small muted",text:"Brought in from RotaCloud by "+d.inBy+", "+shortDate(dayKey(new Date(d.inAt)))+"."}),btnTo("Undo this rota",()=>confirmDlg("Undo this rota?","The week goes back to how it was before it was brought in.","Undo it",async()=>{ if(await save([{op:"rotaBack",id:wk,at:d.inAt}])) toast("Undone"); }))); }
  return {dlg,read,match,undoLine};
})();
