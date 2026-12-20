// Where the notebook is saved. Each store offers the same calls:
//  watch(cb)               sections, pages, meta -> cb({secs,pages,fresh})
//  open(pid, cb)           items on one page, live -> cb([[id,item|null],...])
//  put(pid, [[id,item|null]]), setSec, setPage, delSec, delPage, upload(blob)->ref, src(ref)->url
const uid=(n=10)=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return [...a].map(x=>'abcdefghijkmnpqrstuvwxyz23456789'[x%32]).join('')};

// In-memory: nothing is kept. Used when no storage is available.
function MemStore(){
  const S={},P={},I={};let cb,op,opid;const imgs={};const tell=()=>cb&&cb({secs:{...S},pages:{...P},fresh:true});
  return{kind:'mem',me:'me',owner:true,write:true,watch(f){cb=f;tell()},
    open(pid,f){op=f;opid=pid;f(Object.entries(I[pid]||{}));return()=>{op=null}},
    async put(pid,ch){const m=I[pid]??={};for(const[i,v]of ch)if(v)m[i]=v;else delete m[i]},
    async all(pid){return Object.values(I[pid]||{})},
    async setSec(i,v){S[i]=v;tell()},async setPage(i,v){P[i]=v;tell()},async delSec(i){delete S[i];tell()},async delPage(i){delete P[i];delete I[i];tell()},
    async upload(b){const i=uid();imgs[i]=URL.createObjectURL(b);return i},src:async r=>imgs[r]}
}

