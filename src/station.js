/* 八德分隊隊部背景：照祥祥給的照片蓋的。全部是預先算好光線的不打光材質，不吃車上的燈，也不會跟著閃。
   座標：車頭朝 +x，隊部正面在 x=FX，面向 +x；從正面看，左邊是 +z */
import * as T from 'three';
export const FX=-13.5,CX=-12;
const Z0=6,Z1=-11,YC=4.15,YB=5.7,YT=14.6,YP=16;
const lin=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]};
const V=(x,y,z)=>[x,y,z],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const sst=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
/* ── 光 ── */
const LAMPS=[[[-9.2,8.1,14],[1,.8,.56],72],[[-9.2,8.1,-17.5],[1,.8,.56],72],[[17.5,9,-9.5],[1,.82,.62],215]];
const GAR=[4.2,1.8,-.8,-4,-5.4,-6.8].map(z=>[FX-.1,2.1,z]),GC=[.42,.86,.95];
const SUN=norm([5,9,6]);
const BLK=[[[-27,YC,Z1],[FX,YP,Z0]],[[FX,YC,Z1-.5],[CX,YB,Z0+.5]],[[-27,0,Z1],[FX,YC,-7.3]],[[-27,0,5],[FX,YC,Z0]],[[FX-.9,0,-3.1],[FX,YC,-2]],[[-30,0,8.6],[-14.2,12.5,24]]];
/* 有沒有被房子擋住 */
const hid=(p,d,far)=>BLK.some(([a,b])=>{let t0=.03,t1=far;for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-6){if(p[i]<a[i]||p[i]>b[i])return false;continue}let u=(a[i]-p[i])/d[i],v=(b[i]-p[i])/d[i];if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>=t1)return false}return true});
function night(p,n,o){
  if(o.in){const d=FX-p[0],k=(.86+.34*Math.min(1,p[1]/4))*(n[1]>.5?.95:n[1]<-.5?.8:1)*(1-.16*sst(6,12,d))*o.in;return[.66*k,.95*k,1.0*k]}
  const c=[.036,.036,.044].map(v=>v*(.7+.3*n[1]));
  for(const[l,col,I]of LAMPS){const v=sub(l,p),d=Math.hypot(...v),u=v.map(x=>x/d),f=dot(n,u);if(f<=0||hid(p,u,d))continue;const E=I*f/(d*d)*(.05+.95*sst(-.04,.16,(l[1]-p[1])/d));for(let i=0;i<3;i++)c[i]+=col[i]*E}
  if(p[0]>FX-.05&&p[1]<YC+.01)for(const g of GAR){const v=sub(g,p),d=Math.max(.9,Math.hypot(...v)),u=v.map(x=>x/d),f=dot(n,u);if(f<=0||u[0]>=0)continue;const E=7.5*f*-u[0]/(d*d);for(let i=0;i<3;i++)c[i]+=GC[i]*E}
  if(n[0]>.5&&p[0]<FX+.6&&p[1]<YC&&p[2]<-7.2){const k=.5*Math.exp(-((p[2]+8.86)**2)/2.2)*sst(.4,3.6,p[1]);c[0]+=k;c[1]+=k*.86;c[2]+=k*.66}
  if(n[1]<-.5&&p[1]>4&&p[1]<4.3){const k=.4*(1-.55*sst(FX,CX,p[0]))*sst(-9.5,-6.5,p[2]);for(let i=0;i<3;i++)c[i]+=GC[i]*k}
  return c}
function day(p,n,o){
  if(o.in){const d=FX-p[0],k=(.16+.5*Math.exp(-Math.max(0,d)/3.2))*(n[1]<-.5?.55:1);return[k,k*1.01,k*1.04]}
  const k=.52+.26*n[1],c=[k*.94,k*1.02,k*1.14],f=dot(n,SUN);if(f>0&&!hid(p,SUN,60)){c[0]+=f*1.25;c[1]+=f*1.2;c[2]+=f*1.08}
  if(n[1]<-.5&&p[1]<5)for(let i=0;i<3;i++)c[i]*=.9;return c}

/* ── 一批一批把面收起來，同材質併成一個模型 ── */
const B={};
const bat=k=>B[k]||(B[k]={p:[],u:[],n:[],d:[],i:[]});
/* o 起點，u、v 兩邊；法線是 u×v。opt：in 車庫裡、st 切多細、uv 貼圖範圍、e 夜裡自己會亮、ed 白天的亮 */
function quad(k,o,u,v,col,opt={}){if(opt.in&&k==='wall')k='inn';const b=bat(k),lu=Math.hypot(...u),lv=Math.hypot(...v),s=opt.st||.8,nu=Math.max(1,Math.min(90,Math.ceil(lu/s))),nv=Math.max(1,Math.min(90,Math.ceil(lv/s))),n=norm(cross(u,v)),c=lin(col),b0=b.p.length/3;
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=i/nu,t=j/nv,p=[o[0]+u[0]*a+v[0]*t,o[1]+u[1]*a+v[1]*t,o[2]+u[2]*a+v[2]*t];b.p.push(...p);
    if(opt.uv){const[x0,y0,x1,y1]=opt.uv;b.u.push(x0+(x1-x0)*a,y0+(y1-y0)*t)}else{const q=Math.abs(n[1])>.6?[p[0],p[2]]:Math.abs(n[0])>.6?[p[2],p[1]]:[p[0],p[1]];b.u.push(q[0]/3,q[1]/3)}
    const pp=p.map((w,m)=>w+n[m]*.01),N=opt.e?lin(opt.e):night(pp,n,opt).map((w,m)=>w*c[m]*(opt.nt?opt.nt[m]:1)),D=opt.ed?lin(opt.ed):day(pp,n,opt).map((w,m)=>w*c[m]),g=opt.g?opt.g(p):1,dd=k==='asph'?2.1:k==='conc'?1.15:1;b.n.push(...N.map(w=>w*g));b.d.push(...D.map(w=>w*g*dd))}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=b0+j*(nu+1)+i,c2=a+nu+1;b.i.push(a,a+1,c2+1,a,c2+1,c2)}}
/* 方塊：f 要畫哪幾面（F 前 +x、B 後、L 左 +z、R 右 -z、T 上、D 下） */
function bx(k,x0,y0,z0,x1,y1,z1,col,f='FLRTD',opt={}){const X=x1-x0,Y=y1-y0,Z=z1-z0,o={st:1.2,...opt};
  if(f.includes('F'))quad(k,[x1,y0,z1],[0,0,-Z],[0,Y,0],col,o);if(f.includes('B'))quad(k,[x0,y0,z0],[0,0,Z],[0,Y,0],col,o);
  if(f.includes('L'))quad(k,[x0,y0,z1],[X,0,0],[0,Y,0],col,o);if(f.includes('R'))quad(k,[x1,y0,z0],[-X,0,0],[0,Y,0],col,o);
  if(f.includes('T'))quad(k,[x0,y1,z1],[X,0,0],[0,0,-Z],col,o);if(f.includes('D'))quad(k,[x0,y0,z0],[X,0,0],[0,0,Z],col,o)}
