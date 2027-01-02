/* 廂型車的車身曲面：整台是同一個函數 f(x,y,z)=0，車身、窗、燈、保險桿、貼紙、字全部從這裡取位置和法線，
   所以不會浮、不會歪、也沒有接縫。尺寸（公尺）是用祥祥的照片解相機位置反推的：x 往車頭、y 往上、z 往車子右邊 */
export const F=1.66,B=-1.74,AR=.437,AY=.372; /* 前後輪中心、輪拱半徑和圓心高 */
const cl=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{const t=cl((v-a)/(b-a),0,1);return t*t*(3-2*t)};
/* 單調三次內插（不會多出波浪） */
function mono(P){const n=P.length,X=P.map(p=>p[0]),Y=P.map(p=>p[1]),d=[],m=[];for(let i=0;i<n-1;i++)d.push((Y[i+1]-Y[i])/(X[i+1]-X[i]));m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:3*(X[i+1]-X[i-1])/((2*X[i+1]-X[i]-X[i-1])/d[i-1]+(X[i+1]+X[i]-2*X[i-1])/d[i]);
  return x=>{if(x<=X[0])return Y[0]+m[0]*(x-X[0]);if(x>=X[n-1])return Y[n-1]+m[n-1]*(x-X[n-1]);let a=0,b=n-1;while(b-a>1){const c=(a+b)>>1;X[c]<=x?a=c:b=c}const h=X[b]-X[a],t=(x-X[a])/h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*Y[a]+(t3-2*t2+t)*h*m[a]+(3*t2-2*t3)*Y[b]+(t3-t2)*h*m[b]}}
/* 向心 Catmull-Rom：側面輪廓 */
function crom(P,step){const out=[];for(let i=0;i<P.length-1;i++){const p1=P[i],p2=P[i+1],p0=P[i-1]||[2*p1[0]-p2[0],2*p1[1]-p2[1]],p3=P[i+2]||[2*p2[0]-p1[0],2*p2[1]-p1[1]],k=(a,b)=>Math.max(1e-4,Math.hypot(a[0]-b[0],a[1]-b[1])**.5),t1=k(p0,p1),t2=t1+k(p1,p2),t3=t2+k(p2,p3),n=Math.max(1,Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/step));
    for(let j=0;j<n;j++){const t=t1+(t2-t1)*j/n,L=(a,b,ta,tb)=>[0,1].map(q=>(a[q]*(tb-t)+b[q]*(t-ta))/(tb-ta)),A1=L(p0,p1,0,t1),A2=L(p1,p2,t1,t2),A3=L(p2,p3,t2,t3),B1=L(A1,A2,0,t2),B2=L(A2,A3,t1,t3);out.push(L(B1,B2,t1,t2))}}out.push(P.at(-1));return out}