// Claude artifact database. Ink is kept in chunks and each open tab writes only its own chunks,
// so two people never overwrite each other. The newest version (v) of an item wins.
async function ClaudeStore(){
  const db=await claude.use('db');if(!db)return null;
  const[user,assets]=await Promise.all([claude.use('user'),claude.use('assets')]);
  const can=user?await user.canEdit():null,ses=uid(8),LIMIT=90000;
  let secs=null,pages=null,cb,err,own={};// own: pid -> {n, chunks:{cid:{items,size,dirty}}, where:{id:cid}}
  const tell=()=>secs&&pages&&cb({secs,pages,fresh:secs.f&&pages.f});
  const grab=s=>{const o={};s.docs.forEach(d=>o[d.id]=d.data());Object.defineProperty(o,'f',{value:!s.metadata.fromCache});return o};
  const win=(m,id,v,c)=>{const o=m[id];return!o||v.v>o.v||(v.v===o.v&&c>=o.c)};
  const merge=docs=>{const m={};for(const d of docs)for(const it of Object.values(d.data().items||{}))if(win(m,it.id,it,d.id))m[it.id]={v:it.v,c:d.id,it};return m};
  const real=it=>it.del?null:it;
  async function flush(o,pid){if(o.busy)return;o.busy=true;
    try{for(let c;c=Object.keys(o.chunks).find(k=>o.chunks[k].dirty);){const k=o.chunks[c];k.dirty=false;
      const body=JSON.parse(JSON.stringify({items:k.items}));
      try{await db.doc(`pages/${pid}/ink/${c}`).set(body)}catch(e){k.dirty=true;
        if(e.code==='unavailable'&&!k.tried){k.tried=1;await new Promise(r=>setTimeout(r,900+Math.random()*600));continue}throw e}
      k.tried=0}}finally{o.busy=false}}
  return{kind:'claude',me:ses,owner:can!==false,write:can!==false,
    watch(f,e){cb=f;err=e;
      db.collection('sections').onSnapshot(s=>{secs=grab(s);tell()},e);
      db.collection('pages').onSnapshot(s=>{pages=grab(s);tell()},e)},
    open(pid,f){let seen={};return db.collection(`pages/${pid}/ink`).onSnapshot(s=>{
        const m=merge(s.docs),out=[];
        for(const id in m)if(seen[id]!==m[id].v){seen[id]=m[id].v;out.push([id,real(m[id].it),m[id].v])}
        f(out,!s.metadata.fromCache)},err)},
    async put(pid,ch){const o=own[pid]??={n:0,chunks:{},where:{}};
      for(const[id,v]of ch){const it=v||{id,del:1,v:ch.v},sz=JSON.stringify(it).length;let c=o.where[id];
        if(!c){c=ses+'-'+o.n;if(!o.chunks[c]||o.chunks[c].size+sz>LIMIT){if(o.chunks[c])c=ses+'-'+(++o.n);o.chunks[c]={items:{},size:0}}o.where[id]=c}
        const k=o.chunks[c];k.size+=sz-(k.items[id]?JSON.stringify(k.items[id]).length:0);k.items[id]=it;k.dirty=true}
      await new Promise(r=>setTimeout(r,90));
      while(o.busy)await new Promise(r=>setTimeout(r,60));
      await flush(o,pid)},
    async all(pid){const m=merge((await db.collection(`pages/${pid}/ink`).get()).docs);return Object.values(m).map(x=>real(x.it)).filter(Boolean)},
    setSec:(i,v)=>db.doc('sections/'+i).set(v),setPage:(i,v)=>db.doc('pages/'+i).set(v),delSec:i=>db.doc('sections/'+i).delete(),
    async delPage(i){const s=await db.collection(`pages/${i}/ink`).get();await db.doc('pages/'+i).delete();for(const d of s.docs)await db.doc(`pages/${i}/ink/${d.id}`).delete()},
    async upload(b){if(!assets)throw{message:'Images can only be added by people who can edit this notebook.'};return(await assets.upload(b)).id},src:async r=>'/_blob/'+r,
    // who has the notebook open: names come from Claude, and only as each viewer is allowed to see them
    async here(f){const room=await claude.use('room');if(!room)return null;let n=0;
      this.live=(g,i)=>{let d={g,i};for(let k=2;JSON.stringify(d).length>3500&&i.p&&k<40;k++){const a=i.p.split(' '),r=(i.r||'').split(' '),q=[],w=[];for(let j=0;j<a.length/2;j++)if(j%k===0||j===a.length/2-1){q.push(a[j*2],a[j*2+1]);if(i.r)w.push(r[j])}d={g,i:{...i,p:q.join(' '),...(i.r?{r:w.join(' ')}:{})}}}if(JSON.stringify(d).length<3900)room.emit('ink',d).catch(()=>{})};
      this.unlive=(g,x)=>room.emit('ink',{g,x}).catch(()=>{});
      room.on?.('ink',m=>{if(!m.sameTab&&m.data&&typeof m.data==='object')this.onlive?.(m.data)},()=>{});
      room.onPeers(async({peers})=>{const t=++n,l=peers.filter(p=>p.kind==='viewer'),ids=[...new Set(l.map(p=>p.by).filter(Boolean))],ps=ids.length&&user?await user.profiles(ids):{};if(t!==n)return;
        f(l.map(p=>{const q=p.presence,u=ps[p.by];return{k:p.by||p.peer,item:q.k,me:p.isMe,tab:p.sameTab,name:u?.name||'',img:u?.name?u.avatarUrl:'',signed:!!u?.name,an:!!q.an,ch:q.ch,pg:q.pg,ed:!!q.ed}}))},()=>f([]));
      return p=>room.presence(p).catch(()=>{})}}
}

