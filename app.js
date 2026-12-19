{
const $=i=>document.getElementById(i),W=1000,SH=1414,NS='http://www.w3.org/2000/svg';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const I={menu:'M4 6h16M4 12h16M4 18h16',select:'M5 3l14 8-6 2-3 6z',pen:'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4',high:'M9 14l-3 3v3h5l2-2M9 14l8-10 4 4-8 10z',erase:'M8 20h12M4 14l9-10 7 7-9 9H8z',text:'M5 6V4h14v2M12 4v16M9 20h6',shape:'M3 11h9v9H3zM15 3a6 6 0 1 1-1 10',file:'M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h6',img:'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5M15 9h.1',chev:'M9 6l6 6-6 6',close:'M6 6l12 12M18 6L6 18',foldin:'M4 12h16M8 4l4 4 4-4M8 20l4-4 4 4',foldout:'M4 12h16M8 8l4-4 4 4M8 16l4 4 4-4',grip:'M9 6v.1M15 6v.1M9 12v.1M15 12v.1M9 18v.1M15 18v.1',undo:'M8 5L4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3',redo:'M16 5l4 4-4 4M20 9H10a6 6 0 0 0 0 12h3',pan:'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',hand:'M7 12V6a1.500 1.500 0 0 1 3 0v5V4a1.500 1.500 0 0 1 3 0v7V5a1.500 1.500 0 0 1 3 0v7V8a1.500 1.500 0 0 1 3 0v7c0 4-3 6-6 6s-5-1-7-5l-2-4c0-2 2-2 3 0z',dots:'M12 5v.1M12 12v.1M12 19v.1',plus:'M12 5v14M5 12h14',minus:'M5 12h14',
style:'M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.200-.6-1.600.3-2.800 2-2.800H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10zM7.500 11v.1M11 7v.1M15.500 8v.1',line:'M4 20L20 4',arrow:'M4 20L20 4M11 4h9v9',rect:'M4 6h16v12H4z',ellipse:'M12 5a9 7 0 1 0 .1 0z',tri:'M12 4l9 16H3z',rtri:'M4 4v16h16z',axes:'M12 3v18M3 12h18M10 5l2-2 2 2M19 10l2 2-2 2'};
const ic=n=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
const COL=['#15172a','#1d3fc4','#c5203a','#0b7a4b','#e07a00','#7a2fb5'],SEC=['#ffd84d','#8fd0ff','#ffab9c','#a9e2b0','#d3b8ff','#ffc98a'];
const SHAPES={line:'Line',arrow:'Arrow',rect:'Rectangle',ellipse:'Circle or ellipse',tri:'Triangle',rtri:'Right triangle',axes:'Graph axes'};
const mem={get(k,d){try{return JSON.parse(localStorage.getItem('lamnb:'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('lamnb:'+k,JSON.stringify(v))}catch{}}};
let mv=null,skip=false,store,secs={},pages={},cur=null,close=null,items=new Map,els=new Map,undo=[],redo=[],sel=new Set,zoom=1,fit=true,edit=null,pend=0,meta={};
const T=Object.assign({tool:'pen',shape:'line',col:COL[0],w:3,hw:20,size:22,bold:false,dash:false,fill:false,penOnly:false,br:'fountain',steady:35,sens:100,er:'precise',ew:26,eh:false,hs:false,set:{},cust:[],snap:{grid:true,points:true,angles:true,tidy:true}},mem.get('tools',{}));
const save=()=>mem.set('tools',T);
/* each pen, the highlighter and the shapes remember their own colour and thickness */
const DEF={fountain:['#15172a',3],ball:['#1d3fc4',2.5],brush:['#15172a',3],pencil:['#5a5e78',3],high:['#ffd400',22],shape:['#15172a',3]};
const K=()=>T.tool==='pen'?T.br:T.tool,recall=()=>{const k=K();if(!DEF[k])return;const[c,w]=T.set[k]||DEF[k];T.col=c;T[k==='high'?'hw':'w']=w},keep=()=>{const k=K();if(DEF[k])T.set[k]=[T.col,k==='high'?T.hw:T.w];save()};
if(!PENS[T.br])T.br='fountain';recall();
let nt;const note=(m,ms=4500)=>{$('note').textContent=m;$('note').hidden=false;clearTimeout(nt);nt=setTimeout(()=>$('note').hidden=true,ms)};
const fail=e=>{console.error(e);$('state').textContent='Not saved';note(e?.code==='quota_exceeded'||e?.code==='quota_or_state'?'This notebook is full. Delete some pages or images, then try again.':'That change could not be saved. Check your connection; it may not be there when you reopen the page.',8000)};
const track=async p=>{pend++;$('state').textContent='Saving…';let ok=true;try{return await p}catch(e){ok=false;fail(e)}finally{pend--;if(!pend&&ok)idle()}};
const idle=()=>$('state').textContent=!store?'':store.kind==='mem'?'Trial: not saved':!store.write?'View only':'Saved';

/* permissions: 'all' anyone edits anything, 'own' students edit only what they added, 'view' */
const P=()=>pages[cur],perm=()=>P()?.perm||'own';
const canAdd=()=>!!P()&&store.write&&(store.owner||(perm()!=='view'&&meta.open!==false));
const canEd=it=>canAdd()&&!it.bg&&(store.owner||perm()==='all'||it.by===store.me);

const canBack=i=>i.bg?canAdd()&&store.owner:canEd(i);
/* geometry */
const dec=s=>{const a=String(s).split(' '),o=[];for(let i=0;i<a.length;i+=2)o.push([a[i]/10,a[i+1]/10]);return o},enc=p=>p.map(q=>Math.round(q[0]*10)+' '+Math.round(q[1]*10)).join(' ');
const f1=n=>Math.round(n*10)/10;
const inkD=p=>{if(p.length<3){const a=p[0],b=p[1]||[a[0]+.1,a[1]];return`M${a}L${b}`}let d=`M${p[0]}`;for(let i=1;i<p.length-1;i++)d+=`Q${p[i]} ${f1((p[i][0]+p[i+1][0])/2)},${f1((p[i][1]+p[i+1][1])/2)}`;return d+`L${p.at(-1)}`};
const head=(x1,y1,x2,y2,s)=>{const a=Math.atan2(y2-y1,x2-x1),q=t=>`${f1(x2-s*Math.cos(a+t))},${f1(y2-s*Math.sin(a+t))}`;return`M${q(.45)}L${x2},${y2}L${q(-.45)}`};
function shpD(i){const{x1,y1,x2,y2}=i,l=Math.min(x1,x2),r=Math.max(x1,x2),t=Math.min(y1,y2),b=Math.max(y1,y2),mx=(l+r)/2,my=(t+b)/2,h=9+i.w*2.5;
 switch(i.k){case'line':return`M${x1},${y1}L${x2},${y2}`;case'arrow':return`M${x1},${y1}L${x2},${y2}`+head(x1,y1,x2,y2,h);
 case'rect':return`M${l},${t}H${r}V${b}H${l}Z`;case'ellipse':return`M${l},${my}A${(r-l)/2},${(b-t)/2} 0 1 1 ${r},${my}A${(r-l)/2},${(b-t)/2} 0 1 1 ${l},${my}Z`;
 case'tri':return`M${mx},${y1}L${r},${y2}L${l},${y2}Z`;case'rtri':return`M${x1},${y1}L${x1},${y2}L${x2},${y2}Z`;
 case'poly':return'M'+dec(i.p).join('L')+'Z';
 case'axes':{let d=`M${l},${my}H${r}M${mx},${b}V${t}`+head(l,my,r,my,h)+head(mx,b,mx,t,h)+head(r,my,l,my,h)+head(mx,t,mx,b,h);for(let k=25;k<(r-l)/2-12;k+=25)d+=`M${mx+k},${my-5}v10M${mx-k},${my-5}v10`;for(let k=25;k<(b-t)/2-12;k+=25)d+=`M${mx-5},${my+k}h10M${mx-5},${my-k}h10`;return d}}return''}
const decR=s=>String(s||'').split(' ').map(v=>v/99),hex=c=>/^#[0-9a-f]{6}$/i.test(c)?c:'#15172a';
const inkPath=(i,p,r)=>i.br?outlineD(penOutline(i,p,r)):inkD(p);
const pathOf=i=>i.t==='ink'?inkPath(i,dec(i.p),decR(i.r)):shpD(i);
const iw=i=>i.br?penW(i):i.w;
function pencilFill(c){c=hex(c);const id='pc'+c.slice(1);if(!$(id)){const p=document.createElementNS(NS,'pattern');p.id=id;for(const[a,b]of[['width',64],['height',64],['patternUnits','userSpaceOnUse']])p.setAttribute(a,b);const m=document.createElementNS(NS,'image');m.setAttribute('href',grain(c).toDataURL());m.setAttribute('width',64);m.setAttribute('height',64);p.append(m);$('defs').append(p)}return`url(#${id})`}
const closed=i=>i.t==='shp'&&!['line','arrow','axes'].includes(i.k);
function box(i){if(i.t==='txt'||i.t==='img')return[i.x,i.y,i.x+i.w,i.y+i.h];if(i.p){const p=dec(i.p);let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,y]of p){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}return[a,b,c,d]}return[Math.min(i.x1,i.x2),Math.min(i.y1,i.y2),Math.max(i.x1,i.x2),Math.max(i.y1,i.y2)]}
const union=bs=>bs.reduce((a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]);
const xf=(i,s,ox,oy,dx,dy)=>{const X=x=>f1(ox+(x-ox)*s+dx),Y=y=>f1(oy+(y-oy)*s+dy),o={...i};if(i.p)o.p=enc(dec(i.p).map(q=>[X(q[0]),Y(q[1])]));if('x1'in i){o.x1=X(i.x1);o.x2=X(i.x2);o.y1=Y(i.y1);o.y2=Y(i.y2)}if('x'in i){o.x=X(i.x);o.y=Y(i.y);o.w=f1(i.w*s);o.h=f1(i.h*s);if(i.s)o.s=f1(i.s*s)}else if(s!==1)o.w=Math.max(.5,f1(i.w*s));return o};
const hc=document.createElement('canvas').getContext('2d');hc.lineCap=hc.lineJoin='round';
const bc=new WeakMap,cbox=i=>{let b=bc.get(i);if(!b)bc.set(i,b=box(i));return b};
const hit=(i,x,y,r)=>{const b=cbox(i),m=r+(i.t==='ink'||i.t==='shp'?iw(i)/2:0);if(x<b[0]-m||y<b[1]-m||x>b[2]+m||y>b[3]+m)return false;if(i.t==='txt'||i.t==='img')return true;const p=new Path2D(i.br?inkD(dec(i.p)):pathOf(i));hc.lineWidth=iw(i)*(i.br?.7:1)+r*2;return hc.isPointInStroke(p,x,y)||!!(i.fill&&closed(i)&&hc.isPointInPath(p,x,y))};
const order=()=>[...items.values()].sort((a,b)=>a.z-b.z||(a.id<b.id?-1:1));
const RANK={ink:2,shp:2,txt:1,img:0};
const top_=(x,y,r,f=()=>true)=>order().filter(i=>f(i)&&hit(i,x,y,r)).sort((a,b)=>RANK[b.t]-RANK[a.t]||b.z-a.z)[0];

/* drawing items */
function paint(p,i,d){p.setAttribute('d',d??pathOf(i));if(i.br&&i.t==='ink'){p.setAttribute('fill',i.br==='pencil'?pencilFill(i.c):i.c);p.setAttribute('stroke','none');return}p.setAttribute('stroke',i.c);p.setAttribute('stroke-width',i.w);p.setAttribute('fill',i.fill&&closed(i)?i.c:'none');p.setAttribute('fill-opacity',.18);if(i.hl){p.setAttribute('stroke-opacity',.42);p.style.mixBlendMode='multiply'}if(i.dash)p.setAttribute('stroke-dasharray',`${i.w*3} ${i.w*2.6}`)}
function draw(id){els.get(id)?.remove();els.delete(id);const i=items.get(id);if(!i||edit?.id===id)return;let e;
 if(i.t==='ink'||i.t==='shp'){e=document.createElementNS(NS,'path');paint(e,i);place($('ink'),e,i)}
 else if(i.t==='txt'){e=document.createElement('div');e.textContent=i.txt;e.style.cssText=`left:${+i.x}px;top:${+i.y}px;width:${+i.w}px;font-size:${+i.s}px;font-weight:${i.b?700:400}`;e.style.color=i.c;place($('texts'),e,i)}
 else{e=document.createElement('img');e.alt='';e.loading='lazy';if(i.bg)e.className='bg';e.style.cssText=`left:${+i.x}px;top:${+i.y}px;width:${+i.w}px;height:${+i.h}px`;store.src(i.src).then(u=>e.src=u);place($('imgs'),e,i)}
 e._z=i.z;els.set(id,e)}
const place=(L,e,i)=>{let n=L.lastElementChild;while(n&&n._z>i.z)n=n.previousElementSibling;n?n.after(e):L.prepend(e)};
const SVG=s=>$('live').innerHTML=s;
function showSel(guides=''){for(const i of sel)if(!items.has(i))sel.delete(i);$('selbar').hidden=!sel.size;if(!sel.size)return SVG(guides);const b=union([...sel].map(i=>box(items.get(i)))),k=1/zoom,p=6*k;
 SVG(guides+`<rect x="${b[0]-p}" y="${b[1]-p}" width="${b[2]-b[0]+2*p}" height="${b[3]-b[1]+2*p}" fill="var(--sel)" fill-opacity=".05" stroke="var(--sel)" stroke-width="${1.5*k}" stroke-dasharray="${6*k} ${4*k}"/><circle cx="${b[2]+p}" cy="${b[3]+p}" r="${8*k}" fill="#fff" stroke="var(--sel)" stroke-width="${2*k}"/>`)}

/* changes: list of [id, before|null, after|null]. Saved, mirrored live, undoable. */
let clock=0;const tick=v=>clock=Math.max(Date.now(),clock+1,(v||0)+1);
function apply(ch,hist=true){if(!ch.length)return;busy();const v=tick(Math.max(0,...ch.map(c=>items.get(c[0])?.v||0))),out=[];out.v=v;
 for(const[id,,a]of ch){const n=a?{...a,id,v,e:store.me}:null;n?items.set(id,n):items.delete(id);out.push([id,n]);draw(id)}
 if(hist){undo.push(ch);if(undo.length>200)undo.shift();redo=[]}
 if(sel.size)showSel();hists();if(ch.some(c=>(c[1]||c[2])?.bg)){clearTimeout(vt);vt=setTimeout(settle,60)}const pid=cur;track(store.put(pid,out));text_(pid)}
const back=(a,b,inv)=>{stopEdit();const ch=a.pop();if(!ch)return;b.push(ch);apply(ch.map(([i,x,y])=>inv?[i,y,x]:[i,x,y]).filter(([i,,y])=>!items.has(i)&&!y?false:canBack(items.get(i)||y)),false);hists()};
const hists=()=>{const u=document.querySelector('[data-a=undo]'),r=document.querySelector('[data-a=redo]');if(u){u.disabled=!undo.length;r.disabled=!redo.length}};
const add=o=>{const id=uid(12),z=Math.max(0,...[...items.values()].map(i=>i.z))+1,it={id,z,by:store.me,...o};apply([[id,null,it]]);return id};
let tt;const text_=pid=>{if(!store.owner)return;clearTimeout(tt);tt=setTimeout(()=>{if(pid!==cur||!P())return;const t=[...items.values()].filter(i=>i.t==='txt').map(i=>i.txt).join(' ').slice(0,3000);if(t!==(P().txt||''))track(store.setPage(pid,{...P(),txt:t}))},2500)};
function incoming(ch){for(const[id,i,dv]of ch){const o=items.get(id);if(!i&&dv&&o&&o.v>dv)continue;if(i&&o&&o.v>=i.v)continue;if(!i&&!o)continue;if(edit?.id===id)continue;i?items.set(id,i):items.delete(id);if(i){clock=Math.max(clock,i.v);const w=i.e||i.by;if(w!==store.me&&!i.bg&&Date.now()-opened>1500&&Math.abs(Date.now()-i.v)<20000)tag(w,i)}draw(id);if(i?.bg&&fit)layout()}if(sel.size&&!g)showSel();clearTimeout(vt);vt=setTimeout(settle,200)}

/* snapping */
const anchors=i=>{const b=cbox(i),mx=(b[0]+b[2])/2,my=(b[1]+b[3])/2;if(i.t==='ink'||i.bg)return[];if(i.k==='line'||i.k==='arrow')return[[i.x1,i.y1],[i.x2,i.y2],[(i.x1+i.x2)/2,(i.y1+i.y2)/2]];if(i.k==='poly')return dec(i.p);if(i.k==='tri')return[[mx,i.y1],[b[0],i.y2],[b[2],i.y2],[mx,i.y2]];if(i.k==='rtri')return[[i.x1,i.y1],[i.x1,i.y2],[i.x2,i.y2]];const e=[[mx,my],[mx,b[1]],[mx,b[3]],[b[0],my],[b[2],my]];return i.k==='ellipse'||i.k==='axes'?e:[...e,[b[0],b[1]],[b[2],b[1]],[b[0],b[3]],[b[2],b[3]]]};
function snap(x,y,from,straight){const s=T.snap,r=11/zoom;let best=null,bd=r;
 if(s.points)for(const i of items.values())for(const a of anchors(i)){const d=Math.hypot(a[0]-x,a[1]-y);if(d<bd){bd=d;best=a}}
 if(best)return{x:best[0],y:best[1],on:1};
 if(straight&&from&&s.angles){const a=Math.atan2(y-from[1],x-from[0]),q=Math.round(a/(Math.PI/12))*Math.PI/12,L=Math.hypot(x-from[0],y-from[1]);
  if(Math.abs(a-q)<.075){let l=L;if(s.grid&&Math.abs(Math.sin(2*q))<.01)l=Math.round(L/25)*25;return{x:f1(from[0]+l*Math.cos(q)),y:f1(from[1]+l*Math.sin(q)),deg:((Math.round(-q*180/Math.PI)%360)+360)%360}}}
 if(s.grid){const gx=Math.round(x/25)*25,gy=Math.round(y/25)*25;if(Math.abs(gx-x)<13&&Math.abs(gy-y)<13)return{x:gx,y:gy}}
 return{x:f1(x),y:f1(y)}}
const ring=s=>s.on?`<circle cx="${s.x}" cy="${s.y}" r="${8/zoom}" fill="none" stroke="#e0218a" stroke-width="${2.500/zoom}"/>`:'';
function snapMove(b,dx,dy){const r=8/zoom,out=[],V=view();let g='';for(const ax of[0,1]){const d=ax?dy:dx,e=[b[ax]+d,(b[ax]+b[ax+2])/2+d,b[ax+2]+d];let bd=r,k=0,at=null;
  if(T.snap.points)for(const i of items.values()){if(sel.has(i.id)||i.bg||i.t==='ink')continue;const c=cbox(i);for(const t of[c[ax],(c[ax]+c[ax+2])/2,c[ax+2]])for(const q of e)if(Math.abs(t-q)<bd){bd=Math.abs(t-q);k=t-q;at=t}}
  if(at===null&&T.snap.grid)k=Math.round(e[0]/25)*25-e[0];
  if(at!==null)g+=ax?`<path d="M${V[0]},${at}H${V[2]}" stroke="#e0218a" stroke-width="${1.500/zoom}"/>`:`<path d="M${at},${V[1]}V${V[3]}" stroke="#e0218a" stroke-width="${1.500/zoom}"/>`;out[ax]=d+k}
 if(ruled())out[0]=Math.max(out[0],Math.min(0,edge-b[0]));return[...out,g]}
/* hold the pen still at the end of a stroke to tidy it into a shape */
function tidy(p){const b=box({p:enc(p)}),w=b[2]-b[0],h=b[3]-b[1],D=Math.hypot(w,h);if(D<30)return null;const a=p[0],z=p.at(-1),L=Math.hypot(z[0]-a[0],z[1]-a[1]);
 const off=(q,a,z)=>{const l=Math.hypot(z[0]-a[0],z[1]-a[1])||1;return Math.abs((z[0]-a[0])*(a[1]-q[1])-(a[0]-q[0])*(z[1]-a[1]))/l};
 if(L>D*.75&&Math.max(...p.map(q=>off(q,a,z)))<L*.08){const s=snap(...a),e=snap(...z,[s.x,s.y],1);return{k:'line',x1:s.x,y1:s.y,x2:e.x,y2:e.y}}
 if(L>D*.3)return null;
 const rdp=q=>{if(q.length<3)return q;let m=0,j=0;for(let i=1;i<q.length-1;i++){const d=off(q[i],q[0],q.at(-1));if(d>m){m=d;j=i}}return m>D*.085?[...rdp(q.slice(0,j+1)).slice(0,-1),...rdp(q.slice(j))]:[q[0],q.at(-1)]};
 let far=0;p.forEach((q,i)=>{if(Math.hypot(q[0]-a[0],q[1]-a[1])>Math.hypot(p[far][0]-a[0],p[far][1]-a[1]))far=i});
 let c=[...rdp(p.slice(0,far+1)).slice(0,-1),...rdp(p.slice(far)).slice(0,-1)];
 c=c.filter((q,i)=>off(q,c[(i+c.length-1)%c.length],c[(i+1)%c.length])>D*.07);
 const ell=()=>{const m=Math.abs(w-h)<.16*Math.max(w,h),r=(w+h)/4,cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;return m?{k:'ellipse',x1:f1(cx-r),y1:f1(cy-r),x2:f1(cx+r),y2:f1(cy+r)}:{k:'ellipse',x1:b[0],y1:b[1],x2:b[2],y2:b[3]}};
 const dev=p.reduce((s,q)=>s+Math.abs(Math.hypot((q[0]-(b[0]+b[2])/2)/(w/2||1),(q[1]-(b[1]+b[3])/2)/(h/2||1))-1),0)/p.length;
 if(dev<.075)return ell();
 if(c.length===3)return{k:'poly',p:enc(c.map(q=>{const s=snap(...q);return[s.x,s.y]}))};
 if(c.length===4){const sq=c.every((q,i)=>{const n=c[(i+1)%4],t=Math.atan2(n[1]-q[1],n[0]-q[0]);return Math.abs(Math.sin(2*t))<.35});if(sq){const s=snap(b[0],b[1]),e=snap(b[2],b[3]);return{k:'rect',x1:s.x,y1:s.y,x2:e.x,y2:e.y}}return{k:'poly',p:enc(c)}}
 return dev<.16?ell():null}

/* pointer input */
let space=false;const glide=e=>({pan:1,l:[e.clientX,e.clientY],t:e.timeStamp,v:[0,0],move(_,ev){const dx=this.l[0]-ev.clientX,dy=this.l[1]-ev.clientY,dt=Math.max(1,ev.timeStamp-this.t);pan(dx,dy);const q=Math.min(1,55/(Math.hypot(dx,dy)/dt*16||1));this.v=[dx/dt*16*q,dy/dt*16*q];this.t=ev.timeStamp;this.l=[ev.clientX,ev.clientY]},
 up(_,ev){if(ev.timeStamp-this.t>60)return;let[a,b]=this.v;const pid=cur,go=()=>{if(g||fingers.size||pid!==cur||Math.hypot(a,b)<.4)return;pan(a,b);a*=.94;b*=.94;requestAnimationFrame(go)};go()}});
let g=null;const fingers=new Map;let pinch=null;
const at=e=>{const r=$('page').getBoundingClientRect();const x=(e.clientX-r.left)/zoom;const y=(e.clientY-r.top)/zoom;return[ruled()?Math.max(edge,x):x,y]};
const style=()=>({c:T.col,w:T.w});
$('desk').addEventListener('pointerdown',e=>{if(e.target.closest('#edit,button')||!P())return;pops();if(e.button===2)return;if(e.pointerType==='mouse'&&(e.button===1||space)){e.preventDefault();if(!g){$('desk').setPointerCapture(e.pointerId);g=glide(e);g.id=e.pointerId}return}
 if(innerWidth<=820)side(false);
 if(e.pointerType==='pen'&&!T.penSeen){T.penSeen=true;T.penOnly=true;save();bar();note('Pen detected: fingers now move the page and the pen draws. “Pen only” changes this.')}
 if(e.pointerType==='touch'){fingers.set(e.pointerId,[e.clientX,e.clientY]);if(fingers.size===2){if(g){g.cancel?.();g=null;SVG('')}const[a,b]=[...fingers.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),z:zoom,c:[(a[0]+b[0])/2,(a[1]+b[1])/2],t:e.timeStamp};return}
  if(fingers.size>2||pinch)return;if(T.penOnly){if(g)return;g=glide(e);g.id=e.pointerId;e.preventDefault();return}}
 else if(g?.pan)g=null;
 if(g)return;const wasEd=edit;if(wasEd)stopEdit();if(canAdd()&&!['pan','select'].includes(T.tool))busy();
 const[x,y]=at(e);const look_=!canAdd()&&T.tool!=='select';
 if(T.tool==='text'&&e.pointerType==='mouse')e.preventDefault();
 $('desk').setPointerCapture(e.pointerId);g=look_||T.tool==='pan'?glide(e):START[e.buttons&32?'erase':T.tool]?.(x,y,e)||null;if(g)g.id=e.pointerId});
