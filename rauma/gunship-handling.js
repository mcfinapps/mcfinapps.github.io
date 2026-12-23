// Nightfall · fictional handling tuned for play. A magnified sensor can
// move and zoom separately from the much higher simulation orbit.
;(function(G){
'use strict'
const {cos,sin,hypot,min,max}=Math
// The same optical return feeds the scope, the map and both processors.
// The upgrade classifies a real contact. It can never create one.
G.canTrack=game=>!game.chase&&!game.route?.scenic&&
 (game.air?.thermal?.()||(!game.air?.poor?.()&&(!game.air?.dark||!!game.sensor)))
G.visibleContact=m=>!(m.inside||m.hidden||m.screened||m.sinking||m.gone||m.fall||m.hp<=0)
// Inside a mission, a fitted processor also centres its search on the
// protected posts, pickup, convoy and teams. Use ground metres throughout.
// This changes range only. Optics, walls, trees and hidden spawns still apply.
function square(p,q){
 const x=p.x-q.x,y=p.y-q.y
 return x*x+y*y
}
// Distances start at the outer wall, including the recesses of large
// sites like Prisma. The same loop follows the moving convoy footprints.
function clearanceSq(p,h){
 const shape=h.shape
 let best=square(p,h.pos)
 if(!shape?.length)return best
 let prev=shape[shape.length-1]
 for(let i=0;i<shape.length;i++){
  const q=shape[i],x=p.x-prev[0],y=p.y-prev[1],u=q[0]-prev[0],v=q[1]-prev[1]
  const t=min(1,max(0,(x*u+y*v)/max(.0001,u*u+v*v)))
  const dx=x-u*t,dy=y-v*t
  best=min(best,dx*dx+dy*dy)
  prev=q
 }
 return best
}
function coverRange(game,p){
 const s=game.swarm
 let near=Infinity
 for(const h of s.shelters)if(h.left)near=min(near,clearanceSq(p,h))
 const op=s.support?.current
 if(op&&!op.end){
  if(op.lift&&!op.going)near=min(near,square(p,op.origin))
  if(op.van?.hp>0)near=min(near,square(p,op.van.p))
  if(op.lead?.hp>0)near=min(near,square(p,op.lead.p))
  for(const u of op.unit)if(u.phase==='walk'||u.phase==='winch'||u.phase==='drop')near=min(near,square(p,u.p))
 }
 const detail=s.encounters?.current
 if(detail?.mission&&!detail.end)for(const u of detail.crew.list)if(u.hp>0)near=min(near,square(p,u.p))
 return near
}
G.coverRange=coverRange
G.clearanceSq=clearanceSq
function fade(sq,near,width){
 if(sq<=near*near)return 1
 if(sq>=(near+width)**2)return 0
 const f=(Math.sqrt(sq)-near)/width
 return 1-f*f*(3-2*f)
}
G.trackStrength=function(origin,p,processor=true,game=null){
 const orbit=fade(square(p,origin),processor?420:350,300)
 if(orbit===1||!processor||!game?.swarm||game.practice)return orbit
 return max(orbit,fade(coverRange(game,p),125,55))
}
// Ground intersection of the actual four lens corners. Panning, aspect,
// altitude and optical zoom all change this shape independently.
G.sightFootprint=function(camera,z,out){
 const eye=camera.position
 for(let j=0;j<4;j++){
  const p=out[j].set((j===0||j===3)?-1:1,j<2?1:-1,.25).unproject(camera).sub(eye)
  if(p.z>=-1e-8)return false
  p.multiplyScalar((z-eye.z)/p.z).add(eye)
 }
 return true
}
// One calibrated lens for every gunner view. At 1× the centre of a
// 16:9 frame covers about 360 / 646 / 933 m at 3 / 6 / 9 km. A local
// briefing may suggest a closer look, never a wider hidden field.
G.lens=Object.freeze({
 min:1,max:5,span:128,
 scale:m=>1+(m-4000)*.00021,
 limit(z){return min(this.max,max(this.min,z))},
 initial(site){return this.limit(site?.frozen?1:site?.optic||1)},
 halfSpan(scale,zoom,aspect){
  return this.span*scale*max(1,min(1.65,1.08/aspect))/this.limit(zoom)
 },
 // A zoom changes the horizontal and vertical angles of an off-centre
 // ray. Solve for a new look direction that preserves that ray, so the
 // same pixel still points at the same street or rooftop. No depth pick.
 shift(eye,focus,sx,sy,ratio,out,rise=0){
  out.set(0,0,0)
  if(ratio===1||(!sx&&!sy))return out
  const dx=focus.x-eye.x,dy=focus.y-eye.y,h=eye.z-focus.z
  const flat=hypot(dx,dy),range=hypot(flat,h)
  if(flat<1||h<1)return out
  // Components in the horizontal forward, right and downward axes.
  // sx and sy are tangents in the old image, before this frame's zoom.
  const forward=(flat+h*sy)/range,down=(h-flat*sy)/range
  const x=sx*ratio,y=sy*ratio
  const drop=down*Math.sqrt((1+x*x+y*y)/(1+sx*sx+sy*sy))
  const pitch=Math.atan(y)+Math.asin(min(1,max(-1,drop/Math.sqrt(1+y*y))))
  const yaw=Math.atan2(x,cos(pitch)+y*sin(pitch))-Math.atan2(sx,forward)
  // At the edge of travel the requested direction can be past nadir.
  // Approach the stop on this side of the aircraft without a 180° flip.
  const distance=(h-rise)*max(0,cos(pitch))/max(.01,sin(pitch))
  const c=cos(yaw)*distance/flat,s=sin(yaw)*distance/flat
  return out.set(dx*(c-1)-dy*s,dy*(c-1)+dx*s,0)
 }
})
const orbitRadius=560,referenceRange=2470
const projectileDelay=(w,range)=>w.delay*(range/referenceRange)
G.handling=function(game){
 const {sound}=game
 const flight=new THREE.Vector3(),pending=[]
 const radius=orbitRadius,arc=Math.tan(44*Math.PI/180),travel=Math.tan(34*Math.PI/180)
 // Aircraft body axes in the map plane. On a left-hand turn the centre
 // of the orbit remains abeam to port, at every heading and magnification.
 // The limit is a pair of vertical planes through the gun camera. A
 // signed distance works for the sight ray as well as a point on a roof.
 function margin(side,along,edge){
  return side*arc-(edge?edge*along:Math.abs(along))
 }
 function train(p){
  const c=cos(game.angle),s=sin(game.angle)
  const dx=p.x-game.base.x,dy=p.y-game.base.y
  const side=radius-dx*c-dy*s,along=-dx*s+dy*c
  return side>0&&margin(side,along,0)>=0
 }
 const corner=new THREE.Vector3()
 // Use unnormalised rays on one view plane. Their margins interpolate
 // linearly across the screen, even during recoil and off-centre pans.
 // Store both half-planes as a*x+b*y+c >= 0 in CSS pixels.
 function swivelBounds(camera,width,height,lines){
  const c=cos(game.angle),s=sin(game.angle)
  for(let i=0;i<3;i++){
   const p=corner.set(i===1?1:-1,i===2?-1:1,.25).unproject(camera).sub(camera.position)
   const side=-p.x*c-p.y*s,along=p.y*c-p.x*s
   lines[i]=margin(side,along,-1)
   lines[i+3]=margin(side,along,1)
  }
  let clipped=false
  for(let i=0;i<6;i+=3){
   const z=lines[i],u=lines[i+1]-z,v=lines[i+2]-z
   if(z+min(0,u)+min(0,v)<0)clipped=true
   lines[i]=u/width;lines[i+1]=v/height;lines[i+2]=z
  }
  return clipped
 }
 function inhibit(p,focus){
  if(!p)return 'NO TARGET'
  if(!train(p))return 'ARC LIMIT'
  return p.distanceToSquared(focus)>950**2?'OUT OF RANGE':''
 }
 const lateral=r=>min(352,(radius-r)*travel)
 const traverse=[[-325,-352],[-325,352],[radius-352/travel,352],[237,lateral(237)],[237,-lateral(237)],[radius-352/travel,-352]]
 function constrain(v){
  const c=cos(game.angle),s=sin(game.angle)
  const radial=min(237,max(-325,v.x*c+v.y*s))
  const limit=lateral(radial)
  const along=min(limit,max(-limit,-v.x*s+v.y*c))
  v.set(c*radial-s*along,s*radial+c*along,0)
 }
 // A commanded level changes the flight path, never a round already fired.
 const low=3000,high=9000,initial=(low+high)/2
 const fieldScale=G.lens.scale
 const altitude=game.altitude={now:initial,target:initial,rate:0,min:low,max:high,step:500,scale:fieldScale(initial)}
 let repeat=0
 function level(steps){
  if(steps&&((steps>0&&altitude.max===6000&&altitude.target===6000)||(steps<0&&altitude.min===6000&&altitude.target===6000))){
   const name=steps>0?'High ceiling':'Low orbit'
   if(game.messageEnd<=game.t)game.notice(name+' kit   /   Available in Hangar',1.8)
  }
  if(steps)altitude.target=min(altitude.max,max(altitude.min,altitude.target+steps*altitude.step))
  repeat=.36
 }
 function climb(dt){
  const a=altitude,keys=game.held
  const direction=keys?Number(keys.has('arrowup'))-Number(keys.has('arrowdown')):0
  if(direction&&((repeat-=dt)<=0)){level(direction);repeat=.26}
  // Critical damping over the last hundred metres. Smoothly arrest a
  // climb before descending, including when a key reverses mid-command.
  const gap=a.target-a.now
  const v=min(137,max(-137,gap*.83))
  a.rate+=(v-a.rate)*(1-Math.exp(-3.52*dt))
  a.now=min(a.max,max(a.min,a.now+a.rate*dt))
  if(Math.abs(gap)<.19&&Math.abs(a.rate)<.32){a.rate=0;a.now=a.target}
  a.scale=fieldScale(a.now)
 }
 let continuous=-1,rotating=false
 function orbit(){
  const o=game.base,a=game.angle
  flight.set(o.x+radius*cos(a),o.y+radius*sin(a),o.z+altitude.now)
  return flight
 }
 function distance(p){
  const q=orbit()
  return hypot(p.x-q.x,p.y-q.y,p.z-q.z)
 }
 // Projectile and audio clocks use the same metre scale but different pacing.
 function delay(i,range){return projectileDelay(game.guns[i],range)}
 // Compress only the returning sound by 5x. The central 6 km shot has
 // a 3.51 s gap from the visible hit to the arrival of the pressure front.
 const soundDelay=range=>range/(343*5)
 // Events follow simulation time, never setTimeout. Pause suspends sound
 // travel and a restart cannot leak a previous sortie's impacts.
 function ground(p,kind,...args){
  if(!sound.enabled)return
  if(kind==='hit'&&args[0]===2)args[4]=true
  const range=distance(p)
  if(kind==='detail')args.splice(2,0,range)
  pending.push({at:game.t+soundDelay(range),kind,args})
 }
 // Each station reloads in parallel. The selected gun can be reloaded
 // early, but a change of weapon never refills a partially used belt.
 function stop(){
  continuous=-1
  if(rotating)sound.rotary(false)
  rotating=false
 }
 function reset(){
  stop();pending.length=0
  altitude.now=altitude.target=initial;altitude.rate=0;altitude.scale=fieldScale(initial);repeat=0
 }
 // A new payload needs a full magazine change, even on a full belt,
 // partway through a reload, or with a staged second howitzer round.
 // Scrolling through choices restarts one timer, without a radio pile-up.
 function exchange(i){
  if(i===game.weapon){stop();game.queued=0}
  return reload(i,0,true)
 }
 function reload(i=game.weapon,lag=0,swap=false){
  const b=game.barrels[i],w=game.guns[i]
  if(!swap&&(b.reload>0||b.ammo===w.capacity))return false
  const announce=!swap||b.reload<=0||b.cycle
  if(swap)b.ammo=0
  b.cycle=false;b.reload=max(0,w.reload-lag)
  b.next=game.t+b.reload
  if(announce){
   sound.load?.(i)
   game.swarm?.radio?.reloading?.(i)
  }
  return true
 }
 function tick(dt){
  climb(dt)
  for(let i=pending.length-1;i>=0;i--){
   const event=pending[i]
   if(event.at<=game.t){
    if(sound.enabled)sound[event.kind](...event.args)
    pending.splice(i,1)
   }
  }
  for(const [i,b] of game.barrels.entries()){
   if(i===0&&b.heat>0){
    // A cold rotary trips on round 37. The long belt outlasts it.
    // Heat also survives a belt change. Let off to cool between bursts.
    const rest=b.lock?dt:min(dt,max(0,game.t-b.last-.14))
    // A belt change alone cannot quite clear a starter belt's heat.
    // Releasing the trigger between bursts leaves more time for airflow.
    b.heat=max(0,b.heat-(b.lock?.28:b.reload?.20:.26)*rest)
    if(b.lock&&b.heat<=.12+1e-6){
     b.lock=false
     if(!b.reload)sound.ready?.(i)
    }
   }
   if(b.reload>0){
    b.reload=max(0,b.next-game.t)
    if(b.reload<1e-6){
     b.reload=0
     if(!b.cycle)b.ammo=game.guns[i].capacity
     b.cycle=false
     if(!b.lock)sound.ready?.(i)
     if(i===2)game.swarm?.radio?.loaded?.()
    }
   }
  }
 }
 function trigger(dt,held,fire,tap=false){
  const i=game.weapon,b=game.barrels[i],w=game.guns[i]
  if(!held&&!tap||b.lock||b.reload>0){stop();return}
  // A fresh press fires once, even if both input edges arrived between
  // frames. Only a genuinely held trigger earns fractional frame carry.
  let at=continuous===i&&held&&dt<=.10?max(game.t-dt,b.next):max(game.t,b.next)
  let fired=false
  for(let j=0;j<3&&at<=game.t+1e-6&&b.ammo>0;j++){
   const lag=max(0,game.t-at)
   if(!fire(lag,!fired&&continuous!==i)){stop();return}
   fired=true
   b.last=at;b.ammo--;b.next=at+w.interval
   b.heat=min(1,b.heat+w.heat)
   if(b.heat>=.999){b.lock=true;sound.warning()}
   if(!b.ammo||b.lock){reload(i,lag);break}
   if(i===2&&b.ammo&&w.capacity>1){
    // The staged shell is already there. Only a full load refills the tray.
    b.cycle=true;b.reload=max(0,b.next-game.t);sound.load?.(i);break
   }
   if(!held)break
   at=b.next
  }
  if(i===0&&fired&&!rotating){sound.rotary(true,w.interval);rotating=true}
  if(!held||b.reload||b.lock){stop();return}
  continuous=i
 }
 return {orbit,train,swivelBounds,inhibit,constrain,traverse,distance,delay,soundDelay,level,ground,reset,stop,tick,trigger,exchange,reload,get pending(){return pending.length}}
}
// Fictional weapon handling for the virtual city. Feed duration and time
// of flight are independent. Changing a feed must never move a shot.
const guns=G.handling.guns=[
 {name:'25 mm',title:'Rotary',capacity:38,reload:2.1,interval:1/24,delay:.86,power:25.6,force:.8,radius:3.55,waveTime:.048,heat:1/37,size:1.24,shake:.0012},
 {name:'40 mm',title:'Cannon',capacity:10,reload:4.5,interval:.34,delay:1.50,power:69,radius:12.4,waveTime:.34,heat:0,size:5.82,shake:.009},
 {name:'120 mm',title:'Howitzer',capacity:1,reload:10,interval:10,delay:2.40,power:262,radius:37,waveTime:.84,heat:0,size:14.5,shake:.034}
]
function freshBarrels(){
 return guns.map(w=>({ammo:w.capacity,reload:0,heat:0,lock:false,next:0,last:-10}))
}
G.handling.ranges=Object.freeze({guard:[35,43],alarm:65,pulse:150,lock:4.5})
G.handling.velocity=w=>referenceRange/w.delay
G.handling.centreDelay=(w,altitude)=>projectileDelay(w,hypot(altitude,orbitRadius))
G.handling.freshBarrels=freshBarrels
})(window.Nightfall ||= {})
