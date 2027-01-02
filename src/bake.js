/* 車子組好之後，同材質的零件併成一個，繪圖次數少很多 */
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {MeshoptDecoder as MD} from './mdec.js';
/* 算好的形狀：每台車一組共用的頂點，各零件只有自己的索引 */
const b64=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
export const hm=m=>m.map||m.emissiveMap||m.bumpMap||m.roughnessMap||m.metalnessMap||m.normalMap||m.alphaMap?1:0;
export const BK={rec:null,take:null,
  play(g){const n=g.n,ms=g.g.filter(q=>q[4]),mt=[...new Map(ms.map(q=>[q[5],q])).values()];let xn=n;for(const q of mt){q.x=xn;xn+=q[6]}for(const q of ms)q.x=mt.find(e=>e[5]===q[5]).x;const P=new Uint8Array(xn*12),N=new Uint8Array(xn*8),U=new Uint8Array(n*8);MD.decodeVertexBuffer(P.subarray(0,n*12),n,12,b64(g.p),'EXPONENTIAL');MD.decodeVertexBuffer(N.subarray(0,n*8),n,8,b64(g.v),'OCTAHEDRAL');
    /* 左右對稱的零件只存一邊，另一邊鏡射過去 */{const p=new Float32Array(P.buffer),v=new Int16Array(N.buffer);for(const q of mt){p.copyWithin(q.x*3,q[5]*3,(q[5]+q[6])*3);v.copyWithin(q.x*4,q[5]*4,(q[5]+q[6])*4);for(let i=q.x,e=q.x+q[6];i<e;i++){p[i*3+2]=-p[i*3+2];v[i*4+2]=-v[i*4+2]}}}
    const A={position:new T.BufferAttribute(new Float32Array(P.buffer),3),normal:new T.BufferAttribute(new Int16Array(N.buffer),4,true)};let uv=null;if(g.u){MD.decodeVertexBuffer(U,g.un,8,b64(g.u),'EXPONENTIAL');uv=new T.BufferAttribute(new Float32Array(U.buffer),2)}
    const I=new Uint32Array(g.in);MD.decodeIndexBuffer(new Uint8Array(I.buffer),g.in,4,b64(g.i));let k=0;
    BK.take=ms=>{const q=g.g[k++];if(!q||q[1]!==hm(ms[0].material))throw Error('對不上 '+k);const e=new T.BufferGeometry();e.setAttribute('position',A.position);e.setAttribute('normal',A.normal);if(q[1]&&uv)e.setAttribute('uv',uv);{let x=I.subarray(q[3],q[3]+q[0]);if(q[4]){const y=new Uint32Array(q[0]+q[4]),d=q.x-q[5];y.set(x);for(let i=0;i<q[4];i+=3){y[q[0]+i]=x[i]+d;y[q[0]+i+1]=x[i+2]+d;y[q[0]+i+2]=x[i+1]+d}x=y}e.setIndex(new T.BufferAttribute(x,1))}e.boundingSphere=new T.Sphere(new T.Vector3(...q[2]),q[2][3]);return e};BK.left=()=>g.g.length-k},
  end(){const l=BK.left();BK.take=null;if(l)throw Error('還剩 '+l)}};
function merge(all,inv){const B=new Map(),out=[];
  for(const q of all){const m=q.material,k=m.uuid+'|'+q.renderOrder+'|'+q.castShadow+'|'+q.receiveShadow+(m.transparent&&!m.map?'|'+q.uuid:'');(B.get(k)||B.set(k,[]).get(k)).push(q)}
  for(const A of B.values()){if(BK.take){const q=A[0],o=new T.Mesh(BK.take(A),q.material);o.renderOrder=q.renderOrder;o.castShadow=q.castShadow;o.receiveShadow=q.receiveShadow;out.push(o);continue}const gs=A.map(q=>{const g=q.geometry.clone();for(const n of Object.keys(g.attributes))if(!/^(position|normal|uv)$/.test(n))g.deleteAttribute(n);g.morphAttributes={};const n=g.attributes.position.count;if(!g.attributes.normal)g.computeVertexNormals();if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2));
      for(const k of['position','normal','uv']){const a=g.attributes[k];if(!(a.array instanceof Float32Array)||a.isInterleavedBufferAttribute)g.setAttribute(k,new T.BufferAttribute(Float32Array.from({length:n*a.itemSize},(_,i)=>a.getComponent(i/a.itemSize|0,i%a.itemSize)),a.itemSize))}
      if(!g.index)g.setIndex(Array.from({length:n},(_,i)=>i));const w=new T.Matrix4().multiplyMatrices(inv,q.matrixWorld);g.applyMatrix4(w);if(w.determinant()<0){const i=g.index.array;for(let t=0;t<i.length;t+=3){const v=i[t];i[t]=i[t+1];i[t+1]=v}}g.clearGroups();return g});
    const g=gs.length>1?mergeGeometries(gs):gs[0];if(BK.rec)BK.rec.g.push([g,A[0].material]);const q=A[0],o=new T.Mesh(g,q.material);o.renderOrder=q.renderOrder;o.castShadow=q.castShadow;o.receiveShadow=q.receiveShadow;out.push(o)}
  return out}
/* 回傳車身（可以前後點頭）和四個輪子（可以轉、前輪可以打方向） */
export function bake(G,L){G.updateMatrixWorld(true);const keep=new Set(L.flatMap(o=>[o.s,o.st])),ws=G.children.filter(o=>o.userData.wheel),list=r=>{const a=[];r.traverse(q=>{if(q.isMesh&&!keep.has(q)&&q.visible)a.push(q)});return a};
  const old=new Set(),wheels=ws.map(w=>{const a=list(w),st=new T.Group(),sp=new T.Group();st.position.copy(w.position);merge(a,w.matrixWorld.clone().invert()).forEach(o=>sp.add(o));st.add(sp);a.forEach(q=>old.add(q.geometry));return{st,sp,r:w.position.y,front:w.position.x>0}});
  ws.forEach(w=>w.removeFromParent());const all=[...G.children].flatMap(list),body=new T.Group();merge(all,G.matrixWorld.clone().invert()).forEach(o=>body.add(o));
  for(const q of all){q.removeFromParent();old.add(q.geometry)}old.forEach(g=>g.dispose());G.add(body,...wheels.map(w=>w.st));for(const s of keep)if(s){s.layers.set(1);if(s.parent!==G)G.add(s)}return{body,wheels}}
