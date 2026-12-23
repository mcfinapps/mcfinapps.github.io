// Nightfall · support silhouettes. Shared streamed instance buffers for
// people, rigging, vehicle parts and canopies. No scene traversal per body.
;(function(G){
'use strict'
const T=THREE,V=T.Vector3,Q=T.Quaternion,M=T.Matrix4
const {cos,sin,PI,min,max,abs}=Math
const black=0x18202a,rubber=0x191c20,glass=0x263e50,blue=0x2d83da,white=0xe6e5d7
const olive=0x435046,sage=0x64716a,metal=0xa8afb4,signal=0xffd985
const palette=new Map()
function paint(col){
 let c=palette.get(col)
 if(!c){c=new T.Color(col);palette.set(col,c)}
 return c
}
// The stationary parts of each vehicle are one coloured mesh. Build them
// once, then instance the complete bodies alongside the moving parts.
// Local +X is forward, +Y port, +Z up. A negative paint index takes livery
// from the instance (or from the parked unit at a field post).
const livery=-1,trim=0x29302e,screen=0x1e3038,skylight=0x364e59
function panels(){
 const xyz=[],rgb=[],detail=[]
 function tri(a,b,c,col,heat){
  const tone=paint(col<0?0xffffff:col)
  xyz.push(...a,...b,...c)
  for(let i=0;i<3;i++){
   rgb.push(tone.r,tone.g,tone.b)
   detail.push(heat||.22,col<0?1:0)
  }
 }
 function face(points,col,heat){
  for(let i=2;i<points.length;i++)tri(points[0],points[i-1],points[i],col,heat)
 }
 function join(a,b,col,heat){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   face([a[i],a[j],b[j],b[i]],col,heat)
  }
 }
 function solid(a,b,col,heat){
  join(a,b,col,heat);face(b,col,heat);face(a.slice().reverse(),col,heat)
 }
 function plate(list,axis,w,col,heat){
  const rim=d=>list.map(p=>{const v=p.slice();v.splice(axis,0,d);return v})
  solid(rim(-w/2),rim(w/2),col,heat)
 }
 function block(x,y,z,l,w,h,col,heat){
  const a=x-l/2,b=x+l/2,c=y-w/2,d=y+w/2
  const rim=k=>[[a,c,k],[b,c,k],[b,d,k],[a,d,k]]
  solid(rim(z-h/2),rim(z+h/2),col,heat)
 }
 // Each cross section sets half beam, keel, roof and two bevels.
 function shell(rows,col,heat,dy=0){
  let prev
  for(const [x,w,low,high,b,t=b] of rows){
   const ring=[[-w+b,low],[w-b,low],[w,low+b],[w,high-t],[w-t,high],[-w+t,high],[-w,high-t],[-w,low+b]].map(([y,z])=>[x,y+dy,z])
   if(prev)join(prev,ring,col,heat)
   else face(ring.slice().reverse(),col,heat)
   prev=ring
  }
  face(prev,col,heat)
 }
 function tube(a,b,r,col,heat,sides=7,end=r){
  const dir=new V(...b).sub(new V(...a)).normalize()
  const u=new V().crossVectors(dir,abs(dir.z)<.88?new V(0,0,1):new V(1,0,0)).normalize()
  const v=new V().crossVectors(dir,u)
  const rim=(center,size)=>Array.from({length:sides},(_,i)=>{
   const theta=i*2*PI/sides
   return new V(...center).addScaledVector(u,size*cos(theta)).addScaledVector(v,size*sin(theta)).toArray()
  })
  solid(rim(a,r),rim(b,end),col,heat)
 }
 function geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('panel',new T.Float32BufferAttribute(detail,2))
  g.computeVertexNormals();g.computeBoundingSphere()
  return g
 }
 return {face,plate,block,shell,tube,geometry}
}
function hawkBody(){
 const {face,plate,block,shell,tube,geometry}=panels()
 const skin=0x4a5348,edge=0x69705d,matte=0x353d36,hub=0x777e76
 // Low cabin with a swept-up belly. The tail boom and fin meet at an
 // elbow above the tail wheel, distinct from the passenger compartment.
 shell([[-9.38,.22,.37,.96,.13],[-8.75,.34,.18,1.05,.17],[-6.3,.52,-.03,1.08,.24],
  [-4.18,.79,-.56,1.16,.33],[-2.65,1.26,-1.02,1.19,.28],[-1.85,1.38,-1.12,1.19,.26],
  [2.26,1.38,-1.12,1.19,.26],[3.3,1.32,-1.09,1.14,.28],[3.97,1.17,-1.01,1.06,.27],
  [4.85,.89,-.82,.12,.27],[5.53,.61,-.58,-.06,.18],[5.76,.29,-.47,-.15,.11]],skin,.22)
 plate([[-8.41,.7],[-9.83,3.54],[-10.43,3.57],[-10.3,3.04],[-9.29,.52]],1,.34,skin,.17)
 plate([[-9.26,-2.16],[-8.62,-2.16],[-8.05,-.3],[-8.05,.3],[-8.62,2.16],[-9.26,2.16]],2,.109,matte,.17)
 block(-8.66,0,.115,.9,.5,.4,skin)
 // Gearbox fairing and two distinct turboshaft nacelles. Recessed
 // intakes and flared exhausts stay legible from either rear quarter.
 shell([[-4.36,.42,.98,1.19,.08],[-2.06,1.22,.84,1.83,.23],
  [0,1.15,.87,1.96,.29],[1.84,.77,1.07,1.34,.12]],skin,.38)
 for(const d of [-1,1]){
  const y=d*1.12
  const panel=(list,col,heat=.11)=>face(list.map(([x,v,z])=>[x,d*v,z]),col,heat)
  shell([[-3.06,.39,1.13,1.77,.17],[-2.34,.56,1,1.98,.24],
   [-.67,.51,1.09,2.07,.26],[.46,.43,1.14,1.94,.2]],edge,.53,y)
  tube([.4,y,1.55],[.66,y,1.55],.407,matte,.43,10,.39)
  tube([.65,y,1.55],[.7,y,1.55],.32,black,.18,10)
  tube([-2.77,y,1.56],[-3.53,y*1.16,1.7],.431,matte,.78,9,.48)
  tube([-3.53,y*1.16,1.7],[-3.59,y*1.16,1.71],.38,black,.95,9)
  panel([[3.94,.054,1.14],[3.96,.89,1.128],[4.57,.96,.535],[4.95,.74,.142],[5,.058,.116]],0x1d3039)
  panel([[3.96,.91,1.114],[4.18,1.171,.785],[4.86,.94,.085],[4.97,.77,.128]],screen)
  panel([[3.2,1.361,.02],[3.22,1.359,.87],[3.85,1.23,.824],[4.51,1.052,.064]],screen)
  panel([[4.48,1.056,-.06],[4.28,1.13,-.39],[4.02,1.17,-.71],[4.78,.93,-.53],[5.24,.759,-.12]],glass)
  panel([[3.08,1.356,.03],[3.09,1.36,.88],[2.25,1.404,.915],[2.28,1.406,-.05]],skylight)
  panel([[2.31,.09,1.211],[2.36,.89,1.207],[3.47,.84,1.143],[3.66,.08,1.136]],screen)
  tube([4.99,d*.77,.121],[3.94,d*.94,1.146],.055,matte,.23,4)
  tube([4.97,d*.781,.102],[5.01,.021*d,.083],.052,matte,.23,4)
  tube([3.956,d*.94,1.131],[3.937,.021*d,1.135],.043,matte,.23,4)
  tube([4.68,d*.987,.015],[2.24,d*1.415,-.071],.042,matte,.23,4)
  // A darker loading door and the two characteristic smaller side panes.
  block(-.8,1.383*d,-.04,2.13,.047,1.82,matte)
  block(-.82,1.42*d,-.05,2,.044,1.7,skin)
  for(const x of [-1.33,-.377,.66,1.66]){
   block(x,1.45*d,.416,.744,.043,.853,trim)
   block(x,1.478*d,.41,.62,.037,.747,x<0?screen:glass,.083)
  }
  block(-.52,1.403*d,.948,3.33,.092,.084,edge)
  block(.21,1.433*d,-.56,3.74,.073,.06,edge)
  // Main wheels are well forward, with the legs swept back.
  tube([1.37,d*1.31,-.23],[1.04,d*1.95,-1.71],.076,hub,.22,5)
  tube([2.31,d*1.29,-.63],[1.04,d*1.95,-1.71],.092,matte,.19,5)
  tube([1.04,d*1.82,-1.71],[1.04,d*2.15,-1.71],.42,rubber,.23,10)
  tube([1.04,d*2.15,-1.71],[1.04,d*2.19,-1.71],.206,hub,.28,7)
  shell([[.33,.14,-.99,-.75,.05],[1.46,.35,-.84,-.38,.115],[2.48,.13,-.77,-.56,.055]],skin,.22,d*1.42)
  tube([-9.7,.18*d,2.32],[-9.41,.18*d,2.45],.06,edge,.24,4)
 }
 tube([5.04,0,.113],[3.925,0,1.153],.064,matte,.23,5)
 tube([4.64,-.91,-.06],[4.64,.91,-.06],.067,matte,.18,5)
 tube([-7.01,0,.23],[-7.79,0,-1.09],.115,skin,.18,6)
 tube([-7.79,-.16,-1.09],[-7.79,.16,-1.09],.33,rubber,.23,9)
 block(-6.62,0,1.137,.71,.12,.18,trim)
 block(-1.64,0,1.902,1.05,1.25,.126,matte)
 for(const x of [-1.98,-1.79,-1.6,-1.41,-1.22])block(x,0,1.972,.071,1.22,.079,edge)
 block(1.34,0,1.591,.54,.962,.103,matte)
 tube([0,0,1.75],[0,0,2.38],.211,hub,.42,8)
 tube([0,0,2.34],[0,0,2.55],.47,matte,.4,8,.35)
 tube([-10.03,.07,3.16],[-10.03,-.52,3.31],.21,matte,.29,7,.14)
 return geometry()
}
// The vans used in the field hospitals and in motion share the same body.
// Put detail where it reads in plan view. Wheel hubs and painted panels
// are single faces, leaving room for shaped cabs, arches and windscreens.
function coachBody(kind){
 const {face,block,shell,tube,geometry}=panels()
 const matte=0x343e36
 const bus=kind==='bus',truck=kind==='truck',lead=kind==='lead',pickup=kind==='pickup'
 const van=!bus&&!truck&&!lead&&!pickup,medic=kind==='medic'
 const band=medic?0xe64b27:kind==='supply'?0x375369:blue
 const both=[-1,1]
 function side(y,list,color,heat=.18){
  for(const d of both)face(list.map(([x,z])=>[x,d*y,z]),color,heat)
 }
 function strip(y,a,b,low,top,color,heat){side(y,[[a,low],[b,low],[b,top],[a,top]],color,heat)}
 function panel(x,a,b,low,top,color,heat=.22){
  face([[x,a,low],[x,b,low],[x,b,top],[x,a,top]],color,heat)
 }
 function roof(x,z,l,w,c,heat=.22){
  const a=x-l/2,b=x+l/2,y=w/2
  face([[a,-y,z],[b,-y,z],[b,y,z],[a,y,z]],c,heat)
 }
 function wind(x1,z1,w1,x2,z2,w2){
  face([[x1,-w1,z1],[x1,w1,z1],[x2,w2,z2],[x2,-w2,z2]],screen,.122)
 }
 function wheel(x,r,outer){
  for(const d of both){
   const y=d*outer
   tube([x,y-d*.39,r],[x,y,r],r,rubber,.28,9)
   face(Array.from({length:8},(_,j)=>[x+.53*r*cos(j*PI/4),y+d*.023,r+.53*r*sin(j*PI/4)]),van||bus?0x868988:0x45473c,.24)
  }
  if(lead||truck){
   const c=r*1.13,y=outer+.041
   for(const dir of both)side(y,[[x+dir*c,r],[x+dir*.56*c,r+c],[x+dir*.67*c,r+c+.134],[x+dir*c*1.091,r]],trim)
   strip(y,x-.675*c,x+.675*c,r+c,r+c+.134,trim)
  }
 }
 if(van){
  // Raised back, continuous shoulder and short raked bonnet.
  shell([[-3.21,1.015,.48,2.64,.11,.21],[-2.99,1.162,.395,2.86,.137,.234],
   [.94,1.162,.41,2.86,.127,.234],[1.56,1.144,.41,2.64,.143,.238],
   [2.41,1.122,.41,1.59,.138,.151],[3.02,1.07,.44,1.37,.13,.14],[3.212,.913,.51,1.19,.137]],livery,.214)
  strip(1.179,-2.996,1.66,1.089,1.526,band,.23)
  strip(1.182,-2.98,1.61,.948,1.026,0xd5d9bb)
  strip(1.188,-2.97,1.51,.59,.79,trim)
  for(const x of [.385,.889])strip(1.204,x,x+.233,1.355,1.438,trim)
  strip(1.18,-.171,.652,1.56,2.453,screen,.097)
  side(1.17,[[.775,1.56],[2.25,1.56],[1.529,2.456],[.775,2.456]],screen,.09)
  for(const x of [.7,1.145])strip(1.185,x,x+.054,1.58,2.47,trim)
  strip(1.18,-2.74,-1.69,1.822,2.116,band);strip(1.188,-2.364,-2.074,1.61,2.35,band)
  wind(2.48,1.583,1.033,1.591,2.69,.959)
  for(const d of both){
   tube([2.31,d*1.036,1.681],[2.09,d*1.345,1.862],.059,black,.21,4)
   block(2.03,d*1.335,1.948,.18,.17,.393,trim,.17)
   panel(-3.23,d*.077,d*.863,1.57,2.449,screen,.11)
  }
  block(-3.215,0,.515,.146,2.22,.19,trim,.24)
  panel(-3.244,-.022,.022,.625,2.61,trim)
  panel(-3.24,-1.022,1.022,.98,1.48,band)
  panel(3.229,-.726,.726,.687,1.086,trim,.63)
  for(const k of [.803,.958])panel(3.239,-.684,.684,k,k+.046,0x939998)
  block(3.135,0,.586,.225,2.05,.167,trim,.27)
  block(.87,0,2.885,.544,1.91,.158,trim,.24)
  if(kind==='supply')block(-1.04,0,2.91,1.37,1.29,.21,metal,.49)
  else{
   if(medic)roof(-1.027,2.875,3.826,1.816,0xc0caca)
   roof(-1.074,2.897,1.83,1.806,blue)
   roof(-1.074,2.938,1.383,.41,white);roof(-1.074,2.941,.41,1.383,white)
  }
  for(const x of [-2.149,2.06])wheel(x,.474,1.225)
 }else if(bus){
  shell([[-3.369,1.077,.47,2.81,.13,.24],[-3.126,1.225,.38,3,.144,.23],
   [2.871,1.225,.38,3,.144,.23],[3.243,1.16,.41,2.825,.121,.19],[3.369,1.016,.46,1.42,.09]],livery,.215)
  strip(1.242,-3.14,2.925,1.45,2.716,screen,.095)
  for(const x of [-2.44,-1.26,-.04,1.16,2.27])strip(1.26,x,x+.084,1.44,2.729,0x59666a)
  strip(1.242,-3.132,2.95,1.01,1.41,blue)
  side(1.254,[[1.24,1.01],[2.125,1.42],[2.705,1.42],[1.8,1.01]],0x55c6cf)
  strip(1.26,-1.31,-.27,.483,.947,trim)
  for(const z of [.58,.708,.836])strip(1.275,-1.247,-.334,z,z+.034,metal)
  strip(1.267,2.28,2.856,.547,2.616,screen,.155)
  strip(1.277,2.532,2.577,.581,2.65,metal)
  wind(3.401,1.337,1.086,3.257,2.744,1.073)
  panel(-3.391,-1,1,1.396,2.652,screen,.092)
  block(3.281,0,2.61,.091,1.283,.237,trim,.22)
  block(3.359,0,.636,.18,2.23,.26,trim,.33)
  block(-3.327,0,.616,.18,2.319,.276,trim,.33)
  for(const x of [-1.57,.733]){
   block(x,0,3.081,1.416,1.748,.193,0xb0b9ba,.39)
   roof(x,3.199,1.064,1.399,0x47535b)
   for(let j=-2;j<=2;j++)roof(x+j*.198,3.219,.062,1.39,metal)
  }
  for(const x of [-2.02,1.885])wheel(x,.521,1.305)
 }else if(truck){
  // Cab-over relief lorry. The gap behind the cab and the ridges of the
  // canvas are more visible from an orbit than the sides of the vehicle.
  block(0,0,.833,7.049,2.184,.483,trim,.29)
  shell([[.974,1.02,1.102,2.993,.133,.138],[1.115,1.225,1.033,3.076,.138,.159],
   [2.615,1.225,.961,3.076,.14,.158],[3.277,1.218,.94,2.19,.129,.143],[3.48,1.041,.953,2.036,.133]],livery,.46)
  wind(3.32,2.143,1.112,2.655,3.088,1.013)
  tube([3.353,0,2.128],[2.669,0,3.079],.05,sage,.27,4)
  side(1.25,[[1.529,2.072],[3.144,2.073],[2.509,2.931],[1.529,2.931]],screen,.136)
  strip(1.248,1.354,1.432,1.485,2.874,trim)
  panel(3.495,-.746,.746,1.329,1.795,trim,.62)
  block(3.399,0,.974,.341,2.418,.347,0x353d39,.37)
  block(-1.367,0,1.341,4.489,2.546,.614,livery,.26)
  shell([[-3.582,1.225,1.582,3.03,.024,.285],[-3.326,1.268,1.582,3.189,.028,.331],
   [.562,1.268,1.582,3.189,.028,.331],[.859,1.224,1.582,3.08,.026,.29]],0x697361,.2)
  for(const x of [-3.28,-2.326,-1.299,-.283,.62]){
   roof(x,3.202,.059,1.841,matte)
   side(1.286,[[x-.032,1.511],[x+.032,1.511],[x+.032,2.881],[x-.032,2.881]],trim)
  }
  for(const d of both){
   for(const x of [-3.28,-2.326,-1.299,-.283,.526]){
    face([[x-.031,d*.899,3.2],[x+.033,d*.899,3.2],[x+.033,d*1.285,2.871],[x-.031,d*1.285,2.871]],trim,.2)
   }
   tube([2.806,d*1.154,2.732],[3.07,d*1.347,2.753],.041,trim,.24,4)
   block(3.06,1.348*d,2.51,.145,.154,.53,black,.15)
   block(.254,d*1.114,.762,.794,.367,.481,matte,.23)
   face([[-1.756,d*.021,3.265],[-1.702,d*.037,3.265],[-.844,d*.724,3.265],[-.844,d*.36,3.265]],white,.21)
  }
  roof(-1.248,3.225,1.907,1.77,blue)
  for(const x of [-2.726,-1.369,2.108])wheel(x,.614,1.35)
 }else{
  const rear=lead?-2.841:-.285
  shell([[-2.85,1.08,.475,1.148,.125],[-2.61,1.184,.396,1.265,.183],
   [1.672,1.187,.421,1.323,.16],[2.66,1.144,.512,1.212,.125],[2.867,.987,.68,1.204,.1]],livery,.315)
  shell([[rear,.963,1.018,2.092,.094,.128],[rear+.217,1.115,1.01,2.334,.11,.159],
   [.996,1.111,1.05,2.33,.115,.149],[1.78,1.081,1.079,1.563,.1,.132],[2.736,.976,1.126,1.374,.09,.089]],livery,.296)
  wind(1.851,1.562,1.004,1.058,2.361,.929)
  side(1.135,[[.069,1.52],[1.659,1.519],[.944,2.21],[.069,2.211]],screen,.11)
  panel(2.877,-.753,.753,.799,1.2,black,.56)
  block(2.826,0,.723,.228,2.266,.203,trim,.32)
  block(-2.836,0,.658,.196,2.32,.223,trim,.25)
  if(lead){
   strip(1.133,-2.314,-1.329,1.572,2.109,screen,.135)
   strip(1.133,-1.15,-.044,1.523,2.194,screen,.135)
   tube([-2.341,-.895,2.21],[-2.707,-.928,3.504],.041,black,.24,4)
   tube([-.921,0,2.329],[-.921,0,2.488],.598,matte,.37,8)
   wind(2.36,1.468,.576,1.966,1.55,.576)
  }else{
   panel(-.31,-.851,.851,1.55,2.016,screen,.12)
   block(-1.531,0,1.238,2.441,2.276,.099,black,.29)
   for(const d of both)block(-1.53,d*1.107,1.423,2.59,.157,.605,livery,.255)
   block(-2.741,0,1.457,.189,2.25,.515,livery,.24)
  }
  for(const x of [-1.824,1.863])wheel(x,.539,1.29)
 }
 return geometry()
}
const parked=new Map()
G.parkedBody=kind=>{
 if(!parked.has(kind))parked.set(kind,coachBody(kind))
 return parked.get(kind)
}
// The forward posts and mobile units receive the same sky, sun, fog and
// two shadow maps as the adjoining streets. The spare alpha channel is
// reserved for thermal signatures, including during the fade into a scene.
G.fieldMaterial=function(env,mode,fade){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const state=m.userData.field={damage:{value:0},blink:{value:1}}
 m.customProgramCacheKey=()=> 'nightfall-support'
 m.onBeforeCompile=s=>{
  const {damage,blink}=state
  Object.assign(s.uniforms,{fieldMode:mode,fieldNight:env.gridNight||{value:0},
   fieldDamage:damage,fieldBlink:blink,fieldFade:fade||{value:1}})
  s.vertexShader=`
   #ifdef USE_INSTANCING
    attribute vec2 energy,panel;
   #else
    attribute float lit;
   #endif
   varying vec2 field;
  `+s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
   #ifdef USE_INSTANCING
    field=energy;
    if(panel.x>0.){
     vColor.rgb=mix(color,instanceColor,panel.y);
     field.x=panel.x;
     if(energy.y<0.){vColor.rgb=mix(instanceColor,vColor.rgb*.14,.38);field=vec2(.21,0.);}
    }
   #else
    field=vec2(min(.88,.065+.23*lit),lit);
   #endif`)
  s.fragmentShader=`
   varying vec2 field;
   uniform float fieldMode,fieldNight,fieldDamage,fieldBlink,fieldFade;
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(fieldFade<1.&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>fieldFade)discard;
   diffuseColor.rgb*=1.-fieldDamage*.86;
  `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   float lamps=field.y*fieldBlink*(1.-smoothstep(.2,.8,fieldDamage));
   // Keep moving emergency beacons readable against a daylit road.
   float power=mix(.065,.55,fieldNight);
   #ifdef USE_INSTANCING
    power=mix(.41,.84,fieldNight);
   #endif
   totalEmissiveRadiance+=diffuseColor.rgb*power*lamps;
  `).replace('#include <opaque_fragment>',`
   bool thermal=fieldMode>.5&&fieldMode<2.5;
   if(thermal)outgoingLight=vec3(.055)+min(outgoingLight*.077,vec3(.066));
   #include <opaque_fragment>
   if(thermal)gl_FragColor.a=1.-field.x*(1.-fieldDamage*.68);
  `)
  env.patchShadow?.(s)
 }
 return m
}
G.rescue=function(game,mobile=false){
 const {scene}=game.env
 const mode={value:0},fade={value:1}
 const surfaces=G.fieldMaterial(game.env,mode,fade)
 const ground=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  uniforms:{fade},vertexShader:`varying vec2 v,foot;attribute vec2 energy;
   void main(){v=uv*2.-1.;foot=energy;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v,foot;uniform float fade;
   void main(){
    float f=1.-smoothstep(.15,1.,dot(v,v));
    if(foot.y>.5){
     vec2 q=abs(v);
     float body=length(max(q-vec2(.52,.38),vec2(0.)));
     float tyre=length((q-vec2(.49,.54))*vec2(1.28,1.));
     f=max(1.-smoothstep(.015,.429,body),1.-smoothstep(.03,.286,tyre));
    }
    gl_FragColor=vec4(.008,.015,.022,fade*foot.x*f);
   }`})
 const layers=[]
 function batch(name,geometry,n,material=surfaces){
  if(material.isMeshLambertMaterial===true&&!geometry.hasAttribute('color')){
   const white=new Float32Array(geometry.attributes.position.count*3).fill(1)
   geometry.setAttribute('color',new T.BufferAttribute(white,3))
  }
  if(material.isMeshLambertMaterial===true&&!geometry.hasAttribute('panel'))
   geometry.setAttribute('panel',new T.BufferAttribute(new Float32Array(2*geometry.attributes.position.count),2))
  const mesh=new T.InstancedMesh(geometry,material,n)
  mesh.receiveShadow=material.isMeshLambertMaterial===true
  mesh.name='Nightfall · '+name;mesh.frustumCulled=false;mesh.visible=false
  const energy=new T.InstancedBufferAttribute(new Float32Array(2*n),2)
  geometry.setAttribute('energy',energy)
  mesh.setColorAt(0,paint(white));mesh.count=0
  for(const key of [mesh.instanceMatrix,mesh.instanceColor,energy])key.setUsage(T.DynamicDrawUsage)
  scene.add(mesh);layers.push(mesh)
  return (pose,color,heat,lit)=>{
   const i=mesh.count++
   mesh.setMatrixAt(i,pose)
   mesh.setColorAt(i,paint(color))
   energy.setXY(i,heat,lit)
  }
 }
 const bakedHawk=!mobile&&G.blackHawkAsset?.(batch,G.fieldMaterial(game.env,mode,fade))
 const hawk=mobile||bakedHawk?null:batch('Black Hawk',hawkBody(),1)
 const box=batch('rescue detail',new T.BoxGeometry(),mobile?336:220)
 const oval=batch('airframe',new T.SphereGeometry(.5,12,8),60)
 const staged=G.stagedFleet(batch,game.env,mode,fade)
 const ambulance=staged.vehicle('01-ambulance',mobile?4:1)
 const coach=mobile?null:staged.vehicle('07-shuttle-bus',1)
 const scout=mobile?null:staged.vehicle('04-escort',1)
 const hauler=mobile?staged.vehicle('06-relief-truck',4):null
 const technical=mobile?staged.vehicle('05-armed-pickup',4):null
 const gunner=mobile?staged.turret('05-armed-pickup',['Mount','Operator'],4):null
 const shade=batch('support shadows',new T.PlaneGeometry(1,1),20,ground)
 // A ribbed half dome, with alternating sewn gores and a vent at the apex.
 const fabric=new T.SphereGeometry(.5,20,6,0,PI*2,.09,1.46)
 const verts=fabric.attributes.position
 for(let i=0;i<verts.count;i++){
  const h=verts.getY(i),f=i%21%2?1:.94
  verts.setXYZ(i,verts.getX(i)*f,h,verts.getZ(i)*f)
 }
 fabric.computeVertexNormals();fabric.rotateX(PI/2)
 const canopy=batch('parachutes',fabric,6)
 const parent=new M(),pose=new M(),rot=new Q(),xyz=new V(),scale=new V(),angles=new T.Euler()
 const zAxis=new V(0,0,1),delta=new V()
 function axis(p,r,pitch=0,roll=0){
  parent.makeRotationFromEuler(angles.set(roll,pitch,r,'ZYX')).setPosition(p)
 }
 function part(shape,x,y,z,l,w,h,col,heat=.18,lit=0,yaw=0,pitch=0,roll=0){
  rot.setFromEuler(angles.set(roll,pitch,yaw,'ZYX'))
  pose.compose(xyz.set(x,y,z),rot,scale.set(l,w,h)).premultiply(parent)
  shape(pose,col,heat,lit)
 }
 function bar(x,y,z,u,v,h,r,col,heat=.14){
  const d=delta.set(u-x,v-y,h-z).length()
  if(d<.001)return
  rot.setFromUnitVectors(zAxis,delta.normalize())
  pose.compose(xyz.set(.5*(x+u),.5*(y+v),.5*(z+h)),rot,scale.set(r,r,d)).premultiply(parent)
  box(pose,col,heat,0)
 }
 function shadow(p,angle,len,w,strength,wheels=false){
  if(mode.value)return
  parent.makeRotationZ(angle).setPosition(p.x,p.y,game.world.floor(p.x,p.y)+.16)
  part(shade,0,0,0,len,w,1,black,strength,wheels?1:0)
 }
 function vehicle(event){
  const {p,face,hp}=event.van
  const sample=d=>game.world.floor(p.x+cos(face)*d,p.y+sin(face)*d)
  const pitch=T.MathUtils.clamp(Math.atan2(sample(-2)-sample(2),4),-.22,.22)
  shadow(p,face,event.bus?7.7:8.5,event.bus?4:4.3,.72,true)
  axis(p,face,pitch)
  part(event.bus?coach:ambulance,0,0,0,1,1,1,hp?white:olive,.26,hp?0:-1)
  if(!hp)return
  if(event.bus){
   part(box,1.93,0,2.30,.10,.99,.127,signal,.38,1.15)
   for(const d of [-1,1]){
    part(box,2.89,d*.74,.93,.10,.34,.12,signal,.33,1.7)
    part(box,-2.93,d*.77,1.03,.05,.24,.11,0xd7300a,.41,event.loading?1.48:.31)
   }
  }else for(const d of [-1,1]){
   const flash=sin(event.age*18)*d>.06
   part(box,.79,d*.66,2.92,.32,.8,.17,0x3695ff,.53,flash?5:.25)
   part(box,-3.03,d*.72,2.90,.22,.5,.15,0x0885ff,.52,flash?.26:4)
   part(box,3.22,d*.77,.97,.10,.32,.17,signal,.33,1.9)
   part(box,-3.16,d*.95,1.12,.05,.15,.42,0xe03012,.37,event.loading?1.6:.26)
  }
 }
 function escort(r){
  const u=r.lead
  if(!u.hp)return
  const p=u.p,a=u.face
  const sample=d=>game.world.floor(p.x+cos(a)*d,p.y+sin(a)*d)
  const pitch=T.MathUtils.clamp(Math.atan2(sample(-2)-sample(2),4),-.22,.22)
  shadow(p,a,5.9,3.35,.74,true)
  axis(p,a,pitch)
  part(scout,0,0,0,1,1,1,olive,.26)
  for(const d of [-1,1]){
   part(box,.49,d*.31,2.06,.30,.56,.15,0x409aff,.55,sin(r.age*18)*d>.06?4:.1)
   part(box,2.21,d*.6,.93,.06,.19,.19,signal,.39,1.6)
   part(box,-2.235,d*.72,.95,.05,.10,.12,0xfb3d20,.4,r.loading?1.5:.42)
  }
 }
 function blackHawk(event){
  const {ship:s,t,origin}=event
  if(!s.visible)return
  const angle=event.age*16
  shadow(s.p,s.face,16,6,.45)
  axis(s.p,s.face,s.pitch,(s.roll||0)+.018*sin(event.age*1.7))
  if(bakedHawk)bakedHawk(parent,angle)
  else part(hawk,0,0,0,1,1,1,0xffffff,.27)
  for(const side of [-1,1]){
   part(box,1.43,side*(bakedHawk?1.38:1.769),bakedHawk?-.46:-.61,.269,.18,.18,side===1?0xff3938:0x42ff9c,.34,1.9)
   if(event.ropes&&event.lift&&side===1){
    const h=event.rider?s.p.z-event.rider.p.z-2.1:(s.p.z-origin.z-.45)*min(1,t*1.5)
    bar(0,side*(bakedHawk?1.26:1.76),-.22,.025,side*(bakedHawk?1.26:1.76),-max(.22,h),.085,metal)
   }else if(event.ropes&&!event.lift){
    const h=(s.p.z-origin.z)*min(1,(t-6)*1.8,(11-t)*2)
    bar(0,side*(bakedHawk?1.26:1.76),-.22,.13*sin(t),side*(bakedHawk?1.26:1.76),-h,.081,metal)
   }
  }
  // Swept blade tips and a canted tail rotor, with the hub kept fixed.
  if(!bakedHawk)for(let i=0;i<4;i++){
   const k=angle+PI*.5*i,c=cos(k),v=sin(k)
   part(box,.55*c,.55*v,2.52,.62,.207,.142,metal,.28,0,k)
   part(box,4.23*c,4.23*v,2.53,7.05,.48,.083,black,.13,0,k)
   part(box,7.938*c+.057*v,7.938*v-.057*c,2.53,.61,.44,.085,trim,.12,0,k-.27)
   part(box,8.205*c+.139*v,8.205*v-.139*c,2.535,.125,.426,.089,0xd7b54a,.11,0,k-.27)
   const blade=3*angle+PI*.5*i,x=cos(blade),y=sin(blade)*.25,z=sin(blade)*.969
   bar(-10.03,-.52,3.31,-10.03+1.54*x,-.52+1.54*y,3.31+1.54*z,.169,rubber)
   bar(-10.03+1.54*x,-.52+1.54*y,3.31+1.54*z,-10.03+1.69*x,-.52+1.69*y,3.31+1.69*z,.169,0xdaba5f)
  }
  part(box,bakedHawk?-10.36:-10.1,0,bakedHawk?2.395:3.591,.22,.21,.17,0xff4432,.3,sin(5*t)>.68?6:.08)
 }
 function person(u,r){
  const down=u.phase==='drop'||u.phase==='winch'
  if(u.phase!=='walk'&&!down)return
  const side=sin(u.stride),lift=down?.23:.072*Math.abs(side)
  shadow(u.p,u.face,2.25,1.49,.62)
  axis(u.p,u.face,0,u.downed>0?Math.min(1,u.downed*2)*1.32:down?sin(r.t*1.9+u.index)*.09:0)
  const coat=r.med?(u.wounded?0xf9b353:0xa2c5e1):0x436358
  part(box,0,0,1.41+lift,.6,.87,.94,coat,.91)
  part(oval,.11,0,2.12+lift,.52,.52,.57,0xc7976e,.97)
  part(oval,.053,0,2.32+lift,.59,.63,.36,r.med?white:blue,.78)
  if(!r.med)part(box,-.34,0,1.46+lift,.26,.68,.78,olive,.71)
  for(const s of [-1,1]){
   const off=down?.12:.41*side*s
   bar(.03,s*.19,1.15+lift,off,s*.235,.18,.291,0x293d53,.93)
   bar(0,s*.42,1.74+lift,.21-off,s*.5,down?2.36:1.04+Math.abs(off),.222,coat,.92)
  }
  if(u.canopy){
   const tilt=.076*sin(r.age*1.94+u.index)
   const billow=u.index%2?0x9ca98a:0xbcc4a1
   part(canopy,0,0,7.15,7.24,6.45,3.98,billow,.11,0,0,tilt,.067)
   for(let j=0;j<10;j++){
    const t=j*PI*.2
    bar(.13,Math.sign(sin(t))*.44,2.14,3.33*cos(t),3.12*sin(t),7.35,.032,sage,.03)
   }
  }
 }
 // A column shares the same batches and heat response as a pickup team.
 // Roof panels read from altitude. Blue beacons stay on the relief side.
 function roadVehicle(r,u){
  const {p,face}=u
  if(u.kind==='van'&&u.hp){
   vehicle({van:u,loading:r.threat>0,age:r.age})
   return
  }
  const dead=!u.hp,cargo=u.kind==='truck',l=cargo?1.26:1
  const burned=0x302b29
  const body=dead?burned:u.red?[0x764134,0x563732,0x6e3c2a][u.variant%3]:[0x455c54,0x53695a,0x69705a,0x565f4c][u.variant%4]
  const trim=dead?black:u.red?0xf66b38:0x508de1
  const sample=d=>game.world.floor(p.x+cos(face)*d,p.y+sin(face)*d)
  const pitch=T.MathUtils.clamp(Math.atan2(sample(-2)-sample(2),4),-.24,.24)
  const w=u.wreck
  shadow(p,face,cargo?10.2:u.kind==='van'?8.5:7,cargo?4.7:u.kind==='van'?4.3:3.4,.73/(1+(w?.lift||0)),true)
  axis(p,face,pitch+(w?.tilt||0),w?.roll||0)
  if(w){
   // Pivot at chassis height, keeping the grounded side above the road.
   const h=cargo?1.57:1.21
   const z=h*Math.abs(cos(w.roll))+1.29*Math.abs(sin(w.roll))
   parent.setPosition(xyz.set(0,0,-h).applyMatrix4(parent).addScaledVector(zAxis,z))
  }
  part(cargo?hauler:u.kind==='van'?ambulance:technical,0,0,0,1,1,1,body,.26,dead?-1:0)
  if(dead)return
  if(!cargo){
   part(box,-.04,0,1.82,.42,1.32,.05,trim,.23)
   const dir=u.aim?u.fireAngle-face:0
   gunner(parent,dir,body)
  }
  for(const s of [-1,1]){
   part(box,cargo?3.98:2.60,s*(cargo?.88:.68),cargo?.9:.92,.08,.22,.16,signal,.42,1.4)
   part(box,cargo?-3.87:-2.65,s*(cargo?1.05:.82),cargo?1.28:.93,.05,.2,.14,0xcb3027,.35,.47)
   if(cargo)part(box,3.15,s*.72,2.84,.3,.36,.16,trim,.58,sin(17*r.age+u.index)*s>.31?4.7:.34)
  }
 }
 function streetPerson(r,u){
  const dead=!u.hp,blueTeam=u.kind==='recon',civil=u.kind==='civilian'
  const fall=u.prone?1:dead?min(1,(r.age-u.dead)*2.29):min(1,u.down*3.1)
  const step=sin(u.stride)*min(1,((u.red?r.gang:r.crew).speed+(u.jog||0))/1.35)
  const aim=u.aim?u.fireAngle:u.face
  const coat=blueTeam?sage:civil?[0xb3a99b,0x496585,0xd4a15b][u.variant%3]:
   [0x442f30,0x603432,0x414044,0x493d36,0x393d38,0x63513f,0x362e31][u.variant]
  const kit=u.red?0xba4027:blueTeam?blue:0xd9d3ba
  const warmth=dead?.31:.91
  shadow(u.p,u.face,2.18,1.48,.63)
  axis(u.p,dead?u.fall:aim,fall*1.38)
  if(u.prone){parent.elements[12]-=.94*cos(aim);parent.elements[13]-=.94*sin(aim)}
  const rise=.07*abs(step)
  part(box,0,0,1.32+rise,.56,.81,.94,coat,warmth)
  part(oval,.12,0,2.02+rise,.53,.56,.6,u.red?0x352c2b:0xc79570,warmth)
  part(oval,.06,0,2.22+rise,.59,.63,.36,kit,warmth*.94)
  part(box,-.34,0,1.44+rise,.29,.63,.78,blueTeam?olive:0x443630,warmth*.76)
  if(u.cargo)part(box,-.56,0,1.3+rise,.52,.86,.89,0xe29d3e,.39)
  for(const s of [-1,1]){
   const off=.44*step*s
   if(u.prone){
    bar(.03,s*.19,1.09,-.08,s*.31,.18+off*.4,.27,0x303645,warmth)
    bar(0,s*.381,1.65,.21,s*.44,2.1-off*.6,.216,coat,warmth)
    continue
   }
   bar(.03,s*.19,1.09+rise,off,s*.235,.18,.27,0x303645,warmth)
   bar(0,s*.381,1.65+rise,(civil?.14-off:s>0?.36:.75),s*.25,civil?1.03+abs(off):1.4+rise,.216,coat,warmth)
  }
  if(u.prone)bar(.14,.29,1.56,.14,.29,2.64,.135,black,.66)
  else if(!civil)bar(.16,.18,1.47+rise,1.16,.06,1.54+rise,.135,black,.66)
 }
 function journey(r){
  clear()
  mode.value=game.chase?0:game.sensor
  fade.value=r.end?min(1,r.end):min(1,r.age/.91)
  for(const u of r.units){
   if(u.inside||u.safe)continue
   if(u.vehicle)roadVehicle(r,u)
   else streetPerson(r,u)
   if(u.flash>0&&u.hp){
    axis(u.p,u.fireAngle)
    const x=u.vehicle?2.9:1.21
    part(oval,x,0,u.vehicle?1.7:1.53,.61,.45,.45,signal,1,6)
   }
  }
  send()
 }
 function clear(){
  for(const m of layers){m.visible=false;m.count=0}
 }
 function start(){
  clear()
 }
 function render(r){
  clear()
  mode.value=game.chase?0:game.sensor
  fade.value=r.end?min(1,r.end/.66):min(1,r.age/.54)
  if(r.ship)blackHawk(r)
  if(r.van)vehicle(r)
  if(r.lead)escort(r)
  for(const u of r.unit)person(u,r)
  send()
 }
 function send(){
  for(const m of layers)if(m.count){
   m.visible=true
   for(const v of [m.instanceMatrix,m.instanceColor,m.geometry.attributes.energy]){
    v.clearUpdateRanges();v.addUpdateRange(0,m.count*v.itemSize);v.needsUpdate=true
   }
  }
 }
 function prepare(group){
  for(const m of layers){
   const q=m.clone();q.visible=true;group.add(q)
  }
 }
 return {start,clear,render,prepare,journey}
}
})(window.Nightfall ||= {})