/* 側面輪廓（正中央那一刀），從前保桿底往上繞到車尾底 */
const NOSE=[[2.16,.235],[2.32,.256],[2.42,.287],[2.49,.325],[2.534,.372],[2.559,.43],[2.568,.5],[2.564,.58],[2.553,.67],[2.538,.76],[2.519,.85],[2.499,.925],[2.482,.972],[2.462,1.003],[2.425,1.032],[2.36,1.071],[2.28,1.119],[2.2,1.164],[2.1,1.215],[2.0,1.259],[1.9,1.296],[1.81,1.322],[1.745,1.336],[1.7,1.353],[1.64,1.396],[1.55,1.464],[1.42,1.562],[1.28,1.668],[1.15,1.764]];
const LOW=[[1.06,1.824],[.97,1.873],[.86,1.908],[.7,1.934],[.45,1.952],[.1,1.965],[-.5,1.973],[-1.2,1.972],[-1.85,1.962],[-2.2,1.95],[-2.33,1.934],[-2.4,1.9],[-2.445,1.83],[-2.5,1.69],[-2.55,1.52],[-2.588,1.34]];
const HIGH=[[1.05,1.837],[.95,1.925],[.83,2.032],[.71,2.14],[.6,2.236],[.51,2.31],[.42,2.372],[.31,2.42],[.17,2.45],[-.05,2.468],[-.5,2.476],[-1.1,2.472],[-1.7,2.455],[-2.05,2.44],[-2.15,2.428],[-2.21,2.39],[-2.25,2.315],[-2.33,2.13],[-2.42,1.915],[-2.49,1.72],[-2.545,1.53],[-2.588,1.34]];
const TAIL=[[-2.61,1.18],[-2.625,1.0],[-2.634,.82],[-2.638,.64],[-2.638,.48],[-2.63,.4],[-2.605,.335],[-2.55,.285],[-2.45,.255],[-2.3,.24]];
export{mono,crom,sm,cl};
/* 半寬隨高度：下擺微收、腰線最寬、窗線以上往內倒 */
const WS=mono([[.18,.862],[.235,.896],[.29,.919],[.36,.934],[.48,.945],[.64,.951],[.8,.9525],[.95,.9515],[1.05,.949],[1.14,.9425],[1.22,.931],[1.3,.9115],[1.4,.889],[1.55,.855],[1.7,.8205],[1.84,.788],[1.95,.7625],[2.2,.7035],[2.5,.633]]);
/* 車頭往後彎多少：z² 的係數隨高度變 */
const KB=mono([[.2,.16],[.6,.135],[1.0,.13],[1.2,.155],[1.34,.2],[1.6,.18],[1.85,.16],[2.2,.155],[2.5,.15]]);
export const crease=x=>1.071+(1.45-x)*.0155; /* 腰線高度 */

