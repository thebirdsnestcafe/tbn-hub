"use strict";
/* ---- Emails that need a look, on one person's home page ----
   The server only sends this list to that one sign-in. The words come from other people's emails, so they are only ever set as plain text. */
const Mails=(()=>{
  const list=()=>(S.mails||{}).list, gone=i=>{ const d=list().done||{}; return Object.hasOwn(d,i.id)&&!(i.last>d[i.id]); };
  const row=i=>{ const late=i.by&&i.by<today(), safe=/^https:\/\/mail\.google\.com\/mail\//.test(i.link);
    return el("div",{class:"row req"},el("div",{class:"grow"},el("div",{class:"small muted",text:i.who}),el("div",{class:"label",text:figs()?i.what:String(i.what).replace(/£\s?[\d,.]*\d/g,"£•••")}),i.by&&el("div",{class:"small muted",text:(late?"Was due ":"By ")+shortDate(i.by)})),
      el("div",{class:"acts"},safe&&el("a",{class:"btn",href:i.link,target:"_blank",rel:"noopener noreferrer",text:"Open","aria-label":"Open the email from "+i.who}),el("button",{class:"btn ghost",type:"button",text:"Done","aria-label":"Done with the email from "+i.who,onclick:()=>save([{op:"mailDone",id:i.id}])}))); };
  function card(){
    const L=list(); if(!S.me||!S.me.hols||!L) return null;
    const on=(L.items||[]).filter(i=>!gone(i)), need=on.filter(i=>i.need).sort((a,b)=>(a.by||"9").localeCompare(b.by||"9")), know=on.filter(i=>!i.need), day=dayKey(new Date(L.at)), old=Date.now()-L.at>26*36e5;
    return el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"Emails that need you"}),need.length>0&&el("span",{class:"count",text:String(need.length)})),
      old&&el("div",{class:"in"},el("p",{class:"banner",text:"This list is from "+shortDate(day)+". No newer one has come in."})),
      need.length?need.map(row):emptyRow(old?"Nothing left on that list.":"Nothing needs you."),
      know.length>0&&el("details",{class:"more in","data-k":"mails"},el("summary",{text:"Good to know ("+know.length+")"}),know.map(row)));
  }
  return {card};
})();
