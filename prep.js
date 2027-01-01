"use strict";
/* ---- The prep sheet: one for each day, marked on screen or printed and written on. What is on it comes from the Google Sheet, never from this file. ---- */
const Prep=(()=>{
  let day=null, part="dishes", changing=false; /* the day being looked at, or null for today */
  const unsent=new Map(); /* notes that were refused, so the words aren’t lost */
  let opened=new Set(), whose=""; /* the sections open now. Everyone starts with them all closed */
  const AHEAD=7, KEY="pr_s-", ROWS=36, isMark=k=>String(k).startsWith(KEY), sheet=()=>S.prepSheet, at=()=>day&&day!==today()?day:today(), past=()=>at()<today();
  const markOf=(k,id)=>{ const d=S.days[k], e=d&&d.entries&&d.entries[KEY+id]; return e&&!e.removed?e:null; }, stateOf=(k,id)=>{ const e=markOf(k,id); return e&&["todo","done"].includes(e.list)?e.list:""; };
  const marked=k=>g=>g.items.some(i=>stateOf(k,i.id)), now=(which,k)=>!sheet()?[]:which==="shops"?sheet().shops:sheet().dishes.filter(g=>PrepMenu.shows(g,k,marked(k))); /* a dish that comes off the menu comes off here too */
  const items=(which,k)=>now(which,k).flatMap(g=>g.items);
  function tally(k,which){ let all=0, done=0; for(const i of items(which||"dishes",k)){ const s=stateOf(k,i.id); if(s) all++; if(s==="done") done++; } return {all,done}; }
  const WORD={dishes:{"":"",todo:"To do",done:"Done"},shops:{"":"",todo:"To order",done:"Ordered"}}, mayChange=()=>lvl()>=1&&sees("prep",2);
  const sameDay=k=>k===today()?undefined:k;

  /* ---------- marking ---------- */
  const redraw=()=>{ const a=document.activeElement; if(a&&a!==document.body&&a.closest("#main")) a.blur(); };
  /* seen is what this line shows on this screen. It goes with each save, so the server can tell when somebody else has changed it since */
  function tap(k,i,seen){
    if(!needWho(()=>tap(k,i,seen))) return; redraw(); /* leaving a box saves what was typed in it first */
    const was={list:seen.list||"off",qty:seen.qty}, next=seen.list===""?"todo":seen.list==="todo"?"done":"off";
    logEntry(KEY+i.id,{kind:"prep",label:i.t,list:next,done:next==="done",qty:next==="off"?"":seen.qty,was:was},{day:sameDay(k)});
  }
  /* Typing is saved without redrawing the page, so the next tap still lands */
  function typed(k,id,data){ const d=S.days[k]=S.days[k]||{day:k,entries:{}}, was=d.entries[KEY+id], w=who(), now=Date.now(); d.entries[KEY+id]=Object.assign({},data,{by:w.name,byId:w.id,at:now});
    return save([{op:"entry",key:KEY+id,day:sameDay(k),data:data,at:now}]).then(ok=>{ if(ok) return true; const x=(S.days[k]||{}).entries; if(x){ if(was) x[KEY+id]=was; else delete x[KEY+id]; } render("bg"); return false; }); }
  function line(k,which,i){
    const s=stateOf(k,i.id), e=markOf(k,i.id)||{}, seen={list:s,qty:s?e.qty||"":""}, word=WORD[which][s], qty=s&&!past()?el("input",{class:"pqty",type:"text",maxlength:"60",value:e.qty||"",placeholder:which==="shops"?"How many":"How much, or a note","aria-label":(which==="shops"?"How many: ":"Note for ")+i.t,autocomplete:"off"}):null;
    if(qty) qty.addEventListener("change",()=>{ const q=qty.value.trim(), was={list:seen.list,qty:seen.qty}; if(q!==seen.qty&&who()){ seen.qty=q; typed(k,i.id,{kind:"prep",label:i.t,list:s,done:s==="done",qty:q,was:was}); } });
    return el("div",{class:"pline "+s},el("button",{class:"ptap",type:"button",disabled:past(),"aria-label":i.t+(word?", "+word.toLowerCase():", not marked"),onclick:()=>tap(k,i,seen)},el("span",{class:"tick","aria-hidden":"true",text:s==="done"?"✓":s==="todo"?"•":""}),el("span",{class:"grow"},i.t),word&&el("span",{class:"tag "+(s==="done"?"ok":"warn"),text:word})),
      qty||(e.qty&&s?el("p",{class:"small muted pnote",text:e.qty}):null),s==="done"&&e.by?el("p",{class:"small muted pnote",text:word+" by "+e.by+(e.at?" at "+time(e.at):"")}):null);
  }

  /* ---------- the page ---------- */
  function dayBar(k){
    const n=k===today()?"Today":k===addDays(today(),1)?"Tomorrow":k===addDays(today(),-1)?"Yesterday":"", step=(d,t,label,off)=>el("button",{class:"step",type:"button","aria-label":label,text:t,disabled:off,onclick:()=>move(addDays(k,d))});
    return el("div",{class:"daybar"+(k<today()?" past":"")},step(-1,"‹","The day before",k<=addDays(today(),-30)),el("div",{class:"grow","aria-live":"polite"},n&&el("b",{text:n}),el("span",{class:n?"muted":"only",text:longDate(k)})),step(1,"›","The day after",k>=addDays(today(),AHEAD)),k!==today()&&el("button",{class:"btn",type:"button",text:"Back to today",onclick:()=>move(null)}));
  }
  function move(k){ redraw(); day=k===today()?null:k; render(); }
  function group(k,which,g){
    const marked=g.items.filter(i=>stateOf(k,i.id)).length, done=g.items.filter(i=>stateOf(k,i.id)==="done").length;
    if(!changing&&g.items.length){ /* press the name to drop its list down. The count stays in sight when it's closed */
      const n=g.items.length, body=el("div",{class:"plist",id:"pg-"+g.id},g.items.map(i=>line(k,which,i))), b=el("button",{class:"pfold",type:"button","aria-controls":"pg-"+g.id},el("span",{class:"grow",text:g.name}),el("span",{class:marked?"tag "+(done<marked?"warn":"ok"):"small muted",text:marked?done+" of "+marked+" "+(which==="shops"?"ordered":"done"):n+" "+(which==="shops"?"item":"job")+(n===1?"":"s")}),el("span",{class:"parrow","aria-hidden":"true"}));
      const show=()=>{ const on=opened.has(g.id); body.hidden=!on; b.setAttribute("aria-expanded",String(on)); }; b.addEventListener("click",()=>{ if(!opened.delete(g.id)) opened.add(g.id); show(); allBtn(); }); show();
      return el("section",{class:"card pcard fold"},el("h3",null,b),body); }
    return el("section",{class:"card pcard"},el("div",{class:"cardh"},el("h3",{text:g.name}),changing?el("button",{class:"btn ghost",type:"button",text:"Change","aria-label":"Change "+g.name,onclick:()=>edit(which,g)}):null),
      g.items.length?el("div",{class:"plist"},g.items.map(i=>el("p",{class:"pword",text:i.t}))):el("p",{class:"muted pword",text:which==="shops"?"Nothing listed yet":"Nothing to prep"}));
  }
  const folds=()=>now(part,at()).filter(g=>g.items.length), allOpen=()=>folds().every(g=>opened.has(g.id));
  function allBtn(){ const b=$("prepAll"); if(b) b.textContent=allOpen()?"Close all":"Open all"; }
  function view(){
    const me=S.me?S.me.id:""; if(me!==whose){ whose=me; opened=new Set(); unsent.clear(); }
    const k=at(), sh=sheet(), out=[el("div",{class:"head"},el("h2",{text:"Prep"}),sh&&!changing?el("div",{class:"bar"},btnTo("Print",()=>paper(k)),Tuesday.on()&&btnTo("Tuesday report",()=>go("kitchen","tuesday")),mayChange()&&btnTo("Change the sheet",()=>{ redraw(); changing=true; render(); })):null)];
    if(!who()) return [...out,el("p",{class:"muted",text:"Sign in to see the prep sheet."}),el("div",{class:"bar"},btnTo("Sign in",()=>pickWho(),true)),...viewPrep()];
    if(!sh) return [...out,el("div",{class:"sheet"},el("div",{class:"empty",text:"The prep sheet isn’t set up yet."})),...viewPrep()];
    if(changing&&!mayChange()) changing=false;
    const tab=(w,t)=>{ const c=tally(k,w), left=c.all-c.done; return el("button",{class:"chip pick",type:"button","aria-pressed":String(part===w),text:t+(left&&!changing?" ("+left+")":""),onclick:()=>{ redraw(); part=w; render(); }}); };
    if(changing) out.push(el("p",{class:"muted",text:"What you change here stays on every day’s sheet from now on."}),el("div",{class:"bar"},btnTo("Finished",()=>{ changing=false; render(); },true),btnTo(part==="shops"?"Add a shop":"Add a dish",()=>edit(part,null))));
    else out.push(dayBar(k));
    out.push(el("div",{class:"chips"},tab("dishes","Prep jobs"),tab("shops","To order")));
    if(!changing) out.push(el("div",{class:"pall"},el("p",{class:"muted phow",text:past()?"This day has gone, so it can’t be changed.":"Press a name to open it. "+(part==="shops"?"Tap once if it needs ordering, again when it’s ordered, and again to clear it.":"Tap once if it needs doing, again when it’s done, and again to clear it.")}),folds().length?el("button",{class:"btn ghost",id:"prepAll",type:"button",text:allOpen()?"Close all":"Open all",onclick:()=>{ const on=!allOpen(); folds().forEach(g=>on?opened.add(g.id):opened.delete(g.id)); redraw(); render(); }}):null));
    let grid=el("div",{class:"pgrid2"}); const push=()=>{ if(grid.childNodes.length) out.push(grid); grid=el("div",{class:"pgrid2"}); };
    if(part==="dishes"&&!past()){ const c=PrepMenu.looseCard(); if(c) out.push(c); }
    now(part,k).forEach(g=>{ if(!g.head){ grid.append(group(k,part,g)); return; } push(); if(g.items.length||changing) grid.append(group(k,part,g)); else out.push(el("h3",{class:"phead3",text:g.name})); }); push(); if(changing&&part==="dishes") out.push(...PrepMenu.offCard(edit));
    if(!changing&&part==="dishes"){ const n=markOf(k,"note"), kept=unsent.get(k), t=el("textarea",{rows:"3",maxlength:"2000",disabled:past()}); let seen=kept?kept.was:n?n.action||"":""; t.value=kept?kept.t:seen;
      t.addEventListener("change",async()=>{ const mine=t.value.trim(), was=seen; if(!who()||mine===was) return; seen=mine; unsent.delete(k);
        if(!await typed(k,"note",{kind:"prep",label:"Notes for the day",type:"note",action:mine,was:{action:was}})){ seen=was; unsent.set(k,{t:mine,was:was}); render("bg"); return; }
        const now=markOf(k,"note"); if(now&&(now.action||"")!==mine&&!now.was) toast("Somebody else changed the notes too, so both are kept."); }); out.push(el("div",{class:"pnotes"},field("Notes for the day",t),kept&&el("p",{class:"banner",text:"This hasn’t saved. Change it and try again."}))); if(k===today()) out.push(...viewPrep()); }
    return out;
  }

  /* ---------- changing what is on it ---------- */
  function edit(which,g){
    const shop=which==="shops", L=sheet()[which], v=sheet().v, name=el("input",{type:"text",maxlength:"40",value:g?g.name:""}), t=el("textarea",{rows:"9"}), head=el("input",{type:"checkbox",checked:!!(g&&g.head)}), goes=PrepMenu.ticks(shop?null:g), live=shop||!g?[]:PrepMenu.rids(g).filter(PrepMenu.on), i0=g?L.indexOf(g):L.length;
    t.value=g?g.items.map(i=>i.t).join("\n"):""; const where=el("select",null,el("option",{value:"0",text:"At the top"}),L.filter(x=>x!==g).map((x,i)=>el("option",{value:String(i+1),text:"After "+x.name}))); where.value=String(i0);
    const send=async next=>{ const plain=a=>a.map(x=>({id:x.id,name:x.name,head:!!x.head,rids:x.rids||[],items:x.items.map(i=>i.t||i)})), data={shops:plain(shop?next:sheet().shops),dishes:plain(shop?sheet().dishes:next)}; if(await save([{op:"prepSave",v:v,data:data}])){ closeDlg(); toast("Prep sheet saved"); } };
    const keep=()=>{ if(!name.value.trim()){ toast("Type a name."); return; } const next=L.filter(x=>x!==g); next.splice(Number(where.value),0,{id:g&&g.id,name:name.value.trim(),head:head.checked,rids:goes.ids(),items:t.value.split("\n").map(x=>x.trim()).filter(Boolean)}); return send(next); };
    openDlg(g?"Change "+g.name:shop?"Add a shop":"Add a dish",[field(shop?"Shop or supplier":"Dish",name),field(shop?"What we buy there, one on each line":"Prep jobs, one on each line",t),field("Where it goes",where),shop?null:el("label",{class:"c"},head,"This is a heading, like Breakfast or Lunch"),goes.node],
      [el("button",{class:"btn",type:"button",text:"Save",onclick:keep}),live.length?el("button",{class:"btn quiet",type:"button",text:"Take it off",onclick:()=>confirmDlg("Take "+g.name+" off the prep sheet?","It stays on the menu, with nothing to prep. Its jobs are kept, so you can put it back.","Take it off",()=>PrepMenu.leaveOff(live,g.name+" is off the prep sheet"))}):g&&el("button",{class:"btn quiet",type:"button",text:"Take it off",onclick:()=>confirmDlg("Take "+g.name+" off the prep sheet?","It goes from every day’s sheet, with everything listed under it.","Take it off",()=>send(L.filter(x=>x!==g)))}),cancelBtn()]);
  }

  /* ---------- on paper: shops on the left, dishes and their jobs on the right, one page for each day ---------- */
  function columns(shops){ /* the two longest lists get a column each, and the shorter ones share the middle */
    const big=[...shops].sort((a,b)=>b.items.length-a.items.length).slice(0,2), col=L=>L.flatMap((s,i)=>[...(i?[null]:[]),{head:s.name},...s.items]), sides=shops.filter(s=>big.includes(s));
    return [col(sides.slice(0,1)),col(shops.filter(s=>!big.includes(s))),col(sides.slice(1))];
  }
  function dishRows(dishes){ const out=[]; let gap=false; dishes.forEach(d=>{ const n=Math.max(1,Math.ceil(d.items.length/3)); if(out.length&&(d.head||n>1||gap)) out.push(null); gap=n>1; for(let r=0;r<n;r++) out.push({name:r?"":d.name,head:d.head,jobs:d.items.slice(r*3,r*3+3)}); }); return out; }
  function page(k,marks){
    const c=columns(sheet().shops), D=dishRows(now("dishes",k)), n=Math.max(ROWS,D.length+1,...c.map(x=>x.length)), rows=[], note=marks&&markOf(k,"note"), more=k<today()?"":PrepMenu.paperNote();
    const cell=i=>{ if(!i) return el("td"); if(i.head) return el("td",{class:"ph",text:i.head}); const s=marks?stateOf(k,i.id):"", e=s&&markOf(k,i.id); return el("td",{class:s},(s==="done"?"✓ ":s==="todo"?"○ ":"")+i.t,e&&e.qty?el("b",{text:" "+e.qty}):null); };
    for(let r=0;r<n;r++){ const d=r?D[r-1]:null; rows.push(el("tr",null,c.map(x=>cell(x[r])),r?el("td",{class:"pd"+(d&&d.head&&d.name?" ph":""),text:d?d.name:""}):el("td",{class:"ph",text:"Dish"}),r?[0,1,2].map(j=>cell(d&&d.jobs[j])):[el("td",{class:"ph",text:"Prep"}),el("td"),el("td")])); }
    return el("div",{class:"psheet"+(marks?"":" blank")},el("div",{class:"ptop"},el("img",{src:"bird.png",alt:""}),el("b",{text:"Prep sheet"}),el("span",{text:longDate(k)+" "+k.slice(0,4)})),el("table",null,el("colgroup",null,[17,12.5,14.5,11.5,14.8,14.8,14.9].map(w=>el("col",{style:"width:"+w+"%"}))),el("tbody",null,rows)),note&&note.action?el("p",{class:"pnb",text:"Notes: "+note.action}):null,more?el("p",{class:"pnb",text:more}):null);
  }
  /* From this day to the end of the week, leaving out the days we're shut */
  function week(k){ const out=[], open=x=>openOn(x); for(let i=0,x=k;i<7;i++,x=addDays(x,1)){ if(i&&wday(x)===1&&out.length) break; if(open(x)) out.push(x); } return out.length?out:[k]; }
  function paper(k){
    redraw(); let whole=false, marks=!!(tally(k,"dishes").all+tally(k,"shops").all+(markOf(k,"note")&&markOf(k,"note").action?1:0)); const any=marks, box=el("div",{class:"ppages"}), pick=el("div",{class:"noprint ppick"}), W=week(k);
    const chip=(on,t,fn)=>el("button",{class:"chip pick",type:"button","aria-pressed":String(on),text:t,onclick:()=>{ fn(); draw(); }});
    const draw=()=>{ pick.replaceChildren(...[el("div",{class:"chips"},chip(!whole,"Just "+longDate(k),()=>{whole=false;}),W.length>1||W[0]!==k?chip(whole,"Every open day, "+shortDate(W[0])+" to "+shortDate(W[W.length-1]),()=>{whole=true;}):null),any&&el("div",{class:"chips"},chip(!marks,"Blank, to write on",()=>{marks=false;}),chip(marks,"With what’s marked",()=>{marks=true;}))].filter(Boolean)); box.replaceChildren(...(whole?W:[k]).map(x=>page(x,marks))); };
    draw(); openDlg("Print the prep sheet",[pick,box],[el("button",{class:"btn",type:"button",text:"Print",onclick:()=>Paper.print()}),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true);
  }
  return {view,isMark,tally};
})();
