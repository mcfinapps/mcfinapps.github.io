// An articulated silhouette uses the same bone geometry during locomotion,
// knockback, recovery and death. All clothing and body parts draw together.
;(function(G){
'use strict'
const T=THREE,{clamp,smoothstep}=T.MathUtils
const {cos,sin,sqrt}=Math,random=Math.random
const count=512,step=1/50
// Advance by ground covered. A long runner's stride includes its flight
// phase. Falling, clambering and perching are driven by their own timers.
G.footfall=function(m,distance){
 const span=m.type===8?.77:m.type===4?.72:m.type===1||m.type===3||m.type===9?1.19:m.type===6?.64:.78
 m.stride+=Math.min(1.7,distance*Math.PI/(span*m.scale))*(m.cadence||1)
}
const ties=[
 [0,1],[1,2],[1,3],[1,6],[3,6],[3,4],[4,5],[6,7],[7,8],
 [0,9],[0,12],[9,12],[9,10],[10,11],[12,13],[13,14],
 [0,3],[0,6],[3,12],[6,9],[9,1],[12,1],[2,3],[2,6]
]
// Both optics paths reconstruct the very same articulated cylinders.
const pose=` vec3 a=startPoint.xyz,b=endPoint.xyz;
 vec3 axis=normalize(b-a+vec3(.00001));
 vec3 u=normalize(cross(axis,abs(axis.z)>.94?vec3(0.,1.,0.):vec3(0.,0.,1.)));
 vec3 v=cross(axis,u);
 vec3 p=mix(a,b,position.z);
 p+=(u*position.x+v*position.y)*mix(startPoint.w,endPoint.w,position.z);
 vec3 n=normal.x*u+normal.y*v+normal.z*axis;
`
const vertex=`
attribute vec4 startPoint,endPoint,paint;
uniform float mode;
varying vec3 tint;
varying float thermal;
void main(){
 ${pose}
 float light=.6+.61*max(0.,dot(n,normalize(vec3(.39,-.55,.76))));
 thermal=mode>.5&&mode<2.5?min(1.,paint.w*(.53+.395*light)):0.;
 float glow=paint.w*(thermal>0.?.10+.19*light:.76+.22*light);
 tint=mix(vec3(.014,.019,.022),vec3(glow),min(1.,paint.w*2.7));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
function daylight(env){
 const mat=new T.MeshLambertMaterial()
 mat.customProgramCacheKey=()=> 'nightfall-crowd'
 mat.onBeforeCompile=s=>{
  s.uniforms.flashes=env.impactLights
  s.vertexShader=`attribute vec4 startPoint,endPoint,paint;
   uniform vec4 flashes[4];
   varying vec4 cloth;
  `+s.vertexShader.replace('#include <beginnormal_vertex>',`
   ${pose}
   vec3 objectNormal=n;
   cloth=vec4(paint.rgb,0.);
   for(int i=0;i<4;i++){
    vec3 d=flashes[i].xyz-p;
    cloth.a+=min(4.,flashes[i].w*110./(7.+dot(d,d)));
   }`).replace('#include <begin_vertex>','vec3 transformed=p;')
  s.fragmentShader='varying vec4 cloth;\n'+s.fragmentShader
   .replace('#include <color_fragment>','diffuseColor.rgb*=cloth.rgb;')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=cloth.rgb*cloth.a;')
  env.patchShadow?.(s)
 }
 return mat
}
function batch(scene,base,limit,layout,opts){
 const geo=new T.InstancedBufferGeometry()
 geo.index=base.index
 for(const [k,v] of Object.entries(base.attributes))geo.setAttribute(k,v)
 const attrs=[]
 for(const key of layout){
  const a=new T.InstancedBufferAttribute(new Float32Array(limit*4),4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute(key,a);attrs.push(a)
 }
 const mesh=new T.Mesh(geo,new T.ShaderMaterial(opts))
 mesh.frustumCulled=false;scene.add(mesh);geo.instanceCount=0
 function flush(n){
  geo.instanceCount=n
  if(!n)return
  for(const a of attrs){
   a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true
  }
 }
 return {mesh,attrs,flush}
}
const dyes=list=>list.map(hex=>new T.Color(hex))
const plating=dyes([0x4b5662,0x646454,0x384554,0x63554a,0x797e82,0x363b3e])
const lamp=new T.Color().setRGB(4,.01,.003)
G.bombPulse=m=>!m.gone&&!m.sinking&&(m.age+m.id*.17)%.85<.28
const tanks=dyes([0xffaf26,0xf79033,0xe99522,0xffbd4a])
// The same eight colour families in three shades. Everyone in the
// street draws from one wardrobe. Class is read from silhouette and gait.
const jackets=dyes([
 0x346380,0xa44732,0xc3b793,0x325952,0x682f46,0xca8b33,0x3c4252,0x7d8656,
 0x738fa3,0x723e31,0xb8bfc3,0x327974,0x9b505c,0x977448,0x51485e,0x444c31,
 0x243f61,0xc46532,0x8c8580,0x274448,0x87333a,0xd1ab62,0x262b32,0x63734f
])
const pants=dyes([0x27232a,0x364966,0x2a3642,0x504438,0x44473b,0x536477,0x2e3031,0x695b46])
const faces=dyes([0xb0a38b,0xbfb597,0x93806a,0x897462,0xb89c82,0x736055,0xc3b797])
const hair=dyes([0x382c29,0x6a4832,0x2b2627,0x8b6842,0xa09a8e,0xb59864,0x484441])
const knit=dyes([0x352e39,0x704736,0x39435a,0x8a3d32,0x444f42,0x675e55])
const heights=[1.24,1.15,1.32,1,1.86,1.4,1.2,1.39,3.04,1.29]
G.crowd=function(game,onLanding){
 const {scene}=game.env
 const cylinder=new T.CylinderGeometry(1,1,1,6,1,false)
 cylinder.rotateX(Math.PI/2);cylinder.translate(0,0,.5)
 const mode={value:0}
 const people=batch(scene,cylinder,count*17,['startPoint','endPoint','paint'],{vertexShader:vertex,uniforms:{mode},
  fragmentShader:'varying vec3 tint;varying float thermal;void main(){gl_FragColor=vec4(tint,1.-thermal);}'})
 const optics=people.mesh.material,natural=daylight(game.env)
 people.mesh.receiveShadow=true
 const shadow=batch(scene,new T.PlaneGeometry(2,2),count,['footprint'],{
  vertexShader:`attribute vec4 footprint;varying vec2 q;
  void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(footprint.xyz+vec3(q*vec2(.74,.507)*footprint.w,0.),1.);}`,
  fragmentShader:`varying vec2 q;
  void main(){gl_FragColor=vec4(.008,.002,.001,.79*(1.-smoothstep(.0,1.,dot(q,q))));}`,
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1
 })
 shadow.mesh.renderOrder=5
 people.mesh.name='Nightfall · infected';shadow.mesh.name='Nightfall · contact shadows'
 const [A,B,C]=people.attrs,[D]=shadow.attrs
 const dead=[],ground=(x,y)=>game.swarm.floor(x,y)
 let total=0,drawn=0
 let previous=-1,penultimate=-1
 function attach(m){
  m.bones=new Float32Array(45)
  // Reuse the old coat's single random draw. Choices made for appearance
  // must not change which lane or target the next contact chooses.
  let seed=(random()*4294967296)^Math.imul(m.id,0x9e3779b1)
  function pick(n){seed=(Math.imul(1664525,seed)+1013904223)|0;return Math.floor((seed>>>0)*n/4294967296)}
  let j=pick(jackets.length)
  while((j&7)===previous||(j&7)===penultimate)j=(j+5)%jackets.length
  penultimate=previous;previous=j&7
  const type=m.type,heavy=type===4||type===7||type===8
  const season=game.site?.season,winter=season==='Winter',summer=season==='Summer'
  const padded=winter||!summer&&pick(3)===0
  m.coat=jackets[j]
  m.skin=faces[pick(faces.length)]
  m.trousers=pants[pick(pants.length)]
  m.sleeve=pick(4)===0?jackets[(j+8+pick(4))%jackets.length]:m.coat
  m.cuff=summer&&pick(5)<3?m.skin:winter&&pick(3)===0?m.trousers:m.sleeve
  m.scarf=padded&&pick(2)?knit[pick(knit.length)]:m.coat
  m.hat=!heavy&&pick(10)<(winter?7:summer?1:3)
  m.hair=heavy?null:m.hat?knit[pick(knit.length)]:pick(5)?hair[pick(hair.length)]:null
  // Parkas add thickness without changing speed or collision volume.
  const shape=heavy?.9+pick(22)*.01:.84+pick(36)*.01
  m.shoulders=shape*(type===1||type===9?.94:1)
  m.chest=m.shoulders*(padded?1.12:1)
  m.waist=heavy?.89+pick(24)*.01:(.78+pick(34)*.01)*(.5+.5*shape)*(padded?1.27:1)
  m.leg=.65+.35*m.waist
  m.hem=padded?-.08-pick(11)*.01:pick(3)?0:-.09
  m.rise=(pick(17)-8)*.01
  m.slouch=(pick(17)-8)*.009
  m.armDrop=(pick(13)-6)*.017
  m.boots=padded&&pick(5)<2?pants[pick(5)]:m.trousers
  if(type===4||type===7){
   const finish=pick(plating.length)
   m.plate=plating[finish]
   m.helmet=plating[(finish+pick(3))%plating.length]
  }
  if(type===5)m.canister=tanks[pick(tanks.length)]
  m.face=random()*6.28;m.stride=random()*6.28
  m.scale=(heavy?.93+random()*.16:.906+random()*.208)*heights[type]
  m.flaw=random()*6.28;m.leading=random()<.5?1:-1
  m.limp=(m.type===0?.14:.05)*(.45+random()*.76)
  m.hunch=.5+.5*cos(m.flaw*2.35)
  m.cadence=1+.09*sin(m.flaw*3.47)
  m.dragSide=.5+.5*sin(m.flaw*4.86)
 }
 // Pelvis, neck, head, shoulder/elbow/hand pairs and hip/knee/foot pairs.
 function pose(m,blend=1){
  const q=m.bones,{p,scale:k,face:a,stride:t,type}=m
  const forward=cos(a),left=sin(a),fast=type===1||type===3||type===9,heavy=type===4||type===8,jump=m.jump||0
  const climb=m.climb||0,wade=m.wade||0
  const dip=m.dip||0,crawls=type===6&&!climb&&!wade
  const rest=m.vault?.rest,drag=m.leading,limp=sin(t+m.flaw)
  const hunch=m.hunch,walk=!fast&&!heavy&&!crawls,phase=sin(t),up=cos(t)
  const stumble=walk?Math.max(0,limp)**3*m.dragSide:0
  const lean=(fast?.36:heavy?.18:rest?.34:.115+.18*hunch)+.068*limp+jump*.18+.22*climb+dip*.25+.087*stumble+m.slouch
  const sway=phase*(rest?.018:fast?.046:.072)+m.limp*drag*.35
  const bob=.054*(1-2*phase*phase)-(fast?.082:0)-jump*.17-dip*.33-(rest?.12:0)-.052*stumble+.018*limp
  function node(j,x,y,z){
   const i=j*3
   q[i]+=(p.x+(forward*x-left*y)*k-q[i])*blend
   q[i+1]+=(p.y+(left*x+forward*y)*k-q[i+1])*blend
   q[i+2]+=(p.z+z*k-q[i+2])*blend
  }
  if(crawls){
   const beat=sin(t),rock=.065*cos(t*2)
   node(0,-.17,sway,.52+rock)
   node(1,.38,-sway,.51+rock)
   node(2,.61,-sway,.57+rock)
   for(let j=0;j<2;j++){
    const sign=j?1:-1,h=sign*beat,v=sign*cos(t),arm=j?6:3,leg=j?12:9
    node(arm,.36,sign*.24*m.shoulders-sway,.5+rock)
    node(arm+1,.47-.19*h,sign*.4,.26+rock)
    node(arm+2,.65-.34*h,sign*.32,.076+Math.max(0,-v)*.19)
    node(leg,-.16,sign*.15*m.leg+sway,.51+rock)
    node(leg+1,-.12+.21*h,sign*.26,.15+Math.max(0,v)*.2)
    node(leg+2,-.54+.25*h,sign*.26,.08+Math.max(0,v)*.175)
   }
   return
  }
  // Twisted shoulders counter the pelvis. A dropped wrist or a cocked
  // elbow is recognizable from above even when the head is only two pixels.
  const rollBase=drag*((walk?.062+.03*hunch:.025)+.058*limp)
  const pitch=walk?(.08-.15*hunch):0
  node(0,0,sway,.89+bob+m.rise)
  node(1,lean,-sway,1.46+bob)
  node(2,lean+.135+.042*limp,-sway*1.36-.053*drag,1.72+bob+pitch-.044*drag*limp)
  for(let side=0;side<2;side++){
   const sign=side?1:-1,h=sign*phase,lift=Math.max(0,sign*up)
   const u=side?6:3,l=side?12:9
   const lead=drag===sign
   const reach=fast?-.41*h:heavy?.05-.25*h:lead?.09+.18*hunch-.19*h:-.10-.22*h
   const arm=(type===8?.42:heavy?.33:type===7?.29:.243)*sign*m.shoulders,roll=sign*rollBase
   const raise=(fast?.105:heavy?-.15:lead?-.08+.31*hunch+.085*limp:-.245-.064*limp)+m.armDrop
   const flail=walk?m.dragSide*.47+.19*h+.19*limp:0
   node(u,lean-.086*h,arm-sway,1.45+bob+roll)
   node(u+1,lean+reach*.76-.06,arm*(1.48+flail+.68*jump)-sway,1.14+bob+lift*.115+raise*.53+roll+.29*jump)
   node(u+2,lean+reach+(fast?.30:heavy?.15:lead?.23+.17*hunch:.08)+jump*.19,
    arm*((walk?1.66:1.32)+flail+jump)-sway,1.106+bob-.16*h+raise+.31*jump+roll)
   if(climb>0||wade>0){
    const liftArm=climb+.4*wade*(1-climb)
    node(u+1,lean+.3,arm*1.37,1.34+.32*liftArm)
    node(u+2,lean+.53,arm*1.2,1.46+.47*liftArm)
   }
   node(l,0,.14*sign*m.leg+sway,.87+bob+m.rise)
   node(l+1,.118+h*.19+lift*.16+jump*.21,.19*sign,.47+bob+.5*m.rise+lift*.17+jump*(side?.35:.19)+dip*.15+climb*(side?.35:.17))
   const scuff=walk&&!lead?m.dragSide:0
   node(l+2,(fast?.49:.38)*h-.095*lift-(side?.14:.43)*jump-.079*scuff,
    (.176+.041*scuff)*sign,.075+(fast?.37:.18-.119*scuff)*lift+.29*jump)
  }
 }
 function toss(m,center,force,lethal,air=false,landing=null,lift=0){
  if(!m.fall)pose(m)
  const bones=m.bones,prev=bones.slice(),lengths=new Float32Array(ties.length)
  let dx=m.p.x-center.x,dy=m.p.y-center.y
  let r=Math.hypot(dx,dy)
  if(r<.2){dx=cos(m.face);dy=sin(m.face);r=1}
  dx/=r;dy/=r
  const spin=(random()>.5?1:-1)*(2.4+force*.23),twist=.26*force*(random()-.5)
  const vx=force*dx+twist*dy,vy=force*dy-twist*dx,vz=Math.max(lift,.61*force+random()*force*.23)
  for(let j=0;j<ties.length;j++){
   const a=3*ties[j][0],b=3*ties[j][1]
   lengths[j]=Math.hypot(bones[a]-bones[b],bones[a+1]-bones[b+1],bones[a+2]-bones[b+2])
  }
  for(let i=0;i<45;i+=3){
   const h=bones[i+2]-bones[2],dr=(bones[i]-bones[0])*dx+(bones[i+1]-bones[1])*dy
   prev[i]-=step*(vx+spin*h*dx+(random()-.5)*force*.14)
   prev[i+1]-=step*(vy+spin*h*dy+(random()-.5)*force*.14)
   prev[i+2]-=step*(vz-spin*dr+(random()-.5)*force*.19)
  }
  m.fall={prev,lengths,t:0,age:0,rest:0,ground:ground(m.p.x,m.p.y)+.11,still:false,dead:lethal}
  if(air){
   const f=m.fall
   f.air=true;f.landing=landing;f.origin=m.p.clone()
   if(landing){
    // A surviving leaper tumbles off the roof. Guide only the centre of
    // mass towards a walkable cell, while the limbs remain unconstrained.
    f.ground=landing.z+.09
    const height=Math.max(.4,bones[2]-f.ground)
    f.span=clamp((vz+sqrt(vz*vz+42*height))/21,.56,2.7)
   }else if(m.vault?.rest)f.ground=m.p.z+.04
  }
  m.jump=0
  if(lethal)retire(m)
 }
 function retire(m){
  m.fall.dead=true
  if(dead.length>=155)dead.shift()
  dead.push(m)
 }
 function solve(m,nav){
  const q=m.bones,f=m.fall,v=f.prev
  // Symplectic Verlet with a rigid trunk and loose distal limbs. Bounce the
  // centre away from walls or water so survivors always get up on a route.
  const nx=q[0]+(q[0]-v[0]),ny=q[1]+(q[1]-v[1])
  const bx=!f.air&&!nav.valid(nx,q[1]),by=!f.air&&!nav.valid(q[0],ny),corner=!f.air&&!bx&&!by&&!nav.valid(nx,ny)
  const z=f.ground
  let touches=0,speed=0
  for(let i=0;i<45;i+=3){
   let u=(q[i]-v[i])*(bx||corner?-.23:.992),w=(q[i+1]-v[i+1])*(by||corner?-.23:.992)
   let h=(q[i+2]-v[i+2])*.996-21*step*step
   if(q[i+2]+h<=z){
    u*=.68;w*=.68
    if(h<0)h*=-.23
    touches++
   }
   speed+=u*u+w*w+h*h
   v[i]=q[i];v[i+1]=q[i+1];v[i+2]=q[i+2]
   q[i]+=u;q[i+1]+=w;q[i+2]=Math.max(z,q[i+2]+h)
  }
  for(let pass=0;pass<3;pass++){
   for(let j=0;j<ties.length;j++){
    const a=ties[j][0]*3,b=ties[j][1]*3
    const u=q[a]-q[b],w=q[a+1]-q[b+1],h=q[a+2]-q[b+2]
    const t=.5*(1-f.lengths[j]/sqrt(u*u+w*w+h*h+.000001))
    q[a]-=u*t;q[a+1]-=w*t;q[a+2]-=h*t
    q[b]+=u*t;q[b+1]+=w*t;q[b+2]+=h*t
   }
   for(let i=2;i<45;i+=3)q[i]=Math.max(z,q[i])
  }
  // The rescue pulse carries a body along the ground. Constrain its
  // centre at every fixed step, so walls, canals and gaps in the ice
  // arrest it. The limbs still tumble normally.
  if(f.push&&!f.air){
   const b=f.push,t=clamp(f.age/.89,0,1),k=1-(1-t)**2
   let x=b.x+b.dx*k,y=b.y+b.dy*k
   if(b.stop||!nav.valid(x,y)){b.stop=true;x=m.p.x;y=m.p.y}
   const dx=x-q[0],dy=y-q[1]
   for(let i=0;i<45;i+=3){q[i]+=dx;q[i+1]+=dy;v[i]+=dx;v[i+1]+=dy}
  }
  if(f.air&&f.landing){
   const a=clamp(f.age/f.span,0,1)
   const dx=f.origin.x+(f.landing.x-f.origin.x)*a-q[0]
   const dy=f.origin.y+(f.landing.y-f.origin.y)*a-q[1]
   for(let i=0;i<45;i+=3){q[i]+=dx;q[i+1]+=dy;v[i]+=dx;v[i+1]+=dy}
   if(a===1){f.air=false;f.landing=null}
  }else if(!f.air&&!nav.valid(q[0],q[1])){
   const dx=m.p.x-q[0],dy=m.p.y-q[1]
   for(let i=0;i<45;i+=3){q[i]+=dx;q[i+1]+=dy;v[i]=q[i];v[i+1]=q[i+1]}
  }
  m.p.set(q[0],q[1],q[2])
  if(!f.air)f.ground=ground(q[0],q[1])+.11
  else if(f.dead){
   // A body can come to rest on the actual tiles or fall past the eaves.
   if(nav.valid(q[0],q[1]))f.ground=ground(q[0],q[1])+.11
   else if(!f.check||Math.hypot(q[0]-f.check.x,q[1]-f.check.y)>1.3){
    f.check=m.p.clone()
    const hit=game.world.roofAt(q[0],q[1])
    f.ground=(hit&&hit.p.z<=q[2]+.3?hit.p.z:ground(q[0],q[1]))+.11
   }
  }
  // Measure the actual drop to first contact, before a bounce or recovery.
  if(f.launch&&f.drop===undefined){
   f.peak=Math.max(f.peak,q[2])
   if(touches&&f.peak-q[2]>.5)f.drop=f.peak-q[2]
  }
  f.rest=touches>4&&speed<.025?f.rest+step:0
  if(f.rest>.14&&!f.landing||f.age>3.9||f.stagger&&f.age>.72&&!f.air){f.still=true;f.landed=f.age}
 }
 function stepBody(m,dt,nav){
  const f=m.fall
  f.age+=dt;f.t+=dt
  while(!f.still&&f.t>=step){f.t-=step;solve(m,nav)}
  if(f.launch&&f.drop!==undefined)onLanding(m,f)
  if(!f.dead&&f.still){
   const blend=f.hold?smoothstep(f.age,f.hold-1.6,f.hold):f.stagger?smoothstep(f.age,.86,1.5):smoothstep(f.age-f.landed,.34,.97)
   m.p.z=f.ground-.11
   if(blend)pose(m,blend*.17)
   if(blend===1){
    if(f.hold){m.slowUntil=m.age+5;m.nextLeap=m.slowUntil+.3}
    m.fall=null;m.refresh=0;m.vx=m.vy=0;m.progress=0;m.stuck=0}
  }
 }
 function paint(m){
  if(drawn>=count)return
  if(!m.fall)pose(m)
  const {p,bones:q,type,scale:k,fall}=m
  const dead=fall?.dead,fade=dead?smoothstep(fall.age,8,11):0
  const light=dead?.27:1
  const hit=(m.hurt>0?m.hurt*2.4:0)+(m.burn&&!dead?.63+.19*sin(m.age*23+m.id):0)
  const side=type===8?1.87:type===4?1.54:type===7?1.22:1
  const body=m.coat,z=fall?fall.ground-.06:m.vault&&!m.vault.rest?ground(p.x,p.y)+.08:p.z+.08-(m.lift||0)
  // The footprint is a daylight contact cue. It reads as a second
  // thermal target, particularly after the body has gone airborne.
  if(mode.value===0)D.setXYZW(drawn,p.x+.12,p.y-.08,z,k*(1-fade))
  drawn++
  function bone(i,j,r1,r2,color,extra=0,heat=1,lift=0){
   const a=3*i,b=3*j,idx=total++
   A.setXYZW(idx,q[a],q[a+1],q[a+2]+lift*k-fade*.84,r1*k)
   B.setXYZW(idx,q[b],q[b+1],q[b+2]+extra*k-fade*.84,r2*k)
   C.setXYZW(idx,light*color.r+hit,light*color.g+hit*.3,light*color.b+hit*.18,light*heat*(m.burn?1.52:1))
  }
  bone(0,1,.166*side*m.waist,.223*side*m.chest,body,0,1,m.hem)
  bone(1,2,m.hat?.182:.123,m.hat?.148:.103,m.scarf,0,.8)
  bone(2,2,.148,.118,m.skin,.239)
  if(m.hair)bone(2,2,m.hat?.166:.146,m.hat?.134:.111,m.hair,m.hat?.302:.263,.96,m.hat?.123:.161)
  for(let i=0;i<2;i++){
   const u=3+i*3,l=9+i*3
   bone(u,u+1,.105*side*m.chest,.082*side,m.sleeve)
   bone(u+1,u+2,.089*side,.060*side,m.cuff,0,.85)
   bone(l,l+1,.115*side*m.leg,.089*side,m.trousers,0,.78)
   bone(l+1,l+2,.091*side,.071*side,m.boots,0,.78)
  }
  // Big Boy uses the shared bone buffer, including the shoulder yoke,
  // oversized forearms and the hunched ridge behind the neck.
  if(type===8){
   bone(3,6,.303*m.shoulders,.303*m.shoulders,body,.04)
   bone(1,2,.29,.16,body,.10)
   bone(4,5,.219,.172,m.skin,0,1.1)
   bone(7,8,.219,.172,m.skin,0,1.1)
  }
  if(type===4){
   bone(3,6,.22*m.shoulders,.22*m.shoulders,m.plate)
   bone(2,2,.19,.17,m.helmet,.255)
  }
  if(type===7){
   bone(3,6,.189,.189,m.plate,.045,.36)
   bone(0,1,.235*m.waist,.32*m.shoulders,m.plate,-.06,.31)
   bone(2,2,.185,.165,m.helmet,.27,.39)
  }
  if(type===5)bone(3,6,.22,.22,G.bombPulse(m)?lamp:m.canister,.07,1.3)
 }
 // Animated geometry uses absolute coordinates. Keep the two batches but
 // skip the bone uploads outside the sight, including during wide transfers.
 // Leave a margin for the shadow, gait, camera shake and a falling body.
 const clip=new T.Matrix4(),frustum=new T.Frustum(),bounds=new T.Sphere()
 function inSight(m){
  const p=m.p
  if(m.vault||m.fall&&!m.fall.still)return true
  bounds.center.copy(p)
  bounds.radius=Math.max(4,m.scale*3.6)+(m.fall?Math.abs(p.z-m.fall.ground):Math.abs(m.lift||0))
  return frustum.intersectsSphere(bounds)
 }
 let nextBeep=0,nextStep=0
 function render(dt,mobs,nav){
  game.env.woods?.update(game,mobs)
  mode.value=game.chase||game.route?.scenic?0:game.sensor
  people.mesh.material=mode.value===0?natural:optics
  total=drawn=0
  const camera=game.env.camera,clipView=camera?.isPerspectiveCamera
  if(clipView)frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  let walker=null,nearest=1
  const listen=game.sound?.enabled&&!game.chase&&!game.airView?.active&&clipView
  for(const m of mobs){
   // Toss evaluates a fresh pose even for a contact behind a tree.
   // Movement, recovery, fire, hearing and radar still run off screen.
   if(m.inside||m.screened||clipView&&!inSight(m))continue
   paint(m)
   if(listen&&m.type===5&&G.visibleContact(m)&&G.bombPulse(m)&&game.t>=nextBeep&&game.t>=(m.beepAt||0)){
    m.beepAt=game.t+.68;nextBeep=game.t+.4
    game.groundSound(m.p,'bombBeep',game.pan(m.p),clamp(4500/game.handling.distance(m.p),.4,1))
   }
   if(listen&&!m.fall&&!m.vault&&!m.wade&&!m.hidden&&!m.hideout&&!m.emerging&&m.type!==6){
    const beat=Math.floor(m.stride/Math.PI),prev=m.lastBeat
    m.lastBeat=beat
    if(game.t>=nextStep&&beat===prev+1){
     const d=m.p.distanceToSquared(game.focus)
     if(d<nearest*10000){walker=m;nearest=d/10000}
    }
   }
  }
  if(walker){
   nextStep=game.t+.21
   game.groundSound(walker.p,'detail',game.site?.season==='Winter'?'snow':'step',game.pan(walker.p))
  }
  for(let j=dead.length-1;j>=0;j--){
   const m=dead[j]
   stepBody(m,dt,nav)
   if(m.fall.age>=11){dead.splice(j,1);continue}
   if(!clipView||inSight(m))paint(m)
  }
  people.flush(total);shadow.flush(mode.value===0?drawn:0)
 }
 function clear(){nextBeep=nextStep=0;game.env.woods?.reset();previous=penultimate=-1;dead.length=0;people.flush(0);shadow.flush(0)}
 return {attach,toss,retire,step:stepBody,render,clear,dead,people:people.mesh,shadow:shadow.mesh}
}
})(window.Nightfall ||= {})
