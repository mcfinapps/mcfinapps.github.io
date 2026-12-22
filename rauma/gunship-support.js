// Nightfall · assigned escorts and pickups, plus optional aid on defence.
// Paths are one-metre clearance checks baked from this sector, in map metres.
;(function(G){
'use strict'
const {Vector3:V,MathUtils:{clamp,smoothstep,smootherstep}}=THREE
const {min,max,sqrt,hypot,sin,cos,random,PI}=Math
const pick=xs=>xs[Math.floor(random()*xs.length)]
function line(coords){
 const pts=[]
 let span=0
 for(let j=0;j<coords.length;j+=2){
  const x=coords[j],y=coords[j+1],a=pts.at(-1)
  if(a){
   const d=hypot(x-a.x,y-a.y)
   if(d<.02)continue
   span+=d
  }
  pts.push({x,y,d:span})
 }
 function at(out,s){
  let j=1
  const d=clamp(s,0,span)
  while(j<pts.length-1&&pts[j].d<d)j++
  const a=pts[j-1],b=pts[j],h=(d-a.d)/(b.d-a.d)
  return out.set(a.x+(b.x-a.x)*h,a.y+(b.y-a.y)*h,0)
 }
 return {pts,span,at}
}
// One stop partway along the street. Preserve the van's heading when
// leaving the stop, and vary which end of the road it arrives from.
function street([road,walk],reverse){
 const coords=road.slice()
 if(reverse)for(let a=0,b=coords.length-2;a<b;a+=2,b-=2){
  const x=coords[a],y=coords[a+1]
  coords[a]=coords[b];coords[a+1]=coords[b+1];coords[b]=x;coords[b+1]=y
 }
 const drive=line(coords)
 let near=Infinity,stop=0
 for(const p of drive.pts){
  const d=(p.x-walk[0])**2+(p.y-walk[1])**2
  if(d<near){near=d;stop=p.d}
 }
 return {drive,stop,path:line(walk)}
}
function offer(game,shelters){
 const {tour,siteIndex:index}=game
 if(game.site?.order?.plan)return game.site.order.plan
 if(game.site?.story||game.site?.order?.black||!tour)return null
 if(tour.detail?.index===index)return tour.detail.plan
 const previous=tour.lastDetail
 const gap=previous?tour.secured-previous.sector:tour.secured+1
 const detail=tour.detail={index,plan:null}
 // First deployment can have support. Then leave at least one quiet
 // sector. A long dry spell increases the chance on the next defence.
 if(previous&&gap<2||random()>(gap>=6?.9:gap>=4?.43:.24))return null
 const choices=[]
 for(const sh of shelters){
  const lanes=G.lanes[sh.id]
  if(!lanes||!sh.left)continue
  for(const kind of ['van','foot','air','para']){
   const paths=lanes[kind==='para'?'air':kind]
   if(!paths.length||kind==='van'&&sh.left<4)continue
   const weight=(kind==='van'?3:1)*(previous?.kind===kind?.24:1)
   choices.push({kind,id:sh.id,lane:pick(paths),rank:-Math.log(1-random())/weight})
  }
 }
 if(!choices.length)return null
 const plan=choices.sort((a,b)=>a.rank-b.rank)[0]
 plan.wave=2+Math.floor(random()*max(1,game.stats.stages.length-2))
 plan.delay=3.7+random()*5.6;plan.reverse=random()<.5
 plan.count=3+Math.floor(random()*3)
 tour.lastDetail={sector:tour.secured,kind:plan.kind}
 return detail.plan=plan
}
G.support=function(game,radio){
 const {world}=game
 const art=G.rescue(game)
 const a=new V(),b=new V(),tmp=new V()
 let op=null,plan=null,nextWarning=0,reserved=null
 // Hold the entire incoming corridor while the team is active, including
 // the seconds before the first person is visible and both legs of a van.
 // Samples are at most 12 m apart and include both ends of each segment.
 function reserve(wave){
  if(!plan||plan.wave!==wave)return 0
  const road=plan.kind==='van'||plan.kind==='convoy'
  const lanes=road?plan.lane:[plan.lane]
  const points=[]
  for(const coords of lanes){
   const path=line(coords)
   for(let t=0;t<path.span;t+=12)points.push(path.at(new V(),t))
   points.push(path.at(new V(),path.span))
  }
  reserved={points,l:min(...points.map(p=>p.x))-94,r:max(...points.map(p=>p.x))+94,
   b:min(...points.map(p=>p.y))-94,t:max(...points.map(p=>p.y))+94}
  // The operator sees and hears the team before the first group moves.
  return plan.delay+(game.site.story?.id==='M03'?8:plan.kind==='foot'?6:4.5)
 }
 function clearOfTeam(x,y){
  const b=reserved
  if(b&&x>b.l&&x<b.r&&y>b.b&&y<b.t){
   for(const p of b.points)if((x-p.x)**2+(y-p.y)**2<94**2)return false
  }
  if(!op)return true
  const unsafe=u=>u?.hp>0&&(u.p.x-x)**2+(u.p.y-y)**2<90**2
  if(unsafe(op.van)||unsafe(op.lead)||unsafe(op.ship))return false
  for(const u of op.unit)if(u.phase!=='wait'&&u.phase!=='done'&&unsafe(u))return false
  return true
 }
 function clear(){
  plan=op=reserved=null;nextWarning=0;art.clear()
 }
 function arm(shelters){
  plan=offer(game,shelters)
  if(plan?.required)game.stats.assignment={needed:game.site.order.need,done:0,state:'inbound',step:0,log:[]}
 }
 function objective(){return G.orders.phase(game.site?.order,game.stats.assignment?.step)}
 function handover(){
  const task=game.stats.assignment
  if(!task||task.state!=='handoff')return
  const next=game.site.order.legs[++task.step]
  task.state='inbound';task.done=0;task.needed=next.need;plan=next.plan
  game.notice('Phase 2   /   Airlift at '+next.where+'   /   Wave '+next.wave,3.8)
 }
 function tell(key,urgent=false){
  radio.support(key,urgent)
 }
 function alarm(key){
  if(game.t<nextWarning)return
  nextWarning=game.t+6
  tell(key,true)
 }
 function pose(actor,path,d,lateral,reverse=false){
  const p=path.at(actor.p,d)
  const span=actor.van?3.7:1.55
  path.at(a,d-span);path.at(b,d+span)
  const facing=Math.atan2(b.y-a.y,b.x-a.x)
  actor.face=facing+(reverse?PI:0)
  if(lateral){
   const x=p.x-lateral*sin(facing),y=p.y+lateral*cos(facing)
   const nav=game.swarm.nav,k=nav.id(x,y)
   if(nav.grid[k]===2&&nav.valid(x,y)){p.x=x;p.y=y}
  }
  p.z=world.floor(p.x,p.y)+.07
  return p
 }
 function start(shelter){
  const {kind,lane,reverse}=plan
  const lift=kind==='lift',convoy=kind==='convoy',road=kind==='van'||convoy
  const med=road||lift
  const route=road?street(lane,reverse):{path:line(lane)}
  const n=med?min(shelter.left-1,lift?4:6,max(plan.required?3:2,Math.round(shelter.left*.36))):plan.count
  const event=op={kind,med,lift,convoy,required:plan.required,sh:shelter,...route,n,age:0,t:0,tag:'',arrived:0,fallen:0,
   loaded:0,wounded:0,called:false,going:false,end:0,unit:[],origin:new V(),threat:0}
  const {path}=event
  const first=path.at(event.origin,0)
  first.z=world.floor(first.x,first.y)
  event.heading=path.at(tmp,min(12,path.span)).sub(first).setZ(0).normalize()
  if(event.required)game.stats.assignment.state='active'
  game.recorder?.event('start',shelter,{kind,n})
  if(road){
   if(convoy){
    event.gap=min(18,(route.drive.span-route.stop)*.25)
    event.lead={p:new V(),hp:1,face:0,van:true,escort:true}
    pose(event.lead,route.drive,event.gap,0)
   }
   event.van={p:new V(),hp:1,face:0,van:true}
   pose(event.van,route.drive,0,0)
   event.moveSeconds=route.stop/10.5+1.45
  }else if(kind==='air'||lift){
   event.ship={p:first.clone(),hp:1,bird:true,face:Math.atan2(event.heading.y,event.heading.x)}
   if(lift)event.moveSeconds=7.8
  }
  for(let i=0;i<n;i++){
   const wounded=med&&i<shelter.wounded
   const side=i%2?-1:1
   const u={index:i,p:new V(),face:0,side,hp:1,wounded,phase:'wait',stride:random()*6,
    start:med?i*(lift?1.12:.88):kind==='foot'?i*.72:kind==='para'?i*.62:6.7+Math.floor(i/2)*1.14,
    speed:(med?wounded?1.93:3.34:4.65)*(.94+random()*.09),d:med?path.span:0}
   event.unit.push(u)
  }
  plan=null
  const key={van:'medIn',air:'airIn',foot:'footIn',para:'paraIn',lift:'liftIn',convoy:'convoyIn'}[kind]
  tell(key)
  art.start(event)
 }
 function result(n){
  const task=game.stats.assignment
  if(!task)return
  task.done=n;task.log[task.step]=n
  game.recorder?.event('result',op?.sh||game.swarm.shelters[objective().goal],{n,kind:objective().plan.kind,need:task.needed})
  task.state=n<task.needed?'failed':game.site.order.legs?.[task.step+1]?'handoff':'complete'
 }
 function finish(key){
  if(op.end)return
  op.end=2.3;op.result=key
  if(op.required){
   result(op.med?op.evacuated||0:op.arrived)
   if(game.stats.assignment.state==='complete')op.follow=op.med?'returnHold':'insideHold'
   if(key==='reliefLost')key='reliefFailed'
  }
  tell(key)
 }
 function label(){
  if(!op)return ''
  const {med,van,going,sh,n,loaded,arrived,fallen,kind,end,result}=op
  if(end&&op.required&&game.stats.assignment.state==='handoff')return 'PHASE 1 CLEAR  /  '+(op.med?op.evacuated+' SAFE':arrived+' INSIDE')
  if(end&&op.required)return game.stats.assignment.state==='complete'?G.orders.holdLine(game):'OBJECTIVE FAILED'
  if(end)return ({
   medSafe:'RESCUE ONE  /  '+loaded+' SAFE',medLost:'RESCUE ONE  /  LOST',
   supportAbort:'PICKUP ABORTED',reliefSafe:'RELIEF  /  +'+arrived+' INSIDE',
   reliefSome:'RELIEF  /  +'+arrived+' INSIDE',reliefLost:'RELIEF TEAM LOST',teamAbort:'RELIEF RECALLED'
  })[result]
  if(op.lift)return 'AIR RESCUE  /  '+(!op.ship.hp?'DOWN':going?'DEPARTING':op.loading?'HOISTING':'TO '+sh.name.toUpperCase())+'  '+loaded+'/'+n
  if(med)return (op.convoy?'CONVOY  /  ':'RESCUE ONE  /  ')+(van.hp<=0?'TAKING COVER':going?'OUTBOUND':op.loading?'LOADING':'TO '+sh.name.toUpperCase())+'  '+loaded+'/'+n
  const unit=kind==='para'?'CHUTES':kind==='air'&&op.t<7?'BLACK HAWK':'RELIEF'
  return unit+'  /  '+sh.name.toUpperCase()+'  '+(n-fallen-arrived)+' MOVING'
 }
 // The shelter count changes at the door, never at the spawn point.
 // In transit, evacuees remain at risk until the vehicle leaves.
 function boarding(u){
  const sh=op.sh,s=game.stats
  if(sh.left<=1){u.phase='skip';return}
  sh.left--;s.people--;s.inTransfer++
  game.recorder?.event('board',sh,{kind:op.kind})
  if(u.wounded)sh.wounded=max(0,sh.wounded-1)
  sh.wounded=min(sh.wounded,sh.left)
  u.phase='walk'
 }
 function lose(u,friendly,agent){
  if(u.phase==='dead')return
  const stats=game.stats
  if(op.med){
   stats.inTransfer--;stats.lost++
   if(friendly){stats.friendly++;op.sh.friendly++}
   if(u.phase==='aboard')op.loaded--
   if(u===op.rider)op.rider=null
  }else{
   stats.teamLost++
   if(friendly)stats.teamFriendly++
  }
  game.recorder?.event('team',op.sh,{kind:op.kind,phase:u.phase,friendly,source:G.debrief.source(agent)})
  u.phase='dead';op.fallen++
  if(friendly)game.hitFlash=.75
 }
 function deliver(u){
  const s=game.stats,sh=op.sh
  u.phase='inside';op.arrived++
  sh.left++;s.people++
  if(op.med){
   s.inTransfer--;if(u.wounded)sh.wounded++
  }else{
   sh.start++;sh.backup++;s.start++;s.reinforced++
   game.recorder?.event('relief',sh,{kind:op.kind})
  }
 }
 function destroy(friendly,agent){
  game.recorder?.event('vehicle',op.sh,{kind:op.kind,friendly,source:G.debrief.source(agent)})
  const v=op.lift?op.ship:op.van
  v.hp=0;v.disabled=true;v.visible=false
  op.ropes=false;op.rider=null
  game.fx.burst(v.p,4.2,false,1)
  game.fx.ignite(v.p.clone(),2.4,8)
  game.groundSound(v.p,'fracture','debris_metal',game.pan(v.p))
  for(const u of op.unit){
   if(u.phase==='aboard')lose(u,friendly,agent)
   else if(u.phase==='walk'||u.phase==='winch'){
    u.returning=true;u.phase='walk'
   }
   else if(u.phase==='wait')u.phase='skip'
  }
  if(friendly)game.hitFlash=.75
  tell(op.lift?'liftLost':op.convoy?'convoyLost':'medLost',true)
 }
 function harm(u,amount,friendly,agent){
  if(u.hp<=0||op.end)return
  u.hp=max(0,u.hp-amount)
  if(friendly)alarm(u.escort?'friendlyEscort':u.bird?'friendlyBird':u.van?'friendlyVan':'friendlyHit')
  if(!u.hp){
   if(u.escort){
    game.fx.burst(u.p,3.8,false,1)
    game.fx.ignite(u.p.clone(),1.7,7)
    game.groundSound(u.p,'fracture','debris_metal',game.pan(u.p))
    if(!friendly)tell('escortLost')
   }else if(u.van||u.bird)destroy(friendly,agent)
   else lose(u,friendly,agent)
  }
 }
 // The objective ends at the checked line. The vehicles keep rolling
 // independently of the radio cue and the next objective. Extend only
 // over connected road cells with room for both sides of the hull.
 // Once the lift is credited, the aircraft keeps flying independently
 // of the assignment timer. Only the renderer follows it from here.
 let departing=null,flightArt=null
 const view=new THREE.Frustum(),vp=new THREE.Matrix4(),rotors=new THREE.Sphere(new V(),14)
 function flyOut(r){
  departing={ship:{...r.ship,p:r.ship.p.clone()},age:r.age,heading:r.heading.clone(),unit:[],unseen:0}
  r.ship.visible=false
  flightArt??=G.rescue(game)
  art.clear()
  flightArt.render(departing)
 }
 function coastLift(dt){
  const r=departing
  if(!r)return
  const s=r.ship,camera=game.env.camera
  r.age+=dt
  s.p.addScaledVector(r.heading,420/6.6*dt)
  s.p.z+=4*dt
  s.roll*=Math.exp(-dt*2);s.pitch=.045+(s.pitch-.045)*Math.exp(-dt*2)
  rotors.center.copy(s.p)
  if(camera?.projectionMatrix&&view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)).intersectsSphere(rotors))r.unseen=0
  else if((r.unseen+=dt)>.8){
   departing=null;flightArt.clear();return
  }
  flightArt.render(r)
 }
 let outbound=null,train=null
 function withdraw(){
  departing=null;flightArt?.clear()
  outbound=null;train?.clear()
 }
 function onward(path){
  const nav=game.swarm?.nav
  if(!nav?.grid||!nav.valid||!path?.pts?.length)return path
  const p=path.at(new V(),path.span),q=path.at(new V(),path.span-5)
  let angle=Math.atan2(p.y-q.y,p.x-q.x)
  const coords=path.pts.flatMap(k=>[k.x,k.y])
  function road(x,y){return nav.valid(x,y)&&nav.grid[nav.id(x,y)]===2}
  const bends=[0,.12,-.12,.26,-.26,.42,-.42]
  for(let k=0;k<23;k++){
   let step=null
   for(const turn of bends){
    const c=cos(angle+turn),s=sin(angle+turn)
    let ok=true
    for(let i=1;i<=5;i++){
     const x=p.x+c*i,y=p.y+s*i
     if(!road(x,y)||!road(x+s*1.6,y-c*1.6)||!road(x-s*1.6,y+c*1.6)){ok=false;break}
    }
    if(ok){step=turn;break}
   }
   if(step===null)break
   angle+=step;p.x+=5*cos(angle);p.y+=5*sin(angle)
   coords.push(p.x,p.y)
  }
  return coords.length===path.pts.length*2?path:line(coords)
 }
 function handoff(r,path=r.drive,gap=r.gap||0,speed=11){
  if(!r.van?.hp||!path)return
  const copy=u=>u?.hp?{...u,p:u.p.clone()}:null
  const drive=onward(path)
  outbound={age:max(1,r.age),bus:r.bus,unit:[],van:copy(r.van),lead:copy(r.lead),gap,drive,
   d:path.span-gap,pace:speed,unseen:0,parked:drive===path,loading:drive===path}
  train??=G.rescue(game)
  art.clear()
  train.render(outbound)
 }
 function coast(dt){
  coastLift(dt)
  const r=outbound
  if(!r)return
  const camera=game.env.camera
  const seen=u=>{
   if(!u||!camera)return false
   tmp.copy(u.p);tmp.z+=1.55;tmp.project(camera)
   return Math.abs(tmp.z)<=1&&Math.abs(tmp.x)<1.17&&Math.abs(tmp.y)<1.17
  }
  if(seen(r.van)||seen(r.lead))r.unseen=0
  else if((r.unseen+=dt)>6){outbound=null;train.clear();return}
  r.age+=dt
  if(!r.parked){
   const left=r.drive.span-r.gap-r.d
   const speed=min(r.pace,Math.sqrt(max(0,left)*6.8))
   r.d+=min(left,speed*dt)
   roadPosition(r,r.d)
   r.parked=left<.06;r.loading=speed<4
  }
  train.render(r)
 }
 function departSafe(r){
  for(const u of r.unit)if(u.phase==='aboard')u.phase='safe'
  game.stats.inTransfer-=r.loaded;game.stats.rescued+=r.loaded
  r.sh.saved+=r.loaded;r.evacuated=r.loaded
  game.recorder?.event('safe',r.sh,{kind:r.kind,n:r.loaded})
  if(r.lift)flyOut(r)
  else handoff(r,r.drive,r.gap||0,(r.drive.span-(r.gap||0)-r.stop)/(.87*r.moveSeconds))
  finish(r.lift?'liftSafe':r.convoy?'convoySafe':'medSafe')
 }
 function roadPosition(r,d){
  pose(r.van,r.drive,d,0)
  if(r.lead?.hp>0)pose(r.lead,r.drive,d+r.gap,0)
 }
 function vehicle(dt){
  const r=op,{sh,drive,stop,van}=r
  if(!van.hp)return
  if(!sh.left&&!r.going&&!r.loaded&&!game.stats.inTransfer){
   finish('supportAbort');return
  }
  if(!r.loading&&!r.going){
   // Integrate a linear deceleration over the last part of the approach.
   const k=clamp(r.t/r.moveSeconds,0,1),t=k<.74?k:.87-.5*(1-k)**2/.26
   roadPosition(r,stop*t/.87)
   if(k>=1){
    r.loading=true;r.t=0
    tell(r.convoy?'convoyStop':sh.wounded?'medWounded':'medAtDoor')
   }
  }else if(r.going){
   const k=clamp(r.t/r.moveSeconds,0,1),t=k<.26?.5*k*k/.26:k-.13
   roadPosition(r,stop+(drive.span-(r.gap||0)-stop)*t/.87)
   if(k>=1)departSafe(r)
  }
 }
 // The survivors remain exposed on the walk and the hoist. The drop-off
 // count changes only when the aircraft has climbed back out of the sector.
 function airlift(r){
  const {ship,origin,heading,age}=r
  if(ship.disabled)return
  if(!r.sh.left&&!r.going&&!r.loaded&&!game.stats.inTransfer){finish('liftEmpty');return}
  const a=1-smootherstep(age,0,r.moveSeconds)
  const b=r.going?min(1,r.t/6.6):0,climb=smootherstep(b,0,1)
  const side=32*(a*a-climb*climb)
  ship.p.copy(origin).addScaledVector(heading,210*(b*b-a*a))
  ship.p.x-=heading.y*side;ship.p.y+=heading.x*side
  ship.p.z=origin.z+10.5+(a+climb)*76+.14*sin(age*1.6)
  ship.pitch=(b-a)*.11;ship.visible=true
  ship.roll=.072*(a-b)
  if(!r.loading&&!r.going&&age>=r.moveSeconds){
   r.loading=true;r.t=0;tell('liftHover')
  }
  r.ropes=r.loading
  if(r.going&&r.t>=6.6)departSafe(r)
 }
 function winch(r,u){
  u.ride+=r.dt
  const q=smootherstep(u.ride,0,2.4)
  const {heading,ship,origin}=r
  const side=1.77+.12*sin(4*q)
  const scale=smoothstep(q,0,.2)
  u.p.x=u.hook.x+scale*(ship.p.x-heading.y*side-u.hook.x)
  u.p.y=u.hook.y+scale*(ship.p.y+heading.x*side-u.hook.y)
  u.p.z=origin.z+.06+(ship.p.z-origin.z-1.22)*q
  if(q>=1){
   u.phase='aboard';r.loaded++;r.rider=null
  }
 }
 function rotor(){
  const {ship,heading,origin,t}=op
  const approach=1-smootherstep(t,0,6.65),exit=smootherstep(t,11,18)
  ship.p.copy(origin).addScaledVector(heading,-approach*226+exit*260)
  ship.p.z=origin.z+18+approach*61+exit*67+.28*sin(t*1.95)
  // Hold the aircraft above the street, separate from the moving team.
  ship.pitch=(exit-approach)*.095
  ship.visible=t<18
  if(t>6&&t<=11&&!op.ropes){op.ropes=true;tell('ropes')}
  if(t>11)op.ropes=false
 }
 function ground(u,t){
  const {kind,path,sh,med}=op
  if(t<0||u.phase==='skip'||u.phase==='inside'||u.phase==='aboard'||u.phase==='dead'||u.phase==='safe')return
  if(u.phase==='wait'){
   if(med){
    boarding(u)
    if(u.phase==='skip')return
   }else u.phase=kind==='foot'?'walk':'drop'
  }
  if(u.phase==='drop'){
   const para=kind==='para',duration=para?6.6:1.52
   const q=clamp(t/duration,0,1)
   const offset=para?(u.index-0.5*(op.n-1))*3.95:u.side*1.76
   const p=pose(u,path,0,0)
   const shift=para?18*(1-q)**1.5:0
   p.x-=op.heading.x*shift+op.heading.y*offset
   p.y+=op.heading.x*offset-op.heading.y*shift
   const z=world.floor(p.x,p.y)
   p.z=z+.07+(para?43:16.5)*(1-q)
   u.canopy=para
   if(q<1)return
   u.phase='walk';u.canopy=false
   u.land=p.clone()
   if(!op.called){op.called=true;tell('landed')}
  }
  if(u.phase==='winch'){winch(op,u);return}
  if(u.phase!=='walk')return
  if(u.downed>0){u.downed=Math.max(0,u.downed-op.dt);return}
  if(!sh.left&&u.returning){lose(u,false);return}
  const pull=med&&!u.returning
  const speed=u.speed*(u.hurt>0?.59:1)
  const before=u.d
  u.d+=op.dt*speed*(pull?-1:1)
  if(pull&&op.lift){
   let ahead=0
   for(const v of op.unit)if(v.index<u.index&&(v.phase==='walk'||v.phase==='winch'))ahead++
   u.d=max(ahead*1.72,u.d)
  }
  u.stride+=Math.abs(before-u.d)*2.88
  const p=pose(u,path,u.d,u.side*.68*min(1,u.d/2),pull)
  if(u.land&&u.d<8)p.lerp(u.land,1-smoothstep(u.d,0,8))
  if(pull&&u.d<=0){
   if(op.lift){
    if(op.rider)return
    op.rider=u;u.phase='winch';u.ride=0;u.hook=u.p.clone()
    if(!op.called){op.called=true;tell('liftCable')}
   }else{u.phase='aboard';op.loaded++}
   if(u.wounded)op.wounded++
  }else if(!pull&&u.d>=path.span)deliver(u)
 }
 function tick(dt,elapsed,shelters){
  // A required team is the only possible source of reinforcements.
  // Don't let the operator fight another wave for an impossible pickup.
  // An active relief team can still rebuild the count before handover.
  const due=plan&&game.stats.wave>=plan.wave&&elapsed>=plan.delay
  if(plan&&(due||plan.required&&!op)){
   const sh=shelters.find(s=>s.id===plan.id)
   const minLeft=plan.kind==='van'?4:plan.required&&objective().move?objective().need+1:1
   if(sh&&sh.left>=minLeft){if(due)start(sh)}
   else{
    reserved=null
    if(plan.required){
     game.recorder?.event('blocked',sh,{kind:plan.kind,minimum:minLeft})
     result(0);tell('routeAbort',true)
    }
    plan=null
   }
  }
  if(!op)return
  const r=op
  r.dt=dt;r.age+=dt;r.t+=dt;r.threat=max(0,r.threat-dt)
  if(r.end){
   if((r.end-=dt)<=0){
    if(r.follow&&game.stats.wave<game.stats.stages.length)tell(r.follow)
    clear();handover();return
   }
   if(!r.evacuated)art.render(r,dt)
   return
  }
  if(r.lift)airlift(r)
  else if(r.med)vehicle(dt)
  else if(!r.sh.left)finish('teamAbort')
  else if(r.ship)rotor()
  if(!r.end&&(!r.med||r.loading||r.van?.disabled||r.ship?.disabled)){
   let done=true
   for(const u of r.unit){
    u.hurt=max(0,(u.hurt||0)-dt)
    ground(u,r.t-u.start)
    if(u.phase==='wait'||u.phase==='walk'||u.phase==='drop'||u.phase==='winch')done=false
   }
   if(done){
    if(!r.med)finish(r.arrived===r.n?'reliefSafe':r.arrived?'reliefSome':'reliefLost')
    else if(r.van?.disabled||r.ship?.disabled){
     r.end=2;r.result=r.lift?'liftLost':r.convoy?'convoyLost':'medLost'
     if(r.required)result(0)
    }
    else if(!r.loaded)finish(r.lift?'liftEmpty':r.convoy?'convoyEmpty':'supportAbort')
    else if(!r.going){
     r.t=0;r.loading=false;r.ropes=false;r.going=true
     game.recorder?.event('depart',r.sh,{kind:r.kind,n:r.loaded})
     if(!r.lift)r.moveSeconds=(r.drive.span-(r.gap||0)-r.stop)/11+1.25
     tell(r.lift?'liftAway':r.convoy?'convoyAway':'medAway')
    }
   }
  }
  if(!r.evacuated)art.render(r,dt)
 }

 // Use the ordinary walker animation and blast rules when a nearby
 // attacker peels off its route. Sight lines cannot cut a building corner.
 function intercept(m,dt,nav){
  if(!op||op.end||m.atDoor||m.type===8||m.jump||m.bank||m.wade>.02)return false
  let nearest=op.required?13**2:64,target
  const p=m.p
  function consider(u){
   const dx=u.p.x-p.x,dy=u.p.y-p.y,d=dx*dx+dy*dy
   if(d<nearest&&Math.abs(u.p.z-p.z)<3&&nav.line(p.x,p.y,u.p.x,u.p.y)){
    nearest=d;target=u
   }
  }
  if(op.van?.hp>0)consider(op.van)
  if(op.lead?.hp>0)consider(op.lead)
  for(const u of op.unit)if(u.phase==='walk')consider(u)
  if(!target)return false
  const reach=target.van?3.28:1.55,d=sqrt(nearest)
  const dx=target.p.x-p.x,dy=target.p.y-p.y
  const alpha=clamp(1-Math.exp(-dt*11),0,1)
  const scale=d>reach?min(m.speed,(d-reach+.15)/dt)/d:0
  m.vx+=alpha*(dx*scale-m.vx);m.vy+=alpha*(dy*scale-m.vy)
  const x=p.x+m.vx*dt,y=p.y+m.vy*dt
  if(nav.valid(x,y)&&nav.grid[nav.id(x,y)]!==3){
   p.set(x,y,game.swarm.floor(x,y)+.05)
  }
  m.face=Math.atan2(dy,dx)
  G.footfall(m,dt*hypot(m.vx,m.vy))
  m.refresh=0
  if(d<reach+.12){
   target.hurt=.32;op.threat=1.6
   if(game.t>=nextWarning&&op.age>2){
    nextWarning=game.t+9
    tell(op.lift?'liftThreat':op.convoy?'convoyThreat':op.med?'medThreat':'reliefThreat')
   }
   const power=m.type===4?2:m.type===1||m.type===9?1.26:1
   harm(target,dt*power*(target.van?.067:.39),false,m.type===0?'Walker':m.type)
  }
  return true
 }
 function clearance(p){
  let d=Infinity
  if(op&&!op.end){
   if(op.van?.hp>0)d=op.van.p.distanceTo(p)-2.5
   if(op.lead?.hp>0)d=min(d,op.lead.p.distanceTo(p)-2.5)
   if(op.lift&&op.ship?.hp>0)d=min(d,op.ship.p.distanceTo(p)-4)
   for(const u of op.unit)if(u.phase==='walk'||u.phase==='drop'||u.phase==='winch')d=min(d,u.p.distanceTo(p)-.5)
  }
  return d
 }
 const closeRange=[3.2,11,26]
 const strengthAt=(d,i)=>1-smoothstep(d,.68,[2.32,8.1,21][i])
 const unitGap=(u,p)=>max(0,u.p.distanceTo(p)-(u.bird?3.5:u.van?1.88:.46))
 function exposure(p,i){
  if(!op||op.end)return 0
  let d=Infinity
  if(op.van?.hp>0)d=unitGap(op.van,p)
  if(op.lead?.hp>0)d=min(d,unitGap(op.lead,p))
  if(op.lift&&op.ship?.hp>0)d=min(d,unitGap(op.ship,p))
  for(const u of op.unit)if(u.phase==='walk'||u.phase==='drop'||u.phase==='winch')d=min(d,unitGap(u,p))
  return strengthAt(d,i)>.023?2:d<closeRange[i]?1:0
 }
 // Affected at the same instant as the expanding wave reaches the unit.
 // Each front has its own hit set, including secondary fuel explosions.
 function blast(f,radius){
  if(!op||op.end)return
  const i=f.i
  function hit(u){
   if(f.seen.has(u))return
   const d=unitGap(u,f.p)
   if(d>radius)return
   f.seen.add(u)
   if(f.fuel&&f.blocked(u.p))return
   const strength=strengthAt(d,i)
   if(f.fuel){
    const t=Math.max(0,1-d/f.r),person=!u.van&&!u.bird
    if(person&&u.phase==='walk')u.downed=Math.max(u.downed||0,1.3+2*t)
    harm(u,(person?2.16:.42)*t,true,'Tank fire')
    u.hurt=.38;op.threat=1.6;f.unsafe=true
    return
   }
   if(strength>.023){
    const amount=(u.van||u.bird?[.082,.46,1.44]:[.67,1.21,1.58])[i]*strength*f.scale*(f.w?.force??1)
    if(f.trace)G.merit.friendly(f.trace)
    harm(u,amount,!f.secondary,f.secondary?'Volatile':G.debrief?.gun(i))
    if(!f.secondary)f.unsafe=true
    u.hurt=.38;op.threat=1.6
   }else if(!f.secondary&&d<closeRange[i]&&game.t>=nextWarning){
    alarm('friendlyNear');f.unsafe=true
   }
  }
  if(op.van?.hp>0)hit(op.van)
  if(op.lead?.hp>0)hit(op.lead)
  if(op.lift&&op.ship?.hp>0)hit(op.ship)
  for(const u of op.unit)if(u.phase==='walk'||u.phase==='drop'||u.phase==='winch')hit(u)
 }
 function raidHit(target,power){
  if(!op||target!==op.van&&target!==op.lead)return
  op.threat=2.2
  harm(target,power/110,false,'Bandits')
 }
 return {raidHit,coast,handoff,withdraw,reserve,clearOfTeam,prepare:art.prepare,column:art.render,get objective(){return objective()},get current(){return op},get active(){return !!op},arm,clear,tick,intercept,blast,label,clearance,exposure}
}
G.support.offer=offer
G.support.street=street
})(window.Nightfall ||= {})
