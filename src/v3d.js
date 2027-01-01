/* 八德出勤模擬器：3D 消防車與救護車。全部用程式畫的通用車款，不是任何真車或廠牌的複製 */
import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {toCreasedNormals,mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* 從祥祥的照片和影片拉正、去背的真實字跡（白底黑遮罩），顏色在這裡上 */
import INK from './ink.json';
const INKT={'松山媽祖':'mazu','松山媽祖貳拾壹號':'num21','松山媽祖貳拾柒號':'num','臺北市政府消防局救護車':'bureau','臺北市政府消防局':'tfd','小型水箱消防車':'pump','台北市松山慈祐宮 捐贈':'don','永保安康':'safe','八德92':'bade','119RESCUE':'rescue'};
/* 圖片載好再畫上去；order 是反向排列時的字序 */
function inkTex(k,color,rev,after){const[w,h,b,cut]=INK[k],c=document.createElement('canvas');c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const im=new Image();
  im.onload=()=>{const x=c.getContext('2d');if(rev&&cut){let p=0;for(let i=cut.length-2;i>=0;i--){const l=cut[i+1]-cut[i];x.drawImage(im,cut[i],0,l,h,p,0,l,h);p+=l}}else x.drawImage(im,0,0);
    if(color){const d=x.getImageData(0,0,w,h),a=d.data,q=new T.Color(color),[R,G,B]=[q.r,q.g,q.b].map(v=>Math.round((v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)*255));for(let i=0;i<a.length;i+=4){a[i+3]=a[i];a[i]=R;a[i+1]=G;a[i+2]=B}x.putImageData(d,0,0)}
    after&&after(x,w,h);t.needsUpdate=true};im.src=(color?'data:image/png;base64,':'data:image/jpeg;base64,')+b;return[t,w/h]}
const std=(color,roughness=.6,metalness=0,o={})=>new T.MeshStandardMaterial({color,roughness,metalness,...o});
const paintM=c=>new T.MeshPhysicalMaterial({color:c,roughness:.38,metalness:.05,clearcoat:1,clearcoatRoughness:.08});
const D2={side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1};
let M;
function mats(){M={darkD:std('#08090a',.9,0,{side:T.DoubleSide}),red:paintM('#b40a10'),fire:paintM('#cf0a12'),wine:new T.MeshPhysicalMaterial({color:'#560c1b',roughness:.34,metalness:.45,clearcoat:1,clearcoatRoughness:.06}),lens:new T.MeshPhysicalMaterial({color:'#aeb7bd',roughness:.12,metalness:.55,clearcoat:1,...D2}),fluo:std('#d8f000',.45,0,{...D2,emissive:'#8a9a00',emissiveIntensity:.35}),stripe:std('#b5231c',.55,0,D2),crim:std('#a81219',.5,0,D2),char:std('#33373b',.72,.1),lineR:std('#21040a',.8,0,D2),lensD:std('#14171a',.15,.4,D2),glassG:std('#1b2426',.2,.3,D2),white:paintM('#e9ebec'),silver:std('#b9bec3',.38,.85),chrome:std('#e6e9ec',.14,1),black:std('#15171a',.62),trim:std('#0b0c0e',.5,.1,D2),dark:std('#08090a',.9),rubber:std('#121314',.92),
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
  let g=new T.ExtrudeGeometry(S,{steps:WP?16:1,depth:w-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:4,curveSegments:22});g.translate(0,0,-(w/2-bev));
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
const warp=g=>{if(!WP)return g;const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setX(i,x-WP*sstep(x)*(p.getZ(i)/.95)**2)}p.needsUpdate=true;return g};
const taper=g=>{if(TP){const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)*tz(p.getY(i)));p.needsUpdate=true}return warp(g)};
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
  if(truck==='steel'){for(let i=0;i<18;i++){const q=i/18*Math.PI*2,o=add(new T.CircleGeometry(R*.066,14),M.trim,Math.cos(q)*R*.66,Math.sin(q)*R*.66,s*h*.47,g);if(s<0)o.rotation.y=Math.PI}add(new T.CylinderGeometry(R*.3,R*.36,.03,24),M.black,0,0,s*h*.86,g).rotation.x=s*Math.PI/2;return}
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
function decalM(s,color,{font=KAI,sp=.06,lean=0,wt=900,rvs}={}){
  {const k=INKT[rvs||s];if(k){const[t,r]=inkTex(k,color,!!rvs);return[picM(t),r]}}
  const H=160,c0=document.createElement('canvas').getContext('2d');c0.font=`${wt} ${H*.84}px ${font}`;const C=[...s],ws=C.map(q=>c0.measureText(q).width),W=Math.ceil(ws.reduce((a,b)=>a+b,0)+H*sp*(C.length-1)+H*(.16+Math.abs(lean)));
  return[new T.MeshStandardMaterial({map:canvasTex(W,H,c=>{c.transform(1,0,-lean,1,lean*H*.9,0);c.fillStyle=color;c.strokeStyle=color;c.lineWidth=H*.022;c.font=`${wt} ${H*.84}px ${font}`;c.textBaseline='middle';let x=H*.08;C.forEach((q,i)=>{c.fillText(q,x,H*.53);c.strokeText(q,x,H*.53);x+=ws[i]+H*sp})}),transparent:true,roughness:.45,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),W/H]}
/* 車身兩側的字。x 是靠車頭那端；rev＝右側照台灣的寫法從車頭往車尾寫（從外面看是由右到左） */
function sideText(s,color,h,xf,y,o={}){both(q=>{const R=q>0&&o.rev,t=R?[...s].reverse().join(''):s,[m,k]=decalM(t,color,R?{...o,rvs:s}:o),w=h*k,g=new T.PlaneGeometry(w,h);if(q<0)g.rotateY(Math.PI);g.translate(xf-w/2,y,q*(HW+.011));taper(g);add(g,m).castShadow=false})}
/* 貼在側面或正面的圖案 */
const picM=t=>new T.MeshStandardMaterial({map:t,transparent:true,roughness:.45,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
const sidePic=(t,w,h,x,y)=>both(q=>{const g=new T.PlaneGeometry(w,h);if(q<0)g.rotateY(Math.PI);g.translate(x,y,q*(HW+.011));taper(g);add(g,picM(t)).castShadow=false});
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
  sideText('臺北市政府消防局','#ffffff',.12,3.0,.915,{rev:1});sideText('總重7.5噸','#ffffff',.06,3.0,.835);sideText('限乘7人','#ffffff',.06,3.0,.775);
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
  sideText('臺北市政府消防局','#ffffff',.23,.78,2.2,{rev:1,sp:.02});sideText('小型水箱消防車','#ffffff',.23,-1.72,2.2,{rev:1,sp:.02});
  sidePic(birdT('#f08a1e'),.29,.24,.42,2.58);
  both(q=>{const put=(t,h,c,y,o)=>{const[m,k]=decalM(t,'#ffffff',o),g=new T.PlaneGeometry(h*k,h);if(q<0)g.rotateY(Math.PI);g.translate(c,y,q*(HW+.011));add(g,m).castShadow=false;return h*k};
    put('119RESCUE',.27,-.32,.54,{})});
  /* ── 車頂和水砲 ── */
  box(1.9,.02,1.9,M.deck,-2.3,2.665,0,0);both(s=>{rod([-3.22,2.78,s*.98],[-1.4,2.78,s*.98],.016,M.chrome);for(const x of[-3.2,-2.6,-2.0,-1.42])rod([x,2.65,s*.98],[x,2.78,s*.98],.012,M.chrome)});
  cyl(.1,.18,M.fire,-1.75,2.76,0);add(new T.SphereGeometry(.1,18,12),M.fire,-1.75,2.88,0);rod([-1.75,2.9,0],[-1.15,3.06,0],.042,M.fire);rod([-1.18,3.055,0],[-1.0,3.1,0],.058,M.black);
  for(const[dy,w,x0,x1]of[[0,.19,-3.1,1.25],[.055,.15,-2.9,1.05]]){for(const k of[-1,1])box(x1-x0,.05,.03,M.silver,(x0+x1)/2,2.93+dy,-.66+k*w,.006);for(let x=x0+.15;x<x1;x+=.3)rod([x,2.93+dy,-.66-w],[x,2.93+dy,-.66+w],.013,M.silver)}for(const x of[-2.6,.5])box(.05,.1,.5,M.black,x,x<-1?2.8:2.88,-.66,.01);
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

/* ══ 廂型車共用的底子：車頭從上面看是弧形的，WP 是兩側往後彎多少 ══ */
const VAN={y0:.27,F:1.66,B:-1.72,r:.345,a:.4,cy:.3};
/* 貼在車頭、引擎蓋、擋風玻璃上的曲面：a、b 是側視圖上的下、上兩點；lo、hi 可讓上下緣隨左右變化 */
function gs(a,b,w0,w1,m,{off=.008,z=0,r=0,lo,hi,flip,nx=28,ny=3}={}){
  const g=new T.PlaneGeometry(1,1,nx,ny),p=g.attributes.position,dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),n=[dy/L,-dx/L];
  for(let i=0;i<p.count;i++){const u=p.getX(i),v0=p.getY(i)+.5,w=w0+(w1-w0)*v0;let c=0;if(r){const e=Math.max(0,r-(.5-Math.abs(u))*Math.max(w0,w1));c=(r-Math.sqrt(Math.max(0,r*r-e*e)))/L}
    const A=(lo?lo(u+.5):0)+c,B=(hi?hi(u+.5):1)-c,v=A+(B-A)*v0;p.setXYZ(i,a[0]+dx*v+n[0]*off,a[1]+dy*v+n[1]*off,z-(flip?-1:1)*u*w)}
  warp(g);if(flip)for(let i=0;i<g.index.count;i+=3){const t=g.index.getX(i);g.index.setX(i,g.index.getX(i+1));g.index.setX(i+1,t)}
  g.computeVertexNormals();const o=add(g,m);o.castShadow=false;return o}
/* 在 a→b 這段上，離 a 的距離 s、高 h 的字或圖 */
const onSeg=(a,b,s,h)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),q=t=>[a[0]+(b[0]-a[0])*t/L,a[1]+(b[1]-a[1])*t/L];return[q(s-h/2),q(s+h/2)]};
const gText=(t,c,h,a,b,s,z,o={})=>{const[m,k]=decalM(t,c,o);gs(...onSeg(a,b,s,h),h*k*(o.wide||1),h*k*(o.wide||1),m,{off:.014,z,flip:o.flip})};
const gPic=(tx,h,a,b,s,z)=>gs(...onSeg(a,b,s,h),h,h,picM(tx),{off:.014,z});
/* 車頭零件的位置跟著弧度走 */
const wx=(x,z)=>x-WP*sstep(x)*(z/.95)**2;
const nose=(o)=>{const{x,z}=o.position;o.position.x=wx(x,z);o.rotation.y-=-Math.atan(2*WP*z/(.95*.95))*1;return o};
const H0=[2.43,1.085],H1=[1.75,1.262],W1=[1.07,1.835];
function van(mat,top){
  const{y0,F,B,r,a,cy}=VAN;TP=.085;TY=.95;HW=.95;WP=.19;TB=1.9;TP2=top?.2:.085;
  box(4.2,.16,1.4,M.dark,-.1,.28,0,0);
  const front=[[2.46,y0],[2.56,.37],[2.6,.68],[2.565,.97],H0,H1,W1],R=[0,.07,.12,.1,.12,.08];
  if(top){hull([...front,[.95,1.9],[-2.6,1.9],[-2.7,1.05],[-2.72,.5],[-2.66,y0]],[...R,.03,.03,.03,.3,.1,0],[[F,a,cy],[B,a,cy]],y0,1.9,.09,mat);
    hull([[1.1,1.78],[1.08,1.86],[.56,2.38],[.1,2.58],[-2.38,2.63],[-2.56,2.5],[-2.645,1.86],[-2.64,1.78]],[0,.04,.3,.6,.16,.14,.05,0],[],1.78,1.9,.1,mat)}
  else hull([...front,[.68,1.935],[-.6,1.99],[-2.42,1.96],[-2.58,1.83],[-2.7,1.05],[-2.72,.5],[-2.66,y0]],[...R,.25,.4,.8,.12,.1,.3,.1,0],[[F,a,cy],[B,a,cy]],y0,1.9,.12,mat);
  for(const x of[F,B])box(a*2-.03,.44,1.34,M.dark,x,.5,0,0);const ln=top?M.lineW:M.lineR;flare(F,cy,a,.014,y0,ln);flare(B,cy,a,.014,y0,ln);
  gs([1.735,1.275],[1.085,1.823],1.58,1.36,M.glass,{off:.01,r:.09});gs([1.79,1.252],[1.735,1.276],1.5,1.5,M.trim,{off:.008});
  for(const z of[.36,-.34]){const o=rod([1.75,1.285,z+.3],[1.66,1.36,z-.3],.008,M.black);o.position.x-=.02}
  /* 側窗 */
  side(rpoly([[1.5,1.17],[1.44,1.27],[.93,1.72],[.34,1.76],[.34,1.13]],[.04,.05,.14,.05,.05]),M.glass);side(rpoly([[.2,1.13],[.2,1.78],[-2.24,1.78],[-2.37,1.68],[-2.41,1.14]],[.06,.06,.1,.1,.06]),M.glass);
  for(const[x0,x1]of[[-.42,.12],[-.94,-.48],[-2.24,-1.1]])side(rpoly(rect(x0,1.2,x1,1.71),.06),M.glassG,.008);
  side(rpoly([[1.72,1.14],[1.52,1.14],[1.47,1.3]],.02),M.trim,.007); /* 後視鏡後面的三角黑塊 */
  seam([[1.2,.3],[1.36,.86],[1.72,1.13],[1.0,1.84],[.27,1.86],[.27,.3]],ln);seam([[.24,1.86],[-.98,1.86],[-.98,.72],[-1.18,.42]],ln);sRect(-2.45,1.012,-1.0,1.018,ln,.006,.001);
  both(s=>{for(const x of[.46,.06])box(.18,.035,.035,top?M.black:mat,x,1.07,s*.95,.015);const mm=top?M.black:mat;
    box(.12,.07,.17,M.black,1.36,1.19,s*.98,.02);box(.17,.24,.29,mm,1.38,1.31,s*1.13,.08);const g=add(new T.PlaneGeometry(.21,.17),M.chrome,1.297,1.31,s*1.13);g.rotation.y=-Math.PI/2;
    /* 大燈：順著車頭弧度包到側面 */
    gs([2.592,.765],[2.49,1.052],.38,.38,M.lensD,{off:.012,z:s*.7,lo:u=>.1+.05*(s>0?u:1-u),hi:u=>.66+.34*Math.pow(s>0?1-u:u,.7)});
    gs([2.592,.765],[2.49,1.052],.34,.34,M.lens,{off:.016,z:s*.7,lo:u=>.17,hi:u=>.6+.3*Math.pow(s>0?1-u:u,.7)});
    side(rpoly([[2.56,.79],[2.53,1.02],[2.18,1.03],[2.34,.83]],.03),M.lensD,.008,[s]);side(rpoly([[2.53,.82],[2.5,.99],[2.27,1.0],[2.37,.85]],.03),M.lens,.011,[s]);
    for(const[z,R,w]of[[.64,.06,1.6],[.79,.052,1.2]]){const h=nose(cyl(R,.03,M.chrome,2.575,.89,s*z,'x'));lamp('H',h,WHT,'#e8edf0',.42,[wx(2.66,z),.89,s*z],w)}})
}
/* 車尾用的座標和零件 */
const bk=(x0,tilt)=>({x:y=>y>1.05?x0+(y-1.05)*tilt:x0-.01,a:y=>y>1.05?-Math.atan(tilt):0});
function rearKit(k){return{
  panel(w,h,m,y,z=0,off=.012,rr=.05){const g=new T.ShapeGeometry(rpoly(rect(-w/2,-h/2,w/2,h/2),rr),8);g.rotateY(-Math.PI/2);const o=add(g,m,k.x(y)-off,y,z);o.rotation.z=k.a(y);o.castShadow=false;return o},
  img(w,h,m,y,z=0,off=.02){const g=new T.PlaneGeometry(w,h);g.rotateY(-Math.PI/2);const o=add(g,m,k.x(y)-off,y,z);o.rotation.z=k.a(y);o.castShadow=false;return o},
  text(t,h,y,z,c,o){const[m,q]=decalM(t,c,o);return this.img(h*q,h,m,y,z)}}}

