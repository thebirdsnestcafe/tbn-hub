"use strict";
/* ---- End of week stock counts ----
   Pick a count, type what is left, send it. Directors see it in HQ instead of in a message, next to what was there last time.
   Numbers being typed stay on this device until they are sent, so a lock or a wrong tap never loses a half-done count.
   S.cat says which part of the page is showing: "" the lists, "do:" counting, "see:" one that was sent, "fix:" correcting it, "edit:" changing a list. Pressing the menu always comes back to the lists. */
const Counts=(()=>{
  const PAGE="weekcount", FIX=7*864e5, all=()=>Object.keys(S.counts||{}).map(id=>Object.assign({id:id},S.counts[id])), first=n=>String(n||"").split(" ")[0], looks=()=>!!(S.me&&S.me.look), mine=()=>boss()&&!looks();
  const rank=l=>l.id==="cl-sat"?0:l.id==="cl-deli"?2:/^cl-/.test(l.id)?1:3; /* the ready-made lists first */
  const lists=()=>all().filter(d=>d.kind==="list").sort((a,b)=>rank(a)-rank(b)||a.at-b.at), sent=()=>all().filter(d=>d.kind==="count").sort((a,b)=>b.at-a.at), last=(list,before)=>sent().find(c=>c.list===list&&(!before||c.at<before));
  const asked=()=>role()==="M"?lists().filter(l=>l.ask):[];
  const to=c=>go("stock",PAGE,c), home=()=>to(""), open=id=>to("do:"+id), see=id=>to("see:"+id);
  const day=at=>shortDate(dayKey(new Date(at))), amount=r=>r.q==null?"Not counted":String(r.q)+(r.u?" "+(r.q===1?r.u.replace(/s$/,""):r.u):"");

  /* ---------- what is being typed ---------- */
  const KEY="tbn-counts", key=id=>Dev.mode()+S.me.id+"|"+id, store=()=>{ try{ return JSON.parse(Dev.getItem(KEY)||"{}")||{}; }catch(e){ return {}; } };
  const draft=id=>Object.assign({a:{},x:[],note:""},store()[key(id)]);
  function keep(id,d){ const s=store(), old=Date.now()-14*864e5; Object.keys(s).forEach(k=>{ if(!(s[k].at>old)) delete s[k]; }); if(d) s[key(id)]=Object.assign(d,{at:Date.now()}); else delete s[key(id)]; try{ Dev.setItem(KEY,JSON.stringify(s)); }catch(e){} }
  const begun=id=>{ const d=draft(id); return Object.values(d.a).some(v=>String(v).trim())||d.x.length>0||!!d.note; };
  /* a blank is not counted, undefined is something that isn't a number */
  const read=v=>{ if(!String(v==null?"":v).trim()) return null; const n=num(v); return n===null||n<0||n>99999?undefined:n; };
  const box=(label,v,fn)=>el("input",{type:"text",inputmode:"decimal",autocomplete:"off",class:"cntq","aria-label":label,value:v==null?"":String(v),oninput:e=>fn(e.target.value)});

  /* ---------- the lists ---------- */
  function start(){
    const L=lists(), C=sent();
    const row=l=>{ const c=last(l.id), n=(l.items||[]).length, part=mine()&&begun(l.id);
      return el("div",{class:"row cntl"},el("button",{class:"grow cntgo",type:"button",disabled:!mine(),onclick:()=>open(l.id)},el("span",{class:"label",text:l.name}),el("span",{class:"small muted",text:[n?n+(n===1?" thing":" things")+" to count":"Nothing on it yet",c?"last sent "+day(c.at)+" by "+first(c.by):"not sent yet"].join(" · ")})),
        el("div",{class:"tags"},l.ask&&el("span",{class:"tag warn",text:(l.ask.by===(S.me||{}).name?"You asked":first(l.ask.by)+" asked")+" for this"}),part&&el("span",{class:"tag plain",text:"Part done"})),
        mine()&&el("div",{class:"acts"},el("button",{class:"btn",type:"button","aria-label":(part?"Carry on: ":"Count: ")+l.name,text:part?"Carry on":"Count",onclick:()=>open(l.id)}),
          lvl()>=2&&el("button",{class:"btn ghost",type:"button","aria-label":(l.ask?"Stop asking: ":"Ask for it: ")+l.name,text:l.ask?"Stop asking":"Ask for it",onclick:async()=>{ if(await save([{op:"countAsk",id:l.id,on:!l.ask}])) toast(l.ask?"No longer asked for":"Asked. It shows on the manager’s page."); }}),
          el("button",{class:"btn quiet",type:"button","aria-label":"Edit list: "+l.name,text:"Edit list",onclick:()=>to("edit:"+l.id)}))); };
    const past=c=>{ const n=c.items.filter(r=>r.q!=null).length; return el("button",{class:"row",type:"button",onclick:()=>see(c.id)},el("span",{class:"grow"},el("span",{class:"label",text:c.name}),el("div",{class:"small muted",text:day(c.at)+" at "+time(c.at)+" by "+first(c.by)+" · "+n+" counted"+(c.edited?" · corrected":"")})),el("span",{class:"chev","aria-hidden":"true",text:"›"})); };
    return [el("h2",{text:"End of week stock count"}),el("p",{class:"muted",text:"Pick a count, type what’s left and send it. You don’t have to do every one every week."}),
      el("div",{class:"sheet"},L.length?L.map(row):emptyRow("No counts yet.")),mine()&&el("div",{class:"bar"},btnTo("Make a new count",()=>to("edit:new"))),
      el("h3",{class:"ideah",text:"Counts sent"}),el("div",{class:"sheet"},C.length?C.slice(0,10).map(past):emptyRow("None sent yet.")),C.length>10&&el("details",{class:"donebox","data-k":"cntOld"},el("summary",{text:"Older ("+(C.length-10)+")"}),el("div",{class:"sheet"},C.slice(10).map(past)))];
  }

  /* ---------- counting ---------- */
  function count(l){
    const d=draft(l.id), was=last(l.id), before=id=>{ const r=was&&was.items.find(x=>x.id===id); return r&&r.q!=null?r:null; }, items=l.items||[], put=()=>{ keep(l.id,d); say(); };
    const tally=el("span",{class:"tag plain","aria-live":"polite"}), done=()=>items.filter(i=>String(d.a[i.id]||"").trim()).length, say=()=>{ tally.textContent=done()+" of "+items.length+" counted"; };
    const extra=el("div",{class:"sheet cntx"}), addT=el("input",{type:"text",maxlength:"80",autocomplete:"off"}), addQ=el("input",{type:"text",inputmode:"decimal",autocomplete:"off"});
    const drawX=()=>{ extra.hidden=!d.x.length; extra.replaceChildren(...d.x.map((x,n)=>el("div",{class:"row"},el("div",{class:"grow label",text:x.t}),el("span",{class:"num",text:x.q==null?"Not counted":String(x.q)}),el("button",{class:"btn quiet",type:"button","aria-label":"Take off "+x.t,text:"Take off",onclick:()=>{ d.x.splice(n,1); put(); drawX(); }})))); };
    const add=()=>{ const t=addT.value.trim(), q=read(addQ.value); if(!t){ if(String(addQ.value).trim()){ toast("Type what it is."); addT.focus(); return false; } return true; } if(q===undefined){ toast("Type a number for "+t+"."); addQ.focus(); return false; }
      const low=s=>s.toLowerCase().replace(/\s+/g," "); if(items.some(i=>low(i.t)===low(t))||d.x.some(i=>low(i.t)===low(t))){ toast(t+" is already on the list."); addT.focus(); return false; } d.x.push({t:t,q:q}); addT.value=addQ.value=""; put(); drawX(); return true; };
    async function send(){
      if(!add()) return; const out={}; let n=0; for(const i of items){ const q=read(d.a[i.id]); if(q===undefined){ toast("Type a number for "+i.t+"."); const b=[...document.querySelectorAll("#main .cntq")].find(x=>x.getAttribute("aria-label")===i.t); if(b) b.focus(); return; } if(q!==null){ out[i.id]=q; n++; } }
      n+=d.x.filter(x=>x.q!=null).length; if(!n){ toast("Count at least one thing first."); return; }
      const left=items.length+d.x.length-n, fire=async()=>{ if(await save([{op:"countSend",id:l.id,items:out,extra:d.x,note:d.note.trim()}])){ keep(l.id,null); toast("Sent to "+(lvl()>=2?"HQ":bosses())); home(); } };
      if(left) openDlg(left===1?"1 thing isn’t counted":left+" things aren’t counted",el("p",{text:"They’ll show as “Not counted”. If there’s none left, go back and type 0."}),[el("button",{class:"btn",type:"button",text:"Send anyway",onclick:async()=>{ closeDlg(); await fire(); }}),el("button",{class:"btn quiet",type:"button",text:"Go back",onclick:closeDlg})]); else await fire();
    }
    say(); drawX(); const note=el("textarea",{maxlength:"500",rows:"2",value:d.note,oninput:e=>{ d.note=e.target.value; put(); }});
    return [crumb(l.name,longDate(today()),home),l.ask&&el("p",{class:"banner",text:first(l.ask.by)+" asked for this on "+day(l.ask.at)+"."}),el("div",{class:"howrow"},el("span",{class:"muted",text:"How many are left? Half a bag is 0.5."}),items.length>0&&tally),
      el("div",{class:"sheet"},items.length?items.map(i=>{ const w=before(i.id); return el("label",{class:"row"},el("span",{class:"grow"},el("span",{class:"label",text:i.t}),el("div",{class:"small muted",text:[i.u,w&&"last time "+w.q].filter(Boolean).join(" · ")})),box(i.t,d.a[i.id],v=>{ d.a[i.id]=v; put(); })); }):emptyRow("Nothing on this list yet. Add what’s there below, and HQ remembers it for next time.")),
      el("section",{class:"card cntadd"},el("h3",{text:"Anything else?"}),el("p",{class:"small muted",text:"It goes on this list for next time too."}),el("div",{class:"cnt2"},field("What is it?",addT),field("How many?",addQ),btnTo("Add it",()=>{ if(add()) addT.focus(); })),extra),
      field("Note (optional)",note),el("div",{class:"bar"},btnTo("Send count",send,true))];
  }

  /* ---------- one that was sent ---------- */
  const words=c=>c.name+", "+day(c.at)+"\n"+c.items.filter(r=>r.q!=null).map(r=>r.t+": "+amount(r)).join("\n")+(c.items.some(r=>r.q==null)?"\nNot counted: "+c.items.filter(r=>r.q==null).map(r=>r.t).join(", "):"")+(c.note?"\nNote: "+c.note:"");
  function one(c){
    const w=last(c.list,c.at), was=r=>{ const x=w&&w.items.find(i=>i.id===r.id); return x&&x.q!=null?"Last time "+x.q:""; };
    return [crumb(c.name,longDate(dayKey(new Date(c.at)))+" at "+time(c.at)+", by "+c.by,home),c.note&&el("p",{class:"banner"},el("b",{text:"Note: "}),c.note),
      el("div",{class:"sheet"},c.items.map(r=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{class:"label",text:r.t}),was(r)&&el("div",{class:"small muted",text:was(r)})),r.q==null?el("span",{class:"tag plain",text:"Not counted"}):el("span",{class:"num",text:amount(r)})))),
      c.edited&&el("p",{class:"small muted",text:"Corrected by "+c.editBy+", "+day(c.edited)+" at "+time(c.edited)+"."}),
      el("div",{class:"bar"},btnTo("Copy as a message",()=>copyText(words(c),"Copied")),mine()&&c.at>Date.now()-FIX&&btnTo("Correct it",()=>to("fix:"+c.id)),mine()&&lvl()>=2&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove this count?",c.name+", "+day(c.at)+".","Remove",async()=>{ if(await save([{op:"countDel",id:c.id}])) home(); })}))];
  }
  function fix(c){
    const a={}, note=el("textarea",{maxlength:"500",rows:"2",value:c.note||""});
    const go1=async()=>{ const out={}; for(const r of c.items) if(r.id in a){ const q=read(a[r.id]); if(q===undefined){ toast("Type a number for "+r.t+"."); return; } out[r.id]=q; } if(await save([{op:"countFix",id:c.id,v:c.v||0,items:out,note:note.value.trim()}])){ toast("Saved"); see(c.id); } };
    return [crumb("Correct it",c.name+", "+day(c.at),()=>see(c.id)),el("div",{class:"sheet"},c.items.map(r=>el("label",{class:"row"},el("span",{class:"grow"},el("span",{class:"label",text:r.t}),r.u&&el("div",{class:"small muted",text:r.u})),box(r.t,r.q,v=>{ a[r.id]=v; })))),field("Note (optional)",note),el("div",{class:"bar"},btnTo("Save changes",go1,true),btnTo("Cancel",()=>see(c.id)))];
  }

  /* ---------- changing a list ---------- */
  function edit(l){
    const name=el("input",{type:"text",maxlength:"60",value:l?l.name:""}), box1=el("div",{class:"cntedit"});
    const line=(i,focus)=>{ const t=el("input",{type:"text",maxlength:"80","aria-label":"Item",placeholder:"Item",value:i.t}), u=el("input",{type:"text",maxlength:"40","aria-label":"Counted in",placeholder:"bags, packs…",value:i.u||""}), r=el("div",{class:"cnt3"},t,u,el("button",{class:"btn quiet",type:"button","aria-label":"Take off this line",text:"✕",onclick:()=>r.remove()})); r.read=()=>({id:i.id||"",t:t.value.trim(),u:u.value.trim()}); box1.append(r); if(focus) t.focus(); };
    (l?l.items||[]:[]).forEach(i=>line(i)); if(!l) line({t:""});
    const go1=async()=>{ const L=[...box1.children].map(r=>r.read()).filter(i=>i.t); if(!name.value.trim()){ toast("Give the count a name."); name.focus(); return; } if(await save([{op:"countList",id:l?l.id:undefined,v:l?l.v||0:undefined,data:{name:name.value.trim(),items:L}}])){ toast("List saved"); home(); } };
    return [crumb(l?"Edit list":"Make a new count",l?l.name:"",home),field("What’s it called?",name),el("h3",{class:"ideah",text:"What to count"}),el("p",{class:"small muted",text:"The second box is what it’s counted in, such as bags, tubs or cakes."}),box1,el("div",{class:"bar"},btnTo("Add a line",()=>line({t:""},true))),
      el("div",{class:"bar"},btnTo("Save list",go1,true),btnTo("Cancel",home),l&&el("button",{class:"btn quiet",type:"button",text:"Remove this list",onclick:()=>confirmDlg("Remove this list?","Counts already sent stay in HQ.","Remove",async()=>{ if(await save([{op:"countDel",id:l.id}])){ keep(l.id,null); home(); } })}))];
  }
  let editing=null; /* a list or a correction on screen isn't redrawn underneath whoever is typing */
  function view(){
    const [what,id]=String(S.cat||"").split(":"), d=id&&id!=="new"?all().find(x=>x.id===id):null, on=S.me&&S.me.id+S.cat;
    if(mine()&&(what==="edit"||what==="fix")&&editing&&editing.on===on) return editing.out; editing=null;
    let out=null; if(what==="see"&&d&&d.kind==="count") out=one(d); else if(mine()){ if(what==="do"&&d&&d.kind==="list") out=count(d); else if(what==="fix"&&d&&d.at>Date.now()-FIX){ out=fix(d); editing={on,out}; } else if(what==="edit"&&(d||id==="new")){ out=edit(d); editing={on,out}; } }
    return (out||start()).filter(Boolean);
  }
  return {view,open,see,asked,sent};
})();
