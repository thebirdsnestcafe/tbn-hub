"use strict";
/* ---- Holiday, for the one person the server names ----
   Works the same way as the spreadsheet it replaces: hours worked in a month x 12.07% is the holiday built up, 8 hours is a day, and what was taken comes off.
   People on fixed hours or a salary get 5.6 weeks a year instead, worked out by the same rules as More.hol.
   Nothing is rounded until it is shown. The server only sends these records to that one sign-in. */
const Holiday=(()=>{
  const DAY=8, RATE=12.07, MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"], KEY=MONTHS.map((_,i)=>pad(i+1));
  const recs=()=>Object.keys(S.hols||{}).map(k=>Object.assign({id:k},S.hols[k])).filter(h=>h.how==="month"||h.how==="fixed"), fixed=h=>h.how==="fixed", inYear=y=>recs().filter(h=>h.start.slice(0,4)===y).sort((a,b)=>a.name.localeCompare(b.name));
  const mo=(h,k)=>(h.built||[]).find(b=>b.m===k)||{h:null,t:null}, f1=n=>String(Math.round((n+Number.EPSILON*Math.sign(n))*10)/10).replace("-","−").replace(/^−0$/,"0"), f2=n=>String(r2(n)).replace("-","−"), days2=n=>f2(n)+(f2(n)==="1"?" day":" days"), dayWord=n=>f1(n)+(f1(n)==="1"?" day":" days");
  /* The sums. least is the legal way of rounding: each month to the nearest whole hour, half an hour up. */
  function sums(h){ const B=h.built||[], hours=B.reduce((n,b)=>n+(b.h||0),0), acc=B.reduce((n,b)=>n+(b.h||0)*RATE/100,0), taken=B.reduce((n,b)=>n+(b.t||0),0);
    if(fixed(h)){ const e=h.week>0?More.hol({whoId:"",start:h.start,how:"days",week:h.week,contract:h.contract,started:h.started,left:h.left}):{ent:0,notes:[]}; return {hours,days:e.ent,taken,left:e.ent+(h.carried||0)-taken,notes:e.notes}; }
    const left=acc/DAY+(h.carried||0)-taken;
    return {hours,acc,days:acc/DAY,taken,left,leftH:left*DAY,least:B.reduce((n,b)=>n+Math.floor((b.h||0)*RATE/100+.5+1e-9),0)}; }
  const thisYear=()=>today().slice(0,4), years=()=>{ const Y=new Set(recs().map(h=>h.start.slice(0,4))); Y.add(thisYear()); if(+today().slice(5,7)>=12) Y.add(String(+thisYear()+1)); return [...Y].sort().reverse(); }, yearNow=()=>years().includes(S.cat)?S.cat:thisYear();
  const send=async(ops,said)=>{ const r=await save(ops); if(r){ closeDlg(); toast(said); } return r; }, op=(h,data)=>({op:"holYear",id:h.id,v:h.id?h.v||0:undefined,data});
  const inp=(v,label)=>el("input",{type:"text",inputmode:"decimal",autocomplete:"off",value:v==null?"":String(v),"aria-label":label}), bad=n=>n.value.trim()!==""&&(num(n.value)===null||num(n.value)<0);
  const kindOf=h=>({how:h.how,week:h.week,contract:h.contract});
  /* how someone is paid, with the days a week only asked for when it matters */
  function kindBox(h,look){ const k=el("select",null,[["month","Hourly: 12.07% of the hours they work"],["fixed","Fixed hours or salary: 5.6 weeks a year"]].map(([v,t])=>el("option",{value:v,text:t,selected:h.how===v}))), w=inp(h.week,"Days a week"), c=inp(h.contract,"Days a year in their contract"), st=el("input",{type:"date",value:h.started||""}), more=el("div",{class:"stack"},el("div",{class:"two"},field("Days a week",w),field("Days a year in their contract, if it’s more",c)),field("First day, if they start during the year",st)), show=()=>{ more.hidden=k.value!=="fixed"; look&&look(); }; [k,w,c,st].forEach(n=>{ n.addEventListener("input",show); n.addEventListener("change",show); }); more.hidden=k.value!=="fixed";
    return {node:el("div",{class:"stack"},field("How they’re paid",k),more),fixed:()=>k.value==="fixed",get:()=>({how:k.value,week:num(w.value),contract:num(c.value),started:st.value}),wrong:()=>k.value==="fixed"&&!(num(w.value)>0&&num(w.value)<=7)?"Type how many days a week they work.":bad(c)?"Check the days in the contract.":""}; }
  /* everyone who could have figures that year: those with a record, then the team */
  const crew=y=>{ const R=inYear(y); return R.concat(S.team.filter(m=>m.role!=="Director"&&!R.some(h=>h.whoId===m.id)).map(m=>{ const was=inYear(String(+y-1)).find(h=>h.whoId===m.id); return Object.assign({whoId:m.id,name:m.name,start:y+"-01-01",how:"month",built:[]},was&&fixed(was)&&!was.left?{how:"fixed",week:was.week,contract:was.contract}:{}); })).sort((a,b)=>a.name.localeCompare(b.name)); };

  /* Last year's record for someone on the team now, and what it left them. Someone who had finished by then has nothing to bring over. */
  const before=h=>{ const y=h.start.slice(0,4); return h.whoId&&S.team.some(m=>m.id===h.whoId)?inYear(String(+y-1)).find(x=>x.whoId===h.whoId&&!x.left)||null:null; };
  const over=h=>{ const b=before(h); return b?r2(sums(b).left):0; };
  /* The newest year lists the whole team from the start. Earlier years only list who has a record. */
  const listed=y=>crew(y).filter(h=>h.id||fixed(h)||(y===years()[0]&&!inYear(String(+y-1)).some(x=>x.whoId===h.whoId&&x.left)));

  function yearChips(){ const n=pickChips(years().map(k=>[k,k])); n.classList.add("holyears"); return n; }

  function view(){
    const y=S.cat=yearNow(), R=listed(y), owed=R.filter(h=>over(h)), wait=owed.filter(h=>h.carried==null), row=h=>{ const x=sums(h), o=h.carried==null?over(h):0;
      return el("button",{class:"row",type:"button",onclick:()=>person(h)},el("span",{class:"grow"},el("span",{class:"label",text:h.name}),el("div",{class:"small muted",text:(fixed(h)?f1(x.days)+" days for the year, fixed hours or salary. Taken ":"Built up "+f1(x.days)+" from "+f2(x.hours)+" hours. Taken ")+f1(x.taken)+"."+(h.carried?" Carried over "+f1(h.carried)+".":"")}),o!==0&&el("div",{class:"small",text:o>0?days2(o)+" left from "+(+y-1)+", not carried over yet":days2(-o)+" too many taken in "+(+y-1)}),h.left&&el("span",{class:"tag plain",text:"Finished "+niceDate(h.left)})),
        el("span",{class:"left"},el("span",{class:"num"+(x.left<-.005?" over":""),text:dayWord(x.left)}),el("span",{class:"small muted",text:fixed(h)?"left":f1(x.leftH)+" hours left"}))); };
    return [el("div",{class:"head"},el("h2",{text:"Holiday"}),el("div",{class:"bar"},btnTo("Add a month",()=>month(y),true),btnTo("Add someone",()=>add(y)),btnTo("Bring in a spreadsheet",()=>bring(y)),inYear(y).length>0&&btnTo("Print",()=>paper(y)))),
      el("p",{class:"muted",text:"Only you can see this page. 1 January to 31 December."}),yearChips(),
      y===years()[0]&&(owed.length>0||R.some(h=>!fixed(h)&&before(h)))&&el("div",{class:"bar"},owed.length>0&&btnTo("Carry over from "+(+y-1),()=>carry(y),wait.length>0),btnTo("Estimate "+y,()=>estimate(y))),
      el("div",{class:"sheet"},R.length?R.map(row):emptyRow("Nothing for "+y+" yet. Add a month, or bring in your spreadsheet.")),
      ...Away.schoolAge(),
      el("details",{class:"more"},el("summary",{text:"How it’s worked out"}),el("ul",null,["Hours worked in a month × 12.07% is the holiday built up. 8 hours is one day.","Left is what’s built up, plus anything carried over, minus the days taken.","Someone on fixed hours or a salary gets 5.6 weeks a year instead, up to 28 days, or more if their contract says so. That includes bank holidays. If they start or finish part-way through the year, they get their share.","Time off sick, or on maternity or other family leave, still builds up holiday. These sums don’t add it, so put it in Carried over and say why in the notes.","The law rounds each month to the nearest whole hour. Here nothing is rounded, the same as your spreadsheet. Each person’s page shows both."].map(t=>el("li",{text:t}))))];
  }

  /* What everyone has left goes into the new year together. Nothing moves until this is saved, and saving again puts the newer figure in place of the old one. */
  function carry(y){
    const was=String(+y-1), L=listed(y).filter(h=>over(h)).map(h=>{ const n=over(h), on=el("input",{type:"checkbox",checked:h.carried==null&&n>0,"aria-label":"Carry over for "+h.name}), d=el("input",{type:"text",inputmode:"decimal",autocomplete:"off",value:String(n),"aria-label":"Days to carry over for "+h.name}); d.addEventListener("input",()=>{ on.checked=true; }); return {h,n,on,d}; });
    const say=x=>(x.n>0?days2(x.n)+" left"+(fixed(before(x.h))?"":", "+f2(x.n*DAY)+" hours"):days2(-x.n)+" too many taken. Tick to take it off "+y)+(x.h.carried!=null?". Already carried over: "+f2(x.h.carried)+(Math.abs(x.h.carried-x.n)>.005?", so tick to change it":""):"")+".";
    openDlg("Carry over from "+was,[el("p",{class:"muted",text:"This adds each person’s leftover days to "+y+". Do it once December’s hours and days off are right. If "+was+" changes afterwards, come back and do it again. It swaps the figure and never adds it twice."}),el("div",{class:"sheet"},L.map(x=>{ const n=el("div",{class:"holr"},el("label",{class:"c"},x.on,el("span",null,el("b",{text:x.h.name}),el("span",{class:"small muted",text:say(x)}))),x.d); n.style.gridTemplateColumns="minmax(0,1fr) 5.2rem"; return n; }))],
      [btnTo("Carry over",()=>{ const D=L.filter(x=>x.on.checked), w=D.find(x=>num(x.d.value)===null||Math.abs(num(x.d.value))>60); if(!D.length){ toast("Tick who to carry over for."); return; } if(w){ toast("Check the days for "+w.h.name+"."); return; }
        return send(D.map(x=>op(x.h,{whoId:x.h.id?undefined:x.h.whoId,year:y,...(!x.h.id&&fixed(x.h)?kindOf(x.h):{}),carried:num(x.d.value)})),"Carried over for "+D.length+(D.length===1?" person":" people")); },true),cancelBtn()],true);
  }

  /* A guess at a year's holiday for hourly staff, from the hours in the year before. It's only to look at: nothing here is saved or counted.
     Someone who started part-way through is averaged over the months since. Their first month is left out when there are others, because it's usually part of one. */
  function pace(b,six){ const H=KEY.map(k=>mo(b,k).h||0), a=H.findIndex(n=>n>0); if(a<0) return null; let from=a>0&&H.slice(a+1).some(n=>n>0)?a+1:a; if(six) from=Math.max(from,6); const n=12-from, sum=H.slice(from).reduce((t,x)=>t+x,0); return {week:sum/n*12/52,n,from}; }
  const guess=w=>Math.min(28,w*52*RATE/100/DAY);
  /* The year as it stands: real hours for months that have finished and have figures, the guess for the rest. With no hours at all last year, the months before someone's first hours count as nothing, and so do finished months while there are none.
     set is what to type into RotaCloud: with what was carried over, rounded down to half a day so nobody is promised too much. */
  function allowance(h,w,fresh){ const y=h.start.slice(0,4), t=today(), done=y<t.slice(0,4)?12:y>t.slice(0,4)?0:+t.slice(5,7)-1, H=KEY.map(k=>mo(h,k).h), first=H.findIndex(n=>n>0); let real=0, n=0, hours=0; H.forEach((v,i)=>{ if(i<done&&v!=null){ hours+=v; real+=v; n++; } else if(!(fresh&&i<(first<0?done:first))) hours+=w*52/12; });
    const built=Math.min(28,hours*RATE/100/DAY), c=h.carried==null?0:h.carried; return {built,real,n,carried:c,set:Math.floor((built+c)*2+1e-9)/2}; }
  function estimate(y){
    const was=String(+y-1), by=el("select",null,[["","All of "+was],["6","The last 6 months of "+was]].map(([v,t])=>el("option",{value:v,text:t}))), box=el("div",{class:"sheet"}), L=listed(y).filter(h=>!fixed(h)&&!h.left), cols="minmax(0,1fr) 5.2rem 5rem", grid=n=>{ n.style.gridTemplateColumns=cols; return n; };
    const draw=()=>box.replaceChildren(...L.map(h=>{ const b=before(h), p=b&&!fixed(b)?pace(b,by.value==="6"):null, w=inp(p?r2(p.week):null,"Hours a week for "+h.name), out=el("b",{class:"num"}), why=el("span",{class:"small muted"}), look=()=>{ const n=num(w.value), good=n!==null&&n>=0&&n<=168, x=good?allowance(h,n,!p):null, o=h.carried==null?over(h):0; out.textContent=x?days2(x.set):"–";
        why.textContent=(p?f1(p.week*52/12)+" hours a month in "+was+(p.n<12&&by.value!=="6"||p.n<6?", from only "+p.n+(p.n===1?" month":" months"):"")+". ":"No hours in "+was+". Type what you expect. ")+(x?"Builds up about "+f2(x.built)+(x.n?", with "+f2(x.real)+" real hours so far":"")+(x.carried?", plus "+f2(x.carried)+" carried over":"")+". ":"")+(o>0?"The "+f2(o)+" left from "+was+" isn’t in this until you carry it over.":o<0?days2(-o)+" too many taken in "+was+", and not taken off this until you carry it over.":"")+(p&&mo(b,"12").h==null?" December "+was+" has no hours yet, so this comes out low.":""); }; w.addEventListener("input",look); look();
      out.style.textAlign="right"; why.style.gridColumn="1/-1"; return grid(el("div",{class:"holr"},el("b",{text:h.name}),w,out,why)); }));
    by.addEventListener("change",draw); draw();
    openDlg("Estimate "+y,[el("p",{class:"muted",text:"What to set as each person’s allowance in RotaCloud for "+y+", if their hours stay like "+was+". Come back at the end of each month: once a month’s hours are in, the real ones take the place of the guess. Nothing here is saved or changes anyone’s holiday."}),field("Based on",by),grid(el("div",{class:"holh"},["Name","Hours a week","Allowance"].map((t,i)=>el("span",{class:i?"r":"",text:t})))),box,el("p",{class:"small muted",text:"Hours a week × 52 × 12.07%, at 8 hours a day, up to 28 days, plus anything carried over. Rounded down to half a day, so nobody is promised too much. People on fixed hours or a salary aren’t here, because theirs is already set."})],[btnTo("Print",()=>window.print()),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true);
  }

  /* One month, everyone at once */
  function month(y){
    const C=crew(y), now=thisYear()===y?+today().slice(5,7):y<thisYear()?12:1, first=thisYear()===y&&+today().slice(8)<20&&now>1?now-1:now, sel=el("select",null,MONTHS.map((t,i)=>el("option",{value:KEY[i],text:t+" "+y,selected:i===first-1}))), box=el("div",{class:"sheet"}); let L=[], shown=KEY[first-1];
    const changed=()=>L.filter(x=>x.h.value.trim()!==x.h0||x.t.value.trim()!==x.t0), draw=()=>{ const k=shown=sel.value; L=C.filter(h=>!h.left||h.left>=y+"-"+k+"-01"||mo(h,k).h||mo(h,k).t).map(h=>{ const b=mo(h,k), a=inp(b.h,"Hours worked by "+h.name), fx=fixed(h), t=inp(b.t,"Days taken by "+h.name), out=el("span",{class:"small muted"}), look=()=>{ const n=num(a.value); out.textContent=fx?"Fixed hours or salary":n>0?"Builds up "+f2(n*RATE/100)+" hours, "+f2(n*RATE/100/DAY)+" days":""; }; a.addEventListener("input",look); look(); if(fx) a.hidden=true; return {p:h,h:a,t,out,h0:a.value,t0:t.value}; });
      box.replaceChildren(el("div",{class:"holh"},el("span",{text:"Name"}),el("span",{class:"r",text:"Hours"}),el("span",{class:"r",text:"Days off"})),...L.map(x=>el("div",{class:"holr"},el("span",null,el("b",{text:x.p.name}),x.out),fixed(x.p)?el("span"):x.h,x.t)),...(L.length?[]:[emptyRow("Nobody on the team yet.")])); };
    sel.addEventListener("change",()=>{ if(changed().length){ sel.value=shown; toast("Save this month first."); return; } draw(); }); draw();
    openDlg("Add a month",[field("Month",sel),el("p",{class:"small muted",text:"Hours are the hours really worked, from RotaCloud’s timesheets. Days off are days of holiday taken that month."}),box],[btnTo("Save",()=>{ const D=changed(), w=D.find(x=>bad(x.h)||bad(x.t)); if(w){ toast("Check the figures for "+w.p.name+"."); return; } if(!D.length){ toast("Nothing has changed."); return; }
      return send(D.map(x=>op(x.p,{whoId:x.p.id?undefined:x.p.whoId,year:y,...(!x.p.id&&fixed(x.p)?kindOf(x.p):{}),months:{[shown]:{h:num(x.h.value),t:num(x.t.value)}}})),"Saved for "+MONTHS[KEY.indexOf(shown)]); },true),cancelBtn()]);
  }
  function add(y){ const n=el("input",{type:"text",maxlength:"80",autocomplete:"off"}), on=S.team.filter(m=>m.role!=="Director"&&!inYear(y).some(h=>h.whoId===m.id)), p=el("select",null,el("option",{value:"",text:"Someone not on the team in HQ"}),on.map(m=>el("option",{value:m.id,text:m.name}))), nf=field("Their name",n), K=kindBox({how:"month"}), look=()=>{ nf.hidden=!!p.value; }; p.addEventListener("change",look); look();
    openDlg("Add someone to "+y,[field("Who",p),nf,K.node],[btnTo("Add",()=>{ if(!p.value&&!n.value.trim()){ toast("Type their name."); return; } if(K.wrong()){ toast(K.wrong()); return; } return send([op({},{whoId:p.value||undefined,name:n.value.trim(),year:y,...K.get()})],"Added"); },true),cancelBtn()]); }

  /* One person's whole year, laid out like the spreadsheet */
  function person(h){
    const y=h.start.slice(0,4), I=KEY.map((k,i)=>({k,h:inp(mo(h,k).h,"Hours worked in "+MONTHS[i]),t:inp(mo(h,k).t,"Days taken in "+MONTHS[i]),d:el("span",{class:"num"})})), car=inp(h.carried,"Days carried over"), lf=el("input",{type:"date",value:h.left||""}), notes=el("textarea",{maxlength:"600",rows:"2"}), total=el("div",{class:"holr holy holsum"}), foot=el("dl",{class:"foot"}), law=el("p",{class:"small muted"}), head=["Month","Hours","Builds up, days","Days off"].map((t,i)=>el("span",{class:i?"r":"",text:t})), K=kindBox(h,()=>look()); notes.value=h.notes||"";
    const before=inYear(String(+y-1)).find(x=>h.whoId?x.whoId===h.whoId:x.id===(h.id||"").replace(h.start,(+y-1)+"-01-01")), free=S.team.filter(m=>m.role!=="Director"&&!inYear(y).some(x=>x.whoId===m.id)), link=!h.whoId&&free.length?el("select",null,el("option",{value:"",text:"Not on the team in HQ"}),free.map(m=>el("option",{value:m.id,text:m.name}))):null;
    const get=()=>({...K.get(),start:h.start,left:lf.value,built:I.map(x=>({m:x.k,h:num(x.h.value),t:num(x.t.value)})),carried:num(car.value)||0}), look=()=>{ const fx=K.fixed(); [head[1],head[2]].forEach(n=>{ n.style.visibility=fx?"hidden":""; }); I.forEach(x=>{ const n=num(x.h.value); x.h.style.visibility=fx?"hidden":""; x.d.textContent=fx?"":n>0?f2(n*RATE/100/DAY):""; }); const s=sums(get());
      total.replaceChildren(el("span",{text:"Total"}),el("span",{class:"num",text:fx?"":f2(s.hours)}),el("span",{class:"num",text:fx?"":f2(s.days)}),el("span",{class:"num",text:f2(s.taken)}));
      foot.replaceChildren(...[fx?["For the year",days2(s.days)]:["Built up",f2(s.acc)+" hours, "+days2(s.days)],["Carried over",days2(get().carried)],["Taken",days2(s.taken)]].flatMap(([a,b])=>[el("dt",{text:a}),el("dd",{text:b})]),el("dt",{class:"big",text:"Left"}),el("dd",{class:"big",text:days2(s.left)+(fx?"":", "+f2(s.leftH)+" hours")}));
      law.textContent=fx?(s.notes.length?s.notes.join(". ")+". Bank holidays are included.":""):"Rounded each month the legal way, "+s.least+" hours were built up."; };
    I.forEach(x=>[x.h,x.t].forEach(n=>n.addEventListener("input",look))); [car,lf].forEach(n=>n.addEventListener("input",look)); look();
    openDlg(h.name+", "+y,[K.node,el("div",{class:"holh holy"},head),I.map((x,i)=>el("div",{class:"holr holy"},el("span",{text:MONTHS[i]}),x.h,x.d,x.t)),total,foot,law,
      el("div",{class:"two"},field("Days carried over from "+(+y-1),car),field("Last day, if they’ve finished",lf)),before&&el("p",{class:"small muted",text:"They had "+f2(sums(before).left)+" days left at the end of "+(+y-1)+"."}),link&&field("Who they are in HQ",link),field("Notes",notes)],
      [btnTo("Save",()=>{ const w=I.find(x=>bad(x.h)||bad(x.t)), c=car.value.trim(); if(w){ toast("Check the figures for "+MONTHS[I.indexOf(w)]+"."); return; } if(c&&num(c)===null){ toast("Check the days carried over."); return; } if(K.wrong()){ toast(K.wrong()); return; }
        return send([op(h,{whoId:h.id?link&&link.value||undefined:h.whoId,year:y,...K.get(),months:Object.fromEntries(I.map(x=>[x.k,{h:num(x.h.value),t:num(x.t.value)}])),carried:num(c),left:lf.value,notes:notes.value})],"Saved"); },true),btnTo("Print",()=>window.print()),
       h.id&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove "+h.name+"’s "+y+" holiday?","Holiday records have to be kept for 6 years, so only remove one made by mistake.","Remove it",async()=>{ if(await save([{op:"holDel",id:h.id}])) toast("Removed"); })}),cancelBtn()],true);
  }
  function paper(y){ openDlg("Holiday "+y,el("div",{class:"scroll"},el("table",{class:"figs"},el("thead",null,el("tr",null,["Name","Hours","Built up","Carried over","Taken","Left"].map((t,i)=>el("th",{class:i?"num":"",text:t})))),el("tbody",null,inYear(y).map(h=>{ const s=sums(h); return el("tr",null,el("td",{text:h.name}),[fixed(h)?"Fixed":f2(s.hours),f2(s.days),f2(h.carried||0),f2(s.taken),f2(s.left)].map(t=>el("td",{class:"num",text:t}))); })))),[btnTo("Print",()=>window.print(),true),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true); }

  /* ----- the old spreadsheet, read on this device ----- */
  const fail=t=>{ const e=new Error(t); e.plain=true; return e; };
  async function sheets(f){
    if(/\.numbers$/i.test(f.name)) throw fail("That’s the Numbers file. In Numbers choose File, Export To, Excel, and bring in that one."); if(f.size>2e7) throw fail("That file is too big.");
    const b=new Uint8Array(await f.arrayBuffer()); if(b[0]!==0x50||b[1]!==0x4b) throw fail("That isn’t an Excel file. It should end in .xlsx.");
    const z=await Hr.unzip(b,{includes:n=>/^xl\/(workbook\.xml|sharedStrings\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/.test(n)}), P=t=>new DOMParser().parseFromString(t||"<x/>","application/xml"), all=(n,t)=>[...n.getElementsByTagNameNS("*",t)]; if(!z["xl/workbook.xml"]) throw fail("That isn’t an Excel file. It should end in .xlsx.");
    const wb=P(z["xl/workbook.xml"]), rel=Object.fromEntries(all(P(z["xl/_rels/workbook.xml.rels"]),"Relationship").map(r=>[r.getAttribute("Id"),r.getAttribute("Target").replace(/^\/?(xl\/)?/,"xl/")])), str=all(P(z["xl/sharedStrings.xml"]),"si").map(s=>all(s,"t").map(t=>t.textContent).join("")), late=all(wb,"workbookPr").some(p=>/^(1|true)$/.test(p.getAttribute("date1904")||""));
    return all(wb,"sheet").map(s=>{ const g={}, x=P(z[rel[s.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id")]]);
      all(x,"c").forEach(c=>{ const v=all(c,"v")[0], t=c.getAttribute("t"), r=/^([A-Z]+)(\d+)$/.exec(c.getAttribute("r")||""); if(!r) return; const w=t==="inlineStr"?all(c,"t").map(q=>q.textContent).join(""):!v?"":t==="s"?str[+v.textContent]:v.textContent; if(w===""||w==null) return; (g[+r[2]]=g[+r[2]]||{})[r[1]]=t==="s"||t==="str"||t==="inlineStr"?String(w).trim():t==="e"?NaN:Number(w); });
      return {name:s.getAttribute("name").trim(),g,late}; });
  }
  /* Finds the months, hours and days taken on one sheet, and checks them against the sheet's own totals */
  function readSheet(s){
    const rows=Object.keys(s.g).map(Number).sort((a,b)=>a-b), top=rows.find(r=>Object.values(s.g[r]).some(v=>/^accrued$/i.test(v))); if(!top) return null;
    const at=re=>Object.keys(s.g[top]).find(c=>re.test(s.g[top][c])), H=at(/^accrued$/i), T=at(/^holiday taken$/i); if(!H||!T) return {name:s.name,bad:"its headings are different"};
    const which=v=>typeof v==="number"?new Date(Date.UTC(s.late?1904:1899,s.late?0:11,s.late?1:30)+v*864e5).getUTCMonth():MONTHS.findIndex(m=>m.slice(0,3).toLowerCase()===String(v||"").slice(0,3).toLowerCase()), months={}, odd=v=>v!==undefined&&!(typeof v==="number"&&v>=0);
    for(let i=0;i<12;i++){ const r=s.g[top+1+i]||{}; if(which(r.A)!==i) return {name:s.name,bad:"its months aren’t January to December"}; if(odd(r[H])||odd(r[T])) return {name:s.name,bad:MONTHS[i]+" has something that isn’t a number"}; if(r[H]||r[T]) months[KEY[i]]={h:r[H]?r2(r[H]):null,t:r[T]?r2(r[T]):null}; }
    const end=rows.find(r=>r>top+12&&/^total$/i.test(s.g[r].A)), x=sums({built:Object.values(months)}), near=(a,b)=>Math.abs((a||0)-b)<.011;
    if(!end) return {name:s.name,bad:"it has no Total row to check against"}; if(!near(s.g[end][H],x.hours)||!near(s.g[end][T],x.taken)) return {name:s.name,bad:"its months don’t add up to its own total"};
    return {name:s.name,months,x,empty:!Object.keys(months).length};
  }
  const plain=t=>t.toLowerCase().normalize("NFD").replace(/[^a-z ]/g,"").replace(/\s+/g," ").trim();
  /* A sheet called "Emily H" or "Emily" is matched only when one person fits */
  function match(name){ const n=plain(name), T=S.team.filter(m=>m.role!=="Director"), same=T.filter(m=>plain(m.name)===n); if(same.length===1) return same[0].id; const [a,b]=n.split(" "), L=T.filter(m=>{ const w=plain(m.name).split(" "); return w[0]===a&&(!b||(b.length<3&&(w[1]||"").startsWith(b[0]))); }); return L.length===1?L[0].id:""; }
  function bring(y0){
    const file=el("input",{type:"file",accept:".xlsx,.numbers"}), out=el("div",{"aria-live":"polite"}), yr=el("select",null,years().concat(years().includes(String(+thisYear()-1))?[]:[String(+thisYear()-1)]).map(k=>el("option",{value:k,text:k,selected:k===y0}))), go=btnTo("Bring them in",()=>run(),true); let L=[];
    const have=x=>{ const R=inYear(yr.value); return x.who.value?R.find(h=>h.whoId===x.who.value):R.find(h=>!h.whoId&&plain(h.name)===plain(x.name)); };
    const state=()=>{ const ids=L.filter(x=>x.on.checked&&x.who.value).map(x=>x.who.value), twice=ids.some((v,i)=>ids.indexOf(v)!==i); L.forEach(x=>{ x.say.textContent=f2(x.x.hours)+" hours, built up "+f2(x.x.days)+" days, taken "+f2(x.x.taken)+", left "+f2(x.x.left)+"."+(have(x)?" Replaces what’s here for "+yr.value+".":""); }); go.disabled=twice||!L.some(x=>x.on.checked); if(twice) toast("Two sheets are set to the same person."); };
    async function run(){ const D=L.filter(x=>x.on.checked); return send(D.map(x=>{ const h=have(x), months=Object.fromEntries(KEY.map(k=>[k,x.months[k]||{h:null,t:null}])); return op(h||{},{whoId:h?undefined:x.who.value||undefined,name:x.name,year:yr.value,months}); }),D.length+(D.length===1?" person":" people")+" brought in for "+yr.value); }
    file.addEventListener("change",async()=>{ const f=file.files[0]; L=[]; go.disabled=true; if(!f) return; out.replaceChildren(el("p",{class:"muted",text:"Reading it…"}));
      try{ const R=(await sheets(f)).map(readSheet).filter(Boolean), no=R.filter(r=>r.bad), gone=R.filter(r=>r.empty); L=R.filter(r=>!r.bad&&!r.empty); if(!L.length&&!no.length) throw fail("I couldn’t find any holiday sheets in that file."); const m=/(20\d\d)/.exec(f.name); if(m&&[...yr.options].some(o=>o.value===m[1])) yr.value=m[1];
        L.forEach(x=>{ x.on=el("input",{type:"checkbox",checked:true,"aria-label":"Bring in "+x.name}); x.who=el("select",{"aria-label":"Who "+x.name+" is"},el("option",{value:"",text:"Not on the team in HQ"}),S.team.filter(m=>m.role!=="Director").map(m=>el("option",{value:m.id,text:m.name}))); x.who.value=match(x.name); x.say=el("div",{class:"small muted wide"}); [x.on,x.who].forEach(n=>n.addEventListener("change",state)); });
        out.replaceChildren(...[no.length&&el("p",{class:"banner",text:"Left out: "+no.map(r=>r.name+", because "+r.bad).join("; ")+"."}),el("p",{text:L.length+(L.length===1?" person":" people")+" found. Each one’s months add up to the total on their own sheet."}),el("div",{class:"sheet"},L.map(x=>el("div",{class:"holin"},el("label",{class:"c"},x.on,el("b",{text:x.name})),x.who,x.say))),gone.length&&el("p",{class:"small muted",text:"Empty, so left out: "+gone.map(r=>r.name).join(", ")+"."})].filter(Boolean)); state(); }
      catch(e){ if(!e.plain) console.warn(e); out.replaceChildren(el("p",{class:"banner",text:e.plain?e.message:"That file couldn’t be read. In Numbers choose File, Export To, Excel, and try that one."})); } });
    yr.addEventListener("change",()=>{ if(L.length) state(); }); go.disabled=true;
    openDlg("Bring in a spreadsheet",[el("p",{class:"muted",text:"Pick your holiday spreadsheet as an Excel file, with one sheet for each person. It’s read on this device, and nothing is saved until you press the button."}),field("The file",file),field("Which year",yr),out],[go,cancelBtn()],true);
  }
  return {view,sums,pace,guess,allowance,left:h=>dayWord(sums(h).left),person,readSheet,sheets};
})();
