// Collision and the game-only damage journal. The city asset cache is read-only.
// Impacts use world geometry (including draw ranges of shared terrain buffers).
;(function(G){
'use strict'
const T=THREE,V=T.Vector3
const {clamp,smoothstep}=T.MathUtils
const next=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const rounded=v=>v.toArray().map(n=>Math.round(n*100)/100)
// Estimate the volume that actually falls. Broad roofs break one bay at a time.
function collapseVolume(box,zone){
 const a=box.min,b=box.max
 if(box.isEmpty()||b.z<=a.z)return 0
 let area=(b.x-a.x)*(b.y-a.y)
 if(zone){
  const [x,y,r]=zone
  const dx=Math.min(b.x,x+r)-Math.max(a.x,x-r)
  const dy=Math.min(b.y,y+r)-Math.max(a.y,y-r)
  area=Math.min(Math.PI*r*r,Math.max(0,dx)*Math.max(0,dy))
 }
 return area*(b.z-a.z)
}
const journalName='rauma-nightfall-damage-v1'
// Small incremental writes, independent of streamed tile lifetimes.
function journal(){
 const rows=new Map(),dirty=new Set()
 let db=null,volatile=false,pending=false,error=null,version=0
 function flush(){
  pending=false
  if(!db||!dirty.size)return
  try{
   const tx=db.transaction('marks','readwrite'),store=tx.objectStore('marks')
   for(const k of dirty)store.put(rows.get(k),k)
   dirty.clear()
   tx.onabort=()=>{volatile=true;error=String(tx.error)}
  }catch(e){volatile=true;error=String(e)}
 }
 const ready=new Promise(resolve=>{
  // A stalled private-browser database must not block story progress.
  // Never mix an old, late read with new impacts in the live mission.
  let settled=false
  function finish(reason){
   if(settled)return
   settled=true;clearTimeout(timer)
   if(reason){volatile=true;error=String(reason);db?.close();db=null}
   resolve()
  }
  const timer=setTimeout(()=>finish('Damage store unavailable'),5500)
  try{
   const open=indexedDB.open(journalName,1)
   open.onupgradeneeded=()=>open.result.createObjectStore('marks')
   open.onsuccess=()=>{
    if(settled){open.result.close();return}
    db=open.result
    db.onversionchange=()=>{db.close();db=null;volatile=true}
    try{
     const q=db.transaction('marks').objectStore('marks').getAll()
     q.onsuccess=()=>{
      if(settled)return
      for(const r of q.result)if(r?.key!=null)rows.set(r.key,r)
      version++;finish()
     }
     q.onerror=()=>finish(q.error||'Damage read error')
    }catch(e){finish(e)}
   }
   open.onerror=open.onblocked=()=>finish('Damage store busy')
  }catch(e){finish(e)}
 })
 window.addEventListener('pagehide',flush)
 return {rows,ready,flush,get version(){return version},get volatile(){return volatile},get error(){return error},
  put(r){if(r.key[0]==='b')version++;rows.set(r.key,r);dirty.add(r.key);if(!pending){pending=true;queueMicrotask(flush)}},
  reset({requireCommit=false}={}){
   // During a full restart keep the in-memory save until the erase has
   // committed. Map repair can also run for just this session offline.
   const forget=()=>{version++;rows.clear();dirty.clear()}
   if(!requireCommit)forget()
   if(!db)return Promise.resolve(false)
   return new Promise(resolve=>{
    try{
     const tx=db.transaction('marks','readwrite')
     tx.oncomplete=()=>{if(requireCommit)forget();resolve(true)}
     tx.onabort=()=>{volatile=true;error=String(tx.error);resolve(false)}
     tx.objectStore('marks').clear()
    }catch(e){volatile=true;error=String(e);resolve(false)}
   })
  }}
}
// Shared stamp, generated once. Irregular rim, aggregate, soot and hairline cracks.
function craterTexture(){
 const canvas=document.createElement('canvas'),N=384
 canvas.width=canvas.height=N
 const ctx=canvas.getContext('2d'),img=ctx.createImageData(N,N),d=img.data,rng=next(3724)
 for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k+=4){
  const u=x/N*2-1,v=y/N*2-1,a=Math.atan2(u,v),r=Math.hypot(u,v)
  const noise=.064*Math.sin(7*a+.7)+.035*Math.cos(23*a)+.027*Math.sin(41*a)+.06*(rng()-.5)
  const f=r*(1+noise)+.02*(rng()-.5)
  const ash=Math.pow(rng(),4)*.26,lip=Math.exp(-Math.pow((f-.44)/.07,2))
  const shade=clamp(.05+.22*smoothstep(f,.19,.61)+(.3+v*.85)*lip*.52+ash*smoothstep(f,.18,.51),.03,.86)
  const alpha=(1-smoothstep(f,.33,.98))*(.96-.28*smoothstep(f,.37,.56))*(1-smoothstep(r,.9,.99))
  d[k]=255*shade;d[k+1]=222*shade;d[k+2]=185*shade;d[k+3]=255*alpha
 }
 ctx.putImageData(img,0,0);ctx.translate(N/2,N/2);ctx.scale(N/2,N/2)
 for(let i=0;i<38;i++){
  const a=6.28*rng(),l=.38+.56*rng()
  ctx.save();ctx.rotate(a);ctx.beginPath();ctx.moveTo(.23,0)
  for(let j=.31;j<l;j+=.06)ctx.lineTo(j,.09*(rng()-.5))
  ctx.strokeStyle='rgba(16,12,10,'+(.31+.5*rng())+')';ctx.lineWidth=.004+.011*rng();ctx.stroke();ctx.restore()
 }
 for(let i=0;i<490;i++){
  const a=rng()*6.28,r=.28+.64*rng(),size=.001+.017*rng()
  ctx.fillStyle=rng()>.3?'#100e0cd4':'#857364a0';ctx.fillRect(r*Math.cos(a),r*Math.sin(a),size,size)
 }
 // A second half of the same atlas keeps the centre of a shell hole
 // dark without painting over its sunlit lip or adding a shader pass.
 const atlas=document.createElement('canvas'),out=atlas.getContext('2d')
 atlas.width=2*N;atlas.height=N;out.drawImage(canvas,0,0)
 for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k+=4){
  const u=x/N*2-1,v=y/N*2-1,a=Math.atan2(u,v),r=Math.hypot(u,v)
  const f=r*(1+.064*Math.sin(6*a)+.048*Math.cos(17*a)+.03*Math.sin(39*a))+.054*(rng()-.5)
  const stone=rng()**4
  const depth=1-smoothstep(f,.18,.54)
  const soot=Math.exp(-((f-.52)**2)/.012)
  const spray=Math.exp(-((f-.792)**2)/.007)
  const alpha=(.045+.53*depth+.52*soot+(.16+.48*stone)*spray+.19*rng())*(1-smoothstep(r,.8,.98))
  const shade=.067+.19*rng()+.41*stone
  d[k]=255*shade;d[k+1]=222*shade;d[k+2]=185*shade;d[k+3]=255*alpha
 }
 out.putImageData(img,N,0);out.translate(N*1.5,N*.5);out.scale(N*.5,N*.5)
 for(let i=0;i<32;i++){
  out.save();out.rotate(6.283*rng())
  const w=.004+.012*rng(),l=.57+.38*rng()
  out.strokeStyle='rgba(16,12,10,'+(.34+.58*rng())+')'
  out.lineWidth=w;out.beginPath();out.moveTo(.34,0)
  for(let j=.42;j<=l;j+=.045)out.lineTo(j,.095*(rng()-.5))
  out.stroke();out.restore()
 }
 for(let i=0;i<530;i++){
  const a=rng()*6.28,r=.46+.49*rng(),size=.002+.018*rng()
  out.fillStyle=rng()>.3?'#100e0cd4':'#857364a0'
  out.fillRect(r*Math.cos(a),r*Math.sin(a),size,size)
 }
 const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
// Clip triangles to each projected contact patch instead of drawing floating
// discs through walls or over a roof edge. The same run is used for collision.
function clip(poly,k,b,sign){
 const out=[]
 let prev=poly[poly.length-1],d0=(prev[k]-b)*sign
 for(const cur of poly){
  const d1=(cur[k]-b)*sign
  if((d0<0)!==(d1<0)){
   const u=d0/(d0-d1)
   out.push(prev.map((x,j)=>x+(cur[j]-x)*u))
  }
  if(d1>=0)out.push(cur)
  prev=cur;d0=d1
 }
 return out
}
// Shared terrain tiles can contain tens of thousands of triangles. Preserve
// draw order and the original index. Reject runs of adjacent triangles by
// their local bounds, with no index maintenance on deforming buildings.
function triangles(part,callback,accept){
 const {attrs,indices,from,end}=part,p=attrs.position.array
 const a=new V(),b=new V(),c=new V()
 const stride=144
 const paged=accept&&!part.id&&end-from>stride*9&&(!part.section||part.still)
 if(paged&&!part.pages){
  part.pages=[]
  for(let n=from;n<end;n+=stride){
   const b=new T.Box3(),stop=Math.min(end,n+stride)
   for(let j=n;j<stop;j++)b.expandByPoint(a.fromArray(p,3*(indices?indices[j]:j)))
   if(part.layer==='terrain'){b.min.z-=8;b.max.z+=2.6}
   part.pages.push(b)
  }
 }
 for(let n=from;n<end;n+=3){
  if(paged&&(n-from)%stride===0&&!accept(part.pages[(n-from)/stride])){n+=stride-3;continue}
  const i=indices?indices[n]:n,j=indices?indices[n+1]:n+1,k=indices?indices[n+2]:n+2
  a.fromArray(p,i*3);b.fromArray(p,j*3);c.fromArray(p,k*3)
  callback(a,b,c,i,j,k,n)
 }
}
// Positive weights use the road wear map in the vertex shader. Negative
// weights denote the fixed, compacted depth on tracks, decks and roofs.
function lift(part,p,i){
 const k=part.attrs.kind?.getX(i)
 if(k===4||k===14)return .19+.042*Math.sin(p.x*.83+Math.sin(p.y))+.03*Math.cos(p.y*1.14)
 if(k>=61&&k<=63)return -.15
 if(k===8||k===53)return -.19*smoothstep(part.attrs.normal?.getZ(i)??0,-.1,.64)
 return 0
}
function stamp(part,m,pos,uv,snow,offset=0){
 const center=new V(...m.p),n=new V(...m.n).normalize(),r=m.r
 center.z+=offset
 const tangent=new V(Math.abs(n.z)<.88?0:1,0,Math.abs(n.z)<.88?1:0).cross(n).normalize().applyAxisAngle(n,m.spin)
 const side=n.clone().cross(tangent),tmp=new V(),normal=new V()
 const project=(p,i,j,k)=>{
  tmp.subVectors(p,center)
  return [p.x,p.y,p.z,tmp.dot(tangent)/r,tmp.dot(side)/r,tmp.dot(n)/r,i,j,k]
 }
 const x=center.x,y=center.y,z=center.z,dist=r*1.41
 triangles(part,(a,b,c,i,j,k)=>{
  if(Math.min(a.x,b.x,c.x)>x+dist||Math.max(a.x,b.x,c.x)<x-dist||
     Math.min(a.y,b.y,c.y)>y+dist||Math.max(a.y,b.y,c.y)<y-dist||
     Math.min(a.z,b.z,c.z)>z+dist||Math.max(a.z,b.z,c.z)<z-dist)return
  T.Triangle.getNormal(a,b,c,normal)
  if(Math.abs(normal.dot(n))<.41||part.attrs.kind?.getX(i)===7)return
  let poly=[project(a,1,0,0),project(b,0,1,0),project(c,0,0,1)]
  for(let k=3;k<6&&poly.length;k++){
   const limit=k===5?(part.layer==='terrain'?(m.heavy?.75:.46):.13)+.15/r:1
   poly=clip(poly,k,-limit,1)
   if(poly.length)poly=clip(poly,k,limit,-1)
  }
  if(poly.length<3)return
  const da=lift(part,a,i),db=lift(part,b,j),dc=lift(part,c,k)
  for(let j=1;j<poly.length-1;j++){
   for(const q of [poly[0],poly[j],poly[j+1]]){
    pos.push(q[0]+n.x*.033,q[1]+n.y*.033,q[2]+n.z*.033)
    uv.push(q[3]*.25+(m.depth?.75:.25),q[4]*.5+.5)
    snow[0].push(a.x,a.y,da*q[6]);snow[1].push(b.x,b.y,db*q[7]);snow[2].push(c.x,c.y,dc*q[8])
   }
  }
 },box=>box.distanceToPoint(center)<=r*1.76)
}
const cornerNames=['snowA','snowB','snowC']
function makePatch(parent,material){
 let mesh=null,used=0,capacity=0
 const extent=new T.Box3(),v=new V()
 function reserve(n){
  if(capacity>=n)return
  capacity=Math.max(384,n*2)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage))
  geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*capacity),2).setUsage(T.DynamicDrawUsage))
  for(const k of cornerNames)geo.setAttribute(k,new T.BufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage))
  if(mesh){
   for(const [k,a] of Object.entries(geo.attributes))a.array.set(mesh.geometry.attributes[k].array)
   mesh.geometry.dispose();mesh.geometry=geo
  }else{
   mesh=new T.Mesh(geo,material);mesh.name='Impact marks';mesh.renderOrder=2;parent.add(mesh)
  }
 }
 return {
  append(pos,uv,snow){
   if(!pos.length)return
   reserve(used+pos.length/3)
   const {position:p,uv:tex}=mesh.geometry.attributes
   p.array.set(pos,used*3);tex.array.set(uv,used*2)
   for(let i=0;i<3;i++){
    const a=mesh.geometry.attributes[cornerNames[i]]
    a.array.set(snow[i],used*3);a.addUpdateRange(used*3,pos.length);a.needsUpdate=true
   }
   for(let i=0;i<pos.length;i+=3)extent.expandByPoint(v.fromArray(pos,i))
   mesh.geometry.boundingSphere=extent.getBoundingSphere(mesh.geometry.boundingSphere||new T.Sphere())
   mesh.visible=true
   p.addUpdateRange(used*3,pos.length);tex.addUpdateRange(used*2,uv.length)
   p.needsUpdate=tex.needsUpdate=true
   used+=pos.length/3;mesh.geometry.setDrawRange(0,used)
  },
  clear(){used=0;extent.makeEmpty();if(mesh){mesh.visible=false;mesh.geometry.setDrawRange(0,0)}},
  dispose(){if(mesh){mesh.removeFromParent();mesh.geometry.dispose();mesh=null}used=capacity=0}
 }
}
function bounds(attribute,start,end){
 const b=new T.Box3(),v=new V()
 for(let i=start;i<end;i++)b.expandByPoint(v.fromBufferAttribute(attribute,i))
 return b
}
function snapshot(part){
 if(part.original)return
 const save=part.original={}
 for(const k of ['position','color','kind']){
  const a=part.attrs[k]
  if(a)save[k]=a.array.slice(part.first*a.itemSize,part.last*a.itemSize)
 }
}
function changed(part){
 part.faceIndex=null
 for(const k of ['position','color','kind']){
  const attr=part.attrs[k]
  if(attr){
   attr.addUpdateRange(part.first*attr.itemSize,(part.last-part.first)*attr.itemSize)
   attr.needsUpdate=true
  }
 }
}
function restore(part){
 if(!part.original)return
 for(const [k,a] of Object.entries(part.original))part.attrs[k].array.set(a,part.first*part.attrs[k].itemSize)
 changed(part);part.original=null
}
// Apply damage from a pristine slice, never from the preceding animation frame.
// All panes and trim of a structure share its base and deformation field.
function deform(part,state,progress){
 snapshot(part)
 const {position:p,color:c,kind:k}=part.attrs,src=part.original
 const [cx,cy,cz]=state.p
 const severity=smoothstep(state.loss,.06,1)
 const sink=progress*.84,fall=state.loss>=1
 const base=state.base
 for(let i=part.first,j=0;i<part.last;i++,j++){
  if(progress>.975){p.setXYZ(i,cx,cy,base-3);continue}
  const h=j*3,x=src.position[h],y=src.position[h+1],z=src.position[h+2]
  const dx=x-cx,dy=y-cy,dz=z-cz
  let scorch=clamp(1-(dx*dx+dy*dy+dz*dz)/(state.r*state.r),0,1)
  let cavity=0
  for(const [a,b,size,strength] of state.faults||[]){
   const d=((x-a)**2+(y-b)**2)/(size*size)
   if(d<1){
    const crush=(1-d)*strength
    scorch=Math.max(scorch,crush)
    cavity=Math.max(cavity,crush*(1-d*.58))
   }
  }
  const v=1.6*Math.sin(x*1.35+y*.31)+.87*Math.cos(y*2.47-x*1.84)
  const exposed=Math.max(0,z-base)
  const fracture=(fall?sink:0)*Math.min(1,exposed*.45)
  const collapse=exposed*sink+fracture*(v*.57+.32)
  const buckle=cavity*(.32+.67*smoothstep(state.loss,.25,.91))
  const impact=Math.min(exposed*.89,scorch*severity*(1+.25*v)+buckle*exposed*(.83+.14*v))
  p.setXYZ(i,x+fracture*(.88*Math.sin(y)+.19*dx)-buckle*.088*dx,y+fracture*(.65*Math.cos(x)+.10*dy)-buckle*.088*dy,z-Math.min(exposed+.42,collapse+impact))
  const glass=src.kind&&(src.kind[j]===1||src.kind[j]>=20&&src.kind[j]<=25)
  const wrecked=glass&&(fall||scorch>.16)
  if(k)k.array[i]=wrecked||fall?0:src.kind[j]
  if(c){
   const f=wrecked?.068:Math.max(.038,1-severity*.5-scorch*.74-progress*.33)
   c.array[3*i]=src.color[h]*f;c.array[3*i+1]=src.color[h+1]*f*.987;c.array[3*i+2]=src.color[h+2]*f*.961
  }
 }
 changed(part)
}
// Rasterize ONLY top-facing source triangles into a coarse occupancy mask.
// This follows L-shaped wings and courtyards, unlike a rectangular rubble decal.
// Rebuild deterministically per building on page load or district attachment.
function brokenBuilding(part,state,ground,material,wet){
 if(part.chunk.mesh.userData.openings)return null
 const {box,original:src,indices}=part
 const shape=box.getSize(new V()),start=box.min
 const edge=state.zones?Math.max(1.86,Math.sqrt(shape.x*shape.y/38000)):Math.max(1.44,Math.sqrt(shape.x*shape.y/700))
 const W=2+Math.ceil(shape.x/edge),H=2+Math.ceil(shape.y/edge)
 if(!Number.isFinite(W*H)||W*H>90000)return null
 const top=new Float32Array(W*H).fill(-1e3)
 const read=(k,v)=>v.fromArray(src.position,((indices?indices[k]:k)-part.first)*3)
 const a=new V(),b=new V(),c=new V()
 for(let n=part.from;n<part.end;n+=3){
  read(n,a);read(n+1,b);read(n+2,c)
  const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y
  const area=dx*ey-dy*ex
  if(Math.abs(area)<.06||Math.max(a.z,b.z,c.z)<state.base+.52)continue
  const x1=Math.max(0,Math.floor((Math.min(a.x,b.x,c.x)-start.x)/edge))
  const y1=Math.max(0,Math.floor((Math.min(a.y,b.y,c.y)-start.y)/edge))
  const x2=Math.min(W-1,Math.ceil((Math.max(a.x,b.x,c.x)-start.x)/edge))
  const y2=Math.min(H-1,Math.ceil((Math.max(a.y,b.y,c.y)-start.y)/edge))
  for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
   const rx=start.x+(x+.5)*edge-a.x,ry=start.y+(y+.5)*edge-a.y
   const u=(rx*ey-ry*ex)/area,v=(ry*dx-rx*dy)/area
   if(u<-.005||v<-.005||u+v>1.005)continue
   top[x+y*W]=Math.max(top[x+y*W],a.z+u*(b.z-a.z)+v*(c.z-a.z))
  }
 }
 const {pos,colors,vents,spills}=G.fracture.ruins(part,state,ground,{W,H,edge,top,start,wet})
 if(!pos.length)return null
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere()
 const o=new T.Mesh(g,material);o.castShadow=o.receiveShadow=true;o.name='Fractured masonry'
 return {mesh:o,vents,spills,attrs:g.attributes,from:0,end:g.attributes.position.count,box:g.boundingBox}
}