/* 圓柱（直的），n 邊 */
function pole(k,x,z,y0,y1,r,col,n=10){for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,A=[x+r*Math.sin(a),y0,z+r*Math.cos(a)],C=[x+r*Math.sin(b),y0,z+r*Math.cos(b)];quad(k,A,sub(C,A),[0,y1-y0,0],col,{st:1.5})}}
function tube(k,a,b,r,col,n=6,o={}){const d=norm(sub(b,a)),q=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),w=cross(d,q),at=(t,c)=>a.map((v,i)=>v+r*(q[i]*Math.cos(t)+w[i]*Math.sin(t)));for(let i=0;i<n;i++){const A=at(i/n*6.2832),C=at((i+1)/n*6.2832);quad(k,A,sub(C,A),sub(b,a),col,{st:3,...o})}}

function horn(y,z){const X0=FX+.06,X1=FX+.26,n=20,P=(x,r,t)=>[x,y+r*Math.sin(t),z-r*Math.cos(t)],sh=(c,k)=>'#'+c.map(v=>Math.round(Math.min(255,v*k)).toString(16).padStart(2,'0')).join('');tube('flat',[FX,y,z],[X0+.02,y,z],.034,'#4a4c4f',10);bx('flat',FX,y-.07,z-.03,FX+.02,y+.07,z+.03,'#5b5e61','FLRTD',{st:2});
  for(let i=0;i<n;i++){const a=i/n*6.2832,b=(i+1)/n*6.2832,k=.62+.38*Math.sin(a),e=(r0,x0,r1,x1,c,f)=>{const A=P(x0,r0,a),B2=P(x0,r0,b),C=P(x1,r1,a),D=P(x1,r1,b);f?(tri('flat',A,D,B2,c),tri('flat',A,C,D,c)):(tri('flat',A,B2,D,c),tri('flat',A,D,C,c))};e(.036,X0,.062,X0+.12,sh([104,106,108],k));e(.062,X0+.12,.118,X1,sh([104,106,108],k));e(.118,X1,.1,X1-.03,sh([70,71,73],1.25-k*.5),0);e(.1,X1-.03,.03,X1-.1,sh([34,35,37],1.3-k*.6),0);tri('flat',[X1-.1,y,z],P(X1-.1,.03,a),P(X1-.1,.03,b),'#0e0f10')}}

/* ── 貼圖 ── */
const cv=(w,h,f,o={})=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(o.rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t};
/* 可以無縫接的雜訊；amp 是深淺幅度 */
function noise(N,oct,amp,mid=255-amp,grain=0){const a=new Float32Array(N*N);for(const[c,w]of oct){const g=Array.from({length:c*c},rnd);const I=new Uint16Array(N),J=new Uint16Array(N),S=new Float64Array(N);for(let x=0;x<N;x++){const u=x/N*c,i=u|0,f=u-i;I[x]=i;J[x]=(i+1)%c;S[x]=f*f*(3-2*f)}for(let y=0;y<N;y++){const j=I[y]*c,k=J[y]*c,t=S[y];for(let x=0;x<N;x++){const i=I[x],e=J[x],s=S[x],p=g[j+i],q=g[k+i],m=p+(g[j+e]-p)*s;a[y*N+x]+=w*(m+(q+(g[k+e]-q)*s-m)*t)}}}
  const d=new Uint8Array(N*N*4);for(let i=0;i<N*N;i++){const v=Math.max(0,Math.min(255,mid+amp*(a[i]*2-1)+(rnd()-.5)*grain));d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255}const t=new T.DataTexture(d,N,N);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}

