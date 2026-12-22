// Leapers have a short rooftop route layered over the shared street flow.
// The map grid only proposes destinations. A landing needs a real surface
// above street level, and the next roof must belong to a different building.
;(function(G){
'use strict'
const {Vector3:V,MathUtils:{clamp,smoothstep}}=THREE
const {cos,sin,hypot,random,abs,min,max}=Math
G.leaps=function(game){
 const {world}=game
 const loss=id=>world.records?.rows.get('b'+id)?.loss||0
 let busy=false
 function frame(){busy=false}
 function inside(nav,x,y){
  const u=x-nav.ox,v=y-nav.oy
  return min(u,v)>4&&max(u,v)<nav.n-5
 }
 function roof(x,y,shields){
  const hit=world.roofAt(x,y)
  if(!hit?.id||hit.water||hit.n.z<.68||loss(hit.id)>=1||shields.some(s=>s.id===hit.id))return
  const p=hit.p,above=p.z-world.floor(x,y)
  if(above<2.8||above>25)return
  p.z+=.08
  return {p,id:hit.id,loss:loss(hit.id)}
 }
 // Favor an actual street leading past two neighbouring roofs. Isolated
 // industrial sites retain normal street movement and ground vaults.
 function entry(g,range,angle){
  if(!world.roofAt)return
  const {nav,shelters}=game.swarm,goal=shelters[g].pos
  const dx=cos(angle),dy=sin(angle)
  let pick=null,best=Infinity
  for(const p of nav.pads){
   if(!p.next.length||!inside(nav,p.x,p.y)||loss(p.id)>=1)continue
   const x=p.x-goal.x,y=p.y-goal.y,d=hypot(x,y)
   if(d<48||d>139||!p.next.some(q=>hypot(q.x-goal.x,q.y-goal.y)<d+2))continue
   const score=abs(d-range+20)+.32*hypot(x-dx*range,y-dy*range)+random()*9
   if(score<best){best=score;pick=p}
  }
  if(!pick)return
  best=Infinity
  let result
  for(let j=0;j<nav.road.length;j+=2){
   const k=nav.road[j],d=nav.length[g][k]
   if(d<60||d>173||nav.closed[k])continue
   const x=nav.x(k),y=nav.y(k),r=(x-pick.x)**2+(y-pick.y)**2
   if(r>26*26)continue
   const score=abs(d-range)*.63+abs(Math.sqrt(r)-15)+max(0,hypot(pick.x-goal.x,pick.y-goal.y)-hypot(x-goal.x,y-goal.y)+9)
   if(score<best){best=score;result=k}
  }
  return result
 }
 function find(m){
  if(!world.roofAt||m.hops>=m.limit)return
  const {nav,mobs,shelters}=game.swarm,p=m.p,goal=shelters[m.goal].pos
  const start=hypot(goal.x-p.x,goal.y-p.y),candidates=[]
  if(start<14)return
  for(const pad of nav.pads){
   const {x,y,id}=pad,d=hypot(x-p.x,y-p.y)
   if(d<4||d>33||!inside(nav,x,y)||m.used?.has(id)||loss(id)>=1)continue
   const left=hypot(x-goal.x,y-goal.y),advance=start-left
   if(advance<(m.hops?-6:-7)||left<8)continue
   const chain=!m.hops&&pad.next.some(q=>hypot(q.x-goal.x,q.y-goal.y)<left+4&&loss(q.id)<1)
   const score=advance+.8*min(0,21-d)+(chain?22:0)+random()*9
   candidates.push({x,y,score})
  }
  candidates.sort((a,b)=>b.score-a.score)
  const tried=[]
  for(const u of candidates){
   if(tried.length===6)break
   if(tried.some(q=>(q.x-u.x)**2+(q.y-u.y)**2<43))continue
   if(mobs.some(q=>{
    const v=q.vault?.to?.p
    return q!==m&&v&&(v.x-u.x)**2+(v.y-u.y)**2<14
   }))continue
   tried.push(u)
   const pad=roof(u.x,u.y,shelters)
   if(!pad||m.used?.has(pad.id)||abs(pad.p.z-p.z)>18)continue
   const profile=arc(m,pad)
   if(profile)return profile
  }
 }
 // Pick a dry, still-connected cell on the shelter side. A touchdown must
 // never rely on the flow field at a rooftop (which is a blocked cell).
 function street(m,exit=false){
  const {nav}=game.swarm,p=m.p,g=m.goal
  let best=Infinity,index=-1
  const options=[]
  for(let r=5;r<=61;r+=3){
   if(index>=0&&r>28)break
   for(let j=0;j<36;j++){
    const a=6.283185307*j/36,x=p.x+r*cos(a),y=p.y+r*sin(a)
    if(!inside(nav,x,y))continue
    const i=nav.id(x,y)
    if(!nav.usable[i]||nav.closed[i]||!nav.steps[g][i]||nav.grid[i]>2)continue
    // Keep an apron in front of the touchdown. A valid cell immediately
    // under the eave leaves no room for descent.
    if(r<=28&&!nav.valid(nav.x(i)-3*cos(a),nav.y(i)-3*sin(a)))continue
    const score=nav.length[g][i]+r*.38+(nav.grid[i]===2?0:3)+max(0,r-20)*1.6
    if(exit)options.push({i,score})
    if(score<best){best=score;index=i}
   }
  }
  if(index<0)index=nav.entry(g,40,m.face,game.angle,false)
  function spot(i){
   const x=nav.x(i),y=nav.y(i)
   return {p:new V(x,y,game.swarm.floor(x,y)+.05),id:''}
  }
  if(!exit)return spot(index)
  // Look for a different side of the block if a tall adjoining wing
  // obstructs the best street. Only sample materially different headings.
  const tried=[]
  options.sort((a,b)=>a.score-b.score)
  let lowest
  for(const candidate of options){
   const to=spot(candidate.i)
   if(tried.some(q=>q.distanceToSquared(to.p)<36))continue
   tried.push(to.p)
   const profile=arc(m,to)
   if(profile.height<=14)return profile
   if(!lowest||profile.height<lowest.height)lowest=profile
   if(tried.length===6)break
  }
  return lowest||arc(m,spot(index))
 }
 // Slow horizontal motion at both eaves. During the middle of a jump the
 // leaper carries forward, with the highest point before a downward landing.
 function along(t,bend){
  return t*t*(3-2*t)+bend*t*t*(1-t)*(1-t)
 }
 const heights=new Float32Array(129)
 function arc(m,to,falling=false){
  const from=m.p.clone(),q=to.p,d=hypot(q.x-from.x,q.y-from.y),dz=q.z-from.z
  const bend=falling?0:clamp(-dz*.17,-1.7,1.7)
  let height=falling?0:3.7+.094*d+.23*abs(dz)
  // Match each roof crossing to our eased travel time. The vertical
  // parabola is concave, so clearing both ends also clears the interval.
  if(!falling){
   world.roofline(from,q,heights)
   const n=heights.length-1
   let step=0
   for(let j=0;j<=n;j++){
    if(!Number.isFinite(heights[j]))continue
    while(step<64&&along(step/64,bend)<(j-.5)/n)step++
    const a=clamp((step-1)/64,.045,.955)
    while(step<64&&along(step/64,bend)<(j+.5)/n)step++
    const b=clamp(step/64,.045,.955),rise=heights[j]+.45-from.z
    height=max(height,(rise-dz*a)/(4*a*(1-a)),(rise-dz*b)/(4*b*(1-b)))
    if(height>15&&to.id)return
   }
  }
  const span=clamp(.73+d*.033+abs(dz)*.022,1.05,2.1)
  return {from,to,height:min(height,22),bend,span,t:falling?0:-.24,falling,rest:false}
 }
 function launch(m,path){
  m.vault=path
  m.face=Math.atan2(path.to.p.y-m.p.y,path.to.p.x-m.p.x)
  m.vx=m.vy=m.jump=m.lift=m.leap=m.wade=m.dip=0
 }
 function start(m){
  if(busy||!world.roofAt||m.hops)return false
  busy=true
  m.limit=random()<.45?3:2
  const path=find(m)
  if(!path)return false
  m.used=new Set();launch(m,path)
  return true
 }
 function land(m,v){
  m.p.copy(v.to.p)
  m.jump=m.lift=m.leap=m.dip=m.vx=m.vy=0
  if(v.to.id){
   const pad=roof(m.p.x,m.p.y,game.swarm.shelters)
   if(!pad||pad.id!==v.to.id||abs(pad.p.z-m.p.z)>2){
    launch(m,arc(m,street(m),true))
    return
   }
   m.p.copy(pad.p)
   v.to=pad;v.rest=true;v.t=0;v.span=2.85+1.15*random()
   m.used.add(pad.id)
   if(m.hops++)game.stats.roofJumps++
   game.stats.roofs++
   if(game.stats.roofs<=5)game.swarm.radio.call('jump')
  }else{
   m.vault=null;m.refresh=m.stuck=m.progress=0;m.best=Infinity
   m.nextLeap=m.age+3.4
   m.p.z=game.swarm.floor(m.p.x,m.p.y)+.05
  }
 }
 function step(m,dt){
  const v=m.vault,q=v.to.p
  v.t+=dt
  if(v.rest){
   if(loss(v.to.id)!==v.to.loss){
    const pad=roof(q.x,q.y,game.swarm.shelters)
    if(!pad||pad.id!==v.to.id||abs(pad.p.z-m.p.z)>1.4){
     launch(m,arc(m,street(m),true));return
    }
    v.to=pad;m.p.copy(pad.p)
   }
   const goal=game.swarm.shelters[m.goal].pos
   const turn=Math.atan2(goal.y-q.y,goal.x-q.x)-m.face
   m.face+=Math.atan2(sin(turn),cos(turn))*min(1,dt*4)
   m.dip=1-smoothstep(v.t,0,.49);m.stride+=dt*1.17
   if(v.t>=v.span&&!busy){
    busy=true;launch(m,find(m)||street(m,true))
   }
   return
  }
  if(v.t<0){m.dip=smoothstep(v.t,-.24,-.05);return}
  const t=min(1,v.t/v.span),u=along(t,v.bend)
  m.p.lerpVectors(v.from,q,u)
  const a=4*t*(1-t)
  m.p.z=v.from.z+(q.z-v.from.z)*(v.falling?t*t:t)+v.height*a
  m.dip=1-smoothstep(t,0,.15)
  m.jump=a;m.lift=max(0,m.p.z-game.swarm.floor(m.p.x,m.p.y))
  m.stride+=dt*3
  if(t===1)land(m,v)
 }
 return {frame,entry,start,step,street}
}
})(window.Nightfall ||= {})