// Reuse the same spatial index for incoming rounds, the crew's line
// of sight, and horizontal cover during a blast. One walker per scene.
G.buildingRays=function(){
 // Order the bounds in the same sequence as the source triangles.
 // At Holy Cross a single wall test used to read all 48,492 faces.
 // Each node holds min/max XYZ, a jump past the subtree, and the first
 // face of its leaf. No copy of the vertices, no reordering of ties.
 const packet=16*3,rayBox=new T.Box3(),corner=new V()
 function indexFaces(part){
  const {attrs,indices,from,end}=part,p=attrs.position.array
  const leaves=Math.ceil((end-from)/packet)
  const nodes=new Float32Array((2*leaves-1)*8)
  function build(at,lo,n){
   const next=at+8*(2*n-1)
   nodes[at+6]=next
   if(n===1){
    const first=from+lo*packet,last=Math.min(first+packet,end)
    rayBox.makeEmpty()
    for(let i=first;i<last;i++)rayBox.expandByPoint(corner.fromArray(p,3*(indices?indices[i]:i)))
    // Pad by a millimetre for grazing shots and shared triangle edges.
    rayBox.expandByScalar(.001)
    rayBox.min.toArray(nodes,at);rayBox.max.toArray(nodes,at+3)
    nodes[at+7]=lo
   }else{
    const half=n>>1,a=at+8,b=at+16*half
    build(a,lo,half);build(b,lo+half,n-half)
    for(let i=0;i<3;i++){
     nodes[at+i]=Math.min(nodes[a+i],nodes[b+i])
     nodes[at+i+3]=Math.max(nodes[a+i+3],nodes[b+i+3])
    }
    nodes[at+7]=-1
   }
  }
  build(0,0,leaves)
  return nodes
 }
 // The broad phase only skips empty space. Run exact, double-sided
 // triangle tests on every candidate, including gaps and broken walls.
 const faceA=new V(),faceB=new V(),faceC=new V()
 function traceFaces(part,ray,visit){
  const {attrs,indices,from,end}=part,p=attrs.position.array
  const fixed=(part.id&&!part.original)||(part.section&&part.still)
  const nodes=fixed&&end-from>=packet*8?(part.faceIndex??=indexFaces(part)):null
  let at=0
  do{
   let first=from,last=end
   if(nodes){
    rayBox.min.fromArray(nodes,at);rayBox.max.fromArray(nodes,at+3)
    if(!ray.intersectsBox(rayBox)){at=nodes[at+6];continue}
    const leaf=nodes[at+7]
    at+=8
    if(leaf<0)continue
    first+=leaf*packet;last=Math.min(first+packet,end)
   }
   for(let n=first;n<last;n+=3){
    const i=indices?indices[n]:n
    faceA.fromArray(p,3*i)
    faceB.fromArray(p,3*(indices?indices[n+1]:n+1))
    faceC.fromArray(p,3*(indices?indices[n+2]:n+2))
    if(visit(faceA,faceB,faceC,i))return true
   }
  }while(nodes&&at<nodes.length)
  return false
 }
 return traceFaces
}

