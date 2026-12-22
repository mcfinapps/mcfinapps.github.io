// The pontoons and yards retain their original draw calls. Each movable
// object is a range in a non-indexed mesh. No per-frame work at rest.
;(function(G){
'use strict'
const {Vector3:V,Box3,Quaternion:Q,Triangle,MathUtils:{smoothstep}}=THREE
const {cos,sin,random,min,max,hypot,abs,PI}=Math
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1)
const a=new V(),b=new V(),c=new V(),point=new V(),q=new Q(),delta=new Q()
const key=(boat,p,k)=>(boat?'hull:':'freight:')+[Math.round(p.x*100),Math.round(p.y*100),k].join(',')
function edited(attr,o){
 attr.addUpdateRange(o.first*3,(o.last-o.first)*3)
 attr.needsUpdate=true
}
function remember(o){
 if(o.src)return
 const {position,normal,color}=o.attrs
 const copy=attr=>attr.array.slice(o.first*3,o.last*3)
 o.src={pos:copy(position),norm:copy(normal),color:copy(color)}
}
function tint(o){
 const paint=o.attrs.color
 const soot=1-min(1,o.loss)*.78
 for(let j=0,k=o.first*3;j<o.src.color.length;j++)paint.array[k+j]=o.src.color[j]*soot
 edited(paint,o)
 o.grove?.invalidate()
}
function pose(o){
 const {position,normal}=o.attrs
 const {pos,norm}=o.src
 o.box.makeEmpty()
 for(let j=0,k=o.first;j<pos.length;j+=3,k++){
  if(o.sunk)point.copy(o.p)
  else point.fromArray(pos,j).sub(o.home).applyQuaternion(o.rot).add(o.p)
  position.setXYZ(k,point.x,point.y,point.z)
  o.box.expandByPoint(point)
  point.fromArray(norm,j).applyQuaternion(o.rot)
  normal.setXYZ(k,point.x,point.y,point.z)
 }
 edited(position,o);edited(normal,o)
 o.grove?.invalidate()
}
G.harbour=function(game){
 const {env,world,fx}=game,groups=new Map(),moving=new Map()
 const records=world.records,hardware=new Map(),output=new Map()
 const panel=o=>o.prop==='goal'||o.prop==='net'||o.prop==='fence'||o.prop==='rack'||o.prop==='swing'||o.prop==='museumBoard'
 let loaded=false,clatter=0
 function track(mesh){
  const d=mesh?.userData
  if(!loaded||!d||!(d.boatEnds||d.freight||d.looseProps?.length)||groups.has(mesh))return
  const g=mesh.geometry,attrs=g.attributes,boat=!!d.boatEnds,objects=[]
  if(!g.boundingBox)g.computeBoundingBox()
  // Allow for a throw off the edge of a wharf.
  const box=g.boundingBox.clone().expandByScalar(55)
  groups.set(mesh,{objects,box})
  g.addEventListener('dispose',()=>{
   groups.delete(mesh);hardware.delete(mesh)
   for(const o of objects)moving.delete(o)
  })
  function add(first,last,origin,angle,k=0,prop='',anchor=null){
   if(first>=last||first<0||last>attrs.position.count)return
   const boat=!!d.boatEnds&&!prop
   const bounds=new Box3()
   for(let j=first;j<last;j++)bounds.expandByPoint(a.fromBufferAttribute(attrs.position,j))
   const mast=anchor?fixture(anchor,bounds,attrs,first,last):null
   if(mast)origin=mast.foot
   else if(boat||prop){
    origin=bounds.getCenter(new V())
    // Use the hull centre, not the midpoint of a twelve-metre mast.
    if(boat)origin.z=bounds.min.z+.43
   }
   const o={first,last,attrs,fixture:mast,box:bounds,home:origin,p:origin.clone(),rot:new Q(),boat,
    prop,key:prop?'item:'+prop+':'+key(false,origin,0):key(boat,origin,k),loss:0,sunk:false,angle:angle*PI/180,tier:k}
   objects.push(o)
   if(prop==='tree'&&env.groves)env.groves.attach(o,mesh)
   const saved=records.rows.get(o.key)
   if(!saved)return
   remember(o)
   o.loss=saved.loss;o.sunk=saved.sunk
   if(mast&&o.loss>=.5)switchOff(o,true)
   o.p.fromArray(saved.p);o.rot.fromArray(saved.q)
   pose(o);tint(o)
  }
  if(boat){
   const ends=d.boatEnds
   for(let i=1;i<ends.length;i++)add(ends[i-1],ends[i],null,d.boatHeadings?.[i-1]??-10)
  }
  for(const [first,last,x,y,z,angle,k] of d.freight||[])add(first,last,new V(x,y,z),angle,k)
  for(const [first,last,prop,angle,anchor] of d.looseProps||[])add(first,last,null,angle,0,prop,anchor)
  const fixed=objects.filter(o=>o.fixture||panel(o))
  if(fixed.length){
   hardware.set(mesh,{objects:fixed,box})
   if(!g.boundingSphere)g.computeBoundingSphere()
   g.boundingSphere.radius+=32
  }
 }
 world.ready.then(()=>{loaded=true;env.scene.children.forEach(track)})
 // Narrow phase runs only when a shot is fired, including a direct hit
 // high on a mast. Empty berths and the submerged wreck have no collision.
 function intercept(ray,hit){
  let nearest=hit?ray.origin.distanceToSquared(hit.p)+(hit.bridge?.001:0):Infinity
  for(const [mesh,{box,objects}] of groups){
   if(!mesh.visible||!mesh.parent||!ray.intersectsBox(box))continue
   const {start,count}=mesh.geometry.drawRange,end=start+count
   for(const o of objects){
    if(o.sunk||o.first<start||o.last>end||!ray.intersectBox(o.box,point)||point.distanceToSquared(ray.origin)>nearest)continue
    const pos=o.attrs.position
    for(let j=o.first;j<o.last;j+=3){
     a.fromBufferAttribute(pos,j);b.fromBufferAttribute(pos,j+1);c.fromBufferAttribute(pos,j+2)
     if(!ray.intersectTriangle(a,b,c,false,point))continue
     const d=point.distanceToSquared(ray.origin)
     if(d>=nearest)continue
     nearest=d
     const n=Triangle.getNormal(a,b,c,new V())
     if(n.dot(ray.direction)>0)n.negate()
     hit={p:point.clone(),n,id:'',water:o.boat,layer:o.prop?'furniture':o.boat?'boat':'cargo',loose:o.key}
    }
   }
  }
  return hit
 }
 // A hinge lives at the foot of the shaft. Never turn a floodlight about
 // the centre of its bounding box or move an entire block of shared detail.
 function fixture(anchor,bounds,attrs,first,last){
  const rig=env.roadside,uv=rig?.shafts?.attributes.uv
  const head=anchor.shaft,lamps=rig?.glow?.geometry.attributes.info
  const {foot:[x,y,z=bounds.min.z]}=anchor
  const f={foot:new V(x,y,z),height:bounds.max.z-z,slots:[],off:false}
  if(lamps)for(const slot of anchor.slots||[])if(Number.isInteger(slot)&&slot>=0&&slot*12<lamps.count){
   // Shared glow batches outlive their mesh. A reattached pole may
   // already be dark, so retain its undamaged output across tile swaps.
   if(!output.has(slot))output.set(slot,lamps.getZ(12*slot))
   f.slots.push(slot)
  }
  if(Number.isInteger(head)&&uv&&head>=0&&head*6<uv.count){
   f.shaft=head
   f.lenses=[]
   for(let j=first;j<last;j++)if(attrs.kind.getX(j)===76)f.lenses.push(j)
  }
  return f
 }
 function setLight(slot,off){
  const info=env.roadside.glow.geometry.attributes.info,w=off?0:output.get(slot)
  if(info.getZ(slot*12)===w)return
  for(let j=slot*12;j<slot*12+12;j++)info.setZ(j,w)
  info.addUpdateRange(slot*36,36);info.needsUpdate=true
 }
 function switchOff(o,off){
  const f=o.fixture
  if(!f||f.off===off)return
  f.off=off
  const rig=env.roadside
  for(const slot of f.slots)setLight(slot,off)
  if(f.shaft===undefined)return
  // Lens emission, shafts and pitch spill all belong to this corner.
  const uv=rig.shafts.attributes.uv,start=f.shaft*6
  for(let j=0;j<6;j++)uv.setX(start+j,off?0:j===1||j===2||j===4?1:-1)
  uv.addUpdateRange(start*2,12);uv.needsUpdate=true
  rig.fieldLamps.setComponent(f.shaft,off?0:1)
  for(const j of f.lenses)o.attrs.kind.setX(j,off?0:76)
  o.attrs.kind.addUpdateRange(o.first,o.last-o.first);o.attrs.kind.needsUpdate=true
 }
 const plumb=new THREE.Ray(new V(),new V(0,0,-1))
 function contact(o,x,y){
  if(o.prop==='decklight')return o.home.z
  // The actual ground mesh flattens sports fields and feathered aprons.
  // The raw height map can be several metres higher under a lamp.
  if(o.fixture.height>8&&world.cast){
   plumb.origin.set(x,y,o.home.z+52)
   const hit=world.cast(plumb,true)
   if(hit?.layer==='terrain')return hit.p.z
   if(hit?.id)return Infinity
  }
  return world.floor(x,y)
 }
 function landing(o,p){
  const root=o.home,h=o.fixture.height
  const dx=root.x-p.x,dy=root.y-p.y,deck=o.prop==='decklight'
  let dir=hypot(dx,dy)>.14?Math.atan2(dy,dx):random()*2*PI
  if(deck)dir=o.angle+(cos(dir-o.angle)>0?0:PI)
  // Probe only at the instant a pole breaks. Include the two outer lamps
  // so an otherwise clear centreline doesn't bury a head in a grandstand.
  const nav=game.swarm?.nav,tall=h>8
  const width=h>18?2.54:tall?1.26:0
  let best=null,low=Infinity
  const turns=h<4||deck?[0]:[0,.48,-.48,.96,-.96,1.56,-1.56,2.38,-2.38,PI]
  for(const turn of turns){
   if(abs(turn)>=low)break
   const theta=dir+turn,u=cos(theta),v=sin(theta)
   function surface(d,w=0){
    const x=root.x+u*d-v*w,y=root.y+v*d+u*w
    if(!deck&&!tall&&h>=4){
     if(nav&&x>nav.ox&&y>nav.oy&&x<nav.ox+nav.n-1&&y<nav.oy+nav.n-1){
      if(!nav.grid[nav.id(x,y)])return Infinity
     }else if(world.roofAt?.(x,y)?.id)return Infinity
    }
    return contact(o,x,y)
   }
   const end=surface(h)
   if(!Number.isFinite(end))continue
   const left=width?surface(h,width):end,right=width?surface(h,-width):end
   if(!Number.isFinite(left+right))continue
   let slope=-.51
   for(const f of tall?[.2,.43,.68,.85]:[.5]){
    const z=surface(h*f)
    slope=max(slope,(z-root.z)/(h*f))
   }
   const cost=abs(turn)+max(0,slope-.11,abs(end-root.z)/h-.12)*8
   if(cost<low){
    low=cost
    best={theta,slope,end,left,right,width}
   }
  }
  return best||{theta:dir,slope:0,end:root.z,width:0}
 }
 function flash(o,p,hot){
  const n=hot?8:3
  for(let j=0;j<n;j++){
   const angle=random()*2*PI,r=2+random()*5
   fx.emit(2,p,r*cos(angle),r*sin(angle),.9+random()*4,.107+random()*.09,.24+random()*.28,17,1)
  }
 }
 function hitPole(o,hit,i,w){
  if(o.loss>=1||moving.has(o))return
  const p=hit.p,root=o.home,h=o.fixture.height,hot=w.round==='ember'
  const direct=hit.loose===o.key
  const reach=hot?w.radius:[2.15,9.5,26][i]*(w.impulse??1)
  const d=direct?0:hypot(root.x-p.x,root.y-p.y,max(0,root.z-p.z,p.z-root.z-h))
  if(d>=reach)return
  // A glancing hit on a head also topples a weakened shaft. At the foot
  // accept splash from near misses so a sustained burst can cut it down.
  const k=1-d/reach,strong=h>18,medium=h>8
  const force=w.damage??w.force??1
  const blow=hot?(i===2?.82:.35)*k*k:!i?
   (strong?.33:medium?.51:1.55)*(.42+force)*k:
   (i===2?2.45:1.24)*(.83+.17*force)*k
  const harm=blow*(strong?1:medium?1.19:1.71)
  if(!direct&&harm<.058)return
  remember(o)
  const before=o.loss
  o.loss=min(1,before+harm)
  tint(o)
  if(o.loss>=.5&&before<.5){
   switchOff(o,true)
   if(o.fixture.slots.length||o.fixture.shaft!==undefined){
    const head=root.clone();head.z+=h-.25
    flash(o,head,true)
   }
  }
  if(!hot&&(direct||d<1.6))flash(o,p,false)
  if(o.loss<1){
   // A narrow bend and carbon at the mounting give feedback between hits.
   const dir=Math.atan2(root.y-p.y,root.x-p.x)
   o.rot.setFromAxisAngle(a.set(-sin(dir),cos(dir),0),o.loss*(strong?.037:.062))
   pose(o);save(o);env.renderer.shadowMap.needsUpdate=true
   return
  }
  const rest=landing(o,p),{theta}=rest,vx=cos(theta),vy=sin(theta)
  const axis=new V(-vy,vx,0),end=root.clone()
  end.z+=strong?.28:medium?.16:.09
  // Solve the resting angle against the shaft *and* the projected width of
  // the lamp bank. An oblique fall must not bury half of the head in turf.
  let angle=Math.acos(min(.6,max(-.3,rest.slope)))
  const xyz=o.src.pos
  for(let j=0;j<xyz.length;j+=3){
   const z=xyz[j+2]-root.z
   if(z<h*.55)continue
   const x=(xyz[j]-root.x)*vx+(xyz[j+1]-root.y)*vy
   const across=(xyz[j+1]-root.y)*vx-(xyz[j]-root.x)*vy
   const edge=across>0?rest.left:rest.right
   const ground=rest.width?rest.end+(edge-rest.end)*min(1,abs(across)/rest.width):rest.end
   angle=min(angle,Math.acos(min(.65,max(-.5,(ground+.055-end.z)/hypot(z,x))))-Math.atan2(x,z))
  }
  const f={mast:true,age:-(w.waveTime||0)*(1-Math.sqrt(k)),
   start:o.p.clone(),startQ:o.rot.clone(),end,endQ:new Q().setFromAxisAngle(axis,angle),
   axis,life:(.38+.255*Math.sqrt(h))*(1.12-.13*k-.085*i),bounce:h>8?.48:.29,landed:false}
  moving.set(o,f);save(o,end,f.endQ,false)
 }
 function fall(o,f){
  const t=min(1,f.age/f.life),s=t*(.14+.86*t)
  o.p.lerpVectors(f.start,f.end,s)
  o.rot.slerpQuaternions(f.startQ,f.endQ,s)
  const u=(f.age-f.life)/f.bounce
  if(u>=0&&!f.landed){
   f.landed=true
   const tip=new V(0,0,o.fixture.height).applyQuaternion(o.rot).add(o.p)
   const z=contact(o,tip.x,tip.y)
   if(Number.isFinite(z))tip.z=z+.11
   const size=min(3,o.fixture.height*.145)
   fx.emit(18,tip,.45,.6,1.3,size,.72,1,.48)
   if(o.fixture.height>8)flash(o,tip,false)
   if(game.t>=clatter){
    game.groundSound(tip,'fracture','debris_metal',game.pan(tip))
    clatter=game.t+.12
   }
  }
  if(u>=1){finish(o,f);moving.delete(o);return}
  if(u>0)o.rot.premultiply(delta.setFromAxisAngle(f.axis,-.067*abs(sin(u*PI*2))*(1-u)**1.6))
  pose(o)
 }
 function rotation(o,f,t){
  const angle=o.angle
  // Local roll, pitch about the beam, then yaw relative to the quay.
  q.copy(f.startQ).multiply(delta.setFromAxisAngle(Z,angle))
   .multiply(delta.setFromAxisAngle(Y,f.pitch*t))
   .multiply(delta.setFromAxisAngle(X,f.roll*t))
   .multiply(delta.setFromAxisAngle(Z,-angle))
   .premultiply(delta.setFromAxisAngle(Z,f.yaw*t))
  return q
 }
 function save(o,p=o.p,rot=o.rot,sunk=o.sunk){
  records.put({key:o.key,p:p.toArray(),q:rot.toArray(),loss:o.loss,sunk})
 }
 function displace(o,p,i,strength,direct,fall=false,heat=false,force=1){
  const boat=o.boat,heavy=i===2
  remember(o)
  const k=strength
  const old=o.loss
  o.loss=min(1,old+force*(boat?direct?[.34,1,1][i]:heavy?1.95*k**1.5:1.28*k*k:
   direct?[.12,.62,1][i]:k*(heavy?1.3:.56)))
  if(!i&&!boat){tint(o);const f=moving.get(o);if(f)save(o,f.end,f.endQ,f.sink);else save(o);return}
  const ruined=o.loss>=1,sgn=random()<.5?1:-1
  const heading=Math.atan2(o.p.y-p.y,o.p.x-p.x)+(random()-.5)*.51
  const thrust=heat?.9:boat?(heavy?8.3:i===1?4.7:1.25):(heavy?18:5.2)
  let span=thrust*k*force*(.72+.48*random())
  if(boat&&!ruined)span*=.14
  const {ice}=game
  const locked=boat&&ice.active&&!ice.open(o.p.x,o.p.y)
  if(locked)span*=.23
  const start=o.p.clone(),end=start.clone(),startQ=o.rot.clone()
  const nav=game.swarm.nav
  for(let d=.8;!boat&&d<span+1;d+=.9){
   const x=start.x+d*cos(heading),y=start.y+d*sin(heading)
   if(nav&&!game.practice&&nav.grid[nav.id(x,y)]===0){span=max(0,d-1.6);break}
  }
  if(!boat&&fall&&!direct)span+=.38*o.tier
  end.x+=span*cos(heading);end.y+=span*sin(heading)
  const wet=boat||world.wet(end.x,end.y)
  const sink=wet&&(!boat||ruined)&&(!ice.active||ice.open(end.x,end.y))
  const waterline=boat?o.home.z-.1:wet?ice.surface(end.x,end.y):0
  const life=heat?.54:boat?.54+.86*k:heavy?.61+1.29*k:.51+.54*k
  let roll,pitch,yaw
  if(boat){
   roll=sgn*(ruined?1.49+random()*.61:.31*o.loss)
   pitch=(ruined?.36:.09)*sgn; yaw=sgn*(ruined?.73:.09)*k
   end.z=o.home.z-(locked?0:ruined?.45:.31*o.loss)
  }else{
   roll=sgn*PI*.5*(!heat&&k>.16?1+Math.floor(random()*(heavy?4:2)):0)
   pitch=0;yaw=sgn*(.25+random())*k*(heat?.16:1)
   end.z=(wet?waterline:world.floor(end.x,end.y))+(abs(sin(roll))>.5?1.22:1.27)
  }
  const f={start,startQ,end,pitch,yaw,roll,life,age:0,waterline,sink,
   arc:heat?.21:boat?(locked?.12:(heavy?5.8:i===1?2.54:.24)*k*k):1.23*life*life,
   kick:boat?(ruined?.53:.36)*k:.47*k,fire:!wet&&(heat||k>.6&&random()<.42),landed:false}
  f.endQ=rotation(o,f,1).clone()
  if(old!==o.loss)tint(o)
  moving.set(o,f)
  save(o,end,f.endQ,sink)
 }
 // Lightweight district fittings use their original vertex ranges. They
 // split along panel joints and can be hit again at the actual landing site.
 function scatter(o,p,i,k,direct,force=1){
  const tree=o.prop==='tree',sign=o.prop==='sign',top=o.prop==='canopy'
  const camper=o.prop==='camper',fragile=sign||o.prop==='bench'||o.prop==='screen'
  const fence=o.prop==='fence',frame=panel(o)||o.prop==='planter'||o.prop==='playhouse'
  if(!direct&&k<(tree?.24:top?.25:camper?.21:.12))return
  remember(o)
  o.loss=min(1,o.loss+force*(i===0?fragile?.7:tree?.19:.36:i===1?.79*k:k*1.6))
  tint(o)
  if(i===0&&o.loss<(fragile?.7:.97)){
   const f=moving.get(o)
   if(f)save(o,f.end,f.endQ,f.sink)
   else save(o)
   return
  }
  const theta=Math.atan2(o.p.y-p.y,o.p.x-p.x)+(random()-.5)*.8
  const side=random()<.5?1:-1
  const start=o.p.clone(),end=start.clone(),startQ=o.rot.clone()
  const impulse=(i===2?23:i===1?10:2.55)*force*(.75+.4*random())*k
  let span=impulse*(fence?.36:tree?.43:top?.79:camper?.71:1)
  if(tree&&o.loss>.25)span=max(span,(o.box.max.z-o.box.min.z)*.4)
  const nav=game.swarm.nav
  for(let d=1;nav&&!game.practice&&d<span+1;d+=.8){
   const x=start.x+d*cos(theta),y=start.y+d*sin(theta)
   if(x<nav.ox||y<nav.oy||x>nav.ox+nav.n-1||y>nav.oy+nav.n-1)break
   if(nav.grid[nav.id(x,y)]===0){span=max(0,d-1.6);break}
  }
  end.x+=span*cos(theta);end.y+=span*sin(theta)
  const wet=world.wet(end.x,end.y),sink=wet&&(!game.ice.active||game.ice.open(end.x,end.y))
  const life=(tree?.92:.57)+(i===2?1.39:.63)*k
  const spin=side*PI*(1+(i===2?1:0)+Math.floor(random()*2))
  const roll=fence?side*PI*.485:tree||sign?PI*.49:frame?PI*.32*side:camper?side*PI*(i===2?1.5:.5):top||o.prop==='bench'?spin:0
  const pitch=fence?0:frame?PI*.53*side:o.prop==='screen'?side*PI*(i===2?1.5:.5):0
  const yaw=tree||sign?theta+PI*.5-o.angle:side*(.42+random()*1.8)
  const waterline=wet?game.ice.surface(end.x,end.y):0
  const f={start,end,startQ,roll,pitch,yaw,sink,waterline,life,age:-.26*i*(1-Math.sqrt(k)),
   arc:(tree?.28:camper?1.12:1.75)*life*life,kick:tree?.08:.71*k,landed:false}
  f.endQ=rotation(o,f,1).clone()
  // Settle the panel onto its transformed lower edge. This also handles
  // previously toppled props and repeated shots at the same crater.
  let low=Infinity
  for(let j=0;j<o.src.pos.length;j+=3){
   point.fromArray(o.src.pos,j).sub(o.home).applyQuaternion(f.endQ)
   low=min(low,point.z)
  }
  end.z=(wet?waterline:world.floor(end.x,end.y))+.045-low
  moving.set(o,f);save(o,end,f.endQ,sink)
 }
 function blast(hit,i,wpn=game.guns[i]){
  const p=hit.p,reach=wpn?.impulse??1,heat=wpn?.round==='ember'&&!hit.water
  // Rotary near misses only need to visit anchored hardware, not every
  // boat, tree and freight container in the region.
  const scan=!i&&!hit.loose?hardware:groups
  for(const [mesh,{objects,box}] of scan){
   if(!mesh.visible||!mesh.parent||box.distanceToPoint(p)>(heat?wpn.radius:30*reach))continue
   const {start,count}=mesh.geometry.drawRange,end=start+count
   let column=null
   for(const o of objects){
    if(o.first<start||o.last>end||o.sunk)continue
    if(o.fixture){hitPole(o,hit,i,wpn);continue}
    const direct=hit.loose===o.key
    if(!i&&!direct){
     if(panel(o)&&o.box.distanceToPoint(p)<.88)
      scatter(o,p,i,.43,false,.36)
     continue
    }
    const r=heat?wpn.radius:reach*(o.prop?(i===2?27:8.7):o.boat?(i===2?27:9):(i===2?20:5.25))
    const gap=o.box.distanceToPoint(p)
    if(o.prop){
    if(heat&&gap<r){
     // Scorch the original fitting in place. Low pressure shouldn't throw
     // a whole terrace into the harbour or knock down every tree.
     if(o.loss<.4&&!moving.has(o)){
      remember(o);o.loss=.45;tint(o);save(o)
      if(!world.wet(o.p.x,o.p.y))fx.ignite(o.p,i===2?1.52:.81,wpn.fireTime,o.key)
     }
    }else if(direct||gap<r)scatter(o,p,i,direct?1:1-gap/r,direct,wpn?.force)
    continue
   }
   const falling=!o.boat&&column&&column.home.x===o.home.x&&column.home.y===o.home.y&&
     o.tier>column.tier&&o.p.distanceTo(o.home)<.1
    if(!direct&&!falling&&gap>=r)continue
    // A hit on an upper box need not dislodge the bottom one. The reverse
    // drops all tiers above it, including units outside the blast radius.
    const k=direct?1:max(falling?.15:.04,1-gap/r)
    displace(o,p,i,k,direct,falling,heat,wpn?.force)
    if(!o.boat&&i)column=o
   }
  }
 }
 function finish(o,f){
  o.p.copy(f.end);o.rot.copy(f.endQ);o.sunk=!!f.sink;pose(o)
 }
 function step(dt){
  if(!moving.size)return
  for(const [o,f] of moving){
   if((f.age+=dt)<0)continue
   if(f.mast){fall(o,f);continue}
   const t=min(1,f.age/f.life),s=1-(1-t)**1.5
   o.p.lerpVectors(f.start,f.end,s)
   o.p.z+=4*t*(1-t)*f.arc
   o.rot.copy(rotation(o,f,s)).multiply(delta.setFromAxisAngle(Y,f.kick*sin(t*PI*2)))
   if(t===1&&!f.landed){
    f.landed=true
    if(f.sink)fx.burst(o.p,2.1,true)
    else if(f.fire)fx.ignite(o.p,1.67,8+random()*9,o.key)
    else if(!o.boat)fx.emit(18,o.p,.71,.24,1.46,2.4,.75,1.23,.54)
    if(clatter<game.t&&f.arc>1){game.groundSound(o.p,'tumble',game.pan(o.p));clatter=game.t+.27}
   }
   if(t===1){
    const u=f.age-f.life,tail=f.sink?2.55:o.boat?1.56:.41
    if(u>=tail){finish(o,f);moving.delete(o);continue}
    const wave=sin(u*PI*2/tail)*(1-u/tail)**2
    if(f.sink)o.p.z-=smoothstep(u,0,tail)*6.8
    else o.p.z+=o.boat?.32*wave:abs(wave)*(o.prop==='tree'?.12:.63)
    o.rot.multiply(delta.setFromAxisAngle(X,wave*(o.boat?.46:.12)))
   }
   pose(o)
  }
  env.renderer.shadowMap.needsUpdate=true
 }
 function settle(){
  for(const [o,f] of moving)finish(o,f)
  moving.clear();clatter=0
 }
 function repair(){
  moving.clear()
  for(const slot of output.keys())setLight(slot,false)
  for(const {objects} of groups.values())for(const o of objects)if(o.src){
   o.p.copy(o.home);o.rot.identity();o.loss=0;o.sunk=false
   switchOff(o,false);pose(o);tint(o);o.src=null
  }
  env.renderer.shadowMap.needsUpdate=true
 }
 return {track,intercept,blast,step,settle,repair,get moving(){return moving.size}}
}
})(window.Nightfall ||= {})
