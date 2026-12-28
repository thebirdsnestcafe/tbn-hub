"use strict";
/* ---- Insurance: the café's cover in one place, for directors ----
   The certificates are kept with everything else in Documents (files.js). This page only picks them out. */
const Insure=(()=>{
  const cover=f=>f.group==="Policies and insurance"&&/insur|liabilit/i.test(f.name), none=f=>f.missing&&!f.who;
  function view(){
    const L=fileList().sort((a,b)=>none(a)-none(b)||Docs.byDate(a,b)), shared=L.filter(cover), own=L.filter(f=>f.group===Docs.OWN), all=shared.concat(own).filter(f=>!f.missing), out=all.filter(f=>Docs.rank(f)===0), bare=all.filter(f=>!(f.kept||[]).some(k=>k.name)&&!f.link&&f.id!=="md_public"); /* public liability is proved by the membership certificates */
    return [el("h2",{text:"Insurance"}),
      out.length?el("p",{class:"banner",text:"Out of date: "+out.map(f=>f.name).join(", ")+". Add the new certificate as soon as you have it."}):null,
      bare.length?el("p",{class:"banner",text:"The dates are in, but there’s no copy yet for: "+bare.map(f=>f.name).join(", ")+"."}):null,
      el("p",{class:"muted",text:"HQ reminds you here, on the dashboard and on the bell from 60 days before each one runs out. Emails go to the café’s alert address 60, 30 and 7 days before, and on the day."}),
      el("div",{class:"bar"},btnTo("Add a certificate",()=>Docs.editDlg(null,Docs.OWN),true)),
      section("Insurance",shared.length,shared.map(Docs.row),"None yet."),
      el("p",{class:"small muted",text:"Chefs and managers can open these too, under Documents. By law, staff must be able to see the employers’ liability certificate."}),
      section("Directors only",own.length,own.map(Docs.row),"None yet."),
      el("p",{class:"small muted",text:"Only directors can open these, or see that they’re here."})];
  }
  return {view};
})();
