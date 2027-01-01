"use strict";
/* ---- Sage's payroll report ----
   Reads the Management Report for one weekly pay run, on this device. Take-home pay and what each person earns or is taxed never leave it: what goes to HQ is the week's totals (pay, National Insurance, pension and what the whole run owes HMRC) and the directors' part of the first three.
   The cost is everything paid, plus the employer's National Insurance and pension. Sage's own "Total Cost" leaves out untaxed payments, so it can be a little lower. */
const Sage=(()=>{
  const fail=t=>{ const e=new Error(t); e.plain=true; return e; }, p2=n=>Math.round(n*100)/100, near=(a,b)=>Math.abs(a-b)<.006, NUM=/^-?[\d,]+\.\d\d$/, words=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z]+/g," ").trim().split(" ");
  const AGAIN=" Download the Management Report from Sage again, or type the figures in instead.";
  /* A row is a name and then its figures. A long name carries on by itself on the next row. */
  function section(pages,no,cols){ const rows=[]; let on=false, done=false, tot=null;
    pages.forEach(P=>{ let open=null; P.forEach(r=>{ const t=r[0].trim(), s=/^Section (\d+) - /.exec(t); if(s){ on=+s[1]===no&&!done; open=null; return; } if(!on||done) return;
      const c=t.split(/\s+/); let n=[]; while(c.length&&(NUM.test(c[c.length-1])||c[c.length-1]==="-")&&n.length<cols){ const v=c.pop(); n.unshift(v==="-"?0:+v.replace(/,/g,"")); } const name=c.join(" ");
      if(n.length===cols&&name==="Totals"){ tot=n; done=true; } else if(n.length===cols&&name){ open={n:name,v:n}; rows.push(open); } else if(!n.length&&open&&r[1]===1&&name.length<40&&!/\d/.test(name)) open.n+=(/-$/.test(open.n)?"":" ")+name; else open=null; }); });
    return tot&&{rows,tot,adds:tot.every((v,i)=>near(v,rows.reduce((s,r)=>s+r.v[i],0)))}; }
  function read(pages){
    const all=pages.map(p=>p.map(r=>r[0]).join("\n")).join("\n"), run=/Pay Run\s*:\s*(\d+)/i.exec(all), day=/Pay Date\s*:\s*(\d{1,2}) ([A-Z][a-z]{2})[a-z]* (20\d\d)/.exec(all); if(!run&&!/^Section 4 - Employer Costs/m.test(all)) return null;
    if(!/^Section 4 - Employer Costs/m.test(all)) throw fail("That’s from Sage, but it isn’t the Management Report. Download that one for the same pay run."); if(!/Weekly Pay Run/i.test(all)||!run||!day) throw fail("That report isn’t for one weekly pay run.");
    const m="JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(day[2])/3, date=day[3]+"-"+String(m+1).padStart(2,"0")+"-"+day[1].padStart(2,"0"), S1=section(pages,1,11), S2=section(pages,2,2), S4=section(pages,4,5); if(m<0||m%1||+run[1]<1||+run[1]>53) throw fail("HQ can’t read the date on that report."+AGAIN);
    if(!S4||!S4.adds||!near(S4.tot[4],S4.tot[0]+S4.tot[1]+S4.tot[2]+S4.tot[3])||S4.tot.some(v=>v<0)) throw fail("The employer costs on that report don’t add up, so HQ hasn’t used them."+AGAIN);
    /* what was really paid: take-home pay with everything taken off it put back. The list of payments should say the same, give or take sick pay and the like, which has its own column. */
    const paid=S1&&S1.adds?p2(S1.tot[10]+S1.tot.slice(4,10).reduce((s,v)=>s+v,0)):null, list=S2&&S2.adds?S2.tot[1]:null; if(paid===null||list===null||!near(paid,list)&&!near(paid,list+S1.tot[2])) throw fail("The payments on that report don’t add up, so HQ hasn’t used them."+AGAIN);
    if(paid<S4.tot[0]-.006) throw fail("The payments on that report don’t match its employer costs, so HQ hasn’t used them."+AGAIN);
    /* each person's untaxed payments are only in the first table */
    const extra=p2(paid-S4.tot[0]), key=s=>words(s).join(""), own=S4.rows.map(r=>{ const L=S1.rows.filter(q=>key(q.n)===key(r.n)); return L.length===1?p2(L[0].v.slice(4).reduce((s,v)=>s+v,0)):extra?null:r.v[0]; }); if(own.includes(null)) throw fail("HQ can’t match up the names in that report’s two tables."+AGAIN);
    return {run:+run[1],date,pay:paid,ni:p2(S4.tot[2]+S4.tot[3]),pen:S4.tot[1],hmrc:p2(S1.tot[5]+S1.tot[6]+S1.tot[7]+S4.tot[2]+S4.tot[3]),extra,staff:S4.rows.map((r,i)=>({n:r.n,pay:own[i],pen:r.v[1],ni:p2(r.v[2]+r.v[3])}))};
  }
  /* null if it isn't from Sage at all */
  async function from(f){ if(f.size>2e7) return null; let P; try{ P=PdfText.pages(new Uint8Array(await f.arrayBuffer())); }catch(e){ return null; } return read(P); }
  /* Payroll often has the longer version of a name. Two people who both fit is no match, and one word has to be the only name that starts that way. */
  function find(rep,name){ const a=words(name), hit=rep.staff.filter(s=>{ const b=words(s.n), two=a.length>1&&b.length>1; return two?a[0]===b[0]&&a[a.length-1]===b[b.length-1]:b[0].startsWith(a[0]); }); return hit.length===1&&words(hit[0].n)[0]===a[0]?rep.staff.indexOf(hit[0]):-1; }
  /* what HQ keeps. at: which rows are the directors */
  function keep(rep,at){ const D=at.map(i=>rep.staff[i]), sum=k=>p2(D.reduce((s,d)=>s+d[k],0)); return {run:rep.run,date:rep.date,pay:rep.pay,ni:rep.ni,pen:rep.pen,hmrc:rep.hmrc,n:D.length,dpay:sum("pay"),dni:sum("ni"),dpen:sum("pen")}; }
  return {read,from,find,keep};
})();
if(typeof module!=="undefined") module.exports=Sage;
