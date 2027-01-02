"use strict";
/* ---- End of week stock counts ----
   Pick a count, type what is left, send it. Directors see it in HQ instead of in a message, next to what was there last time.
   From the second count on, the latest one also says what was used and how much to get (countUse in shared.js). The end of year count is in yearend.js.
   Numbers being typed stay on this device until they are sent, so a lock or a wrong tap never loses a half-done count.
   S.cat says which part of the page is showing: "" the lists, "do:" counting, "see:" one that was sent, "fix:" correcting it, "edit:" changing a list. Pressing the menu always comes back to the lists. */
const Counts=(()=>{
  const PAGE="weekcount", FIX=7*864e5, all=()=>Object.keys(S.counts||{}).map(id=>Object.assign({id:id},S.counts[id])), first=n=>String(n||"").split(" ")[0], looks=()=>!!(S.me&&S.me.look), mine=()=>sees("counts",2)&&!looks();
  const rank=l=>l.id==="cl-sat"?0:l.id==="cl-deli"?2:/^cl-/.test(l.id)?1:3; /* the ready-made lists first */
  const lists=()=>all().filter(d=>d.kind==="list").sort((a,b)=>rank(a)-rank(b)||a.at-b.at), sent=()=>all().filter(d=>d.kind==="count").sort((a,b)=>b.at-a.at), of=list=>sent().filter(c=>c.list===list).reverse(), last=(list,before)=>sent().find(c=>c.list===list&&(!before||c.at<before));
  const asked=()=>lvl()<2&&sees("counts")?lists().filter(l=>l.ask):[];
  const to=c=>go("stock",PAGE,c), home=()=>to(""), open=id=>to("do:"+id), see=id=>to("see:"+id);
  const day=at=>shortDate(dayKey(new Date(at))), amount=r=>r.q==null?"Not counted":countSaid(r.q,r.u);

  /* ---------- what is being typed ---------- */
  const KEY="tbn-counts", key=id=>Dev.mode()+S.me.id+"|"+id, store=()=>{ try{ return JSON.parse(Dev.getItem(KEY)||"{}")||{}; }catch(e){ return {}; } };
  const draft=id=>Object.assign({a:{},g:null,x:[],note:""},store()[key(id)]);
  function keep(id,d){ const s=store(), old=Date.now()-14*864e5; Object.keys(s).forEach(k=>{ if(!(s[k].at>old)) delete s[k]; }); if(d) s[key(id)]=Object.assign(d,{at:Date.now()}); else delete s[key(id)]; try{ Dev.setItem(KEY,JSON.stringify(s)); }catch(e){} }
  const begun=id=>{ const d=draft(id); return Object.values(d.c||{}).some(L=>L.some(c=>String(c.q||"").trim()))|| Object.values(d.a).some(v=>String(v).trim())||d.x.length>0||!!d.note; };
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
          el("button",{class:"btn ghost",type:"button","aria-label":"Edit list: "+l.name,text:"Edit list",onclick:()=>to("edit:"+l.id)}))); };
    const past=c=>{ const n=c.items.filter(r=>r.q!=null).length; return el("button",{class:"row",type:"button",onclick:()=>see(c.id)},el("span",{class:"grow"},el("span",{class:"label",text:c.name}),el("div",{class:"small muted",text:day(c.at)+" at "+time(c.at)+" by "+first(c.by)+" · "+n+" counted"+(c.edited?" · corrected":"")})),el("span",{class:"chev","aria-hidden":"true",text:"›"})); };
    return [el("h2",{text:"End of week stock count"}),typeof YearEnd!=="undefined"&&YearEnd.card(),el("p",{class:"muted",text:"Pick a count, type what’s left and send it. You don’t have to do every one every week."}),
      el("div",{class:"sheet"},L.length?L.map(row):emptyRow("No counts yet.")),mine()&&el("div",{class:"bar"},btnTo("Make a new count",()=>to("edit:new"))),
      el("h3",{class:"ideah",text:"Counts sent"}),el("div",{class:"sheet"},C.length?C.slice(0,10).map(past):emptyRow("None sent yet.")),C.length>10&&el("details",{class:"donebox","data-k":"cntOld"},el("summary",{text:"Older ("+(C.length-10)+")"}),el("div",{class:"sheet"},C.slice(10).map(past)))];
  }

  /* ---------- counting ---------- */
  /* What it's counted in, big enough to read, then what was there last time */
  const units=(i,w)=>el("div",{class:"small"},i.u&&el("b",{class:"cntu",text:countUnit(i.u)}),w&&el("span",{class:"muted",text:(i.u?" · ":"")+"last time "+w.q})), low1=t=>t.charAt(0).toLowerCase()+t.slice(1);
  /* Slices to a box, read off the bakery's own website on 31 Dec 2026. Cakes picked before come from the counts already sent. */
  const WEEKCAKES=[["Apricot and pistachio frangipane",16],["Basque cheesecake",16],["Blueberry bakewell",14],["Blueberry muffins",12],["Honey nut crunch",14]];
  const weekCakes=()=>{ const m=new Map(WEEKCAKES); sent().slice().reverse().forEach(c=>c.items.forEach(r=>(r.c||[]).forEach(k=>m.set(k.n,k.s)))); return [...m].sort((a,b)=>a[0].localeCompare(b[0])); };
  function count(l){
    const d=draft(l.id), was=last(l.id), before=id=>{ const r=was&&was.items.find(x=>x.id===id); return r&&r.q!=null?r:null; }, items=l.items||[], put=()=>{ keep(l.id,d); say(); };
    const tally=el("span",{class:"tag plain","aria-live":"polite"}), parts=[...COUNT_PARTS,""].map(p=>({p,L:items.filter(i=>countPart(i)===p),tag:el("span",{class:"tag plain"})})).filter(x=>x.L.length), split=parts.length>1, has=i=>countWeekCake(i)?wk(i).some(c=>String(c.q==null?"":c.q).trim()):!!String(d.a[i.id]||"").trim();
    const done=L=>L.filter(has).length, say=()=>{ tally.textContent=done(items)+" of "+items.length+" counted"; parts.forEach(x=>{ x.tag.textContent=done(x.L)+" of "+x.L.length+" counted"; }); };
    const wk=i=>{ d.c=d.c||{}; return d.c[i.id]&&d.c[i.id].length?d.c[i.id]:(d.c[i.id]=[{n:"",s:"",q:""}]); };
    const extra=el("div",{class:"sheet cntx"}), addP=el("select",null,[...COUNT_PARTS,""].map(p=>el("option",{value:p,text:p||"Neither"}))), addT=el("input",{type:"text",maxlength:"80",autocomplete:"off"}), addQ=el("input",{type:"text",inputmode:"decimal",autocomplete:"off"});
    const drawX=()=>{ extra.hidden=!d.x.length; extra.replaceChildren(...d.x.map((x,n)=>el("div",{class:"row"},el("div",{class:"grow label",text:x.t}),el("span",{class:"num",text:x.q==null?"Not counted":countSaid(x.q,x.s==="Cakes"?"boxes":x.s==="Coffee"?"bags":"")}),el("button",{class:"btn quiet",type:"button","aria-label":"Take off "+x.t,text:"Take off",onclick:()=>{ d.x.splice(n,1); put(); drawX(); }})))); };
    const add=()=>{ const t=addT.value.trim(), q=read(addQ.value); if(!t){ if(String(addQ.value).trim()){ toast("Type what it is."); addT.focus(); return false; } return true; } if(q===undefined){ toast("Type a number for "+t+"."); addQ.focus(); return false; }
      const low=s=>s.toLowerCase().replace(/\s+/g," "); if(items.some(i=>low(i.t)===low(t))||d.x.some(i=>low(i.t)===low(t))){ toast(t+" is already on the list."); addT.focus(); return false; } d.x.push({t:t,q:q!==null&&split&&addP.value==="Cakes"?Math.ceil(q):q,s:split?addP.value:""}); addT.value=addQ.value=""; put(); drawX(); return true; };
    /* The cake of the week changes, so say which one it is. Two can be in the freezer at once: last week's and this week's. */
    function cakeRow(i,w){
      const box1=el("div",{class:"cakewk"}), L=wk(i), known=weekCakes(), OTHER="\u0001";
      const one=(c,n)=>{ const mine=known.find(k=>k[0]===c.n), other=c.o||(c.n&&!mine), nm=el("input",{type:"text",maxlength:"80",autocomplete:"off","aria-label":"Name of the cake",placeholder:"Name of the cake",value:c.n||"",oninput:e=>{ c.n=e.target.value.trim(); put(); }}), sl=el("input",{type:"text",inputmode:"numeric",class:"cntq","aria-label":"Slices in a box",value:c.s||"",oninput:e=>{ c.s=e.target.value.trim(); put(); }});
        const pick=el("select",{"aria-label":"Which cake is it?",onchange:()=>{ const v=pick.value; c.o=v===OTHER; const k=known.find(x=>x[0]===v); c.n=k?k[0]:""; c.s=k?String(k[1]):""; put(); draw(); }},el("option",{value:"",text:"Which cake is it?"}),known.map(k=>el("option",{value:k[0],text:k[0]+", "+k[1]+" slices",selected:!other&&k[0]===c.n})),el("option",{value:OTHER,text:"Another cake",selected:!!other}));
        return el("div",{class:"cakeone"},pick,other&&el("div",{class:"two"},nm,el("label",{class:"mini"},el("span",{text:"Slices in a box"}),sl)),el("label",{class:"mini"},el("span",{text:"Boxes left"}),box(i.t+(n?" "+(n+1):""),c.q,v=>{ c.q=v; put(); })),n>0&&el("button",{class:"btn quiet",type:"button",text:"Take off",onclick:()=>{ L.splice(n,1); put(); draw(); }})); };
      const draw=()=>box1.replaceChildren(...L.map(one),...(L.length<4?[el("button",{class:"btn quiet",type:"button",text:"Add another cake",onclick:()=>{ L.push({n:"",s:"",q:""}); put(); draw(); }})]:[])); draw();
      return el("div",{class:"row cakerow"},el("div",{class:"grow"},el("div",{class:"label",text:i.t}),units(i,w)),was&&el("label",{class:"mini"},el("span",{text:"Came in"}),box("Came in: "+i.t,cameOf(i),v=>{ d.g=Object.assign({},d.g,{[i.id]:v}); put(); })),box1);
    }
    async function send(){
      if(!add()) return; const out={}, came={}, cakes={}; let n=0; for(const i of items){ const g=read(cameOf(i)); if(g===undefined){ toast("Type a number for how many "+i.t+" came in."); return; } if(g) came[i.id]=g;
        if(countWeekCake(i)){ const L=[]; for(const c of wk(i)){ const q=read(c.q); if(q===undefined){ toast("Type a number for "+i.t+"."); return; } if(q===null) continue; if(!c.n||!(num(c.s)>=1)){ toast(c.n?"Say how many slices are in a box of "+c.n+".":"Pick which cake the "+low1(i.t)+" is."); const b=document.querySelector("#main .cakewk select"); if(b) b.focus(); return; } L.push({n:c.n,s:num(c.s),q:q}); } if(L.length){ cakes[i.id]=L; out[i.id]=L.reduce((t,c)=>t+Math.ceil(c.q),0); n++; } continue; }
        const q=read(d.a[i.id]); if(q===undefined){ toast("Type a number for "+i.t+"."); const b=[...document.querySelectorAll("#main .cntq")].find(x=>x.getAttribute("aria-label")===i.t); if(b) b.focus(); return; } if(q!==null){ out[i.id]=countWhole(i)?Math.ceil(q):q; n++; } }
      n+=d.x.filter(x=>x.q!=null).length; if(!n){ toast("Count at least one thing first."); return; }
      const left=items.length+d.x.length-n, fire=async()=>{ if(await save([{op:"countSend",id:l.id,items:out,cakes:cakes,came:was?came:undefined,extra:d.x,note:d.note.trim()}])){ keep(l.id,null); toast("Sent to "+(lvl()>=2?"HQ":bosses())); home(); } }, next=was&&!Object.keys(came).length?async()=>openDlg("Did nothing come in?",el("p",{text:"No deliveries or shopping are down since "+day(was.at)+". HQ needs them to work out what was used."}),[el("button",{class:"btn",type:"button",text:"That’s right, nothing came in",onclick:async()=>{ closeDlg(); await fire(); }}),el("button",{class:"btn quiet",type:"button",text:"Go back",onclick:closeDlg})]):fire;
      if(left) openDlg(left===1?"1 thing isn’t counted":left+" things aren’t counted",el("p",{text:"They’ll show as “Not counted”. If there’s none left, go back and type 0."}),[el("button",{class:"btn",type:"button",text:"Send anyway",onclick:async()=>{ closeDlg(); await next(); }}),el("button",{class:"btn quiet",type:"button",text:"Go back",onclick:closeDlg})]); else await next();
    }
    /* what came in since last time starts as what was ordered or bought after that count */
    const had=was&&was.buy&&was.buy.q||{}, cameOf=i=>d.g&&own(d.g,i.id)?d.g[i.id]:had[i.id]!=null?String(had[i.id]):"";
    const how=(parts.some(x=>x.p==="Cakes")?"Count cakes by the box. A part box counts as 1. ":"")+(parts.length===1&&parts[0].p==="Cakes"?"":"Half a bag or pack is 0.5.");
    /* A paper copy to walk round with. What's already typed is on it, and there's room to write in anything that isn't on the list. */
    function paper(){
      const tr=c=>el("tr",null,c.map((v,n)=>el("td",{class:n>1?"bx":"",text:v==null?"":String(v)}))), table=(H,R)=>el("table",{class:"ysheet csheet"},el("thead",null,el("tr",null,H.map(t=>el("th",{text:t})))),el("tbody",null,R.map(tr)));
      const full=(t,u,a,g,q)=>was?[t,u,a,g,q]:[t,u,q], H=full("Item","Counted in","Last time","Came in","Left");
      /* HQ holds one "last time" and one "came in" for the cake of the week, whichever cakes they were, so they get a line of their own */
      const lines=i=>{ const w=before(i.id), a=w?w.q:"", g=cameOf(i), u=countUnit(i.u); if(!countWeekCake(i)) return [full(i.t,u,a,g,d.a[i.id])]; const L=wk(i).filter(c=>c.n||c.q); while(L.length<2) L.push({}); /* room for last week's and this week's */
        return (was?[full(i.t+", all of them",u,a,g,"–")]:[]).concat(L.map(c=>full(i.t+": "+(c.n||"________________")+(c.s?"":", ____ slices in a box"),u,"–","–",c.q))); };
      openDlg(l.name,[el("p",{class:"small",text:"Counted by: ______________________   Date: ______________"}),el("p",{class:"small",text:"Write how many are left. Write 0 if there’s none. "+how}),was&&el("p",{class:"small",text:"“Last time” was "+day(was.at)+". “Came in” is what’s been delivered or bought since then. If a number is already there, it’s what was ordered or typed in before, so change it if that’s not what came."}),...parts.map(x=>[split&&el("h3",{text:x.p||"Other things"}),table(H,x.L.flatMap(lines))]).flat(),
        el("h3",{text:"Anything else?"}),table(["Item","Counted in","Left"],d.x.map(x=>[x.t,x.s==="Cakes"?"boxes":x.s==="Coffee"?"bags":"",x.q]).concat(Array.from({length:items.length?4:12},()=>["","",""]))),el("p",{class:"small",text:"Then type the numbers into HQ, so it can work out what to order."})],[btnTo("Print",()=>Paper.print(),true),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true);
    }
    say(); drawX(); const note=el("textarea",{maxlength:"500",rows:"2",value:d.note,oninput:e=>{ d.note=e.target.value; put(); }});
    return [crumb(l.name,longDate(today()),home),l.ask&&el("p",{class:"banner",text:first(l.ask.by)+" asked for this on "+day(l.ask.at)+"."}),el("div",{class:"howrow"},el("span",{class:"muted",text:"How many are left? "+how+(was?" “Came in” is what’s been delivered or bought since "+day(was.at)+".":"")}),items.length>0&&!split&&tally,el("button",{class:"btn ghost",type:"button",text:"Print a sheet to fill in",onclick:paper}),el("button",{class:"btn ghost",type:"button",text:"Edit list",onclick:()=>to("edit:"+l.id)})),
      ...(items.length?parts:[{p:"",L:[]}]).map(x=>el("section",{class:"cntpart","data-p":split?x.p||"Other":""},split&&el("div",{class:"cnth"},el("h3",{text:x.p||"Anything else"}),x.tag),el("div",{class:"sheet"},x.L.length?x.L.map(i=>{ if(countWeekCake(i)) return cakeRow(i,before(i.id)); const w=before(i.id); if(was) return el("div",{class:"row sun cnt2in"},el("div",{class:"grow"},el("div",{class:"label",text:i.t}),units(i,w)),el("label",{class:"mini"},el("span",{text:"Came in"}),box("Came in: "+i.t,cameOf(i),v=>{ d.g=Object.assign({},d.g,{[i.id]:v}); put(); })),el("label",{class:"mini"},el("span",{text:"Left"}),box(i.t,d.a[i.id],v=>{ d.a[i.id]=v; put(); }))); return el("label",{class:"row"},el("span",{class:"grow"},el("span",{class:"label",text:i.t}),units(i,w)),box(i.t,d.a[i.id],v=>{ d.a[i.id]=v; put(); })); }):emptyRow("Nothing on this list yet. Add what’s there below, and HQ remembers it for next time.")))),
      el("section",{class:"card cntadd"},el("h3",{text:"Anything else?"}),el("p",{class:"small muted",text:"It goes on this list for next time too."}),el("div",{class:"cnt2"},field("What is it?",addT),field("How many?",addQ),split&&field("Where does it go?",addP),btnTo("Add it",()=>{ if(add()) addT.focus(); })),extra),
      field("Note (optional)",note),el("div",{class:"bar"},btnTo("Send count",send,true))];
  }

  /* ---------- what was used, and how much to get ---------- */
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k), n1=v=>(Math.round(v*10)/10).toLocaleString("en-GB"), WEEKS=[1,2,3,4,6,8,10,12];
  const often=per=>per*7>=1?"about "+n1(per*7)+" a week":per*30.4>=1?"about "+n1(per*30.4)+" a month":"less than 1 a month";
  const until=(per,have,at)=>{ if(!(per>0)) return ""; const n=Math.floor(have/per); return n>365?"more than a year":n<1?"already due":"until about "+shortDate(addDays(dayKey(new Date(at)),n)); };
  /* Before there are two counts to compare, a director's coffee, bread and cakes can still come from last week's sales */
  function rate(c,r){ const u=countUse(of(c.list).filter(x=>x.at<=c.at),r.id); if(u.per!=null) return Object.assign(u,{from:"counts"}); const t=lvl()>=2&&typeof Week!=="undefined"?Week.per(r.t):null; return t==null?u:Object.assign(u,{per:t/7,from:"till"}); }
  const bought={}; /* amounts being changed, kept while this page is open */
  function get(c){
    const l=(S.counts||{})[c.list]; if(!l||l.kind!=="list"||last(c.list).id!==c.id) return null;
    const weeks=l.weeks||1, k=c.id+"|"+weeks, d=bought[k]=bought[k]||Object.assign({},c.buy?Object.fromEntries(c.items.map(r=>[r.id,String(c.buy.q[r.id]||0)])):null), R=c.items.map(r=>({r,u:rate(c,r)})), known=R.filter(x=>x.u.per!=null&&x.r.q!=null);
    const sug=x=>x.u.per==null||x.r.q==null?null:countBuyFor(x.u.per,x.r.q,weeks), val=x=>{ const t=d[x.r.id]; return t==null||t===""?sug(x):read(t); };
    const pick=el("select",{"aria-label":"How long should it last?",disabled:!mine(),onchange:async()=>{ await save([{op:"countWeeks",id:c.list,weeks:+pick.value}]); }},WEEKS.concat(WEEKS.includes(weeks)?[]:[weeks]).map(w=>el("option",{value:String(w),text:w===1?"1 week":w+" weeks",selected:w===weeks})));
    const row=x=>{ const tell=el("div",{class:"small muted"}), i=box("Get: "+x.r.t,d[x.r.id]!=null?d[x.r.id]:"",v=>{ if(v==="") delete d[x.r.id]; else d[x.r.id]=v; say(); }), s=sug(x); if(s!=null) i.placeholder=String(s); i.disabled=!mine();
      const say=()=>{ const v=val(x); tell.textContent=x.r.q==null?"Not counted":x.r.q+" left"+(x.u.per>0?", lasts "+until(x.u.per,x.r.q+(v||0),c.at)+(v>0?" with "+v+" more":""):""); }; say();
      return el("div",{class:"row sun"},el("div",{class:"grow"},el("div",{class:"label"},x.r.t+" ",x.u.odd&&el("span",{class:"tag warn",text:"Check what came in"})),el("div",{class:"small",text:x.u.per==null?"Usual amount not known yet":(x.u.per>0?"Uses "+often(x.u.per):"None used lately")+(x.u.from==="till"?", going by last week’s sales":x.u.last&&x.u.per>0?" · "+n1(x.u.last.used)+" used in the last "+Math.round(x.u.last.days)+" days":"")}),tell),el("label",{class:"mini"},el("span",{text:"Get"}),i)); };
    const lines=()=>{ const L=[]; for(const x of R){ const v=val(x); if(v===undefined){ toast("Type a number for "+x.r.t+"."); return null; } if(v>0) L.push({x,v}); } return L; };
    return el("section",{class:"card pad1 usec cntget"},el("div",{class:"cardh"},el("h3",{text:"What to get"}),c.buy&&el("span",{class:"tag ok",text:"Saved by "+first(c.buy.by)})),el("div",{class:"in"},
      field("How long should it last?",pick),!known.length?el("p",{class:"banner",text:of(c.list).length<2?"HQ needs one more count before it can say what’s used. Type what you get this time and save it, so the next count can work it out.":"HQ can’t work out what’s used yet. It needs two counts where “Came in” was filled in."}):known.length<R.length&&el("p",{class:"small muted",text:"HQ knows the usual amount for "+known.length+" of "+R.length+". The rest fill in as more counts are done."}),
      el("div",{class:"uses"},R.map(row)),el("p",{class:"small muted",text:"The usual amount is the average of the last four counts. Change any number before you save. Nothing is sent to a supplier."}),
      el("div",{class:"bar"},btnTo("Copy the list",()=>{ const L=lines(); if(L) L.length?copyText("To get, "+longDate(today())+"\n"+L.map(o=>o.x.r.t+": "+countSaid(o.v,o.x.r.u)).join("\n"),"Copied"):toast("Nothing to get."); },!mine()),
        mine()&&btnTo(c.buy?"Save the changes":"Save as ordered or bought",async()=>{ const L=lines(); if(!L) return; if(await save([{op:"countBuy",id:c.id,v:c.v||0,buy:Object.fromEntries(L.map(o=>[o.x.r.id,o.v]))}])){ delete bought[k]; toast("Saved. It fills in “Came in” on the next count."); } },true))));
  }

  /* ---------- one that was sent ---------- */
  const words=c=>c.name+", "+day(c.at)+"\n"+c.items.filter(r=>r.q!=null).map(r=>r.t+": "+amount(r)).join("\n")+(c.items.some(r=>r.q==null)?"\nNot counted: "+c.items.filter(r=>r.q==null).map(r=>r.t).join(", "):"")+(c.note?"\nNote: "+c.note:"");
  function one(c){
    const w=last(c.list,c.at), was=r=>{ const x=w&&w.items.find(i=>i.id===r.id); return [r.c&&r.c.map(c=>c.n+(r.c.length>1?" "+c.q:"")).join(", "),x&&x.q!=null&&"Last time "+x.q,r.g>0&&r.g+" came in"].filter(Boolean).join(" · "); };
    return [crumb(c.name,longDate(dayKey(new Date(c.at)))+" at "+time(c.at)+", by "+c.by,home),c.note&&el("p",{class:"banner"},el("b",{text:"Note: "}),c.note),
      el("div",{class:"sheet"},c.items.map(r=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{class:"label",text:r.t}),was(r)&&el("div",{class:"small muted",text:was(r)})),r.q==null?el("span",{class:"tag plain",text:"Not counted"}):el("span",{class:"num",text:amount(r)})))),
      get(c),c.edited&&el("p",{class:"small muted",text:"Corrected by "+c.editBy+", "+day(c.edited)+" at "+time(c.edited)+"."}),
      el("div",{class:"bar"},btnTo("Copy as a message",()=>copyText(words(c),"Copied")),mine()&&c.at>Date.now()-FIX&&btnTo("Correct it",()=>to("fix:"+c.id)),mine()&&lvl()>=2&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove this count?",c.name+", "+day(c.at)+".","Remove",async()=>{ if(await save([{op:"countDel",id:c.id}])) home(); })}))];
  }
  function fix(c){
    const a={}, g={}, prev=last(c.list,c.at), note=el("textarea",{maxlength:"500",rows:"2",value:c.note||""});
    const go1=async()=>{ const out={}; for(const r of c.items) if(r.id in a){ const q=read(a[r.id]); if(q===undefined){ toast("Type a number for "+r.t+"."); return; } out[r.id]=q; } const came={}; for(const r of c.items) if(r.id in g){ const q=read(g[r.id]); if(q===undefined){ toast("Type a number for how many "+r.t+" came in."); return; } came[r.id]=q; } if(await save([{op:"countFix",id:c.id,v:c.v||0,items:out,came:Object.keys(came).length?came:undefined,note:note.value.trim()}])){ toast("Saved"); see(c.id); } };
    return [crumb("Correct it",c.name+", "+day(c.at),()=>see(c.id)),el("div",{class:"sheet"},c.items.map(r=>prev?el("div",{class:"row sun cnt2in"},el("div",{class:"grow"},el("div",{class:"label",text:r.t}),r.u&&el("div",{class:"small muted",text:countUnit(r.u)})),el("label",{class:"mini"},el("span",{text:"Came in"}),box("Came in: "+r.t,r.g,v=>{ g[r.id]=v; })),el("label",{class:"mini"},el("span",{text:"Left"}),box(r.t,r.q,v=>{ a[r.id]=v; }))):el("label",{class:"row"},el("span",{class:"grow"},el("span",{class:"label",text:r.t}),r.u&&el("div",{class:"small muted",text:countUnit(r.u)})),box(r.t,r.q,v=>{ a[r.id]=v; })))),field("Note (optional)",note),el("div",{class:"bar"},btnTo("Save changes",go1,true),btnTo("Cancel",()=>see(c.id)))];
  }

  /* ---------- changing a list ---------- */
  function edit(l){
    const name=el("input",{type:"text",maxlength:"60",value:l?l.name:""}), box1=el("div",{class:"cntedit"});
    const line=(i,focus)=>{ const t=el("input",{type:"text",maxlength:"80","aria-label":"Item",placeholder:"Item",value:i.t}), u=el("input",{type:"text",maxlength:"40","aria-label":"Counted in",placeholder:"bags, packs…",value:countUnit(i.u)}), r=el("div",{class:"cnt3"},t,u,el("button",{class:"btn quiet",type:"button","aria-label":"Move up",text:"↑",onclick:()=>{ if(r.previousElementSibling) r.previousElementSibling.before(r); }}),el("button",{class:"btn quiet",type:"button","aria-label":"Take off this line",text:"✕",onclick:()=>r.remove()})); r.read=()=>({id:i.id||"",t:t.value.trim(),u:u.value.trim(),s:i.s||""}); box1.append(r); if(focus) t.focus(); };
    (l?l.items||[]:[]).forEach(i=>line(i)); if(!l) line({t:""});
    const go1=async()=>{ const L=[...box1.children].map(r=>r.read()).filter(i=>i.t); if(!name.value.trim()){ toast("Give the count a name."); name.focus(); return; } if(await save([{op:"countList",id:l?l.id:undefined,v:l?l.v||0:undefined,data:{name:name.value.trim(),items:L}}])){ toast("List saved"); home(); } };
    return [crumb(l?"Edit list":"Make a new count",l?l.name:"",home),field("What’s it called?",name),el("h3",{class:"ideah",text:"What to count"}),el("p",{class:"small muted",text:"The second box is what it’s counted in, such as boxes, bags or tubs. Things in boxes go under Cakes, and things in bags go under Coffee. The arrow moves a line up, so the list can follow the order of your shelves."}),box1,el("div",{class:"bar"},btnTo("Add a line",()=>line({t:""},true))),
      el("div",{class:"bar"},btnTo("Save list",go1,true),btnTo("Cancel",home),l&&el("button",{class:"btn quiet",type:"button",text:"Remove this list",onclick:()=>confirmDlg("Remove this list?","Counts already sent stay in HQ.","Remove",async()=>{ if(await save([{op:"countDel",id:l.id}])){ keep(l.id,null); home(); } })}))];
  }
  let editing=null; /* a list or a correction on screen isn't redrawn underneath whoever is typing */
  function view(){
    if(/^year/.test(S.cat||"")&&typeof YearEnd!=="undefined"){ const y=YearEnd.view(); if(y) return y; } const [what,id]=String(S.cat||"").split(":"), d=id&&id!=="new"?all().find(x=>x.id===id):null, on=S.me&&S.me.id+S.cat;
    if(mine()&&(what==="edit"||what==="fix")&&editing&&editing.on===on) return editing.out; editing=null;
    let out=null; if(what==="see"&&d&&d.kind==="count") out=one(d); else if(mine()){ if(what==="do"&&d&&d.kind==="list") out=count(d); else if(what==="fix"&&d&&d.at>Date.now()-FIX){ out=fix(d); editing={on,out}; } else if(what==="edit"&&(d||id==="new")){ out=edit(d); editing={on,out}; } }
    return (out||start()).filter(Boolean);
  }
  return {view,open,see,asked,sent,keep,draft,read,box,mine,home,to};
})();
