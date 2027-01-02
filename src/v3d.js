/* 八德出勤模擬器：3D 消防車與救護車。全部用程式畫的通用車款，不是任何真車或廠牌的複製 */
import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {toCreasedNormals,mergeGeometries,mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* 大字（松山媽祖、臺北市政府消防局、小型水箱消防車）和圖案是照片裡的真字；照片太糊的字用霞鶩文楷（SIL OFL 授權）補。
   從祥祥的照片和影片拉正、去背的真實字跡（白底黑遮罩），顏色在這裡上 */
import {vanSurf,mono,sm,F as VF,B as VB,AR,AY} from './vansurf.js';
import INK from './ink3.json';
import PLQ from './plaque.json';
import {bake} from './bake.js';
import {makeStation,FX} from './station.js';
import {TessellateModifier} from 'three/examples/jsm/modifiers/TessellateModifier.js';
const INKT={'第三大隊八德分隊':'unit','松山媽祖':'mazu','松山媽祖貳拾壹號':'num21','松山媽祖貳拾柒號':'num','臺北市政府消防局救護車':'bureau','臺北市政府消防局':'tfd','小型水箱消防車':'pump','台北市松山慈祐宮 捐贈':'don','永保安康':'safe','八德91':'bade','119RESCUE':'rescue','八德11':'zl','3號':'no3','臺北市義勇消防總隊':'corps','消防後勤車':'log','總重7.5噸':'ton','限乘7人':'ppl'};
/* 圖片載好再畫上去；order 是反向排列時的字序 */
function inkTex(k,color,rev,after){const[w,h,b,cut]=INK[k],c=document.createElement('canvas');c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.ink=[k,color];const im=new Image();
  im.onload=()=>{const x=c.getContext('2d');if(rev&&cut){let p=0;for(let i=cut.length-2;i>=0;i--){const l=cut[i+1]-cut[i];x.drawImage(im,cut[i],0,l,h,p,0,l,h);p+=l}}else x.drawImage(im,0,0);
    if(color){const d=x.getImageData(0,0,w,h),a=d.data,q=new T.Color(color),[R,G,B]=[q.r,q.g,q.b].map(v=>Math.round((v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)*255));for(let i=0;i<a.length;i+=4){a[i+3]=a[i];a[i]=R;a[i+1]=G;a[i+2]=B}x.putImageData(d,0,0)}
    after&&after(x,w,h);t.needsUpdate=true};im.src=(color?'data:image/png;base64,':'data:image/jpeg;base64,')+b;return[t,w/h]}
const std=(color,roughness=.6,metalness=0,o={})=>new T.MeshStandardMaterial({color,roughness,metalness,...o});
const paintM=c=>new T.MeshPhysicalMaterial({color:c,roughness:.38,metalness:.05,clearcoat:1,clearcoatRoughness:.08});
const D2={side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1};
let M;
function mats(){M={glossK:new T.MeshPhysicalMaterial({color:'#0a0b0d',roughness:.12,clearcoat:1}),lampIn:std('#3c444b',.25,.7),liner:std('#17191b',.95,0,{side:T.DoubleSide}),charL:std('#4a4f55',.6,.15),refl:new T.MeshStandardMaterial({color:'#6f7a82',roughness:.22,metalness:.85,...D2}),rim:std('#c3c9cd',.35,.55),bowl:std('#0c0e10',.25,.6,D2),cover:new T.MeshPhysicalMaterial({color:'#dfeaf2',roughness:.03,metalness:0,transparent:true,opacity:.1,clearcoat:1,envMapIntensity:.9,side:T.DoubleSide,depthWrite:false}),darkD:std('#08090a',.9,0,{side:T.DoubleSide}),red:paintM('#b40a10'),fire:paintM('#cf0a12'),wine:new T.MeshPhysicalMaterial({color:'#560c1b',roughness:.34,metalness:.45,clearcoat:1,clearcoatRoughness:.06}),lensS:std('#59636a',.3,.35,D2),wineD:std('#2f0710',.5,.2,D2),lens:new T.MeshPhysicalMaterial({color:'#aeb7bd',roughness:.12,metalness:.55,clearcoat:1,...D2}),fluo:std('#d8f000',.45,0,{...D2,emissive:'#8a9a00',emissiveIntensity:.35}),stripe:std('#b5231c',.55,0,D2),crim:std('#a81219',.5,0,D2),char:std('#33373b',.72,.1),charD:std('#33373b',.72,.1),lineR:std('#21040a',.8,0,D2),lensD:std('#14171a',.15,.4,D2),glassG:std('#1b2426',.2,.3,D2),white:paintM('#e9ebec'),whiteN:paintM('#e9ebec'),whiteN2:paintM('#e4e6e8'),silver:std('#b9bec3',.38,.85),chrome:std('#e6e9ec',.14,1),black:std('#15171a',.62),trim:std('#0b0c0e',.5,.1,D2),dark:std('#08090a',.9),rubber:std('#121314',.92),
  glass:new T.MeshPhysicalMaterial({color:'#10191d',roughness:.16,metalness:0,specularIntensity:.45,envMapIntensity:.9,...D2}),frost:std('#cfd8dc',.5,0,D2),whiteF:std('#f2f3f3',.5,0,D2),yellowF:std('#f2c500',.5,0,D2),redF:std('#c20d12',.45,0,D2),orangeF:std('#ef6a10',.5,0,D2),
  line:std('#1a0304',.8,0,D2),lineW:std('#6f767b',.8,0,D2),deck:std('#7d8388',.55,.6)}}

/* ── 小工具 ── */
let G,L;
const add=(g,m,x=0,y=0,z=0,p=G)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const box=(w,h,d,m,x,y,z,r=.02,p=G)=>add(r?new RoundedBoxGeometry(w,h,d,4,Math.min(r,w/2.01,h/2.01,d/2.01)):new T.BoxGeometry(w,h,d),m,x,y,z,p);
const both=f=>{f(1);f(-1)};
const cyl=(r,h,m,x,y,z,ax='y',r2=r,n=24,p=G)=>{const o=add(new T.CylinderGeometry(r2,r,h,n),m,x,y,z,p);if(ax==='x')o.rotation.z=Math.PI/2;if(ax==='z')o.rotation.x=Math.PI/2;return o};
const rod=(a,b,r,m,p=G)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),o=add(new T.CylinderGeometry(r,r,d.length(),10),m,0,0,0,p);o.position.copy(A).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o};
/* 圓角多邊形 */
function rpoly(P,r,S=new T.Shape()){const n=P.length;P.forEach((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n],R=Array.isArray(r)?r[i]:r;
  const u=[a[0]-p[0],a[1]-p[1]],v=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u),lv=Math.hypot(...v),q=Math.min(R,lu/2,lv/2);
  const s=[p[0]+u[0]/lu*q,p[1]+u[1]/lu*q],e=[p[0]+v[0]/lv*q,p[1]+v[1]/lv*q];i?S.lineTo(...s):S.moveTo(...s);S.quadraticCurveTo(p[0],p[1],...e)});S.closePath();return S}
const rect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const rnd=(e,b)=>{e=Math.max(0,e);return e>=b?0:b-Math.sqrt(Math.max(0,b*b-(b-e)**2))},lipE=(x,y,y0,A)=>Math.min(y-y0,...A.map(([c,R,cy=y0])=>Math.hypot(x-c,y-cy)-R));
/* CF：目前這台車側面的收邊（下緣、輪拱、車尾），貼在側面的東西都照這個往內收 */
let CF=null;const CS=32;const cfIn=(x,y)=>{let v=rnd(lipE(x,y,CF.y0,CF.A),.028);if(CF.rx)v=Math.max(v,rnd(x-CF.rx(y),CF.b));return v};
/* 側面輪廓拉出車身。P 從車頭底往上繞一圈回到車尾底，底邊挖輪拱 */
function hull(P,r,arches,y0,w,bev,mat){
  const S=new T.Shape(),n=P.length;P.forEach((p,i)=>{if(!i||i===n-1){i?S.lineTo(...p):S.moveTo(...p);return}
    const a=P[i-1],b=P[i+1],u=[a[0]-p[0],a[1]-p[1]],v=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u),lv=Math.hypot(...v),q=Math.min(r[i]??.05,lu/2,lv/2);
    S.lineTo(p[0]+u[0]/lu*q,p[1]+u[1]/lu*q);S.quadraticCurveTo(p[0],p[1],p[0]+v[0]/lv*q,p[1]+v[1]/lv*q)});
  for(const[x,R,cy=y0]of[...arches].sort((a,b)=>a[0]-b[0])){const t=Math.asin((y0-cy)/R);S.lineTo(x-R*Math.cos(t),y0);S.absarc(x,cy,R,Math.PI-t,t,true)}S.closePath();
  let g=new T.ExtrudeGeometry(S,{steps:WP?40:1,depth:w-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:10,curveSegments:CS});g.translate(0,0,-(w/2-bev));
  if(bev>.05&&arches.length){const q=g.attributes.position,xs=P.map(p=>p[0]),x0=Math.min(...xs)+.14,x1=Math.max(...xs)-.14;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i);if(Math.abs(z)<=w/2-bev+1e-5||x<x0||x>x1)continue;const e=lipE(x,y,y0,arches);if(e<bev)q.setZ(i,Math.sign(z)*(w/2-rnd(e,.028)))}}
  taper(g);g=toCreasedNormals(g,.55);
  /* 兩側大平面用自己的法線，不要被圓角帶歪，不然會有斜的反光 */
  const q=g.attributes.position,N=g.attributes.normal,A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();for(let i=0;i<q.count;i+=3){A.fromBufferAttribute(q,i);B.fromBufferAttribute(q,i+1);C.fromBufferAttribute(q,i+2);B.sub(A);C.sub(A);B.cross(C).normalize();if(Math.abs(B.z)>.985)for(let k=0;k<3;k++)N.setXYZ(i+k,B.x,B.y,B.z)}
  for(const[x,R,cy=y0]of arches){const t=Math.asin((y0-cy)/R),o=add(new T.CylinderGeometry(R-.004,R-.004,w*.93,36,1,true,Math.PI/2+t,Math.PI-2*t),M.darkD,x,cy,0);o.rotation.x=Math.PI/2}
  return add(g,mat)}
/* 沿著折線畫的車門縫 */
const seam=(P,m,t=.009)=>{for(let i=0;i<P.length-1;i++){const[a,b]=[P[i],P[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],n=[-u[1]*t/2,u[0]*t/2];side(new T.Shape([[a[0]+n[0],a[1]+n[1]],[b[0]+n[0],b[1]+n[1]],[b[0]-n[0],b[1]-n[1]],[a[0]-n[0],a[1]-n[1]]].map(p=>new T.Vector2(...p))),m,.006)}};
let TP=0,TY=0,TB=99,TP2=0,WP=0;
/* 車身往上收窄的比例；TB 以上（高頂）收得更快 */
const tz=y=>y>TB?(1-(TB-TY)*TP)*(1-(y-TB)*TP2):1-(y-TY)*TP,sstep=x=>{const t=Math.min(1,Math.max(0,(x-.2)/2.1));return t*t*(3-2*t)};
const smo=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)},wf=(x,y)=>{const m=smo(.98,1.22,y);return m*sstep(x)+(1-m)*smo(2.02,2.4,x)};
const warp=g=>{if(!WP)return g;const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setX(i,x-WP*wf(x,p.getY(i))*(p.getZ(i)/.95)**2)}p.needsUpdate=true;return g};
const tapZ=g=>{const w=WP;WP=0;taper(g);WP=w;return g};
const taper=g=>{if(TP){const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)*tz(p.getY(i)));p.needsUpdate=true}return warp(g)};
/* 貼在兩側的平面；HW 是半寬 */
let HW=1;
const tessS=new TessellateModifier(.05,10);
const side=(S,m,off=.004,sides=[1,-1])=>{for(const s of sides){let g=new T.ShapeGeometry(S,16);if(CF){g=tessS.modify(g.toNonIndexed());const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,s*(HW+off-cfIn(p.getX(i),p.getY(i))));g.deleteAttribute('normal');g.deleteAttribute('uv');g=mergeVertices(g,1e-5)}else g.translate(0,0,s*(HW+off));taper(g);g.computeVertexNormals();const o=add(g,m);o.castShadow=false}};
const sRect=(x0,y0,x1,y1,m,off,r=.02,sides)=>side(rpoly(rect(x0,y0,x1,y1),r),m,off,sides);
const sLine=(x0,y0,x1,y1,m,r=.05,t=.012)=>{const S=rpoly(rect(x0,y0,x1,y1),r);S.holes.push(rpoly(rect(x0+t,y0+t,x1-t,y1-t),r,new T.Path()));side(S,m,.005)};
/* 貼在車頭／車尾斜面：a、b 是側視圖上的兩點（下、上），寬度可上下不同 */
function slab(a,b,w0,w1,m,off=.006,r=.05,z=0){
  const A=new T.Vector2(...a),B=new T.Vector2(...b),d=B.clone().sub(A),len=d.length();d.normalize();const nrm=new T.Vector2(d.y,-d.x); /* 朝 +x */
  const S=rpoly([[-w0/2,0],[w0/2,0],[w1/2,len],[-w1/2,len]],r),g=new T.ShapeGeometry(S,10),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i);p.setXYZ(i,A.x+d.x*v+nrm.x*off,A.y+d.y*v+nrm.y*off,z+u)}g.computeVertexNormals();const o=add(g,m);o.castShadow=false;return o}