// Images already seen are kept on this device, so each one is downloaded only once.
const shelf=(()=>{let d;const open=()=>d??=new Promise(r=>{try{const q=indexedDB.open('lamnb-images',1);q.onupgradeneeded=()=>q.result.createObjectStore('i');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
  const go=async(m,f)=>{const b=await open();if(!b)return;return new Promise(r=>{try{const q=f(b.transaction('i',m).objectStore('i'));q.onsuccess=()=>r(q.result);q.onerror=()=>r()}catch{r()}})};
  return{get:k=>go('readonly',o=>o.get(k)),set:(k,v)=>go('readwrite',o=>o.put(v,k))}})();

// Firebase Realtime Database, for a class: the teacher signs in, students join by link.
function FireStore(app,nb,owner){
  const d=app.database(),r=p=>d.ref(p),me=app.auth().currentUser.uid,cache=new Map,keep=(i,u)=>{cache.set(i,u);if(cache.size>80)cache.delete(cache.keys().next().value);return u};
  /* images use their own web requests, so they never hold up live writing */
  const base=app.options?.databaseURL?.replace(/\/+$/,''),web=async(i,o)=>{if(!base)throw Error('no address');const t=await app.auth().currentUser.getIdToken(),q=await fetch(`${base}/img/${nb}/${i}.json?auth=${encodeURIComponent(t)}${o?'&print=silent':''}`,o);if(!q.ok)throw Error('image '+q.status);return o?null:q.json()};
  const s={kind:'fire',me,owner,write:true,nb,
    watch(f,e){let S,P;const t=()=>S&&P&&f({secs:S,pages:P,fresh:true});
      r(`sec/${nb}`).on('value',x=>{S=x.val()||{};t()},e);r(`pages/${nb}`).on('value',x=>{P=x.val()||{};t()},e);
      r(`nb/${nb}`).on('value',x=>{const v=x.val();if(v)s.onmeta?.(v)},e)},
    open(pid,f){const q=r(`items/${nb}/${pid}`);let first=true,buf=[];const add=x=>first?buf.push([x.key,x.val()]):f([[x.key,x.val()]],true);
      q.on('child_added',add);q.on('child_changed',add);q.on('child_removed',x=>f([[x.key,null]],true));
      q.once('value').then(()=>{first=false;f(buf,true)});return()=>q.off()},
    async put(pid,ch){const u={};for(const[i,v]of ch)u[i]=v||null;await r(`items/${nb}/${pid}`).update(u)},
    live(pid,i){r(`items/${nb}/${pid}/${i.id}`).set(i).catch(()=>{})},unlive(pid,i){r(`items/${nb}/${pid}/${i}`).remove().catch(()=>{})},
    async all(pid){return Object.values((await r(`items/${nb}/${pid}`).once('value')).val()||{})},
    setSec:(i,v)=>r(`sec/${nb}/${i}`).set(v),setPage:(i,v)=>r(`pages/${nb}/${i}`).set(v),delSec:i=>r(`sec/${nb}/${i}`).remove(),
    setH:(i,h)=>r(`pages/${nb}/${i}/h`).set(h),setOpen:v=>r(`nb/${nb}/open`).set(v),setSignin:v=>r(`nb/${nb}/signin`).set(v),
    async delPage(i){await r(`items/${nb}/${i}`).remove();await r(`pages/${nb}/${i}`).remove()},
    async upload(b){const i=uid(16),u=await new Promise((a,z)=>{const f=new FileReader;f.onload=()=>a(f.result);f.onerror=z;f.readAsDataURL(b)});try{await web(i,{method:'PUT',body:JSON.stringify(u)})}catch{await r(`img/${nb}/${i}`).set(u)}shelf.set(i,u);return i},lazy:true,
    async src(i){if(cache.has(i))return cache.get(i);let u=await shelf.get(i);if(!u){try{u=await web(i)||''}catch{u=(await r(`img/${nb}/${i}`).once('value')).val()||''}if(u)shelf.set(i,u)}return keep(i,u)},
    async here(f){const tab=uid(8),m=r(`here/${nb}/${me}/${tab}`);let st={},on=false;
      const body=()=>({name:String(s.ident.name||'').slice(0,40),si:!app.auth().currentUser.isAnonymous,ch:st.ch||'0.0.0',pg:st.pg||'',ed:!!st.ed,an:!!st.an}),send=()=>on&&m.set(body()).catch(()=>{});
      r('.info/connected').on('value',x=>{on=!!x.val();if(on){m.onDisconnect().remove();send()}s.onnet?.(on)});
      addEventListener('pagehide',()=>m.remove().catch(()=>{}));addEventListener('pageshow',e=>e.persisted&&send());
      r(`here/${nb}`).on('value',x=>{const o=[];for(const[u,t]of Object.entries(x.val()||{}))for(const[i,p]of Object.entries(t||{}))if(p&&typeof p==='object')o.push({k:u,item:u,me:u===me,tab:i===tab,name:String(p.name||''),signed:!!p.si,an:!!p.an,ch:p.ch,pg:p.pg,ed:!!p.ed});f(o)},()=>f([]));
      return p=>{st={...st,...p};send()}}};
  return s}