$('desk').addEventListener('pointermove',e=>{if(fingers.has(e.pointerId)){fingers.set(e.pointerId,[e.clientX,e.clientY]);if(pinch&&fingers.size===2){const[a,b]=[...fingers.values()],c=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(!pinch.go&&Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-pinch.d)<8&&Math.hypot(c[0]-pinch.c[0],c[1]-pinch.c[1])<8)return;pinch.go=1;setZoom(pinch.z*Math.hypot(a[0]-b[0],a[1]-b[1])/pinch.d,c);pan(pinch.c[0]-c[0],pinch.c[1]-c[1]);pinch.c=c;return}}
 if(!g||g.id!==e.pointerId)return;if(g.pan)return g.move(0,e);const ev=e.getCoalescedEvents?.();for(const q of g.many&&ev?.length?ev:[e])g.move(at(q),q);if(g.guess)g.guess((e.getPredictedEvents?.()||[]).map(at));if(g.show&&!g.raf){const k=g;k.raf=requestAnimationFrame(()=>{k.raf=0;if(g===k)k.show()})}});
const end=e=>{fingers.delete(e.pointerId);if(!fingers.size){if(pinch&&!pinch.go&&e.type==='pointerup'&&e.timeStamp-pinch.t<280)back(undo,redo,1);pinch=null}if(!g||g.id!==e.pointerId)return;const k=g;g=null;e.type==='pointercancel'?(k.cancel?.(),SVG('')):k.up(at(e),e)};
$('desk').addEventListener('pointerup',end);$('desk').addEventListener('pointercancel',end);
$('desk').addEventListener('contextmenu',e=>e.preventDefault());$('desk').addEventListener('touchstart',e=>{if(P()&&!e.target.closest('#edit,button'))e.preventDefault()},{passive:false});
const inkStart=hl=>(x,y,e)=>{const dash=T.dash&&!hl&&T.br==='ball',br=hl||dash?null:T.br,pen=e.pointerType==='pen'&&e.pressure>0,k=1-Math.min(90,T.steady)*.0088,gap=.9/Math.max(1,zoom);
 const p=[[x,y]],sens=v=>Math.pow(Math.min(1,Math.max(.02,v)),.75);let pr=pen?sens(e.pressure):.42,s=[x,y],raw=[x,y],lt=e.timeStamp,tm,shape=null,last=[x,y],pred=[];const r=[pr];
 const st={t:'ink',c:T.col,w:hl?T.hw:T.w,...(hl?{hl:1}:{}),...(br?{br,th:T.sens/100}:{}),...(dash?{dash:1}:{})};const el=document.createElementNS(NS,'path');SVG('');$('live').append(el);
 const show=()=>{if(shape)return paint(el,{...st,br:undefined,t:'shp',...shape});const q=[...p,...(shape?[]:[raw,...pred])];paint(el,st,inkPath(st,q,[...r,...q.slice(p.length).map(()=>pr)]))};
 const arm=()=>{clearTimeout(tm);if(T.snap.tidy&&!hl)tm=setTimeout(()=>{shape=tidy([...p,raw]);if(shape)show()},480)};show();
 return{many:1,show,move([x,y],q){if(shape)return;const d=Math.hypot(x-raw[0],y-raw[1]),dt=Math.max(1,q.timeStamp-lt);if(q.timeStamp>lt){const t=pen?sens(q.pressure||pr):Math.max(.12,.8-d*zoom/dt*.26);pr+=(t-pr)*(pen?.45:.2);lt=q.timeStamp}raw=[x,y];
   if(Math.hypot(x-last[0],y-last[1])>2.5/zoom){last=[x,y];arm()}
   if(hl&&(T.hs||q.shiftKey)){const a=snap(x,y,p[0],1);p.length=1;raw=T.snap.angles?[a.x,a.y]:[x,y];return}
   s=[s[0]+(x-s[0])*k,s[1]+(y-s[1])*k];const l=p.at(-1);if(Math.hypot(s[0]-l[0],s[1]-l[1])>gap){p.push([f1(s[0]),f1(s[1])]);r.push(pr)}},
  guess(q){pred=T.steady>60||(hl&&T.hs)?[]:q.slice(0,2)},cancel(){clearTimeout(tm)},
  up(){clearTimeout(tm);SVG('');if(shape)return void add({t:'shp',c:st.c,w:st.w,...(T.dash?{dash:1}:{}),...shape});const l=p.at(-1);if(Math.hypot(raw[0]-l[0],raw[1]-l[1])>.3){p.push(raw);r.push(pr)}
   for(let k=0;k<p.length;k+=3000){const a=p.slice(k,k+3001);if(k&&a.length<2)break;add({...st,p:enc(a),...(br?{r:r.slice(k,k+3001).map(v=>Math.round(v*99)).join(' ')}:{}),...(k?{cs:1}:{}),...(k+3001<p.length?{ce:1}:{})})}}}};
