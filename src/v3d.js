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
function mats(){M={red:paintM('#b40a10'),white:paintM('#e9ebec'),silver:std('#b9bec3',.38,.85),chrome:std('#e6e9ec',.14,1),black:std('#15171a',.62),trim:std('#0b0c0e',.5,.1,D2),dark:std('#08090a',.9),rubber:std('#121314',.92),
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
  for(const[x,R]of[...arches].sort((a,b)=>a[0]-b[0])){S.lineTo(x-R,y0);S.absarc(x,y0,R,Math.PI,0,true)}S.closePath();
  let g=new T.ExtrudeGeometry(S,{depth:w-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:4,curveSegments:22});g.translate(0,0,-(w/2-bev));
  taper(g);return add(toCreasedNormals(g,.55),mat)}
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
  const N=truck?8:5;for(let i=0;i<N;i++){const a=i/N*Math.PI*2,q=add(new T.CircleGeometry(R*(truck?.1:.17),16),M.trim,Math.cos(a)*R*.62,Math.sin(a)*R*.62,s*h*(.47-d),g);if(s<0)q.rotation.y=Math.PI;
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

/* ══ 消防車（雙排座水箱車）══ 車頭朝 +x，單位公尺 */
function fire(){
  TP=0;const y0=.56,F=2.72,B=-2.1,r=.5,a=.62;
  box(7.3,.26,.9,M.dark,-.1,.62,0,0);
  /* 駕駛艙 */
  HW=1.2;hull([[3.86,y0],[3.95,.95],[3.93,1.48],[3.66,2.68],[3.42,2.9],[.98,2.9],[.98,y0]],[0,.1,.08,.16,.22,.08,0],[[F,a]],y0,2.4,.07,M.red);well(F,a,y0,1.2);
  slab([3.915,1.55],[3.68,2.6],2.16,2.06,M.glass,.008,.1);
  rod([3.95,1.57,.1],[3.84,2.05,.62],.012,M.black);rod([3.95,1.57,-.75],[3.84,2.05,-.2],.012,M.black);
  side(rpoly([[3.62,1.62],[3.38,2.56],[2.52,2.56],[2.52,1.62]],[.06,.12,.06,.06]),M.glass);side(rpoly(rect(1.2,1.62,2.22,2.56),.07),M.glass);
  sLine(2.44,1.19,3.7,2.66,M.line,.07);sLine(1.12,.7,2.3,2.66,M.line,.07);
  sRect(.99,1.27,3.9,1.47,M.whiteF,.006,0);sRect(.99,1.225,3.9,1.255,M.yellowF,.006,0);
  slab([3.945,1.27],[3.937,1.47],2.26,2.26,M.whiteF,.005,.02);slab([3.948,1.225],[3.946,1.255],2.26,2.26,M.yellowF,.005,0);
  sText('消防',"#ffffff",.34,1.72,1.0);
  both(s=>{box(.2,.035,.03,M.chrome,2.62,1.54,s*1.215,.012);box(.2,.035,.03,M.chrome,2.12,1.54,s*1.215,.012);
    rod([3.72,2.52,s*1.16],[3.9,2.5,s*1.46],.018,M.black);rod([3.86,1.72,s*1.17],[3.9,1.8,s*1.46],.018,M.black);rod([3.9,2.52,s*1.46],[3.9,1.78,s*1.46],.016,M.black);
    box(.08,.46,.23,M.black,3.92,2.24,s*1.48,.04);const g=add(new T.PlaneGeometry(.19,.4),M.chrome,3.877,2.24,s*1.48);g.rotation.y=-Math.PI/2;box(.07,.2,.2,M.black,3.92,1.86,s*1.48,.03);
    rod([2.4,1.62,s*1.24],[2.4,2.3,s*1.24],.014,M.chrome);box(.9,.05,.2,M.deck,1.62,.6,s*1.13,.01)});
  /* 車頭：水箱罩、保險桿、大燈 */
  slab([3.936,.98],[3.95,1.2],1.5,1.5,M.trim,.004,.03);for(let i=0;i<4;i++)box(.03,.022,1.42,M.chrome,3.965,1.015+i*.05,0,.008);
  box(.42,.44,2.46,M.white,3.9,.68,0,.09);box(.06,.14,1.1,M.black,4.1,.66,0,.02);
  both(s=>{const h=box(.06,.17,.36,M.chrome,4.095,.74,s*.86,.03);lamp('H',h,WHT,'#dfe6ea',.55,[4.18,.74,s*.86],1.6);const t=box(.06,.17,.13,M.chrome,4.085,.74,s*1.13,.03);lamp(s>0?'R':'L',t,AMB,AOFF,.45,[4.16,.74,s*1.14]);
    const q=box(.04,.09,.24,M.red,3.975,1.1,s*.93,.015);lamp(s>0?'A':'B',q,RED,ROFF,.4,[4.02,1.1,s*.93])});
  cyl(.035,.16,M.chrome,4.12,.5,.5,'x');cyl(.035,.16,M.chrome,4.12,.5,-.5,'x');
  /* 車頂警示燈：六顆，跟主畫面的燈條同一組 */
  const Y=2.99;box(.34,.06,2.02,M.silver,2.95,Y-.06,0,.02);box(.3,.13,.3,M.black,2.95,Y+.03,0,.03);
  [[.91,.16],[.655,.31],[.33,.31],[-.33,.31],[-.655,.31],[-.91,.16]].forEach(([z,w],i)=>{const o=box(.32,.15,w,M.red,2.95,Y+.045,z,.05);lamp(i,o,RED,'#8a0d10',.62,[2.97,Y+.06,z],2.8)});box(.3,.02,2.0,M.silver,2.95,Y+.125,0,.008);
  both(s=>{cyl(.028,.1,M.chrome,2.25,2.95,s*.7);const c=cyl(.07,.34,M.chrome,2.35,3.03,s*.7,'x',.045);c.rotation.z=-Math.PI/2});
  /* 車身與器材櫃 */
  box(.12,2.0,2.1,M.dark,.93,1.65,0,0);
  HW=1.23;hull([[.86,y0],[.86,2.92],[-4.02,2.92],[-4.02,y0]],[0,.05,.05,0],[[B,a]],y0,2.46,.04,M.red);well(B,a,y0,1.23);
  const sh=(x0,x1,y,b)=>{sLine(x0-.05,y-.05,x1+.05,2.66,M.lineW,.03,.05);const g=shMat(2.6-y);const S=rpoly(rect(x0,y,x1,2.6),.01);for(const s of[1,-1]){const q=new T.PlaneGeometry(x1-x0,2.6-y);if(s<0)q.rotateY(Math.PI);q.translate((x0+x1)/2,(2.6+y)/2,s*(HW+.008));add(q,g).castShadow=false;box(x1-x0-.1,.035,.03,M.chrome,(x0+x1)/2,y+.06,s*(HW+.025),.01)}};
  sh(-3.88,-2.86,.8);sh(-2.7,-1.5,1.32);sh(-1.34,-.22,.8);
  /* 幫浦操作面板 */
  sRect(-.06,.72,.76,2.64,M.silver,.006,.03);sLine(-.06,.72,.76,2.64,M.lineW,.03,.02);
  both(s=>{const z=s*(HW+.02);for(const[x,y,q]of[[.17,2.32,.095],[.52,2.32,.095],[.1,2.06,.05],[.35,2.06,.05],[.6,2.06,.05]]){cyl(q,.04,M.chrome,x,y,z,'z');const f=add(new T.CircleGeometry(q*.84,24),M.whiteF,x,y,z+s*.0215);if(s<0)f.rotation.y=Math.PI;rod([x,y,z+s*.024],[x+q*.45,y+q*.45,z+s*.024],.005,M.redF)}
    for(const x of[.12,.35,.58]){rod([x,1.82,z],[x,1.82,z+s*.07],.014,M.chrome);add(new T.SphereGeometry(.03,14,10),M.black,x,1.82,z+s*.08)}
    for(const x of[.14,.54]){cyl(.085,.16,M.chrome,x,1.42,z+s*.06,'z');cyl(.1,.05,M.red,x,1.42,z+s*.14,'z')}
    cyl(.14,.12,M.chrome,.35,1.0,z+s*.04,'z');cyl(.155,.06,M.black,.35,1.0,z+s*.11,'z');
    /* 反光條、側邊燈 */
    const i=s>0?0:1;for(const[x0,x1]of[[-3.96,-2.8],[-1.4,.8]]){sRect(x0,.6,x1,.66,M.yellowF,.006,0,[s])}
    for(const[x,k]of[[-3.72,0],[-2.1,1],[.6,0]]){const o=box(.34,.11,.05,M.red,x,2.79,s*(HW+.015),.02);lamp((k^i)?'B':'A',o,RED,ROFF,.5,[x,2.79,s*(HW+.07)])}
    box(1.2,.34,.5,M.black,-.2,.56,s*.86,.04)});
  /* 車頂：護欄、梯子、水砲、吸水管 */
  both(s=>{box(4.75,.16,.05,M.red,-1.6,2.99,s*1.2,.02);rod([-3.95,3.14,s*1.2],[.75,3.14,s*1.2],.02,M.chrome);for(let i=0;i<6;i++)rod([-3.9+i*.92,3.0,s*1.2],[-3.9+i*.92,3.14,s*1.2],.014,M.chrome)});
  box(4.6,.02,2.3,M.deck,-1.6,2.93,0,0);
  for(const z of[.42,.86])rod([-4.1,3.2,z],[.55,3.2,z],.032,M.silver);for(let i=0;i<15;i++)rod([-3.95+i*.31,3.2,.42],[-3.95+i*.31,3.2,.86],.016,M.silver);for(const z of[.47,.81])rod([-3.7,3.27,z],[.3,3.27,z],.028,M.silver);for(let i=0;i<12;i++)rod([-3.55+i*.33,3.27,.47],[-3.55+i*.33,3.27,.81],.014,M.silver);for(const x of[-3.4,-.2])box(.06,.26,.56,M.black,x,3.06,.64,.01);
  for(const z of[-.95,-.76])rod([-3.7,3.06,z],[-.4,3.06,z],.075,M.black);box(.9,.3,.9,M.silver,-2.9,3.08,-.16,.03);
  cyl(.13,.2,M.red,-.35,3.04,-.2);const mon=add(new T.SphereGeometry(.13,20,14),M.red,-.35,3.2,-.2);rod([-.35,3.22,-.2],[.42,3.42,-.2],.055,M.red);rod([.38,3.41,-.2],[.6,3.468,-.2],.075,M.black);
  /* 車尾 */
  const X=-4.02;{const q=new T.PlaneGeometry(1.3,1.72);q.rotateY(-Math.PI/2);q.translate(X-.008,1.84,0);add(q,shMat(1.72)).castShadow=false;box(.03,.04,1.2,M.chrome,X-.025,1.05,0,.01);
    const fr=(w,h,y,z)=>box(.03,h,w,M.silver,X-.005,y,z,.005);fr(1.42,.05,2.73,0);fr(.05,1.74,1.84,.68);fr(.05,1.74,1.84,-.68);
    const ch=chevT(),cm=new T.MeshStandardMaterial({map:ch,roughness:.5,...D2}),c2=cm.clone();c2.map=ch.clone();c2.map.wrapS=T.RepeatWrapping;c2.map.repeat.x=-1;
    both(s=>{const p=new T.PlaneGeometry(.42,1.1);p.rotateY(-Math.PI/2);p.translate(X-.007,1.95,s*.97);add(p,s>0?cm:c2).castShadow=false;
      const o=box(.07,.16,.28,M.red,X-.02,2.72,s*1.0,.04);lamp(s>0?'A':'B',o,RED,ROFF,.55,[X-.1,2.72,s*1.0]);
      const t=box(.05,.13,.34,M.red,X-.02,1.18,s*.98,.02);lamp('T',t,'#ff2010','#7c0b0d',.3,[X-.08,1.18,s*.98],1.1);const u=box(.05,.12,.34,M.red,X-.02,1.03,s*.98,.02);lamp(s>0?'R':'L',u,AMB,AOFF,.42,[X-.08,1.03,s*.98])});
    box(.36,.14,2.44,M.deck,X-.14,.62,0,.03);box(.04,.1,2.3,M.yellowF,X-.32,.62,0,.01);
    for(const z of[.5,.16])rod([X-.12,1.0,z-.86],[X-.12,3.2,z-.86],.02,M.chrome);for(let i=0;i<7;i++)rod([X-.12,1.12+i*.3,-.36],[X-.12,1.12+i*.3,-.7],.016,M.chrome);
    both(s=>rod([X-.06,1.35,s*.73],[X-.06,2.3,s*.73],.016,M.chrome));fText('119','#ffffff',.2,[X-.012,.84],0,true)}
  both(s=>{wheel(F,s*1.02,r,.3,true);wheel(B,s*1.06,r,.27,true);wheel(B,s*.76,r,.27,true)});
  cyl(.06,2,M.dark,F,r,0,'z');cyl(.09,2,M.dark,B,r,0,'z');
  return{cx:-.05,cy:1.5,R:4.35,H:3.4}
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
  const car=k=>{if(!cars[k]){G=new T.Group();L=[];const i=(k==='amb'?amb:fire)();G.visible=false;sc.add(G);cars[k]={g:G,l:L,i}}return cars[k]};
  const V={q:[.72,1.27],f:[0,1.42],s:[Math.PI/2,1.42],b:[Math.PI-.62,1.27],t:[.5,.62]}; /* 角度從車頭起算（往車子右側繞）、從正上方往下 */
  const place=(az,po,d)=>{oc.target.set(info.cx,info.cy*.92,0);cam.position.set(info.cx+d*Math.sin(po)*Math.cos(az),info.cy*.92+d*Math.cos(po),d*Math.sin(po)*Math.sin(az))};
  const now=()=>{const v=cam.position.clone().sub(oc.target),d=v.length();return[Math.atan2(v.z,v.x),Math.acos(v.y/d),d]};
  /* 依角度算剛好放得下整台車的距離 */
  const dist=(az,po)=>{const t=Math.tan(cam.fov*Math.PI/360),w=Math.abs(Math.sin(az))*info.R+Math.abs(Math.cos(az))*1.5,near=Math.abs(Math.cos(az))*info.R*.8*Math.sin(po)+Math.abs(Math.sin(az))*1.2,h=info.H/2*Math.sin(po)+Math.cos(po)*(Math.abs(Math.cos(az))*info.R+1);return near+Math.max(w*.97/(t*cam.aspect),h*1.2/t)};
  const limit=()=>{base=dist(Math.PI/2,1.42);oc.minDistance=base*.42;oc.maxDistance=base*1.7};
  function size(){const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;rd.setPixelRatio(Math.min(devicePixelRatio||1,2));rd.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();if(info){limit();const[a,p]=now();place(a,p,dist(a,p));oc.update()}}
  function view(k){const[a,p]=V[k];touched=true;let[a0,p0,d0]=now();let da=((a-a0+Math.PI*3)%(Math.PI*2))-Math.PI;tw={t:0,a0,p0,d0,da,p,d:dist(a,p)}}
  function show(k){const c=car(k);if(cur)cars[cur].g.visible=false;cur=k;c.g.visible=true;info=c.i;sh.scale.set(info.R*2.25,k==='amb'?2.7:3.3,1);sh.position.x=info.cx;spill.forEach(p=>p.position.x=info.cx+.6);rd.shadowMap.needsUpdate=true;tw=null;limit();const[a,p]=V.q;place(a,p,dist(a,p));oc.update()}
  function frame(t){if(!run)return;raf=requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||0);last=t;
    if(tw){tw.t=Math.min(1,tw.t+dt/(calm?.001:.7));const e=1-(1-tw.t)**3;place(tw.a0+tw.da*e,tw.p0+(tw.p-tw.p0)*e,tw.d0+(tw.d-tw.d0)*e);if(tw.t>=1)tw=null}
    else if(!touched&&!calm){const[a,p]=now();const n=a+dt*.18;place(n,p,dist(n,p))}
    oc.update();const s=get(),n=s.bar.length,half=n/2;let any=false;
    for(const o of cars[cur].l){const k=o.key,on=k==='H'||k==='T'?s.power:k==='L'?s.left:k==='R'?s.right:k==='A'?s.bar.some((v,i)=>v&&i<half):k==='B'?s.bar.some((v,i)=>v&&i>=half):!!s.bar[k];
      if(on!==o.on){o.on=on;o.m.emissiveIntensity=on?o.pw:0;if(o.s)o.s.visible=on}if(on&&o.s)o.s.position.copy(cam.position).sub(o.at).setLength(.3).add(o.at)}
    sp+=((s.lit?1:0)-sp)*(1-Math.exp(-dt/.5));spill.forEach(p=>p.intensity=sp*7);rd.render(sc,cam)}
  oc.addEventListener('start',()=>{touched=true;tw=null});addEventListener('resize',()=>run&&size());
  return{show,view,size,start(){if(run)return;run=true;last=0;size();raf=requestAnimationFrame(frame)},stop(){run=false;cancelAnimationFrame(raf)},snap(a,p,k=1){touched=true;tw=null;place(a,p,dist(a,p)*k)}}
};
