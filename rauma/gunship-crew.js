// Nightfall · close calls use the clock in the gunner's view. Across a
// large perimeter, name the threatened post and a map direction.
;(function(G){
'use strict'
const {abs,min,max,hypot}=Math
const clock=(x,y)=>(12+Math.round(Math.atan2(x,y)*6/Math.PI))%12
// The directions and spoken reference points follow the north-up map.
// IDs are the owner's recorded order. A word and a complete bearing
// share one transmission. No clock call changes with this table.
const contacts=['Walker','Runner','Jumper','Swarm','Brute','Volatile','Crawler','Plated contact','Big Boy','Leaper','Walkers','Runners','Jumpers','Leapers']
const compassPoints=['Alpha','Bravo','Charlie','Post A','Post B','Post C','Aava','the quay','the landing zone']
const headings=['North','Northeast','East','Southeast','South','Southwest','West','Northwest']
const compass=G.compass={
 start:1960,
 lines:contacts.map(name=>[1,name+'.']).concat(
  compassPoints.flatMap(name=>headings.map(dir=>[1,dir+' of '+name+'.']))),
 sector:(dx,dy)=>(8+Math.round(Math.atan2(dx,dy)*4/Math.PI))%8,
 clips(which,point,sector){
  return [this.start+which,this.start+contacts.length+point*8+sector]
 }
}
const lifetime=[1,2,2,1,1,1,1,1,99,3]
G.crewGuide=function(game,ready,speak){
 const view=new THREE.Vector3()
 // Bounded scratch space for a single pass, at most four times a second.
 const counts=new Uint16Array(120),close=new Uint16Array(12)
 const called=new Float64Array(10)
 let last={},next=0,talk=0,advise=0,lastTrack=0,lastMiss=0,behind=0,missUntil=0
 let sightSince=0,patrolTalk=0,poorSince=0,clearSince=0,advised=''
 let bigHit=null,bigDown=0,risk=0,target=null,notified=false
 function sector(){
  target=bigHit=null;behind=missUntil=bigDown=risk=0;notified=false
  nextBearing=0;lanes.fill(0);warned=new WeakSet()
 }
 function reset(){
  last={};called.fill(-100);sector()
  lastTrack=lastMiss=-100;next=game.t
  talk=advise=0
  sightSince=patrolTalk=poorSince=clearSince=0;advised=''
 }
 // Sample one round per short burst. Store who was under the pointer
 // at release. This never updates the aim, round or its landing point.
 function track(hit,i){
  if(!G.canTrack(game)||game.route||game.t-lastTrack<(i?0:.26)||hit.id||hit.air)return
  lastTrack=game.t
  let best=i===2?25:i===1?10:4
  for(const m of game.swarm.mobs){
   if(!G.visibleContact(m)||m.vault||m.atDoor)continue
   const d=m.p.distanceToSquared(hit.p)
   if(d<best){best=d;hit.departed=m}
  }
 }
 function assess(f){
  const m=f.departed
  if(!m||game.route||f.secondary||f.unsafe)return
  if(f.hits){behind=missUntil=0;return}
  if(m.gone||m.inside||m.fall||m.sinking||m.bank||m.vault||!game.swarm.mobs.includes(m))return
  const dx=m.p.x-f.p.x,dy=m.p.y-f.p.y
  // A sideways miss or a corner isn't a reason to tell the player to lead.
  const length=hypot(dx,dy),speed=hypot(m.vx,m.vy)
  if(length<2.6||speed<1.4||dx*m.vx+dy*m.vy<.71*length*speed)return
  const t=game.t
  if(t-lastMiss<.5)return
  if(t-lastMiss>11)behind=0
  lastMiss=t;behind+=f.i===2?2:1
  if(behind>=2)missUntil=t+7.5
 }
 function introduced(m){
  called[m.type]=game.t;target=m
  talk=game.t+6.6;advise=game.t+15
 }
 function near(){risk=game.t+8}
 function glance(m){bigHit=m}
 function down(m){
  if(bigHit===m)bigHit=null
  bigDown=game.t+4.8
 }
 // A patrol has no doors to defend. Use only what is in the current
 // sight and leave space on the net for a nearby request or arrival.
 function patrol(t,s,camera){
  if(game.airView?.active||game.chase){sightSince=poorSince=0;return}
  if(!sightSince)sightSince=t
  const leg=game.patrol?.leg
  if(leg&&leg.path.duration-leg.elapsed<7||t-sightSince<2.8)return
  const air=game.air,why=air.poor()?air.deck.y>.44?'mist':'cloud':air.dark?'dark':''
  if(why){
   if(!poorSince)poorSince=t
   clearSince=0
  }else{
   if(!clearSince)clearSince=t
   if(t-clearSince>15)advised=''
   poorSince=0
  }
  if(t<patrolTalk||!ready()||game.patrol?.paging)return
  const eligible=(k,dt)=>last[k]===undefined||t-last[k]>=dt
  const voice=(key,hint='',m=null,hour=null)=>{
   if(!speak(key,hint,m,hour,false))return false
   last[key]=t;patrolTalk=t+24+Math.random()*9
   return true
  }
  const optics=game.hangar
  if((optics?.thermal||optics?.nv&&why==='dark')&&air.advice()){
   if(t-poorSince>1.3&&advised!==why&&eligible('sensor',78)&&voice(why,'sensor')){
    last.sensor=t;advised=why
   }
   return
  }
  if(game.hangar?.thermal&&!air.thermal()&&game.env.woods?.hint(t)&&eligible('sensor',90)){
   if(voice('trees','sensor'))last.sensor=t
   return
  }
  if(!G.canTrack(game)||t-sightSince<8)return
  if(t<missUntil&&eligible('aim',75)&&voice(game.altitude.now>4350?'leadHigh':'lead')){
   last.aim=t;behind=missUntil=0;return
  }
  if(game.weapon===0&&game.barrels[0].heat>.82&&eligible('heat',92)&&voice('heat','weapon0'))return
  if(leg||game.trigger||game.rounds?.length||!eligible('patrolBearing',48))return
  const origin=game.handling.orbit(),fitted=game.hangar?.has?.('watch')
  let best=null,score=0,hour=0
  for(const m of s.mobs){
   if(m.age<1.6||!G.visibleContact(m)||![0,1,8].includes(m.type)||t-called[m.type]<68)continue
   const quality=G.trackStrength(origin,m.p,!!fitted)
   if(quality<.42)continue
   view.copy(m.p).project(camera)
   if(abs(view.x)>.86||abs(view.y)>.82||abs(view.z)>1)continue
   const x=view.x*camera.aspect,y=view.y
   if(x*x+y*y<.05)continue
   const points=(m.type===8?4:m.type===1?2:1)*quality
   if(points>score){best=m;score=points;hour=clock(x,y)}
  }
  if(best&&voice('clock'+best.type,'',best,hour)){
   called[best.type]=last.patrolBearing=t
  }
 }
 const fast=k=>k===1||k===9||k===2
 function pickupRange(p,op){
  let d=Infinity
  if(op.lift)d=hypot(op.origin.x-p.x,op.origin.y-p.y)
  if(op.van?.hp>0)d=min(d,hypot(op.van.p.x-p.x,op.van.p.y-p.y))
  for(const u of op.unit)if(u.phase==='walk')d=min(d,hypot(u.p.x-p.x,u.p.y-p.y))
  return d
 }
 // One named perimeter per contact. The path solver measures metres to
 // a real entrance. Rank by proximity to the wall, but do not describe
 // somebody on the far side of a long detour as about to get in.
 const lanes=new Float64Array(compassPoints.length*8)
 let nextBearing=0,warned
 function wideArea(s){
  if(s.shelters.length>1)return true
  const sh=s.shelters[0]
  if(!sh?.shape)return false
  return sh.shape.some(([x,y])=>(sh.pos.x-x)**2+(sh.pos.y-y)**2>=55*55)
 }
 // A call should help choose the next shot. Pass over a contact already
 // under an incoming burst, unless it moves clear before the next scan.
 function covered(m,t){
  if(game.swarm.incomingBlast?.(m))return true
  for(const q of game.rounds||[]){
   const p=q.hit?.p
   if(!p||q.hit.air)continue
   const dt=min(2,max(0,q.start+q.delay-t))
   if(!(dt>0))continue
   const dx=m.p.x+(m.vx||0)*dt-p.x,dy=m.p.y+(m.vy||0)*dt-p.y
   const radius=(q.profile||game.guns[q.i]).radius*.64
   if(dx*dx+dy*dy<radius*radius&&abs(p.z-m.p.z)<radius)return true
  }
  return false
 }
 // Reuse the normal observer scan, including off-screen contacts. A
 // real shelter or landing zone is required, never a moving road convoy.
 function locate(m,sh,metres,landing,wide,flight,lead,t){
  if(m.atDoor||m.bank||warned.has(m))return
  const p=m.p,k=m.type
  let index=compassPoints.indexOf(sh.name==='Quay'?'the quay':sh.name)
  if(index<0)return
  const speed=max(1,m.speed)*(m.age<m.rushUntil?1.38:k===9?1.35:1)
  const direct=m.vault||m.jump||!Number.isFinite(metres)
  if(!direct&&!landing&&metres>(lead+3)*speed)return
  let origin=sh.pos,gap=Math.sqrt(G.clearanceSq(p,sh))
  if(landing&&k!==8){
   // An attacker can leave its route for a nearby patient or crewman.
   const d=hypot(landing.x-p.x,landing.y-p.y)
   if(d<gap+10&&d<118){
    origin=landing;index=8;gap=metres=d
   }
  }
  if(!wide&&index!==8)return
  const eta=(direct?gap:max(gap,metres))/speed
  // Leave very late contacts to the existing urgent door/close calls.
  if(eta>lead+(fast(k)||index===8?3:1.5)||eta<flight+4||gap<1)return
  const sector=compass.sector(p.x-origin.x,p.y-origin.y)
  if(t<lanes[index*8+sector])return
  // Prefer the nearest actionable threat. A runner about to outrun the
  // gun or a contact at a pickup breaks a close tie.
  const rank=gap-(fast(k)&&eta<lead-1?9:0)-(index===8?6:0)
  if(rank>=warning.rank||covered(m,t))return
  warning.rank=rank;warning.m=m;warning.point=index;warning.anchor=origin;warning.sector=sector
 }
 const warning={rank:Infinity}
 function report(t,s){
  const {m:best,point,anchor,sector}=warning
  const k=best.type,plural=({0:10,1:11,2:12,9:13})[k]
  let which=k
  if(plural&&s.mobs.some(m=>m!==best&&m.goal===best.goal&&m.type===k&&
   !m.street&&!m.bank&&m.age>=.45&&G.visibleContact(m)&&hypot(m.p.x-best.p.x,m.p.y-best.p.y)<24&&
   compass.sector(m.p.x-anchor.x,m.p.y-anchor.y)===sector&&!covered(m,t)))which=plural
  if(!speak('compass','',best,null,true,compass.clips(which,point,sector)))return
  warned.add(best);target=best;called[k]=t
  lanes[point*8+sector]=t+16
  nextBearing=t+8;talk=t+6.6
  return true
 }
 function tick(){
  const t=game.t,s=game.swarm,camera=game.env.camera
  if(!camera||!game.air||game.paused||!s||t<next)return
  next=t+.27
  if(game.practice)return patrol(t,s,camera)
  if(game.chase||game.route?.scenic||s.waiting||s.ending||!ready())return
  const a=game.altitude,g=game.weapon,route=game.route
  const available=(key,seconds)=>last[key]===undefined||t-last[key]>=seconds
  const say=(key,hint='',m=null,delay=32,priority=false,hour=null)=>{
   if(!available(key,delay)||(!priority&&t<talk))return false
   if(hour!==null&&!available(key+'@'+hour,88))return false
   if(!speak(key,hint,m,hour,priority))return false
   if(hour!==null)last[key+'@'+hour]=t
   last[key]=t;talk=t+(priority?6.6:10.4)
   if(hour===null)advise=t+15
   if(m){target=m;called[m.type]=t}
   return true
  }
  const small=game.barrels[0],heavy=game.barrels[2],clear=!small.lock&&small.reload<.7
  if(g>0&&risk>t&&clear&&say('danger','weapon0',null,14,true))return
  const recommend=game.air.advice()
  if(recommend){
   // A bad optical return shouldn't also grant perfect target information.
   const why=game.air.poor()?game.air.deck.y>.44?'mist':'cloud':'dark'
   if(available('sensor',48)&&say(why,'sensor'))last.sensor=t
   return
  }
  if(!G.canTrack(game)||t<talk-8.6)return
  if(route&&!notified&&route.elapsed>3&&route.eta>7&&s.mobs.length&&say('lane','',null,120)){
   notified=true;return
  }
  if(!route&&game.stats.wave===1&&game.tour?.relief>0&&!notified&&say('relief','',null,110)){
   notified=true;return
  }
  counts.fill(0);close.fill(0)
  let best=null,score=-1,n=0,outside=0,offscreen=0,giant,runner,roof,bound,pair,ice
  let danger,group,nearest=Infinity,walker,walkers=0,giantRange=Infinity
  const nav=s.nav,pickup=s.support?.current
  const landing=pickup&&!pickup.going&&!pickup.end&&pickup.ship?.hp>0&&
   (pickup.lift||pickup.kind==='air')?pickup.origin:null
  const wide=!route&&wideArea(s)
  const scan=!route&&(wide||landing)&&t>=nextBearing
  // Same flight-time function as the sight. Leave time to hear, search,
  // slew and take a follow-up shot. Start earlier during a reload.
  const aim=game.handling
  const flight=scan?(aim?.delay&&aim.distance?aim.delay(g,aim.distance(game.base)):
   G.handling.centreDelay(game.guns[g],a.now)):0
  const lead=11+flight+min(3,game.barrels[g].reload)
  warning.rank=Infinity;warning.m=null
  let incoming=null,first=11
  const pointer=game.aim,aspect=camera.aspect
  const px=pointer?pointer.x/innerWidth*2-1:0,py=pointer?1-pointer.y/innerHeight*2:0
  for(const m of s.mobs){
   if(m.street&&!route||m.type===s.radio?.watching)continue
   if(!G.visibleContact(m)||m.age<.45)continue
   const p=m.p,k=m.type,sh=s.shelters[m.goal]
   if(!route&&!sh?.left)continue
   const distance=route?0:nav.length[m.goal][nav.id(p.x,p.y)]
   if(scan)locate(m,sh,distance,landing,wide,flight,lead,t)
   view.copy(p).project(camera)
   if(view.z>1||view.z< -1)continue
   const x=view.x*aspect,y=view.y,h=clock(x,y)
   const visible=abs(view.x)<.94&&abs(y)<.90
   const eta=route?20:distance/max(1,m.speed)
   if(!visible){
    if(eta<32){outside++;offscreen|=1<<h}
    continue
   }
   n++
   const screenDist=x*x+y*y
   // A runner closing on patients matters more than a slow group
   // near another door. Warn on the approach, before melee begins.
   if(!route&&pickup&&!pickup.end&&!pickup.going&&fast(k)&&!m.atDoor&&target!==m&&
    t-called[k]>7&&screenDist>.005){
    const eta=pickupRange(p,pickup)/max(1,m.speed)
    if(eta<first){first=eta;incoming=m}
   }
   counts[k*12+h]++
   const count=++close[h]
   if(!route){
    if(k===8){
     const d=s.clearance?.(p)??distance
     if(!giant||d<giantRange){giant=m;giantRange=d}
    }
    if(k===0){walkers++;walker=m;if(m.atDoor)pair=m}
    if(k===1)runner=m
    if(k===2&&m.vault?.rest)roof=m
    if(k===9)bound=m
    if(game.ice.active&&nav.grid[nav.id(p.x,p.y)]===3)ice=m
    if(count>=9&&distance>55&&(s.clearance?.(p)??distance)>45)group=m
    if(g>0&&((view.x-px)*aspect)**2+(y-py)**2<.052){
     const d=s.clearance?.(p)??distance
     if(d<(g===1?12:26)&&d<nearest){danger=m;nearest=d}
    }
   }
   if(screenDist<.005||t-called[k]<(k===8?13:24)||target===m)continue
   const rank=(k===8?85:5*lifetime[k])+42/(1+eta*.18)+min(11,count*.86)+(m.vault?.rest?9:0)
   if(rank>score){best=m;score=rank}
  }
  if(giant&&giantRange<(g===2?27:12)&&g>0)danger=giant
  if(danger&&clear&&say('danger','weapon0',danger,14,true))return
  if(warning.m&&report(t,s))return
  if(giant&&!danger&&!game.rounds.some(q=>q.i===2&&q.hit?.p.distanceToSquared(giant.p)<28*28)){
   if(giantRange>32&&bigHit===giant&&say('giantHit','',giant,16,true)){bigHit=null;return}
   if(best?.type===8&&say('clock8','',giant,12,true,bearing(giant)))return
   if(giantRange>17&&heavy.reload>2&&g===2&&say('heavyBusy','weapon1',giant,33))return
   if(giantRange>40&&t>=advise&&heavy.reload<=.25&&say('giant',g===2?'':'weapon2',giant,63))return
  }
  if(incoming&&available('pickup',9)&&say('clock'+incoming.type,'',incoming,7,true,bearing(incoming))){
   last.pickup=t;return
  }
  if(t<missUntil&&available('aim',32)&&say(a.now>4350?'leadHigh':'lead','range',null,32,true)){
   behind=missUntil=0;last.aim=t;return
  }
  if(t<talk)return
  if(t<bigDown&&say('giantDown','',null,25))return
  if(g===0&&small.heat>.81&&say('heat','weapon0',null,55))return
  if(!route&&t>=advise){
   if(roof&&say('roof','',roof,77))return
   if(bound&&say('bound','',bound,138))return
   if(runner&&say('runner','',runner,148))return
   if((pair||walkers>=2&&game.stats.wave===1)&&say('pair','',pair||walker,170))return
   if(ice&&g!==1&&(s.clearance?.(ice.p)??Infinity)>24&&say('ice','weapon1',ice,120))return
   if(group&&g!==2&&heavy.reload<.1&&say('cluster','weapon2',group,86))return
   if(outside>=3&&outside>=n*.45&&(offscreen&(offscreen-1))!==0){
    if(game.zoom>1.36&&say('wide','zoom-out',null,65))return
    if(game.zoom<=1.36&&a.target<4450&&a.rate<3&&say('climb','climb',null,123))return
   }
  }
  if(!best||best.type===8||wide&&t<nextBearing+2)return
  const k=best.type,h=bearing(best)
  const packed=counts[k*12+h]>=2
  if(k===3&&counts[3*12+h]<5)return
  const which=packed?({0:10,1:11,2:12,9:13}[k]??k):k
  say('clock'+which,'',best,18,false,h)
 }
 function bearing(m){
  view.copy(m.p).project(game.env.camera)
  return clock(view.x*game.env.camera.aspect,view.y)
 }
 reset()
 return {reset,sector,track,assess,near,glance,down,tick,introduced}
}
G.crewGuide.clock=clock
// The recording describes one instant. The orbit, gunner pan and contact
// all keep moving while the words are heard. Always reproject the same
// contact in the current lens. Twelve is up, relative to the glass centre.
let sight
G.crewGuide.liveBearing=function(game,m){
 if(!m||!G.visibleContact(m)||!G.canTrack(game)||!game.swarm.mobs.includes(m))return null
 const camera=game.env.camera
 if(!sight)sight=new THREE.Vector3()
 sight.copy(m.p).project(camera)
 if(abs(sight.z)>1||abs(sight.x)>1||abs(sight.y)>1)return null
 const x=sight.x*camera.aspect,y=sight.y
 return x*x+y*y<.005?-1:clock(x,y)
}
})(window.Nightfall ||= {})
