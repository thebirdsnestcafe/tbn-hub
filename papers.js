"use strict";
/* ---- Safety documents: the café's own policies and assessments, read and signed in HQ ----
   Everyone signed in reads the newest signed copy. A director also has the working copy, which can be changed and then signed. What each row holds is explained in src/papers.js.
   No words of any document are in this file, because anyone can read it. */
const Papers=(()=>{
  const all=()=>Object.keys(S.papers||{}).map(id=>Object.assign({id:id},S.papers[id])), full=()=>lvl()>=2&&!S.me.look, on=d=>niceDate(dayKey(new Date(d.signAt)));
  const signed=of=>all().filter(d=>d.of===of).sort((a,b)=>b.signAt-a.signAt), draft=id=>{ const d=S.papers[id]; return d&&!d.of?Object.assign({id:id},d):null; };
  /* One line for each document: its working copy if this person has it, and its newest signed copy */
  const list=()=>[...new Set(all().map(d=>d.of||d.id))].map(id=>{ const d=draft(id), s=signed(id)[0]; return {id,d,s,name:(d||s).name,n:(d||s).n}; }).sort((a,b)=>a.n-b.n);
  const gaps=d=>(d.ask||[]).filter(q=>!q.a).length, todo=d=>(d.before||[]).filter(b=>!b.by).length, late=s=>!!s&&s.review<today();
  const forFile=id=>{ const x=list().find(x=>(x.d||x.s).file===id); return x&&x.id; }, open=id=>go("kitchen","papers",id);
  const send=async(d,data,said)=>{ const r=await save([{op:"paperSave",id:d.id,v:d.v||0,data}]); if(r){ closeDlg(); if(said) toast(said); } return r; };
  const btn=(t,fn)=>el("button",{class:"btn",type:"button",text:t,onclick:fn}), close=()=>el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg}), area=(v,max,rows)=>{ const n=el("textarea",{maxlength:String(max),rows:String(rows)}); n.value=v||""; n.addEventListener("input",()=>{ if(n.value.length>=max) toast("That’s as long as this box can be. Anything after it was left out."); }); return n; }, inp=(v,max)=>{ const n=el("input",{type:"text",maxlength:String(max)}); n.value=v||""; return n; };

  /* ---------- the words of a document ---------- */
  const RISK=[["High","fail"],["Medium","warn"],["Low","ok"]], risk=v=>v?el("span",{class:"tag "+((RISK.find(r=>v.toLowerCase().startsWith(r[0].toLowerCase()))||[0,"plain"])[1]),text:v}):null;
  const filled=(d,t)=>{ const A={}; (d.ask||[]).forEach(q=>{ A[q.k]=q.a||"(not answered yet)"; }); return String(t||"").replace(/\{([a-z]{1,20})\}/g,(x,k)=>Object.hasOwn(A,k)?A[k]:x); };
  const rowBody=(d,p,r)=>p.head.map((h,i)=>i&&i!==p.risk&&r[i]?el("div",{class:"hq"},el("div",{class:"small muted",text:h}),el("p",{class:"pre",text:filled(d,r[i])})):null);
  const part=(d,p,i,edit)=>el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:p.h}),edit&&el("button",{class:"btn quiet",type:"button","aria-label":"Change "+p.h,text:"Change",onclick:()=>partDlg(d,i)})),p.t&&el("div",{class:"in"},Hr.words(filled(d,p.t))),
    p.head&&p.rows.map((r,n)=>el("details",{class:"step","data-k":"paper-"+d.id+"-"+i+"-"+n},el("summary",null,el("span",{class:"grow",text:r[0]}),p.risk>=0&&risk(r[p.risk])),el("div",{class:"in"},rowBody(d,p,r),edit&&el("div",{class:"bar"},btnTo("Change this line",()=>rowDlg(d,i,n)))))),p.head&&edit&&el("div",{class:"cardf"},btnTo("Add a line",()=>rowDlg(d,i,p.rows.length))));
  const signature=s=>el("div",{class:"signed"},sigArt(s.sig,s.signBy),el("div",null,el("b",{text:s.signBy})),el("div",{class:"small muted",text:"Signed "+on(s)+". To be looked at again by "+niceDate(s.review)+"."}));
  /* On paper every line is open, so nothing is hidden */
  function print(d,s){ openDlg(d.name,[el("p",null,el("b",{text:"The Bird’s Nest Café, Shrewsbury Market Hall"})),!s&&el("p",{class:"banner",text:"DRAFT. Not signed yet."}),d.parts.flatMap(p=>[el("h3",{text:p.h}),p.t&&Hr.words(filled(d,p.t)),p.head&&p.rows.map(r=>el("div",{class:"hq"},el("p",null,el("b",{text:r[0]})," ",p.risk>=0&&risk(r[p.risk])),rowBody(d,p,r)))]),s&&signature(s)],[btn("Print",()=>Paper.print()),close()],true); }

  /* ---------- changing one ---------- */
  const withPart=(d,i,p)=>{ const L=d.parts.slice(); p?L[i]=p:L.splice(i,1); return {parts:L}; };
  const again=d=>signed(d.id).length?el("p",{class:"small muted",text:"The team keep seeing the last signed copy until you sign this one."}):null;
  function partDlg(d,i){ const p=d.parts[i], v=p||{h:"",t:""}, h=inp(v.h,120), t=area(v.t,6000,12), keys=(d.ask||[]).filter(q=>v.t.includes("{"+q.k+"}"));
    openDlg(p?p.h:"Add a part",[field("Heading",h),field("What it says",t),el("p",{class:"small muted",text:"Start a line with a dash and a space to make it a bullet point."}),keys.length>0&&el("p",{class:"small muted",text:"Leave "+keys.map(q=>"{"+q.k+"}").join(" and ")+" where it is. HQ puts your answer there."}),again(d)],
      [btn("Save",()=>{ if(!h.value.trim()){ toast("Give it a heading."); h.focus(); return; } if(!t.value.trim()&&!v.head){ toast("Say something under the heading, or remove the part."); t.focus(); return; } return send(d,withPart(d,i,Object.assign({},v,{h:h.value.trim(),t:t.value.trim()})),"Saved"); }),p&&d.parts.length>1&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove “"+p.h+"”?","It comes out of the working copy. Copies already signed keep it.","Remove",()=>send(d,withPart(d,i,null),"Removed"))}),cancelBtn()],true); }
  function rowDlg(d,i,n){ const p=d.parts[i], r=p.rows[n], F=p.head.map((h,c)=>{ const v=r?r[c]:""; if(c!==p.risk||(v&&!RISK.some(x=>x[0]===v))) return c?area(v,1500,2):inp(v,1500); return el("select",null,[["","Pick one"],...RISK.map(x=>[x[0],x[0]])].map(([k,t])=>el("option",{value:k,text:t,selected:k===v}))); }), put=x=>{ const R=p.rows.slice(); x?R[n]=x:R.splice(n,1); return withPart(d,i,Object.assign({},p,{rows:R})); };
    openDlg(r?r[0]:"Add a line",[p.head.map((h,c)=>field(h,F[c])),again(d)],[btn("Save",()=>{ if(!F[0].value.trim()){ toast("Fill in “"+p.head[0]+"”."); F[0].focus(); return; } return send(d,put(F.map(f=>f.value.trim())),"Saved"); }),r&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove “"+r[0]+"”?","It comes out of the working copy. Copies already signed keep it.","Remove",()=>send(d,put(null),"Removed"))}),cancelBtn()],true); }
  const answer=(d,i,v)=>send(d,{answers:d.ask.map((q,n)=>n===i?v:q.a)},"Saved");
  function askDlg(d,i){ const q=d.ask[i], a=area(q.a||q.sug,1500,4); openDlg(q.q,[field("Your answer",a),again(d)],[btn("Save",()=>{ if(!a.value.trim()){ toast("Type an answer first."); a.focus(); return; } return answer(d,i,a.value.trim()); }),cancelBtn()]); }
  function asks(d){ return (d.ask||[]).length?el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"Only you can answer these"})),d.ask.map((q,i)=>el("div",{class:"row wrap"},el("div",{class:"grow"},el("div",{class:"label",text:q.q}),el("div",{class:"pre"+(q.a?"":" muted"),text:q.a||(q.sug?"Suggested: "+q.sug:"Not answered yet")})),q.a?btnTo("Change",()=>askDlg(d,i)):[q.sug&&btn("Use this",()=>answer(d,i,q.sug)),btnTo(q.sug?"Type my own":"Answer",()=>askDlg(d,i))]))):null; }
  function before(d){ return (d.before||[]).length?el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"Sort these out before signing"})),d.before.map((b,i)=>el("label",{class:"row wrap"},el("input",{type:"checkbox",checked:!!b.by,onchange:async e=>{ const box=e.currentTarget, v=box.checked; box.disabled=true; if(!await send(d,{ticks:d.before.map((x,n)=>n===i?v:!!x.by)})&&box.isConnected){ box.checked=!v; box.disabled=false; } }}),el("span",{class:"grow"},b.t,b.by&&el("span",{class:"small muted",style:"display:block",text:"Done, "+b.by+", "+niceDate(dayKey(new Date(b.at)))}))))):null; }

  /* ---------- signing ---------- */
  function signDlg(d){
    const g={sigs:[]}, key="ps"+Date.now().toString(36)+Math.random().toString(36).slice(2,10), [y,m,a]=today().split("-").map(Number), next=dayKey(new Date(y+1,m-1,Math.min(a,new Date(y+1,m,0).getDate()))), rev=el("input",{type:"date",value:next,min:addDays(today(),1)}), read=el("input",{type:"checkbox"}), pad=Hr.sign(g,0,S.me.name,false,()=>S.me.name,[]), wait=el("p",{class:"banner",role:"status",hidden:true,text:"Not signed yet. Keep HQ open until it says it’s signed."}), no=cancelBtn(); pad.querySelector("label.f").remove(); /* it is always signed as whoever is signed in */
    openDlg("Sign: "+d.name,[el("p",{text:"Once it’s signed, everyone who works here can read this copy in HQ. It can’t be changed, but you can sign a newer one at any time."}),field("Look at it again by",rev),el("label",{class:"c"},read,"I’ve read all of it, it’s right, and it’s what we do"),pad,wait],
      [btn("Sign it",async()=>{ if(!rev.value){ toast("Pick when you’ll look at it again."); rev.focus(); return; } if(!read.checked){ toast("Tick to say you’ve read it."); read.focus(); return; } if(!g.sigs[0].d){ toast("Sign it first."); return; }
        no.disabled=true; const slow=setTimeout(()=>{ wait.hidden=false; wait.scrollIntoView({block:"nearest"}); },4000), r=await save([{op:"paperSign",id:d.id,v:d.v||0,key,review:rev.value,read:true,sig:g.sigs[0].d}]); clearTimeout(slow); wait.hidden=true; no.disabled=false; if(r){ closeDlg(); toast("Signed"); render(); scrollTo(0,0); } }),no]); }

  /* ---------- the pages ---------- */
  const old=(s,title)=>openDlg(s.name,[el("p",{class:"muted",text:title}),s.parts.flatMap(p=>[el("h3",{text:p.h}),p.t&&Hr.words(p.t),p.head&&p.rows.map(r=>el("div",{class:"hq"},el("p",null,el("b",{text:r[0]})," ",p.risk>=0&&risk(r[p.risk])),rowBody(s,p,r)))]),signature(s)],[btnTo("Print",()=>Paper.print()),close()],true);
  function one(x){
    const d=x.d, s=x.s, back=()=>go("kitchen","papers",""), top=sub=>crumb(x.name,sub,back);
    if(!d) return [top("Signed by "+s.signBy+", "+on(s)),el("div",{class:"bar"},btnTo("Print",()=>print(s,s))),...s.parts.map((p,i)=>part(s,p,i)),signature(s)];
    const g=gaps(d), t=todo(d), ed=full(), same=d.ok&&s&&d.ok===s.id, need=[g&&g+(g===1?" question to answer":" questions to answer"),t&&t+(t===1?" thing to sort out":" things to sort out")].filter(Boolean).join(" and "), L=signed(x.id).slice(same?1:0);
    return [top(same?"Signed by "+s.signBy+", "+on(s):s?"Changed since it was signed":"Not signed yet"),
      same?late(s)?el("div",{class:"banner",text:"It was due to be looked at again by "+niceDate(s.review)+". Read it through, change anything that’s different, and sign it again."}):null
        :el("div",{class:"banner"},(s?"The team still see the copy signed on "+on(s)+". ":"Only directors can see this until it’s signed. ")+(need?"First: "+need+".":"Read it through"+(ed?", then sign at the bottom.":"."))),
      el("div",{class:"bar"},btnTo(same?"Print":"Print the draft",()=>print(d,same?s:null))),
      ed&&asks(d),ed&&before(d),...d.parts.map((p,i)=>part(d,p,i,ed)),ed&&el("div",{class:"bar"},btnTo("Add a part",()=>partDlg(d,d.parts.length))),same&&signature(s),
      ed&&el("div",{class:"bar"},need?el("p",{class:"muted",text:"Before you can sign: "+need+"."}):same?btnTo("Sign it again",()=>signDlg(d)):btn("Sign this document",()=>signDlg(d))),
      L.length>0&&el("details",{class:"more"},el("summary",{text:"Signed copies from before"}),el("div",{class:"sheet"},L.map(o=>el("button",{class:"row",type:"button",onclick:()=>old(o,"This is an older copy.")},el("span",{class:"grow",text:"Signed "+on(o)+" by "+o.signBy})))))];
  }
  const state=x=>!x.d?["ok","Signed"]:!x.s?["warn","Not signed yet"]:late(x.s)?["fail","Due to be read again"]:x.d.ok===x.s.id?["ok","Signed"]:["warn","Changed, not signed"];
  function view(){
    const L=list(), x=S.cat&&L.find(x=>x.id===S.cat); if(x) return one(x).filter(Boolean);
    return [el("h2",{text:"Safety documents"}),el("p",{class:"muted",text:"How we keep everyone safe. Read these, and ask if anything isn’t clear."}),
      section("Read one",null,L.map(x=>{ const t=state(x); return el("button",{class:"row wrap",type:"button",onclick:()=>open(x.id)},el("span",{class:"grow"},el("span",{class:"label",text:x.name}),x.s&&el("span",{class:"small muted",style:"display:block",text:"Signed "+on(x.s)+". To be looked at again by "+niceDate(x.s.review)+"."})),lvl()>=2&&el("span",{class:"tag "+t[0],text:t[1]})); }),"Nothing here yet.")];
  }
  return {view,open,forFile,list};
})();