/* ══ 勤務車 ══ */
function duty(){
  const{F,B,r}=VAN;van(M.wine,false);
  both(s=>{const t=box(.1,.025,.02,M.chrome,2.1,.95,s*.95,.008);t.position.x=wx(2.1,.95);lamp(s>0?'R':'L',t,AMB,'#d8dcdf',.24,[wx(2.1,.95),.95,s*1.0])});
  const dT=discT(),bT=birdT();both(s=>{const[m,k]=decalM('松山媽祖','#ffffff',{sp:.12}),h=.135,w=h*k,put=(mm,W,H,x,y)=>{const g=new T.PlaneGeometry(W,H);if(s<0)g.rotateY(Math.PI);g.translate(x,y,s*(HW+.011));taper(g);add(g,mm).castShadow=false},c=.84;put(m,w,h,c,.985);put(picM(dT),.14,.14,s>0?c+w/2+.09:c+w/2+.09,.985)});
  sidePic(bT,.44,.364,.84,.73);sideText('臺北市義勇消防總隊','#ffffff',.072,1.18,.49,{sp:.12});sideText('消防後勤車','#ffffff',.072,1.02,.405,{sp:.12});
  sideText('松山媽祖貳拾壹號','#ffffff',.12,-.14,.985,{sp:.08});sideText('台北市松山慈祐宮 捐贈','#ffffff',.095,-.1,.8,{sp:.08});
  /* 車頭：上格柵兩條鍍鉻，中間車身色，下格柵 */
  gs([2.59,.8],[2.56,.99],1.06,1.1,M.trim,{off:.012});for(const[y,t]of[[.845,.02],[.9,.01],[.95,.02]])gs([2.6-(y-.68)*.12,y-t/2],[2.6-(y-.68)*.12,y+t/2],1.06,1.06,M.chrome,{off:.02});
  gs([2.575,.44],[2.595,.63],1.62,1.68,M.trim,{off:.008,r:.05});for(const y of[.48,.53,.58])gs([2.583,y-.006],[2.585,y+.006],1.6,1.6,M.char,{off:.014});gs([2.556,.37],[2.561,.395],1.5,1.5,M.chrome,{off:.01});
  gPic(dT,.14,H0,H1,.3,.3);gText('松山媽祖','#ffffff',.12,H0,H1,.3,-.16,{sp:.14});
  {const X=.52,Y=2.085;both(s=>box(.18,.1,.09,M.black,X,1.985,s*.45,.02));box(.3,.045,1.36,M.silver,X,Y-.045,0,.015);[[.61,.11],[.44,.2],[.225,.2],[-.225,.2],[-.44,.2],[-.61,.11]].forEach(([z,w],i)=>{const o=box(.27,.1,w,M.red,X,Y+.025,z,.035);lamp(i,o,RED,'#8a0d10',.5,[X+.02,Y+.03,z],2.8)});box(.26,.1,.22,M.black,X,Y+.025,0,.02);box(.25,.014,1.34,M.silver,X,Y+.08,0,.005)}
  const k=bk(-2.7,.155),K=rearKit(k);K.panel(1.46,.58,M.glass,1.46,0,.012,.09);K.panel(1.34,.46,M.glassG,1.46,0,.015,.07);box(.02,.012,1.5,M.lineR,k.x(.5)-.003,.5,0,0);K.panel(.56,.15,M.lineR,.74,0,.008,.03);
  K.img(.15,.15,picM(dT),1.0,-.6);K.text('松山媽祖',.1,1.0,-.2,'#ffffff',{sp:.1});K.text('永保安康',.11,1.0,.44,'#ffffff',{sp:.1});
  both(s=>{const t=box(.1,.36,.17,M.red,-2.675,.86,s*.85,.03);lamp('T',t,'#ff2010','#8c0d10',.26,[-2.78,.9,s*.83],1.0);const u=box(.03,.07,.12,M.red,-2.73,.93,s*.85,.01);lamp(s>0?'R':'L',u,AMB,'#d9c9c4',.3,[-2.8,.93,s*.85]);});
  box(.16,.2,1.84,M.wine,-2.68,.38,0,.06);box(.03,.03,1.5,M.redF,-2.765,.36,0,.01);
  both(s=>{wheel(F,s*.8,r,.22,'spoke');wheel(B,s*.8,r,.22,'spoke')});TP=WP=0;TB=99;
  return{cx:0,cy:1.05,R:2.9,H:2.2}
}