/* ── 隊部 ── */
function station(){
  const W='wall',RED='#a5483d',GREY='#95948f',POST='#7b5346',LOUV='#85745f',WHITE='#e9e6da';
  /* 二到四樓：百葉、窄窗條交錯 */
  const zs=[6,5.5,3,1.1,-1.4,-3.3,-5.9,-7.8,-10.4,-11],H=(YT-YB)/5,rows=[GREY,RED,GREY,RED,GREY];
  for(let i=0;i<9;i++){const a=zs[i],b=zs[i+1],lou=i%2===1;
    if(lou){ /* 百葉後面的牆退進去，有窗、有直的支架 */
      const bk=FX-.42;rows.forEach((c,r)=>quad(W,[bk,YB+H*r,a],[0,0,b-a],[0,H,0],r%2?'#6d2f29':'#5a5854',{st:1.3,g:()=>.55}));
      quad(W,[FX,YB,a],[bk-FX,0,0],[0,YT-YB,0],'#77736d',{g:()=>.5});quad(W,[bk,YB,b],[FX-bk,0,0],[0,YT-YB,0],'#77736d',{g:()=>.5});
      for(const r of[0,2,4])for(const[u,w]of[[.08,.34],[.58,.34]]){const z=a+(b-a)*u,lit=(i===7&&r===2&&u>.5)||(i===5&&r===0&&u<.5);bx('glass',bk,YB+H*r+.35,z+(b-a)*w,bk+.04,YB+H*r+1.55,z,'#1b2226','F',lit?{e:'#8fd6de',g:()=>.55}:{st:3})}
      for(const u of[.3,.5,.7]){const z=a+(b-a)*u;bx(W,FX-.2,YB,z-.045,FX-.1,YT,z+.045,'#a59c8c','FLR',{st:3})}
      const n=31;for(let s=0;s<n;s++){const y=YB+.12+s*(YT-YB-.12)/n,j=(rnd()-.5)*.012;quad(W,[FX+.02,y+j,a-.05],[0,0,b-a+.1],[-.1,.115,0],LOUV,{st:1.3,g:()=>.82+.3*rnd()*.5});quad(W,[FX-.1,y+j,b+.05],[0,0,a-b-.1],[.12,0,0],'#4a4036',{st:3,g:()=>.6})}
      if(i===7||i===3)for(const[s,u,l]of[[9,.1,.25],[22,.55,.3]]){const y=YB+s*(YT-YB)/n,z=a+(b-a)*u;bx(W,FX-.06,y,z+(b-a)*l,FX+.05,y+.34,z,'#b9b4a8','FTD',{st:3});bx('glass',FX,y+.05,z+(b-a)*l+.05,FX+.06,y+.29,z-.05,'#20282c','F',{st:3})}
    }else{rows.forEach((c,r)=>{const e=i===0||i===8;quad(c===RED?'brick':W,[FX,YB+H*r,a],[0,0,b-a],[0,H,0],c,{st:.9});if(!e&&!(r%2)){const m=(a+b)/2;bx(W,FX,YB+H*r+.12,m-.36,FX+.05,YB+H*r+H-.1,m+.36,'#b9b7b0','FLRTD',{st:3});bx('glass',FX+.02,YB+H*r+.18,m-.3,FX+.06,YB+H*r+H-.16,m+.3,'#1a2024','F',i===6&&r===0?{e:'#9fe3ea',ed:'#3b444b'}:{st:3});bx(W,FX+.05,YB+H*r+.95,m-.3,FX+.085,YB+H*r+1.0,m+.3,'#aaa69d','FTD',{st:3})}});
      if(i&&i<8){const m=(a+b)/2;for(const q of[1,-1]){bx(W,FX,YB,m+q*.5-.05,FX+.16,YT+.1,m+q*.5+.05,'#8f8d88','FLRT',{st:1.2});pole(W,FX+.24,m+q*.5,YB,YT+.05,.045,q>0?'#9c9a96':'#8a5a46',7)}}}}
  /* 生鏽的鋼柱一路頂到屋頂鋼架 */
  const P=[5.5,3,1.1,-1.4,-3.3,-5.9,-7.8,-10.4,-11.05];for(const z of P){bx(W,FX+.02,YB-.05,z-.055,FX+.16,YP+1.25,z+.055,POST,'FLRT',{st:1.3});bx(W,FX-1.3,YP,z-.05,FX-1.2,YP+1.25,z+.05,POST,'FBLR',{st:2});bx(W,FX-1.3,YP+1.15,z-.05,FX+.05,YP+1.25,z+.05,POST,'LRTD',{st:2})}
  for(const y of[YP+.6,YP+1.2])bx(W,FX+.03,y-.05,-11.1,FX+.15,y+.05,5.55,POST,'FTD',{st:1.5});bx(W,FX-1.3,YP+1.15,-11.1,FX-1.2,YP+1.25,5.55,POST,'FBTD',{st:2});
  /* 女兒牆：水漬 */
  quad('stain',[FX+.1,YT-.05,Z0],[0,0,Z1-Z0],[0,YP-YT+.05,0],'#aeada8',{uv:[0,0,1,1]});quad('stain',[FX+.1,YT-.05,Z1-.008],[-13.5,0,0],[0,YP-YT+.05,0],'#a5a49f',{uv:[0,0,.8,1]});quad(W,[FX+.1,YT-.05,Z0],[-.6,0,0],[0,YP-YT+.05,0],GREY);quad(W,[-27,YP,Z0],[13.6,0,0],[0,0,Z1-Z0],'#8b8a85',{st:3});quad(W,[-.5+FX,YT-.05,Z1],[.6,0,0],[0,0,17],'#777',{st:3});
  /* 屋頂：天線、水塔、旗 */
  for(const[x,z,h]of[[-15,-7.2,3.4],[-15.4,-8.4,2.6],[-16,-9,3],[-14.6,-9.6,2.3]]){pole(W,x,z,YP,YP+h,.018,'#555',5);for(const q of[.62,.8,.93])tube(W,[x,YP+h*q,z-.35],[x,YP+h*q,z+.35],.01,'#555',4)}
  pole(W,-16.2,-8.2,YP+.5,YP+1.9,.55,'#c9812e',18);pole(W,FX-.9,-10.6,YP,YP+4.2,.03,'#c8ccd0',6);
  /* 右側牆（-z）：角落也有一道百葉，再過去是水泥樑和窗 */
  quad(W,[FX,YB,Z1],[-13.5,0,0],[0,YT-YB,0],'#8d8a84',{st:1.3});for(const y of[7.6,10.5,13.3]){bx(W,-25.5,y,Z1-.55,-16.6,y+.5,Z1,'#a09d97','FBRTD');bx('glass',-24.6,y-1.5,Z1-.04,-17.4,y-.15,Z1,'#1d2428','R',{st:2})}
  for(let s=0;s<31;s++){const y=YB+.12+s*(YT-YB-.12)/31;quad(W,[FX-.1,y,Z1-.22],[-2.1,0,0],[0,.115,.1],LOUV,{st:2.2,g:()=>.85})}for(const x of[FX-.05,FX-2.25])bx(W,x-.05,YB,Z1-.3,x+.05,YP+.6,Z1-.18,POST,'FBR',{st:2});
  /* 左側牆 */
  quad(W,[-27,0,Z0],[13.5-.95,0,0],[0,YC,0],'#7f7d78',{st:1.2});quad(W,[-27,YC,Z0],[13.5,0,0],[0,YT-YC,0],'#7f7d78',{st:1.6}); /* 一樓只畫到柱子後面，不跟柱子疊在一起 */
  /* 白色橫條雨遮 */
  const n=4,h=(YB-YC)/n;for(let i=0;i<n;i++){const y=YC+h*i;quad('clap',[CX+.03,y,Z0+.5],[0,0,Z1-Z0-1],[-.03,h-.025,0],WHITE,{st:.55});quad('clap',[CX+.03,y,Z1-.5],[-15,0,0],[0,h-.025,.03],WHITE,{st:.8});quad('clap',[FX-1,y,Z0+.5],[CX+1.03-FX,0,0],[0,h-.025,-.03],WHITE,{st:.8});quad(W,[CX+.03,y+h-.025,Z0+.5],[0,0,Z1-Z0-1],[-.03,.025,0],'#4a4640',{st:.8})}
  quad(W,[FX-1,YC,Z0+.44],[CX-FX+1,0,0],[0,YB-YC,0],'#4a4640',{st:.8});quad(W,[CX,YC,Z1-.44],[-15,0,0],[0,YB-YC,0],'#4a4640',{st:1.2});quad(W,[FX-1,YC,Z0+.5],[0,0,-.5],[0,YB-YC,0],'#8d887c',{st:.8});quad(W,[FX-1,YC,Z0],[1,0,0],[0,0,.5],'#8d887c',{st:.5}); /* 雨遮板縫後面補一層，不會透光 */
  for(const z of[1.2,-4.4])bx(W,CX+.01,YC,z-.012,CX+.04,YB,z+.012,'#8d887c','F',{st:.5});quad(W,[FX-1,YB,Z0+.5],[CX-FX+1,0,0],[0,0,Z1-Z0-1],'#b5b2a8',{st:1.5});
  /* 雨遮底：一條一條的天花板 */
  quad('soff',[FX,YC,Z1-.5],[CX-FX,0,0],[0,0,Z0-Z1+1],'#cfccc2',{st:.5,uv:[0,0,4,46]});for(const z of[3.8,.4,-5.2,-8.9])pole('flat',CX-.55,z,YC-.02,YC,.07,'#f5f5ee',12);
  /* 一樓柱子、門面 */
  const pil=(z0,z1,end)=>{const x0=FX-.95;quad(W,[FX,1.35,z1],[0,0,z0-z1],[0,YC-1.35,0],'#dedcd3',{st:.5});for(const[o,u]of[[[x0,1.35,z1],[.95,0,0]],[[FX,1.35,z0],[-.95,0,0]]])quad(W,o,u,[0,YC-1.35,0],'#e6e6e0',end&&u[0]>0?{st:.6}:{in:.72,st:.6});
    const w=z1-z0;quad('chev',[FX+.03,0,z1+.03],[0,0,-w-.06],[0,1.35,0],'#fff',{uv:[0,0,1,1],st:.5});quad('chev',[x0,0,z1+.03],[.98,0,0],[0,1.35,0],'#fff',{uv:[0,0,.5,1],st:.5});quad('chev',[FX+.03,0,z0-.03],[-.98,0,0],[0,1.35,0],'#fff',{uv:[.5,0,1,1],st:.5});quad('flat',[x0,1.35,z1+.03],[.98,0,0],[0,0,-w-.06],'#c9a21a',{st:2})};
  pil(4.95,6,1);pil(-3.1,-2);
  bx('flat',FX,1.75,5.15,FX+.03,2.45,5.75,'#2f8f5a','FLRT');bx('flat',FX+.03,1.9,5.25,FX+.04,2.3,5.65,'#dfe9df','F');bx('flat',FX,1.5,-2.89,FX+.02,1.94,-2.21,'#5d4517','FLRTD',{st:2});bx('flat',FX,2.06,-2.71,FX+.012,2.28,-2.39,'#c8c6c0','FLRTD',{st:2});bx('flat',FX+.0,0,-3.32,FX+.14,1.15,-3.16,'#d9a514','FLRT');
  for(const[y,z]of[[2.78,5.1],[2.12,-7.52],[2.78,-2.12]])horn(y,z); /* 擴音喇叭 */
  bx('flat',FX+.0,2.9,5.55,FX+.12,3.12,5.72,'#c21d1d','FLRTD'); /* 紅色警示燈 */
  /* 右邊：整片粉紅磨石牆，照祥祥拍的隊部門口做。字、隊徽、銅牌和公佈欄的圖在 v3d.js 貼 */
  const a=-7.3;quad('stuc',[FX,0,a],[0,0,Z1-a],[0,YC,0],'#dcc0b2',{st:.3});quad('stuc',[FX-.95,0,a],[.95,0,0],[0,YC,0],'#c4a89b',{in:.6,st:.4,nt:[1.25,.8,.66]});
  /* 公佈欄：白鋁框 */
  {const y0=.91,y1=1.74,z0=-8.21,z1=-10.3,w='#eceef0',o={st:.5};bx(W,FX,y1-.055,z1,FX+.11,y1,z0,w,'FTDLR',o);bx(W,FX,y0,z1,FX+.12,y0+.06,z0,w,'FTDLR',o);for(const z of[z0-.045,z1])bx(W,FX,y0+.06,z,FX+.11,y1-.055,z+.045,w,'FLR',o);bx('flat',FX+.11,y0+.02,(z0+z1)/2-.02,FX+.13,y0+.04,(z0+z1)/2+.03,'#44484b','FLRTD',{st:2});quad('flat',[FX+.085,y0+.06,(z0+z1)/2+.006],[0,0,-.012],[0,y1-y0-.115,0],'#aeb4b6',{st:1})}
  /* 三塊銅牌的厚度 */
  for(const y of[1.57,1.145,.72])bx('flat',FX,y,-8.02,FX+.022,y+.4,-7.34,'#5d4517','FLRTD',{st:2});
  /* 牆上的電線、管子、小盒子 */
  const wire=(P,r=.009,c='#3a3330',n=9)=>{let q=null;for(let i=0;i<=n;i++){const t=i/n,e=P.length===3?P[0].map((v,k)=>v*(1-t)**2+2*P[1][k]*t*(1-t)+P[2][k]*t*t):P[0].map((v,k)=>v+(P[1][k]-v)*t),s=[FX+.016,e[0],e[1]];if(q)tube('flat',q,s,r,c,4);q=s}};
  wire([[2.46,-7.3],[2.3,-7.7],[2.31,-8.25]]);wire([[2.31,-8.25],[1.85,-9.5],[2.5,-10.98]],.011);wire([[2.31,-8.25],[2.2,-8.28],[1.95,-8.45]]);wire([[1.95,-8.45],[1.8,-8.6],[1.76,-8.95]]);wire([[2.2,-7.3],[2.52,-7.72],[2.3,-8.2]],.006);wire([[1.8,-9.9],[1.86,-10.4],[2.12,-10.98]],.008);
  for(const[z,y0,y1,c,r]of[[-10.72,2.35,YC,'#7d675e',.014],[-10.78,0,YC,'#a98f84',.02],[-10.93,0,2.3,'#9aa0a3',.035]])tube(W,[FX+.02,y0,z],[FX+.02,y1,z],r,c,6);
  for(const[y,z]of[[.63,-7.42],[.4,-7.42]]){bx('flat',FX,y-.09,z-.05,FX+.05,y+.02,z+.05,'#d8d6cf','FLRTD',{st:2});bx('flat',FX,y+.02,z-.055,FX+.06,y+.1,z+.05,'#1d1e20','FLRTD',{st:2})}bx('flat',FX,2.2,-9.38,FX+.012,2.28,-9.28,'#d6c4b8','F',{st:2});
  tube('flat',[FX,.84,-10.72],[FX+.1,.84,-10.72],.022,'#4b4642',8);tube('flat',[FX+.075,.84,-10.64],[FX+.075,.84,-10.86],.014,'#4b4642',6);tube('flat',[FX+.1,.86,-10.72],[FX+.1,.77,-10.72],.016,'#5a544e',6);
  /* 監視器 */
  tube('flat',[FX-.02,3.18,Z1],[FX+.1,3.18,Z1-.22],.018,'#8b9094',6);{const A=[FX+.02,3.33,Z1-.12],D=[FX+.3,3.24,Z1-.42];tube('flat',A,D,.062,'#c9ccce',10);tube('flat',D,D.map((v,k)=>v+(D[k]-A[k])*.02),.05,'#1a1c1e',10);tube('flat',[A[0],A[1]+.03,A[2]],D.map((v,k)=>v+(D[k]-A[k])*.1+(k===1?.035:0)),.05,'#dfe1e2',8)}
  /* 側面的粉紅牆 */
  quad('stuc',[FX,0,Z1],[-13.5,0,0],[0,YC,0],'#b59a8e',{st:.7});bx('flat',-19.0,.85,Z1-.1,-15.8,1.95,Z1,'#a9aeb0','RFBTD',{st:1});bx('flat',-18.86,.97,Z1-.11,-15.94,1.83,Z1-.1,'#20443a','R',{st:1});
  for(const[x,c]of[[-16.6,'#e6d6c8'],[-17.1,'#c9dcea'],[-17.6,'#ecd7d2']])bx('flat',x-.2,1.1,Z1-.12,x+.2,1.72,Z1-.11,c,'R',{st:1});tube(W,[FX-.12,0,Z1-.09],[FX-.12,YC,Z1-.09],.05,'#b09488',8);tube(W,[FX-.02,0,Z1-.13],[FX-.02,YC,Z1-.13],.045,'#70757a',8);
  bx('flat',FX-.16,2.25,Z1-.28,FX+.06,2.6,Z1-.06,'#8d9086','FBRTD');bx('flat',FX-.12,2.3,Z1-.29,FX+.07,2.46,Z1-.05,'#2f62b5','FR');for(let i=0;i<7;i++){const q=rnd()*.2;tube('flat',[FX-.1+q,2.25,Z1-.17],[FX-.02-q,1.55+rnd()*.4,Z1-.1-rnd()*.15],.011,'#1b1c1e',4)}
  /* ── 車庫裡面 ── */
  const I={in:1,st:1},bw=-24.5,ce=YC-.05;quad(W,[bw,0,5.05],[0,0,-12.4],[0,ce,0],'#dfe6e4',I);
  quad(W,[FX-.95,0,5.0],[bw-FX+.95,0,0],[0,ce,0],'#e3e8e6',I);quad(W,[bw,0,-7.3],[FX-.95-bw,0,0],[0,ce,0],'#e3e8e6',I);quad(W,[bw,ce,-7.4],[FX-bw,0,0],[0,0,12.4],'#eef1ef',{in:.78,st:1.4});
  for(const x of[-15.4,-18.4,-21.4])bx(W,x-.16,ce-.34,-7.3,x+.16,ce,5,'#eef2f0','FBD',{in:.9,st:2});for(const z of[-2.55])bx(W,bw,ce-.3,z-.15,FX-.9,ce,z+.15,'#eef2f0','LRD',{in:.88,st:2});
  for(const[x,z]of[[-18.4,-2.55],[-22,-2.55],[-18.4,-6.6]])bx(W,x-.3,0,z-.3,x+.3,ce,z+.3,'#e9eeec','FBLR',{in:.96,st:1});
  for(const[x,z]of[[-18.4,-2.55]]){quad('chev',[x+.31,0,z+.31],[0,0,-.62],[0,1.2,0],'#fff',{uv:[0,0,1,1],in:.9})}
  /* 右邊內牆：灰藍牆裙、窗、白板、冷氣、門 */
  {const Z=-7.3,L=(x0,y0,x1,y1,d,c,f='LFBTD',o={})=>bx('flat',x0,y0,Z,x1,y1,Z+d,c,f,{in:.8,st:1,...o});L(bw,0,FX-.95,1.06,.006,'#727a88','L',{in:.92,st:.8});
    for(const[x0,x1,y0,y1]of[[-16.62,-14.72,1.1,1.98],[-16.5,-14.7,2.6,3.45]]){L(x0,y0,x1,y1,.05,'#2b2624');const n=3,w=(x1-x0-.06)/n;for(let i=0;i<n;i++)L(x0+.05+w*i,y0+.05,x0+.01+w*(i+1),y1-.05,.056,['#161d21','#1c262b','#12181b'][i],'L',{in:.9})}L(-16.66,1.06,-14.68,1.1,.1,'#d9dcda');
    L(-18.0,1.08,-16.78,1.86,.03,'#9ea4a6');L(-17.97,1.11,-16.81,1.83,.034,'#eef0ef','L',{in:.95});for(let i=0;i<16;i++){const x=-17.9+(i%8)*.13,y=1.2+(i>>3)*.33;L(x,y,x+.09,y+.12+rnd()*.1,.043,i%5===2?'#b8554c':'#aab0b3','L')}
    for(const x of[-17.85,-19.75]){L(x,2.35,x+.82,2.92,.3,'#e4e6e2');L(x+.06,2.4,x+.56,2.87,.305,'#8f9593','L');for(let i=0;i<6;i++)L(x+.08,2.44+i*.07,x+.54,2.465+i*.07,.308,'#c9cdca','L');L(x+.05,2.3,x+.1,2.35,.28,'#55595b');L(x+.72,2.3,x+.77,2.35,.28,'#55595b')}
    L(-20.0,0,-19.05,2.05,.03,'#c9ccc9');L(-19.95,0,-19.1,2.0,.034,'#3a4046','L');tube('flat',[-14.9,.86,Z+.07],[-18.0,.86,Z+.07],.02,'#59616b',6,{in:.8});for(const x of[-15,-16.5,-17.9])tube('flat',[x,.86,Z],[x,.86,Z+.07],.014,'#59616b',5,{in:.8})}
  for(const z of[3.4,.9,-1.2,-4.2,-5.9])for(const x of[-14.6,-16.9,-19.9,-22.9])bx('tube',x-.62,ce-.07,z-.06,x+.62,ce-.02,z+.06,'#fff','DLRF',{e:'#ffffff',ed:'#b9c2c6',st:2});
  /* 後牆：裝備櫃、高窗；左牆：鐵架 */
  for(let i=0;i<9;i++){const z=4.3-i*.72;bx(W,bw,0,z-.66,bw+.55,2.05,z,i%4===2?'#9fb3b8':'#c7cfd0','FLRT',{in:.78,st:1});bx('flat',bw+.55,.1,z-.35,bw+.57,1.95,z-.32,'#556064','F',{in:.5,st:2})}
  bx('glass',bw,2.5,-6.6,bw+.03,3.5,-3.4,'#27424a','F',{in:.55,st:1});bx('glass',bw,2.5,.2,bw+.03,3.4,3.6,'#27424a','F',{in:.55,st:1});
  for(const y of[.25,.85,1.45,2.05])bx('flat',-23.7,y,4.4,-20.9,y+.04,4.93,'#7d868a','FRTD',{in:.7,st:2});for(const x of[-23.706,-22.3,-20.944])bx('flat',x,0,4.39,x+.05,2.3,4.44,'#6f787c','FBR',{in:.7,st:2});
  for(let i=0;i<20;i++){const x=-23.6+(i%5)*.54,y=.29+(i/5|0)*.6,w=.3+rnd()*.15;bx('flat',x,y,4.5,x+w,y+.2+rnd()*.25,4.85,['#1d2022','#b3342c','#2b4f7a','#c99a2a','#565d60'][rnd()*5|0],'FRT',{in:.75,st:2})}
  for(let i=0;i<7;i++){const z=-4.1-i*.3;bx('flat',bw+.56,.75,z-.24,bw+.8,1.7,z,i%3?'#2a2d33':'#5a5230','FLRT',{in:.7,st:2});tube('flat',[bw+.6,1.85,z-.12],[bw+.78,1.85,z-.12],.11,i%2?'#e9e9e4':'#c93a2c',8,{in:.95})}
  bx(W,FX-.14,YC-.16,-7.3,FX+.004,YC+.005,4.95,'#e4e4dc','FDB',{in:.62,st:1}); /* 門楣 */
  quad('mark',[-22,0,-6.72],[22+FX,0,0],[0,0,-.11],'#d99a22',{in:.75,st:1});
  quad('floor',[bw,.0,4.95],[FX-bw,0,0],[0,0,-12.25],'#b9c4c2',{in:.8,st:1});
}

