// Nightfall · clustered blast volumes. Density is sampled in world axes,
// so as the optic moves, the sunlit edges stay attached to the smoke.
;(function(G){
'use strict'
const T=THREE,{min,max,sin,cos,random:r,exp}=Math
function clouds(){
 // One small tiling volume, shared across every shot and viewing direction.
 const n=64,field=new Float32Array(n*n*n),data=new Uint8Array(field.length)
 let seed=50583
 for(let s=4;s<=n;s*=2){
  const grid=Float32Array.from({length:s*s*s},()=>{
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   return seed/4294967296-.5
  })
  const weight=Math.pow(4/s,.58),mask=s-1,F=s/n
  const blend=t=>t*t*(3-2*t)
  let index=0
  for(let k=0;k<n;k++){
   const z=k*F,Z=Math.floor(z),c=blend(z-Z),z0=Z*s*s,z1=((Z+1)&mask)*s*s
   for(let j=0;j<n;j++){
    const y=j*F,Y=Math.floor(y),b=blend(y-Y),y0=Y*s,y1=((Y+1)&mask)*s
    for(let i=0;i<n;i++){
     const x=i*F,X=Math.floor(x),a=blend(x-X),x1=(X+1)&mask
     const f=(grid[z0+y0+X]*(1-a)+grid[z0+y0+x1]*a)*(1-b)+(grid[z0+y1+X]*(1-a)+grid[z0+y1+x1]*a)*b
     const g=(grid[z1+y0+X]*(1-a)+grid[z1+y0+x1]*a)*(1-b)+(grid[z1+y1+X]*(1-a)+grid[z1+y1+x1]*a)*b
     field[index++]+=weight*(f*(1-c)+g*c)
    }
   }
  }
 }
 for(let i=0;i<data.length;i++)data[i]=min(255,max(0,128+field[i]*190))
 const tex=new T.Data3DTexture(data,n,n,n)
 tex.format=T.RedFormat;tex.type=T.UnsignedByteType
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
 tex.unpackAlignment=1;tex.needsUpdate=true
 return tex
}
const vertex=`
attribute vec4 centerSize,parameters;
varying vec2 v;
varying vec4 attr;
void main(){
 v=position.xy;attr=parameters;
 vec4 view=viewMatrix*vec4(centerSize.xyz,1.);
 if(attr.z<0.)view=viewMatrix*vec4(centerSize.xyz+vec3(v*centerSize.w,0.),1.);
 else view.xy+=v*centerSize.w;
 gl_Position=projectionMatrix*view;
}`
const fragment=`
uniform highp sampler3D density;
uniform vec3 sun;
uniform float sensor;
varying vec2 v;
varying vec4 attr;
void main(){
 float r2=dot(v,v);
 if(r2>=1.)discard;
 float seed=attr.x,age=attr.y,emission=attr.z,opacity=attr.w;
 if(emission<0.){
  float n=texture(density,vec3(v*.46,seed)).r;
  float a=(1.-smoothstep(.06,1.,r2+(.5-n)*.34))*opacity;
  gl_FragColor=vec4(vec3(.015,.017,.021)*a,a);
  return;
 }
 bool thermal=sensor>.5&&sensor<2.5;
 float light=smoothstep(-.15,.42,sun.z);
 vec3 shift=vec3(seed,seed*.791,seed*.435-age*.10);
 float h=sqrt(1.-r2);
 vec3 stepDir=vec3(0.,0.,-.2*h)*mat3(viewMatrix);
 vec3 q=vec3(v,h*.9)*mat3(viewMatrix);
 vec3 col=vec3(0.);
 float trans=1.;
 // Integrate front to back. Dense centres normally exit after 3–5 samples.
 // Two offset lookups give a shaded shell around the hot interior.
 for(int i=0;i<10;i++){
  float rad2=dot(q,q);
  vec3 p=q*.334+shift;
  float n=texture(density,p).r;
  float d=.53-rad2+(n-.49)*1.58;
  if(d>-.10){
   float grain=texture(density,p*2.83+vec3(.11,.28,age*.17)).r;
   d+=(grain-.50)*.43;
   float a=clamp(d*2.14*opacity*h,.0,.965);
   float rim=texture(density,p+sun*.083).r;
   float exposure=clamp(.24+dot(q,sun)*.58+1.54*(n-rim),0.,1.);
   vec3 tint=mix(vec3(.012,.01,.009),vec3(.18,.16,.133),exposure*exposure);
   tint*=.22+.83*light;
   tint+=vec3(.027,.031,.038)*max(0.,q.z+.13)*(.4+.6*light);
   float heat=max(.0,emission-.46*rad2+(.53-n)*1.25+(grain-.48)*.81-.20)*smoothstep(.0,.24,emission);
   float hot=heat*heat;
   // Ember red through orange into the nearly white blast core.
   vec3 flame=vec3(3.2*hot,1.67*hot*heat,.62*hot*hot*hot);
   if(thermal)tint=vec3(.026+.06*exposure+.045*max(.0,q.z)+.37*max(0.,emission)+1.95*hot);
   else tint+=flame;
   col+=tint*(trans*a);
   trans*=1.-a;
   if(trans<.018)break;
  }
  q+=stepDir;
 }
 if(trans>.996)discard;
 gl_FragColor=vec4(col,1.-trans);
}`
G.plume=function({scene,solar,sensorBand,camera}){
 const maxClouds=296,geo=new T.InstancedBufferGeometry()
 const quad=new T.PlaneGeometry(2,2)
 geo.index=quad.index;geo.setAttribute('position',quad.attributes.position)
 const make=()=>new T.InstancedBufferAttribute(new Float32Array(maxClouds*4),4).setUsage(T.DynamicDrawUsage)
 const center=make(),params=make()
 geo.setAttribute('centerSize',center);geo.setAttribute('parameters',params)
 const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,
  uniforms:{density:{value:clouds()},sun:solar,sensor:sensorBand},
  depthTest:true,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor})
 const mesh=new T.Mesh(geo,material)
 mesh.name='Nightfall | smoke columns';mesh.frustumCulled=false;mesh.renderOrder=22
 // The title primes the program with an empty batch before the first shot.
 geo.instanceCount=0;scene.add(mesh)
 const live=[],ordered=[]
 let clock=0
 function burst(p,size,round,damageRadius){
  const heavy=round==='wave'||round==='ember'?size>=8:size>=10,scale=size/14.5,phase=r()*6.283
  // Keep the vertical column, but fit rolling smoke and drift inside the impact footprint.
  const lateral=damageRadius?Math.min(scale,damageRadius/34):scale
  const drift=damageRadius?Math.min(1,damageRadius/24):1
  function lobe(phi,offset,up,width,power,delay,duration,drag,lift,opacity=1){
   if(live.length>=maxClouds)live.shift()
   live.push({a:clock+delay,life:duration,x:p.x,y:p.y,z:p.z+.38,
    drift,dx:cos(phi)*offset*lateral,dy:sin(phi)*offset*lateral,dz:up*scale,
    width:width*lateral,drag,lift:lift*scale,opacity,power,seed:r()*28,cooling:round==='ember'?(heavy?.69:1.45):heavy?1.59:2.43})
  }
  // Concussion vents across the street. The mass hugs the ground so
  // a knocked-down crowd stays visible behind the passing front.
  if(round==='wave'){
   lobe(phase,0,0,17,-1,0,1.3,9,0,.7)
   lobe(phase,0,1.1,6.2,1.76,0,.39,11,1.21,.9)
   const n=heavy?9:5
   for(let i=0;i<n;i++){
    const a=phase+6.283*(i+r()*.45)/n
    lobe(a,9+r()*12,1.1+r()*1.7,4.7+r()*2.2,i%3?.18:.55,.028*r(),.65+.55*r(),6.2,.7,.62)
   }
   return
  }
  // The leading mist burns outward in a low, broken crown. Slower fuel
  // pockets roll upward through it and cool into a column of dark smoke.
  if(round==='ember'){
   lobe(phase,0,0,20,-1,0,heavy?4:2,8,0)
   lobe(phase,0,3.8,9.3,1.92,0,heavy?2.45:1.04,8,3.6)
   const n=heavy?11:6
   for(let i=0;i<n;i++){
    const a=phase+6.283*(i+.33*r())/n,j=.08*r()
    lobe(a,10.5+r()*9,2.7+4*r(),5.3+2.7*r(),1.17+.29*r(),j,heavy?.91+.77*r():.54+.35*r(),6.1,1.7)
    if(i%2||heavy)lobe(a-.2,4.8+r()*4,7+r()*11,5.6+3*r(),.56+.79*r(),j+.13,heavy?2.46+1.8*r():1.15+.62*r(),2.85,3.65,.88)
   }
   for(let i=0;i<(heavy?6:3);i++){
    lobe(phase+i*2.39,1+r()*5,10+2*i,6.1+2.6*r(),1.24+.42*r(),.18+i*(heavy?.107:.055),heavy?2.45+r()*1.52:1.42,3.35,4.15)
   }
   return
  }
  // Composite onto visible ground before the tilted columns.
  lobe(phase,0,0,21,-1,0,heavy?4.8:2.5,9,0)
  // Core and rising spires. Keep a dark side to the column even at peak.
  lobe(phase,1.1,6.4,8.5,1.92,0,heavy?4:2.1,8,2.1)
  const towers=heavy?5:3
  for(let i=0;i<towers;i++){
   const a=phase+6.283*(i+r()*.32)/towers
   lobe(a,1.4+4.3*r(),8.5+r()*8.6,5.9+r()*3.8,i%2===0?.37+r()*.33:.98+r()*.85,.058*r(),heavy?3+r()*2.2:1.55+r()*.81,3.8+2*r(),1.1+r()*2.1)
   lobe(a+.15,4+r()*2.1,8.5+6*r(),4.3+r()*2.1,1.38+r()*.71,.079*r(),heavy?2.45:1.38,6.2,1.6)
  }
  // Brief asymmetric jet punches through the soot, visible even at
  // near-vertical viewing angles, then rolls into a cooler cap.
  for(let i=0;i<3;i++){
   lobe(phase+.17*i,1.4+i*.44,13+4.8*i,6.6-1.25*i,1.83+.28*r(),i*.036,heavy?1.13:.64,6.4,1.7)
  }
  // Low rolling lobes peel off at different speeds with bright pockets
  // between the columns. No two bursts share the same silhouette.
  const sides=heavy?10:6
  for(let i=0;i<sides;i++){
   const a=phase+(i+r()*.49)*6.283/sides,d=6.9+r()*6.5,birth=.022+r()*.08
   const power=r()>.3?1.19+.57*r():.31
   lobe(a,d,2.2+r()*4,4.4+r()*2.7,power,birth,heavy?1.67+1.6*r():.96+.96*r(),5.8,1.1)
   if(heavy||r()>.5)lobe(a-.13,d*1.25,1.4+r()*4,3.1+r()*2.4,.15+r()*.82,birth+.049,heavy?1.43+r():1.23,4,.93,.87)
  }
  // Thin ejection fans rise through the billows.
  for(let j=0;j<(heavy?7:3);j++){
   const a=phase+j*2.4+.3*r(),d=7+r()*11,h=5+r()*14
   for(let k=1;k<=4;k++){
    const f=.28+.176*k
    lobe(a,d*f,h*f,3.32-f*1.79,.41+r()*.42,k*.012,.57+r()*.67,6.8,1,.92)
   }
  }
 }
 function update(dt){
  clock+=dt;ordered.length=0
  for(let i=live.length-1;i>=0;i--){
   const q=live[i],a=clock-q.a
   if(a>=q.life){live.splice(i,1);continue}
   if(a<0)continue
   const f=a/q.life,grow=1-exp(-q.drag*a)
   q.cx=q.x+q.dx*grow+1.86*a*q.drift
   q.cy=q.y+q.dy*grow+.68*a*q.drift
   q.cz=q.z+q.dz*grow+a*q.lift
   q.depth=(camera.position.x-q.cx)**2+(camera.position.y-q.cy)**2+(camera.position.z-q.cz)**2
   q.r=q.width*(.13+.84*(1-exp(-12*a))+.99*f)
   q.heat=q.power*exp(-a*q.cooling)
   q.alpha=q.opacity*min(1,a*30)*(1-T.MathUtils.smoothstep(f,.29,1))
   if(q.power<0){
    q.depth=1e15
    q.cx-=solar.value.x*q.r*.51*grow;q.cy-=solar.value.y*q.r*.51*grow
    q.alpha*=.28+.28*solar.value.z
   }
   ordered.push(q)
  }
  ordered.sort((a,b)=>b.depth-a.depth)
  geo.instanceCount=ordered.length;mesh.visible=!!ordered.length
  if(!mesh.visible)return
  for(let i=0;i<ordered.length;i++){
   const q=ordered[i]
   center.setXYZW(i,q.cx,q.cy,q.cz,q.r)
   params.setXYZW(i,q.seed,clock-q.a,q.heat,q.alpha)
  }
  params.needsUpdate=center.needsUpdate=true
 }
 function clear(){geo.instanceCount=0;live.length=ordered.length=0;mesh.visible=false}
 return {burst,update,clear}
}
})(window.Nightfall ||= {})
