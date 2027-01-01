"use strict";
/* ---- Reviews: Google and TripAdvisor ----
   Directors only, and the server decides that. HQ writes a reply to start from and copies it. It never posts one.
   Which reviews mention an allergy or being ill is worked out here with the same words as src/reviews.js (test/reviews.test.js checks they match). */
const Reviews=(()=>{
  const ILL=/all?erg|anaph|epi[- ]?pen|intoleran|c(oe|eo|e)liac|gluten|lactose|\bnuts?\b|peanut|hazelnut|walnut|\bchok(e|ed|ing)\b|dairy[- ]free|reaction|asthma|throat|\bbreath(e|ing)?\b|poison|salmonella|\be\.? ?coli\b|\bill(ness)?\b|unwell|\bsick|vomit|nause|throwing up|threw up|diarr|diahr|diarea|diorrh|stomach|tummy|hospital|ambulance|\ba ?& ?e\b|swell|swollen|\bhives\b|\brash\b/i;
  const ill=d=>ILL.test(d.text||""), poor=d=>!d.stars||d.stars<4, may=()=>lvl()>=2&&!Look.on(), SRC=["Google","TripAdvisor"], CARD="Our card";
  const said=()=>Object.keys(S.says||{}).map(id=>{ const d=S.says[id]; return Object.assign({},d,{id,src:CARD,who:"",day:dayKey(new Date(d.at))}); });
  const all=()=>Object.keys(S.reviews||{}).map(id=>Object.assign({id},S.reviews[id])).concat(said()).sort((a,b)=>(!b.done&&ill(b)?1:0)-(!a.done&&ill(a)?1:0)||String(b.day).localeCompare(String(a.day))||b.at-a.at), waiting=()=>all().filter(d=>!d.done);
  const first=n=>String(n||"").trim().split(/\s+/)[0]||"", nStars=n=>n+(n===1?" star":" stars");
  const stars=n=>n?el("span",{class:"stars",role:"img","aria-label":n+" out of 5 stars",text:"★".repeat(n)+"☆".repeat(5-n)}):el("span",{class:"muted",text:"Stars not known"});
  const tag=d=>d.done?["ok",d.src===CARD?"Dealt with":"Answered"]:ill(d)?[poor(d)?"fail":"warn","Allergy, diet or illness"]:poor(d)?["fail",d.src===CARD?"Needs a look":"Needs a reply"]:["plain","New"];
  const meta=d=>[d.who,d.src,d.day&&niceDate(d.day)].filter(Boolean).join(" · ");
  /* A start, for a person to change. Nothing here says what happened, offers anything, or says a dish is free from something. */
  function draft(d){
    const hi=first(d.who), me=first(S.me.name);
    if(ill(d)&&poor(d)) return "Hello"+(hi?" "+hi:"")+", I’m so sorry to read this. We take it very seriously and I’m looking into it now. Please contact us directly so I can find out exactly what happened. "+me;
    if(poor(d)) return "Hello"+(hi?" "+hi:"")+", thank you for telling us, and I’m sorry it wasn’t better. I’ll talk it through with the team. I hope you’ll give us another go. "+me;
    return "Thank you"+(hi?" "+hi:"")+", that’s made our day. I’ll pass it on to the team. See you again soon. "+me;
  }
  const TREAT={ok:"Treat not used yet",used:"Treat used",ended:"Treat ran out"};
  function openCard(d){
    const [c,w]=tag(d), flip=async e=>{ const b=e.currentTarget; b.disabled=true; if(await save([{op:"sayDone",id:d.id,done:!d.done}])){ closeDlg(); toast(d.done?"Back to not dealt with":"Marked as dealt with"); } else b.disabled=false; };
    openDlg("Private feedback",[el("div",{class:"revtop"},stars(d.stars),el("span",{class:"tag "+c,text:w})),el("p",{class:"revtext",text:d.text||"No words, only stars."}),el("p",{class:"small muted",text:["From the menu card",niceDate(d.day),d.treat&&TREAT[d.treat]].filter(Boolean).join(" · ")}),
      may()&&!d.done&&ill(d)&&el("div",{class:"banner"},el("p",{text:"This mentions an allergy, a special diet or being ill. Find the order and check what went in the dish."}),btnTo("Add to Problems to fix",()=>problem(d),true)),
      d.email?el("div",null,el("p",null,el("b",{text:"Email: "}),el("span",{class:"revtext",text:d.email})),el("p",{class:"small muted",text:d.news?"They’re happy to get news and offers.":"Only for their treat and for answering them. They didn’t ask for news or offers."})):el("p",{class:"small muted",text:"They didn’t leave an email."})].filter(Boolean),
      [may()&&el("button",{class:"btn",type:"button",text:d.done?"Mark as not dealt with":"Mark as dealt with",onclick:flip}),d.email&&may()&&el("button",{class:"btn ghost",type:"button",text:"Copy email",onclick:()=>copyText(d.email,"Email copied")}),
       d.email&&may()&&el("button",{class:"btn quiet",type:"button",text:"Forget their email",onclick:()=>openDlg("Forget this email?",el("p",{text:"HQ takes "+d.email+" off everything they’ve sent. This can’t be undone. A treat code they already have still works."}),[el("button",{class:"btn danger",type:"button",text:"Forget it",onclick:async()=>{ if(await save([{op:"sayForget",id:d.id}])){ closeDlg(); toast("Email forgotten"); } }}),cancelBtn()])}),
       el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})].filter(Boolean));
  }
  const setDone=async(d,done,reply)=>{ const r=await save([{op:"reviewDone",id:d.id,done,reply}]); if(r) toast(done?"Marked as answered":"Back to not answered"); return !!r; };
  function problem(d){
    closeDlg(); problemDlg(); const f=[...document.querySelectorAll("#dlg input[type=text],#dlg textarea")]; if(f.length<2||!/problem/i.test(document.querySelector("#dlg h2,#dlg h3").textContent)) return;
    f[0].value=((d.src===CARD?"Customer feedback: ":d.src+" review: ")+(ill(d)?"allergy, diet or illness mentioned":"customer not happy")).slice(0,120); f[1].value=("They said: “"+(d.text||"").replace(/\s+/g," ").slice(0,300)+"”").slice(0,400); f[1].focus();
  }
  function open(id){
    const d=all().find(x=>x.id===id); if(!d) return toast("That review was removed."); if(d.src===CARD) return openCard(d); const t=el("textarea",{maxlength:"3000",rows:"6"}); t.value=d.reply||draft(d); const [c,w]=tag(d);
    openDlg("Review on "+d.src,[el("div",{class:"revtop"},stars(d.stars),el("span",{class:"tag "+c,text:w})),el("p",{class:"revtext",text:d.text||"No words, only stars."}),el("p",{class:"small muted",text:meta(d)}),
      may()&&!d.done&&ill(d)&&el("div",{class:"banner"},el("p",{text:"Before you reply, find the order and check what went in the dish."}),btnTo("Add to Problems to fix",()=>problem(d),true)),
      may()?field("Your reply",t):d.reply&&el("p",null,el("b",{text:"Reply: "}),d.reply),may()&&el("p",{class:"small muted",text:"HQ never posts this. Copy it, then paste it on "+d.src+"."})].filter(Boolean),
      [may()&&el("button",{class:"btn",type:"button",text:"Copy reply",onclick:()=>copyText(t.value.trim(),"Copied. Now paste it on "+d.src)}),d.link&&el("a",{class:"btn ghost",href:d.link,target:"_blank",rel:"noopener noreferrer",text:"Open "+d.src}),
       may()&&el("button",{class:"btn ghost",type:"button",text:d.done?"Mark as not answered":"Mark as answered",onclick:async e=>{ const b=e.currentTarget; b.disabled=true; if(await setDone(d,!d.done,t.value.trim())) closeDlg(); else b.disabled=false; }}),
       may()&&d.how==="typed"&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>openDlg("Remove this review?",el("p",{text:"It only goes from HQ, not from "+d.src+"."}),[el("button",{class:"btn danger",type:"button",text:"Remove",onclick:async()=>{ if(await save([{op:"reviewDel",id:d.id}])){ closeDlg(); toast("Removed"); } }}),cancelBtn()])}),
       el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})].filter(Boolean));
  }
  const pick=(name,L,on)=>{ let v=null; const box=el("div",{class:"chips",role:"group","aria-label":name}), draw=()=>box.replaceChildren(...L.map(([k,n,say])=>el("button",{class:"chip",type:"button","aria-pressed":String(v===k),"aria-label":say||n,text:n,onclick:()=>{ v=k; draw(); const b=box.querySelector('[aria-pressed="true"]'); if(b) b.focus(); }}))); draw(); return {box,get:()=>v}; };
  function add(){
    const src=pick("Where is it?",SRC.map(s=>[s,s])), st=pick("How many stars?",[1,2,3,4,5].map(n=>[n,n+" ★",nStars(n)])), who=el("input",{type:"text",maxlength:"80"}), t=el("textarea",{maxlength:"3000",rows:"4"}), day=el("input",{type:"date",value:today(),max:today()}), link=el("input",{type:"url",maxlength:"500"});
    openDlg("Add a review",[el("div",{class:"f"},el("span",{text:"Where is it?"}),src.box),el("div",{class:"f"},el("span",{text:"How many stars?"}),st.box),field("Their name",who),field("What it says",t),field("Date",day),field("Link to it (optional)",link)],
      [el("button",{class:"btn",type:"button",text:"Save review",onclick:async e=>{ if(!src.get()) return toast("Pick Google or TripAdvisor."); if(!st.get()) return toast("Pick how many stars."); const b=e.currentTarget; b.disabled=true;
        const r=await save([{op:"reviewAdd",data:{src:src.get(),stars:st.get(),who:who.value.trim(),text:t.value.trim(),day:day.value,link:link.value.trim()}}]); b.disabled=false; if(r){ closeDlg(); toast("Review saved"); } }}),cancelBtn()]);
  }
  const row=d=>{ const [c,w]=tag(d); return el("button",{class:"card revcard",type:"button",onclick:()=>open(d.id)},el("span",{class:"revtop"},stars(d.stars),el("span",{class:"tag "+c,text:w})),el("span",{class:"revtext cut",text:d.text||"No words, only stars."}),el("span",{class:"small muted",text:meta(d)})); };
  /* worked out from what is in HQ, and says so: it isn't the score Google or TripAdvisor shows */
  function tile(s,c){ const L=all().filter(d=>d.src===s), R=L.filter(d=>d.stars), a=R.length?R.reduce((n,d)=>n+d.stars,0)/R.length:0; return el("div",{class:"revtile "+c},el("span",{text:s}),el("b",{text:R.length?a.toFixed(1):"–"}),el("span",{class:"small",text:R.length?"out of 5, from "+R.length+" in HQ":"None in HQ yet"})); }
  function tell(){
    const sw=(k,n)=>{ const b=el("input",{type:"checkbox",checked:S.settings[k]!==false,disabled:!may(),onchange:async()=>{ b.disabled=true; const ok=await saveDoc("settings","main",{[k]:b.checked}); b.disabled=false; if(ok) toast("Saved"); else b.checked=!b.checked; }}); return el("label",{class:"c"},b,n); };
    return el("section",{class:"card revtell"},el("div",{class:"cardh"},el("h3",{text:"Email me about"})),sw("revPoor","Poor reviews, 1 to 3 stars"),sw("revGood","Good reviews, 4 and 5 stars"),sw("revCard","Private feedback from our card"),el("p",{class:"small muted",text:"Anything that mentions an allergy, a special diet or being ill is always emailed."}),
      !S.settings.alertsOn&&el("p",{class:"small",text:"Email alerts are off for the whole of HQ, so none of these will be sent. Turn them on in Settings, Email alerts."}));
  }
  function view(){
    const f=["","open",...SRC,CARD].includes(S.cat)?S.cat:"", L=all().filter(d=>!f||(f==="open"?!d.done:d.src===f)), n=waiting().length;
    return [el("h2",{text:"Reviews"}),el("p",{class:"muted",text:"What people say about us on Google, TripAdvisor and our own card."}),el("div",{class:"revtiles"},tile("Google","a"),tile("TripAdvisor","b")),may()&&el("div",{class:"bar"},btnTo("Add a review",add,true),btnTo("Menu card and treats",Treats.setup)),
      pickChips([["","All"],["open","Not answered"+(n?" ("+n+")":"")],...SRC.map(s=>[s,s]),...(said().length||S.cat===CARD?[[CARD,CARD]]:[])]),el("div",{class:"revlist"},L.length?L.map(row):emptyRow(f==="open"?"Every review has been answered.":"No reviews here yet.")),tell()];
  }
  return {view,waiting,said,ill,poor,open,nStars,ILL};
})();
