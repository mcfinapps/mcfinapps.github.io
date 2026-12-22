// A mission owns its winter surface. White fractures and the physical opening
// use the same irregular polar contour. Only water can lose its ice. The deck
// of a bridge is always separate from the channel below it.
;(function(G){
'use strict'
const {sqrt,cos,sin,atan2,round,abs,min,max,random,PI}=Math
const TAU=2*PI,V=THREE.Vector3
function radius(h,dx,dy){
 const a=atan2(dy,dx)
 return h.r*(1+.048*sin(5*a+h.seed)+.033*sin(12*a-h.seed*2)+.052*cos(7*a-h.seed)+.021*cos(29*a+h.seed))
}
G.ice=function(game){
 const {env,world,fx}=game,{iceMask:mask,iceDomain:domain}=env
 const holes=[],W=1024,pixels=new Uint8Array(W*W)
 let metres=512,scale=W/metres
 const page=mask.value=new THREE.DataTexture(pixels,W,W,THREE.RedFormat)
 page.minFilter=page.magFilter=THREE.LinearFilter
 page.needsUpdate=true
 const d=domain.value
 let active=false,nav=null,revision=0
 const surface=(x,y)=>env.channel(x,y)?env.waterZ(x):env.ground(x,y)
 function reset(frozen,paths){
  holes.length=0;revision=0;nav=paths;active=frozen
  metres=512;scale=W/metres
  d.set(game.base.x,game.base.y,0)
  pixels.fill(0)
 }
 function rebind(paths){
  nav=paths;revision=0
  if(!active||!holes.length)return
  center(game.base.x,game.base.y)
  if(!nav)return
  let changed=false
  for(const h of holes){
   if(Math.abs(h.x-game.base.x)>213||Math.abs(h.y-game.base.y)>213)continue
   if(h.found){discover(h);h.delay=0;changed=true}
  }
  if(changed)nav.close()
 }
 function open(x,y){
  if(!active)return false
  for(const h of holes){
   const dx=x-h.x,dy=y-h.y
   if(abs(dx)>h.r*1.2||abs(dy)>h.r*1.2)continue
   if(dx*dx+dy*dy<radius(h,dx,dy)**2)return true
  }
  return false
 }
 function paint(h){
  const u=(h.x-d.x)*scale+W*.5,v=(h.y-d.y)*scale+W*.5,r=h.r*scale
  const pad=1.6*r+3
  const x0=max(0,round(u-pad)),x1=min(W-1,round(u+pad))
  const y0=max(0,round(v-pad)),y1=min(W-1,round(v+pad))
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const k=y*W+x,dx=x+.5-u,dy=y+.5-v
   const gap=(sqrt(dx*dx+dy*dy)-scale*radius(h,dx,dy))/scale
   if(gap<-.2){pixels[k]=255;continue}
   const grain=sin(x*724.3+y*372.1+h.seed)*.5+.5
   const spoke=abs(sin(atan2(dy,dx)*11+h.seed+.17*gap+grain*.36))
   const crack=spoke<.11&&gap<h.r*(.25+.29*grain)
   const rim=gap<.72+grain*.52
   const level=gap<.15?204:rim?98+36*grain:crack?46+25*grain:0
   pixels[k]=max(pixels[k],level)
  }
  page.needsUpdate=true
 }
 // Navigation covers a single block. A slewed 9 km sight can see well past
 // it. Keep the high-density patch for close work and fit distant hits into
 // the same R8 page. Rebuild only on a shot or on leaving the loaded patch.
 function center(x,y,hit=null){
  let reach=0
  for(const h of holes){
   const radius=max(abs(x-h.x),abs(y-h.y))
   if(radius<=1120||h===hit)reach=max(reach,radius+1.6*h.r+3)
  }
  metres=max(512,Math.ceil(reach/128)*256);scale=W/metres
  pixels.fill(0);d.set(x,y,1/metres)
  for(const h of holes)if(max(abs(x-h.x),abs(y-h.y))<metres*.5+1.6*h.r+3)paint(h)
  page.needsUpdate=true
 }
 function impact(p,i,wpn){
  if(!active||!i)return false
  const h={x:p.x,y:p.y,r:(i===2?15.6:5.7)*Math.sqrt(wpn?.damage??1),seed:random()*25,found:false,delay:0,report:.85,fallen:0}
  holes.push(h)
  const expired=holes.length>256
  if(expired)holes.shift()
  if(expired||max(abs(p.x-d.x),abs(p.y-d.y))+1.6*h.r+3>metres*.5){
   const f=game.focus||game.base
   center(f.x,f.y,h)
  }
  else{d.z=1/metres;paint(h)}
  const start=p.clone();start.z+=.28
  for(let j=0;j<(i===2?52:21);j++){
   const a=random()*TAU,s=h.r*(.47+random()*.54),v=4+random()*11
   fx.emit(4,start,cos(a)*s,sin(a)*s,v,.46+.87*random(),v/11,22,.95)
  }
  if(game.stats)game.stats.breaks++
  return true
 }
 function discover(h){
  if(!nav)return
  // The leading ranks do not know a hole is there. Once someone has gone
  // through, everyone behind shares that observation after a short reaction.
  const pad=Math.ceil(h.r*1.19)+1
  for(let y=round(h.y)-pad;y<=round(h.y)+pad;y++)for(let x=round(h.x)-pad;x<=round(h.x)+pad;x++){
   if(x<nav.ox||y<nav.oy||x>=nav.ox+nav.n||y>=nav.oy+nav.n)continue
   const k=nav.id(x,y),u=x-h.x,v=y-h.y
   if((nav.grid[k]===3||nav.grid[k]===5)&&u*u+v*v<(radius(h,u,v)+.9)**2)nav.closed[k]=1
  }
 }
 function tick(dt,mobs){
  if(!active||!holes.length)return
  const f=game.focus||game.base
  if(max(abs(d.x-f.x),abs(d.y-f.y))>max(152,.34*metres))center(f.x,f.y)
  if(!nav)return
  let changed=false
  for(const h of holes){
   if(h.delay>0&&(h.delay-=dt)<=0){discover(h);changed=true}
   if(h.report>0&&(h.report-=dt)<=0)game.swarm.radio.call(h.fallen>=3?'sinking':h.fallen?'ice':'crack')
  }
  if(changed)nav.close()
  if(nav.revision!==revision){
   revision=nav.revision
   for(const m of mobs){
    m.refresh=m.progress=0;m.best=Infinity
    m.vx*=.55;m.vy*=.55
   }
  }
 }
 function trap(m){
  if(!active||!nav||!holes.length)return false
  const p=m.p,k=nav.id(p.x,p.y)
  if(nav.grid[k]!==3&&nav.grid[k]!==5||p.z>surface(p.x,p.y)+1.2)return false
  for(const h of holes){
   const dx=p.x-h.x,dy=p.y-h.y
   if(abs(dx)>h.r*1.24||abs(dy)>h.r*1.24)continue
   if(dx*dx+dy*dy>radius(h,dx,dy)**2&&!nav.closed[k])continue
   if(!h.found){h.found=true;h.delay=.42;h.report=.6}
   h.fallen++
   return true
  }
  return false
 }
 function drown(m){
  const q=m.p.clone();q.z=surface(q.x,q.y)
  fx.burst(q,1.08,true)
  game.groundSound(q,'fracture','ice_fall_in',game.pan(q))
  m.sinking=.72;m.lift=0
  game.stats.drowned++
 }
 return {get active(){return active},surface,open,impact,reset,rebind,holes,trap,drown,tick}
}
})(window.Nightfall ||= {})
