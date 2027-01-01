/* 八德出勤模擬器：3D 消防車與救護車。全部用程式畫的通用車款，不是任何真車或廠牌的複製 */
import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {toCreasedNormals,mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* 大字（松山媽祖、臺北市政府消防局、小型水箱消防車）和圖案是照片裡的真字；照片太糊的字用霞鶩文楷（SIL OFL 授權）補。
   從祥祥的照片和影片拉正、去背的真實字跡（白底黑遮罩），顏色在這裡上 */
import INK from './ink3.json';
import {TessellateModifier} from 'three/examples/jsm/modifiers/TessellateModifier.js';
const INKT={'松山媽祖':'mazu','松山媽祖貳拾壹號':'num21','松山媽祖貳拾柒號':'num','臺北市政府消防局救護車':'bureau','臺北市政府消防局':'tfd','小型水箱消防車':'pump','台北市松山慈祐宮 捐贈':'don','永保安康':'safe','八德92':'bade','119RESCUE':'rescue','中崙11':'zl','3號':'no3','臺北市義勇消防總隊':'corps','消防後勤車':'log','總重7.5噸':'ton','限乘7人':'ppl'};
/* 圖片載好再畫上去；order 是反向排列時的字序 */
function inkTex(k,color,rev,after){const[w,h,b,cut]=INK[k],c=document.createElement('canvas');c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const im=new Image();
  im.onload=()=>{const x=c.getContext('2d');if(rev&&cut){let p=0;for(let i=cut.length-2;i>=0;i--){const l=cut[i+1]-cut[i];x.drawImage(im,cut[i],0,l,h,p,0,l,h);p+=l}}else x.drawImage(im,0,0);
    if(color){const d=x.getImageData(0,0,w,h),a=d.data,q=new T.Color(color),[R,G,B]=[q.r,q.g,q.b].map(v=>Math.round((v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)*255));for(let i=0;i<a.length;i+=4){a[i+3]=a[i];a[i]=R;a[i+1]=G;a[i+2]=B}x.putImageData(d,0,0)}
    after&&after(x,w,h);t.needsUpdate=true};im.src=(color?'data:image/png;base64,':'data:image/jpeg;base64,')+b;return[t,w/h]}
const std=(color,roughness=.6,metalness=0,o={})=>new T.MeshStandardMaterial({color,roughness,metalness,...o});
const paintM=c=>new T.MeshPhysicalMaterial({color:c,roughness:.38,metalness:.05,clearcoat:1,clearcoatRoughness:.08});
const D2={side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1};
let M;
function mats(){M={refl:new T.MeshStandardMaterial({color:'#6f7a82',roughness:.22,metalness:.85,...D2}),rim:std('#c3c9cd',.35,.55),bowl:std('#0c0e10',.25,.6,D2),cover:new T.MeshPhysicalMaterial({color:'#dfeaf2',roughness:.03,metalness:0,transparent:true,opacity:.16,clearcoat:1,envMapIntensity:1.6,side:T.DoubleSide,depthWrite:false}),darkD:std('#08090a',.9,0,{side:T.DoubleSide}),red:paintM('#b40a10'),fire:paintM('#cf0a12'),wine:new T.MeshPhysicalMaterial({color:'#560c1b',roughness:.34,metalness:.45,clearcoat:1,clearcoatRoughness:.06}),wineD:std('#2f0710',.5,.2,D2),lens:new T.MeshPhysicalMaterial({color:'#aeb7bd',roughness:.12,metalness:.55,clearcoat:1,...D2}),fluo:std('#d8f000',.45,0,{...D2,emissive:'#8a9a00',emissiveIntensity:.35}),stripe:std('#b5231c',.55,0,D2),crim:std('#a81219',.5,0,D2),char:std('#33373b',.72,.1),lineR:std('#21040a',.8,0,D2),lensD:std('#14171a',.15,.4,D2),glassG:std('#1b2426',.2,.3,D2),white:paintM('#e9ebec'),whiteN:paintM('#e9ebec'),whiteN2:paintM('#e4e6e8'),silver:std('#b9bec3',.38,.85),chrome:std('#e6e9ec',.14,1),black:std('#15171a',.62),trim:std('#0b0c0e',.5,.1,D2),dark:std('#08090a',.9),rubber:std('#121314',.92),
  glass:new T.MeshPhysicalMaterial({color:'#10191d',roughness:.2,metalness:0,envMapIntensity:.5,...D2}),frost:std('#cfd8dc',.5,0,D2),whiteF:std('#f2f3f3',.5,0,D2),yellowF:std('#f2c500',.5,0,D2),redF:std('#c20d12',.45,0,D2),orangeF:std('#ef6a10',.5,0,D2),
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
const smo=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)},wf=(x,y)=>{const m=smo(.98,1.22,y);return m*sstep(x)+(1-m)*smo(2.02,2.4,x)};
const warp=g=>{if(!WP)return g;const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setX(i,x-WP*wf(x,p.getY(i))*(p.getZ(i)/.95)**2)}p.needsUpdate=true;return g};
const tapZ=g=>{const w=WP;WP=0;taper(g);WP=w;return g};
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
function sText(s,color,h,x,y){const[m,k]=textM(s,color);both(q=>{const g=new T.PlaneGeometry(h*k,h);if(q<0)g.rotateY(Math.PI);g.translate(x,y,q*(HW+.004));taper(g);const o=add(g,m);o.castShadow=false})}
function fText(s,color,h,a,ang,back){const[m,k]=textM(s,color);const o=add(new T.PlaneGeometry(h*k,h),m,a[0],a[1],0);o.rotation.set(0,back?-Math.PI/2:Math.PI/2,0);o.rotateX(-ang);o.castShadow=false}