/* ── 地面 ── */
function ground(){
  const A='#4a4a4b';quad('asph',[-7.6,0,46],[27.6,0,0],[0,0,-92],A,{st:1.05});
  quad('conc',[FX,0,7],[5.55,0,0],[0,0,-18.5],'#a5a49f',{st:.5});quad('conc',[FX-14,0,46],[19.55,0,0],[0,0,-39],'#8a8883',{st:1.2});quad('conc',[FX-14,0,-11.5],[19.55,0,0],[0,0,-35],'#85837e',{st:1.2});
  quad('conc',[FX-14,0,7],[14,0,0],[0,0,-1],'#8a8883',{st:.8});quad('conc',[FX-14,0,-11],[14,0,0],[0,0,-.5],'#85837e',{st:.8});
  quad('conc',[-7.95,0,46],[.35,0,0],[0,0,-92],'#77756f',{st:1.1});quad('conc',[20,0,46],[20,0,0],[0,0,-92],'#8a8883',{st:1.6});
  for(const z of[10.5,2.6,-5.4,-9.6,-20])bx('flat',-7.93,.0,z-.45,-7.62,.001,z+.45,'#3b3c3c','T',{st:2}); /* 水溝蓋 */
  const m=(x0,z0,x1,z1,c)=>quad('mark',[x0,0,z1],[x1-x0,0,0],[0,0,z0-z1],c,{st:1});
  for(let x=-6.9;x<19.4;x+=.95)m(x,-16.2,x+.45,-12.2,'#e6e4dc');m(-6.9,-18.4,6,-18,'#e6e4dc'); /* 枕木紋、停止線 */
  const Y='#d6a021',seg=(x0,z0,x1,z1,w,c=Y)=>{const d=norm([x1-x0,0,z1-z0]),q=[-d[2]*w/2,0,d[0]*w/2],u=[x1-x0,0,z1-z0];quad('mark',[x0+q[0],0,z0+q[2]],u,[-2*q[0],0,-2*q[2]],c,{st:1})};
  {const x0=-6.6,x1=7,z0=4.2,z1=18;seg(x0,z0,x1,z0,.16);seg(x1,z0,x1,z1,.16);seg(x1,z1,x0,z1,.16);seg(x0,z1,x0,z0,.16);seg(x0,z0,x1,z1,.12);seg(x0,z1,x1,z0,.12);seg((x0+x1)/2,z0,x0,(z0+z1)/2,.12);seg((x0+x1)/2,z0,x1,(z0+z1)/2,.12);seg((x0+x1)/2,z1,x0,(z0+z1)/2,.12);seg((x0+x1)/2,z1,x1,(z0+z1)/2,.12)}
  for(const q of[7.35,7.6]){seg(q,18.6,q,46,.1);seg(q,-18.6,q,-46,.1)}for(let z=20;z<46;z+=8)for(const s of[1,-1]){m(-.1,s>0?z:-z-4,.02,s>0?z+4:-z,'#dcdad2');m(13.4,s>0?z:-z-4,13.52,s>0?z+4:-z,'#dcdad2')}
  for(const s of[1,-1])m(19.3,s>0?4:-46,19.42,s>0?46:-17,'#dcdad2');
}

