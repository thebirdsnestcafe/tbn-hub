"use strict";
/* ---- The weekly banking: count the notes and coins, see if they match the daily cash ups, and take the total to the bank ----
   Directors only. Sums on the screen are in whole pence. The Sheet works them out again when a count is saved. */
const Bank=(()=>{
  const NOTES=[5000,2000,1000,500], COINS=[200,100,50,20,10,5,2,1], BAG={200:2000,100:2000,50:1000,20:1000,10:500,5:500,2:100,1:100};
  const p2=n=>Math.round((n||0)*100), gbp=p=>pounds(p/100), coin=p=>p>=100?"£"+p/100:p+"p", v=p=>figs()?gbp(p):"£•••";
  const monday=()=>dayKey(mondayOf(new Date())), firstWeek=()=>wday(today())<=2?addDays(monday(),-7):monday(), span=w=>shortDate(w)+" to "+shortDate(addDays(w,6));
  /* Cash to bank for the week: each day's cash counted, less the float left in, exactly as the daily cash up shows it. */
  function due(w){ const L=[...Array(7).keys()].map(i=>addDays(w,i)), D=L.filter(k=>S.cashups[k]).map(k=>({k,p:p2(S.cashups[k].counted)-p2(S.cashups[k].float)})); return {days:D,sum:D.reduce((t,d)=>t+d.p,0),gaps:L.filter(k=>k<=today()&&openOn(k)&&!S.cashups[k])}; }
  const diffWords=(d,f)=>d===0?"Exact":f(Math.abs(d))+(d>0?" over":" under"), diffTag=(d,n,f)=>el("span",{class:"tag "+(!n?"plain":d===0?"ok":"warn"),text:n?diffWords(d,f):"No cash ups to compare"});
  const gapWords=g=>g.length?"No cash up for "+g.map(shortDate).join(", ")+", so the expected amount may be too low.":"";
  let draft=null; /* a count that was closed by accident. Kept in memory only, for the same person and week */
  const whose=w=>[S.me&&S.me.id,Dev.mode(),w].join("|");

  function count(w){
    if(lvl()<2) return; const old=(S.banking||{})[w], ver=old?old.v||0:0, D=due(w), had=draft&&draft.key===whose(w)&&draft.ver===ver?draft:null, start=had?had.counts:old&&old.counts||{}, I={n:{},c:{}}, out={}, bad=el("p",{class:"banner bankbad",hidden:true});
    const box=(val,label)=>el("input",{type:"text",inputmode:"numeric",maxlength:"4",autocomplete:"off","aria-label":label,value:val?String(val):""}), whole=n=>{ const t=n.value.trim(); return t===""?0:/^\d{1,4}$/.test(t)?Number(t):null; };
    const total=el("div",{class:"big"}), match=el("div"), say=el("p",{class:"small"}), coinSum=el("span",{class:"muted"}), note=el("input",{type:"text",maxlength:"300",value:had?had.note:old&&old.note||""});
    NOTES.forEach(p=>{ I.n[p]=box((start.n||{})[p],"How many "+coin(p)+" notes"); out[p]=el("span",{class:"num"}); });
    COINS.forEach(p=>{ const a=(start.c||{})[p]||[]; I.c[p]=[box(a[0],"Full bags of "+coin(p)+" coins"),box(a[1],"Loose "+coin(p)+" coins")]; out[p]=el("span",{class:"num"}); });
    /* null if anything typed isn't a whole number */
    function sums(){ let n=0,c=0,ok=true; const counts={n:{},c:{}}, take=x=>{ const q=whole(x); if(q===null) x.setAttribute("aria-invalid","true"); else x.removeAttribute("aria-invalid"); if(q===null) ok=false; return q||0; };
      NOTES.forEach(p=>{ const q=take(I.n[p]); if(q) counts.n[p]=q; n+=q*p; out[p].textContent=gbp(q*p); }); COINS.forEach(p=>{ const b=take(I.c[p][0]), l=take(I.c[p][1]), t=b*BAG[p]+l*p; if(b||l) counts.c[p]=[b,l]; c+=t; out[p].textContent=gbp(t); }); return {ok,counts,notes:n,coins:c,sum:n+c}; }
    function draw(){ const t=sums(), d=t.sum-D.sum; bad.hidden=t.ok; bad.textContent="Type whole numbers only, like 25."; total.textContent=t.ok?gbp(t.sum):"–"; coinSum.textContent=t.coins?gbp(t.coins):"optional";
      match.replaceChildren(...(t.ok&&t.sum?[diffTag(d,D.days.length,gbp)]:[])); say.textContent=t.ok&&t.sum&&D.days.length&&d<0&&!t.coins?"No coins counted yet. That could be the difference.":""; return t; }
    const typed=()=>{ const t=draw(); draft={key:whose(w),ver,counts:t.counts,note:note.value}; };
    [...NOTES.map(p=>I.n[p]),...COINS.flatMap(p=>I.c[p])].forEach((x,i,A)=>{ x.addEventListener("input",typed); x.addEventListener("focus",()=>x.select()); x.addEventListener("keydown",e=>{ if(e.key!=="Enter") return; e.preventDefault(); const nx=A.slice(i+1).find(y=>y.offsetParent); if(nx) nx.focus(); else x.blur(); }); }); note.addEventListener("input",typed);
    const t0=draw(), dayList=D.days.length?el("details",{class:"more"},el("summary",{text:"The daily cash ups"}),el("table",{class:"figs"},D.days.map(d=>el("tr",null,el("td",{text:shortDate(d.k)}),el("td",{class:"num",text:gbp(d.p)}))))):null;
    openDlg("Count the banking",[el("p",{class:"muted",text:span(w)+". Leave the float in the till and count the rest."}),bad,el("div",{class:"bankc"},
      el("div",null,el("div",{class:"bankr bankh small muted"},el("span",{text:"Note"}),el("span",{text:"How many"}),el("span",{class:"num",text:"Comes to"})),NOTES.map(p=>el("div",{class:"bankr"},el("b",{text:coin(p)}),I.n[p],out[p])),
        el("details",{class:"more bankcoins",...(t0.coins?{open:true}:{})},el("summary",null,"Coins ",coinSum),el("div",null,el("div",{class:"bankr four bankh small muted"},el("span",{text:"Coin"}),el("span",{text:"Full bags"}),el("span",{text:"Loose"}),el("span",{class:"num",text:"Comes to"})),COINS.map(p=>el("div",{class:"bankr four"},el("span",null,el("b",{text:coin(p)}),el("span",{class:"small muted bagof",text:"£"+BAG[p]/100+" bag"})),I.c[p][0],I.c[p][1],out[p]))))),
      el("div",{class:"bankt"},el("div",{class:"bankbox"},el("div",{class:"small",text:"Take to the bank"}),total,match,say),el("div",{class:"bankexp"},el("span",{text:"Daily cash ups say"}),el("b",{text:D.days.length?gbp(D.sum):"nothing yet"})),D.gaps.length?el("p",{class:"small muted",text:gapWords(D.gaps)}):null,dayList)),
      field("Note (optional)",note)],
      [el("button",{class:"btn",type:"button",text:"Save the count",onclick:async()=>{ const t=draw(); if(!t.ok){ toast("Type whole numbers only."); return; } if(!t.sum){ toast("Type how many notes you’ve counted first."); return; } if(await save([{op:"bankSave",id:w,v:ver,data:{counts:t.counts,note:note.value.trim()}}])){ draft=null; closeDlg(); toast("Count saved"); } }}),
       old&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove this count?",span(w),"Remove",async()=>{ if(await save([{op:"bankDel",id:w,v:ver}])){ draft=null; toast("Removed"); } })}),cancelBtn()],true); $("dlg").dataset.kept="1";
    I.n[2000].focus();
  }
  function done(w){ const b=S.banking[w], D=due(w), on=el("input",{type:"date",value:today(),max:today(),min:w});
    openDlg("Mark as banked",[el("p",null,el("b",{text:gbp(p2(b.total))}),", "+span(w)+"."),D.days.length&&p2(b.total)!==D.sum?el("p",{class:"banner",text:"This is "+diffWords(p2(b.total)-D.sum,gbp)+" against the daily cash ups. HQ keeps a record of that."}):null,field("Day you banked it",on)],
      [el("button",{class:"btn",type:"button",text:"Mark as banked",onclick:async()=>{ if(!on.value){ toast("Pick the day."); return; } if(await save([{op:"bankDone",id:w,v:b.v,banked:true,day:on.value}])){ closeDlg(); toast("Marked as banked"); } }}),cancelBtn()]); }
  const undo=w=>confirmDlg("Not banked after all?","The count stays, and you can change it again.","Mark as not banked",()=>save([{op:"bankDone",id:w,v:S.banking[w].v,banked:false}]));
  function what(b){ const n=NOTES.filter(p=>(b.counts&&b.counts.n||{})[p]).map(p=>b.counts.n[p]+" × "+coin(p)), c=COINS.reduce((t,p)=>{ const a=(b.counts&&b.counts.c||{})[p]; return a?t+a[0]*BAG[p]+a[1]*p:t; },0); return n.concat(c?["coins "+gbp(c)]:[]).join(", "); }

  function card(){
    if(lvl()<2||!S.banking) return null; const top=firstWeek(), now=monday(), w=S.bankWk&&S.bankWk<=now?S.bankWk:top, b=S.banking[w], D=due(w), sum=b&&p2(b.total), locked=b&&b.banked, d=b&&(locked?p2(b.diff):sum-D.sum), n=locked?b.days:D.days.length, moved=locked&&p2(b.due)!==D.sum&&D.days.length>0;
    const past=Object.keys(S.banking).filter(k=>k!==w).sort().reverse().slice(0,26), move=k=>{ S.bankWk=k; render(); };
    return el("section",{class:"card bank"},el("div",{class:"cardh"},el("h3",{text:"Weekly banking"}),b&&el("span",{class:"tag "+(locked?"ok":"warn"),text:locked?"Banked "+shortDate(b.bankedOn):"Not banked yet"})),
      el("div",{class:"in"},el("div",{class:"bankw"},el("b",{text:span(w)}),el("div",{class:"bar"},btnTo("Earlier week",()=>move(addDays(w,-7))),w<now&&btnTo("Later week",()=>move(addDays(w,7))))),
        el("div",{class:"bankbox"},el("div",{class:"small",text:locked?"Taken to the bank":b?"Take to the bank":"Expected from the daily cash ups"}),el("div",{class:"big",text:b?v(sum):D.days.length?v(D.sum):"No cash ups yet"}),b&&diffTag(d,n,v)),
        b&&el("p",{class:"small",text:"Daily cash ups say "+(n?v(locked?p2(b.due):D.sum):"nothing yet")+". Counted by "+b.by+", "+shortDate(dayKey(new Date(b.at)))+(figs()?": "+what(b):"")+"."}),b&&b.note&&el("p",{class:"small pre",text:b.note}),
        moved&&el("p",{class:"banner",text:"A daily cash up has changed since this was banked. They now say "+v(D.sum)+"."}),!locked&&D.gaps.length?el("p",{class:"small muted",text:gapWords(D.gaps)}):null,
        el("div",{class:"bar"},!b&&btnTo("Count the cash",()=>count(w),true),b&&!locked&&btnTo("Mark as banked",()=>done(w),true),b&&!locked&&btnTo("Change the count",()=>count(w)),locked&&el("button",{class:"btn quiet",type:"button",text:"Not banked after all",onclick:()=>undo(w)})),
        past.length?el("details",{class:"more"},el("summary",{text:"Other weeks"}),el("div",null,past.map(k=>{ const x=S.banking[k], dd=x.banked?p2(x.diff):p2(x.total)-due(k).sum, m=x.banked?x.days:due(k).days.length; return el("button",{class:"row",type:"button",onclick:()=>move(k)},el("span",{class:"grow"},el("span",{text:span(k)}),el("div",{class:"small muted",text:(x.banked?"Banked "+shortDate(x.bankedOn):"Not banked yet")+" · "+x.by})),diffTag(dd,m,v),el("span",{class:"num",text:v(p2(x.total))})); }))):null,
        el("p",{class:"small muted",text:"Only directors see this."})));
  }
  return {card,count,due};
})();
