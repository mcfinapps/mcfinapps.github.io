// An occasional infected breaks from the column and takes cover. Only one
// can be inside at a time. Entries use real facade panels, exits rejoin the
// existing flow field, and a hidden contact cannot hold up an empty wave.
;(function(G){
'use strict'
const {min,max,hypot,sin,cos,random,atan2,PI}=Math
const {Vector3:V,MathUtils:{smoothstep}}=THREE

G.ambush=function(game,radio){
 const {world}=game
 const probe=new V(),eye=new V(),ray=new THREE.Ray()
 let next=0,active=null,lastBlast=null,scaredUntil=0,cursor=0
 function clear(){
  next=game.t+14+random()*15;active=lastBlast=null;scaredUntil=0;cursor=0
 }
 function safe(q,m,nav){
  if(!nav)return !world.wet(q.x,q.y)
  const k=nav.id(q.x,q.y)
  return nav.valid(q.x,q.y)&&nav.grid[k]<=2&&!!nav.steps[m.goal]?.[k]
 }
 function door(a,m,nav,enter){
  // The pane winding supplies the outward normal. There must be a roof
  // behind the sill, a dry walkable landing outside, and an unobstructed
  // route there. Reject basement panes and steep drops.
  const inside=new V(a.x-1.08*a.nx,a.y-1.08*a.ny,0)
  const {p}=m
  let out
  for(const d of [1.32,1.9,2.4,2.94]){
   probe.set(a.x+a.nx*d,a.y+a.ny*d,0)
   if(!safe(probe,m,nav)||enter&&nav&&!nav.line(p.x,p.y,probe.x,probe.y))continue
   probe.z=world.floor(probe.x,probe.y)+.05
   if(a.z-probe.z>1.68||a.z-probe.z<-.6)continue
   out=probe.clone();break
  }
  if(!out)return
  if(enter){
   const distance=out.distanceTo(p)
   if(distance>12||Math.abs(out.z-p.z)>1.65)return
   if(!nav&&distance>.2){
    ray.origin.copy(p);ray.origin.z+=.88
    ray.direction.subVectors(out,p).normalize()
    if(world.cover(ray,distance))return
    for(let i=1;i<distance;i+=1.3)if(world.wet(p.x+ray.direction.x*i,p.y+ray.direction.y*i))return
   }
  }
  const roof=world.roofAt(inside.x,inside.y)
  if(roof?.id!==a.id||roof.p.z<a.z+1.1)return
  inside.z=out.z
  const sill=new V(a.x,a.y,max(a.z+.045,out.z))
  return {id:a.id,out,sill,inside,door:a.door}
 }
 function choose(m,nav){
  const p=m.p,options=world.openings(p,13)
  const available=options.filter(a=>(p.x-a.x)*a.nx+(p.y-a.y)*a.ny>.15)
  const cost=a=>hypot(a.x-p.x,a.y-p.y)+(a.door?0:1.75)
  available.sort((a,b)=>cost(a)-cost(b))
  let entry
  for(let i=0;i<min(available.length,6)&&!entry;i++)entry=door(available[i],m,nav,true)
  if(!entry)return
  let exit=entry
  if(nav){
   // A second nearby bay on the same facade lets the player watch an
   // exit without permitting shortcuts across a block or a courtyard.
   for(const a of available){
    if(a.id!==entry.id)continue
    const d=hypot(a.x-entry.sill.x,a.y-entry.sill.y)
    if(d<2.1||d>8.8)continue
    const q=door(a,m,nav,false)
    if(!q||!nav.line(entry.out.x,entry.out.y,q.out.x,q.out.y))continue
    if(world.roofAt((entry.inside.x+q.inside.x)*.5,(entry.inside.y+q.inside.y)*.5)?.id!==entry.id)continue
    if(nav.length[m.goal][nav.id(q.out.x,q.out.y)]<nav.length[m.goal][nav.id(p.x,p.y)]-12)continue
    exit=q;break
   }
  }
  return {entry,exit}
 }
 function seek(m,nav){
  if(active||m.sheltered||m.inside||m.fall||m.gone||m.burn||m.hidden||m.vault||m.sinking||
   m.bank||m.climb||m.emerging||m.atDoor||m.jump||m.wade>.05||m.age<2.8||
   !(m.type===0||m.type===1||m.type===3||m.type===7))return false
  if(!safe(m.p,m,nav))return false
  const {shelters,support}=game.swarm
  if(support?.active&&support.clearance(m.p)<56||shelters.some(s=>s.pos.distanceToSquared(m.p)<92*92))return false
  if(nav&&nav.length[m.goal][nav.id(m.p.x,m.p.y)]<88)return false
  const picked=choose(m,nav)
  if(!picked)return false
  active=m
  m.sheltered=true
  m.hideout={...picked,id:picked.entry.id,age:0,stage:0,linger:3.3+random()*2.9}
  m.refresh=0
  next=game.t+46+random()*44
  return true
 }
 function scan(mobs,nav){
  if(active){
   if(active.gone||!active.hideout||!mobs.includes(active))active=null
   else if(active.inside&&mobs.length<3)active.hideout.linger=min(.5,active.hideout.linger)
   return
  }
  if(game.t<next||mobs.length<4||game.route||game.swarm.ending)return
  next=game.t+3.8+random()*3.4
  const story=game.site?.story
  if(story&&(+story.id.slice(1)<=4||story.kind==='ship'||story.kind==='road'))return
  const fleeing=lastBlast&&game.t<scaredUntil
  if(random()>(fleeing?.53:.18))return
  // Limit spatial work to a couple of plausible candidates, off the
  // per-contact path. Large swarms have the same search budget as a pair.
  let attempts=0
  for(let j=0;j<min(28,mobs.length);j++){
   const m=mobs[cursor++%mobs.length]
   if(!m||m.gone||!!m.street!==game.practice||m.screened||m.hidden||m.age<2.8)continue
   if(fleeing&&m.p.distanceToSquared(lastBlast)>52*52)continue
   if(m.p.distanceToSquared(game.base)>260*260)continue
   if(seek(m,nav)||++attempts>=3)return
  }
  if(fleeing)next=game.t+2.35
 }
 function reaction(hit,i){
  if(i&&!hit.water){
   lastBlast=hit.p.clone();scaredUntil=game.t+3.6
   if(!active&&next<game.t+6)next=min(next,game.t+.85)
  }
  const h=active?.hideout
  if(h&&active.inside&&hit.id===h.id&&hit.p.distanceToSquared(active.p)<(i?28:9)**2)h.flush=true
 }
 function open(m){
  m.inside=m.screened=m.wall=false;m.survey=m.wallAt=0
 }
 function finish(m,run){
  open(m)
  m.hideout=null;m.climb=m.dip=m.vx=m.vy=m.refresh=m.progress=0;m.best=Infinity
  if(run)m.rushUntil=m.age+2.4
  if(active===m)active=null
 }
 function cross(m,h,q,f,enter){
  const p=m.p,r=enter?f:1-f
  if(r<.64)p.lerpVectors(q.out,q.sill,smoothstep(r,0,.64))
  else p.lerpVectors(q.sill,q.inside,smoothstep(r,.64,1))
  const face=atan2(q.sill.y-q.out.y,q.sill.x-q.out.x)
  m.face=face+(enter?0:PI)
  m.climb=q.door?0:sin(PI*r)
  m.dip=m.climb*.86
  p.z+=.13*m.climb
  if(r>.64){m.inside=h.id;m.screened=m.wall=true}
  else if(m.inside)open(m)
 }
 function tick(m,dt,nav,kill){
  const h=m.hideout
  if(!h)return false
  if(m.gone||m.fall||m.burn||m.sinking){finish(m,false);return false}
  const record=world.records.rows.get('b'+h.id)
  const crushed=record&&(record.loss>=1||G.sections.inside(record.zones,m.p.x,m.p.y))
  if(crushed&&m.inside){
   kill(m,m.p,0)
   active=null;return true
  }
  if(record?.loss>0||crushed)h.flush=true
  h.age+=dt
  const p=m.p
  if(h.stage===0){
   const q=h.entry.out,d=p.distanceTo(q)
   if(h.flush||h.age>6||!safe(q,m,nav)){finish(m,false);return false}
   if(d>.11){
    const speed=max(3.2,m.speed*1.12),a=min(1,speed*dt/d)
    m.vx=(q.x-p.x)*speed/d;m.vy=(q.y-p.y)*speed/d
    const angle=atan2(m.vy,m.vx)-m.face
    m.face+=atan2(sin(angle),cos(angle))*min(1,dt*11)
    p.lerp(q,a);p.z=world.floor(p.x,p.y)+.05;G.footfall(m,d*a)
   }else{h.stage=1;h.age=0;m.vx=m.vy=0}
  }else if(h.stage===1){
   if(h.flush&&!m.inside){p.copy(h.entry.out);finish(m,false);return false}
   const f=min(1,h.age/(h.entry.door?.61:1.18))
   cross(m,h,h.entry,f,true)
   if(f>=1){
    h.stage=2;h.age=0
    eye.copy(p).project(game.env.camera)
    if(Math.abs(eye.x)<1.02&&Math.abs(eye.y)<1.02&&eye.z<1){
     const key=random()<.42?(h.entry.door?'door':'window'):
       game.hangar?.thermal&&random()<.29?'insideThermal':
       !game.practice&&random()<.13?'insideHard':'slip'
     h.reported=radio.field?.(key)
    }
   }
  }else if(h.stage===2){
   if(!safe(h.exit.out,m,nav))h.exit=h.entry
   if(h.flush||h.age>=h.linger){
    if(h.flush&&h.age<h.linger*.5)h.exit=h.entry
    h.stage=3;h.age=0
   }else p.lerpVectors(h.entry.inside,h.exit.inside,smoothstep(h.age,0,h.linger))
  }else{
   const f=min(1,h.age/(h.exit.door?.51:.91))
   cross(m,h,h.exit,f,false)
   if(f>=1){
    finish(m,true)
    if(!game.practice&&h.reported)radio.field?.(h.flush?'flush':'rush')
   }
  }
  return true
 }
 return {scan,reaction,tick,clear}
}
})(window.Nightfall ||= {})
