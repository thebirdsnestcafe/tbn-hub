"use strict";
/* ---- Reading a typed sentence ----
   For the home rota. Rules only: nothing is sent anywhere, so it costs nothing.
   say(text, {today:'2027-01-05', people:['Dana','Cleo'], kids:['Pip','Wren'], items:[{text,day}]}) gives a list of things to show before anything is saved. */
function say(line,cx){
 const D=['mon','tue','wed','thu','fri','sat','sun'],M=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],p2=n=>(n<10?'0':'')+n;
 const DAY='(mon(?:day)?s?|tue(?:s|sdays?)?|wed(?:s|nesdays?)?|thu(?:r|rs|rsdays?)?|fri(?:days?)?|sat(?:urdays?)?|sun(?:days?)?)',MON='(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)',ORD='(?:st|nd|rd|th)';
 const num=w=>D.indexOf(w.slice(0,3).toLowerCase())+1,mon=w=>M.indexOf(w.slice(0,3).toLowerCase())+1;
 const plus=(k,n)=>{const a=k.split('-');return new Date(Date.UTC(+a[0],a[1]-1,+a[2]+n)).toISOString().slice(0,10)},wd=k=>new Date(k+'T12:00:00Z').getUTCDay()||7;
 const next=(n)=>{let k=plus(cx.today,1);while(wd(k)!==n)k=plus(k,1);return k},real=k=>{const t=new Date(k+'T12:00:00Z');return!isNaN(t)&&t.toISOString().slice(0,10)===k},make=(m,d,Y)=>{const y=+cx.today.slice(0,4),f=n=>`${n}-${p2(m)}-${p2(d)}`,k=Y?f(Y):f(y)<cx.today?f(y+1):f(y);return real(k)?k:'' /* no 31 February */};
 const theDay=d=>{for(let i=0,k=cx.today;i<62;i++,k=plus(k,1))if(+k.slice(8)===+d)return k;return''};
 const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),low=s=>s.toLowerCase(),cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
 const HR={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12};
 const t24=(h,m,ap,school)=>{h=+h;m=+(m||0);if(h>23||m>59)return'';ap=low(ap||'');if(ap)h=h%12+(ap==='pm'?12:0);else if(h>0&&h<8)h+=12;return p2(h)+':'+p2(m)};
 let s=' '+String(line||'').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim()+' ';if(!s.trim())return[];
 /* ---- change something already there ---- */
 /* Whole words only, so "art" is never "party". Four letters or more may be the start of a word: "swim" finds "Swimming". */
 const STOP=/^(the|this|next|for|and|our|my|on|at|in|to|of|by|from|a|an|today|tonight|tomorrow|morning|afternoon|evening|noon|midday|every|week|weekend|am|pm|\d+(am|pm|st|nd|rd|th)?)$/,words=t=>low(t).normalize('NFD').replace(/[\u0300-\u036f']/g,'').replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean),stem=x=>x.length>3?x.replace(/s$/,''):x,
  same=(a,b)=>{a=stem(a);b=stem(b);return a===b||a.length>3&&b.startsWith(a)||b.length>3&&a.startsWith(b)};
 let near=[];
 /* A day or a time that was said has to match as well. If it doesn't, or more than one thing fits, it asks which. */
 const find=w=>{
  const said=one(' '+w.replace(new RegExp('\\b'+DAY+"'s\\b",'gi'),'$1')+' ',{}),all=words(w),W=all.filter(x=>!STOP.test(x)&&!new RegExp('^'+DAY+'$').test(x)&&!new RegExp('^'+MON+'$').test(x)),use=W.length?W:all.filter(x=>!/^(the|on|at|to)$/.test(x));near=[];if(!use.length)return null;
  const L=cx.items.map(i=>{const t=words(i.text);return[use.filter(x=>t.some(y=>same(x,y))).length/use.length,i]}).filter(x=>x[0]>=.5).sort((a,b)=>b[0]-a[0]),top=L.filter(x=>x[0]===1).map(x=>x[1]);
  const day=said.nodate?'none':said.day,fits=top.filter(i=>(!day||(i.on?i.on(day):i.day===day))&&(!said.time||i.time===said.time)).map(i=>day?Object.assign({},i,{day}):i);
  if(fits.length===1)return fits[0];
  near=(fits.length?fits:L.map(x=>x[1])).slice(0,8);return null};
 const moved=(i,to,name)=>{const o=one(' '+(/^\d/.test(to)?'at ':'')+to+' ',{});return[{do:'move',item:i,near,text:cap(name),day:o.day||(i&&o.time&&!o.nodate&&i.day)||'',time:o.time||(i&&i.time)||'',newTime:o.time,nodate:o.nodate,sure:!!(i&&(o.day||o.time))}]};
 let m=/^ (?:please )?(cancel|remove|delete|no more) (?:the |our |my )?(.+) $/i.exec(s);if(m){const i=find(m[2]);return[{do:'cancel',item:i,near,text:cap(m[2]),sure:!!i}]}
 m=/^ (?:please )?(?:move|change|swap|put back) (?:the |our |my )?(.+?) (?:to|until|till) (.+) $/i.exec(s)||/^ (?:the |our |my )?(.+?) (?:is |has |has been |is being )?moved to (.+) $/i.exec(s);if(m)return moved(find(m[1]),m[2],m[1]);
 /* ---- shopping ---- */
 const anyDay=new RegExp('\\b'+DAY+'\\b|\\btomorrow\\b|\\btoday\\b|\\d(am|pm)|\\bat \\d','i');
 m=/^ (?:we |i )?(?:(?:need|want|get|buy|pick up|order)(?: some| more)?|shopping:?|add|(?:we're |we are |i'm )?(?:nearly |almost )?(?:out of|run out of|running out of|low on)) (.+?)(?: (?:to|on) the (?:shopping )?list)? $/i.exec(s);if(m&&!anyDay.test(m[1])&&!cx.kids.some(k=>low(m[1]).includes(low(k)))&&!/^(up|to|the kids|kids|the car)\b/i.test(m[1]))return[{do:'shop',list:m[1].split(/,| and | & /).map(x=>cap(x.trim())).filter(Boolean),sure:true}];
 s=s.replace(/^ (?:please )?add (?=\S)/i,' ');
 /* ---- tea ---- */
 const tea=/^ (?:tea|dinner)(?: on| for)? (.+?) (?:is|will be|=|:) (.+) $/i.exec(s)||null;if(tea){const o=one(' '+tea[1]+' ',{});if(o.day)return[{do:'tea',day:o.day,text:cap(tea[2]),sure:true}]}
 m=/^ (.+?) for (?:tea|dinner)\b(.*) $/i.exec(s);if(m&&!/\b(coming|round|over|here|out|visiting|at)\b/i.test(m[1])){const o=one(' '+m[2]+' ',{}),b=one(' '+m[1]+' ',{});return[{do:'tea',day:o.day||b.day||cx.today,text:cap((o.day?m[1]:b.text||m[1]).trim()),sure:true}]}
 /* ---- several things in one sentence: split where both halves have their own day ---- */
 const when=x=>new RegExp('\\b'+DAY+'\\b|\\btomorrow\\b|\\btoday\\b','i').test(x),parts=s.split(/,(?: and)? | and | then /i);let out=[];
 if(parts.length>1){const L=[];parts.forEach(x=>{const t=x.trim(),bare=new RegExp('^'+DAY+'$','i').test(t)||L.length&&!/\d ?(am|pm)|\d[:.]\d\d|\bat \d/i.test(L[L.length-1])&&new RegExp('^'+DAY+'(?: at)? \\d{1,2}(?:[:.]\\d\\d)? ?(?:am|pm)?$','i').test(t)||/^(i|me)\b/i.test(t)&&L.length===1&&cx.people.concat(cx.kids).some(p=>low(p)===low(L[0]))||L.length===1&&/^(i|me)$/i.test(L[0])||L.length&&/\bbetween \d{1,2}(?:[:.]\d\d)? ?(?:am|pm)?$/i.test(L[L.length-1]);if(L.length&&(!when(t)||bare||!when(L[L.length-1])))L[L.length-1]+=' and '+t;else L.push(t)});
  if(L.length>1){let was=null;out=L.map(x=>{const o=one(' '+x+' ',was||{});was=o;return o})}}
 if(!out.length)out=[one(s,{})];
 return out;
 function one(s,was){
  const o={do:'add',text:'',day:'',to:'',time:'',end:'',days:[],every:'',who:'',kids:[],ask:false,sure:true};
  const take=(re,f)=>{const m=re.exec(s);if(!m||f(m)===false)return false;s=s.slice(0,m.index)+' '+s.slice(m.index+m[0].length).replace(/^(?! )/,' ');return true},R=t=>new RegExp(' '+t+'(?=[ ,.!?])','i');
  s=s.replace(/ (half past|half) (\w+)(?=[ ,.!?])/ig,(z,a,h)=>{h=HR[low(h)]||+h;return h?` at ${h}.30`:z}).replace(/ quarter (past|to) (\w+)(?=[ ,.!?])/ig,(z,a,h)=>{h=HR[low(h)]||+h;if(!h)return z;return low(a)==='to'?` at ${h===1?12:h-1}.45`:` at ${h}.15`}).replace(/ at at /g,' at ');
  /* times */
  s=s.replace(/ between (\d{1,2}(?:[:.]\d\d)? ?(?:am|pm)?) and (\d)/i,' from $1 to $2');
  const T='(\\d{1,2})(?:[:.](\\d\\d))? ?(am|pm)?';
  take(new RegExp(' (?:from |at )?'+T+' ?(?:-|–|to|till|til|until) ?'+T+'(?=[ ,.!?])(?! '+MON+')','i'),m=>{const wide=!m[3]&&!m[6]&&+m[4]<+m[1],a=wide?p2(+m[1])+':'+(m[2]||'00'):t24(m[1],m[2],m[3]||(m[6]&&+m[1]<=+m[4]?m[6]:'')),b=t24(m[4],m[5],m[6]);if(!a||!b||b<=a)return false;o.time=a;o.end=b})
  ||take(R('(?:at |by |from |around |about )?(\\d{1,2})(?:[:.](\\d\\d))? ?(am|pm)'),m=>{o.time=t24(m[1],m[2],m[3]);return!!o.time})
  ||take(R('(?:at |by |from |around |about )?(\\d{1,2})[:.](\\d\\d)'),m=>{o.time=t24(m[1],m[2]);return!!o.time})
  ||take(R("(?:at|by|from|around|about) (\\d{1,2})(?: o'clock)?(?! (?:"+MON.slice(1)+")"),m=>{o.time=t24(m[1]);return!!o.time})||take(R('(?:at )?(?:noon|midday)'),()=>{o.time='12:00'});
  /* repeats */
  let twice=false;
  take(R('(?:every day|daily)'),()=>{o.every='every day';o.days=[1,2,3,4,5,6,7]})||take(R('every (?:weekday|school day)'),()=>{o.every='every weekday';o.days=[1,2,3,4,5]})
  ||take(R('(?:every (?:other|second|2nd)) '+DAY+'(?: (morning|afternoon|evening|night))?'),m=>{o.every='every other '+cap(D[num(m[1])-1]);o.day=next(num(m[1]));twice=true})
  ||take(R('every '+DAY+'((?:(?:,| and| &)? ?'+DAY+')*)'),m=>{o.days=(m[1]+' '+(m[2]||'')).match(new RegExp(DAY,'gi')).map(num);o.every='every '+o.days.map(n=>cap(D[n-1])).join(', ')})
  ||take(R('(?:on )?((?:mon|tues|wednes|thurs|fri|satur|sun)days)'),m=>{o.days=[num(m[1])];o.every='every '+cap(D[num(m[1])-1])})||take(R('(?:every (?:year)|yearly)'),()=>{o.every='every year'})||take(R('(?:(?:on )?the )?(\\d{1,2})'+ORD+'? (?:of )?(?:every|each) month'),m=>{o.every='every month';o.day=theDay(m[1])})||take(R('(?:every month|monthly)(?: on the (\\d{1,2})'+ORD+'?)?'),m=>{o.every='every month';if(m[1])o.day=theDay(m[1])})||take(R('(?:every week|weekly)'),()=>{o.every='every week'})||take(R('(?:every other week|every (?:2|two) weeks|fortnightly)'),()=>{o.every='every 2 weeks'});
  /* days */
  let bad=false;const made=(mm,dd,Y)=>{const k=make(mm,dd,Y);if(!k)bad=true;return k};
  const O='(\\d{1,2})'+ORD+'?';
  if(!o.day)take(R('(?:from |on )?(?:the )?'+O+'(?: of)?(?: '+MON+')?(?: (20\\d\\d))? ?(?:-|–|to|till|until) ?(?:the )?'+O+'(?: of)? '+MON+'(?: (20\\d\\d))?'),m=>{const A=Y=>made(mon(m[2]||m[5]),+m[1],Y),B=Y=>made(mon(m[5]),+m[4],Y);let a=A(m[3]||m[6]),b=B(m[6]||m[3]);if(a&&b&&b<a){if(m[6]&&!m[3])a=A(m[6]-1);else if(!m[6])b=B(+a.slice(0,4)+1);if(!a||!b||b<a)return false}if(a&&b&&b<a)return false;o.day=a;o.to=a?b:""})
  ||take(R('(?:from )?'+DAY+' ?(?:to|till|until|-|–) ?'+DAY),m=>{o.day=next(num(m[1]));let k=o.day;while(wd(k)!==num(m[2]))k=plus(k,1);o.to=k})
  ||take(R('(?:on )?(?:'+DAY+' )?(?:the )?'+O+'(?: of)? '+MON+'(?: (20\\d\\d))?'),m=>{o.day=made(mon(m[3]),+m[2],m[4])})||take(R('(?:on )?'+MON+' '+O+'(?: (20\\d\\d))?'),m=>{o.day=made(mon(m[1]),+m[2],m[3])})
  ||take(R('(?:on )?'+DAY+' (?:the )?(\\d{1,2})'+ORD),m=>{o.day=theDay(m[2])})||take(R('(?:on )?the (\\d{1,2})'+ORD),m=>{o.day=theDay(m[1])})||take(R('(?:on )?(\\d{1,2})/(\\d{1,2})'),m=>{o.day=made(+m[2],+m[1])})
  ||take(R('(?:today|tonight|this (?:morning|afternoon|evening))'),()=>{o.day=cx.today})||take(R('(?:tomorrow|tmrw)(?: (?:morning|afternoon|evening|night))?'),()=>{o.day=plus(cx.today,1)})
  ||take(R('from next week'),()=>{let k=plus(cx.today,1);while(wd(k)!==1)k=plus(k,1);o.day=k;if(o.days.length)while(!o.days.includes(wd(o.day)))o.day=plus(o.day,1)})||take(R('in (a|\\d+|one|two|three) (day|week)s?'),m=>{o.day=plus(cx.today,(HR[low(m[1])]||+m[1]||1)*(/week/i.test(m[2])?7:1))})
  ||(!o.days.length&&take(R('(?:on )?next '+DAY),m=>{let k=cx.today;while(wd(k)!==1||k===cx.today)k=plus(k,1);o.day=plus(k,num(m[1])-1)}))
  ||(!o.days.length&&take(R('(?:(?:on|by|this) )?'+DAY+'((?:(?:,| and| &)? '+DAY+')*)'),m=>{const L=(m[1]+' '+(m[2]||'')).match(new RegExp(DAY,'gi')).map(num);if(L.length>1){o.days=L;o.every='every '+L.map(n=>cap(D[n-1])).join(', ');o.check='every week?'}else o.day=next(L[0])}));
  if(o.day===''&&bad)o.nodate=true;
  if(o.days.length&&!o.day&&!bad){let k=cx.today;while(!o.days.includes(wd(k)))k=plus(k,1);o.day=k}
  if(!o.time&&o.day)take(/ (\d{1,2}) $/,m=>{if(+m[1]>12)return false;o.time=t24(m[1]);o.check='Is that '+o.time+'?'});
  /* who */
  const P=cx.people.filter(Boolean),has=n=>new RegExp('\\b'+esc(n)+'\\b','i').test(s);
  if(P[1]&&new RegExp('^ (?:'+esc(P[1])+' and (?:i|me)|(?:i|me) and '+esc(P[1])+')(?= )','i').test(s)){o.who='both';s=s.replace(new RegExp('^ (?:'+esc(P[1])+' and (?:i|me)|(?:i|me) and '+esc(P[1])+')(?: are| have| need to)?','i'),' ')}
  else if(P[1]&&P.every(has)&&new RegExp('^ '+esc(P[0])+' and '+esc(P[1])+'|^ '+esc(P[1])+' and '+esc(P[0]),'i').test(s)){o.who='both';s=s.replace(new RegExp('^ '+esc(P[0])+' and '+esc(P[1])+'|^ '+esc(P[1])+' and '+esc(P[0]),'i'),' ')}
  else if(take(R('(?:both of us|we)(?: are| both)?'),()=>{o.who='both'})){}
  else if(take(new RegExp('^ can ('+P.map(esc).join('|')+') ','i'),m=>{o.who=P.find(x=>low(x)===low(m[1]));o.ask=true})){}
  else if(take(new RegExp('^ ('+P.map(esc).join('|')+")(?:'s)? (?:can't|cannot|can not|isn't able to) (?:do |make )?",'i'),m=>{o.who='';o.not=P.find(x=>low(x)===low(m[1]))})){}
  else if(take(new RegExp('^ ('+P.map(esc).join('|')+"):?(?:,)? (?:is |to |will |has to |needs to |has )?",'i'),m=>{o.who=P.find(x=>low(x)===low(m[1]))})){}
  else if(take(/^ (?:i'm|i am|i'll|i) (?:have to |need to |will )?/i,()=>{o.who=P[0]})){}
  else if(take(/ (?:for )?me(?=[ ,.!?])/i,()=>{o.who=P[0]})){}
  else{for(const n of P)if(take(R('(?:for |with )?'+esc(n)),()=>{o.who=n}))break}
  cx.kids.forEach(k=>{if(has(k))o.kids.push(k)});if(!o.kids.length&&/\b(the kids|kids|children|school run|nursery)\b/i.test(s))o.kids=cx.kids.slice();
  if(o.kids.length===1&&!/'s\b/.test(s))s=s.replace(new RegExp(' for '+esc(o.kids[0])+'(?=[ ,.!?])','i'),' ');
  o.text=cap(s.replace(/ (morning|afternoon|evening|night)(?= )/i,' $1').replace(/\s+/g,' ').replace(/ ([,.!?])/g,'$1').replace(/^[\s,.]+|[\s,.?]+$/g,'').replace(/ (on|at|from|to|by|for|of)$/i,'').replace(/^(on|at|from|to|by) (?=\w)/i,m=>/at /i.test(m)?m:''));
  if(!o.text&&was.text)o.text=was.text;if(!o.text)o.sure=false;if(!o.day)o.sure=false; /* no day understood: ask, never guess today */
  if(o.not&&!o.check)o.check=o.not+' can’t. Needs someone';return o}
}
if(typeof module!=='undefined')module.exports=say;