/* ── 四周 ── */
function around(){
  const W='wall';
  /* 左鄰：矮牆、老公寓、亮著的空白招牌 */
  bx(W,-26,0,6.1,-14.6,3.1,8.6,'#6d675e','FT',{st:1});
  const X=-14.2;quad(W,[X,0,24],[0,0,-15.4],[0,12.5,0],'#8b8377',{st:1.2});quad(W,[X,0,8.6],[-14,0,0],[0,12.5,0],'#77706a',{st:1.6});bx(W,X-14,12.5,8.5,X+.25,12.9,24.1,'#7f786d','FRTD',{st:2});
  for(let f=0;f<3;f++)for(let i=0;i<5;i++){const z=22.8-i*3,y=4.3+f*2.75,l=rnd();bx(W,X,y-.1,z-2.05,X+.12,y+1.6,z+.05,'#a59d90','FTDLR',{st:2});bx('glass',X+.1,y,z-1.95,X+.14,y+1.5,z-.05,'#20282d','F',l<.22?{e:l<.1?'#e9c48a':'#cfd9d2',ed:'#2c353a',g:()=>.5}:{st:2});bx(W,X+.14,y,z-1.02,X+.17,y+1.5,z-.96,'#b8b4aa','F',{st:3});if(l>.7)bx(W,X,y-.75,z-1.2,X+.5,y-.2,z-.4,'#b9bab5','FLRTD',{st:2})}
  bx('flat',X,3.0,9,X+.3,3.85,15.6,'#eeeade','FRTD',{e:'#dff0ee',ed:'#d8d6cc',st:2});bx('flat',X+.3,3.1,9.2,X+.31,3.2,15.4,'#2f8d8b','F',{e:'#2b8d90',ed:'#2f7f80',st:2});bx('flat',X,3.0,16.1,X+.3,3.85,23.6,'#8d2f2a','FRTD',{e:'#8f2c22',ed:'#9a3a32',st:2});bx('flat',X+.1,4.6,15.63,X+1.0,9.6,15.88,'#e8f4f2','FLRTD',{e:'#cfeeee',ed:'#dfe3de',st:2});
  bx('shop',X-.4,0,9.2,X-.35,2.9,15.4,'#fff','F',{uv:[0,0,1,1],e:'#e9ddc2',ed:'#7f8487',st:3});for(let i=0;i<3;i++)bx('clap',X-.2,0,16.3+i*2.4,X-.15,2.9,18.5+i*2.4,'#8f9496','F',{st:1});
  /* 右鄰：空地、樹叢、後面的大牆 */
  quad(W,[-24,0,-16],[0,0,-30],[0,13,0],'#857c74',{st:1.6});quad(W,[-38,0,-16],[14,0,0].map(v=>v),[0,13,0],'#857c74',{st:3});bx(W,-24.2,13,-46,-23.9,13.4,-16,'#77706a','FT',{st:3});
  for(let i=0;i<5;i++)bx('glass',-24,9.5,-19-i*5.2,-23.95,11,-17-i*5.2,'#20282d','F',i===2?{e:'#d9b67e',ed:'#2b3439',g:()=>.5}:{st:2});
  bx(W,-16.2,0,-15.2,-14.2,.45,-11.9,'#8f8b84','FLRT',{st:1});
  const bush=(x,y,z,r,n)=>{for(let i=0;i<n;i++){const t=rnd()*6.283,p=Math.acos(rnd()*1.5-.5),q=r*(.72+rnd()*.3),c=[x+q*Math.sin(p)*Math.cos(t),y+q*.85*Math.cos(p),z+q*Math.sin(p)*Math.sin(t)],s=.2+rnd()*.16,d=norm([Math.sin(p)*Math.cos(t)+rnd()*.6-.3,Math.cos(p)+rnd()*.8,Math.sin(p)*Math.sin(t)+rnd()*.6-.3]),u=norm(cross(d,[0,1,.1])),v=cross(u,d).map(w=>-w);quad('leaf',c.map((w,m)=>w-u[m]*s/2-v[m]*s/2),u.map(w=>w*s),v.map(w=>w*s),['#35592b','#44702f','#2c4b27'][i%3],{st:3,g:()=>.45+.55*(Math.cos(p)+.6)/1.6})}};
  bush(-15.2,1.6,-13.6,1.35,420);bush(-16.4,2.1,-12.9,1.2,260);
  for(const[x,z]of[[26,-20],[26,-6],[26,9],[26,23]]){pole(W,x,z,0,3.2,.13,'#6a5a49',8);bush(x,4.4,z,1.75,360)}
  for(const[x,z]of[[-13,-13.25]]){for(let i=0;i<5;i++){const r=.17*(1-i/5.4),y=i*.14;pole('flat',x,z,y+.03,y+.17,r,i%2?'#eee':'#d8411f',12)}bx('flat',x-.2,0,z-.2,x+.2,.03,z+.2,'#c93b1d','FBLRT',{st:2})} /* 交通錐 */
  /* 路燈、號誌 */
  for(const[l]of LAMPS){const[x,y,z]=l,s=x<0?-1:1;pole(W,x+s*1.3,z,0,y+.2,.085,'#7f8588',10);tube(W,[x+s*1.3,y+.1,z],[x,y+.12,z],.05,'#7f8588',6);bx(W,x-.35,y+.02,z-.13,x+.35,y+.17,z+.13,'#999','FBLRT',{st:2});bx('tube',x-.3,y,z-.11,x+.3,y+.02,z+.11,'#fff','D',{e:'#ffffff',ed:'#9aa0a3'})}
  const tx=-8.4,tz=-19.6;pole(W,tx,tz,0,6.2,.1,'#8a9094',10);tube(W,[tx,5.9,tz],[tx+5.2,6.1,tz],.06,'#8a9094',8);const sig=(x,y,z)=>{bx('flat',x-.62,y-.2,z-.12,x+.62,y+.2,z+.12,'#26332c','FBLRTD',{st:2});['#ff2418','#3b3212','#0e3326'].forEach((c,i)=>{for(const q of[1,-1]){const X0=x+(.4-i*.4)*q;for(let k=0;k<12;k++){const a=k/12*6.2832,b=(k+1)/12*6.2832,r=.14,u=[r*Math.cos(a),r*Math.sin(a),0],v=[r*Math.cos(b),r*Math.sin(b),0],o=[X0,y,z+q*.13];tri('tube',o,o.map((w,m)=>w+(q>0?u:v)[m]),o.map((w,m)=>w+(q>0?v:u)[m]),c)}}})};sig(tx+4.6,6.1,tz);sig(tx+.0,3.1,tz+.0);
  /* 對街的房子 */
  let z=46;const fx=38;while(z>-46){const w=7+rnd()*6,h=9+rnd()*14,u=rnd()<.5?0:.5;quad('city',[fx,0,z-w],[0,0,w-.3],[0,h,0],'#fff',{uv:[u,0,u+w/26,h/24],e:'#b9b3b0',ed:'#f2f0ea',st:6});z-=w}
}
function tri(k,a,b,c,col){const t=bat(k),n=t.p.length/3,l=lin(col);t.p.push(...a,...b,...c);t.u.push(0,0,1,0,0,1);for(let i=0;i<3;i++){t.n.push(...l);t.d.push(...l)}t.i.push(n,n+1,n+2)}