/* precise eraser: cuts strokes where it touches and keeps the rest */
const pieces=(i,rad)=>{const a=dec(i.p),b=decR(i.r),p=[a[0]],r=[b[0]??.5],step=Math.max(1,rad/3);for(let k=1;k<a.length;k++){const n=Math.ceil(Math.hypot(a[k][0]-a[k-1][0],a[k][1]-a[k-1][1])/step)||1;for(let j=1;j<=n;j++){const t=j/n;p.push([f1(a[k-1][0]+(a[k][0]-a[k-1][0])*t),f1(a[k-1][1]+(a[k][1]-a[k-1][1])*t)]);r.push((b[k-1]??.5)+((b[k]??.5)-(b[k-1]??.5))*t)}}return[{p,r,cs:i.cs,ce:i.ce}]};
const asItem=(i,f)=>{const o={...i,p:enc(f.p)};if(i.br)o.r=f.r.map(v=>Math.round(v*99)).join(' ');delete o.cs;delete o.ce;if(f.cs)o.cs=1;if(f.ce)o.ce=1;return o};
const START={pen:inkStart(false),high:inkStart(true),
 erase(x,y){const gone=new Map,cutm=new Map,r=T.ew/2/zoom,fine=T.er==='precise';let l=[x,y];
  const rub=(x,y)=>{for(const i of items.values()){if(gone.has(i.id)||i.t==='img'||i.t==='txt'||(T.eh&&!i.hl)||!canEd(i))continue;
    if(!fine||i.t==='shp'){if(hit(i,x,y,r)){gone.set(i.id,i);els.get(i.id)?.setAttribute('opacity',.15)}continue}
    const b=cbox(i),m=r+iw(i)*.35;if(x<b[0]-m||y<b[1]-m||x>b[2]+m||y>b[3]+m)continue;
    const fs=cutm.get(i.id)?.f||pieces(i,r),out=[];let ch=false;for(const f of fs){let c=null;const keepit=(p,k)=>{if(!c){c={p:[],r:[],cs:k?1:f.cs};out.push(c)}c.p.push(p);c.r.push(f.r[k])};
      f.p.forEach((p,k)=>{if(Math.hypot(p[0]-x,p[1]-y)<m){ch=true;if(c){c.ce=1;c=null}}else keepit(p,k)});if(c)c.ce=f.ce}
    if(ch){const f=out.filter(f=>f.p.length>1);cutm.set(i.id,{i,f});const e=els.get(i.id);if(e)paint(e,i,f.map(q=>pathOf(asItem(i,q))).join('')||'M0 0')}}};
  const dot=(x,y)=>SVG(`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff8" stroke="#5a5e78" stroke-width="${1.5/zoom}"/>`);rub(x,y);dot(x,y);
  return{many:1,move([x,y]){const n=Math.ceil(Math.hypot(x-l[0],y-l[1])/(r*.8))||1;for(let k=1;k<=n;k++)rub(l[0]+(x-l[0])*k/n,l[1]+(y-l[1])*k/n);l=[x,y];dot(x,y)},cancel(){for(const i of[...gone.keys(),...cutm.keys()])draw(i)},
   up(){SVG('');const ch=[...gone].map(([i,o])=>[i,o,null]);for(const{i,f}of cutm.values()){if(!items.has(i.id))continue;ch.push([i.id,items.get(i.id),null]);for(const q of f){const id=uid(12);ch.push([id,null,{...asItem(i,q),id,by:store.me}])}}apply(ch)}}},
 shape(x,y){const s=snap(x,y),st={t:'shp',k:T.shape,...style(),x1:s.x,y1:s.y,x2:s.x,y2:s.y,...(T.dash?{dash:1}:{}),...(T.fill?{fill:1}:{})};const el=document.createElementNS(NS,'path');const str=T.shape==='line'||T.shape==='arrow';SVG(ring(s));let moved=false;
  return{move([x,y],q){let e=snap(x,y,[st.x1,st.y1],str);if(!str&&!e.on){const a=e.x-st.x1,b=e.y-st.y1;if(q.shiftKey||(T.snap.angles&&Math.abs(Math.abs(a)-Math.abs(b))<9))e={x:e.x,y:st.y1+Math.abs(a)*(b<0?-1:1)}}st.x2=e.x;st.y2=e.y;moved=true;
   SVG(ring(s)+ring(e)+(e.deg!==undefined?`<text x="${x+16/zoom}" y="${y-14/zoom}" font-size="${15/zoom}" font-weight="700" fill="#c0146f">${e.deg}°</text>`:''));paint(el,st);$('live').prepend(el)},up(){SVG('');if(moved&&Math.hypot(st.x2-st.x1,st.y2-st.y1)>5)add(st)}}},
 text(x,y){return{move(){},up([a,b]){const i=top_(a,b,4,i=>i.t==='txt'&&canEd(i));startEdit(i||{x:f1(x),y:f1(y-T.size*.65),w:460,h:0,s:T.size,c:T.col,b:T.bold?1:0,txt:''},!i)}}},
 select(x,y,e){if(!P())return null;const b=sel.size&&union([...sel].map(i=>box(items.get(i)))),p=6/zoom;
  if(b&&Math.hypot(x-b[2]-p,y-b[3]-p)<20/zoom){const o=[...sel].map(i=>items.get(i)),D=Math.hypot(b[2]-b[0],b[3]-b[1])||1;return drag(o,([a,c])=>{const s=Math.max(.1,((a-b[0])*(b[2]-b[0])+(c-b[1])*(b[3]-b[1]))/D/D);return[i=>xf(i,s,b[0],b[1],0,0),'']})}
  const inside=b&&x>b[0]-p&&x<b[2]+p&&y>b[1]-p&&y<b[3]+p;if(!inside){const i=top_(x,y,7/zoom,canEd);if(!e.shiftKey)sel.clear();if(i)sel.add(i.id);showSel();if(!i)return lasso(x,y)}
  const o=[...sel].map(i=>items.get(i)),bb=union(o.map(box));return drag(o,([a,c])=>{const[dx,dy,gl]=snapMove(bb,a-x,c-y);return[i=>xf(i,1,0,0,dx,dy),gl]},x,y)}};
const drag=(o,f,x,y)=>{let m=false,s=null;return{move(q){if(x!==undefined&&!m&&Math.hypot(q[0]-x,q[1]-y)<4/zoom)return;m=true;const[t,gl]=f(q);s=gl;for(const i of o){items.set(i.id,t(i));draw(i.id)}showSel(gl)},cancel(){for(const i of o){items.set(i.id,i);draw(i.id)}},up(){if(!m)return showSel();apply(o.filter(i=>items.has(i.id)).map(i=>[i.id,i,items.get(i.id)]));showSel()}}};
const lasso=(x,y)=>({move([a,b]){this.b=[Math.min(x,a),Math.min(y,b),Math.max(x,a),Math.max(y,b)];const q=this.b;SVG(`<rect x="${q[0]}" y="${q[1]}" width="${q[2]-q[0]}" height="${q[3]-q[1]}" fill="var(--sel)" fill-opacity=".1" stroke="var(--sel)" stroke-width="${1.500/zoom}"/>`)},up(){const q=this.b;if(q)for(const i of items.values()){const b=cbox(i);if(canEd(i)&&b[0]>=q[0]&&b[1]>=q[1]&&b[2]<=q[2]&&b[3]<=q[3])sel.add(i.id)}showSel()}});

