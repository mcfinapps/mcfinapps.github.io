// Nightfall · a sortie stays airborne. The sensor pivot tracks a curved
// ground track. A separate rolling orbit continues at both ends of a leg.
;(function(G){
'use strict'
const {hypot,cos,sin,PI,abs,min,max,random,floor}=Math
const {clamp,smoothstep}=THREE.MathUtils
// A path with a short, continuously accelerated entry and exit, and a
// constant-speed middle. Integrate smoothstep so speed never jumps.
function ramp(t){
 const b=.18,up=s=>b*s*s*s*(1-.5*s)/(1-b)
 return t<b?up(t/b):t>1-b?1-up((1-t)/b):(t-.5*b)/(1-b)
}
function leg(a,b,bend){
 const dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy),u=dx/d,v=dy/d
 const span=hypot(d,2.25*bend)
 // Timebox a transfer to under a minute, including the opening shot and
 // acquisition of the next perimeter. Sparse lanes get less flight time.
 const duration=clamp(29+span/55,38,56)
 function at(out,t){
  const turn=4*t*(1-t)*bend
  out.x=a.x+dx*t-v*turn;out.y=a.y+dy*t+u*turn
  return out
 }
 return {at,d,u,v,bend,span,duration}
}
// Plan against the actual streets. A small isolated contact, scattered
// runners and a tightly spaced column call for quite different responses.
function columns(path,origin,destination){
 const candidates=[],groups=[]
 const {u,v,d,bend}=path
 for(const [x,y,a,b] of G.streets){
  const px=(x+a)*.5-origin.x,py=(y+b)*.5-origin.y
  const t=(px*u+py*v)/d
  if(t<.06||t>.94)continue
  const side=abs(py*u-px*v-4*t*(1-t)*bend)
  if(side>175)continue
  const len=hypot(a-x,b-y)
  const margin=min(hypot(px,py),hypot((x+a)*.5-destination.x,(y+b)*.5-destination.y))-len*.5
  if(margin<min(191,d*.24))continue
  candidates.push({x,y,a,b,t,len,dirX:(a-x)/len,dirY:(b-y)/len,
   cost:side*.94+max(0,66-len)*.7+random()*54})
 }
 candidates.sort((a,b)=>a.cost-b.cost)
 const spacing=clamp(path.span/15,76,180)
 for(const lane of candidates){
  if(groups.some(g=>abs(g.t-lane.t)*path.span<spacing))continue
  groups.push(lane)
  if(groups.length===14)break
 }
 groups.sort((a,b)=>a.t-b.t)
 // Keep one substantial encounter on the approach. Allow scattered
 // stragglers before it, even when the first column has already been hit.
 const tail=groups.findIndex(g=>g.t>=.56)
 const start=tail<0?max(0,groups.length-1):tail
 const mass=start+floor(random()*(groups.length-start))
 for(let i=0;i<groups.length;i++){
  const g=groups[i],roll=random()
  g.count=i===mass||roll<.28?13+floor(random()*17):roll<.57?1:3+floor(random()*6)
  if(i===groups.length-1&&g.count<5)g.count+=5
  g.sign=random()<.5?1:-1;g.type=random()<.38?1:0
 }
 return groups
}
// Random short hops with a look ahead. A greedy route can easily strand
// the last two sites at opposite ends of town. Improve the entire order
// once, without reordering the player's chosen starting sector.
function itinerary(sites,first,tier=0){
 // Keep atlas indices stable. Only the pool changes, never the number
 // of real shelters at a destination. Zero is for the atlas QA tour.
 const pool=sites.flatMap((s,i)=>!tier||s.goals.length===tier?[i]:[])
 if(!pool.includes(first))throw new Error('Opening site does not match sortie difficulty')
 const cost=sites.map(()=>new Float32Array(sites.length))
 for(let i=0;i<sites.length;i++)for(let j=0;j<i;j++){
  const a=sites[i],b=sites[j],d=hypot(a.x-b.x,a.y-b.y)
  cost[i][j]=cost[j][i]=abs(d-990)+max(0,760-d)*5+max(0,d-1610)**2*.008+
   (a.goals.length===b.goals.length?155:0)+random()*964
 }
 let best,bestCost=Infinity
 for(let run=0;run<6;run++){
  const todo=new Set(pool),order=[first]
  todo.delete(first)
  while(todo.size){
   const here=order[order.length-1]
   let pick,price=Infinity
   for(const i of todo){
    const value=cost[here][i]+random()*run*170
    if(value<price){price=value;pick=i}
   }
   todo.delete(pick);order.push(pick)
  }
  for(let k=0;k<12;k++){
   let changed=false
   for(let i=1;i<order.length-1;i++)for(let j=i+1;j<order.length;j++){
    const a=order[i-1],b=order[i],c=order[j],d=order[j+1]
    if(cost[a][c]-cost[a][b]+(d===undefined?0:cost[b][d]-cost[c][d])>=-.1)continue
    for(let x=i,y=j;x<y;x++,y--)[order[x],order[y]]=[order[y],order[x]]
    changed=true
   }
   if(!changed)break
  }
  const score=order.reduce((n,id,i)=>i?n+cost[order[i-1]][id]:0,0)
  if(score<bestCost){best=order;bestCost=score}
 }
 return best
}
function plan(game){
 const {site,sites,tour}=game
 if(!tour.order)tour.order=itinerary(sites,game.siteIndex,tour.tier)
 const index=tour.order.find(id=>!tour.visited.has(id))
 if(index===undefined)return
 const target=sites[index],x=target.x-site.x,y=target.y-site.y,d=hypot(x,y)
 let best
 // Compare both banks. A harbour crossing may need a shoreward arc to
 // pass a street at all. For a short hop loop out over the district.
 for(let trial=0;trial<4;trial++){
  for(const sign of [-1,1]){
   const turn=sign*(d<590?max(230,540-d*.55):min(710,d*(.07+random()*.13+trial*.12)))
   const path=leg(site,target,turn),groups=columns(path,site,target)
   // Avoid front-loaded contact patterns followed by an empty minute,
   // especially over the bays. Score the actual sight line along the arc.
   let gap=0,empty=0
   const p={}
   for(let j=1;j<=16;j++){
    path.at(p,ramp(j/17))
    if(groups.some(g=>((g.x+g.a)*.5-p.x)**2+((g.y+g.b)*.5-p.y)**2<260**2))empty=0
    else gap=max(gap,++empty)
   }
   const score=abs(turn)*.23+max(0,6-groups.length)*105+(groups.length?0:2800)+gap*126+random()*110
   if(!best||best.score>score)best={score,path,groups,index,target}
  }
  if(best.groups.length>=5&&best.score<188)break
 }
 if(best)best.path.duration=min(best.path.duration,31+3*best.groups.length)
 return best
}
// The chase camera and the separate high-detail aircraft share one lens
// and one relative eye position. Bias the view inland on outlying legs.
// The real trip and the incoming street groups keep moving under the shot.
function bearing(path,t){
 return Math.atan2(path.v,path.u)+Math.atan2(4*path.bend*(1-2*t),path.d)
}
// The forward heading is tangent to the station orbit. While transferring
// the aircraft flies alongside the ground track, looking out of its left
// side. Blend from the current tangent, then bank into the next station.
const wrap=a=>Math.atan2(sin(a),cos(a)),turnSpeed=.065
function portHeading(r){
 const {path,elapsed:t,ratio,entry}=r
 const start=bearing(path,0)-PI*.5
 const bend=wrap(bearing(path,ratio)-PI*.5-start)
 const duration=min(14,path.duration*.36)
 const line=entry+wrap(start-entry)+bend
 const turn=entry+turnSpeed*t
 const u=clamp(1-r.eta/8,0,1)
 return turn+(line-turn)*smoothstep(t,0,duration)+turnSpeed*8*u*u*u*(1-.5*u)
}
// A continuous camera track and two clocks. For the fifteen-second opening
// the gunner can take over at normal route speed. A spectator gets a
// shorter middle passage, easing back to real time before the sight returns.
function scenic(route,game){
 const {path,elapsed:start}=route,opening=start===0
 const span=opening?15:0
 const remaining=path.duration-start-3.6
 if(remaining<2.8)return null
 const total=min(remaining,span+clamp(5+path.span*(1-route.ratio)/115,11,19))
 const quiet=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches
 const mid=ramp((start+span*.5)/path.duration),course=bearing(path,mid),point=path.at({},mid)
 const sun=game.env.solar.value,az=Math.atan2(sun.y,sun.x)
 const weather=game.conditions?.weather||game.site.weather
 const snow=/snow/i.test(weather),night=sun.z<-.115
 const golden=!night&&sun.z<.24&&!/fog|heavy snow|overcast|rain/i.test(weather)
 let heading=az,best=-Infinity
 if(!golden)for(let k=0;k<12;k++){
  const h=k*PI/6+random()*.23
  const dx=cos(h),dy=sin(h)
  const city=hypot(point.x+dx*1540+615,point.y+dy*1540-150)
  const score=-city+random()*936+cos(h-course)*280-abs(cos(h-course))**8*330
  if(score>best){best=score;heading=h}
 }
 const move=quiet?0:game.tour.shot==null?floor(random()*4):(game.tour.shot+1+floor(random()*3))%4
 game.tour.shot=move
 const sign=path.bend>0?1:-1
 const sweep=sign*(quiet?.25:[1.19,1.98,1.31,1.68][move])
 const height=(snow?112:night?195:209)+game.altitude.now*(snow?.015:.021)
 return {span,start,total,remaining,time:0,heading,mid,sweep,move,quiet,golden,snow,night,
  height,solar:az,light:sun.z,visible:false,manual:false}
}
function cruise(s,dt){
 s.time+=dt
 const through=smoothstep(s.time,s.span,s.total)
 return s.start+s.time+(s.remaining-s.total)*through
}
function orbit(r,eye,target,camera){
 const s=r.scenic,t=s.time,k=clamp(t/s.total,0,1)
 const course=bearing(r.path,r.ratio)
 const arc=q=>q*(.82+.18*q*(3-2*q))
 // A small angular offset puts a low sun off the tail instead of hiding
 // the disc behind the aircraft. Keep the sky anchored as the plane turns.
 const align=arc(.5*s.span/s.total)
 const h=s.heading+s.sweep*(arc(k)-align)+(s.golden?.105*Math.sign(s.sweep):0)
 const b=r.path.at(eye,r.ratio),x=cos(h),y=sin(h)
 const ease=k*k*(3-2*k),swell=sin(PI*k),compact=max(1,1.48/camera.aspect)
 const helix=s.move===1,dolly=s.move===2,descending=s.move===3
 const range=s.quiet?72:helix?86-29*ease:dolly?55+35*ease:descending?78-19*swell:68+7*cos(PI*k)
 // Compose in viewport coordinates. The distant shoreline and tree line
 // sit slightly below the optical horizon. Keep the low sun in frame by
 // widening the lens, compensating the aircraft scale at the same time.
 const rise=s.golden?smoothstep(s.light,.095,.24):0
 const fov=42+16*rise,half=Math.tan(fov*PI/360)
 const d=range*compact*(.383864/half)
 const climb=s.quiet?5:helix?97:descending?-83:dolly?53:21
 const sky=(s.snow?.212:s.night?.214:.218)+.024*rise+
  (s.quiet?0:(descending?.014:helix?-.01:.009)*ease+.005*swell)
 const slope=2*half*(.5-sky)
 const elevation=slope+half*(.118+(s.quiet?0:.114*swell))
 eye.set(b.x-x*d,b.y-y*d,s.height+climb*(ease-.47)+d*elevation)
 target.set(eye.x+970*x,eye.y+970*y,eye.z-970*slope)
 camera.fov=fov;camera.updateProjectionMatrix()
 s.azimuth=h-course;s.range=d;s.elevation=elevation;s.slope=slope;s.fov=fov
 s.bank=clamp(-r.path.bend/r.path.d,-.14,.14)*(1-.36*swell)
 s.keyAngle=s.solar-course
}
// Plan the orbit centre, not the position of the side-mounted gun.
// The chart draws this same polyline. Short fillets between legs keep the
// moving sight from changing direction abruptly at an intermediate mark.
const bounds={west:-4868,east:4068,south:-2368,north:2768}
function inside(p){
 return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=bounds.west&&p.x<=bounds.east&&p.y>=bounds.south&&p.y<=bounds.north
}
function course(origin,marks){
 if(!inside(origin)||!Array.isArray(marks)||!marks.length||marks.length>6||!marks.every(inside))return null
 const copy=({x,y})=>({x,y}),dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
 const at=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
 const stops=marks.map(copy),points=[{...copy(origin),s:0}],via=[]
 const anchors=[origin,...stops]
 let length=0
 function add(p){
  const n=dist(points.at(-1),p)
  if(n<.001)return
  length+=n;points.push({...p,s:length})
 }
 for(let j=1;j<anchors.length-1;j++){
  const a=anchors[j-1],b=anchors[j],c=anchors[j+1]
  const u=dist(a,b),v=dist(b,c),r=min(78,u*.28,v*.28)
  if(r<1){add(b);via.push(length);continue}
  const x=at(b,a,r/u),y=at(b,c,r/v)
  add(x)
  for(let n=1;n<=16;n++){
   const t=n/16
   add(at(at(x,b,t),at(b,y,t),t))
   if(n===8)via.push(length)
  }
 }
 add(stops.at(-1))
 // Brake over several seconds on a long leg. The orbit picks up speed
 // while the centre of the holding pattern comes to rest.
 const speed=179,accel=min(3.6,.68+Math.sqrt(length)*.14)
 const duration=max(1.05,2*accel,length/speed+accel)
 const v=length/(duration-accel)
 // Integrate smoothstep at both ends. Distance depends only on elapsed
 // simulation time, including on slow frames and across a pause.
 function ease(t){const u=t/accel;return v*t*u*u*(1-.5*u)}
 function sample(t){
  t=clamp(t,0,duration)
  const s=t<accel?ease(t):t>duration-accel?length-ease(duration-t):v*(t-accel*.5)
  let i=1
  while(i<points.length&&points[i].s<=s)i++
  const a=points[i-1],b=points[i]
  let next=0
  while(next<via.length&&via[next]<=s)next++
  return {...(b?at(a,b,(s-a.s)/(b.s-a.s)):copy(stops.at(-1))),remaining:max(0,length-s),next}
 }
 // A station turns around the target. A plotted patrol translates that
 // orbit along the route, so hold its radius vector and steer the airframe
 // down the track. Blend the unwrapped bearings through each bend.
 const turns=[]
 let axis
 for(let j=1;j<anchors.length;j++){
  const a=anchors[j-1],b=anchors[j]
  if(dist(a,b)<.01)continue
  const to=Math.atan2(b.y-a.y,b.x-a.x)
  if(axis==null)axis=to
  else{
   const turn=wrap(to-axis)
   turns.push({s:via[j-2],turn,span:min(86,dist(a,b)*.32,dist(a,anchors[j-2])*.32)||.01})
   axis+=turn
  }
 }
 const initial=axis==null?null:axis-turns.reduce((sum,k)=>sum+k.turn,0)
 function cruise(t){
  const u=min(accel,duration*.49)
  return smoothstep(t,0,u)*smoothstep(duration-t,0,u)
 }
 function heading(state,entry,exit){
  if(initial==null)return exit
  let a=entry+wrap(initial-entry)
  const s=length-state.remaining
  for(const k of turns)a+=k.turn*smoothstep(s,k.s-k.span,k.s+k.span)
  // Keep the 2π branch fixed through wraparound and U-turns. Do the
  // main heading changes while easing in and braking into the hold.
  const blend=min(accel,duration*.49)
  const course=entry+(a-entry)*smoothstep(state.elapsed,0,blend)
  const last=entry+wrap(initial-entry)+axis-initial
  const angle=course+wrap(exit-last)*smoothstep(state.elapsed,duration-blend,duration)
  // Repositioning the centre a few metres doesn't require a half-turn.
  return entry+(angle-entry)*smoothstep(length,4,125)+wrap(exit-entry)*(1-smoothstep(length,4,125))*smoothstep(state.elapsed,0,duration)
 }
 return {points,stops,length,duration,accel,sample,heading,cruise}
}
const range=d=>d>=1000?(d/1000).toFixed(1)+' km':Math.round(d/5)*5+' m'
// The Open World map plots the centre of the hold. A fuselage-only
// cutoff would put the entire gunner view outside a 300 m radius.
const proximity=d=>Math.sqrt(1-smoothstep(d,90,300))
// Distant islands extend beyond the playable city. Snap the selected
// point to the closest map edge. A ray above the horizon has no station.
function destination(ray,hit){
 const {origin:o,direction:d}=ray
 if(!(d.z<-.00001)||!Number.isFinite(o.z)||o.z<=0)return null
 const v=hit?.p||{x:o.x-d.x*o.z/d.z,y:o.y-d.y*o.z/d.z,z:0}
 if(!Number.isFinite(v.x)||!Number.isFinite(v.y))return null
 const clipped=!inside(v)
 return {x:clamp(v.x,bounds.west,bounds.east),y:clamp(v.y,bounds.south,bounds.north),
  z:clipped?0:v.z||0,clipped}
}
// Remember the centre of the hold, never the rotating airframe or a
// panned sight. The nearest POI is only a label for an arbitrary point.
const positionKey='nightfall.orbit.1'
function station(sites,point){
 const saved=!!inside(point)
 const {x,y}=saved?point:{x:0,y:0}
 let index=0,d=Infinity
 for(let i=0;i<sites.length;i++){
  const p=sites[i],r=hypot(p.x-x,p.y-y)
  if(r<d){index=i;d=r}
 }
 const s=sites[index]
 return {x:saved?x:s.x,y:saved?y:s.y,index,saved,custom:saved&&d>1,
  label:saved&&d>850?'Rauma':s.location}
}
function recall(sites){
 let p
 try{p=JSON.parse(localStorage.getItem(positionKey))}catch{}
 return station(sites,p)
}
G.patrolRoute={course,bounds,inside,range,proximity,destination,recall}
G.patrol=function(game){
 let home=recall(game.sites)
 function remember(){
  if(game.isTitle||game.campaign?.run||!game.practice&&!active||!inside(game.base))return
  const {x,y}=game.base
  if(home.saved&&home.x===x&&home.y===y)return
  home=station(game.sites,{x,y})
  try{localStorage.setItem(positionKey,JSON.stringify({x,y}))}catch{}
 }
 const assignments=new Map(),recent=[]
 const resolve=i=>game.posts?game.posts.site(i):game.sites[i]
 let offer=null,leg=null,until=0,tier=1,active=false,origin=null,near='',restore=null
 let rejoin=null,lastArrival=-Infinity
 const tangent=()=>(game.angle||0)+PI*.5
 function heading(){
  if(leg){
   // Pick the shortest turn once. Recomputing it every frame flips the
   // turn direction if the orbit crosses 180° during the approach.
   const a=leg.path.heading(leg,leg.entry,leg.exit)
   return a+wrap(tangent()-leg.exit)*smoothstep(leg.elapsed,0,leg.path.accel)
  }
  if(rejoin)return tangent()+rejoin.delta*(1-smoothstep(game.t-rejoin.at,0,1.3))
  return tangent()
 }
 function begin(resume){
  netBegin(resume);rejoin=null;lastArrival=-Infinity
  offer=null;leg=null;until=0;active=false;near=game.site.location
  if(!resume){
   recent.length=0;assignments.clear();tier=game.site.goals.length
   if(game.site.order&&!game.site.order.black&&!game.site.order.profile&&(!G.hunts?.sites[game.siteIndex]||game.site.order.offense))assignments.set(game.siteIndex,game.site.order)
  }
 }
 function call(index,assigned=null){
  const site=resolve(index)
  if(!Number.isInteger(index)||!site)return null
  const prior=assigned||assignments.get(index)
  const order=game.posts?game.posts.muster(index,prior):prior||G.orders.dispatch(site)
  if(!assigned&&order!==prior)assignments.set(index,order)
  return {index,site,order,pay:G.hangar.quote(null,null,site.goals.length,order),
   distance:hypot(site.x-game.base.x,site.y-game.base.y)}
 }
 // A call is a location, not a timed quest. Local crews can ask once.
 // Flying past them or opening the map never starts a defence on its own.
 // The Manifest has one live entry, independent of the random dispatch
 // pool. Opening a chart, hearing a radio call or simply flying past a
 // pin must not select a different task on the player's behalf.
 const scenes=new Map()
 let picked=null
 function episode(d){
  const c=game.campaign,b=c?.book
  if(!d||!b||c.run|| (d.side?b.find(d.id)!==d||!b.open(d):d!==b.next))return null
  let entry=scenes.get(d)
  if(!entry){
   const site=c.preview(d)
   entry={chapter:d,index:d.site,site,order:site.order,pay:G.hangar.quote(d),number:d.number||d.id.slice(1)}
   scenes.set(d,entry)
  }
  entry.distance=hypot(entry.site.x-game.base.x,entry.site.y-game.base.y)
  return entry
 }
 function story(){return episode(game.campaign?.book?.next)}
 function proposal(){
  if(leg)return leg.mission
  if(picked!=null&&picked===offer?.index)return offer
  return story()||(game.t<silenceUntil&&offer?.index===paging?offer:null)||game.watch?.suggestion()||offer
 }
 function selectStory(){
  if(leg||game.paused||!game.practice||!story())return
  picked=null;selectedUntil=0
 }
 const pins=[]
 function pin(index){
  const next=story()
  return next?.index===index?next:call(index)
 }
 const nearby=[],contacted=new Set(),lastVisit=new Map()
 let selectedUntil=0,settled=0,silenceUntil=0,radioAt=0,paging=-1,ignore=0,quietSince=0
 function netBegin(resume){
  const t=game.t
  if(!resume){contacted.clear();lastVisit.clear();ignore=0}
  locals.clear();approach.clear();contender=null;picked=null
  nearby.length=pins.length=0;selectedUntil=0;settled=quietSince=t;radioAt=t+(resume?132:58)+random()*47
  silenceUntil=t;paging=-1
 }
 function choose(index){
  if(leg||game.paused||!game.practice||!nearby.includes(index))return
  offer=call(index);picked=index;settled=game.t
  selectedUntil=game.t+24;quietSince=game.t
 }
 function page(){
  const {t}=game
  if(leg||game.trigger||game.held?.has(' ')||game.rounds?.length||game.airView?.active&&game.airView.progress<1||game.paused||game.fade>.01){
   quietSince=t
   return
  }
  if(!offer||offer.index===story()?.index||offer.distance>260||t<radioAt||t<selectedUntil||t-settled<5||t-quietSince<9||contacted.has(offer.index))return
  if(!game.swarm?.radio?.request?.(offer))return
  contacted.add(offer.index)
  paging=offer.index;silenceUntil=t+9;selectedUntil=t+12
  // Leave wider gaps after unanswered calls. No penalty for passing by.
  radioAt=t+168+min(3,ignore++)*86+random()*92
 }
 // Acquire a call after a continuous approach. Keep it through a
 // shallow turn back across the boundary. An accepted map route is
 // independent of this list and is never cancelled by range.
 const approach=new Map(),locals=new Set()
 let contender=null,contending=0
 function search(){
  const {base:focus,sites,t}=game
  let best=Infinity,index=null,distance=Infinity,chosen=false
  const current=offer?.index
  nearby.length=0
  for(let i=0;i<sites.length;i++){
   const s=resolve(i),d=hypot(s.x-focus.x,s.y-focus.y)
   if(!leg&&i===current&&offer.site!==s)offer=call(i)
   if(d<distance){distance=d;near=d>850?'Rauma':s.location}
   if(recent.includes(i)&&t<(lastVisit.get(i)??0)){
    locals.delete(i);approach.delete(i);continue
   }
   const visible=locals.has(i)
   const change=visible?d>312:d<300
   if(change){
    if(!approach.has(i))approach.set(i,t)
    if(d>335||t-approach.get(i)>=(visible?.35:.18)){
     if(visible)locals.delete(i)
     else locals.add(i)
     approach.delete(i)
    }
   }else approach.delete(i)
   if(!locals.has(i)||d>=300)continue
   nearby.push(i)
   if(i===current&&(picked===i||t<selectedUntil))chosen=true
   // A local offer of any tier beats a distant operation. Prefer
   // last difficulty only as a tie-breaker among nearby crews.
   const score=d-(i===current?46:0)-(s.goals.length===tier?12:0)
   if(score<best){best=score;index=i}
  }
  pins.length=0
  for(const i of nearby)pins.push(i)
  const next=story()
  if(next&&next.distance<300&&!pins.includes(next.index))pins.push(next.index)
  if(picked!=null&&!nearby.includes(picked))picked=null
  if(!leg&&!chosen&&index!==(current??null)){
   if(contender!==index){contender=index;contending=t}
   if(!nearby.includes(current)||t-contending>=1.6&&t-settled>=4.5){
    offer=call(index);settled=t;contender=null
   }
  }else contender=null
  until=t+.16
 }
 function plot(marks,index=null,assigned=null,chapter=null){
  if(!game.practice||game.isTitle||active)return false
  const mission=chapter?episode(chapter):index==null?null:call(index,assigned)
  if(chapter&&(!mission||mission.chapter!==chapter||mission.index!==index||game.campaign.book.stale))return false
  if(index!=null&&!mission)return false
  const dest=mission?.site||marks?.at(-1)
  if(!dest||!Array.isArray(marks)||!marks.length)return false
  const path=course(game.base,[dest])
  if(!path)return false
  picked=null
  if(mission)offer=mission
  leg={path,mission,elapsed:0,entry:heading(),exit:tangent(),cruise:0,...path.sample(0)}
  rejoin=null
  game.notice(chapter?(chapter.leadNo?'The Passenger ':chapter.side?'Crew call ':'Story ')+mission.number+'   /   '+chapter.title:mission?'Responding   /   '+mission.site.location:'Course set   /   '+G.patrolRoute.range(path.length),1.6)
  return true
 }
 function cancel(){
  if(leg)rejoin={at:game.t,delta:wrap(heading()-tangent())}
  leg=null;offer=null;picked=null;selectedUntil=0;search()
  game.notice('Course cancelled   /   Free flight',1.45)
 }
 function storyRoute(chapter,autoStart=false){
  const task=episode(chapter)
  if(!task||!plot([task.site],task.index,null,chapter))return false
  // Only an explicit Next mission on the debrief accepts the next call.
  // Never carry that consent to a different route, pin or briefing.
  leg.autoStart=autoStart
  return true
 }
 function respond(){
  if(!game.practice||game.isTitle||game.paused)return
  if(leg)return cancel()
  const task=proposal()
  if(task?.watch){
   if(task.distance<=G.watch.range)return game.action('chart')
   return plot([task.site])
  }
  if(task?.chapter)return storyRoute(task.chapter)
  if(task)plot([task.site],task.index,task.order)
 }
 function fly(dt,offset){
  const {base,focus,env,t}=game
  // Only an explicit route changes station. Pan, cursor zoom and
  // two-finger movement belong entirely to the independent sight.
  if(leg){
   const {path,mission}=leg
   leg.elapsed=min(path.duration,leg.elapsed+dt)
   // A local handover has very little translation. Continue banking on
   // the current arc rather than briefly parking the plane over a pin.
   leg.cruise=path.cruise(leg.elapsed)*(mission?smoothstep(path.length,4,125):1)
   Object.assign(leg,path.sample(leg.elapsed))
   base.x=leg.x;base.y=leg.y
   // Bring the lens onto the chosen orbit centre on final approach.
   // Flight control can recentre the sight but never changes its zoom.
   if(path.duration-leg.elapsed<1.6){
    if(mission){
     // Blend the orbit centre and the sight together. When the pin
     // is already centred this avoids sailing past it and swinging back.
     const t=min(1.6,path.duration)
     if(!leg.trim)leg.trim={x:offset.x+base.x-mission.site.x,y:offset.y+base.y-mission.site.y}
     const k=1-smoothstep(leg.elapsed,path.duration-t,path.duration)
     offset.x=leg.trim.x*k+mission.site.x-base.x
     offset.y=leg.trim.y*k+mission.site.y-base.y
    }else offset.multiplyScalar(Math.exp(-dt*5))
   }
   if(!mission&&leg.elapsed>=path.duration){
    leg=null;offer=null;until=0
    game.notice('On station   /   Free flight',1.65)
    if(path.length>70&&t-lastArrival>17&&game.swarm?.radio?.arrive?.())lastArrival=t
   }
  }
  base.z=env.ground(base.x,base.y)
  game.beacon.copy(base);game.beacon.z+=7
  if(t>=until)search()
  if(!offer)return
  const point=leg?focus:base
  offer.distance=hypot(point.x-offer.site.x,point.y-offer.site.y)
  page()
  if(leg?.mission&&leg.elapsed>=leg.path.duration&&offer.distance<=7)return offer
 }
 function commit(dispatch){
  if(!offer||!leg?.mission||leg.mission.chapter)return
  const {site,index,order}=dispatch||call(offer.index,offer.order)
  const {date,hour,snow,weather,season}=game.conditions
  const frozen=game.conditions.frozen??game.ice.active
  const time=game.conditions.time??String(floor(hour/60)).padStart(2,'0')+':'+String(hour%60).padStart(2,'0')
  origin={site:game.site,index:game.siteIndex}
  game.site={...site,order,date,hour,snow,weather,season,frozen,
   people:order.offense?0:site.goals.reduce((n,g)=>n+g[4],0),time}
  game.siteIndex=index
  active=true;leg=null
 }
 function takeOff(){
  // A named pin is an explicit dispatch. Its debrief rejoins the same
  // open world as a call taken while already in the air.
  active=true;leg=null;offer=null
 }
 function fail(){
  if(!origin)return
  game.site=origin.site;game.siteIndex=origin.index;origin=null;active=false
 }
 function clear(){rejoin=null;active=false;leg=null;assignments.clear();offer=null;origin=null;restore=null;until=0}
 function leave(){
  if(!active)return
  recent.push(game.siteIndex)
  lastVisit.set(game.siteIndex,game.t+360)
  ignore=0
  if(recent.length>3)recent.shift()
  assignments.delete(game.siteIndex);origin=null
  active=false
 }
 // The next button is an invitation. Keep its destination fixed while
 // viewing the journal, log or hangar. Match the map's rating, including
 // quick strikes whose difficulty is independent of the number of posts.
 let lastResult=null,proposed=null
 function following(){
  const result=game.recorder?.last
  if(!active||!result||result.result!=='won')return null
  if(result===lastResult)return proposed
  lastResult=result;proposed=null
  const prev=game.site.order,used=prev.op?.stops||[game.siteIndex]
  if(prev.black){
   const deck=G.black.calls(game),done=game.hangar.bank.data.black||[]
   const i=deck.findIndex(v=>v.spec.id===prev.black)
   const queue=deck.slice(i+1).concat(deck.slice(0,Math.max(0,i))).filter(v=>v.index!==game.siteIndex)
   const next=queue.find(v=>!done.includes(v.spec.id))||queue[0]
   return next?(proposed=call(next.index,next.order)):null
  }
  const layer=prev.op?'search':prev.offense&&prev.profile?'quick':'local'
  const rank=G.orders.difficulty(prev,game.site.goals.length)
  const pool=game.sites.map((s,i)=>({i,score:hypot(game.base.x-s.x,game.base.y-s.y)+
    (recent.includes(i)?7000:0)+random()*480})).filter(q=>!used.includes(q.i)).sort((a,b)=>a.score-b.score)
  let best=Infinity
  for(const {i,score} of pool){
   if(score>=best)break
   const site=game.sites[i]
   if(layer==='search'&&site.goals.length!==rank)continue
   const follow=layer==='local'?call(i):call(i,G.hunts.plan(game,i,layer))
   if(!follow||G.orders.difficulty(follow.order,site.goals.length)!==rank)continue
   const cost=score+(follow.order.mode===prev.mode?420:0)
   if(cost<best){proposed=follow;best=cost}
  }
  return proposed
 }
 function snapshot(){
  restore={sensor:game.sensor,weapon:game.weapon,now:game.altitude.now,target:game.altitude.target,rate:game.altitude.rate,angle:game.angle,zoom:game.zoom,desiredZoom:game.desiredZoom}
 }
 function apply(){
  if(!restore)return
  const {altitude:a}=game
  a.now=clamp(restore.now,a.min,a.max)
  a.target=clamp(restore.target,a.min,a.max)
  a.scale=G.lens.scale(a.now);a.rate=restore.rate
  game.zoom=G.lens.limit(restore.zoom);game.desiredZoom=G.lens.limit(restore.desiredZoom)
  game.angle=restore.angle;game.weapon=restore.weapon;game.sensor=restore.sensor
  restore=null
 }
 return {remember,get home(){return home},get heading(){return heading()},
  get clockScale(){return leg&&!leg.mission?1+2*leg.cruise:1},
  get offer(){return offer},get pinned(){return !!leg},get leg(){return leg},get tier(){return tier},get active(){return active},get near(){return near},
  get paging(){return !leg&&game.t<silenceUntil&&offer?.index===paging},
  get story(){return story()},get proposal(){return proposal()},
  nearby,pins,pin,choose,selectStory,storyRoute,episode,begin,fly,respond,commit,takeOff,clear,leave,snapshot,apply,fail,call,plot,cancel,following}
}
G.flight=function(game){
 const {env,world,base}=game
 function reset(){
  game.route=null
  game.tour={tier:game.site.goals.length,visited:new Set([game.siteIndex]),secured:0,saved:0,total:0,kills:0,enRoute:0,rescued:0,reinforced:0}
 }
 function depart(){
  const {stats:s,tour}=game
  tour.rescued+=s.rescued;tour.reinforced+=s.reinforced
  tour.saved+=s.people+s.rescued;tour.total+=s.start;tour.kills+=s.kills;tour.secured++
  const order=plan(game)
  if(!order)return false
  const {index,path,groups}=order
  const target={...order.target,order:G.orders.dispatch(order.target,'',game.site.order?.mode)}
  // Street arcs double as the obstruction mask for thrown bystanders.
  const ground={valid:G.roamers.index().valid}
  const r=game.route={index,target,path,groups,ground,elapsed:0,ratio:0,eta:path.duration,remaining:path.span,
   kills:0,saved:s.people+s.rescued,paths:null,failed:false,
   debrief:{sector:game.site.location,kills:s.kills,lost:s.lost,rescued:s.rescued,help:s.reinforced,
    best:s.bestShot,order:s.assignment?.state==='complete'?game.site.order.name:''},
   hold:0,backX:0,backY:0,entry:game.angle,bank:0,drift:0}
  // Terrain is already streaming. Build the next flow field in its worker
  // now, leaving the foreground free for aiming throughout the transfer.
  const load=()=>env.paths(target,game.site.frozen,game.spans.all,game.world?.banks)
  load().catch(load).then(paths=>{if(game.route===r)r.paths=paths},e=>{
   if(game.route===r){r.failed=true;console.warn('Sector unavailable',e)}
  })
  return true
 }
 function track(dt,offset){
  const r=game.route
  const {path}=r
  if(r.scenic?.manual)r.scenic.time+=dt
  r.elapsed=r.scenic&&!r.scenic.manual?cruise(r.scenic,dt):r.elapsed+dt
  const time=min(1,r.elapsed/path.duration)
  r.ratio=ramp(time);r.eta=max(0,path.duration-r.elapsed)
  const x=base.x,y=base.y
  path.at(base,r.ratio)
  // While a round is travelling, the gimbal damps the ground motion
  // under the sight. Do not follow a target or change the shot solution.
  const tracking=!game.chase&&r.hold>game.t
  const factor=tracking?.78:0
  r.drift+=(factor-r.drift)*(1-Math.exp(-dt*(tracking?5.3:2.9)))
  const decay=Math.exp(-dt*(tracking?.17:.85))
  r.backX=(r.backX+(x-base.x)*r.drift)*decay
  r.backY=(r.backY+(y-base.y)*r.drift)*decay
  const limit=min(1,142/(hypot(r.backX,r.backY)||1))
  r.backX*=limit;r.backY*=limit
  const blend=smoothstep(r.eta,0,4)
  r.stabilizeX=r.backX*blend;r.stabilizeY=r.backY*blend
  const angle=portHeading(r)
  const turn=clamp((angle-game.angle)/max(.00001,dt),-.44,.44)
  r.bank+=(clamp(turn*1.3,-.38,.38)-r.bank)*(1-Math.exp(-dt*3.1))
  game.angle=angle
  const z=env.ground(base.x,base.y)
  base.z+=(z-base.z)*(1-Math.exp(-dt*3.1))
  r.remaining=(1-r.ratio)*path.span
  if(r.elapsed<4&&!r.manual){
   const f=Math.exp(-dt*r.elapsed*1.5)
   offset.multiplyScalar(f)
   game.desiredZoom=1+(game.desiredZoom-1)*f
  }
  // Reacquire the next perimeter before arrival unless the operator
  // is actively following a target. Open-water islands get a tighter view.
  if(r.eta<5&&!tracking&&(!r.manual||r.manual<path.duration-5)){
   const f=Math.exp(-dt*(5-r.eta))
   const zoom=G.lens.initial({...r.target,frozen:game.site.frozen})
   offset.multiplyScalar(f)
   game.desiredZoom=zoom+(game.desiredZoom-zoom)*f
  }
  r.kills=game.stats.kills
  if(time<1)return false
  if(r.failed)return true
  return !!r.paths
 }
 // Wake each group well before the most distant edge of the sight. There
 // are no sector flow-grid queries or per-person ray casts for passers-by.
 function contacts(dt,mobs,crowd,create){
  const r=game.route
  for(const g of r.groups){
   if(g.active||g.t*r.path.span>r.ratio*r.path.span+780)continue
   g.active=true;G.roamers.column(g,create)
  }
  let keep=0
  for(const m of mobs){
   if(m.gone)continue
   m.age+=dt;m.hurt=max(0,m.hurt-dt)
   if(m.fall){crowd.step(m,dt,r.ground);if(m.gone)continue}
   else G.roamers.move(m,dt,world)
   mobs[keep++]=m
  }
  mobs.length=keep
 }
 return {reset,depart,track,contacts,scenic,orbit,coast:(m,dt)=>G.roamers.move(m,dt,world)}
}
G.flight.roam=(...args)=>G.roamers.roam(...args)
G.flight.itinerary=itinerary
G.flight.plan=plan
G.flight.turnSpeed=turnSpeed
G.flight.portHeading=portHeading
G.flight.ramp=ramp
G.flight.cruise=cruise
})(window.Nightfall ||= {})
