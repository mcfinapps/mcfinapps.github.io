// Temporary mission geometry, escort steering and objectives. Never add
// a mission prop to the permanent building/damage index.
;(function(G){
'use strict'
const T=THREE,V=T.Vector3,{min,max,hypot,sin,cos,abs,atan2,round,PI}=Math
const {clamp,smoothstep}=T.MathUtils
const berth={x:-3705,y:486,yaw:136.4*PI/180,deck:7.25,ramp:-65.5,cabin:-43.5}
const {x:bx,y:by,yaw,deck,ramp,cabin}=berth,co=cos(yaw),si=sin(yaw)
const pier=(u,v)=>[bx+u*co-v*si,by+u*si+v*co]
const pens=[[-4597,437,.18],[-4478,557,-.15],[-4387,430,-.31]]
const shape=(x,y,w,h,ang=0)=>[[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>[x+u*cos(ang)-v*sin(ang),y+u*sin(ang)+v*cos(ang)])
function ship(site){
 const [x,y]=pier(cabin,0)
 const poly=shape(x,y,10.45,9.5,yaw)
 site.goals=[['aava',x,y,25,15,poly,[]],[...site.goals[0]]]
 site.goals[1][4]=12;site.location='M/V Aava · Länsilaituri'
 site.frame=1.19
 site.theta=-1.98
 // Deck cells replace the ice. Only the ramp joins a dry quay to the
 // hull. Explicitly wall off the sides, forecastle and occupied cabin.
 site.patch=({ox,oy,n,grid,weight,deck:surface,doors,id})=>{
  const entry=[]
  for(let j=by-86;j<=by+84;j++)for(let i=bx-84;i<=bx+84;i++){
   const k=id(i,j)
   const u=(i-bx)*co+(j-by)*si,v=(j-by)*co-(i-bx)*si
   const gap=abs(u-ramp)
   if(gap<6.9&&v>9&&v<=33.5){
    grid[k]=4;weight[k]=2
    surface[k]=site.draft+deck+(site.landing-site.draft-deck)*clamp((v-10)/23,0,1)
    continue
   }
   if(u< -80.8||u>80||abs(v)>14.9)continue
   const width=u>43?11.8-max(0,(u-43)*.37):11.8
   if(u< -77.4||u>72||abs(v)>width||abs(u-cabin)<10.7&&abs(v)<10.1){
    grid[k]=0;continue
   }
   grid[k]=4;weight[k]=3;surface[k]=site.draft+deck
   if(abs(u-cabin)<11.75&&abs(v)<10.95)entry.push(k)
  }
  doors[0]=entry;site.goals[0][6]=entry
 }
}
function road(site){
 const options=site.motor?[]:G.orders.lanes(site,'convoy').map(({lane})=>G.support.street(lane,false).drive)
 const path=site.motor=site.motor||options.sort((a,b)=>b.span-a.span)[0]
 site.frame=1;site.theta=-.47
 site.goals=[0,1].map(j=>{
  const p=path.at(new V(),j*14)
  const x=round(p.x),y=round(p.y),k=(y-site.y+(site.n>>1))*site.n+x-site.x+(site.n>>1)
  return [j?'pilot':'six',x,y,3,j?2:5,shape(x,y,3.3,1.3),[k]]
 })
}
// Temporary positions in surveyed yards. Each section owns a local
// frame and its own collision footprints. The openings face the actual
// access lanes, so the paved roads and the team drop corridors stay clear.
function outposts(s){
 const sections=s.forts=[]
 function section(index,name,x,y,a,parts){
  const c=cos(a),b=sin(a)
  const items=parts.map(([kind,u,v,r=0,w,h])=>{
   const size={van:[6,2.4],medic:[6,2.4],bus:[12,2.67],wagon:[15.5,3.2],ward:[12,7],shack:[8,4],tower:[3.8,3.8],comms:[8,4],stores:[8,4.2],power:[6.5,3],signal:[1,1],wall:[w,1.3]}[kind]
   const X=x+u*c-v*b,Y=y+u*b+v*c
   return {kind,u,v,r,x:X,y:Y,cos:cos(a+r),sin:sin(a+r),w:size[0],h:size[1]}
  })
  sections.push({index,name,x,y,a,items,hp:1,fall:0})
 }
 const side=PI/2
 if(s.story.id==='M01'){
  section(0,'Library radio',-533,-268,-.102,[
   ['comms',0,0],['signal',5.5,.4],['van',-8,-1.4,.22],['wall',2,-4,0,9]
  ])
 }else if(s.story.id==='M02'){
  section(0,'Triage',681,228,.09,[['ward',0,1],['signal',-7,-3]])
  section(0,'Ambulance bay',690,228,.09,[['medic',-1,2,-side],['medic',3,2,-side]])
 }else if(s.story.id==='M03'){
  section(0,'Bus yard',2367.25,287,.36,[['bus',0,0,side],['power',-5.8,5.6],['signal',-2.8,3]])
 }else if(s.story.id==='M06'){
  section(0,'Bank light',-355,100,-.78,[['signal',0,0],['power',-5,0]])
  section(1,'Rescue point',-304,88,.05,[['medic',0,0],['signal',5,0]])
 }else if(s.story.id==='M07'){
  section(0,'Alert receiver',-1348,289,.312,[['comms',0,0],['signal',-6,1],['power',-11,1]])
  for(let i=0;i<4;i++)section(0,'Freight '+(i+1),-1360+15.4*i,322.56+4.95*i,.311,[['wagon',0,0]])
 }else if(s.story.id==='M08'){
  section(0,'Pilot station',-3345,2619,-.15,[['van',0,0],['signal',5.7,.3]])
 }else if(s.story.id==='M09'){
  section(0,'North pickup',-1131,792,-.68,[['medic',0,0],['signal',4,0]])
  section(1,'Bus stop',-1165,742,-.68,[['bus',0,0]])
  section(2,'West pickup',-1196,775,-.68,[['van',0,0],['signal',-4,0]])
 }else if(s.story.id==='M12'){
  section(0,'Line crew',-4454,426,.05,[['van',-2,0],['power',5,0],['signal',2,3]])
 }else if(s.story.id==='M04'){

  section(0,'Intake',-531,-425,-.11,[
   ['ward',-3,0],['wall',-11,-1,side,10],['wall',-6,-6,0,9],['signal',5,-3],['stores',6,1,side]
  ])
  section(0,'Field kitchen',-516,-441,-.11,[
   ['shack',-5,0],['power',5,0],['wall',-4,-4,0,12],['wall',10,-1,side,8],['signal',2,-3]
  ])
  section(0,'Campus gate',-505,-427,-.11,[
   ['tower',0,0],['wall',-6,1,0,7],['wall',-2,-4,-.64,6]
  ])
 }else if(s.story.id==='M10'){
  section(0,'Gatehouse',-2852,445,-.48,[
   ['comms',0,1.6],['stores',-11,.6],['tower',10,1.2],['signal',5,-1],
   ['wall',-8,-2.8,0,17],['wall',9,-2.8,0,10],['wall',-18,1,side,8],['wall',15,.35,side,6.8]
  ])
  section(1,'Quay post',-2882,396,-.48,[
   ['tower',-6,1],['shack',2,1],['power',12,1],['wall',-4,-2.3,0,10],['wall',11,-2.3,0,12],['signal',7,1]
  ])
  section(2,'Road check',-2791,415,-.48,[
   ['tower',0,-2.5],['comms',0,5,side],['wall',-3,3,side,14],['signal',0,11]
  ])
  section(2,'West gate',-2808,418,-.48,[
   ['tower',.3,-1],['wall',-5,1.8,0,8],['wall',-2.34,-1.7,side,3]
  ])
 }else{delete s.forts;return}
 s.patch=({grid,weight,id,doors})=>{
  const entries=new Set(doors.flat())
  for(const q of sections)for(const p of q.items){
   const half=ceilHalf(p.w,p.h)
   for(let x=round(p.x)-half;x<=round(p.x)+half;x++)for(let y=round(p.y)-half;y<=round(p.y)+half;y++){
    const i=id(x,y)
    if(grid[i]!==1||entries.has(i))continue
    const u=(x-p.x)*p.cos+(y-p.y)*p.sin,v=(y-p.y)*p.cos-(x-p.x)*p.sin
    if(abs(u)>p.w*.5+.15||abs(v)>p.h*.5+.15)continue
    if(q.hp<=0)weight[i]=max(weight[i],13)
    else grid[i]=0
   }
  }
 }
}
function ceilHalf(w,h){return Math.ceil(hypot(w,h)*.5+.35)}
function site(s,d){
 outposts(s)
 if(d.kind==='ship')ship(s)
 if(d.kind==='road')road(s)
 if(d.kind==='nest'){s.frame=1.22;s.theta=1.63}
}
function frame(game){
 const s=game.site
 if(!s.story)return
 // Rebuild any route mutated by the previous attempt before pathfinding.
 if(s.story.kind==='road')road(s)
 if(s.forts)outposts(s)
 if(s.story.kind==='ship'){
  s.draft=game.env.waterZ(bx)
  const p=pier(ramp,33)
  s.landing=game.env.ground(...p)+.12
 }
}
function special(game,run){
 const {d,kit}=run,{site,swarm,stats,env}=game
 const {shelters,nav}=swarm
 const {kind}=d,road=kind==='road',ship=kind==='ship',nest=kind==='nest'
 const chart=[],markers=[],nests=[],echoes=[]
 const path=site.motor
 const last=new V(),a=new V(),b=new V(),trail=new V(),center=new V()
 let vehicles,art,column,turnRate=1,age=0,dist=0,speed=0,send=-10,lastWarning=-10,finished=false,next=10
 const spoken=new Set()
 const say=(key,...rest)=>{
  if(spoken.has(key)||!swarm.radio.story?.([key,...rest],true))return false
  spoken.add(key);return true
 }
 const ready=()=>shelters.reduce((n,h)=>n+Number(h.left>0),0)
 const left=()=>nests.reduce((n,c)=>n+(c.hp>0),0)
 const required=d.hold||1,minAlive=d.minAlive||1
 const needsCover=()=>d.coverRequired&&!(stats.hits>0)
 function baseAt(x,y){
  game.base.set(x,y,env.ground(x,y))
 }
 function begin(){
  stats.treated=0;stats.observed=0;stats.nests=0;stats.braced=0
  for(const s of shelters){
   s.shield=(!road&&kit.has('gate')?1:0)+(d.post||nest||ship&&s.index===1||d.id==='M09'?1:0)+(run.reserve?1:0)
   // Rifle cover at the harbour strongpoints. Personal defence kits
   // still extend the guards' reach wherever they deploy.
   s.rifles=nest||ship&&s.index===1
   if(d.post)s.name=['Post A','Post B','Post C'][s.index]
  }
  if(ship){
   const h=shelters[0]
   shelters[1].name='Quay'
   h.name='Aava';h.z=site.draft+deck;h.pos.z=site.draft+25.8
   const p=pier(-14,4)
   baseAt(p[0],(p[1]+shelters[1].pos.y)*.5)
   const [x,y]=pier(ramp,22)
   markers.push({p:new V(x,y,(h.z+site.landing)*.5),name:'Ramp',small:true})
  }
  if(road){
   const mk=(j)=>({p:new V(),face:0,hp:1,van:true,escort:j>0})
   vehicles={age:1,unit:[],van:mk(0),lead:mk(1),kind:'convoy',bus:d.id==='F28'}
   shelters[0].name=vehicles.bus?'Bus 6':'Van 6';shelters[1].name='Escort'
   for(let j=0;j<=path.span-3;j+=6){
    const p=path.at(new V(),j)
    p.z=env.ground(p.x,p.y)+.65
    chart.push(p)
   }
   const end=path.at(new V(),path.span)
   end.z=env.ground(end.x,end.y)+2
   markers.push({p:end,name:'Drop point',small:true})
   send=0;convoy(0)
  }
  if(ship||road){
   game.beacon.copy(shelters[0].pos)
   game.focus.copy(game.base);game.focus.z+=7
   game.angle=site.theta
  }
  if(nest)for(const [x,y,yaw] of pens){
   const z=env.ground(x,y)
   const target={p:new V(x,y,z+3.3),yaw,name:'Nest '+(nests.length+1),hp:1,cd:17+nests.length*6,broken:false,flash:0}
   const at=nav.id(x,y)
   if(!nav.usable[at]){
    const near=nav.road.find(j=>hypot(nav.x(j)-x,nav.y(j)-y)<16)
    if(near!==undefined)target.p.set(nav.x(near),nav.y(near),env.ground(nav.x(near),nav.y(near))+3.3)
   }
   markers.push(target);nests.push(target)
  }
  if(d.bandits)column=swarm.encounters.assign(d,say,markers,chart,vehicles)
  if(site.forts||ship||nest)art=G.scenery(game,{ship,d,nests,pier,berth})
 }
 function pose(h,u,p){
  const pt=path.at(u.p,p)
  const dx=path.at(a,p+3).x-path.at(b,p-3).x,dy=a.y-b.y
  const heading=atan2(dy,dx)
  const step=atan2(sin(heading-u.face),cos(heading-u.face))
  u.face+=age?step*turnRate:step
  pt.z=game.world.floor(pt.x,pt.y)+.12
  u.hp=h.left?max(.08,1-h.loss):0
  h.pos.copy(pt);h.pos.z+=2.9;h.z=pt.z
  const q=site.goals[h.index]
  q[1]=pt.x;q[2]=pt.y
  const x=cos(u.face),y=sin(u.face)
  const poly=h.shape
  for(let j=0;j<4;j++){
   const uu=j===1||j===2?3.4:-3.4,v=j<2?-1.28:1.28
   poly[j][0]=pt.x+uu*x-v*y;poly[j][1]=pt.y+uu*y+v*x
  }
 }
 function convoy(dt){
  const [van,lead]=shelters
  const gap=13.7
  let danger=Infinity
  for(const m of swarm.mobs)if(!m.gone&&!m.hidden&&!m.fall&&!m.sinking){
   danger=min(danger,hypot(m.p.x-van.pos.x,m.p.y-van.pos.y),lead.left?hypot(m.p.x-lead.pos.x,m.p.y-lead.pos.y):Infinity)
  }
  if(!lead.left)say('ESCORT')
  if(danger<16&&age-lastWarning>11){
   lastWarning=age;game.notice('Keep the lane clear',1.85)
   if(!say('STALL'))swarm.radio.support('convoyThreat',true)
  }
  const span=path.span-gap
  if(d.id==='M05'&&danger>44&&dist>80&&dist<164)say('SIX','ANSWER')
  if(dist>span-100&&dist<span-42)say('ROAD')
  // The loaded bus takes longer to clear the last turn. Let the final
  // wave reach its escort before the passengers arrive at the quay.
  const cruise=(lead.left?4.65:3.85)*(vehicles.bus?.76:1)
  const target=age<4||!van.left?0:danger<12?1.13:danger<21?2.54:cruise
  speed+=(target-speed)*(1-Math.exp(-dt*1.72))
  dist=min(span,dist+speed*dt)
  turnRate=1-Math.exp(-dt*14)
  pose(van,vehicles.van,dist)
  if(lead.left)pose(lead,vehicles.lead,dist+gap)
  else vehicles.lead.hp=0
  vehicles.age=age+1;vehicles.loading=target<2
  swarm.support.column(vehicles)
  const point=path.at(center,dist+20)
  baseAt(point.x,point.y);game.beacon.copy(van.pos)
  // Replan once per block of road, steering the last few metres directly
  // against the moving hull. The worker solves both approach fields.
  if(dist-send>8&&!nav.busy){
   send=dist
   nav.retarget([dist+3,dist+3+gap].map(s=>{const p=path.at(trail,s);return [p.x,p.y]}))
  }
  if(dist>=span-.01){
   finished=true;stats.convoyLeft=van.left+lead.left
  }
 }
 function pursuit(m,h){
  if(!road)return false
  const p=m.p,q=h.pos
  const dx=q.x-p.x,dy=q.y-p.y,d2=dx*dx+dy*dy
  if(d2<3.7**2)return true
  if(d2<50*50&&nav.line(p.x,p.y,q.x,q.y)){
   m.tx=q.x;m.ty=q.y;m.refresh=.06
  }
  return false
 }
 function tick(dt,spawn){
  age+=dt
  if(road)convoy(dt)
  const {id}=d
  // Flight instruction has narrow, conditional windows. Retire a prompt
  // the moment the gunner demonstrates the action or moves on.
  if(id==='M01'){
   if(age>8&&age<18&&stats.shots<5)say('BASICS')
   if(age>20&&age<35&&stats.shots>0&&stats.hits*2<stats.shots)say('LEAD')
   if(age>28&&age<52&&shelters[0]?.walker)say('PAIR')
  }else if(id==='F02'){
   if(age>8&&age<22&&!stats.byGun?.[1])say('FORTY')
   if(age>29&&age<42&&!stats.byGun?.[2])say('HEAVY')
  }else if(id==='M02'&&age>12&&age<42){
   if(game.zoom>2.7)say('LENS')
   else if(age>25&&stats.wave>=2)say('QUICK')
  }else if(id==='M03'&&age>10&&age<24&&game.zoom>1.3)say('SLEW')
  else if(id==='F06'&&age>12&&age<28&&game.sensor!==1&&game.sensor!==2)say('WARM')
  else if(id==='F08'&&age>12&&age<25)say('LIFT')
  else if(id==='F16'&&age>8&&age<26)say('BAND')
  else if(id==='F17'){
   if(age>9&&age<21)say('PICK')
   if(age>24&&age<35)say('NEWROAD')
  }else if(id==='F19'&&age>9&&age<21)say('RTEAM')
  else if(id==='F20'&&age>12&&age<25)say('BENGINE')
  else if(id==='F23'&&stats.returned&&age>50)say('THERETURN')
  if(age>10){
   if(run.early&&stats.observed&&d.id==='M05'&&age<20)say('EYES')
   if(d.post&&age<25)say('POST')
   if(d.id==='M06'&&age<24)say('ICE')
   if(d.id==='M06'&&stats.wave===3)say('CLOCK')
   if(d.id==='M07'&&stats.wave===3)say('TAPE')
   if(ship){
    if(!spoken.has('DOCK')&&swarm.mobs.some(m=>!m.gone&&!m.hidden&&!m.fall&&hypot(m.p.x-shelters[0].pos.x,m.p.y-shelters[0].pos.y)<25&&m.p.z>site.draft+5))say('DOCK')
    if(age<28)say('QUAY')
    if(game.campaign.book.data.log.S15&&stats.wave===3)say('WINCH')
   }
   if(nest&&age<26&&!stats.nests)say('MARK')
  }
  if(nest)for(let j=0;j<nests.length;j++){
   const h=nests[j]
   h.flash=max(0,h.flash-dt)
   if(h.hp<=0||(h.cd-=dt)>0)continue
   const p=h.p
   h.cd=17+Math.random()*5
   // Its signal draws a pack from that side of the harbour.
   spawn(p)
   h.flash=.7
  }
  if(age>next&&nest&&left()){
   next=age+26
   if(stats.wave===stats.stages.length)game.notice('Close the remaining nests',2)
  }
  art?.tick(dt)
  for(let i=echoes.length-1;i>=0;i--)if(echoes[i].until<game.t)echoes.splice(i,1)
 }
 function forecast(events){
  echoes.length=0
  if(!run.early||!events.length)return
  let count=0
  for(const e of events){
   if(!e.group||e.amount<3)continue
   const h=shelters[e.goal]
   if(!h?.left)continue
   const k=nav.entry(e.goal,113,e.heading,game.angle,false,false)
   if(!nav.usable[k])continue
   echoes.push({x:nav.x(k),y:nav.y(k),until:game.t+e.at+1,at:game.t+e.at})
   count++
  }
  stats.observed+=count
 }
 function hit(hit,i,w){
  if(hit.air||hit.water)return
  if(site.forts)art?.impact?.(hit,i)
  if(!nest)return
  for(const h of nests){
   if(h.hp<=0)continue
   const r=h.p.distanceTo(hit.p)
   if(r>[9,12.5,23][i]&&hit.gallery!==h)continue
   const loss=([.052,.38,1.14][i])*(w?.damage||1)*(hit.gallery===h?1:1-smoothstep(r,7,[9,12.5,23][i]))
   if(loss<.006)continue
   G.merit?.contact(hit.trace)
   h.hp=max(0,h.hp-loss)
   h.flash=.6
   if(h.hp===0){
    stats.nests++;h.broken=true
    swarm.radio.story?.(['NEST'+stats.nests],stats.nests<3)
    game.fx.collapse(h.p)
    game.fx.ignite(h.p.clone().add(new V(0,0,-2.8)),3.1,13,'gallery'+stats.nests)
    game.groundSound(h.p,'fracture','building_collapse',game.pan(h.p))
    game.notice(left()?h.name+' down   /   '+left()+' open':'Signal silent   /   Defend the tower',2.55)
   }
  }
 }
 function success(){return !needsCover()&&!column?.failed&&!column?.waiting&&stats.people>=minAlive&&ready()>=required&&(!road||shelters[0].left>0&&finished)&&!left()}
 function failure(){
  if(minAlive>1&&stats.people<minAlive)return 'Too few shelter survivors'
  if(column?.failed)return 'Tern lost on the ground'
  if(road&&!shelters[0].left)return vehicles.bus?'Bus six lost':'Supply van lost'
  if(road&&!finished)return 'Delivery missed'
  if(ship)return !shelters[0].left?'Deckhouse overrun':'Boarding party lost'
  if(d.id==='M07'&&ready()<required)return 'Rail position lost'
  if(required>1&&ready()<required)return 'Forward posts lost'
  if(stats.assignment?.state==='failed'){
   const lane=G.orders.phase(site.order,stats.assignment.step)
   return lane.move?'Pickup missed':d.post?'Relief lost':'Team cut off'
  }
  if(needsCover())return 'No covering fire'
  return 'No response from the shelter'
 }
 function label(){
  if(minAlive>1)return 'Keep '+minAlive+' in shelter'+(needsCover()?'   /   Land a hit':'')
  if(needsCover())return 'Cover the defenders   /   Land a hit'
  if(column?.state.raid)return column.label()
  if(road)return 'Escort   /   '+round(max(0,path.span-dist-13.7))+' m   ·   '+(speed<2&&age>4?'Slowing':'To drop point')
  if(nest)return 'Nests   '+stats.nests+' / 3   ·   '+(left()?'Fire on marked galleries':'Hold the tower')
  if(ship)return 'Hold both   /   Cover the ramp'
  if(d.id==='M07')return 'Hold both   /   Escort on foot'
  if(d.id==='M10')return 'Hold two posts   /   Relief team'
  if(required>1)return 'Forward posts   /   '+ready()+' held   ·   Keep two'
  return ''
 }
 return {begin,tick,convoy:road,pursuit,hit,success,failure,label,forecast,echoes,markers,chart,nests,
  get vehicles(){return vehicles},get ship(){return art?.vessel},get progress(){return path?dist/(path.span-13.7):0},
  get needsCover(){return needsCover()},get column(){return column},get failed(){return !!column?.failed||stats.people<minAlive||(road&&!shelters[0].left)||ready()<required},get waiting(){return !!left()||!!column?.waiting},
  get delivered(){return finished},intercept:(ray,hit)=>art?.intercept(ray,hit)||hit,
  dispose(){column?.dispose();art?.dispose()}}
}
G.special=Object.assign(special,{site,frame,pier,berth,pens})
})(window.Nightfall ||= {})