export const SFQ={lo:false}; /* lo：形狀用算好的，這裡只拿來定燈的位置，格子粗一點就夠 */
export function vanSurf(top,sp){ /* sp：別台車自己的輪廓和寬度 */
  const prof=crom(sp?sp.P:[...NOSE,...(top?HIGH:LOW),...TAIL],.012),n=prof.length;
  /* 輪廓的有號距離先算成格子，再用雙三次內插，速度夠快、法線也平順 */
  const lo=SFQ.lo,X0=-2.95,Y0=.02,S=lo?.035:.014,NX=lo?167:417,NY=lo?76:190,D=new Float32Array(NX*NY),CX=-.1,CY=.9;
  {const cell=new Map();
    for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const x=X0+i*S,y=Y0+j*S;let bd=1e9,bi=0;for(let k=0;k<n;k+=6){const d=(prof[k][0]-x)**2+(prof[k][1]-y)**2;if(d<bd){bd=d;bi=k}}
      bd=1e9;let sg=1;for(let k=Math.max(0,bi-8);k<Math.min(n-1,bi+8);k++){const a=prof[k],b=prof[k+1],dx=b[0]-a[0],dy=b[1]-a[1],t=cl(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1),ex=x-a[0]-dx*t,ey=y-a[1]-dy*t,d=ex*ex+ey*ey;if(d<bd-1e-12){bd=d;sg=dx*(y-a[1])-dy*(x-a[0])>0?-1:1}}
      D[j*NX+i]=-sg*Math.sqrt(bd)}}
  /* 輪廓是從車頭底往上、往車尾走（逆時針），左邊是裡面 */
  const inside=(()=>{const i=Math.round((CX-X0)/S),j=Math.round((CY-Y0)/S);return D[j*NX+i]<0?1:-1})();if(inside<0)for(let i=0;i<D.length;i++)D[i]=-D[i];
  const h=(p0,p1,p2,p3,t)=>p1+.5*t*(p2-p0+t*(2*p0-5*p1+4*p2-p3+t*(3*(p1-p2)+p3-p0)));
  const sd=(x,y)=>{const u=cl((x-X0)/S,1,NX-3.001),v=cl((y-Y0)/S,1,NY-3.001),i=u|0,j=v|0,a=u-i,b=v-j,r=q=>{const o=(j+q)*NX+i;return h(D[o-1],D[o],D[o+1],D[o+2],a)};return h(r(-1),r(0),r(1),r(2),b)};
  const flare=(x,y)=>{let e=0;for(const c of[F,B]){const q=Math.hypot(x-c,(y-AY)),t=1-(q-AR)/.085;if(t>0&&y>AY-.12){const s=Math.min(1,t);e=Math.max(e,s*s*(3-2*s)*sm(AY-.12,AY+.1,y))}}return e*.011};
  const taper=(x,y)=>{let t=0;if(x>1.1)t=.062*Math.pow((x-1.1)/.9,1.7)*(.3+.7*sm(.5,1.02,y));if(x<-1.7)t+=.03*Math.pow((-1.7-x)/.8,2);return t};
  /* 腰線：上面那片比下面縮進去 5 公釐 */
  const W=(x,y)=>WS(y)-taper(x,y)+flare(x,y)-.005*sm(-.004,.007,y-crease(x))*sm(-2.62,-2.5,x);
  const R=(x,y)=>{if(x<-1.95){const a=sm(-2.3,-1.95,x),t=top?.06:.1;return .07*(1-a)+t*a}
    const t=x>2.2?.15:x>1.9?.11+(x-1.9)/.3*.04:x>1.62?.085+(x-1.62)/.28*.025:x>1.1?.07+(x-1.1)/.52*.015:x>.5?(top?.065:.07+(1.1-x)/.6*.035):top?.065:.105;return y<1.15?.2*(1-sm(.97,1.15,y))+t*sm(.97,1.15,y):t};
  if(sp)return solve(sp.W,sp.R,sp.bend,sp.front);
  return solve(W,R);
  function solve(W,R,bend,front){
  const f0=bend?(x,y,z)=>{const[bx,by]=bend(x,y,z*z),a=sd(bx,by),b=Math.abs(z)-W(x,y),r=R(x,y),u=a+r,v=b+r;return Math.min(Math.max(a,b),-r)+(u>0?v>0?Math.hypot(u,v):u:v>0?v:0)}:(x,y,z)=>{const q=z*z,bx=x>.2?x+KB(y)*q:x<-1.6?x-.085*q*sm(-1.6,-2.2,x):x,by=y+.045*q*sm(1.25,1.6,y)*(1-sm(1.0,1.5,x)),a=sd(bx,by),b=Math.abs(z)-W(x,y),r=R(x,y),u=a+r,v=b+r;return Math.min(Math.max(a,b),-r)+(u>0?v>0?Math.hypot(u,v):u:v>0?v:0)};
  const f=front?(x,y,z)=>{const a=f0(x,y,z);if(x<1.3)return a;const b=front(x,y,Math.abs(z)),r=.01,u=a+r,v=b+r;return Math.min(Math.max(a,b),-r)+(u>0?v>0?Math.hypot(u,v):u:v>0?v:0)}:f0; /* 有稜面的車頭：再用一張深度圖切一刀 */
  const N=(x,y,z)=>{const e=.0035,a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=Math.hypot(a,b,c)||1;return[a/l,b/l,c/l]};
  /* 從點沿方向找到曲面：先抓區間再用割線法 */
  const hit=(o,d,t0,t1)=>{const g=t=>f(o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t);let a=t0,b=t1,fa=g(a),fb=g(b);if(fa>0)return a;if(fb<0)return b;let t=b;for(let i=0;i<26;i++){t=(a*fb-b*fa)/(fb-fa);if(i%3===2)t=(a+b)/2;const v=g(t);if(Math.abs(v)<2e-5)break;v<0?(a=t,fa=v):(b=t,fb=v)}return t};
  const zs=(x,y)=>hit([x,y,0],[0,0,1],0,1.05); /* 側面：給 x、y 找 z */
  const xf=(y,z)=>{const x=y<1.2?1.3:.0;return x+hit([x,y,z],[1,0,0],0,2.8-x)},xb=(y,z)=>-1.5-hit([-1.5,y,z],[-1,0,0],0,1.4),yt=(x,z)=>.7+hit([x,.7,z],[0,1,0],0,1.95);
  return{prof,f,N,W,R,hit,zs,xf,xb,yt,KB,bend}}}
