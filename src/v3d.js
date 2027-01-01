/* 八德出勤模擬器：3D 消防車與救護車。全部用程式畫的通用車款，不是任何真車或廠牌的複製 */
import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {toCreasedNormals,mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const std=(color,roughness=.6,metalness=0,o={})=>new T.MeshStandardMaterial({color,roughness,metalness,...o});
const paintM=c=>new T.MeshPhysicalMaterial({color:c,roughness:.38,metalness:.05,clearcoat:1,clearcoatRoughness:.08});
const D2={side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1};
let M;
function mats(){M={darkD:std('#08090a',.9,0,{side:T.DoubleSide}),red:paintM('#b40a10'),fire:paintM('#cf0a12'),wine:new T.MeshPhysicalMaterial({color:'#6a0f1d',roughness:.34,metalness:.45,clearcoat:1,clearcoatRoughness:.06}),lens:new T.MeshPhysicalMaterial({color:'#aeb7bd',roughness:.12,metalness:.55,clearcoat:1,...D2}),fluo:std('#d8f000',.45,0,{...D2,emissive:'#8a9a00',emissiveIntensity:.35}),stripe:std('#b5231c',.55,0,D2),lineR:std('#21040a',.8,0,D2),glassG:std('#26323a',.2,.3,D2),white:paintM('#e9ebec'),silver:std('#b9bec3',.38,.85),chrome:std('#e6e9ec',.14,1),black:std('#15171a',.62),trim:std('#0b0c0e',.5,.1,D2),dark:std('#08090a',.9),rubber:std('#121314',.92),
  glass:new T.MeshStandardMaterial({color:'#0a1016',roughness:.28,metalness:.2,envMapIntensity:1.9,...D2}),frost:std('#cfd8dc',.5,0,D2),whiteF:std('#f2f3f3',.5,0,D2),yellowF:std('#f2c500',.5,0,D2),redF:std('#c20d12',.45,0,D2),orangeF:std('#ef6a10',.5,0,D2),
  line:std('#1a0304',.8,0,D2),lineW:std('#6f767b',.8,0,D2),deck:std('#7d8388',.55,.6)}}

/* ── 小工具 ── */
let G,L;
const add=(g,m,x=0,y=0,z=0,p=G)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const box=(w,h,d,m,x,y,z,r=.02,p=G)=>add(r?new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.01,h/2.01,d/2.01)):new T.BoxGeometry(w,h,d),m,x,y,z,p);
const both=f=>{f(1);f(-1)};
const cyl=(r,h,m,x,y,z,ax='y',r2=r,n=24,p=G)=>{const o=add(new T.CylinderGeometry(r2,r,h,n),m,x,y,z,p);if(ax==='x')o.rotation.z=Math.PI/2;if(ax==='z')o.rotation.x=Math.PI/2;return o};
const rod=(a,b,r,m,p=G)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),o=add(new T.CylinderGeometry(r,r,d.length(),10),m,0,0,0,p);o.position.copy(A).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o};
/* 圓角多邊形 */
function rpoly(P,r,S=new T.Shape()){const n=P.length;P.forEach((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n],R=Array.isArray(r)?r[i]:r;
  const u=[a[0]-p[0],a[1]-p[1]],v=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u),lv=Math.hypot(...v),q=Math.min(R,lu/2,lv/2);
  const s=[p[0]+u[0]/lu*q,p[1]+u[1]/lu*q],e=[p[0]+v[0]/lv*q,p[1]+v[1]/lv*q];i?S.lineTo(...s):S.moveTo(...s);S.quadraticCurveTo(p[0],p[1],...e)});S.closePath();return S}
const rect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
/* 側面輪廓拉出車身。P 從車頭底往上繞一圈回到車尾底，底邊挖輪拱 */
function hull(P,r,arches,y0,w,bev,mat){
  const S=new T.Shape(),n=P.length;P.forEach((p,i)=>{if(!i||i===n-1){i?S.lineTo(...p):S.moveTo(...p);return}
    const a=P[i-1],b=P[i+1],u=[a[0]-p[0],a[1]-p[1]],v=[b[0]-p[0],b[1]-p[1]],lu=Math.hypot(...u),lv=Math.hypot(...v),q=Math.min(r[i]??.05,lu/2,lv/2);
    S.lineTo(p[0]+u[0]/lu*q,p[1]+u[1]/lu*q);S.quadraticCurveTo(p[0],p[1],p[0]+v[0]/lv*q,p[1]+v[1]/lv*q)});
  for(const[x,R,cy=y0]of[...arches].sort((a,b)=>a[0]-b[0])){const t=Math.asin((y0-cy)/R);S.lineTo(x-R*Math.cos(t),y0);S.absarc(x,cy,R,Math.PI-t,t,true)}S.closePath();
  let g=new T.ExtrudeGeometry(S,{depth:w-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:4,curveSegments:22});g.translate(0,0,-(w/2-bev));
  taper(g);g=toCreasedNormals(g,.55);
  /* 兩側大平面用自己的法線，不要被圓角帶歪，不然會有斜的反光 */
  const q=g.attributes.position,N=g.attributes.normal,A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();for(let i=0;i<q.count;i+=3){A.fromBufferAttribute(q,i);B.fromBufferAttribute(q,i+1);C.fromBufferAttribute(q,i+2);B.sub(A);C.sub(A);B.cross(C).normalize();if(Math.abs(B.z)>.985)for(let k=0;k<3;k++)N.setXYZ(i+k,B.x,B.y,B.z)}
  for(const[x,R,cy=y0]of arches){const t=Math.asin((y0-cy)/R),o=add(new T.CylinderGeometry(R-.004,R-.004,w*.93,36,1,true,Math.PI/2+t,Math.PI-2*t),M.darkD,x,cy,0);o.rotation.x=Math.PI/2}
  return add(g,mat)}
