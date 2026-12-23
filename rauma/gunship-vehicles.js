// The parked fleet remains instanced. Only struck cars enter the dynamics
// list. A saved pose belongs to the original parking bay, even after streaming.
;(function(G){
'use strict'
const T=THREE,V=T.Vector3,Q=T.Quaternion,M=T.Matrix4
const {abs,random,cos,sin,PI}=Math
const paint=new T.Color(),up=new V(0,0,1),axle=new V(1,0,0)
const matrix=new M(),center=new V(),offset=new V(),unit=new V(1,1,1),size=new V()
const keyOf=(x,y)=>'v'+Math.round(x*100)+','+Math.round(y*100)
G.vehicles=function(game){
 const {world,env,fx,sound}=game,groups=new Map(),moving=new Map()
 const records=world.records
 // Only damaged cars need an age update. A negative red component is the
 // burnt body flag for the vehicle shader. Other cars keep their real paint.
 const cooling=new Set()
 let checkAge=0
 function wreckTint(c,now=Date.now()){
  const elapsed=Math.max(0,now-(c.wreckedAt||0))*.001
  const patina=T.MathUtils.smoothstep(elapsed,23,165)
  if(patina===1||c.sunk)cooling.delete(c)
  else cooling.add(c)
  const variation=((Math.imul(Math.round(c.original.elements[12]*100),2654435761)^
    Math.imul(Math.round(c.original.elements[13]*100),1597334677))>>>0)/4294967296
  return paint.setRGB(-1,patina,variation)
 }
 function cool(dt){
  if(!cooling.size||(checkAge-=dt)>0)return
  checkAge=1.5
  const now=Date.now()
  for(const car of cooling){
   if(moving.has(car))continue
   const m=car.mesh
   m.setColorAt(car.i,wreckTint(car,now))
   m.instanceColor.addUpdateRange(car.i*3,3);m.instanceColor.needsUpdate=true
  }
 }
 let scanned=false
 function write(m,i,pose,color){
  m.setMatrixAt(i,pose)
  m.instanceMatrix.addUpdateRange(i*16,16);m.instanceMatrix.needsUpdate=true
  if(color){
   m.setColorAt(i,color)
   m.instanceColor.addUpdateRange(i*3,3);m.instanceColor.needsUpdate=true
  }
  m.boundingSphere=null
 }
 function track(mesh){
  if(!mesh?.isInstancedMesh||!mesh.userData.parked||groups.has(mesh))return
  const cars=[],a=mesh.instanceMatrix.array
  const van=mesh.name==='Van',estate=mesh.name==='Estate',tall=mesh.name==='Crossover'
  Object.assign(cars,{l:van?2.59:estate?2.32:tall?2.21:1.97,w:van?.99:tall?.95:estate?.9:.87,h:van?1.085:tall?.86:estate?.745:.73,bounds:new T.Box3()})
  groups.set(mesh,cars)
  mesh.addEventListener('dispose',()=>{
   groups.delete(mesh)
   for(const c of cars){moving.delete(c);cooling.delete(c)}
  })
  for(let i=0;i<mesh.count;i++){
   const j=i*16,key=keyOf(a[j+12],a[j+13])
   const c={mesh,i,key,original:null,paint:null,sunk:false,ruined:false,loss:0}
   cars.push(c)
   const r=records.rows.get(key)
   if(r){
    remember(c);c.sunk=!!r.sunk
    c.loss=r.loss??1;c.ruined=c.loss===1;c.wreckedAt=r.wreckedAt||0
    write(mesh,i,matrix.fromArray(r.pose),c.ruined?wreckTint(c):paint.copy(c.paint).multiplyScalar(1-.8*c.loss))
   }
   cars.bounds.expandByPoint(center.fromArray(a,j+12))
  }
  cars.bounds.expandByScalar(4)
 }
 function remember(c){
  if(c.original)return
  c.mesh.getMatrixAt(c.i,c.original=new M())
  c.mesh.getColorAt(c.i,c.paint=new T.Color())
 }
 function collect(){
  for(const obj of env.scene.children)if(obj.userData.parked)track(obj)
 }
 world.ready.then(()=>{scanned=true;collect()})
 function lift(x,y){return world.floor(x,y)+.036}
 function pose(p,q,h){
  offset.set(0,0,-h).applyQuaternion(q).add(p)
  return new M().compose(offset,q,unit)
 }
 // A bullet can catch a roof or a door before it reaches the tarmac.
 // Sweep the few parking batches crossed by the shot, then use an oriented
 // chassis bound, independent of the model's small glass and tyre faces.
 const rayLocal=new T.Ray(),localHit=new V(),localBox=new T.Box3()
 function intercept(ray,surface){
  let nearest=surface.p.distanceToSquared(ray.origin),answer=surface
  for(const [mesh,cars] of groups){
   if(!mesh.parent||!mesh.visible||!ray.intersectsBox(cars.bounds))continue
   const a=mesh.instanceMatrix.array
   for(const c of cars){
    if(c.sunk||moving.has(c))continue
    center.fromArray(a,c.i*16+12)
    if(ray.distanceSqToPoint(center)>11)continue
    mesh.getMatrixAt(c.i,matrix)
    rayLocal.copy(ray).applyMatrix4(matrix.invert())
    const {l,w,h}=cars
    localBox.min.set(-l,-w,.09);localBox.max.set(l,w,2*h)
    if(!rayLocal.intersectBox(localBox,localHit))continue
    // Recessed windscreen and the shorter bonnet.
    if(localHit.x>l-1.1&&localHit.z>h+.14||localHit.x<.34-l&&localHit.z>h+.14){
     localBox.max.z=h+.14
     if(!rayLocal.intersectBox(localBox,localHit))continue
    }
    mesh.getMatrixAt(c.i,matrix)
    localHit.applyMatrix4(matrix)
    const d=localHit.distanceToSquared(ray.origin)
    if(d>=nearest)continue
    nearest=d
    answer={p:localHit.clone(),n:up.clone(),vehicle:c.key,loose:true,layer:'vehicle',water:false,under:surface}
   }
  }
  return answer
 }
 function sparks(p,strength){
  for(let j=0;j<strength;j++){
   const a=random()*2*PI,speed=1.6+random()*9
   fx.emit(2,p,cos(a)*speed,sin(a)*speed,1+random()*6,.075+random()*.09,.14+random()*.19,15,1.12)
  }
 }
 // The first short burst tears the paint and glass and leaves a smoking
 // chassis. Keep this per-bay damage even across a tile eviction.
 function punch(c,p,direct,force=1){
  if(c.loss>=1||moving.has(c))return false
  remember(c)
  c.loss=Math.min(1,c.loss+force*(direct?.63:.36))
  sparks(p,7)
  fx.emit(0,p,.58,.21,1.56,1.35,1.6,0,.79)
  if(c.loss>=1)return true
  c.mesh.getMatrixAt(c.i,matrix)
  write(c.mesh,c.i,matrix,paint.copy(c.paint).multiplyScalar(1-.8*c.loss))
  records.put({key:c.key,pose:matrix.toArray(),loss:c.loss})
  return false
 }
 function upGap(q,h,w){
  const n=offset.copy(up).applyQuaternion(q.clone().invert())
  return Math.abs(n.z)*h+Math.abs(n.y)*w
 }
 function fling(c,p,i,d,r,walls,wpn){
  const k=1-d/r,big=i===2,light=i===0,heat=wpn.round==='ember'
  remember(c)
  c.mesh.getMatrixAt(c.i,matrix)
  const start=new V(),q0=new Q()
  matrix.decompose(start,q0,size)
  const {h,w,bounds}=groups.get(c.mesh)
  start.add(offset.set(0,0,h).applyQuaternion(q0))
  const a=Math.atan2(start.y-p.y,start.x-p.x)+(random()-.5)*.51
  const push=(heat?.28+(big?3.36:1.04)*k:big?3.8+30*k:light?(.52+1.6*k)*(wpn.force??1):1.55+11*k)*(.81+.37*random())
  let span=push
  // Only test against the current defence grid. Its row-major indices
  // wrap onto other streets outside this sector during a transit.
  const path=game.swarm.nav
  if(path&&!game.practice){
   for(let j=1.5;j<span+1.6;j+=.65){
    const x=start.x+j*cos(a),y=start.y+j*sin(a)
    if(x<path.ox||y<path.oy||x>path.ox+path.n-1||y>path.oy+path.n-1)break
    if(!path.grid[path.id(x,y)]){span=Math.max(0,j-2.25);break}
   }
  }
  if(walls)span=walls(start,a,span)
  const end=new V(start.x+cos(a)*span,start.y+sin(a)*span,0)
  const lake=world.wet(end.x,end.y)
  const sink=lake&&(!game.ice.active||game.ice.open(end.x,end.y))
  const turn=(.53+random()*1.7)*(random()<.5?-1:1)*(heat?.15:big?1.8:light?.28:.85)
  const roll=(big?2:1)+(k>.47?1:0)+Math.floor(random()*2)
  const spin=(random()<.5?1:-1)*PI*.5*(heat||light||k<.21?0:roll)
  const z=lake?game.ice.surface(end.x,end.y):lift(end.x,end.y)
  const q1=q0.clone().premultiply(new Q().setFromAxisAngle(up,turn)).multiply(new Q().setFromAxisAngle(axle,spin))
  end.z=z+upGap(q1,h,w)-(sink?5:0)
  const final=sink?new M().makeScale(0,0,0).setPosition(end):pose(end,q1,h)
  const life=heat?.53:light?.58:big?.95+k*1.72:.6+k*1.01
  const fresh=!c.ruined
  if(fresh){game.stats.vehicles++;c.wreckedAt=Date.now()}
  c.sunk=sink;c.ruined=true;c.loss=1
  const wait=wpn.waveTime*(1-Math.sqrt(1-Math.min(1,d/wpn.radius)))
  const fire=fresh&&(heat||light||k>.73||k>.36&&random()<.44)
  const m={start,end,h,spin,turn,q0,final,age:-wait,life,arc:life*life*1.66,bounced:false,fire,
   pop:fire&&!sink?life*(.38+.34*random()):Infinity,smoke:0}
  moving.set(c,m)
  bounds.expandByPoint(end.clone().addScalar(4));bounds.expandByPoint(end.clone().addScalar(-4))
  records.put({key:c.key,pose:final.toArray(),sunk:sink,loss:1,wreckedAt:c.wreckedAt})
 }
 function blast(p,i,direct,wpn=game.guns[i]){
  const r=wpn.round==='ember'?wpn.radius:[2.5,11.8,31][i]*(wpn.impulse??1)
  let walls
  for(const [mesh,cars] of groups){
   if(!mesh.parent||cars.bounds.distanceToPoint(p)>r)continue
   const a=mesh.instanceMatrix.array
   for(const car of cars){
    if(car.sunk)continue
    const j=car.i*16,dx=a[j+12]-p.x,dy=a[j+13]-p.y
    if(abs(dx)>r||abs(dy)>r)continue
    const dist=Math.hypot(dx,dy,(a[j+14]-p.z)*1.21)
    if(dist>=r)continue
    const hit=car.key===direct
    if(!i&&(!hit&&dist>1.17||!punch(car,p,hit,wpn.force)))continue
    if(i&&(game.practice||!game.swarm.nav))walls??=world.streetWalls(p)
    fling(car,p,i,hit?0:dist,r,walls,wpn)
   }
  }
 }
 const rot=new Q(),delta=new Q()
 function step(dt){
  cool(dt)
  if(!moving.size)return
  for(const [car,f] of moving){
   const age=f.age+=dt
   if(age<0)continue
   const t=Math.min(1,age/f.life),u=Math.min(1,t/.8)
   const s=1-(1-t)**1.39,bounce=Math.sin(Math.max(0,t-.8)*5*PI)
   center.lerpVectors(f.start,f.end,s)
   center.z+=f.arc*4*u*(1-u)+.11*f.arc*bounce
   rot.copy(f.q0).premultiply(delta.setFromAxisAngle(up,f.turn*s)).multiply(delta.setFromAxisAngle(axle,f.spin*s+.26*bounce))
   if(age>=f.pop){
    f.pop=Infinity
    // Secondary ignition is visual. It never silently extends a weapon's
    // friendly-fire radius or consumes a second vehicle from the fleet.
    fx.burst(center,2.77);sparks(center,9)
    for(let i=0;i<6;i++)fx.emit(3,center,random()*14-7,random()*14-7,random()*8+1,.16+random()*.32,.7+random()*.38,19,.9)
    game.groundSound(center,'tumble',game.pan(center))
   }
   if(f.fire&&(f.smoke-=dt)<=0){
    fx.emit(0,center,.54,0,2.7,.93+random(),1.14,0,.85)
    if(age<f.pop)fx.emit(1,center,.21,.03,2,1.39,.32,0,1.06)
    f.smoke=.093
   }
   if(u===1&&!f.bounced){
    f.bounced=true
    if(car.sunk){center.z=game.ice.surface(center.x,center.y);fx.burst(center,3.8,true)}
    else{
     sparks(center,4)
     fx.emit(18,center,1.2,.3,1.55,2.66,.94,1.2,.56)
     if(f.fire)fx.ignite(f.end,1.98,9+random()*10,car.key)
    }
    if(!f.fire&&random()<.37)game.groundSound(center,'tumble',game.pan(center))
   }
   const tint=f.blackened?null:wreckTint(car)
   f.blackened=true
   write(car.mesh,car.i,t===1?f.final:pose(center,rot,f.h),tint)
   if(t===1)moving.delete(car)
  }
  env.renderer.shadowMap.needsUpdate=true
 }
 function settle(){
  for(const [c,f] of moving)write(c.mesh,c.i,f.final,wreckTint(c))
  moving.clear()
 }
 function repair(){
  moving.clear();cooling.clear()
  for(const cars of groups.values())for(const c of cars)if(c.original){
   write(c.mesh,c.i,c.original,c.paint);c.sunk=c.ruined=false;c.loss=0;c.wreckedAt=0;c.original=c.paint=null
  }
 }
 // Query only nearby streamed parking batches when a squad comes under fire.
 function cover(p,r){
  const found=[]
  for(const [mesh,cars] of groups){
   if(!mesh.parent||!mesh.visible||cars.bounds.distanceToPoint(p)>r)continue
   const a=mesh.instanceMatrix.array
   for(const c of cars){
    if(c.sunk||c.loss>=1||moving.has(c))continue
    const j=c.i*16,x=a[j+12],y=a[j+13]
    if((x-p.x)**2+(y-p.y)**2<=r*r)found.push({x,y})
   }
  }
  return found
 }
 return {cover,track:m=>{if(scanned)track(m)},intercept,step,blast,settle,repair,get moving(){return moving.size}}
}
})(window.Nightfall ||= {})