/* text */
function startEdit(i,fresh){sel.clear();showSel();const t=document.createElement('textarea');t.id='typing';t.setAttribute('aria-label','Text');edit={id:i.id,i:{...i},t,fresh,o:fresh?null:items.get(i.id)};if(!fresh){draw(i.id);T.size=i.s;T.bold=!!i.b;bar()}t.value=i.txt;$('edit').append(t);t.oninput=()=>{size_();busy()};t.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')stopEdit()};size_();t.focus()}
function size_(){if(!edit)return;const{i,t}=edit;t.style.cssText=`left:${i.x}px;top:${i.y}px;width:${i.w}px;font-size:${i.s}px;font-weight:${i.b?700:400};color:${i.c};height:0`;i.h=t.scrollHeight;t.style.height=i.h+'px'}
function stopEdit(){if(!edit)return;const{i,t,o}=edit;size_();i.txt=t.value;edit=null;t.remove();if(o){if(!i.txt.trim())apply([[o.id,o,null]]);else if(i.txt!==o.txt||i.s!==o.s||i.c!==o.c||!!i.b!==!!o.b)apply([[o.id,o,i]]);else draw(o.id)}else if(i.txt.trim())add({t:'txt',...i})}
const SUB='₀₁₂₃₄₅₆₇₈₉₊₋₍₎',SUP='⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁽⁾',PL='0123456789+-()';
const insert=s=>{const t=edit?.t;if(!t)return note('Choose the text tool and tap the page first.');t.setRangeText(s,t.selectionStart,t.selectionEnd,'end');t.focus();size_()};
function script(to){const t=edit?.t;if(!t)return note('Select some numbers inside a text box first.');let a=t.selectionStart,b=t.selectionEnd;if(a===b)while(a&&PL.includes(t.value[a-1])&&t.value[a-1]!=='(')a--;const s=[...t.value.slice(a,b)].map(c=>{let k=PL.indexOf(c);if(k<0)k=SUB.indexOf(c);if(k<0)k=SUP.indexOf(c);return k<0?c:to[k]}).join('');if(!s)return note('Type or select a number first, then press this.');t.setRangeText(s,a,b,'end');t.focus();size_()}

/* page view */
/* every page is an endless canvas: cx,cy is where its starting corner sits on screen */
let cx=0,cy=0,vt,edge=0,fitW=true,cap=1.35;const pdfs=()=>[...items.values()].filter(i=>i.bg),ruled=()=>P()?.paper==='ruled';/* ruled paper has a left edge beside its red margin; everything else is endless */
const findEdge=()=>{let m=0;if(ruled())for(const i of items.values()){const x=cbox(i)[0];if(x<-12)m=Math.min(m,x-20)}edge=m};
const cams=mem.get('cams',{});
const view=()=>{const d=$('desk');return[-cx/zoom,-cy/zoom,(d.clientWidth-cx)/zoom,(d.clientHeight-cy)/zoom]};
const extent=l=>l.length?union(l.map(i=>{const b=box(i),m=i.t==='ink'||i.t==='shp'?iw(i)/2:0;return[b[0]-m,b[1]-m,b[2]+m,b[3]+m]})):null;
function paper(){const p=P()?.paper,e=$('paper').style;let s=p==='ruled'?35:25;while(s*zoom<11)s*=2;const z=s*zoom,l=(d,c)=>`linear-gradient(${d}${c} 1px,transparent 1px)`;
 e.backgroundImage=p==='ruled'?l('','#b9cdf0'):p==='grid'?l('','#cbd6ee')+','+l('90deg,','#cbd6ee'):p==='dots'?`radial-gradient(circle at 1.5px 1.5px,#9aa5c4 ${Math.min(1.5,Math.max(.8,zoom*1.4))}px,transparent 1.8px)`:'none';
 const o=p==='dots'?1.5:0;e.backgroundSize=p==='ruled'?`100% ${z}px`:`${z}px ${z}px`;e.backgroundPosition=`${p==='ruled'?0:(cx%z)-o}px ${(cy%z)-o}px`;const L=p==='ruled'?cx+edge*zoom:0;e.left=Math.max(0,L)+'px';$('paper').classList.toggle('edge',L>0);$('margin').hidden=p!=='ruled';$('margin').style.transform=`translateX(${cx+90*zoom}px)`}
/* fit the PDF, or the starting column, across the screen */
function widen(top){const l=pdfs(),u=l.length?union(l.map(cbox)):[0,0,W,SH],w=$('desk').clientWidth,y=-cy/zoom;zoom=Math.max(.08,Math.min(l.length?3:cap,(w-28)/(u[2]-u[0])));cx=(w-(u[0]+u[2])*zoom)/2;cy=top?14-u[1]*zoom:-y*zoom}
/* PDF pages: each has a small menu in its corner, for whoever runs the notebook */
const pdfPages=()=>pdfs().sort((a,b)=>a.y-b.y||a.x-b.x);let pbk='';
function pdfButtons(){const l=store.owner&&canAdd()?pdfPages():[],k=cur+l.map(i=>[i.id,i.x,i.y,i.w]).join();if(k===pbk)return;pbk=k;$('pdfb').innerHTML=l.map((i,n)=>`<button class="pdfm" data-i="${esc(i.id)}" style="left:${+i.x+ +i.w}px;top:${+i.y}px" aria-label="Options for PDF page ${n+1}" title="PDF page ${n+1}">${ic('dots')}</button>`).join('')}
$('pdfb').onclick=e=>{const b=e.target.closest('button');if(!b)return;const l=pdfPages(),n=l.findIndex(i=>i.id===b.dataset.i);if(n<0)return;menu(b,[['Fit view to this page',()=>{const r=cbox(l[n]);cy=$('desk').clientHeight/2-(r[1]+r[3])/2*zoom;fitPage()}],l.length>1&&['Choose pages to delete',()=>pickPdf(l[n].id)],[`Delete PDF page ${n+1}`,()=>askPdf([l[n].id]),1]])};
const onPdf=ids=>{const r=ids.map(i=>cbox(items.get(i)));return[...items.values()].filter(i=>{if(i.bg)return false;const b=cbox(i),x=(b[0]+b[2])/2,y=(b[1]+b[3])/2;return r.some(q=>x>=q[0]&&x<=q[2]&&y>=q[1]&&y<=q[3])})};
function askPdf(ids){stopEdit();const l=pdfPages(),n=ids.map(i=>l.findIndex(p=>p.id===i)+1).sort((a,b)=>a-b),one=ids.length===1,k=onPdf(ids).length;
 modal(`<h2>Delete ${one?'PDF page '+n[0]:ids.length+' PDF pages'}?</h2>${one?'':`<p>Pages ${n.join(', ')}</p>`}${k?`<label class="opt"><input type="checkbox" id="wn" checked><span>Also delete the notes written on ${one?'it':'them'}<small>The pages below move up to fill the space. Untick to keep the notes where they are and leave the space.</small></span></label>`:'<p>The pages below move up to fill the space.</p>'}<p>You can undo this straight afterwards.</p><div class="row"><button data-no>Cancel</button><button class="bad" id="yes">Delete</button></div>`);
 dlg.querySelector('[data-no]').onclick=shut;$('yes').onclick=()=>{const w=!k||$('wn').checked;shut();delPdf(ids,w)}}
function delPdf(ids,close_){const l=pdfPages(),gone=new Set(ids.filter(i=>items.has(i)));if(!gone.size)return;const ch=[],cuts=[];l.forEach((p,n)=>{if(gone.has(p.id)&&close_)cuts.push([p.y+p.h,l[n+1]?l[n+1].y-p.y:p.h+14])});
 if(close_)for(const i of onPdf([...gone]))gone.add(i.id);for(const i of items.values()){if(gone.has(i.id)){ch.push([i.id,i,null]);continue}const b=cbox(i),m=i.bg?b[1]+1:(b[1]+b[3])/2,d=cuts.reduce((t,c)=>m>=c[0]?t+c[1]:t,0);if(d)ch.push([i.id,i,xf(i,1,0,0,0,-d)])}
 sel.clear();showSel();apply(ch);note(`${ids.length===1?'PDF page':ids.length+' PDF pages'} deleted. Use Undo to bring ${ids.length===1?'it':'them'} back.`)}
function pickPdf(first){const l=pdfPages();modal(`<h2>Choose pages to delete</h2><div class="thumbs">${l.map((i,n)=>`<label><input type="checkbox" value="${esc(i.id)}"${i.id===first?' checked':''}><img alt="" data-s="${n}" loading="lazy"><span>Page ${n+1}</span></label>`).join('')}</div><div class="row"><button data-no>Cancel</button><button class="bad" id="yes">Delete</button></div>`);
 dlg.querySelectorAll('[data-s]').forEach(e=>store.src(l[e.dataset.s].src).then(u=>e.src=u));const got=()=>[...dlg.querySelectorAll('.thumbs input:checked')].map(e=>e.value),upd=()=>{const n=got().length;$('yes').disabled=!n;$('yes').textContent=n?`Delete ${n} page${n>1?'s':''}`:'Delete'};upd();dlg.querySelector('.thumbs').onchange=upd;dlg.querySelector('[data-no]').onclick=shut;$('yes').onclick=()=>{const g=got();shut();askPdf(g)}}
const fitWidth=()=>{fit=false;fitW=true;cap=3;widen(false);const l=pdfs().map(cbox);if(l.length){const hi=Math.min(...l.map(b=>b[1])),lo=Math.max(...l.map(b=>b[1]));cy=Math.max(14-lo*zoom,Math.min(14-hi*zoom,cy))}layout();if(sel.size)showSel()};
function fitPage(){const v=view(),m=(v[1]+v[3])/2,d=$('desk'),l=pdfs().map(cbox),b=l.length?l.sort((a,b)=>Math.abs((a[1]+a[3])/2-m)-Math.abs((b[1]+b[3])/2-m))[0]:[0,Math.max(0,Math.floor(m/SH))*SH,W,0];if(!l.length)b[3]=b[1]+SH;fit=fitW=false;zoom=Math.max(.08,Math.min(3,(d.clientWidth-28)/(b[2]-b[0]),(d.clientHeight-28)/(b[3]-b[1])));cx=(d.clientWidth-(b[0]+b[2])*zoom)/2;cy=(d.clientHeight-(b[1]+b[3])*zoom)/2;layout();if(sel.size)showSel()}
function layout(){if(!P())return;if(fit)widen(true);
 if(ruled())cx=Math.min(cx,16-edge*zoom);
 $('page').style.transform=`translate(${cx}px,${cy}px) scale(${zoom})`;$('page').classList.add('go');$('page').style.setProperty('--iz',1/zoom);paper();const z=$('zv');if(z)z.textContent=Math.round(zoom*100)+'% ▾';clearTimeout(vt);vt=setTimeout(settle,160)}
function settle(){$('page').classList.remove('go');if(!P())return;const was=edge;findEdge();if(edge!==was)layout();pdfButtons();const v=view();$('lost').hidden=!items.size||[...items.values()].some(i=>{const b=cbox(i);return b[2]>v[0]&&b[0]<v[2]&&b[3]>v[1]&&b[1]<v[3]});
 if(!fit){delete cams[cur];cams[cur]=[f1(cx),f1(cy),Math.round(zoom*1000)/1000];const k=Object.keys(cams);if(k.length>60)delete cams[k[0]];mem.set('cams',cams)}}
const pan=(dx,dy)=>{fit=false;cx-=dx;cy-=dy;layout()};
function setZoom(z,c){const r=$('desk').getBoundingClientRect(),x=c?c[0]-r.left:r.width/2,y=c?c[1]-r.top:r.height/2,n=Math.max(.08,Math.min(5,z));fit=fitW=false;cx=x-(x-cx)*n/zoom;cy=y-(y-cy)*n/zoom;zoom=n;layout();if(sel.size)showSel()}
function showAll(){const b=extent([...items.values()]),d=$('desk');if(!b){fit=fitW=true;return layout()}fit=fitW=false;const w=b[2]-b[0],h=b[3]-b[1];zoom=Math.max(.08,Math.min(1.5,(d.clientWidth-60)/w,(d.clientHeight-60)/h));cx=d.clientWidth/2-(b[0]+w/2)*zoom;cy=d.clientHeight/2-(b[1]+h/2)*zoom;layout();if(sel.size)showSel()}
$('lost').onclick=showAll;
function openPage(id){if(id===cur&&close)return;stopEdit();close?.();close=null;cur=id;opened=Date.now();$('tips').replaceChildren();$('pdfb').replaceChildren();pbk='';tags.clear();say({pg:id,ed:false});if(jobs.length)jobsUI();mem.set('page:'+(store.nb||''),id);items=new Map;edge=0;els.clear();undo=[];redo=[];sel.clear();showSel();for(const x of['imgs','texts','ink','live'])$(x).replaceChildren();const cm=cams[id];fit=fitW=!cm;cap=1.35;if(cm)[cx,cy,zoom]=cm;$('desk').classList.toggle('open',!!id);$('lost').hidden=true;
 if(id){$('empty').hidden=true;$('wrap').hidden=false;layout();close=store.open(id,incoming)}else{$('wrap').hidden=true;home()}list();bar();hists()}
function home(){const e=$('empty');e.hidden=false;e.innerHTML=store.owner&&store.write?`<h2>Your notebook is ready</h2><p>Start with a page to write on. You can add sections for each class or topic later.</p><button class="cta" id="first">Start a page</button> <button class="add" id="opdf" style="width:auto">Open a PDF</button>`:`<h2>Nothing here yet</h2><p>Pages will appear as soon as your teacher adds one.</p>`;$('opdf')&&($('opdf').onclick=()=>choose('application/pdf,.pdf'));$('first')&&($('first').onclick=async()=>{$('first').disabled=true;const s=uid();await track(store.setSec(s,{name:'Class notes',c:SEC[0],ord:1}));newPage(s,'Page 1')})}

/* people: who has the notebook open, which page they are on and who is editing */
let folk=[],tell=null,opened=0,et,St={ch:mem.get('char','')||roll3(),an:mem.get('anon',false),pg:null,ed:false};mem.set('char',St.ch);const tags=new Map;
const say=p=>{if(Object.entries(p).every(([k,v])=>St[k]===v))return;Object.assign(St,p);tell?.(p)};
const busy=()=>{say({ed:true});clearTimeout(et);et=setTimeout(()=>say({ed:false}),4000)};
const nameOf=p=>p.name&&!p.an?p.name.slice(0,40):charName(p.ch);
const face=p=>p.name&&!p.an&&(p.signed||p.img)?p.img?`<img src="${esc(p.img)}" alt="">`:`<i style="background:${solid(p.name)}">${esc(initials(p.name))}</i>`:charFace(p.ch);
const bub=(p,x='')=>`<span class="bub${p.ed?' ed':''}" title="${esc(nameOf(p)+(p.me?' (you)':'')+(p.ed?', editing':''))}">${face(p)}${p.ed?`<em>${ic('pen')}</em>`:''}${x}</span>`;
const where=p=>pages[p.pg]?.title;
function setFolk(l){const m=new Map;for(const p of l){const o=m.get(p.k);if(!o)m.set(p.k,{...p,keys:[p.item]});else{o.keys.push(p.item);if(p.ed&&!o.ed||p.tab)Object.assign(o,{pg:p.pg,ch:p.ch,an:p.an,tab:p.tab});o.ed=o.ed||p.ed}}
 folk=[...m.values()].sort((a,b)=>a.me-b.me||b.ed-a.ed||nameOf(a).localeCompare(nameOf(b)));const n=innerWidth<=560?2:5,o=folk.filter(p=>!p.me),me=folk.find(p=>p.me),more=o.length-n;
 $('people').hidden=!folk.length;$('people').innerHTML=o.slice(0,n).map(p=>bub(p)).join('')+(more>0?`<span class="bub"><i class="plus">+${more}</i></span>`:'')+(me?bub(me):'');const ed=o.filter(p=>p.ed).length;$('people').setAttribute('aria-label',`${folk.length} ${folk.length===1?'person':'people'} here${ed?`, ${ed} other${ed>1?'s':''} editing`:''}. Show list`);
 whoRows();if($('whos'))whoList();
 /* no two people share a character name */
 if(me&&(me.an||!me.name)&&o.some(p=>(p.an||!p.name)&&charName(p.ch)===charName(me.ch)&&p.k<me.k)){const used=new Set(folk.map(p=>charName(p.ch)));let c;for(let t=0;t<40&&(!c||used.has(charName(c)));t++)c=roll3();mem.set('char',c);say({ch:c})}}
function whoRows(){for(const e of $('list').querySelectorAll('.who')){const s=e.dataset.who.split(' '),l=folk.filter(p=>!p.me&&s.includes(p.pg));e.innerHTML=l.slice(0,3).map(p=>bub(p)).join('')+(l.length>3?`<small>+${l.length-3}</small>`:'')}}
function tag(w,i){const p=folk.find(p=>p.keys.includes(w));if(!p||p.me)return;const b=i.t==='ink'?dec(i.p).at(-1):[box(i)[2],box(i)[3]];let t=tags.get(p.k);if(!t){t={e:document.createElement('div')};t.e.className='tip';tags.set(p.k,t);$('tips').append(t.e)}t.e.innerHTML=bub({...p,ed:false})+`<b>${esc(nameOf(p))}</b>`;t.e.style.left=b[0]+'px';t.e.style.top=b[1]+'px';clearTimeout(t.t);t.t=setTimeout(()=>{t.e.remove();tags.delete(p.k)},4500)}
function whoList(){const me=folk.find(p=>p.me);$('whos').innerHTML=`<h3>Here now</h3>`+[...(me?[me]:[]),...folk.filter(p=>!p.me)].map((p,k)=>`<button class="pers" data-go="${esc(p.pg||'')}"${where(p)&&p.pg!==cur?'':' data-same="1"'}>${bub(p)}<span>${esc(nameOf(p))}${p.me?' (you)':''}<small>${where(p)?(p.ed?'Editing ':'Looking at ')+esc(where(p)):'Just arrived'}</small></span></button>`).join('')+
 `<div class="mine">${me&&(me.an||!me.name||!me.signed)?'<button id="w-new">New character</button>':''}${me?.name?`<button id="w-an">${me.an?'Show my name':'Show me as a character'}</button>`:''}${store.kind==='fire'?`<button id="w-nm">${me?.name?'Change my name':'Add my name'}</button>${me&&!me.signed?'<button id="w-go">Sign in with Google</button>':''}`:''}</div>`;
 $('whos').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{if(b.dataset.same)return;pops();openPage(b.dataset.go)});const on=(i,f)=>{if($(i))$(i).onclick=f};
 on('w-new',()=>{const c=roll3();mem.set('char',c);say({ch:c})});on('w-an',()=>{mem.set('anon',!St.an);say({an:!St.an})});on('w-nm',()=>{pops();ask('Your name',[['nm','Name others will see',me?.name||'']],'Save',v=>{store.ident.name=v.nm.slice(0,40);mem.set('name',store.ident.name);mem.set('anon',false);St.an=false;tell?.({an:false})})});on('w-go',()=>store.google?.())}
$('people').onclick=()=>{if($('whos'))return pops();pops();const p=document.createElement('div');p.className='pop ctx';p.id='whos';$('app').append(p);whoList();const r=$('people').getBoundingClientRect();p.style.top=r.bottom+8+'px';p.style.left=Math.max(6,Math.min(r.right-p.offsetWidth,innerWidth-p.offsetWidth-6))+'px'};
async function meet(s){if(!s.here)return;const t=await s.here(setFolk);if(!t)return;tell=t;t({...St,...(s.kind==='claude'?{k:s.me}:{})})}