export function makeStation(ex){
  seed=7;for(const k in B)delete B[k];station();ground();around();
  const G=new T.Group(),both=[],NZ=noise(256,[[4,.45],[9,.3],[24,.25]],22,236,14),win=(c,w,h,d)=>{seed=31;c.fillStyle=d?'#bdb7ac':'#191617';c.fillRect(0,0,w,h);for(let q=0;q<2;q++){c.fillStyle=q?(d?'#cbbfae':'#1f1a19'):(d?'#b4b8ba':'#16171b');c.fillRect(q*w/2,0,w/2,h);for(let y=0;y<16;y++)for(let x=0;x<12;x++){const r=rnd(),X=q*w/2+x*w/24+6,Y=y*h/16+10,W=w/24-(q?14:20),H=h/16-22;c.fillStyle=d?(r<.5?'#3d4a52':'#55636b'):r<.14?['#e2b878','#f0d9a6','#bcd2d4','#d9a566'][rnd()*4|0]:r<.3?'#2c2724':'#0e0f12';c.fillRect(X,Y,W,H);if(d||r<.14){c.fillStyle=d?'#8a8479':'rgba(20,14,10,.6)';c.fillRect(X+W/2-1,Y,2,H)}}}};
  const M=(m,o={})=>new T.MeshBasicMaterial({map:m,vertexColors:true,...o}),DS={side:T.DoubleSide};
  const ASPH=noise(512,[[6,.3],[20,.2],[120,.5]],34,214,46),CON=noise(512,[[5,.5],[18,.25],[90,.25]],26,226,20);
  const mats={wall:M(NZ),inn:M(noise(128,[[3,.5],[20,.5]],7,248,6)),flat:M(null),tube:M(null),leaf:M(cv(64,64,c=>{c.fillStyle='#fff';c.beginPath();c.moveTo(32,2);c.quadraticCurveTo(62,26,32,62);c.quadraticCurveTo(2,26,32,2);c.fill()}),{alphaTest:.5,...DS}),
    brick:M(cv(256,256,(c,w)=>{c.fillStyle='#d9cfca';c.fillRect(0,0,w,w);for(let y=0;y<32;y++)for(let x=0;x<9;x++){const v=225+rnd()*30|0;c.fillStyle=`rgb(${v},${v-6},${v-8})`;c.fillRect(x*32-(y%2)*16,y*8,31,7)}},{rep:1})),
    clap:M(cv(64,256,(c,w,h)=>{c.fillStyle='#fff';c.fillRect(0,0,w,h);for(let i=0;i<46;i++){c.fillStyle=`rgba(90,80,60,${rnd()*.07})`;c.fillRect(0,rnd()*h,w,1+rnd()*3)}},{rep:1})),
    soff:M(cv(64,64,(c,w)=>{c.fillStyle='#fff';c.fillRect(0,0,w,w);c.fillStyle='#8f8f8c';c.fillRect(0,0,w,4);c.fillStyle='#dedede';c.fillRect(0,4,w,6)},{rep:1})),
    chev:M(cv(256,320,(c,w,h)=>{c.fillStyle='#e2a51c';c.fillRect(0,0,w,h);c.fillStyle='#17140f';for(let y=-3;y<9;y++){const Y=y*52;c.beginPath();c.moveTo(0,Y+128);c.lineTo(w/2,Y);c.lineTo(w,Y+128);c.lineTo(w,Y+154);c.lineTo(w/2,Y+26);c.lineTo(0,Y+154);c.fill()}for(let i=0;i<60;i++){c.fillStyle=`rgba(40,34,24,${rnd()*.16})`;c.fillRect(rnd()*w,rnd()*h,2+rnd()*26,1+rnd()*5)}})),
    stain:M(cv(1024,128,(c,w,h)=>{c.fillStyle='#eceae6';c.fillRect(0,0,w,h);for(let i=0;i<520;i++){const x=rnd()*w,l=(.2+rnd()*.8)*h*(.4+.6*Math.abs(Math.sin(x/70)+.3*Math.sin(x/23))),g=c.createLinearGradient(0,0,0,l),a=.05+rnd()*.2;g.addColorStop(0,`rgba(32,30,28,${a})`);g.addColorStop(1,'rgba(32,30,28,0)');c.fillStyle=g;c.fillRect(x,0,2+rnd()*9,l)}})),
    stuc:M(noise(256,[[3,.35],[10,.25],[70,.4]],26,228,26)),pane:M(noise(256,[[2,.7],[7,.3]],40,210,6)),glass:M(null),
    shop:M(cv(256,128,(c,w,h)=>{c.fillStyle='#f4efe2';c.fillRect(0,0,w,h);for(let i=0;i<26;i++){c.fillStyle=['#c9b9a0','#8f7f6c','#e9d9b9','#a7b6b4'][rnd()*4|0];c.fillRect(rnd()*w,30+rnd()*60,6+rnd()*20,10+rnd()*40)}c.fillStyle='#3b3a38';for(let x=0;x<=w;x+=64)c.fillRect(x-2,0,4,h);c.fillRect(0,h-10,w,10)})),
    city:M(cv(1024,1024,(c,w,h)=>win(c,w,h,0),{rep:1})),
    asph:M(ASPH),conc:M(CON),floor:M(NZ),mark:M(noise(256,[[8,.3],[40,.3],[100,.4]],60,200,40))};
  let cityD=null;const GL={asph:-14,conc:-14,floor:-14,mark:-13};
  for(const k in B){const b=B[k],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));const N=new T.Float32BufferAttribute(b.n,3),D=new T.Float32BufferAttribute(b.d,3);g.setAttribute('color',N);g.setIndex(b.i);g.computeBoundingSphere();const m=mats[k],o=new T.Mesh(g,m);if(k in GL){m.transparent=true;m.depthWrite=false;o.renderOrder=GL[k];o.layers.set(1)}both.push([g,N,D]);o.matrixAutoUpdate=false;G.add(o)}
  /* 天空和遠處的街景 */
  const sg=new T.SphereGeometry(150,32,24),sp=sg.attributes.position,sN=[],sD=[];for(let i=0;i<sp.count;i++){const t=Math.max(0,sp.getY(i)/150),a=lin('#2b292e'),b=lin('#0b0d14'),q=1-(1-t)**4,c=lin('#dfe9f2'),d=lin('#4f8fd6'),s=sst(0,.7,t);for(let j=0;j<3;j++){sN.push(a[j]+(b[j]-a[j])*q);sD.push(c[j]+(d[j]-c[j])*s)}}
  const aN=new T.Float32BufferAttribute(sN,3),aD=new T.Float32BufferAttribute(sD,3);sg.setAttribute('color',aN);both.push([sg,aN,aD]);const sky=new T.Mesh(sg,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,depthWrite:false}));sky.renderOrder=-20;sky.layers.set(1);G.add(sky);
  const far=d=>cv(4096,512,(c,w,h)=>{seed=99;c.clearRect(0,0,w,h);for(let L=0;L<3;L++){let x=-20;while(x<w){const bw=40+rnd()*110,bh=h*([.62,.46,.3][L]*(.55+rnd()*.6)),v=rnd();c.fillStyle=d?['#b9c6d2','#a3afb8','#8f9692'][L]:['#1d191c','#171418','#110f12'][L];c.fillRect(x,h-bh,bw,bh);for(let y=h-bh+8;y<h-8;y+=11)for(let q=x+5;q<x+bw-6;q+=9){const r=rnd();if(d){if(r<.6){c.fillStyle=`rgba(50,66,80,${.1+L*.12})`;c.fillRect(q,y,5,6)}}else if(r<.1+.05*v){c.fillStyle=['rgba(232,190,128,','rgba(245,222,178,','rgba(176,208,214,'][rnd()*3|0]+(.25+rnd()*.5)+')';c.fillRect(q,y,4,5)}}x+=bw+rnd()*14}}});
  const ring=new T.Mesh(new T.CylinderGeometry(95,95,34,64,1,true),new T.MeshBasicMaterial({map:far(0),transparent:true,side:T.BackSide,depthWrite:false}));ring.material.map.wrapS=T.RepeatWrapping;ring.position.y=15.5;ring.renderOrder=-19;ring.layers.set(1);G.add(ring);let ringN=ring.material.map,ringD=null;
  const gnd=new T.Mesh(new T.RingGeometry(20,140,64),new T.MeshBasicMaterial({color:'#1a1718'}));gnd.rotation.x=-Math.PI/2;gnd.position.y=-.03;gnd.renderOrder=-18;gnd.material.transparent=true;gnd.material.depthWrite=false;gnd.layers.set(1);G.add(gnd);
  /* 金色隊徽和字 */
  const signs=[];const sign=(t,w,h,x,y,z,ry,c=['#8a7350','#ffffff'])=>{const m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.y=ry;o.renderOrder=1;G.add(o);signs.push([m,c]);return o};
  ex(sign);
  const flag=cv(192,128,(c,w,h)=>{c.fillStyle='#d01f2c';c.fillRect(0,0,w,h);c.fillStyle='#12297e';c.fillRect(0,0,w/2,h/2);c.fillStyle='#fff';c.translate(48,32);for(let i=0;i<12;i++){c.beginPath();c.moveTo(-5,0);c.lineTo(0,-25);c.lineTo(5,0);c.fill();c.rotate(Math.PI/6)}c.fillStyle='#12297e';c.beginPath();c.arc(0,0,14,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(0,0,12,0,7);c.fill()});
  {const g=new T.PlaneGeometry(1.5,1,12,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)+.75;p.setXYZ(i,p.getX(i),p.getY(i)-u*.12,Math.sin(u*4)*.09)}const m=new T.MeshBasicMaterial({map:flag,side:T.DoubleSide});const o=new T.Mesh(g,m);o.position.set(FX-.9,YP+3.6,-11.38);o.rotation.y=Math.PI/2;G.add(o);signs.push([m,['#4a4244','#ffffff']])}
  /* 路燈的光暈 */
  const gl=cv(256,256,(c,w)=>{const g=c.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,246,226,1)');g.addColorStop(.07,'rgba(255,232,190,.85)');g.addColorStop(.2,'rgba(255,200,130,.25)');g.addColorStop(.5,'rgba(255,180,110,.06)');g.addColorStop(1,'rgba(255,170,100,0)');c.fillStyle=g;c.fillRect(0,0,w,w);c.globalCompositeOperation='lighter';c.translate(128,128);for(let i=0;i<8;i++){c.rotate(Math.PI/4+.02);const q=c.createLinearGradient(0,0,i%2?70:118,0);q.addColorStop(0,'rgba(255,226,180,.35)');q.addColorStop(1,'rgba(255,200,140,0)');c.fillStyle=q;c.beginPath();c.moveTo(0,-2.5);c.lineTo(118,0);c.lineTo(0,2.5);c.fill()}});
  const fl=[];for(const[l]of LAMPS){const s=new T.Sprite(new T.SpriteMaterial({map:gl,blending:T.AdditiveBlending,depthWrite:false}));s.position.set(l[0],l[1]-.05,l[2]);s.scale.setScalar(5.2);G.add(s);fl.push(s)}
  {const s=new T.Sprite(new T.SpriteMaterial({map:gl,color:'#ff3322',blending:T.AdditiveBlending,depthWrite:false}));s.position.set(-3.4,6.1,-19.45);s.scale.setScalar(2);G.add(s);fl.push(s)}
  return{g:G,mode(day){for(const[g,N,D]of both)g.setAttribute('color',day?D:N);for(const[m,c]of signs)m.color.set(c[day?1:0]);fl.forEach(s=>s.visible=!day);gnd.material.color.set(day?'#8f8e8a':'#1a1718');if(day&&!ringD){ringD=far(1);ringD.wrapS=T.RepeatWrapping;const n=mats.city.map;cityD=[n,cv(1024,1024,(c,w,h)=>win(c,w,h,1),{rep:1})]}ring.material.map=day?ringD:ringN;if(cityD)mats.city.map=cityD[day?1:0]}}
}