/* ══ 救護車 ══ 車牌、廠徽、捐贈人姓名和卡通神像不做 */
function amb(){
  const{F,B,r,y0}=VAN;van(M.white,true);
  sRect(-2.58,1.875,1.02,1.889,M.trim,.008,.001);gs([1.05,1.868],[1.035,1.884],1.56,1.56,M.trim,{off:.02});
  /* 深灰保險桿，包到前輪 */
  hull([[2.47,y0-.01],[2.575,.36],[2.617,.68],[2.606,.785],[2.2,.785],[2.12,.66],[2.09,y0-.01]],[0,.07,.05,.02,.03,.03,0],[],y0-.01,1.93,.09,M.char);
  /* 擋風玻璃兩側黃色反光條 */
  for(const s of[1,-1]){const o=gs([1.75,1.268],[1.08,1.828],.06,.06,M.fluo,{off:.013,z:0}),p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){const t=(p.getY(i)-1.268)/.56,z=p.getZ(i)+s*(.835-.105*t);p.setX(i,wx(p.getX(i),z));p.setZ(i,z)}o.geometry.computeVertexNormals();o.frustumCulled=false}
  side(rpoly([[1.74,1.215],[1.66,1.215],[1.02,1.79],[1.07,1.81]],.004),M.fluo,.008);
  /* 黃帶、紅線、紅十字、下方格子、車尾黃塊 */
  side(rpoly([[-2.66,.865],[2.33,.865],[2.28,.995],[-2.68,.995]],.001),M.fluo,.007);for(const[x0,x1]of[[-2.66,.42],[1.02,2.36]])sRect(x0,.828,x1,.868,M.crim,.0085,.001);
  sRect(.675,.7,.765,1.01,M.crim,.011,.001);sRect(.565,.81,.875,.9,M.crim,.011,.001);
  {let x=1.17;[.13,.46,.4,.46,.42,.3,.22].forEach((w,i)=>{const e=i?0:.05;side(rpoly([[x-w,.45],[x+e*.4,.45],[x+e,.61],[x-w,.61]],.001),i&1?M.crim:M.fluo,.007);side(rpoly([[x-w,.3],[x,.3],[x+e*.4,.45],[x-w,.45]],.001),i&1?M.fluo:M.crim,.007);x-=w})}
  sRect(-2.63,1.09,-2.44,1.85,M.fluo,.0075,.01);sRect(-2.69,.5,-2.3,.66,M.fluo,.007,.01);
  both(s=>{const X=wx(1.86,.95);box(.22,.12,.03,M.black,X,1.06,s*.945,.015);const q=box(.18,.085,.04,M.red,X,1.06,s*.955,.012);lamp(s>0?'A':'B',q,RED,'#a5141a',.4,[X,1.06,s*1.01]);
    const t=box(.09,.025,.02,M.chrome,wx(2.12,.95),1.02,s*.945,.008);lamp(s>0?'R':'L',t,AMB,'#d8dcdf',.24,[wx(2.12,.95),1.02,s*1.0]);
    const w=y=>s*HW*tz(y),tl=s*-.18,Y=2.2;for(const[x,i]of[[.3,0],[-2.3,1]]){const b=box(.18,.11,.05,M.black,x,Y,w(Y)+s*.005,.02),o=box(.15,.085,.05,M.red,x,Y+.005,w(Y)+s*.025,.015);b.rotation.x=o.rotation.x=tl;lamp((i?1:0)^(s>0?0:1)?'B':'A',o,RED,'#a5141a',.42,[x,Y,w(Y)+s*.09])}
    for(const x of[-.1,-1.72]){const b=box(.27,.23,.05,M.black,x,Y,w(Y)+s*.005,.03),o=box(.23,.19,.06,M.lens,x,Y+.005,w(Y)+s*.03,.025);b.rotation.x=o.rotation.x=tl}});
  const dT=discT();both(s=>{const[m,k]=decalM('松山媽祖','#c3141b',{sp:.14}),h=.1,w=h*k,put=(mm,W,H,x,y)=>{const g=new T.PlaneGeometry(W,H);if(s<0)g.rotateY(Math.PI);g.translate(x,y,s*(HW+.011));taper(g);add(g,mm).castShadow=false};const c=.95;put(m,w,h,c,1.065);put(picM(dT),.11,.11,c-s*(w/2+.075),1.065)});
  sideText('松山媽祖貳拾柒號','#c3141b',.118,-.13,1.065,{sp:.02});sideText('臺北市政府消防局救護車','#16181b',.125,-1.02,1.068,{sp:.1});sideText('台北市松山慈祐宮 捐贈','#16181b',.095,-.06,.735,{sp:.06});
  /* 水箱罩和保險桿細節 */
  gs([2.617,.56],[2.57,.985],1.0,1.12,M.trim,{off:.012,r:.06});for(let i=0;i<8;i++){const y=.6+i*.05;gs([2.617-Math.max(0,y-.68)*.13,y-.009],[2.617-Math.max(0,y-.68)*.13,y+.009],1.0+i*.012,1.0+i*.012,M.char,{off:.022})}gs([2.606,.79],[2.603,.812],1.5,1.5,M.chrome,{off:.02});
  gs([2.56,.33],[2.583,.43],1.46,1.5,M.trim,{off:.008,r:.03});for(const y of[.36,.4])gs([2.569,y-.006],[2.573,y+.006],1.46,1.46,M.char,{off:.014});
  both(s=>{const q=nose(box(.03,.035,.2,M.lens,2.625,.9,s*.28,.01));lamp(s>0?'A':'B',q,RED,'#cfd3d6',.34,[2.69,.9,s*.28]);const q2=nose(box(.03,.03,.16,M.lens,2.6,.5,s*.64,.01));lamp(s>0?'B':'A',q2,RED,'#cfd3d6',.3,[wx(2.66,.64),.5,s*.64]);
    gs([2.601,.56],[2.617,.715],.3,.3,M.fluo,{off:.01,z:s*.66});side(rpoly([[2.56,.45],[2.6,.775],[2.3,.775],[2.24,.7],[2.47,.6],[2.5,.45]],.008),M.fluo,.024,[s])});
  /* 引擎蓋上反寫的 119，前車從後照鏡看才是正的 */
  gText('119','#c3141b',.58,H0,H1,.35,0,{font:'"Arial Black",Impact,"Arial Bold",Arial,sans-serif',sp:.16,flip:1,wide:1.2});
  rod([1.7,1.27,.84],[1.76,2.17,.86],.005,M.chrome);cyl(.014,.1,M.black,1.7,1.28,.84);
  /* 高頂前方的橢圓形大警示燈 */
  {const Z0=[1.08,1.86],Z1=[.56,2.38],rot=Math.PI/4,X=.66,Y=2.345,el=(m,x,y,a,b,c)=>{const g=new T.SphereGeometry(1,48,24);g.scale(a,b,c);g.rotateZ(rot);g.translate(x,y,0);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)-.13*(p.getZ(i)/.7)**2);g.computeVertexNormals();return add(g,m)};
    el(M.black,X-.02,Y-.03,.085,.145,.7);el(new T.MeshPhysicalMaterial({color:'#7a0d16',roughness:.08,clearcoat:1,transparent:true,opacity:.6,depthWrite:false}),X,Y,.12,.13,.675).renderOrder=2;
    [.44,.15,-.15,-.44].forEach((z,i)=>{const b=.13*(z/.7)**2,o=box(.08,.085,.25,M.red,X+.03-b,Y+.02,z,.03);o.rotation.z=rot;o.rotation.y=0;lamp(i,o,RED,'#7e1016',.62,[X+.13-b,Y+.08,z],2.8)});
    gText('松山媽祖','#c3141b',.15,Z0,Z1,.16,-.06,{sp:.18});gPic(dT,.16,Z0,Z1,.16,.5);gText('八德92','#f0b41c',.1,H1,W1,.79,.33)}
  /* ── 車尾：對開門、斜紋 ── */
  const k=bk(-2.7,.07),K=rearKit(k);
  both(s=>{K.panel(.7,.66,M.glass,1.46,s*.37,.012,.1);K.panel(.58,.54,M.glassG,1.47,s*.38,.015,.07);const Y=2.25;
    box(.05,.11,.25,M.black,k.x(Y)-.005,Y,s*.48,.02);const o=box(.05,.085,.22,M.red,k.x(Y)-.025,Y+.005,s*.48,.015);lamp(s>0?'A':'B',o,RED,'#a5141a',.5,[k.x(Y)-.1,Y,s*.48]);
    const t=box(.09,.36,.16,M.red,-2.685,.83,s*.865,.03);lamp('T',t,'#ff2010','#a01216',.26,[-2.78,.78,s*.85],1.0);const u=box(.03,.07,.12,M.red,-2.735,.9,s*.865,.01);lamp(s>0?'R':'L',u,AMB,'#d9c9c4',.3,[-2.8,.9,s*.865]);
    rod([k.x(1.1)-.03,1.04,s*.13],[k.x(1.2)-.03,1.18,s*.05],.012,M.black);rod([k.x(1.2)-.03,1.18,s*.05],[k.x(1.72)-.03,1.74,s*.025],.01,M.black)});
  K.panel(.012,2.1,M.lineW,1.48,0,.009,.001);
  /* 倒 V 形紅黃斜紋，左門上半留白 */
  {const t=canvasTex(768,300,(c,w,h)=>{const mid=w/2;for(const s of[-1,1]){c.save();c.beginPath();c.rect(s<0?0:mid,0,mid,h);c.clip();c.translate(mid,0);c.scale(s,1);for(let i=-3;i<6;i++){c.fillStyle=i&1?'#b5151c':'#dcf000';const x=i*110-30;c.beginPath();c.moveTo(x,0);c.lineTo(x+110,0);c.lineTo(x+110+300,h);c.lineTo(x+300,h);c.fill()}c.restore()}c.clearRect(0,0,mid,118)});const m=picM(t);m.emissive=new T.Color('#fff');m.emissiveMap=t;m.emissiveIntensity=.1;K.img(1.5,.53,m,.72,0,.013)}
  box(.03,.05,.5,M.black,k.x(.93)-.012,.93,-.38,.01);K.panel(.42,.13,M.frost,.83,-.38,.013,.01);
  box(.07,.07,.09,M.black,k.x(1.93)-.03,1.93,0,.025);
  {const sq=(Q,z)=>{const t=canvasTex(192,192,c=>{c.strokeStyle=c.fillStyle='#c3141b';c.lineWidth=6;c.strokeRect(8,8,176,176);c.textAlign='center';c.textBaseline='middle';Q.forEach(([q,x,y,f])=>{c.font=`900 ${f}px ${KAI}`;c.fillText(q,x,y)})});K.img(.2,.2,picM(t),2.18,z)};
    K.img(.21,.21,picM(inkTex('seal1','#c3141b')[0]),2.18,.18);sq([['慈',150,40,48],['祐',96,40,48],['宮',42,40,48],['天上',96,92,52],['聖母',96,146,52]],-.18)}
  K.text('八德92',.085,1.7,-.44,'#f0b41c');K.text('松山媽祖',.08,1.7,.46,'#d01a20');K.img(.11,.11,picM(dT),1.7,.17,.021);
  hull([[-2.3,y0],[-2.33,.47],[-2.76,.48],[-2.8,.42],[-2.77,y0]].reverse(),[0,.05,.03,.03,0],[],y0,1.92,.05,M.char);side(rpoly(rect(-2.66,.33,-2.42,.43),.005),M.crim,.022);both(s=>box(.02,.035,.34,M.redF,-2.805,.36,s*.6,.005));
  both(s=>{wheel(F,s*.8,r,.22,'steel');wheel(B,s*.8,r,.22,'steel')});TP=WP=0;TB=99;
  return{cx:0,cy:1.3,R:2.9,H:2.85}
}

