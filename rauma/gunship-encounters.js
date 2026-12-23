// Open World patrols and scripted columns share people, vehicles and
// hit detection. Only the free patrol director awards encounter credits.
;(function(G){
'use strict'
const {abs,min,max,hypot,sin,cos,atan2,exp,random,floor}=Math
const {Vector3:V,MathUtils:{clamp}}=THREE
let roads,walks
function road(raw){
 const d=[0]
 for(let j=2;j<raw.length;j+=2)d.push(d.at(-1)+hypot(raw[j]-raw[j-2],raw[j+1]-raw[j-1]))
 return {raw,d,length:d.at(-1)}
}
function at(r,s,p){
 const {raw,d}=r
 let a=0,b=d.length-1
 while(b-a>1){
  const k=(a+b)>>1
  if(s<d[k])b=k
  else a=k
 }
 const t=clamp((s-d[a])/(d[b]-d[a]),0,1),k=2*a
 return p.set(raw[k]+(raw[k+2]-raw[k])*t,raw[k+1]+(raw[k+3]-raw[k+1])*t,0)
}
// Prefer a straight stretch for a roadblock. No moving vehicles on a
// footpath, and no fabricated shortcut across a harbour or river.
function choose(base,used,initial,truck){
 roads??=G.roads.map(road)
 if(!truck)walks??=G.blocks.filter(a=>a.length>=7).map(a=>road(a.slice(1).concat(a.slice(1,3)))).filter(r=>r.length>=181)
 const choices=[],a=new V(),b=new V(),p=new V()
 const reach=initial?325:510,span=truck?162:84
 for(const route of truck?roads:walks){
  if(used.includes(route))continue
  let best=null,low=Infinity
  const {raw,d}=route
  for(let i=1;i<d.length;i++){
   const x=raw[2*i-2],y=raw[2*i-1],len=d[i]-d[i-1]
   if(abs(x-base.x)>reach+len||abs(y-base.y)>reach+len)continue
   const t=((base.x-x)*(raw[i*2]-x)+(base.y-y)*(raw[i*2+1]-y))/len
   const s=clamp(d[i-1]+clamp(t,0,len),span,route.length-span)
   at(route,s,p)
   const gap=hypot(base.x-p.x,base.y-p.y)
   if(gap>reach||gap>low)continue
   at(route,s-36,a);at(route,s+36,b)
   const bend=72-a.distanceTo(b)
   if(bend>14)continue
   const cost=gap+bend*4
   if(cost<low){low=cost;best={route,s,cost}}
  }
  if(best){best.cost+=random()*114;choices.push(best)}
 }
 choices.sort((a,b)=>a.cost-b.cost)
 return choices
}
function team(label,sign,start,pace){
 return {label,sign,cursor:start,pace,speed:pace,list:[]}
}
function unit(t,kind,delay,lateral,red=false){
 const vehicle=kind==='truck'||kind==='pickup'||kind==='van'
 const health=vehicle?(kind==='truck'?118:kind==='pickup'?82:110):kind==='looter'?15:kind==='raider'?20:24
 const u={p:new V(),face:0,red,kind,vehicle,delay,lateral,hp:health,max:health,
  stride:random()*6.28,variant:floor(random()*7),hurt:0,down:0,ready:.45+random()*2.2,flash:0,aim:0,index:t.list.length}
 t.list.push(u)
 return u
}
function build(plan,kind,risk,sign){
 const {route,s}=plan,recon=kind==='recon',civil=kind==='van'
 const civilian=civil||kind==='survivors',foot=recon||kind==='survivors'
 const crew=team(recon?'RECON':civilian?'SURVIVORS':'CONVOY',sign,s-sign*(foot?43:125),foot?1.62+random()*.5:6.8+random()*2.1)
 if(foot){
  const n=3+floor(random()*3)
  for(let i=0;i<n;i++)unit(crew,recon?'recon':'civilian',i*3.35,(i%2?.76:-.72)+random()*.23)
 }else if(civil)unit(crew,'van',0,0)
 else{
  // 3–4 relief vehicles, with a scout in the lead on longer roads.
  const n=random()<.5?3:4
  for(let i=0;i<n;i++)unit(crew,'truck',i*13.8,0)
 }
 const gang=team(risk==='gang'?'BANDITS':'LOOTERS',-sign,s+sign*(risk==='gang'?126:58),risk==='gang'?6.6:1.55)
 if(risk==='gang'){
  unit(gang,'pickup',0,-.08,true)
  if(random()<.36)unit(gang,'pickup',14.2,.11,true)
 }else if(risk==='looters'){
  const n=2+floor(random()*3)
  for(let i=0;i<n;i++)unit(gang,'looter',i*3.9,(i%2?1:-1)*(.48+random()*.44),true)
 }
 return {route,s,kind,risk,crew,gang,units:crew.list.concat(gang.list),age:0,threat:0,assists:0,loss:0,fire:0,
  nextSound:0,announced:false,stolen:false,paid:false,end:0,quiet:0}
}
G.encounters=function(game,radio,kill){
 const {env,world,fx}=game,rig=G.rescue(game,true)
 const a=new V(),b=new V(),q=new V(),target=new V(),tip=new V()
 let op=null,wait=0,probeIn=0,lastX=0,lastY=0,nextAlarm=0,nextTransmission=-Infinity
 const recent=[],deck=[]
 // Only unassigned traffic joins the patrol after Flight 15. Story and
 // side mission crews are attached independently by assign().
 let traffic=false
 // Ground progress is independent of animation frame rate. Short lateral
 // offsets stay within the checked width even on a ninety-degree turn.
 function place(r,group,u,dt){
  const w=u.vehicle?2.45:.66,sign=group.sign,d=group.cursor-u.delay*sign
  at(r.route,d-w*sign,a);at(r.route,d+w*sign,b)
  at(r.route,d,q)
  const angle=atan2(b.y-a.y,b.x-a.x)+(u.escaping?Math.PI:0)
  if(u.vehicle){u.station=d;q.lerp(a.add(b).multiplyScalar(.5),.64)}
  const side=u.lateral+(u.vehicle?0:.18*sin(u.stride*.19))
  q.x-=sin(angle)*side;q.y+=cos(angle)*side
  q.z=world.floor(q.x,q.y)+.07
  u.p.copy(q)
  if(dt){
   const turn=angle-u.face
   u.face+=atan2(sin(turn),cos(turn))*(1-exp(-9*dt))
   u.stride+=dt*(abs(group.speed)+(u.jog||0))*3.25
  }else u.face=angle
 }
 function visible(p,margin=1.15){
  q.copy(p);q.z+=1.8
  q.project(env.camera)
  return q.z>=-1&&q.z<=1&&abs(q.x)<margin&&abs(q.y)<margin
 }
 function viable(r,mobs,initial){
  for(const t of [r.crew,r.gang])for(const u of t.list){
   place(r,t,u,0)
   if(world.wet(u.p.x,u.p.y)||!initial&&visible(u.p,1.18))return false
   if(mobs.some(m=>!m.gone&&m.p.distanceToSquared(u.p)<(u.vehicle?14:19)**2))return false
   if(game.rounds.some(f=>f.hit.p.distanceToSquared(u.p)<65**2))return false
  }
  return true
 }
 function begin(mobs,initial=false){
  if(op||!game.practice||game.patrol?.leg?.mission)return
  if(!deck.length){
   // A bag rather than independent rolls prevents long streaks of
   // identical convoys. Quiet journeys can still run into the infected.
   deck.push(['convoy','gang'],['recon','looters'],['van','looters'],['convoy','looters'],
    ['recon','quiet'],['convoy','quiet'],['van','gang'],['survivors','looters'])
   for(let j=deck.length-1;j>0;j--){
    const k=floor(random()*(j+1)),v=deck[j];deck[j]=deck[k];deck[k]=v
   }
  }
  while(recent.length&&game.t-recent[0].when>172)recent.shift()
  const [kind,risk]=deck.at(-1)
  const truck=kind==='convoy'||kind==='van'
  for(const walk of truck?[false,true]:[true,false]){
   const choices=choose(game.base,recent.map(q=>q.route),initial,!walk)
   for(const plan of choices.slice(0,22)){
    const sign=random()<.5?1:-1
    for(const dir of [sign,-sign]){
     const r=build(plan,walk&&truck?'recon':kind,walk&&risk==='gang'?'looters':risk,dir)
     if(!viable(r,mobs,initial))continue
     recent.push({route:plan.route,when:game.t})
     if(recent.length>4)recent.shift()
     op=r;nextAlarm=0;deck.pop()
     return
    }
   }
  }
 }
 function retire(){
  op=null;rig.clear()
 }
 function reset(mobs){
  retire();wait=0;probeIn=0;nextAlarm=0;recent.length=0
  traffic=game.campaign?.book.completed()>=15
  if(traffic)begin(mobs,true)
 }
 function leave(){if(op)op.end=op.end||1.45}
 function report(r,message,sec=3){
  if(game.practice&&!game.patrol?.leg?.mission&&
   (game.base.x-r.crew.list[0].p.x)**2+(game.base.y-r.crew.list[0].p.y)**2<435**2)game.notice(message,sec)
 }
 // A wreck remains a physical target. Measure the closest point of the
 // actual lane again as it skids. A sideways truck needs more clearance
 // than one parallel to the street.
 function lane(r,u){
  const {raw,d}=r.route
  let best=Infinity,angle=0
  for(let i=0,k=0;i<d.length-1;i++,k+=2){
   const x=u.p.x-raw[k],y=u.p.y-raw[k+1],dx=raw[k+2]-raw[k],dy=raw[k+3]-raw[k+1]
   const f=clamp((x*dx+y*dy)/max(.001,dx*dx+dy*dy),0,1)
   const gap=(x-dx*f)**2+(y-dy*f)**2
   if(gap<best){
    angle=atan2(dy,dx);best=gap;u.station=d[i]+f*(d[i+1]-d[i])
    u.side=y*cos(angle)-x*sin(angle)
   }
  }
  u.roadAngle=angle
  u.clearLane=best>(3.34+abs(sin(u.face-angle))*(u.kind==='pickup'?1.91:2.46))**2
 }
 function shove(r,u,p,energy,round,push=false){
  if(!u.vehicle)return
  lane(r,u)
  const c=cos(u.roadAngle),s=sin(u.roadAngle),dx=u.p.x-p.x,dy=u.p.y-p.y
  let side=abs(u.side)>.95?Math.sign(u.side):Math.sign(dy*c-dx*s)||((u.variant&1)?1:-1)
  const limit=world.streetWalls(u.p)
  const src=u.p.clone();src.z+=1.13
  const room=sign=>limit(src,u.roadAngle+sign*Math.PI*.5,19,1.64)
  if(abs(u.side)<1.2&&room(side)<6&&room(-side)>room(side))side*=-1
  const impulse=push?3.5:([3.25,8.2,13.8][round]||6)*clamp(Math.sqrt(energy/([21,45,103][round]||40)),.29,1.18)*(u.kind==='truck'?.76:1)
  const along=clamp((dx*c+dy*s)/3.2,-.54,.54),v=impulse*side
  const w=u.wreck??={roll:0,tilt:0,x:0,y:0,z:0,lift:0,spin:0,yaw:0}
  w.x=w.x*.39+impulse*along*c-v*s;w.y=w.y*.39+impulse*along*s+v*c
  w.z=push?0:max(0,w.z)+impulse*.56
  w.spin=push?0:-side*impulse*(.38+.015*(u.variant%5));w.yaw=push?0:v*(.038+.037*along)
  w.span=0;w.stop=false;w.age=0;w.push=push
  w.limit=limit(src,atan2(w.y,w.x),29,1.52)
 }
 function rollWreck(r,u,dt){
  const w=u.wreck
  if(!w||w.stop)return
  w.age+=dt
  const len=hypot(w.x,w.y),d=min(len*dt,max(0,w.limit-w.span))
  if(len>.01&&d>0){
   u.p.x+=w.x*d/len;u.p.y+=w.y*d/len;w.span+=d
  }
  const grounded=w.lift<=0&&w.z<=0
  const drag=exp(-dt*(grounded?(w.push?.93:3.85):.62))
  w.x*=drag;w.y*=drag
  w.z-=13.8*dt;w.lift+=dt*w.z
  if(w.lift<0){w.lift=0;w.z=w.z< -2?-w.z*.23:0}
  u.face+=dt*w.yaw;w.roll+=dt*w.spin
  w.tilt=.105*sin(w.age*7)*min(1,w.lift)
  if(!w.lift){
   const rest=Math.round(w.roll/Math.PI*2)*Math.PI*.5
   w.roll+=(rest-w.roll)*(1-exp(-8*dt))
   w.spin*=exp(-8*dt);w.yaw*=drag
   if(len<.1&&abs(w.spin)<.04&&w.z===0)w.stop=true
  }
  u.p.z=world.floor(u.p.x,u.p.y)+.07+w.lift
  lane(r,u)
  if(w.stop)fx.ignite(u.p,1.95,6,'scrap:'+u.p.x+':'+game.t,true)
 }
 // Pick a short, dry crawl to a wall or a clear shoulder. Each survivor
 // chooses separately. Keep the route back so nobody snaps to the road.
 function scatter(r,u,p){
  if(u.run||u.vehicle||u.down||!u.hp||u.p.distanceToSquared(p)>48**2||r.age<(u.duckUntil||0))return
  const origin=u.p.clone();origin.z+=1
  const room=world.streetWalls(origin),away=atan2(u.p.y-p.y,u.p.x-p.x)
  const side=u.index%2?1:-1
  let best=-Infinity,dest=u.p.clone(),entry=null
  function consider(angle,distance,bonus,door=null){
   const v=u.p.clone()
   let safe=true
   for(let j=1;j<=Math.ceil(distance);j++){
    const step=min(distance,j)
    v.x=origin.x+cos(angle)*step;v.y=origin.y+sin(angle)*step
    const z=world.floor(v.x,v.y)+.07
    if(!Number.isFinite(z)||abs(z-v.z)>1.1||world.wet(v.x,v.y)){safe=false;break}
    v.z=z
   }
   if(!safe||r.gang.list.some(o=>o!==u&&o.hp&&(o.run?.dest||o.p).distanceToSquared(v)<4**2))return
   const score=bonus-distance*.5+v.distanceTo(p)*.3+random()*2
   if(score>best){best=score;dest=v;entry=door}
  }
  function approach(o,bonus,door){
   const dx=o.x-origin.x,dy=o.y-origin.y,d=hypot(dx,dy),angle=atan2(dy,dx)
   if(room(origin,angle,d,0)>=d-(door?.55:.05))consider(angle,d,bonus,door)
  }
  for(const o of world.openings?.(origin,13)||[])approach(o,o.door?36:24,o)
  // Cars hide the silhouette but provide no additional blast resistance.
  for(const car of game.vehicles?.cover?.(u.p,13)||[])approach(car,28,null)
  for(const turn of [1.12,-1.12,.42,-.42,1.76,-1.76]){
   const angle=away+turn*side,reach=room(origin,angle,16,1.1)
   if(reach>=3)consider(angle,min(reach,6+random()*4),reach<=10?11:0)
  }
  u.prone=true
  u.run={home:u.p.clone(),dest,entry,wait:.12+random()*.32,hold:1.6+random()*2,returning:false}
  u.aim=u.flash=u.jog=0
 }
 function maneuver(r,u,dt){
  const run=u.run
  if((run.wait-=dt)>0)return
  const goal=run.returning?run.home:run.dest
  const dx=goal.x-u.p.x,dy=goal.y-u.p.y,d=hypot(dx,dy)
  if(d>.03){
   u.jog=run.returning?3.5:1.55
   const f=min(1,dt*u.jog/d)
   u.face=atan2(dy,dx);u.stride+=dt*u.jog*3.25
   u.p.x+=dx*f;u.p.y+=dy*f;u.p.z=world.floor(u.p.x,u.p.y)+.07
   return
  }
  u.jog=0
  if(run.returning){u.run=null;u.duckUntil=r.age+1.5}
  else{
   u.inside=!!run.entry&&!(world.structuralState?.(run.entry.id)?.loss>0)
   if((run.hold-=dt)<=0){u.inside=u.prone=false;run.returning=true}
  }
 }
 function blast(f,radius){
  if(!op||op.end||!game.practice&&!op.mission||f.sonic||f.doused)return
  const r=op
  if(!f.scattered&&!f.secondary&&!f.fuel){
   f.scattered=true
   for(const u of r.gang.list)scatter(r,u,f.p)
  }
  for(const u of r.units){
   if(u.safe||!u.hp&&!u.vehicle||f.seen.has(u))continue
   const gap=distance(u,f.p)
   if(gap>radius)continue
   f.seen.add(u)
   if(f.fuel&&f.blocked(u.p))continue
   const close=1-gap/f.r,fire=f.w.round==='ember'
   const peak=f.fuel?110:fire?(u.vehicle?46:37):f.w.round==='wave'?(f.i===2?93:37):f.w.power*1.27
   const amount=peak*close*close*(u.prone&&gap>.45?.30:1)
   if(amount<(u.vehicle?1.4:.84))continue
   if(f.i>0&&gap>3){
    f.screen??=world.streetWalls(f.p)
    a.copy(f.p);a.z+=1
    if(f.screen(a,atan2(u.p.y-a.y,u.p.x-a.x),gap,0)<gap)continue
   }
   if(!u.hp){shove(r,u,f.p,amount,f.i);continue}
   if(!u.vehicle&&f.w.round==='wave')u.down=max(u.down,2.1*close)
   const player=!f.secondary||f.fuel
   if(u.red){
    if(player){
     game.journal?.contact(u.kind==='looter'?10:11)
     r.help=true;game.hitConfirm=.18
     if(f.trace)G.merit.contact(f.trace)
    }
   }else if(player){
    r.fire++;f.unsafe=true
    if(r.raid)r.say('RRED')
    if(f.trace)G.merit.friendly(f.trace)
    if(r.age>=nextAlarm){
     nextAlarm=r.age+7
     radio.support('friendlyHit',true)
     report(r,'Check fire   /   Blue diamonds are friendly',2.4)
    }
   }
   if(fire)u.heat=max(u.heat||0,min(5,f.w.fireTime)*close)
   harm(r,u,amount,f.p,f.i,player?G.debrief?.gun(f.i)||'Friendly fire':'Blast')
   if(player&&u.red&&!u.hp)game.stats.raiders=(game.stats.raiders||0)+1
  }
 }
 function harm(r,u,amount,p,round=-1,cause='Bandits'){
  if(u.transport){r.damage(u.transport,amount);return}
  if(!u.hp)return
  u.hp=max(0,u.hp-amount);u.hurt=.37
  if(!u.red)r.threat=3.4
  if(u.hp)return
  if(!u.red)r.loss++
  if(r.raid&&!u.red){
   const s=game.stats,friendly=round>=0||cause==='Thermal fire'
   s.teamLost=(s.teamLost||0)+1
   if(friendly)s.teamFriendly=(s.teamFriendly||0)+1
   u.inside=false
   game.recorder?.event('team',null,{post:'Tern',kind:'raid',friendly,source:cause,left:4-r.loss})
   game.notice('Tern   /   '+(4-r.loss)+' left   ·   '+cause,2.4)
   if(r.loss===4)radio.story(['RFAIL'])
   else r.say('RWOUND')
  }
  if(u===r.thief&&!r.stolen){r.thief=null;r.take=0}
  u.prone=false;u.run=null;u.inside=false
  u.dead=r.age
  u.fall=atan2(u.p.y-p.y,u.p.x-p.x)
  if(u.vehicle){
   ;(r.wrecks??=[]).push(u)
   fx.burst(u.p,3.54,false,.38)
   shove(r,u,p,amount,round,round<0)
   game.groundSound(u.p,'hit',1,false,game.pan(u.p),.57)
  }
 }
 function distance(u,p){
  const x=p.x-u.p.x,y=p.y-u.p.y
  if(!u.vehicle)return max(0,hypot(x,y,max(0,abs(p.z-u.p.z-1)-1))-.45)
  const c=cos(u.face),s=sin(u.face)
  const half=u.kind==='truck'?3.74:u.kind==='van'?3.21:2.75
  return hypot(max(0,abs(x*c+y*s)-half),max(0,abs(y*c-x*s)-1.26),max(0,abs(p.z-u.p.z-1.42)-1.42))
 }
 // Re-test the moving silhouettes at impact. A truck can move out
 // from under a round, and a passing truck can intercept a miss.
 const inbound=new THREE.Ray(),local=new THREE.Ray(),box=new THREE.Box3(),axis=new V(0,0,1)
 function crossing(surface,from){
  if(!op||op.end||!from||!surface||!game.practice&&!op.mission)return surface
  const p=surface.p
  inbound.origin.copy(from)
  inbound.direction.subVectors(p,from).normalize()
  let limit=p.distanceToSquared(from),answer=surface
  for(const u of op.units){
   if(u.safe||!u.hp&&!u.vehicle||inbound.distanceSqToPoint(u.p)>(u.vehicle?29:7))continue
   const x=u.vehicle?(u.kind==='truck'?3.64:u.kind==='van'?3.18:2.74):u.prone?1.12:.38
   const y=u.vehicle?1.23:.44
   const z=u.vehicle?(u.kind==='pickup'?2.31:3.04):u.down||u.prone?.64:2.28
   box.min.set(-x,-y,.14);box.max.set(x,y,z)
   local.origin.subVectors(from,u.p).applyAxisAngle(axis,-u.face)
   local.direction.copy(inbound.direction).applyAxisAngle(axis,-u.face)
   if(!local.intersectBox(box,q))continue
   q.applyAxisAngle(axis,u.face).add(u.p)
   const d=q.distanceToSquared(from)
   if(d>=limit)continue
   limit=d
   answer={p:q.clone(),n:axis,layer:'mobile',loose:true,unit:u,trace:surface.trace}
  }
  return answer
 }
 function clearance(p){
  let near=Infinity
  if(op&&!op.end)for(const u of op.crew.list)if(u.hp&&!u.safe)near=min(near,distance(u,p))
  return near
 }
 function risk(hit,i){
  const u=crossing(hit,env.camera.position)
  if(u.unit?.hp&&!u.unit.red)return 3
  const d=clearance(u.p)
  if(d<.15)return 3
  const r=game.guns[i].radius
  return d<r*.57?2:d<r*1.02?1:0
 }
 function clearLine(u,v,d){
  if(d<4)return true
  tip.copy(u.p);tip.z+=u.vehicle?2.45:1.55
  const dir=atan2(v.p.y-u.p.y,v.p.x-u.p.x)
  return world.streetWalls(tip)(tip,dir,d,0)>=d
 }
 function shoot(r,u,list,mobs){
  u.ready=.34+random()*.2
  if(u.prone||u===r.thief||u.kind==='civilian'||u.kind==='van'||u.kind==='truck'&&u.index>1)return
  let v=null,d=u.red?63:53,infected=false
  for(const o of list)if(o.hp>0&&!o.inside){
   const dist=u.p.distanceTo(o.p)
   if(dist<d){v=o;d=dist}
  }
  for(const m of mobs){
   if(m.gone||m.inside||m.sinking||m.fall||m.hidden>0)continue
   const dist=m.p.distanceTo(u.p)
   if(dist<min(d,23)){v=m;d=dist;infected=true}
  }
  if(!v||!clearLine(u,v,d))return
  const miss=random()>(u.red?.57:.44)+(infected?.21:0)
  u.ready=(u.kind==='pickup'?.64:u.red?1.13:1.53)*(.65+.83*random())
  u.fireAngle=atan2(v.p.y-u.p.y,v.p.x-u.p.x)
  u.flash=.14;u.aim=.66
  tip.copy(u.p);tip.z+=u.vehicle?2.45:1.55
  target.copy(v.p);target.z+=1
  if(miss){target.y+=random()*5-2.5;target.x+=random()*5-2.5}
  fx.guard(tip,target)
  if(r.age>=r.nextSound){
   game.groundSound(tip,'pistol',game.pan(tip))
   r.nextSound=r.age+.19
  }
  if(infected){
   if(!u.red)r.threat=2.5
   if(!miss){
    v.hp-=v.type===8?0:6.9;v.hurt=.11
    if(v.hp<=0)kill(v,tip,2.6,true)
   }
  }else{
   if(u.red)r.threat=3.4
   // Raiders want the cargo. They suppress civilians and trade fire
   // with armed patrols while one of their number closes the distance.
   const crossfire=u.kind==='pickup'?4.4:u.red?3.9:3.05
   const soft=v.kind==='van'||v.kind==='civilian'
   if(!miss)harm(r,v,crossfire*(v.transport?1:soft?.27:r.raid&&u.red?.76:1),tip)
  }
 }
 // Let nearby infected peel off the patrol only along a continuous,
 // walkable street. They retain their route and rejoin it afterwards.
 function engage(m,dt){
  if(!op||op.end||!m.walk||m.hidden>0||m.inside||m.gone||m.sinking)return false
  let v=null,d=19
  for(const u of op.units){
   if(!u.hp||u.inside)continue
   const dist=u.p.distanceToSquared(m.p)
   if(dist<d*d){v=u;d=Math.sqrt(dist)}
  }
  if(!v)return false
  const dx=v.p.x-m.p.x,dy=v.p.y-m.p.y
  if(game.t>=(m.checkRoad||0)||m.follow!==v){
   m.checkRoad=game.t+.48;m.follow=v;m.openRoad=true
   const net=G.roamers.index()
   for(let t=1.5;t<d;t+=1.5)if(!net.valid(m.p.x+dx*t/d,m.p.y+dy*t/d)){m.openRoad=false;break}
  }
  if(!m.openRoad)return false
  if(!v.red){
   op.threat=1.51
   m.patrolRisk=game.t+2.2
  }
  const face=atan2(dy,dx)
  m.face+=atan2(sin(face-m.face),cos(face-m.face))*(1-exp(-11*dt))
  const near=distance(v,m.p)<.95
  if(near){
   if(!m.biteAt||game.t>=m.biteAt){
    m.biteAt=game.t+1.24
    harm(op,v,m.type===8?87:v.vehicle?5:m.type===1?10:7,m.p)
   }
   G.footfall(m,dt*.47)
  }else{
   const move=min(m.speed*dt,d)
   m.p.x+=cos(face)*move;m.p.y+=sin(face)*move
   m.p.z=world.floor(m.p.x,m.p.y)+.05
   G.footfall(m,move)
  }
  return true
 }
 function assisted(m){
  if(op&&!op.end&&((m.follow&&!m.follow.red&&op.units.includes(m.follow)&&m.patrolRisk>=game.t)||op.crew.list.some(u=>u.hp&&u.p.distanceToSquared(m.p)<25**2)))op.assists++
 }
 function rob(r,blue,dt){
  r.blocked=(r.blocked||0)+dt
  if(r.blocked<2.8)return
  if(!r.thief?.hp){
   r.thief=r.gang.list.find(u=>u.hp&&!u.vehicle)
   r.take=0
  }
  const u=r.thief
  if(!u||u.down||u.run)return
  // Follow the checked bend right up to the nearest occupied truck.
  // Never send the runner diagonally through a building on the corner.
  const gap=(r.gang.cursor-r.crew.cursor)*r.crew.sign+u.delay+blue.delay
  u.jog=gap>5?min(2.42,(gap-5)*3):0
  u.delay-=u.jog*dt
  if(gap>5.5)return
  r.take+=dt
  if(r.take>5.5){
   r.stolen=true;u.escaping=true;u.cargo=true
   report(r,'Supplies taken   /   Intercept the carrier',3.3)
  }
 }
 function advance(r,t,dt,hold){
  let limit=t.sign>0?r.route.length-t.cursor:t.cursor
  // The checked lane has no guaranteed shoulder. Brake for a disabled
  // truck, even if it is in the middle of our column. Compare distances
  // along the road so a bend never stops traffic on the next block.
  if(t.list[0]?.vehicle&&r.wrecks)for(const u of t.list)if(u.vehicle&&u.hp){
   for(const v of r.wrecks){
    if(v.clearLane)continue
    const ahead=(v.station-u.station)*t.sign
    // A weak hit may leave a hulk on its wheels. After braking, nudge
    // it clear of the lane when the ambush is over.
    if(ahead>0&&ahead<11&&!hold&&v.wreck?.stop&&r.age-v.dead>6&&t===r.crew)
     shove(r,v,v.p,0,0,true)
    if(ahead>0)limit=min(limit,max(0,ahead-9))
   }
  }
  const reverse=r.recovered&&t===r.gang
  const stop=hold||limit<.2
  const pace=reverse?-3.8:stop?0:min(t.pace,limit*.78)
  t.speed+=(pace-t.speed)*(1-exp(-dt*(hold||limit<13?2.9:1.6)))
  if(!reverse)t.speed=min(t.speed,max(0,limit)/max(dt,.001))
  if(t===r.gang&&t.list.some(u=>u.hp&&u.run))t.speed=0
  t.cursor=clamp(t.cursor+t.sign*t.speed*dt,0,r.route.length)
  for(const u of t.list){
   if(!u.hp)continue
   u.hurt=max(0,u.hurt-dt);u.flash=max(0,u.flash-dt)
   if(u.heat>0){
    u.heat-=dt
    harm(r,u,(u.vehicle?8:4.7)*dt,u.p)
    if(u.heat>0&&(!u.smokeAt||r.age>=u.smokeAt)){
     u.smokeAt=r.age+.16
     fx.emit(25,u.p,.41,.29,2.4,u.vehicle?1.38:.72,.82,.22,1.37)
    }
   }
   u.aim=max(0,u.aim-dt);u.down=max(0,u.down-dt)
   if(!u.down&&u.hp){
    if(reverse&&!u.vehicle)u.escaping=true
    if(u.run)maneuver(r,u,dt)
    else place(r,t,u,dt)
    u.ready-=dt
   }
  }
  return limit<.6
 }
 function giveCredit(r){
  if(r.paid||r.fire||!r.crew.list.some(u=>u.hp>0))return
  const award=(r.help?9:4)+min(3,r.assists)+(r.loss?0:3)
  // Medical supplies, street reports and evacuees all help the teams
  // below. Count only the vehicles or people still at the rendezvous.
  const safe=r.crew.list.filter(u=>u.hp>0).length
  const cases=r.kind==='convoy'?2*safe+2:r.kind==='recon'?safe+2:r.kind==='van'?6:safe
  game.hangar.rescue(award)
  r.paid=true
  const n=game.city?.assist(cases,award)||0
  report(r,r.crew.label+' clear   /   +'+award+' CR'+(n?'   ·   '+n+' infected isolated':''),4.6)
 }
 // Tern and the two escort columns use the same rendered people, fire,
 // blast and wreck rules as patrols. The script owns their objective and
 // lifetime. They can never pay an additional Open World assist.
 function assign(d,say,markers,chart,vehicles){
  retire()
  const raid=d.kind==='raid',site=game.site,swarm=game.swarm
  const roadEscort=d.kind==='road',col=site.motor
  let route,goal
  if(raid){
   // Walk the final surveyed block, including its corners, to the door.
   const lanes=G.orders.lanes(site,'foot').map(({goal,lane})=>({goal,route:road(lane)}))
   const length=({route})=>abs(route.length-142)
   const choice=lanes.sort((a,b)=>length(a)-length(b))[0]
   route=choice.route;goal=choice.goal
  }else{
   const drive=roadEscort?col:G.support.street(site.order.plan.lane,site.order.plan.reverse).drive
   route=road(drive.pts.flatMap(v=>[v.x,v.y]))
  }
  const span=route.length,start=max(0,span-128)
  const crew=team('TERN',1,start+7,2.52)
  const gang=team('BANDITS',-1,raid?span-26:span*.72,raid?0:3.3)
  if(raid){
   for(let j=0;j<4;j++)unit(crew,'recon',j*2.18,j%2?.54:-.54)
   const mark=(where,name)=>{
    const p=at(route,where,new V())
    p.z=world.floor(p.x,p.y)+1.4
    markers.push({p,name,small:true})
   }
   mark(start,'Pickup');mark(span,d.target)
   for(let pos=start;pos<span;pos+=3){
    const p=at(route,pos,new V())
    p.z=world.floor(p.x,p.y)+.4;chart.push(p)
   }
  }else unit(gang,'pickup',0,-1.62,true)
  const count=raid?({F16:3,F19:4,F23:5,F27:5})[d.id]:d.id==='F28'?4:2
  for(let i=0;i<count;i++){
   const offset=(raid?[1,10,19,-14,-30][i]:[6,16,26,34][i])+(random()-.5)*3
   unit(gang,'raider',offset,(i%2?1:-1)*(raid?.75:2.1),true)
  }
  crew.speed=gang.speed=0
  nextAlarm=0
  const r=op={mission:d,route,crew,gang,units:crew.list.concat(gang.list),age:0,loss:0,fire:0,
   say,raid,goal,threat:0,nextSound:0,scanAt:0,inside:false,complete:false,end:0}
  for(const u of r.units)place(r,u.red?gang:crew,u,0)
  const variation=1+d.index%3
  const rescued=()=>crew.list.filter(u=>u.hp>0).length
  const alive=()=>gang.list.some(u=>u.hp>0)
  const anchors=[]
  const cargo=()=>{
   const scene=roadEscort?vehicles:swarm.support.current
   anchors.length=0
   if(scene&&!scene.end)for(const v of [scene.van,scene.lead])if(v?.hp>0)anchors.push({hp:v.hp,p:v.p,vehicle:true,transport:v})
   return anchors
  }
  r.damage=(v,power)=>{
   if(roadEscort)swarm.raidHit(swarm.shelters[v===vehicles.van?0:1],power)
   else swarm.support.raidHit(v,power)
  }
  function stage(dt){
   const {stats}=game
   if(r.complete||!rescued())return
   if(r.inside){
    r.search-=dt
    if(r.search<6&&!r.found){r.found=true;radio.story([d.id+'C'])}
    if(r.search>0)return
    r.inside=false;r.outbound=true
    // The rear guard leads the way back. Flip offsets as well as pace
    // to avoid teleporting the four men around one another.
    crew.sign=-1;crew.cursor=span-6.54
    for(const u of crew.list){
     u.inside=false;u.delay=6.54-u.delay;u.lateral*=-1
    }
    say('ROUT'+variation)
    game.notice(d.target+' secured   /   Cover Tern back to pickup',3.3)
   }
   const speed=r.age<8?0:r.outbound?3.05:crew.pace
   if(speed&&r.age<15)say('RIN'+variation)
   crew.speed=speed
   crew.cursor=clamp(crew.cursor+crew.sign*speed*dt,start,span)
   for(const u of crew.list)if(u.hp&&!u.down)place(r,crew,u,dt)
   if(crew.cursor>=span){
    crew.speed=0;r.search=11;r.inside=true
    for(const u of crew.list)u.inside=!!u.hp
    say('RDOOR'+variation)
    game.notice('Tern inside   /   Hold fire at the door',3)
   }else if(r.outbound&&crew.cursor<=start){
    r.complete=true;crew.speed=0;stats.returned=rescued()
    for(const u of crew.list)u.safe=!!u.hp
    game.recorder?.event('extracted',null,{n:stats.returned})
    say('RSAFE'+(1+d.index%2))
    game.notice('Tern extracted   /   '+stats.returned+' of 4 back',3)
   }
  }
  function step(dt,mobs){
   if(swarm.ending)return
   if(raid)stage(dt)
   const blue=raid?crew.list:cargo()
   if(!raid){
    // Let the approaching pickup peel off on the shoulder. The rescue
    // column itself is owned by the mission, never a duplicate model.
    const threat=blue[0]&&blue[0].p.distanceTo(gang.list[0].p)<64
    if(threat||gang.cursor<span*.56||gang.list.some(u=>u.hp&&u.run))r.stopped=true
    gang.speed=blue.length&&!r.stopped?gang.pace:0
    gang.cursor-=gang.speed*dt
   }
   if(!r.complete){
    for(const u of gang.list)if(u.hp&&!u.down){
     if(u.run)maneuver(r,u,dt)
     else place(r,gang,u,dt)
    }
    if(raid){
     if(!r.inside)for(const u of crew.list)if(u.hp){
      for(const m of mobs){
       if(m.hidden>0||m.gone||m.inside||m.street||m.sinking||m.fall||m.ternAt>game.t)continue
       if(u.p.distanceToSquared(m.p)>2.24**2)continue
       m.ternAt=game.t+1.12
       harm(r,u,m.type===8?44:m.type===1?10:6,m.p,-1,'Infected')
       if(!u.hp)break
      }
     }
     if(!alive()&&r.age>6&&!r.inside&&r.age-r.lastHostile<4)say('RDONE')
     if(r.threat>1&&!r.inside&&alive()&&r.age>14)say('RDANGER')
    }
   }
   for(const u of r.units){
    if(!u.hp||u.safe)continue
    u.hurt=max(0,u.hurt-dt);u.flash=max(0,u.flash-dt);u.aim=max(0,u.aim-dt)
    u.down=max(0,u.down-dt)
    if(u.heat>0){
     u.heat-=dt;harm(r,u,(u.vehicle?8:4.7)*dt,u.p,-1,'Thermal fire')
    }
    if(!u.hp||u.down||u.inside||r.inside||r.complete)continue
    if(u.red)r.lastHostile=r.age
    if(u.run&&(u.jog||u.run.wait>0))continue
    if((u.ready-=dt)<=0&&r.age>=5)shoot(r,u,u.red?blue:gang.list,mobs)
   }
   rig.journey(r)
  }
  r.step=step
  return {
   get failed(){return raid&&!rescued()},
   get waiting(){return raid&&!r.complete&&rescued()>0},
   label(){
    if(!raid)return ''
    if(r.complete)return 'TERN   /   '+game.stats.returned+' back   ·   Hold the area'
    if(r.inside)return 'TERN inside   /   Hold fire   ·   '+Math.ceil(r.search)+' s'
    return 'TERN   '+rescued()+' / 4   ·   '+(r.outbound?'To pickup':d.target)+'   '+Math.ceil(r.outbound?crew.cursor-start:span-crew.cursor)+' m'
   },
   get state(){return r},dispose(){if(op===r)retire()}
  }
 }
 function tick(dt,mobs){
  if(!game.practice&&!op?.mission){
   if(op){
    // Fade as the tasking takes over. Never add a combatant, hazard,
    // message or reward to a scripted objective.
    op.end=(op.end||1.12)-dt
    if(op.end<=0)retire()
    else rig.journey(op)
   }
   return
  }
  if(!op){
   if(!traffic||game.patrol?.leg?.mission)return
   const moved=(lastX-game.base.x)**2+(lastY-game.base.y)**2>295**2
   wait-=dt;probeIn-=dt
   if((wait>0&&!moved)||probeIn>0)return
   probeIn=5.5;lastX=game.base.x;lastY=game.base.y
   begin(mobs)
   return
  }
  const r=op,{crew,gang}=r
  r.age+=dt;r.threat=max(0,r.threat-dt)
  if(r.wrecks)for(const u of r.wrecks)rollWreck(r,u,dt)
  const heat=!game.chase&&(game.sensor===1||game.sensor===2)
  if(r.heat!==heat||r.age>=r.scanAt){
   r.heat=heat;r.scanAt=r.age+.136
   for(const u of r.gang.list)if(u.hp){
    const h=u.vehicle?2.45:1.62
    u.seen=!u.inside&&!world.screened(u.p,h,env.camera.position)&&(heat||!env.groves?.obscured(u.p,h,env.camera.position))
    if(r.mission&&u.seen&&!r.identified&&visible(u.p,1)){game.journal?.contact(11);r.identified=true}
   }
  }
  if(r.mission){r.step(dt,mobs);return}
  const blue=crew.list.find(u=>u.hp>0),red=gang.list.find(u=>u.hp>0)
  const center=blue||red||crew.list[0]
  const near=(center.p.x-game.base.x)**2+(center.p.y-game.base.y)**2
  const pressure=red&&blue&&!r.stolen&&!r.recovered&&(gang.cursor-crew.cursor)*crew.sign<47
  const stopped=advance(r,crew,dt,pressure||r.stolen)
  if(red)advance(r,gang,dt,pressure||r.stolen)
  if(pressure&&r.risk==='gang'&&!r.deployed){
   // The armed pickup brings a small team. They can be intercepted in
   // transit or caught on the shoulder once the column brakes.
   r.deployed=true
   for(const side of [-1,1]){
    const u=unit(gang,'raider',-2.6,side*1.72,true)
    u.deploy=r.age;u.lateral=0
    place(r,gang,u,0)
    r.units.push(u)
   }
  }
  if(r.stolen){
   const u=r.thief
   if(!u.hp){
    r.recovered=true;r.stolen=false;r.exit=0
    report(r,'Supplies recovered   /   Cover the withdrawal')
   }else if(!u.run){
    u.jog=2.92;u.delay+=u.jog*dt
   }
  }
  if(blue&&!r.stolen){
   for(const u of r.units){
    if(u.deploy&&!u.run){
     const t=min(1,(r.age-u.deploy)/1.82)
     u.lateral=(u.index%2?1:-1)*t*1.69;u.delay=-2.6-4.5*t
     if(t===1)u.deploy=0
    }
    if(!r.recovered&&u.hp&&u.ready<=0&&!u.down)shoot(r,u,u.red?crew.list:gang.list,mobs)
   }
   if((pressure||r.threat)&&!r.fire&&!r.announced&&near<400**2&&r.age>2&&!game.patrol?.leg){
    r.announced=true
    const cause=red?gang.label:'INFECTED'
    report(r,crew.label+' under attack   /   '+cause+'   ·   Protect blue diamonds',4)
    if(r.kind==='convoy'&&game.t-nextTransmission>70){radio.support('convoyThreat');nextTransmission=game.t}
   }
   if(pressure&&!r.recovered)rob(r,blue,dt)
   if((r.help||r.assists)&&(!red||r.recovered)&&!r.threat){
    r.quiet+=dt
    if(r.quiet>2.25)giveCredit(r)
   }else r.quiet=0
  }else if(!blue&&!r.lost){
   r.lost=true
   if(!r.fire)report(r,crew.label+' lost',2.2)
  }
  // Finishing an escort ends the contract, not the physical column.
  // Keep the entire train together until even the last truck has left
  // the lens. A short pan or switching cameras must not retire it.
  const convoy=blue?.vehicle
  const tracked=convoy&&crew.list.some(u=>u.hp&&visible(u.p,1.2))
  r.outside=tracked?0:(r.outside||0)+dt
  const clearing=stopped&&!red&&!r.threat||r.stolen||r.lost||r.recovered
  r.exit=clearing?(r.exit||0)+dt:0
  if(r.end||near>650**2||r.exit>(r.stolen?12:9)||r.age>158){
   const remote=near>650**2&&!r.units.some(u=>visible(u.p))
   const watch=convoy&&r.outside<5||game.rounds.some(f=>r.units.some(u=>u.p.distanceToSquared(f.hit.p)<80**2))
   if(watch)r.end=0
   else if(!r.end&&(remote||r.exit>(r.stolen?12:9)||r.age>158))r.end=1.35
  }
  if(r.end&&(r.end-=dt)<=0){
   retire();wait=29+random()*51;lastX=game.base.x;lastY=game.base.y
   return
  }
  rig.journey(r)
 }
 return {get current(){return op},get active(){return !!op&&(game.practice||!!op.mission)&&!op.end},assign,crossing,prepare:rig.prepare,reset,clear:retire,leave,tick,blast,engage,assisted,clearance,risk}
}
})(window.Nightfall ||= {})
