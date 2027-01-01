/* ---- What an inspector asks for ----
   Used by the EHO inspection page and by Google, so the page, the monthly PDF and its email always agree.
   D holds plain lists: today, plan, files, gear, suppliers [{name,contact}], team, training {id:{foodHygiene,allergen}}, dishes [{name,checked}], open (actions not sorted), unclosed (days not signed). */
var Inspect=(function(){
  var GROUPS=["Risk assessments","Servicing and tests","Inspections and certificates","Training","Policies and insurance","Licences and registrations"];
  var NOT_FOOD={md_ico:1,md_music:1,md_contents:1,md_public:1,md_firstaid:1,nf7:1,nf11:1}; /* kept in Documents, but not for this inspector */
  var SOON=60, PROBE_DAYS=31; /* the official guide says to follow the maker, or check about once a month */
  function daysApart(a,b){ var n=function(k){ var p=k.split("-"); return Date.UTC(+p[0],p[1]-1,+p[2])/864e5; }; return n(b)-n(a); }
  var list=function(a){ return a.length<3?a.join(" and "):a.slice(0,-1).join(", ")+" and "+a[a.length-1]; };
  var some=function(a,n){ return a.length>n?a.slice(0,n).join(", ")+" and "+(a.length-n)+" more":list(a); };
  var count=function(n,one,many){ return n+" "+(n===1?one:many); };
  function forInspector(f){ return GROUPS.indexOf(f.group)>=0&&!NOT_FOOD[f.id]; }
  function stored(f){ return f.stored===true||(f.kept||[]).some(function(k){ return k.name||k.paper; })||/^https:\/\//.test(f.link||""); }
  /* gone: nothing there. out: past its date. bare: a date or a tick, but nothing to show anyone. */
  function docState(f,today){ if(f.missing) return f.who?"theirs":f.law==="ask"?"ask":"gone"; if(f.expires&&f.expires<today) return "out"; return stored(f)?"ok":"bare"; }
  var sameName=function(doc,name){ return doc.toLowerCase().indexOf(name.toLowerCase())>=0; };
  /* The date on a person's profile, or on a certificate in Documents that has their name on it, whichever is later. "yes" is a certificate with no end date. */
  function trained(D,m,what){ var t=(D.training||{})[m.id]||{}, d=t[what]||"", re=what==="allergen"?/allergen/i:/hygiene|food safety/i; D.files.forEach(function(f){ if(f.group!=="Training"||f.missing||!re.test(f.name)||!sameName(f.name,m.name)) return; if(!f.expires) d=d||"yes"; else if(d==="yes"||f.expires>d) d=f.expires; }); return d; }
  function probes(D){ return D.gear.filter(function(g){ return g.kind==="probe"&&!g.off; }).map(function(g){ return {name:g.name,last:(g.log||[]).filter(function(e){ return e.kind==="probe"; }).sort(function(a,b){ return b.day.localeCompare(a.day); })[0]||null}; }); }

  /* The list on the page: s is ok, warn or fail, say is what's there or missing, go is where to put it right. */
  function ready(D){
    var out=[], t=D.today, add=function(k,name,s,say,go,act){ out.push({k:k,name:name,s:s,say:say,go:go,act:act}); };
    var main=D.plan.filter(function(p){ return p.id==="main"; })[0]||{}, steps=D.plan.filter(function(p){ return p.id!=="main"; }), asks=steps.reduce(function(n,p){ return n+(p.ask||[]).filter(function(q){ return !q.a; }).length; },0);
    if(!steps.length) add("plan","Food safety plan","fail","There isn’t one in HQ yet.",["kitchen","plan"],"Open the plan");
    else if(!main.ok) add("plan","Food safety plan","fail","Still a draft."+(asks?" "+count(asks,"question needs","questions need")+" your answer, then a director approves it.":" A director needs to approve it."),["kitchen","plan"],"Finish the plan");
    else if(main.review&&main.review<t) add("plan","Food safety plan","warn","Its review is overdue. Read it through and approve it again.",["kitchen","plan"],"Review the plan");
    else add("plan","Food safety plan","ok","Approved by "+main.okBy+".",["kitchen","plan"],"Open");
    GROUPS.forEach(function(g){
      if(g==="Training") return; var F=D.files.filter(function(f){ return f.group===g&&forInspector(f); }), by={}, must=false; if(!F.length) return; F.forEach(function(f){ var s=docState(f,t); (by[s]=by[s]||[]).push(f.name); if(s==="out"||s==="gone"&&(!f.law||f.law==="law")) must=true; });
      var soon=F.filter(function(f){ return !f.missing&&f.expires&&f.expires>=t&&daysApart(t,f.expires)<=SOON; }).map(function(f){ return f.name; }), say=[]; if(by.out) say.push("Out of date: "+some(by.out,4)+"."); if(by.gone) say.push("Nothing on file: "+some(by.gone,4)+"."); if(soon.length) say.push("Due or runs out within 60 days: "+some(soon,4)+"."); if(by.bare) say.push("No copy added: "+some(by.bare,4)+"."); if(by.ask) say.push("Check if you need: "+some(by.ask,4)+".");
      add("docs-"+g,g,must?"fail":say.length?"warn":"ok",say.join(" ")||count(F.length,"document","documents")+" ready to show.",["biz","files"],say.length?"Add documents":"Open"); });
    [["foodHygiene","Food hygiene training","food hygiene"],["allergen","Allergen training","allergen training"]].forEach(function(w){ var none=[], old=[], near=[]; D.team.forEach(function(m){ var d=trained(D,m,w[0]); if(!d) none.push(m.name); else if(d!=="yes"&&d<t) old.push(m.name); else if(d!=="yes"&&daysApart(t,d)<=SOON) near.push(m.name); });
      var say=[]; if(!D.team.length) say.push("Nobody is on the team yet."); if(old.length) say.push("Run out: "+some(old,5)+"."); if(near.length) say.push("Runs out within 60 days: "+some(near,5)+"."); if(none.length) say.push("No date for: "+some(none,5)+"."); add(w[0],w[1],none.length||!D.team.length?"fail":old.length||near.length?"warn":"ok",say.join(" ")||"A date for everyone.",["biz","files"],say.length?"Add certificates":"Open"); });
    var P=probes(D), never=P.filter(function(p){ return !p.last; }), out1=P.filter(function(p){ return p.last&&!p.last.ok; }), late=P.filter(function(p){ return p.last&&p.last.ok&&daysApart(p.last.day,t)>PROBE_DAYS; }), nm=function(L){ return some(L.map(function(p){ return p.name; }),4); }, ps=[];
    if(!P.length) ps.push("No probe has been added, so there are no checks to show."); if(out1.length) ps.push("Failed its last check: "+nm(out1)+"."); if(never.length) ps.push("Never checked: "+nm(never)+"."); if(late.length) ps.push("Not checked in the last month: "+nm(late)+".");
    add("probe","Probe checks in ice and boiling water",!P.length||out1.length||never.length?"fail":late.length?"warn":"ok",ps.join(" ")||"Every probe was checked in the last month and is accurate.",["kitchen","gear"],P.length?(ps.length?"Check the probe":"Open"):"Add a probe");
    var G=D.gear.filter(function(g){ return g.kind!=="probe"&&!g.off; }), due=G.filter(function(g){ return g.due&&g.due<t; }).map(function(g){ return g.name; }); add("gear","Equipment services and repairs",due.length?"fail":G.length?"ok":"warn",due.length?"Service overdue: "+some(due,4)+".":G.length?count(G.length,"item","items")+" in the equipment log.":"The equipment log is empty.",["kitchen","gear"],G.length?"Open":"Add equipment");
    var bare=D.suppliers.filter(function(s){ return !s.contact; }).map(function(s){ return s.name; }); add("suppliers","Supplier list",!D.suppliers.length?"fail":bare.length?"warn":"ok",!D.suppliers.length?"No suppliers yet.":bare.length?"The rules ask for each supplier’s name and address. No contact details for: "+some(bare,5)+".":count(D.suppliers.length,"supplier","suppliers")+" with contact details. Check that each one has an address.",["stock","suppliers"],bare.length||!D.suppliers.length?"Add details":"Open");
    var un=D.dishes.filter(function(x){ return !x.checked; }).length; add("allergens","Allergens on the menu",!D.dishes.length||un?"fail":"ok",!D.dishes.length?"No dishes are on the menu in HQ.":un?un+" of "+count(D.dishes.length,"dish","dishes")+" not checked against the labels yet.":"All "+D.dishes.length+" checked against the labels.",["kitchen","allergens"],un?"Check allergens":"Open");
    if(D.unclosed!=null) add("days","Days signed off, last 4 weeks",D.unclosed?"warn":"ok",D.unclosed?count(D.unclosed,"day with records wasn’t","days with records weren’t")+" signed off.":"Every day with records is signed.",["kitchen","today"],"Open the checks");
    if(D.open!=null) add("open","Problems still to sort",D.open?"warn":"ok",D.open?count(D.open,"problem is","problems are")+" still open.":"None open.",["kitchen","log"],"Open the log book");
    return out;
  }

  /* ----- the extra pages in the PDF. d is the sheet that report.js draws on. ----- */
  function records(d,D,o){
    var M=40, t=D.today, day=o.day, ran=function(k){ return day(k)+(k<t?" (run out)":""); };
    d.page(null); d.y+=14; d.text("Documents, training and suppliers",M,d.y+4,16,true); d.y+=14;
    var F=D.files.filter(function(f){ return forInspector(f)&&!f.missing; }).sort(function(a,b){ return GROUPS.indexOf(a.group)-GROUPS.indexOf(b.group)||a.name.localeCompare(b.name); });
    d.title("Documents on file"); if(F.length) d.table([["Document",265],["Kind",125],["Runs out, or next due",125]],F.map(function(f){ return [f.name,f.group,f.expires?ran(f.expires):"No end date"]; })); else d.para("None yet.",{x:M+8});
    d.title("Team training"); if(D.team.length) d.table([["Name",195],["Food hygiene",160],["Allergens",160]],D.team.map(function(m){ var v=function(w){ var x=trained(D,m,w); return !x?"No date in HQ":x==="yes"?"Certificate on file":(x<t?"Ran out ":"In date until ")+day(x); }; return [m.name,v("foodHygiene"),v("allergen")]; }));
    d.title("Suppliers","Invoices are kept in HQ and can be shown on request."); if(D.suppliers.length) d.table([["Supplier",195],["Contact details",320]],D.suppliers.map(function(s){ return [s.name,s.contact||"Not in HQ yet"]; })); else d.para("None in HQ yet.",{x:M+8});
    var within=function(k){ return k>=o.from&&k<=o.to; }, pr=[], work=[]; D.gear.forEach(function(g){ (g.log||[]).forEach(function(e){ if(!within(e.day)) return; if(e.kind==="probe") pr.push([e.day,{bad:!e.ok,cells:[g.name,day(e.day),o.deg(e.ice),e.boil==null?"Not taken":o.deg(e.boil),(e.ok?"Accurate":"Out")+", "+e.by],note:e.text||""}]); else if(e.kind!=="note") work.push([e.day,{cells:[g.name,{service:"Service",repair:"Repair",fault:"Fault"}[e.kind]||"",day(e.day)],note:e.text||""}]); }); });
    var rows=function(L){ return L.sort(function(a,b){ return a[0].localeCompare(b[0]); }).map(function(x){ return x[1]; }); };
    d.title("Probe thermometer checks","Iced water −1 to 1°C. Boiling water 99 to 101°C."); if(pr.length) d.table([["Probe",155],["Date",90],["Iced",70],["Boiling",70],["Result",130]],rows(pr)); else d.para("None recorded between these dates.",{x:M+8});
    d.title("Equipment services and repairs"); if(work.length) d.table([["Equipment",255],["What",110],["Date",150]],rows(work)); else d.para("None recorded between these dates.",{x:M+8});
    d.title("Pests"); if(o.pests.length) d.table([["What was seen",325],["Date",190]],o.pests.map(function(p){ return {cells:[p.label,day(p.day)+", "+p.by],note:(p.action?"What was done: "+p.action:"")+(p.open?" Still open.":"")}; })); else d.para("No sightings recorded between these dates.",{x:M+8});
  }
  function plan(d,D,o){
    var M=40, main=D.plan.filter(function(p){ return p.id==="main"; })[0]||{}, steps=D.plan.filter(function(p){ return p.id!=="main"; }).sort(function(a,b){ return a.n-b.n; }); if(!steps.length) return;
    d.page(null); d.y+=14; d.text("Food safety plan",M,d.y+4,16,true); d.y+=12;
    if(main.ok) d.para("Approved by "+main.okBy+" on "+o.day(o.dayOf(main.okAt))+". To be looked at again by "+o.day(main.review)+"."); else d.para("DRAFT. This plan has not been approved yet.",{bold:true,col:"0.66 0.21 0.15"});
    steps.forEach(function(p){ d.need(80); d.title(p.step+(p.crit?" (critical step)":"")); d.y+=2;
      [["hazard","What could go wrong"],["control","What we do"],["limit","The limit"],["watch","How we check"],["fix","If it goes wrong"],["record","Where it’s written down"]].forEach(function(c){ if(p[c[0]]) d.para((p.part==="about"?"":c[1]+": ")+p[c[0]],{x:M+8,after:1}); });
      (p.ask||[]).forEach(function(q){ if(q.a) d.para(q.q+" "+q.a,{x:M+8,after:1}); }); d.y+=4; });
  }
  /* the same three sums on both sides */
  function suppliers(docs,ingredients){ var by={}; ingredients.forEach(function(i){ if(i.supplier&&i.use!==false&&!/^manual entry$/i.test(i.supplier)) by[i.supplier]=by[i.supplier]||{name:i.supplier,contact:""}; }); docs.forEach(function(s){ if(s.name) by[s.name]={name:s.name,contact:s.contact||""}; }); return Object.keys(by).sort().map(function(k){ return by[k]; }); }
  function eachEntry(days,fn){ Object.keys(days).forEach(function(k){ var e=(days[k]||{}).entries||{}; Object.keys(e).forEach(function(id){ if(e[id]) fn(k,e[id]); }); }); }
  function unsigned(days,closed,from,today){ var hit={}; eachEntry(days,function(k,e){ if(k>=from&&k<today&&!closed[k]&&["clock","prep","waste"].indexOf(e.kind)<0) hit[k]=1; }); return Object.keys(hit).length; }
  function open(days){ var n=0; eachEntry(days,function(k,e){ if(e.resolved===false) n++; }); return n; }
  return {suppliers:suppliers,unsigned:unsigned,open:open,ready:ready,records:records,plan:plan,forInspector:forInspector,stored:stored};
})();