/* sidebar: sections hold pages, pages hold subpages (lv 0 to 2, in reading order) */
const by=o=>Object.entries(o).sort((a,b)=>a[1].ord-b[1].ord||(a[0]<b[0]?-1:1)),inSec=s=>by(pages).filter(x=>x[1].sec===s),MAXLV=2;
const shutd=mem.get('shut',{}),fold=(i,v)=>{v?shutd[i]=1:delete shutd[i];mem.set('shut',shutd)};
const tree=s=>{let pr=-1;return inSec(s).map(([i,p])=>({i,p,lv:pr=Math.min(p.lv||0,pr+1,MAXLV)}))};
const group=(t,id)=>{const k=t.findIndex(r=>r.i===id);let n=k+1;while(k>=0&&t[n]&&t[n].lv>t[k].lv)n++;return k<0?[]:t.slice(k,n)};
const shownRows=t=>{let hide=9;return t.filter((r,k)=>{if(r.lv>hide)return false;hide=9;r.kids=(t[k+1]?.lv??0)>r.lv;if(r.kids&&shutd[r.i])hide=r.lv;return true})};
const reveal=id=>{const s=pages[id]?.sec;if(!s)return;fold(s,0);const t=tree(s);let k=t.findIndex(r=>r.i===id),lv=t[k]?.lv;while(--k>=0&&lv>0)if(t[k].lv<lv){lv=t[k].lv;fold(t[k].i,0)}};
const grip=(k,i,n)=>`<button class="grip" data-${k}="${esc(i)}" aria-label="Move ${esc(n)}. Drag, or use the arrow keys" title="Drag to move">${ic('grip')}</button>`;
function list(){if(mv?.on)return;const q=$('find').value.trim().toLowerCase(),own=store.owner&&store.write;$('list').classList.toggle('own',own);
 $('list').innerHTML=by(secs).map(([s,v])=>{const all=tree(s),sh=shutd[s]&&!q,ps=q?all.filter(r=>(r.p.title+' '+(r.p.txt||'')).toLowerCase().includes(q)):sh?[]:shownRows(all);if(q&&!ps.length)return'';
  return`<div class="sec${sh?' shut':''}${sh&&all.some(r=>r.i===cur)?' has':''}" data-s="${esc(s)}" style="--c:var(--s${Math.max(0,SEC.indexOf(v.c))})">${own&&!q?grip('gs',s,v.name):''}<button class="nm" data-tog="${esc(s)}" aria-expanded="${!sh}" title="${esc(v.name)}">${ic('chev')}<b>${esc(v.name)}</b>${sh?`<small>${all.length}</small>`:''}</button>${sh?`<span class="who" data-who="${esc(all.map(r=>r.i).join(' '))}"></span>`:''}${own?`<button class="ic" data-new="${esc(s)}" aria-label="Add page to ${esc(v.name)}" title="Add page">${ic('plus')}</button><button class="ic" data-sec="${esc(s)}" aria-label="Options for ${esc(v.name)}" title="Options">${ic('dots')}</button>`:''}</div>`+
  ps.map(({i,p,lv,kids})=>`<div class="pg" data-p="${esc(i)}" style="--lv:${q?0:lv}" ${i===cur?'aria-current="page"':''}>${own&&!q?grip('gp',i,p.title):''}${kids&&!q?`<button class="ic fold" data-fold="${esc(i)}" aria-expanded="${!shutd[i]}" aria-label="Subpages of ${esc(p.title)}">${ic('chev')}</button>`:'<span class="fold"></span>'}<button data-pg="${esc(i)}" title="${esc(p.title)}">${esc(p.title)}</button><span class="who" data-who="${esc(i)}"></span>${own?`<button class="ic" data-opt="${esc(i)}" aria-label="Options for ${esc(p.title)}" title="Options">${ic('dots')}</button>`:''}</div>`).join('')}).join('')+(own&&!q?`<button class="add" data-newsec="1">${ic('plus')}Add section</button>`:'')||'<p>No pages match.</p>';
 const any=Object.keys(secs).some(s=>!shutd[s]);$('foldall').innerHTML=ic(any?'foldin':'foldout');$('foldall').title=any?'Collapse all sections':'Expand all sections';$('foldall').setAttribute('aria-label',$('foldall').title);whoRows()}
$('find').oninput=list;$('foldall').onclick=()=>{const any=Object.keys(secs).some(s=>!shutd[s]);for(const s in secs)fold(s,any);list()};
/* put a page (with its subpages) or a section at place k; lv is the wanted indent */
async function moveTo(kind,id,k,s,lv=0){const pg=kind==='p',src=pg?pages:secs;if(!src[id])return;const put=(i,v)=>{const o=src[i];if(o.ord===v.ord&&o.sec===v.sec&&(o.lv||0)===(v.lv||0))return;src[i]=v;return track(pg?store.setPage(i,v):store.setSec(i,v))};let g,l;
 if(pg){g=group(tree(pages[id].sec),id);const ids=new Set(g.map(r=>r.i));l=tree(s).filter(r=>!ids.has(r.i));const up=Math.min(MAXLV,(l[k-1]?.lv??-1)+1),lo=Math.min(l[k]?.lv??0,up);lv=Math.max(lo,Math.min(up,lv));const d=lv-g[0].lv;g=g.map(r=>[r.i,{...r.p,sec:s,lv:Math.max(0,Math.min(MAXLV,r.lv+d))}]);l=l.map(r=>[r.i,r.p])}
 else{g=[[id,secs[id]]];l=by(secs).filter(x=>x[0]!==id)}
 const a=l[k-1]?.[1].ord,b=l[k]?.[1].ord,n=g.length,jobs=[];
 if(a!==undefined&&b!==undefined&&!((b-a)/(n+1)>1e-6)){const all=[...l.slice(0,k),...g,...l.slice(k)],from=l[0][1].ord;all.forEach(([i,v],m)=>jobs.push(put(i,{...v,ord:from+m})))}
 else g.forEach(([i,v],m)=>jobs.push(put(i,{...v,ord:a===undefined?(b===undefined?v.ord:b-n+m):b===undefined?a+1+m:a+(b-a)*(m+1)/(n+1)})));
 if(pg)reveal(id);list();await Promise.all(jobs)}
function gaps(){const out=[],T0=$('list').getBoundingClientRect().top,q=x=>[...$('list').querySelectorAll(x)],bot=e=>e.getBoundingClientRect().bottom-T0;
 if(mv.kind==='s'){const h=q('.sec').filter(e=>e.dataset.s!==mv.id);h.forEach((e,k)=>out.push({y:e.getBoundingClientRect().top-T0-2,k}));const e=q('.sec,.pg').at(-1);if(e)out.push({y:bot(e)+2,k:h.length})}
 else for(const h of q('.sec')){const s=h.dataset.s,l=tree(s).filter(r=>!mv.ids.has(r.i));if(shutd[s]){out.push({y:bot(h),k:l.length,s,up:0,lo:0});continue}
  const lim=k=>{const up=Math.min(MAXLV,(l[k-1]?.lv??-1)+1);return{up,lo:Math.min(l[k]?.lv??0,up)}};out.push({y:bot(h),k:0,s,...lim(0)});
  for(let e=h.nextElementSibling;e?.classList.contains('pg');e=e.nextElementSibling){const i=e.dataset.p;if(mv.ids.has(i))continue;let k=l.findIndex(r=>r.i===i);if(shutd[i])k+=group(l,i).length;else k++;out.push({y:bot(e),k,s,...lim(k)})}}
 return out}
function aim(){const y=mv.y-$('list').getBoundingClientRect().top,t=mv.to=gaps().sort((a,b)=>Math.abs(a.y-y)-Math.abs(b.y-y))[0];if(t){t.lv=mv.kind==='p'?Math.max(t.lo,Math.min(t.up,mv.lv+Math.round((mv.x-mv.x0)/22))):0;mv.line.style.top=t.y+'px';mv.line.style.left=t.lv*14+(mv.kind==='p'?16:0)+'px'}mv.ghost.style.transform=`translate(${mv.x+14}px,${mv.y-18}px)`}
function stopMove(ok){const m=mv;if(!m)return;mv=null;cancelAnimationFrame(m.raf);if(!m.on)return;m.ghost.remove();m.line.remove();skip=true;setTimeout(()=>skip=false,60);document.body.classList.remove('moving');if(ok&&m.to)moveTo(m.kind,m.id,m.to.k,m.to.s,m.to.lv);else list()}
const roll=()=>{if(!mv?.on)return;const r=$('side').getBoundingClientRect(),d=mv.y<r.top+50?-8:mv.y>r.bottom-50?8:0;if(d){$('side').scrollBy(0,d);aim()}mv.raf=requestAnimationFrame(roll)};
$('list').addEventListener('pointerdown',e=>{if(mv||e.button||!store?.owner||!store.write||$('find').value.trim())return;const g=e.target.closest('.grip'),row=e.target.closest('.sec,.pg');if(!row||(!g&&(e.pointerType!=='mouse'||e.target.closest('.ic'))))return;
 const s=row.dataset.s,id=s||row.dataset.p,gr=s?[]:group(tree(pages[id].sec),id);mv={kind:s?'s':'p',id,lv:gr[0]?.lv||0,ids:new Set(gr.map(r=>r.i)),row,pid:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY}});
addEventListener('pointermove',e=>{if(!mv||e.pointerId!==mv.pid)return;mv.x=e.clientX;mv.y=e.clientY;if(!mv.on){if(Math.hypot(mv.x-mv.x0,mv.y-mv.y0)<6)return;mv.on=true;mv.row.classList.add('lift');for(let n=mv.row.nextElementSibling;n?.classList.contains('pg')&&(mv.kind==='s'||mv.ids.has(n.dataset.p));n=n.nextElementSibling)n.classList.add('lift');
  mv.line=document.createElement('div');mv.line.className='drop';$('list').append(mv.line);mv.ghost=document.createElement('div');mv.ghost.className='ghost';mv.ghost.textContent=((mv.kind==='s'?secs[mv.id]?.name:pages[mv.id]?.title)||'')+(mv.ids.size>1?` + ${mv.ids.size-1}`:'');$('app').append(mv.ghost);document.body.classList.add('moving');roll()}e.preventDefault();aim()});
addEventListener('pointerup',e=>{if(mv&&e.pointerId===mv.pid)stopMove(true)});addEventListener('pointercancel',e=>{if(mv&&e.pointerId===mv.pid)stopMove(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&mv?.on){e.stopImmediatePropagation();stopMove(false)}},true);
$('list').addEventListener('click',e=>{if(skip){e.stopImmediatePropagation();e.preventDefault()}},true);$('list').addEventListener('dragstart',e=>e.preventDefault());
/* move one step with the keyboard or the options menu */
async function step(pg,id,d,dl=0){const so=by(secs).map(x=>x[0]);if(!pg)return moveTo('s',id,Math.max(0,so.indexOf(id)+d));let s=pages[id].sec;const t=tree(s),g=group(t,id);let k=t.indexOf(g[0]);const lv=g[0].lv;
 if(dl)return dl<0?moveTo('p',id,(()=>{let e=k+g.length;while(t[e]&&t[e].lv>=lv&&lv>0)e++;return e-g.length})(),s,lv-1):moveTo('p',id,k,s,lv+1);
 k+=d;if(k<0||k>t.length-g.length){s=so[so.indexOf(s)+d];if(!s)return;k=d<0?inSec(s).length:0}return moveTo('p',id,k,s,lv)}
$('list').addEventListener('keydown',async e=>{const g=e.target.closest('.grip'),d={ArrowUp:[-1],ArrowDown:[1],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key];if(!g||!d)return;e.preventDefault();const pg=!!g.dataset.gp,id=g.dataset.gp||g.dataset.gs;if(!pg&&d[1])return;const job=step(pg,id,...d);$('list').querySelector(`[data-${pg?'gp':'gs'}="${CSS.escape(id)}"]`)?.focus();await job});
const side=v=>{$('side').classList.toggle('off',!(v??$('side').classList.contains('off')));mem.set('side',!$('side').classList.contains('off'));if(fit)layout()};
async function newPage(s,title,extra={},under,show=true){const i=uid(),o=Object.values(pages).map(p=>p.ord||0),v={sec:s,title,paper:extra.paper||'grid',h:1,lv:0,ord:Math.max(0,...o)+1,perm:'own',...extra};pages[i]=v;await track(store.setPage(i,v));
 if(under&&pages[under]){const t=tree(s).filter(r=>r.i!==i),g=group(t,under);await moveTo('p',i,t.indexOf(g[0])+g.length,s,g[0].lv+1)}if(show){reveal(i);openPage(i)}else list();return i}
const PAPER={grid:'Grid',ruled:'Ruled',dots:'Dots',blank:'Blank'};
function menu(b,l){pops();const p=document.createElement('div');p.className='pop ctx';p.setAttribute('role','menu');for(const x of l.filter(Boolean)){const e=document.createElement('button');e.setAttribute('role','menuitem');e.textContent=x[0];if(x[2])e.className='del';e.onclick=()=>{pops();x[1]()};p.append(e)}$('app').append(p);const r=b.getBoundingClientRect();p.style.left=Math.max(6,Math.min(r.left,innerWidth-p.offsetWidth-6))+'px';p.style.top=(r.bottom+p.offsetHeight+6>innerHeight?Math.max(6,r.top-p.offsetHeight):r.bottom+2)+'px';p.firstChild.focus()}
addEventListener('pointerdown',e=>{if(document.querySelector('.ctx')&&!e.target.closest('.ctx,[data-opt],[data-sec],#zv,#people,.pdfm'))pops()},true);$('app').addEventListener('keydown',e=>{const c=e.target.closest('.ctx');if(!c)return;const d={ArrowDown:'nextElementSibling',ArrowUp:'previousElementSibling'}[e.key];if(d){e.preventDefault();e.stopPropagation();e.target[d]?.focus()}if(e.key==='Escape')pops()});
$('list').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 const create=(s,under)=>ask(under?'New subpage':'New page',[['title','Page title',under?'Untitled subpage':'Untitled page'],['paper','Paper','grid',PAPER]],under?'Add subpage':'Add page',v=>newPage(s,v.title,{paper:v.paper},under));
 if(d.tog){if($('find').value.trim())return;fold(d.tog,!shutd[d.tog]);list();$('list').querySelector(`[data-tog="${CSS.escape(d.tog)}"]`)?.focus()}
 if(d.fold){fold(d.fold,!shutd[d.fold]);list();$('list').querySelector(`[data-fold="${CSS.escape(d.fold)}"]`)?.focus()}
 if(d.pg){openPage(d.pg);if(innerWidth<=820)side(false)}
 if(d.new)create(d.new);
 if(d.newsec)ask('New section',[['name','Section name','']],'Add section',v=>track(store.setSec(uid(),{name:v.name,c:SEC[Object.keys(secs).length%SEC.length],ord:Math.max(0,...Object.values(secs).map(s=>s.ord))+1})));
 if(d.sec){const s=d.sec;menu(b,[['Add page',()=>create(s)],['Rename section',()=>ask('Rename section',[['name','Section name',secs[s].name]],'Save',v=>track(store.setSec(s,{...secs[s],name:v.name})))],['Delete section',()=>sure(`Delete “${secs[s].name}” and every page in it? This cannot be undone.`,async()=>{for(const[i,p]of Object.entries(pages))if(p.sec===s){if(i===cur)openPage(null);await track(store.delPage(i))}await track(store.delSec(s))}),1]])}
 if(d.opt){const i=d.opt,p=pages[i],t=tree(p.sec),g=group(t,i),lv=g[0].lv,k=t.indexOf(g[0]);
  menu(b,[lv<MAXLV&&['Add subpage',()=>create(p.sec,i)],k>0&&t[k-1].lv>=lv&&lv<MAXLV&&['Make it a subpage',()=>step(1,i,0,1)],lv>0&&['Move out one level',()=>step(1,i,0,-1)],
   ['Rename and settings',()=>ask('Page settings',[['title','Page title',p.title],['paper','Paper',p.paper,PAPER],...(store.kind==='fire'?[['perm','Students can',p.perm||'own',{own:'Add work, and change only their own',all:'Change everything on the page',view:'Only look'}]]:[])],'Save',v=>track(store.setPage(i,{...pages[i],...v})))],
   ['Duplicate',async()=>{const its=i===cur?[...items.values()]:await store.all(i),n=uid(),c={...pages[i],title:p.title+' (copy)',ord:Math.max(...Object.values(pages).map(x=>x.ord))+1,lv:0};pages[n]=c;await track(store.setPage(n,c));const ch=its.map(x=>[x.id,{...x,by:store.me}]);ch.v=Date.now();await track(store.put(n,ch));const t=tree(p.sec).filter(r=>r.i!==n),g=group(t,i);await moveTo('p',n,t.indexOf(g[0])+g.length,p.sec,g[0].lv);openPage(n)}],
   ['Delete page',()=>sure(`Delete “${p.title}”? This cannot be undone.${g.length>1?' Its subpages stay and move up a level.':''}`,async()=>{for(const r of group(tree(pages[i].sec),i).slice(1)){pages[r.i]={...r.p,lv:r.lv-1};await track(store.setPage(r.i,pages[r.i]))}if(i===cur)openPage(null);await track(store.delPage(i))}),1]])}};

