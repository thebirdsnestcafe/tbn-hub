/* Gets the words out of a PDF, on the device. It knows nothing about who sent it: the rows of text go to HQ’s server, which works out what they mean.
   Works the same in the browser and in Google Apps Script. */
var PdfText=(function(){
  function Problem(m){ this.message=m; this.oops=true; }

  /* ---------- unpacking (the standard "deflate" method, RFC 1951) ---------- */
  var LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LX=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  var DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DX=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  var ORD=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15], MOST=6000000;
  function tree(len){ var c=[],s=[],o=[],i; for(i=0;i<16;i++) c[i]=0; for(i=0;i<len.length;i++) c[len[i]]++; c[0]=0; o[1]=0; for(i=1;i<15;i++) o[i+1]=o[i]+c[i]; for(i=0;i<len.length;i++) if(len[i]) s[o[len[i]]++]=i; return {c:c,s:s}; }
  function inflate(a,start){
    var out=[],pos=start,bit=0,nb=0;
    function bits(n){ var v; while(nb<n){ if(pos>=a.length) throw new Problem("This PDF is cut short."); bit|=a[pos++]<<nb; nb+=8; } v=bit&((1<<n)-1); bit>>>=n; nb-=n; return v; }
    function sym(t){ var code=0,first=0,idx=0,l,c; for(l=1;l<16;l++){ code|=bits(1); c=t.c[l]; if(code-c<first) return t.s[idx+(code-first)]; idx+=c; first=(first+c)<<1; code<<=1; } throw new Problem("This PDF is damaged."); }
    var last,type,i,n,L,D;
    do{
      last=bits(1); type=bits(2);
      if(type===0){ bit=0; nb=0; n=a[pos]|a[pos+1]<<8; pos+=4; for(i=0;i<n;i++) out.push(a[pos++]); }
      else{
        if(type===1){ var fl=[]; for(i=0;i<288;i++) fl.push(i<144?8:i<256?9:i<280?7:8); L=tree(fl); fl=[]; for(i=0;i<30;i++) fl.push(5); D=tree(fl); }
        else if(type===2){ var hl=bits(5)+257,hd=bits(5)+1,hc=bits(4)+4,cl=[]; for(i=0;i<19;i++) cl[i]=0; for(i=0;i<hc;i++) cl[ORD[i]]=bits(3); var ct=tree(cl),all=[],s,r,v; while(all.length<hl+hd){ s=sym(ct); if(s<16) all.push(s); else{ v=0; if(s===16){ v=all[all.length-1]; r=3+bits(2); } else if(s===17) r=3+bits(3); else r=11+bits(7); while(r--) all.push(v); } } L=tree(all.slice(0,hl)); D=tree(all.slice(hl,hl+hd)); }
        else throw new Problem("This PDF is damaged.");
        for(;;){ var y=sym(L); if(y<256) out.push(y); else if(y===256) break; else{ y-=257; var len=LB[y]+bits(LX[y]), d=sym(D), dist=DB[d]+bits(DX[d]), from=out.length-dist; for(i=0;i<len;i++) out.push(out[from+i]); } }
      }
      if(out.length>MOST) throw new Problem("This PDF is too big to read.");
    }while(!last);
    return out;
  }
  function str(a,i,j){ var o=[]; for(;i<j;i+=8000) o.push(String.fromCharCode.apply(null,a.slice(i,Math.min(j,i+8000)))); return o.join(""); }

  /* ---------- the PDF's own objects ---------- */
  function Ref(n){ this.n=n; } function Name(s){ this.s=s; } function Op(s){ this.s=s; } function Str(s){ this.s=s; }
  var WS=/[\x00\t\n\f\r ]/, DELIM=/[\x00\t\n\f\r ()<>\[\]{}\/%]/;
  function lexer(t,pos){
    var L={pos:pos||0};
    function skip(){ for(;;){ while(L.pos<t.length&&WS.test(t.charAt(L.pos))) L.pos++; if(t.charAt(L.pos)==="%") while(L.pos<t.length&&!/[\r\n]/.test(t.charAt(L.pos))) L.pos++; else return; } }
    L.next=function(refs){
      skip(); if(L.pos>=t.length) return undefined; var c=t.charAt(L.pos), s, m;
      if(c==="("){ var d=1,o=""; L.pos++; while(L.pos<t.length){ c=t.charAt(L.pos++); if(c==="\\"){ c=t.charAt(L.pos++); if(/[0-7]/.test(c)){ s=c; while(s.length<3&&/[0-7]/.test(t.charAt(L.pos))) s+=t.charAt(L.pos++); o+=String.fromCharCode(parseInt(s,8)&255); } else if(c==="\r"){ if(t.charAt(L.pos)==="\n") L.pos++; } else if(c!=="\n") o+=({n:"\n",r:"\r",t:"\t",b:"\b",f:"\f"})[c]||c; } else if(c==="("){ d++; o+=c; } else if(c===")"){ if(!--d) break; o+=c; } else o+=c; } return new Str(o); }
      if(c==="<"&&t.charAt(L.pos+1)==="<"){ L.pos+=2; var h={},k; for(;;){ skip(); if(t.substr(L.pos,2)===">>"){ L.pos+=2; return h; } k=L.next(); if(k===undefined) return h; if(!(k instanceof Name)) continue; h["/"+k.s]=L.next(true); } }
      if(c==="<"){ var e=t.indexOf(">",L.pos); s=t.slice(L.pos+1,e).replace(/[^0-9a-f]/gi,""); if(s.length%2) s+="0"; L.pos=e+1; o=""; for(var i=0;i<s.length;i+=2) o+=String.fromCharCode(parseInt(s.substr(i,2),16)); return new Str(o); }
      if(c==="["){ L.pos++; var a=[]; for(;;){ skip(); if(L.pos>=t.length) return a; if(t.charAt(L.pos)==="]"){ L.pos++; return a; } a.push(L.next(refs)); } }
      if(c==="/"){ s=++L.pos; while(L.pos<t.length&&!DELIM.test(t.charAt(L.pos))) L.pos++; return new Name(t.slice(s,L.pos).replace(/#([0-9a-f]{2})/gi,function(x,h2){ return String.fromCharCode(parseInt(h2,16)); })); }
      if(/[\]>{})]/.test(c)){ L.pos++; return new Op(c); }
      s=L.pos; while(L.pos<t.length&&!DELIM.test(t.charAt(L.pos))) L.pos++; var w=t.slice(s,L.pos);
      if(/^[+-]?(\d+\.?\d*|\.\d+)$/.test(w)){ if(refs&&/^\d+$/.test(w)&&(m=/^\s+\d+\s+R(?![A-Za-z])/.exec(t.substr(L.pos,24)))){ L.pos+=m[0].length; return new Ref(+w); } return +w; }
      return w==="true"?true:w==="false"?false:w==="null"?null:new Op(w);
    };
    return L;
  }
  function openPdf(bytes){
    var a=[],i; for(i=0;i<bytes.length;i++) a.push(bytes[i]&255); /* Google hands over bytes as -128 to 127 */
    var t=str(a,0,a.length); if(t.slice(0,1024).indexOf("%PDF-")<0) throw new Problem("That isn’t a PDF.");
    var at={}, re=/(?:^|[^\d])(\d+)\s+\d+\s+obj\b/g, m, made={}; while((m=re.exec(t))) at[m[1]]=re.lastIndex; /* a later copy of an object replaces an earlier one */
    if(/\/Encrypt\s+\d+\s+\d+\s+R/.test(t)) throw new Problem("This PDF is locked.");
    function get(v){ var n=0; while(v instanceof Ref&&n++<20) v=load(v.n); return v; }
    function load(n){
      if(n in made) return made[n]; if(!(n in at)) return null; made[n]=null;
      var L=lexer(t,at[n]), v=L.next(true); 
      if(v&&typeof v==="object"&&!Array.isArray(v)){ var s=/^\s*stream(\r\n|\n|\r)/.exec(t.substr(L.pos,40)); if(s){ v.from=L.pos+s[0].length; var len=get(v["/Length"]); if(typeof len!=="number"||!/^\s*endstream/.test(t.substr(v.from+len,20))){ len=t.indexOf("endstream",v.from)-v.from; } v.to=v.from+len; } }
      return made[n]=v;
    }
    function data(o){
      if(!o||o.from===undefined) return ""; if(o.text!==undefined) return o.text;
      var f=get(o["/Filter"])||[], b=a.slice(o.from,o.to); if(!Array.isArray(f)) f=[f];
      f.forEach(function(x){ x=get(x).s; if(x==="FlateDecode"||x==="Fl") b=inflate(b,2); else if(x==="ASCII85Decode"||x==="A85") b=a85(b); else throw new Problem("This PDF is a kind HQ can’t read."); });
      var p=get(o["/DecodeParms"]); if(Array.isArray(p)) p=get(p[0]); if(p&&get(p["/Predictor"])>=10) b=unpredict(b,get(p["/Columns"])||1);
      return o.text=str(b,0,b.length);
    }
    /* newer PDFs pack their objects inside other objects */
    Object.keys(at).forEach(function(n){ if(!/^\s*<</.test(t.substr(at[n],20))||t.substr(at[n],400).indexOf("ObjStm")<0) return; var o=load(n); if(!o||!o["/Type"]||o["/Type"].s!=="ObjStm") return;
      var d=data(o), L=lexer(d,0), N=get(o["/N"]), first=get(o["/First"]), k, list=[]; for(k=0;k<N;k++) list.push([L.next(),L.next()]); list.forEach(function(x){ if(!(x[0] in at)) made[x[0]]=lexer(d,first+x[1]).next(true); }); });
    var root=null, tr=/\/Root\s+(\d+)\s+\d+\s+R/g; while((m=tr.exec(t))) root=load(m[1]);
    if(!root) Object.keys(at).concat(Object.keys(made)).some(function(n){ var o=load(n); if(o&&o["/Type"]&&o["/Type"].s==="Catalog"){ root=o; return true; } });
    var pages=[]; (function walk(p,up,deep){ p=get(p); if(!p||deep>40||pages.length>400) return; var res=p["/Resources"]||up; if(p["/Kids"]) get(p["/Kids"]).forEach(function(k){ walk(k,res,deep+1); }); else pages.push({c:p["/Contents"],r:res}); })(root&&root["/Pages"],null,0);
    return {get:get,data:data,pages:pages};
  }
  function a85(b){ var o=[],g=[],i,c; for(i=0;i<b.length;i++){ c=b[i]; if(c===126) break; if(c===122&&!g.length){ o.push(0,0,0,0); continue; } if(c<33||c>117) continue; g.push(c-33); if(g.length===5){ put(4); } } if(g.length>1){ var n=g.length-1; while(g.length<5) g.push(84); put(n); }
    function put(n2){ var v=0; g.forEach(function(x){ v=v*85+x; }); [24,16,8,0].slice(0,n2).forEach(function(s){ o.push(Math.floor(v/Math.pow(2,s))%256); }); g=[]; } return o; }
  function unpredict(b,w){ var o=[],p=[],i,j; for(i=0;i<b.length;i+=w+1){ var f=b[i],r=[]; for(j=0;j<w;j++){ var x=b[i+1+j]||0,l=j?r[j-1]:0,u=p[j]||0,ul=j?p[j-1]||0:0; if(f===1) x+=l; else if(f===2) x+=u; else if(f===3) x+=(l+u)>>1; else if(f===4){ var q=l+u-ul,A=Math.abs(q-l),B=Math.abs(q-u),C=Math.abs(q-ul); x+=A<=B&&A<=C?l:B<=C?u:ul; } r.push(x&255); } o=o.concat(r); p=r; } return o; }

  /* ---------- turning the letters back into text ---------- */
  var HI={128:"€",130:"‚",133:"…",145:"‘",146:"’",147:"“",148:"”",149:"•",150:"–",151:"—",153:"™"}, NAMES={space:" ",pound:"£",sterling:"£",hyphen:"-",period:".",comma:",",slash:"/",colon:":",semicolon:";",parenleft:"(",parenright:")",ampersand:"&",percent:"%",asterisk:"*",plus:"+",quotesingle:"'",quoteright:"’",quoteleft:"‘",underscore:"_",at:"@",numbersign:"#",equal:"=",exclam:"!",question:"?",bar:"|",Euro:"€",eacute:"é",zero:"0",one:"1",two:"2",three:"3",four:"4",five:"5",six:"6",seven:"7",eight:"8",nine:"9"};
  var INTER={0xe081:"(",0xe082:")",0xe083:"[",0xe084:"]",0xe088:"-",0xe092:":",0xe09d:"+"};
  function uni(s){ var o="",i; for(i=0;i+1<s.length;i+=2) o+=String.fromCharCode(s.charCodeAt(i)<<8|s.charCodeAt(i+1)); return o; }
  function code(s){ var v=0,i; for(i=0;i<s.length;i++) v=v*256+s.charCodeAt(i); return v; }
  function cmap(d){ var M={},L=lexer(d,0),st=[],v,i; M.wide=/begincodespacerange\s*<[0-9a-f]{4}>/i.test(d);
    while((v=L.next())!==undefined){ if(!(v instanceof Op)){ st.push(v); continue; }
      if(v.s==="endbfchar") for(i=0;i+1<st.length;i+=2) M[code(st[i].s)]=uni(st[i+1].s);
      else if(v.s==="endbfrange") for(i=0;i+2<st.length;i+=3){ var a=code(st[i].s),b=Math.min(code(st[i+1].s),a+65535),k; for(k=a;k<=b;k++){ if(Array.isArray(st[i+2])) M[k]=st[i+2][k-a]?uni(st[i+2][k-a].s):""; else { var u=uni(st[i+2].s); M[k]=u.slice(0,-1)+String.fromCharCode(u.charCodeAt(u.length-1)+k-a); } } }
      st=[]; }
    return M; }
  function font(P,f){
    f=P.get(f)||{}; if(f.ready) return f.ready; var R=f.ready={w:{},dw:500,wide:false,scale:0.001}, g=P.get, tu=g(f["/ToUnicode"]), M=tu&&tu.from!==undefined?cmap(P.data(tu)):null, sub=f["/Subtype"]&&g(f["/Subtype"]).s, i;
    if(sub==="Type0"){ R.wide=true; var d=g(g(f["/DescendantFonts"])[0]); R.dw=g(d["/DW"]); if(typeof R.dw!=="number") R.dw=1000; var W=g(d["/W"])||[]; for(i=0;i<W.length;){ var c=g(W[i]), n=g(W[i+1]); if(Array.isArray(n)){ n.forEach(function(x,j){ R.w[c+j]=g(x); }); i+=2; } else { for(var k=c;k<=n&&k-c<70000;k++) R.w[k]=g(W[i+2]); i+=3; } } }
    else { var fc=g(f["/FirstChar"])||0; (g(f["/Widths"])||[]).forEach(function(x,j){ R.w[fc+j]=g(x); }); if(sub==="Type3"){ var fm=g(f["/FontMatrix"]); if(fm) R.scale=Math.abs(g(fm[0]))||0.001; } if(/courier/i.test((g(f["/BaseFont"])||{}).s||"")) R.dw=600; }
    var enc=g(f["/Encoding"]), diff={}; if(enc&&enc["/Differences"]){ var at=0; g(enc["/Differences"]).forEach(function(x){ x=g(x); if(typeof x==="number") at=x; else { var s=x.s; diff[at++]=NAMES[s]!==undefined?NAMES[s]:s.length===1?s:/^uni[0-9A-F]{4}$/.test(s)?String.fromCharCode(parseInt(s.slice(3),16)):""; } }); }
    R.ch=function(c){ if(M&&M[c]!==undefined) return M[c]; if(R.wide) return M?"":String.fromCharCode(c); if(diff[c]!==undefined) return diff[c]; return HI[c]||String.fromCharCode(c); };
    if(/\bInter/.test((g(f["/BaseFont"])||{}).s||"")){ var ch0=R.ch; R.ch=function(c){ return ch0(c).replace(/[\ue081-\ue09d]/g,function(x){ return INTER[x.charCodeAt(0)]||x; }); }; } /* this font keeps its capital-height marks under private numbers */
    R.known=!R.wide||!!M; return R;
  }
  function mul(a,b){ return [a[0]*b[0]+a[1]*b[2],a[0]*b[1]+a[1]*b[3],a[2]*b[0]+a[3]*b[2],a[2]*b[1]+a[3]*b[3],a[4]*b[0]+a[5]*b[2]+b[4],a[4]*b[1]+a[5]*b[3]+b[5]]; }
  function pageItems(P,page){
    var out=[];
    function run(d,res,ctm,deep){
      var L=lexer(d,0), st=[], v, G={ctm:ctm,tc:0,tw:0,tz:1,tl:0,rise:0,size:1,font:null}, keep=[], tm=[1,0,0,1,0,0], lm=tm, F=P.get((P.get(res)||{})["/Font"])||{}, X=P.get((P.get(res)||{})["/XObject"])||{};
      function show(s){ var f=G.font; if(!f) return; var i=0, step=f.wide?2:1, o="", m=mul([G.size*G.tz,0,0,G.size,0,G.rise],mul(tm,G.ctm)), adv=0; for(;i+step<=s.length;i+=step){ var c=f.wide?s.charCodeAt(i)<<8|s.charCodeAt(i+1):s.charCodeAt(i), ch=f.ch(c), w=f.w[c]; if(w===undefined) w=f.dw; o+=ch; adv+=(w*f.scale*G.size+G.tc+(!f.wide&&c===32?G.tw:0))*G.tz; }
        var e=mul([1,0,0,1,adv,0],mul(tm,G.ctm)); if(o) out.push({s:o,x:m[4],y:m[5],e:e[4],h:Math.abs(m[3])||Math.abs(m[1])||1,flat:Math.abs(m[1])<Math.abs(m[0])*0.02}); tm=mul([1,0,0,1,adv,0],tm); }
      function nl(x,y){ lm=mul([1,0,0,1,x,y],lm); tm=lm; }
      while((v=L.next())!==undefined){
        if(!(v instanceof Op)){ st.push(v); if(st.length>2000) st=[]; continue; } var o=v.s, a=st; st=[];
        if(o==="q") keep.push(Object.assign({},G)); else if(o==="Q"){ if(keep.length) G=keep.pop(); } else if(o==="cm") G.ctm=mul(a,G.ctm);
        else if(o==="BT") tm=lm=[1,0,0,1,0,0]; else if(o==="Tf"){ G.font=a[0]&&F["/"+a[0].s]?font(P,F["/"+a[0].s]):null; G.size=a[1]; } else if(o==="Tm") tm=lm=a.slice(0,6); else if(o==="Td") nl(a[0],a[1]); else if(o==="TD"){ G.tl=-a[1]; nl(a[0],a[1]); } else if(o==="T*") nl(0,-G.tl);
        else if(o==="Tc") G.tc=a[0]; else if(o==="Tw") G.tw=a[0]; else if(o==="Tz") G.tz=a[0]/100; else if(o==="TL") G.tl=a[0]; else if(o==="Ts") G.rise=a[0];
        else if(o==="Tj"){ if(a[0] instanceof Str) show(a[0].s); } else if(o==="'"){ nl(0,-G.tl); if(a[0] instanceof Str) show(a[0].s); } else if(o==="\""){ G.tw=a[0]; G.tc=a[1]; nl(0,-G.tl); if(a[2] instanceof Str) show(a[2].s); }
        else if(o==="TJ") (Array.isArray(a[0])?a[0]:[]).forEach(function(x){ if(x instanceof Str) show(x.s); else if(typeof x==="number") tm=mul([1,0,0,1,-x/1000*G.size*G.tz,0],tm); });
        else if(o==="Do"){ var x=a[0]&&P.get(X["/"+a[0].s]); if(x&&x["/Subtype"]&&x["/Subtype"].s==="Form"&&deep<6) run(P.data(x),x["/Resources"]||res,x["/Matrix"]?mul(P.get(x["/Matrix"]).map(P.get),G.ctm):G.ctm,deep+1); }
        else if(o==="ID"){ var e=d.slice(L.pos).search(/\sEI\s/); L.pos=e<0?d.length:L.pos+e+4; }
      }
    }
    var c=P.get(page.c), t=Array.isArray(c)?c.map(function(x){ return P.data(P.get(x)); }).join("\n"):P.data(c); run(t,page.r,[1,0,0,1,0,0],0);
    return out.filter(function(i){ return i.flat; });
  }
  /* Rows of cells, top to bottom. A cell is text that was written close together. */
  function rowsOf(items,flip){
    var rows=[]; items.sort(function(a,b){ return b.y-a.y||a.x-b.x; }).forEach(function(i){ if(!i.s.trim()) return; var r=rows[rows.length-1]; if(!r||r.y-i.y>Math.min(3.2,i.h*0.45)){ r={y:i.y,items:[]}; rows.push(r); } r.items.push(i); });
    return rows.map(function(r){ var cells=[], c=null; r.items.sort(function(a,b){ return a.x-b.x; }).forEach(function(i){ var gap=c?i.x-c.e:99, piece=i.s; if(c&&gap<i.h*0.9&&!(c.own&&/\s$/.test(c.raw))){ c.raw+=(gap>i.h*0.18&&!/\s$/.test(c.raw)?" ":"")+piece; c.e=Math.max(c.e,i.e); } else { c={x:i.x,e:i.e,raw:piece}; cells.push(c); } });
      cells=cells.map(function(k){ return {x:k.x,e:k.e,s:k.raw.replace(/\s+$/,"").replace(/^\s+/,"")}; }).filter(function(k){ return k.s; }); return {y:r.y,cells:cells,items:r.items,t:cells.map(function(k){ return k.s; }).join("  ")}; }).filter(function(r){ return r.cells.length; });
  }
  function pdfRows(bytes){ var P=openPdf(bytes); return P.pages.map(function(p){ return rowsOf(pageItems(P,p)); }); }
  /* What is sent to the server: each row's text, how many cells it has, and where each piece sits. */
  function pages(bytes){ return pdfRows(bytes).map(function(p){ return p.map(function(r){ return [r.t,r.cells.length,r.items.map(function(i){ return [Math.round(i.x*10)/10,i.s]; })]; }); }); }
  return {pages:pages,Problem:Problem};
})();
if(typeof module!=="undefined") module.exports=PdfText;