function canvasTex(w,h,f,rep){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}return t}
const FONT='"PingFang TC","Heiti TC","Noto Sans TC","Noto Sans CJK TC","Microsoft JhengHei",sans-serif';
function textM(s,color,sp=0){const H=256,W=Math.round(H*(s.length*(/^[\x00-\x7f]+$/.test(s)?.62:1.04)+sp));return[new T.MeshStandardMaterial({map:canvasTex(W,H,(c)=>{c.fillStyle=color;c.font=`900 ${H*.86}px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.fillText(s,W/2,H*.53,W)}),transparent:true,roughness:.5,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),W/H]}
/* 兩側的字：另一側轉 180 度，字才不會反 */
function sText(s,color,h,x,y){const[m,k]=textM(s,color);both(q=>{const g=new T.PlaneGeometry(h*k,h);if(q<0)g.rotateY(Math.PI);g.translate(x,y,q*(HW+.004));taper(g);const o=add(g,m);o.castShadow=false})}
function fText(s,color,h,a,ang,back){const[m,k]=textM(s,color);const o=add(new T.PlaneGeometry(h*k,h),m,a[0],a[1],0);o.rotation.set(0,back?-Math.PI/2:Math.PI/2,0);o.rotateX(-ang);o.castShadow=false}

/* 看不到燈殼的燈：只有亮的時候出現光暈 */
const ghost=(key,col,size,pos,pw)=>{const o=box(.01,.01,.01,M.black,pos[0]-.2,pos[1],pos[2],0);o.visible=false;lamp(key,o,col,col,size,pos,pw)};
/* ── 輪子 ── */
function wheel(x,z,r,w,truck){
  const g=new T.Group();g.userData.wheel=1;g.position.set(x,r,z);G.add(g);const s=Math.sign(z),R=r*.6,h=w/2;
  const t=new T.LatheGeometry([[R,-h*.8],[r*.9,-h],[r*.985,-h*.8],[r,-h*.5],[r,h*.5],[r*.985,h*.8],[r*.9,h],[R,h*.8]].map(p=>new T.Vector2(...p)),48);t.rotateX(Math.PI/2);add(toCreasedNormals(t,.5),M.rubber,0,0,0,g);
  const d=truck?.35:.12;const k=new T.LatheGeometry([[0,h*(truck?.75:.55)],[R*.34,h*(truck?.75:.55)],[R*.38,h*(.5-d)],[R*.8,h*(.35-d)],[R*.86,h*.72],[R*1.02,h*.82]].map(p=>new T.Vector2(...p)),48);k.rotateX(Math.PI/2);if(s<0)k.rotateY(Math.PI);const km=(truck?M.silver:M.silver).clone();km.side=T.DoubleSide;add(toCreasedNormals(k,.4),km,0,0,0,g);
  if(truck==='spoke'){const z=s*h*.62,c=add(new T.CircleGeometry(R*.97,40),M.bowl,0,0,z-s*.006,g);if(s<0)c.rotation.y=Math.PI;
    for(let i=0;i<10;i++){const S=rpoly([[-.05,.16],[.05,.16],[.19,.93],[-.13,.95]].map(p=>[p[0]*R*.95,p[1]*R]),.012),e=new T.ExtrudeGeometry(S,{depth:.008,bevelEnabled:true,bevelThickness:.005,bevelSize:.005,bevelSegments:2});e.rotateZ(i/10*Math.PI*2);const o=add(e,M.rim,0,0,z,g);if(s<0)o.rotation.y=Math.PI}
    add(new T.TorusGeometry(R*.97,.016,8,48),M.rim,0,0,z,g);add(new T.CylinderGeometry(R*.15,R*.2,.025,24),M.rim,0,0,z+s*.01,g).rotation.x=s*Math.PI/2;return}
  if(truck==='steel'){for(let i=0;i<18;i++){const q=i/18*Math.PI*2,o=add(new T.CircleGeometry(R*.066,14),M.trim,Math.cos(q)*R*.66,Math.sin(q)*R*.66,s*h*.47,g);if(s<0)o.rotation.y=Math.PI}add(new T.CylinderGeometry(R*.3,R*.36,.03,24),M.black,0,0,s*h*.86,g).rotation.x=s*Math.PI/2;return}
  if(truck==='hub')add(new T.CylinderGeometry(R*.4,R*.46,.05,24),M.black,0,0,s*h*.72,g).rotation.x=s*Math.PI/2;
  const N=truck==='hub'?6:truck?8:5;for(let i=0;i<N;i++){const a=i/N*Math.PI*2,q=add(new T.CircleGeometry(R*(truck?.1:.17),16),M.trim,Math.cos(a)*R*.62,Math.sin(a)*R*.62,s*h*(.47-d),g);if(s<0)q.rotation.y=Math.PI;
    const b=(i+.5)/N*Math.PI*2;const n=add(new T.CylinderGeometry(R*.045,R*.045,.03,6),M.chrome,Math.cos(b)*R*.24,Math.sin(b)*R*.24,s*h*(truck?.8:.58),g);n.rotation.x=Math.PI/2}
}

/* ── 燈 ── */
/* 光暈：中心白熱，往外才是燈的顏色；GK 是放大倍數，亮的總面積壓在閃光門檻內（見 frame） */
const grad=(S,v)=>{if(v>=1)return S.at(-1).slice(1);let k=1;while(k<S.length-1&&S[k][0]<v)k++;const a=S[k-1],b=S[k],t=(v-a[0])/(b[0]-a[0]);return a.slice(1).map((q,i)=>q+(b[i+1]-q)*t)};
const dotTex=(n,f,m=n)=>{const d=new Uint8Array(n*m*4);for(let j=0;j<m;j++)for(let i=0;i<n;i++){const c=f((i+.5)/n*2-1,(j+.5)/m*2-1);for(let q=0;q<4;q++)d[(j*n+i)*4+q]=Math.round(Math.max(0,Math.min(255,c[q])))}const t=new T.DataTexture(d,n,m);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t};
const GK=.85,glowC={};
function glowOf(col,streak){const k=col+(streak?1:0);if(glowC[k])return glowC[k];const q=new T.Color(col),[r,g,b]=[q.r,q.g,q.b].map(v=>Math.round((v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)*255)),mix=(t,a)=>`rgba(${Math.round(r+(255-r)*t)},${Math.round(g+(255-g)*t)},${Math.round(b+(255-b)*t)},${a})`;
  const st=streak?[[0,.4,1],[.1,.2,.85],[.35,.05,.4],[.7,0,.1],[1,0,0]]:[[0,.6,1],[.09,.34,1],[.19,.1,1],[.34,.02,.97],[.48,0,.68],[.63,0,.3],[.81,0,.08],[1,0,0]];
  return glowC[k]=dotTex(128,(x,y)=>{const[t,a]=grad(st,Math.hypot(x,y));return[r+(255-r)*t,g+(255-g)*t,b+(255-b)*t,a*255]})}
/* key：數字＝跟燈條第幾顆同步；'A'／'B'＝燈條左半／右半；'H' 頭燈、'T' 尾燈、'L'／'R' 方向燈 */
function lamp(key,mesh,col,off,size,pos,pw=2.4){
  const m=new T.MeshStandardMaterial({color:off,roughness:.25,emissive:col,emissiveIntensity:0});mesh.material=m;mesh.castShadow=false;let s=null;
  const big=typeof key!=='string'||/^[OIPW]/.test(key),sz=size*(key==='W'?1.15:typeof key==='string'&&big?GK*1.1:big?GK:1.35);let st=null;const spr=(map)=>{const o=new T.Sprite(new T.SpriteMaterial({map,blending:T.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false}));o.visible=false;G.add(o);return o};
  if(size){s=spr(glowOf(col));s.scale.setScalar(sz);s.position.set(...pos);if(big&&size>=.3){st=spr(glowOf(col,1));st.scale.set(sz*1.35,sz*.1,1)}}
  const rd=big&&key!=='W'&&(col===RED||col==='#ff3a22');if(rd)m.toneMapped=false;L.push({key,m,rd,c0:m.color.clone(),s,st,sz,big:big&&key!=='W',pw:(col===RED?pw*.85:col===AMB?pw*.5:pw*.6)*(big?3.4:1.25),on:null,at:s&&s.position.clone(),dir:s&&(()=>{mesh.geometry.computeBoundingBox();const c=mesh.geometry.boundingBox.getCenter(new T.Vector3()).add(mesh.position),d=new T.Vector3(...pos).sub(c);return d.lengthSq()>1e-6?d.normalize():new T.Vector3(1,0,0)})(),all:typeof key!=='string'})}
const BLU='#4a55ff',WON=new T.Color('#cfc8b8'),RON=new T.Color('#5a0400'),OFF=new T.Color('#000'),RED='#ff1408',ROFF='#5d0a0d',AMB='#ff9a10',AOFF='#7a4408',WHT='#fff3dc';

/* 輪拱內側塗黑，看過去不會是紅的隧道 */
const well=(x,r,y0,hw)=>box(r*2-.01,r-.01,hw*2-.62,M.dark,x,y0+r/2,0,0);
const shutterT=()=>canvasTex(64,256,(c,w,h)=>{for(let y=0;y<h;y+=16){const g=c.createLinearGradient(0,y,0,y+16);g.addColorStop(0,'#70767b');g.addColorStop(.18,'#dfe3e6');g.addColorStop(.6,'#c3c8cc');g.addColorStop(.92,'#9aa0a5');g.addColorStop(1,'#565b60');c.fillStyle=g;c.fillRect(0,y,w,16)}},[1,1]);
const shMat=h=>{const t=shutterT();t.wrapT=T.RepeatWrapping;t.repeat.set(1,h/1.3);return new T.MeshStandardMaterial({map:t,roughness:.42,metalness:.55,...D2})};
const chevT=()=>canvasTex(128,256,(c,w,h)=>{c.fillStyle='#f3c60a';c.fillRect(0,0,w,h);c.fillStyle='#c20d12';for(let y=-w;y<h+w;y+=64){c.beginPath();c.moveTo(0,y+w);c.lineTo(w,y);c.lineTo(w,y+32);c.lineTo(0,y+w+32);c.fill()}});

/* 警示燈條的一節：P 是俯視輪廓 (x,z)，從 y 往上拉 h */
function slabY(P,y,h,m,X=0,b=.006){const S=new T.Shape(P.map(p=>new T.Vector2(p[0],-p[1]))),g=new T.ExtrudeGeometry(S,{depth:h-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2});g.rotateX(-Math.PI/2);g.translate(X,y+b,0);return add(g,m)}
/* LED 模組：一格兩排、每排四顆 */
/* 一格 n 顆圓燈珠。lit：亮的時候珠子亮、底是暗的，才看得出一顆一顆 */
const beadC={};const bead=(n,lit)=>beadC[n+(lit?'l':'')]||(beadC[n+(lit?'l':'')]=canvasTex(n*96,96,(c,w,hh)=>{c.fillStyle=lit?'#b80a04':'#7d858b';c.fillRect(0,0,w,hh);for(let x=0;x<n;x++){const X=48+x*96,g=c.createRadialGradient(X,48,4,X,48,45);if(lit){for(const[p,q]of[[0,'#fffbe8'],[.46,'#ffedc4'],[.6,'#ff9a5c'],[.74,'#ff3a1c'],[.86,'#ff1408'],[1,'#b80a04']])g.addColorStop(p,q)}else{g.addColorStop(0,'#fff');g.addColorStop(.3,'#eef3f6');g.addColorStop(.62,'#9aa2a8');g.addColorStop(.86,'#f0f4f6');g.addColorStop(1,'#7d858b')}c.fillStyle=g;c.fillRect(X-47,1,94,94)}}));
const ledT=()=>canvasTex(256,96,(c,w,hh)=>{c.fillStyle='#aab1b6';c.fillRect(0,0,w,hh);for(let x=0;x<4;x++)for(let y=0;y<2;y++){const X=32+x*64,Y=25+y*46,g=c.createRadialGradient(X,Y,2,X,Y,24);g.addColorStop(0,'#fff');g.addColorStop(.35,'#f4f8fa');g.addColorStop(.55,'#868e94');g.addColorStop(1,'#dfe5e9');c.fillStyle=g;c.fillRect(X-27,Y-20,54,40)}});
/* 花紋鋁板 */
const treadT=(a,b)=>canvasTex(128,128,c=>{c.fillStyle='#a4abb0';c.fillRect(0,0,128,128);for(let y=0;y<4;y++)for(let x=0;x<4;x++){c.save();c.translate(16+x*32,16+y*32);c.rotate((x+y)&1?Math.PI/4:-Math.PI/4);c.fillStyle='#d9dee1';c.beginPath();c.ellipse(0,0,13,3.6,0,0,7);c.fill();c.fillStyle='#7d858b';c.beginPath();c.ellipse(1,3.4,11,1.5,0,0,7);c.fill();c.restore()}},[a,b]);
const treadM=(a,b)=>new T.MeshStandardMaterial({map:treadT(a,b),roughness:.45,metalness:.5});
/* LED 點陣和燈罩直紋 */
const dotT=()=>{const t=canvasTex(64,64,c=>{c.fillStyle='#8d959b';c.fillRect(0,0,64,64);for(const[x,y]of[[16,16],[48,16],[16,48],[48,48]]){const g=c.createRadialGradient(x,y,1,x,y,15);g.addColorStop(0,'#fff');g.addColorStop(.45,'#eef3f6');g.addColorStop(.6,'#5a6167');g.addColorStop(1,'#a9b0b5');c.fillStyle=g;c.beginPath();c.arc(x,y,15,0,7);c.fill()}},[22,22]);return t};
const ribT=()=>canvasTex(64,64,c=>{for(let x=0;x<64;x+=16){const g=c.createLinearGradient(x,0,x+16,0);g.addColorStop(0,'#8f8f8f');g.addColorStop(.4,'#fff');g.addColorStop(1,'#9a9a9a');c.fillStyle=g;c.fillRect(x,0,16,64)}},[9,9]);

/* ══ 隊部門口那面牆 ══ 照祥祥拍的白天照片：鳳凰隊徽、浮雕金字、銅牌、公佈欄、門牌 */
/* 隊徽：左右兩片翅膀往上圍成一圈，頂上是青天白日，中間鳳凰，下面枝葉。畫在 330×360 的格子裡 */
function emblem(c,x,y,h,A={}){const{hi='#fff3c2',md='#e0a63c',lo='#8a5a18',ol='#5c3a0e',sun=1}=A,k=h/340;c.save();c.translate(x,y);c.scale(k,k);c.translate(-166,-200);const g=c.createLinearGradient(0,80,60,350);g.addColorStop(0,hi);g.addColorStop(.45,md);g.addColorStop(1,lo);c.lineJoin='round';
  const leaf=(a,b,d,w)=>{const L=[],R=[];for(let i=0;i<=14;i++){const t=i/14,u=1-t,px=u*u*a[0]+2*u*t*b[0]+t*t*d[0],py=u*u*a[1]+2*u*t*b[1]+t*t*d[1],tx=2*u*(b[0]-a[0])+2*t*(d[0]-b[0]),ty=2*u*(b[1]-a[1])+2*t*(d[1]-b[1]),l=Math.hypot(tx,ty)||1,q=w*Math.sin(Math.PI*Math.min(1,.12+t*.88))**.7*(1-.35*t);L.push([px-ty/l*q,py+tx/l*q]);R.unshift([px+ty/l*q,py-tx/l*q])}c.beginPath();[...L,...R].forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fillStyle=g;c.fill();c.strokeStyle=ol;c.lineWidth=2.4;c.stroke();c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...b,...d);c.strokeStyle=hi;c.globalAlpha=.55;c.lineWidth=1.6;c.stroke();c.globalAlpha=1};
  for(const m of[1,-1]){c.save();if(m<0){c.translate(332,0);c.scale(-1,1)}
    c.beginPath();c.moveTo(142,66);c.quadraticCurveTo(74,86,60,168);c.strokeStyle=ol;c.lineWidth=17;c.stroke();c.strokeStyle=g;c.lineWidth=12;c.stroke();
    for(const q of[[[138,272],[104,232],[98,160],12],[[134,280],[78,236],[74,126],14],[[126,290],[58,250],[54,162],14],[[118,300],[46,272],[46,202],13],[[112,310],[44,298],[44,240],12]])leaf(...q);
    for(const q of[[[160,344],[118,336],[72,278],13],[[162,350],[104,350],[62,306],11],[[164,356],[126,362],[88,338],10],[[150,336],[118,312],[112,284],10]])leaf(...q);c.restore()}
  leaf([168,352],[150,310],[172,262],15);leaf([176,352],[196,318],[184,262],13);leaf([170,366],[166,350],[168,320],9);
  c.beginPath();c.moveTo(170,304);c.bezierCurveTo(212,286,190,250,170,232);c.bezierCurveTo(156,218,158,200,164,184);c.strokeStyle=ol;c.lineWidth=27;c.lineCap='round';c.stroke();c.strokeStyle=g;c.lineWidth=21;c.stroke();c.beginPath();c.ellipse(170,284,25,31,.12,0,7);c.fillStyle=g;c.fill();c.strokeStyle=hi;c.globalAlpha=.6;c.lineWidth=3;c.beginPath();c.moveTo(184,296);c.bezierCurveTo(206,274,182,250,164,232);c.stroke();c.globalAlpha=1;
  for(const q of[[[168,180],[184,162],[196,166],6],[[168,176],[182,152],[190,148],5],[[164,174],[172,154],[176,140],5]])leaf(...q);c.beginPath();c.ellipse(161,178,15,12,-.2,0,7);c.fillStyle=g;c.fill();c.strokeStyle=ol;c.lineWidth=2.4;c.stroke();c.beginPath();c.moveTo(150,172);c.lineTo(128,186);c.lineTo(152,186);c.fillStyle=g;c.fill();c.stroke();c.fillStyle=ol;c.beginPath();c.arc(158,175,2.6,0,7);c.fill();
  if(sun){c.fillStyle='#b9842c';c.beginPath();c.arc(166,66,39,0,7);c.fill();c.fillStyle=A.sc||'#1d2f6e';c.beginPath();c.arc(166,66,34,0,7);c.fill();c.fillStyle=A.sw||'#fff';c.beginPath();for(let i=0;i<24;i++){const a=i*Math.PI/12,q=i%2?15:28;c.lineTo(166+q*Math.sin(a),66-q*Math.cos(a))}c.fill();c.strokeStyle=A.sc||'#1d2f6e';c.lineWidth=2.5;c.beginPath();c.arc(166,66,15.5,0,7);c.stroke()}
  c.restore()}
/* 把字的圖畫進別張貼圖；gap 是把等寬的字拉開 */
function inkOn(t,k,color,x,y,w,hh,n=0,gap=1){inkTex(k,color,false,c2=>{const c=t.image.getContext('2d'),s=c2.canvas;if(!n)c.drawImage(s,x,y,w,hh);else{const cw=s.width/n,p=w/n,dw=p/gap;for(let i=0;i<n;i++)c.drawImage(s,cw*i,0,cw,s.height,x+p*i+(p-dw)/2,y,dw,hh)}t.needsUpdate=true})}
/* 浮雕：同一個形狀疊好幾片，後面是暗的、最前面是亮的，牆上再加一片影子 */
function wallArt(sign){const R=Math.PI/2,tint=(t,col,blur)=>{const s=t.image,c=document.createElement('canvas');c.width=s.width;c.height=s.height;const x=c.getContext('2d');if(blur)x.filter=`blur(${blur}px)`;x.drawImage(s,0,0);x.filter='none';x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,c.width,c.height);return c},
    relief=(make,w,hh,y,z,dp,after)=>{const back=canvasTex(4,4,()=>{}),f=make(()=>{back.image=tint(f,'#6d4612');back.dispose();back.needsUpdate=true});for(let i=0;i<5;i++){const o=sign(back,w,hh,FX+.012+dp*i/5,y,z,R,i?['#6b5230','#c9b48c']:['#1c130c','#3a2a22']);if(!i){o.position.y-=.014;o.position.z+=.012}o.renderOrder=1+i*.01}sign(f,w,hh,FX+.012+dp,y,z,R,['#d6ad68','#ffffff']).renderOrder=1.1};
  /* 牆面的舊痕跡 */
  const wr=canvasTex(512,576,(c,w,h)=>{let q=11;const r=()=>(q=q*16807%2147483647)/2147483647,bl=(x,y,a,b,col)=>{c.save();c.translate(x,y);c.scale(1,b/a);const g=c.createRadialGradient(0,0,0,0,0,a);g.addColorStop(0,col);g.addColorStop(1,col.replace(/[\d.]+\)$/,'0)'));c.fillStyle=g;c.beginPath();c.arc(0,0,a,0,7);c.fill();c.restore()};
    for(let i=0;i<26;i++)bl(90+r()*400,235+r()*70,40+r()*60,10+r()*16,`rgba(70,50,46,${.05+r()*.07})`);for(let i=0;i<30;i++)bl(r()*w,478+r()*80,14+r()*34,10+r()*20,`rgba(238,228,222,${.06+r()*.16})`);for(let i=0;i<40;i++){const x=r()*w;c.fillStyle=`rgba(90,66,58,${r()*.07})`;c.fillRect(x,r()*120,1+r()*3,60+r()*230)}
    const g=c.createLinearGradient(0,0,0,70);g.addColorStop(0,'rgba(50,36,32,.34)');g.addColorStop(1,'rgba(50,36,32,0)');c.fillStyle=g;c.fillRect(0,0,w,70);const b=c.createLinearGradient(0,h-26,0,h);b.addColorStop(0,'rgba(60,46,42,0)');b.addColorStop(1,'rgba(60,46,42,.45)');c.fillStyle=b;c.fillRect(0,h-26,w,26);
    c.fillStyle='rgba(95,70,64,.16)';c.fillRect(338,120,3,190);c.strokeStyle='rgba(70,48,42,.5)';c.lineWidth=1.3;c.beginPath();c.moveTo(272,452);for(let i=1;i<9;i++)c.lineTo(272+(r()-.5)*12,452+i*7);c.stroke();
    /* 公佈欄、銅牌下面的影子 */
    c.filter='blur(5px)';c.fillStyle='rgba(40,26,22,.5)';c.fillRect(128,338,290,118);c.fillRect(6,302,96,176);c.filter='none'});
  sign(wr,3.7,4.15,FX+.004,2.075,-9.15,R,['#9a8878','#ffffff']).renderOrder=.5;
  relief(cb=>{const t=canvasTex(264,360,c=>emblem(c,132,180,344));queueMicrotask(cb);return t},.56*264/344,.58,3.735,-9.26,.035);
  for(const[k,y]of[['tfd',3.235],['unit',2.925]])relief(cb=>{const t=canvasTex(1200,128,()=>{});inkTex(k,'#ffffff',false,c2=>{const c=t.image.getContext('2d'),s=c2.canvas;for(let i=0;i<8;i++)c.drawImage(s,117*i,0,117,110,150*i+12,4,126,118);c.globalCompositeOperation='source-in';const g=c.createLinearGradient(0,0,0,128);g.addColorStop(0,'#fff0bd');g.addColorStop(.5,'#e2ac4c');g.addColorStop(1,'#b87f2c');c.fillStyle=g;c.fillRect(0,0,1200,128);c.globalCompositeOperation='source-over';t.needsUpdate=true;cb()});return t},2.78,2.78*128/1200,y,-9.2,.03);
  /* 銅牌：三塊在牆上，一塊在柱子 */
  const brass=(c,x,y,w,h,u)=>{const g=c.createLinearGradient(x,y,x+w*.8,y+h);g.addColorStop(0,'#c9a552');g.addColorStop(.35,'#b18a3a');g.addColorStop(.6,'#e0c57c');g.addColorStop(1,'#a37c30');c.fillStyle=g;c.fillRect(x,y,w,h);for(let i=0;i<h;i+=3){c.fillStyle=`rgba(${i%2?'255,240,200':'90,62,20'},.05)`;c.fillRect(x,y+i,w,1)}c.strokeStyle='#4b3612';c.lineWidth=6;c.strokeRect(x+15,y+15,w-30,h-30);emblem(c,x+w/2,y+66,74,{hi:'#5a4012',md:'#4b3410',lo:'#3c290c',ol:'#33220a',sc:'#33220a',sw:'#c9a552'});c.fillStyle='#4b3612';c.textAlign='center';c.font=`600 15px Georgia,"Times New Roman",serif`;u.forEach((q,i)=>c.fillText(q,x+w/2,y+h-43+i*18))},
    E1=['Taipei City Fire Department','Bade Branch'],E2=['Taipei City Volunteer Fire Brigade','Bade Station'],pl=canvasTex(436,798,c=>{[E1,E2,E2].forEach((e,i)=>brass(c,0,i*273,436,252,e))});
  sign(pl,.68,1.25,FX+.0235,1.345,-7.68,R,['#8d7445','#ffffff']);['tfd','corps','corps'].forEach((k,i)=>{inkOn(pl,k,'#4b3612',78,i*273+106,280,33);inkOn(pl,'unit','#4b3612',62,i*273+143,312,36)});
  const pp=canvasTex(436,282,c=>brass(c,0,0,436,282,E2));sign(pp,.68,.44,FX+.0215,1.72,-2.55,R,['#a89468','#ffffff']);inkOn(pp,'corps','#4b3612',70,108,296,32);inkOn(pp,'unit','#4b3612',62,148,312,36);
  const no=canvasTex(256,176,(c,w,h)=>{c.fillStyle='#f4f4f1';c.beginPath();c.roundRect(0,0,w,h,14);c.fill();c.fillStyle='#c8242c';c.fillRect(0,0,w,40);c.beginPath();c.roundRect(22,28,w-44,h-34,12);c.fill();c.fillStyle='#f6f6f3';c.beginPath();c.roundRect(34,40,w-68,h-58,8);c.fill();c.fillStyle='#c8242c';c.font='700 92px Arial,Helvetica,sans-serif';c.textAlign='center';c.fillText('162',w/2,148)});sign(no,.32,.22,FX+.0135,2.17,-2.55,R,['#9a9a98','#ffffff']);
  /* 公佈欄裡面 */
  const bd=canvasTex(1024,388,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#3a5a50');g.addColorStop(.5,'#2c4b40');g.addColorStop(1,'#223a33');c.fillStyle=g;c.fillRect(0,0,w,h);
    c.fillStyle='#c02b35';c.fillRect(0,0,132,100);c.fillStyle='#1f3a86';c.fillRect(0,0,60,50);c.fillStyle='#fff';c.beginPath();for(let i=0;i<24;i++){const a=i*Math.PI/12,q=i%2?10:19;c.lineTo(30+q*Math.sin(a),25-q*Math.cos(a))}c.fill();
    let q=5;const r=()=>(q=q*16807%2147483647)/2147483647,pg=(x,y,w,h,t)=>{c.fillStyle='rgba(0,0,0,.25)';c.fillRect(x+3,y+4,w,h);c.fillStyle=['#eef0ee','#e6eaf0','#f1eee6'][t%3];c.fillRect(x,y,w,h);if(t===4){c.fillStyle='#3e78b8';c.fillRect(x,y,w,h*.34);c.fillStyle='#8fb6dc';c.fillRect(x+w*.5,y+h*.1,w*.42,h*.5)}for(let i=0;i<h/11-2;i++){c.fillStyle=`rgba(50,60,74,${.35+r()*.35})`;c.fillRect(x+8,y+10+i*11+(t===4?h*.3:0)*(i<2?1:0),(w-16)*(.5+r()*.5),3)}if(t%2){c.fillStyle=['#7f8f9f','#b06a5a'][t>>1&1];c.fillRect(x+w*.15,y+h*.56,w*.7,h*.24)}};
    pg(140,6,124,158,0);for(let i=0;i<4;i++)pg(512+i*(i>1?80:84),4,i>1?78:82,104,[1,2,4,4][i]);for(let i=0;i<4;i++)pg(512+i*82,112,79,108,[2,3,0,5][i]);
    c.fillStyle='rgba(20,28,26,.8)';c.fillRect(498,0,4,h);const a=c.createLinearGradient(0,0,w,h);a.addColorStop(.18,'rgba(255,255,255,0)');a.addColorStop(.3,'rgba(235,248,245,.2)');a.addColorStop(.42,'rgba(235,248,245,.05)');a.addColorStop(.6,'rgba(235,248,245,.16)');a.addColorStop(.72,'rgba(255,255,255,0)');c.fillStyle=a;c.fillRect(0,0,w,h);c.fillStyle='rgba(0,0,0,.34)';c.fillRect(0,0,w,12);c.fillRect(0,0,9,h)});
  sign(bd,2.0,.715,FX+.07,1.327,-9.255,R,['#a9aaa2','#ffffff'])}

/* ══ 車牌 ══ 號碼是祥祥給的。字型照他給的七碼新式牌照實拍一筆一筆描：每個字寬 88、高 178、筆畫 23；大貨車白底綠字，其他白底黑字 */
const PGL={0:'M33 11.5H55Q76.5 11.5 76.5 33V145Q76.5 166.5 55 166.5H33Q11.5 166.5 11.5 145V33Q11.5 11.5 33 11.5Z',1:'M44 0V178',2:'M11.5 54V46C11.5 23 23 11.5 44 11.5C65 11.5 76.5 24 76.5 45C76.5 66 66 82 15 166.5M2 166.5H88',3:'M3 11.5H71L37 73C64 73 76.5 90 76.5 118C76.5 149 65 166.5 43 166.5C22 166.5 11.5 154 11.5 130',
  6:'M78 12C42 38 10.5 86 10.5 131',7:'M0 11.5H76L20 184',8:'M33 11.5H55Q74 11.5 74 30V64Q74 86 55 86H33Q14 86 14 64V30Q14 11.5 33 11.5ZM33 86H55Q76.5 86 76.5 108V145Q76.5 166.5 55 166.5H33Q11.5 166.5 11.5 145V108Q11.5 86 33 86Z',9:'M77.5 47C77.5 92 46 144 6 172',
  K:'M11.5 0V178M84 -12L16 112M36 76L82 190',E:'M88 11.5H11.5V166.5H88M11.5 89H76',P:'M11.5 178V11.5H52Q76.5 11.5 76.5 36V72Q76.5 97 52 97H11.5',C:'M76.5 60V33Q76.5 11.5 55 11.5H33Q11.5 11.5 11.5 33V145Q11.5 166.5 33 166.5H55Q76.5 166.5 76.5 145V118',T:'M0 11.5H88M44 0V178',L:'M11.5 0V166.5H88',Z:'M2 11.5H74L13 166.5H88',Q:'M33 11.5H55Q76.5 11.5 76.5 33V145Q76.5 166.5 55 166.5H33Q11.5 166.5 11.5 145V33Q11.5 11.5 33 11.5ZM50 132L88 188'},
  PGB='M3 0H78L88 11V167L78 178H0V157H6V21H3ZM31 22Q27 22 27 26V73Q27 77 31 77H62Q66 77 66 73V26Q66 22 62 22ZM31 100Q27 100 27 104V151Q27 155 31 155H62Q66 155 66 151V104Q66 100 62 100Z';
function plateC(no,col){return(c,w,hh)=>{c.fillStyle='#eceef0';c.fillRect(0,0,w,hh);
    /* 壓出來的邊框 */
    for(const[o,l,s]of[[9,7,'#c3c8cc'],[13,4,'#fbfcfd'],[17,2,'#d3d7da']]){c.strokeStyle=s;c.lineWidth=l;c.beginPath();c.roundRect(o,o,w-o*2,hh-o*2,30-o);c.stroke()}
    /* 固定孔和螺絲 */
    for(const q of[.25,.74]){c.fillStyle='#34383b';c.beginPath();c.roundRect(w*q-29,31,58,19,9.5);c.fill();c.strokeStyle='#fff';c.lineWidth=1.5;c.stroke();const g=c.createRadialGradient(w*q-4,36,2,w*q,40,14);g.addColorStop(0,'#fff');g.addColorStop(1,'#7d8487');c.fillStyle=g;c.beginPath();c.arc(w*q,40,12.5,0,7);c.fill()}
    /* 下緣三個壓印的小梅花 */
    for(const[q,a,b]of[[.245,'#c3d6ec','#a9c3e0'],[.5,'#e3e6e8','#cfd4d8'],[.745,'#c3d6ec','#a9c3e0']]){c.save();c.translate(w*q,287);c.fillStyle=a;c.strokeStyle=b;c.lineWidth=1.3;for(let i=0;i<5;i++){c.beginPath();c.arc(Math.sin(i*1.2566)*7.5,-Math.cos(i*1.2566)*7.5,5.8,0,7);c.fill();c.stroke()}c.beginPath();c.arc(0,0,3,0,7);c.stroke();c.restore()}
    const dr=(ch,x,o,k)=>{c.save();c.translate(x+o,82+o);c.beginPath();c.rect(-4,-1,100,180);c.clip();c.fillStyle=c.strokeStyle=k;c.lineWidth=23;c.lineJoin='miter';if(ch==='B')c.fill(new Path2D(PGB),'evenodd');else{c.stroke(new Path2D(PGL[ch]));if(ch==='6'||ch==='9'){const y=ch==='6'?132:46;c.beginPath();c.arc(44,y,33.5,0,7);c.stroke()}if(ch==='6'){c.beginPath();c.arc(78,12,11.5,0,7);c.fill()}}c.restore()},
      go=(o,k)=>{const[a,b]=no.split('-');[...a].forEach((ch,i)=>dr(ch,18+i*99.5,o,k));[...b].forEach((ch,i)=>dr(ch,343+i*99.8,o,k));c.fillStyle=k;c.beginPath();c.roundRect(313+o,160+o,22,22,3);c.fill()};
    go(3,'#c6cbcf');go(-2,'#fdfdfe');go(0,col)}}
function plate(no,x,y,z,dir=1,col='#121315',hold){const t=canvasTex(760,320,plateC(no,col)),m=new T.MeshStandardMaterial({map:t,roughness:.42,metalness:.1,emissive:'#fff',emissiveMap:t,emissiveIntensity:.1});
  const k=G;G=new T.Group();G.position.set(x,y,z);if(hold)box(.016,.196,.416,hold,-dir*.002,0,0,.007);box(.012,.178,.398,M.black,0,0,0,.005);box(.008,.16,.38,M.silver,dir*.0065,0,0,.003);const g=new T.ShapeGeometry(rpoly(rect(-.19,-.08,.19,.08),.014),6),u=g.attributes.uv,q=g.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,q.getX(i)/.38+.5,q.getY(i)/.16+.5);g.rotateY(dir*Math.PI/2);g.translate(dir*.0112,0,0);add(g,m).castShadow=false;const r=G;G=k;G.add(r);return r}

/* ══ 爐主匾額（後勤車、勤務車的另一個版本）══ 字和框從祥祥的正面照取下來，紅布、三顆彩球、紅色架子照車頂那張。人名不放 */
/* 匾額本體只做一份，後勤車和勤務車共用；架子照各車的車頂做。p：往前後、上下移多少，腳的左右位置和高度（後、前） */
const PLB={Wd:2.2,Hh:.629,Z:.24};
function plaque(p){const{Hh,Z}=PLB,T0=[G,L];if(!plaque.b)plaque.b=board();const out=new T.Group(),K=new T.Group(),t=new T.Group(),z0=p.z,e=.007,[yb,yf]=p.f;K.position.set(p.x,p.y,0);
  G=K;L=[];both(s=>{const z=s*z0,a=[[.02,yb-p.y-e,z],[.12,2.175,z]],b=[[.4,yf-p.y-e,z],[.34,2.175,z]];rod(...a,.013,M.fire);rod(...b,.013,M.fire);rod(a[1],b[1],.013,M.fire);rod([.05,2.02,z],[.38,2.02,z],.011,M.fire);box(.07,.012,.06,M.fire,.02,yb-p.y,z,.003);box(.07,.012,.06,M.fire,.4,yf-p.y,z,.003);
    /* 上面的支撐：從底座後緣直接頂到匾額背面 */
    rod(a[1],[.157,2.585,z],.013,M.fire);for(const q of[[.157,2.585,z],a[1]])add(new T.SphereGeometry(.0135,12,8),M.fire,...q)});
  for(const[x,y]of[[.12,2.175],[.34,2.175],[.157,2.57]])rod([x,y,-z0],[x,y,z0],.012,M.fire);
  t.position.set(.335,2.19,0);t.rotation.z=Z;K.add(t);G=t;for(const z of[-z0,z0])box(.024,Hh-.06,.07,plaque.w,-.056,Hh/2,z,.004);
  out.add(K);G=out;bake(out,L);const B=plaque.b.clone();B.position.set(.335+p.x,2.19+p.y,0);B.rotation.z=Z;out.add(B);[G,L]=T0;return out}
function board(){const{Wd,Hh}=PLB,T0=[G,L],out=new T.Group(),cv=(c=document.createElement('canvas'))=>(c.width=1600,c.height=458,c),A=cv(),B=cv(),C=cv(),tx=(c,s)=>{const t=new T.CanvasTexture(c);if(s)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t},ta=tx(A,1),tb=tx(B),tc=tx(C);
  for(const[c,f]of[[A,'#a30c17'],[B,'#008c00'],[C,'#000']]){const x=c.getContext('2d');x.fillStyle=f;x.fillRect(0,0,1600,458)}
  const im=new Image();im.onload=()=>{const w=1600,hh=458,o=cv().getContext('2d',{willReadFrequently:true});o.drawImage(im,0,0);const d=o.getImageData(0,0,w,hh).data,n=w*hh,m=new Float32Array(n);for(let i=0;i<n;i++)m[i]=d[i*4]/255;
    /* 立體字：把筆畫往內慢慢墊高 */
    let q=m.slice(),H=m.slice();for(let r=0;r<5;r++){const a=new Float32Array(n);for(let y=0;y<hh;y++){let s=0;for(let x=-2;x<w;x++){s+=q[y*w+Math.min(w-1,x+2)]||0;if(x>2)s-=q[y*w+x-3];if(x>=0)a[y*w+x]=s/5}}const b=new Float32Array(n);for(let x=0;x<w;x++){let s=0;for(let y=-2;y<hh;y++){s+=a[Math.min(hh-1,y+2)*w+x]||0;if(y>2)s-=a[(y-3)*w+x];if(y>=0)b[y*w+x]=s/5}}q=b;for(let i=0;i<n;i++)H[i]+=q[i]*m[i]}
    const P=(c,f)=>{const x=c.getContext('2d'),e=x.createImageData(w,hh);for(let i=0;i<n;i++){const v=f(i);e.data[i*4]=v[0];e.data[i*4+1]=v[1];e.data[i*4+2]=v[2];e.data[i*4+3]=255}x.putImageData(e,0,0)},mx=(a,b,t)=>a+(b-a)*t;
    P(A,i=>[mx(160,246,m[i]),mx(11,200,m[i]),mx(22,98,m[i])]);P(B,i=>[0,mx(140,84,m[i]),mx(0,225,m[i])]);P(C,i=>{const v=H[i]/6*255;return[v,v,v]});for(const t of[ta,tb,tc])t.needsUpdate=true;plaque.ok&&plaque.ok()};im.src='data:image/png;base64,'+PLQ;
  const cloth=std('#c40f1a',.82,0,{side:T.DoubleSide}),beige=std('#c8a678',.7),gold=std('#d9a93f',.32,.9),face=new T.MeshPhysicalMaterial({map:ta,roughness:1,metalness:1,roughnessMap:tb,metalnessMap:tb,bumpMap:tc,bumpScale:3,clearcoat:.12,clearcoatRoughness:.3,specularIntensity:.5,envMapIntensity:.8,emissive:'#fff',emissiveMap:ta,emissiveIntensity:.05});
  G=out;L=[];
  box(.036,Hh,Wd,gold,0,Hh/2,0,.006);{const g=new T.PlaneGeometry(Wd,Hh);g.rotateY(Math.PI/2);g.translate(.0186,Hh/2,0);add(g,face).castShadow=false}
  /* 背面是原木板，釘三支木條 */
  {const wt=(a,b)=>canvasTex(1024,320,(c,w,H)=>{for(let k=0;k<4;k++){const y=k*H/4,q=['#dcbb8c','#d4b080','#e0c195','#d8b687'][k];c.fillStyle=q;c.fillRect(0,y,w,H/4);for(let n=0;n<26;n++){const yy=y+3+n*(H/4-6)/26,f=1+n%5;c.strokeStyle=n%3?'rgba(120,74,32,.16)':'rgba(96,56,22,.3)';c.lineWidth=n%4?1:1.8;c.beginPath();for(let x=0;x<=w;x+=16)c.lineTo(x,yy+Math.sin(x/(60+f*23)+n*1.7+k)*2.6);c.stroke()}for(const[x,r]of[[130+k*210,9],[620-k*90,6]]){const g=c.createRadialGradient(x,y+H/8,1,x,y+H/8,r*2);g.addColorStop(0,'rgba(112,70,34,.6)');g.addColorStop(1,'rgba(112,70,34,0)');c.fillStyle=g;c.fillRect(x-r*2,y+H/8-r*2,r*4,r*4)}c.fillStyle='rgba(60,34,14,.75)';c.fillRect(0,y,w,2.5)}},[a,b]),wd=new T.MeshStandardMaterial({map:wt(1,1),roughness:.72}),wb=new T.MeshStandardMaterial({map:wt(.3,.12),color:'#f2e3cb',roughness:.75});plaque.w=wb;
    const g=new T.BoxGeometry(.016,Hh-.006,Wd-.006);add(g,wd,-.026,Hh/2,0);
    for(const y of[.1,Hh-.1])box(.022,.06,Wd-.16,wb,-.045,y,0,.004);box(.024,Hh-.06,.07,wb,-.056,Hh/2,0,.004)}
  /* 紅布：從上面披過來，垂在兩側 */
  for(const q of[1,-1]){const w=.15,hh=Hh+.05,g=new T.PlaneGeometry(w,hh,12,26),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),e=Math.max(0,(x+w/2)/w),lo=Math.max(0,.5-y/hh);p.setXYZ(i,x+e*(Math.sin(y*26)*.009+lo*.03),y-e*lo*.025,Math.sin(x*60+y*7)*.005+e*.014*Math.sin(y*31)+(1-e)*.004)}g.computeVertexNormals();if(q>0)g.rotateY(-Math.PI/2);else{g.rotateY(-Math.PI/2);const r=g.attributes.position,n=g.attributes.normal;for(let i=0;i<r.count;i++){r.setZ(i,-r.getZ(i));n.setZ(i,-n.getZ(i))}const ix=g.index;for(let i=0;i<ix.count;i+=3){const a=ix.getX(i);ix.setX(i,ix.getX(i+1));ix.setX(i+1,a)}}g.translate(-.018,Hh/2+.018,q*(Wd/2-.01));add(g,cloth)}
  {const g=new T.PlaneGeometry(Wd+.1,.075,90,4),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setXYZ(i,x,y+(y<0?Math.sin(x*19)*.007:0),Math.sin(x*23)*.004)}g.computeVertexNormals();g.rotateY(-Math.PI/2);g.translate(-.042,Hh-.03,0);add(g,cloth)}
  {const g=new T.CylinderGeometry(.034,.034,Wd+.13,18,60,false),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),k=1+.1*Math.sin(y*37)+.07*Math.sin(y*71+1);p.setX(i,p.getX(i)*k*1.05);p.setZ(i,p.getZ(i)*k*.8)}g.computeVertexNormals();g.rotateX(Math.PI/2);g.translate(-.002,Hh+.008,0);add(g,cloth)}
  /* 三顆彩球 */
  {const D=Array.from({length:64},(_,i)=>{const y=1-2*(i+.5)/64,r=Math.sqrt(1-y*y),a=i*2.39996;return[r*Math.cos(a),y,r*Math.sin(a)]});for(const z of[-.9,.02,.9]){const g=new T.IcosahedronGeometry(1,14),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),w=p.getZ(i);let a=-1,b=-1,k=0;D.forEach((d,n)=>{const t=x*d[0]+y*d[1]+w*d[2];if(t>a){b=a;a=t;k=n}else if(t>b)b=t});const r=.082*(.7+.3*Math.min(1,(a-b)*9)**.55+.07*Math.sin(k*5.1+z*9));p.setXYZ(i,x*r,y*r,w*r)}g.computeVertexNormals();add(g,cloth,.012,Hh+.06,z)}}
  /* 夾子 */
  for(const z of[-.5,.5]){box(.075,.05,.13,beige,.004,Hh+.014,z,.008);box(.004,.018,.018,M.fire,.043,Hh+.016,z,.002)}for(const z of[-.7,.7])box(.06,.03,.1,gold,.004,-.006,z,.006);
  bake(out,L);[G,L]=T0;return out}

/* ══ 小型水箱消防車：照祥祥給的照片做，雙排座駕駛艙＋兩片捲門。車牌、廠徽和捐贈人姓名不做 ══ */
const KAI='"Kaiti TC","BiauKai","DFKai-SB","STKaiti","KaiTi",'+FONT;
/* 一般字貼圖。sp 是字距，lean 是斜體 */
function decalM(s,color,{font=KAI,sp=.06,lean=0,wt=900,rvs}={}){
  {const k=INKT[rvs||s];if(k){const[t,r]=inkTex(k,color,!!rvs);return[picM(t),r]}}
  const H=160,c0=document.createElement('canvas').getContext('2d');c0.font=`${wt} ${H*.84}px ${font}`;const C=[...s],ws=C.map(q=>c0.measureText(q).width),W=Math.ceil(ws.reduce((a,b)=>a+b,0)+H*sp*(C.length-1)+H*(.16+Math.abs(lean)));
  return[new T.MeshStandardMaterial({map:canvasTex(W,H,c=>{c.transform(1,0,-lean,1,lean*H*.9,0);c.fillStyle=color;c.strokeStyle=color;c.lineWidth=H*.022;c.font=`${wt} ${H*.84}px ${font}`;c.textBaseline='middle';let x=H*.08;C.forEach((q,i)=>{c.fillText(q,x,H*.53);c.strokeText(q,x,H*.53);x+=ws[i]+H*sp})}),transparent:true,roughness:.45,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),W/H]}
/* 車身兩側的字。x 是靠車頭那端；rev＝右側照台灣的寫法從車頭往車尾寫（從外面看是由右到左） */
function sideText(s,color,h,xf,y,o={}){both(q=>{const R=q>0&&o.rev,t=R?[...s].reverse().join(''):s,[m,k]=decalM(t,color,R?{...o,rvs:s}:o),w=h*k,g=new T.PlaneGeometry(w,h);if(q<0)g.rotateY(Math.PI);g.translate(xf-w/2,y,q*(HW+.004));tapZ(g);add(g,m).castShadow=false})}
/* 貼在側面或正面的圖案 */
const picM=t=>new T.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.45,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
const sidePic=(t,w,h,x,y)=>both(q=>{const g=new T.PlaneGeometry(w,h);if(q<0)g.rotateY(Math.PI);g.translate(x,y,q*(HW+.004));tapZ(g);add(g,picM(t)).castShadow=false});
/* 簡化的金色飛鳥，不是官方徽章的描圖 */
const birdT=(c='#eab31c')=>inkTex('bird',c,false,(x,w,h)=>{const X=w*.515,Y=h*.13,r=h*.085;x.fillStyle='#1b3f9c';x.beginPath();x.arc(X,Y,r,0,7);x.fill();x.fillStyle='#fff';x.beginPath();for(let i=0;i<24;i++){const a=i*Math.PI/12,q=r*(i%2?.42:.82);x.lineTo(X+q*Math.sin(a),Y-q*Math.cos(a))}x.fill()})[0];
const discT=()=>inkTex('disc',null,false,(x,w,h)=>{x.globalCompositeOperation='destination-in';x.beginPath();x.arc(w/2,h/2,w*.488,0,7);x.fill()})[0];
/* 輪拱的邊條 */
const flare=(x,cy,r,t,y0,m)=>{const S=new T.Shape(),a0=Math.asin((y0-cy)/r),a1=Math.asin((y0-cy)/(r+t));S.absarc(x,cy,r+t,a1,Math.PI-a1,false);S.absarc(x,cy,r,Math.PI-a0,a0,true);S.closePath();side(S,m,.012)};
/* 正面的平板（朝 +x），中心 x,y,z */
const face=(w,h,m,x,y,z,r=.02)=>{const g=new T.ShapeGeometry(rpoly(rect(-w/2,-h/2,w/2,h/2),r),8);g.rotateY(Math.PI/2);const o=add(g,m,x,y,z);o.castShadow=false;return o};
const fPoly=(P,m,x,r=.02)=>{const g=new T.ShapeGeometry(rpoly(P,r),8);g.rotateY(Math.PI/2);const o=add(g,m,x,0,0);o.castShadow=false;return o}; /* P 的橫軸是 -z */

function fire(){
  TP=0;const F=2.3,B=-1.72,r=.4,ra=.49,cy=.4;
  box(5.9,.2,.8,M.dark,-.1,.58,0,0);
  /* ── 駕駛艙 ── */
  HW=1.0;const cb=.66;
  hull([[3.2,cb],[3.3,.8],[3.3,1.02],[3.25,1.36],[2.9,2.22],[2.66,2.34],[.98,2.34],[.94,2.2],[.94,cb]],[0,.1,.1,.1,.16,.22,.1,.05,0],[[F,ra,cy]],cb,2.0,.1,M.fire);
  box(ra*2-.04,.5,1.3,M.dark,F,.62,0,0);flare(F,cy,ra,.055,cb,M.trim);CF={y0:cb,A:[[F,ra,cy]],b:.1};
  slab([3.246,1.385],[2.915,2.2],1.84,1.68,M.glass,.01,.1);
  rod([3.28,1.39,.06],[3.16,1.52,.66],.012,M.black);rod([3.28,1.39,-.7],[3.16,1.52,-.1],.012,M.black);
  side(rpoly([[3.1,1.3],[2.78,2.14],[2.02,2.14],[2.02,1.52],[2.36,1.47]],[.06,.1,.07,.06,.1]),M.glass);side(rpoly(rect(1.14,1.52,1.84,2.14),.07),M.glass);
  {const ar=(a,b,n=18)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return[F+.562*Math.cos(t),cy+.562*Math.sin(t)]}),y0=.7,a1=Math.asin((y0-cy)/.562),e=.006,
      dr=(P,r)=>{const O=outl(P,0,.03),q=new T.Shape(O.map(p=>new T.Vector2(...p)));q.holes.push(new T.Path(inset(O,.011).map(p=>new T.Vector2(...p))));side(q,M.line,.005)};
    dr([[3.125,y0],[3.125,1.3],[2.815,2.16],[2.775,2.205],[1.97,2.205],[1.945,2.18],...ar(Math.acos((1.945-F)/.562),a1)]);
    dr([[1.02,y0],...ar(Math.PI-a1,Math.acos((1.905-F)/.562),8),[1.905,2.18],[1.88,2.205],[1.045,2.205],[1.02,2.18]])}
  /* 黃色斜紋，上緣往車尾倒 */
  const slash=(x,w,y0,y1,k,m,off=.007)=>side(rpoly([[x,y0],[x+w,y0],[x+w-(y1-y0)*k,y1],[x-(y1-y0)*k,y1]],.001),m,off);
  for(let i=0;i<6;i++)slash(1.17+i*.315,.155,1.0,1.25,.62,M.fluo);side(rpoly([[2.94,1.0],[3.1,1.0],[2.79,1.25],[2.785,1.25]],.001),M.fluo,.007);
  both(s=>{for(const x of[1.13,2.1]){box(.1,.25,.035,M.black,x,1.11,s*1.005,.03);box(.045,.17,.03,M.trim,x+.0,1.11,s*1.026,.012)}});
  sideText('臺北市政府消防局','#ffffff',.062,3.1,.958,{rev:1});sideText('總重7.5噸','#ffffff',.066,3.1,.872,{rev:1});sideText('限乘7人','#ffffff',.066,3.1,.798,{rev:1});
  /* 前輪跟保險桿中間：黑色踏板、橘色側燈、下面的支架 */
  both(s=>{box(.5,.12,.2,M.black,2.99,.6,s*.885,.02);box(.13,.036,.02,M.orangeF,3.0,.612,s*.988,.006);box(.34,.13,.16,M.dark,3.05,.49,s*.85,.02);box(.09,.1,.05,M.trim,3.13,.5,s*.945,.012);box(.045,.035,.02,M.metal||M.chrome,3.06,.5,s*.94,.005)});
  both(s=>{const t=box(.12,.055,.03,M.chrome,3.06,.7,s*1.0,.012);lamp(s>0?'R':'L',t,AMB,'#d8dcdf',.3,[3.06,.7,s*1.05]);
    /* 大後視鏡：從車頂彎下來的支架 */
    rod([2.95,2.2,s*.93],[3.12,2.16,s*1.16],.014,M.black);rod([3.12,2.16,s*1.16],[3.16,1.4,s*1.18],.014,M.black);rod([3.16,1.4,s*1.18],[3.14,1.3,s*.98],.014,M.black);
    box(.09,.42,.22,M.black,3.17,1.88,s*1.2,.04);const g=add(new T.PlaneGeometry(.18,.36),M.chrome,3.12,1.88,s*1.2);g.rotation.y=-Math.PI/2;box(.08,.17,.16,M.black,3.15,1.26,s*1.1,.035)});
  /* ── 車頭 ── */
  NS={px:[[.6,3.19],[.8,3.3],[1.02,3.3],[1.36,3.25]],hw:y=>1.0,r:.1,wp:0};
  /* 直立大燈：銀色燈殼包過轉角；上面一塊素面、中間方向燈、下面方形大燈 */
  {const O=[[.69,.72],[.69,1.05],[.79,1.2],[.9,1.245],[1.06,1.245],[1.06,.72]];part(O,M.silver,{d:.018,r:.03,b:.008});
    const q=(k,g)=>{const c=mpT(...k);return[c[0].map((v,i)=>v+c[1][i]*.017),c[1]]},A={U:(a,b)=>[a,b],mp:(a,b)=>q([a,b])};
    headlamp(A,[[.712,.742],[.712,1.045],[.752,1.1],[.9,1.1],[1.0,1.09],[1.0,.742]],[[.806,.845,.078,.084,.4],[.806,1.02,.078,.05,.35,1]],[],()=>{two([[.716,.942],[.716,.956],[.99,.956],[.99,.942]],A.mp,M.silver,{d0:.008,d:.018,b:.003,r:.003,g:.02});two([[.905,.76],[.905,.93],[.985,.93],[.985,.76]],A.mp,M.lens,{d0:.008,d:.008,b:.004,r:.012,g:.02});two([[.905,.97],[.905,1.075],[.985,1.068],[.985,.97]],A.mp,M.orangeF,{d0:.008,d:.008,b:.004,r:.012,g:.02})})}
  /* 水箱罩：黑色開口，下緣有凸出來的紅色唇邊 */
  const lip=(P,w)=>{mid(P,M.trim,{d:.005,r:.015,b:.001});const e=P.slice(1,-1);mid([[0,P.at(-1)[1]-w],...e.slice(1).reverse().map(([u,y])=>[u+.012,y-w*.7]),[e[0][0]+.03,e[0][1]],[e[0][0]-.01,e[0][1]],...e.slice(1).map(([u,y])=>[u-.008,y]),[0,P.at(-1)[1]]],M.fire,{d:.026,r:.008,b:.007})};
  lip([[0,1.075],[.5,1.075],[.42,1.022],[.34,1.008],[0,1.005]],.032);lip([[0,.948],[.47,.948],[.39,.892],[.31,.878],[0,.875]],.03);
  part([[.55,1.07],[.67,1.075],[.67,1.03],[.6,1.022]],M.trim,{d:.005,r:.01,b:.001});part([[.52,.945],[.67,.955],[.67,.905],[.58,.89]],M.trim,{d:.005,r:.01,b:.001});
  mid([[0,.825],[.67,.825],[.67,.68],[0,.68]],M.trim,{d:.005,r:.01,b:.001});for(const y of[.72,.755,.79])mid(bar(0,.64,y,.008),M.char,{d0:.005,d:.008,r:.002,b:.002});
  part(bar(.46,.6,1.15,.05),M.black,{d:.018,r:.008});part(bar(.475,.585,1.15,.034),M.refl,{d0:.018,d:.004,r:.004,b:.001});part(bar(.8,1.045,1.305,.05),M.black,{d:.014,r:.012,b:.003});part(bar(.83,1.03,1.305,.03),M.refl,{d0:.014,d:.004,r:.006,b:.001});mid([[0,1.345],[.9,1.34],[.9,1.346],[0,1.351]],M.line,{d:.002,r:.001,b:0});
  plate('KEP-0760',3.412,.5,0,1,'#0e4030');box(.3,.27,2.06,M.fire,3.25,.5,0,.07);both(s=>{face(.2,.1,M.trim,3.403,.5,s*.48,.02);face(.17,.1,M.black,3.403,.5,s*.81,.02);face(.145,.075,M.refl,3.406,.5,s*.81,.015);box(.16,.03,.02,M.chrome,3.15,.5,s*1.03,.005);{const[x,y,z]=onS(s*.935,1.305,.045);ghost('PB',BLU,.46,[x,y,z],2.4);const o=L.at(-1);o.dir.set(.72,0,s*.69);o.all=true}ghost('PD',RED,.5,onS(s*.53,1.15,.08),2.4)});
  fText2('八德11','#ffe14a',.095,[2.968,2.1],-.62);
  /* ── 車頂警示燈：薄型 LED，架在紅色鋼管上 ── */
  both(s=>{rod([2.64,2.322,s*.6],[2.5,2.442,s*.6],.016,M.fire);rod([2.24,2.322,s*.6],[2.38,2.442,s*.6],.016,M.fire);box(.3,.018,.05,M.fire,2.44,2.447,s*.6,.006);for(const x of[2.64,2.24])box(.08,.02,.08,M.fire,x,2.341,s*.6,.006)});
  {/* 直的長條燈：黑底座、透明燈罩、裡面一格一格的 LED 模組，前後都有 */
    const X=2.44,Y=2.456,W=.86,D=.135,st=(w,d,r=.1)=>{const P=[];for(const[sx,sz]of[[1,1],[-1,1],[-1,-1],[1,-1]])for(let k=0;k<=6;k++){const a=k/6*Math.PI/2,c=sx*sz>0?[Math.cos(a),Math.sin(a)]:[Math.sin(a),Math.cos(a)];P.push([sx*(d-r*(1-c[0])),sz*(w-r*(1-c[1]))])}return P.reverse()};
    slabY(st(W,D),Y,.022,M.black,X,.005);slabY(st(W-.03,D-.03,.08),Y+.02,.058,M.bowl,X,.002);slabY(st(W-.012,D-.012,.09),Y+.076,.014,M.black,X,.005);
    const t=bead(3),n=12,sg=(W-.1)*2/n;
    for(let i=0;i<n;i++){const z=W-.1-sg*(i+.5);for(const q of[1,-1]){const o=box(.016,.05,sg-.024,M.red,X+q*(D-.026),Y+.049,z,0);lamp({i,n},o,RED,'#dfe4e8',q>0?.24:0,[X+.19,Y+.05,z],1.5);o.material.map=t;o.material.emissiveMap=bead(3,1);L.at(-1).dim=.8;o.material.roughness=.25}}
    for(const[z,i]of[[W-.04,0],[-W+.04,n-1]])for(const q of[1,0,-1]){const o=q?box(.016,.05,.095,M.red,X+q*.083,Y+.049,z-Math.sign(z)*.012,0):box(.11,.05,.016,M.red,X,Y+.049,z+Math.sign(z)*.014,0);if(q)o.rotation.y=q*Math.sign(z)*-.8;lamp({i,n},o,RED,'#dfe4e8',0,0,1.5);o.material.map=t;o.material.emissiveMap=bead(3,1);L.at(-1).dim=.8}
    const cv=slabY(st(W,D),Y+.02,.06,M.cover,X,.003);cv.castShadow=false}
  CF=null;
  /* ── 駕駛艙和車身之間 ── */
  box(.14,1.5,1.7,M.dark,.9,1.3,0,0);both(s=>{box(.62,.05,.26,M.deck,1.42,.42,s*.84,.01);box(.62,.1,.03,M.silver,1.42,.42,s*.975,.01);box(.5,.32,.3,M.black,1.45,.6,s*.66,.04);cyl(.15,.16,M.black,1.66,.56,s*.86,'z')});
  /* ── 車身 ── */
  HW=1.04;const bb=.36,zT=2.03;
  {const s0=[[.86,bb],[.86,2.84],[-1.15,2.84],[-1.32,2.66],[-3.3,2.66],[-3.3,bb]];hull(s0,[0,.03,.06,.06,.04,0],[[B,ra,cy]],bb,2.08,.025,M.fire)}
  box(ra*2-.04,.5,1.36,M.dark,B,.62,0,0);flare(B,cy,ra,.02,bb,M.line);
  {const S=new T.Shape([[.86,.36],[1.2,.36],[1.08,.86],[.86,.95]].map(p=>new T.Vector2(...p)));for(const z of[.72,-1.04]){const g=new T.ExtrudeGeometry(S,{depth:.32,bevelEnabled:false});g.translate(0,0,z);add(g,M.fire)}}
  const shut=(x0,x1)=>{const y0=.95;for(const s of[1,-1]){const q=new T.PlaneGeometry(x1-x0,zT-y0);if(s<0)q.rotateY(Math.PI);q.translate((x0+x1)/2,(zT+y0)/2,s*(HW+.006));const m=shMat(zT-y0);m.map.repeat.y=1.7;m.color.set('#c3c8cc');add(q,m).castShadow=false;
      for(const x of[x0,x1])box(.03,zT-y0+.03,.03,M.silver,x,(zT+y0)/2,s*(HW+.008),.004);box(x1-x0,.035,.04,M.silver,(x0+x1)/2,y0,s*(HW+.016),.008);for(const x of[.12,.5,.88])box(.035,.07,.03,M.black,x0+(x1-x0)*x,y0+.02,s*(HW+.045),.008)}};
  shut(-1.06,.74);shut(-3.16,-1.14);
  /* 捲門上的紅黃斜紋，車尾那段往上折 */
  for(const[a,b]of[[-1.03,.71],[-2.28,-1.17]]){side(rpoly(rect(a,1.06,b,1.31),.001),M.stripe,.009);const k=.62,d=.155,lo=a;for(let x=.74;x>a-.02;x-=.31){const P=[[x-d,1.06],[x,1.06],[x-d,1.31],[x-2*d,1.31]];if(P[3][0]<a||P[1][0]>b)continue;side(rpoly(P,.001),M.fluo,.011)}}
  {const P=(a,b)=>[[-2.28-a,1.06],[-2.28-b,1.06],[-2.28-b-.62,zT-.01],[-2.28-a-.62,zT-.01]];side(rpoly(P(-.13,.02),.001),M.fluo,.0115);side(rpoly(P(.02,.12),.001),M.stripe,.0115);side(rpoly(P(.12,.25),.001),M.fluo,.0115)}
  both(s=>{for(const x of[.79,-1.1])box(.02,.6,.02,M.silver,x,.66,s*(HW+.004),.003);/* 側裙兩顆直立紅色爆閃燈：後輪前面、車廂最前緣；旁邊各一片橘色反光片 */
    for(const[x,y,ry]of[[-1.165,.69,.795],[.865,.74,.63]]){box(.062,.16,.018,M.black,x,y,s*(HW+.004),.008);const o=box(.044,.135,.022,M.lens,x,y,s*(HW+.014),.01);lamp('PR',o,'#ff4020','#aab0b4',.4,[x,y,s*(HW+.1)],2.4);box(.04,.06,.014,M.orangeF,x,ry,s*(HW+.005),.005)}
    box(4.16,.012,.02,M.line,-1.22,2.37,s*HW,.003);
    /* 側面照明燈 */
    for(const x of[-.35,-2.35]){box(.2,.1,.05,M.chrome,x,2.5,s*(HW+.05),.015);const l=box(.18,.08,.02,M.chrome,x,2.48,s*(HW+.085),.008);l.rotation.x=s*.35;lamp('W',l,'#f4f8ff','#d3d9de',1.0,[x,2.46,s*(HW+.17)],5.2);L.at(-1).m.roughness=.1;rod([x,2.5,s*HW],[x,2.5,s*(HW+.04)],.02,M.black)}
  });
  sideText('臺北市政府消防局','#ffffff',.205,.74,2.2,{rev:1,sp:.02});sideText('小型水箱消防車','#ffffff',.19,-1.68,2.2,{rev:1,sp:.02});
  sidePic(birdT('#f08a1e'),.29,.24,.42,2.58);
  both(q=>{const put=(t,h,c,y,o)=>{const[m,k]=decalM(t,'#ffffff',o),g=new T.PlaneGeometry(h*k,h);if(q<0)g.rotateY(Math.PI);g.translate(c,y,q*(HW+.004));add(g,m).castShadow=false;return h*k};
    put('119RESCUE',.27,-.32,.54,{})});
  /* ── 車頂：花紋鋁板、紅色側板、扶手、水砲、梯子、吸水管 ── */
  box(1.86,.02,1.92,treadM(9,9),.86-.06-.95,2.845,0,0);box(1.92,.02,1.92,treadM(9,9),-2.3,2.665,0,0);
  both(s=>{box(1.98,.17,.045,M.fire,-2.31,2.74,s*1.015,.015);const H=[[-3.2,2.8],[-3.2,2.98],[-3.12,3.04],[-2.86,3.04],[-2.78,2.98],[-2.78,2.8]];if(s>0)for(let i=0;i<5;i++)rod([...H[i],s*1.0],[...H[i+1],s*1.0],.018,M.chrome);rod([-2.6,2.92,s*.99],[-1.42,2.92,s*.99],.014,M.chrome);for(const x of[-2.6,-2.0,-1.42])rod([x,2.8,s*.99],[x,2.92,s*.99],.011,M.chrome)});
  /* 水砲：底座分兩臂繞成一圈，再合到砲管 */
  {const x=-1.95,z=.12;cyl(.1,.05,M.fire,x,2.7,z);cyl(.055,.2,M.fire,x,2.8,z);cyl(.085,.03,M.chrome,x,2.88,z);const a=add(new T.TorusGeometry(.15,.042,14,40,Math.PI*1.62),M.fire,x,3.06,z);a.rotation.order='YXZ';a.rotation.set(0,Math.PI/2,Math.PI*.69);both(s=>cyl(.062,.05,M.fire,x,3.08,z+s*.15));cyl(.06,.1,M.fire,x,3.2,z,'x');rod([x,3.2,z],[x+.62,3.27,z],.036,M.fire);rod([x+.58,3.265,z],[x+.82,3.292,z],.05,M.black);rod([x-.05,3.2,z],[x-.3,3.3,z],.01,M.black);add(new T.SphereGeometry(.022,12,8),M.black,x-.3,3.3,z)}
  for(const[dy,w,x0,x1]of[[0,.2,-3.15,1.2],[.06,.16,-2.95,1.0]]){for(const k of[-1,1])box(x1-x0,.055,.028,M.silver,(x0+x1)/2,2.95+dy,-.68+k*w,.005);for(let x=x0+.15;x<x1;x+=.3)rod([x,2.95+dy,-.68-w],[x,2.95+dy,-.68+w],.014,M.silver)}
  for(const x of[-2.7,-1.5,-.4,.55]){const y=x<-1.2?2.68:2.855;box(.05,2.93-y,.05,M.silver,x,(2.93+y)/2,-.68,.005);box(.05,.03,.5,M.silver,x,2.915,-.68,.005)}
  for(const z of[.5,.69]){rod([-.95,2.94,z],[.6,2.94,z],.075,M.black);both(s=>cyl(.085,.07,M.chrome,-.175+s*.79,2.94,z,'x'))}for(const x of[-.7,.35])box(.05,.05,.44,M.silver,x,2.875,.595,.005);
  box(.7,.24,.5,treadM(4,2),-2.85,2.79,.55,.01);box(.5,.018,.5,M.fire,-.6,2.862,.0,.006);box(.12,.02,.03,M.black,-.4,2.88,0,.006);
  /* ── 車尾（照八德12 的車尾照）：中間銀色捲門，兩側螢光黃斜紋，左邊白板和色卡，右邊梯子 ── 車牌和廠商字樣不做 */
  {const X=-3.3,pl=(w,hh,m,y,z,d=.02,r=.006)=>box(d,hh,w,m,X-d/2,y,z,r),bk=(w,hh,m,y,z,o=.006)=>{const p=new T.PlaneGeometry(w,hh);p.rotateY(-Math.PI/2);p.translate(X-o,y,z);const q=add(p,m);q.castShadow=false;return q},tM=(t,o)=>new T.MeshStandardMaterial({map:t,roughness:.5,...D2,...o});
    const t=q=>canvasTex(170,600,(c,w,H)=>{c.fillStyle='#f4fb12';c.fillRect(0,0,w,H);c.fillStyle='#a80f18';for(let y=-w*1.2;y<H+w;y+=122){c.beginPath();const a=q>0?0:w,b=w-a;c.moveTo(a,y);c.lineTo(b,y+w);c.lineTo(b,y+w+61);c.lineTo(a,y+61);c.fill()}});
    both(s=>{const T0=t(s);bk(.53,2.0,tM(T0,{roughness:.45,emissive:'#fff',emissiveMap:T0,emissiveIntensity:.08}),1.62,s*.765);
      /* 兩側各一顆 LED 警示燈 */
      {const y=s>0?1.75:1.83,z=s>0?.45+.37:-.86;box(.03,.07,.16,M.black,X-.016,y,z,.012);const o=box(.03,.045,.12,M.lens,X-.026,y,z,.008);lamp('P2',o,RED,'#8f979c',.42,[X-.12,y,z],2.2)}
      box(.02,1.7,.03,M.silver,X-.002,1.6,s*1.03,.004);box(.014,1.62,.022,M.silver,X-.012,1.42,s*.525,.003)});
    /* 捲門：銀色橫條，兩邊軌道，下面一支把手和兩個黑色扣 */
    {const m=shMat(1.62);m.map.repeat.y=2.9;m.color.set('#ffffff');m.metalness=.25;m.roughness=.5;bk(.94,1.62,m,1.42,0,.012);both(s=>box(.03,1.66,.03,M.silver,X-.014,1.42,s*.478,.005));box(.05,.045,.95,M.silver,X-.03,.635,0,.012);both(s=>{box(.06,.075,.05,M.black,X-.045,.67,s*.34,.01);box(.03,.05,.03,M.black,X-.03,2.21,s*.46,.005)})}
    /* 上面紅色門楣：圓徽、松山媽祖、車號、倒車鏡頭 */
    pl(.98,.4,M.fire,2.44,0,.03,.012);{const at=(m,w,hh,y,z)=>{const g=new T.PlaneGeometry(w,hh);g.rotateY(-Math.PI/2);g.translate(X-.0335,y,z);add(g,m).castShadow=false};at(picM(discT()),.105,.105,2.53,-.36);const[m,k]=decalM('松山媽祖','#ffffff',{sp:.1});at(m,.062*k,.062,2.53,-.295+.031*k);const[m2,k2]=decalM('八德11','#ffffff');at(m2,.09*k2,.09,2.53,.28)}
    box(.07,.07,.07,M.silver,X-.06,2.49,.055,.015);cyl(.018,.02,M.black,X-.1,2.485,.055,'x');
    /* 左邊：白板、色卡、搖桿 */
    {const wb=canvasTex(300,560,(c,w,H)=>{c.fillStyle='#f4f5f3';c.fillRect(0,0,w,H);c.strokeStyle='#3a3f44';c.lineWidth=3;for(let k=0;k<3;k++){const y=14+k*184;c.fillStyle='#e9a9ab';c.fillRect(70,y+8,w-110,7);c.fillRect(90,y+22,w-150,6);c.fillStyle='#55595e';c.fillRect(20,y+8,26,12);c.strokeRect(14,y+38,w-28,126);c.beginPath();c.moveTo(14,y+84);c.lineTo(w-14,y+84);for(let i=1;i<6;i++){c.moveTo(14+i*45,y+38);c.lineTo(14+i*45,y+164)}c.stroke()}});
      pl(.29,.72,M.fire,2.27,-.86,.022,.006);bk(.26,.69,tM(wb),2.27,-.86,.0235);
      const cc=canvasTex(240,320,(c,w,H)=>{c.fillStyle='#eef0f0';c.fillRect(0,0,w,H);const R=['#c8323c','#d9575c','#e59a45','#ecd65a','#b9cf5b','#7fbf62','#5fb58e','#6fb3d6','#4f93c9'];c.fillStyle='#7c1e26';c.fillRect(12,12,w-24,24);R.forEach((q,i)=>{const y=42+i*29.5;c.fillStyle=q;c.fillRect(12,y,w-24,27);c.fillStyle='rgba(255,255,255,.55)';c.fillRect(w*.58,y+3,w*.34,21);c.fillStyle='rgba(40,20,20,.7)';c.fillRect(28,y+11,60+i%3*12,5);c.fillRect(w*.63,y+11,50,5)})});bk(.215,.41,tM(cc),2.08,-.61,.008)}
    rod([X-.05,2.72,-.735],[X-.05,1.1,-.79],.012,M.silver);rod([X-.05,1.16,-.96],[X-.05,1.16,-.64],.011,M.silver);cyl(.026,.07,M.black,X-.05,1.07,-.79);box(.03,.05,.13,M.silver,X-.028,1.46,-.78,.005);box(.09,.14,.12,M.silver,X-.03,2.78,-.735,.01);
    /* 右邊：鋁梯、兩片灰板、工作燈 */
    for(const z of[.63,.95])box(.05,2.5,.03,M.silver,X-.13,1.94,z,.006);for(let i=0;i<6;i++)rod([X-.13,.78+i*.42,.63],[X-.13,.78+i*.42,.95],.016,M.silver);for(const y of[1.41,2.25])box(.014,.24,.29,M.silver,X-.1,y,.79,.004);for(const y of[.95,2.52])both(s=>box(.12,.03,.03,M.silver,X-.06,y,.79+s*.16,.004));
    {const g=new T.CylinderGeometry(.055,.045,.2,24);add(g,M.silver,X-.08,2.36,.545);cyl(.047,.02,M.black,X-.08,2.25,.545)}
    /* 車頂後緣：兩支橫欄杆、水砲後面的弧形護欄 */
    for(const y of[2.79,2.93])rod([X+.06,y,-.38],[X+.06,y,.42],.015,M.chrome);for(const z of[-.38,.42])rod([X+.06,2.66,z],[X+.06,2.94,z],.016,M.chrome);
    {const P=[[2.68,-.56],[3.12,-.56],[3.36,-.3],[3.36,.52],[3.12,.78],[2.9,.8]];for(let i=1;i<P.length;i++)rod([-2.3,...P[i-1]],[-2.3,...P[i]],.017,M.chrome);for(const q of P.slice(1,-1))add(new T.SphereGeometry(.017,12,8),M.chrome,-2.3,...q)}
    plate('KEP-0760',X-.03,.86,-.77,-1,'#0e4030');
    /* 後保桿：一整支平的，上緣一條亮邊 */
    const y0=.34,h0=.25,prof=[[X+.02,-1.05],[X+.02,1.05],[X-.34,1.05],[X-.36,1.02],[X-.36,-1.02],[X-.34,-1.05]];slabY(prof,y0,h0,M.fire,0,.01);const tr=treadM(1,1);tr.map.repeat.set(5,5);slabY(prof.map(([x,z])=>[x>X?x:x+.014,z*.985]),y0+h0-.002,.012,tr,0,.002);
    both(s=>{const Xb=X-.362,y=.465;box(.02,.125,.36,M.black,Xb+.004,y,s*.8,.01);const ro=box(.02,.1,.12,M.red,Xb-.008,y,s*.8,.008);lamp('T',ro,'#ff2010','#8c0d10',.24,[Xb-.1,y,s*.8],1.1);const am=box(.02,.1,.095,M.red,Xb-.008,y,s*.915,.008);lamp(s>0?'R':'L',am,AMB,'#a85a10',.34,[Xb-.1,y,s*.915]);box(.02,.1,.095,M.lens,Xb-.008,y,s*.685,.008);box(.012,.085,.14,M.silver,Xb+.002,y+.005,s*.53,.005)});box(.012,.07,.16,M.redF,X-.362,.45,-.33,.005);cyl(.035,.02,M.chrome,X-.362,.47,0,'x');cyl(.022,.024,M.black,X-.362,.47,0,'x')}
  both(s=>{wheel(F,s*.85,r,.23,'hub');wheel(B,s*.88,r,.21,true);wheel(B,s*.64,r,.21,true)});cyl(.05,1.6,M.dark,F,r,0,'z');cyl(.07,1.6,M.dark,B,r,0,'z');
  CF=null;return{cx:0,cy:1.38,R:3.6,H:3.1,pool:[-.35,-2.35]}
}
/* 擋風玻璃或引擎蓋上的字：ang 是從垂直往後倒多少 */
function fText2(s,color,h,a,z,ang=.39,o){const[m,k]=decalM(s,color,o),q=add(new T.PlaneGeometry(h*k,h),m,a[0]+.02,a[1],-z);q.rotation.order='YXZ';q.rotation.set(-ang,Math.PI/2,0);q.castShadow=false;return q}

/* ── 車頭曲面：所有車頭零件都沿著同一張曲面做出厚度，不會歪也不會浮 ──
   u 是從正中央沿著車身往側面量的距離，y 是高度 */
let NS=null;
const lerpT=(t,y)=>{if(y<=t[0][0])return t[0][1];for(let i=1;i<t.length;i++)if(y<=t[i][0]){const[a,b]=[t[i-1],t[i]];return a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0])}return t.at(-1)[1]};
function plan(y){const hw=NS.hw(y),zc=hw-NS.r,x0=lerpT(NS.px,y),k=NS.wp/(.95*.95),x1=x0-k*zc*zc,sl=2*k*zc,C=[x1-sl*NS.r,hw],E=[C[0]-NS.r*.9,hw],l=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),A=[x1,zc];return{x0,k,zc,A,C,E,L:(l(A,C)+l(C,E)+2*l(A,E))/4,hw}}
function Sxz(u,y){const p=plan(y),s=Math.sign(u)||1;u=Math.abs(u);if(u<=p.zc)return[p.x0-p.k*u*u,s*u];if(u<=p.zc+p.L){const t=(u-p.zc)/p.L,q=i=>(1-t)**2*p.A[i]+2*t*(1-t)*p.C[i]+t*t*p.E[i];return[q(0),s*q(1)]}return[p.E[0]-(u-p.zc-p.L),s*p.hw]}
function Sn(u,y){const e=.004,a=Sxz(u-e,y),b=Sxz(u+e,y),c=Sxz(u,y-e),d=Sxz(u,y+e);const U=new T.Vector3(b[0]-a[0],0,b[1]-a[1]),V=new T.Vector3(d[0]-c[0],2*e,d[1]-c[1]);return V.cross(U).normalize()}
/* 側面某個 x 對應的 u */
const uX=(x,y)=>{const p=plan(y);return p.zc+p.L+p.E[0]-x},X=(x,y)=>[uX(x,y),y];
function shell(m,y0,y1,xb){const nx=90,ny=48,v=[],ix=[];for(let j=0;j<=ny;j++){const y=y0+(y1-y0)*j/ny,U=uX(xb,y);for(let i=-nx;i<=nx;i++){const a=Math.abs(i)/nx,u=Math.sign(i)*U*a,[x,z]=Sxz(u,y),hy=1.085+Math.max(0,2.43-x)*.26,t=Math.min(1,(y-hy+.12)/.12),hw=NS.hw(y),k=Math.max(0,(Math.abs(z)-hw+.12)/.12);v.push(x,y,t>0?z-Math.sign(z)*.12*(1-Math.sqrt(1-t*t))*k:z)}}
  const w=2*nx+1;for(let j=0;j<ny;j++)for(let i=0;i<2*nx;i++){const a=j*w+i;ix.push(a,a+w,a+1,a+1,a+w,a+w+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();const o=add(g,m);m.side=T.DoubleSide;return o}
/* 貼著曲面長出來的零件：P 是 (u,y) 多邊形，d0 起始高度，d 厚度 */
const tess=new TessellateModifier(.034,12);
function part0old(P,m,{d0=.002,d=.01,r=.012,b=.004,one,holes}={}){const out=[];for(const s of one?[one]:[1,-1]){
  const S=rpoly(s>0?P:P.map(([u,y])=>[-u,y]).reverse(),r);if(holes)for(const H of holes)S.holes.push(rpoly(s>0?H:H.map(([u,y])=>[-u,y]).reverse(),r,new T.Path()));
  let g=new T.ExtrudeGeometry(S,{depth:Math.max(.001,d-b),bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2,curveSegments:6});g=tess.modify(g.index?g.toNonIndexed():g);
  const p=g.attributes.position,M0=new Map(),top=[],zt=Math.max(.001,d-b)+b-1e-4;for(let i=0;i<p.count;i++){const u=p.getX(i),y=p.getY(i),w=p.getZ(i)+d0+b,k=u.toFixed(4)+','+y.toFixed(4);let c=M0.get(k);if(!c){c=[Sxz(u,y),Sn(u,y)];M0.set(k,c)}top.push(p.getZ(i)>zt?c[1]:null);p.setXYZ(i,c[0][0]+c[1].x*w,y+c[1].y*w,c[0][1]+c[1].z*w)}
  /* (u,y) 是左手系，翻面 */
  for(let i=0;i<p.count;i+=3){const q=[p.getX(i),p.getY(i),p.getZ(i)];p.setXYZ(i,p.getX(i+1),p.getY(i+1),p.getZ(i+1));p.setXYZ(i+1,...q);const t=top[i];top[i]=top[i+1];top[i+1]=t}
  g.deleteAttribute('uv');g.deleteAttribute('normal');g=toCreasedNormals(g,.6);{const N=g.attributes.normal;for(let i=0;i<top.length;i+=3)if(top[i]&&top[i+1]&&top[i+2])for(let k=0;k<3;k++)N.setXYZ(i+k,top[i+k].x,top[i+k].y,top[i+k].z)}const o=add(g,m);o.castShadow=false;out.push(o)}return out}
const mpT=(u,y)=>{const[x,z]=Sxz(u,y),n=Sn(u,y);return[[x,y,z],[n.x,n.y,n.z]]};
function part(P,m,o={}){const q={g:.03,d0:.002,d:.01,b:.004,r:.012,...o};return o.one?[one(P,mpT,m,q)]:two(P,mpT,m,q)}
const mirC=P=>[...P,...P.slice().reverse().filter(p=>p[0]!==0).map(([u,y])=>[-u,y])]; /* 跨過中央的零件 */
const mid=(P,m,o={})=>part(mirC(P),m,{...o,one:1});
const circ=(u,y,r,n=20,k=1)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return[u+r*Math.cos(a),y+k*r*Math.sin(a)]});
const bar=(u0,u1,y,t)=>[[u0,y-t/2],[u1,y-t/2],[u1,y+t/2],[u0,y+t/2]];
/* 曲面上一點往外 w 的座標，給光暈用 */
const onS=(u,y,w=.06)=>{const[x,z]=Sxz(u,y),n=Sn(u,y);return[x+n.x*w,y+n.y*w,z+n.z*w]};
/* 反光碗：真的凹進去的一格，e 越小越方 */
function dish(u,y,ru,ry,d0,dp,e=.45){const out=[];for(const s of[1,-1]){const nr=6,na=28,V=[],P=(t,a)=>{const c=Math.cos(a),q=Math.sin(a),uu=s*(u+ru*t*Math.sign(c)*Math.abs(c)**e),yy=y+ry*t*Math.sign(q)*Math.abs(q)**e,[x,z]=Sxz(uu,yy),n=Sn(uu,yy),w=d0+dp*t*t;return[x+n.x*w,yy+n.y*w,z+n.z*w]};
    for(let j=0;j<nr;j++)for(let i=0;i<na;i++){const a=i/na*Math.PI*2,b=(i+1)/na*Math.PI*2,A=P(j/nr,a),B=P((j+1)/nr,a),C=P((j+1)/nr,b),D=P(j/nr,b);V.push(...A,...B,...C,...A,...C,...D)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.computeVertexNormals();const o=add(g,M.refl);o.castShadow=false;out.push(o)}return out}
function cell(u,y,ru,ry,d0,key,col,off,sz,pw,e=.45){dish(u,y,ru,ry,d0,.022,e).forEach((o,i)=>{lamp(typeof key==='string'?key:key[i],o,col,off);Object.assign(o.material,{metalness:.9,roughness:.2,flatShading:true,side:T.DoubleSide});L.at(-1).pw=pw*.07});
  part(circ(u,y,Math.min(ru,ry)*.26,14),M.chrome,{d0:d0+.004,d:.014,r:.001,b:.004}).forEach((o,i)=>lamp(typeof key==='string'?key:key[i],o,col,'#eef3f6',sz,onS(i?-u:u,y,d0+.05),pw))}
/* ══ 廂型車：車身是同一張連續曲面（vansurf.js），尺寸從祥祥的照片反推；所有零件和貼紙都貼著這張曲面 ══ */
let SF=null;const SFS={};
const clipH=(P,k,v,g)=>{const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],A=g?a[k]>=v:a[k]<=v,C=g?b[k]>=v:b[k]<=v;if(A)o.push(a);if(A!==C){const t=(v-a[k])/(b[k]-a[k]),q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];q[k]=v;o.push(q)}}return o};
const area2=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s};
/* 外框：圓角、切細、固定逆時針 */
function outl(P,r,st=.02){let Q=r?rpoly(P,r).extractPoints(7).shape.map(p=>[p.x,p.y]):P.slice();if(area2(Q)<0)Q.reverse();const o=[];for(let i=0;i<Q.length;i++){const a=Q[i],b=Q[(i+1)%Q.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-5)continue;const n=Math.ceil(l/st);for(let k=0;k<n;k++)o.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}return o}
const inset=(O,b)=>O.map((p,i)=>{const n=O.length,a=O[(i+n-1)%n],c=O[(i+1)%n],e=(q,w)=>{const x=w[0]-q[0],y=w[1]-q[1],l=Math.hypot(x,y)||1;return[-y/l,x/l]},u=e(a,p),v=e(p,c),k=1/Math.max(.45,1+u[0]*v[0]+u[1]*v[1]);return[p[0]+(u[0]+v[0])*k*b,p[1]+(u[1]+v[1])*k*b]});
/* 曲面上的一片：mp 把平面座標換成 [位置, 法線]；d0 離車身多高、d 厚度、b 邊緣圓角；h 可另外給每一點的高度 */
function patch(P,mp,m,{d0=.0012,d=0,r=.012,b=.003,g=.035,h=null,gx,gy,keep=null}={}){
  const O=outl(P,r,Math.min(.02,g)),pos=[],nor=[],idx=[],K=new Map(),hh=h||(()=>0),B=d>0?Math.min(b,d*.9):0,I=B?inset(O,B):O;
  const vt=(a,c)=>{const k=Math.round(a*2e4)*1e6+Math.round(c*2e4);let i=K.get(k);if(i===undefined){const[p,n]=mp(a,c),w=d0+d+hh(a,c);i=pos.length/3;pos.push(p[0]+n[0]*w,p[1]+n[1]*w,p[2]+n[2]*w);nor.push(...n);K.set(k,i)}return i};
  const lim=k=>{let a=1e9,b=-1e9;for(const p of I){a=Math.min(a,p[k]);b=Math.max(b,p[k])}return[a,b]},ln=(k,G)=>{const[a,b]=lim(k);if(G)return[a,...G.filter(v=>v>a+1e-4&&v<b-1e-4),b];const n=Math.max(1,Math.ceil((b-a)/g));return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)},GX=ln(0,gx),GY=ln(1,gy);
  for(let i=0;i<GX.length-1;i++){const S=clipH(clipH(I,0,GX[i],1),0,GX[i+1],0);if(S.length<3)continue;for(let j=0;j<GY.length-1;j++){let C=clipH(clipH(S,1,GY[j],1),1,GY[j+1],0);C=C.filter((p,q)=>{const a=C[(q+1)%C.length];return Math.abs(p[0]-a[0])+Math.abs(p[1]-a[1])>1e-6});if(C.length<3||Math.abs(area2(C))<1e-9)continue;
      const V=C.map(p=>vt(...p)),T3=C.length===4?[[0,1,2],[0,2,3]]:C.length===3?[[0,1,2]]:T.ShapeUtils.triangulateShape(C.map(p=>new T.Vector2(...p)),[]);for(const[a,b,c]of T3){if(keep&&!(keep(V[a],pos,nor)&&keep(V[b],pos,nor)&&keep(V[c],pos,nor)))continue;idx.push(V[a],V[b],V[c])}}}
  const flip=()=>{let s=0;for(let i=0;i<idx.length;i+=3*Math.max(1,idx.length/90|0)){const[a,b,c]=[idx[i],idx[i+1],idx[i+2]].map(v=>v*3),u=[0,1,2].map(k=>pos[b+k]-pos[a+k]),v=[0,1,2].map(k=>pos[c+k]-pos[a+k]);s+=(u[1]*v[2]-u[2]*v[1])*nor[a]+(u[2]*v[0]-u[0]*v[2])*nor[a+1]+(u[0]*v[1]-u[1]*v[0])*nor[a+2]}return s<0},fl=flip();
  if(d>0){/* 側邊＋圓角 */const M2=B?inset(O,B*.3):O,n=O.length,R=[],ring=(Q,w,t)=>{const s=pos.length/3;Q.forEach((q,i)=>{const[p,N]=mp(...q),e=mp(...I[i])[0],o=mp(...O[i])[0];let u=o.map((v,k)=>v-e[k]);if(!B){const a=inset(O,.004),e2=mp(...a[i])[0];u=o.map((v,k)=>v-e2[k])}const l=Math.hypot(...u)||1;u=u.map(v=>v/l);const z=w+hh(...q);pos.push(...p.map((v,k)=>v+N[k]*z));const c=Math.cos(t),s2=Math.sin(t);nor.push(...N.map((v,k)=>v*s2+u[k]*c))});R.push(s)};
    ring(O,d0-.001,0);ring(O,d0+d-B,0);if(B){ring(M2,d0+d-B*.3,Math.PI/4);ring(I,d0+d,Math.PI/2)}
    for(let q=0;q<R.length-1;q++)for(let i=0;i<n;i++){const j=(i+1)%n,a=R[q]+i,b=R[q]+j,c=R[q+1]+i,e=R[q+1]+j;idx.push(a,b,e,a,e,c)}}
  if(fl)for(let i=0;i<idx.length;i+=3){const t=idx[i];idx[i]=idx[i+1];idx[i+1]=t}
  const G0=new T.BufferGeometry();G0.setAttribute('position',new T.Float32BufferAttribute(pos,3));G0.setAttribute('normal',new T.Float32BufferAttribute(nor,3));G0.setIndex(idx);return G0}
const mirG=g=>{const q=g.clone(),p=q.attributes.position,n=q.attributes.normal,i=q.index;for(let k=0;k<p.count;k++){p.setZ(k,-p.getZ(k));n.setZ(k,-n.getZ(k))}for(let k=0;k<i.count;k+=3){const t=i.getX(k);i.setX(k,i.getX(k+1));i.setX(k+1,t)}return q};
/* 左右各一片 */
const two=(P,mp,m,o)=>{const g=patch(P,mp,m,o);return[g,mirG(g)].map(q=>{const e=add(q,m);e.castShadow=!!(o&&o.d>.01);return e})};
const one=(P,mp,m,o)=>{const e=add(patch(P,mp,m,o),m);e.castShadow=!!(o&&o.d>.01);return e};
const wN=p=>[p,SF.N(...p)];
const mS=(x,y)=>wN([x,y,SF.zs(x,y)]);                         /* 側面 (x,y) */
const mW=(z,y)=>wN([SF.xf(y,z),y,z]);                         /* 擋風玻璃、高頂前緣 (z,y) */
const mR=(z,y)=>wN([SF.xb(y,z),y,z]);                         /* 車尾 (z,y) */
const mT=(z,t)=>wN([2.5-t,SF.yt(2.5-t,z),z]);                 /* 引擎蓋 (z, 從車頭往後 t) */
/* 繞過轉角的面：u 是沿著車身量的弧長，從正中央算 */
function arcM(xc,dir,L){const rows=new Map(),n=76,at=(f,y)=>{const c=Math.cos(f)*dir,s=Math.sin(f),t=SF.hit([xc,y,0],[c,0,s],.2,L);return[xc+c*t,y,s*t]},row=q=>{let r=rows.get(q);if(!r){const y=q*.02,u=[0];let a=at(0,y);for(let i=1;i<=n;i++){const b=at(i*.026,y);u.push(u[i-1]+Math.hypot(a[0]-b[0],a[2]-b[2]));a=b}rows.set(q,r=u)}return r},
    inv=(r,u)=>{let a=0,b=n;while(b-a>1){const c=(a+b)>>1;r[c]<=u?a=c:b=c}return(a+(u-r[a])/(r[b]-r[a]))*.026};
  const mp=(u,y)=>{const s=u<0?-1:1,q=y/.02,i=Math.floor(q),t=q-i,A=Math.abs(u),f=inv(row(i),A)*(1-t)+inv(row(i+1),A)*t,p=at(f,y);p[2]*=s;return wN(p)};
  /* 空間中的點換成 (u,y) */
  const U=(x,y,z)=>{const f=Math.atan2(Math.abs(z),(x-xc)*dir),q=y/.02,i=Math.floor(q),t=q-i,g=r=>{const k=Math.min(n-1,Math.max(0,Math.floor(f/.026)));return r[k]+(r[k+1]-r[k])*(f/.026-k)};return[(g(row(i))*(1-t)+g(row(i+1))*t)*(z<0?-1:1),y]};
  return{mp,U,X:(x,y)=>U(x,y,SF.zs(x,y)),Z:(z,y)=>U(SF.xf(y,z),y,z),Zb:(z,y)=>U(SF.xb(y,z),y,z)}}
/* 細線（門縫、腰線）：沿折線畫一條窄帶 */
const ribb=(P,w)=>{const L=[],R=[];P.forEach((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/l*w/2,(b[0]-a[0])/l*w/2];L.push([p[0]+n[0],p[1]+n[1]]);R.push([p[0]-n[0],p[1]-n[1]])});return[...L,...R.reverse()]};
const gap=(P,mp,m,w=.006,off=.0009)=>two(ribb(P,w),mp,m,{r:0,d0:off,g:.05});
const arcP=(c,a0,a1,n,R=AR0)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[c+R*Math.cos(a),AY0+R*Math.sin(a)]});
/* 貼紙：照曲面彎，字不會浮也不會歪。du 是字往右走時平面座標的方向 */
function stick(mat,w,h,ca,cb,mp,du=1,off=.0026){const nx=Math.max(2,Math.ceil(w/.03)),ny=Math.max(2,Math.ceil(h/.03)),g=new T.PlaneGeometry(1,1,nx,ny),p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){const[q,N]=mp(ca+du*p.getX(i)*w,cb+p.getY(i)*h);p.setXYZ(i,q[0]+N[0]*off,q[1]+N[1]*off,q[2]+N[2]*off);n.setXYZ(i,...N)}
  const A=new T.Vector3().fromBufferAttribute(p,g.index.getX(0)),B0=new T.Vector3().fromBufferAttribute(p,g.index.getX(1)).sub(A),C=new T.Vector3().fromBufferAttribute(p,g.index.getX(2)).sub(A);if(B0.cross(C).dot(new T.Vector3().fromBufferAttribute(n,g.index.getX(0)))<0)for(let i=0;i<g.index.count;i+=3){const t=g.index.getX(i);g.index.setX(i,g.index.getX(i+1));g.index.setX(i+1,t)}
  const o=add(g,mat);o.castShadow=false;return o}
const mSL=(x,y)=>{const[p,n]=mS(x,y);return[[p[0],p[1],-p[2]],[n[0],n[1],-n[2]]]};
/* 兩側的字：xf 是靠車頭那端 */
const sTxt=(t,c,h,xf,y,o)=>{const[m,k]=decalM(t,c,o);both(s=>stick(m,h*k,h,xf-h*k/2,y,s>0?mS:mSL,s));return h*k};
const sPic=(tx,w,h,x,y)=>{const m=picM(tx);both(s=>stick(m,w,h,x,y,s>0?mS:mSL,s))};
/* 立在曲面上的小盒子（警示燈、把手）：貼著法線轉正 */
function pod(s,x,y,w,h,d,m,off=0,r=.012){const[p,n]=mS(x,y),o=box(w,h,d,m,p[0]+n[0]*(off+d/2),p[1]+n[1]*(off+d/2),s*(p[2]+n[2]*(off+d/2)),r),Z=new T.Vector3(n[0],n[1],s*n[2]),X=new T.Vector3(0,1,0).cross(Z).normalize(),Y=Z.clone().cross(X);o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z));o.userData.n=Z;return o}
const glowAt=(o,k=.08)=>o.position.clone().addScaledVector(o.userData.n,k).toArray();
/* 反光碗：中間深、邊緣亮 */
function bowl2(a,c,ra,rc,mp,d0,dp,e=.5){const nr=7,na=36,V=[],N=[],ix=[];for(let j=0;j<=nr;j++)for(let i=0;i<na;i++){const t=j/nr,q=i/na*Math.PI*2,C=Math.cos(q),S=Math.sin(q),[p,n]=mp(a+ra*t*Math.sign(C)*Math.abs(C)**e,c+rc*t*Math.sign(S)*Math.abs(S)**e),w=d0+dp*t*t;V.push(...p.map((v,k)=>v+n[k]*w))}
  for(let j=0;j<nr;j++)for(let i=0;i<na;i++){const q=j*na+i,w=j*na+(i+1)%na;ix.push(q,q+na,w,w,q+na,w+na)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.setIndex(ix);g.computeVertexNormals();return g}
const disc2=(a,c,r,n=40,k=1)=>Array.from({length:n},(_,i)=>{const q=i/n*Math.PI*2;return[a+r*Math.cos(q),c+k*r*Math.sin(q)]});

/* 保桿蓋住的下半段換成保桿的顏色，底下看過去才不會露出車身色 */
const splitLow=(o,bar)=>{if(!bar)return;const g=o.geometry,p=g.attributes.position,I=g.index.array,a=[],b=[];for(let i=0;i<I.length;i+=3){const x=(p.getX(I[i])+p.getX(I[i+1])+p.getX(I[i+2]))/3,y=Math.max(p.getY(I[i]),p.getY(I[i+1]),p.getY(I[i+2]));(x>Fx+.25&&y<.66-Math.max(0,2.0-x)*1.2||x<Bx-.25&&y<.53?b:a).push(I[i],I[i+1],I[i+2])}const q=g.clone();g.setIndex(a);q.setIndex(b);add(q,bar)};
/* 車身本體：兩側一張（挖輪拱）、正中央繞一圈一張，在圓角處重疊，法線同一個函數算，看不到接縫 */
function shellBody(mat,top,bar){
  const{prof,W,R,hit,KB}=SF,Y1=top?2.47:1.97,fa=Math.asin((.255-AY0)/AR0),ya=.255;
  /* 側面 */
  const P=[[-2.66,ya],...arcP(Fx,0,0,0,0).slice(1)];P.length=0;P.push([-2.66,ya]);P.push(...arcP(Bx,Math.PI-fa,fa,60));P.push(...arcP(Fx,Math.PI-fa,fa,60));P.push([2.5,ya],[2.5,Y1],[-2.66,Y1]);
  const gx=[];for(let x=-2.64;x<2.5;){gx.push(x);const e=Math.min(...[Fx,Bx].map(c=>Math.abs(x-c)));x+=x>2||x<-2.35?.02:e<.56?.014:.06}const cr=x=>1.071+(1.45-x)*.0155,gy=[];for(let y=.28;y<Y1;){gy.push(y);y+=y<.94?.018:y>1.04&&y<1.15?.0065:y>(top?2.3:1.76)?.014:.03}
  const ok=(i,p,n)=>n[i*3+2]>.06&&p[i*3+2]>.1;two(P,mS,mat,{r:0,d0:0,g:.02,gx,gy,keep:ok}).forEach(o=>{o.castShadow=true;splitLow(o,bar)});
  /* 中央一圈 */
  const L=[0];for(let i=1;i<prof.length;i++)L.push(L[i-1]+Math.hypot(prof[i][0]-prof[i-1][0],prof[i][1]-prof[i-1][1]));const nr=prof.map((p,i)=>{let a=i,b=i;while(a>0&&L[i]-L[a]<.13)a--;while(b<prof.length-1&&L[b]-L[i]<.13)b++;const d=[prof[b][0]-prof[a][0],prof[b][1]-prof[a][1]],l=Math.hypot(...d);return[d[1]/l,-d[0]/l]});
  const sel=[];let last=-1;prof.forEach((p,i)=>{const fl=p[1]>(top?2.43:1.95)&&p[0]<.1&&p[0]>-2;if(last<0||L[i]-last>(fl?.1:.02)||i===prof.length-1){sel.push(i);last=L[i]}});
  const V=[],N=[],ix=[],nu=13,nf=11,M0=nu+nf;sel.forEach(i=>{const[x,y]=prof[i],n=nr[i],w=W(x,y),r=Math.min(R(x,y),w*.4);for(let j=-M0;j<=M0;j++){const k=Math.abs(j),z=Math.sign(j)*(k<=nu?(w-r)*k/nu:(w-r)+r*Math.sin((k-nu)/nf*1.5)),bw=x>.2?KB(y)*z*z:x<-1.6?-.085*z*z:0,o=[x-bw-n[0]*.3,y-n[1]*.3,z],t=hit(o,[n[0],n[1],0],0,.5),p=[o[0]+n[0]*t,o[1]+n[1]*t,z];V.push(...p);N.push(...SF.N(...p))}});
  const q=2*M0+1;for(let i=0;i<sel.length-1;i++)for(let j=0;j<q-1;j++){const a=i*q+j;ix.push(a,a+q,a+1,a+1,a+q,a+q+1)}
  {const a=new T.Vector3().fromArray(V,ix[0]*3),b=new T.Vector3().fromArray(V,ix[1]*3).sub(a),c=new T.Vector3().fromArray(V,ix[2]*3).sub(a);let s=0;for(let i=0;i<ix.length;i+=999){const a=new T.Vector3().fromArray(V,ix[i]*3),b=new T.Vector3().fromArray(V,ix[i+1]*3).sub(a),c=new T.Vector3().fromArray(V,ix[i+2]*3).sub(a);s+=b.cross(c).dot(new T.Vector3().fromArray(N,ix[i]*3))}if(s<0)for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(ix);splitLow(add(g,mat),bar);
  /* 輪拱：車身往內摺的邊，裡面是深色內襯 */
  for(const c of[Fx,Bx]){const A0=arcP(c,fa-.02,Math.PI-fa+.02,96),mk=(ring,m,keep)=>{const A=keep?A0.filter(keep):A0;const v=[],i2=[];A.forEach(([x,y])=>{const z=SF.zs(x,y),d=[(x-c)/AR0,(y-AY0)/AR0];for(const[dr,dz]of ring)v.push(x+d[0]*dr,y+d[1]*dr,dz>0?dz:z+dz)});const k=ring.length;for(let i=0;i<A.length-1;i++)for(let j=0;j<k-1;j++){const a=i*k+j;i2.push(a,a+k,a+1,a+1,a+k,a+k+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(i2);g.computeVertexNormals();for(const o of[g,(()=>{const q=g.clone(),p=q.attributes.position;for(let n=0;n<p.count;n++)p.setZ(n,-p.getZ(n));q.computeVertexNormals();return q})()])add(o,m).castShadow=false};
    const mm=mat.clone();mm.side=T.DoubleSide;const LP=[[.0005,0],[-.003,-.0015],[-.0055,-.006],[-.006,-.03]],isB=([x,y])=>c===Fx?x>c&&y<.68:x<c&&y<.56;if(bar){const b2=bar.clone();b2.side=T.DoubleSide;mk(LP,mm,p=>!isB(p));mk([[.004,.0],[.001,.008],[-.004,.004],[-.007,-.03]].map(([a,b])=>[a,b>0?b/1e3*0+b-.008:b]),b2,isB)}else mk(LP,mm);mk([[-.005,-.022],[.012,-.04],[.012,.5]],M.liner);both(s=>{const o=add((()=>{const S=new T.Shape(),R=AR0+.015,a=Math.asin((.27-AY0)/R);S.absarc(0,0,R,a,Math.PI-a,false);S.closePath();return new T.ShapeGeometry(S,40)})(),M.liner,c,AY0,s*.5);if(s<0)o.rotation.y=Math.PI;o.castShadow=false})}
  box(2.5,.2,1.7,M.dark,-.04,.3,0,.03);box(.5,.16,1.5,M.dark,-2.3,.37,0,.03);box(.4,.14,1.3,M.dark,2.22,.33,0,.03)}
const Fx=VF,Bx=VB,AR0=AR,AY0=AY;

/* 兩台共用：窗、門縫、後視鏡、門把 */
function vanCommon(mat,top){
  SF=SFS[+top]||(SFS[+top]=vanSurf(top));shellBody(mat,top,top?M.char:null);const ln=top?M.lineW:M.lineR,gl={d0:.0016,r:.04,g:.04},fr={d0:.0008,g:.04};
  /* 擋風玻璃：黑邊＋玻璃，下面一條黑色通風飾板 */
  const ws=(a,b,t)=>{const o=[];for(let i=-8;i<=8;i++){const q=i/8;o.push([q*(.812-a),1.334+.018*q*q+b])}for(let i=8;i>=-8;i--){const q=i/8;o.push([q*(.676-a),1.853-.012*q*q-t])}return o};
  one(ws(-.008,-.02,-.006),mW,M.trim,{d0:.001,r:.03,g:.04});one(ws(.022,.035,.022),mW,M.glass,{d0:.0022,r:.05,g:.05});
  for(const z of[.42,-.3]){const a=mW(z+.3,1.352),b=mW(z-.34,1.42);rod(a[0].map((v,i)=>v+a[1][i]*.02),b[0].map((v,i)=>v+b[1][i]*.016),.008,M.black);cyl(.018,.04,M.black,a[0][0]+.01,a[0][1]+.02,a[0][2])}
  /* 前門窗＋三角窗黑塊、滑門窗、後側窗 */
  const fd=e=>[[1.4-e*2,1.222+e],[1.27-e*.9,1.452-e*.4],[1.08-e*.7,1.642-e*.7],[.93-e*.6,1.758-e],[.78-e*.3,1.822-e],[.38+e,1.836-e],[.445+e,1.25+e]];
  two(fd(-.014),mS,M.trim,{d0:.0016,g:.015,r:[.02,.3,.3,.2,.15,.035,.04]});two(fd(.008),mS,M.glass,{d0:.003,g:.015,r:[.02,.3,.3,.2,.15,.03,.035]});
  two([[1.585,1.205],[1.37,1.45],[1.3,1.38],[1.335,1.222]],mS,M.trim,{d0:.0024,d:.004,b:.002,r:.014});
  const mid0=[[.262,1.842],[-.868,1.852],[-.866,1.286],[.226,1.264]],bk0=[[-.878,1.852],[-2.098,1.853],[-2.118,1.8],[-2.165,1.36],[-2.12,1.312],[-.876,1.286]];
  two(mid0,mS,M.trim,{...fr,r:[.05,.01,.01,.05]});two(bk0,mS,M.trim,{...fr,r:[.01,.05,.06,.07,.06,.01]});
  two([[.225,1.812],[-.235,1.818],[-.24,1.305],[.19,1.296]],mS,M.glass,gl);two([[-.29,1.82],[-.825,1.824],[-.825,1.318],[-.295,1.307]],mS,M.glass,gl);two([[-.925,1.824],[-2.07,1.824],[-2.13,1.38],[-2.095,1.345],[-.925,1.32]],mS,M.glass,{...gl,r:[.04,.05,.06,.04,.04]});
  /* 門縫、腰線、滑門軌道 */
  const cr=x=>1.071+(1.45-x)*.0155,sl=(a,b,f,n=24)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return f(t)});
  gap(sl(1.2,.74,y=>[1.45,y],12),mS,ln);gap([[.312,1.868],[.33,1.7],[.335,1.5],[.325,1.25],[.325,1.07],[.325,.7],[.31,.34],[.3,.27]].flatMap((p,i,A)=>i?[[(p[0]+A[i-1][0])/2,(p[1]+A[i-1][1])/2],p]:[p]),mS,ln);gap([[-.872,1.285],[-.874,1.1],[-.88,.7],[-.895,.34],[-.9,.27]],mS,ln);
  gap([[.312,1.868],[.6,1.862],[.8,1.845],[.93,1.805],[1.08,1.7],[1.24,1.56],[1.38,1.42],[1.45,1.33]].flatMap((p,i,A)=>i?[[(p[0]+A[i-1][0])/2,(p[1]+A[i-1][1])/2+.004],p]:[p]),mS,ln,.005);
  gap(sl(-2.42,2.0,x=>[x,cr(x)+.001],60),mS,top?M.lineW:M.lineR,.0045);two(ribb(sl(-2.02,-.89,x=>[x,cr(x)+.018],20),.014),mS,M.trim,{d0:.001,r:0,g:.05});
  /* 下裙折線 */
  gap(sl(-1.28,1.2,x=>[x,.512],40),mS,ln,.003);
  /* 門把 */
  both(s=>{for(const x of[.5,.13]){pod(s,x,1.168,.2,.05,.008,top?M.trim:mat,-.004,.004);pod(s,x,1.172,.18,.032,.03,top?M.black:mat,.012,.014)}
    /* 後視鏡 */
    const mm=top?M.black:mat,X=1.43,Y=1.325,Z=1.07;box(.1,.05,.17,M.black,1.45,1.222,s*.98,.02);const sh=add(new T.SphereGeometry(1,40,28),mm,X,Y,s*Z),p=sh.geometry.attributes.position,e=(v,k)=>Math.sign(v)*Math.abs(v)**k;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,x<0?Math.max(-.035,e(x,.5)*.09):e(x,.7)*.105,e(y,.55)*.118*(1-.12*s*z),e(z,.55)*.145)}sh.geometry.computeVertexNormals();
    const g=add(new T.ShapeGeometry(rpoly(rect(-.12,-.092,.12,.092),.05),8),M.chrome,X-.037,Y,s*Z);g.rotation.y=-Math.PI/2;box(.06,.03,.24,M.black,X+.01,Y-.11,s*Z,.012)});
  return ln}
/* 大燈：黑底、銀色反光碗、日行燈條、最外面一層弧形透明燈罩 */
function headlamp(A,Oxyz,cells,drl,extra){
  const O=Oxyz.map(p=>A.U(...p)),o=outl(O,.014),mpD=(a,c)=>{let m=9;for(let i=0;i<o.length;i++){const p=o[i],q=o[(i+1)%o.length],dx=q[0]-p[0],dy=q[1]-p[1],t=Math.max(0,Math.min(1,((a-p[0])*dx+(c-p[1])*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(a-p[0]-dx*t,c-p[1]-dy*t))}return m};
  two(O,A.mp,M.bowl,{d0:.0015,d:.003,b:.0015,r:.014,g:.025});
  const C0=O.reduce((s,p)=>[s[0]+p[0]/O.length,s[1]+p[1]/O.length],[0,0]);two(inset(o,.012),A.mp,M.lampIn,{d0:.0085,r:0,g:.02});
  for(const[a,c,ra,rc,e,tn]of cells){const ky=i=>tn?(i?'L':'R'):'H',CO=tn?AMB:WHT;const g=bowl2(a,c,ra,rc,A.mp,.011,.018,e);[g,mirG(Object.assign(g.clone(),{}))].forEach((q,i)=>{q.computeVertexNormals();const w=add(q,M.refl);lamp(ky(i),w,CO,tn?'#d9b98a':'#c6d0d7');Object.assign(w.material,{metalness:.95,roughness:.13,side:T.DoubleSide,envMapIntensity:1.5});L.at(-1).pw=.12});
    two(ribb([...disc2(a,c,1,48).map(([x,y])=>{const q=Math.atan2(y-c,x-a),C=Math.cos(q),S=Math.sin(q);return[a+ra*Math.sign(C)*Math.abs(C)**e,c+rc*Math.sign(S)*Math.abs(S)**e]})].concat([[a+ra,c]]),.005),A.mp,M.chrome,{d0:.02,d:.01,b:.002,r:0,g:.03});
    const[pp,nn]=A.mp(a,c);two(disc2(a,c,Math.min(ra,rc)*.34,24),A.mp,M.chrome,{d0:.01,d:.016,b:.006,r:0,g:.02}).forEach((w,i)=>lamp(ky(i),w,CO,tn?'#e8b060':'#eef3f6',.3,[pp[0]+nn[0]*.06,pp[1]+nn[1]*.06,(i?-1:1)*(pp[2]+nn[2]*.06)],1.8))}
  for(const D of drl)two(D,A.mp,M.chrome,{d0:.009,d:.012,b:.003,r:.004,g:.02}).forEach(w=>{lamp('H',w,WHT,'#e4eaee');L.at(-1).pw=.9});
  if(extra)extra(O);
  two(O,A.mp,M.cover,{d0:.0095,d:.001,b:0,r:.014,g:.014,h:(a,c)=>{const t=Math.min(1,mpD(a,c)/.045);return .026*Math.sqrt(1-(1-t)**2)}}).forEach(w=>{w.renderOrder=3;w.geometry.computeVertexNormals();w.castShadow=false})}
/* 廠徽位置：素面圓牌，不做廠徽 */
const badge=(A,y,r)=>{one(disc2(0,y,r,56),A.mp,M.chrome,{d0:.006,d:.026,b:.01,r:0,g:.02});one(disc2(0,y,r*.8,48),A.mp,M.bowl,{d0:.033,d:.002,b:.001,r:0,g:.02});one(ribb([...disc2(0,y,r*.52,40),[r*.52,y]],.008),A.mp,M.chrome,{d0:.034,d:.004,b:.0015,r:0,g:.02})};
/* 後保桿：照實車，側面跟車身齊平，只有正後方往外凸，上緣是圓的、慢慢收回車身；轉角往後推、不往兩旁推 */
function rearBumper(mat,y1,dp,ln){const A=arcM(-1.5,-1,1.5),ar=[];for(let i=0;i<=14;i++){const y=.252+(y1-.252)*i/14;ar.push(A.X(Bx-Math.sqrt(AR0**2-(y-AY0)**2)+.003,y))}
  const P=[...ar.map(([u,y])=>[u,y]),...ar.slice().reverse().map(([u,y])=>[-u,y])],uE=A.Zb(.84,.45)[0],H=(u,y)=>{const t=Math.max(0,Math.min(1,(uE+.17-Math.abs(u))/.3)),q=Math.max(0,Math.min(1,(y-.252)/(y1-.252))),v=Math.max(0,(q-.6)/.4);return dp*t*t*(3-2*t)*(.84+.16*Math.sin(Math.min(1,q*1.6)*Math.PI/2))*Math.sqrt(Math.max(0,1-v*v))};
  const mp0=A.mp;A.mp=(u,y)=>{const[p,n]=mp0(u,y),l=Math.hypot(n[0],n[2])||1,z=n[2]/l;return[p,[n[0]/l,0,z*(.3+.7*z*z)]]};
  const gy=[];for(let i=1;i<12;i++)gy.push(.252+(y1-.252)*.6*i/12);for(let i=0;i<16;i++)gy.push(.252+(y1-.252)*(.6+.4*Math.sin(i/16*Math.PI/2)));
  const o=one(P,A.mp,mat,{d0:.0008,d:.0016,b:.001,r:0,g:.02,gy,h:H});o.geometry.computeVertexNormals();o.castShadow=true;
  /* 保桿和車身之間的縫 */
  const U=ar.at(-1)[0],L=Math.min(Math.abs(U),9),S=[];for(let i=0;i<=70;i++)S.push([-L+2*L*i/70,y1+.0015]);one(ribb(S,.005),mp0,ln,{d0:.0012,r:0,g:.03});
  return{A,H,mp0}}

/* ══ 勤務車 ══ */
function duty(){
  const r=.345,ln=vanCommon(M.wine,false),A=arcM(1.5,1,1.35),{U,Z,X,mp}=A;
  /* 引擎蓋縫 */
  gap([[1.8,1.178],[1.9,1.128],[1.985,1.082],[2.03,1.056]].flatMap((p,i,a)=>i?[[(p[0]+a[i-1][0])/2,(p[1]+a[i-1][1])/2],p]:[p]),mS,ln,.005);
  /* 水箱罩：黑底、兩條細銀線 */
  const cen=(f,a,n=24)=>Array.from({length:n+1},(_,i)=>{const z=-a+2*a*i/n;return[z,f(Math.abs(z))]}).map(([z,y])=>{const q=Z(Math.abs(z),y);return[z<0?-q[0]:q[0],y]}),band=(lo,hi,a,b)=>[...cen(lo,a),...cen(hi,b).reverse()],rise=(y,k)=>z=>y+k*z*z;
  one(band(rise(.778,.045),rise(1.004,.085),.545,.55),mp,M.trim,{d0:.0008,d:.002,b:.001,r:.006,g:.03});
  for(const y of[.965,.885,.812])one(band(rise(y-.008,.06),rise(y+.008,.06),.53,.53),mp,M.char,{d0:.003,d:.008,b:.003,r:0,g:.03});
  for(const y of[.93,.85])one(band(rise(y-.0055,.06),rise(y+.0055,.06),.53,.53),mp,M.chrome,{d0:.003,d:.013,b:.003,r:0,g:.03});one(band(rise(.992,.08),rise(.999,.08),.545,.545),mp,M.chrome,{d0:.003,d:.006,b:.002,r:0,g:.03});
  badge(A,.9,.086);
  /* 大燈 */
  headlamp(A,[[2.42,1.022,.555],[2.3,1.04,.77],[2.16,1.054,.85],[2.0,1.05,.888],[2.035,.965,.886],[2.11,.873,.888],[2.26,.826,.87],[2.42,.824,.74],[2.482,.853,.552]],[[Z(.66,.935)[0],.935,.085,.066,.5],[U(2.3,.94,.82)[0],.94,.088,.07,.5]],
    [[Z(.575,.866),Z(.7,.845),U(2.3,.848,.845),U(2.13,.89,.887),U(2.13,.904,.887),U(2.3,.862,.845),Z(.7,.859),Z(.575,.88)]],()=>{two([U(2.125,.915,.887),U(2.075,1.02,.882),U(2.12,1.022,.87),U(2.17,.91,.886)],mp,M.orangeF,{d0:.0112,r:.008,g:.02})});
  /* 前保桿：車身色，兩側三條黑飾條，中間黑色下格柵 */
  const P=(z,y)=>Z(z,y);
  one(band(rise(.49,.07),rise(.652,.055),.56,.56),mp,M.trim,{d0:.0008,d:.002,b:.001,r:.008,g:.03});for(const y of[.52,.555,.59,.625])one(band(rise(y-.007,.062),rise(y+.007,.062),.545,.545),mp,M.char,{d0:.003,d:.012,b:.004,r:0,g:.03});
  const sd=(y)=>[P(.585,y-.014),P(.72,y-.008),U(2.34,y,.886),U(2.34,y+.02,.886),P(.72,y+.016),P(.585,y+.012)];two([P(.575,.508),P(.72,.52),U(2.33,.54,.893),U(2.32,.69,.887),P(.72,.686),P(.575,.672)],mp,M.trim,{d0:.0008,d:.002,b:.001,r:.014,g:.025});for(const y of[.553,.596,.64])two(sd(y),mp,M.char,{d0:.003,d:.012,b:.004,r:.004,g:.025});
  two([P(.28,.352),P(.55,.37),U(2.36,.44,.87),U(2.35,.475,.88),P(.55,.437),P(.28,.424)],mp,M.trim,{d0:.0008,d:.002,b:.001,r:.012,g:.025});
  one(band(rise(.747,.05),rise(.752,.05),.5,.5),mp,ln,{d0:.0008,r:0,g:.03});two([P(.5,.76),U(2.33,.8,.86),U(2.14,.815,.9),U(2.14,.82,.9),U(2.33,.805,.86),P(.5,.765)],mp,ln,{d0:.0008,r:0,g:.02});
  one(band(rise(.264,.1),rise(.3,.1),.6,.6),mp,M.trim,{d0:.001,d:.006,b:.003,r:.006,g:.03});
  /* 側面銀色小飾條＋方向燈 */
  two([[1.99,1.068],[1.69,1.075],[1.72,1.052],[1.99,1.045]],mS,M.silver,{d0:.001,d:.003,b:.001,r:.006});two([[1.745,1.066],[1.69,1.0665],[1.71,1.053],[1.745,1.0525]],mS,M.chrome,{d0:.004,d:.002,b:.001,r:.003}).forEach((t,i)=>lamp(i?'L':'R',t,AMB,'#d8dcdf',.2,[1.72,1.06,(i?-1:1)*.97]));
  /* 貼字 */
  const dT=discT(),bT=birdT();{const[m,k]=decalM('松山媽祖','#ffffff',{sp:.12}),h=.125,w=h*k;both(s=>{const M1=s>0?mS:mSL;stick(m,w,h,.84,1.16,M1,s);stick(picM(dT),.125,.125,.84+w/2+.085,1.16,M1,s)})}
  sPic(bT,.43,.356,.86,.88);sTxt('臺北市義勇消防總隊','#ffffff',.066,1.17,.635,{sp:.12});sTxt('消防後勤車','#ffffff',.066,1.03,.55,{sp:.12});sTxt('松山媽祖貳拾壹號','#ffffff',.088,-.07,1.2,{sp:.08});sTxt('台北市松山慈祐宮 捐贈','#ffffff',.072,-.05,.98,{sp:.08});
  {const[m,k]=decalM('松山媽祖','#ffffff',{sp:.14}),h=.115;stick(picM(dT),.14,.14,.33,.3,mT,-1);stick(m,h*k,h,-.07,.3,mT,-1)}
  /* 車頂燈條 */
  {const X0=.52,Y=2.005,D=.155,C=.07,half=(a,b)=>{const d=z=>z<=.56?D:D-(z-.56)/.13*(D-C);return[[d(a),a],[d(b),b],[-d(b),b],[-d(a),a]]},flip=P=>P.map(([x,z])=>[x,-z]).reverse(),full=g=>[[D+g,-.56],[D+g,.56],[C+g,.69+g],[-C-g,.69+g],[-D-g,.56],[-D-g,-.56],[-C-g,-.69-g],[C+g,-.69-g]];
    both(s=>{box(.22,.03,.12,M.black,X0,SF.yt(X0,.46)+.012,s*.46,.012);box(.12,.06,.06,M.black,X0,1.985,s*.46,.01)});
    slabY(full(.008),Y,.042,M.silver,X0,.006);slabY(full(-.008),Y+.04,.09,M.bowl,X0,.002);slabY(full(.006),Y+.128,.02,M.whiteN2,X0,.007);
    const t=ribT();[[.575,.684],[.335,.545],[.115,.315]].forEach(([a,b],k)=>both(s=>{const P=half(a,b),o=slabY(s>0?P:flip(P),Y+.046,.08,M.red,X0,.008);const K=s>0?k:5-k;lamp(K,o,RED,'#a3121a',0,0,1.3);o.material.map=t;o.material.roughness=.16;{const q=L.at(-1);q.rd=false;q.pw=.1}
      /* 紅罩裡一顆一顆的 LED 燈組，前後都有，最外側那顆跟著斜角轉 */
      for(const q of[1,-1])for(const[z,w,c]of k?[[a+(b-a)*.26,(b-a)*.4],[a+(b-a)*.74,(b-a)*.4]]:[[.622,.1,1]]){const e=box(.014,.056,w,M.red,X0+q*(c?.1185:D+.001),Y+.086,s*z,0);if(c)e.rotation.y=-q*s*Math.atan2(D-C,.13);lamp(K,e,RED,'#c8323a',q>0?.24:0,[X0+q*.17,Y+.086,s*z],1.5);const l=L.at(-1);l.dim=.8;e.material.map=bead(2);e.material.emissiveMap=bead(2,1);e.material.roughness=.25}}));
    both(s=>{for(const z of[.1,.325,.56]){const P=half(z-.007,z+.007).map(([x,q])=>[x+Math.sign(x)*.003,q]);slabY(s>0?P:flip(P),Y+.04,.09,M.silver,X0,.001)}});
    for(const s of[1,-1])for(let i=0;i<5;i++)box(.006,.008,.17,M.black,X0+s*(D-.004),Y+.055+i*.016,0,0)}
  plate('BEL-2731',SF.xf(.365,0)+.034,.365,0,1,void 0,M.silver);plate('BEL-2731',SF.xb(.887,0)-.02,.887,0,-1);
  /* ── 車尾：上掀門、大片後窗、牌照凹槽 ── */
  const mz=P=>[...P,...P.slice().reverse().map(([z,y])=>[-z,y])];
  one(mz([[.735,1.285],[.655,1.825]]),mR,M.trim,{d0:.001,r:.07,g:.04});one(mz([[.7,1.32],[.63,1.795]]),mR,M.glass,{d0:.002,r:.06,g:.05});
  const rl=(P,w=.006)=>two(ribb(P,w),mR,ln,{d0:.0009,r:0,g:.04});rl([[.76,.57],[.775,.8],[.775,1.1],[.765,1.25],[.7,1.7],[.672,1.9]].flatMap((p,i,a)=>i?[[(p[0]+a[i-1][0])/2,(p[1]+a[i-1][1])/2],p]:[p]));
  one(mz([[.5,.79],[.62,.985]]),mR,M.wineD,{d0:.0012,r:.03,g:.04});one(mz([[.27,.8],[.27,.95]]),mR,M.wine,{d0:.002,d:.004,b:.002,r:.012,g:.04});one(mz([[.29,.982],[.28,1.004]]),mR,M.chrome,{d0:.002,d:.02,b:.005,r:.008,g:.03});
  one(disc2(0,1.12,.05,40),mR,M.chrome,{d0:.002,d:.014,b:.005,r:0,g:.02});one(disc2(0,1.12,.037,40),mR,M.bowl,{d0:.016,d:.002,b:.001,r:0,g:.02});
  {const at=(z,y,o)=>{const[p,n]=mR(z,y);return p.map((v,i)=>v+n[i]*o)};rod(at(.01,1.315,.035),at(.5,1.34,.03),.009,M.black);const q=at(0,1.3,.02);cyl(.025,.05,M.black,...q,'x');const b=at(0,1.875,.008);box(.02,.022,.3,M.red,...b,.006)}
  const rt=(t,h,y,z,c,o)=>{const[m,k]=decalM(t,c,o);stick(m,h*k,h,z,y,mR,1)};stick(picM(dT),.13,.13,-.63,1.18,mR,1);rt('松山媽祖',.095,1.175,-.33,'#ffffff');rt('永保安康',.08,1.175,.37,'#ffffff');
  const{A:Q,H,mp0}=rearBumper(M.wine,.525,.062,M.lineR);two([[Q.Zb(.45,.42)[0],.405],[Q.Zb(.8,.42)[0],.405],[Q.Zb(.8,.42)[0],.44],[Q.Zb(.45,.42)[0],.44]],Q.mp,M.redF,{d0:.0042,r:.008,g:.02,h:H});
  Q.mp=mp0;tailLamp(Q,'#a33a1c');
  both(s=>{wheel(Fx,s*.8,r,.22,'spoke');wheel(Bx,s*.8,r,.22,'spoke')});SF=null;
  return{cx:-.05,cy:1.05,R:2.9,H:2.2}
}
/* 直立尾燈：包過車尾轉角 */
function tailLamp(Q,amb0){const S=(x,y)=>Q.X(x,y),K=(z,y)=>Q.Zb(z,y),O=[S(-2.45,1.135),S(-2.455,.99),S(-2.455,.845),K(.735,.84),K(.715,.99),K(.73,1.1)];
  const at=(u,y,i)=>{const[p,n]=Q.mp(u,y);return[p[0]+n[0]*.1,p[1],(i?-1:1)*(p[2]+n[2]*.1)]},um=(O[1][0]+O[4][0])/2;
  two(O,Q.mp,M.bowl,{d0:.001,d:.006,b:.002,r:.02,g:.02});two(inset(outl(O,.02),.008),Q.mp,M.red,{d0:.006,d:.02,b:.009,r:0,g:.02}).forEach((t,i)=>{lamp('T',t,'#ff2010','#8c0d10',.26,at(um,.95,i),1);t.material.roughness=.1});
  const w=.07;two([[um-w,1.055],[um+w,1.055],[um+w,1.1],[um-w,1.1]],Q.mp,M.red,{d0:.0262,d:.002,b:.001,r:.01,g:.02}).forEach((t,i)=>lamp(i?'L':'R',t,AMB,amb0,.3,at(um,1.08,i)));two([[um-w,.875],[um+w,.875],[um+w,.915],[um-w,.915]],Q.mp,M.lens,{d0:.0262,d:.002,b:.001,r:.01,g:.02});
  for(let i=0;i<5;i++)two([[um-w,.94+i*.02],[um+w,.94+i*.02],[um+w,.947+i*.02],[um-w,.947+i*.02]],Q.mp,M.crim,{d0:.0268,r:.002,g:.03})}

/* ══ 救護車 ══ 廠徽、捐贈人姓名和卡通神像不做 */
function amb(){
  const r=.345,ln=vanCommon(M.white,true),A=arcM(1.5,1,1.35),{U,Z,X,mp}=A,cr=x=>1.071+(1.45-x)*.0155,sl=(a,b,n,f)=>Array.from({length:n+1},(_,i)=>f(a+(b-a)*i/n)),both2=(P)=>[...P,...P.slice().reverse().map(([u,y])=>[-u,y])];
  const cen=(f,a,n=26)=>Array.from({length:n+1},(_,i)=>{const z=-a+2*a*i/n,q=Z(Math.abs(z),f(Math.abs(z)));return[z<0?-q[0]:q[0],q[1]]}),band=(lo,hi,a,b)=>[...cen(lo,a),...cen(hi,b).reverse()],rise=(y,k)=>z=>y+k*z*z;
  gap([[1.79,1.18],[1.9,1.126],[1.995,1.08],[2.05,1.052]].flatMap((p,i,a)=>i?[[(p[0]+a[i-1][0])/2,(p[1]+a[i-1][1])/2],p]:[p]),mS,ln,.005);
  /* 高頂和車身交界的黑線、高頂側邊折線 */
  {const P=sl(-2.3,.84,70,x=>[x,1.9-(x+2.4)*.0085]);two(ribb(P,.011),mS,M.trim,{d0:.001,r:0,g:.05});one([...sl(-.79,.79,30,z=>[z,1.867+.006*(1-z*z)]),...sl(.79,-.79,30,z=>[z,1.879+.006*(1-z*z)])],mW,M.trim,{d0:.001,r:0,g:.05});one([...sl(-.7,.7,20,z=>[z,1.902]),...sl(.7,-.7,20,z=>[z,1.91])],mR,ln,{d0:.001,r:0,g:.05})}
  /* ── 深灰前保桿：下緣、輪拱、斜上到大燈 ── */
  const wa=y=>X(Fx+Math.sqrt(AR0**2-(y-AY0)**2)-.002,y),side1=[...[.25,.34,.42,.5,.58,.64,.672].map(wa),X(2.0,.733),X(2.06,.79),U(2.119,.853,.888),U(2.19,.845,.882),U(2.28,.826,.868),U(2.4,.806,.77),U(2.46,.806,.68),Z(.5,.8)];
  {const lo=sl(-1,1,40,t=>{const u=wa(.25)[0]*t;return[u,.25]});const o=one([...lo.slice(1,-1),...side1,...side1.slice().reverse().map(([u,y])=>[-u,y])],mp,M.char,{d0:.0008,d:.007,b:.004,r:0,g:.03});o.castShadow=true}
  const g0=.0085;
  /* 上水箱罩：黑底、三條橫桿、格子 */
  one(band(rise(.838,.02),rise(.984,.04),.5,.53),mp,M.trim,{d0:.0008,d:.004,b:.001,r:.006,g:.03});for(const y of[.968,.93,.888])one(band(rise(y-.0085,.03),rise(y+.0085,.03),.515,.515),mp,M.char,{d0:.005,d:.016,b:.005,r:0,g:.03});
  for(let i=-5;i<=5;i++){if(!i)continue;const z=i*.093,q=(z0,y)=>{const a=Z(Math.abs(z0),y);return[z0<0?-a[0]:a[0],y]};one([q(z-.002,.85),q(z+.002,.85),q(z+.002,.978),q(z-.002,.978)],mp,M.char,{d0:.004,d:.006,b:.001,r:0,g:.05})}
  one(band(rise(.838,.02),rise(.846,.02),.5,.5),mp,M.chrome,{d0:.005,d:.012,b:.003,r:0,g:.03});
  /* 寬鉻條，兩端伸到大燈下面 */
  {const P=both2([Z(0,.792),Z(.25,.795),Z(.5,.801),U(2.455,.834,.693),U(2.45,.845,.7),Z(.5,.826),Z(.25,.826),Z(0,.825)].slice(0,8));const a=[Z(0,.792),Z(.15,.793),Z(.3,.796),Z(.5,.802),U(2.455,.833,.695)],b=[U(2.452,.845,.698),Z(.5,.826),Z(.3,.825),Z(.15,.825),Z(0,.825)];one([...a,...b,...b.slice(0,-1).reverse().map(([u,y])=>[-u,y]),...a.slice(1).reverse().map(([u,y])=>[-u,y])],mp,M.chrome,{d0:.006,d:.016,b:.006,r:0,g:.025})}
  badge(A,.872,.092);
  /* 下水箱罩 */
  {const a=[Z(0,.616),Z(.25,.62),Z(.44,.636),Z(.53,.66)],b=[Z(.6,.72),Z(.665,.775),Z(.5,.782),Z(.25,.782),Z(0,.782)],P=[...a,...b,...b.slice(0,-1).reverse().map(([u,y])=>[-u,y]),...a.slice(1).reverse().map(([u,y])=>[-u,y])];one(P,mp,M.charL,{d0:.007,d:.007,b:.005,r:0,g:.03});one(inset(outl(P,0),.014),mp,M.trim,{d0:.0145,d:.001,b:0,r:0,g:.03})}
  for(const[y,w]of[[.752,.62],[.714,.58],[.676,.535],[.644,.45]])one(band(rise(y-.0085,.012),rise(y+.0085,.012),w-.012,w+.006),mp,M.char,{d0:.015,d:.013,b:.005,r:0,g:.03});for(let i=-5;i<=5;i++){if(!i)continue;const z=i*.088,q=(z0,y)=>{const a=Z(Math.abs(z0),y);return[z0<0?-a[0]:a[0],y]};one([q(z-.002,.636),q(z+.002,.636),q(z+.002,.772),q(z-.002,.772)],mp,M.char,{d0:.015,d:.005,b:.001,r:0,g:.05})}
  one([Z(.045,.7),Z(.045,.76)].flatMap(([u,y])=>[[-u,y],[u,y]]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]).map((p,i,a)=>a[[0,1,3,2][i]]),mp,M.char,{d0:.015,d:.016,b:.004,r:.004});
  /* 保桿下半：中間進氣口、兩側凹槽、霧燈座 */
  one(band(rise(.478,.02),rise(.512,.02),.5,.54),mp,M.trim,{d0:g0,r:.01,g:.03});one(band(rise(.41,.03),rise(.424,.03),.7,.7),mp,M.trim,{d0:g0,r:.004,g:.03});
  two([Z(.6,.5),Z(.7,.5),U(2.33,.5,.9),U(2.34,.575,.893),Z(.7,.566),Z(.64,.56)],mp,M.trim,{d0:g0,r:.012,g:.025});two([Z(.68,.455),U(2.33,.462,.9),U(2.33,.476,.9),Z(.68,.47)],mp,M.trim,{d0:g0,r:.003,g:.025});two([Z(.69,.37),Z(.78,.36),U(2.36,.37,.84),U(2.3,.43,.895),Z(.68,.415)],mp,M.bowl,{d0:g0,r:.014,g:.025});
  two([U(2.364,.515,.882),U(2.456,.52,.803),U(2.456,.546,.802),U(2.364,.543,.882)],mp,M.lens,{d0:g0,d:.014,b:.004,r:.004,g:.02}).forEach((o,i)=>{const[p,n]=mp(...U(2.41,.53,.85));lamp('O',o,RED,'#cfd5d9',.34,[p[0]+n[0]*.1,p[1],(i?-1:1)*(p[2]+n[2]*.1)],2.4)});
  two([Z(.155,.9),Z(.37,.902),Z(.37,.932),Z(.155,.93)],mp,M.lens,{d0:.02,d:.012,b:.004,r:.004,g:.02}).forEach((o,i)=>{const[p,n]=mp(...Z(.262,.916));lamp('O',o,RED,'#cfd5d9',.4,[p[0]+n[0]*.1,p[1],(i?-1:1)*(p[2]+n[2]*.1)],2.4)});
  /* 反光貼：保桿正面一塊、轉角一塊 */
  two([U(2.276,.79,.875),U(2.475,.763,.668),U(2.492,.65,.684),U(2.287,.676,.897)],mp,M.fluo,{d0:.0095,r:.006,g:.02});
  two([U(2.119,.848,.888),U(2.21,.797,.886),U(2.222,.675,.908),U(2.212,.67,.909),U(2.214,.556,.919),U(2.12,.556,.925),X(2.083,.63),X(2.002,.728),X(2.06,.784)],mp,M.fluo,{d0:.0095,r:.004,g:.02});
  /* 大燈＋下方煙燻條 */
  headlamp(A,[[2.0,1.034,.886],[2.07,1.036,.871],[2.208,1.03,.816],[2.353,1.013,.722],[2.434,.984,.534],[2.487,.843,.499],[2.451,.853,.689],[2.343,.864,.819],[2.217,.866,.874],[2.122,.861,.887],[2.07,.92,.886],[2.026,.98,.887]],[[Z(.62,.926)[0],.926,.082,.052,.42],[U(2.33,.945,.8)[0],.945,.088,.058,.42]],
    [[Z(.52,.858),Z(.69,.868),U(2.343,.879,.82),U(2.2,.88,.878),U(2.2,.89,.878),U(2.343,.889,.82),Z(.69,.878),Z(.52,.868)]],()=>{two([U(2.125,.88,.887),U(2.045,1.018,.88),U(2.072,1.02,.873),U(2.15,.88,.884)],mp,M.orangeF,{d0:.0112,r:.006,g:.02})});
  two([U(2.16,.858,.886),U(2.28,.832,.866),U(2.4,.812,.77),U(2.45,.814,.7),U(2.436,.848,.72),U(2.343,.859,.819),U(2.22,.861,.874)],mp,M.bowl,{d0:.0085,d:.004,b:.002,r:.006,g:.02});
  /* 側面黑飾條＋方向燈、葉子板紅燈 */
  two([[2.06,1.045],[1.7,1.055],[1.735,1.008],[2.08,1.0]],mS,M.trim,{d0:.0034,d:.003,b:.001,r:.006});two([[1.79,1.05],[1.712,1.0525],[1.742,1.012],[1.81,1.011]],mS,M.lens,{d0:.0066,d:.002,b:.001,r:.004}).forEach((t,i)=>lamp(i?'L':'R',t,AMB,'#d8dcdf',.24,[1.76,1.03,(i?-1:1)*.97]));
  both(s=>{pod(s,1.655,1.128,.255,.088,.016,M.black,0,.008);const q=pod(s,1.65,1.128,.215,.072,.034,M.red,.012,.012);lamp('O',q,RED,'#a5141a',.4,glowAt(q,.06))});
  /* 黃帶、紅線、紅十字 */
  const yb=x=>x>.33?.955+(1.45-x)*.008:.964+(.33-x)*.0095,bd=(a,b,f,g,n=40)=>[...sl(a,b,n,x=>[x,f(x)]),...sl(b,a,n,x=>[x,g(x)])],S0={d0:.0013,r:0,g:.05},S1={d0:.0024,r:0,g:.05};
  two(bd(-2.5,1.92,yb,x=>Math.min(yb(x)+.108,cr(x)-.004)),mS,M.fluo,S0);two([[1.9,yb(1.9)],[2.058,.95],[2.006,1.03],[1.9,1.055]],mS,M.fluo,{...S0,g:.02});
  two(bd(-2.5,.56,x=>yb(x)-.04,x=>yb(x)+.003),mS,M.crim,S1);two(bd(1.1,1.95,x=>yb(x)-.04,x=>yb(x)+.003),mS,M.crim,S1);two([[1.93,yb(1.93)-.04],[2.1,.882],[2.062,.94],[1.93,yb(1.93)+.003]],mS,M.crim,{...S1,g:.02});
  two([[.72,.79],[.81,.79],[.81,1.07],[.72,1.07]],mS,M.crim,{...S1,d0:.003});two([[.61,.89],[.92,.89],[.92,.98],[.61,.98]],mS,M.crim,{...S1,d0:.003});
  /* 紅黃格子兩排：交錯 */
  {const xs=[1.285,1.14,.59,.04,-.52,-1.1,-1.325],ar=(x,y)=>{for(const c of[Fx,Bx]){const d=Math.abs(x-c),q=AR0+.045;if(Math.hypot(x-c,y-AY0)<q)return c+Math.sign(x-c)*Math.sqrt(Math.max(0,q*q-(y-AY0)**2))}return x};
    for(let i=0;i<6;i++)for(const[y0,y1,k]of[[.515,.675,0],[.322,.515,1]]){const e=k?.025:0,a=xs[i]-(i?e*.6:0),b=xs[i+1]-(i<5?e*.6:0),E=(x)=>sl(y0,y1,8,y=>[i===0&&x===a||i===5&&x===b?ar(x,y):x,y]);two([...E(b),...E(a).reverse()],mS,(i+k)&1?M.crim:M.fluo,{...S0,g:.05})}}
  {const Q=arcM(-1.5,-1,1.6);two([...sl(1.862,1.29,12,y=>Q.X(-2.205,y)),...sl(1.29,1.862,12,y=>Q.Zb(.735+.17*(1.862-y),y))],Q.mp,M.fluo,{d0:.003,r:0,g:.015})}
  two([[-2.135,.7],[-2.5,.7],[-2.5,.588],[-2.19,.588]],mS,M.fluo,{...S0,r:.003});both(s=>{pod(s,-2.35,.655,.155,.058,.012,M.black,0,.006);const q=pod(s,-2.35,.655,.125,.038,.022,M.lens,.008,.006);lamp('I',q,RED,'#b9c0c5',.36,glowAt(q,.06),2.2)});
  /* 高頂兩側：紅燈和白色照明燈 */
  both(s=>{for(const x of[.27,-1.945]){pod(s,x,2.145,.24,.095,.02,M.black,0,.01);const q=pod(s,x,2.145,.2,.075,.045,M.red,.014,.014);lamp('I',q,RED,'#a5141a',.42,glowAt(q))}
    for(const x of[-.2,-1.45]){pod(s,x,2.15,.29,.235,.03,M.black,0,.02);pod(s,x,2.15,.262,.208,.04,M.silver,.02,.02);const q=pod(s,x,2.15,.215,.165,.02,M.lens,.05,.016);lamp('W',q,'#f4f8ff','#c3cad0',1.15,glowAt(q,.1),5.2);L.at(-1).m.roughness=.12}});
  {const Q=arcM(-1.5,-1,1.6);two(ribb([...sl(-2.28,-2.36,6,x=>Q.X(x,1.9)),Q.Zb(.7,1.906)],.011),Q.mp,M.trim,{d0:.0025,r:0,g:.015})}
  /* 貼字 */
  const dT=discT();{const[m,k]=decalM('松山媽祖','#c3141b',{sp:.14}),h=.09,w=h*k;both(s=>{const M1=s>0?mS:mSL;stick(m,w,h,1.07,1.165,M1,s);stick(picM(dT),.1,.1,1.07-s*(w/2+.07),1.165,M1,s)})}
  sTxt('松山媽祖貳拾柒號','#c3141b',.095,.005,1.172,{sp:.02});sTxt('臺北市政府消防局救護車','#16181b',.095,-.92,1.2,{sp:.1});sTxt('台北市松山慈祐宮 捐贈','#16181b',.082,.1,.84,{sp:.06});
  /* 擋風玻璃兩側的黃色反光條，窗框和玻璃邊各一條 */
  {const Q=arcM(.3,1,1.7),st=(A0,A1,B0,B1)=>{const e=(a,b)=>Array.from({length:19},(_,i)=>{const t=i/18,y=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t;return Q.U(a[0]+(b[0]-a[0])*t,y,z)});two([...e(A0,A1),...e(B0,B1).reverse()],Q.mp,M.fluo,{d0:.0042,r:.004,g:.012})};
    st([1.565,1.352,.822],[.945,1.85,.684],[1.535,1.345,.853],[.927,1.85,.717]);st([1.49,1.345,.866],[.905,1.85,.742],[1.455,1.34,.885],[.87,1.85,.772])}
  /* 引擎蓋反寫的 119 */
  {const[m,k]=decalM('119','#c3141b',{font:'"Arial Black",Impact,"Arial Bold",Arial,sans-serif',sp:.16}),h=.56;stick(m,h*k*1.16,h,0,.42,mT,1)}
  {const[p]=mS(1.72,1.215);rod([p[0],p[1]+.02,p[2]-.02],[p[0]+.05,2.2,p[2]],.005,M.chrome);cyl(.015,.12,M.black,p[0],p[1]+.05,p[2]-.015)}
  /* ── 高頂前方的橢圓形大警示燈：一整個弧形罩子，上面紅、下面黑，邊緣貼著車頂收薄 ── */
  {const yc=2.203,za=.615,yb=.112,rho=(z,y)=>(Math.abs(z/za)**2.3+Math.abs((y-yc)/yb)**2.1)**(1/2.2),dm=(z,y)=>{const[p,n]=mW(z,y),h=.008+.09*Math.sqrt(Math.max(0,1-rho(z,y)**2));return p.map((v,i)=>v+n[i]*h)},
      mD=(z,y)=>{const e=.004,k=rho(z,y),c=k>.985?.985/k:1,Z=z*c,Y=yc+(y-yc)*c,a=dm(Z-e,Y),b=dm(Z+e,Y),q=dm(Z,Y-e),d=dm(Z,Y+e),u=b.map((v,i)=>v-a[i]),w=d.map((v,i)=>v-q[i]);let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...n)*(n[0]<0?-1:1);n=n.map(v=>v/l);return[dm(z,y),n]},
      el=(k,lo,hi,a,b)=>{let P=Array.from({length:160},(_,i)=>{const t=i/160*Math.PI*2,C=Math.cos(t),S=Math.sin(t);return[za*k*Math.sign(C)*Math.abs(C)**(2/2.3),yc+yb*k*Math.sign(S)*Math.abs(S)**(2/2.1)]});P=clipH(clipH(P,1,lo,1),1,hi,0);return clipH(clipH(P,0,a,1),0,b,0)},ys=2.122;
    one(el(1.045,0,9,-9,9),mW,M.black,{d0:.001,d:.016,b:.007,r:0,g:.03});
    one(el(1,0,ys,-9,9),mD,M.glossK,{d0:0,r:0,g:.02});one(el(1,ys-.004,ys+.003,-9,9),mD,M.chrome,{d0:.0012,r:0,g:.02});
    /* 罩子平常是暗紅色。裡面四顆扁六角形燈組，跟警報器那頁同一款：一格一格的燈珠，亮起來黃白色，外圍一圈橘紅暈 */
    /* 罩子是半透明的深紅色，裡面看得到底板和燈組 */
    one(el(.955,ys+.006,9,-9,9),mW,std('#3d070d',.5,.2),{d0:.0178,r:0,g:.03});
    {const dm0=new T.MeshPhysicalMaterial({color:'#6a0a12',roughness:.07,transparent:true,opacity:.6,depthWrite:false,clearcoat:1,clearcoatRoughness:.04});for(const[a,b]of[[.22,9],[0,.22],[-.22,0],[-9,-.22]]){const o=one(el(1,ys+.003,9,a,b),mD,dm0,{d0:0,r:0,g:.018});o.renderOrder=1;o.castShadow=false}}
    const hx=lit=>canvasTex(512,176,(c,w,hh)=>{c.clearRect(0,0,w,hh);c.beginPath();[[2,88],[66,3],[446,3],[510,88],[446,173],[66,173]].forEach((q,k)=>k?c.lineTo(...q):c.moveTo(...q));c.closePath();if(lit){const g=c.createRadialGradient(256,88,20,256,88,256);g.addColorStop(0,'#ffd873');g.addColorStop(.6,'#ffb640');g.addColorStop(1,'#ff8a24');c.fillStyle=g}else c.fillStyle='#8a1220';c.fill();
        [8,9,10,9,8].forEach((n,r)=>{for(let k=0;k<n;k++){const x=256+(k-(n-1)/2)*42,y=88+(r-2)*32,d=Math.hypot(x-256,(y-88)*1.6)/230;c.fillStyle=lit?(d<.5?'#fffef4':d<.8?'#fff8d8':'#ffeeb0'):'#b01c2a';c.beginPath();c.roundRect(x-17,y-12.5,34,25,9);c.fill()}})}),
      gl=canvasTex(256,128,(c,w,hh)=>{c.clearRect(0,0,w,hh);c.save();c.scale(1,.5);const g=c.createRadialGradient(128,128,20,128,128,126);g.addColorStop(0,'rgba(255,60,40,1)');g.addColorStop(.38,'rgba(255,40,34,1)');g.addColorStop(.58,'rgba(255,26,20,.62)');g.addColorStop(.8,'rgba(255,18,12,.2)');g.addColorStop(1,'rgba(255,20,10,0)');c.fillStyle=g;c.fillRect(0,0,256,256);c.restore()}),hx0=hx(0),hx1=hx(1);
    [.375,.125,-.125,-.375].forEach((zc,i)=>{const y0=2.192,[p,n]=mD(zc,y0);
      /* 燈座立在底板上，離罩子還有一段，轉動時看得出在裡面 */
      one([[-.108,0],[-.082,-.041],[.082,-.041],[.108,0],[.082,.041],[-.082,.041]].map(([a,b])=>[zc+a,y0+b]),mW,M.black,{d0:.0185,d:.016,b:.003,r:.004,g:.03});
      {const m=std('#8c8c8c',.5,1,{map:hx0,alphaTest:.5});stick(m,.2,.07,zc,y0,mW,1,.036)}
      /* 亮的那層也在裡面，但畫在罩子之後，光才透得出來；外圍一小圈紅 */
      const on=(w,hh,off,tx,pw,ro,sz)=>{const o=stick(new T.MeshBasicMaterial(),w,hh,zc,y0,mW,1,off);o.renderOrder=ro;lamp(i,o,sz?'#ff2a10':RED,'#000000',sz||0,sz?[p[0]+n[0]*.05,p[1]+n[1]*.05,zc]:0);const q=L.at(-1);q.rd=false;q.pw=pw;q.dim=.45;q.mv=true;Object.assign(q.m,{roughness:1,transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:tx,emissiveMap:tx,toneMapped:false});q.m.emissive.set('#ffffff')};
      on(.36,.17,.0362,gl,.8,2);on(.2,.07,.0366,hx1,1,3,.4)});
    for(const[z,y]of[[.225,2.296],[-.225,2.296],[.555,2.222],[-.555,2.222]])one(disc2(z,y,.0065,16),mD,M.chrome,{d0:.001,d:.004,b:.002,r:0,g:.02});
    for(const z of[-.32,0,.32])one(disc2(z,2.107,.0075,16),mD,M.chrome,{d0:.001,d:.004,b:.002,r:0,g:.02});
    const wt=(t,c2,h,z,y,o)=>{const[m,k]=decalM(t,c2,o);stick(m,h*k*1.38,h,z,y,mW,-1)};wt('松山媽祖','#c3141b',.112,-.105,1.985,{sp:.18});stick(picM(dT),.185,.134,.47,1.985,mW,-1);wt('八德91','#f0b41c',.05,.5,1.808)}
  plate('BQK-2760',SF.xf(.47,0)+.034,.47,0);plate('BQK-2760',SF.xb(.957,-.38)-.016,.957,-.38,-1);
  /* ── 車尾：對開門 ── */
  two([[.018,1.305],[.02,1.865],[.03,1.9],[.56,1.9],[.645,1.84],[.7,1.4],[.655,1.33],[.56,1.305]],mR,M.trim,{d0:.001,r:[.02,.02,.02,.05,.08,.06,.05,.04],g:.04});two([[.05,1.34],[.05,1.87],[.55,1.87],[.615,1.82],[.665,1.42],[.625,1.36],[.55,1.34]],mR,M.glass,{d0:.002,r:.05,g:.05});
  const rl=(P,w=.006)=>two(ribb(P.flatMap((p,i,a)=>i?[[(p[0]+a[i-1][0])/2,(p[1]+a[i-1][1])/2],p]:[p]),w),mR,ln,{d0:.0009,r:0,g:.04});one([[-.003,.58],[.003,.58],[.003,2.39],[-.003,2.39]],mR,ln,{d0:.0009,r:0,g:.05});rl([[.76,.58],[.77,.8],[.772,1.1],[.765,1.25],[.7,1.7],[.655,2.0],[.57,2.36]]);
  const at=(z,y,o)=>{const[p,n]=mR(z,y);return p.map((v,i)=>v+n[i]*o)};
  both(s=>{const Y=2.14,n=mR(.43,Y)[1],ang=Math.atan2(-n[1],-n[0]);const b=box(.03,.1,.25,M.black,...at(s*.43,Y,.012),.01);b.rotation.z=-Math.atan2(n[1],-n[0]);const o=box(.045,.078,.215,M.red,...at(s*.43,Y,.034),.014);o.rotation.z=b.rotation.z;lamp('I',o,RED,'#a5141a',.5,at(s*.43,Y,.1));
    rod(at(s*.13,1.2,.03),at(s*.05,1.32,.035),.012,M.black);rod(at(s*.05,1.32,.035),at(s*.03,1.8,.03),.009,M.black);cyl(.02,.03,M.black,...at(s*.13,1.2,.015),'x');
    for(const y of[.72,1.36])pod(s,-2.515,y,.1,.055,.02,M.white,0,.008)});
  {const t=canvasTex(1024,360,(c,w,h)=>{const m=w/2;for(const s of[-1,1]){c.save();c.beginPath();c.rect(s<0?0:m,0,m,h);c.clip();c.translate(m,0);c.scale(s,1);for(let i=-4;i<7;i++){c.fillStyle=i&1?'#b5151c':'#dcf000';const x=i*132-36;c.beginPath();c.moveTo(x,0);c.lineTo(x+132,0);c.lineTo(x+492,h);c.lineTo(x+360,h);c.fill()}c.restore()}c.clearRect(0,0,m,140)}),m=picM(t);m.emissive=new T.Color('#fff');m.emissiveMap=t;m.emissiveIntensity=.1;stick(m,1.4,.5,0,.86,mR,1,.0016)}
  one([[-.62,1.045],[-.12,1.045],[-.12,1.1],[-.62,1.1]],mR,M.black,{d0:.002,d:.02,b:.006,r:.012});one([[-.58,.885],[-.18,.885],[-.18,1.03],[-.58,1.03]],mR,M.frost,{d0:.002,d:.004,b:.001,r:.01});
  one(disc2(.02,1.02,.055,40),mR,M.chrome,{d0:.002,d:.012,b:.005,r:0,g:.02});one(disc2(.02,1.02,.042,40),mR,M.bowl,{d0:.0135,d:.001,b:0,r:0,g:.02});
  box(.06,.06,.08,M.black,...at(0,1.965,.025),.02);{const b=at(0,2.4,.0);box(.03,.02,.3,M.red,b[0]-.004,b[1],0,.006)}
  for(const[q,z]of[['seal1',.17],['seal2',-.17]])stick(picM(inkTex(q,'#c3141b')[0]),.17,.17,z,2.13,mR,1);
  const rt=(t,h,y,z,c)=>{const[m,k]=decalM(t,c);stick(m,h*k,h,z,y,mR,1)};rt('八德91',.078,1.8,-.42,'#f0b41c');rt('松山媽祖',.074,1.79,.395,'#d01a20');stick(picM(dT),.115,.115,.125,1.79,mR,1);
  const{A:Q,H,mp0}=rearBumper(M.char,.535,.068,M.line);two([Q.X(-2.19,.395),Q.X(-2.5,.395),Q.X(-2.49,.5),Q.X(-2.185,.5)],Q.mp,M.crim,{d0:.004,r:.004,g:.02,h:H});two([[Q.Zb(.42,.37)[0],.35],[Q.Zb(.8,.37)[0],.35],[Q.Zb(.8,.37)[0],.382],[Q.Zb(.42,.37)[0],.382]],Q.mp,M.redF,{d0:.0042,r:.008,g:.02,h:H});
  Q.mp=mp0;tailLamp(Q,'#d9a9a4');
  both(s=>{wheel(Fx,s*.8,r,.22,'steel');wheel(Bx,s*.8,r,.22,'steel')});SF=null;
  return{cx:-.05,cy:1.25,R:2.9,H:2.7,pool:[-.2,-1.45]}
}

/* ══ 皮卡車 ══ 尺寸從祥祥給的正側面照量的（軸距 3.085 公尺），塗裝照他的設計圖。廠牌字樣和卡通神像不做 */
const PK={F:1.66,B:-1.425,A:.47,Y:.39};
/* 車頭的稜面：a 是離正中央多遠、y 是高度、深度從正面照反推。C 是俯視的弧度，V 是每個折點凸多少，T 是三角面 */
const FACE={"C":[[0,2.611],[0.15,2.609],[0.3,2.602],[0.42,2.588],[0.517,2.566],[0.6,2.508],[0.7,2.402],[0.79,2.28],[0.875,2.12],[1.0,1.75]],"V":[[0.0,1.25,-0.023],[0.25,1.25,-0.024],[0.47,1.25,-0.027],[0.6,1.25,-0.085],[0.72,1.25,-0.17],[0.8,1.25,-0.25],[0.88,1.25,-0.34],[1.0,1.25,-0.4],[0.0,1.11,-0.023],[0.25,1.11,-0.024],[0.47,1.11,-0.027],[0.6,1.11,-0.07],[0.72,1.11,-0.128],[0.8,1.11,-0.179],[0.88,1.11,-0.24],[1.0,1.11,-0.3],[0.0,1.005,-0.019],[0.25,1.005,-0.019],[0.47,1.005,-0.021],[0.6,1.005,-0.045],[0.72,1.005,-0.074],[0.8,1.005,-0.098],[0.88,1.005,-0.12],[1.0,1.005,-0.15],[0.0,0.988,-0.002],[0.25,0.988,-0.002],[0.47,0.988,-0.003],[0.6,0.988,-0.016],[0.72,0.988,-0.03],[0.8,0.988,-0.042],[0.88,0.988,-0.055],[1.0,0.988,-0.06],[0.0,0.905,-0.008],[0.25,0.905,-0.008],[0.47,0.905,-0.008],[0.517,0.905,-0.008],[0.6,0.905,-0.022],[0.7,0.905,-0.033],[0.8,0.905,-0.03],[0.875,0.905,-0.02],[1.0,0.905,0.0],[0.0,0.84,-0.014],[0.12,0.84,-0.014],[0.25,0.84,-0.014],[0.36,0.84,-0.014],[0.44,0.84,-0.014],[0.47,0.84,-0.014],[0.517,0.84,-0.015],[0.56,0.84,-0.02],[0.0,0.818,0.042],[0.12,0.818,0.042],[0.25,0.818,0.042],[0.36,0.818,0.042],[0.44,0.818,0.042],[0.48,0.818,0.043],[0.517,0.818,0.044],[0.565,0.818,0.041],[0.603,0.845,-0.026],[0.7,0.783,-0.034],[0.8,0.718,-0.022],[0.875,0.72,0.0],[1.0,0.72,0.0],[0.612,0.824,0.036],[0.7,0.763,0.036],[0.795,0.695,0.032],[0.0,0.765,0.055],[0.12,0.765,0.055],[0.25,0.765,0.055],[0.36,0.765,0.055],[0.477,0.738,0.061],[0.443,0.765,0.055],[0.51,0.712,0.066],[0.585,0.655,0.076],[0.62,0.622,0.08],[0.657,0.59,0.086],[0.719,0.612,0.09],[0.82,0.665,0.05],[0.875,0.665,0.002],[1.0,0.6,0.0],[0.0,0.655,0.058],[0.25,0.655,0.058],[0.43,0.651,0.06],[0.0,0.566,0.062],[0.25,0.566,0.062],[0.348,0.57,0.063],[0.455,0.57,0.072],[0.515,0.545,0.078],[0.0,0.488,0.034],[0.25,0.488,0.034],[0.455,0.488,0.038],[0.606,0.49,0.058],[0.657,0.49,0.05],[0.719,0.49,0.03],[0.8,0.49,-0.01],[0.875,0.49,0.0],[1.0,0.49,0.0],[0.0,0.405,-0.04],[0.25,0.405,-0.04],[0.455,0.405,-0.032],[0.58,0.405,0.01],[0.657,0.405,0.018],[0.719,0.405,0.014],[0.8,0.405,-0.004],[0.875,0.405,-0.01],[1.0,0.405,0.0],[0.0,0.3,-0.12],[0.25,0.3,-0.12],[0.455,0.3,-0.11],[0.58,0.3,-0.06],[0.657,0.3,-0.05],[0.719,0.3,-0.04],[0.8,0.3,-0.035],[0.875,0.3,-0.03],[1.0,0.3,0.0]],"T":[[40,30,39],[44,26,25],[54,70,69],[70,81,69],[81,70,68],[33,44,25],[79,66,65],[81,84,85],[89,98,99],[90,89,99],[84,89,85],[27,36,37],[89,86,85],[86,89,90],[81,71,69],[86,72,85],[72,81,85],[72,71,81],[38,60,39],[60,38,59],[31,30,40],[33,43,44],[70,53,68],[53,52,68],[53,70,54],[53,54,46],[45,53,46],[80,66,79],[84,80,83],[80,81,68],[80,84,81],[88,84,83],[88,89,84],[57,62,37],[36,57,37],[34,45,46],[45,34,44],[34,26,44],[100,90,99],[74,92,75],[73,74,75],[73,72,86],[74,73,90],[73,86,90],[76,60,59],[95,78,94],[58,38,37],[38,58,59],[62,58,37],[41,42,32],[42,24,32],[24,42,25],[42,33,25],[42,43,33],[80,67,66],[67,80,68],[57,56,62],[56,72,62],[72,56,71],[26,35,27],[35,36,27],[34,35,26],[100,91,90],[91,74,90],[91,92,74],[92,93,75],[93,76,75],[76,93,94],[76,64,75],[64,76,59],[76,77,60],[60,77,61],[77,78,61],[77,76,94],[78,77,94],[72,63,62],[63,58,62],[73,63,72],[63,73,75],[64,63,75],[58,63,59],[63,64,59],[28,27,37],[38,28,37],[54,47,46],[29,28,38],[30,29,39],[29,38,39],[55,47,54],[55,54,69],[71,55,69],[56,55,71],[48,56,57],[47,48,35],[48,55,56],[55,48,47],[48,57,36],[35,48,36],[10,3,2],[3,10,11],[108,98,107],[98,108,99],[98,106,107],[98,97,106],[106,96,105],[97,96,106],[40,60,61],[60,40,39],[5,14,6],[14,5,13],[6,14,7],[14,15,7],[3,12,4],[12,3,11],[12,5,4],[5,12,13],[10,18,11],[18,19,11],[19,18,27],[18,26,27],[26,18,25],[18,17,25],[43,52,44],[52,43,51],[52,53,44],[53,45,44],[17,24,25],[24,17,16],[80,79,82],[80,82,83],[9,1,0],[8,9,0],[9,8,16],[17,9,16],[1,9,2],[9,10,2],[9,18,10],[18,9,17],[87,88,82],[82,88,83],[88,96,97],[88,87,96],[98,88,97],[89,88,98],[108,100,99],[109,100,108],[100,109,110],[101,100,110],[22,31,23],[31,22,30],[15,22,23],[14,22,15],[20,12,11],[19,20,11],[66,49,65],[49,66,50],[49,42,41],[42,49,50],[43,42,51],[42,50,51],[66,67,50],[50,67,51],[67,52,51],[52,67,68],[104,112,113],[104,103,112],[103,104,94],[104,95,94],[91,100,101],[92,91,101],[28,19,27],[28,20,19],[21,14,13],[21,22,14],[12,21,13],[20,21,12],[47,35,34],[47,34,46],[102,101,110],[111,102,110],[103,102,112],[102,111,112],[102,92,101],[102,93,92],[102,103,94],[93,102,94],[28,29,20],[29,21,20],[22,29,30],[21,29,22]]};
const faceMap=()=>{const S=.005,na=203,ny=192,C=mono(FACE.C),g=new Float32Array(na*ny).fill(NaN),V=FACE.V;
  for(const[i,j,k]of FACE.T){const A=V[i],B=V[j],D=V[k],d=(B[1]-D[1])*(A[0]-D[0])+(D[0]-B[0])*(A[1]-D[1]);if(Math.abs(d)<1e-9)continue;const r=n=>[Math.min(A[n],B[n],D[n]),Math.max(A[n],B[n],D[n])],[a0,a1]=r(0),[y0,y1]=r(1);
    for(let q=Math.max(0,Math.ceil((y0-.3)/S-1e-6));q<ny&&.3+q*S<=y1+1e-6;q++)for(let p=Math.max(0,Math.ceil(a0/S-1e-6));p<na&&p*S<=a1+1e-6;p++){const a=p*S,y=.3+q*S,u=((B[1]-D[1])*(a-D[0])+(D[0]-B[0])*(y-D[1]))/d,v=((D[1]-A[1])*(a-D[0])+(A[0]-D[0])*(y-D[1]))/d,w=1-u-v;if(u>-1e-6&&v>-1e-6&&w>-1e-6)g[q*na+p]=C(a)+u*A[2]+v*B[2]+w*D[2]}}
  for(let q=0;q<ny;q++)for(let p=0;p<na;p++)if(isNaN(g[q*na+p]))g[q*na+p]=p?g[q*na+p-1]:q?g[(q-1)*na]:2.6;
  const K=[.06,.24,.4,.24,.06],at=(h,p,q)=>h[Math.max(0,Math.min(ny-1,q))*na+Math.min(na-1,Math.abs(p))];let h=g;for(let n=0;n<1;n++){const a=new Float32Array(na*ny),b=new Float32Array(na*ny);for(let q=0;q<ny;q++)for(let p=0;p<na;p++)a[q*na+p]=K.reduce((s,k,i)=>s+k*at(h,p+i-2,q),0);for(let q=0;q<ny;q++)for(let p=0;p<na;p++)b[q*na+p]=K.reduce((s,k,i)=>s+k*at(a,p,q+i-2),0);h=b}
  /* 雙三次內插，權重一次算好；g 有給就順便回傳兩個方向的斜率 */
  const M=na+3,Q=new Float64Array(M*(ny+3));for(let q=-1;q<ny+2;q++)for(let p=-1;p<na+2;p++)Q[(q+1)*M+p+1]=at(h,p,q);const wa=[0,0,0,0],wb=[0,0,0,0],da=[0,0,0,0],db=[0,0,0,0],wt=(w,t)=>{const u=t*t,v=u*t;w[0]=.5*(-t+2*u-v);w[1]=1+.5*(-5*u+3*v);w[2]=.5*(t+4*u-3*v);w[3]=.5*(v-u)},dt=(w,t)=>{const u=t*t;w[0]=.5*(-1+4*t-3*u);w[1]=.5*(-10*t+9*u);w[2]=.5*(1+8*t-9*u);w[3]=.5*(3*u-2*t)};
  return(a,y,g)=>{const u=Math.min(a/S,na-2.001),v=Math.max(0,Math.min((y-.3)/S,ny-1.001)),p=u|0,q=v|0;wt(wa,u-p);wt(wb,v-q);if(g){dt(da,u-p);dt(db,v-q)}let s=0,ga=0,gb=0,o=q*M+p;for(let j=0;j<4;j++,o+=M){const A=Q[o],B=Q[o+1],C=Q[o+2],D=Q[o+3],r=A*wa[0]+B*wa[1]+C*wa[2]+D*wa[3];s+=r*wb[j];if(g){ga+=(A*da[0]+B*da[1]+C*da[2]+D*da[3])*wb[j];gb+=r*db[j]}}if(g){g[0]=ga/S;g[1]=gb/S}return s}};
const pickSurf=()=>{const NO=[[2.1,.35],[2.3,.362],[2.45,.38],[2.58,.392],[2.67,.41],[2.71,.48],[2.73,.6],[2.735,.75],[2.73,.9],[2.71,1.0],[2.665,1.056],[2.6,1.092],[2.52,1.136],[2.4,1.186],[2.22,1.224],[2.05,1.247],[1.85,1.268],[1.65,1.284],[1.5,1.288],[1.39,1.297],[1.305,1.322]],
    CAB=[[1.235,1.378],[1.125,1.458],[1.005,1.53],[.875,1.604],[.735,1.672],[.57,1.73],[.385,1.768],[.08,1.789],[-.25,1.794],[-.55,1.786],[-.71,1.77],[-.785,1.735],[-.822,1.66],[-.847,1.52],[-.864,1.4],[-.884,1.33],[-.93,1.308]],
    BED=[[-1.05,1.305],[-1.5,1.309],[-2.0,1.315],[-2.4,1.318],[-2.555,1.31],[-2.605,1.28],[-2.626,1.2],[-2.636,1.05],[-2.637,.9],[-2.632,.78],[-2.624,.65],[-2.6,.54],[-2.54,.478],[-2.4,.452],[-2.2,.445]];
  const WS0=mono([[.3,.835],[.42,.862],[.5,.882],[.6,.898],[.75,.911],[.95,.918],[1.08,.916],[1.18,.903],[1.25,.872],[1.31,.836],[1.4,.8],[1.5,.764],[1.6,.72],[1.7,.672],[1.8,.625]]),KB0=mono([[.3,.13],[.6,.115],[1.0,.11],[1.2,.1],[1.34,.06],[1.6,.05],[1.85,.07]]);
  const t0=(f,a,b,n=1400)=>{const t=new Float64Array(n+2),k=n/(b-a);for(let i=0;i<n+2;i++)t[i]=f(a+i/k);return x=>{const u=x<=a?0:x>=b?n:(x-a)*k,i=u|0;return t[i]+(t[i+1]-t[i])*(u-i)}},WS=t0(WS0,.3,1.85),KB=t0(KB0,.3,1.85);const bulge=(x,y)=>{if(y>1.07)return 0;let e=0;for(const c of[PK.F,PK.B]){const q=Math.hypot(x-c,y-PK.Y),t=1-(q-PK.A)/.2;if(t>0){const s=Math.min(1,t);e=Math.max(e,s*s*(3-2*s))}}return e*.006};
  const GR=[0,0],FX=faceMap(),tb=(f,a,b,n=1400)=>{const t=new Float64Array(n+2),k=n/(b-a);for(let i=0;i<n+2;i++)t[i]=f(a+i/k);return x=>{const u=x<=a?0:x>=b?n:(x-a)*k,i=u|0;return t[i]+(t[i+1]-t[i])*(u-i)}},/* 常用的曲線先算成表，載入才快 */HE=tb(mono(Array.from({length:21},(_,i)=>[i*.045,FX(i*.045,1.11)])),0,.9),PH=tb(mono([[1.235,1.36],[1.305,1.322],[1.39,1.297],[1.5,1.288],[1.65,1.284],[1.85,1.268],[2.05,1.247],[2.22,1.224],[2.4,1.186],[2.52,1.136],[2.6,1.092]]),1.235,2.6),ET=tb(mono([[1.25,1.243],[1.5,1.219],[1.8,1.192],[2.0,1.174],[2.09,1.166]]),1.25,2.09),MY=tb(mono([[.8,0],[.95,.012],[1.05,.07],[1.15,.1],[1.25,.108],[1.5,.108]]),.8,1.5);const WC=mono([[1.2,.806],[1.33,.766],[1.42,.736],[1.53,.701],[1.6,.677],[1.67,.653],[1.73,.632],[1.85,.588]]),DW=tb(y=>Math.max(0,WS0(y)-WC(y)),1.2,1.85),XP=tb(mono([[1.2,1.5],[1.322,1.305],[1.378,1.235],[1.458,1.125],[1.53,1.005],[1.604,.875],[1.672,.735],[1.73,.57],[1.768,.385],[1.8,.2],[1.85,0]]),1.2,1.85);const W=(x,y)=>{const d1=sm(1.1,1.95,x)*MY(y),d2=y<1.2?0:DW(y)*sm(-.62,-.02,x-XP(y))*sm(1.2,1.345,y);let t=d1+d2*(1-d1/.11)-.032*sm(-.86,-.89,x)*sm(1.17,1.31,y);if(x>1.5)t+=.05*Math.pow((x-1.5)/1.1,2.2);if(x<-2.1)t+=.035*Math.pow((-2.1-x)/.5,2);
    return WS(y)-t+bulge(x,y)-.005*sm(-.004,.008,y-(1.115+(x+.3)*-.012))*sm(-2.5,-2.3,x)+.004*Math.exp(-(((y-.64)/.05)**2))*(x<1.1&&x>-.8?1:0)};
  const R=(x,y)=>{if(x<-.9)return x<-2.3?.05+.05*sm(-2.3,-2.55,x):.05;return(.07+.015*sm(1.4,1.62,y))*(1-.6*sm(-.5,-.15,y<1.2?-1:x-XP(y))*sm(1.26,1.42,y))*(1-.5*sm(1.65,2.0,x)*sm(.98,1.06,y))};
  return vanSurf(false,{P:[...NO,...CAB,...BED],W,R,bend:(x,y,q)=>{const a=Math.sqrt(q);if(x<=1.25&&x<.7)return[x>-.05?x+KB(y)*q*sm(-.05,.7,x):x<-2.2?x-.035*q:x<-.5&&x>-.95&&y>1.33?x-.05*q:x,y+.04*q*sm(1.45,1.7,y)];
      const e=HE(Math.min(a,.9)),w=sm(1.25,e,x),x1=x+KB(1.2)*q*(1-w)+(2.588-e)*w; /* 引擎蓋前緣跟著大燈往後掃、外側抬高；中間凹下去，兩邊兩道稜 */
      return[x+KB(y)*q*(1-w)+(2.588-e)*w*sm(.97,1.05,y),y+.04*q*sm(1.45,1.7,y)+sm(.72-.3*sm(1.2,1.75,x),.88-.02*sm(1.2,1.75,x),a)*(PH(Math.max(1.3,Math.min(2.6,x1)))-ET(Math.max(1.25,Math.min(2.09,x))))*(sm(1.0,1.08,y)-sm(1.3,1.4,y))*sm(.7,1.25,x)+.022*(1-sm(.26,.42,a))*sm(1.15,1.8,x)*(1-sm(2.31,2.39,x))*sm(1.1,1.16,y)+.045*sm(.46,.57,a)*(1-sm(.5,.62,y))*sm(1.9,2.2,x)]},
    front:(x,y,a)=>{if(x<1.6)return -1;const X=FX(a,y,GR);if(x<X-.12)return x-X;return(x-X)/Math.sqrt(1+GR[0]*GR[0]+GR[1]*GR[1])}})};
const pA=(c,y0,y1,R=PK.A,n=56)=>{const a=Math.PI-Math.asin((y0-PK.Y)/R),b=Math.asin((y1-PK.Y)/R);return Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return[c+R*Math.cos(t),PK.Y+R*Math.sin(t)]})}; /* 從車尾那側繞到車頭那側 */
function pickShell(mat){const{prof,W,R,hit}=SF,Y1=1.83,P=[[-2.7,.47],...pA(PK.B,.47,.49),...pA(PK.F,.49,.36),[2.7,.36],[2.7,Y1],[-2.7,Y1]],gx=[],gy=[];
  for(let x=-2.68;x<2.7;){gx.push(x);const e=Math.min(...[PK.F,PK.B].map(c=>Math.abs(x-c)));x+=x>2||x<-2.35?.018:x<-.7&&x>-1?.01:x>.2&&x<1.35?.014:e<.62?.016:.03}for(let y=.38;y<Y1;){gy.push(y);y+=y<.96?.02:y>1.06&&y<1.15?.008:y>1.24&&y<1.34?.009:y>1.66?.01:y>1.34?.014:.025}
  two(P,mS,mat,{r:0,d0:0,g:.02,gx,gy,keep:(i,p,n)=>n[i*3+2]>.34&&p[i*3+2]>(p[i*3]>2.14?.87:p[i*3]>2.02?.74:.1)&&!(p[i*3]>2.05&&p[i*3+1]<.489)}).forEach(o=>o.castShadow=true);
  const sheet=(fn,us,vs,ok,mt=mat)=>{const V=[],N=[],ix=[],nu=us.length,nv=vs.length,g=[];for(const v of vs)for(const u of us){const p=fn(u,v),n=p&&Math.abs(SF.f(...p))<.002?SF.N(...p):null;g.push(!!n&&ok(n,p));V.push(...(p||[0,0,0]));N.push(...(n||[1,0,0]))}
    for(let j=0;j<nv-1;j++)for(let i=0;i<nu-1;i++){const a=j*nu+i,b=a+1,c=a+nu,d=c+1;if(g[a]&&g[b]&&g[c]&&g[d])ix.push(a,b,d,a,d,c)}
    {let s=0;const v=i=>new T.Vector3().fromArray(V,i*3);for(let i=0;i<ix.length;i+=3*97){const a=v(ix[i]);s+=v(ix[i+1]).sub(a).cross(v(ix[i+2]).sub(a)).dot(new T.Vector3().fromArray(N,ix[i]*3))}if(s<0)for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}}
    const G0=new T.BufferGeometry();G0.setAttribute('position',new T.Float32BufferAttribute(V,3));G0.setAttribute('normal',new T.Float32BufferAttribute(N,3));G0.setIndex(ix);add(G0,mt)},lin=(a,b,s)=>{const n=Math.round((b-a)/s);return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)};
  sheet((z,y)=>[SF.xf(y,z),y,z],lin(-.9,.9,.0075),lin(.348,.4905,.0075),n=>n[0]>.13,M.clad);sheet((z,y)=>[SF.xf(y,z),y,z],lin(-.9,.9,.0075),lin(.4905,1.27,.0075),(n,p)=>n[0]>.04&&(p[1]<1.19||p[0]>1.6)&&Math.hypot(p[0]-PK.F,p[1]-PK.Y)>PK.A+.004);
  for(const[ZS,XS]of[[lin(-.888,.888,.012),lin(-.72,1.95,.012)],[lin(-.84,.84,.007),lin(1.938,2.6,.005)]])sheet((z,x)=>{const y0=x>1.9?1.025:.7;return SF.f(x,y0,z)<0?[x,y0+SF.hit([x,y0,z],[0,1,0],0,1.25),z]:null},ZS,XS,(n,p)=>n[1]>(p[0]>1.9&&p[1]<1.1?.6:.2)&&(Math.abs(p[2])<.84||Math.abs(n[2])<.62));
  sheet((z,y)=>[SF.xf(y,z),y,z],lin(-.84,.84,.012),lin(1.2,1.8,.01),n=>n[0]>.25&&n[1]<.6);
  const Ls=[0];for(let i=1;i<prof.length;i++)Ls.push(Ls[i-1]+Math.hypot(prof[i][0]-prof[i-1][0],prof[i][1]-prof[i-1][1]));const nr=prof.map((p,i)=>{let a=i,b=i;while(a>0&&Ls[i]-Ls[a]<.05)a--;while(b<prof.length-1&&Ls[b]-Ls[i]<.05)b++;const d=[prof[b][0]-prof[a][0],prof[b][1]-prof[a][1]],l=Math.hypot(...d);return[d[1]/l,-d[0]/l]});
  const sel=[];let last=-1;prof.forEach((p,i)=>{if(p[0]>-.66||p[1]<.44)return;if(last<0||Ls[i]-last>.014||i===prof.length-1){sel.push(i);last=Ls[i]}});
  const V=[],N=[],ix=[],nu=16,nf=16,M0=nu+nf;sel.forEach(i=>{const[x,y]=prof[i],n=nr[i],w=W(x,y),r=Math.min(R(x,y),w*.4),dn=.2;for(let j=-M0;j<=M0;j++){const k=Math.abs(j),z=Math.sign(j)*(k<=nu?(w-r)*k/nu:(w-r)+r*Math.sin((k-nu)/nf*1.5)),v=Math.max(0,Math.abs(z)-(w-r)),a=r-Math.sqrt(Math.max(0,r*r-v*v)),q=z*z,X=x-n[0]*a,Y=y-n[1]*a;let p=[X,Y,z];for(let u=0;u<6;u++){const[bx,by]=SF.bend(p[0],p[1],q);p=[X-(bx-p[0]),Y-(by-p[1]),z]}for(let u=0;u<3;u++){const d=SF.f(...p),m=SF.N(...p);p=p.map((c,k)=>c-m[k]*d)}V.push(...p);N.push(...SF.N(...p))}});
  const q=2*M0+1;for(let i=0;i<sel.length-1;i++)for(let j=0;j<q-1;j++){const a=i*q+j;ix.push(a,a+q,a+1,a+1,a+q,a+q+1)}
  {let s=0;const v=i=>new T.Vector3().fromArray(V,i*3);for(let i=0;i<ix.length;i+=999){const a=v(ix[i]);s+=v(ix[i+1]).sub(a).cross(v(ix[i+2]).sub(a)).dot(new T.Vector3().fromArray(N,ix[i]*3))}if(s<0)for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(ix);add(g,mat);
  /* 輪拱內襯 */
  for(const c of[PK.F,PK.B]){const A=pA(c,.42,.42,PK.A-.002,64),v=[],i2=[];A.forEach(([x,y])=>{const z=SF.zs(x,y);v.push(x,y,z+.006,x,y,.42)});for(let i=0;i<A.length-1;i++){const a=i*2;i2.push(a,a+2,a+1,a+1,a+2,a+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(i2);g.computeVertexNormals();const h=g.clone(),p=h.attributes.position;for(let n=0;n<p.count;n++)p.setZ(n,-p.getZ(n));h.computeVertexNormals();for(const o of[g,h])add(o,M.liner).castShadow=false;
    both(s=>{const S=new T.Shape(),r=PK.A+.01,a=Math.asin((.46-PK.Y)/r);S.absarc(0,0,r,a,Math.PI-a,false);S.closePath();const o=add(new T.ShapeGeometry(S,40),M.liner,c,PK.Y,s*.5);if(s<0)o.rotation.y=Math.PI;o.castShadow=false})}}
/* 六支 Y 字輻、全黑 */
function wheelP(x,z){const r=.388,w=.265,s=Math.sign(z),h=w/2,g=new T.Group();g.userData.wheel=1;g.position.set(x,r,z);G.add(g);const R=r*.585,A=(a,m,Z=0)=>{const o=add(a,m,0,0,Z,g);return o};
  const t=new T.LatheGeometry([[R,-h*.8],[r*.86,-h*.98],[r*.95,-h*.92],[r,-h*.66],[r,h*.66],[r*.95,h*.92],[r*.86,h*.98],[R,h*.8]].map(p=>new T.Vector2(...p)),64);t.rotateX(Math.PI/2);A(toCreasedNormals(t,.5),M.rubber);
  for(let i=0;i<48;i++){const a=i/48*6.2832,b=box(.026,.012,w*.34,M.rubber,Math.cos(a)*(r-.0035),Math.sin(a)*(r-.0035),(i%2?1:-1)*w*.2,0,g);b.rotation.z=a+Math.PI/2}
  const k=new T.LatheGeometry([[0,h*.3],[R*.7,h*.24],[R*.9,h*.5],[R*.95,h*.82],[R*1.02,h*.84]].map(p=>new T.Vector2(...p)),64);k.rotateX(Math.PI/2);if(s<0)k.rotateY(Math.PI);const km=M.black.clone();km.side=T.DoubleSide;km.roughness=.5;A(toCreasedNormals(k,.4),km);
  const ex=P=>{const e=new T.ExtrudeGeometry(rpoly(P,.006),{depth:.02,bevelEnabled:true,bevelThickness:.007,bevelSize:.006,bevelSegments:3});return e},put=(e,a)=>{e.rotateZ(a);if(s<0)e.rotateY(Math.PI);A(e,M.rimK,s*h*.56)};
  for(let i=0;i<6;i++){const a=i/6*6.2832+.52;put(ex([[R*.1,-R*.1],[R*.56,-R*.085],[R*.56,R*.085],[R*.1,R*.1]]),a);for(const q of[1,-1])put(ex([[R*.5,q*-R*.03],[R*.56,q*R*.085],[R*.9,q*R*.36],[R*.965,q*R*.2],[R*.66,q*R*.02]]),a);put(ex([[R*.86,-R*.09],[R*.97,-R*.1],[R*.97,R*.1],[R*.86,R*.09]]),a+.5236)}
  const c=add(new T.CylinderGeometry(R*.17,R*.21,.035,32),M.rimK,0,0,s*h*.78,g);c.rotation.x=s*Math.PI/2;for(let i=0;i<6;i++){const a=i/6*6.2832+1.04;cyl(R*.045,.02,M.chrome,Math.cos(a)*R*.3,Math.sin(a)*R*.3,s*h*.78,'z',R*.045,6,g)}}
/* 新式長條 LED 警燈：跟消防車同一款 */
function ledBar(X,Y,W,D,n){const st=(w,d,r=.1)=>{const P=[];for(const[sx,sz]of[[1,1],[-1,1],[-1,-1],[1,-1]])for(let k=0;k<=6;k++){const a=k/6*Math.PI/2,c=sx*sz>0?[Math.cos(a),Math.sin(a)]:[Math.sin(a),Math.cos(a)];P.push([sx*(d-r*(1-c[0])),sz*(w-r*(1-c[1]))])}return P.reverse()};
  slabY(st(W,D),Y,.022,M.black,X,.005);slabY(st(W-.03,D-.03,.08),Y+.02,.058,M.bowl,X,.002);slabY(st(W-.012,D-.012,.09),Y+.076,.014,M.black,X,.005);
  const t=bead(2),sg=(W-.1)*2/n;for(let i=0;i<n;i++){const z=W-.1-sg*(i+.5);for(const q of[1,-1]){const o=box(.016,.05,sg-.024,M.red,X+q*(D-.026),Y+.049,z,0);lamp({i,n},o,RED,'#dfe4e8',q>0?.24:0,[X+.19,Y+.05,z],1.5);o.material.map=t;o.material.emissiveMap=bead(2,1);L.at(-1).dim=.8;o.material.roughness=.25}}
  for(const[z,i]of[[W-.04,0],[-W+.04,n-1]])for(const q of[1,0,-1]){const o=q?box(.016,.05,.095,M.red,X+q*.083,Y+.049,z-Math.sign(z)*.012,0):box(.11,.05,.016,M.red,X,Y+.049,z+Math.sign(z)*.014,0);if(q)o.rotation.y=q*Math.sign(z)*-.8;lamp({i,n},o,RED,'#dfe4e8',0,0,1.5);o.material.map=t;o.material.emissiveMap=bead(2,1);L.at(-1).dim=.8}
  slabY(st(W,D),Y+.02,.06,M.cover,X,.003).castShadow=false}
function pick(){
  if(!M.pickR){M.pickR=new T.MeshPhysicalMaterial({color:'#b50c16',roughness:.33,metalness:.28,clearcoat:1,clearcoatRoughness:.06});/* 朝下的面照到的是地面，比較暗，稜線才看得出來 */M.pickR.onBeforeCompile=q=>{q.fragmentShader=q.fragmentShader.replace('#include <opaque_fragment>','outgoingLight*=mix(.34,1.06,smoothstep(-.4,.28,inverseTransformDirection(normal,viewMatrix).y));\n#include <opaque_fragment>')}}M.rimK=M.rimK||std('#15171a',.42,.35);M.clad=M.clad||std('#2b2e32',.62,.1);M.cladL=M.cladL||std('#3b3f44',.55,.15);
  SF=SFS.pick||(SFS.pick=pickSurf());const mat=M.pickR,ln=M.line,A=arcM(1.5,1,1.35),{U,Z,X,mp}=A;pickShell(mat);
  const mir2=P=>[...P,...P.slice().reverse().filter(p=>Math.abs(p[0])>1e-6).map(([u,y])=>[-u,y])],ZZ=P=>mir2(P.map(p=>p.length===2?Z(...p):U(...p))),sl=(a,b,n,f)=>Array.from({length:n+1},(_,i)=>f(a+(b-a)*i/n)),dens=P=>P.flatMap((p,i,a)=>i?[[(p[0]+a[i-1][0])/2,(p[1]+a[i-1][1])/2],p]:[p]);
  /* ── 黑色輪拱 ── */
  const FL={[PK.F]:[[2.13,.43],[2.135,.66],[2.0,.905],[1.86,.985],[1.49,.992],[1.34,.9],[1.19,.655],[1.155,.47]],[PK.B]:[[-.875,.47],[-.905,.69],[-1.085,.95],[-1.215,1.036],[-1.655,1.046],[-1.82,.935],[-1.94,.7],[-1.945,.55]]};
  for(const c of[PK.F,PK.B]){const fr=c>0,O=fr?FL[c]:FL[c],I=pA(c,fr?.47:.55,fr?.43:.47,.462,44),P=[...O,...I],r=[...O.map((_,i)=>i===0||i===O.length-1?.004:.07),...I.map(()=>0)];
    two(P,mS,M.clad,{d0:.0005,d:.034,b:.015,r,g:.02});}
  /* ── 玻璃 ── */
  {const ws=(e,t,b)=>[...sl(-1,1,20,q=>[q*(.702-e),1.328+.012*q*q+b]),...sl(1,-1,20,q=>[q*(.588-e),1.712-.014*q*q-t])];one(ws(-.006,-.004,-.006),mW,M.trim,{d0:.0036,r:0,g:.02});one(ws(.028,.022,.045),mW,M.glass,{d0:.0054,r:0,g:.035});
    for(const z of[.44,-.26]){let o=null;for(let k=0;k<=6;k++){const[q,n]=mW(z+.28-.58*k/6,1.352+.045*k/6),e=q.map((v,i)=>v+n[i]*.014);if(o)rod(o,e,.0065,M.black);o=e}}
    const mC=(z,y)=>wN([-.4-SF.hit([-.4,y,z],[-1,0,0],0,.9),y,z]);one([[-.63,1.37],[.63,1.37],[.52,1.67],[-.52,1.67]],mC,M.trim,{d0:.001,r:.05,g:.05});one([[-.6,1.39],[.6,1.39],[.495,1.65],[-.495,1.65]],mC,M.glass,{d0:.002,r:.05,g:.05});
    two([[1.075,1.234],[1.0,1.372],[.956,1.42],[.831,1.512],[.701,1.589],[.595,1.636],[.465,1.671],[.323,1.687],[.1,1.697],[-.1,1.7],[-.527,1.7],[-.633,1.688],[-.69,1.626],[-.69,1.54],[-.574,1.31],[.1,1.276]],mS,M.trim,{d0:.0036,g:.014,r:[.01,.05,.06,.3,.3,.3,.3,.3,0,0,.1,.06,.06,.08,.03,0]});
    two([[.9,1.256],[.9,1.444],[.822,1.5],[.695,1.575],[.59,1.621],[.462,1.655],[.322,1.671],[.187,1.678],[.236,1.29]],mS,M.glass,{d0:.0054,g:.02,r:[.012,.03,.3,.3,.3,.3,.2,.014,.014]});two([[.004,1.302],[.002,1.684],[-.522,1.685],[-.522,1.323]],mS,M.glass,{d0:.0054,g:.03,r:.012});two([[-.55,1.324],[-.55,1.684],[-.624,1.674],[-.675,1.62],[-.675,1.545],[-.567,1.325]],mS,M.glass,{d0:.0054,g:.03,r:[.01,.01,.05,.05,.05,.02]});
    two(ribb(dens([[1.0,1.229],[.6,1.243],[.1,1.263],[-.3,1.277],[-.6,1.288]]),.012),mS,M.silver,{d0:.0056,d:.004,b:.0015,r:0,g:.05})}
  /* ── 縫線：引擎蓋、車門、尾斗 ── */
  {const sp=new T.CatmullRomCurve3([[1.177,1.1],[1.184,1.18],[1.176,1.248],[1.136,1.322],[1.056,1.402],[.97,1.473],[.836,1.573],[.675,1.659],[.515,1.704],[.34,1.725],[.082,1.736],[-.3,1.739],[-.6,1.739],[-.7,1.722],[-.752,1.68],[-.785,1.573],[-.803,1.384],[-.806,1.34]].map(q=>new T.Vector3(q[0],q[1],0)),false,'centripetal').getSpacedPoints(90).map(q=>[q.x,q.y]);gap(sp,mS,ln,.008)}gap(dens([[.082,1.736],[.082,1.7]]),mS,ln,.007);gap(dens([[1.177,1.1],[1.17,.8],[1.15,.58],[1.12,.505]]),mS,ln,.008);gap(dens([[1.12,.505],[.6,.502],[.1,.502],[-.4,.503],[-.69,.507]]),mS,ln,.007);gap(dens([[.106,1.27],[.106,1.2],[.1,.8],[.095,.502]]),mS,ln,.008);gap(dens([[-.69,.507],[-.76,.62],[-.8,.72],[-.82,.9],[-.82,1.2],[-.806,1.34]]),mS,ln,.008);
  gap(dens([[-.882,1.3],[-.884,1.1],[-.88,.9],[-.872,.74],[-.85,.56],[-.845,.49]]),mS,M.trim,.018);gap(dens([[1.181,1.19],[1.35,1.183],[1.55,1.172],[1.8,1.158],[1.96,1.15],[2.05,1.146]]),mS,ln,.007);gap(dens([[2.09,1.04],[2.0,.985],[1.9,.95]]),mS,ln,.006);
  /* ── 門把、後視鏡、油箱蓋 ── */
  both(s=>{for(const[x,y]of[[.295,1.13],[-.59,1.162]]){pod(s,x,y-.004,.17,.055,.006,mat,-.003,.003);pod(s,x,y,.245,.036,.034,M.black,.008,.015)}
    const X0=1.0,Y0=1.33,Z0=.928;box(.09,.05,.17,M.black,X0+.02,1.262,s*.95,.02);const sh=add(new T.SphereGeometry(1,40,28),M.glossK,X0,Y0,s*Z0),p=sh.geometry.attributes.position,e=(v,k)=>Math.sign(v)*Math.abs(v)**k;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,x<0?Math.max(-.035,e(x,.5)*.09):e(x,.7)*.11,e(y,.55)*.08*(1-.22*s*z),e(z,.55)*.122)}sh.geometry.computeVertexNormals();
    const g=add(new T.ShapeGeometry(rpoly(rect(-.1,-.058,.1,.058),.04),8),M.chrome,X0-.037,Y0,s*Z0);g.rotation.y=-Math.PI/2;box(.06,.02,.2,M.black,X0+.01,Y0-.074,s*(Z0-.03),.008)});
  {const q=outl(rect(-1.205,.985,-1.0,1.135),.03),e=add(mirG(patch(ribb([...q,q[0]],.006),mS,ln,{d0:.0009,r:0,g:.05})),ln);e.castShadow=false}
  /* ── 側踏板、擋泥板、底盤 ── */
  both(s=>{box(2.08,.055,.2,M.clad,.135,.405,s*.9,.02);box(2.02,.012,.13,M.black,.135,.436,s*.905,.004);box(2.02,.05,.1,M.dark,.135,.455,s*.82,.01);for(const[x,y]of[[1.16,.33],[-1.935,.36]])box(.018,.26,.27,M.black,x,y,s*.79,.006)});
  box(4.3,.16,1.1,M.dark,0,.42,0,.03);box(2.1,.1,1.62,M.dark,.13,.5,0,.02);box(.4,.06,1.45,M.dark,2.2,.45,0,.02);box(.5,.14,1.5,M.dark,-2.28,.53,0,.03);cyl(.05,1.5,M.dark,PK.B,.37,0,'z');cyl(.03,.3,M.charL,-2.42,.44,.52,'x');
  /* ── 車頭：上黑飾條、蜂巢水箱罩、下進氣口、銀色護板、霧燈 ── */
  const mF=(a,y)=>wN([SF.xf(y,a),y,a]),mi=P=>[...P,...P.slice().reverse().filter(p=>p[0]>1e-6).map(([a,y])=>[-a,y])]; /* 車頭正面直接用 (離中線多遠, 高度)，數字照正面照 */
  one(mi([[0,1.003],[.25,1.003],[.468,1.005],[.468,1.066],[.25,1.071],[0,1.072]]),mF,M.glossK,{d0:.0025,d:.008,b:.003,r:.004,g:.03});
  /* 蜂巢水箱罩：一條一條做，跟車身同色 */
  {const X0=.47,Y0=.845,Y1=.979,P=.104,v=.0062,H=.027,up=.0207,seg=(a,b,t=.0046)=>{const c=(p,q)=>{let[x,y]=p;if(y>Y1){const t=(Y1-y)/(q[1]-y);x+=(q[0]-x)*t;y=Y1}if(y<Y0){const t=(Y0-y)/(q[1]-y);x+=(q[0]-x)*t;y=Y0}if(Math.abs(x)>X0){const X=Math.sign(x)*X0,t=(X-x)/(q[0]-x);y+=(q[1]-y)*t;x=X}return[x,y]};if((a[1]>Y1&&b[1]>Y1)||(a[1]<Y0&&b[1]<Y0)||(a[0]>=X0&&b[0]>=X0)||(a[0]<=-X0&&b[0]<=-X0))return;const p=c(a,b),q=c(b,a);if(Math.hypot(p[0]-q[0],p[1]-q[1])<.004)return;one(ribb([p,q],t),mF,mat,{d0:.002,d:.008,b:.002,r:0,g:.03})};
    one(rect(-X0,Y0,X0,Y1),mF,M.trim,{d0:.002,r:.004,g:.03});for(let r=-1;r<7;r++)for(let c=-6;c<=6;c++){const x=c*P+(r&1?P/2:0),y=.8445+r*H;seg([x+P/2,y-v],[x+P/2,y+v],.0095);seg([x+P/2,y+v],[x,y+up]);seg([x-P/2,y+v],[x,y+up])}
    gap(dens([[.515,.987],[.512,.91],[.508,.838]]),mF,ln,.005);one(ribb([[-.508,.836],[-.25,.836],[0,.836],[.25,.836],[.508,.836]],.004),mF,ln,{d0:.0015,r:0,g:.03})}
  /* 下面整圈黑色、進氣口、銀色護板 */
  one(mi([[0,.49],[.657,.49],[.657,.366],[.56,.366],[.45,.406],[0,.406]]),mF,M.clad,{d0:.002,r:0,g:.02});
  one(mi([[0,.7646],[.443,.7646],[.588,.653],[.43,.645],[.345,.562],[0,.562]]),mF,M.clad,{d0:.0025,d:.004,b:.002,r:[0,.004,.004,0,0,0,0,0,.004,.004],g:.02});
  one(mi([[0,.757],[.42,.757],[.462,.664],[0,.664]]),mF,M.trim,{d0:.0072,r:.004,g:.025});one(mi([[0,.632],[.395,.632],[.345,.578],[0,.578]]),mF,M.trim,{d0:.0072,r:.008,g:.025});
  for(const y of[.735,.711,.687])one(mi([[0,y-.003],[.45-(y-.66)*.3,y-.003],[.45-(y-.66)*.3,y+.003],[0,y+.003]]),mF,M.cladL,{d0:.008,d:.006,b:.0015,r:0,g:.03});for(const a of[.16,.25,.34])two([[a-.0025,.667],[a+.0025,.667],[a+.0025,.754],[a-.0025,.754]],mF,M.cladL,{d0:.008,d:.004,b:.001,r:0,g:.04});
  one(mi([[0,.648],[.064,.648],[.064,.76],[0,.76]]),mF,M.clad,{d0:.008,d:.014,b:.004,r:.004,g:.03});
  one(mi([[0,.566],[.348,.57],[.43,.6515],[.587,.6565],[.659,.592],[.512,.546],[.512,.494],[.608,.412],[.582,.408],[.455,.486],[0,.486]]),mF,M.silver,{d0:.003,d:.012,b:.005,r:.003,g:.014});
  one(mi([[0,.483],[.457,.483],[.577,.411],[0,.409]]),mF,M.clad,{d0:.004,d:.006,b:.002,r:.002,g:.02});
  two([[.66,.489],[.872,.492],[.872,.366],[.60,.366],[.612,.408],[.66,.412]],mF,M.clad,{d0:.003,d:.01,b:.004,r:.006,g:.016});
  /* 霧燈 */
  two([[.657,.588],[.513,.5425],[.515,.497],[.607,.415],[.657,.418]],mF,M.clad,{d0:.004,d:.01,b:.004,r:.004,g:.016});two([[.642,.566],[.55,.537],[.55,.506],[.604,.457],[.642,.462]],mF,M.trim,{d0:.0145,r:.005,g:.016});
  two(disc2(.604,.52,.0235,28),mF,M.chrome,{d0:.0145,d:.008,b:.003,r:0,g:.02});two(disc2(.604,.52,.018,24),mF,M.lens,{d0:.022,d:.004,b:.002,r:0,g:.02}).forEach((o,i)=>{const[p,n]=mF(.604,.52);lamp('H',o,WHT,'#dfe6ea',.15,[p[0]+n[0]*.06,p[1],(i?-1:1)*(p[2]+n[2]*.06)],1.1)});
  /* 兩側黑飾，裡面一片小蜂巢 */
  {const O=[[.778,.936],[.656,.933],[.614,.860],[.797,.734]];two(O,mF,M.glossK,{d0:.0025,d:.005,b:.002,r:[.006,.01,.008,.004],g:.016});const I=inset(outl(O,0,.02).reverse().reverse(),.011);two(I,mF,M.trim,{d0:.0078,r:0,g:.016});
    const P=.046,v=.004,H=.0185,up=.0145,inP=(x,y)=>{let c=false;for(let i=0,j=I.length-1;i<I.length;j=i++){const a=I[i],b=I[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c},sg=(a,b)=>{if(a[0]>.685&&b[0]>.685&&inP(...a)&&inP(...b))two(ribb([a,b],.0035),mF,M.cladL,{d0:.0078,d:.003,b:.001,r:0,g:.04})};
    for(let r=0;r<12;r++)for(let c=0;c<4;c++){const x=.665+c*P+(r&1?P/2:0),y=.73+r*H;sg([x+P/2,y-v],[x+P/2,y+v]);sg([x+P/2,y+v],[x,y+up]);sg([x-P/2,y+v],[x,y+up])}}
  /* ── 大燈：扁長，上緣一條白光，外側往下折成粗勾 ── */
  {const O=[[.472,1.007],[.58,1.016],[.72,1.035],[.806,1.05],[.795,1.105],[.779,1.142],[.70,1.119],[.60,1.094],[.472,1.067]];two(O,mF,M.glossK,{d0:.0025,d:.004,b:.002,r:.004,g:.014});two(inset(outl(O,.004),.006),mF,M.lampIn,{d0:.0068,r:0,g:.014});
    two([[.49,1.016],[.575,1.023],[.655,1.033],[.64,1.052],[.49,1.036]],mF,M.trim,{d0:.0072,d:.003,b:.001,r:.004,g:.014});
    two([[.48,1.0515],[.60,1.0765],[.70,1.1005],[.736,1.109],[.716,1.071],[.668,1.0545],[.664,1.036],[.768,1.0495],[.764,1.1255],[.70,1.1105],[.60,1.0865],[.48,1.0605]],mF,M.chrome,{d0:.007,d:.006,b:.002,r:.002,g:.012}).forEach(o=>{lamp('H',o,WHT,'#e6ebee');L.at(-1).pw=1.0;o.material.roughness=.5});
    for(let i=0;i<5;i++)two([[.774,1.056+i*.0145],[.798-i*.0025,1.0585+i*.0145],[.797-i*.0025,1.068+i*.0145],[.774,1.0655+i*.0145]],mF,M.orangeF,{d0:.007,d:.002,b:.001,r:0,g:.03}).forEach((o,k)=>{const[p,n]=mF(.78,1.085);lamp(k?'L':'R',o,AMB,'#b5520c',i===2?.34:0,[p[0]+n[0]*.07,p[1],(k?-1:1)*(p[2]+n[2]*.07)],2)});
    two(disc2(.585,1.044,.021,32),mF,M.chrome,{d0:.008,d:.008,b:.003,r:0,g:.014});two(disc2(.585,1.044,.0165,28),mF,M.lens,{d0:.0155,d:.003,b:.0015,r:0,g:.014}).forEach((o,i)=>{const[p,n]=mF(.585,1.044);lamp('H',o,WHT,'#dfe6ea',.2,[p[0]+n[0]*.06,p[1],(i?-1:1)*(p[2]+n[2]*.06)],1.3)});
    two(O,mF,M.cover,{d0:.015,d:.001,b:0,r:.004,g:.014}).forEach(w=>{w.renderOrder=3;w.castShadow=false})}
  /* ── 引擎下護板 ── */
  {const S=rpoly([[0,.4],[.156,.397],[.2,.355],[.387,.352],[.449,.332],[.352,.232],[.14,.228],[.128,.25],[-.128,.25],[-.14,.228],[-.352,.232],[-.449,.332],[-.387,.352],[-.2,.355],[-.156,.397]],.004);for(const c of[-.105,0,.105])for(const y of[.373,.348,.323])S.holes.push(rpoly(rect(c-.038,y-.006,c+.038,y+.006),.002,new T.Path()));
    const g=new T.ExtrudeGeometry(S,{depth:.01,bevelEnabled:true,bevelThickness:.004,bevelSize:.003,bevelOffset:-.003,bevelSegments:2}),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i),y=p.getY(i),q=p.getZ(i);p.setXYZ(i,2.36+(y-.4)*1.1+q,y,-a)}g.computeVertexNormals();M.skid=M.skid||std('#9a9894',.5,.55);add(toCreasedNormals(g,.5),M.skid);box(.3,.1,.5,M.dark,2.1,.36,0,.01)}
  /* ── 尾斗：上緣黑護條、捲簾蓋、跑車桿 ── */
  const mB=(z,x)=>wN([x,SF.yt(x,z),z]);one([[-.76,-.98],[.76,-.98],[.76,-2.5],[-.76,-2.5]],mB,M.trim,{d0:.002,d:.012,b:.004,r:.02,g:.06});for(let i=0;i<17;i++)one([[-.74,-1.5-i*.058],[.74,-1.5-i*.058],[.74,-1.506-i*.058],[-.74,-1.506-i*.058]],mB,M.cladL,{d0:.0145,r:0,g:.12});
  both(s=>{const S=rpoly([[-1.36,1.3],[-1.42,1.395],[-2.36,1.412],[-2.5,1.395],[-2.57,1.325],[-2.57,1.3]],[.01,.03,.03,.05,.02,.01]),g=new T.ExtrudeGeometry(S,{depth:.085,bevelEnabled:true,bevelThickness:.012,bevelSize:.01,bevelOffset:-.01,bevelSegments:3});g.translate(0,0,-.0425);add(toCreasedNormals(g,.5),M.clad,0,0,s*.822);box(1.0,.012,.02,M.cladL,-1.93,1.372,s*.872,.004);
    /* 跑車桿側片：跟著車頂往內斜 */
    const P=[[-.84,1.752],[-1.03,1.735],[-1.43,1.425],[-1.47,1.3],[-.9,1.3],[-.872,1.5]],H=[[-.905,1.665],[-1.012,1.66],[-1.235,1.43],[-1.215,1.385],[-.925,1.36]],Q=rpoly(P,[.03,.07,.06,.01,.01,.02]);Q.holes.push(rpoly(H,.03,new T.Path()));const wz=y=>.868-(y-1.3)*.47,sh=(g,o)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,s*(wz(p.getY(i))+o-(s>0?0:0)+p.getZ(i)*s));g.computeVertexNormals();return toCreasedNormals(g,.5)};
    const e=new T.ExtrudeGeometry(Q,{depth:.05,steps:1,bevelEnabled:true,bevelThickness:.012,bevelSize:.01,bevelOffset:-.01,bevelSegments:3});e.translate(0,0,-.05);add(sh(e,-.01),M.clad);
    const f=new T.ExtrudeGeometry(rpoly(H,.03),{depth:.006,bevelEnabled:false});add(sh(f,-.045),M.cladL)});
  {const wz=.868-(1.735-1.3)*.47;const S=rpoly([[-.855,1.76],[-1.03,1.742],[-1.05,1.69],[-.87,1.7]],.02),g=new T.ExtrudeGeometry(S,{depth:2*(wz-.03),bevelEnabled:true,bevelThickness:.01,bevelSize:.008,bevelSegments:2});g.translate(0,0,-(wz-.03));add(toCreasedNormals(g,.5),M.clad);const o=box(.012,.02,.34,M.red,-1.052,1.716,0,.004);lamp('T',o,'#ff2010','#7a0c10')}
  /* ── 車尾：尾門、把手、尾燈、黑保桿 ── */
  const r2=P=>[...P,...P.slice().reverse().map(([z,y])=>[-z,y])];{const t=[[.725,.79],[.735,1.0],[.73,1.2],[.715,1.312]];two(ribb(dens(t),.008),mR,ln,{d0:.0009,r:0,g:.04})}
  one(r2([[.2,1.135],[.205,1.24]]),mR,M.clad,{d0:.001,d:.012,b:.005,r:.015,g:.03});one(r2([[.13,1.16],[.13,1.2]]),mR,M.trim,{d0:.0135,r:.008,g:.03});one(r2([[.62,.865],[.62,.873]]),mR,ln,{d0:.0008,r:0,g:.05});one(disc2(0,.86,.014,20),mR,M.trim,{d0:.001,d:.004,b:.001,r:0,g:.02});
  const Q=arcM(-1.5,-1,1.5);{const S=(x,y)=>Q.X(x,y),K=(z,y)=>Q.Zb(z,y),O=[S(-2.215,1.262),S(-2.3,1.14),S(-2.36,.965),K(.845,.9),K(.742,.9),K(.735,1.08),K(.742,1.262)],at=(u,y,i)=>{const[p,n]=Q.mp(u,y);return[p[0]+n[0]*.1,p[1],(i?-1:1)*(p[2]+n[2]*.1)]},a=O[4][0],b=O[6][0];
    two(O,Q.mp,M.glossK,{d0:.001,d:.01,b:.003,r:.012,g:.02});const e=K(.77,1.0)[0],m=S(-2.42,1.0)[0];
    /* 紅色 C 形燈條，中間白色倒車燈 */
    two([[e-.0,1.225],[m+.02,1.225],[m+.02,1.2],[e+.028,1.2],[e+.028,.955],[m,.955],[m,.925],[e,.925]],Q.mp,M.red,{d0:.011,d:.014,b:.005,r:.008,g:.02}).forEach((t,i)=>{lamp('T',t,'#ff2010','#9c0e12',.28,at(e+.05,1.07,i),1.1);t.material.roughness=.12});
    two([[e+.045,1.075],[m-.01,1.075],[m-.012,1.185],[e+.045,1.185]],Q.mp,M.lens,{d0:.011,d:.008,b:.003,r:.008,g:.02});two([[e+.045,.975],[m-.02,.975],[m-.012,1.055],[e+.045,1.055]],Q.mp,M.lens,{d0:.011,d:.008,b:.003,r:.008,g:.02}).forEach((t,i)=>lamp(i?'L':'R',t,AMB,'#c9ccd0',.28,at(e+.06,1.015,i)))}
  {const sd=[Q.X(-1.955,.5),Q.X(-1.965,.6),Q.X(-2.05,.7),Q.X(-2.3,.775),Q.Zb(.82,.785),Q.Zb(.6,.775),Q.Zb(.3,.77)],P=[...sd,...sd.slice().reverse().map(([u,y])=>[-u,y])],lo=sl(-1,1,40,t=>[Q.X(-1.955,.5)[0]*t,.49]).slice(1,-1),uE=Q.Zb(.8,.6)[0],H=(u,y)=>{const t=Math.max(0,Math.min(1,(uE+.3-Math.abs(u))/.3)),q=Math.max(0,Math.min(1,(y-.49)/.29));return .085*t*t*(3-2*t)*Math.min(1,.55+q*1.2)};const o=one([...P,...lo],(u,y)=>{const[p,n]=Q.mp(u,y),l=Math.hypot(n[0],n[2])||1;return[p,[n[0]/l,0,n[2]/l]]},M.clad,{d0:.001,d:.014,b:.008,r:0,g:.025,h:H});o.geometry.computeVertexNormals();o.castShadow=true;
    const fl=(u,y)=>{const[p,n]=Q.mp(u,y),l=Math.hypot(n[0],n[2])||1;return[p,[n[0]/l,0,n[2]/l]]};one(r2([[.34,.6],[.34,.745]]).map(([z,y])=>[z,y]),fl,M.trim,{d0:.017,r:.015,g:.03,h:H});one(r2([[.5,.768],[.5,.79]]),fl,M.black,{d0:.012,d:.01,b:.004,r:.004,g:.03,h:H});two([Q.X(-2.02,.56),Q.X(-2.02,.64),Q.X(-2.2,.7),Q.X(-2.24,.58)],fl,M.trim,{d0:.017,r:.012,g:.02,h:H});two([[.52,.66],[.66,.665],[.66,.7],[.52,.695]],fl,M.redF,{d0:.0172,r:.006,g:.02,h:H})}
  /* ── 貼字：照設計圖的位置 ── */
  const pg=(k,c,w,h,x,y)=>{const m=picM(inkTex(k,c)[0]);both(s=>stick(m,w,h,x,y,s>0?mS:mSL,s))};
  pg('pickA','#ffffff',.822,.442,.545,.755);pg('pickB','#ffffff',.776,.357,-.343,.797);sPic(birdT('#e8c21c'),.165,.137,1.075,.912);sPic(discT(),.146,.146,-.01,.912,.0045);pg('logoW','#ffffff',.395,.41,-1.945,1.075);pg('logoK','#0b0b0c',.395,.41,-1.945,1.075);
  /* ── 前後小警示燈：水箱罩兩顆、尾門下緣兩顆，左右輪流閃 ── */
  {const B=(a,b,c,d,e)=>[[a+e,c+e],[b-e,c+e],[b-e,d-e],[a+e,d-e]],duo=(C,f,a,b,c,d,sx)=>{two(C(B(a,b,c,d,0)),f,M.black,{d0:.003,d:.026,b:.004,r:.007,g:.02});two(C(B(a,b,c,d,.007)),f,M.lens,{d0:.028,d:.007,b:.003,r:.005,g:.02}).forEach((o,i)=>{const[p,n]=f(...C([[(a+b)/2,(c+d)/2]])[0]);lamp(i?'PM':'PL',o,RED,'#dfe4e8',.22,[p[0]+sx*.11,p[1],(i?-1:1)*p[2]],1.5)});};
    duo(P=>P,mF,.32,.4,.88,.932,1);duo(P=>P,mR,.44,.52,.788,.84,-1)}
  /* ── 車頂：新式長條警燈、天線 ── */
  both(s=>{box(.2,.03,.05,M.black,.0,SF.yt(0,.5)+.012,s*.5,.008);for(const x of[.08,-.08])cyl(.012,.06,M.black,x,1.815,s*.5)});ledBar(0,1.835,.64,.135,12);{const y=SF.yt(.3,0);rod([.3,y,0],[.25,y+.1,0],.006,M.black);box(.09,.025,.035,M.black,.31,y+.008,0,.01)}
  both(s=>{wheelP(PK.F,s*.778);wheelP(PK.B,s*.778)});plate('CET-0119',SF.xf(.576,0)+.032,.576,0);plate('CET-0119',SF.xb(.672,0)-.112,.672,0,-1);SF=null;
  return{cx:0,cy:1.0,R:2.9,H:2.05}}
window.V3D=(cv,get,done)=>{
  const rd=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});rd.toneMapping=T.NeutralToneMapping;rd.toneMappingExposure=1;rd.shadowMap.enabled=true;rd.localClippingEnabled=true;rd.shadowMap.type=T.PCFShadowMap;rd.shadowMap.autoUpdate=false;
  const sc=new T.Scene(),pm=new T.PMREMGenerator(rd);sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;sc.environmentIntensity=.62;
  const cam=new T.PerspectiveCamera(32,1,.15,320),oc=new OrbitControls(cam,cv);oc.enablePan=false;oc.enableDamping=true;oc.dampingFactor=.08;oc.minPolarAngle=.25;oc.maxPolarAngle=1.6;oc.rotateSpeed=.8;
  const sun=new T.DirectionalLight('#eaf1ff',1.5);sun.position.set(5,9,6);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:25});sun.shadow.normalBias=.02;sun.shadow.radius=1.6;const fill=new T.DirectionalLight('#dfe8ff',.75);fill.position.set(3,5,-8);sc.add(fill);const hemi=new T.HemisphereLight('#b9c8dc','#15181c',.5);sc.add(sun,hemi);cam.layers.enable(1);
  mats();
  /* 背景：八德分隊；車子的影子另外一層疊在地上 */
  const[uT,uR]=inkTex('unit','#ffffff'),[tT,tR]=inkTex('tfd','#ffffff'),eT=birdT('#ffffff');
  const st=makeStation(sign=>{const g=['#f0c874','#d9a53a'];
    wallArt(sign);
    const W=4.3;sign(eT,.9*266/220,.9,FX-3.9,3.55,-11.02,Math.PI,['#a07c42','#dba636']);sign(tT,W,W/tR,FX-3.9,2.82,-11.02,Math.PI,g);sign(uT,W,W/uR,FX-3.9,2.28,-11.02,Math.PI,g)});sc.add(st.g);
  const gr=new T.Mesh(new T.PlaneGeometry(21,17),new T.ShadowMaterial({opacity:.42,depthWrite:false}));gr.rotation.x=-Math.PI/2;gr.position.set(-2,.002,0);gr.receiveShadow=true;gr.renderOrder=-9;gr.layers.set(1);sc.add(gr);
  /* 濕地倒影：把鏡像的畫面先畫到一張小圖，再依水窪深淺疊到地上；閃燈的光暈不畫進倒影 */
  const rt=new T.WebGLRenderTarget(4,4,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,colorSpace:T.SRGBColorSpace}),vc=new T.PerspectiveCamera(),tm=new T.Matrix4();
  rt.isXRRenderTarget=true; /* 倒影跟主畫面用同一套材質程式，手機就不用每種編譯兩次；存的是螢幕上的顏色，下面再換算回來 */
  const pud=(()=>{const n=256,g=[5,11,29].map(c=>[c,Array.from({length:c*c},()=>Math.random())]),d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let a=0;g.forEach(([c,q],k)=>{const u=x/n*c,v=y/n*c,i=u|0,j=v|0,f=u-i,w=v-j,s=f*f*(3-2*f),t=w*w*(3-2*w),z=(X,Y)=>q[(Y%c)*c+X%c];a+=[.55,.3,.15][k]*((z(i,j)*(1-s)+z(i+1,j)*s)*(1-t)+(z(i,j+1)*(1-s)+z(i+1,j+1)*s)*t)});const o=(y*n+x)*4;d[o]=a*255;d[o+1]=Math.random()*255;d[o+3]=255}const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t})();
  const wet=new T.Mesh(new T.PlaneGeometry(36,64),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{r:{value:rt.texture},p:{value:pud},m:{value:tm}},
    vertexShader:'uniform mat4 m;varying vec4 q;varying vec3 w;void main(){vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;q=m*a;gl_Position=projectionMatrix*viewMatrix*a;}',
    fragmentShader:`uniform sampler2D r,p;varying vec4 q;varying vec3 w;void main(){vec2 u=q.xy/q.w;float a=texture2D(p,w.xz/11.).r,g=texture2D(p,w.xz*1.7).g,k=smoothstep(.44,.6,a);vec3 v=normalize(cameraPosition-w);float f=.03+.6*pow(1.-max(v.y,0.),4.);
      vec2 j=(vec2(texture2D(p,w.xz*.9).r,g)-.5);vec3 c=vec3(0.);float n=0.;for(int i=-3;i<=3;i++){float t=float(i)/3.,e=1.-.75*t*t;vec2 o=vec2(j.x*mix(.03,.006,k),t*mix(.07,.006,k)+j.y*mix(.03,.003,k));vec3 x=texture2D(r,u+o,mix(2.6,.2,k)).rgb;x*=x*(.305*x+.682)+.0125;c+=e*x*(1.+.45*x*x);n+=e;}
      float z=smoothstep(32.,20.,abs(w.z))*smoothstep(${(FX+.1).toFixed(2)},${(FX+1.2).toFixed(2)},w.x);gl_FragColor=vec4(c/n*f*mix(.55,1.05,k)*z,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));wet.rotation.x=-Math.PI/2;wet.position.set(4.4,.001,0);wet.renderOrder=-10;wet.layers.set(1);sc.add(wet);
  const mir=()=>{vc.fov=cam.fov;vc.aspect=cam.aspect;vc.near=cam.near;vc.far=cam.far;vc.projectionMatrix.copy(cam.projectionMatrix);vc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);const d=cam.getWorldDirection(new T.Vector3());vc.position.set(cam.position.x,-cam.position.y,cam.position.z);vc.up.set(0,1,0).applyQuaternion(cam.quaternion);vc.up.y*=-1;vc.up.negate();vc.lookAt(vc.position.x+d.x,vc.position.y-d.y,vc.position.z+d.z);vc.updateMatrixWorld();
    tm.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);rd.setRenderTarget(rt);rd.clear();rd.render(sc,vc);rd.setRenderTarget(null)};
  let isDay=false;const mode=d=>{isDay=!!d;st.mode(isDay);wet.visible=!isDay;sun.intensity=isDay?1.9:1.35;sun.color.set(isDay?'#fff4e2':'#eaf1ff');hemi.intensity=isDay?.95:.5;hemi.groundColor.set(isDay?'#77726a':'#15181c');sc.environmentIntensity=isDay?.7:.58;gr.material.opacity=isDay?.5:.26};mode(false);
  /* 車底的接地陰影 */
  const sh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:dotTex(128,(x,y)=>[0,0,0,255*grad([[0,.95],[.58,.65],[.97,0],[1,0]],Math.hypot(x,y))[0]]),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.005;sh.renderOrder=-8;sh.layers.set(1);
  const F=new T.Group();sc.add(F); /* 跟著出動的車走的東西：地上的紅光、側邊白光 */
  /* 地面和車身的紅光：慢慢亮、慢慢暗，不跟著一閃一閃，大面積才不會快閃 */
  const spill=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:dotTex(128,(x,y)=>[255,30,12,255*grad([[0,1],[.15,1],[.55,.45],[1,0]],Math.hypot(x,y))[0]]),transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));spill.rotation.x=-Math.PI/2;spill.position.y=.004;spill.renderOrder=-7;spill.layers.set(1);F.add(spill);
  /* 側邊白光照在兩側地面上 */
  const poolT=xs=>dotTex(256,(X,Y)=>{let a=0;for(const x of xs)a+=grad([[0,.8],[.3,.46],[.65,.14],[1,0]],Math.hypot((X*.5-x/10)/.25,(.66-(Y+1)/2)*.75/.235))[0];return[212,226,255,255*Math.min(1,a)]},192);
  const pools=[1,-1].map(q=>{const m=new T.Mesh(new T.PlaneGeometry(10,6.4),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.scale.y=q;m.position.set(0,.006,q*3.45);m.renderOrder=-6;m.visible=false;m.layers.set(1);F.add(m);return m});let wl=0;
  /* ── 車子：停在車庫，選到的開出來，其他的倒車回去 ── */
  const SLOT={pick:[-16.7,3.2],fire:[-17.2,.25],duty:[-11.65,-10.1],amb:[-16.9,-5.1]},WID={amb:2.5,duty:2.5,fire:2.9,pick:2.7},NOSE={amb:2.6,duty:2.6,fire:3.45,pick:2.68},ALL=['fire','pick','amb','duty'];let all=false; /* all：全部亮燈，三台車頭一起開出車庫一點 */
  /* 路線：先直直開出車庫，再慢慢轉到門口正中央。x 從 -11 到 0 之間用平滑曲線併過去 */
  const route=([sx,sz],P=[])=>{const N=340;if(!P.length)for(let i=0;i<=N;i++){const x=sx*(1-i/N),t=Math.max(0,(x+11)/11),z=sz*(1-t*t*t*(t*(6*t-15)+10));P.push([x,z,0,0,0])}
    if(!P[N][4])for(let i=0;i<=N;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(N,i+1)];P[i][2]=-Math.atan2(b[1]-a[1],b[0]-a[0]);if(i)P[i][4]=P[i-1][4]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])}
    if(!P[N>>1][3])for(let i=1;i<N;i++)P[i][3]=Math.atan(3*(P[i+1][2]-P[i-1][2])/(P[i+1][4]-P[i-1][4]));const S=P[N][4];
    return{S,at(s){s=Math.max(0,Math.min(S,s));let a=0,b=N;while(b-a>1){const m=a+b>>1;P[m][4]<=s?a=m:b=m}const u=(s-P[a][4])/(P[b][4]-P[a][4]||1);return[0,1,2,3].map(q=>P[a][q]+(P[b][q]-P[a][q])*u)}}};
  /* 勤務車在外面順著牆橫停（車頭朝車庫）：往右轉 90 度彎出來，再直走到門口；開回去就倒車走同一條 */
  const bend=([sx,sz])=>{const N=340,M=300,ss=u=>u*u*(3-2*u),Q=[[0,0,Math.PI/2]];let x=0,z=0;for(let i=0;i<M;i++){const t=Math.PI/2*(1-ss((i+.5)/M));x+=Math.cos(t);z+=Math.sin(t);Q.push([x,z,Math.PI/2*(1-ss((i+1)/M))])}
    const k=-sz/z,b=(-sx-x*k)/(N-M),P=Q.map((q,i)=>[sx+q[0]*k,sz+q[1]*k,-q[2],0,i*k]);for(let i=1;i<=N-M;i++)P.push([sx+x*k+b*i,0,0,0,M*k+b*i]);for(let i=1;i<N;i++)P[i][3]=Math.atan(3*(P[i+1][2]-P[i-1][2])/(P[i+1][4]-P[i-1][4]));return P};
  const cars={};let cur='',info=null,run=false,raf=0,last=0,sp=0,auto=true,base=10,moving=false,ready=false;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const SP=k=>({p:k==='duty'?route(SLOT[k],bend(SLOT[k])):route(SLOT[k]),hold:k==='duty'?0:-12.2-SLOT[k][0],peek:k==='duty'?0:-8.6-NOSE[k]-SLOT[k][0],clr:k==='duty'?c=>c.s<.35:c=>c.x<(cur==='duty'?-14:-9.5),s:0,v:0,a:0,off:false});
  const SHM=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  const car=k=>{if(!cars[k]){G=new T.Group();L=[];const i=({amb,duty,fire,pick}[k])(),b=bake(G,L),d=sh.clone();d.scale.set(i.R*2.25,WID[k],1);d.position.x=i.cx;d.layers.set(1);G.add(d);{const c=new T.Mesh(new T.BoxGeometry(i.R*2-(k==='fire'?.9:.5),.02,k==='fire'?1.9:1.62),SHM);c.position.set(i.cx,.72,0);c.castShadow=true;G.add(c)} /* 只拿來投影：輪拱的縫就不會在影子裡漏光 */
    sc.add(G);cars[k]={g:G,l:L,i,...b,...SP(k)};put(cars[k]);setP(k)}return cars[k]};
  function put(c){const[x,z,ry,st]=c.p.at(c.s);c.x=x;c.z=z;c.g.position.set(x,0,z);c.g.rotation.y=ry;c.body.rotation.z=Math.max(-.011,Math.min(.011,c.a*.0011));for(const w of c.wheels){w.sp.rotation.z=-c.s/w.r;if(w.front)w.st.rotation.y=Math.max(-.6,Math.min(.6,st))}}
  /* 影子：平常範圍小、比較細；有車在動的時候放大到車庫口，每格重畫 */
  const shade=wide=>{const r=wide?11:6,x=wide?-5:0,c=sun.shadow.camera;sun.position.set(x+5,9,6);sun.target.position.set(x,0,0);sun.target.updateMatrixWorld();Object.assign(c,{left:-r,right:r,top:r,bottom:-r});c.updateProjectionMatrix();rd.shadowMap.needsUpdate=true};sc.add(sun.target);
  function drive(dt){let mv=false;const ks=Object.keys(cars),clear=ks.every(k=>k===cur||cars[k].s===0||(cars[k].v<=0&&cars[k].clr(cars[k]))); /* 門口一次只讓一台進出：別台還在門口、或還在往外滑，就先在車庫口的線後面等；已經超過線就先退回去 */
    for(const k of ks){const c=cars[k],me=k===cur,D=cars.duty,wait=k!=='duty'&&D&&D.s>.35,T0=me?(clear?c.p.S:wait?0:c.hold):all&&!wait?c.peek:0,A=me?8:7,VM=me?10.5:9,d=T0-c.s;if(Math.abs(d)<.012&&Math.abs(c.v)<.2){if(c.v||c.a){c.s=T0;c.v=c.a=0;put(c);mv=true}continue}
      mv=true;const want=Math.sign(d)*Math.min(VM,Math.sqrt(2*A*.82*Math.abs(d))),v0=c.v;c.v+=Math.max(-A*1.25*dt,Math.min(A*1.25*dt,want-c.v));if(Math.abs(c.v*dt)>Math.abs(d)&&c.v*d>0)c.v=d/dt*.9;c.s+=c.v*dt;c.a+=((c.v-v0)/dt-c.a)*Math.min(1,dt*9);put(c)}
    if(mv){if(!moving)shade(true);rd.shadowMap.needsUpdate=true}else if(moving&&!all)shade(false);moving=mv}
  let fresh=false;const rest=()=>{if(!run)return;const k=ALL.find(k=>!cars[k]);if(k){car(k);rd.shadowMap.needsUpdate=true;return setTimeout(rest,0)}if(!ready){rd.compile(sc,cam);setTimeout(()=>{last=0;ready=fresh=true},0)}};
  /* ── 鏡頭 ── auto 時照 goal 慢慢過去；手一碰就交給手指，只有中心點還會跟著移到位 */
  const V={q:[.46,1.46],f:[0,1.46],s:[Math.PI/2,1.44],b:[Math.PI-.62,1.4]}; /* 角度從車頭起算、從正上方往下 */
  const HOME={az:.16,po:1.475,t:[-12,2.5,-4.1]},OUT=[-10.6,2.2,-4.1];let goal={az:V.q[0],po:V.q[1]};
  const raw=new T.Vector3(),XC=FX+2.1,clip=()=>{raw.copy(cam.position);const t=oc.target;if(t.x>XC&&cam.position.x<XC)cam.position.lerpVectors(t,raw,(XC-t.x)/(raw.x-t.x));if(t.x<=XC&&cam.position.x<XC+1)cam.position.x=XC+1;if(cam.position.y<.22)cam.position.y=.22;cam.lookAt(t)};{const up=oc.update.bind(oc);oc.update=()=>{cam.position.copy(raw);up();clip()}}
  const aim=()=>cur?[info.cx,info.cy*.92,0]:all?OUT:HOME.t;
  const place=(az,po,d)=>{const t=oc.target;cam.position.set(t.x+d*Math.sin(po)*Math.cos(az),t.y+d*Math.cos(po),t.z+d*Math.sin(po)*Math.sin(az));raw.copy(cam.position)};
  const now=()=>{const v=raw.clone().sub(oc.target),d=v.length();return[Math.atan2(v.z,v.x),Math.acos(v.y/d),d]};
  /* 依角度算剛好放得下整台車的距離；沒有車出來時是放得下整個車庫口 */
  const dist=(az,po)=>{const t=Math.tan(cam.fov*Math.PI/360);if(!cur)return Math.max((all?18.2:17.8)/2/(t*cam.aspect),13);const w=Math.abs(Math.sin(az))*info.R+Math.abs(Math.cos(az))*1.5,near=Math.abs(Math.cos(az))*info.R*.8*Math.sin(po)+Math.abs(Math.sin(az))*1.2,h=info.H/2*Math.sin(po)+Math.cos(po)*(Math.abs(Math.cos(az))*info.R+1);return near+Math.max(w*.97/(t*cam.aspect),h*1.2/t)};
  const limit=()=>{base=cur?dist(Math.PI/2,1.42):dist(0,0);oc.minDistance=base*.42;oc.maxDistance=cur?base*1.7:Math.min(38,base*1.3)};
  function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;rd.setPixelRatio(Math.min(devicePixelRatio||1,3));rd.setSize(w,h,false);{const q=Math.min(1,900/(h*rd.getPixelRatio()));rt.setSize(Math.round(w*rd.getPixelRatio()*q*.6),Math.round(h*rd.getPixelRatio()*q*.6))}cam.aspect=w/h;cam.updateProjectionMatrix();limit()}
  const fin=()=>{const a=goal.az,p=goal.po;return[a,p,dist(a,p)*(cur?(moving?1.5:1.25):1)]};
  const jump=()=>{oc.target.set(...aim());const[a,p,d]=fin();place(a,p,d);oc.update()};
  function look(dt){const t=aim(),q=1-Math.exp(-dt*(moving?2.1:3)),o=oc.target,dx=(t[0]-o.x)*q,dy=(t[1]-o.y)*q,dz=(t[2]-o.z)*q,[a0,p0,d0]=now();o.x+=dx;o.y+=dy;o.z+=dz;raw.x+=dx;raw.y+=dy;raw.z+=dz;cam.position.copy(raw);
    if(auto){if(cur&&!moving&&!calm&&ready)goal.az-=dt*.16;const[a,p,d]=fin(),da=((a-a0)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI;place(a0+da*q,p0+(p-p0)*q,d0+(d-d0)*q)}}
  function view(k){[goal.az,goal.po]=V[k];auto=true}
  /* k：要開出來的車，空的＝全部回車庫；snap：不演，直接到定位 */
  function show(k,snap){const A=k==='*';if(A)k='';if(k)car(k);if(k===cur&&A===all&&!snap)return;cur=k;all=A;auto=true;goal=k?{az:V.q[0],po:V.q[1]}:{az:HOME.az,po:HOME.po};sp=wl=0;pools.forEach(p=>p.visible=false);spill.visible=!!k;
    if(k){info=cars[k].i;if(info.pool){info.pt=info.pt||poolT(info.pool);pools.forEach(p=>{p.material.map=info.pt;p.material.needsUpdate=true})}spill.scale.set(info.R*3.1,6.2,1);spill.position.x=info.cx}
    if(snap||!run||calm){for(const q in cars){const c=cars[q];c.s=q===cur?c.p.S:all?c.peek:0;c.v=c.a=0;put(c)}moving=false;shade(all);limit();jump()}else limit();gg=1;for(let i=0;i<12;i++)fitG()}
  /* 閃光門檻：WCAG 2.3.1 是同時閃的面積不超過 21824 平方 px。估的時候當作所有警示燈同時亮，
     gg 是光暈倍率，遠看放大到 GX，快超過 LIM 就縮；TAU 是多淡的紅還算閃光，照截圖實際量出來校準 */
  const GX=1.2,LIM=21824*.94,TAU=.2,CELL=7;let gg=1,fld=new Float32Array(0);const pv=new T.Vector3(),cl=new T.Vector3(),PR=(()=>{const a=[[0,1],[.09,1],[.19,1],[.34,.97],[.48,.68],[.63,.3],[.81,.08],[1,0]],o=[];for(let i=0;i<=64;i++){const r=Math.sqrt(i/64);let k=1;while(k<a.length-1&&a[k][0]<r)k++;const[p,q]=[a[k-1],a[k]];o.push(p[1]+(q[1]-p[1])*Math.min(1,(r-p[0])/(q[0]-p[0])))}return o})();
  function lit(){const cs=cur?[cars[cur]]:Object.values(cars),w=cv.clientWidth,hh=cv.clientHeight,nx=Math.ceil(w/CELL),ny=Math.ceil(hh/CELL),K=hh/(2*Math.tan(cam.fov*Math.PI/360));if(fld.length<nx*ny)fld=new Float32Array(nx*ny);fld.fill(0);cam.updateMatrixWorld();for(const c of cs){c.g.updateMatrixWorld();c.g.worldToLocal(cl.copy(cam.position));
    for(const o of c.l){if(!o.big||!o.s)continue;pv.copy(cl).sub(o.at);const d=pv.length(),f=pv.divideScalar(d).dot(o.dir),a=Math.max(o.all?.75:0,Math.min(1,f*1.7));if(a<.02)continue;
      const q=.1+o.sz*.28,r=o.sz*gg/2*K/(d-q);c.g.localToWorld(pv.copy(o.at)).project(cam);const x=(pv.x+1)*w/2,y=(1-pv.y)*hh/2,i0=Math.max(0,Math.floor((x-r)/CELL)),i1=Math.min(nx-1,Math.floor((x+r)/CELL)),j0=Math.max(0,Math.floor((y-r)/CELL)),j1=Math.min(ny-1,Math.floor((y+r)/CELL)),ir=64/(r*r);
      for(let j=j0;j<=j1;j++){const dy=(j+.5)*CELL-y;for(let i=i0;i<=i1;i++){const dx=(i+.5)*CELL-x,u=(dx*dx+dy*dy)*ir;if(u<64)fld[j*nx+i]+=a*PR[u|0]}}}}
    let n=0;for(let i=nx*ny;i--;)if(fld[i]>TAU)n++;return n*CELL*CELL}
  const fitG=()=>{const A=lit();gg=Math.max(.22,Math.min(GX,gg*Math.pow(LIM*(cur==='fire'?.72:cur==='duty'?.84:1)/Math.max(A,400),.45)));return A};
  const IDLE={bar:[0,0,0,0,0,0],lit:false,power:false,white:false,left:false,right:false},ROLL={...IDLE,power:true};
  /* 一台車的燈：s 是燈的狀態。停好的車只要關一次 */
  function lamps(c,s,t){const n=s.bar.length,half=n/2,fast=!calm&&innerWidth<445; /* 前後的小燈照錄影快閃；大螢幕和減少動態時改成長亮 */
    c.g.updateMatrixWorld();c.g.worldToLocal(cl.copy(cam.position));
    for(const o of c.l){if(o.led===undefined&&(o.led=!!(o.rd&&o.m.emissiveMap)))o.m.emissive.set('#fff'); /* 一格一格的 LED：燈芯發白、外圈才紅，顏色畫在貼圖上 */const k=o.key,on=!!(k==='O'||k==='I'?s.lit&&(!fast||((t%480<240)===(k==='O')&&t%120<70)):k==='PB'||k==='PR'?s.lit&&(!fast||(t%810<330&&t%810%83<50)):k==='PL'||k==='PM'?s.lit&&(!fast||((t%810<405)===(k==='PL')&&t%405<330&&t%405%83<50)):k==='PD'?s.lit&&(!fast||(t%810<330?t%810%83<50:t%810>=405&&t%810<735&&(t%810-405)%83<50)):k==='P2'?s.lit&&(!fast||t%133<100):k==='W'?s.white:k==='H'||k==='T'?c===cars[cur]||c.v||(!cur&&s.lit):k==='L'?s.left:k==='R'?s.right:k==='A'?s.bar.some((v,i)=>v&&i<half):k==='B'?s.bar.some((v,i)=>v&&i>=half):s.bar[k.n?Math.floor(k.i*n/k.n):c!==cars.amb?(n===4?[0,0,1,2,3,3][k]:k):n===4?k:[0,half-1,half,n-1][k]]); /* 救護車四顆：外側對外側、內側對內側 */
      if(k==='PD'&&on){const w=fast&&t%810>=405;if(o.w!==w){o.w=w;o.s.material.map=glowOf(w?WHT:RED);if(o.st)o.st.material.map=glowOf(w?WHT:RED,1)}} /* 前面兩顆：紅閃四下、白閃四下，照錄影 */
      if(on!==o.on){o.on=on;if(o.mv)o.m.visible=on;o.m.emissiveIntensity=on?(o.led?1:o.rd?Math.min(1.7,Math.max(1.15,o.pw)):o.pw):0;if(o.rd)o.m.color.copy(on?o.led?OFF:RON:o.c0); /* 紅燈亮的時候底色也換成紅的，才不會被反光洗白 */if(o.s)o.s.visible=on;if(o.st)o.st.visible=on}
      if(on&&o.s){const v=o.s.position.copy(cl).sub(o.at),d=v.length(),f=v.divideScalar(d).dot(o.dir),a=Math.max(o.all?.75:0,Math.min(1,f*1.7)),z=o.sz*(o.big?gg:Math.min(1,d/base)); /* 放大看的時候光暈不跟著變大，亮的面積才不會超過閃光門檻 */
        o.s.material.opacity=a*(o.dim||1);v.multiplyScalar(.1+o.sz*.28).add(o.at);o.s.scale.setScalar(z);if(o.st){o.st.position.copy(v);o.st.scale.set(z*1.35,z*.1,1);o.st.material.opacity=a*.8}}}}
  function frame(t){if(!run)return;raf=requestAnimationFrame(frame);if(!ready)return; /* 還在準備，畫面也還藏著，先不畫 */const dt=Math.min(.05,(t-last)/1000||0);last=t;
    if(dt){if(!calm)drive(dt);look(dt)}oc.update();fitG();const s=get();if(all&&!s.lit)show(''); /* 燈一關，三台就退回車庫 */
    for(const k in cars){const c=cars[k],busy=c.v!==0;if(k===cur||!cur){lamps(c,s,t);c.off=false} /* 沒有車出去時，三台一起照按鍵亮 */else if(busy){lamps(c,ROLL,t);c.off=false}else if(!c.off){lamps(c,IDLE,t);c.off=true}}
    if(cur){const g=cars[cur].g;F.position.copy(g.position);F.rotation.y=g.rotation.y}
    if(fresh){fresh=false;done&&setTimeout(done,0)}sp+=((s.lit&&cur?1:0)-sp)*(1-Math.exp(-dt/.5));wl+=((s.white&&cur&&info.pool?1:0)-wl)*(1-Math.exp(-dt/.1));pools.forEach(p=>{p.visible=wl>.01;p.material.opacity=wl*.62});spill.material.opacity=sp*.62;if(!isDay)mir();rd.render(sc,cam)}
  oc.addEventListener('start',()=>{auto=false});addEventListener('resize',()=>run&&size());
  /* 後勤車、勤務車的匾額：第一次開才做；鏡頭的高度也跟著放寬 */
  const PQ={duty:{x:0,y:0,z:.74,f:[1.962,1.962],cy:1.43,H:2.94},pick:{x:-.64,y:-.178,z:.52,f:[1.776,1.788],cy:1.36,H:2.77}},setP=k=>{const c=cars[k],p=PQ[k];if(!c||!p)return;if(p.on&&!c.q){plaque.ok=()=>{rd.shadowMap.needsUpdate=true};c.q=plaque(p);c.g.add(c.q);c.h0=[c.i.cy,c.i.H]}if(c.q){c.q.visible=!!p.on;[c.i.cy,c.i.H]=p.on?[p.cy,p.H]:c.h0}rd.shadowMap.needsUpdate=true};
  return{plq(v,k='duty'){PQ[k].on=!!v;setP(k)},day:mode,tick(t){run=ready=true;frame(t);cancelAnimationFrame(raf);run=false;return cv.toDataURL()},all(){for(const k of ALL)car(k);ready=true},info:()=>[rd.info.render.calls,rd.info.render.triangles],state:()=>({cur,moving,ready,auto,cars:Object.fromEntries(Object.entries(cars).map(([k,c])=>[k,[+c.s.toFixed(2),+c.v.toFixed(2),+c.g.position.x.toFixed(2),+c.g.position.z.toFixed(2),+c.g.rotation.y.toFixed(3)]]))}),sim(f,n=400){const o=run;run=true;for(let i=0;i<n;i++){drive(1/60);f(i)}run=o},
    dbg(p,q,f,w){auto=false;oc.enabled=false;oc.update=()=>{};look=()=>{};cam.position.set(...p);cam.quaternion.set(...q);cam.fov=f;cam.updateProjectionMatrix()},show,view,size,start(){if(run)return;run=true;last=0;size();if(auto)jump();raf=requestAnimationFrame(frame);setTimeout(rest,0)},stop(){run=false;cancelAnimationFrame(raf)},snap(a,p,k=1){auto=false;oc.target.set(...aim());place(a,p,dist(a,p)*k);for(let i=0;i<12;i++)fitG()},lit:()=>[gg,lit()]}
};
