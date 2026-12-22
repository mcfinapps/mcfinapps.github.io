// The pole and its halo are drawn in two shared batches. Connect them
// by the original fixture index so a fallen pole cannot leave light in mid-air.
;(function(G){
'use strict'
const {Vector3:V,Matrix4:M,Quaternion:Q}=THREE
const {min,max,sqrt,cos,sin,PI}=Math
G.roadside=function(game){
 const {env,world,fx}=game,rig=env.roadside
 const banks=[],moving=new Map(),disabled=new Map()
 const source=rig?.glow?.geometry.attributes.info
 // Retain the renderer's large tiles. Finer CPU-only cells keep a ray
 // conditional on a few nearby posts, even during continuous 25 mm fire.
 const cells=new Map(),sample=new V(),along=new V(),normal=new V()
 function register(tile,id,slot,x,y,z,h){
  const key=Math.floor(x/128)*10000+Math.floor(y/128)
  let cell=cells.get(key)
  if(!cell)cells.set(key,cell={bounds:new THREE.Box3(),posts:[]})
  cell.bounds.expandByPoint(a.set(x-.21,y-.21,z))
  cell.bounds.expandByPoint(a.set(x+.21,y+.21,z+h))
  cell.posts.push({tile,id,slot,x,y,z,h})
 }
 function intercept(ray,hit){
  let nearest=hit?ray.origin.distanceToSquared(hit.p):Infinity
  for(const {bounds,posts} of cells.values()){
   if(!ray.intersectBox(bounds,sample)||sample.distanceToSquared(ray.origin)>nearest)continue
   for(const f of posts){
    if(disabled.has(f.slot)||!f.tile.parent||!f.tile.visible)continue
    a.set(f.x,f.y,f.z);b.set(f.x,f.y,f.z+f.h)
    // A small aim tolerance keeps a 10 cm bent-metal tube hittable at
    // normal gunner zoom without intercepting a shot on the opposite kerb.
    if(ray.distanceSqToSegment(a,b,sample,along)>.17**2)continue
    const d=sample.distanceToSquared(ray.origin)
    if(d>=nearest)continue
    nearest=d
    normal.subVectors(sample,along)
    if(normal.lengthSq()<1e-8)normal.copy(ray.direction).negate()
    hit={p:sample.clone(),n:normal.normalize().clone(),id:'',layer:'furniture',loose:keyOf(f.x,f.y),lamp:f.slot}
   }
  }
  return hit
 }
 const a=new V(),b=new V(),tip=new V(),up=new V(0,0,1),matrix=new M(),size=new V(),rot=new Q()
 function light(f,weight){
  const first=f.slot*12
  for(let i=first;i<first+12;i++)source.setZ(i,weight)
  source.addUpdateRange(first*3,36)
  source.needsUpdate=true
 }
 function pose(f,m){
  f.tile.setMatrixAt(f.id,m)
  f.tile.instanceMatrix.addUpdateRange(f.id*16,16);f.tile.instanceMatrix.needsUpdate=true
 }
 function drop(tile,id,slot,key){
  const f={tile,id,slot,key,pose:new M(),power:source.getZ(slot*12)}
  tile.getMatrixAt(id,f.pose)
  disabled.set(slot,f);light(f,0)
  return f
 }
 function keyOf(x,y){return 'pole:'+Math.round(x*100)+','+Math.round(y*100)}
 world.ready.then(()=>{
  if(!rig)return
  for(const [tile,slots] of rig.batches){
   tile.computeBoundingBox()
   const bounds=tile.boundingBox.clone().expandByScalar(1)
   tile.computeBoundingSphere();tile.boundingSphere.radius+=22
   banks.push({tile,slots,bounds})
   const buffer=tile.instanceMatrix.array
   for(let id=0;id<slots.length;id++){
    const j=id*16,key=keyOf(buffer[j+12],buffer[j+13]),saved=world.records.rows.get(key)
    const h=buffer[j+10]
    if(h>1.6)register(tile,id,slots[id],buffer[j+12],buffer[j+13],buffer[j+14]-h*.5,h)
    if(saved)pose(drop(tile,id,slots[id],key),matrix.fromArray(saved.pose))
   }
  }
 })
 function lean(f,t){
  const s=t*t*(1.71-.71*t),hop=4*t*(1-t)*f.arc
  a.lerpVectors(f.start,f.end,s)
  a.z+=hop
  rot.setFromAxisAngle(f.axis,s*f.angle)
  b.copy(up).applyQuaternion(rot).multiplyScalar(f.height/2).add(a)
  return matrix.compose(b,rot,size.set(1,1,f.height))
 }
 function blast(hit,i,wpn=game.guns[i]){
  const p=hit.p||hit
  const radius=[1.52,9.2,26][i]*(wpn.impulse??1)
  for(const {tile,slots,bounds} of banks){
   if(bounds.distanceToPoint(p)>radius)continue
   const data=tile.instanceMatrix.array
   for(let id=0;id<slots.length;id++){
    const j=id*16,x=data[j+12],y=data[j+13],dx=x-p.x,dy=y-p.y
    if(Math.abs(dx)>radius||Math.abs(dy)>radius)continue
    if(disabled.has(slots[id]))continue
    const h=data[j+10]
    if(h<1.6)continue
    const z=data[j+14]-h/2,d=Math.hypot(dx,dy,max(0,p.z-z-h,z-p.z))
    if(d>=radius&&slots[id]!==hit.lamp)continue
    const key=keyOf(x,y)
    const k=1-d/radius,theta=Math.atan2(dy,dx)
    const vx=cos(theta),vy=sin(theta)
    const f=drop(tile,id,slots[id],key)
    const slide=i===2&&k>.54?12*k:0
    f.start=new V(x,y,z);f.end=new V(x+slide*vx,y+slide*vy,0)
    f.end.z=world.floor(f.end.x,f.end.y)+.066
    const ground=world.floor(f.end.x+vx*h,f.end.y+vy*h)
    f.angle=Math.acos(Math.max(-.78,Math.min(.78,(ground+.08-f.end.z)/h)))
    f.axis=new V(-vy,vx,0);f.arc=slide*.21;f.duration=.71+h*.056-k*.29;f.height=h
    f.age=-(wpn.waveTime||0)*(1-sqrt(1-min(1,d/(wpn.radius||radius))))
    moving.set(key,f)
    world.records.put({key,pose:lean(f,1).toArray()})
   }
  }
 }
 function step(dt){
  for(const [key,f] of moving){
   if((f.age+=dt)<0)continue
   if(!f.arcFlash){
    tip.copy(f.start);tip.z+=f.height
    for(let i=0;i<5;i++)fx.emit(2,tip,Math.random()*7-3.5,Math.random()*7-3.5,2,.14,.29,15,1)
    f.arcFlash=true
   }
   const t=min(1,f.age/f.duration)
   pose(f,lean(f,t))
   if(t===1){
    tip.copy(b).multiplyScalar(2).sub(a)
    fx.emit(18,tip,.45,.6,1.3,1.57,.82,1,.43)
    game.groundSound(tip,'fracture','debris_metal',game.pan(tip))
    moving.delete(key)
   }
  }
 }
 function settle(){
  for(const f of moving.values())pose(f,lean(f,1))
  moving.clear()
 }
 function repair(){
  moving.clear()
  for(const f of disabled.values()){pose(f,f.pose);light(f,f.power)}
  disabled.clear()
 }
 return {intercept,blast,step,settle,repair,get size(){return disabled.size}}
}
})(window.Nightfall ||= {})
