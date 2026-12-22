// Nightfall · local 3D stand renderer. The master tree survey and authored
// plantings still determine where there is vegetation. Species in wooded
// cells are sampled deterministically from the Luke volume fractions.
;(function(G){
'use strict'
const T=THREE,{floor,ceil,max,min,cos,sin,abs,hypot}=Math
const pitch=40,stride=1801,step=pitch/5,W=1800/step,H=1040/step
const names=['Spruce','Scots pine','Birch','Broadleaf','Scrub']
const prop=new Set(['birch','pine','shrub','row'])
const has=k=>prop.has(k)
const rgb=[
 [0x365e3a,0x3e613e,0x41694a,0x4c7241,0x436f45],
 [0x526d3e,0x50663c,0x416039,0x4f7145,0x607a38],
 [0x779343,0x809844,0x62823f,0x6d8b42,0x749551],
 [0x678442,0x557233,0x77933e,0x839548,0x547537],
 [0x657d33,0x608039,0x7f923a,0x456331,0x6a8b43]
].map(a=>a.map(c=>new T.Color(c)))
function mix(a){
 a=Math.imul(a^(a>>>16),0x7feb352d)
 a=Math.imul(a^(a>>>15),0x846ca68b)
 return (a^(a>>>16))>>>0
}
function group(type,detail,env,mats){
 const geometry=G.foliage.silhouette(type,detail),mat=detail?mats.detail:mats.main
 const {scene,cover}=env
 const rotation=new T.Matrix4(),rotation2=new T.Matrix4(),target=new T.Vector3()
 const roll=new T.Quaternion()
 let mesh,capacity=0,row=0,rgb,frame,wear
 function size(needed){
  if(capacity>=needed)return
  capacity=max(128,2**ceil(Math.log2(needed)))
  const m=new T.InstancedMesh(geometry,mat,capacity)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
  const scars=new T.InstancedBufferAttribute(new Uint8Array(capacity*2),2,true).setUsage(T.DynamicDrawUsage)
  if(wear)scars.array.set(wear)
  geometry.setAttribute('treeWear',scars)
  wear=scars.array
  m.name='Grove · '+names[type]+(detail?' · sprays':'')
  m.frustumCulled=false;m.matrixAutoUpdate=false;m.receiveShadow=true
  m.castShadow=!detail;m.customDepthMaterial=mats.depth
  cover.surface(m);scene.add(m)
  if(mesh){
   m.instanceMatrix.array.set(frame)
   m.instanceColor.array.set(rgb)
   scene.remove(mesh);mesh.dispose()
  }
  mesh=m;rgb=m.instanceColor.array;frame=m.instanceMatrix.array
 }
 function put(a,i,body,damage){
  if(row>=capacity)size(row+1)
  const k=row*16,t=row*3,u=a[i+6],v=a[i+7],r=a[i+4],d=a[i+5]
  frame[k+2]=frame[k+6]=frame[k+8]=frame[k+9]=0
  frame[k]=u*r;frame[k+1]=v*r;frame[k+4]=-v*d;frame[k+5]=u*d;frame[k+10]=a[i+3]
  frame[k+12]=a[i];frame[k+13]=a[i+1];frame[k+14]=a[i+2];frame[k+15]=1
  wear[2*row]=damage?damage.char*255:0
  wear[2*row+1]=damage?damage.strip*255:0
  if(damage){
   frame[k+10]*=damage.length
   frame[k+14]=damage.base
   if(damage.lean){
    roll.setFromAxisAngle(target.set(-sin(damage.angle),cos(damage.angle),0),damage.lean)
    rotation.makeRotationFromQuaternion(roll)
    target.set(a[i],a[i+1],damage.base)
    rotation2.fromArray(frame,k).premultiply(rotation).setPosition(target).toArray(frame,k)
   }
  }else if(body?.loss){
   // The original prop owns physics, world-space collision and save state.
   target.set(a[i],a[i+1],a[i+2]).sub(body.home).applyQuaternion(body.rot).add(body.p)
   rotation.makeRotationFromQuaternion(body.rot)
   rotation2.fromArray(frame,k).premultiply(rotation).setPosition(target).toArray(frame,k)
  }
  const tone=body?1-.79*body.loss:1
  rgb[t]=a[i+8]*tone;rgb[t+1]=a[i+9]*tone;rgb[t+2]=a[i+10]*tone;row++
 }
 function send(shed){
  if(!mesh)return 0
  const start=shed<=.005?geometry.userData.twigs:0
  const stop=shed>=.998?geometry.userData.wood:geometry.index.count
  geometry.setDrawRange(start,stop-start)
  mesh.count=stop>start?row:0;mesh.visible=!!mesh.count
  if(row){
   for(const a of [mesh.instanceMatrix,mesh.instanceColor,geometry.attributes.treeWear]){
    a.clearUpdateRanges();a.addUpdateRange(0,a.itemSize*row);a.needsUpdate=true
   }
  }
  const n=geometry.drawRange.count/3*row
  row=0
  return n
 }
 function pass(infrared){
  // Let opaque crowns write depth before expensive streets in visible
  // light. In thermal, preserve the alpha heat channel beneath the crown.
  if(mesh)mesh.renderOrder=infrared?12:detail?-3:-2
 }
 return {put,send,pass,get count(){return mesh?.count||0}}
}
G.groves=function(env){
 const {cover,renderer,uniforms,display,elevation}=env
 const mat=G.foliage.materials(env)
 const set=Array.from({length:10},(_,i)=>group(i%5,i>=5,env,mat))
 const grid=new Array(W*H),planted=new Map(),seen=new Set()
 const rooted=new Set(),propsByCell=new Map()
 const focus=uniforms.groveCenter.value
 const compact=display.setup.effects==='low'
 const stats={updates:0,triangles:0,trees:0,sprays:0,batches:0,populated:0,cellCount:0,city:0,district:0}
 let samples,leaves,opening,timber,dirty=true
 const key=(x,y)=>floor((y+2400)/pitch)*W+floor((x+4900)/pitch)
 function plant(x,y,h,type,r){
  if(!Number.isFinite(x+y+h)||h<=0||x< -4900||x>=4100||y< -2400||y>=2800)return
  const p=key(x,y)
  let a=planted.get(p)
  if(!a)planted.set(p,a=[])
  a.push(x,y,h,type,r)
  grid[p]=undefined;dirty=true
 }
 const outer=[]
 function offshore(x,y,h,q){
  const k=mix(Math.round(x*41)+Math.imul(Math.round(y*43),22699))
  const type=q<.3?0:q<.8?1:2,w=min(3.54,.18*h+.86)
  const c=rgb[type][(k>>>16)%rgb[type].length],turn=k*.0001
  outer.push(x,y,elevation(x,y)-.27,h,w,w*(.8+.31*q),cos(turn),sin(turn),c.r,c.g,c.b,type)
  dirty=true
 }
 function city(x,y,h,type=null,radius=null){
  const plaza=x> -224&&x< -187&&y> -42&&y<40
  plant(x,y,h,h<3?4:type,radius??h*(plaza?.191:.329));stats.city++
 }
 function district(k,rows,props){
  if(seen.has(k))return
  seen.add(k)
  if(rows)for(const [x,y,h] of rows){
   plant(x,y,h,h<3?4:null,h*.305)
   stats.district++
  }
  if(!props)return
  for(const [kind,x,y,,height] of props){
   if(!has(kind))continue
   if(kind==='shrub'){
    const r=.9+.28*sin(x*.57)
    plant(x,y,r*1.72,4,r*1.25)
   }else if(kind==='birch')plant(x,y,height??9.6+1.49*sin(x*.42+y),2,height?2.54:2.21)
   else if(kind==='pine')plant(x,y,12.4+2.7*sin(x),1,2.7+.35*sin(y))
   else{
    const h=6.9+1.6*sin(x+y)
    plant(x,y,h,3,h*.32)
   }
   stats.district++
  }
 }
 function invalidate(){dirty=true}
 function attach(o,mesh){
  // Leave the surveyed fitting in place for narrow-phase ray tests and
  // throws. An index mask removes just its old triangles, including casts.
  const geo=mesh.geometry,N=geo.attributes.position.count
  if(!geo.index){
   const indices=N>65535?new Uint32Array(N):new Uint16Array(N)
   for(let i=0;i<N;i++)indices[i]=i
   geo.setIndex(new T.BufferAttribute(indices,1))
  }
  if(geo.index.count!==N)return
  geo.index.array.fill(o.first,o.first,o.last);geo.index.needsUpdate=true
  const p=o.home,x=p.x,y=p.y,base=o.box.min.z+.45,h=(o.box.max.z-base)/1.04
  const rng=mix(Math.round(x*171)+Math.imul(Math.round(y*17),391))
  const type=h<3.1?4:x< -1900&&y>920&&y<1500&&rng%10<6?1:rng%10<3?2:3
  const w=h*.29,color=rgb[type][rng%5],r=(rng&8191)*.000767
  const a=new Float32Array([x,y,base,h,w,w*.94,cos(r),sin(r),color.r,color.g,color.b,type])
  const pkey=key(x,y)
  let bins=propsByCell.get(pkey)
  if(!bins)propsByCell.set(pkey,bins=new Set())
  const record={a,o,mesh};rooted.add(record);bins.add(record)
  geo.addEventListener('dispose',()=>{rooted.delete(record);bins.delete(record);dirty=true})
  o.grove={invalidate};dirty=true
 }
 // A five-metre understory mask shares the terrain occlusion texture.
 // Four neighbouring samples keep footpaths open and soften the forest edge.
 // Its input is surveyed height, so camera motion and LOD cannot move it.
 function floorShade(texture,w,start){
  const out=texture.image.data,first=(start+1)*w
  const clipped=new Uint8Array(samples.length)
  for(let k=0;k<samples.length;k++){
   const h=samples[k]
   if(h)clipped[k]=min(255,h+32)
  }
  for(let j=1;j<1040;j++){
   let k=j*stride+1,t=first+j*w+1
   for(let i=1;i<1800;i++,t++,k++){
    const c=clipped[k],s=clipped[k-1]+clipped[k+1]+clipped[k-stride]+clipped[k+stride]
    if(!(c+s))continue
    const x=i*5-4900,y=j*5-2400
    const cover=1-.6*opening(x,y)
    out[t]=min(255,(c*.65+s*.16)*cover)
   }
  }
  texture.needsUpdate=true
 }
 function stands(heights,types,openStand){
  samples=heights;leaves=types;opening=openStand
  grid.fill(undefined);dirty=true
 }
 // A record is twelve floats. The same record drives both rendering and
 // canopy visibility, so sensor cover stays anchored while zooming.
 const offsets=[.58,.746,.65,.64,.5],scales=[.414,.257,.359,.353,.5]
 const cell=new Float32Array(12*64)
 function populate(i,j){
  const id=j*W+i,local=planted.get(id)
  let a=cell,n=0
  function place(x,y,h,type,w,rng,b){
   if(n===a.length){
    const c=new Float32Array(a.length*2)
    c.set(a);a=c
   }
   const z=elevation(x,y)
   const colors=rgb[type],color=colors[(rng>>>16)%colors.length]
   const turn=(rng&0xffff)*.000095874
   const f=b*(.78+.435*((rng>>>22)/1024))
   a[n++]=x;a[n++]=y;a[n++]=z;a[n++]=h;a[n++]=w;a[n++]=w*(.803+.35*((rng>>>14&255)/255))
   a[n++]=cos(turn);a[n++]=sin(turn)
   a[n++]=color.r*f;a[n++]=color.g*f;a[n++]=color.b*f;a[n++]=type
  }
  if(local)for(let k=0;k<local.length;k+=5){
   const x=local[k],y=local[k+1],h=local[k+2],rnd=mix(Math.round(x*41)+Math.imul(Math.round(y*43),22699))
   const q=(rnd%100)
   const type=local[k+3]??(q<62?3:q<88?2:q<94?0:1)
   place(x,y,h,type,local[k+4]*(.93+.14*(rnd>>>24)/255),rnd,1.015)
  }
  const placed=n
  if(samples)for(let v=0;v<step;v++)for(let u=0;u<step;u++){
   const X=i*step+u,Y=j*step+v,k=Y*stride+X
   const observed=samples[k]
   if(!observed||X>=658&&X<=666&&Y>=468&&Y<=474)continue
   const rng=mix(k+231),r=mix(rng),q=mix(r)
   const x=X*5-4900+((rng&1023)/1023-.5)*3.94,y=Y*5-2400+((rng>>>10&1023)/1023-.5)*3.94
   const open=opening(x,y)
   if((q>>>24)/256<open*.65)continue
   let h=observed/16
   if(h<.5)continue
   if(placed){
    let clash=false
    for(let b=0;b<placed;b+=12)if((a[b]-x)**2+(a[b+1]-y)**2<min(10,(a[b+4]*.85)**2)){clash=true;break}
    if(clash)continue
   }
   const pick=(r>>>13&8191)/8192,patch=sin(.139*X+.078*Y)+cos(.152*Y-.061*X)
   let type=G.standType(x+((q&15)-7)*.53,y+((q>>5&15)-7)*.53,pick)
   const tagged=leaves[k]
   if(observed<57)type=4
   else if(open>.45&&x> -1690&&x< -1270&&y<315)type=2
   else if(tagged===2&&type<2)type=pick<.63?2:3
   else if(tagged===1&&(type<0||type>1))type=pick<.52+.22*patch?1:0
   else if(type===-1){
    const town=abs(x+250)<1670&&abs(y)<900
    type=town?(pick<.48?3:pick<.77?2:pick<.94?1:0):
     pick<.17-.1*patch?3:pick<.29-.14*patch?2:pick<.7-.17*patch?1:0
   }
   const edge=!samples[k-1]||!samples[k+1]||!samples[k+stride]||!samples[k-stride]
   const w=(r&4095)/4096
   h*=.86+((rng>>>20)/4096)*(observed>249?.36:.249)
   const width=(type===4?min(1.95,h*.8):type===0?min(3.12,.166*h+.88):
    type===1?min(3.64,.173*h+1.07):type===2?min(3.42,.206*h+.74):min(3.93,.232*h+.67))*(.84+.32*w)*(edge?.94:1.04)
   const light=(edge?.992:.859)+.061*patch
   place(x,y,h,type,width,mix(q),light)
   if(edge&&h>4&&open<.28&&(q&255)<53)place(x+(w-.5)*5.5,y+(pick-.5)*5.5,.9+1.47*pick,4,1.13+.61*w,q,.7)
  }
  stats.populated++
  return grid[id]=n?a.slice(0,n):null
 }
 // Work in the same survey cells as draw and cover, including jittered
 // edge trees and the shorter undergrowth just outside the cell.
 function visit(x,y,reach,fn){
  const n=reach+5
  const l=max(0,floor((x+4900-n)/pitch)),r=min(W-1,floor((x+4900+n)/pitch))
  const b=max(0,floor((y+2400-n)/pitch)),t=min(H-1,floor((y+2400+n)/pitch))
  for(let j=b;j<=t;j++)for(let i=l;i<=r;i++){
   const id=j*W+i,a=grid[id]===undefined?populate(i,j):grid[id]
   if(!a)continue
   for(let k=0;k<a.length;k+=12){
    const d=(a[k]-x)**2+(a[k+1]-y)**2
    if(d<=reach*reach)fn(id,a,k,Math.sqrt(d))
   }
  }
 }
 function obscured(p,height,eye){
  const z=p.z+height,dz=eye.z-z
  if(dz<1)return false
  const dx=(eye.x-p.x)/dz,dy=(eye.y-p.y)/dz
  const bx=p.x+min(36,dz)*dx,by=p.y+min(36,dz)*dy
  const l=max(0,floor((min(p.x,bx)+4900-10)/pitch)),r=min(W-1,floor((max(p.x,bx)+4900+10)/pitch))
  const b=max(0,floor((min(p.y,by)+2400-10)/pitch)),t=min(H-1,floor((max(p.y,by)+2400+10)/pitch))
  const bare=uniforms.leafCycle.value.y
  for(let j=b;j<=t;j++)for(let i=l;i<=r;i++){
   const list=propsByCell.get(j*W+i)
   if(list)for(const {o,a,mesh} of list){
    if(o.sunk||!mesh.visible||o.last>mesh.geometry.drawRange.count||abs(o.rot.x)+abs(o.rot.y)>.38)continue
    const radius=a[4]*(a[11]<2?1:1-bare)
    const s=o.p.z-z+.142*a[3]
    if(s>0&&(p.x+s*dx-o.p.x)**2+(p.y+s*dy-o.p.y)**2<radius*radius*.79)return true
   }
   let a=grid[j*W+i]
   if(a===undefined)a=populate(i,j)
   if(!a)continue
   const damaged=timber?.cell(j*W+i,a)
   for(let k=0;k<a.length;k+=12){
    const h=a[k+3],type=a[k+11],scar=damaged?.[k/12]
    if(scar&&(scar.lean>.55||scar.strip>.75))continue
    const fraction=1-max(type<2?0:bare,scar?.strip||0)
    if(fraction<.23||h<1.6)continue
    const px=a[k]-p.x,py=a[k+1]-p.y,pz=a[k+2]-z+h*offsets[type]
    const lower=h*scales[type],w=a[k+4]*fraction
    if(pz+lower<0||abs(px-pz*dx)>w+abs(dx)*lower||abs(py-pz*dy)>w+abs(dy)*lower)continue
    const ratio=w*w/(lower*lower)
    const s=min(dz,max(0,(px*dx+py*dy+ratio*pz)/(dx*dx+dy*dy+ratio)))
    if((px-s*dx)**2+(py-s*dy)**2+ratio*(pz-s)**2<w*w*(type===0?.54:.79))return true
   }
  }
  return false
 }

 const frustum=new T.Frustum(),matrix=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),42)
 const prev=new T.Vector3(),dir=new T.Vector3(),old=new T.Vector3()
 let lens=0,lastX=Infinity,lastY=Infinity,lastAspect=0,lastSeason=-1
 function update(camera,game,now){
  const pos=camera.position
  camera.updateMatrixWorld()
  camera.getWorldDirection(dir)
  // Drive the stand from the rendered ray during the entire camera
  // transition. The aircraft/gun switch is not an LOD boundary.
  const floorZ=game.focus?.z??9
  const reach=min(720/max(.01,hypot(dir.x,dir.y)),max(0,(pos.z-floorZ)/max(.001,-dir.z)))
  const x=pos.x+dir.x*reach,y=pos.y+dir.y*reach
  const shed=uniforms.leafCycle.value.y,season=shed<=.005?0:shed>=.998?2:1
  if(lastSeason!==season){lastSeason=season;dirty=true;renderer.shadowMap.needsUpdate=true}
  focus.set(x,y)
  const height=min(1400,max(640,renderer.domElement.clientHeight||innerHeight))
  const f=height*.5*camera.projectionMatrix.elements[5]*(compact?.67:1)
  mat.projection.value=f
  const speed=pos.distanceToSquared(prev)
  if(!dirty&&Math.abs(f/lens-1)<.037&&camera.aspect===lastAspect&&
    speed<196&&dir.distanceToSquared(old)<.00033&&Math.abs(lastX-x)<14&&Math.abs(lastY-y)<14)return
  const start=performance.now()
  lastX=x;lastY=y;lastAspect=camera.aspect;lens=f;old.copy(dir);prev.copy(pos);dirty=false
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const guard=max(31,min(65,height*184/f))
  sphere.radius=43+guard
  const d=1082
  const l=max(0,floor((x+4900-d)/pitch)),r=min(W-1,floor((x+4900+d)/pitch))
  const b=max(0,floor((y+2400-d)/pitch)),t=min(H-1,floor((y+2400+d)/pitch))
  let count=0,sprays=0,cells=0
  for(let j=b;j<=t;j++)for(let i=l;i<=r;i++){
   const h=i*pitch-4900+pitch*.5,v=j*pitch-2400+pitch*.5
   if((h-x)**2+(v-y)**2>d*d)continue
   sphere.center.set(h,v,19)
   if(!frustum.intersectsSphere(sphere))continue
   let a=grid[j*W+i]
   if(a===undefined)a=populate(i,j)
   if(!a)continue
   cells++
   const damaged=timber?.cell(j*W+i,a)
   const distance=max(50,hypot(h-pos.x,v-pos.y,pos.z-20)-76)
   const cut=distance*10.67/f,limit=distance*.78/f
   for(let k=0;k<a.length;k+=12){
    // Wide frusta retain neighbouring casters. Cull finer sprays
    // individually at high magnification, with an overrun for camera motion.
    const type=a[k+11]
    if(a[k+4]<limit||type===4&&season===2)continue
    const scar=damaged?.[k/12]
    set[type].put(a,k,null,scar);count++
    if(a[k+4]>cut){
     sphere.center.set(a[k],a[k+1],a[k+2]+a[k+3]*.63);sphere.radius=26+a[k+3]*.45
     if(frustum.intersectsSphere(sphere)){set[type+5].put(a,k,null,scar);sprays++}
     sphere.radius=43+guard
    }
   }
  }
  for(const {a,o,mesh} of rooted){
   if(o.sunk||!mesh.visible||!mesh.parent||o.last>mesh.geometry.drawRange.count||
      (o.p.x-x)**2+(o.p.y-y)**2>d*d||!frustum.containsPoint(o.p)&&!frustum.intersectsSphere(sphere.set(o.p,67)))continue
   set[a[11]].put(a,0,o);count++
   if(a[4]*f>o.p.distanceTo(pos)*10.67){set[5+a[11]].put(a,0,o);sprays++}
  }
  if(y>2800-d&&x< -2430+d&&x> -4300-d){
   sphere.radius=20
   for(let j=0;j<outer.length;j+=12){
    if((outer[j]-x)**2+(outer[j+1]-y)**2>d*d)continue
    sphere.center.set(outer[j],outer[j+1],outer[j+2]+outer[j+3]*.5)
    if(!frustum.intersectsSphere(sphere))continue
    set[outer[j+11]].put(outer,j,null);count++
   }
  }
  stats.offshore=outer.length/12
  stats.roadside=rooted.size
  let triangles=0,batches=0
  for(const g of set){triangles+=g.send(shed);if(g.count)batches++}
  stats.cellCount=cells;stats.batches=batches;stats.trees=count;stats.sprays=sprays
  stats.triangles=triangles;stats.updates++;stats.ms=performance.now()-start
 }
 function sensor(mode){for(const group of set)group.pass(mode===1||mode===2)}
 const api={visit,offshore,invalidate,bindDamage(d){timber=d;invalidate()},stands,floorShade,canopy:mat.canopy,sensor,obscured,city,district,has,update,stats,attach}
 cover.flora=api
 return api
}
})(window.Nightfall ||= {})