/* ── 場景 ── */
window.V3D=(cv,get)=>{
  const rd=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});rd.toneMapping=T.NeutralToneMapping;rd.toneMappingExposure=1;rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFShadowMap;rd.shadowMap.autoUpdate=false;
  const sc=new T.Scene(),pm=new T.PMREMGenerator(rd);sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;sc.environmentIntensity=.62;
  const cam=new T.PerspectiveCamera(32,1,.1,80),oc=new OrbitControls(cam,cv);oc.enablePan=false;oc.enableDamping=true;oc.dampingFactor=.08;oc.minPolarAngle=.25;oc.maxPolarAngle=1.53;oc.rotateSpeed=.8;
  const sun=new T.DirectionalLight('#eaf1ff',1.5);sun.position.set(5,9,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:25});sun.shadow.normalBias=.02;sun.shadow.radius=5;const fill=new T.DirectionalLight('#dfe8ff',.75);fill.position.set(3,5,-8);sc.add(fill);sc.add(sun,new T.HemisphereLight('#b9c8dc','#15181c',.5));
  glowT=mkGlow();mats();
  const fade=canvasTex(512,512,(c,w)=>{const g=c.createRadialGradient(256,256,0,256,256,256);g.addColorStop(0,'#fff');g.addColorStop(.45,'#aaa');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(0,0,w,w)});fade.colorSpace=T.NoColorSpace;
  const gr=new T.Mesh(new T.CircleGeometry(9,64),new T.MeshStandardMaterial({color:'#2e3339',roughness:1,alphaMap:fade,transparent:true}));gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;sc.add(gr);
  /* 車底的接地陰影 */
  const sh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:canvasTex(128,128,(c,w)=>{const g=c.createRadialGradient(64,64,8,64,64,62);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(.6,'rgba(0,0,0,.65)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,w)}),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.005;sc.add(sh);
  /* 地面和車身的紅光：慢慢亮、慢慢暗，不跟著一閃一閃，大面積才不會快閃 */
  const spill=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:canvasTex(128,128,c=>{const g=c.createRadialGradient(64,64,10,64,64,63);g.addColorStop(0,'rgba(255,30,12,1)');g.addColorStop(.5,'rgba(255,30,12,.45)');g.addColorStop(1,'rgba(255,30,12,0)');c.fillStyle=g;c.fillRect(0,0,128,128)}),transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));spill.rotation.x=-Math.PI/2;spill.position.y=.004;sc.add(spill);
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
  function show(k){const c=car(k);if(cur)cars[cur].g.visible=false;cur=k;c.g.visible=true;info=c.i;sh.scale.set(info.R*2.25,{amb:2.5,duty:2.5,fire:2.9}[k],1);sh.position.x=info.cx;spill.scale.set(info.R*3.1,6.2,1);spill.position.x=info.cx;rd.shadowMap.needsUpdate=true;tw=null;limit();const[a,p]=V.q;place(a,p,dist(a,p));oc.update()}
  function frame(t){if(!run)return;raf=requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||0);last=t;
    if(tw){tw.t=Math.min(1,tw.t+dt/(calm?.001:.7));const e=1-(1-tw.t)**3;place(tw.a0+tw.da*e,tw.p0+(tw.p-tw.p0)*e,tw.d0+(tw.d-tw.d0)*e);if(tw.t>=1)tw=null}
    else if(!touched&&!calm){const[a,p]=now();const n=a+dt*.18;place(n,p,dist(n,p))}
    oc.update();const s=get(),n=s.bar.length,half=n/2;let any=false;
    for(const o of cars[cur].l){const k=o.key,on=k==='H'||k==='T'?s.power:k==='L'?s.left:k==='R'?s.right:k==='A'?s.bar.some((v,i)=>v&&i<half):k==='B'?s.bar.some((v,i)=>v&&i>=half):!!s.bar[k.n?Math.floor(k.i*n/k.n):k];
      if(on!==o.on){o.on=on;o.m.emissiveIntensity=on?o.pw:0;if(o.s)o.s.visible=on}if(on&&o.s)o.s.position.copy(cam.position).sub(o.at).setLength(.3).add(o.at)}
    sp+=((s.lit?1:0)-sp)*(1-Math.exp(-dt/.5));spill.material.opacity=sp*.2;rd.render(sc,cam)}
  oc.addEventListener('start',()=>{touched=true;tw=null});addEventListener('resize',()=>run&&size());
  return{show,view,size,start(){if(run)return;run=true;last=0;size();raf=requestAnimationFrame(frame)},stop(){run=false;cancelAnimationFrame(raf)},snap(a,p,k=1){touched=true;tw=null;place(a,p,dist(a,p)*k)}}
};
