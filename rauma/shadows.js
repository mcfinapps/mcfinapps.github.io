// The light covers more ground than the visible shadow footprint. This leaves
// room for the focus to move continuously between cached depth-map updates.
function movingShadows(sun,renderer){
 let half=sun.shadow.camera.right,span=half*2,texel=span/sun.shadow.mapSize.x
 const envelope={value:1}
 const extent={value:half},priorExtent={value:half}
 const focus=new T.Vector3(),anchor=new T.Vector3(),forward=new T.Vector3()
 const right=new T.Vector3(),up=new T.Vector3(),delta=new T.Vector3()
 const previous={value:null},weight={value:1},shift={value:new T.Vector3()}
 const camera=sun.shadow.camera
 camera.up.set(0,0,1)
 let spare=null,start=-Infinity,reset=true,pending=false
 function snap(){
  // Move only by whole texels in the light's image plane. Sub-texel
  // movement used to re-sample every roof and window along the route.
  const p=sun.target.position.copy(focus)
  for(const axis of [right,up]){
   const d=p.dot(axis)
   p.addScaledVector(axis,Math.round(d/texel)*texel-d)
  }
  sun.position.copy(p).addScaledVector(forward,615)
  anchor.copy(p)
 }
 function aim(direction){
  if(forward.distanceToSquared(direction)>1e-10)reset=true
  forward.copy(direction)
  right.crossVectors(camera.up,forward).normalize()
  up.crossVectors(forward,right)
  sun.position.copy(sun.target.position).addScaledVector(forward,615)
 }
 // Cross fades continue even while the depth map is parked in cruise.
 function cruise(now,amount){
  envelope.value=amount
  weight.value=T.MathUtils.smoothstep(now-start,0,570)
  pending=pending||renderer.shadowMap.needsUpdate
  renderer.shadowMap.needsUpdate=false
 }
 function update(target,height,now,range=0,amount=1){
  envelope.value=amount
  focus.set(target.x,target.y,height)
  const map=renderer.shadowMap
  if(!map.enabled||!sun.intensity){
   reset=true
   map.needsUpdate=false
   return
  }
  const moved=focus.distanceTo(anchor)
  weight.value=T.MathUtils.smoothstep(now-start,0,570)
  pending=pending||map.needsUpdate
  map.needsUpdate=false
  // Coalesce several nearby arrivals while an earlier fade is underway.
  // Quantize coverage to avoid re-rendering the depth map on every zoom tick.
  const desired=T.MathUtils.clamp(range*.98,112,480)
  const resize=desired>half*1.17||desired<half*.82
  if(!reset&&weight.value<1&&moved<half*.4)return
  if(!reset&&moved<half*.15&&!pending&&!resize)return
  priorExtent.value=half
  if(resize){
   half=extent.value=Math.round(desired)
   span=2*half
   texel=span/sun.shadow.mapSize.x
   Object.assign(camera,{left:-half,right:half,top:half,bottom:-half})
   camera.updateProjectionMatrix()
   sun.shadow.normalBias=.065*half/112
  }
  const old=sun.shadow.map
  delta.copy(anchor)
  snap()
  delta.subVectors(sun.target.position,delta)
  if(!reset&&old){
   if(!spare)spare=old.clone()
   sun.shadow.map=spare
   spare=old
   previous.value=old.texture
   // Only the origin changes between captures, so the same biased light
   // coordinate is valid in the old map after this translation.
   shift.value.set(delta.dot(right)/(2*priorExtent.value),delta.dot(up)/(2*priorExtent.value),-delta.dot(forward)/(camera.far-camera.near))
   start=now;weight.value=0
  }else{
   start=-Infinity;weight.value=1
  }
  pending=false;reset=false
  map.needsUpdate=true
 }
 function patch(shader){
  Object.assign(shader.uniforms,{shadowEnvelope:envelope,extent,priorExtent,shadowFocus:{value:focus},oldSun:previous,sunMix:weight,oldOffset:shift})
  const lights=T.ShaderChunk.lights_fragment_begin.replace(
   /directLight\.color \*= .*getShadow\( directionalShadowMap.*;/,
   `if(directLight.visible && receiveShadow){
     vec3 toFocus=geometryPosition-(viewMatrix*vec4(shadowFocus,1.)).xyz;
     float distFocus=length(toFocus);
     float strength=1.-smoothstep(.48,.82,distFocus/extent);
     float oldStrength=sunMix<1.?1.-smoothstep(.48,.82,distFocus/priorExtent):0.;
     if(strength+oldStrength>0.){
      vec4 uvz=vDirectionalShadowCoord[ i ];
      float visibility=getShadow(directionalShadowMap[ i ],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,uvz);
      visibility=mix(1.,visibility,strength);
      if(sunMix<1.){
       uvz.xy=(uvz.xy-.5*uvz.w)*(extent/priorExtent)+.5*uvz.w;
       uvz.xyz+=oldOffset;
       float prior=getShadow(oldSun,directionalLightShadow.shadowMapSize,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,uvz);
       visibility=mix(mix(1.,prior,oldStrength),visibility,sunMix);
      }
      directLight.color*=mix(1.,visibility,shadowEnvelope);
     }
    }`)
  shader.fragmentShader='uniform vec3 shadowFocus,oldOffset; uniform float shadowEnvelope,sunMix,extent,priorExtent; uniform sampler2D oldSun;\n'+shader.fragmentShader.replace('#include <lights_fragment_begin>',lights)
 }
 return {aim,update,cruise,patch}
}
