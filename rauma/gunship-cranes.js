// Satama cranes share the quay mesh. A strike is tested against steel, never
// an invisible box between the legs. Only the affected vertex range moves.
;(function(G){
'use strict'
const {Vector3:V,Box3,Triangle,MathUtils:{smoothstep,clamp}}=THREE
const {cos,sin,hypot,min,max,abs,atan2,asin,PI}=Math
const a=new V(),b=new V(),c=new V(),p=new V(),q=new V(),tri=new Triangle(a,b,c)
function changed(attr,o){
 attr.addUpdateRange(o.first*3,(o.last-o.first)*3)
 attr.needsUpdate=true
}
function copy(o){
 if(o.src)return
 const {position,normal,color}=o.attrs
 const part=k=>k.array.slice(3*o.first,3*o.last)
 o.src={position:part(position),normal:part(normal),color:part(color)}
}
function bounds(o){
 o.box.makeEmpty()
 for(let i=o.first;i<o.last;i++)o.box.expandByPoint(p.fromBufferAttribute(o.attrs.position,i))
}
function locate(o,u,v,h,out){
 return out.set(o.x+o.ca*u-o.sa*v,o.y+o.sa*u+o.ca*v,o.z+h)
}
function configure(o,record){
 copy(o)
 const [x,y,z]=record.strike,dx=x-o.x,dy=y-o.y
 o.loss=record.loss
 o.side=dx*o.ca+dy*o.sa<0?-1:1
 o.push=clamp((-dx*o.sa+dy*o.ca)/12,-1,1)
 o.drop=o.mobile?11.8:26.15+.46*o.push
 o.slip=o.mobile?-4.1:3.85*o.side
 o.slide=o.mobile?o.push*2.35:6.7+o.push*4
 const length=o.mobile?hypot(25,21):hypot(o.up,32.75)
 o.tip=locate(o,o.mobile?o.slip-length:o.slip,o.slide+(o.mobile?4:length+11.1),0,new V())
 o.wet=o.world.wet(o.tip.x,o.tip.y)
 const land=o.world.floor(o.tip.x,o.tip.y)
 o.tip.z=o.wet?o.ice.surface(o.tip.x,o.tip.y)-1.4:land+.7
 o.swing=atan2(o.mobile?21:32.75,o.mobile?25:o.up)-asin(clamp((o.tip.z-o.z-(o.mobile?16.5:31.75)+o.drop)/length,-.65,.4))
 const {position:src,color:paint}=o.src,attr=o.attrs.color
 const r=o.loss<1?2.7+o.loss*4:10
 for(let j=0,k=o.first;j<src.length;j+=3,k++){
  const d=hypot(src[j]-x,src[j+1]-y,src[j+2]-z)
  const dark=(1-.81*o.loss*(1-smoothstep(d,.6,r)))*(1-.29*o.loss)
  attr.setXYZ(k,paint[j]*dark,paint[j+1]*dark,paint[j+2]*dark)
 }
 changed(attr,o)
}
// Fold each support at the cross tie. The wheels remain on the rails.
// The braced deck follows the failed side, the mast hinges separately,
// and the cable stays connected to the tip as the jib falls seaward.
function pose(o,t){
 const {position,normal}=o.attrs,src=o.src.position
 const wave=o.loss<1?o.loss*o.loss*.048:1
 const f=clamp(t,0,1),rebound=t>1?.044*abs(sin((t-1)*PI*4))*max(0,1-(t-1)*4):0
 const fall=wave*(f*f-rebound),advance=wave*smoothstep(f,0,1),lead=wave*sin(f*PI)
 const pitch=o.swing*wave*(f*f*(1.34-.34*f)-.53*rebound)
 const co=cos(pitch),si=sin(pitch)
 const mix=o.previous&&1-smoothstep(f,0,.42)
 const mast=(1.61-.09*o.push)*fall,cm=cos(mast),sm=sin(mast)
 const bend=wave*Math.sqrt(max(0,fall*(2-fall)))
 o.box.makeEmpty()
 for(let j=0,k=o.first;j<src.length;j+=3,k++){
  const dx=src[j]-o.x,dy=src[j+1]-o.y
  let u=dx*o.ca+dy*o.sa,v=dy*o.ca-dx*o.sa,h=src[j+2]-o.z
  const arm=k>=o.arm&&k<o.armEnd
  if(o.mobile){
   const ratio=clamp((h-3.74)/9.59,0,1)
   if(arm){
    const x=-u,z=h-16.5
    u=-(co*x+si*z)
    h=16.5+co*z-si*x
    v+=o.side*1.6*lead*x/25
    if(z<12&&x>18)u-=4*fall
   }
   u+=o.slip*advance*ratio
   v+=o.slide*advance*ratio
   h-=o.drop*fall*ratio
   if(h<.35&&k>=o.arm&&f>.75)h=o.wet?max(h,o.tip.z-o.z-2):max(.32,h)
  }else if(h>2.66){
   const high=clamp((h-2.4)/28.15,0,1)
   const top=smoothstep(h,28.2,30.4)
   const fault=o.side*u/8
   // Distinct pivots. A diagonal stay uses the appropriate pivot at
   // each end, so no cable or cross member floats after the fall.
   if(arm&&v>11.45&&h>30.8){
    const y=v-11.1,z=h-31.75
    v=11.1+co*y+si*z
    h=31.75+co*z-si*y
    u+=o.side*lead*.052*z
   }else if(h>44){
    const y=v-10,z=h-31.21
    v=10+cm*y+sm*z
    h=31.21+cm*z-sm*y
   }
   const kink=sin(high*PI)*bend
   const spread=o.push>=0?-1:1
   const direction=v<0?-1:1
   v+=o.slide*advance*high+direction*kink*(8.4+1.3*fault+1.1*spread*direction)
   u+=o.slip*advance*high+(u<0?-1:1)*(1.7+.85*direction)*kink
   h-=o.drop*fall*high+high*fault*(2.44*lead+.61*fall)+kink*(1.7+.45*direction)
   if(top&&v<0)h+=v*.093*fall*top
  }
  locate(o,u,v,h,p)
  if(mix)p.lerp(q.fromArray(o.previous,j),mix)
  position.setXYZ(k,p.x,p.y,p.z);o.box.expandByPoint(p)
 }
 for(let k=o.first;k<o.last;k+=3){
  a.fromBufferAttribute(position,k);b.fromBufferAttribute(position,k+1);c.fromBufferAttribute(position,k+2)
  Triangle.getNormal(a,b,c,q)
  for(let n=k;n<k+3;n++)normal.setXYZ(n,q.x,q.y,q.z)
 }
 changed(position,o);changed(normal,o)
}
G.cranes=function(game){
 const {env,fx,world,ice}=game,units=new Map(),moving=new Map()
 const records=world.records
 let ready=false
 function track(mesh){
  if(!ready||!mesh.userData?.hoists?.length)return
  const g=mesh.geometry
  for(const entry of mesh.userData.hoists){
   const {x,y,angle}=entry,r=angle*PI/180,key='crane:'+x+','+y
   if(units.has(key))continue
   const o={...entry,key,ca:cos(r),sa:sin(r),mesh,world,ice,loss:0,attrs:g.attributes,box:new Box3()}
   units.set(key,o)
   g.addEventListener('dispose',()=>{moving.delete(o);units.delete(key)})
   const saved=records.rows.get(key)
   if(saved?.strike){configure(o,saved);pose(o,1);env.renderer.shadowMap.needsUpdate=true}
   else bounds(o)
  }
 }
 world.ready.then(()=>{ready=true;env.scene.children.forEach(track)})
 function steel(o,j){
  const pos=o.attrs.position
  a.fromBufferAttribute(pos,j);b.fromBufferAttribute(pos,j+1);c.fromBufferAttribute(pos,j+2)
 }
 function intercept(ray,hit){
  let nearest=hit?ray.origin.distanceToSquared(hit.p):Infinity
  for(const o of units.values()){
   if(!o.mesh.visible||!o.mesh.parent||!ray.intersectsBox(o.box))continue
   for(let j=o.first;j<o.last;j+=3){
    steel(o,j)
    if(!ray.intersectTriangle(a,b,c,false,p))continue
    const d=p.distanceToSquared(ray.origin)
    if(d>=nearest)continue
    nearest=d
    const n=Triangle.getNormal(a,b,c,new V())
    if(n.dot(ray.direction)>0)n.negate()
    hit={p:p.clone(),n,id:'',water:false,layer:'crane',loose:o.key}
   }
  }
  return hit
 }
 function spray(point,n){
  for(let j=0;j<n;j++){
   const k=j*2.4,v=2.2+Math.random()*5
   fx.emit(3,point,cos(k)*v,sin(k)*v,2+Math.random()*7,.08+.17*Math.random(),.28+Math.random()*.56,19,.83)
  }
 }
 function blast(hit,i,w){
  if(!i&&hit.layer!=='crane')return
  const hitPoint=hit.p,reach=i===2?12:4
  for(const o of units.values()){
   if(o.loss>=1||!o.mesh.visible||!o.mesh.parent)continue
   const direct=hit.loose===o.key
   let damage=0,strike
   if(direct){
    damage=[.125,.56,1.43][i];strike=hitPoint
   }else{
    if(!i||o.box.distanceToPoint(hitPoint)>=reach)continue
    let dist=reach
    for(let j=o.first;j<o.last;j+=3){
     steel(o,j)
     tri.closestPointToPoint(hitPoint,p)
     const d=p.distanceTo(hitPoint)
     if(d<dist){dist=d;(strike??=new V()).copy(p)}
    }
    if(!strike)continue
    damage=(i===2?1.06:.3)*(1-dist/reach)**1.4
   }
   const scale=(w.damage??1)*(o.mobile?1.34:1)
   const loss=min(1,o.loss+damage*scale)
   if(loss-o.loss<.009)continue
   const record={key:o.key,strike:strike.toArray(),loss}
   if(loss===1&&o.loss>0)o.previous=o.attrs.position.array.slice(3*o.first,3*o.last)
   configure(o,record)
   records.put(record)
   if(loss<1)pose(o,1)
   else{
    // Match the opening lean to partially buckled steel and commit the
    // eventual pose immediately, even if the player leaves mid-collapse.
    moving.set(o,{age:0,duration:o.mobile?1.91:2.55+.25*o.push,landed:false})
    game.stats.structures++
    game.groundSound(strike,'fracture','bridge_heavy',game.pan(strike))
    spray(strike,19)
    game.swarm.radio.field?.(game.practice&&Math.random()<.38?'quay':'crane')
   }
   env.renderer.shadowMap.needsUpdate=true
  }
 }
 function step(dt){
  if(!moving.size||dt<=0)return
  for(const [o,m] of moving){
   const t=(m.age+=dt)/m.duration
   pose(o,t)
   if(t>=1&&!m.landed){
    m.landed=true
    const ground=locate(o,o.slip,o.slide,.6,new V())
    game.groundSound(ground,'fracture','debris_metal',game.pan(ground))
    for(let j=0;j<(o.mobile?8:16);j++){
     const v=j*2.4
     locate(o,o.slip+cos(v)*(o.mobile?3:8),o.slide+sin(v)*(o.mobile?3:10),.3,p)
     fx.emit(24,p,cos(v)*4,sin(v)*4,3.8,3+Math.random()*4,1.45+Math.random(),.67,.59,.22*Math.random())
     if(j%4===0)spray(p,5)
    }
    if(o.wet){
     const surface=o.tip.clone();surface.z=ice.surface(surface.x,surface.y)
     fx.burst(surface,4.6,true)
     game.groundSound(surface,'fracture','ice_fall_in',game.pan(surface))
    }
   }
   if(t>.42)o.previous=null
   if(t>=1.25)moving.delete(o)
  }
  env.renderer.shadowMap.needsUpdate=true
 }
 function settle(){
  if(!moving.size)return
  for(const o of moving.keys()){o.previous=null;pose(o,1)}
  moving.clear();env.renderer.shadowMap.needsUpdate=true
 }
 function repair(){
  moving.clear()
  for(const o of units.values())if(o.src){
   for(const name in o.src){
    const k=o.attrs[name]
    k.array.set(o.src[name],3*o.first);changed(k,o)
   }
   bounds(o);o.previous=o.src=null;o.loss=0
  }
  env.renderer.shadowMap.needsUpdate=true
 }
 return {track,intercept,blast,step,settle,repair,get moving(){return moving.size}}
}
})(window.Nightfall ||= {})