G.destruction=function(env){
 const {scene,renderer,sea,ground,bankDistance,waterZ}=env
 function attachments(id,loss,zones){
  for(const setLoss of env.gameAttachments.get(id)||[])setLoss(loss,zones)
 }
 const debrisMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x060504})
 function discard(a){
  if(!a)return
  a.mesh.removeFromParent()
  a.mesh.geometry.dispose()
 }
 function removeWreck(part){
  discard(part.wreck);discard(part.pile)
  part.wreck=part.pile=null
 }
 function hideSlice(part,state){
  part.faceIndex=null
  const p=part.attrs.position
  for(let i=part.first;i<part.last;i++)p.setXYZ(i,state.p[0],state.p[1],state.base-3)
  p.addUpdateRange(part.first*3,(part.last-part.first)*3);p.needsUpdate=true
 }
 function applyLoss(part,state,t){
  if(state.zones||state.revision&&state.loss<1){
   if(!G.sections.touches(state,part.box))return
   if(part.wreck?.revision!==state.revision){
    snapshot(part)
    removeWreck(part)
    const rubble=state.zones?.some(z=>z[3]===1)?brokenBuilding(part,state,ground,debrisMat,wet):null
    part.wreck=G.sections.build(part,state,rubble)
    part.chunk.mesh.add(part.wreck.mesh)
    // Keep the batched geometry and its structure ranges intact. Only
    // collapse this slice into degenerate triangles until a map reset.
    hideSlice(part,state)
   }
   part.wreck.pose(t)
   part.wreck.still=t===1
   return
  }
  if(state.loss<1){deform(part,state,0);return}
  if(part.wreck&&!part.wreck.section)return
  snapshot(part)
  // Let each wing sink against an uneven growing debris bed. The fresh
  // roof never flashes back on the frame that replaces the damaged mesh.
  if(t<1){
   if(part.wreck){part.wreck.still=false;part.wreck.pages=null;part.wreck.crush(t)}
   else{
    const p=part.attrs.position
    G.fracture.drop(p.array.subarray(part.first*3,part.last*3),part.original.position,state.base,part.id,t)
    p.addUpdateRange(part.first*3,(part.last-part.first)*3);p.needsUpdate=true
   }
  }
  if(t>.31&&!part.pile&&!part.chunk.mesh.userData.openings){
   part.pile=brokenBuilding(part,state,ground,debrisMat,wet)
   if(part.pile){
    part.chunk.mesh.add(part.pile.mesh)
    part.chunk.box.union(part.pile.box)
    if(part.pile.spills?.length&&!state.spills){
     state.spills=part.pile.spills
     if(records.rows.get(state.key)===state)records.put(state)
    }
    if(t===1&&state.spills)banks.set(state.key,state.spills)
   }
  }
  if(part.pile){
   const b=part.pile.mesh,extent=smoothstep(t,.31,.89)
   b.scale.z=extent;b.position.z=state.base*(1-extent)
  }
  if(t===1){
   discard(part.wreck)
   part.wreck=part.pile;part.pile=null
   hideSlice(part,state)
  }
 }
 // Occupied walls use the shelter casualty model instead of taking
 // ordinary damage a second time. Open World keeps existing scars.
 const protection=new Set(),occupied=new Map()
 const structuralState=id=>protection.has(id)?occupied.get(id)?.state:records.rows.get('b'+id)
 const craters=G.craters(triangles,wet,ground,next)
 const {dig,level:floor}=craters
 // Campaign shelters have their own dated state. On departure restore
 // the exact state that was visible in Open World before the mission.
 let historical=false,protectionEpoch=0
 function protect(ids,story=false){
  protectionEpoch++
  const wasHistorical=historical
  historical=story
  const before=new Set(protection),borrowed=new Set(occupied.keys())
  protection.clear();occupied.clear()
  for(const id of ids){
   protection.add(id)
   if(!historical){
    const state=records.rows.get('b'+id),marks=byBuilding.get(id)
    if(state||marks)occupied.set(id,{state,marks:new Map(marks)})
   }
  }
  for(const id of new Set([...before,...ids])){
   const safe=protection.has(id)
   if(!historical&&!wasHistorical)continue
   if(before.has(id)===safe&&!borrowed.has(id)&&wasHistorical===historical)continue
   moving.delete(id)
   const s=records.rows.get('b'+id)
   if(!s&&!byBuilding.has(id)&&!borrowed.has(id))continue
   const clean=safe&&historical
   attachments(id,clean?0:s?.loss||0,clean?null:s?.zones)
   for(const part of live.get(id)||[]){
    removeWreck(part);restore(part);part.patch?.clear()
    if(!clean){if(s)applyLoss(part,s,s.revision||s.zones||s.loss>=1?1:0);redraw(part)}
   }
   renderer.shadowMap.needsUpdate=true
  }
 }


 const records=journal(),chunks=new Set(),known=new WeakSet(),live=new Map(),moving=new Map()
 const tanks=G.tanks(records,renderer,{snapshot,changed,addMark,streetWalls,scorch})
 const byBuilding=new Map(),terrainMarks=new Map(),banks=new Map()
 let routed=0,lastPaths=null
 const cells=new Map(),here=new V()
 // Index by contact, not by a tile's current level of detail. A mark may
 // straddle multiple terrain draw calls or outlive an unloaded district.
 let margin=0
 function indexMark(m){
  if(m.id){
   if(!byBuilding.has(m.id))byBuilding.set(m.id,new Map())
   byBuilding.get(m.id).set(m.key,m)
  }else{
   terrainMarks.set(m.key,m)
   if(m.heavy&&m.depth>2)banks.set(m.key,[[m.p[0],m.p[1],m.r*.47,0]])
   margin=Math.max(margin,m.r*1.7)
   const k=Math.floor(m.p[0]/96)*65536+Math.floor(m.p[1]/96)
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push(m)
  }
 }
 function* nearby(box){
  if(!cells.size)return
  const x0=Math.floor((box.min.x-margin)/96),x1=Math.floor((box.max.x+margin)/96)
  const y0=Math.floor((box.min.y-margin)/96),y1=Math.floor((box.max.y+margin)/96)
  if((x1-x0+1)*(y1-y0+1)>terrainMarks.size){
   for(const m of terrainMarks.values())if(box.distanceToPoint(here.fromArray(m.p))<=m.r*1.7)yield m
   return
  }
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){
   const list=cells.get(x*65536+y)
   if(list)for(const m of list)if(box.distanceToPoint(here.fromArray(m.p))<=m.r*1.7)yield m
  }
 }
 const mat=new T.MeshBasicMaterial({map:craterTexture(),depthWrite:false,transparent:true,side:T.DoubleSide,
  // Multiply by the current surface colour, keeping ash dark under street lights.
  premultipliedAlpha:true,blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.OneMinusSrcAlphaFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,alphaTest:.02,forceSinglePass:true})
 if(env.snowContact)mat.onBeforeCompile=env.snowContact
 // Cache small shoreline crops on demand. A full RGBA readback of the
 // 4500 x 2600 mask was a large allocation on the first flight.
 let loaded=false
 const waterPages=new Map(),sample=document.createElement('canvas'),side=256
 sample.width=sample.height=side
 const ctx=sample.getContext('2d',{willReadFrequently:true})
 function wet(x,y){
  if(x< -3150&&typeof pursiApron==='function'&&pursiApron(x,y))return false
  if(x< -500&&env.channel(x,y))return true
  if(x>=-500&&x<1300&&y>=-560&&y<560)return bankDistance(x,y)<0
  const i=Math.floor((x+4900)/2),j=Math.floor((2800-y)/2)
  if(i<0||j<0||i>=4500||j>=2600)return false
  const u=i-i%side,v=j-j%side,key=u+v*65536
  let page=waterPages.get(key)
  if(!page){
   ctx.clearRect(0,0,side,side)
   ctx.drawImage(sea.image,u,v,side,side,0,0,side,side)
   page=ctx.getImageData(0,0,side,side).data
   if(waterPages.size>=12)waterPages.delete(waterPages.keys().next().value)
   waterPages.set(key,page)
  }
  return page[4*((j-v)*side+(i-u))]>122
 }
 // Sample a few metres of the snow-free district colour only on a
 // heavy ground impact. A football pitch should throw soil, not slabs.
 const probe=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
 // Index nearby paved road segments once. Avoid a canvas readback
 // for every rotary round, and keep unpaved trails sounding like soil.
 let paved
 function roadAt(x,y){
  const cell=(x,y)=>(x>>5)*65536+(y>>5)
  if(!paved){
   paved=new Map()
   for(const [tag,line] of env.chart?.().roads||[]){
    if(!tag.highway||/gravel|dirt|ground|unpaved|sand|grass/.test(tag.surface)||/^(path|track|steps)$/.test(tag.highway))continue
    const r=/primary|secondary|trunk/.test(tag.highway)?5.2:/foot|cycle/.test(tag.highway)?1.6:3.3
    for(let i=1;i<line.length;i++){
     const [a,b]=line[i-1],[u,v]=line[i],dx=u-a,dy=v-b
     const seg={a,b,dx,dy,r2:r*r,len:dx*dx+dy*dy||1}
     for(let j=Math.floor((Math.min(a,u)-r)/32);j<=Math.floor((Math.max(a,u)+r)/32);j++)
      for(let k=Math.floor((Math.min(b,v)-r)/32);k<=Math.floor((Math.max(b,v)+r)/32);k++){
       const key=j*65536+k
       if(!paved.has(key))paved.set(key,[])
       paved.get(key).push(seg)
      }
    }
   }
  }
  for(const {a,b,dx,dy,r2,len} of paved.get(cell(Math.floor(x),Math.floor(y)))||[]){
   const t=clamp(((x-a)*dx+(y-b)*dy)/len,0,1)
   if((x-a-t*dx)**2+(y-b-t*dy)**2<=r2)return true
  }
  return false
 }
 function isTurf(x,y){
  const land=env.chart?.().land
  if(!land||!probe)return false
  const i=(x+4900)*land.width/9000,j=(2800-y)*land.height/5200
  probe.drawImage(land,i-1.5,j-1.5,3,3,0,0,1,1)
  const [r,g,b]=probe.getImageData(0,0,1,1).data
  return g>r+2||g>b+17||r>b+25
 }
 function prepare(group,shape){
  renderer.initTexture(mat.map)
  group.add(new T.Mesh(shape,mat),new T.Mesh(shape,debrisMat))
 }
 function addMark(part,m,state){
  if(m.depth&&part.cut?.hits.has(m.key))return // soot lives in the cut, even under overlapping rounds
  const pos=[],uv=[],snow=[[],[],[]]
  const offset=state&&state.loss>=1&&!m.post?state.base+1-m.p[2]:0
  stamp(part.wreck||part,m,pos,uv,snow,offset)
  if(part.basin)stamp(part.basin,m,pos,uv,snow,offset)
  if(!pos.length)return
  part.patch??=makePatch(part.chunk.mesh,mat)
  part.patch.append(pos,uv,snow)
 }
 function redraw(part,initial=false){
  part.patch?.clear()
  if(protection.has(part.id)&&!occupied.has(part.id))return
  if(initial&&part.layer==='terrain'){
   for(const m of nearby(part.box))if(m.depth)dig(part,m)
  }
  if(part.cut)craters.rebuild(part)
  const state=part.id?structuralState(part.id):null
  const marks=part.id?(occupied.get(part.id)?.marks||byBuilding.get(part.id))?.values():nearby(part.box)
  if(!marks)return
  for(const m of marks){
   if(m.layer!==part.layer)continue
   addMark(part,m,state)
  }
 }
 const ensure=chunk=>{
  if(chunk.parts)return chunk.parts
  const {mesh}=chunk,g=chunk.g,attrs=g.attributes,indices=g.index?.array
  const d=mesh.userData,list=d.vesselRanges||d.structures
  const ranges=d.reservoirs||list||[[d.id||d.landmark?String(d.id||d.landmark):'',d.boatEnds?.[0]??attrs.position.count,indices?.length]]
  let first=0,from=list?0:g.drawRange.start
  const parts=chunk.parts=[]
  for(const [id,last,lastIndex,vessel] of ranges){
   const end=indices?(lastIndex??indices.length):last
   const box=list||d.reservoirs?bounds(attrs.position,first,last):chunk.box
   const part={id,first,last,from,end:Math.min(end,g.drawRange.start+g.drawRange.count),attrs,indices,box,chunk,
    layer:id?'building':mesh.name==='Ground'?'terrain':'fixture'}
   if(vessel){
    // Dock cylinders share the seated landmark. Read its final height
    // after terrain placement. Other vessels already carry world Z.
    tanks.bind(part,d.vesselRanges?{...vessel,z:box.max.z-vessel.h}:vessel,loaded)
   }
   if(id){
    if(!live.has(id))live.set(id,new Set())
    live.get(id).add(part)
    const saved=structuralState(id)
    if(saved)applyLoss(part,saved,moving.get(id)?.t??(saved.revision||saved.zones||saved.loss>=1?1:0))
   }
   if(loaded&&!part.tank)redraw(part,true)
   parts.push(part)
   from=end;first=last
  }
  return parts
 }
 function apply(chunk){
  const {mesh,box}=chunk,d=mesh.userData
  if(d.severed)return
  if(d.reservoirs){
   // Static vessels can be built before IndexedDB has opened.
   if(!chunk.parts)ensure(chunk)
   else for(const p of chunk.parts)if(p.tank)tanks.read(p.tank)
   return
  }
  if(!chunk.parts&&(d.vesselRanges||d.structures?.some(row=>row[3]))){ensure(chunk);return}
  if(chunk.parts){
   for(const p of chunk.parts){
    if(p.tank){tanks.read(p.tank);continue}
    const state=p.id&&structuralState(p.id)
    if(state)applyLoss(p,state,moving.get(p.id)?.t??(state.revision||state.zones||state.loss>=1?1:0))
    redraw(p,true)
   }
  }else if(d.structures?d.structures.some(([id])=>byBuilding.has(id)||records.rows.has('b'+id)):
    (d.id||d.landmark)?(byBuilding.has(String(d.id||d.landmark))||records.rows.has('b'+(d.id||d.landmark))):
    !nearby(box).next().done)ensure(chunk)
 }
 // Coverage uses the same live geometry as impacts. Bin whole city
 // chunks, then reject individual buildings by their bounds. Walk a
 // short ray up from the actor, stopping above the highest roof.
 const blocks=new Map(),cellSize=96
 const sector=(i,j)=>i*16384+j
 let top=0,surveyPass=0
 function indexStructure(chunk,add){
  const b=chunk.box
  if(!Number.isFinite(b.min.x+b.min.y+b.max.x+b.max.y+b.max.z))return
  if(add)top=Math.max(top,b.max.z)
  const right=Math.floor(b.max.x/cellSize),north=Math.floor(b.max.y/cellSize)
  for(let i=Math.floor(b.min.x/cellSize);i<=right;i++)for(let j=Math.floor(b.min.y/cellSize);j<=north;j++){
   const k=sector(i,j)
   let list=blocks.get(k)
   if(add){
    if(!list)blocks.set(k,list=new Set())
    list.add(chunk)
   }else if(list&&list.delete(chunk)&&!list.size)blocks.delete(k)
  }
 }
 const traceFaces=G.buildingRays()
 const viewRay=new T.Ray(),hitPoint=new V()
 function blocksSight(part,limit){
  return traceFaces(part,viewRay,(a,b,c)=>
   viewRay.intersectTriangle(a,b,c,false,hitPoint)&&hitPoint.distanceToSquared(viewRay.origin)<limit)
 }
 function screened(p,height,eye){
  const o=viewRay.origin.copy(p),d=viewRay.direction
  o.z+=height
  if(o.z>=top||eye.z<=o.z||!blocks.size)return false
  d.subVectors(eye,o)
  const limit=d.lengthSq(),t=Math.min(1,(top-o.z)/d.z)
  const u=Math.floor(o.x/cellSize),v=Math.floor(o.y/cellSize)
  const r=Math.floor((o.x+d.x*t)/cellSize),s=Math.floor((o.y+d.y*t)/cellSize)
  d.normalize()
  ++surveyPass
  for(let i=Math.min(u,r);i<=Math.max(u,r);i++)for(let j=Math.min(v,s);j<=Math.max(v,s);j++){
   const group=blocks.get(sector(i,j))
   if(!group)continue
   for(const chunk of group){
    if(chunk.survey===surveyPass)continue
    chunk.survey=surveyPass
    const m=chunk.mesh
    if(!m.visible||!m.parent?.visible||m.userData.severed||m.material?.visible===false||m.material?.transparent||!viewRay.intersectsBox(chunk.box))continue
    for(const part of ensure(chunk)){
     const surface=part.wreck||part
     if(!part.id||!viewRay.intersectsBox(surface.box)||structuralState(part.id)?.loss>=1)continue
     if(blocksSight(surface,limit))return true
    }
   }
  }
  return false
 }
 function track(mesh){
  if(!mesh?.isMesh||mesh.isInstancedMesh||known.has(mesh))return
  const d=mesh.userData,g=mesh.fullGround||mesh.geometry
  // The hand-built theatre replaces the district footprint. Its canopy
  // and stage share one detail mesh and one shelter damage record.
  if(mesh.name==='Rauman kesäteatteri'&&!d.structures)
   d.structures=[['116076790',g.attributes.position.count,g.index?.count]]
  if(!g.attributes?.position||!(d.reservoirs||d.structures||d.id||d.landmark||d.bridge||d.span||d.brokenDeck||d.boatEnds||
      /^(Ground|Pontoons|Raumanjoki |Kanali |Syväraumanlahti|Harbour tanks|Industrial tanks)/.test(mesh.name)))return
  known.add(mesh)
  if(!g.boundingBox)g.computeBoundingBox()
  const chunk={mesh,g,material:mesh.material,box:g.boundingBox.clone().expandByScalar(1)}
  if(mesh.name==='Ground'){chunk.box.min.z-=8;chunk.box.max.z+=2.6}
  const structure=!!(d.structures||d.id||d.landmark)
  if(structure)indexStructure(chunk,true)
  chunks.add(chunk)
  if(loaded)apply(chunk)
  g.addEventListener('dispose',()=>{
   if(structure)indexStructure(chunk,false)
   chunks.delete(chunk)
   for(const part of chunk.parts||[]){
    if(part.tank)tanks.drop(part.tank)
    craters.release(part);removeWreck(part);part.patch?.dispose()
    const set=live.get(part.id)
    set?.delete(part)
    if(!set?.size)live.delete(part.id)
   }
  })
 }
 scene.children.forEach(track)
 const ready=records.ready.then(()=>{
  for(const m of records.rows.values()){
   if(m.key.startsWith('m'))indexMark(m)
   else if(m.key.startsWith('b')){
    attachments(m.key.slice(1),m.loss,m.zones)
    if(m.spills)banks.set(m.key,m.spills)
   }
  }
  loaded=true
  for(const c of chunks)apply(c)
  if(records.rows.size)renderer.shadowMap.needsUpdate=true
 })
 // Use a near-to-far box test, then test only triangles of intersected houses.
 const point=new V(),where=new V(),nextBox=new V()
 // Rooftop contacts use the same live triangle soup as incoming shells.
 // A vertical, buildings-only query skips the terrain and shoreline.
 const down=new T.Ray(new V(),new V(0,0,-1))
 function roofAt(x,y){
  down.origin.set(x,y,200)
  return cast(down,true,true)
 }
 // Fire follows only structures that actually caught. The projectile, jumpers
 // and embers all query the same live mesh, including section damage.
 function fireSurface(burns){
  const roofs=new Set(burns.map(b=>b.roof).filter(Boolean))
  if(!roofs.size)return null
  return {floor,moving:id=>moving.has(id),sample(x,y){
   const h=roofAt(x,y)
   return h&&roofs.has(h.id)?h:null
  }}
 }
 // Sweep a narrow vertical section through nearby triangles once per
 // proposed jump. A thin parapet between two sample rays must still count.
 // The highest intersection in each bin belongs to the actual live mesh.
 function roofline(from,to,heights){
  heights.fill(-Infinity)
  const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy)
  if(d<.01)return
  const ux=dx/d,uy=dy/d,width=.18,scale=(heights.length-1)/d
  const xmin=Math.min(from.x,to.x)-width,xmax=Math.max(from.x,to.x)+width
  const ymin=Math.min(from.y,to.y)-width,ymax=Math.max(from.y,to.y)+width
  const near=b=>b.min.x<=xmax&&b.max.x>=xmin&&b.min.y<=ymax&&b.max.y>=ymin
  const side=p=>(p.x-from.x)*uy-(p.y-from.y)*ux
  function save(x,y,z){
   const h=(x-from.x)*ux+(y-from.y)*uy
   if(h<0||h>d)return
   const j=Math.round(h*scale)
   if(z>heights[j])heights[j]=z
  }
  function edge(a,b,u,v){
   if(Math.abs(u)<=width)save(a.x,a.y,a.z)
   if(u===v)return
   for(let j=-1;j<=1;j++){
    const t=(j*width-u)/(v-u)
    if(t>0&&t<1)save(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t)
   }
  }
  function section(a,b,c){
   const u=side(a),v=side(b),w=side(c)
   if(Math.min(u,v,w)>width||Math.max(u,v,w)<-width)return
   edge(a,b,u,v);edge(b,c,v,w);edge(c,a,w,u)
  }
  for(const c of chunks){
   const data=c.mesh.userData
   if(data.severed||!c.mesh.parent||!near(c.box)||!data.structures&&!data.id&&!data.landmark)continue
   for(const k of ensure(c)){
    const part=k.wreck||k
    if(k.id&&near(part.box))triangles(part,section,near)
   }
  }
 }
 // A hidden entrance needs opaque, currently drawn geometry between
 // the operator and the whole body. Ignore terrain, signs and bridge rails.
 // A single neighbourhood query per impact. Intersect the actual
 // walls, including broken sections, for cars thrown in Free fire or
 // outside the destination's navigation grid.
 const wallRay=new T.Ray(),wallHit=new V()
 // Discover ground-floor openings on demand from the live window panels.
 // No second facade list or per-frame ray cast. Damaged parts and occupied
 // shelters cannot be picked as hiding places.
 function openings(o,r=13){
  const found=[],seen=new Set(),a=Math.floor((o.x-r)/cellSize),b=Math.floor((o.y-r)/cellSize)
  const east=Math.floor((o.x+r)/cellSize),north=Math.floor((o.y+r)/cellSize)
  for(let i=a;i<=east;i++)for(let j=b;j<=north;j++){
   const group=blocks.get(sector(i,j))
   if(!group)continue
   for(const c of group){
    const {mesh}=c,d=mesh.userData
    if(seen.has(c)||!mesh.parent?.visible||!mesh.visible||c.box.distanceToPoint(o)>r)continue
    seen.add(c)
    if(!d.openings&&!d.id&&mesh.name!=='Old Rauma block')continue
    for(const part of ensure(c)){
     const {id,indices,attrs,box}=part
     if(!id||protection.has(id)||box.distanceToPoint(o)>r||structuralState(id)?.loss>0)continue
     const {position:p,kind}=attrs
     if(!kind)continue
     for(let k=part.from;k+5<part.end;){
      const x=indices?indices[k]:k,t=kind.getX(x)
      if(!(d.openings?t>=20&&t<=26:t===1)){k+=3;continue}
      const y=indices?indices[k+1]:k+1,z=indices?indices[k+2]:k+2
      const u=p.getX(x),v=p.getY(x),h=p.getZ(x),dx=p.getX(y)-u,dy=p.getY(y)-v
      const w=Math.hypot(dx,dy),height=p.getZ(z)-h
      if(w<.72||w>4.6||height<.85||height>3.9||Math.abs(h-p.getZ(y))>.09){k+=3;continue}
      k+=6
      const mx=u+dx*.5,my=v+dy*.5
      if((mx-o.x)**2+(my-o.y)**2>r*r)continue
      const sill=h-ground(mx,my)
      if(sill<-.4||sill>1.55)continue
      found.push({id,x:mx,y:my,z:h,nx:dy/w,ny:-dx/w,door:t===25||t===26||t===1&&sill<.38&&height>1.75})
     }
    }
   }
  }
  return found
 }
 function streetWalls(p){
  const walls=[]
  for(const c of chunks){
   const d=c.mesh.userData
   if(!c.mesh.parent||!c.mesh.visible||!d.structures&&!d.id&&!d.landmark||c.box.distanceToPoint(p)>84)continue
   for(const a of ensure(c))if(a.id&&a.box.distanceToPoint(p)<=84&&!(structuralState(a.id)?.loss>=1))walls.push(a)
  }
  return (origin,angle,reach,pad=2.2)=>{
   wallRay.origin.copy(origin)
   wallRay.direction.set(Math.cos(angle),Math.sin(angle),0)
   let limit=reach+pad
   const near=b=>b.distanceToPoint(origin)<limit&&wallRay.intersectsBox(b)
   for(const a of walls)if(near(a.box)){
    traceFaces(a.wreck||a,wallRay,(u,v,w)=>{
     if(wallRay.intersectTriangle(u,v,w,false,wallHit))limit=Math.min(limit,wallHit.distanceTo(origin))
    })
   }
   return Math.min(reach,Math.max(0,limit-pad))
  }
 }
 function cover(ray,limit){
  const hit=cast(ray,false,'cover')
  return hit?.id&&hit.p.distanceToSquared(ray.origin)<limit*limit?hit.id:''
 }
 function cast(ray,offscreen=false,buildingsOnly=false){
  let nearest=Infinity,part=null,p=new V(),n=new V(0,0,1),kind=0
  const candidates=[]
  for(const c of chunks){
   if(c.mesh.userData.severed||!c.mesh.parent||(!offscreen&&!c.mesh.visible))continue
   if(buildingsOnly){
    const {x,y}=ray.origin,b=c.box
    if(buildingsOnly!=='cover'&&(x<b.min.x||x>b.max.x||y<b.min.y||y>b.max.y))continue
    if(buildingsOnly==='cover'&&(!c.mesh.parent.visible||c.mesh.material?.transparent||c.mesh.material?.visible===false))continue
    const d=c.mesh.userData
    if(!d.structures&&!d.id&&!d.landmark)continue
   }
   if(ray.intersectBox(c.box,nextBox))candidates.push([nextBox.distanceToSquared(ray.origin),c])
  }
  candidates.sort((a,b)=>a[0]-b[0])
  for(const [dist,c] of candidates){
   if(dist>nearest)break
   for(const k of ensure(c)){
    if(buildingsOnly&&!k.id||buildingsOnly==='cover'&&structuralState(k.id)?.loss>=1)continue
    if(!ray.intersectBox(k.wreck?.box||k.box,point)||point.distanceToSquared(ray.origin)>nearest)continue
    const trace=surface=>{
     const test=(a,b,c,i)=>{
      if(!ray.intersectTriangle(a,b,c,false,where))return
      const d=ray.origin.distanceToSquared(where)
      if(d<nearest){
       nearest=d;part=k;p.copy(where);T.Triangle.getNormal(a,b,c,n);kind=k.wreck?0:surface.attrs.kind?.getX(i)||0
       if(n.dot(ray.direction)>0)n.negate()
      }
     }
     if(surface.id||surface.section)traceFaces(surface,ray,test)
     else triangles(surface,test,b=>ray.intersectsBox(b))
    }
    trace(k.wreck||k)
    if(k.basin&&ray.intersectsBox(k.basin.box))trace(k.basin)
   }
  }
  if(!part){
   if(buildingsOnly||ray.direction.z>=-.05)return null
   let z=0
   for(let j=0;j<4;j++){ray.at((z-ray.origin.z)/ray.direction.z,p);z=floor(p.x,p.y)}
   p.z=z
  }
  const water=kind===7||((!part||part.layer==='terrain')&&wet(p.x,p.y))
  if(water&&(env.channel(p.x,p.y)||p.x>=-500&&p.x<1300&&Math.abs(p.y)<560))p.z=waterZ(p.x)
  return {p,n,tank:part?.tank?.key,id:part?.id||'',bridge:part?.chunk?.mesh.userData.bridge,layer:part?.layer||'terrain',water}
 }

 function sectionDamage(name,parts,old,p,base,weapon,amount,mark){
  const next=G.sections.hit(old,{key:'b'+name,p:rounded(p),base,n:mark?.n,r:[1.55,6.6,15][weapon]},weapon,amount)
  if(!next)return null
  const fall=next.revision!==(old?.revision||0)
  if(fall)moving.set(name,{state:next,t:0,span:next.localLoss>=1?1.04:weapon===1?.49:.23})
  const migrate=old&&!old.zones
  if(fall||migrate)attachments(name,next.loss,next.zones)
  for(const a of parts){
   if(migrate)restore(a)
   if(fall){a.patch?.clear();applyLoss(a,next,0)}
   else if(!moving.has(name)){
    // The undamaged roof is unchanged. Stamp only the new contact and
    // avoid rebuilding every old decal per round of a 25 mm burst.
    if(migrate)redraw(a)
    else if(mark&&mark.layer===a.layer)addMark(a,mark,next)
   }
  }
  if(fall||migrate)renderer.shadowMap.needsUpdate=true
  return next
 }
 function breakWall(name,parts,old,state,weapon,mark){
  const down=state.loss>=1
  let change=false
  if(!down&&state.faults.length){
   const [x,y]=state.p
   let near=0,d=Infinity
   for(let j=0;j<state.faults.length;j++){
    const a=state.faults[j],dist=(a[0]-x)**2+(a[1]-y)**2
    if(dist<d){d=dist;near=j}
   }
   change=G.sections.advance(old,state,near)
  }
  attachments(name,state.loss)
  if(down||change){
   moving.set(name,{state,t:0,span:down?1.52:weapon===2?.96:weapon===1?.49:.23})
   for(const a of parts){a.patch?.clear();if(!down)applyLoss(a,state,0)}
   renderer.shadowMap.needsUpdate=true
  }else if(!moving.has(name))for(const a of parts){
   if(!state.revision)deform(a,state,0)
   if(weapon>0)redraw(a)
   else if(mark)addMark(a,mark)
  }
 }
 function scorch(p,r){
  const reach=r*.54,ray=new T.Ray(p.clone(),new V()),seen=new Set()
  ray.origin.z+=1.85
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4
   ray.direction.set(Math.cos(a),Math.sin(a),.12).normalize()
   const hit=cast(ray,false,'cover')
   if(!hit?.id||seen.has(hit.id)||protection.has(hit.id)||hit.p.distanceTo(p)>reach)continue
   const id=hit.id,key='m:heat:'+id+':'+Math.round(p.x)+':'+Math.round(p.y)
   seen.add(id)
   if(records.rows.has(key))continue
   const m={key,id,layer:'building',p:rounded(hit.p),n:rounded(hit.n),r:r*.16,spin:p.x*.42}
   records.put(m);indexMark(m)
   for(const part of live.get(id)||[])addMark(part,m)
  }
 }
 function damage(hit,weapon,power=1,round='plain',radius){
  if(hit.water||!loaded||protection.has(hit.id))return null
  const {p,id,n,layer}=hit
  const thermal=round==='ember'
  const r=[1.55,6.6,15][weapon]*power
  const q=[1.2,2.1,3.8][weapon]*power
  const seed=Math.floor(Math.random()*4294967295)
  const key='m'+[id,layer,weapon,...(round==='plain'?[]:[round]),...p.toArray().map(x=>Math.round(x/q))].join(':')
  const last=records.rows.get(key)
  const mark={key,post:!!(id&&records.rows.get('b'+id)?.loss>=1),p:rounded(p),n:rounded(n),r,spin:seed*.000001,id,layer}
  const touched=new Set(),burns=[]
  if(!id&&layer==='terrain'&&weapon>0){
   mark.heavy=weapon===2
   mark.depth=(thermal?(mark.heavy?1.52:.49):mark.heavy?4.65:1.55)*power;mark.n=[0,0,1]
   mark.earth=isTurf(p.x,p.y)
  }
  const fragments=[]
  let collapseSize=0,partialSize=0
  function eject(name,b,fabric,fall,zone){
   const volume=collapseVolume(b,zone)
   if(fall)collapseSize=Math.max(collapseSize,volume)
   else partialSize=Math.max(partialSize,volume)
   if(name!==id&&!fall)return
   const origin=b.clampPoint(p,new V())
   if(name!==id)origin.z=b.max.z
   fragments.push({origin,fabric,fall,direct:name===id})
  }
  let destroyed=false,section=0,localLoss=0
  if(!last){
   records.put(mark);indexMark(mark)
   if(!id)for(const chunk of chunks){
    if(chunk.mesh.userData.severed||chunk.box.distanceToPoint(p)>r*1.7||chunk.mesh.userData.structures)continue
    const existing=chunk.parts
    for(const a of ensure(chunk))if(existing&&a.layer===layer){
     if(mark.depth&&dig(a,mark))redraw(a)
     else addMark(a,mark)
    }
   }
  }
  if(id)touched.add(id)
  const reach=thermal?(radius||28)/.82:r
  if(weapon===2||weapon===1){
   for(const c of chunks){
    if(c.box.distanceToPoint(p)>reach||!c.mesh.userData.structures&&!c.mesh.userData.id&&!c.mesh.userData.landmark)continue
    for(const a of ensure(c))if(a.id&&a.box.distanceToPoint(p)<reach*.82)touched.add(a.id)
   }
  }
  for(const name of touched){
   if(protection.has(name))continue
   const parts=live.get(name)
   if(!parts?.size)continue
   const old=records.rows.get('b'+name)
   if(old?.loss>=1){
    if(!last&&name===id&&!moving.has(name))for(const a of parts)addMark(a,mark)
    continue
   }
   const b=new T.Box3()
   for(const a of parts)b.union(a.box)
   const size=b.getSize(new V()),center=b.getCenter(new V())
   const strength=clamp(.65+.018*Math.max(size.x,size.y)+.018*size.z,.9,3.2)
   const f=name===id?1:.45*(1-smoothstep(b.distanceToPoint(p),0,reach*.85))
   if(thermal&&burns.length<(weapon===2?10:4)){
    const c=b.clampPoint(p,new V())
    c.z=clamp(c.z+2.6,b.min.z+1,b.max.z+.4)
    burns.push({id:'hot'+name,roof:name,p:rounded(c),r:(weapon===2?1:.52)*(3.26+2.2*f),life:weapon===2?14+10*f:6+5*f})
   }
   const effect=[.019,.265,1.1][weapon]*power*f/strength
   if(effect<.002)continue
   if(old?.zones||G.sections.broad(b)){
    const base=old?.base??clamp(ground(center.x,center.y),b.min.z-1,b.min.z+3)
    const q=sectionDamage(name,parts,old,p,base,weapon,[.023,.34,1][weapon]*power*f,!last&&name===id?mark:null)
    if(q){
     records.put(q)
     eject(name,b,q.fabric||G.fracture.material(name,b),q.localLoss===1,q.zones[q.contact])
     if(q.localLoss>=1||effect>.055)burns.push({id:name+'-'+q.contact,p:rounded(p),r:q.localLoss>=1?4.6:1.75,life:q.localLoss>=1?17:5,base,fall:q.localLoss>=1})
    }else if(!last&&!moving.has(name)&&name===id)for(const a of parts)addMark(a,mark)
    if(name===id){localLoss=q?.localLoss??1;section=q?.localLoss===1?2:1}
    continue
   }
   const loss=Math.min(1,(old?.loss||0)+effect)
   const faults=(old?.faults||[]).map(row=>row.slice())
   if(weapon>0&&effect>.033||!weapon&&name===id){
    G.sections.weaken(faults,rounded(p),name===id&&n?rounded(n):null,
     Math.max(5.5,r*1.14),effect*1.18,20)
   }
   const state={key:'b'+name,loss,fabric:old?.fabric||G.fracture.material(name,b),base:old?.base??clamp(ground(center.x,center.y),b.min.z-1,b.min.z+3),p:rounded(p),r:Math.max(r,old?.r||0),faults}
   if(loss>=1||effect>.055&&loss>.135){
    const c=b.clampPoint(p,new V())
    c.z=Math.max(state.base+1.25,Math.min(b.max.z,c.z+1))
    const wood=state.fabric==='wood'
    if(loss>=1){c.lerp(center,.64);c.z=state.base+Math.max(1.4,size.z*.43)}
    burns.push({id:name,p:rounded(c),r:loss>=1?(wood?3.5:4.6):1.47+loss*1.7,
     life:loss>=1?(wood?35:13):4+loss*4.5,base:state.base,fall:loss>=1})
   }
   eject(name,b,state.fabric,loss>=1)
   breakWall(name,parts,old,state,weapon,name===id&&!last?mark:null)
   records.put(state)
   if(loss>=1)destroyed=true
  }
  if(touched.size&&weapon>0)renderer.shadowMap.needsUpdate=true
  const direct=id&&records.rows.get('b'+id)
  return {destroyed,fragments,collapseSize,partialSize,section,loss:section?localLoss:direct?.loss||0,base:direct?.base,burns,
   surface:thermal?fireSurface(burns):null}
 }
 function strike(sh,hit,weapon,p,direct,harm){
  const {id,loss}=sh,r=[1.55,6.6,15][weapon]
  const entry=occupied.get(id)||{marks:new Map()}
  const faults=(entry.state?.faults||[]).map(a=>a.slice())
  G.sections.weaken(faults,rounded(p),direct&&hit.n?rounded(hit.n):null,Math.max(5.5,r*1.14),harm*1.22,20)
  const prior=entry.state,parts=live.get(id)||[],box=new T.Box3()
  for(const a of parts)box.union(a.box)
  if(!Number.isFinite(box.min.x))for(const [x,y] of sh.shape||[])box.expandByPoint(new V(x,y,sh.z))
  const wide=prior?.zones||!box.isEmpty()&&G.sections.broad(box)
  const state={key:'b'+id,loss,fabric:prior?.fabric||G.fracture.material(id,box),p:rounded(p),base:sh.z,r,faults}
  occupied.set(id,entry)
  let contact=null
  if(direct&&hit.n){
   const key='m'+[id,'building',weapon,...p.toArray().map(x=>Math.round(x/[1.2,2.1,3.8][weapon]))].join(':')
   if(!entry.marks.has(key)){
    const mark={key,p:rounded(p),n:rounded(hit.n),r,spin:Math.random()*6.28,id,layer:'building'}
    entry.marks.set(key,mark);contact=mark
    if(!historical){records.put(mark);indexMark(mark)}
   }
  }
  if(wide){
   // Shelter casualties and mission failure still follow the shelter
   // rules. The rest of a shopping centre stays standing.
   const active=sectionDamage(id,parts,prior,p,sh.z,weapon,harm,contact)
   entry.state=active||prior
   if(!historical&&active)records.put(active)
   return collapseVolume(box,active?.zones[active.contact])
  }
  entry.state=state
  breakWall(id,parts,prior,state,weapon,contact)
  if(!historical&&loss>(records.rows.get(state.key)?.loss||0))records.put(state)
  if(weapon>0)renderer.shadowMap.needsUpdate=true
  return collapseVolume(box)
 }
 function step(dt,fx,paths){
  for(const [id,m] of moving){
   m.t=Math.min(1,m.t+dt/(m.span||1.12))
   // Explicitly reach 1.0, including on an oversize final time step.
   const t=m.t===1?1:m.t*m.t*(1.9-.9*m.t)
   for(const p of live.get(id)||[]){
    applyLoss(p,m.state,t)
    if(!m.dust&&t>.49&&fx&&m.state.loss>=1){
     const remains=p.pile||p.wreck
     if(remains?.vents?.length){
      m.dust=true
      if(m.state.spills)banks.set(m.state.key,m.state.spills)
      fx.dust(remains.vents,m.state.fabric,id,remains.box)
     }
    }
    if(m.t>=1)redraw(p)
   }
   if(m.t>=1){moving.delete(id);renderer.shadowMap.needsUpdate=true}
  }
  if(paths&&(lastPaths!==paths||routed!==banks.size)){
   lastPaths=paths;routed=banks.size
   for(const [key,spill] of banks)paths.obstruct(key,spill)
  }
 }
 function repair(){
  lastPaths=null;routed=0;banks.clear()
  for(const key of records.rows.keys())if(key[0]==='b')attachments(key.slice(1),0)
  tanks.reset();craters.reset();moving.clear();const done=records.reset();byBuilding.clear();terrainMarks.clear();cells.clear();margin=0
  for(const c of chunks)for(const part of c.parts||[]){removeWreck(part);part.patch?.dispose();part.patch=null;restore(part)}
  renderer.shadowMap.needsUpdate=true
  return done
 }
 function sever(mesh){
  for(const c of chunks)if(c.mesh===mesh)for(const part of c.parts||[])part.patch?.clear()
 }
 return {roadAt,structuralState,get skylineVersion(){return records.version+protectionEpoch},banks,tanks,track,cast,cover,screened,streetWalls,openings,roofAt,roofline,damage,sever,repair,ready,step,wet,records,prepare,floor,protect,strike}
}
})(window.Nightfall ||= {})