/* 沿著折線畫的車門縫 */
const seam=(P,m,t=.009)=>{for(let i=0;i<P.length-1;i++){const[a,b]=[P[i],P[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],n=[-u[1]*t/2,u[0]*t/2];side(new T.Shape([[a[0]+n[0],a[1]+n[1]],[b[0]+n[0],b[1]+n[1]],[b[0]-n[0],b[1]-n[1]],[a[0]-n[0],a[1]-n[1]]].map(p=>new T.Vector2(...p))),m,.006)}};
let TP=0,TY=0;
const taper=g=>{if(!TP)return g;const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)*(1-(p.getY(i)-TY)*TP));p.needsUpdate=true;return g};
/* 貼在兩側的平面；HW 是半寬 */
let HW=1;
const side=(S,m,off=.004,sides=[1,-1])=>{for(const s of sides){const g=new T.ShapeGeometry(S,10);g.translate(0,0,s*(HW+off));taper(g);g.computeVertexNormals();const o=add(g,m);o.castShadow=false}};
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
function sText(s,color,h,x,y){const[m,k]=textM(s,color);both(q=>{const g=new T.PlaneGeometry(h*k,h);if(q<0)g.rotateY(Math.PI);g.translate(x,y,q*(HW+.012));taper(g);const o=add(g,m);o.castShadow=false})}
function fText(s,color,h,a,ang,back){const[m,k]=textM(s,color);const o=add(new T.PlaneGeometry(h*k,h),m,a[0],a[1],0);o.rotation.set(0,back?-Math.PI/2:Math.PI/2,0);o.rotateX(-ang);o.castShadow=false}

/* ── 輪子 ── */
function wheel(x,z,r,w,truck){
  const g=new T.Group();g.position.set(x,r,z);G.add(g);const s=Math.sign(z),R=r*.6,h=w/2;
  const t=new T.LatheGeometry([[R,-h*.8],[r*.9,-h],[r*.985,-h*.8],[r,-h*.5],[r,h*.5],[r*.985,h*.8],[r*.9,h],[R,h*.8]].map(p=>new T.Vector2(...p)),48);t.rotateX(Math.PI/2);add(toCreasedNormals(t,.5),M.rubber,0,0,0,g);
  const d=truck?.35:.12;const k=new T.LatheGeometry([[0,h*(truck?.75:.55)],[R*.34,h*(truck?.75:.55)],[R*.38,h*(.5-d)],[R*.8,h*(.35-d)],[R*.86,h*.72],[R*1.02,h*.82]].map(p=>new T.Vector2(...p)),48);k.rotateX(Math.PI/2);if(s<0)k.rotateY(Math.PI);const km=(truck?M.silver:M.silver).clone();km.side=T.DoubleSide;add(toCreasedNormals(k,.4),km,0,0,0,g);
  if(truck==='spoke'){for(let i=0;i<9;i++){const q=i/9*Math.PI*2,S=rpoly([[-.03,.34],[.03,.34],[.13,.84],[-.13,.84]].map(p=>[p[0]*R*.72,p[1]*R]),.012),o=add(new T.ShapeGeometry(S,4),M.trim,0,0,s*h*.44,g);o.geometry.rotateZ(q);if(s<0)o.rotation.y=Math.PI}add(new T.CylinderGeometry(R*.17,R*.17,.02,20),M.silver,0,0,s*h*.6,g).rotation.x=Math.PI/2;return}
  if(truck==='hub')add(new T.CylinderGeometry(R*.4,R*.46,.05,24),M.black,0,0,s*h*.72,g).rotation.x=s*Math.PI/2;
  const N=truck==='hub'?6:truck?8:5;for(let i=0;i<N;i++){const a=i/N*Math.PI*2,q=add(new T.CircleGeometry(R*(truck?.1:.17),16),M.trim,Math.cos(a)*R*.62,Math.sin(a)*R*.62,s*h*(.47-d),g);if(s<0)q.rotation.y=Math.PI;
    const b=(i+.5)/N*Math.PI*2;const n=add(new T.CylinderGeometry(R*.045,R*.045,.03,6),M.chrome,Math.cos(b)*R*.24,Math.sin(b)*R*.24,s*h*(truck?.8:.58),g);n.rotation.x=Math.PI/2}
}

