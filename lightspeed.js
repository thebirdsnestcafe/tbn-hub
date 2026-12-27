/* Reads Lightspeed K-Series exports (Receipt Report and Line transactions, both CSV) and turns them into one row of totals per day.
   Works the same in the browser and in Google Apps Script. Names of staff and customers, bill numbers and payment references are never kept.
   Money is added up in whole pence. Sales before VAT are added line by line and rounded once a day, which is how Lightspeed’s own business report does it. */
var LightspeedSales=(function(){
  var NEED_R=["Date","Mode","Account","Total","Covers","Type","Canceled","PeriodId"], NEED_T=["Date","Mode","Account","Type","Qty","FinalPrice","PreTax","Discount","Item","PeriodId"];
  var KNOWN_R=["SALE","SPLIT","TRANSFER","FLOAT","VOID","RECALL"], KNOWN_T=["SALE","SPLIT","TRANSFER","VOID","FOREIGN","UPDATE","RECALL","TRANSITORY_COMP","TRANSITORY_OPEN"];
  function Problem(m){ this.message=m; this.oops=true; }
  function rows(text){
    text=String(text||"").replace(/^\uFEFF/,""); var out=[],r=[],c="",q=false,i,ch;
    for(i=0;i<text.length;i++){ ch=text.charAt(i);
      if(q){ if(ch==='"'){ if(text.charAt(i+1)==='"'){ c+='"'; i++; } else q=false; } else c+=ch; }
      else if(ch==='"') q=true; else if(ch===","){ r.push(c); c=""; }
      else if(ch==="\n"){ r.push(c); out.push(r); r=[]; c=""; } else if(ch!=="\r") c+=ch; }
    if(q) throw new Problem("That file is cut short. Export it again.");
    if(c||r.length){ r.push(c); out.push(r); }
    return out;
  }
  function table(text,need,what){
    var a=rows(text), h=a.shift()||[], at={}; h.forEach(function(k,i){ at[k.trim()]=i; });
    var miss=need.filter(function(k){ return !(k in at); }); if(miss.length) throw new Problem("That doesn’t look like the "+what+" file. Missing: "+miss.join(", ")+".");
    return a.filter(function(r){ return r.length>1; }).map(function(r,i){ if(r.length!==h.length) throw new Problem("Line "+(i+2)+" of the "+what+" file is damaged. Export it again."); return function(k){ return r[at[k]]; }; });
  }
  function number(v,k){ v=String(v).trim(); var n=v===""?NaN:Number(v); if(!isFinite(n)) throw new Problem("There is an amount that can’t be read under "+k+"."); return n; }
  function pence(f,k){ return Math.round(number(f(k),k)*100); }
  function dayOf(v){ var m=/^(\d\d)\/(\d\d)\/(\d\d) \d\d:\d\d/.exec(v); if(!m||+m[2]>12||+m[1]>31) throw new Problem("There is a date that can’t be read: "+String(v).slice(0,20)); return "20"+m[3]+"-"+m[2]+"-"+m[1]; }
  function odd(list,known,type){ if(known.indexOf(type)<0&&list.indexOf(type)<0) list.push(type); }
  function money(p){ return (p<0?"-":"")+"£"+(Math.abs(p)/100).toFixed(2); }
  /* Sales with VAT by the hour each line was rung in. */
  function hoursOf(h){ var o={}; Object.keys(h).forEach(function(k){ if(h[k]) o[k]=h[k]/100; }); return o; }
  /* Lightspeed numbers the lines of each trading period 1, 2, 3… A gap means part of the file is missing. */
  function noGaps(list,what){
    var P={}; list.forEach(function(f){ var m=/^(.+)\.(\d+)$/.exec(f("PeriodId")); if(!m) throw new Problem("The "+what+" file has a line without a number. Export it again."); (P[m[1]]||(P[m[1]]={}))[m[2]]=dayOf(f("Date")); });
    Object.keys(P).forEach(function(k){ var n=Object.keys(P[k]).map(Number), lo=Math.min.apply(null,n), hi=Math.max.apply(null,n); if(hi-lo+1!==n.length) throw new Problem("Part of the "+what+" file is missing around "+P[k][lo]+". Export it again."); });
  }
  /* today: yyyy-mm-dd. Today is left out because it isn't finished. */
  function read(receipts,lines,today){
    var R=table(receipts,NEED_R,"receipts"), T=table(lines,NEED_T,"transactions"), D={}, bills={}, warn=[], oddR=[], oddT=[], training=0;
    function at(day){ return D[day]||(D[day]={r:0,net:0,t:0,disc:0,ref:0,cov:0,bills:0,orders:0,hours:{},items:{}}); }
    function bill(day,b,p){ var m=bills[day]||(bills[day]={}); m[b]=(m[b]||0)+p; }
    noGaps(R,"receipts"); noGaps(T,"transactions");
    R.forEach(function(f){
      if(f("Mode")!=="Prod"){ training++; return; } odd(oddR,KNOWN_R,f("Type")); if(f("Type")==="FLOAT") return;
      var day=dayOf(f("Date")), d=at(day), tot=pence(f,"Total"); d.r+=tot; d.cov+=number(f("Covers"),"Covers");
      if(tot<0) d.ref-=tot; if(tot>0) d.bills++; if(f("Type")==="SALE") d.orders++; bill(day,f("Account"),-tot);
    });
    T.forEach(function(f){
      if(f("Mode")!=="Prod") return; odd(oddT,KNOWN_T,f("Type"));
      var day=dayOf(f("Date")), d=at(day), p=pence(f,"FinalPrice"), n=f("Item").trim(), h=+f("Date").slice(9,11); d.t+=p; d.hours[h]=(d.hours[h]||0)+p; d.net+=number(f("PreTax"),"PreTax")*100; d.disc+=pence(f,"Discount"); bill(day,f("Account"),p);
      if(!n) n="(no name)"; var k="k"+n, i=d.items[k]||(d.items[k]={n:n,q:0,t:0}); i.q+=number(f("Qty"),"Qty"); i.t+=p;
    });
    if(oddR.length||oddT.length) warn.push("New kinds of line, not seen before: "+oddR.concat(oddT).join(", ")+". Check these days against Lightspeed.");
    /* A bill left unpaid at closing is carried to a later day. Lightspeed’s business report counts it on the day it was rung in, so the transactions file decides the day’s sales.
       Only a few such bills are believable, and one carried in the middle of the period has to be cleared again within it. Anything else means the files don’t match. */
    var bad=[], days=[], moved=[], left=0, all=Object.keys(D).sort(), edge=false;
    all.forEach(function(day,n){
      var d=D[day], open=Object.keys(bills[day]||{}).filter(function(b){ return bills[day][b]; }).length, say=day+" ("+money(d.r)+" and "+money(d.t)+")";
      if(open>2) bad.push(say); else if(open){ moved.push([say,day]); left+=d.t-d.r; if(d.t!==d.r&&(n===0||n===all.length-1)) edge=true; }
      d.net=Math.round(d.net+(d.net<0?-1e-6:1e-6)); if(today&&day>=today) return; if(!d.t&&!d.r) return; /* closed days get no row, so they never look like a £0 day, even if something was rung in and taken off again */
      days.push({day:day,gross:d.t/100,net:d.net/100,vat:(d.t-d.net)/100,discounts:d.disc/100,refunds:d.ref/100,covers:Math.round(d.cov),bills:d.bills,orders:d.orders,hours:hoursOf(d.hours),
        items:Object.keys(d.items).map(function(k){ var i=d.items[k]; return {n:i.n.slice(0,120),q:Math.round(i.q*100)/100,t:i.t/100}; }).filter(function(i){ return i.q||i.t; }).sort(function(a,b){ return b.t-a.t||b.q-a.q||(a.n<b.n?-1:1); })});
    });
    if(left&&!edge) bad=bad.concat(moved.map(function(m){ return m[0]; }));
    if(bad.length) throw new Problem("The two files don’t agree, so nothing was imported. Check both cover the same dates: "+bad.slice(0,5).join("; ")+(bad.length>5?" and "+(bad.length-5)+" more":"")+".");
    moved=moved.filter(function(m){ return !(today&&m[1]>=today); }); if(moved.length) warn.push("A bill was left unpaid at closing and carried to another day, so money taken and sales differ on: "+moved.map(function(m){ return m[0]; }).join("; ")+". Sales are counted on the day they were rung in, as Lightspeed does.");
    if(training) warn.push(training+" training receipts were left out.");
    return {days:days,warnings:warn};
  }
  return {read:read};
})();
if(typeof module!=="undefined") module.exports=LightspeedSales;