/* dialogs */
const dlg=$('dlg');let onOk;const shut=()=>dlg.close();
function modal(h){dlg.innerHTML=h;if(!dlg.open)dlg.showModal()}
function ask(title,fs,ok,fn,...extra){modal(`<form><h2>${esc(title)}</h2>${fs.map(([k,l,v,o])=>`<p><label for="f-${k}">${esc(l)}</label>${o?`<select id="f-${k}">${Object.entries(o).map(([a,b])=>`<option value="${esc(a)}"${a===v?' selected':''}>${esc(b)}</option>`).join('')}</select>`:`<input id="f-${k}" value="${esc(v)}" maxlength="80" required autocomplete="off">`}</p>`).join('')}<div class="row">${extra.map((x,i)=>`<button type="button" data-x="${i}">${esc(x[0])}</button>`).join('')}<button type="button" data-no>Cancel</button><button class="cta">${esc(ok)}</button></div></form>`);
 dlg.querySelector('[data-no]').onclick=shut;dlg.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{shut();extra[b.dataset.x][1]()});dlg.querySelector('form').onsubmit=e=>{e.preventDefault();const v={};fs.forEach(([k])=>v[k]=$('f-'+k).value.trim());shut();fn(v)}}
const sure=(m,fn)=>{modal(`<h2>${esc(m)}</h2><div class="row"><button data-no>Keep it</button><button class="bad" id="yes">Delete</button></div>`);dlg.querySelector('[data-no]').onclick=shut;$('yes').onclick=()=>{shut();fn()}};

/* toolbar */
const tb=(a,n,l,on)=>`<button class="ic" data-${a} aria-label="${l}" title="${l}"${on===undefined?'':` aria-pressed="${on}"`}>${ic(n)}</button>`;
const HC=['#ffd400','#7be04b','#4fc8ff','#ff8ac2','#ffa13d'];
const nib=(l,w)=>l.map((v,k)=>`<button class="nib" data-w="${v}" aria-label="${['Thin','Medium','Thick'][k]}" aria-pressed="${v===w}"><i style="--d:${[5,10,17][k]}px"></i></button>`).join('');
const sample=br=>{const p=[],r=[];for(let k=0;k<=60;k++){p.push([8+k*1.9,20+11*Math.sin(k/7)]);r.push(.5+.4*Math.sin(k/7+1))}const i={t:'ink',br,w:2.4,c:T.set[br]?.[0]||DEF[br][0]};return`<svg class="smp" viewBox="0 0 130 40" aria-hidden="true"><path d="${inkPath(i,p,r)}" fill="${br==='pencil'?pencilFill(i.c):hex(i.c)}"/></svg>`};
const slid=(id,l,v)=>`<label class="sl" for="${id}"><span>${l}</span><input type="range" id="${id}" min="0" max="${id==='p-st'?90:130}" value="${v}"></label>`;
function kinds(b){const t=T.tool;if(t==='pen'){const p=pop(b,Object.entries(PENS).map(([k,v])=>`<button class="pen" data-pen="${k}" aria-pressed="${k===T.br}">${sample(k)}<span>${v.n}<small>${v.d}</small></span></button>`).join('')+slid('p-st','Steady my hand',T.steady)+slid('p-se','Thick and thin',T.sens));if(p){$('p-st').onchange=e=>{T.steady=+e.target.value;save()};$('p-se').onchange=e=>{T.sens=+e.target.value;save()}}return}
 const ck=(id,l,s,on,ty='checkbox')=>`<label><input type="${ty}" name="k" id="${id}"${on?' checked':''}><span>${l}<small>${s}</small></span></label>`;
 const p=pop(b,t==='high'?ck('h-s','Straight lines','Highlights in a straight line from where you start',T.hs):ck('e-p','Precise','Rubs out only what you touch',T.er==='precise','radio')+ck('e-s','Whole stroke','Removes a stroke in one touch',T.er!=='precise','radio')+ck('e-h','Highlighter only','Leaves pen strokes alone',T.eh));if(!p)return;
 if(t==='high')$('h-s').onchange=e=>{T.hs=e.target.checked;save()};else{$('e-p').onchange=()=>{T.er='precise';save();bar()};$('e-s').onchange=()=>{T.er='stroke';save();bar()};$('e-h').onchange=e=>{T.eh=e.target.checked;save()}}}
function bar(){const t=T.tool,w=t==='high'?T.hw:t==='text'?T.size:t==='erase'?T.ew:T.w,PW={pen:[1.5,3,6],high:[12,22,36],shape:[2,3,6],erase:[12,26,60]}[t]||[],ink=['pen','high','shape','text','select'].includes(t);
 $('tools').innerHTML=`<div class="grp">${tb('a="undo"','undo','Undo')}${tb('a="redo"','redo','Redo')}</div><div class="grp">${[['pan','Move around (M, or hold Space)'],['select','Select and move (V)'],['pen','Pen (P)'],['high','Highlighter (H)'],['erase','Eraser (E)'],['text','Text (T)']].map(([k,l])=>tb(`t="${k}"`,k,l,t===k)).join('')}${tb('a="shapes"',t==='shape'?T.shape:'shape','Shapes (S)',t==='shape')}</div><div class="grp"><button class="txtb ins" data-a="ins">${ic('img')}Insert</button></div>`+
 (['pen','high','erase'].includes(t)?`<div class="grp"><button class="txtb" data-a="kind" aria-haspopup="true">${t==='pen'?PENS[T.br].n:t==='high'?'Highlighter':T.er==='precise'?'Precise eraser':'Stroke eraser'} <span aria-hidden="true">▾</span></button></div>`:'')+
 (t==='erase'?`<div class="grp">${nib(PW,w)}<input type="range" id="wid" aria-label="Eraser size" min="8" max="90" value="${w}"></div>`:'')+
 (ink?`<div class="grp">${[...(t==='high'?HC:COL),...T.cust].map(c=>`<button class="sw" data-c="${c}" aria-label="Colour ${c}" aria-pressed="${c===T.col}" style="--c:${c}"><i></i></button>`).join('')}<input type="color" id="col" value="${T.col}" aria-label="Any colour" title="Any colour">${nib(PW,w)}${t==='select'?'':`<input type="range" id="wid" aria-label="${t==='text'?'Text size':'Thickness'}" title="${t==='text'?'Text size':'Thickness'}" step="${t==='pen'||t==='shape'?.5:1}" min="${t==='text'?14:t==='high'?8:1}" max="${t==='text'?72:t==='high'?50:16}" value="${w}">`}</div>`:'')+
 (t==='text'?`<div class="grp"><button class="txtb" data-a="bold" aria-pressed="${T.bold}">Bold</button><button class="txtb" data-a="sub" title="Subscript the number before the cursor">x₂</button><button class="txtb" data-a="sup" title="Superscript the number before the cursor">x²</button><button class="txtb" data-a="sym">Symbols</button></div>`:'')+
 `<div class="grp"><button class="txtb" data-a="snap" aria-pressed="${Object.values(T.snap).some(Boolean)}">Snap</button><button class="txtb" data-a="hand" aria-pressed="${T.penOnly}" title="Fingers move the page, only the pen draws">Pen only</button></div><div class="grp">${tb('a="out"','minus','Zoom out')}<button class="txtb" data-a="fit" id="zv" title="Zoom and fit" aria-haspopup="true">${Math.round(zoom*100)}% ▾</button>${tb('a="in"','plus','Zoom in')}</div>`;hists();
 $('tools').hidden=!store||!P();cur_()}
const pops=()=>document.querySelector('.pop')?.remove();
function pop(b,h){const was=document.querySelector('.pop')?.dataset.k;pops();if(was===b.dataset.a)return null;const p=document.createElement('div');p.className='pop';p.dataset.k=b.dataset.a;p.innerHTML=h;$('tools').append(p);p.style.left=Math.max(6,Math.min(b.offsetLeft,$('tools').clientWidth-p.offsetWidth-6))+'px';return p}
const tool=t=>{if(t!=='text')stopEdit();T.tool=t;recall();sel.clear();showSel();pops();save();bar()};
const recol=c=>{T.col=c;keep();if(edit){edit.i.c=c;size_()}const l=[...sel].map(i=>items.get(i)).filter(i=>i.c);if(l.length)apply(l.map(i=>[i.id,i,{...i,c}]));bar()};
$('tools').addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault()});
$('tools').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.t)return d.t===T.tool&&['pen','high','erase'].includes(d.t)?kinds($('tools').querySelector('[data-a=kind]')):tool(d.t);if(d.pen){T.br=d.pen;return tool('pen')}if(d.w){T[T.tool==='high'?'hw':T.tool==='erase'?'ew':'w']=+d.w;keep();return bar()}if(d.c)return recol(d.c);if(d.sh){T.shape=d.sh;return tool('shape')}if(d.y)return insert(d.y);
 switch(d.a){case'undo':return back(undo,redo,1);case'redo':return back(redo,undo,0);case'kind':return kinds(b);case'ins':{if(!canAdd())return note('This page is view only.');const p=pop(b,`<button class="pen" id="i-pdf">${ic('file')}<span>PDF<small>Choose one or several. They are added while you keep working.</small></span></button><button class="pen" id="i-img">${ic('img')}<span>Photo or image<small>Move and resize it on the page</small></span></button>`);if(p){$('i-pdf').onclick=()=>{pops();choose('application/pdf,.pdf')};$('i-img').onclick=()=>{pops();choose('image/*')}}return}
 case'in':return setZoom(zoom*1.2);case'out':return setZoom(zoom/1.2);case'fit':{const h=pdfs().length;return menu(b,[[h?'Fit view to PDF width':'Fit width',fitWidth],[h?'Fit view to one PDF page':'Fit whole page',fitPage],['Show everything',showAll],['100%',()=>setZoom(1)]])}
 case'hand':T.penOnly=!T.penOnly;T.penSeen=true;save();bar();return note(T.penOnly?'Fingers move the page, the pen draws.':'Fingers can draw. Use two fingers to move and zoom.');
 case'bold':T.bold=!T.bold;if(edit){edit.i.b=T.bold?1:0;size_()}save();return bar();case'sub':return script(SUB);case'sup':return script(SUP);
 case'sym':return void pop(b,`<div class="gr">${[...'→⇌↑↓Δ°±×÷·≈≠≤≥√∞π∑∫θλμαβγσΩ½¼∴∠⊥∥⁻⁺ℓ'].map(c=>`<button class="ic" data-y="${c}">${c}</button>`).join('')}</div>`);
 case'shapes':{const p=pop(b,`<div class="gr">${Object.entries(SHAPES).map(([k,l])=>tb(`sh="${k}"`,k,l,T.shape===k)).join('')}</div><label><input type="checkbox" id="o-dash"${T.dash?' checked':''}>Dashed line</label><label><input type="checkbox" id="o-fill"${T.fill?' checked':''}>Tinted fill</label>`);if(p){$('o-dash').onchange=e=>{T.dash=e.target.checked;save()};$('o-fill').onchange=e=>{T.fill=e.target.checked;save()}}return}
 case'snap':{const p=pop(b,[['grid','Grid','Lines up with a 25-unit grid'],['points','Points and edges','Corners, centres, midpoints and edges of other shapes'],['angles','Angles','Every 15°, and true squares and circles'],['tidy','Tidy my drawing','Hold still at the end of a stroke to turn it into a neat shape']].map(([k,l,s])=>`<label><input type="checkbox" id="s-${k}"${T.snap[k]?' checked':''}><span>${l}<small>${s}</small></span></label>`).join(''));if(p)for(const k in T.snap)$('s-'+k).onchange=e=>{T.snap[k]=e.target.checked;save()}}}});
$('tools').addEventListener('input',e=>{const v=+e.target.value;if(e.target.id==='wid'){if(T.tool==='text'){T.size=v;if(edit){edit.i.s=v;size_()}}else T[T.tool==='high'?'hw':T.tool==='erase'?'ew':'w']=v;keep()}});
$('tools').addEventListener('change',e=>{if(e.target.id==='col'){const c=e.target.value;if(![...COL,...HC,...T.cust].includes(c))T.cust=[c,...T.cust].slice(0,4);recol(c)}});
$('selbar').innerHTML='<button data-d="dup">Duplicate</button><button data-d="del">Delete</button><button data-d="x">Done</button>';
$('selbar').onclick=e=>{const d=e.target.dataset.d,l=[...sel].map(i=>items.get(i));if(d==='del')return del();if(d==='x'){sel.clear();showSel()}if(d==='dup')dup(l)};
const del=()=>{const l=[...sel].map(i=>items.get(i));sel.clear();showSel();apply(l.map(i=>[i.id,i,null]))};
const dup=l=>{let z=Math.max(0,...[...items.values()].map(i=>i.z));const ch=l.map(i=>{const id=uid(12);return[id,null,{...xf(i,1,0,0,25,25),id,z:++z,by:store.me}]});sel=new Set(ch.map(c=>c[0]));apply(ch)};
addEventListener('keydown',e=>{if(dlg.open||e.target.closest?.('input,textarea,select')||!P())return;const m=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
 if(m&&k==='z'){e.preventDefault();e.shiftKey?back(redo,undo,0):back(undo,redo,1)}else if(m&&k==='y'){e.preventDefault();back(redo,undo,0)}else if(m&&k==='d'&&sel.size){e.preventDefault();dup([...sel].map(i=>items.get(i)))}
 else if(m&&k==='a'&&canAdd()){e.preventDefault();tool('select');sel=new Set([...items.values()].filter(canEd).map(i=>i.id));showSel()}
 else if((k==='delete'||k==='backspace')&&sel.size){e.preventDefault();del()}else if(k==='escape'){sel.clear();showSel();pops()}else if(k===' '&&!e.target.closest?.('button')){e.preventDefault();space=true;cur_()}else if(k.startsWith('arrow')&&!e.target.closest?.('.grip')){e.preventDefault();const x={arrowleft:-1,arrowright:1}[k]||0,y={arrowup:-1,arrowdown:1}[k]||0;sel.size?apply([...sel].map(i=>items.get(i)).map(i=>[i.id,i,xf(i,1,0,0,x*(e.shiftKey?25:2),y*(e.shiftKey?25:2))])):pan(x*80,y*80)}
 else if(!m&&!e.altKey){const t={m:'pan',v:'select',p:'pen',h:'high',e:'erase',t:'text',s:'shape'}[k];if(t)tool(t)}});
