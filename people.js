// Characters for people who have not signed in: a small drawn animal and a friendly name.
// A character is three numbers, "animal.word.colour", so it can be shared safely.
const WORDS=['Curious','Cosmic','Clever','Sunny','Zippy','Gentle','Mighty','Bouncy','Jolly','Breezy','Sparkly','Quiet','Daring','Merry','Nimble','Dreamy'],
 TINT=['#ffd9c4','#bfe6df','#f7e6b0','#c6dff7','#f6cfd3','#d8e8c0','#dccff7','#ffe0ef'],SOLID=['#14688a','#a82d54','#5d3fb0','#2f6f4f','#9a4a12','#34519c','#7a2f76','#5c5a1e'];
const ANIMALS=[['Fox','#f08a3c','point','#fff'],['Panda','#fff','round','#fff','#34343c'],['Koala','#9aa7b5','big','#b9c3cd'],['Owl','#a77b52','tuft','#e3c9a4'],['Penguin','#34455e','none','#fff'],['Frog','#7cc46a','pop','#a8dd95'],['Cat','#f3c06b','point','#fff1d6'],['Bear','#a5714a','round','#e2c29f'],['Rabbit','#fff','long','#fff'],['Mouse','#c5bfcf','big','#e4dfe9'],['Pig','#f7b3bd','point','#ee93a2'],['Tiger','#f5a03d','round','#fff']];
const roll3=()=>[ANIMALS.length,WORDS.length,TINT.length].map(n=>crypto.getRandomValues(new Uint32Array(1))[0]%n).join('.');
const parse3=c=>{const a=String(c||'').split('.').map(v=>Math.abs(parseInt(v))||0);return[(a[0]||0)%ANIMALS.length,(a[1]||0)%WORDS.length,(a[2]||0)%TINT.length]};
const charName=c=>{const[a,w]=parse3(c);return WORDS[w]+' '+ANIMALS[a][0]};
function charFace(c){const[a,,t]=parse3(c),[n,h,ear,mz,ec=h]=ANIMALS[a],k='#2b2b33',C=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`,E=(x,y,r,s,f)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${s}" fill="${f}"/>`,D=(d,f)=>`<path d="${d}" fill="${f}"/>`,S=(d,w=1.4)=>`<path d="${d}" fill="none" stroke="${k}" stroke-width="${w}" stroke-linecap="round"/>`;
 const ears={point:D('M9 18L10 6L19 12ZM31 18L30 6L21 12Z',ec)+D('M11.5 14L12 9.500L16 12ZM28.5 14L28 9.500L24 12Z','#0002'),round:C(11,12,4.5,ec)+C(29,12,4.5,ec),big:C(9.5,14,6.5,ec)+C(30.5,14,6.5,ec)+C(9.5,14,3.6,'#f4b8c4')+C(30.5,14,3.6,'#f4b8c4'),long:E(14.5,9,3,8,ec)+E(25.5,9,3,8,ec)+E(14.5,9,1.4,5.5,'#f7b9c8')+E(25.5,9,1.4,5.5,'#f7b9c8'),tuft:D('M10 17L9 8L18 12ZM30 17L31 8L22 12Z',ec),pop:C(13,13,4.5,ec)+C(27,13,4.5,ec),none:''}[ear];
 let f='';const eyes=(y=21,r=1.7)=>C(15,y,r,k)+C(25,y,r,k);
 if(n==='Owl')f=C(15,20,4.6,'#fff')+C(25,20,4.6,'#fff')+eyes(20,2.2)+D('M18 24H22L20 28Z','#f2a73b');
 else if(n==='Penguin')f=E(15.5,23,5,6.5,mz)+E(24.5,23,5,6.5,mz)+E(20,27,7,4.5,mz)+eyes(21)+D('M17 24H23L20 28Z','#f2a73b');
 else if(n==='Frog')f=C(13,12.5,2.6,'#fff')+C(27,12.5,2.6,'#fff')+C(13,12.5,1.5,k)+C(27,12.5,1.5,k)+S('M13 25Q20 31 27 25');
 else if(n==='Pig')f=eyes(20)+E(20,26,4.6,3.3,mz)+C(18.4,26,.9,k)+C(21.6,26,.9,k);
 else if(n==='Koala')f=eyes(21)+E(20,24.5,2.5,3.6,'#3b3f4a');
 else{if(n==='Panda')f=E(14.5,21,3.3,4,ec)+E(25.5,21,3.3,4,ec)+C(15,21,1.5,'#fff')+C(25,21,1.5,'#fff');else f=eyes();
  f+=n==='Panda'||n==='Rabbit'?'':E(20,27,5.5,4,mz);f+=E(20,25,1.7,1.2,n==='Rabbit'||n==='Mouse'?'#ee7f98':k)+S('M20 26V28M17.5 28.500Q18.8 29.8 20 28.200Q21.2 29.8 22.5 28.5',1.1);
  if(n==='Tiger')f+=S('M20 12V15.500M16 12.500L17 15.500M24 12.500L23 15.5');if(n==='Cat'||n==='Mouse')f+=S('M8 25H12.500M8 28L12.5 27M32 25H27.500M32 28L27.5 27',.9)}
 return`<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="${TINT[t]}"/>${ears}${C(20,22.5,11.5,h)}${f}</svg>`}
const solid=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return SOLID[h%SOLID.length]};
const initials=n=>[...String(n).trim().split(/\s+/)].slice(0,2).map(w=>[...w][0]||'').join('').toUpperCase()||'?';
