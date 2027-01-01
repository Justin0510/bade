/* 車子組好之後，同材質的零件併成一個，繪圖次數少很多 */
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export function bake(G,L){G.updateMatrixWorld(true);const B=new Map(),keep=new Set(L.flatMap(o=>[o.s,o.st]));
  for(const o of[...G.children])o.traverse(q=>{if(!q.isMesh||keep.has(q)||!q.visible)return;const m=q.material,k=m.uuid+'|'+q.renderOrder+'|'+q.castShadow+'|'+q.receiveShadow+(m.transparent&&!m.map?'|'+q.uuid:'');(B.get(k)||B.set(k,[]).get(k)).push(q)});
  const inv=G.matrixWorld.clone().invert(),all=[...B.values()].flat(),out=[];
  for(const A of B.values()){const gs=A.map(q=>{const g=q.geometry.clone();for(const n of Object.keys(g.attributes))if(!/^(position|normal|uv)$/.test(n))g.deleteAttribute(n);g.morphAttributes={};const n=g.attributes.position.count;if(!g.attributes.normal)g.computeVertexNormals();if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2));
      for(const k of['position','normal','uv']){const a=g.attributes[k];if(!(a.array instanceof Float32Array)||a.isInterleavedBufferAttribute)g.setAttribute(k,new T.BufferAttribute(Float32Array.from({length:n*a.itemSize},(_,i)=>a.getComponent(i/a.itemSize|0,i%a.itemSize)),a.itemSize))}
      if(!g.index)g.setIndex(Array.from({length:n},(_,i)=>i));const w=new T.Matrix4().multiplyMatrices(inv,q.matrixWorld);g.applyMatrix4(w);if(w.determinant()<0){const i=g.index.array;for(let t=0;t<i.length;t+=3){const v=i[t];i[t]=i[t+1];i[t+1]=v}}g.clearGroups();return g});
    const g=gs.length>1?mergeGeometries(gs):gs[0],q=A[0],o=new T.Mesh(g,q.material);o.renderOrder=q.renderOrder;o.castShadow=q.castShadow;o.receiveShadow=q.receiveShadow;out.push(o)}
  const old=new Set();for(const q of all){q.removeFromParent();old.add(q.geometry)}old.forEach(g=>g.dispose());out.forEach(o=>G.add(o));for(const s of keep)if(s){s.layers.set(1);if(s.parent!==G){G.add(s)}}}
