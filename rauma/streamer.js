// The same script runs as a dedicated builder. Only typed arrays cross the
// thread boundary. The page retains materials, lighting and AO ownership.
if(typeof window==='undefined'&&typeof importScripts==='function'){
 self.onmessage=async({data})=>{
  if(data.urls){
   try{
    const res=await fetch(data.city)
    Object.assign(self,await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).json())
    importScripts(...data.urls)
    // The page resolves deck grades before starting the tile worker.
    railSpans.splice(0,railSpans.length,...data.railSpans)
    postMessage({ready:true})
   }catch(error){postMessage({failure:String(error)})}
   return
  }
  try{
   const parts=[],transfer=[]
   buildChunk(data.key,data.group,(g,d)=>{
    const attrs={}
    for(const [name,a] of Object.entries(g.attributes)){
     attrs[name]=[a.array,a.itemSize,a.normalized]
     transfer.push(a.array.buffer)
    }
    const index=g.index?.array
    if(index)transfer.push(index.buffer)
    parts.push({attrs,index,d})
   })
   postMessage({parts},[...new Set(transfer)])
  }catch(error){postMessage({failure:String(error)})}
 }
}
// Mesh generation is serial (the city modeller shares scratch arrays).
// Coarse massing persists during flights. Fetch detailed tiles ahead of motion.
function makeStreamer(scene,mat,add,regionalTiles,renderer,uniforms,parkedRows=[],trackStructures=false,onParked=null,groves=null){
 const shape=new T.BoxGeometry()
 const count=shape.attributes.position.count
 shape.setAttribute('kind',new T.Uint8BufferAttribute(new Uint8Array(count),1))
 shape.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(count*3).fill(1),3))
 shape.setAttribute('bakedAO',new T.Uint8BufferAttribute(new Uint8Array(count).fill(248),1,true))
 const scale=new T.Vector3(),m=new T.Matrix4(),color=new T.Color()
 const entries=tileIndex.map(([key,x,y,boxes])=>{
  if(trackStructures&&window.Nightfall?.skyline){
   const g=window.Nightfall.skyline(key,boxes,elevation,districtPlans,vesselBoxes)
   if(g){
    const coarse=new T.Mesh(g,mat)
    coarse.matrixAutoUpdate=false
    coarse.name='Nightfall · distant district '+key
    scene.add(coarse)
    return {key,x,y,coarse,retry:0,failures:0}
   }
  }
  boxes=boxes.filter(([x,y])=>!vesselBoxes.has(x+","+y))
  const coarse=new T.InstancedMesh(shape,mat,boxes.length)
  boxes.forEach(([u,v,w,d,h,angle,roof],i)=>{
   m.makeRotationZ(angle/100).scale(scale.set(Math.max(1,w),Math.max(1,d),h+1))
   m.setPosition(u,v,elevation(u,v)+h/2-.8)
   coarse.setMatrixAt(i,m)
   coarse.setColorAt(i,color.set('#'+roof))
  })
  if(boxes.length)scene.add(coarse)
  return {key,x,y,coarse,retry:0,failures:0}
 })
 const previous=new T.Vector2()
 let last=-Infinity,previousFrame=0,running=0,queue=[]
 // Complementary screen-door coverage preserves depth writes and avoids
 // sorting thousands of transparent windows. Only transitioning cells use it.
 const spare=[]
 // Fine street furniture can disappear before the district itself. Use a
 // separate, continuous band so switching flight quality never hides a row.
 const props=mat.clone()
 props.customProgramCacheKey=()=>'roadside-band'
 props.onBeforeCompile=shader=>{
  mat.onBeforeCompile(shader)
  shader.fragmentShader=shader.fragmentShader.replace('void main() {',`void main() {
   float fade=smoothstep(645.,990.,${trackStructures?'distance(worldP.xy,roadFocus)':'distance(worldP,cameraPosition)'});
   if(fade>fract(52.982*fract(dot(floor(gl_FragCoord.xy)+19.,vec2(.06711056,.00583715)))))discard;`)
 }
 let drawCars;const fleet=(rows,meshes)=>(drawCars??=parkingFleet(scene,props,trackStructures))(rows,meshes)
 const lots=new Map()
 for(const row of parkedRows){
  const key=Math.floor(row[0]/400)+','+Math.floor(row[1]/400)
  if(!lots.has(key))lots.set(key,[])
  lots.get(key).push(row)
 }
 for(const rows of lots.values())fleet(rows)
 const base=m=>m.userData.detail?props:mat
 for(const m of regionalTiles)if(m.userData.detail&&m.material===mat)m.material=props
 function blend(e,dt){
  const goal=e.retire?0:1
  if(e.progress===goal)return
  e.progress=T.MathUtils.clamp(e.progress+dt*(goal?1:-1)/.94,0,1)
  if(!e.mix){
   if(spare.length){
    const pair=spare.pop()
    e.mix=pair.mix;e.coarse.material=pair.coarse;e.detail=pair.detail;e.props=pair.props
   }else{
   e.mix={value:0}
   e.coarse.material=lodMaterial(mat,e.mix,false)
   e.detail=lodMaterial(mat,e.mix,true)
   e.props=lodMaterial(props,e.mix,true)
   }
   for(const mesh of e.meshes)mesh.material=mesh.userData.detail?e.props:e.detail
  }
  e.mix.value=T.MathUtils.smoothstep(e.progress,0,1)
  e.coarse.visible=e.progress<1&&(!scene.overrideMaterial||e.progress<.5)
  if(e.progress===goal){
   if(spare.length<12)spare.push({coarse:e.coarse.material,detail:e.detail,props:e.props,mix:e.mix})
   else{e.coarse.material.dispose();e.detail.dispose();e.props.dispose()}
   e.coarse.material=mat;e.mix=e.detail=e.props=null
   for(const mesh of e.meshes)mesh.material=base(mesh)
   if(!goal)remove(e)
  }
 }
 function remove(e){
  scene.remove(...e.meshes)
  for(const mesh of e.meshes){
   if(mesh.userData.parked){mesh.dispose();continue}
   mesh.geometry.dispose()
   const i=regionalTiles.indexOf(mesh)
   if(i>=0)regionalTiles.splice(i,1)
  }
  if(e.spill?.length){
   const drop=new Set(e.spill)
   let n=0
   for(const a of spills)if(!drop.has(a))spills[n++]=a
   spills.length=n
  }
  e.coarse.visible=true;e.meshes=e.spill=null
 }
 // Bound the completed queue and always have a synchronous fallback.
 let worker=null,busy=null,online=false
 function stopBuilder(error){
  console.warn('District builder fallback',error)
  worker?.terminate();worker=null;online=false;busy=null
 }
 function prepare(){
  if(!online||busy||entries.filter(e=>e.parts).length>=6)return
  const e=entries.find(o=>o.ready&&!o.parts&&!o.retire)
  if(!e)return
  busy={e,group:e.ready}
  worker.postMessage({key:e.key,group:e.ready})
 }
 if(typeof Worker==='function'){
  try{
   worker=new Worker('streamer.js?v='+versionOf('streamer.js'))
   worker.onerror=e=>stopBuilder(e.message)
   worker.onmessage=({data})=>{
    if(data.failure){stopBuilder(data.failure);return}
    if(data.ready)online=true
    else{
     const {e,group}=busy
     if(group===e.ready&&!e.retire)e.parts=data.parts
     busy=null
    }
    prepare()
   }
   const urls=['three','model','streets','terrain','horizon','region'].map(k=>k+'.js?v='+versionOf(k+'.js'))
   worker.postMessage({urls,railSpans,city:'stream/city.bin?v='+versionOf('city.bin')})
  }catch(error){stopBuilder(error)}
 }
 function run(){
  while(running<4&&queue.length){
   const e=queue.shift()
   if(e.pending||e.meshes||e.ready||e.retry>performance.now())continue
   const controller=e.pending=new AbortController()
   // A hung response must not occupy one of four fetch slots indefinitely.
   let timedOut=false
   const timeout=setTimeout(()=>{
    if(!controller.signal.aborted){timedOut=true;controller.abort()}
   },Math.min(16000,3200*2**e.failures))
   running++
   packed(e.key,true,controller.signal).then(data=>{
    if(!controller.signal.aborted){
     // Extract before dispatch so the worker and fallback both omit legacy boxes.
     e.parking=[]
     if(groves){
      groves.district(e.key,data.plants,data.props)
      data.plants=[]
      if(data.props)data.props=data.props.filter(p=>!groves.has(p[0]))
     }
     if(data.props)data.props=data.props.filter(([kind,x,y,a])=>{
      if(kind!=='parked')return true
      e.parking.push([x,y,a||0,elevation(x,y)])
      return false
     })
     e.failures=e.retry=0
     if(trackStructures)data.trackStructures=true
     e.ready=data;prepare()
    }
   }).catch(err=>{
    if(!e.retire&&(timedOut||!controller.signal.aborted)){
     e.retry=performance.now()+Math.min(15000,240*2**e.failures)
     e.failures=Math.min(6,e.failures+1)
     console.warn(e.key,timedOut?'Tile request timed out':err)
    }
   }).finally(()=>{clearTimeout(timeout);running--;e.pending=null;run()})
  }
 }
 let destination=null,lastAttach=-Infinity
 const visible=new T.Frustum(),clip=new T.Matrix4(),cell=new T.Sphere(new T.Vector3(),300)
 let lastCity=-1,lastDamage=-Infinity
 function update(cam,target,now,approach=false,landing=false,game=null){
  const world=game?.world
  if(world&&world.skylineVersion!==lastCity&&now-lastDamage>230){
   for(const e of entries)if(e.coarse.geometry.userData.houses)
    window.Nightfall.skylineState(e.coarse.geometry,world.structuralState)
   lastCity=world.skylineVersion;lastDamage=now
  }
  if(destination&&!approach){
   destination.until??=now+3000
   if(now>=destination.until)destination=null
  }
  if(now-last>180){
   const x=cam.x,y=cam.y
   const lead=new T.Vector2(x,y).sub(previous).multiplyScalar(1100/(now-last)).clampLength(0,490)
   previous.set(x,y);last=now
   const c=game?.chase&&game.env.camera
   if(c)visible.setFromProjectionMatrix(clip.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
   for(const e of entries){
    const dist=(a,b)=>hypot(e.x-a,e.y-b)
    const here=Math.min(dist(x,y),dist(target.x,target.y)+65,dist(x+lead.x,y+lead.y)+95)
    // Give visible districts ahead of the camera priority over the rear ring.
    const dx=target.x-x,dy=target.y-y
    const k= Math.min(3,680/Math.max(1,hypot(dx,dy)))
    e.score=Math.min(here,dist(x+k*dx,y+k*dy)+270)
    if(c){
     // The external view looks far in front of the orbit. Prefer a
     // footprint intersecting the lens over an equally close rear cell.
     // Keep the gunner's centre warm when the operator switches inside.
     cell.center.set(e.x,e.y,16)
     const forward=visible.intersectsSphere(cell)
     const centre=dist(game.focus.x,game.focus.y)
     if(!forward)e.score+=310
     else e.score=Math.min(e.score,dist(x,y)*.62+72,dist(target.x+lead.x,target.y+lead.y)+175)
     e.score=Math.min(e.score,centre+178)
    }
    if(destination){
     // Reserve the inner destination ring through download, build and GPU upload.
     const d=e.arrivalDistance
     e.score=Math.min(e.score,d<640?d*.42:d*.86+35)
    }
    if(e.meshes&&now<e.keepUntil)e.score=Math.min(e.score,550)
   }
   entries.sort((a,b)=>a.score-b.score)
   const capacity=destination?72:60
   for(let i=0;i<entries.length;i++){
    const e=entries[i]
    e.retire=i>=capacity||e.score>1760||cam.z>2200
    // Release evicted worker results too, or all six preparation slots can stall.
    if(e.retire){
     e.pending?.abort();e.ready=e.parts=null
    }
   }
   queue=entries.slice(0,destination?54:44).filter(e=>e.score<1430&&cam.z<1800)
   run()
  }
  const dt=Math.min(.09,(now-previousFrame)/1000)
  previousFrame=now
  for(const entry of entries)if(entry.meshes){
   // The near handover finishes before the plane outruns the new cell.
   const fade=trackStructures&&!entry.retire&&entry.score<720?1.8:1
   blend(entry,dt*fade)
  }
  prepare()
  const e=entries.find(o=>o.ready&&!o.retire&&(!online||o.parts))
  const center=uniforms.roadNearCenter?.value
  if(center&&update.dirty&&(!approach||landing)&&(now-(update.paintTime||0)>500||!e)){
   uniforms.roadRevision=(uniforms.roadRevision||0)+1;update.paintTime=now;update.dirty=false
  }
  // Keep the worker busy while spacing out GPU uploads during transit.
  if(!e||approach&&now-lastAttach<(online?(e.arrivalDistance<640?30:60):105))return
  lastAttach=now
  const group=e.ready;e.ready=null
  const begin=spills.length
  e.meshes=[]
  const attach=(g,d)=>{
   const pair=group[d.bake?.[0]]
   if(pair)d.streamAO=pair
   const mesh=add(g,d)
   delete d.streamAO
   e.meshes.push(mesh)
  }
  if(e.parts){
   for(const {attrs,index,d} of e.parts){
    const g=new T.BufferGeometry()
    for(const [key,args] of Object.entries(attrs))g.setAttribute(key,new T.BufferAttribute(...args))
    if(index)g.setIndex(new T.BufferAttribute(index,1))
    attach(g,d)
   }
   e.parts=null
  }else buildChunk(e.key,group,attach)
  if(e.parking?.length){
   const first=e.meshes.length
   fleet(e.parking,e.meshes)
   if(onParked)for(let i=first;i<e.meshes.length;i++)onParked(e.meshes[i])
  }
  e.parking=null
  e.spill=spills.slice(begin)
  // A coarse full-height box would refill damaged facades during the
  // cross-fade. Swap the affected cell as a unit under the gun camera.
  if(trackStructures&&e.meshes.some(m=>m.children.some(c=>c.name==='Impact marks'||c.name==='Fractured masonry'))){
   e.progress=1;e.coarse.visible=false
  }else{e.progress=0;blend(e,.001)}
  if(e.score<600)renderer.shadowMap.needsUpdate=true
  if(center&&e.spill.some(([x,y])=>Math.abs(x-center.x)<108&&Math.abs(y-center.y)<108))update.dirty=true

 }
 // Aim the download queue at the arrival, without retiring the
 // departure while it is still visible. The same worker prepares both.
 update.prefetch=(p,eye,now)=>{
  destination={}
  const keep=now+5000
  for(const e of entries){
   if(e.meshes&&e.score<740)e.keepUntil=keep
   e.arrivalDistance=Math.min(hypot(e.x-p.x,e.y-p.y),hypot(e.x-eye.x,e.y-eye.y))
  }
  // Rescore immediately, keeping the previous velocity sample bounded.
  last=-Infinity
 }
 update.stats=()=>entries.filter(e=>e.meshes).length+" / "+entries.length+" district tiles resident"
 return update
}

 function lodMaterial(mat,value,detail){
  const material=mat.clone()
  material.customProgramCacheKey=()=>mat.customProgramCacheKey()+(detail?'district-in':'district-out')
  material.onBeforeCompile=s=>{
   mat.onBeforeCompile(s)
   s.uniforms.detailMix=value
   s.fragmentShader='uniform float detailMix;\n'+s.fragmentShader.replace('void main() {',`void main() {
    float threshold=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    if(threshold ${detail?'>=':'<'} detailMix)discard;`)
  }
  return material
 }