/* ── 燈 ── */
let glowT;
const mkGlow=()=>canvasTex(128,128,(c,w)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba(255,255,255,.75)');g.addColorStop(.35,'rgba(255,255,255,.22)');g.addColorStop(.7,'rgba(255,255,255,.04)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,w)});
/* key：數字＝跟燈條第幾顆同步；'A'／'B'＝燈條左半／右半；'H' 頭燈、'T' 尾燈、'L'／'R' 方向燈 */
function lamp(key,mesh,col,off,size,pos,pw=2.4){
  const m=new T.MeshStandardMaterial({color:off,roughness:.25,emissive:col,emissiveIntensity:0});mesh.material=m;mesh.castShadow=false;let s=null;
  if(size){s=new T.Sprite(new T.SpriteMaterial({map:glowT,color:col,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));s.scale.setScalar(size);s.position.set(...pos);s.visible=false;G.add(s)}
  L.push({key,m,s,pw:col===RED?pw*.85:col===AMB?pw*.5:pw*.6,on:null,at:s&&s.position.clone()})}
const RED='#ff1408',ROFF='#5d0a0d',AMB='#ff9a10',AOFF='#7a4408',WHT='#fff3dc';

/* 輪拱內側塗黑，看過去不會是紅的隧道 */
const well=(x,r,y0,hw)=>box(r*2-.01,r-.01,hw*2-.62,M.dark,x,y0+r/2,0,0);
const shutterT=()=>canvasTex(64,256,(c,w,h)=>{for(let y=0;y<h;y+=16){const g=c.createLinearGradient(0,y,0,y+16);g.addColorStop(0,'#70767b');g.addColorStop(.18,'#dfe3e6');g.addColorStop(.6,'#c3c8cc');g.addColorStop(.92,'#9aa0a5');g.addColorStop(1,'#565b60');c.fillStyle=g;c.fillRect(0,y,w,16)}},[1,1]);
const shMat=h=>{const t=shutterT();t.wrapT=T.RepeatWrapping;t.repeat.set(1,h/1.3);return new T.MeshStandardMaterial({map:t,roughness:.42,metalness:.55,...D2})};
const chevT=()=>canvasTex(128,256,(c,w,h)=>{c.fillStyle='#f3c60a';c.fillRect(0,0,w,h);c.fillStyle='#c20d12';for(let y=-w;y<h+w;y+=64){c.beginPath();c.moveTo(0,y+w);c.lineTo(w,y);c.lineTo(w,y+32);c.lineTo(0,y+w+32);c.fill()}});

/* ══ 小型水箱消防車：照祥祥給的照片做，雙排座駕駛艙＋兩片捲門。車牌、廠徽和捐贈人姓名不做 ══ */
const KAI='"Kaiti TC","BiauKai","DFKai-SB","STKaiti","KaiTi",'+FONT;
/* 一般字貼圖。sp 是字距，lean 是斜體 */
function decalM(s,color,{font=KAI,sp=.06,lean=0,wt=900}={}){const H=160,c0=document.createElement('canvas').getContext('2d');c0.font=`${wt} ${H*.84}px ${font}`;const C=[...s],ws=C.map(q=>c0.measureText(q).width),W=Math.ceil(ws.reduce((a,b)=>a+b,0)+H*sp*(C.length-1)+H*(.16+Math.abs(lean)));
  return[new T.MeshStandardMaterial({map:canvasTex(W,H,c=>{c.transform(1,0,-lean,1,lean*H*.9,0);c.fillStyle=color;c.strokeStyle=color;c.lineWidth=H*.022;c.font=`${wt} ${H*.84}px ${font}`;c.textBaseline='middle';let x=H*.08;C.forEach((q,i)=>{c.fillText(q,x,H*.53);c.strokeText(q,x,H*.53);x+=ws[i]+H*sp})}),transparent:true,roughness:.45,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),W/H]}
/* 車身兩側的字。x 是靠車頭那端；rev＝右側照台灣的寫法從車頭往車尾寫（從外面看是由右到左） */
function sideText(s,color,h,xf,y,o={}){both(q=>{const t=q>0&&o.rev?[...s].reverse().join(''):s,[m,k]=decalM(t,color,o),w=h*k,g=new T.PlaneGeometry(w,h);if(q<0)g.rotateY(Math.PI);g.translate(xf-w/2,y,q*(HW+.011));taper(g);add(g,m).castShadow=false})}
/* 貼在側面或正面的圖案 */
const picM=t=>new T.MeshStandardMaterial({map:t,transparent:true,roughness:.45,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
const sidePic=(t,w,h,x,y)=>both(q=>{const g=new T.PlaneGeometry(w,h);if(q<0)g.rotateY(Math.PI);g.translate(x,y,q*(HW+.011));taper(g);add(g,picM(t)).castShadow=false});
/* 簡化的金色飛鳥，不是官方徽章的描圖 */
const birdT=()=>canvasTex(256,256,c=>{c.fillStyle='#eab31c';const fe=(P)=>{c.beginPath();c.moveTo(P[0],P[1]);c.quadraticCurveTo(P[2],P[3],P[4],P[5]);c.quadraticCurveTo(P[6],P[7],P[0],P[1]);c.fill()};
  for(const s of[1,-1]){c.save();c.translate(128,0);c.scale(s,1);fe([14,206,112,178,98,14,84,150]);for(let i=0;i<5;i++)fe([18+i*3,212-i*14,72+i*9,196-i*22,116-i*2,128-i*19+40,70+i*6,176-i*17]);c.restore()}
  c.beginPath();c.moveTo(112,92);c.bezierCurveTo(150,84,150,120,140,140);c.bezierCurveTo(168,176,150,214,128,240);c.bezierCurveTo(104,214,94,178,122,140);c.bezierCurveTo(130,122,124,110,112,108);c.lineTo(94,112);c.closePath();c.fill();
  c.lineWidth=6;c.strokeStyle='#eab31c';c.lineCap='round';c.beginPath();c.moveTo(122,90);c.quadraticCurveTo(136,66,158,70);c.stroke();
  c.fillStyle='#17409c';c.beginPath();c.arc(128,34,19,0,7);c.fill();c.fillStyle='#fff';c.beginPath();for(let i=0;i<24;i++){const a=i*Math.PI/12,r=i%2?8:15;c.lineTo(128+r*Math.sin(a),34-r*Math.cos(a))}c.fill()});
const discT=()=>canvasTex(256,256,c=>{c.fillStyle='#f4c11b';c.beginPath();c.arc(128,128,124,0,7);c.fill();c.fillStyle='#c9671a';for(let i=0;i<16;i++){const a=i*Math.PI/8;c.beginPath();c.arc(128+98*Math.cos(a),128+98*Math.sin(a),8,0,7);c.fill()}
  c.fillStyle='#f7f2e2';c.beginPath();c.arc(128,128,56,0,7);c.fill();c.fillStyle='#16181b';c.beginPath();c.arc(128,128,56,-Math.PI/2,Math.PI/2);c.arc(128,156,28,Math.PI/2,-Math.PI/2,true);c.arc(128,100,28,Math.PI/2,-Math.PI/2);c.fill();c.beginPath();c.arc(128,100,9,0,7);c.fill();c.fillStyle='#f7f2e2';c.beginPath();c.arc(128,156,9,0,7);c.fill()});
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
  box(ra*2-.04,.5,1.3,M.dark,F,.62,0,0);flare(F,cy,ra,.055,cb,M.trim);
  slab([3.246,1.385],[2.915,2.2],1.8,1.64,M.glass,.01,.09);
  rod([3.28,1.39,.06],[3.16,1.52,.66],.012,M.black);rod([3.28,1.39,-.7],[3.16,1.52,-.1],.012,M.black);
  side(rpoly([[3.1,1.3],[2.78,2.14],[2.02,2.14],[2.02,1.52],[2.36,1.47]],[.06,.1,.07,.06,.1]),M.glass);side(rpoly(rect(1.14,1.52,1.84,2.14),.07),M.glass);
  {const o=rpoly([[2.94,.98],[3.13,1.28],[2.8,2.2],[1.95,2.2],[1.95,.74],[2.0,.74],[2.0,.72]],.04);const S=rpoly([[3.15,1.02],[3.15,1.29],[2.81,2.21],[1.94,2.21],[1.94,.93]],.05);S.holes.push(rpoly([[3.138,1.03],[3.138,1.287],[2.8,2.198],[1.952,2.198],[1.952,.94]],.05,new T.Path()));side(S,M.line,.005)}
  sLine(1.02,.71,1.9,2.21,M.line,.06);
  /* 黃色斜紋，上緣往車尾倒 */
  const slash=(x,w,y0,y1,k,m,off=.007)=>side(rpoly([[x,y0],[x+w,y0],[x+w-(y1-y0)*k,y1],[x-(y1-y0)*k,y1]],.001),m,off);
  for(let i=0;i<6;i++)slash(1.17+i*.315,.155,1.0,1.25,.62,M.fluo);side(rpoly([[2.94,1.0],[3.1,1.0],[2.79,1.25],[2.785,1.25]],.001),M.fluo,.007);
  both(s=>{for(const x of[1.13,2.1]){box(.1,.25,.035,M.black,x,1.11,s*1.005,.03);box(.045,.17,.03,M.trim,x+.0,1.11,s*1.026,.012)}});
  sideText('臺北市政府消防局','#ffffff',.105,3.0,.915,{rev:1});sideText('總重7.5噸','#ffffff',.06,3.0,.835);sideText('限乘7人','#ffffff',.06,3.0,.775);
  both(s=>{const t=box(.12,.055,.03,M.chrome,3.06,.7,s*1.0,.012);lamp(s>0?'R':'L',t,AMB,'#d8dcdf',.3,[3.06,.7,s*1.05]);
    /* 大後視鏡：從車頂彎下來的支架 */
    rod([2.95,2.2,s*.93],[3.12,2.16,s*1.16],.014,M.black);rod([3.12,2.16,s*1.16],[3.16,1.4,s*1.18],.014,M.black);rod([3.16,1.4,s*1.18],[3.14,1.3,s*.98],.014,M.black);
    box(.09,.42,.22,M.black,3.17,1.88,s*1.2,.04);const g=add(new T.PlaneGeometry(.18,.36),M.chrome,3.12,1.88,s*1.2);g.rotation.y=-Math.PI/2;box(.08,.17,.16,M.black,3.15,1.26,s*1.1,.035)});
  /* ── 車頭 ── */
  {const W=M.black;/* 水箱罩三條黑縫，越下面越寬 */
    for(const[w,y,h]of[[.94,1.035,.05],[.86,.925,.055]]){fPoly([[-w/2,y+h/2],[w/2,y+h/2],[w/2-.08,y-h/2],[-w/2+.08,y-h/2]],W,3.312,.015)}
    fPoly([[-.62,.84],[.62,.84],[.56,.745],[-.56,.745]],M.trim,3.308,.01);for(let i=0;i<3;i++)box(.012,.008,1.08,M.black,3.312,.765+i*.025,0,0);
    both(s=>{for(const y of[1.02,.925])fPoly([[s*.5,y+.03],[s*.65,y+.035],[s*.63,y-.035],[s*.54,y-.03]].sort?[[s*.5,y+.03],[s*.65,y+.035],[s*.63,y-.035],[s*.54,y-.03]]:[],W,3.312,.008);
      const q=box(.03,.05,.13,M.black,3.3,1.15,s*.56,.012);lamp(s>0?'A':'B',q,RED,'#2a1416',.34,[3.36,1.15,s*.56])})}
  both(s=>{/* 直立式大燈：上面銀色燈殼、下面透明燈 */
    box(.1,.5,.27,M.lens,3.255,.97,s*.835,.04);box(.02,.19,.2,M.silver,3.305,1.1,s*.83,.02);const t=box(.03,.1,.19,M.chrome,3.3,.95,s*.835,.02);lamp(s>0?'R':'L',t,AMB,'#cfd4d8',.34,[3.37,.95,s*.84]);
    const h=box(.03,.15,.2,M.chrome,3.303,.81,s*.835,.03);lamp('H',h,WHT,'#e8edf0',.5,[3.38,.81,s*.83],1.6);box(.2,.46,.035,M.lens,3.13,.97,s*.985,.015)});
  box(.3,.27,2.06,M.fire,3.25,.5,0,.07);both(s=>{face(.19,.09,M.trim,3.403,.5,s*.5,.015);face(.15,.085,M.chrome,3.403,.5,s*.82,.02);box(.16,.03,.02,M.chrome,3.15,.5,s*1.03,.005)});
  fText2('中崙11','#ffe14a',.1,[3.0,2.03],-.58);{const[m,k]=decalM('3號','#ffffff');face(.11*k,.11,m,3.322,1.15,-.32,.001).material=m;G.children.at(-1).geometry=(g=>{g.rotateY(Math.PI/2);return g})(new T.PlaneGeometry(.11*k,.11))}
  /* ── 車頂警示燈：薄型 LED，架在紅色鋼管上 ── */
  both(s=>{rod([2.75,2.36,s*.62],[2.42,2.5,s*.62],.02,M.fire);rod([2.1,2.35,s*.62],[2.42,2.5,s*.62],.02,M.fire)});rod([2.42,2.49,-.7],[2.42,2.49,.7],.02,M.fire);
  {const n=12;box(.24,.02,1.3,M.black,2.52,2.515,0,.008);for(let i=0;i<n;i++){const z=.79-i*1.58/(n-1),e=Math.max(0,Math.abs(z)-.5),o=box(.26-e*.25,.055,.128,M.red,2.52-e*.42,2.552,z,.018);o.rotation.y=(z>0?1:-1)*(e?.42:0);lamp({i,n},o,RED,'#cfd3d6',.42,[2.54-e*.42,2.56,z],2.6)}box(.14,.012,1.34,M.black,2.5,2.586,0,.004)}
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
  both(s=>{for(const x of[.79,-1.1])box(.02,.6,.02,M.silver,x,.66,s*(HW+.004),.003);for(const x of[.82,-1.2])box(.03,.075,.02,M.yellowF,x,.75,s*(HW+.006),.008);
    box(4.16,.012,.02,M.line,-1.22,2.37,s*HW,.003);
    /* 側面照明燈 */
    for(const x of[-.35,-2.35]){box(.2,.1,.05,M.chrome,x,2.5,s*(HW+.05),.015);const l=box(.18,.08,.02,M.chrome,x,2.48,s*(HW+.085),.008);l.rotation.x=s*.35;rod([x,2.5,s*HW],[x,2.5,s*(HW+.04)],.02,M.black)}
  });
  sideText('臺北市政府消防局','#ffffff',.215,.72,2.2,{rev:1,sp:.02});sideText('小型水箱消防車','#ffffff',.2,-1.72,2.2,{rev:1,sp:.02});
  sidePic(birdT(),.24,.24,.42,2.56);
  both(q=>{const put=(t,h,c,y,o)=>{const[m,k]=decalM(t,'#ffffff',o),g=new T.PlaneGeometry(h*k,h);if(q<0)g.rotateY(Math.PI);g.translate(c,y,q*(HW+.011));add(g,m).castShadow=false;return h*k};
    const w=put('RESCUE',.23,-.3,.54,{font:'"Arial Black",Impact,Arial,sans-serif',lean:.25,sp:.01});put('119',.14,-.3-q*(w/2+.1),.61,{font:'Arial,Helvetica,sans-serif',lean:.25,sp:0})});
  /* ── 車頂和水砲 ── */
  box(1.9,.02,1.9,M.deck,-2.3,2.665,0,0);both(s=>{rod([-3.22,2.78,s*.98],[-1.4,2.78,s*.98],.016,M.chrome);for(const x of[-3.2,-2.6,-2.0,-1.42])rod([x,2.65,s*.98],[x,2.78,s*.98],.012,M.chrome)});
  cyl(.1,.18,M.fire,-1.75,2.76,0);add(new T.SphereGeometry(.1,18,12),M.fire,-1.75,2.88,0);rod([-1.75,2.9,0],[-1.15,3.06,0],.042,M.fire);rod([-1.18,3.055,0],[-1.0,3.1,0],.058,M.black);
  for(const z of[.35,.7])rod([-3.25,2.86,z],[-1.95,2.86,z],.024,M.silver);for(let i=0;i<5;i++)rod([-3.15+i*.28,2.86,.35],[-3.15+i*.28,2.86,.7],.013,M.silver);
  /* ── 車尾（照片沒拍到，先照同類車的樣子做）── */
  {const X=-3.3,q=new T.PlaneGeometry(1.2,1.25);q.rotateY(-Math.PI/2);q.translate(X-.006,1.6,0);const m=shMat(1.25);m.map.repeat.y=1.9;m.color.set('#c3c8cc');add(q,m).castShadow=false;for(const z of[.61,-.61])box(.02,1.28,.03,M.silver,X-.006,1.6,z,.004);box(.03,.035,1.2,M.silver,X-.012,.98,0,.008);
    const ch=chevT(),cm=new T.MeshStandardMaterial({map:ch,roughness:.5,...D2}),c2=cm.clone();c2.map=ch.clone();c2.map.wrapS=T.RepeatWrapping;c2.map.repeat.x=-1;
    both(s=>{const p=new T.PlaneGeometry(.32,.95);p.rotateY(-Math.PI/2);p.translate(X-.006,1.62,s*.83);add(p,s>0?cm:c2).castShadow=false;
      const o=box(.05,.12,.24,M.red,X-.01,2.5,s*.82,.03);lamp(s>0?'A':'B',o,RED,ROFF,.5,[X-.09,2.5,s*.82]);const t=box(.04,.1,.28,M.red,X-.01,.86,s*.82,.02);lamp('T',t,'#ff2010','#7c0b0d',.28,[X-.07,.86,s*.82],1.1);const u=box(.04,.09,.28,M.red,X-.01,.75,s*.82,.02);lamp(s>0?'R':'L',u,AMB,AOFF,.38,[X-.07,.75,s*.82])});
    box(.22,.1,2.04,M.deck,X-.1,.42,0,.02);for(const z of[-.1,-.42])rod([X-.07,.9,z],[X-.07,2.9,z],.016,M.chrome);for(let i=0;i<7;i++)rod([X-.07,1.0+i*.27,-.1],[X-.07,1.0+i*.27,-.42],.012,M.chrome);fText('119','#ffffff',.2,[X-.01,2.32],0,true)}
  both(s=>{wheel(F,s*.85,r,.23,'hub');wheel(B,s*.88,r,.21,true);wheel(B,s*.64,r,.21,true)});cyl(.05,1.6,M.dark,F,r,0,'z');cyl(.07,1.6,M.dark,B,r,0,'z');
  return{cx:0,cy:1.38,R:3.6,H:3.1}
}
/* 擋風玻璃或引擎蓋上的字：ang 是從垂直往後倒多少 */
function fText2(s,color,h,a,z,ang=.39,o){const[m,k]=decalM(s,color,o),q=add(new T.PlaneGeometry(h*k,h),m,a[0]+.02,a[1],-z);q.rotation.order='YXZ';q.rotation.set(-ang,Math.PI/2,0);q.castShadow=false;return q}

/* ══ 勤務車：暗紅色長軸廂型車，照影片做 ══ */
function duty(){
  const y0=.27,F=1.66,B=-1.72,r=.34,a=.4,cy=.3;TP=.085;TY=.95;HW=.95;
  box(4.4,.16,1.4,M.dark,0,.28,0,0);
  hull([[2.5,y0],[2.6,.38],[2.63,.7],[2.59,.94],[2.44,1.06],[1.76,1.24],[1.08,1.8],[.66,1.93],[-.6,1.98],[-2.42,1.95],[-2.58,1.82],[-2.7,1.05],[-2.72,.5],[-2.66,y0]],[0,.08,.12,.09,.14,.12,.3,.3,.8,.12,.1,.3,.1,0],[[F,a,cy],[B,a,cy]],y0,1.9,.13,M.wine);
  for(const x of[F,B])box(a*2-.03,.44,1.34,M.dark,x,.5,0,0);flare(F,cy,a,.012,y0,M.lineR);flare(B,cy,a,.012,y0,M.lineR);
  slab([1.735,1.262],[1.1,1.785],1.6,1.34,M.glass,.012,.09);rod([1.77,1.265,.02],[1.56,1.44,.62],.009,M.black);rod([1.77,1.265,-.64],[1.56,1.44,-.04],.009,M.black);
  /* 車窗 */
  side(rpoly([[1.5,1.16],[.92,1.7],[.34,1.74],[.34,1.12]],[.05,.12,.05,.05]),M.glass);side(rpoly([[.2,1.12],[.2,1.75],[-2.3,1.75],[-2.42,1.64],[-2.46,1.13]],[.06,.06,.1,.1,.06]),M.glass);
  for(const[x0,x1]of[[-.42,.14],[-.98,-.48],[-2.3,-1.1]])side(rpoly(rect(x0,1.18,x1,1.69),.05),M.glassG,.008);
  seam([[1.2,.36],[1.36,.86],[1.62,1.14],[.96,1.79],[.27,1.82],[.27,.36],[1.2,.36]],M.lineR);seam([[.24,1.82],[-.98,1.82],[-.98,.72],[-1.2,.4]],M.lineR);side(rpoly(rect(-2.6,1.045,1.9,1.053),.001),M.lineR,.006);side(rpoly(rect(-2.6,.48,2.2,.487),.001),M.lineR,.006);sRect(-2.45,.845,-1.02,.853,M.lineR,.006,.001);
  both(s=>{for(const x of[.48,.06])box(.17,.035,.03,M.wine,x,1.07,s*.945,.014);
    box(.1,.05,.14,M.black,1.28,1.16,s*.97,.02);const o=box(.14,.2,.24,M.wine,1.27,1.25,s*1.1,.07);const g=add(new T.PlaneGeometry(.19,.15),M.chrome,1.197,1.25,s*1.1);g.rotation.y=-Math.PI/2;
    const t=box(.1,.025,.02,M.chrome,2.08,.93,s*.95,.008);lamp(s>0?'R':'L',t,AMB,'#d8dcdf',.24,[2.08,.93,s*1.0])});
  /* 車身的字 */
  const dT=discT(),bT=birdT();sidePic(dT,.15,.15,1.3,.935);sideText('松山媽祖','#ffffff',.16,1.2,.935,{sp:.1});sidePic(bT,.36,.34,.86,.7);
  sideText('臺北市義勇消防總隊','#ffffff',.068,1.19,.505,{sp:.12});sideText('消防後勤車','#ffffff',.068,1.03,.425,{sp:.12});
  sideText('松山媽祖貳拾壹號','#ffffff',.105,-.12,.935,{sp:.08});sideText('台北市松山慈祐宮 捐贈','#ffffff',.078,-.05,.78,{sp:.08});
  /* ── 車頭 ── */
  slab([2.625,.76],[2.585,.95],1.02,1.08,M.trim,.014,.02);for(const[y,t]of[[.8,.02],[.855,.008],[.905,.02]])box(.018,t,1.03,M.chrome,2.642-(y-.76)*.22,y,0,.004);
  slab([2.6,.4],[2.622,.57],1.36,1.44,M.trim,.012,.05);for(const y of[.44,.485,.53])box(.012,.01,1.36,M.black,2.628,y,0,.003);box(.02,.02,1.5,M.chrome,2.575,.335,0,.006);
  both(s=>{const S=[[2.5,.785],[2.5,.955],[2.25,1.0],[2.36,.83]];/* 大燈：正面一片、側面包過去 */
    box(.3,.19,.4,M.lens,2.47,.868,s*.745,.07);const h=cyl(.055,.03,M.chrome,2.605,.865,s*.65,'x');lamp('H',h,WHT,'#e8edf0',.44,[2.7,.865,s*.66],1.6);const d=cyl(.05,.03,M.chrome,2.598,.865,s*.78,'x');lamp('H',d,WHT,'#dfe5e9',.36,[2.69,.865,s*.78],1.2);
    side(rpoly(S.map(p=>[p[0]-.05,p[1]]),.03),M.lens,.006,[s]);const q=box(.03,.045,.14,M.black,2.64,.665,s*.3,.01);lamp(s>0?'A':'B',q,RED,'#2a1416',.3,[2.7,.665,s*.3])});
  {const p=add(new T.PlaneGeometry(.13,.13),picM(dT),2.13,1.152,.34);p.rotation.order='YXZ';p.rotation.set(-1.27,Math.PI/2,0);p.castShadow=false}fText2('松山媽祖','#ffffff',.14,[2.11,1.152],.06,1.3,{sp:.12});
  /* ── 車頂警示燈：六顆紅色，跟主畫面消防車的燈條同款 ── */
  {const X=.5,Y=2.07;both(s=>box(.18,.1,.09,M.black,X,1.97,s*.45,.02));box(.3,.045,1.36,M.silver,X,Y-.045,0,.015);[[.61,.11],[.44,.2],[.225,.2],[-.225,.2],[-.44,.2],[-.61,.11]].forEach(([z,w],i)=>{const o=box(.27,.1,w,M.red,X,Y+.025,z,.035);lamp(i,o,RED,'#8a0d10',.5,[X+.02,Y+.03,z],2.8)});box(.26,.1,.22,M.black,X,Y+.025,0,.02);box(.25,.014,1.34,M.silver,X,Y+.08,0,.005)}
  /* ── 車尾 ── */
  const bx=y=>y>1.05?-2.7+(y-1.05)*.16:-2.71,tilt=-.158;
  {const rear=(w,h,m,y,z=0,off=.012,rr=.05)=>{const g=new T.ShapeGeometry(rpoly(rect(-w/2,-h/2,w/2,h/2),rr),8);g.rotateY(-Math.PI/2);const o=add(g,m,bx(y)-off,y,z);o.rotation.z=y>1.05?tilt:0;o.castShadow=false;return o};
    rear(1.42,.56,M.glass,1.45);box(.02,.012,1.5,M.lineR,bx(.5)-.003,.5,0,0);rear(.56,.15,M.lineR,.72,0,.008,.03);
    const rt=(s,h,y,z)=>{const[m,k]=decalM(s,'#ffffff',{sp:.1}),g=new T.PlaneGeometry(h*k,h);g.rotateY(-Math.PI/2);const o=add(g,m,bx(y)-.018,y,z);o.castShadow=false};rt('松山媽祖',.125,.98,-.24);rt('永保安康',.095,.98,.38);const d=rear(.15,.15,picM(dT),.98,-.6,.018,.001);d.geometry=(g=>{g.rotateY(-Math.PI/2);return g})(new T.PlaneGeometry(.15,.15));
    both(s=>{const t=box(.1,.34,.17,M.red,-2.675,.86,s*.85,.03);lamp('T',t,'#ff2010','#8c0d10',.26,[-2.78,.9,s*.83],1.0);const u=box(.03,.07,.12,M.red,-2.73,.93,s*.85,.01);lamp(s>0?'R':'L',u,AMB,'#d9c9c4',.3,[-2.8,.93,s*.85]);
      const q=box(.03,.05,.16,M.red,bx(1.78)+.0,1.79,s*.3,.012);lamp(s>0?'A':'B',q,RED,ROFF,.32,[bx(1.78)-.07,1.79,s*.3])});
    box(.16,.2,1.8,M.wine,-2.68,.38,0,.06);box(.03,.03,1.5,M.redF,-2.765,.36,0,.01)}
  both(s=>{wheel(F,s*.8,r,.22,'spoke');wheel(B,s*.8,r,.22,'spoke')});TP=0;
  return{cx:0,cy:1.0,R:2.9,H:2.2}
}

/* ══ 救護車（高頂廂型車）══ */
function amb(){
  const y0=.4,F=1.86,B=-1.66,r=.355,a=.43;TP=.045;TY=.4;HW=.98;
  box(4.6,.2,1.5,M.dark,0,.38,0,0);
  hull([[2.74,y0],[2.83,.62],[2.8,.98],[2.62,1.16],[2.06,1.31],[1.3,2.1],[.98,2.44],[.5,2.54],[-2.5,2.54],[-2.72,2.4],[-2.8,y0]],[0,.14,.16,.16,.1,.16,.2,.3,.16,.16,0],[[F,a],[B,a]],y0,1.96,.13,M.white);well(F,a,y0,.95);well(B,a,y0,.95);
  slab([2.02,1.345],[1.31,2.085],1.66,1.5,M.glass,.01,.1);rod([2.06,1.35,.05],[1.78,1.63,.6],.009,M.black);rod([2.06,1.35,-.62],[1.78,1.63,-.06],.009,M.black);
  /* 側窗：前門、側滑門（霧面）、後側（霧面）*/
  side(rpoly([[1.86,1.33],[1.2,2.0],[.62,2.0],[.62,1.33]],[.05,.1,.06,.06]),M.glass);side(rpoly(rect(-.78,1.42,.34,2.0),.06),M.frost);side(rpoly(rect(-2.48,1.42,-1.04,2.0),.06),M.frost);
  sLine(-.78,1.42,.34,2.0,M.trim,.06,.022);sLine(-2.48,1.42,-1.04,2.0,M.trim,.06,.022);
  {const S=rpoly([[1.38,.5],[1.38,.82],[1.98,1.26],[1.22,2.07],[.52,2.07],[.52,.5]],.05);S.holes.push(rpoly([[1.37,.51],[1.37,.825],[1.965,1.262],[1.215,2.06],[.53,2.06],[.53,.51]],.05,new T.Path()));side(S,M.lineW,.005)}
  sLine(-.9,.5,.46,2.16,M.lineW,.06,.01);side(rpoly(rect(-2.62,1.27,-.94,1.29),.005),M.lineW,.008,[1,-1]);
  /* 紅橘腰線 */
  sRect(-2.74,1.0,2.36,1.2,M.redF,.007,0);sRect(-2.74,.94,2.5,.975,M.orangeF,.007,0);sRect(-2.72,2.2,.84,2.25,M.redF,.007,0);
  sText('救護',"#c20d12",.28,-.22,.76);sText('119',"#c20d12",.2,-2.35,.76);
  both(s=>{const z=s*HW*(1-.9*TP*.9);box(.17,.035,.03,M.black,.68,1.25,s*.955,.012);box(.17,.035,.03,M.black,-.76,1.25,s*.955,.012);
    rod([1.66,1.38,s*.92],[1.68,1.42,s*1.1],.03,M.black);box(.13,.25,.2,M.white,1.68,1.5,s*1.14,.05);const g=add(new T.PlaneGeometry(.16,.2),M.chrome,1.612,1.5,s*1.14);g.rotation.y=-Math.PI/2});
  /* 車頭 */
  slab([2.825,.73],[2.8,.96],1.06,1.1,M.trim,.008,.04);for(let i=0;i<3;i++)box(.03,.022,1.02,M.chrome,2.832-i*.006,.775+i*.07,0,.008);
  box(.2,.24,1.84,M.black,2.76,.53,0,.07);box(.05,.1,.9,M.dark,2.86,.5,0,.02);
  both(s=>{const h=box(.13,.19,.33,M.chrome,2.76,.89,s*.74,.06);lamp('H',h,WHT,'#dfe6ea',.5,[2.87,.89,s*.72],1.6);const t=box(.22,.15,.07,M.chrome,2.66,.89,s*.925,.03);lamp(s>0?'R':'L',t,AMB,AOFF,.38,[2.74,.89,s*.97]);
    const q=box(.04,.07,.2,M.red,2.845,.66,s*.36,.015);lamp(s>0?'A':'B',q,RED,ROFF,.36,[2.9,.66,s*.36]);cyl(.045,.04,M.chrome,2.86,.54,s*.68,'x')});
  fText('救護車','#c20d12',.3,[2.33,1.262],1.34,false);
  /* 車頂警示燈：橢圓長條、四顆 */
  const Y=2.6,X=.62;{const S=new T.Shape();S.absellipse(0,0,.84,.17,0,Math.PI*2);const g=new T.ExtrudeGeometry(S,{depth:.11,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:3,curveSegments:40});g.rotateX(-Math.PI/2);g.rotateY(Math.PI/2);add(toCreasedNormals(g,.6),new T.MeshPhysicalMaterial({color:'#5a0d12',roughness:.18,clearcoat:1,transparent:true,opacity:.72}),X,Y-.02,0);box(.24,.06,1.3,M.black,X,Y-.06,0,.02)}
  [.62,.215,-.215,-.62].forEach((z,i)=>{const o=box(Math.abs(z)>.5?.3:.375,.085,.29,M.red,X,Y+.04,z,.04);lamp(i,o,RED,'#8a1a1c',.62,[X+.06,Y+.08,z],2.8)});
  /* 側邊、車尾 */
  both(s=>{const i=s>0?0:1;[-2.35,-.95,.3].forEach((x,k)=>{const o=box(.26,.085,.05,M.red,x,2.33,s*.9,.02);lamp(((k&1)^i)?'B':'A',o,RED,ROFF,.42,[x,2.33,s*.96])})});
  const R=-2.8,bx=y=>R+(y-.4)/(2.4-.4)*.08;
  slab([bx(1.42),1.42],[bx(2.05),2.05],.01,.01,M.trim,0);
  both(s=>{const g=rpoly(rect(s>0?.05:-.72,0,s>0?.72:-.05,.62),.05),q=new T.ShapeGeometry(g,8);q.rotateY(-Math.PI/2);const o=add(q,M.glass,bx(1.42)-.012,1.42,0);o.rotation.z=-.04;o.castShadow=false;
    const c=box(.05,.2,.24,M.red,bx(2.3)-.02,2.28,s*.66,.03);lamp(s>0?'A':'B',c,RED,ROFF,.5,[bx(2.3)-.1,2.28,s*.66]);
    const t=box(.06,.42,.12,M.red,bx(1.1)-.015,1.14,s*.86,.03);lamp('T',t,'#ff2010','#7c0b0d',.3,[bx(1.1)-.09,1.2,s*.86],1.1);const u=box(.06,.13,.12,M.red,bx(.85)-.015,.85,s*.87,.03);lamp(s>0?'R':'L',u,AMB,AOFF,.38,[bx(.85)-.09,.85,s*.87])});
  {const st=(y,h,m)=>{const q=new T.PlaneGeometry(1.5,h);q.rotateY(-Math.PI/2);const o=add(q,m,bx(y)-.01,y,0);o.rotation.z=-.04;o.castShadow=false};st(1.1,.2,M.redF);st(.955,.035,M.orangeF);st(2.28,.0,M.redF);
    for(const[z,y,w,h]of[[0,1.32,.014,1.75],[.77,1.32,.012,1.75],[-.77,1.32,.012,1.75]])box(.012,h,w,M.lineW,bx(y)-.006,y,z,0).rotation.z=-.04;
    box(.04,.05,.22,M.chrome,bx(1.3)-.02,1.3,-.16,.015);fText('救護','#c20d12',.2,[bx(.75)-.014,.74],0,true)}
  box(.24,.2,1.86,M.black,-2.82,.47,0,.06);box(.2,.03,1.1,M.deck,-2.86,.585,0,.008);
  both(s=>{wheel(F,s*.83,r,.235,false);wheel(B,s*.83,r,.235,false)});TP=0;
  return{cx:0,cy:1.2,R:3.05,H:2.75}
}

/* ── 場景 ── */
window.V3D=(cv,get)=>{
  const rd=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});rd.toneMapping=T.NeutralToneMapping;rd.toneMappingExposure=1;rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFShadowMap;rd.shadowMap.autoUpdate=false;
  const sc=new T.Scene(),pm=new T.PMREMGenerator(rd);sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;sc.environmentIntensity=.62;
  const cam=new T.PerspectiveCamera(32,1,.1,80),oc=new OrbitControls(cam,cv);oc.enablePan=false;oc.enableDamping=true;oc.dampingFactor=.08;oc.minPolarAngle=.25;oc.maxPolarAngle=1.53;oc.rotateSpeed=.8;
  const sun=new T.DirectionalLight('#eaf1ff',1.5);sun.position.set(5,9,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:25});sun.shadow.normalBias=.02;sun.shadow.radius=5;sc.add(sun,new T.HemisphereLight('#b9c8dc','#15181c',.5));
  glowT=mkGlow();mats();
  const fade=canvasTex(512,512,(c,w)=>{const g=c.createRadialGradient(256,256,0,256,256,256);g.addColorStop(0,'#fff');g.addColorStop(.45,'#aaa');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(0,0,w,w)});fade.colorSpace=T.NoColorSpace;
  const gr=new T.Mesh(new T.CircleGeometry(9,64),new T.MeshStandardMaterial({color:'#2e3339',roughness:.85,alphaMap:fade,transparent:true}));gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;sc.add(gr);
  /* 車底的接地陰影 */
  const sh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:canvasTex(128,128,(c,w)=>{const g=c.createRadialGradient(64,64,8,64,64,62);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(.6,'rgba(0,0,0,.65)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,w)}),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.005;sc.add(sh);
  /* 地面和車身的紅光：慢慢亮、慢慢暗，不跟著一閃一閃，大面積才不會快閃 */
  const spill=[1,-1].map(s=>{const p=new T.PointLight('#ff2410',0,12,1.5);p.position.set(0,1.6,s*4.2);sc.add(p);return p});
  const cars={};let cur='',info=null,run=false,raf=0,last=0,sp=0,tw=null,base=10,touched=false;const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const car=k=>{if(!cars[k]){G=new T.Group();L=[];const i=({amb,duty,fire}[k])();G.visible=false;sc.add(G);cars[k]={g:G,l:L,i}}return cars[k]};
  const V={q:[.72,1.27],f:[0,1.42],s:[Math.PI/2,1.42],b:[Math.PI-.62,1.27],t:[.5,.62]}; /* 角度從車頭起算（往車子右側繞）、從正上方往下 */
  const place=(az,po,d)=>{oc.target.set(info.cx,info.cy*.92,0);cam.position.set(info.cx+d*Math.sin(po)*Math.cos(az),info.cy*.92+d*Math.cos(po),d*Math.sin(po)*Math.sin(az))};
  const now=()=>{const v=cam.position.clone().sub(oc.target),d=v.length();return[Math.atan2(v.z,v.x),Math.acos(v.y/d),d]};
  /* 依角度算剛好放得下整台車的距離 */
  const dist=(az,po)=>{const t=Math.tan(cam.fov*Math.PI/360),w=Math.abs(Math.sin(az))*info.R+Math.abs(Math.cos(az))*1.5,near=Math.abs(Math.cos(az))*info.R*.8*Math.sin(po)+Math.abs(Math.sin(az))*1.2,h=info.H/2*Math.sin(po)+Math.cos(po)*(Math.abs(Math.cos(az))*info.R+1);return near+Math.max(w*.97/(t*cam.aspect),h*1.2/t)};
  const limit=()=>{base=dist(Math.PI/2,1.42);oc.minDistance=base*.42;oc.maxDistance=base*1.7};
  function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;rd.setPixelRatio(Math.min(devicePixelRatio||1,2));rd.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(info){limit();const[a,p]=now();place(a,p,dist(a,p));oc.update()}}
  function view(k){const[a,p]=V[k];touched=true;let[a0,p0,d0]=now();let da=((a-a0+Math.PI*3)%(Math.PI*2))-Math.PI;tw={t:0,a0,p0,d0,da,p,d:dist(a,p)}}
  function show(k){const c=car(k);if(cur)cars[cur].g.visible=false;cur=k;c.g.visible=true;info=c.i;sh.scale.set(info.R*2.25,{amb:2.7,duty:2.5,fire:2.9}[k],1);sh.position.x=info.cx;spill.forEach(p=>p.position.x=info.cx+.6);rd.shadowMap.needsUpdate=true;tw=null;limit();const[a,p]=V.q;place(a,p,dist(a,p));oc.update()}
  function frame(t){if(!run)return;raf=requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||0);last=t;
    if(tw){tw.t=Math.min(1,tw.t+dt/(calm?.001:.7));const e=1-(1-tw.t)**3;place(tw.a0+tw.da*e,tw.p0+(tw.p-tw.p0)*e,tw.d0+(tw.d-tw.d0)*e);if(tw.t>=1)tw=null}
    else if(!touched&&!calm){const[a,p]=now();const n=a+dt*.18;place(n,p,dist(n,p))}
    oc.update();const s=get(),n=s.bar.length,half=n/2;let any=false;
    for(const o of cars[cur].l){const k=o.key,on=k==='H'||k==='T'?s.power:k==='L'?s.left:k==='R'?s.right:k==='A'?s.bar.some((v,i)=>v&&i<half):k==='B'?s.bar.some((v,i)=>v&&i>=half):!!s.bar[k.n?Math.floor(k.i*n/k.n):k];
      if(on!==o.on){o.on=on;o.m.emissiveIntensity=on?o.pw:0;if(o.s)o.s.visible=on}if(on&&o.s)o.s.position.copy(cam.position).sub(o.at).setLength(.3).add(o.at)}
    sp+=((s.lit?1:0)-sp)*(1-Math.exp(-dt/.5));spill.forEach(p=>p.intensity=sp*3.5);rd.render(sc,cam)}
  oc.addEventListener('start',()=>{touched=true;tw=null});addEventListener('resize',()=>run&&size());
  return{show,view,size,start(){if(run)return;run=true;last=0;size();raf=requestAnimationFrame(frame)},stop(){run=false;cancelAnimationFrame(raf)},snap(a,p,k=1){touched=true;tw=null;place(a,p,dist(a,p)*k)}}
};
