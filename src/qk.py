# 把 v3d.js 轉成「可以直接讀算好的形狀」的版本：QK 開著時，造型函數只回傳空殼，真正的形狀從 geom.json 拿
import re
h=open('v3d.js').read()
def s(a,b,n=1):
  global h
  assert h.count(a)==n,(a[:100],h.count(a));h=h.replace(a,b)
i=h.index("/* ── 背景") if "/* ── 背景" in h else h.index("window.V3D=(cv,get")
k=h.index("window.V3D=(cv,get");A,B=h[:k],h[k:]
A=re.sub(r"new T\.(Extrude|Lathe|Sphere|Cylinder|Shape|Icosahedron|Torus|Circle|Plane|Box)Geometry\(",r"GEO.\1(",A);A=A.replace("new RoundedBoxGeometry(","GEO.Rounded(")
h=A+B
s("let G,L;\n","""let G,L,QK=false;
const QS=()=>{const g=new T.BufferGeometry();for(const[k,n]of[['position',3],['normal',3],['uv',2]])g.setAttribute(k,new T.BufferAttribute(new Float32Array(3*n),n));g.setIndex([0,1,2]);return g};
const GEO={Rounded:(...a)=>QK?QS():new RoundedBoxGeometry(...a)};for(const k of['Extrude','Lathe','Sphere','Cylinder','Shape','Icosahedron','Torus','Circle','Plane','Box'])GEO[k]=(...a)=>QK?QS():new T[k+'Geometry'](...a);
""")
s("gx,gy,keep=null}={}){\n","gx,gy,keep=null}={}){if(QK)return QS();\n")
s("const sheet=(fn,us,vs,ok,mt=mat)=>{","const sheet=(fn,us,vs,ok,mt=mat)=>{if(QK)return add(QS(),mt);")
assert h.count("  const V=[],N=[],ix=[],nu=1")==2;h=h.replace("  const V=[],N=[],ix=[],nu=1","  if(QK)sel.length=0;const V=[],N=[],ix=[],nu=1")
# 車子：先看有沒有算好的
s("const car=k=>{if(!cars[k]){G=new T.Group();L=[];const i=({amb,duty,fire,pick}[k])(),b=bake(G,L),","const car=k=>{if(!cars[k]){const[i,b]=built(k,()=>{G=new T.Group();L=[];const i=({amb,duty,fire,pick}[k])();return[i,bake(G,L)]}),")
s("plaque.b=board()","plaque.b=built('plq',board)")
s("window.V3D=(cv,get","""/* 有算好的就用算好的；對不上（改了車但沒重算）就退回現場算 */
function built(k,f){const g=!globalThis.__noq&&GEOM[k];if(g){const t0=[G,L];try{QK=SFQ.lo=true;BK.play(g);const r=f();BK.end();QK=SFQ.lo=false;L.forEach((o,i)=>{if(o.dir&&g.d[i])o.dir.fromArray(g.d[i])});return r}catch(e){QK=SFQ.lo=false;for(const q in SFS)delete SFS[q];BK.take=null;[G,L]=t0;console.warn('geom',k,e.message)}}
  const c=globalThis.__rec;if(c)BK.rec=c[k]={g:[],d:null};const r=f();if(c){BK.rec.d=(k==='plq'?[]:L).map(o=>o.dir?o.dir.toArray():0);BK.rec=null}return r}
window.V3D=(cv,get""")
s("import {bake} from './bake.js';","import {bake,BK} from './bake.js';import GEOM from './geom.json';")
s("import {vanSurf,","import {vanSurf,SFQ,")
open('v3q.js','w').write(h)
