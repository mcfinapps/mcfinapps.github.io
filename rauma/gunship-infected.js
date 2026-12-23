// Nightfall · civilian shelter defence. A breach is resolved at one door.
// Walkers need a companion. Runners and roof jumpers take two people,
// street leapers take three, and a giant can bring down the building.
;(function(G){
'use strict'
const {Vector3:V,MathUtils:{clamp,smoothstep}}=THREE
const {cos,sin,random}=Math,turn=2*Math.PI
const kinds=[
 // walk speed, health, points, silhouette, casualties
 [2.40,14,30,'Slow walker',1],[6.1,18,55,'Runner',2],[3.55,27,85,'Jumper',2],
 [4.1,9,20,'Swarm',1],[2.26,105,155,'Brute',1],[3.26,26,105,'Volatile',1],
 [3.7,13,48,'Crawler',1],[2.91,56,120,'Plated',1],
 [2.77,240,600,'Big Boy',Infinity],[4.12,35,110,'Leaper',3]
]
// [launch time, type, group size]. The first contact always arrives alone.
// Larger packs enter in staggered ranks, choosing a new street each flight.
const waves=[
 [[1,0,1],[4.3,0,1],[7,0,2],[9.2,0,2],[12,0,3]],
 [[.75,0,4],[2,1,2],[3,0,4],[5,1,3],[6.4,3,7],[9.2,6,4],[12,1,4]],
 [[.5,0,6],[1.8,2,3],[3,5,1],[3,3,14],[5.55,7,2],[6,1,2],[8,9,4],[10,3,13],[12,1,5]],
 [[.5,4,2],[1,3,17],[2,0,12],[4,2,6],[5,1,7],[5.3,5,2],[6,3,19],[8,4,3],[9,6,5],[9.2,7,3],[11,9,5],[14,3,13],[16,1,6]],
 [[.4,4,3],[.75,3,29],[1,5,2],[2,0,16],[2.5,2,9],[3.5,1,9],[4,3,30],[4.1,5,2],
  [5,4,4],[6,6,8],[6.4,7,6],[7.5,3,28],[8,1,12],[9,9,9],[9.4,5,2],[10,3,28],[12,0,8],[13,1,9],[14.5,3,18]]
]
// The sector's occupied buildings determine the mission. Keep the same
// threat model on retries and on approach, including a damaged shelter.
// Easy teaches timing and groups, Medium introduces special attackers,
// Hard adds the demolition threat and the full final rush.
const easy=[
 waves[0],
 [[1,0,4],[3.1,1,2],[5.3,0,4],[8.1,1,2],[10.5,3,6],[14,0,2]],
 [[.75,0,6],[3.4,1,3],[5,3,9],[8,0,5],[11,1,3],[14,3,11]]
]
function profile(name,ranks,pace){
 return {name,ranks,pace,stages:ranks.map((_,i)=>i+1),
  strength:ranks.reduce((n,w)=>n+w.reduce((k,row)=>k+row[2],0),0)}
}
const missions=[null,profile('Easy',easy,1.14),profile('Medium',waves.slice(0,4),1.04),profile('Hard',waves,.95)]
G.mission=site=>site.profile||(site.order?.black&&G.black.byCode(site.order.black)?.profile)||missions[site.goals.length]
const letters=['Alpha','Bravo','Charlie']
// Roll once on deployment, never when displaying a briefing. Keep the
// last approach for each call so immediate retries and replays rotate
// by roughly a quarter turn, including hunts with two opposing nests.
function roll(site,last){
 const key=site.story?.id||[site.location,site.order?.black||site.order?.profile||site.order?.mode].join('/')
 const before=last.get(key)
 const phase=before==null?random():(before+.174+random()*.142+(random()<.5?0:.5))%1
 const value=Math.floor(phase*4294967296)>>>0
 last.set(key,value/4294967296)
 return value
}
function formation(groups,variant,w,story){
 let state=(variant^Math.imul(w,0x9e3779b9))>>>0
 const draw=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
 const angle=(variant/4294967296+(w-1)*.381966)%1*turn
 const flank=draw()<.5?1:-1
 const first=draw()
 // Time slots belong to the brief. Rotate ordinary groups through them
 // after the first lesson. Never move a specialist or a solo opener.
 const ranks=groups.map(g=>g.slice())
 if(!story||story.side||Number(story.number)>6){
  const lanes=[]
  for(let i=1;i<ranks.length;i++){
   const [,type]=ranks[i]
   if(type===0||type===3||type===6||type===1&&w>1)lanes.push(i)
  }
  for(let j=lanes.length-1;j>0;j--){
   const a=ranks[lanes[j]],b=ranks[lanes[Math.floor(draw()*(j+1))]]
   ;[a[1],b[1]]=[b[1],a[1]]
   ;[a[2],b[2]]=[b[2],a[2]]
  }
  // Trade at most one ordinary escort between two existing formations.
  // Keep the headcount, all first appearances, runner caps and heavy units.
  if(w>1&&draw()<.72){
   const packs=ranks.slice(1).filter(([,t,n])=>(t===0||t===3||t===6)&&n>=4)
   const a=packs[Math.floor(draw()*packs.length)]
   const others=packs.filter(b=>b[1]!==a[1])
   if(others.length){a[2]--;others[Math.floor(draw()*others.length)][2]++}
  }
 }
 return {ranks,angle,flank,first}
}
G.infected=function(game){
 const {env,fx,sound,world,ice}=game
 const crowd=G.crowd(game,onLanding),radio=G.radio(game),leaps=G.leaps(game),arrivals=G.arrivals(game)
 const support=G.support(game,radio),ambush=G.ambush?.(game,radio)
 const encounters=G.encounters?.(game,radio,kill)
 const mobs=[],shelters=[],events=[],fronts=[],bins=new Map(),variants=new Map()
 const barrelTip=new V(),mid=new V()
 let charging=null,replyAt=0,entryDelay=0,delayGoal=-1,delayRevision=-1,quiet=0,isolated=0
 function phase(){
  if(ending)return game.stats.people>0&&game.stats.assignment?.state!=='failed'?'Confirming':'Signal lost'
  if(wait>0)return 'Next in '+Math.ceil(wait)+'s'
  if(mobs.length>optional){
   if(isolated>1)return 'Checking perimeter'
   if(!incoming&&mobs.length-optional<=3&&elapsed>16){
    const threat=mobs.find(m=>!m.street&&!m.gone)
    return (shelters[threat?.goal]?.name||'Closing')+' · '+(mobs.length-optional)+' left'
   }
   return quiet>5?'Approaching':'Contact'
  }
  if(incoming){
   const seconds=Math.ceil(events[next].at-elapsed)
   return seconds>1?'Inbound '+seconds+'s':'Inbound'
  }
  if(support.active||game.stats.assignment?.state==='inbound')return 'Team moving'
  return 'Holding'
 }
 let hunt=null,nav,next=0,incoming=0,wait=0,ending=0,elapsed=0,serial=0,spoke=0,lossTime=0
 function prepare(){
  const group=new THREE.Group(),shape=new THREE.BoxGeometry(1,1,1)
  world.prepare(group,shape)
  support.prepare(group);encounters?.prepare(group)
  group.add(crowd.people.clone(),crowd.shadow.clone())
  env.renderer.compileAsync(group,env.camera,env.scene).catch(console.warn).finally(()=>shape.dispose())
 }
 let transitGround=null,optional=0,patrolGround=null,spacingIn=0
 const projected=new V()
 let formerHunt=null
 function retire(){
  formerHunt?.scene.dispose();formerHunt=null
 }
 function flyOn(){
  // Retain already rendered contacts, wrecks and their in-flight bodies.
  // Leave the broken vents on the ground until the aircraft has passed.
  retire();hunt.release()
  formerHunt={scene:hunt,x:game.base.x,y:game.base.y}
  hunt=null
  clear(false,true)
  transitGround=null;optional=0
  patrolGround=G.flight.roam(game.base,create,game,true)
 }
 function clear(airborne=false,keepShelters=false){
  if(!keepShelters)retire()
  // Changing the defence flow field must not clear the gunner's targets,
  // bodies, serials or a pressure wave which is part way through a pack.
  if(!keepShelters){
   hunt?.dispose();hunt=null
   ambush?.clear();encounters?.clear()
   charging=null;replyAt=0;game.sound.pulseEnd?.()
   mobs.length=fronts.length=serial=0;burning=false
   optional=0;transitGround=patrolGround=null;crowd.clear()
  }
  events.length=0
  if(!keepShelters)shelters.length=0
  scanFire=scanAt=toneAt=0
  next=incoming=wait=ending=elapsed=spoke=lossTime=0
  nav=null;support.clear();bins.clear();arrivals.reset(null);banks.clear()
  if(!airborne){radio.reset();world.protect([])}
 }
 function depart(){
  clear(true)
  occupy(game.route.target.goals)
  radio.transit()
 }
 // Friendly fire is live as soon as the incoming shelters are marked.
 // An impact on final approach cannot be undone by arrival.
 function occupy(goals){
  const s=game.stats
  s.assignment=null
  s.breaches=s.giants=s.demolished=s.braced=0
  s.reinforced=s.rescued=s.inTransfer=s.teamLost=s.teamFriendly=0
  s.roofs=s.roofJumps=s.friendly=s.bestShot=s.commendations=s.climbs=s.people=s.start=s.lost=s.guards=s.tossed=s.assisted=s.largest=0
  const story=!!game.campaign?.run
  for(const [id,x,y,z,n,shape,,rim] of goals){
   const index=shelters.length
   const samples=rim?.[3]?.map(([u,v])=>env.ground(u,v)).sort((a,b)=>a-b)
   const h=samples?samples[samples.length>>1]:rim?env.ground(rim[0],rim[1]):env.ground(x,y)
   const pos=new V(x,y,h+z)
   shelters.push({index,id,pos,shape,roofEdge:rim?.[2],shield:game.hangar?.has?.('gate')?1:0,left:n,start:n,backup:0,wounded:Math.floor(n/9),saved:0,name:letters[index],hurt:0,next:0,rounds:0,z:h,loss:story?0:world.records?.rows.get('b'+id)?.loss||0,injury:0,friendly:0})
   s.start+=n
  }
  world.protect(shelters.map(s=>s.id),story)
  s.people=s.start
  if(shelters.length)game.beacon.copy(shelters[0].pos)
 }
 function reset(paths,airborne=false,lanes=null){
  // Already overhead. Keep real street contacts, ragdolls, fires and
  // fronts in place while bringing the newly tasked crew on line.
  const joining=!game.practice&&!airborne&&game.patrol?.active&&!!patrolGround
  clear(airborne,airborne||joining)
  if(airborne||joining){
   transitGround=joining?patrolGround:lanes
   patrolGround=null
   optional=mobs.length
   for(const m of mobs){
    m.exitAfter=game.t+11
    m.outside=0
   }
  }
  if(game.practice){
   patrolGround=G.flight.roam(game.base,create,game)
   encounters?.reset(mobs)
   return
  }
  if(joining)encounters?.leave()
  if(!airborne||game.stats.variant==null)game.stats.variant=roll(game.site,variants)
  nav=paths;revision=nav.revision;arrivals.reset(nav)
  if(!airborne&&game.site.order?.offense&&(game.campaign?.run||game.patrol?.active)){
   occupy([])
   const s=game.stats
   s.mission=G.mission(game.site);s.stages=[]
   game.campaign?.start()
   hunt=G.hunts.create(game,nav,{mobs,crowd,radio,spawn:create,floor,ice,passBy})
   game.recorder?.begin()
   return
  }
  if(!airborne)occupy(nav.goals)
  const s=game.stats
  s.intercepted=game.tour?.relief||0
  s.mission=G.mission(game.site)
  s.stages=s.mission.stages
  support.arm(shelters)
  game.campaign?.start()
  game.recorder?.begin()
  beginWave()
 }
 // Build a raid around one real route: a split across open ground, a
 // concentrated street column or a crossing. Preserve the opening wave,
 // the aircraft sight checks, all civilian objectives and the wave budget.
 function ingress(goal,type,amount,index,wave){
  const lanes=nav.approaches?.[goal]
  if(!lanes?.length||wave===1||nav.causeway||type===2||amount<3)return null
  const pack=type===3||amount>=7
  if(!pack&&index%3!==1)return null
  const cycle=(wave+goal+Math.floor(index/3)+(game.stats.variant&1))%2
  // A ford and a span can both serve a canal objective. Alternate them.
  // Winter ice takes its own turn, avoiding an endless row of ice spawns.
  const modes=cycle?[5,6,4,3]:[4,6,5,3]
  for(const mode of modes){
   const ranked=lanes.filter(a=>a.mode===mode&&a.hits>=28)
   if(ranked.length&&(mode!==6||pack||cycle)){
    const a=ranked[ranked.length>1&&random()<.26?1:0]
    return {...a,goal,revision:nav.revision}
   }
  }
  // Alternate a tight stream with a far-side arrival in wide yards.
  const open=lanes.filter(a=>a.mode<3&&a.hits>42)
  if(!open.length)return null
  open.sort((a,b)=>b.hits-a.hits)
  const lead=open[0],x=(lead.gate&63),y=(lead.gate>>6)&63
  const opposite=open.find(q=>Math.hypot((q.gate&63)-x,((q.gate>>6)&63)-y)>6)
  return {...(opposite&&cycle?opposite:lead),goal,revision:nav.revision}
 }
 function beginWave(){
  const s=game.stats
  s.wave++
  wait=elapsed=next=incoming=quiet=entryDelay=isolated=0;delayGoal=-1
  events.length=0;arrivals.clear()
  const w=s.wave,stage=s.stages[w-1],groups=s.mission.ranks[stage-1]
  const {ranks,angle,flank,first}=formation(groups,s.variant,w,game.site?.story)
  const continued=game.tour?.secured>0
  let a=angle,j=Math.floor(first*shelters.length)
  const pace=stage===1?1:s.mission.pace*(.94+random()*.12)
  for(let k=0;k<groups.length;k++){
   let [,type,amount]=ranks[k]
   // A column intercepted on the approach cannot reach the perimeter.
   // Preserve the first contact and the identity of each specialist group.
   if(w>1&&s.intercepted>0&&(type===0||type===3)){
    const cut=Math.min(s.intercepted,Math.max(0,amount-3))
    amount-=cut;s.intercepted-=cut
   }
   const at=groups[k][0]*pace+(stage===1?0:random()*.48)+(w===1&&continued?2.45:0)
   let goal=j++%shelters.length
   // Concentrate a few groups on the exposed route. Keep the remaining
   // approaches, and the admission / line-of-sight checks, unchanged.
   const order=support.objective
   if(order?.plan&&w===order.wave&&k%3===1){
    goal=order.goal
    a=order.heading+(random()-.5)*.81
   }
   const gate=order?.plan&&w===order.wave&&k%3===1?null:ingress(goal,type,amount,k,w)
   if(gate){
    const x=nav.ox+(gate.gate&63)*8+4,y=nav.oy+((gate.gate>>6)&63)*8+4
    a=Math.atan2(y-nav.goals[goal][2],x-nav.goals[goal][1])+(random()-.5)*.24
   }
   const gap=gate?.mode>=3?(type===3?.043:.156):(type===3?.035:.14)
   // A giant replaces one brute in the later rank. Keep the same total
   // population and give the gunner a distinct approach to intercept.
   if(!game.site?.story&&!game.site?.order?.black&&type===4&&shelters.length===3&&amount===(stage===4?3:4)){
    amount--
    events.push({at:at+.35,type:8,goal,heading:a+1.6,group:true,amount:1})
   }
   for(let k=0;k<amount;k++)events.push({at:at+k*gap,type,goal,heading:a,group:k===0,amount,gate})
   a+=flank*(2.4+random()*.35)
  }
  const headStart=support.reserve(w)
  if(headStart)for(const e of events)e.at+=headStart
  events.sort((a,b)=>a.at-b.at)
  incoming=events.length
  game.campaign?.run?.scene?.forecast(events)
  game.recorder?.event('wave',null,{scheduled:incoming})
  radio.wave(w===1?1:w===s.stages.length?5:stage,shelters.length)
 }
 function pick(j){
  if(shelters[j].left)return j
  for(let k=1;k<shelters.length;k++){
   const v=(j+k)%shelters.length
   if(shelters[v].left)return v
  }
  return 0
 }
 function create(type,x,y,z=floor(x,y)+.05,goal=0,hidden=false){
  const [speed,hp,value,name]=kinds[type]
  const m={id:++serial,type,goal,hp,max:hp,value,name,p:new V(x,y,z),hidden:hidden?.85:0,
   radius:type===8?1.26:type===4?.94:.54,age:0,hurt:0,speed:speed*(.89+random()*.24),
   vx:0,vy:0,tx:x,ty:y,wade:0,bank:null,climb:0,ripple:0,lane:(random()-.5)*(type===3?4.8:3.3),refresh:0,
   nextLeap:1.6+random()*2.2,hops:0,vault:null,leap:0,lift:0,jump:0,stuck:0,best:Infinity,progress:0,fall:null}
  crowd.attach(m);mobs.push(m)
  return m
 }
 // The last transmission still calls groups from the bearing of each
 // open gallery. Like every wave, reinforcements enter outside the cordon.
 function gallery(p){
  const heading=Math.atan2(p.y-shelters[0].pos.y,p.x-shelters[0].pos.x)
  for(let k=0;k<6;k++){
   events.push({at:elapsed+.18*k,type:k===0?1:3,goal:0,heading,group:!k,amount:6})
   incoming++
  }
  if(next<events.length-6){
   const tail=events.splice(next).sort((a,b)=>a.at-b.at)
   events.push(...tail)
  }
 }
 function spawn(event){
  const {type}=event,goal=pick(event.goal)
  if(delayGoal===goal&&delayRevision===nav.revision&&elapsed-entryDelay>=5)
   event.tries=Math.max(3,event.tries||0)
  const point=arrivals.place(event,goal,serial,leaps)
  if(!point){
   // A sealed lane cannot be used. Only retire an approach after a
   // fresh solve and failed physical entries, never because of the lens.
   event.tries=(event.tries||0)+1
   // A protected lane is temporarily occupied. It is not a failed
   // approach. Wait for the rescue, then recheck the uncovered routes.
   if(support.active){event.tries=Math.min(4,event.tries);return false}
   if(nav.busy)return false
   // The retry budget belongs to the blocked entrance. A 70-member
   // group must not spend five seconds per member behind a sealed lane.
   if(delayGoal!==goal||delayRevision!==nav.revision){
    delayGoal=goal;delayRevision=nav.revision;entryDelay=elapsed
   }
   if(elapsed-entryDelay<5)return false
   if(event.tries<4)return false
   if(event.group||event.tries>4)game.recorder?.event('blockedApproach',shelters[goal],{wave:game.stats.wave,type})
   return true
  }
  delayGoal=-1
  const {x,y,z,hidden}=point
  const m=create(type,x,y,z,goal,hidden)
  if(event.gate&&event.group&&nav.paths[goal][point.i]===event.gate.gate){
   m.approach=event.gate.mode
   game.stats.columns=(game.stats.columns||0)+1
  }
  nav.steer(m);m.face=Math.atan2(m.ty-y,m.tx-x)
  if(point.from){
   const start=new V(...point.from)
   const span=clamp(start.distanceTo(m.p)/m.speed,.49,1.3)
   m.emerging={start,end:m.p.clone(),span}
   m.p.copy(start);m.hidden=span+.15
  }
  if(type===6||type===7)radio.call(type===6?'low':'armour')
  return true
 }
 // The loss ledger is common to breaches and accidental hits. Nothing
 // changes a zombie's destination until its own refuge runs out of people.
 function casualties(sh,n,friendly,agent){
  n=Math.min(n,sh.left)
  if(!n)return 0
  const s=game.stats
  const giant=agent===8
  if(!friendly&&!giant&&agent!==5&&game.campaign?.run?.ward&&s.treated<2){
   const saved=Math.min(2-s.treated,n)
   if(saved===n){
    if(!radio.incident?.(sh,agent,'ward')&&!s.treated)radio.story?.(['WARD'],true)
   }
   s.treated+=saved;n-=saved
   game.recorder?.event('treated',sh,{n:saved,source:G.debrief.source(agent)})
   game.notice('Mira   /   '+saved+' stabilised at the ward',1.8)
   if(!n)return 0
  }
  s.people-=n;s.lost+=n;sh.left-=n
  sh.wounded=Math.min(sh.left,sh.wounded+1)
  if(friendly){s.friendly+=n;sh.friendly+=n}
  game.recorder?.event('loss',sh,{n,friendly,source:G.debrief.source(agent),people:s.people})
  sh.hurt=1;game.hitFlash=.79
  if(game.t>=lossTime||!sh.left){
   sound.warning();lossTime=game.t+.75
   if(!friendly)game.notice(sh.name.toUpperCase()+(sh.left?'  /  PERIMETER BREACH':'  /  NO RESPONSE'),1.8)
  }
  const reported=!friendly&&radio.incident?.(sh,agent)
  if(!s.people){
   ending=friendly?3.5:2.6
   if(!friendly&&!reported)radio.call('overrun',true,giant?-1:0)
  }else if(!sh.left){
   if(!friendly&&!reported)radio.call('lost',true,giant?-1:0)
   for(const agent of mobs)if(nav&&!agent.street&&!agent.gone&&!agent.sinking&&agent.goal===sh.index){
    const j=nav.id(agent.p.x,agent.p.y)
    agent.goal=agent.vault||agent.fall?.air?pick(sh.index):nav.closest(j,shelters)
    agent.refresh=agent.progress=0;agent.best=Infinity
   }
  }else if(!friendly&&!reported)radio.call('breach',false,n)
  return n
 }
 // True footprint distance includes the returns of L-shaped buildings.
 // An intercepted leaper or a high roof next door isn't a roof strike.
 function distance(sh,hit,closest){
  const poly=sh.shape,p=hit.p
  let best=Infinity,inside=false
  for(let k=0;k<poly.length;k++){
   const [x,y]=poly[k],[u,v]=poly[(k+1)%poly.length],ax=u-x,ay=v-y
   if((y>p.y)!==(v>p.y)&&p.x<x+ax*(p.y-y)/ay)inside=!inside
   const t=clamp(((p.x-x)*ax+(p.y-y)*ay)/Math.max(.0001,ax*ax+ay*ay),0,1)
   const dx=x+ax*t-p.x,dy=y+ay*t-p.y,d=dx*dx+dy*dy
   if(d<best){best=d;closest.set(x+ax*t,y+ay*t,clamp(p.z,sh.z+1,sh.pos.z))}
  }
  if(!hit.air&&(hit.id===sh.id||inside&&!hit.id&&!hit.water&&p.z>=sh.z-.5&&p.z<=sh.pos.z+4)){
   closest.copy(p)
   return -1
  }
  return Math.hypot(inside?0:Math.sqrt(best),Math.max(0,p.z-sh.pos.z,sh.z-p.z))
 }
 // A perimeter alarm belongs to the occupied outline, including the
 // changing outline of a moving convoy. It never tags an individual.
 const contact={p:null,air:true}
 let scanAt=0,toneAt=0
 function perimeter(){
  if(ending||game.route||game.practice||game.t<scanAt||!game.hangar?.has?.('sentry'))return
  scanAt=game.t+.16
  let first=null,names=''
  for(const s of shelters){
   if(!s.left)continue
   const radius=s.scanRadius??=78+Math.max(...s.shape.map(([x,y])=>Math.hypot(s.pos.x-x,s.pos.y-y)))
   let closest=Infinity
   for(const m of mobs){
    if(m.gone||m.sinking||m.street||m.inside||m.hidden||m.emerging||m.fall)continue
    if(Math.abs(m.p.x-s.pos.x)>radius||Math.abs(m.p.y-s.pos.y)>radius)continue
    contact.p=m.p
    closest=Math.min(closest,distance(s,contact,mid))
    if(closest<=G.handling.ranges.alarm)break
   }
   if(closest<=76)s.lastContact=game.t
   else if(game.t-s.lastContact>6)s.latched=false
   if(closest>G.handling.ranges.alarm||s.latched||game.t<(s.rearm||0))continue
   s.latched=true;s.rearm=game.t+14;s.alertUntil=game.t+3.6
   if(!first)first=s
   names+=(names?' + ':'')+s.name.toUpperCase()
  }
  contact.p=null
  if(!first)return
  if(game.t>=toneAt){sound.perimeter?.(game.pan(first.pos));toneAt=game.t+1.6}
  radio.field?.('alarm')
  if(game.t>=lossTime)game.notice(names+'   /   CONTACT WITHIN 65 M',2.45)
 }
 function clearance(p){
  if(game.practice)return encounters?.clearance(p)??Infinity
  let d=Infinity
  const hit={p,air:true}
  for(const sh of shelters)if(sh.left)d=Math.min(d,distance(sh,hit,mid))
  return Math.min(d,support.clearance(p),encounters?.current?.mission?encounters.clearance(p):Infinity)
 }
 const warning=[1.6,6.8,21],injuryRange=[.48,3.8,12]
 // The reticle uses the same three-dimensional distance to the occupied
 // outline as a real impact. This is advisory and never locks the trigger.
 function exposure(hit,i){
  if(!hit)return 0
  if(game.practice)return encounters?.risk(hit,i)||0
  let risk=Math.max(support.exposure(hit.p,i),encounters?.current?.mission?encounters.risk(hit,i):0)
  for(const sh of shelters)if(sh.left){
   const d=distance(sh,hit,mid)
   if(d<0)return 3
   if(d<injuryRange[i])risk=Math.max(risk,2)
   else if(d<warning[i])risk=Math.max(risk,1)
  }
  return risk
 }
 function checkFire(hit,i,force=1){
  let risk=0,report,losses=0
  const contact=new V()
  for(const sh of shelters){
   if(!sh.left)continue
   const d=distance(sh,hit,contact),direct=d<0
   if(d>=warning[i])continue
   const f=Math.max(0,1-d/injuryRange[i])**2
   // The outer part of the warning band is harmless. Fractional injury
   // accumulates locally so the player can still clear a doorway.
   const harm=direct?[.013,.27,1][i]:[.0009,.074,.30][i]*f
   let severity=direct?2:1
   if(harm>0){
    const delta=Math.min(1-sh.loss,harm*force)
    sh.friendlyDamage=(sh.friendlyDamage||0)+delta
    G.merit?.friendly(hit.trace,delta)
    sh.loss=Math.min(1,sh.loss+harm*force)
    sh.injury+=force*(direct?[.091,1.55,sh.start][i]:[0,.43,2.7][i]*f)
    const n=sh.loss>=1?sh.left:Math.floor(sh.injury)
    sh.injury-=Math.floor(sh.injury)
    const lost=casualties(sh,n,true,G.debrief?.gun(i))
    losses+=lost
    if(lost)severity=3
    const volume=world.strike(sh,hit,i,contact,direct,harm*force)
    if(sh.loss>=1){
     severity=4;game.stats.structures++;game.groundSound(contact,'fracture','building_collapse',game.pan(contact),false,volume)
     fx.collapse(contact)
    }
    if(sh.loss<1&&harm>.09)game.groundSound(contact,'fracture','building_partial',game.pan(contact),false,volume)
    if(sh.loss>=1||harm>.092){
     fx.ignite(contact.clone(),sh.loss>=1?11:3+sh.loss*6,sh.loss>=1?24:12,sh.id)
     if(sh.loss>=1)fx.settle(sh.id,sh.z)
    }
   }
   if(severity>risk){report=sh;risk=severity}
  }
  if(!risk)return false
  if(i)radio.guide?.near()
  const spoke=radio.call(['','near','direct','casualty','destroyed'][risk])
  if(spoke||losses){
   const status=risk===4?'SHELTER DESTROYED':losses?'FRIENDLY KIA  '+losses:risk===2?'SHELTER HIT':'CHECK FIRE'
   game.notice(report.name.toUpperCase()+'  /  '+status,2.35)
   report.hurt=1
  }
  return true
 }
 function mapCrowd(){
  bins.clear()
  for(let j=0;j<mobs.length;j++){
   const m=mobs[j]
   if(m.hideout||m.street||m.fall||m.sinking||m.vault)continue
   const h=Math.floor(m.p.x/2)*65536+Math.floor(m.p.y/2)
   m.after=bins.get(h);m.hash=h;bins.set(h,m)
  }
 }
 const banks=new Map()
 let revision=0
 function floor(x,y){
  if(!nav||x<nav.ox-.5||x>=nav.ox+nav.n-.5||y<nav.oy-.5||y>=nav.oy+nav.n-.5)return world.floor(x,y)
  const k=nav.id(x,y),tile=nav.grid[k]
  if(tile===4)return nav.deck[k]+.085
  if(tile===5)return env.waterZ(x)
  if(tile===3)return ice.surface(x,y)
  const h=nav.burden?.height
  if(!h)return world.floor(x,y)
  const u=x-nav.ox,v=y-nav.oy,i=Math.floor(u),j=Math.floor(v),t=j*nav.n+i
  if(i<0||j<0||i>=nav.n-1||j>=nav.n-1)return world.floor(x,y)
  const a=u-i,b=v-j,row=t+nav.n
  return world.floor(x,y)+(1-b)*((1-a)*h[t]+a*h[t+1])+b*((1-a)*h[row]+a*h[row+1])
 }
 function bank(m,dt){
  // One scramble per narrow foothold. Others queue in the water and pull
  // themselves up in turn. Use a short downward hop in the other direction.
  const b=m.bank,p=m.p
  if(b.wait>0){b.wait-=dt;m.stride+=dt;return}
  const t=Math.min(1,b.time+=dt/b.span)
  const up=smoothstep(t,.12,.87),over=smoothstep(t,.45,1)
  m.climb=smoothstep(t,0,.26)*(1-smoothstep(t,.69,1))
  m.wade=1-up;m.stride+=dt*2.7
  p.x=b.x+over*(b.u-b.x);p.y=b.y+over*(b.v-b.y)
  p.z=b.z+(b.top-b.z)*up+.14*Math.sin(Math.PI*t)
  if(t===1){m.bank=null;m.refresh=m.stuck=m.progress=0;m.best=Infinity}
 }
 function exit(m,x,y,cell){
  const p=m.p,u=nav.x(cell),v=nav.y(cell)
  const key=Math.floor(u/1.85)*65536+Math.floor(v/1.85)
  const turn=Math.max(game.t,banks.get(key)||0)
  const span=(m.type===4?2.45:m.type===2?1.12:1.75)+random()*.46
  banks.set(key,turn+span*.54)
  m.bank={x,y,z:p.z,u,v,top:floor(u,v)+.05,wait:Math.min(5.5,turn-game.t),time:0,span}
  p.x=x;p.y=y;m.face=Math.atan2(v-y,u-x)
  m.vx=m.vy=m.jump=m.lift=0
  if(!game.stats.climbs++)radio.call('bank')
 }
 function breach(m,s,dt){
  game.journal?.contact(m.type)
  if(m.type===0){
   // Keep the first walker exposed to the player and the guards. The
   // pairing is local to this occupied shelter and consumes both walkers.
   const partner=s.walker
   if(!partner||partner===m||partner.gone||partner.sinking||partner.fall||partner.goal!==s.index){
    s.walker=m
    m.atDoor=(m.atDoor||0)+dt
    m.face=Math.atan2(s.pos.y-m.p.y,s.pos.x-m.p.x)
    m.vx=m.vy=0;m.stride+=dt*2
    // Resolve a lone walker even if a recessed doorway hides the guards.
    if(m.atDoor<5.4)return true
    // The defender finishes a lone walker in the doorway even when a
    // recessed facade blocked the earlier long shots.
    firingPoint(m,s)
    mid.copy(m.p);mid.z+=.98
    fx.guard(barrelTip,mid);sound.pistol(game.pan(barrelTip),true)
    kill(m,s.pos,1.9,true);s.walker=null
    return false
   }
  }
  // Fire at the door, only on the lethal breach. Keep the actual pair
  // alive for the charge's wind-up and radial knockdown. Never intercept
  // friendly fire, an unpaired walker or a breach a ward or brace stops.
  if(s.left===1&&(m.type===8||m.type===5||(!s.shield&&!(game.campaign?.run?.ward&&game.stats.treated<2)))&&
     game.hangar?.failsafe?.(s))return true
  if(m.type===0){s.walker.gone=true;s.walker=null}
  m.gone=true
  if(m.type===5){
   s.shield=0
   game.stats.breaches++
   detonate(m)
   const n=casualties(s,Math.ceil(s.left/2),false,5)
   game.notice(s.name+'  /  Bomb at the door  ·  '+n+' lost  ·  Braces gone',2.45)
   return false
  }
  if(s.shield&&m.type!==8){
   s.shield--;game.stats.braced++
   game.recorder?.event('brace',s,{source:G.debrief.source(m.type)})
   if(!radio.incident?.(s,m.type,'brace')&&!s.shield&&game.stats.braced<=2)radio.story?.(['BRACE'],true)
   firingPoint(m,s);mid.copy(m.p);mid.z+=.98
   fx.guard(barrelTip,mid);game.notice(s.name+'   /   Door brace held',1.45)
   return false
  }
  game.stats.breaches++
  if(m.type===8){
   s.loss=1;s.injury=0
   game.stats.structures++;game.stats.demolished++
   const p=m.p.clone().setZ(s.z+1.2)
   const volume=world.strike(s,{id:s.id,p},2,p,true,1)
   game.groundSound(s.pos,'fracture','building_collapse',game.pan(s.pos),false,volume)
   fx.collapse(s.pos);fx.settle(s.id,s.z)
  }
  casualties(s,kinds[m.type][4],false,m.type)
  if(m.type===8)game.notice(s.name.toUpperCase()+'  /  SHELTER DEMOLISHED',2.45)
  return false
 }
 function walk(m,dt){
  const p=m.p,s=shelters[m.goal],cell=nav.id(p.x,p.y)
  if(m.bank){bank(m,dt);return true}
  if(support.active&&support.intercept(m,dt,nav))return true
  const wading=nav.grid[cell]===5&&!ice.active
  m.wade=clamp(m.wade+dt*(wading?3.9:-4.8),0,1)
  const distance=nav.length[m.goal][cell]
  if(m.type===5&&s.left&&distance>0&&distance<=46&&!m.warned&&!game.campaign?.run?.scene?.convoy){
   m.warned=radio.bomb?.(m,s)
  }
  const scene=game.campaign?.run?.scene
  if(scene?.convoy?scene.pursuit(m,s):distance===0&&nav.steps[m.goal][cell]===5)return breach(m,s,dt)
  if(s.walker===m)s.walker=null
  m.atDoor=0
  // Count walking time only. Riding a blast, lying prone, hiding,
  // boarding a roof and attacking an escort do not use this budget.
  if(!scene?.convoy&&!nav.busy){
   if(m.routeGoal!==m.goal||m.routeVersion!==nav.revision||distance<m.checkpoint-.7){
    m.routeGoal=m.goal;m.routeVersion=nav.revision;m.checkpoint=distance;m.stationary=0
   }else if((m.stationary+=dt)>=5){
    // Rejoin a valid cell at the edge of a crater or fallen span.
    if(!nav.usable[cell]){updatePath(m);if(m.gone)return false}
    if(m.stationary>16){
     // No credit, kill, casualty or reward for an unreachable approach.
     // Stop waiting for the attacker, which has lost its path to the post.
     game.recorder?.event('cutOff',s,{type:m.type,cell,range:Math.round(distance)})
     disperse(m)
     return true
    }
    m.stuck=1.5;m.refresh=0
   }
  }
  if(distance<m.best-.7){m.best=distance;m.progress=0}
  m.progress+=dt
  if(m.progress>1.3){m.stuck=1.32;m.refresh=0;m.progress=0;m.best=distance}
  if(m.stuck)m.stuck=Math.max(0,m.stuck-dt)
  if((m.refresh-=dt)<=0||Math.abs(m.tx-p.x)+Math.abs(m.ty-p.y)<.52)nav.steer(m)
  const u=m.tx-p.x,v=m.ty-p.y,len=Math.max(.001,Math.hypot(u,v))
  let ax=u/len,ay=v/len
  if(wading){m.leap=m.lift=m.jump=0}
  else if(m.type===9){
   // Short running bounds with a readable crouch before each takeoff.
   // Preserve the street flow field throughout, including tight bends.
   const ready=m.age-m.nextLeap
   m.dip=distance>6?smoothstep(ready,-.39,-.07)*(1-smoothstep(ready,-.07,.06)):0
   if(ready>=0&&distance>6){
    m.leap=.84;m.nextLeap=m.age+2.42+random()*.85
   }
   m.leap=Math.max(0,m.leap-dt)
   const arc=m.leap/.84
   m.jump=4*arc*(1-arc);m.lift=2.32*m.jump
  }else if(m.type===2){
   if(m.age>=m.nextLeap&&distance>5){
    if(distance>17&&leaps.start(m))return true
    m.leap=.94;m.nextLeap=m.age+3.1+random()*1.8
   }
   m.leap=Math.max(0,m.leap-dt)
   const a=m.leap/.94
   m.jump=4*a*(1-a);m.lift=4.8*m.jump
  }
  // Constant-size local bins replace an all-pairs crowd search. Blend a
  // sideways separation component without pushing a neighbour into a wall.
  if(!m.stuck&&distance>1.8&&m.lift<1){
   let dx=0,dy=0
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    for(let b=bins.get(m.hash+i*65536+j);b;b=b.after){
     if(b===m||b.lift>1||b.vault)continue
     const x=p.x-b.p.x,y=p.y-b.p.y,r=m.radius+b.radius+(m.type===3?.32:.57)
     const d2=x*x+y*y
     if(d2>=r*r||d2<.000001)continue
     const f=(r/Math.sqrt(d2)-1)*.79
     dx+=x*f;dy+=y*f
    }
   }
   const parallel=clamp(dx*ax+dy*ay,-.44,.24)
   const across=clamp(dx*ay-dy*ax,-.86,.86)
   const x=ax*(1+parallel)+ay*across
   ay=ay*(1+parallel)-ax*across;ax=x
  }
  // Uneven footfalls, a dragging side and short quadruped lunges.
  // Stagger stays inside navigation. It cannot displace a body through a wall.
  const beat=sin(m.stride+m.flaw),slow=m.type===0||m.type===4||m.type===7||m.type===8
  const pace=m.type===6?1+.41*beat:slow?1+.225*beat+.105*sin(m.stride*2):1+.084*beat
  if(!wading&&!m.stuck){
   const tilt=m.limp*(sin(m.stride*.43+m.flaw)+.67*sin(m.age*1.52+m.flaw))
   ax-=tilt*ay;ay+=tilt*ax
  }
  const speed=(m.age<m.slowUntil?.50:m.age<m.rushUntil?1.38:1)*(wading?Math.min(1.02,m.speed*.29):m.speed*pace)*(1+2.6*m.jump)*(1-(m.dip||0)*.62)*(1-(nav.burden?.rough[cell]||0)/255)
  const f=m.stuck?1:1-Math.exp(-dt*12)
  m.vx+=f*(speed*ax-m.vx);m.vy+=f*(speed*ay-m.vy)
  const theta=Math.atan2(m.vy,m.vx)
  m.face+=Math.atan2(sin(theta-m.face),cos(theta-m.face))*Math.min(1,dt*11)
  const step=Math.min(dt,len/Math.max(.1,Math.hypot(m.vx,m.vy)))
  const x=p.x,y=p.y
  if(!nav.advance(m,m.vx*step,m.vy*step))m.stuck=.52
  const to=nav.id(p.x,p.y)
  if(wading&&nav.grid[to]!==5){exit(m,x,y,to);return true}
  G.footfall(m,Math.hypot(p.x-x,p.y-y))
  const z=floor(p.x,p.y)+m.lift+.05-.94*m.wade
  if(wading&&(m.ripple-=dt)<0){
   mid.set(p.x,p.y,env.waterZ(p.x)+.05)
   fx.emit(6,mid,0,0,.04,1.14,.91,0,.35)
   m.ripple=.74+random()*.58
  }
  p.z=wading||Math.abs(p.z-z)>1.55&&!m.jump?p.z+(z-p.z)*Math.min(1,dt*10):z
  return true
 }
 function throwBody(m,center,force,dead,lift=0){
  const above=m.vault||m.fall?.air
  const landing=above&&!dead?leaps.street(m).p:null
  crowd.toss(m,center,force,dead,!!above,landing,lift)
  if(above){
   m.vault=null;m.nextLeap=m.age+3.4;m.dip=m.lift=0
  }
 }
 function onLanding(m,f){
  const shot=f.launch
  f.launch=null
  if(f.drop<=6)return
  m.hp-=(f.drop-6)*3
  m.hurt=.22
  if(m.hp>0)return
  if(shot.trace)G.merit.contact(shot.trace,true,m.type)
  game.stats.largest=Math.max(game.stats.largest,++shot.kills)
  kill(m,m.p,0,false,0,true)
 }
 function kill(m,center,force,assisted=false,lift=0,landed=false){
  if(!assisted&&!m.exitAfter)game.journal?.contact(m.type)
  if(landed)crowd.retire(m)
  else if(!m.inside)throwBody(m,center,force,true,lift)
  m.gone=true;m.burn=null
  if(!game.practice||!assisted)game.stats.kills++
  if(!assisted&&game.practice)encounters?.assisted(m)
  if(!assisted)game.city?.score(!!(game.practice||game.route||m.street&&hunt))
  if(m.street&&hunt)hunt.passingKill()
  if(m.street&&!m.strayed&&!assisted)game.hangar?.contact()
  if(!game.practice&&m.street&&!m.strayed&&!game.route&&game.tour){
   // The current sector score already includes this kill. Count it once
   // towards the approach bonus as well, even when the shell arrived late.
   game.tour.enRoute++
   if(game.tour.relief<12&&game.stats.wave===1){
    game.tour.relief++;game.stats.intercepted++
   }
  }
  if(assisted)game.stats.assisted++
  if(m.type===8){game.stats.giants++;radio.guide?.down(m)}
  if(m.type===5)detonate(m)
 }
 // Separate secondary front. Only an actual door breach costs shelter lives.
 function detonate(m){
  const p=m.p.clone(),radius=24
  radio.volatile?.(m)
  fx.burst(p,13,false,1.3,null,'plain',radius)
  fx.fuel?.(p,{radius:15,h:2.1,k:.66,id:m.id,key:'volatile'+m.id},true)
  fx.pressure?.(p,radius,.65,true,world.floor,23,0,radius)
  const pan=game.pan(p)
  game.groundSound(p,'hit',2,false,pan,.9)
  game.groundSound(p,'fuel',pan,.8,true)
  front(p,2,1,true,{radius,waveTime:.65,power:160,round:'volatile',force:.85})
 }
 // The visible front and impulse share the same timing. Dust travels farther.
 // Death and knockdown have separate radii. Live ragdolls rejoin the path.
 function front(p,i,scale=1,secondary=false,w=game.guns[i]){
  const f={p:p.clone(),i,w,r:w.radius*scale,dt:0,life:w.waveTime,scale,
   kills:0,hits:0,clean:0,secondary,seen:new Set()}
  fronts.push(f);return f
 }
 function fuel(p,radius,blocked){
  const f=front(p,2,1,true,{radius,waveTime:.46,power:76,round:'fuel'})
  f.fuel=true;f.blocked=blocked
  if(game.practice)return
  const contact=new V()
  let lost=0
  for(const s of shelters){
   if(!s.left)continue
   const d=distance(s,{p,air:true},contact)
   if(d>.83*radius)continue
   const n=Math.ceil(2.5*(1-smoothstep(d/radius,.18,.84)))
   lost+=casualties(s,n,true,'Tank fire')
  }
  if(lost){radio.call('casualty');game.notice('Tank fire   /   '+lost+' friendly casualties',2.2)}
 }
 function impact(hit,i,w=game.guns[i]){
  if(game.practice&&!patrolGround)return
  hunt?.hit(hit,i,w)
  ambush?.reaction(hit,i)
  const f=front(hit.p,i,hit.water?.76:1,false,w)
  f.trace=hit.trace
  f.unsafe=!game.practice&&checkFire(hit,i,w.force);f.departed=hit.departed
  f.doused=w.round==='ember'&&hit.water
  if(w.round==='ember'&&!hit.water&&!hit.air){
   // Heat catches later arrivals as well as the first rank.
   f.hot=w.fireTime;f.next=0
   f.p.z=floor(hit.p.x,hit.p.y)+.4
  }
 }
 function pulse(sh,charge=G.hangar?.charges.pulse){
  const p=sh.pos.clone();p.z=sh.z+.38
  const f=front(p,2,1,true,{radius:charge?.radius||G.handling.ranges.pulse,waveTime:charge?.duration||G.hangar?.charges.pulse.duration||1.2,power:0})
  charging=f;f.sonic=true;f.windup=charge?.windup??1.34
  f.dt=-f.windup;f.pans=[]
  game.sound.pulse?.(game.pan(p),charge?.sound)
  fx.gather?.(p,f.r,f.windup,floor)
 }
 // Only the exposed contacts within range are held. Keep shelter defence,
 // gravity, drowning, fires, shots and distant approaches running normally.
 function pinned(m){
  if(!charging||m.inside||m.sinking||m.fall||m.vault&&!m.vault.rest||charging.seen.has(m.id))return false
  const p=charging.p
  return (m.p.x-p.x)**2+(m.p.y-p.y)**2<=(charging.r+m.radius)**2
 }
 function scatter(m,f,frac){
  // Break the pair at the door before either member can inflict a casualty.
  m.atDoor=0
  if(shelters[m.goal]?.walker===m)shelters[m.goal].walker=null
  m.emerging=m.bank=null;m.climb=m.wade=m.dip=m.lift=m.leap=m.jump=0
  const x=m.p.x,y=m.p.y,d=Math.hypot(x-f.p.x,y-f.p.y)
  const dx=d>.01?(x-f.p.x)/d:cos(m.face),dy=d>.01?(y-f.p.y)/d:sin(m.face)
  const metres=10-5*frac
  throwBody(m,f.p,8.2,false)
  if(!m.fall.air)m.fall.push={x,y,dx:dx*metres,dy:dy*metres}
  m.fall.hold=5+(m.id%7-3)*.08
  f.pans.push(game.pan(m.p))
  if(!replyAt)replyAt=game.t+4.96-(f.windup+f.dt)
  game.stats.tossed++;game.stats.repulsed=(game.stats.repulsed||0)+1
 }
 // A fresh giant can shrug off area damage, including a nearby heavy
 // blast. Only a centred hit reaches the weak point. Do this at impact
 // so movement during flight, other bodies and mixed calibres still count.
 function giantDamage(f,d,frac){
  if(f.secondary)return 0
  // A direct service hit remains lethal. HE gives a little more
  // tolerance. Concussion trades penetration for crowd control.
  const centre=(f.i===2?f.w.round==='wave'?58:240:[20,80][f.i]*(f.w.mult??1)*(f.w.force??1))
  if(f.i===2&&f.w.round==='plain'&&f.w.mult>=1&&d<=2.1)return centre
  if(d<=1.24)return centre
  const splash=[4,12,54][f.i]*f.scale*(f.w.force??1)*(1-smoothstep(frac,.18,.78))
  return splash+(centre-splash)*(1-smoothstep(d,1.24,f.i===0?1.9:3.85))
 }
 // A patch belongs to its shell. A burn belongs to its victim, so running
 // out of the patch, switching guns or ending the patch can't duplicate kills.
 // Only living contacts are retained. Fields overlap without stacking DPS.
 let burning=false
 function touch(m,f,d,first){
  if(m.type===8||m.wade>.26)return
  const w=f.w,already=f.seen.has(m.id),heavy=f.i===2
  if(!already){
   f.seen.add(m.id)
   if(!f.hits++){game.stats.hits++;G.merit?.contact(f.trace)}
   if(!first&&f.hits>1&&!f.called)f.called=radio.field?.('burn')
   game.hitConfirm=.21
   // Only the expanding flash carries the initial heat. Walking back in
   // refreshes the same burn, never the flash damage.
   // The pressure core is much smaller than the burning footprint.
   // Outer contacts ignite without absorbing the impact a second time.
   if(first&&d<w.flashRadius){
    m.hp-=Math.min(m.max*w.flashCap,w.power)*(1-smoothstep(d,.24*w.flashRadius,w.flashRadius))
    m.hurt=.19
    if(m.hp<=0){finishBurn(m,f);return}
   }
  }
  if(!m.burn)m.burn={source:f,next:0,left:0}
  const linger=heavy?8:3.25
  if(m.burn.left<linger){m.burn.left=linger;m.burn.source=f}
  m.burn.inside=.18
  burning=true
 }
 function finishBurn(m,f){
  m.burn=null
  G.merit?.contact(f.trace,true,m.type)
  kill(m,f.p,1.3)
  game.stats.largest=Math.max(game.stats.largest,++f.kills)
 }
 function tickFire(dt){
  burning=false
  let budget=8
  for(const m of mobs){
   const b=m.burn
   if(!b)continue
   if(m.gone||m.sinking||m.wade>.26){m.burn=null;continue}
   const sec=Math.min(dt,b.left),inside=Math.min(sec,b.inside)
   m.hp-=5.9*sec+3.1*inside
   b.left-=sec;b.inside-=inside
   if(m.hp<=0){finishBurn(m,b.source);continue}
   if(b.left<=0){m.burn=null;continue}
   burning=true
   // Use the ordinary pooled particles, with a hard budget per frame
   // regardless of swarm size. Tint on the body is visible between wisps.
   if((b.next-=dt)<=0&&budget>0){
    budget--;b.next=.21+random()*.15
    mid.copy(m.p);mid.z+=m.fall?.25:.86
    fx.emit(25,mid,.2,-.12,1.16,.83+random()*.4,.47,0,1.35)
    if((m.id&3)===0)fx.emit(0,mid,0,.2,2.1,1.13,.77,0,.51,.09)
   }
  }
 }
 // Skip warnings for targets already inside an expanding impact.
 // A lingering fire alone may leave a contact free to advance.
 function incomingBlast(m){
  return fronts.some(f=>f.dt<f.life&&!f.seen.has(m.id)&&f.p.distanceToSquared(m.p)<f.r*f.r)
 }
 function blasts(dt){
  for(let j=fronts.length-1;j>=0;j--){
   const f=fronts[j],w=f.w
   f.dt+=dt
   if(f.sonic){
    // Align after a slow render frame. Silent play and accelerated tests
    // use simulation time and never wait for audio to download or unlock.
    const audioAge=game.sound.pulseAge?.()
    if(audioAge>0){
     const now=audioAge-f.windup
     // Follow the take through small clock skew. Fall back to the local
     // simulation if the audio device is suspended or runs out of time.
     if(f.dt-now<.095)f.dt=Math.max(f.dt-dt,now)
    }
    if(f.dt<0)continue
    if(!f.launched){
     f.launched=true
     fx.pressure(f.p,f.r,f.life,true,floor,28,Math.min(f.dt,f.life))
    }
   }
   const t=Math.min(1,f.dt/f.life)
   const airborne=f.dt-dt<f.life
   if(f.hot&&f.dt>=f.hot){
    radio.guide?.assess(f)
    fronts.splice(j,1);continue
   }
   if(f.hot&&t===1&&f.dt<f.next)continue
   if(f.hot&&t===1)f.next=f.dt+.12
   const radius=f.r*(2*t-t*t),fire=w.round==='ember',wave=w.round==='wave'
   if(!f.sonic&&support.active)support.blast(f,radius)
   if(encounters?.active)encounters.blast(f,radius)
   for(const m of mobs){
    if(m.gone||m.sinking||!f.hot&&f.seen.has(m.id))continue
    if(m.inside){if(!f.hot)f.seen.add(m.id);continue}
    // The ground fire follows the terrain. A jumper in midair can cross
    // it, but a landing on a burning street or roof starts a burn.
    const d=Math.max(0,(f.sonic||f.hot?Math.hypot(m.p.x-f.p.x,m.p.y-f.p.y):f.p.distanceTo(m.p))-m.radius)
    if(d>radius)continue
    const frac=d/f.r
    if(fire){
     if(!f.doused&&(airborne||!(m.vault&&!m.vault.rest||m.fall?.air||m.lift>2.2)))touch(m,f,d,airborne)
     continue
    }
    f.seen.add(m.id)
    if(f.sonic){scatter(m,f,frac);continue}
    if(f.fuel&&f.blocked(m.p))continue
    // Plated attackers resist medium splash. A short rotary burst
    // penetrates without spending the heavy round.
    const armour=m.type===7&&f.i===1?.46:1
    const giant=m.type===8,stagger=(wave||f.fuel)&&f.i===2
    const strength=giant?giantDamage(f,d,frac):w.power*f.scale*(wave?1-smoothstep(frac,.14,.42):armour*(1-smoothstep(frac,.26,.88)))
    // Heavy shots also throw the outer ranks, even when armour absorbs damage.
    const impulse=(wave?(giant?4.8:stagger?19:10):[3.6,13.4,27.5][f.i])*(w.force??1)*f.scale*(1-.66*frac)*(m.type===4?.7:1)
    if((giant&&!stagger||f.i===0)&&strength<1)continue
    if(!f.hits++&&!f.secondary)game.stats.hits++
    game.hitConfirm=.21
    // A shell just beside the feet kicks upward. Keep centre hits and
    // grazing shock fronts, rescue pulses and roof landings unchanged.
    const lift=!giant&&!f.secondary&&!f.fuel&&f.i&&!m.vault&&!m.fall&&!m.lift?
     (f.i===2?31:24)*f.scale*(m.type===4?.72:1)*smoothstep(frac,.14,.42)*(1-smoothstep(frac,.54,.75)):0
    const untouched=m.hp===m.max
    m.hp-=strength;m.hurt=.22
    if(f.trace)G.merit.contact(f.trace,m.hp<=0,m.type)
    if(m.hp<=0){
     kill(m,f.p,impulse,false,lift);f.kills++
     if(untouched)f.clean++
     game.stats.largest=Math.max(game.stats.largest,f.kills)
    }else if(giant&&!stagger){
     // No endless stagger lock from small blasts or secondary fires.
     m.hurt=.27;m.stride+=.085
     if(f.i===2&&!f.unsafe)radio.guide?.glance(m)
    }else if(f.i>0||untouched&&!m.fall&&strength>=m.max*(w.force??1)){
     // Preserve the rotary's old knockdown footprint. A marginal hit that
     // used to kill now trips the target once. Repeated fire cannot pin it.
     // A pressure shell cannot curtail the longer rescue pulse.
     if((wave||f.fuel)&&m.fall?.hold)continue
     if(m.atDoor){m.atDoor=0;if(shelters[m.goal]?.walker===m)shelters[m.goal].walker=null}
     throwBody(m,f.p,impulse,false,lift);game.stats.tossed++
     if(lift>0){m.fall.launch=f;m.fall.peak=m.bones[2]}
     if(f.i===0)m.fall.stagger=true
     else if(giant){m.fall.stagger=true;radio.field?.('giant')}
     else if(wave&&(f.tosses=(f.tosses||0)+1)===4)radio.field?.('concussion')
     m.emerging=m.bank=null;m.climb=m.wade=m.dip=m.lift=m.leap=m.jump=0
    }
   }
   if(f.i===2&&!f.secondary&&!f.unsafe&&!f.fuel&&!f.sonic){
    game.stats.bestShot=Math.max(game.stats.bestShot,f.clean)
    if(f.clean>=8&&!f.reported&&(f.clean>=12||t>=.99)){
     f.reported=true
     if(radio.call('outstanding',false,f.clean))game.stats.commendations++
    }
   }
   if(f.sonic){
    if(f.pans.length){game.sound.pulseHits?.(f.pans);f.pans.length=0}
    if(t===1&&charging===f)charging=null
   }
   if(t===1&&!f.hot){if(!f.sonic&&!f.fuel)radio.guide?.assess(f);fronts.splice(j,1)}
  }
  if(burning)tickFire(dt)
 }

 // Find the defending face, rather than drawing a tracer out of the roof.
 function firingPoint(m,s,reach=35,geometryOnly=false){
  let best=Infinity
  const p=m.p
  const poly=s.shape
  for(let k=0;k<poly.length;k++){
   const [x,y]=poly[k],[u,v]=poly[(k+1)%poly.length],ax=u-x,ay=v-y
   const t=clamp(((p.x-x)*ax+(p.y-y)*ay)/Math.max(.01,ax*ax+ay*ay),.08,.92)
   const dx=x+ax*t-p.x,dy=y+ay*t-p.y,d=dx*dx+dy*dy
   if(d<best){best=d;barrelTip.set(p.x+dx,p.y+dy,s.z+2.42)}
  }
  if(best>reach*reach)return false
  return geometryOnly||clearShot(p,best)
 }
 function clearShot(p,best){
  // Leave the padded wall strip before testing the outside of the building.
  const h=Math.min(.99,2.4/Math.max(1,Math.sqrt(best)))
  return nav.line(barrelTip.x+(p.x-barrelTip.x)*h,barrelTip.y+(p.y-barrelTip.y)*h,p.x,p.y)
 }
 // Covering fire is presentation only. The original guards() below
 // remains the sole source of regular hits, damage and ammunition timing.
 let scanFire=0
 const sectors=Array.from({length:4},()=>({from:new V(),target:null,eta:0}))
 function coverFire(dt){
  if((scanFire-=dt)>0||!mobs.length||!game.handling)return
  scanFire=.21
  let reports=0
  for(const s of shelters){
   if(!s.left||!s.shape?.length)continue
   const burst=s.coverBurst??=[0,0,0,0]
   const lead=game.handling.delay(0,game.handling.distance(s.pos))+4.5
   for(const side of sectors){side.target=null;side.eta=Infinity}
   for(const m of mobs){
    if(m.goal!==s.index||m.inside||m.street||m.gone||m.sinking||m.fall||m.vault||m.lift>1||m.hideout)continue
    const speed=Math.max(m.speed*(m.age<m.rushUntil?1.5:1.16),Math.hypot(m.vx,m.vy))
    const reach=clamp(speed*lead,46,90)
    if(!firingPoint(m,s,reach,true))continue
    const dx=m.p.x-barrelTip.x,dy=m.p.y-barrelTip.y
    const k=Math.abs(dx)>Math.abs(dy)?(dx>0?0:1):(dy>0?2:3)
    const side=sectors[k],eta=Math.hypot(dx,dy)/speed
    if(eta>=side.eta||!clearShot(m.p,dx*dx+dy*dy))continue
    side.target=m;side.eta=eta;side.from.copy(barrelTip)
   }
   for(let k=0;k<4;k++){
    const {target,from}=sectors[k]
    if(!target){burst[k]=0;continue}
    if(burst[k]===0||burst[k]===1){
     mid.copy(target.p);mid.z+=1
     fx.guard(from,mid,true)
     // Monitor the local radio feed now. Ground sound alone arrives
     // several seconds after the tracer at high altitude.
     if(reports++<2&&sound.enabled)sound.pistol(game.pan(mid),true)
    }
    burst[k]=(burst[k]+1)%8
   }
  }
 }
 function guards(s,dt){
  s.hurt=Math.max(0,s.hurt-dt)
  if(!s.left||(s.next-=dt)>0)return
  const equipped=game.hangar?.has?.('guard')||game.campaign?.run?.kit.has('guard')
  const reach=G.handling.ranges.guard[equipped?1:0]
  let nearest=null,best=reach+10
  for(const m of mobs){
   if(m.inside||m.street||m.gone||m.sinking||m.fall||m.goal!==s.index||m.vault||m.lift>1)continue
   const d=nav.length[s.index][nav.id(m.p.x,m.p.y)]
   if(d<best){best=d;nearest=m}
  }
  s.next=.17
  if(!nearest||!firingPoint(nearest,s,reach))return
  const m=nearest,p=m.p
  const rifle=equipped||s.rifles||game.campaign?.run?.post
  const hit=random()<(rifle?.56:.39)
  mid.copy(p);mid.z+=1
  if(!hit){mid.x+=random()*3-1.5;mid.y+=random()*3-1.5}
  fx.guard(barrelTip,mid)
  sound.pistol(game.pan(barrelTip),true)
  if(hit){
   if(m.type!==8)m.hp-=rifle?6.6:4.2
   m.hurt=.11
   if(m.hp<=0)kill(m,barrelTip,2.8,true)
  }
  s.rounds++
  s.next=(rifle?.78:1)*(s.rounds%3===0?1.86+random()*.78:.33+random()*.14)*(s.left<=3?1.45:1)/(1+.095*Math.min(s.left,s.backup))
 }
 function updatePath(m){
  // A falling span can leave an actor over the gap, or stranded on a
  // newly inaccessible cell. Drop into the ford or recover to its near lip.
  const p=m.p,i=nav.id(p.x,p.y)
  m.refresh=m.progress=0;m.best=Infinity;m.vx*=.45;m.vy*=.45
  if(nav.usable[i])return
  if(ice.trap(m)){ice.drown(m);return}
  if(nav.grid[i]===3||nav.grid[i]===5&&ice.active){ice.drown(m);return}
  for(let r=1;r<24;r++)for(let j=0;j<20;j++){
   const k=nav.id(p.x+r*cos(j*turn/20),p.y+r*sin(j*turn/20))
   if(nav.usable[k]){
    p.set(nav.x(k),nav.y(k),floor(nav.x(k),nav.y(k))+.08);m.bank=null;return
   }
  }
  m.gone=true
 }
 // A broken attack does not despawn. Walk away on the same local ground
 // until the straggler is out of sight. Credit only a real subsequent hit.
 function disperse(m){
  m.strayed=true;m.outside=0;m.exitAfter=game.t+14
  m.street={coast(m,dt){
   const p=m.p
   if(m.turnAt==null||game.t>=m.turnAt){
    const away=shelters[m.goal].pos
    m.retreat=Math.atan2(p.y-away.y,p.x-away.x)+(random()-.5)*1.8
    m.turnAt=game.t+2+random()*3
   }
   m.face+=Math.atan2(sin(m.retreat-m.face),cos(m.retreat-m.face))*Math.min(1,dt*4)
   const step=dt*m.speed*.71,x=p.x+cos(m.face)*step,y=p.y+sin(m.face)*step
   if(!nav.valid(x,y)||ice.open(x,y)||nav.grid[nav.id(x,y)]===5){
    m.retreat+=1.54;m.turnAt=game.t+1;return
   }
   p.set(x,y,floor(x,y)+.05);G.footfall(m,step)
  }}
 }
 function scattered(m){
  if(m.type===8||m.fall||m.vault||m.bank||m.hideout||m.emerging||m.sinking||m.burn||
    m.hurt>0||pinned(m)||m.age<7||nav.length[m.goal][nav.id(m.p.x,m.p.y)]<94)return false
  for(const s of shelters)if(s.left&&Math.hypot(s.pos.x-m.p.x,s.pos.y-m.p.y)<87)return false
  if(game.rounds.some(q=>q.hit.p.distanceToSquared(m.p)<60*60))return false
  return true
 }
 // No time limit on fighting. Only release the last isolated remnant of
 // a broken wave. Wait for actual spawns, civilians, and scripted events.
 function regroup(dt,scene){
  const count=mobs.length-optional
  if(count<1||count>2||events.length<6||incoming||ending||wait>0||elapsed<19||
     support.active||scene?.waiting||scene?.convoy||nav.busy||game.stats.people<=0||
     mobs.some(m=>!m.street&&!scattered(m))){isolated=0;return}
  isolated+=dt
  if(isolated<6)return
  for(const m of mobs)if(!m.street){
   game.recorder?.event('dispersed',shelters[m.goal],{type:m.type,range:Math.round(nav.length[m.goal][nav.id(m.p.x,m.p.y)])})
   disperse(m);optional++
  }
  isolated=0
 }
 // A straggler remains a target of opportunity. It stays on its own
 // street, cannot cost civilians and never holds the next wave open.
 function passBy(m,dt){
  if(m.hideout&&ambush?.tick(m,dt,null,kill))return !m.gone
  if(m.fall){crowd.step(m,dt,transitGround||nav);if(m.gone)return false}
  else if(m.strayed)m.street.coast(m,dt)
  else game.flight.coast(m,dt)
  if(game.t<m.exitAfter||m.fall||m.hurt>0)return true
  if(!env.camera)return false
  const p=projected.copy(m.p).project(env.camera)
  if(Math.abs(p.x)<1.17&&Math.abs(p.y)<1.17&&p.z>=-1&&p.z<=1){m.outside=0;return true}
  if((m.outside+=dt)<2)return true
  if(game.rounds.some(q=>q.hit.p.distanceToSquared(m.p)<72*72))return true
  return fronts.some(f=>f.p.distanceToSquared(m.p)<(f.r+6)**2)
 }
 function tick(dt){
  radio.tick(dt)
  support.coast(dt)
  if(!game.practice&&encounters?.current)encounters.tick(dt,mobs)
  if(replyAt&&game.t>=replyAt){
   replyAt=0
   if(!ending)radio.field?.(Math.random()<.26?'sonicQuiet':'sonic')
  }
  if((game.practice||game.route||hunt||optional)&&(spacingIn-=dt)<=0){
   G.roamers.spacing(mobs)
   spacingIn=.08
  }
  if(formerHunt&&Math.hypot(game.base.x-formerHunt.x,game.base.y-formerHunt.y)>485)retire()
  if(hunt){
   blasts(dt);hunt.tick(dt);crowd.render(dt,mobs,nav||patrolGround)
   return
  }
  if(game.practice){
   if(patrolGround){
    blasts(dt)
    encounters?.tick(dt,mobs)
    ambush?.scan(mobs,null)
    let k=0
    for(const m of mobs){
     if(m.gone)continue
     if(pinned(m)){mobs[k++]=m;continue}
     m.age+=dt;m.hurt=Math.max(0,m.hurt-dt)
     if(m.hideout&&ambush.tick(m,dt,null,kill)){if(!m.gone)mobs[k++]=m;continue}
     if(m.fall){crowd.step(m,dt,patrolGround);if(m.gone)continue}
     else if(!encounters?.engage(m,dt))game.flight.coast(m,dt)
     mobs[k++]=m
    }
    mobs.length=k;patrolGround.refresh(mobs);crowd.render(dt,mobs,patrolGround)
   }
   return
  }
  if(game.route&&!ending){
   for(const sh of shelters)sh.hurt=Math.max(0,sh.hurt-dt)
   blasts(dt)
   game.flight.contacts(dt,mobs,crowd,create)
   crowd.render(dt,mobs,game.route.ground)
   return
  }
  const s=game.stats
  if(ending){
   ending-=dt;crowd.render(dt,mobs,game.route?.ground||nav)
   if(ending<=0){
    if(game.rounds.length||world.tanks?.pending||radio.remaining>.05)ending=.12
    else game.finish(s.people>0&&(!s.assignment||s.assignment.state==='complete'))
   }
   return
  }
  const scene=game.campaign?.run?.scene
  if(scene){
   scene.tick(dt,gallery)
   if(scene.failed){game.notice(scene.failure(),2.75);ending=2.8;return}
   if(scene.delivered){
    game.notice(game.site.story.id==='F28'?'Bus six is through':'Supplies delivered',2.45);radio.support('convoySafe',true);ending=3.35;return
   }
   if(scene.convoy&&!incoming&&s.wave<s.stages.length&&scene.progress>=s.wave*.87/s.stages.length)beginWave()
  }
  if(wait>0){
   wait-=dt
   if(wait<=0)beginWave()
  }
  if(revision!==nav.revision){
   revision=nav.revision
   for(const m of mobs)if(!m.hideout&&!m.street&&!m.sinking&&!m.gone&&!m.vault&&!m.emerging&&!m.fall?.air)updatePath(m)
  }
  elapsed+=dt
  if(incoming&&events[next].at<=elapsed){
   arrivals.view()
   while(incoming&&events[next].at<=elapsed){
    if(!spawn(events[next])){
     // Keep the contact scheduled if a pan has just exposed every entry.
     // Retry after the orbit moves. Never fall back to a visible street.
     events[next].at=elapsed+.22;break
    }
    incoming--;next++
   }
  }
  blasts(dt)
  if(!ending)support.tick(dt,elapsed,shelters)
  perimeter()
  if(!ending&&s.assignment?.state==='failed'){
   game.notice('Objective failed   /   '+game.site.order.name,2.7)
   ending=3.1
  }
  if(!ending)coverFire(dt)
  for(const sh of shelters)guards(sh,dt)
  if(!ending)ambush?.scan(mobs,nav)
  mapCrowd();leaps.frame()
  let keep=0,near=Infinity
  optional=0
  for(let j=0;j<mobs.length;j++){
   const m=mobs[j]
   if(m.gone)continue
   if(pinned(m)){mobs[keep++]=m;if(m.street)optional++;continue}
   m.age+=dt;if(m.hidden)m.hidden=Math.max(0,m.hidden-dt)
   m.hurt=Math.max(0,m.hurt-dt)
   if(m.street){
    if(passBy(m,dt)){mobs[keep++]=m;optional++}
    continue
   }
   if(m.hideout){
    if(ambush.tick(m,dt,nav,kill)){
     if(!m.gone){if(!m.hideout)updatePath(m);mobs[keep++]=m}
     continue
    }
    if(!m.fall)updatePath(m)
   }
   if(m.emerging){
    const {start,end,span}=m.emerging
    if(m.fall||m.sinking)m.emerging=null
    else{
     const f=Math.min(1,m.age/span)
     m.p.lerpVectors(start,end,f);G.footfall(m,m.speed*dt)
     if(f<1){mobs[keep++]=m;continue}
     m.emerging=null;updatePath(m)
    }
   }
   if(!ending){
    if(!m.sinking&&!m.vault&&!m.fall?.air&&ice.trap(m))ice.drown(m)
    if(m.sinking){
     if((m.sinking-=dt)<=0){s.kills++;game.city?.score(game.practice||game.route);continue}
     m.p.z-=dt*4.5
     if(m.fall)for(let k=2;k<45;k+=3)m.bones[k]-=dt*4.5
     mobs[keep++]=m;continue
    }
    if(m.fall){crowd.step(m,dt,nav);if(m.gone)continue}
    else if(m.vault)leaps.step(m,dt)
    else if(!walk(m,dt))continue
    if(m.street){mobs[keep++]=m;optional++;continue}
   }
   if(!m.vault&&!m.fall?.air)near=Math.min(near,nav.length[m.goal][nav.id(m.p.x,m.p.y)])
   mobs[keep++]=m
  }
  mobs.length=keep
  // The earlier partner can already be in the compacted portion.
  for(let i=keep-1;i>=0;i--)if(mobs[i].gone)mobs.splice(i,1)
  if(!ending)regroup(dt,scene)
  quiet=near<102&&!ending?0:quiet+dt
  if(!optional)transitGround=null
  if(!ending)game.recorder?.tick()
  if(!ending&&keep-optional>62&&spoke!==-s.wave&&spoke!==s.wave&&elapsed>9.9){
   spoke=-s.wave;radio.call('pack')
  }
  if(!ending&&near<24&&spoke!==s.wave&&elapsed>9.6){
   spoke=s.wave
   if(game.weapon!==0&&radio.guide)radio.guide.near()
   else radio.call('close')
  }
  if(!incoming&&mobs.length===optional&&!ending&&wait<=0&&!scene?.convoy){
   // A fast clearance must not strand the first team or launch the next
   // encounter before the escort has actually driven out of the sector.
   // The first hoist also owns its whole wave. A quick clear must
   // never put wave three runners on the patients under the cable.
   if((game.site?.order?.legs||game.site?.story?.id==='M02')&&(support.active||
     s.assignment?.state==='inbound'&&s.wave>=support.objective.wave)){
    crowd.render(dt,mobs,nav);return
   }
   if(s.wave===s.stages.length){
    if(scene?.waiting||support.active||s.assignment?.state==='inbound'){crowd.render(dt,mobs,nav);return}
    ending=3.35
    if(scene?.needsCover)game.notice('No covering fire',2.45)
    else{game.notice('Perimeter secure',2.45);radio.call('safe',true)}
   }else{
    wait=4.8+random()*1.35;radio.call('clear',true)
   }
  }
  crowd.render(dt,mobs,nav)
 }
 // Scripted ambushes wound one occupant after sustained fire. Retain
 // the same loss, aid and threat rules as any other occupied vehicle.
 function raidHit(sh,power){
  if(!sh?.left||ending)return
  sh.banditHits=(sh.banditHits||0)+power
  sh.hurt=.38
  if(sh.banditHits>=22){sh.banditHits-=22;casualties(sh,1,false,'Bandits')}
 }
 return {raidHit,pulse,phase,encounters,incomingBlast,get remaining(){return mobs.length-optional+incoming},clearance,exposure,get waiting(){return wait},get hunt(){return hunt},get ending(){return !!ending||!!hunt?.ending},
  get nav(){return nav},mobs,shelters,crowd,radio,support,reset,depart,flyOn,tick,impact,fuel,clear,floor,prepare}
}
G.infected.kinds=kinds
G.infected.formation=formation
G.infected.roll=roll
})(window.Nightfall ||= {})