$('desk').addEventListener('wheel',e=>{if(!P())return;e.preventDefault();const k=e.deltaMode?16:1;if(e.ctrlKey||e.metaKey)setZoom(zoom*Math.exp(-Math.max(-60,Math.min(60,e.deltaY*k))*.006),[e.clientX,e.clientY]);else e.shiftKey&&!e.deltaX?pan(e.deltaY*k,0):pan(e.deltaX*k,e.deltaY*k)},{passive:false});
let gz=1;$('desk').addEventListener('gesturestart',e=>{e.preventDefault();gz=zoom});$('desk').addEventListener('gesturechange',e=>{e.preventDefault();if(P()&&!fingers.size)setZoom(gz*e.scale,[e.clientX,e.clientY])});
const cur_=()=>$('desk').style.cursor=!P()?'':space||T.tool==='pan'||!canAdd()&&T.tool!=='select'?'grab':{select:'default',text:'text'}[T.tool]||'crosshair';
addEventListener('keyup',e=>{if(e.key===' '){space=false;cur_()}});addEventListener('blur',()=>{space=false});
$('menu').innerHTML=ic('menu');$('menu').onclick=()=>side();
/* images and PDFs */
const lib=(u,g)=>window[g]?Promise.resolve(window[g]):new Promise((a,z)=>{const s=document.createElement('script');s.src=u;s.onload=()=>a(window[g]);s.onerror=()=>z(Error('Could not load '+u));document.head.append(s)});
const blob=(c,q=.82)=>new Promise(r=>c.toBlob(r,'image/jpeg',q));
async function shrink(src,w,h,max=1400){const k=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=w*k;c.height=h*k;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(src,0,0,c.width,c.height);return blob(c)}
/* add to any page, open or not, so uploads carry on while you work elsewhere */
function addTo(pid,o){const id=uid(12),v=tick(),it={id,z:pid===cur?Math.max(0,...[...items.values()].map(i=>i.z))+1:Date.now()/1e6,by:store.me,e:store.me,...o,v},ch=[[id,it]];ch.v=v;if(pid===cur){items.set(id,it);draw(id);if(it.bg&&fit)layout();clearTimeout(vt);vt=setTimeout(settle,80)}track(store.put(pid,ch));return id}
async function takeImg(f){if(!canAdd())return;const pid=cur,v=view();try{note('Adding the image…',60000);const im=await createImageBitmap(f),k=Math.min(1,560/im.width,700/im.height),src=await store.upload(await shrink(im,im.width,im.height)),w=f1(im.width*k),h=f1(im.height*k),o={t:'img',src,x:f1((v[0]+v[2]-w)/2),y:f1((v[1]+v[3]-h)/2),w,h};
 if(cur===pid){const id=add(o);if(!g){tool('select');sel.add(id);showSel()}$('note').hidden=true}else if(pages[pid]){addTo(pid,o);note(`Image added to ${pages[pid].title}.`)}}
 catch(e){console.error(e);note('That image could not be added. '+(e?.message||''),8000)}}
/* PDFs wait in a queue and are added one after another in the background */
const jobs=[],nap=ms=>new Promise(r=>setTimeout(r,ms));let working=false,pdfW;
const CD='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
async function pdfLib(){const L=await lib(CD+'pdf.min.js','pdfjsLib');if(pdfW===undefined){pdfW=null;
  /* read PDFs in a separate worker so drawing stays smooth; fall back to the page itself */
  try{const w=new Worker(URL.createObjectURL(new Blob([`try{importScripts('${CD}pdf.worker.min.js');postMessage('ok')}catch(e){postMessage('no')}`],{type:'text/javascript'}))),ok=await Promise.race([new Promise(r=>{w.onmessage=e=>r(e.data==='ok');w.onerror=()=>r(false)}),nap(9000).then(()=>false)]);w.onmessage=w.onerror=null;if(ok)pdfW=new L.PDFWorker({port:w});else w.terminate()}catch(e){console.warn(e)}
  if(!pdfW)await lib(CD+'pdf.worker.min.js','pdfjsWorker')}return L}
let jk='';
function jobsUI(){const e=$('jobs'),st=j=>j.err||(j.done?(j.stop?`Stopped after ${j.n} page${j.n===1?'':'s'}`:`Added ${j.n} page${j.n===1?'':'s'}`+(j.cut?` of ${j.cut}`:'')):j.stop?'Stopping…':j.of?`Page ${Math.min(j.n+1,j.of)} of ${j.of}`:j===jobs.find(x=>!x.done)?'Opening…':'Waiting'),op=j=>j.pid!==cur&&!!pages[j.pid];e.hidden=!jobs.length;
 const key=JSON.stringify(jobs.map(j=>[j.pid,j.name,!!j.done,op(j)]));if(key!==jk){jk=key;e.innerHTML=jobs.map((j,k)=>`<div class="job"><span><b>${esc(j.name)}</b><small></small>${j.done?'':'<i></i>'}</span>${op(j)?`<button data-jo="${k}">Open</button>`:''}<button class="ic" data-jx="${k}" aria-label="${j.done?'Dismiss':'Stop adding'} ${esc(j.name)}" title="${j.done?'Dismiss':'Stop'}">${ic('close')}</button></div>`).join('')}
 jobs.forEach((j,k)=>{const r=e.children[k];r.querySelector('small').textContent=st(j);r.querySelector('i')?.style.setProperty('--p',(j.of?j.n/j.of*100:0)+'%')})}
