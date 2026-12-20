/* perfect-freehand 1.2.2
MIT License

Copyright (c) 2021 Stephen Ruiz Ltd

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const PF=(()=>{const module={exports:{}},exports=module.exports;
var pe=Object.defineProperty;var ge=e=>pe(e,"__esModule",{value:!0});var de=(e,t)=>{ge(e);for(var s in t)pe(e,s,{get:t[s],enumerable:!0})};de(exports,{default:()=>ve,getStroke:()=>ne,getStrokeOutlinePoints:()=>te,getStrokePoints:()=>re});function $(e,t,s,x=h=>h){return e*x(.5-t*(.5-s))}function ce(e){return[-e[0],-e[1]]}function l(e,t){return[e[0]+t[0],e[1]+t[1]]}function a(e,t){return[e[0]-t[0],e[1]-t[1]]}function b(e,t){return[e[0]*t,e[1]*t]}function xe(e,t){return[e[0]/t,e[1]/t]}function R(e){return[e[1],-e[0]]}function B(e,t){return e[0]*t[0]+e[1]*t[1]}function me(e,t){return e[0]===t[0]&&e[1]===t[1]}function Se(e){return Math.hypot(e[0],e[1])}function Pe(e){return e[0]*e[0]+e[1]*e[1]}function A(e,t){return Pe(a(e,t))}function G(e){return xe(e,Se(e))}function ae(e,t){return Math.hypot(e[1]-t[1],e[0]-t[0])}function L(e,t,s){let x=Math.sin(s),h=Math.cos(s),y=e[0]-t[0],n=e[1]-t[1],f=y*h-n*x,d=y*x+n*h;return[f+t[0],d+t[1]]}function K(e,t,s){return l(e,b(a(t,e),s))}function ee(e,t,s){return l(e,b(t,s))}var{min:C,PI:ke}=Math,le=.275,V=ke+1e-4;function te(e,t={}){let{size:s=16,smoothing:x=.5,thinning:h=.5,simulatePressure:y=!0,easing:n=r=>r,start:f={},end:d={},last:D=!1}=t,{cap:S=!0,easing:j=r=>r*(2-r)}=f,{cap:q=!0,easing:c=r=>--r*r*r+1}=d;if(e.length===0||s<=0)return[];let p=e[e.length-1].runningLength,g=f.taper===!1?0:f.taper===!0?Math.max(s,p):f.taper,T=d.taper===!1?0:d.taper===!0?Math.max(s,p):d.taper,oe=Math.pow(s*x,2),_=[],M=[],H=e.slice(0,10).reduce((r,i)=>{let o=i.pressure;if(y){let u=C(1,i.distance/s),W=C(1,1-u);o=C(1,r+(W-r)*(u*le))}return(r+o)/2},e[0].pressure),m=$(s,h,e[e.length-1].pressure,n),U,X=e[0].vector,z=e[0].point,F=z,O=z,E=F,J=!1;for(let r=0;r<e.length;r++){let{pressure:i}=e[r],{point:o,vector:u,distance:W,runningLength:I}=e[r];if(r<e.length-1&&p-I<3)continue;if(h){if(y){let v=C(1,W/s),Z=C(1,1-v);i=C(1,H+(Z-H)*(v*le))}m=$(s,h,i,n)}else m=s/2;U===void 0&&(U=m);let fe=I<g?j(I/g):1,be=p-I<T?c((p-I)/T):1;m=Math.max(.01,m*Math.min(fe,be));let se=(r<e.length-1?e[r+1]:e[r]).vector,Y=r<e.length-1?B(u,se):1,he=B(u,X)<0&&!J,ue=Y!==null&&Y<0;if(he||ue){let v=b(R(X),m);for(let Z=1/13,w=0;w<=1;w+=Z)O=L(a(o,v),o,V*w),_.push(O),E=L(l(o,v),o,V*-w),M.push(E);z=O,F=E,ue&&(J=!0);continue}if(J=!1,r===e.length-1){let v=b(R(u),m);_.push(a(o,v)),M.push(l(o,v));continue}let ie=b(R(K(se,u,Y)),m);O=a(o,ie),(r<=1||A(z,O)>oe)&&(_.push(O),z=O),E=l(o,ie),(r<=1||A(F,E)>oe)&&(M.push(E),F=E),H=i,X=u}let P=e[0].point.slice(0,2),k=e.length>1?e[e.length-1].point.slice(0,2):l(e[0].point,[1,1]),Q=[],N=[];if(e.length===1){if(!(g||T)||D){let r=ee(P,G(R(a(P,k))),-(U||m)),i=[];for(let o=1/13,u=o;u<=1;u+=o)i.push(L(r,P,V*2*u));return i}}else{if(!(g||T&&e.length===1))if(S)for(let i=1/13,o=i;o<=1;o+=i){let u=L(M[0],P,V*o);Q.push(u)}else{let i=a(_[0],M[0]),o=b(i,.5),u=b(i,.51);Q.push(a(P,o),a(P,u),l(P,u),l(P,o))}let r=R(ce(e[e.length-1].vector));if(T||g&&e.length===1)N.push(k);else if(q){let i=ee(k,r,m);for(let o=1/29,u=o;u<1;u+=o)N.push(L(i,k,V*3*u))}else N.push(l(k,b(r,m)),l(k,b(r,m*.99)),a(k,b(r,m*.99)),a(k,b(r,m)))}return _.concat(N,M.reverse(),Q)}function re(e,t={}){var q;let{streamline:s=.5,size:x=16,last:h=!1}=t;if(e.length===0)return[];let y=.15+(1-s)*.85,n=Array.isArray(e[0])?e:e.map(({x:c,y:p,pressure:g=.5})=>[c,p,g]);if(n.length===2){let c=n[1];n=n.slice(0,-1);for(let p=1;p<5;p++)n.push(K(n[0],c,p/4))}n.length===1&&(n=[...n,[...l(n[0],[1,1]),...n[0].slice(2)]]);let f=[{point:[n[0][0],n[0][1]],pressure:n[0][2]>=0?n[0][2]:.25,vector:[1,1],distance:0,runningLength:0}],d=!1,D=0,S=f[0],j=n.length-1;for(let c=1;c<n.length;c++){let p=h&&c===j?n[c].slice(0,2):K(S.point,n[c],y);if(me(S.point,p))continue;let g=ae(p,S.point);if(D+=g,c<j&&!d){if(D<x)continue;d=!0}S={point:p,pressure:n[c][2]>=0?n[c][2]:.5,vector:G(a(S.point,p)),distance:g,runningLength:D},f.push(S)}return f[0].vector=((q=f[1])==null?void 0:q.vector)||[0,0],f}function ne(e,t={}){return te(re(e,t),t)}var ve=ne;

return module.exports})();

// Pen types. size: nib scale, thin: how much pressure or speed changes the width, ts/te: tapered start and end.
const PENS={
 fountain:{n:'Fountain pen',d:'Thick and thin with pressure or speed',size:1.55,thin:.62,sm:.6,ts:1.2,te:2.6},
 ball:{n:'Ball pen',d:'Even line for neat writing',size:1.1,thin:.1,sm:.5,ts:0,te:0},
 brush:{n:'Brush pen',d:'Bold strokes that taper to a point',size:3.4,thin:.85,sm:.7,ts:2,te:4.5},
 pencil:{n:'Pencil',d:'Soft, grainy line for sketching',size:1.7,thin:.45,sm:.5,ts:.8,te:1.4}};
const penW=i=>i.w*(PENS[i.br]?.size||1);
// pts: [[x,y],...], r: pressures 0..1
// Round off the corners between pen readings: a curve through every point, with evenly spaced steps and settled pressure.
function silk(pts,r,step){const n=pts.length;if(n<3)return[pts,r];const R=pts.map((_,k)=>{let t=0,w=0;for(let j=-2;j<=2;j++){const v=r[Math.max(0,Math.min(n-1,k+j))]??.5,q=3-Math.abs(j);t+=v*q;w+=q}return t/w}),P=[pts[0]],Q=[R[0]];
 for(let k=0;k<n-1;k++){const a=pts[Math.max(0,k-1)],b=pts[k],c=pts[k+1],d=pts[Math.min(n-1,k+2)],L=Math.hypot(c[0]-b[0],c[1]-b[1]),m=Math.min(24,Math.ceil(L/step)),la=Math.hypot(b[0]-a[0],b[1]-a[1])||L,ld=Math.hypot(d[0]-c[0],d[1]-c[1])||L,
   // tangents scaled by neighbouring gaps so uneven speed never makes loops
   t1=[0,1].map(x=>(c[x]-a[x])/(la+L||1)*L),t2=[0,1].map(x=>(d[x]-b[x])/(L+ld||1)*L);
  for(let j=1;j<=m;j++){const u=j/m,u2=u*u,u3=u2*u,h=[2*u3-3*u2+1,u3-2*u2+u,3*u2-2*u3,u3-u2];P.push([0,1].map(x=>h[0]*b[x]+h[1]*t1[x]+h[2]*c[x]+h[3]*t2[x]));Q.push(R[k]+(R[k+1]-R[k])*u)}}
 return[P,Q]}
function penOutline(i,pts,r){[pts,r]=silk(pts,r,Math.max(2.5,penW(i)*.6));const b=PENS[i.br]||PENS.ball,size=penW(i);let L=0;for(let k=1;k<pts.length;k++)L+=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);
 const tp=(t,cut)=>cut||L<size*2?0:Math.min(size*t,L*.35);
 const q=[];let run=0;for(let k=0;k<pts.length;k++){const p=pts[k],o=q.at(-1);let d=0,v=[0,0];if(o){const x=o.point[0]-p[0],y=o.point[1]-p[1];d=Math.hypot(x,y);if(d<.05)continue;v=[x/d,y/d]}run+=d;q.push({point:[p[0],p[1]],pressure:r[k]??.5,vector:v,distance:d,runningLength:run})}
 if(q.length===1)q.push({point:[q[0].point[0]+.6,q[0].point[1]+.6],pressure:q[0].pressure,vector:[-.7071,-.7071],distance:.85,runningLength:.85});q[0].vector=q[1].vector;
 return PF.getStrokeOutlinePoints(q,{size,thinning:b.thin*(i.th??1),smoothing:b.sm,simulatePressure:false,last:true,start:{taper:tp(b.ts,i.cs),cap:true},end:{taper:tp(b.te,i.ce),cap:true}})}
function outlineD(o){if(o.length<3)return'';const f=n=>Math.round(n*100)/100,m=(a,b)=>f((a[0]+b[0])/2)+' '+f((a[1]+b[1])/2);let d='M'+m(o.at(-1),o[0]);for(let k=0;k<o.length;k++)d+='Q'+f(o[k][0])+' '+f(o[k][1])+' '+m(o[k],o[(k+1)%o.length]);return d+'Z'}
const tiles={};
function grain(c){if(tiles[c])return tiles[c];const t=document.createElement('canvas');t.width=t.height=128;const x=t.getContext('2d');x.fillStyle=c;let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let a=0;a<128;a+=2)for(let b=0;b<128;b+=2){const v=rnd();x.globalAlpha=v<.2?.12:.45+v*.5;x.fillRect(a,b,2,2)}return tiles[c]=t}