/* 看不到燈殼的燈：只有亮的時候出現光暈 */
const ghost=(key,col,size,pos,pw)=>{const o=box(.01,.01,.01,M.black,pos[0]-.2,pos[1],pos[2],0);o.visible=false;lamp(key,o,col,col,size,pos,pw)};
/* ── 輪子 ── */
function wheel(x,z,r,w,truck){
  const g=new T.Group();g.position.set(x,r,z);G.add(g);const s=Math.sign(z),R=r*.6,h=w/2;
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
const GK=2.1,glowC={};
function glowOf(col,streak){const k=col+(streak?1:0);if(glowC[k])return glowC[k];const q=new T.Color(col),[r,g,b]=[q.r,q.g,q.b].map(v=>Math.round((v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)*255)),mix=(t,a)=>`rgba(${Math.round(r+(255-r)*t)},${Math.round(g+(255-g)*t)},${Math.round(b+(255-b)*t)},${a})`;
  return glowC[k]=canvasTex(256,256,(c,w)=>{const d=c.createRadialGradient(128,128,0,128,128,128);for(const[p,t,a]of streak?[[0,1,1],[.1,.75,.8],[.35,.25,.32],[.7,.05,.08],[1,0,0]]:[[0,1,1],[.12,1,1],[.2,.6,1],[.3,.16,.86],[.42,.03,.46],[.58,0,.17],[.78,0,.04],[1,0,0]])d.addColorStop(p,mix(t,a));c.fillStyle=d;c.fillRect(0,0,w,w)})}
/* key：數字＝跟燈條第幾顆同步；'A'／'B'＝燈條左半／右半；'H' 頭燈、'T' 尾燈、'L'／'R' 方向燈 */
function lamp(key,mesh,col,off,size,pos,pw=2.4){
  const m=new T.MeshStandardMaterial({color:off,roughness:.25,emissive:col,emissiveIntensity:0});mesh.material=m;mesh.castShadow=false;let s=null;
  const big=typeof key!=='string'||/^[OIPW]/.test(key),sz=size*(key==='W'?1.15:typeof key==='string'&&big?GK*.72:big?GK:1.35);let st=null;const spr=(map)=>{const o=new T.Sprite(new T.SpriteMaterial({map,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));o.visible=false;G.add(o);return o};
  if(size){s=spr(glowOf(col));s.scale.setScalar(sz);s.position.set(...pos);if(big&&size>=.3){st=spr(glowOf(col,1));st.scale.set(sz*1.35,sz*.1,1)}}
  L.push({key,m,s,st,sz,big:big&&key!=='W',pw:(col===RED?pw*.85:col===AMB?pw*.5:pw*.6)*(big?3.4:1.25),on:null,at:s&&s.position.clone(),dir:s&&(()=>{mesh.geometry.computeBoundingBox();const c=mesh.geometry.boundingBox.getCenter(new T.Vector3()).add(mesh.position),d=new T.Vector3(...pos).sub(c);return d.lengthSq()>1e-6?d.normalize():new T.Vector3(1,0,0)})(),all:typeof key!=='string'})}
const RED='#ff1408',ROFF='#5d0a0d',AMB='#ff9a10',AOFF='#7a4408',WHT='#fff3dc';

/* 輪拱內側塗黑，看過去不會是紅的隧道 */
const well=(x,r,y0,hw)=>box(r*2-.01,r-.01,hw*2-.62,M.dark,x,y0+r/2,0,0);
const shutterT=()=>canvasTex(64,256,(c,w,h)=>{for(let y=0;y<h;y+=16){const g=c.createLinearGradient(0,y,0,y+16);g.addColorStop(0,'#70767b');g.addColorStop(.18,'#dfe3e6');g.addColorStop(.6,'#c3c8cc');g.addColorStop(.92,'#9aa0a5');g.addColorStop(1,'#565b60');c.fillStyle=g;c.fillRect(0,y,w,16)}},[1,1]);
const shMat=h=>{const t=shutterT();t.wrapT=T.RepeatWrapping;t.repeat.set(1,h/1.3);return new T.MeshStandardMaterial({map:t,roughness:.42,metalness:.55,...D2})};
const chevT=()=>canvasTex(128,256,(c,w,h)=>{c.fillStyle='#f3c60a';c.fillRect(0,0,w,h);c.fillStyle='#c20d12';for(let y=-w;y<h+w;y+=64){c.beginPath();c.moveTo(0,y+w);c.lineTo(w,y);c.lineTo(w,y+32);c.lineTo(0,y+w+32);c.fill()}});

/* 警示燈條的一節：P 是俯視輪廓 (x,z)，從 y 往上拉 h */
function slabY(P,y,h,m,X=0,b=.006){const S=new T.Shape(P.map(p=>new T.Vector2(p[0],-p[1]))),g=new T.ExtrudeGeometry(S,{depth:h-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2});g.rotateX(-Math.PI/2);g.translate(X,y+b,0);return add(g,m)}
/* LED 模組：一格兩排、每排四顆 */
const ledT=()=>canvasTex(256,96,(c,w,hh)=>{c.fillStyle='#aab1b6';c.fillRect(0,0,w,hh);for(let x=0;x<4;x++)for(let y=0;y<2;y++){const X=32+x*64,Y=25+y*46,g=c.createRadialGradient(X,Y,2,X,Y,24);g.addColorStop(0,'#fff');g.addColorStop(.35,'#f4f8fa');g.addColorStop(.55,'#868e94');g.addColorStop(1,'#dfe5e9');c.fillStyle=g;c.fillRect(X-27,Y-20,54,40)}});
/* 花紋鋁板 */
const treadT=(a,b)=>canvasTex(128,128,c=>{c.fillStyle='#a4abb0';c.fillRect(0,0,128,128);for(let y=0;y<4;y++)for(let x=0;x<4;x++){c.save();c.translate(16+x*32,16+y*32);c.rotate((x+y)&1?Math.PI/4:-Math.PI/4);c.fillStyle='#d9dee1';c.beginPath();c.ellipse(0,0,13,3.6,0,0,7);c.fill();c.fillStyle='#7d858b';c.beginPath();c.ellipse(1,3.4,11,1.5,0,0,7);c.fill();c.restore()}},[a,b]);
const treadM=(a,b)=>new T.MeshStandardMaterial({map:treadT(a,b),roughness:.45,metalness:.5});
/* LED 點陣和燈罩直紋 */
const dotT=()=>{const t=canvasTex(64,64,c=>{c.fillStyle='#8d959b';c.fillRect(0,0,64,64);for(const[x,y]of[[16,16],[48,16],[16,48],[48,48]]){const g=c.createRadialGradient(x,y,1,x,y,15);g.addColorStop(0,'#fff');g.addColorStop(.45,'#eef3f6');g.addColorStop(.6,'#5a6167');g.addColorStop(1,'#a9b0b5');c.fillStyle=g;c.beginPath();c.arc(x,y,15,0,7);c.fill()}},[22,22]);return t};
const ribT=()=>canvasTex(64,64,c=>{for(let x=0;x<64;x+=16){const g=c.createLinearGradient(x,0,x+16,0);g.addColorStop(0,'#8f8f8f');g.addColorStop(.4,'#fff');g.addColorStop(1,'#9a9a9a');c.fillStyle=g;c.fillRect(x,0,16,64)}},[9,9]);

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
const picM=t=>new T.MeshStandardMaterial({map:t,transparent:true,roughness:.45,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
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
  box(ra*2-.04,.5,1.3,M.dark,F,.62,0,0);flare(F,cy,ra,.055,cb,M.trim);
  slab([3.246,1.385],[2.915,2.2],1.84,1.68,M.glass,.01,.1);
  rod([3.28,1.39,.06],[3.16,1.52,.66],.012,M.black);rod([3.28,1.39,-.7],[3.16,1.52,-.1],.012,M.black);
  side(rpoly([[3.1,1.3],[2.78,2.14],[2.02,2.14],[2.02,1.52],[2.36,1.47]],[.06,.1,.07,.06,.1]),M.glass);side(rpoly(rect(1.14,1.52,1.84,2.14),.07),M.glass);
  {const o=rpoly([[2.94,.98],[3.13,1.28],[2.8,2.2],[1.95,2.2],[1.95,.74],[2.0,.74],[2.0,.72]],.04);const S=rpoly([[3.15,1.02],[3.15,1.29],[2.81,2.21],[1.94,2.21],[1.94,.93]],.05);S.holes.push(rpoly([[3.138,1.03],[3.138,1.287],[2.8,2.198],[1.952,2.198],[1.952,.94]],.05,new T.Path()));side(S,M.line,.005)}
  sLine(1.02,.71,1.9,2.21,M.line,.06);
  /* 黃色斜紋，上緣往車尾倒 */
  const slash=(x,w,y0,y1,k,m,off=.007)=>side(rpoly([[x,y0],[x+w,y0],[x+w-(y1-y0)*k,y1],[x-(y1-y0)*k,y1]],.001),m,off);
  for(let i=0;i<6;i++)slash(1.17+i*.315,.155,1.0,1.25,.62,M.fluo);side(rpoly([[2.94,1.0],[3.1,1.0],[2.79,1.25],[2.785,1.25]],.001),M.fluo,.007);
  both(s=>{for(const x of[1.13,2.1]){box(.1,.25,.035,M.black,x,1.11,s*1.005,.03);box(.045,.17,.03,M.trim,x+.0,1.11,s*1.026,.012)}});
  sideText('臺北市政府消防局','#ffffff',.08,3.08,.95,{rev:1});sideText('總重7.5噸','#ffffff',.045,3.1,.89);sideText('限乘7人','#ffffff',.045,3.1,.84);
  both(s=>{const t=box(.12,.055,.03,M.chrome,3.06,.7,s*1.0,.012);lamp(s>0?'R':'L',t,AMB,'#d8dcdf',.3,[3.06,.7,s*1.05]);
    /* 大後視鏡：從車頂彎下來的支架 */
    rod([2.95,2.2,s*.93],[3.12,2.16,s*1.16],.014,M.black);rod([3.12,2.16,s*1.16],[3.16,1.4,s*1.18],.014,M.black);rod([3.16,1.4,s*1.18],[3.14,1.3,s*.98],.014,M.black);
    box(.09,.42,.22,M.black,3.17,1.88,s*1.2,.04);const g=add(new T.PlaneGeometry(.18,.36),M.chrome,3.12,1.88,s*1.2);g.rotation.y=-Math.PI/2;box(.08,.17,.16,M.black,3.15,1.26,s*1.1,.035)});
  /* ── 車頭 ── */
  NS={px:[[.6,3.19],[.8,3.3],[1.02,3.3],[1.36,3.25]],hw:y=>1.0,r:.1,wp:0};
  /* 直立大燈：銀色燈殼包過轉角；上面一塊素面、中間方向燈、下面方形大燈 */
  part([[.69,.72],[.69,1.05],[.79,1.2],[.9,1.245],[1.03,1.245],[1.03,.72]],M.silver,{d:.02,r:.03,b:.008});part([[.712,.742],[.712,1.045],[.75,1.092],[.975,1.092],[.975,.742]],M.bowl,{d0:.019,d:.004,r:.018,b:.001});
  cell(.843,1.018,.118,.055,.026,['R','L'],AMB,'#c9ced2',.3,2,.3);cell(.843,.85,.12,.088,.026,'H',WHT,'#b9c3c9',.4,1.6,.3);
  part([[.715,.945],[.715,.958],[.97,.958],[.97,.945]],M.silver,{d0:.022,d:.026,r:.003,b:.002});part([[.712,.742],[.712,1.045],[.75,1.092],[.975,1.092],[.975,.742]],M.cover,{d0:.056,d:.004,r:.018,b:.002});
  /* 水箱罩：黑色開口，下緣有凸出來的紅色唇邊 */
  const lip=(P,w)=>{mid(P,M.trim,{d:.005,r:.015,b:.001});const e=P.slice(1,-1);mid([[0,P.at(-1)[1]-w],...e.slice(1).reverse().map(([u,y])=>[u+.012,y-w*.7]),[e[0][0]+.03,e[0][1]],[e[0][0]-.01,e[0][1]],...e.slice(1).map(([u,y])=>[u-.008,y]),[0,P.at(-1)[1]]],M.fire,{d:.026,r:.008,b:.007})};
  lip([[0,1.075],[.5,1.075],[.42,1.022],[.34,1.008],[0,1.005]],.032);lip([[0,.948],[.47,.948],[.39,.892],[.31,.878],[0,.875]],.03);
  part([[.55,1.07],[.67,1.075],[.67,1.03],[.6,1.022]],M.trim,{d:.005,r:.01,b:.001});part([[.52,.945],[.67,.955],[.67,.905],[.58,.89]],M.trim,{d:.005,r:.01,b:.001});
  mid([[0,.825],[.67,.825],[.67,.68],[0,.68]],M.trim,{d:.005,r:.01,b:.001});for(const y of[.72,.755,.79])mid(bar(0,.64,y,.008),M.char,{d0:.005,d:.008,r:.002,b:.002});
  part(bar(.46,.6,1.15,.05),M.black,{d:.018,r:.008});part(bar(.475,.585,1.15,.034),M.refl,{d0:.018,d:.004,r:.004,b:.001});part(bar(.79,.93,1.3,.035),M.black,{d:.006,r:.008,b:.002});mid([[0,1.345],[.9,1.34],[.9,1.346],[0,1.351]],M.line,{d:.002,r:.001,b:0});
  box(.3,.27,2.06,M.fire,3.25,.5,0,.07);both(s=>{face(.2,.1,M.trim,3.403,.5,s*.48,.02);face(.17,.1,M.black,3.403,.5,s*.81,.02);face(.145,.075,M.refl,3.406,.5,s*.81,.015);box(.16,.03,.02,M.chrome,3.15,.5,s*1.03,.005);ghost(s>0?'P0':'P1',RED,.5,onS(s*.53,1.15,.08),2.4)});
  {const[m,k]=decalM('3號','#ffffff');face(.11*k,.11,m,3.296,1.16,-.3,.001).material=m;G.children.at(-1).geometry=(g=>{g.rotateY(Math.PI/2);return g})(new T.PlaneGeometry(.11*k,.11))}
  fText2('中崙11','#ffe14a',.1,[3.0,2.03],-.58);
  /* ── 車頂警示燈：薄型 LED，架在紅色鋼管上 ── */
  both(s=>{rod([2.72,2.335,s*.6],[2.52,2.5,s*.6],.018,M.fire);rod([2.14,2.335,s*.6],[2.36,2.5,s*.6],.018,M.fire);box(.26,.02,.05,M.fire,2.44,2.508,s*.6,.006)});rod([2.42,2.49,-.7],[2.42,2.49,.7],.02,M.fire);
  {/* 直的長條燈：黑底座、透明燈罩、裡面一格一格的 LED 模組，前後都有 */
    const X=2.44,Y=2.525,W=.86,D=.135,st=(w,d,r=.1)=>{const P=[];for(const[sx,sz]of[[1,1],[-1,1],[-1,-1],[1,-1]])for(let k=0;k<=6;k++){const a=k/6*Math.PI/2,c=sx*sz>0?[Math.cos(a),Math.sin(a)]:[Math.sin(a),Math.cos(a)];P.push([sx*(d-r*(1-c[0])),sz*(w-r*(1-c[1]))])}return P.reverse()};
    slabY(st(W,D),Y,.022,M.black,X,.005);slabY(st(W-.03,D-.03,.08),Y+.02,.058,M.bowl,X,.002);slabY(st(W-.012,D-.012,.09),Y+.076,.014,M.black,X,.005);
    const t=ledT(),n=12,sg=(W-.1)*2/n;
    for(let i=0;i<n;i++){const z=W-.1-sg*(i+.5);for(const q of[1,-1]){const o=box(.016,.05,sg-.012,M.red,X+q*(D-.026),Y+.049,z,0);lamp({i,n},o,RED,'#dfe4e8',q>0?.36:0,[X+.19,Y+.05,z],1.5);o.material.map=t;o.material.roughness=.25}}
    for(const[z,i]of[[W-.055,0],[-W+.055,n-1]])for(const q of[1,-1]){const o=box(.016,.05,.11,M.red,X+q*.075,Y+.049,z+Math.sign(z)*.006,0);o.rotation.y=q*Math.sign(z)*-.9;lamp({i,n},o,RED,'#dfe4e8',0,0,1.5);o.material.map=t}
    const cv=slabY(st(W,D),Y+.02,.06,M.cover,X,.003);cv.castShadow=false}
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
  /* ── 車尾：中間整片掀門，兩側紅黃斜紋，右邊梯子，紅色後保桿中間內凹 ── */
  {const X=-3.3,pl=(w,hh,m,y,z,d=.02,r=.006)=>box(d,hh,w,m,X-d/2,y,z,r);
    const t=q=>canvasTex(128,512,(c,w,H)=>{c.fillStyle='#dcf000';c.fillRect(0,0,w,H);c.fillStyle='#b5151c';for(let y=-w;y<H+w;y+=118){c.beginPath();const a=q>0?0:w,b=w-a;c.moveTo(a,y);c.lineTo(b,y+w);c.lineTo(b,y+w+59);c.lineTo(a,y+59);c.fill()}});
    both(s=>{const p=new T.PlaneGeometry(.42,1.9);p.rotateY(-Math.PI/2);p.translate(X-.006,1.56,s*.8);const T0=t(s);add(p,new T.MeshStandardMaterial({map:T0,roughness:.45,emissive:'#fff',emissiveMap:T0,emissiveIntensity:.08,...D2})).castShadow=false;
      /* 中段和上緣的 LED 警示燈 */
      for(const[y,z,k]of[[1.62,s*.72,1],[2.42,s*.44,1]]){box(.03,.075,.17,M.black,X-.012,y,z,.012);const o=box(.03,.05,.125,M.lens,X-.022,y,z,.008);lamp('P2',o,RED,'#cfd5d9',.42,[X-.12,y,z],2.2)}
      box(.02,1.7,.035,M.silver,X-.002,1.6,s*1.03,.004)});
    pl(1.1,1.62,M.fire,1.47,0,.035,.02);for(const[w,y]of[[1.16,2.3],[1.16,.64]])box(.008,.012,w,M.line,X-.002,y,0,0);both(s=>box(.008,1.66,.012,M.line,X-.002,1.47,s*.565,0));box(.04,.03,.34,M.black,X-.05,.76,0,.012);both(s=>box(.05,.045,.03,M.black,X-.035,.76,s*.15,.006));
    box(.06,.05,.09,M.black,X-.02,2.4,0,.012);box(.16,.02,1.12,M.fire,X-.05,2.56,0,.006);
    /* 遮陽篷搖桿 */
    for(const[a,b]of[[[2.5,-.72],[2.36,-.78]],[[2.36,-.78],[1.15,-.8]]])rod([X-.05,...a],[X-.05,...b],.014,M.silver);rod([X-.05,1.13,-.93],[X-.05,1.13,-.67],.02,M.black);box(.03,.05,.14,M.silver,X-.03,1.34,-.8,.005);
    /* 鋁梯 */
    for(const z of[.64,.96])box(.06,2.42,.028,M.silver,X-.13,1.86,z,.005);for(let i=0;i<8;i++)rod([X-.13,.82+i*.3,.64],[X-.13,.82+i*.3,.96],.017,M.silver);for(const y of[1.27,2.17])box(.02,.17,.3,M.silver,X-.11,y,.8,.004);for(const y of[.95,2.38])both(s=>box(.12,.03,.03,M.silver,X-.06,y,.8+s*.16,.004));
    /* 後保桿：兩側凸、中間凹，上面鋪花紋板 */
    const y0=.34,h0=.25,prof=[[X+.02,-1.04],[X+.02,1.04],[X-.34,1.04],[X-.36,.98],[X-.36,.62],[X-.2,.5],[X-.2,-.5],[X-.36,-.62],[X-.36,-.98],[X-.34,-1.04]];slabY(prof,y0,h0,M.fire,0,.01);const tr=treadM(1,1);tr.map.repeat.set(5,5);slabY(prof.map(([x,z])=>[x>X?x:x+.014,z*.985]),y0+h0-.002,.012,tr,0,.002);
    both(s=>{const Xb=X-.362,y=.465;box(.02,.125,.36,M.black,Xb+.004,y,s*.8,.01);const ro=box(.02,.1,.12,M.red,Xb-.008,y,s*.8,.008);lamp('T',ro,'#ff2010','#8c0d10',.24,[Xb-.1,y,s*.8],1.1);const am=box(.02,.1,.095,M.red,Xb-.008,y,s*.915,.008);lamp(s>0?'R':'L',am,AMB,'#a85a10',.34,[Xb-.1,y,s*.915]);box(.02,.1,.095,M.lens,Xb-.008,y,s*.685,.008)});box(.015,.05,.14,M.red,X-.205,.46,0,.006)}
  both(s=>{wheel(F,s*.85,r,.23,'hub');wheel(B,s*.88,r,.21,true);wheel(B,s*.64,r,.21,true)});cyl(.05,1.6,M.dark,F,r,0,'z');cyl(.07,1.6,M.dark,B,r,0,'z');
  return{cx:0,cy:1.38,R:3.6,H:3.1,pool:[-.35,-2.35]}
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
function shell(m,y0,y1,xb){const nx=44,ny=26,v=[],ix=[];for(let j=0;j<=ny;j++){const y=y0+(y1-y0)*j/ny,U=uX(xb,y);for(let i=-nx;i<=nx;i++){const a=Math.abs(i)/nx,u=Math.sign(i)*U*a,[x,z]=Sxz(u,y);v.push(x,y,z)}}
  const w=2*nx+1;for(let j=0;j<ny;j++)for(let i=0;i<2*nx;i++){const a=j*w+i;ix.push(a,a+w,a+1,a+1,a+w,a+w+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();const o=add(g,m);m.side=T.DoubleSide;return o}
/* 貼著曲面長出來的零件：P 是 (u,y) 多邊形，d0 起始高度，d 厚度 */
const tess=new TessellateModifier(.034,12);
function part(P,m,{d0=.002,d=.01,r=.012,b=.004,one,holes}={}){const out=[];for(const s of one?[one]:[1,-1]){
  const S=rpoly(s>0?P:P.map(([u,y])=>[-u,y]).reverse(),r);if(holes)for(const H of holes)S.holes.push(rpoly(s>0?H:H.map(([u,y])=>[-u,y]).reverse(),r,new T.Path()));
  let g=new T.ExtrudeGeometry(S,{depth:Math.max(.001,d-b),bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2,curveSegments:6});g=tess.modify(g.index?g.toNonIndexed():g);
  const p=g.attributes.position,M0=new Map();for(let i=0;i<p.count;i++){const u=p.getX(i),y=p.getY(i),w=p.getZ(i)+d0+b,k=u.toFixed(4)+','+y.toFixed(4);let c=M0.get(k);if(!c){c=[Sxz(u,y),Sn(u,y)];M0.set(k,c)}p.setXYZ(i,c[0][0]+c[1].x*w,y+c[1].y*w,c[0][1]+c[1].z*w)}
  /* (u,y) 是左手系，翻面 */
  for(let i=0;i<p.count;i+=3){const q=[p.getX(i),p.getY(i),p.getZ(i)];p.setXYZ(i,p.getX(i+1),p.getY(i+1),p.getZ(i+1));p.setXYZ(i+1,...q)}
  g.deleteAttribute('uv');g.deleteAttribute('normal');g=toCreasedNormals(g,.6);const o=add(g,m);o.castShadow=false;out.push(o)}return out}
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
/* 廂型車大燈：細長、包過轉角，裡面兩格反光碗，下緣一條日行燈 */
function vanLamp(){
  const O=[[.495,.792],[.54,.972],[.84,.998],X(2.3,1.016),X(2.13,1.012),X(2.27,.9),[1.07,.812],[.9,.785]],I=[[.53,.818],[.566,.952],[.84,.976],X(2.3,.994),X(2.2,.99),X(2.3,.905),[1.05,.835],[.9,.808]];
  part(O,M.bowl,{d:.012,r:.022});part(I,M.trim,{d0:.011,d:.003,r:.018,b:.001});
  cell(.655,.893,.068,.052,.016,'H',WHT,'#aeb9c0',.3,1.3);cell(.835,.9,.085,.058,.016,'H',WHT,'#aeb9c0',.34,1.5);
  part([[.965,.845],[.965,.97],[1.05,.978],X(2.27,.975),X(2.3,.91),[1.05,.855]],M.refl,{d0:.014,d:.004,r:.012,b:.001});
  part([[.56,.822],[.9,.812],[1.06,.838],[1.06,.846],[.9,.821],[.56,.831]],M.chrome,{d0:.014,d:.01,r:.003,b:.002}).forEach((o,i)=>{lamp('H',o,WHT,'#dfe6ea');L.at(-1).pw=.55});
  part(I,M.cover,{d0:.042,d:.004,r:.018,b:.002})}

/* ══ 廂型車共用的底子：車頭從上面看是弧形的，WP 是兩側往後彎多少 ══ */
const VAN={y0:.27,F:1.66,B:-1.72,r:.345,a:.43,cy:.33};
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
const wx=(x,z,y=1.06)=>x-WP*wf(x,y)*(z/.95)**2;
const nose=(o)=>{const{x,z}=o.position;o.position.x=wx(x,z);o.rotation.y-=-Math.atan(2*WP*z/(.95*.95))*1;return o};
const H0=[2.43,1.085],H1=[1.75,1.262],W1=[1.05,1.85];
function van(mat,top){
  const{y0,F,B,r,a,cy}=VAN;TP=.085;TY=.95;HW=.95;WP=.19;TB=1.9;TP2=top?.2:.085;
  box(4.2,.16,1.4,M.dark,-.1,.28,0,0);
  const front=[[2.36,y0],[2.38,.4],[2.4,.68],[2.39,.97],H0,H1,W1],R=[0,.05,.05,.05,.03,.08];
  NS={px:[[.26,2.47],[.33,2.545],[.42,2.59],[.68,2.61],[.8,2.6],[.95,2.565],[1.03,2.5],[1.088,2.428]],hw:y=>.95*(1-(y-.95)*.085)+.004,r:.2,wp:WP};shell(top?M.whiteN:M.wine,y0-.005,1.086,2.1);
  if(top){hull([...front,[.95,1.9],[-2.56,1.9],[-2.7,1.05],[-2.72,.5],[-2.66,y0]],[...R,.03,.03,.03,.3,.1,0],[[F,a,cy],[B,a,cy]],y0,1.9,.12,mat);
    hull([[1.09,1.8],[1.06,1.875],[.42,2.35],[.08,2.455],[-2.24,2.5],[-2.43,2.4],[-2.566,1.86],[-2.56,1.8]],[0,.04,.28,.5,.14,.16,.05,0],[],1.8,1.9,.1,mat)}
  else hull([...front,[.68,1.935],[-.6,1.99],[-2.36,1.95],[-2.515,1.84],[-2.7,1.05],[-2.72,.5],[-2.66,y0]],[...R,.25,.4,.8,.12,.1,.3,.1,0],[[F,a,cy],[B,a,cy]],y0,1.9,.12,mat);
  for(const x of[F,B])box(a*2-.03,.44,1.34,M.dark,x,.5,0,0);const ln=top?M.lineW:M.lineR;
  gs([1.735,1.275],[1.07,1.836],1.47,1.27,M.glass,{off:.01,r:.09});gs([1.79,1.252],[1.735,1.276],1.5,1.5,M.trim,{off:.008});
  for(const z of[.36,-.34]){const o=rod([1.75,1.285,z+.3],[1.66,1.36,z-.3],.008,M.black);o.position.x-=.02}
  /* 側窗 */
  side(rpoly([[1.52,1.215],[1.44,1.31],[.96,1.765],[.84,1.815],[.44,1.83],[.44,1.215]],[.04,.04,.12,.1,.05,.06]),M.glass);side(rpoly([[.28,1.215],[.28,1.84],[-2.1,1.84],[-2.2,1.74],[-2.23,1.235]],[.06,.05,.1,.08,.07]),M.glass);
  side(rpoly([[1.74,1.17],[1.53,1.19],[1.45,1.34]],.02),M.trim,.007); /* 後視鏡後面的三角黑塊 */
  for(const[x0,x1]of[[-.78,-.3],[-.24,.22],[-2.13,-.92]])side(rpoly(rect(x0,1.27,x1,1.785),.06),M.glassG,.008);side(rpoly(rect(-.868,1.22,-.84,1.84),.002),M.trim,.009);
  seam([[1.43,.77],[1.43,1.2]],ln);seam([[1.0,1.85],[.36,1.868],[.36,.3]],ln);seam([[-.855,1.86],[-.855,.34]],ln);sRect(-2.2,1.158,-.87,1.168,M.trim,.006,.001);sRect(-2.66,1.06,1.9,1.064,ln,.005,.001);
  both(s=>{for(const x of[.54,.18])box(.19,.038,.035,top?M.black:mat,x,1.128,s*.95,.015);const mm=top?M.black:mat;
    box(.12,.07,.17,M.black,1.36,1.19,s*.98,.02);box(.17,.24,.29,mm,1.38,1.31,s*1.13,.08);const g=add(new T.PlaneGeometry(.21,.17),M.chrome,1.297,1.31,s*1.13);g.rotation.y=-Math.PI/2;
  });vanLamp();
}
/* 車尾用的座標和零件 */
const bk=(x0,tilt)=>({x:y=>y>1.05?x0+(y-1.05)*tilt:x0-.01,a:y=>y>1.05?-Math.atan(tilt):0});
function rearKit(k){return{
  panel(w,h,m,y,z=0,off=.012,rr=.05){const g=new T.ShapeGeometry(rpoly(rect(-w/2,-h/2,w/2,h/2),rr),8);g.rotateY(-Math.PI/2);const o=add(g,m,k.x(y)-off,y,z);o.rotation.z=k.a(y);o.castShadow=false;return o},
  poly(P,m,off=.012,rr=.03){const g=new T.ShapeGeometry(rpoly(P,rr),12),p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getX(i),y=p.getY(i);p.setXYZ(i,k.x(y)-off,y,z)}m.side=T.DoubleSide;g.computeVertexNormals();const o=add(g,m);o.castShadow=false;return o},
  img(w,h,m,y,z=0,off=.02){const g=new T.PlaneGeometry(w,h);g.rotateY(-Math.PI/2);const o=add(g,m,k.x(y)-off,y,z);o.rotation.z=k.a(y);o.castShadow=false;return o},
  text(t,h,y,z,c,o){const[m,q]=decalM(t,c,o);return this.img(h*q,h,m,y,z)}}}

/* ══ 勤務車 ══ */
function duty(){
  const{F,B,r}=VAN;van(M.wine,false);
  side(rpoly([[2.14,1.006],[1.7,1.022],[1.72,.998],[2.14,.97]],.006),M.silver,.01);both(s=>{const t=box(.1,.014,.012,M.chrome,2.0,.995,s*.957,.005);lamp(s>0?'R':'L',t,AMB,'#d8dcdf',.2,[2.0,.995,s*1.02])});
  const dT=discT(),bT=birdT();both(s=>{const[m,k]=decalM('松山媽祖','#ffffff',{sp:.12}),h=.135,w=h*k,put=(mm,W,H,x,y)=>{const g=new T.PlaneGeometry(W,H);if(s<0)g.rotateY(Math.PI);g.translate(x,y,s*(HW+.004));tapZ(g);add(g,mm).castShadow=false},c=.84;put(m,w,h,c,.985);put(picM(dT),.14,.14,s>0?c+w/2+.09:c+w/2+.09,.985)});
  sidePic(bT,.44,.364,.84,.73);sideText('臺北市義勇消防總隊','#ffffff',.072,1.18,.49,{sp:.12});sideText('消防後勤車','#ffffff',.072,1.02,.405,{sp:.12});
  sideText('松山媽祖貳拾壹號','#ffffff',.1,.0,.985,{sp:.08});sideText('台北市松山慈祐宮 捐贈','#ffffff',.095,.03,.8,{sp:.08});
  /* 車頭：上格柵兩條鍍鉻，中間車身色，下格柵 */
  mid([[0,.802],[.49,.798],[.54,.985],[0,1.0]],M.trim,{d:.008,r:.01});for(const[y,t,e]of[[.825,.02,.49],[.895,.02,.51],[.962,.016,.53]])mid(bar(0,e,y,t),M.chrome,{d0:.008,d:.012,r:.004});for(const y of[.86,.93])mid(bar(0,.52,y,.008),M.char,{d0:.008,d:.006,r:.002,b:.002});
  part(circ(0,.895,.062,28),M.chrome,{one:1,d0:.016,d:.014,r:.002,b:.006});part(circ(0,.895,.046,28),M.bowl,{one:1,d0:.028,d:.006,r:.002,b:.002});
  mid([[0,.452],[.86,.462],[.95,.53],[.9,.612],[0,.622]],M.trim,{d:.006,r:.03});for(const y of[.49,.525,.56,.592])mid(bar(0,.87,y,.01),M.char,{d0:.006,d:.008,r:.003,b:.002});mid([[0,.395],[.84,.4],[.84,.414],[0,.409]],M.chrome,{d:.01,r:.004});mid([[0,.285],[1.05,.29],[1.0,.36],[0,.362]],M.trim,{d:.008,r:.015});
  mid([[0,.7],[.95,.702],[.95,.706],[0,.704]],M.lineR,{d:.003,r:.001,b:0});
  gPic(dT,.14,H0,H1,.3,.3);gText('松山媽祖','#ffffff',.12,H0,H1,.3,-.16,{sp:.14});
  {const X=.52,Y=2.035,D=.155,C=.07,half=(a,b)=>{const d=z=>z<=.56?D:D-(z-.56)/.13*(D-C);return[[d(a),a],[d(b),b],[-d(b),b],[-d(a),a]]},flip=P=>P.map(([x,z])=>[x,-z]).reverse(),full=g=>[[D+g,-.56],[D+g,.56],[C+g,.69+g],[-C-g,.69+g],[-D-g,.56],[-D-g,-.56],[-C-g,-.69-g],[C+g,-.69-g]];
    both(s=>{box(.2,.05,.1,M.black,X,1.985,s*.46,.015);box(.12,.05,.06,M.black,X,2.02,s*.46,.01)});
    slabY(full(.008),Y,.042,M.silver,X,.006);slabY(full(-.008),Y+.04,.09,M.bowl,X,.002);slabY(full(.006),Y+.128,.02,M.whiteN2,X,.007);
    const t=ribT();[[.575,.684],[.335,.545],[.115,.315]].forEach(([a,b],k)=>both(s=>{const P=half(a,b),o=slabY(s>0?P:flip(P),Y+.046,.08,M.red,X,.008);lamp(s>0?k:5-k,o,RED,'#a3121a',.48,[X+.02,Y+.085,s*(a+b)/2],1.3);o.material.map=t;o.material.roughness=.16}));
    both(s=>{for(const z of[.1,.325,.56]){const P=half(z-.007,z+.007).map(([x,q])=>[x+Math.sign(x)*.003,q]);slabY(s>0?P:flip(P),Y+.04,.09,M.silver,X,.001)}});
    for(const s of[1,-1])for(let i=0;i<5;i++)box(.006,.008,.17,M.black,X+s*(D-.004),Y+.055+i*.016,0,0)}
  const k=bk(-2.7,.23),K=rearKit(k);/* 車尾照實車照：大片後窗、牌照凹槽、直立尾燈 */
  const mz=P=>[...P.map(([z,y])=>[z,y]),...P.slice().reverse().map(([z,y])=>[-z,y])];
  K.poly(mz([[.79,1.27],[.68,1.83]]).sort((a,b)=>0),M.glass,.01,.09);K.poly(mz([[.7,1.33],[.61,1.77]]),M.glassG,.014,.06);
  box(.03,.03,.34,M.black,k.x(1.3)-.03,1.3,.17,.01);rod([k.x(1.3)-.04,1.3,.02],[k.x(1.32)-.04,1.32,.5],.009,M.black);box(.03,.025,.3,M.red,k.x(1.865)+.005,1.865,0,.008);
  K.poly(mz([[.52,.76],[.66,.95]]),M.wineD,.006,.03);K.poly(mz([[.27,.79],[.27,.93]]),M.wine,.012,.01);box(.03,.022,.56,M.chrome,k.x(.965)-.01,.965,0,.006);
  part0();function part0(){for(const[a,b]of[[[.74,.345],[.8,1.2]],[[.74,.345],[-.74,.345]],[[-.74,.345],[-.8,1.2]]]){const A=[k.x(a[1])-.004,a[1],a[0]],B=[k.x(b[1])-.004,b[1],b[0]];rod(A,B,.004,M.lineR)}}
  K.panel(.27,.085,M.wineD,.52,0,.008,.012);cyl(.05,.02,M.chrome,k.x(1.06)-.012,1.085,0,'x');cyl(.036,.024,M.bowl,k.x(1.06)-.014,1.085,0,'x');
  K.img(.15,.15,picM(dT),1.135,-.56);K.text('松山媽祖',.11,1.13,-.25,'#ffffff');K.text('永保安康',.085,1.13,.36,'#ffffff');
  both(s=>{const t=box(.14,.35,.2,M.red,-2.655,.9,s*.845,.035);lamp('T',t,'#ff2010','#8c0d10',.26,[-2.78,.84,s*.83],1.0);box(.02,.055,.17,M.lens,-2.722,.945,s*.84,.008);const u=box(.02,.055,.17,M.red,-2.722,1.01,s*.84,.008);lamp(s>0?'R':'L',u,AMB,'#a33a1c',.3,[-2.8,1.01,s*.84]);box(.02,.03,.3,M.redF,-2.772,.44,s*.74,.006)});
  box(.17,.2,1.86,M.wine,-2.685,.4,0,.06);box(.05,.05,1.72,M.wineD,-2.745,.31,0,.015);
  both(s=>{wheel(F,s*.8,r,.22,'spoke');wheel(B,s*.8,r,.22,'spoke')});TP=WP=0;TB=99;
  return{cx:0,cy:1.05,R:2.9,H:2.2}
}

/* ══ 救護車 ══ 車牌、廠徽、捐贈人姓名和卡通神像不做 */
function amb(){
  const{F,B,r,y0}=VAN;van(M.white,true);
  sRect(-2.56,1.877,1.02,1.889,M.trim,.008,.001);gs([1.05,1.868],[1.035,1.884],1.56,1.56,M.trim,{off:.02});
  /* 深灰保險桿、水箱罩、反光貼：全部沿著車頭曲面長出來 */
  mid([[0,.272],X(2.05,.272),X(2.06,.5),X(2.05,.66),X(2.17,.73),[1.16,.785],[0,.785]],M.char,{d:.016,r:.02,b:.006});
  mid([[0,.8],[.49,.797],[.54,.985],[0,1.0]],M.trim,{d:.008,r:.01});for(const y of[.85,.885,.92,.955])mid(bar(0,.5+(y-.8)*.2,y,.012),M.char,{d0:.008,d:.012,r:.003});mid(bar(0,.5,.805,.022),M.chrome,{d0:.008,d:.016,r:.006});
  part(circ(0,.885,.078,30),M.chrome,{one:1,d0:.018,d:.016,r:.002,b:.007});part(circ(0,.885,.06,30),M.bowl,{one:1,d0:.032,d:.006,r:.002,b:.002});
  mid([[0,.555],[.3,.56],[.4,.6],[.5,.765],[0,.772]],M.trim,{d0:.018,d:.005,r:.02,b:.002});for(const y of[.59,.625,.66,.695,.73])mid(bar(0,.36+(y-.59)*.72,y,.013),M.char,{d0:.022,d:.01,r:.003});
  part([[.57,.475],[.86,.48],[.84,.497],[.55,.492]],M.bowl,{d0:.019,d:.003,r:.004,b:.001});mid([[0,.345],[.84,.35],[.88,.385],[0,.38]],M.bowl,{d0:.019,d:.004,r:.01,b:.002});mid(bar(0,.84,.425,.008),M.bowl,{d0:.019,d:.003,r:.002,b:.001});
  part(bar(.6,.74,.452,.026),M.lens,{d0:.02,d:.012,r:.005});part(bar(.17,.36,.902,.03),M.lens,{d0:.014,d:.018,r:.005});
  part([[.56,.575],[.81,.572],[.81,.712],[.56,.716]],M.fluo,{d0:.018,d:.006,r:.006,b:.001});part([[.92,.5],[1.0,.46],[1.07,.6],X(2.2,.7),[1.12,.775],[.93,.715]],M.fluo,{d0:.018,d:.006,r:.006,b:.001});
  part([X(2.06,.865),X(2.06,.995),X(2.2,.995),X(2.3,.9),X(2.33,.865)],M.fluo,{d:.003,r:.001,b:.001});part([X(2.06,.828),X(2.06,.868),X(2.33,.868),X(2.37,.828)],M.crim,{d0:.004,d:.003,r:.001,b:.001});
  /* 擋風玻璃兩側黃色反光條 */
  for(const s of[1,-1]){const o=gs([1.75,1.268],[1.065,1.84],.06,.06,M.fluo,{off:.013,z:0}),p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){const t=(p.getY(i)-1.268)/.57,z=p.getZ(i)+s*(.775-.1*t);p.setX(i,wx(p.getX(i),z,1.4));p.setZ(i,z)}o.geometry.computeVertexNormals();o.frustumCulled=false}
  side(rpoly([[1.76,1.24],[1.66,1.24],[1.0,1.84],[1.06,1.86]],.004),M.fluo,.008);
  /* 黃帶、紅線、紅十字、下方格子、車尾黃塊 */
  side(rpoly([[-2.66,.865],[2.07,.865],[2.07,.995],[-2.68,.995]],.001),M.fluo,.007);for(const[x0,x1]of[[-2.66,.42],[1.02,2.07]])sRect(x0,.828,x1,.868,M.crim,.0085,.001);
  sRect(.675,.7,.765,1.01,M.crim,.011,.001);sRect(.565,.81,.875,.9,M.crim,.011,.001);
  {let x=1.17;[.13,.46,.4,.46,.42,.3,.22].forEach((w,i)=>{const e=i?0:.05;side(rpoly([[x-w,.45],[x+e*.4,.45],[x+e,.61],[x-w,.61]],.001),i&1?M.crim:M.fluo,.007);side(rpoly([[x-w,.3],[x,.3],[x+e*.4,.45],[x-w,.45]],.001),i&1?M.fluo:M.crim,.007);x-=w})}
  side(rpoly([[-2.655,1.075],[-2.3,1.075],[-2.3,1.855],[-2.545,1.855]],.01),M.fluo,.0075);side(rpoly([[2.14,.985],[1.84,.972],[1.86,.945],[2.14,.93]],.01),M.trim,.013);both(s=>{const z=s*HW*tz(.585);box(.2,.075,.02,M.black,-2.42,.585,z+s*.008,.01);const o=box(.165,.048,.03,M.lens,-2.42,.585,z+s*.014,.008);lamp('I',o,RED,'#b9c0c5',.36,[-2.42,.585,z+s*.1],2.2)});sRect(-2.7,.495,-2.2,.675,M.fluo,.007,.01);
  both(s=>{const X=wx(1.86,.95);box(.22,.12,.03,M.black,X,1.095,s*.945,.015);const q=box(.18,.085,.04,M.red,X,1.095,s*.955,.012);lamp('O',q,RED,'#a5141a',.4,[X,1.095,s*1.01]);
    const t=box(.12,.016,.02,M.chrome,wx(2.06,.95),.957,s*.962,.006);lamp(s>0?'R':'L',t,AMB,'#d8dcdf',.24,[wx(2.06,.95),.957,s*1.02]);
    const w=y=>s*HW*tz(y),tl=s*-.18,Y=2.14;for(const[x,i]of[[.34,0],[-2.24,1]]){const b=box(.18,.11,.05,M.black,x,Y,w(Y)+s*.005,.02),o=box(.15,.085,.05,M.red,x,Y+.005,w(Y)+s*.025,.015);b.rotation.x=o.rotation.x=tl;lamp('I',o,RED,'#a5141a',.42,[x,Y,w(Y)+s*.09])}
    for(const x of[-.06,-1.66]){const b=box(.27,.23,.05,M.black,x,Y,w(Y)+s*.005,.03),o=box(.23,.19,.06,M.lens,x,Y+.005,w(Y)+s*.03,.025);b.rotation.x=o.rotation.x=tl;lamp('W',o,'#f4f8ff','#c3cad0',1.15,[x,Y-.02,w(Y)+s*.14],5.2);L.at(-1).m.roughness=.12}});
  const dT=discT();both(s=>{const[m,k]=decalM('松山媽祖','#c3141b',{sp:.14}),h=.1,w=h*k,put=(mm,W,H,x,y)=>{const g=new T.PlaneGeometry(W,H);if(s<0)g.rotateY(Math.PI);g.translate(x,y,s*(HW+.004));tapZ(g);add(g,mm).castShadow=false};const c=1.04;put(m,w,h,c,1.118);put(picM(dT),.11,.11,c-s*(w/2+.075),1.118)});
  sideText('松山媽祖貳拾柒號','#c3141b',.1,.01,1.115,{sp:.02});sideText('臺北市政府消防局救護車','#16181b',.1,-.9,1.112,{sp:.1});sideText('台北市松山慈祐宮 捐贈','#16181b',.095,.05,.735,{sp:.06});
  /* 水箱罩和保險桿細節 */
  both(s=>{ghost('O',RED,.4,onS(s*.265,.902),2.4);ghost('O',RED,.34,onS(s*.67,.452),2.4);
    });
  /* 引擎蓋上反寫的 119，前車從後照鏡看才是正的 */
  gText('119','#c3141b',.66,H0,H1,.345,0,{font:'"Arial Black",Impact,"Arial Bold",Arial,sans-serif',sp:.16,flip:1,wide:1.28});
  rod([1.7,1.27,.84],[1.76,2.17,.86],.005,M.chrome);cyl(.014,.1,M.black,1.7,1.28,.84);
  /* 高頂前方的橢圓形大警示燈 */
  {const Z0=[1.06,1.875],Z1=[.42,2.35],N=[.596,.803],D=[.803,-.596],rot=Math.acos(.596),X=1.06-.803*.5,Y=1.875+.596*.5,
      /* 橢圓罩：沿著斜面躺著，兩端是圓的 */
      oval=(m,a,b,c,w,dn=0)=>{const g=new T.SphereGeometry(1,64,32),p=g.attributes.position,q=(v,e)=>Math.sign(v)*Math.abs(v)**e;for(let i=0;i<p.count;i++){const z=p.getZ(i),k=Math.sqrt(Math.max(0,1-Math.abs(z)**2.5)),l=Math.hypot(p.getX(i),p.getY(i))||1;p.setXYZ(i,p.getX(i)/l*k*b,p.getY(i)/l*k*a,z*c)}g.rotateZ(rot);g.translate(X+N[0]*w+dn*D[0],Y+N[1]*w+dn*D[1],0);g.computeVertexNormals();return add(g,m)};
    oval(M.black,.182,.05,.71,0,.006);
    const lens=new T.MeshPhysicalMaterial({color:'#7c0b15',roughness:.05,clearcoat:1,transparent:true,opacity:.42,depthWrite:false}),L0=oval(lens,.165,.135,.685,.004);L0.renderOrder=2;
    /* 下半圈是黑的：取同一個罩子的下緣那幾片 */
    {const g=L0.geometry.toNonIndexed(),p=g.attributes.position,v=[];for(let i=0;i<p.count;i+=3){let c=0;for(let k=0;k<3;k++)c+=((p.getX(i+k)-X)*D[0]+(p.getY(i+k)-Y)*D[1])/3;if(c>.062)for(let k=0;k<3;k++)v.push(X+(p.getX(i+k)-X)*1.004,Y+(p.getY(i+k)-Y)*1.004,p.getZ(i+k)*1.002)}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(v,3));add(toCreasedNormals(q,1),M.black)}
    for(const z of[-.38,0,.38])add(new T.SphereGeometry(.011,10,8),M.chrome,X+.118*D[0]+.088*N[0],Y+.118*D[1]+.088*N[1],z);
    [.385,.125,-.125,-.385].forEach((z,i)=>{const o=box(.06,.1,.215,M.red,X+N[0]*.06-D[0]*.02,Y+N[1]*.06-D[1]*.02,z,.028);o.rotation.z=rot;lamp(i,o,RED,'#5c0c12',.66,[X+N[0]*.17,Y+N[1]*.17,z],2.6)});
    gText('松山媽祖','#c3141b',.15,Z0,Z1,.16,-.06,{sp:.18});gPic(dT,.16,Z0,Z1,.16,.5);gText('八德92','#f0b41c',.1,H1,W1,.79,.33)}
  /* ── 車尾：對開門、斜紋 ── */
  const k=bk(-2.7,.165),K=rearKit(k);
  both(s=>{K.panel(.7,.66,M.glass,1.5,s*.37,.012,.1);K.panel(.58,.54,M.glassG,1.51,s*.38,.015,.07);const Y=2.17;
    box(.05,.11,.25,M.black,k.x(Y)-.005,Y,s*.48,.02);const o=box(.05,.085,.22,M.red,k.x(Y)-.025,Y+.005,s*.48,.015);lamp('I',o,RED,'#a5141a',.5,[k.x(Y)-.1,Y,s*.48]);
    const t=box(.09,.36,.16,M.red,-2.685,.83,s*.865,.03);lamp('T',t,'#ff2010','#a01216',.26,[-2.78,.78,s*.85],1.0);const u=box(.03,.07,.12,M.red,-2.735,.9,s*.865,.01);lamp(s>0?'R':'L',u,AMB,'#d9c9c4',.3,[-2.8,.9,s*.865]);
    rod([k.x(1.1)-.03,1.04,s*.13],[k.x(1.2)-.03,1.18,s*.05],.012,M.black);rod([k.x(1.2)-.03,1.18,s*.05],[k.x(1.72)-.03,1.74,s*.025],.01,M.black)});
  K.panel(.012,1.3,M.lineW,1.74,0,.009,.001);
  /* 倒 V 形紅黃斜紋，左門上半留白 */
  {const t=canvasTex(768,300,(c,w,h)=>{const mid=w/2;for(const s of[-1,1]){c.save();c.beginPath();c.rect(s<0?0:mid,0,mid,h);c.clip();c.translate(mid,0);c.scale(s,1);for(let i=-3;i<6;i++){c.fillStyle=i&1?'#b5151c':'#dcf000';const x=i*110-30;c.beginPath();c.moveTo(x,0);c.lineTo(x+110,0);c.lineTo(x+110+300,h);c.lineTo(x+300,h);c.fill()}c.restore()}c.clearRect(0,0,mid,118)});const m=picM(t);m.emissive=new T.Color('#fff');m.emissiveMap=t;m.emissiveIntensity=.1;K.img(1.5,.53,m,.72,0,.013)}
  box(.03,.05,.5,M.black,k.x(.93)-.012,.93,-.38,.01);K.panel(.42,.13,M.frost,.83,-.38,.013,.01);
  box(.07,.07,.09,M.black,k.x(1.93)-.03,1.93,0,.025);
  for(const[q,z]of[['seal1',.18],['seal2',-.18]])K.img(.2,.2,picM(inkTex(q,'#c3141b')[0]),2.12,z);
  K.text('八德92',.085,1.75,-.44,'#f0b41c');K.text('松山媽祖',.08,1.75,.46,'#d01a20');K.img(.11,.11,picM(dT),1.75,.17,.021);
  hull([[-2.3,y0],[-2.33,.47],[-2.76,.48],[-2.8,.42],[-2.77,y0]].reverse(),[0,.05,.03,.03,0],[],y0,1.92,.05,M.char);side(rpoly(rect(-2.66,.33,-2.42,.43),.005),M.crim,.022);both(s=>box(.02,.035,.34,M.redF,-2.805,.36,s*.6,.005));
  both(s=>{wheel(F,s*.8,r,.22,'steel');wheel(B,s*.8,r,.22,'steel')});TP=WP=0;TB=99;
  return{cx:0,cy:1.25,R:2.9,H:2.7,pool:[-.06,-1.66]}
}

/* ── 場景 ── */
window.V3D=(cv,get)=>{
  const rd=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});rd.toneMapping=T.NeutralToneMapping;rd.toneMappingExposure=1;rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFShadowMap;rd.shadowMap.autoUpdate=false;
  const sc=new T.Scene(),pm=new T.PMREMGenerator(rd);sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;sc.environmentIntensity=.62;
  const cam=new T.PerspectiveCamera(32,1,.1,80),oc=new OrbitControls(cam,cv);oc.enablePan=false;oc.enableDamping=true;oc.dampingFactor=.08;oc.minPolarAngle=.25;oc.maxPolarAngle=1.53;oc.rotateSpeed=.8;
  const sun=new T.DirectionalLight('#eaf1ff',1.5);sun.position.set(5,9,6);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:25});sun.shadow.normalBias=.02;sun.shadow.radius=1.6;const fill=new T.DirectionalLight('#dfe8ff',.75);fill.position.set(3,5,-8);sc.add(fill);sc.add(sun,new T.HemisphereLight('#b9c8dc','#15181c',.5));
  mats();
  const fade=canvasTex(512,512,(c,w)=>{const g=c.createRadialGradient(256,256,0,256,256,256);g.addColorStop(0,'#fff');g.addColorStop(.45,'#aaa');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(0,0,w,w)});fade.colorSpace=T.NoColorSpace;
  const gr=new T.Mesh(new T.CircleGeometry(9,64),new T.MeshStandardMaterial({color:'#2e3339',roughness:1,alphaMap:fade,transparent:true}));gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;gr.renderOrder=-9;gr.material.depthWrite=false;sc.add(gr);
  /* 車底的接地陰影 */
  const sh=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:canvasTex(128,128,(c,w)=>{const g=c.createRadialGradient(64,64,8,64,64,62);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(.6,'rgba(0,0,0,.65)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,w)}),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.005;sh.renderOrder=-8;sc.add(sh);
  /* 地面和車身的紅光：慢慢亮、慢慢暗，不跟著一閃一閃，大面積才不會快閃 */
  const spill=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:canvasTex(128,128,c=>{const g=c.createRadialGradient(64,64,10,64,64,63);g.addColorStop(0,'rgba(255,30,12,1)');g.addColorStop(.5,'rgba(255,30,12,.45)');g.addColorStop(1,'rgba(255,30,12,0)');c.fillStyle=g;c.fillRect(0,0,128,128)}),transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));spill.rotation.x=-Math.PI/2;spill.position.y=.004;spill.renderOrder=-7;sc.add(spill);
  /* 側邊白光照在兩側地面上 */
  const poolT=xs=>canvasTex(256,192,(c,w,h)=>{c.globalCompositeOperation='lighter';for(const x of xs){c.save();c.translate(w*(.5+x/10),h*.34);c.scale(1,.94);const g=c.createRadialGradient(0,0,3,0,0,w*.25);g.addColorStop(0,'rgba(226,236,255,.8)');g.addColorStop(.3,'rgba(214,228,255,.46)');g.addColorStop(.65,'rgba(205,222,255,.14)');g.addColorStop(1,'rgba(200,220,255,0)');c.fillStyle=g;c.fillRect(-w,-h,2*w,2*h);c.restore()}});
  const pools=[1,-1].map(q=>{const m=new T.Mesh(new T.PlaneGeometry(10,6.4),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.scale.y=q;m.position.set(0,.006,q*3.45);m.renderOrder=-6;m.visible=false;sc.add(m);return m});let wl=0;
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
  function show(k){const c=car(k);if(cur)cars[cur].g.visible=false;cur=k;c.g.visible=true;info=c.i;if(info.pool){info.pt=info.pt||poolT(info.pool);pools.forEach(p=>{p.material.map=info.pt;p.material.needsUpdate=true})}wl=0;sh.scale.set(info.R*2.25,{amb:2.5,duty:2.5,fire:2.9}[k],1);sh.position.x=info.cx;spill.scale.set(info.R*3.1,6.2,1);spill.position.x=info.cx;rd.shadowMap.needsUpdate=true;tw=null;limit();const[a,p]=V.q;place(a,p,dist(a,p));oc.update();gg=1;for(let i=0;i<12;i++)fitG()}
  /* 閃光門檻：WCAG 2.3.1 是同時閃的面積不超過 21824 平方 px。估的時候當作所有警示燈同時亮，
     gg 是光暈倍率，平常是 1，快超過 LIM 才縮；TAU 是多淡的紅還算閃光，照截圖實際量出來校準 */
  const LIM=21824*.97,TAU=.2,CELL=7;let gg=1,fld=new Float32Array(0);const pv=new T.Vector3(),PR=(()=>{const a=[[0,1],[.12,1],[.2,1],[.3,.86],[.42,.46],[.58,.17],[.78,.04],[1,0]],o=[];for(let i=0;i<=64;i++){const r=Math.sqrt(i/64);let k=1;while(k<a.length-1&&a[k][0]<r)k++;const[p,q]=[a[k-1],a[k]];o.push(p[1]+(q[1]-p[1])*Math.min(1,(r-p[0])/(q[0]-p[0])))}return o})();
  function lit(){const w=cv.clientWidth,hh=cv.clientHeight,nx=Math.ceil(w/CELL),ny=Math.ceil(hh/CELL),K=hh/(2*Math.tan(cam.fov*Math.PI/360));if(fld.length<nx*ny)fld=new Float32Array(nx*ny);fld.fill(0);cam.updateMatrixWorld();
    for(const o of cars[cur].l){if(!o.big||!o.s)continue;pv.copy(cam.position).sub(o.at);const d=pv.length(),f=pv.divideScalar(d).dot(o.dir),a=Math.max(o.all?.75:0,Math.min(1,f*1.7));if(a<.02)continue;
      const q=.1+o.sz*.28,r=o.sz*gg/2*K/(d-q);pv.copy(o.at).project(cam);const x=(pv.x+1)*w/2,y=(1-pv.y)*hh/2,i0=Math.max(0,Math.floor((x-r)/CELL)),i1=Math.min(nx-1,Math.floor((x+r)/CELL)),j0=Math.max(0,Math.floor((y-r)/CELL)),j1=Math.min(ny-1,Math.floor((y+r)/CELL)),ir=64/(r*r);
      for(let j=j0;j<=j1;j++){const dy=(j+.5)*CELL-y;for(let i=i0;i<=i1;i++){const dx=(i+.5)*CELL-x,u=(dx*dx+dy*dy)*ir;if(u<64)fld[j*nx+i]+=a*PR[u|0]}}}
    let n=0;for(let i=nx*ny;i--;)if(fld[i]>TAU)n++;return n*CELL*CELL}
  const fitG=()=>{const A=lit();gg=Math.max(.35,Math.min(1,gg*Math.pow(LIM*(cur==='fire'?.72:1)/Math.max(A,400),.45)));return A};
  function frame(t){if(!run)return;raf=requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||0);last=t;
    if(tw){tw.t=Math.min(1,tw.t+dt/(calm?.001:.7));const e=1-(1-tw.t)**3;place(tw.a0+tw.da*e,tw.p0+(tw.p-tw.p0)*e,tw.d0+(tw.d-tw.d0)*e);if(tw.t>=1)tw=null}
    else if(!touched&&!calm){const[a,p]=now();const n=a+dt*.18;place(n,p,dist(n,p))}
    oc.update();fitG();const s=get(),n=s.bar.length,half=n/2,any0=s.bar.some(v=>v),fast=!calm&&innerWidth<445; /* 前後的小燈照錄影快閃；大螢幕和減少動態時改成長亮 */
    for(const o of cars[cur].l){const k=o.key,on=!!(k==='O'||k==='I'?s.bar.length===4?(k==='O'?s.bar[0]||s.bar[3]:s.bar[1]||s.bar[2]):any0:k==='P0'||k==='P1'||k==='P2'?s.lit&&(!fast||(k==='P2'?t%133<100:(t%266<133)===(k==='P0'))):k==='W'?s.white:k==='H'||k==='T'?s.power:k==='L'?s.left:k==='R'?s.right:k==='A'?s.bar.some((v,i)=>v&&i<half):k==='B'?s.bar.some((v,i)=>v&&i>=half):s.bar[k.n?Math.floor(k.i*n/k.n):k]);
      if(on!==o.on){o.on=on;o.m.emissiveIntensity=on?o.pw:0;if(o.s)o.s.visible=on;if(o.st)o.st.visible=on}
      if(on&&o.s){const v=o.s.position.copy(cam.position).sub(o.at),d=v.length(),f=v.divideScalar(d).dot(o.dir),a=Math.max(o.all?.75:0,Math.min(1,f*1.7)),z=o.sz*(o.big?gg:Math.min(1,d/base)); /* 放大看的時候光暈不跟著變大，亮的面積才不會超過閃光門檻 */
        o.s.material.opacity=a;v.multiplyScalar(.1+o.sz*.28).add(o.at);o.s.scale.setScalar(z);if(o.st){o.st.position.copy(v);o.st.scale.set(z*1.35,z*.1,1);o.st.material.opacity=a*.8}}}
    sp+=((s.lit?1:0)-sp)*(1-Math.exp(-dt/.5));wl+=((s.white&&info.pool?1:0)-wl)*(1-Math.exp(-dt/.1));pools.forEach(p=>{p.visible=wl>.01;p.material.opacity=wl*.62});spill.material.opacity=sp*.34;rd.render(sc,cam)}
  oc.addEventListener('start',()=>{touched=true;tw=null});addEventListener('resize',()=>run&&size());
  return{dbg(p,q,f,w){touched=true;tw=null;oc.enabled=false;oc.update=()=>{};cam.position.set(...p);cam.quaternion.set(...q);cam.fov=f;cam.updateProjectionMatrix()},show,view,size,start(){if(run)return;run=true;last=0;size();raf=requestAnimationFrame(frame)},stop(){run=false;cancelAnimationFrame(raf)},snap(a,p,k=1){touched=true;tw=null;place(a,p,dist(a,p)*k);for(let i=0;i<12;i++)fitG()},lit:()=>[gg,lit()]}
};
