/* 車子組好之後，同材質的零件併成一個，繪圖次數少很多 */
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
function merge(all,inv){const B=new Map(),out=[];
  for(const q of all){const m=q.material,k=m.uuid+'|'+q.renderOrder+'|'+q.castShadow+'|'+q.receiveShadow+(m.transparent&&!m.map?'|'+q.uuid:'');(B.get(k)||B.set(k,[]).get(k)).push(q)}
  for(const A of B.values()){const gs=A.map(q=>{const g=q.geometry.clone();for(const n of Object.keys(g.attributes))if(!/^(position|normal|uv)$/.test(n))g.deleteAttribute(n);g.morphAttributes={};const n=g.attributes.position.count;if(!g.attributes.normal)g.computeVertexNormals();if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2));
      for(const k of['position','normal','uv']){const a=g.attributes[k];if(!(a.array instanceof Float32Array)||a.isInterleavedBufferAttribute)g.setAttribute(k,new T.BufferAttribute(Float32Array.from({length:n*a.itemSize},(_,i)=>a.getComponent(i/a.itemSize|0,i%a.itemSize)),a.itemSize))}
      if(!g.index)g.setIndex(Array.from({length:n},(_,i)=>i));const w=new T.Matrix4().multiplyMatrices(inv,q.matrixWorld);g.applyMatrix4(w);if(w.determinant()<0){const i=g.index.array;for(let t=0;t<i.length;t+=3){const v=i[t];i[t]=i[t+1];i[t+1]=v}}g.clearGroups();return g});
    const g=gs.length>1?mergeGeometries(gs):gs[0],q=A[0],o=new T.Mesh(g,q.material);o.renderOrder=q.renderOrder;o.castShadow=q.castShadow;o.receiveShadow=q.receiveShadow;out.push(o)}
  return out}
/* 回傳車身（可以前後點頭）和四個輪子（可以轉、前輪可以打方向） */
export function bake(G,L){G.updateMatrixWorld(true);const keep=new Set(L.flatMap(o=>[o.s,o.st])),ws=G.children.filter(o=>o.userData.wheel),list=r=>{const a=[];r.traverse(q=>{if(q.isMesh&&!keep.has(q)&&q.visible)a.push(q)});return a};
  const old=new Set(),wheels=ws.map(w=>{const a=list(w),st=new T.Group(),sp=new T.Group();st.position.copy(w.position);merge(a,w.matrixWorld.clone().invert()).forEach(o=>sp.add(o));st.add(sp);a.forEach(q=>old.add(q.geometry));return{st,sp,r:w.position.y,front:w.position.x>0}});
  ws.forEach(w=>w.removeFromParent());const all=[...G.children].flatMap(list),body=new T.Group();merge(all,G.matrixWorld.clone().invert()).forEach(o=>body.add(o));
  for(const q of all){q.removeFromParent();old.add(q.geometry)}old.forEach(g=>g.dispose());G.add(body,...wheels.map(w=>w.st));for(const s of keep)if(s){s.layers.set(1);if(s.parent!==G)G.add(s)}return{body,wheels}}
