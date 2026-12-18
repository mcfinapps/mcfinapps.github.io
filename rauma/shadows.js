// The light covers more ground than the visible shadow footprint. This leaves
// room for the focus to move continuously between cached depth-map updates.
function movingShadows(sun,renderer){
 let half=sun.shadow.camera.right,span=half*2,texel=span/sun.shadow.mapSize.x
 const envelope={value:1}
 const extent={value:half},priorExtent={value:half}
 const focus=new T.Vector3(),anchor=new T.Vector3(),forward=new T.Vector3()
 const right=new T.Vector3(),up=new T.Vector3(),delta=new T.Vector3()
 let capturedBias=sun.shadow.normalBias
 const priorBias={value:capturedBias}
 const priorMatrix={value:new T.Matrix4()}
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
  if(forward.distanceToSquared(direction)>1e-10)pending=true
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
   priorBias.value=capturedBias
   priorMatrix.value.copy(sun.shadow.matrix)
   previous.value=old.texture
   // Only the origin changes between captures, so the same biased light
   // coordinate is valid in the old map after this translation.
   shift.value.set(delta.dot(right)/(2*priorExtent.value),delta.dot(up)/(2*priorExtent.value),-delta.dot(forward)/(camera.far-camera.near))
   start=now;weight.value=0
  }else{
   start=-Infinity;weight.value=1
  }
  capturedBias=sun.shadow.normalBias
  pending=false;reset=false
  map.needsUpdate=true
 }
 // Two alternating far captures share a single texture unit. Keep the
 // full near map and fade between world-aligned projections independently.
 const farAtlas={value:null},farA={value:new T.Matrix4()},farB={value:new T.Matrix4()}
 const farState={value:new T.Vector4()},farCenter=new T.Vector3(),farDir=new T.Vector3()
 let deferred=false
 let atlas,depth,eye,stamp=-Infinity,slot=0,reach=0
 function distant(scene,now){
  if(!renderer.shadowMap.enabled||!sun.intensity){reach=0;farState.value.w=0;return}
  const size=1024,goal=Math.max(390,half*2.6)
  const delayed=deferred
  deferred=false
  const age=now-stamp
  if(farState.value.y<1)farState.value.y=T.MathUtils.smoothstep(age,0,640)
  if(reach&&age<680)return
  if(reach&&focus.distanceTo(farCenter)<reach*.105&&Math.abs(goal-reach)<reach*.15&&
     forward.distanceTo(farDir)<.006&&age<3500)return
  // Spread depth passes over adjacent frames while the current atlas
  // still covers the target. Never postpone first use or a long jump.
  if(!delayed&&reach&&renderer.shadowMap.needsUpdate&&focus.distanceTo(farCenter)<reach*.2){
   deferred=true
   return
  }
  if(!atlas){
   atlas=new T.WebGLRenderTarget(size*2,size,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
   atlas.scissorTest=true;farAtlas.value=atlas.texture
   depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide,blending:T.NoBlending})
   eye=new T.OrthographicCamera(-1,1,1,-1,.1,3600)
   eye.layers.set(29);eye.up.set(0,0,1)
  }
  slot=1-slot
  const side=Math.round(goal),unit=2*side/size
  farCenter.copy(focus);farDir.copy(forward)
  for(const axis of [right,up]){
   const d=axis.dot(farCenter)
   farCenter.addScaledVector(axis,Math.round(d/unit)*unit-d)
  }
  Object.assign(eye,{left:-side,right:side,top:side,bottom:-side})
  eye.position.copy(farCenter).addScaledVector(forward,1800)
  eye.lookAt(farCenter);eye.updateProjectionMatrix();eye.updateMatrixWorld()
  farB.value.copy(farA.value)
  farA.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
  // Keep the near pass's dirty flag intact. No recursive shadows.
  const target=renderer.getRenderTarget(),bg=scene.background,override=scene.overrideMaterial
  const map=renderer.shadowMap,enabled=map.enabled
  scene.traverse(m=>{if(m.isMesh&&m.castShadow&&!m.userData.detail)m.layers.enable(29)})
  atlas.scissor.set(slot*size,0,size,size);atlas.viewport.copy(atlas.scissor)
  try{
   scene.overrideMaterial=depth;scene.background=new T.Color(0xffffff);map.enabled=false
   renderer.setRenderTarget(atlas);renderer.render(scene,eye)
  }finally{
   renderer.setRenderTarget(target);map.enabled=enabled;scene.background=bg;scene.overrideMaterial=override
  }
  farState.value.set(slot,reach?0:1,reach||side,side)
  stamp=now;reach=side
 }
 function patch(shader){
  Object.assign(shader.uniforms,{farAtlas,farA,farB,farState,priorBias,priorMatrix,shadowEnvelope:envelope,extent,priorExtent,shadowFocus:{value:focus},oldSun:previous,sunMix:weight,oldOffset:shift})
  // The old and new maps must use the same receiver offset convention.
  if(shader.vertexShader)shader.vertexShader=`uniform mat4 priorMatrix;
   uniform float priorBias;
   varying vec4 priorCoord;
  `+shader.vertexShader.replace('#include <shadowmap_vertex>',`#include <shadowmap_vertex>
   #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    priorCoord=priorMatrix*(worldPosition+vec4(shadowWorldNormal*priorBias,0.));
   #else
    priorCoord=vec4(0.);
   #endif
  `)
  const lights=T.ShaderChunk.lights_fragment_begin.replace(
   /directLight\.color \*= .*getShadow\( directionalShadowMap.*;/,
   `if(directLight.visible && receiveShadow){
     vec3 toFocus=geometryPosition-(viewMatrix*vec4(shadowFocus,1.)).xyz;
     float distFocus=length(toFocus);
     float strength=1.-smoothstep(.48,.82,distFocus/extent);
     float oldStrength=sunMix<1.?1.-smoothstep(.48,.82,distFocus/priorExtent):0.;
     float closeWeight=mix(oldStrength,strength,sunMix);
     float shadeAmount=0.;
     if(strength+oldStrength>0.){
      vec4 uvz=vDirectionalShadowCoord[ i ];
      float visibility=getShadow(directionalShadowMap[ i ],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,uvz);
      visibility=mix(1.,visibility,strength);
      if(sunMix<1.){
       // Reproject with the captured sun orientation as demo time advances.
       uvz=priorCoord;
       float prior=getShadow(oldSun,directionalLightShadow.shadowMapSize,directionalLightShadow.shadowBias,directionalLightShadow.shadowRadius,uvz);
       visibility=mix(mix(1.,prior,oldStrength),visibility,sunMix);
      }
      shadeAmount=1.-visibility;
     }
     if(closeWeight<.999 && distFocus<.84*max(farState.z,farState.w) && farState.w>0.){
      vec3 wp=cameraPosition+geometryPosition*mat3(viewMatrix);
      float wide=farShade(farA,wp,farState.x,distFocus,farState.w);
      if(farState.y<1.)wide=mix(farShade(farB,wp,1.-farState.x,distFocus,farState.z),wide,farState.y);
      shadeAmount+=(1.-closeWeight)*wide;
     }
     directLight.color*=1.-shadowEnvelope*shadeAmount;

    }`)
  shader.fragmentShader=`uniform sampler2D farAtlas;
  uniform mat4 farA,farB;
  uniform vec4 farState;
  #include <packing>
  float farShade(mat4 projection,vec3 p,float page,float distanceM,float widthM){
   vec3 q=(projection*vec4(p,1.)).xyz*.5+.5;
   float fade=(1.-smoothstep(.54,.82,distanceM/widthM))*
    (1.-smoothstep(.43,.495,max(abs(q.x-.5),abs(q.y-.5))));
   vec2 uv=vec2(.5*(page+q.x),q.y);
   vec2 cell=vec2(2048.,1024.);
   vec2 a=uv*cell-.5,f=fract(a),base=(floor(a)+.5)/cell;
   float bias=.00008+widthM/1024./3600.;
   float z=q.z-bias;
   vec2 dx=vec2(1./2048.,0.),dy=vec2(0.,1./1024.);
   return .84*fade*mix(
    mix(step(unpackRGBAToDepth(texture2D(farAtlas,base)),z),step(unpackRGBAToDepth(texture2D(farAtlas,base+dx)),z),f.x),
    mix(step(unpackRGBAToDepth(texture2D(farAtlas,base+dy)),z),step(unpackRGBAToDepth(texture2D(farAtlas,base+dx+dy)),z),f.x),f.y);
  }
  `+'varying vec4 priorCoord; uniform vec3 shadowFocus,oldOffset; uniform float shadowEnvelope,sunMix,extent,priorExtent; uniform sampler2D oldSun;\n'+shader.fragmentShader.replace('#include <packing>','').replace('#include <lights_fragment_begin>',lights)
 }
 return {aim,update,cruise,patch,distant}
}