$('jobs').onclick=e=>{const b=e.target.closest('button');if(!b)return;const j=jobs[b.dataset.jo??b.dataset.jx];if(!j)return;if(b.dataset.jo){openPage(j.pid);reveal(j.pid);list()}else if(j.done||!j.of&&j!==jobs.find(x=>!x.done)){j.done=j.stop=true;jobs.splice(jobs.indexOf(j),1)}else j.stop=true;jobsUI()};
async function work(){if(working)return;working=true;for(let j;j=jobs.find(j=>!j.done);){jobsUI();let doc;try{const L=await pdfLib();doc=await L.getDocument({data:await j.file.arrayBuffer(),...(pdfW?{worker:pdfW}:{})}).promise;const n=j.of=Math.min(doc.numPages,100);if(doc.numPages>n)j.cut=doc.numPages;let top=0;jobsUI();
   for(let i=1;i<=n&&!j.stop;i++){while(g&&!g.pan)await nap(60);if(!pages[j.pid]){j.stop=true;break}
    const p=await doc.getPage(i),v0=p.getViewport({scale:1}),v=p.getViewport({scale:(store.kind==='fire'?1900:2600)/Math.max(v0.width,v0.height)}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
    let bl=await blob(c);for(let q=.7;bl.size>1e6&&store.kind==='fire'&&q>.2;q-=.15)bl=await blob(c,q);const id=await store.upload(bl),h=f1(W/v.width*v.height);c.width=0;p.cleanup();if(!pages[j.pid]){j.stop=true;break}
    addTo(j.pid,{t:'img',bg:1,z:i-5000,src:id,x:0,y:top,w:W,h});top=f1(top+h+14);j.n=i;jobsUI();await nap(20)}}
  catch(e){console.error(e);j.err=e?.name==='PasswordException'?'This PDF has a password. Save a copy without one.':'Could not be added. '+(e?.message||'')}
  finally{doc?.loadingTask?.destroy?.().catch?.(()=>{})}
  if(j.err&&!j.n&&j.made&&pages[j.pid]&&!(j.pid===cur?items.size:(await store.all(j.pid).catch(()=>[1])).length)){if(j.pid===cur)openPage(null);const id=j.pid;await track(store.delPage(id));delete pages[id];list()}
  j.done=true;j.file=null;jobsUI();if(!j.err)setTimeout(()=>{const k=jobs.indexOf(j);if(k>=0){jobs.splice(k,1);jobsUI()}},9000)}working=false}
async function queuePdfs(l){if(!store.owner)return note('Only the teacher can add a PDF. Add a photo or screenshot instead.');if(!canAdd())return;const s=P().sec,here=cur,free=!items.size&&!jobs.some(j=>!j.done&&j.pid===here),solo=l.length===1&&!jobs.some(j=>!j.done);
 for(const[k,f]of l.entries()){const name=f.name.replace(/\.pdf$/i,'')||'PDF';let pid,made=false;if(!k&&free){pid=here;const p=pages[pid],v={...p,paper:'blank',title:/^(Page \d+|Untitled (sub)?page)$/.test(p.title)?name:p.title};pages[pid]=v;fit=fitW=true;layout();list();await track(store.setPage(pid,v))}else pid=await newPage(s,name,{paper:'blank'},null,solo),made=true;
  jobs.push({name,file:f,pid,made,n:0,of:0});jobsUI();work()}
}
const choose=a=>{$('file').accept=a;$('file').click()};
const isPdf=f=>f.type==='application/pdf'||/\.pdf$/i.test(f.name);
const takeAll=async l=>{if(!l.length)return;if(!P()){if(!store?.owner||!store.write)return;let s=by(secs)[0]?.[0];if(!s){s=uid();await track(store.setSec(s,{name:'Class notes',c:SEC[0],ord:1}))}await newPage(s,l[0].name.replace(/\.[^.]+$/,'')||'Page 1',{paper:isPdf(l[0])?'blank':'grid'})}const p=l.filter(isPdf),im=l.filter(f=>!isPdf(f)&&/^image\//.test(f.type));if(p.length+im.length<l.length)note('Choose images or PDFs. Save PowerPoint and Word files as PDF first.');if(p.length)await queuePdfs(p);for(const f of im)await takeImg(f)};
$('file').onchange=e=>{const l=[...e.target.files];e.target.value='';takeAll(l)};
$('desk').addEventListener('dragover',e=>e.preventDefault());$('desk').addEventListener('drop',e=>{e.preventDefault();takeAll([...e.dataTransfer.files])});
addEventListener('paste',e=>{if(e.target.closest?.('input,textarea')||!P()||!canAdd())return;const f=[...e.clipboardData.files][0],t=e.clipboardData.getData('text');if(f)takeAll([f]);else if(t){tool('text');const v=view();startEdit({x:f1(v[0]+60/zoom),y:f1(v[1]+60/zoom),w:600,h:0,s:T.size,c:T.col,b:0,txt:t},true)}});

/* PDF export */
async function raster(p,its,[X,Y,w,h],K){const c=document.createElement('canvas');c.width=Math.round(w*K);c.height=Math.round(h*K);const x=c.getContext('2d');x.scale(K,K);x.fillStyle='#fff';x.fillRect(0,0,w,h);x.translate(-X,-Y);x.lineCap=x.lineJoin='round';const A=X+w,B=Y+h,st=p.paper==='ruled'?35:25,up=v=>Math.ceil(v/st)*st;
 if(p.paper==='ruled'){x.strokeStyle='#b9cdf0';x.beginPath();for(let y=up(Y+1);y<B;y+=35){x.moveTo(X,y);x.lineTo(A,y)}x.stroke();x.strokeStyle='#f0a0aa';x.beginPath();x.moveTo(90,Y);x.lineTo(90,B);x.stroke()}
 if(p.paper==='grid'){x.strokeStyle='#cbd6ee';x.beginPath();for(let a=up(X+1);a<A;a+=25){x.moveTo(a,Y);x.lineTo(a,B)}for(let a=up(Y+1);a<B;a+=25){x.moveTo(X,a);x.lineTo(A,a)}x.stroke()}
 if(p.paper==='dots'){x.fillStyle='#9aa5c4';for(let a=up(X+1);a<A;a+=25)for(let b=up(Y+1);b<B;b+=25)x.fillRect(a-1.2,b-1.2,2.4,2.4)}
 for(const i of its.sort((a,b)=>RANK[a.t]-RANK[b.t]||a.z-b.z)){
  if(i.t==='img'){try{const m=new Image;m.src=await store.src(i.src);await m.decode();x.drawImage(m,i.x,i.y,i.w,i.h)}catch(e){console.error(e)}}
  else if(i.t==='txt'){x.font=`${i.b?700:400} ${i.s}px Figtree,system-ui,sans-serif`;x.fillStyle=i.c;x.textBaseline='middle';let y=i.y+i.s*.65;for(const l of i.txt.split('\n')){let r='';for(const w of l.split(/(?<=\s)/)){if(r&&x.measureText((r+w).trimEnd()).width>i.w){x.fillText(r,i.x,y);y+=i.s*1.3;r=''}r+=w}x.fillText(r,i.x,y);y+=i.s*1.3}}
  else if(i.br&&i.t==='ink'){x.fillStyle=i.c;if(i.br==='pencil'){const q=x.createPattern(grain(hex(i.c)),'repeat');q.setTransform(new DOMMatrix([.5,0,0,.5,0,0]));x.fillStyle=q}x.fill(new Path2D(pathOf(i)))}
  else{const d=new Path2D(pathOf(i));if(i.hl)x.globalCompositeOperation='multiply';x.lineWidth=i.w;x.strokeStyle=x.fillStyle=i.c;x.setLineDash(i.dash?[i.w*3,i.w*2.6]:[]);if(i.fill&&closed(i)){x.globalAlpha=.18;x.fill(d)}x.globalAlpha=i.hl?.42:1;x.stroke(d);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.setLineDash([])}}
 return c}
async function pdf(ids,name){try{await document.fonts?.ready;const J=(await lib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js','jspdf')).jsPDF,o=new J({unit:'mm',format:'a4',compress:true});let n=0;
 for(const i of ids){const p=pages[i],its=i===cur?[...items.values()]:await store.all(i);const e=extent(its)||[0,0,1,1],bg=its.filter(i=>i.bg).map(box).sort((a,b)=>a[1]-b[1]);
  if(bg.length){const own=bg.map(()=>[]);for(const i of its)if(!i.bg){const b=box(i),y=(b[1]+b[3])/2;let m=0,d=1e9;bg.forEach((g,k)=>{const q=Math.max(g[1]-y,y-g[3],0);if(q<d){d=q;m=k}});own[m].push(i)}
   for(const[m,g]of bg.entries()){note(`Making the PDF: ${p.title}, page ${m+1}`,60000);const u=own[m].length?extent(own[m]):g,pad=(v,e,s)=>(u[v]-e)*s>9?u[v]+24*s:e,r=[pad(0,g[0],-1),pad(1,g[1],-1),pad(2,g[2],1),pad(3,g[3],1)],w=r[2]-r[0],h=r[3]-r[1],see=its.filter(i=>{if(own[m].includes(i))return true;const b=box(i);if(i.bg)return b[1]===g[1]&&b[0]===g[0];return b[3]>g[1]&&b[1]<g[3]&&b[2]>g[0]&&b[0]<g[2]}),c=await raster(p,see,[r[0],r[1],w,h],Math.min(2,6000/Math.max(w,h),Math.sqrt(16e6/(w*h)))),k=Math.min(.21,5000/Math.max(w,h));o.addPage([w*k,h*k],w>h?'l':'p');if(!n++)o.deletePage(1);o.addImage(c.toDataURL('image/jpeg',.88),'JPEG',0,0,w*k,h*k)}}
  else if(e[0]>=-6&&e[2]<=W+6&&e[1]>=-6)for(let s=0,m=Math.max(1,Math.ceil((e[3]-6)/SH));s<m;s++){note(`Making the PDF: ${p.title}, sheet ${s+1}`,60000);const c=await raster(p,its,[0,s*SH,W,SH],1.7);if(n++)o.addPage('a4','p');o.addImage(c.toDataURL('image/jpeg',.85),'JPEG',0,0,210,297)}
  else{note(`Making the PDF: ${p.title}`,60000);const x0=p.paper==='ruled'&&e[0]>=0?0:e[0]-40,r=[x0,e[1]-40,e[2]+40-x0,e[3]-e[1]+80],c=await raster(p,its,r,Math.min(1.7,Math.sqrt(16e6/(r[2]*r[3])),8000/Math.max(r[2],r[3]))),k=Math.min(.21,5000/Math.max(r[2],r[3])),w=r[2]*k,h=r[3]*k;o.addPage([w,h],w>h?'l':'p');if(!n++)o.deletePage(1);o.addImage(c.toDataURL('image/jpeg',.88),'JPEG',0,0,w,h)}}
 const fn=(name.replace(/[^\p{L}\p{N} ._-]/gu,'').trim()||'Notebook')+'.pdf',b=o.output('blob');if(window.claude?.use){const d=await claude.use('downloads');if(!d)return note('Downloads are not available in this view.');await d.save({filename:fn,data:b})}else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=fn;a.click()}note('PDF ready.')}catch(e){if(e?.code==='declined')return $('note').hidden=true;console.error(e);note('The PDF could not be made. '+(e?.message||''),8000)}}

/* look */
const LOOKS={sorbet:['Sorbet gingham','Pink and peach, picnic check, rounded lettering',['#ffd3d6','#ffc2c8','#ffeadf','#ffe08a','#ffc3cf','#cfe8bd']],lavender:['Lavender dots','Lilac with butter yellow, soft dots',['#dccff7','#cdbcf2','#eee6fb','#e0d0fb','#fff0b3','#cdeedd']],seaside:['Seaside wave','Powder blue, sand and shell, crisp lettering',['#bfe2f0','#e9f6fa','#f9efdf','#bfe6df','#ffd9c4','#f7e6b0']]};
const look=k=>{const r=document.documentElement;if(LOOKS[k]&&k!=='sorbet')r.dataset.look=k;else delete r.dataset.look};look(mem.get('look','seaside'));
$('style').innerHTML=ic('style');$('style').onclick=()=>{const draw=()=>{const on=document.documentElement.dataset.look||'sorbet';modal(`<h2>Notebook style</h2><div class="cards">${Object.entries(LOOKS).map(([k,[n,d,c]])=>`<button class="card" data-k="${k}" aria-pressed="${k===on}"><span class="mini" style="background:${c[2]}"><span class="top" style="--pat:${c[1]};background-color:${c[0]}"></span><span>${[3,4,5].map(i=>`<i style="background:${c[i]}"></i>`).join('')}</span><u></u></span><span>${n}<small>${d}</small></span></button>`).join('')}</div><div class="row"><button class="cta" data-no>Done</button></div>`);dlg.querySelector('[data-no]').onclick=shut;dlg.querySelectorAll('.card').forEach(b=>b.onclick=()=>{const k=b.dataset.k;look(k);mem.set('look',k);draw();dlg.querySelector(`[data-k=${k}]`).focus();layout()})};stopEdit();draw()};
/* share */
$('share').onclick=()=>{if(!store)return;stopEdit();const f=store.kind==='fire',link=f?location.href.split(/[?#]/)[0]+'?join='+store.nb:'';
 const live=f?(store.owner?`<p><b>Work together live</b></p><p>Anyone with this link can join. They can sign in, type a name or be a random character.</p><input id="lk" readonly value="${esc(link)}" aria-label="Class link"><label class="opt"><input type="checkbox" id="op"${meta.open!==false?' checked':''}><span>Students can open this notebook<small>Turn off to close it to the class</small></span></label><label class="opt"><input type="checkbox" id="sg"${meta.signin?' checked':''}><span>Only people who sign in with Google<small>When off, anyone with the link can join with a name or as a random character</small></span></label>`:''):store.kind==='claude'&&store.owner?'<p><b>Work together live</b></p><p>In this version, people you invite by email as Editors in the page’s own Share menu can draw with you. They need a Claude account. Anyone else with the link can only look.</p><p>For a link that lets a whole class draw without accounts, use the class version on your own website.</p>':'';
 modal(`<h2>Share this notebook</h2>${live}${P()?`<p><b>Save as PDF</b></p><p>Notes inside the starting column save as A4 sheets. A page that spreads wider saves as one large sheet. A PDF you have written on saves page by page, and a page grows to include notes beside it.</p><label class="opt"><input type="radio" name="sc" value="p" checked>This page</label><label class="opt"><input type="radio" name="sc" value="s">This section</label><label class="opt"><input type="radio" name="sc" value="n">Whole notebook</label>`:''}<div class="row"><button data-no>Close</button>${link&&store.owner?'<button id="cp">Copy link</button>':''}${P()?'<button class="cta" id="pdf">Save PDF</button>':''}</div>`);
 dlg.querySelector('[data-no]').onclick=shut;$('cp')&&($('cp').onclick=()=>navigator.clipboard.writeText(link).then(()=>$('cp').textContent='Copied',()=>$('lk').select()));$('op')&&($('op').onchange=e=>track(store.setOpen(e.target.checked)));$('sg')&&($('sg').onchange=e=>track(store.setSignin(e.target.checked)));
 $('pdf')&&($('pdf').onclick=()=>{const v=dlg.querySelector('[name=sc]:checked').value,o=by(secs).flatMap(([s])=>by(pages).filter(x=>x[1].sec===s).map(x=>x[0]));shut();v==='p'?pdf([cur],P().title):v==='s'?pdf(o.filter(i=>pages[i].sec===P().sec),secs[P().sec]?.name||'Section'):pdf(o,$('nbname').textContent)})};

/* start */
function run(s){store=s;idle();meet(s).catch(e=>console.error(e));let first=true;const tm=setTimeout(()=>{if(first)$('empty').innerHTML='<h2>Still connecting</h2><p>The notebook can’t be reached yet. It will open by itself when the connection returns.</p>'},10000);
 s.onmeta=m=>{const was=meta.open;meta=m;$('nbname').textContent=m.name;if(was!==m.open)layout()};
 s.watch(d=>{const k=JSON.stringify;const same=k(secs)===k(d.secs)&&k(pages)===k(d.pages);secs=d.secs;pages=d.pages;if(first&&(d.fresh||Object.keys(pages).length)){first=false;clearTimeout(tm);const m=mem.get('page:'+(s.nb||''));openPage(pages[m]?m:by(secs).flatMap(([x])=>by(pages).filter(p=>p[1].sec===x))[0]?.[0]||null)}
  else if(first||same)return;else if(cur&&!pages[cur]){if(d.fresh){note('This page was deleted.');openPage(null)}}else if(!cur&&!s.owner&&Object.keys(pages).length)openPage(by(pages)[0][0]);list();if(P()){layout();if($('tools').hidden)bar()}},
  e=>{clearTimeout(tm);if(cur)openPage(null);$('wrap').hidden=true;$('empty').hidden=false;$('empty').innerHTML='<h2>This notebook is closed</h2><p>It may have been closed by its owner, or your access changed. Reload to try again.</p>';$('state').textContent=''})}
async function fire(cfg){const V='https://www.gstatic.com/firebasejs/10.12.2/firebase-';try{await lib(V+'app-compat.js','firebase');for(const x of['auth','database'])await new Promise((a,z)=>{const s=document.createElement('script');s.src=V+x+'-compat.js';s.onload=a;s.onerror=()=>z(Error(x));document.head.append(s)})}catch{$('state').textContent='';$('empty').innerHTML='<h2>Could not connect</h2><p>This network may be blocking Firebase. Try another connection or ask your IT support.</p>';return}
 const app=firebase.initializeApp(cfg),au=app.auth(),join=new URLSearchParams(location.search).get('join'),E=$('empty');$('state').textContent='';$('share').hidden=true;
 const withGoogle=async()=>{const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});const u=au.currentUser;if(u?.isAnonymous)try{return(await u.linkWithPopup(p)).user}catch(e){if(e.code==='auth/credential-already-in-use'&&e.credential)return(await au.signInWithCredential(e.credential)).user;throw e}return(await au.signInWithPopup(p)).user};
 const gbad=e=>{console.error(e);if(!/popup-closed|cancelled-popup/.test(e.code||''))note(e.code==='auth/popup-blocked'?'Your browser blocked the sign-in window. Allow pop-ups for this site, then try again.':'Google sign-in did not work. Your school account may not allow it. You can still join without signing in if your teacher allows it.',9000)};
 const go=(nb,own,ident)=>{$('share').hidden=false;E.innerHTML='<p>Opening…</p>';const s=FireStore(app,nb,own);s.ident=ident;s.google=()=>withGoogle().then(u=>{mem.set('name',u.displayName||'');mem.set('anon',false);location.reload()}).catch(gbad);s.onnet=v=>{if(!v)$('state').textContent='Connecting…';else if(!pend)idle()};run(s)};
 const user=await new Promise(r=>{const u=au.onAuthStateChanged(x=>{u();r(x)})});
 if(join){if(!/^[a-z0-9]{10,40}$/.test(join)){E.innerHTML='<h2>That link is incomplete</h2><p>Ask your teacher for the class link again.</p>';return}
  const full=async id=>{try{if(!au.currentUser)await au.signInAnonymously();const m=(await app.database().ref('nb/'+join).once('value')).val(),u=au.currentUser;if(!m)return note('That notebook was not found.');const own=m.owner===u.uid;if(!own&&m.open===false)return note('Your teacher has closed this notebook for now.');if(!own&&m.signin&&u.isAnonymous)return note('Your teacher has asked everyone to sign in with Google for this notebook.',7000);go(join,own,id)}catch(x){console.error(x);note('Could not join. Check your connection and try again.')}};
  const draw=()=>{const u=au.currentUser,si=u&&!u.isAnonymous;E.innerHTML=`<form><h2>Join the class notebook</h2>${si?`<p>You are signed in${u.displayName?' as <b>'+esc(u.displayName)+'</b>':''}.</p><button class="cta wide">Join</button><p><button type="button" id="out">Use a different way to join</button></p>`:`<div class="hero">${charFace(St.ch)}<div><b id="cn">${charName(St.ch)}</b><button type="button" id="mix">Give me another</button></div></div><p>Join as this character, or add your name so your teacher knows who you are.</p><input id="nm" maxlength="40" autocomplete="off" placeholder="First name (optional)" aria-label="First name, optional" value="${esc(mem.get('name',''))}"><button class="cta wide">Join</button><p class="or">or</p><button type="button" id="goo" class="wide line">Sign in with Google</button>`}</form>`;
   E.firstChild.onsubmit=e=>{e.preventDefault();if(si)return full({name:u.displayName||''});const n=$('nm').value.trim();mem.set('name',n);full({name:n})};
   if(si)$('out').onclick=async()=>{await au.signOut();draw()};else{$('mix').onclick=()=>{const n=$('nm').value;St.ch=roll3();mem.set('char',St.ch);draw();$('nm').value=n;$('mix').focus()};$('goo').onclick=()=>withGoogle().then(u=>{draw();full({name:u.displayName||''})}).catch(gbad)}};draw();return}
 const pick=async()=>{const u=au.currentUser,l=(await app.database().ref('owners/'+u.uid).once('value')).val()||{};E.innerHTML=`<h2>Your notebooks</h2>${Object.entries(l).map(([i,n])=>`<button class="add" data-n="${esc(i)}" style="text-align:center;font-size:18px">${esc(n)}</button>`).join('')}<button class="cta" id="mk">New notebook</button><p><button id="so">Sign out</button></p>`;
  E.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>go(b.dataset.n,true,{name:mem.get('name','')||'Teacher'}));$('so').onclick=async()=>{await au.signOut();location.reload()};
  $('mk').onclick=()=>ask('New notebook',[['name','Notebook name','']],'Create',async v=>{const i=uid(20);try{await app.database().ref('nb/'+i).set({owner:u.uid,name:v.name,open:true});await app.database().ref(`owners/${u.uid}/${i}`).set(v.name);go(i,true,{name:mem.get('name','')||'Teacher'})}catch(e){console.error(e);note('The notebook could not be created. Check the database rules in the setup guide.',9000)}})};
 if(user&&!user.isAnonymous&&!(user.providerData?.length&&user.providerData.every(p=>p.providerId==='google.com')))return pick().catch(e=>{console.error(e);note('Could not read your notebooks. Check the database rules.',9000)});
 E.innerHTML='<form><h2>Teacher sign in</h2><p>Students: use the link your teacher gave you.</p><input id="em" type="email" required autocomplete="username" placeholder="Email" aria-label="Email"><input id="pw" type="password" required autocomplete="current-password" placeholder="Password" aria-label="Password"><button class="cta">Sign in</button></form>';
 E.firstChild.onsubmit=async e=>{e.preventDefault();try{await au.signInWithEmailAndPassword($('em').value,$('pw').value)}catch{return note('That email and password did not match.')}pick().catch(e=>{console.error(e);note('Could not read your notebooks. Check the database rules.',9000)})}}
new ResizeObserver(()=>{if(!P())return;if(fitW&&!fit)widen(false);layout()}).observe($('desk'));if(innerWidth<=820||mem.get('side',true)===false)$('side').classList.add('off');
(async()=>{if(window.NOTEBOOK_FIREBASE)return fire(window.NOTEBOOK_FIREBASE);if(!window.claude?.use&&window.SETUP){const go=await SETUP({$,esc,lib,note,join:new URLSearchParams(location.search).has('join')});if(!go)return;}let s=null;if(window.claude?.use)try{s=await ClaudeStore()}catch(e){console.error(e)}if(!s){s=MemStore();note('Nothing is being saved in this view. Open the notebook while signed in to keep your work.',9000)}run(s)})();
}
