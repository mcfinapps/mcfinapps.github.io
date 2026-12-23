async function start(){
const gunshipRequested=new URLSearchParams(location.search).get('game')==='gunship'
let game=null
const individualTrees=gunshipRequested&&new URLSearchParams(location.search).get('trees')!=='0'
const gameScripts=gunshipRequested?Promise.all([...(individualTrees?['gunship-stands','gunship-foliage','gunship-groves','gunship-timber']:[]),'gunship-assets','gunship-airframe','gunship-roofs','gunship-skyline','gunship-rauma','gunship-hangar','gunship-workshop','gunship-quality','gunship-culling','gunship-orders','gunship-refuges','gunship-posts','gunship-handling','gunship-blocks','gunship-roads','gunship-roam','gunship-encounters','gunship-flight','gunship-weather','gunship-fracture','gunship-sections','gunship-craters','gunship-tanks','gunship-damage','gunship-plume','gunship-tracks','gunship-music','gunship-recordings','gunship-signals','gunship-fire','gunship-atlas','gunship-navigation','gunship-ice','gunship-spans','gunship-voices','gunship-calls','gunship-crew','gunship-fieldnet','gunship-breach','gunship-radio','gunship-woods','gunship-crowd','gunship-leaps','gunship-arrivals','gunship-lanes','gunship-blackhawk','gunship-rescue','gunship-support','gunship-ambush','gunship-merit','gunship-debrief','gunship-infected','gunship-vehicles','gunship-roadside','gunship-harbour','gunship-cranes','gunship-manifest','gunship-campaign','gunship-special','gunship-hunts','gunship-scenery','gunship-chart','gunship-map','gunship-board','gunship-watch','gunship-notes','gunship-journal','gunship-opening','gunship-hud','gunship'].map(script)):null
const sensorBand=gunshipRequested?{value:0}:null
const iceMask=gunshipRequested?{value:null}:null,iceDomain=gunshipRequested?{value:new T.Vector3()}:null
const rescueLight=gunshipRequested?{value:new T.Vector4(0,0,0,0)}:null
const impactLights=gunshipRequested?{value:Array.from({length:4},()=>new T.Vector4(0,0,0,0))}:null
const loader=new T.TextureLoader()
const loadingMaps=Promise.all(['regional-base.jpg','regional-water.png','horizon.jpg','islands.png','outer-height.png'].map(u=>loader.loadAsync(u==="regional-base.jpg"?u+"?v="+versionOf("regional-base.jpg"):u)))
const {ground:groundPixels,vertex:vertexPixels,shared:regionalPixels,preview}=bootData
delete window.bootData
const distantAO=new T.DataTexture(new Uint8Array([255]),1,1,T.RedFormat)
distantAO.magFilter=T.LinearFilter
distantAO.minFilter=T.LinearMipmapLinearFilter
distantAO.generateMipmaps=true
distantAO.needsUpdate=true
const [gx,gy,gw,gh]=groundBounds
for(let i=gw;i<groundPixels.length;i++)groundPixels[i]+=groundPixels[i-gw]
for(let i=0;i<groundPixels.length;i++)groundPixels[i]=255-2*groundPixels[i]
// Pack the woodland floor below downtown AO. A separate sampler would
// exceed the 16 fragment texture slots on several target GPUs.
const ah=individualTrees?gh+1044:gh
const atlasPixels=individualTrees?new Uint8Array(ah*gw):groundPixels
if(individualTrees)atlasPixels.set(groundPixels)
const groundTexture=new T.DataTexture(atlasPixels,gw,ah,T.RedFormat)
groundTexture.minFilter=groundTexture.magFilter=T.LinearFilter
groundTexture.needsUpdate=true
const $=id=>document.getElementById(id)
const renderer=preview.r
const canvas=renderer.domElement
if(gunshipRequested)await gameScripts
const display=gunshipRequested?window.Nightfall.display(renderer):null

renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.16,14500)
// City vertices and damage already use world coordinates. Leave the root
// fixed so Three can skip the static tile transforms on each flight frame.
if(gunshipRequested)scene.matrixAutoUpdate=false
camera.up.set(0,0,1)
scene.background=new T.Color()
scene.fog=new T.FogExp2(0xe4e8eb,.0014)
const sun=new T.DirectionalLight(),ambient=new T.HemisphereLight()
ambient.position.set(0,0,1)
sun.castShadow=true
sun.shadow.mapSize.setScalar(display?.shadowSize??2048)
Object.assign(sun.shadow.camera,{left:-112,right:112,top:112,bottom:-112,near:.1,far:1260})
sun.shadow.normalBias=.065
sun.shadow.bias=-.00014
scene.add(sun,sun.target,ambient)
const shade=movingShadows(sun,renderer)
let broadReady=Infinity
const uniforms={fieldLamps:{value:new T.Vector4(1,1,1,1)},cropTint:{value:new T.Vector3()},homeShare:{value:.125},broadFade:{value:0},coastLight:{value:new T.Vector2()},dayContrast:{value:0},goldenLight:{value:0},roofSheen:{value:1},seconds:{value:0},sunRay:{value:new T.Vector3()},sunPower:{value:0},districtMap:{value:distantAO},glassSky:{value:new T.Color()},coverage:{value:0},night:{value:0},freeze:{value:0},season:{value:0},leafCycle:{value:new T.Vector2()},aoWeight:{value:1},groundAO:{value:groundTexture}}
// Read exactly the same baked visibility in inspection and daylight modes.

const [regional,sea,outerMap,isles,relief]=await loadingMaps
if(display){display.mask(sea);display.mask(isles)}
outerMap.colorSpace=T.SRGBColorSpace
Object.assign(uniforms,{outerMap:{value:outerMap},isles:{value:isles},airColor:{value:scene.background}})
uniforms.roadFocus={value:new T.Vector2()}
const refreshRoads=groundLOD(regional.image,uniforms,renderer,display?.textures)
uniforms.sea={value:sea};uniforms.satellite={value:true}
$('reflections').onchange=()=>uniforms.roofSheen.value=+$('reflections').checked
$('satellite').onchange=()=>uniforms.satellite.value=$('satellite').checked
uniforms.site={value:siteSurface(false,display?.textures.scale)}
uniforms.routes={value:false}
$('routes').onchange=()=>{
 const enabled=$('routes').checked
 $('legend').hidden=!enabled
 uniforms.routes.value=enabled
 uniforms.site.value.dispose()
 uniforms.site.value=siteSurface(enabled)
}
uniforms.strength={value:1}
uniforms.isolate={value:false}
const readAO=`
 uniform float broadFade,aoWeight, strength;
 uniform sampler2D groundAO,districtMap;
 varying vec2 openingUV;
 float frameMask(float k){
  vec2 q=abs(openingUV-.5),aa=min(vec2(.12),fwidth(openingUV)*.6);
  vec2 edge=smoothstep(vec2(.431)-aa,vec2(.445)+aa,q);
  float mask=max(edge.x,edge.y);
  if(k>25.5)return max(mask,.54*(1.-smoothstep(.01,.06+aa.y,abs(fract(openingUV.y*8.)-.5))));
  if(k>20.5&&k<21.5)return max(mask,1.-smoothstep(.012,.033+aa.x,abs(openingUV.x-.31)));
  if(k<23.5){
   float bars=k>22.5?4.:k>21.5?3.:2.;
   float x=abs(fract(openingUV.x*bars+.5)-.5)/bars;
   mask=max(mask,1.-smoothstep(.009,.025+aa.x,x));
  }
  float bar=k>24.5?.36:k>23.5?.78:k<20.5?.68:.52;
  return max(mask,1.-smoothstep(.012,.029+aa.y,abs(openingUV.y-bar)));
 }
 float readVisibility(vec3 position, float baked, float kind){
  float v=abs(kind-4.)<.1 ? baked*texture2D(groundAO,min((position.xy-vec2(${gx.toFixed(1)},${gy.toFixed(1)}))*2.,vec2(${gw}.0,${gh-1}.5))/vec2(${gw}.0,${ah}.0)).r : baked;
  if(abs(kind-4.)<.1||(abs(kind-14.)<.1&&abs(position.x+400.)<4500.&&abs(position.y-200.)<2600.))
   v*=mix(1.,texture2D(districtMap,(position.xy+vec2(4900.,2400.))/vec2(9000.,5200.)).r,broadFade);
  if(kind>=20.&&kind<=26.)v*=mix(.72,1.,frameMask(kind));
  return mix(1.,pow(max(v,.001),strength),aoWeight);
 }`
const clay=new T.ShaderMaterial({
 uniforms,side:T.DoubleSide,
 vertexShader:`
 attribute float bakedAO,kind; varying vec2 openingUV;
 varying vec3 p;
 varying float visibility,up,materialID;
 void main(){
  openingUV=uv;p=position;materialID=kind;visibility=bakedAO;up=abs(normal.z);
  #ifdef USE_INSTANCING
   p=(instanceMatrix*vec4(position,1.)).xyz;
  #endif
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
 fragmentShader:readAO+`
 uniform bool isolate,routes; uniform sampler2D site;
 varying vec3 p;
 varying float visibility,up,materialID;
 void main(){
  float v=readVisibility(p,visibility,materialID);
  vec3 beige=vec3(.81,.683,.505)*(.72+.28*up);
  if(routes&&abs(materialID-4.)<.1)beige=texture2D(site,(p.xy+vec2(500.,560.))/vec2(1800.,1120.)).rgb;
  vec2 r=(p.xy-vec2(-500.,200.))/vec2(9100.,7550.);
  gl_FragColor=vec4(mix((isolate?vec3(1.):beige)*v,isolate?vec3(1.):vec3(.815,.708,.558),smoothstep(.35,.98,length(r*r))),1.);
  #include <colorspace_fragment>
 }`
})
const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
if(individualTrees)uniforms.groveCenter={value:new T.Vector2()}
const plough=`
 uniform vec2 roadMidCenter,roadNearCenter,roadFocus;
 float roadWeight(vec2 p,float a,float b){
  vec2 d=abs(p-roadFocus);
  vec2 edge=abs(p-(b<250.?roadNearCenter:roadMidCenter));float r=b<250.?256.:704.;return (1.-smoothstep(a,b,max(d.x,d.y)))*(1.-smoothstep(r-36.,r,max(edge.x,edge.y)));
 }
 uniform sampler2D roadMidSnow,roadNearSnow,previousWear;
 uniform vec2 previousCenter;
 uniform float poolBlend;
 vec3 wearAt(vec2 p){
  vec2 m=(p-roadMidCenter)/1408.,n=(p-roadNearCenter)/512.;
  float fade=roadWeight(p,320.,500.);
  return mix(texture2D(roadMidSnow,m+.5).rgb*fade,texture2D(roadNearSnow,n+.5).rgb,roadWeight(p,112.,188.));
 }
 `
// A clipped impact decal must move by the interpolated snow height at the
// three ORIGINAL triangle corners. Sampling drift at the clipped point
// instead can leave a scar buried in snow or floating over a ploughed road.
function snowContact(shader){
 Object.assign(shader.uniforms,uniforms)
 shader.vertexShader=plough+`
 uniform float coverage;
 attribute vec3 snowA, snowB, snowC;
 float offsetAt(vec3 v){
  if(v.z<=0.)return -v.z;
  return v.z*(1.-.78*wearAt(v.xy).r);
 }
 `+shader.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 if(coverage>0.)transformed.z+=coverage*coverage*(offsetAt(snowA)+offsetAt(snowB)+offsetAt(snowC));
 `)
}
mat.onBeforeCompile=s=>{
 shade.patch(s)
 Object.assign(s.uniforms,uniforms)
 // Only pure downtown tiles have a constant material ID. Keep the regional
 // ground ID interpolated so shoreline derivatives and reflections match.
 const vary=plough+`varying float roomSeed; varying vec3 roofNormal; varying float visibilityAO; varying vec3 worldP;
 #if defined(NF_GROUND) && NF_GROUND == 4
  #define NF_DOWNTOWN
  const float surface=4.;
 #else
  varying float surface;
 #endif
 varying float slope;
 `
 s.vertexShader=vary+'varying vec2 openingUV; uniform float coverage; attribute vec2 bakedAO; attribute float kind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 openingUV=uv;
 #ifndef NF_FACADE
 #ifndef NF_DOWNTOWN
 if(kind==4.||kind==14.)
 #endif
 {
  float drift=.19+.042*sin(position.x*.83+sin(position.y))+.03*cos(position.y*1.14);
  if(coverage>0.)drift*=1.-.78*wearAt(position.xy).r;
  transformed.z+=drift*coverage*coverage;
 }
 #ifndef NF_DOWNTOWN
 // Keep the compacted track bed just above drifting terrain snow.
 if(kind>=61.&&kind<=63.)transformed.z+=.15*coverage*coverage;
 if(kind==8.||kind==53.)transformed.z+=.19*coverage*coverage*smoothstep(-.1,.64,normal.z);
 #endif
 #endif
 roofNormal=normal;visibilityAO=bakedAO.x; roomSeed=bakedAO.y; worldP=position;
 #ifdef USE_INSTANCING
  #ifdef USE_INSTANCING_COLOR
   // Instance paint belongs to the body only.
   if(kind==71.)vColor.rgb=color.rgb;
   // Ruined cars use the vehicle instance colour slot as a damage flag,
   // elapsed oxidation and stable variation. Fold the cabin, kill lights
   // and expose rusty plate without adding a mesh or a texture sample.
   if((kind==70.||kind==71.)&&instanceColor.r<0.){
    float age=instanceColor.g,seed=instanceColor.b;
    float dent=fract(dot(position.xy,vec2(.293,.142))+seed);
    float h=max(0.,position.z-.59);
    transformed.z-=h*(.40+.44*dent);
    transformed.y+=h*(seed-.5)*.51;
    vec3 coal=vec3(.014,.013,.012)*(.75+.56*dent);
    vec3 scale=mix(vec3(.048,.020,.013),vec3(.235,.069,.023),dent*.72+seed*.28);
    vColor.rgb=kind==71.?coal*.63:mix(coal,scale,age*(.57+.39*dent));
   }
   // Forest palette red channel identifies spruce, pine and birch in linear RGB.
   if(kind==45.){
    roomSeed=instanceColor.r<.06?0.:.55+instanceColor.r;
    if(instanceColor.r<.029){
     float band=position.z;
     transformed.xy*=band<-.52?1.34:band<0.?.61:band<.42?.92:.45;
    }else if(instanceColor.r<.059){
     transformed.xy+=vec2(.24,-.09)*(position.z+.7);
    }else if(instanceColor.r>.23){
     transformed.xy*=.94-.24*position.z;
    }
   }
   if(kind==52. && instanceColor.r>.23)roomSeed=1.;
  #endif
  worldP=(instanceMatrix*vec4(transformed,1.)).xyz;
 #endif
 #ifdef NF_FACADE
  surface=kind;
 #elif !defined(NF_DOWNTOWN)
  surface=kind==53.?8.:kind;
  if(kind==53.)roomSeed=-1.;
 #endif
 slope=abs(normal.z);`)
 s.fragmentShader=vary+readAO+lampZoneGLSL+snowFieldGLSL+`uniform vec4 fieldLamps; uniform vec2 coastLight; uniform float seconds,sunPower,roofSheen,goldenLight,dayContrast; uniform vec3 sunRay,airColor; uniform sampler2D outerMap,isles,site,regional,sea,roadMid,roadNear,roadMaterial;

 uniform vec3 cropTint;
 float fieldWeight=0.;
 vec3 mappedLand(vec2 p,vec2 uv){
  vec2 m=(p-roadMidCenter)/1408.,n=(p-roadNearCenter)/512.;
  vec4 farColor=texture2D(regional,uv);
  vec4 midColor=texture2D(roadMid,m+.5);
  vec4 closeColor=texture2D(roadNear,n+.5);
  float footprint=length(fwidth(p));
  float a=(roadWeight(p,320.,500.))*(1.-smoothstep(2.2,5.,footprint));
  float b=(roadWeight(p,112.,188.))*(1.-smoothstep(.85,2.1,footprint));
  vec4 land=mix(mix(farColor,midColor,a),closeColor,b);
  fieldWeight=smoothstep(.01,.38,1.-land.a);
  float grain=clamp(dot(land.rgb,vec3(.27,.63,.1))/.339,.56,1.30);
  return mix(land.rgb,cropTint*grain,fieldWeight*.96);
 }
  uniform float freeze; uniform vec2 leafCycle; uniform bool satellite,routes; uniform vec3 glassSky; uniform float coverage,night,season,homeShare;
 float hash2(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(12.9898,78.233)))*43758.5453);}
 vec3 fallenLeaves(vec3 baseColor,vec2 pos,float litter,float plantMask,float skyAccess){
 // Windrows collect in sheltered grass. Reuse the ground occlusion map.
 if(litter>.01&&!routes&&plantMask>.02){
  float px=length(fwidth(pos));
  float shelter=smoothstep(.015,.26,1.-skyAccess);
  float drift=frostNoise(pos*.36)+.35*frostNoise(pos*1.35);
  float speck=(hash2(floor(pos*9.))-.5)*(1.-smoothstep(.045,.22,px));
  float scatter=smoothstep(.53,1.04,drift+.56*speck+.36*shelter);
  vec3 carpet=mix(vec3(.21,.081,.021),vec3(.57,.30,.047),clamp(.24+speck+.35*drift,0.,1.));
  baseColor=mix(baseColor,carpet,litter*plantMask*scatter*(.24+.52*shelter)*(1.-smoothstep(.55,1.8,px)));
 }
 return baseColor;
 }
 float seam(float f){float d=max(fwidth(f),.001);return (1.-smoothstep(.01,.04+d,abs(fract(f)-.5)))*(1.-smoothstep(.1,.8,d));}
 `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 pos=worldP.xy;
 float z=worldP.z;
 float noise=hash2(floor(pos*3.));
 // The shared material can also be used for roads, trees and railways.
 #ifndef NF_GROUND
 #ifndef NF_FACADE
 if(abs(surface-43.)<.1){
  float grain=(frostNoise(pos*23.)-.5)*(1.-smoothstep(.035,.2,length(fwidth(pos))));
  diffuseColor.rgb*=1.+.19*(frostNoise(pos*.68)+.4*frostNoise(pos*2.7)-.7)+.32*grain;
 }
 if(abs(surface-41.)<.1||abs(surface-42.)<.1){
  vec2 p=vec2(dot(pos,vec2(.992,-.126)),dot(pos,vec2(.126,.992)));
  p*=surface<41.5?vec2(5.,8.):vec2(2.5);
  if(surface<41.5)p.x+=.5*mod(floor(p.y),2.);
  diffuseColor.rgb*=(.87+.2*frostHash(floor(p)))*(1.-.26*max(seam(p.x),seam(p.y)));
 }
 #endif
 if(surface>45.5&&surface<50.5){
  float u=dot(pos,vec2(-roofNormal.y,roofNormal.x));
  if(surface<46.5)diffuseColor.rgb*=1.-.13*max(seam(u/3.6),seam(z/3.04));
  else if(surface<47.5){
   float row=z/.086;
   float bed=seam(row),joint=seam(u/.285+mod(floor(row),2.)*.5);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.397,.34),max(bed,joint)*.42);
  }else if(surface<48.5)diffuseColor.rgb*=1.-.22*seam(u*5.2);
  else if(surface<49.5)diffuseColor.rgb*=.93+.14*frostNoise(vec2(u,z)*2.);
  else diffuseColor.rgb=mix(vec3(.09,.17,.22),glassSky,.19);
 }
 if(abs(surface-12.)<.1)diffuseColor.rgb*=1.-.26*seam(dot(pos,vec2(-roofNormal.y,roofNormal.x))*5.);
 if(abs(surface-3.)<.1||abs(surface-10.)<.1) diffuseColor.rgb*=1.-.19*seam(z*6.);
 if(abs(surface-2.)<.1 && slope>.08 && slope<.9999){
  vec2 ridge=normalize(vec2(-roofNormal.y,roofNormal.x));
  float across=dot(pos,ridge);
  float down=z/max(.01,length(roofNormal.xy));
  bool tiled=diffuseColor.r>1.5*diffuseColor.g;
  float u=across*(tiled?4.5:1.75),v=down*3.1;
  float du=max(fwidth(u),.0001),dv=max(fwidth(v),.0001);
  float rib=1.-smoothstep(.0,.032+du*.55,abs(fract(u)-.5));
  float row=1.-smoothstep(.0,.04+dv*.55,abs(fract(v)-.5));
  diffuseColor.rgb*=1.-.21*rib*min(1.,.07/du)*(1.-smoothstep(.22,.62,du))
    -(tiled?.12:0.)*row*min(1.,.11/dv)*(1.-smoothstep(.2,.6,dv));
 }
 // Low-frequency weathering survives oblique views. Fine seams fade
 // before they can alias, and the snow layer covers these pigments.
 if(abs(surface-2.)<.1&&slope>.08){
  vec2 q=pos+z*vec2(.17,-.23);
  float exposed=frostNoise(q*.23)-.5;
  float fine=1.-smoothstep(.2,1.4,length(fwidth(q)));
  float finish=(frostNoise(q*1.35)-.5)*fine;
  diffuseColor.rgb*=1.+.19*exposed+.095*finish;
  if(slope>.9999)diffuseColor.rgb*=1.-.065*fine*max(seam(pos.x*.22),seam(pos.y*.34));
 }
 #endif
 float skyAccess=readVisibility(worldP,visibilityAO,surface);
 float litter=leafCycle.x*(1.-coverage);
 vec2 regionUV=(pos+vec2(4900.,2400.))/vec2(9000.,5200.);
 bool offshore=false;
 #ifndef NF_FACADE
 if(abs(surface-14.)<.1){
  vec2 wideUV=(pos+vec2(10000.,7600.))/vec2(19000.,16000.);
  vec2 edge=abs(pos-vec2(-400.,200.))-vec2(4500.,2600.);
  float boundary=max(edge.x,edge.y);
  float outer=smoothstep(-235.,0.,boundary);
  if(boundary<0.&&boundary> -440.){
   float verge=frostNoise(pos*.012)*.65+frostNoise(pos*.035)*.35;
   outer=smoothstep(-100.-335.*verge,0.,boundary);
  }
  vec3 land=mix(mappedLand(pos,regionUV),texture2D(outerMap,wideUV).rgb,outer);
  fieldWeight*=1.-outer;
  float vegetation=smoothstep(.005,.055,land.g-land.r);
  if(!satellite)land=mix(vec3(.29,.27,.25),vec3(.16,.27,.092),vegetation);
  diffuseColor.rgb=mix(land,vec3(.34,.18,.06),season*vegetation*.42*(1.-fieldWeight));
  diffuseColor.rgb*=1.-.24*vegetation*dayContrast;
  diffuseColor.rgb=fallenLeaves(diffuseColor.rgb,pos,litter*(1.-fieldWeight),vegetation,skyAccess);
  float grainFade=1.-smoothstep(.12,.58,length(fwidth(pos)));
  diffuseColor.rgb*=(1.+grainFade*(hash2(floor(pos*6.))-.5)*.11);
  float coast=texture2D(isles,wideUV).r;
  coast=max(coast,1.-smoothstep(-6970.,-6500.,pos.x+130.*sin(pos.y*.013)+80.*sin(pos.y*.025)));
  float mask=mix(texture2D(sea,regionUV).r,coast,smoothstep(-230.,0.,boundary));
  if(pos.x< -1930.&&pos.x> -2240.&&pos.y>780.&&pos.y<1100.){
   // Average across two metres on either side of the beach boundary.
   vec2 tap=vec2(1./4500.,1./2600.);
   float softened=.25*(texture2D(sea,regionUV+tap).r+texture2D(sea,regionUV-tap).r+
      texture2D(sea,regionUV+vec2(tap.x,-tap.y)).r+texture2D(sea,regionUV+vec2(-tap.x,tap.y)).r);
   mask=mix(mask,softened,.76);
   float wet=smoothstep(.02,.36,mask)*(1.-smoothstep(.41,.6,mask));
   diffuseColor.rgb*=1.-wet*.35;
  }
  // Narrow Syväraumankatu channel lost under the road in the raster.
  if(pos.x>-1570.&&pos.x< -1514.){
   float dy=abs(pos.y-1536.-(pos.x+1570.)*.105);
   mask=max(mask,(1.-smoothstep(3.1,4.1,dy))*smoothstep(0.,6.,min(pos.x+1570.,-1514.-pos.x)));
  }
  // Use the existing water mask mip chain to derive shallow water and wet margins.
  float fringe=texture2D(sea,regionUV,1.9).r;
  float coastFade=(1.-outer)*(1.-smoothstep(1.7,6.,length(fwidth(pos))));
  float edgeBand=coastFade*4.*fringe*(1.-fringe);
  float rock=frostNoise(pos*.62)+.32*frostNoise(pos*1.72)-.66;
  mask=clamp(mask+rock*.17*edgeBand,0.,1.);
  diffuseColor.rgb*=1.-edgeBand*(.25+.17*rock);
  // The canal has its own reflective polygon. Never paint a second
  // strip of sea on the sloping terrain just outside it.
  // Values under one soften a riverbank. Values above one mask dry
  // harbour fill without tinting its parking surface like a riverbank.
  mask*=1.-abs(vColor.g-1.);
  offshore=mask>.48;
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.034,.116,.14),vec3(.086,.192,.162),edgeBand*(.79+.27*rock)),smoothstep(.38,.6,mask));
  if(pos.x>1180.&&pos.x<2070.&&pos.y> -950.&&pos.y<158.){
   float reeds=edgeBand*smoothstep(.35,.76,frostNoise(pos*.067)+rock*.19);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.095,.135,.05),vec3(.25,.16,.052),season),reeds*.77);
  }
 }
 if(abs(surface-15.)<.1||abs(surface-63.)<.1)diffuseColor.rgb*=.79+.29*seam(dot(pos,vec2(.73,.65))*1.6);
 if(surface>3.5&&surface<4.5){
 diffuseColor.rgb=texture2D(site,(pos+vec2(500.,560.))/vec2(1800.,1120.)).rgb;
 if(satellite&&!routes){
  float edge=min(900.-abs(pos.x-400.),560.-abs(pos.y));
  float weight=mix(1.,smoothstep(50.,240.,length(pos))*.55,smoothstep(0.,75.,edge));
  // Maintain the divided highway through the edge of the downtown texture.
  float routeArea=smoothstep(740.,980.,pos.x)*smoothstep(155.,300.,pos.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,mappedLand(pos,regionUV),max(weight,routeArea));
 }
 // Narrow reddish stone courses separate the footways on eastern Kuninkaankatu.
 float acrossStreet=abs(pos.y-(29.65-.101*pos.x));
 if(!routes&&pos.x>128.&&pos.x<220.&&acrossStreet<4.2){
  float aa=max(.01,fwidth(acrossStreet));
  vec3 paving=mix(vec3(.31,.296,.273),vec3(.39,.38,.35),smoothstep(2.24,2.52,acrossStreet));
  paving=mix(paving,vec3(.267,.176,.144),1.-smoothstep(.085,.085+aa,abs(acrossStreet-2.41)));
  diffuseColor.rgb=mix(diffuseColor.rgb,paving,smoothstep(0.,2.,min(pos.x-128.,220.-pos.x))*(1.-smoothstep(3.9,4.2,acrossStreet)));
 }
 vec2 p=mat2(.993,.12,-.12,.993)*pos*vec2(3.9,6.1);
 p.x+=.5*mod(floor(p.y+.5),2.);
 float grass=smoothstep(.02,.09,diffuseColor.g-diffuseColor.r);
 diffuseColor.rgb=fallenLeaves(diffuseColor.rgb,pos,litter*(1.-fieldWeight),grass,skyAccess);
 float stonePattern=.89+.19*hash2(floor(p+.5))-.19*max(seam(p.x),seam(p.y));
 float asphalt=1.-smoothstep(.0,.018,abs(diffuseColor.r-diffuseColor.b));
 float gravel=smoothstep(.04,.11,diffuseColor.r-diffuseColor.b)*(1.-smoothstep(.085,.135,diffuseColor.r-diffuseColor.g));
 float flecks=hash2(floor(pos*7.))-.5;
 float fleckFade=1.-smoothstep(.3,1.2,length(fwidth(pos))*7.);
 float textureFactor=mix(stonePattern,1.+fleckFade*.09*flecks,max(grass,asphalt));
 textureFactor=mix(textureFactor,1.+.25*flecks*fleckFade,gravel);
 float variation=.029*sin(pos.x*.81+sin(pos.y*.63))+.024*sin(pos.y*1.72+sin(pos.x));
 diffuseColor.rgb*=routes?1.:textureFactor+variation;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.19,.055),season*grass*(1.-fieldWeight)*(routes?0.:1.));
 }
 if(!routes&&!offshore&&(abs(surface-4.)<.1||abs(surface-14.)<.1)){
  float turf=smoothstep(.008,.058,diffuseColor.g-diffuseColor.r);
  float yard=frostNoise(pos*.084)-.5;
  float patchTone=frostNoise(pos*vec2(.026,.039))-.5;
  diffuseColor.rgb*=1.+(.085+.12*turf)*patchTone;
  diffuseColor.rb+=vec2(.023,.011)*turf*patchTone;
  float tuft=(frostNoise(pos*.64)-.5)*(1.-smoothstep(.4,1.8,length(fwidth(pos))));
  diffuseColor.rgb*=1.+(.085+.23*turf)*yard+(.075+.19*turf)*tuft;
  diffuseColor.rb+=vec2(.037,.013)*turf*max(0.,yard+.37*tuft);
 }
 // One mask at camera scale. Red asphalt, green stone, blue paint, yellow grates.
 if((abs(surface-4.)<.1||abs(surface-14.)<.1||abs(surface-44.)<.1)&&!offshore&&!routes){
  vec2 nearUV=(pos-roadNearCenter)/512.;
  float pixel=length(fwidth(pos));
  float local=(roadWeight(pos,112.,188.))*(1.-smoothstep(.85,2.1,pixel));
  if(local>.001){
   vec3 masks=texture2D(roadMaterial,nearUV+.5).rgb;
   float valid=max(masks.r,max(masks.g,masks.b));
   if(surface<5.)valid*=smoothstep(74.,130.,length(pos));
   if(valid>.01){
    vec3 pavement=texture2D(roadNear,nearUV+.5).rgb;
    float grain=(frostNoise(pos*23.)-.5)*(1.-smoothstep(.035,.2,pixel));
    float roadVariation=frostNoise(pos*.68)+.4*frostNoise(pos*2.7)-.7;
    pavement*=1.+masks.r*(.19*roadVariation+.32*grain);
    vec2 slabs=mat2(.993,.12,-.12,.993)*pos*vec2(2.5,3.3);
    float joint=max(seam(slabs.x),seam(slabs.y));
    pavement*=1.+masks.g*(.09*roadVariation+.12*grain-.23*joint);
    pavement*=1.-masks.b*(.05+.19*smoothstep(.22,.48,roadVariation+grain));
    float gravelMask=1.-smoothstep(.02,.13,length(masks-vec3(.502,.502,0.)));
    pavement*=1.+gravelMask*(.41*grain+.16*roadVariation+.14*joint);
    float grate=smoothstep(.72,.96,min(masks.r,masks.g));
    pavement=mix(pavement,vec3(.055+.09*seam((pos.x+pos.y)*8.)),grate);
    diffuseColor.rgb=mix(diffuseColor.rgb,pavement,local*valid);
   }
  }
 }
 // In these two cuts the carriageway is a mesh above the terrain.
 if(abs(surface-14.)<.1 && pos.x>1570. && pos.x<1645. && pos.y>425. && pos.y<497.){
  bool dual=pos.x>1605.;
  vec2 rel=pos-(dual?vec2(1620.94,474.65):vec2(1589.45,446.95));
  vec2 axis=dual?vec2(.99826,.05897):vec2(-.06815,.99767);
  float span=abs(dot(rel,axis)),across=abs(dot(rel,vec2(-axis.y,axis.x)));
  float edge=dual?7.45:4.15;
  float under=(1.-smoothstep(10.,12.,span))*(1.-smoothstep(edge+1.6,edge+4.4,across));
  vec3 bank=mix(vec3(.135,.19,.062),vec3(.21,.158,.066),season);
  vec3 cycle=mix(vec3(.225,.216,.20),bank,smoothstep(1.37,1.52,span));
  cycle*=.88+.20*frostNoise(pos*.74)+.08*(noise-.5);
  cycle*=.55+.45*smoothstep(edge-3.,edge+1.,across);
  diffuseColor.rgb=mix(diffuseColor.rgb,cycle,under);
 }
 #ifndef NF_GROUND
 if(abs(surface-51.)<.1){
  vec2 q=pos+z*vec2(.13,-.09);
  float grain=frostNoise(q*4.2+z*.92);
  float seamRock=frostNoise(q*1.12+.25*grain);
  float mineral=frostNoise(q*.48+vec2(z*.33,z*.07));
  diffuseColor.rgb*=.72+.52*mineral+.32*(grain-.5);
  diffuseColor.rgb*=.58+.42*smoothstep(.02,.095,abs(seamRock-.39));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.12,.044),smoothstep(.59,.87,mineral)*.61);
 }
 if(abs(surface-52.)<.1){
  float bark=step(.73,hash2(floor(vec2(pos.x*6.+pos.y*3.,z*8.))));
  diffuseColor.rgb=roomSeed>.5?vec3(.66,.635,.55)*(1.-.72*bark):vec3(.113,.071,.047);
 }
 if(abs(surface-45.)<.1){
  vec2 p=pos+.41*z;
  float px=length(fwidth(pos));
  float branches=(frostNoise(p*.47)-.5)*(1.-smoothstep(.75,2.1,px))
    +.47*(frostNoise(p*1.52)-.5)*(1.-smoothstep(.18,.75,px));
  float leaves=(frostNoise(p*6.)-.5)*(1.-smoothstep(.08,.38,px));
  // Crown shading is world-locked and filtered out beyond readable scale.
  float deciduous=smoothstep(.53,.69,diffuseColor.r/max(.01,diffuseColor.g));
  vec2 cell=pos*.24+vec2(.46*branches,.25*branches);
  cell.x+=.43*sin(cell.y*3.14);
  vec2 center=fract(cell)-.5;
  float dome=1.-smoothstep(.06,.53,length(center));
  float lobes=.53*(dome-.29)+.32*(frostNoise(cell*2.35)-.5)+.22*(frostNoise(cell)-.5);
  float whorl=(frostNoise(vec2(dot(pos,vec2(.44,.37)),z*1.13))-.5)*(1.-deciduous);
  diffuseColor.rgb*=1.+.39*branches+.3*leaves+(.56*lobes+.32*whorl)*(1.-smoothstep(.7,3.8,px));
  // Stand canopy recedes to a muted understory when the birches shed.
  #ifndef USE_INSTANCING
   float broad=smoothstep(.55,.65,diffuseColor.r/max(.001,diffuseColor.g));
   vec3 tint=mix(vec3(.21,.116,.032),vec3(.48,.27,.055),frostNoise(pos*.055));
   diffuseColor.rgb=mix(diffuseColor.rgb,tint*(.85+.46*branches+.32*leaves+.4*lobes),broad*leafCycle.x*.81);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.082,.097,.083),broad*leafCycle.y);
  #endif
 }
 #endif
 #endif
 if(abs(surface-11.)<.1){
  float u=dot(pos,vec2(-roofNormal.y,roofNormal.x))*.8;
  diffuseColor.rgb*=.91+.18*hash2(vec2(floor(u+.5),2.))+.16*seam(u)+.04*noise;
 }
 #ifndef NF_FACADE
 if((abs(surface-4.)<.1||abs(surface-14.)<.1)&&vColor.g<1.){
  vec3 edging=mix(vec3(.132,.126,.112),vec3(.18,.191,.11),frostNoise(pos*.42));
  diffuseColor.rgb=mix(edging,diffuseColor.rgb,max(vColor.g,coverage));
 }
 #endif
 vec3 reflectedWater=vec3(0.);
 float localFreeze=freeze;
 #if defined(NIGHTFALL) && !defined(SHOP_FRONT)
 float fracture=0.;
 if(freeze>.1&&iceDomain.z>0.&&(offshore||abs(surface-7.)<.1)){
  vec2 uvIce=(worldP.xy-iceDomain.xy)*iceDomain.z;
  if(max(abs(uvIce.x),abs(uvIce.y))<.5){
   fracture=texture2D(iceMask,uvIce+.5).r;
   localFreeze*=1.-smoothstep(.59,.87,fracture);
  }
 }
 #endif
 #if !defined(NF_FACADE) && (!defined(NF_GROUND) || NF_GROUND != 4)
 if((offshore||abs(surface-7.)<.1)&&localFreeze<1.){
  float fetchScale=offshore?1.:.53;
  vec2 p=pos/(offshore?1.:.55);
  float secondsWave=seconds*(offshore?.87:.5);
  float pixel=length(fwidth(p));
  float wave=frostNoise(p*.36+vec2(.15,-.11)*secondsWave);
  float broken=frostNoise(p*.89-vec2(.12,.06)*secondsWave);
  // Filter each octave before it can alias the reflection normal.
  wave=mix(wave,.5,smoothstep(.55,2.1,pixel));
  broken=mix(broken,.5,smoothstep(.16,.91,pixel));
  float resolved=1.-smoothstep(.42,2.4,pixel);
  float a=dot(p,vec2(.92,.47))+4.1*wave+1.9*broken+secondsWave;
  float b=dot(p,vec2(-.61,1.53))+2.3*wave-3.7*broken-secondsWave*1.17;
  #ifdef NIGHTFALL
  // At grazing angles the high octaves disappear long before the two
  // carrier waves. Break the residual stripes with slower moving swells.
  vec2 ocean=mat2(.91,.42,-.42,.91)*pos;
  float roll=frostNoise(ocean*vec2(.047,.031)+vec2(.032,-.023)*secondsWave)-.5;
  float crest=frostNoise(ocean*vec2(.069,.145)-vec2(.048,.015)*secondsWave)-.5;
  float mid=smoothstep(.16,1.05,pixel);
  a+=(3.3*roll+3.1*crest)*(.5+mid);
  b+=(7.2*roll-5.3*crest)*(.65+mid);
  resolved*=1.-.81*smoothstep(.32,1.78,pixel);
  wave+=.39*roll+.13*crest;
  broken+=.31*crest;
  #endif
  float chop=(sin(a*4.3+b)+sin(b*5.2-a))*(1.-smoothstep(.06,.68,pixel));
  vec3 n=normalize(vec3(fetchScale*resolved*vec2(.056*cos(a)+.045*chop,.094*cos(b)+.03*chop),1.));
  // Separate world-anchored wave fields. Blend slopes, never stretch UVs
  // with camera distance. Both shoreline meshes sample the same near field.
  vec3 sight=cameraPosition-worldP;
  float nearby=(1.-smoothstep(80.,390.,length(sight)))*(1.-smoothstep(.85,3.8,pixel));
  if(nearby>0.){
   float seaState=1.-smoothstep(-1930.,-1730.,pos.x);
   float t=seconds*.37;
   float swell=frostNoise(pos*.105+vec2(.13,-.08)*t);
   float eddy=frostNoise(pos*.29+vec2(-.055,.087)*t);
   float longWave=dot(pos,vec2(.39,.21))+3.7*swell+1.25*eddy+t;
   float crossWave=dot(pos,vec2(-.24,.79))+2.6*eddy-2.2*swell-t*.84;
   float ripple=sin(longWave*2.7+crossWave+eddy)*(.18+.55*swell)*(1.-smoothstep(.34,1.3,pixel));
   vec2 slopeNear=vec2(.021*cos(longWave)+.006*ripple,
                       .029*cos(crossWave)+.011*cos(longWave+.7*crossWave));
   slopeNear*=1.+.64*seaState;
   n=normalize(mix(n,vec3(slopeNear,1.),nearby));
   wave=mix(wave,swell,nearby);
   broken=mix(broken,eddy,nearby);
   chop=mix(chop,ripple*.45,nearby);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.041,.135,.158),nearby);
  }
  #ifdef NIGHTFALL
  n.xy+=.016*vec2(crest+roll,roll-crest)*(1.-smoothstep(3.,11.,pixel));
  n=normalize(n);
  #endif
  // The sheltered lake has a smaller fetch than the open sea.
  if(offshore&&pos.x>1180.&&pos.x<2070.&&pos.y> -950.&&pos.y<158.){
   n=normalize(vec3(n.xy*.36,n.z));
   diffuseColor.rgb*=vec3(.69,.62,.65);
   chop*=.27;
  }
  vec3 eye=normalize(sight);
  n=normalize(mix(n,vec3(0.,0.,1.),coastLight.x*(.52+.32*smoothstep(.15,1.3,pixel))));
  vec3 ray=reflect(-eye,n);
  float grazing=pow(1.-clamp(dot(n,eye),0.,1.),4.);
  float sunGlint=pow(max(0.,dot(ray,sunRay)),180.)+.23*pow(max(0.,dot(ray,sunRay)),31.);
  diffuseColor.rgb*=.72+.18*wave+.14*broken+.032*chop;
  reflectedWater=glassSky*(.08+.54*grazing)*mix(.87+.13*resolved*cos(b),.94+1.55*n.y,nearby)
    +vec3(1.,.79,.52)*sunGlint*sunPower*.58;
  if(coastLight.x>0.){
   // A broad reflected sky band falls away into darker water beneath the camera.
   float pink=coastLight.y;
   float facing=pow(max(0.,dot(ray,sunRay)),4.);
   float band=exp(-5.4*max(0.,ray.z));
   vec3 deep=mix(vec3(.026,.043,.045),vec3(.023,.021,.054),pink);
   vec3 edge=mix(vec3(.54,.51,.34),vec3(.35,.15,.25),pink);
   vec3 strip=mix(vec3(1.,.61,.24),vec3(1.,.24,.15),pink);
   vec3 seaSky=mix(deep,edge,band)+strip*facing*facing*(.08+.55*band);
   seaSky*=.93+.09*wave+.045*broken;
   seaSky+=strip*sunGlint*sunPower*.17;
   reflectedWater=mix(reflectedWater,seaSky,coastLight.x);
   diffuseColor.rgb*=1.-.84*coastLight.x;
  }
  if(night>.001){
   vec2 drift=mix(vec2(chop*.29+.27*sin(a),.44*cos(b)),n.xy*8.,nearby);
   float nearGlow=wearAt(pos+drift).b;
   float farGlow=wearAt(pos+drift-eye.xy*4.5).b;
   reflectedWater+=night*vec3(1.,.45,.16)*(nearGlow+.48*farGlow)*(.24+.53*wave+.11*chop);
  }
 }
 if((offshore||abs(surface-7.)<.1)&&localFreeze>0.){
  float drift=frostNoise(pos*vec2(.035,.12))-.5;
  float dust=smoothstep(.0,.94,coverage*(.96+.27*drift));
  vec3 ice=mix(vec3(.30,.46,.56),vec3(.69,.81,.92),dust);
  diffuseColor.rgb=mix(diffuseColor.rgb,ice*(1.+.082*drift),localFreeze);
  reflectedWater*=1.-localFreeze;
 }
 #if defined(NIGHTFALL) && !defined(SHOP_FRONT)
 if(fracture>0.){
   float cavity=smoothstep(.57,.84,fracture);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025,.079,.102),.74*cavity);
   reflectedWater*=1.-.78*cavity;
   diffuseColor.rgb*=1.-.46*smoothstep(.05,.19,fracture)*(1.-smoothstep(.22,.37,fracture));
   diffuseColor.rgb+=vec3(.42,.54,.67)*smoothstep(.31,.53,fracture)*(1.-cavity);
  }
  #endif
 #endif
 #ifndef NF_GROUND
 if(surface>5.5&&surface<6.5){
 vec2 p=vec2((pos.x+pos.y)*1.6,z*2.7);
 p.x+=.5*floor(p.y+.5);
 diffuseColor.rgb*=.66+.63*hash2(floor(p+.5))+.28*max(seam(p.x),seam(p.y));
 }
 if(abs(surface-5.)<.1)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.19,.055),season);
 #endif
 #if !defined(NF_GROUND) && !defined(NF_FACADE)
 bool broadleaf=abs(surface-8.)<.1&&roomSeed>=0.;
 #ifdef USE_INSTANCING
  if(abs(surface-45.)<.1&&roomSeed>.5)broadleaf=true;
 #endif
 if(broadleaf){
  if(leafCycle.x>.001){
   // Continuous world coordinates keep one crown from splitting into colour bands.
   vec2 twig=pos+z*vec2(.31,-.23);
   float grouping=frostNoise(pos*.048);
   float spray=frostNoise(twig*.57);
   float variety=.62*grouping+.38*frostNoise(pos*.155);
   #ifdef USE_INSTANCING
    variety=mix(variety,fract(roomSeed*17.),.48);
   #endif
   float ripen=smoothstep(.03,.94,leafCycle.x+.36*(variety-.57)+.27*(spray-.5));
   vec3 tint=mix(vec3(.16,.18,.039),vec3(.62,.35,.048),smoothstep(.2,.52,variety));
   tint=mix(tint,vec3(.47,.135,.029),smoothstep(.51,.81,variety));
   float grain=(frostNoise(twig*3.)-.5)*(1.-smoothstep(.07,.45,length(fwidth(pos))));
   tint*=.72+.44*spray+.32*grain+.13*roofNormal.z;
   diffuseColor.rgb=mix(diffuseColor.rgb,tint,.95*ripen);
  }
  if(leafCycle.y>.001 && (leafCycle.y>=1.||frostNoise(pos*3.1+z*.91)<leafCycle.y))discard;
 }
 if(dayContrast>0. && (abs(surface-8.)<.1||abs(surface-45.)<.1)){
  vec2 crown=pos+z*.37;
  float mottling=frostNoise(crown*.86)-.5;
  #ifndef USE_INSTANCING
   if(abs(surface-45.)<.1){
    // Offset two crown layers in world metres. Taper the relief with
    // pixel footprint so the aerial pattern dissolves into the horizon.
    vec2 p=mat2(.177,.083,-.083,.177)*(pos+z*vec2(.17,.08));
    float detail=1.-smoothstep(.11,.47,length(fwidth(p)));
    if(detail>0.){
     vec2 b=p+.49;
     vec2 jitter=vec2(mottling,-mottling)*.36;vec2 q=fract(p)-.5+jitter;
     vec2 w=fract(b)-.5-jitter.yx;
     vec2 grad=dot(q,q)<dot(w,w)?q:w;
     float tip=1.-smoothstep(.01,.27,dot(grad,grad)-.064*mottling);
     float sunlit=dot(grad,mat2(.905,.425,-.425,.905)*sunRay.xy);
     float relief=.34+.92*tip+.45*sunlit*min(1.,sunPower);
     diffuseColor.rgb*=mix(vec3(1.),vec3(1.09,1.05,.94)*relief,detail);
    }
   }
  #endif
  diffuseColor.rgb*=mix(vec3(1.),vec3(.69,.78,.72)*(1.+.55*mottling),dayContrast);
 }
 #endif
 #ifdef NIGHTFALL
 // An analytically filtered row of windows per storey. Fade towards
 // the area average as a pane becomes smaller than a screen pixel.
 float distantLamp=0.;
 #ifndef NF_GROUND
 if(surface>79.5&&surface<81.5){
  bool hall=surface>80.5;
  vec2 rim=vec2(.5,hall?.68:.53);
  vec2 halfPane=hall?vec2(.36,.085):vec2(.225,.227);
  vec2 pitch=max(fwidth(openingUV),vec2(.009));
  vec2 aperture=vec2(1.)-smoothstep(halfPane-.52*pitch,halfPane+.52*pitch,abs(fract(openingUV)-rim));
  vec2 pane=mix(aperture,halfPane*2.,smoothstep(vec2(.44),vec2(1.),pitch));
  // Quantise the building seed BEFORE hashing. A one-ulp interpolation
  // difference otherwise flips an entire room during a moving shot.
  float room=floor(roomSeed*255.+.5);
  float lit=hash2(floor(openingUV)+vec2(room,room*3.));
  float unresolved=smoothstep(.35,1.1,max(pitch.x,pitch.y));
  float glass=pane.x*pane.y*step(.0001,openingUV.x)*step(.0,openingUV.y);
  // Below a pixel per window show the building's average light level.
  // Keep different buildings distinct even in the far field.
  float share=clamp(homeShare*(.68+.64*fract(room*.618034)),.0,1.);
  distantLamp=glass*mix(smoothstep(lit-.04,lit+.04,homeShare),share,unresolved)*(hall?.19:.36);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.078,.103,.119)*(.53+.58*lit),glass);
  diffuseColor.rgb*=.72+.28*smoothstep(-.03,.3,openingUV.y);
 }
 #endif
 #endif
 if(surface>=20.&&surface<=26.){
  float frame=frameMask(surface);
  vec3 pane=diffuseColor.rgb*(.62+.42*openingUV.y);
  if(surface>25.5)pane=vec3(.29,.30,.32);
  else if(surface>24.5&&openingUV.y<.36)pane=vec3(.18,.079,.047);
  else {
   float curtain=smoothstep(.22,.37,abs(openingUV.x-.5));
   pane=mix(pane,vec3(.52,.46,.39),curtain*.36);
   pane+=glassSky*.085;
  }
  diffuseColor.rgb=mix(pane,surface>=24.?vec3(.14,.125,.11):vec3(.74,.705,.62),frame);
 }
 float mask=0.;
 if(coverage>0. && slope>.22){
  float spread=1.;
  if(coverage<.999){
   // A translucent base coat stays visible between wind-deposited
   // pockets. Larger, softer drifts also keep oblique roofs legible.
   float threshold=snowField(pos*.63);
   float softness=.115+min(.16,.18*length(fwidth(pos)));
   float drift=smoothstep(threshold-softness,threshold+softness,coverage);
   spread=mix(coverage,drift,.46);
  }
  mask=smoothstep(.22,.85,slope)*spread;
 }
 #ifndef NF_FACADE
 if((abs(surface-8.)<.1||abs(surface-45.)<.1) && coverage>0.){
  float clump=frostNoise(pos*.95+z*.46);
  float exposed=roofNormal.z+.43*(clump-.5);
  float dust=smoothstep(.0,.32,coverage-.78*snowField(pos+z*.27));
  mask=smoothstep(.13,.74,exposed)*mix(coverage,dust,.65+.35*smoothstep(.78,1.,coverage));
 }
 // Traffic clears the running surfaces but leaves dusty ties and packed ballast.
 if(surface>60.5&&surface<63.5&&coverage>0.){
  float dust=frostNoise(pos*.74);
  if(surface>61.5&&surface<62.5){
   mask=0.;
   diffuseColor.rgb*=1.-.77*coverage;
  }else mask*=surface<61.5?.14+.21*dust:.50+.32*dust;
 }
 #endif
 mask*=smoothstep(0.,.16,coverage);
 // The impact exposes dark concrete and scatters most of the snow.
 if(abs(surface-92.)<.1)mask*=.22;
 vec3 snowTint=vec3(.88,.93,1.);
 #ifndef NF_FACADE
 if(mask>0. && (abs(surface-4.)<.1||abs(surface-14.)<.1||(surface>40.5&&surface<44.5))){
  float grit=frostNoise(pos*3.2);
  vec2 wear=wearAt(pos+.09*(grit-.5)).rg;
  snowTint*=1.-wear.r*(.14+.06*grit)-wear.g*(.19+.09*grit);
  // Packed lane troughs retain grey snow between the darker tyre tracks.
  float rut=wear.r*wear.g;
  snowTint*=1.-.09*rut;
  mask*=1.-.14*wear.r-.11*wear.g-rut*(.13+.09*grit);
 }
 #if defined(NIGHTFALL) && !defined(SHOP_FRONT)
 // Excavation on a ground patch shares the standard city's material.
 // Vary the exposed rim in the soil instead of switching whole faces.
 if(vColor.b>1.001&&(abs(surface-4.)<.1||abs(surface-14.)<.1)){
  float cut=vColor.b-1.;
  float grit=frostNoise(pos*1.6)*.69+frostNoise(pos*.44)*.31;
  vec2 scar=openingUV;
  float grain=mix(hash2(floor(pos*7.)),.5,smoothstep(.13,.5,length(fwidth(pos))));
  float paved=smoothstep(-.049,.049,scar.y);
  scar.y=max(0.,abs(scar.y)-.05);
  float soil=smoothstep(.035,.78,cut*(1.+(grit-.5)*.85)+scar.y*(grain-.4)*.26);
  vec3 tone=mix(vec3(.048,.029,.019),vec3(.211,.132,.072),grit);
  tone=mix(tone,vec3(.88,.81,.76)*(.024+.105*grit),paved);
  tone*=1.-.78*scar.x;
  tone*=.88+.20*grain+.55*scar.y*grain;
  diffuseColor.rgb=mix(diffuseColor.rgb,tone,soil);
  diffuseColor.rgb*=1.-.53*scar.y*smoothstep(.76,.92,grain);
  mask*=1.-.97*soil;
  skyAccess*=1.-.37*scar.x;
 }
 #endif
 ${individualTrees?`
 if(!offshore&&(abs(surface-4.)<.1||abs(surface-14.)<.1)){
  vec2 rootCell=clamp(regionUV*vec2(1800.,1040.),vec2(0.),vec2(1800.,1040.));
  float floorMask=texture2D(groundAO,(rootCell+vec2(.5,${gh+1}.5))/vec2(${gw}.0,${ah}.0)).r;
  float floorShade=smoothstep(.03,.81,floorMask);
  // A hint of regeneration and moss, also in the gaps between crowns.
  // Leave the actual road paint and the field markings readable.
  float fleck=frostNoise(pos*.32);
  float veil=floorShade*clamp(.65+.47*fleck,0.,1.);
  vec3 moss=mix(vec3(.064,.094,.035),vec3(.118,.164,.060),fleck);
  diffuseColor.rgb=mix(diffuseColor.rgb,moss,veil*.66);
  skyAccess*=1.-veil*.36;
  snowTint*=1.-veil*.115;
 }`:''}
 #endif
 if(!offshore&&abs(surface-7.)>.1)diffuseColor.rgb=mix(diffuseColor.rgb,snowTint,mask);
 `).replace('#include <aomap_fragment>',`#include <aomap_fragment>
 // On large flat caps a dark parapet sample spans the entire triangle.
 // Snow fills these creases. Keep directional shadows from taller wings.

 if(abs(surface-2.)<.1)skyAccess=mix(skyAccess,1.,.90*mask*smoothstep(.97,.999,slope));
 reflectedLight.indirectDiffuse*=skyAccess;
 // Warm vertical faces only where the shadowed direct sun reaches them.
 reflectedLight.directDiffuse*=1.+goldenLight*(1.-smoothstep(.05,.55,slope))*.115;
 // Reuse shadowed Lambert irradiance for a broad painted-metal glint.
 #ifndef NF_GROUND
 if(roofSheen>.5 && abs(surface-2.)<.1 && slope>.35 && mask<1.){
  vec3 nRoof=normalize(roofNormal)*sign(roofNormal.z);
  vec3 eyeRoof=normalize(cameraPosition-worldP);
  vec3 bounce=reflect(-eyeRoof,nRoof);
  float grazingRoof=1.-clamp(dot(nRoof,eyeRoof),0.,1.);
  float metal=1.-.86*smoothstep(1.25,1.8,diffuseColor.r/max(.01,diffuseColor.g));
  float shine=clamp(dot(bounce,sunRay),0.,1.);
  float broad=pow(shine,16.);
  float glint=broad*(.3+.7*broad*broad*broad);
  vec3 incident=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.012));
  vec3 sheen=airColor*(.018+.09*grazingRoof*grazingRoof*grazingRoof)*smoothstep(-.1,.2,bounce.z);
  sheen*=1.-.48*dayContrast;
  sheen+=incident*((.42+.18*dayContrast)*glint/max(.18,dot(nRoof,sunRay)));
  reflectedLight.directDiffuse+=sheen*metal*(1.-mask)*visibilityAO;
 }
 #endif
 `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 #ifndef NF_FACADE
 if(night>.001 && (abs(surface-4.)<.1||abs(surface-14.)<.1||(surface>40.5&&surface<44.5))){
  float poolLight=wearAt(worldP.xy).b;
  // The gunship stays in a tight orbit. Its ice mask occupies the sixteenth
  // texture unit used for crossfading distant lamp pools in the city demo.
  #if !defined(SHOP_FRONT) && !defined(NIGHTFALL)
  if(poolBlend<1.){
   vec2 oldUV=(worldP.xy-previousCenter)/1408.;
   float oldLight=texture2D(previousWear,oldUV+.5).b*(1.-smoothstep(.32,.49,max(abs(oldUV.x),abs(oldUV.y))));
   poolLight=mix(oldLight,poolLight,smoothstep(0.,1.,poolBlend));
  }
  #endif
  poolLight*=1.-smoothstep(115.,435.,distance(cameraPosition,worldP.xyz));
  totalEmissiveRadiance+=mix(vec3(1.,.52,.17),vec3(1.1,.29,.035),sodiumAt(worldP.xy))*poolLight*night*(.71+.34*coverage);
 }
 #endif
 if(night>.001){
  if(abs(surface-76.)<.1)totalEmissiveRadiance+=.7*night*vec3(2.4,2.55,2.7);
  #ifndef NF_FACADE
  if((abs(surface-14.)<.1||abs(surface-4.)<.1)&&vColor.r<1.){
   // The baked red mask is the light footprint of the four stadium masts.
   // Preserve it at full power and dim predominantly the affected corner.
   vec2 local=mat2(.99756,-.06976,.06976,.99756)*(pos-vec2(-432.,-782.));
   vec2 w=clamp(.5+local/vec2(165.,112.),vec2(.17),vec2(.83));
   float spill=mix(mix(fieldLamps.x,fieldLamps.y,w.y),mix(fieldLamps.z,fieldLamps.w,w.y),w.x);
   totalEmissiveRadiance+=night*(1.-vColor.r)*spill*(.016+.72*diffuseColor.rgb)*vec3(.92,.98,1.);
  }
  #endif
  // Warm scalloped facade washes on civic, university and retail frontages.
  if(surface<.1&&slope<.3){
   float civic=max(1.-smoothstep(27.,48.,length(pos-vec2(-379.,67.))),
                   1.-smoothstep(33.,55.,length(pos-vec2(-518.,-210.))));
   civic=max(civic,1.-smoothstep(39.,63.,length(pos-vec2(-906.,304.))));
   float retail=max(1.-smoothstep(64.,95.,length(pos-vec2(234.,520.))),
                    1.-smoothstep(55.,84.,length(pos-vec2(-283.,502.))));
   if(civic+retail>0.){
    float pool=.38+.62*pow(.5+.5*cos(dot(pos,vec2(-roofNormal.y,roofNormal.x))*.68),2.);
    totalEmissiveRadiance+=night*pool*(.025+diffuseColor.rgb)*(.48*civic*vec3(1.,.68,.37)+.33*retail*vec3(.8,.88,1.));
   }
  }
 }
 #ifdef NIGHTFALL
 totalEmissiveRadiance+=vec3(1.,.61,.26)*distantLamp*night;
 #endif
 totalEmissiveRadiance+=reflectedWater;
 float code=floor(roomSeed*65535.+.5);
 float stableSeed=floor(code/256.)/255.;
 float occupied=smoothstep(.35,.44,stableSeed);
 if(night>.001&&(abs(surface-1.)<.1||(surface>19.5&&surface<23.5))){
  float rankByte=mod(code,256.);
  if(rankByte>.5){
   float rank=(rankByte-.5)/255.;
   occupied=smoothstep(rank-.012,rank+.012,homeShare);
  }
 }
 float level=mix(.035,.38+.77*fract(stableSeed*17.),occupied);
 vec3 lamp=mix(vec3(1.,.45,.14),vec3(.95,.83,.62),fract(stableSeed*7.))*level;
 if(surface>19.5&&surface<25.5&&night>.001){
  float opening=1.-frameMask(surface);
  if(surface>24.5&&openingUV.y<.36)opening=0.;
  totalEmissiveRadiance+=lamp*opening*night*(.4+.59*openingUV.y);
 }
 if(abs(surface-1.)<.1){
  vec3 eye=normalize(cameraPosition-worldP);
  float grazing=1.-clamp(abs(dot(eye,normalize(roofNormal))),0.,1.);
  float skyMix=smoothstep(-.55,.18,-eye.z);
  vec3 reflection=mix(vec3(.115,.131,.135),glassSky*.31,skyMix);
  totalEmissiveRadiance+=mix(reflection*(1.+.58*grazing*grazing),lamp,night);
 }`).replace('#include <fog_fragment>',`#include <fog_fragment>
 // Fade to the exact lower hemisphere colour even when weather haze is disabled.
 vec2 q=worldP.xy-vec2(-500.,200.);
 vec2 r=abs(q)/vec2(9100.,7550.);
 float outside=length(r*r);
 float rim=smoothstep(.35,.98,outside);
 float aerial=smoothstep(3400.,9100.,length(worldP.xy-cameraPosition.xy));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(airColor,1.)).rgb,max(rim,aerial));`)
 if(gunshipRequested){
  s.uniforms.impactLights=impactLights;s.uniforms.rescueLight=rescueLight
  s.uniforms.iceMask=iceMask;s.uniforms.iceDomain=iceDomain
  s.uniforms.sensorBand=sensorBand
  s.fragmentShader='#define NIGHTFALL\nuniform sampler2D iceMask; uniform float sensorBand; uniform vec3 iceDomain;\n'+s.fragmentShader
  s.fragmentShader='uniform vec4 impactLights[4],rescueLight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   // Thermal contrast is material-dependent. Snow, open water and masonry
   // retain different signatures in the dark.
   if(sensorBand>.5&&sensorBand<2.5){
    float visual=sqrt(clamp(dot(outgoingLight,vec3(.21,.72,.07)),0.,1.));
    float baseHeat=.046+visual*(.104-.08*coverage);
    float shape=.61+.34*abs(roofNormal.z)+.14*dot(roofNormal,vec3(.63,.42,.13));
    float heat=baseHeat*shape;
    if(abs(surface-4.)<.1||abs(surface-14.)<.1)heat*=.68-.24*coverage;
    if(offshore||abs(surface-7.)<.1)heat=.112-.081*localFreeze+.007*visual;
    if(abs(surface-2.)<.1||abs(surface-3.)<.1)heat+=.017;
    if(surface>19.5&&surface<26.5)heat+=.039;
    outgoingLight=vec3(heat)+min(outgoingLight*.077,vec3(.066));
   }
   #ifndef SHOP_FRONT
   // The edge of a fresh break catches the light in night vision even
   // when the moon is down. Open water remains dark inside it.
   if(sensorBand>2.5&&fracture>.05){
    float lip=smoothstep(.18,.37,fracture)*(1.-smoothstep(.51,.81,fracture));
    outgoingLight+=vec3(.11)*lip*(.36+.64*night);
   }
   #endif
   if(rescueLight.w>.001&&(sensorBand<.5||sensorBand>2.5)){
    vec3 lightDir=rescueLight.xyz-worldP;
    float fall=max(0.,1.-dot(lightDir,lightDir)*.000108);
    if(fall>0.){
     float facing=max(0.,dot(roofNormal,normalize(lightDir+vec3(.001))));
     outgoingLight+=vec3(1.,.54,.21)*rescueLight.w*fall*fall*(.26+.85*facing)*(diffuseColor.rgb+.075);
    }
   }
   // In a quiet frame the four empty slots share the same early out.
   // Preserve the full falloff for occupied slots, even during overlapping hits.
   float peakFlash=max(max(impactLights[0].w,impactLights[1].w),max(impactLights[2].w,impactLights[3].w));
   if(peakFlash>=.002){
    for(int i=0;i<4;i++){
     vec4 flash=impactLights[i];
     if(flash.w<.002)continue;
     vec3 d=flash.xyz-worldP;
     float f=max(0.,1.-dot(d,d)/max(5.,flash.w*flash.w*73.+flash.w*17.));
     if(f>0.)outgoingLight+=flash.w*f*f*vec3(1.,.345,.07)*(.37+.63*abs(dot(normalize(roofNormal),normalize(d+vec3(.001)))));
    }
   }
   #include <opaque_fragment>`)
 }
}
// Optional game callbacks for details drawn outside their parent mesh.
const gameAttachments=gunshipRequested?new Map():null
const bindAttachment=gameAttachments?(key,update)=>{
 const id=String(key)
 if(!gameAttachments.has(id))gameAttachments.set(id,[])
 gameAttachments.get(id).push(update)
}:null
// Roof caps and ploughed drifts use separate Lambert materials. Keep their
// visible albedo out of both thermal palettes while retaining shaded relief.
function patchWinterSurface(shader){
 shade.patch(shader)
 if(!sensorBand)return
 shader.uniforms.sensorBand=sensorBand
 shader.fragmentShader='uniform float sensorBand;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  if(sensorBand>.5&&sensorBand<2.5){
   float snowLight=clamp(dot(outgoingLight,vec3(.21,.72,.07)),0.,1.);
   outgoingLight=vec3(.044+.026*sqrt(snowLight));
  }
  #include <opaque_fragment>`)
}
const winterPack=winterLayer(scene,uniforms.coverage,patchWinterSurface,bindAttachment)
const buildings=[],regionalTiles=[]
const terrainBounds=[],groundFrustum=new T.Frustum(),groundMatrix=new T.Matrix4()
// Collapse alternate horizontal edges only inside complete grid fans.
// This preserves winding and all border samples, including inset seams.
function distantGround(g,counts){
 const {position:p,bakedAO:ao}=g.attributes,src=g.index.array
 const start=g.drawRange.start,end=Math.min(src.length,start+g.drawRange.count)
 for(let i=start;i<end;i++)counts[src[i]]++
 const dst=new src.constructor(end-start)
 let n=0
 function vertex(k){
  if(!(k&1)||counts[k]!==6||k+1>=p.count)return k
  const i=3*k,v=p.array,step=v[i+3]-v[i]
  if((step!==4&&step!==2)||v[i]-v[i-3]!==step||
     v[i+1]!==v[i-2]||v[i+1]!==v[i+4]||ao.getX(k)<.999||g.attributes.color.getX(k)<1||g.attributes.color.getY(k)<1)return k
  if(Math.abs(v[i+2]*2-v[i-1]-v[i+5])>.28)return k
  return k-1
 }
 for(let i=start;i<end;i+=3){
  const a=vertex(src[i]),b=vertex(src[i+1]),c=vertex(src[i+2])
  if(a===b||b===c||a===c)continue
  dst[n++]=a;dst[n++]=b;dst[n++]=c
 }
 for(let i=start;i<end;i++)counts[src[i]]=0
 if(n>.94*(end-start))return
 const far=new T.BufferGeometry()
 for(const [name,a] of Object.entries(g.attributes))far.setAttribute(name,a)
 far.setIndex(new T.BufferAttribute(dst.slice(0,n),1))
 far.boundingBox=g.boundingBox;far.boundingSphere=g.boundingSphere
 return far
}


const terrainQueue=[]
let fanCounts=new Uint8Array(0)
function prepareTerrain(){
 const stop=performance.now()+1.5
 while(terrainQueue.length){
  const m=terrainQueue.pop(),g=m.geometry
  // A cut swaps a few index triples. Never cache those as the intact LOD.
  if(m.craterSurface)continue
  if(fanCounts.length<g.attributes.position.count)fanCounts=new Uint8Array(g.attributes.position.count)
  const far=distantGround(g,fanCounts)
  if(far){m.fullGround=g;m.farGround=far}
  if(performance.now()>stop)break
 }
 if(terrainQueue.length)setTimeout(prepareTerrain,16)
 else fanCounts=null
}
function trackGround(m){
 const g=m.geometry
 if(!g.boundingBox){g.computeBoundingBox();g.boundingBox.expandByScalar(1)}
 m.renderOrder=1
 terrainBounds.push(m)
 if(g.index&&(g.attributes.kind.getX(0)===4||g.parameters?.widthSegments===150))terrainQueue.push(m)
}
function cullGround(close){
 beginSight?.(close)
 camera.updateMatrixWorld()
 groundFrustum.setFromProjectionMatrix(groundMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 for(const m of terrainBounds){
  if(m.userData.regional&&!m.visible)continue
  m.visible=groundFrustum.intersectsBox(m.geometry.boundingBox)
  if(m.visible&&m.farGround){
   const cutoff=m.geometry===m.fullGround?1050:905
   m.geometry=!m.craterSurface&&m.geometry.boundingBox.distanceToPoint(camera.position)>cutoff?m.farGround:m.fullGround
  }
 }
}
const interiors=shopMaterial(mat)
const beginSight=gunshipRequested?window.Nightfall.culling(renderer,scene,camera,groundFrustum,mat,interiors):null
let pondJet
const marinaSeasons=[]
// Static batches share vertex buffers. Each view of the index has its own
// bounds so the main camera and shadow camera can cull independently.
function spatialParts(g,step){
 const p=g.attributes.position.array,src=g.index?.array,n=src?.length??p.length/3
 const groups=new Map(),index=new Uint32Array(n)
 for(let i=0;i<n;i+=3){
  const k=3*(src?src[i]:i)
  const id=Math.floor(p[k]/step)*65536+Math.floor(p[k+1]/step)
  let a=groups.get(id)
  if(!a){a=[];groups.set(id,a)}
  a.push(i)
 }
 const parts=[]
 let cursor=0
 const v=new T.Vector3()
 for(const a of groups.values()){
  const start=cursor,box=new T.Box3()
  for(const i of a)for(let k=i;k<i+3;k++){
   const j=src?src[k]:k
   index[cursor++]=j
   box.expandByPoint(v.fromArray(p,3*j))
  }
  const part=new T.BufferGeometry()
  for(const [name,attr] of Object.entries(g.attributes))part.setAttribute(name,attr)
  part.setDrawRange(start,cursor-start)
  part.boundingBox=box.expandByScalar(1)
  part.boundingSphere=box.getBoundingSphere(new T.Sphere())
  parts.push(part)
 }
 const shared=new T.BufferAttribute(index,1)
 for(const part of parts)part.setIndex(shared)
 return parts
}
let cargoMaterial
function addObject(geometry,data){
 if(data.boatEnds){
  const ends=data.boatEnds,total=ends.length-1
  const keep=Math.min(total,1+Math.floor(Math.random()*5))
  marinaSeasons.push(ice=>{
   const count=keep+Math.round((total-keep)*(1-T.MathUtils.smoothstep(ice,0,.91)))
   if(geometry.drawRange.count===ends[count])return
   geometry.setDrawRange(0,ends[count])
   renderer.shadowMap.needsUpdate=true
  })
 }
 let material=harbourMaterial(mat,data)
 if(data.freight?.length&&geometry.hasAttribute('uv')&&gunshipRequested){
  if(!cargoMaterial){
   cargoMaterial=mat.clone()
   // The city shader already uses 16 samplers. Freight batches have no site pavement.
   const skin=Nightfall.stagedMap('29-freight/operational')
   cargoMaterial.onBeforeCompile=s=>{
    mat.onBeforeCompile(s)
    s.uniforms.site={value:skin}
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
     if(openingUV.x>=0.) diffuseColor.rgb*=texture2D(site,openingUV).rgb;
    `)
   }
  }
  material=cargoMaterial
 }
 let visibility
 if(data.id){
  winterPack.collect(geometry,data)
  if(clockDials.length||eastSigns.length){
   const heights=data.outline.map(([x,y])=>elevation(x,y)).sort((a,b)=>a-b)
   const base=heights[Math.floor(heights.length/2)]
   for(const [p,angle,width] of eastSigns.splice(0)){
    const sign=new T.Mesh(new T.PlaneGeometry(width,width*.285),signInk)
    sign.rotation.order='ZXY'
    sign.rotation.z=angle
    sign.rotation.x=pi/2
    sign.position.set(p[0],p[1],p[2]+base)
    scene.add(sign)
    bindAttachment?.(data.id,loss=>{
     sign.userData.lost=loss>=1;sign.visible=!sign.userData.lost
    })
    shopSigns.push(sign)
   }
   for(const dial of clockDials.splice(0))towerFaces.push(Object.assign((u,v,d)=>{
    const p=dial(u,v,d)
    p[2]+=base
    return p
   },{owner:data.id}))
  }
  const key=prepareAO(geometry,aoDensity(data.id)),entry=buildingAO[data.id]
  if(entry&&entry[0]===key){
   const [,offset,count]=entry
   if(count===geometry.attributes.position.count)
    visibility=vertexPixels.subarray(offset,offset+count)
  }
  if(attachPanes(geometry,data.id))material=interiors
  if(!visibility)console.warn('Rebake AO for',data.label)
 }
 if(data.site||data.id||data.label==='Trees'||data.label==='Kauppatori lamps')seatObject(geometry,data)
 if(data.streamAO){
  const [hash,encoded]=data.streamAO
  if(hash===regionalHash(geometry)){
   const raw=atob(encoded)
   if(raw.length===geometry.attributes.position.count){
    visibility=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++)visibility[i]=raw.charCodeAt(i)
   }
  }
 }else if(data.bake){
  const entry=districtAO[data.bake]
  // A stale or engine-dependent mesh must never prevent other tiles loading.
  if(entry&&entry[1]===geometry.attributes.position.count&&entry[0]+entry[1]<=regionalPixels.length&&entry[2]===regionalHash(geometry)){
   visibility=regionalPixels.subarray(entry[0],entry[0]+entry[1])
   if(data.bridge){
    // Opaque triangle tracing underestimates skylight inside leaf clusters.
    const kinds=geometry.attributes.kind
    for(let i=0;i<visibility.length;i++)if(kinds.getX(i)===8)visibility[i]=Math.max(164,visibility[i])
   }
  }else console.warn('Skipping mismatched regional AO',data.bake)
 }
 if(!geometry.attributes.bakedAO)geometry.setAttribute('bakedAO',new T.BufferAttribute(visibility||new Uint8Array(geometry.attributes.position.count).fill(255),1,true))
 if(data.id===128190370||data.id===128246361){
  const heights=data.outline.map(([x,y])=>elevation(x,y)).sort((a,b)=>a-b)
  material=monumentMaterial(material,data.id===128190370,heights[Math.floor(heights.length/2)])
 }else if(data.id||data.openings)occupiedRooms(geometry,data.openings)
 if(data.label==='Trees'||data.label==='Ground'&&geometry.attributes.position.count>100000){
  for(const part of spatialParts(geometry,data.label==='Trees'?300:240)){
   const tile=new T.Mesh(part,material)
   tile.receiveShadow=true;tile.castShadow=data.label==='Trees'
   if(gunshipRequested)tile.matrixAutoUpdate=false
   tile.name=data.label;tile.userData=data;scene.add(tile)
   if(data.label==='Ground')trackGround(tile)
  }
  return
 }
 const mesh=new T.Mesh(geometry,material)
 mesh.name=data.label;mesh.userData=data
 if(gunshipRequested&&(data.label==='Ground'||data.label==='Woodland'||data.id||data.regional))mesh.matrixAutoUpdate=false
 if(data.label==='Ground')trackGround(mesh)
 if(data.pondJet)pondJet=mesh
 mesh.receiveShadow=true;mesh.castShadow=data.label!=='Ground'
 if(data.id||data.landmark)buildings.push(mesh)
 if(data.regional){
  geometry.computeBoundingSphere();regionalTiles.push(mesh)
  if(data.label==='Woodland'){
   if(individualTrees){mesh.castShadow=false;mesh.receiveShadow=false}
   const b=geometry.boundingSphere
   if(b.center.distanceTo(sun.target.position)<b.radius+520)renderer.shadowMap.needsUpdate=true
  }
 }
 scene.add(mesh)
 game?.track(mesh)
 return mesh
}
const shopSigns=[],letters=document.createElement('canvas')
letters.width=512;letters.height=146
const ink=letters.getContext('2d')
ink.textAlign='center';ink.fillStyle='#542631'
ink.font='bold 27px Georgia';ink.fillText('WANHAN RAUMAN',256,29)
ink.font='bold 94px Georgia';ink.fillText('KaffeBar',256,111)
ink.font='22px Georgia';ink.fillText('KUNINKAANKATU 27',256,139)
const signTexture=new T.CanvasTexture(letters)
signTexture.colorSpace=T.SRGBColorSpace
const signInk=new T.MeshLambertMaterial({map:signTexture,transparent:true,depthWrite:false})
const towerFaces=[]
// Allow input and preview paints between batches of buildings.
const yieldInput=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0))
let slice=performance.now()
let thermalWoods=null
const getWoods=()=>gunshipRequested?(thermalWoods??=window.Nightfall.woods(sensorBand)):null
const groves=individualTrees?window.Nightfall.groves({scene,renderer,shade,uniforms,display,cover:getWoods(),impactLights,rescueLight,sensorBand,elevation}):null
for(const step of worldSteps(addObject,undefined,groves?.city,gunshipRequested)){
 if(performance.now()-slice>24){await yieldInput();slice=performance.now()}
}
await yieldInput()
// Downtown meshes already use world coordinates. Keep individual raycast
// targets, sharing their vertex storage with small spatial render batches.
function* batchDowntown(){
 const cells=new Map()
 for(const mesh of buildings){
  const g=mesh.geometry,m=mesh.material,d=mesh.userData
  if(!d.id||d.regional||d.landmark||d.boatEnds||mesh.parent!==scene||
     (m!==mat&&m!==interiors)||!g.index||g.drawRange.count!==Infinity)continue
  g.computeBoundingSphere()
  const {x,y}=g.boundingSphere.center
  const key=[m.id,Math.floor(x/42),Math.floor(y/42),...Object.keys(g.attributes)].join(':')
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push(mesh)
 }
 for(const group of cells.values()){
  if(group.length<2)continue
  const first=group[0],merged=new T.BufferGeometry()
  const n=group.reduce((sum,o)=>sum+o.geometry.attributes.position.count,0)
  const Index=n<65535?Uint16Array:Uint32Array
  const indices=new Index(group.reduce((sum,o)=>sum+o.geometry.index.count,0))
  let vertex=0,offset=0
  for(const {geometry:g} of group){
   for(const i of g.index.array)indices[offset++]=vertex+i
   vertex+=g.attributes.position.count
  }
  merged.setIndex(new T.BufferAttribute(indices,1))
  for(const [name,attr] of Object.entries(first.geometry.attributes)){
   const values=new attr.array.constructor(n*attr.itemSize)
   let cursor=0
   for(const {geometry:g} of group){
    const a=g.attributes[name],end=cursor+a.array.length
    values.set(a.array,cursor)
    a.array=values.subarray(cursor,end)
    cursor=end
   }
   merged.setAttribute(name,new T.BufferAttribute(values,attr.itemSize,attr.normalized))
  }
  const tile=new T.Mesh(merged,first.material)
  tile.castShadow=tile.receiveShadow=true
  if(gunshipRequested)tile.matrixAutoUpdate=false
  tile.name='Old Rauma block'
  if(gunshipRequested){
   let end=0,lastIndex=0
   tile.userData.structures=group.map(o=>[String(o.userData.id),end+=o.geometry.attributes.position.count,lastIndex+=o.geometry.index.count])
  }
  scene.remove(...group)
  scene.add(tile)
  yield
 }
}
for(const step of batchDowntown()){
 if(performance.now()-slice>10){await yieldInput();slice=performance.now()}
}

// One shared hand mesh, including the small pale dial on the old station.
const stationFrame=frame(-1027.3,411.45,16.45)
const stationDatum=elevation(-1027.3,411.45)
towerFaces.push(Object.assign((u,v,d)=>stationFrame(11+.327*u,-8.38-d,stationDatum+3.56+.327*v),{owner:123041165}))
const handGeometry=new T.BufferGeometry()
const handPoints=new T.BufferAttribute(new Float32Array(towerFaces.length*2*6*3),3)
handGeometry.setAttribute('position',handPoints)
const handColors=new T.Float32BufferAttribute(new Float32Array(handPoints.count*3),3)
for(let i=0;i<handPoints.count;i++){
 const c=new T.Color(i<handPoints.count-12?0xffdc8c:0x282320)
 handColors.setXYZ(i,c.r,c.g,c.b)
}
handGeometry.setAttribute('color',handColors)
const hands=new T.Mesh(handGeometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
scene.add(hands)
let previousMinute=-1
if(bindAttachment)for(const dial of towerFaces)bindAttachment(dial.owner,loss=>{
 if(!!dial.lost===(loss>=1))return
 dial.lost=loss>=1
 const minutes=previousMinute;previousMinute=-1
 if(minutes>=0)setTowerTime(minutes)
})
function setTowerTime(minutes){
 if(minutes===previousMinute)return
 previousMinute=minutes
 let cursor=0
 for(const dial of towerFaces){
  if(dial.lost){
   for(let j=0;j<12;j++)handPoints.setXYZ(cursor++,0,0,0)
   continue
  }
  function hand(angle,length,width,depth){
   const x=sin(angle),y=cos(angle)
   const p=(s,w)=>dial(s*x+w*y,s*y-w*x,depth)
   const a=p(-.14,-width),b=p(-.14,width),c=p(length,width*.35),d=p(length,-width*.35)
   for(const q of [a,b,c,a,c,d])handPoints.setXYZ(cursor++,...q)
  }
  hand(2*pi*(minutes%720)/720,.82,.087,0)
  hand(2*pi*(minutes%60)/60,1.17,.055,.014)
 }
 handPoints.needsUpdate=true
 handGeometry.computeBoundingSphere()
}
const snowDepth=winterPack.finish()
const preciseSnow=gunshipRequested&&new URLSearchParams(location.search).get('snowDetail')==='full'
await yieldInput()
addObject(terrainMesh(),{label:'Ground'})
await yieldInput()
buildCanal(addObject)
extendLandscape(relief.image,addObject)
const offshoreView=westernIslands(scene)
await yieldInput()
outerBuildings(addObject,fringeHouses,gunshipRequested)
buildRegion(addObject,groves?.city)
joinGroundLight(terrainBounds)
await yieldInput()
buildBridges(addObject,gunshipRequested)
// Four camera-facing shafts in one draw. Depth-tested against stands and trees.
const shafts=new T.BufferGeometry(),shaftStart=[],shaftEnd=[],shaftUV=[]
const parkedRows=[]
districtDetails(addObject,(a,b)=>{
 for(const [side,t] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
  shaftStart.push(...a);shaftEnd.push(...b);shaftUV.push(side,t)
 }
 return shaftUV.length/12-1
},parkedRows,gunshipRequested)
shafts.setAttribute('position',new T.Float32BufferAttribute(shaftStart,3))
shafts.setAttribute('aim',new T.Float32BufferAttribute(shaftEnd,3))
shafts.setAttribute('uv',new T.Float32BufferAttribute(shaftUV,2))
shafts.computeBoundingSphere()
shafts.boundingSphere.radius+=18
const fieldBeams=new T.Mesh(shafts,new T.ShaderMaterial({
 uniforms:{night:uniforms.night},transparent:true,depthWrite:false,side:T.DoubleSide,
 blending:T.AdditiveBlending,forceSinglePass:true,
 vertexShader:`
  attribute vec3 aim;
  varying vec2 beamUV;
  varying float fade;
  void main(){
   vec3 axis=normalize(aim-position),eye=cameraPosition-position;
   vec3 side=cross(axis,normalize(eye));
   float width=length(side);
   vec3 p=mix(position,aim,uv.y)+side/max(.001,width)*uv.x*mix(2.6,15.,uv.y);
   beamUV=uv;
   fade=smoothstep(.04,.44,width)*(1.-smoothstep(170.,420.,length(eye)));
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
 fragmentShader:`
  uniform float night;
  varying vec2 beamUV;
  varying float fade;
  void main(){
   float density=(1.-smoothstep(.0,1.,abs(beamUV.x)))*(1.-smoothstep(.05,1.,beamUV.y));
   gl_FragColor=vec4(.83,.91,1.,.092*night*fade*density);
  }`
}))
scene.add(fieldBeams)
const areaSigns=districtSigns(scene,bindAttachment)
shopSigns.push(areaSigns)
if(gunshipRequested){
 areaSigns.receiveShadow=true
 areaSigns.material.onBeforeCompile=s=>{
  shade.patch(s)
  s.uniforms.snowCover=uniforms.coverage;s.uniforms.sensorBand=sensorBand
  s.vertexShader='varying float roofPaint;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   roofPaint=step(.8,normal.z);`)
  s.fragmentShader='varying float roofPaint; uniform float sensorBand,snowCover;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   // Snow hides paint gradually on the curved roof. Vertical shop signs remain visible.
   if(roofPaint>.5){
    float dust=smoothstep(.04,.77,snowCover);
    if(dust>.989)discard;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.87,.91,.96),dust);
   }
   if(sensorBand>.5&&sensorBand<2.5)discard;`)
 }
}
const streetHardware=gunshipRequested?{batches:[],first:fixtures.length,shafts,fieldLamps:uniforms.fieldLamps.value}:null
roadsideLights(mesh=>{
 // Keep each pole's fixture ID, but avoid processing a 1.2 km bank of
 // lamps when the gunner is looking down a single street.
 const span=gunshipRequested?680:1200
 const cells=new Map(),m=new T.Matrix4()
 for(let i=0;i<mesh.count;i++){
  mesh.getMatrixAt(i,m)
  const key=Math.floor(m.elements[12]/span)*100+Math.floor(m.elements[13]/span)
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push(i)
 }
 for(const ids of cells.values()){
  const tile=new T.InstancedMesh(mesh.geometry,mesh.material,ids.length)
  ids.forEach((id,i)=>{mesh.getMatrixAt(id,m);tile.setMatrixAt(i,m)})
  if(gunshipRequested)tile.matrixAutoUpdate=false
  tile.name=mesh.name;scene.add(tile)
  if(streetHardware)streetHardware.batches.push([tile,Uint32Array.from(ids,id=>streetHardware.first+id)])
 }
})
const lanterns=lanternBatch(scene,uniforms.night,sensorBand)
// Seven old-town wall brackets are part of the building mesh.
if(bindAttachment)for(const [id,slot,power] of wallFixtures)bindAttachment(id,loss=>{
 const info=lanterns.geometry.attributes.info,level=loss>=.65?0:power
 if(info.getZ(slot*12)===Math.fround(level))return
 for(let j=slot*12;j<slot*12+12;j++)info.setZ(j,level)
 info.addUpdateRange(slot*36,36);info.needsUpdate=true
})
if(streetHardware)streetHardware.glow=lanterns
let refreshFringe=()=>{}
let refreshForest=()=>{}
const updateTiles=makeStreamer(scene,mat,addObject,regionalTiles,renderer,uniforms,parkedRows,gunshipRequested,gunshipRequested?m=>game?.vehicles.track(m):null,groves)
function loadSurroundings(){
 packed('forest').then(async stands=>{
  if(gunshipRequested)await gameScripts
  refreshFringe=fringeForest(scene,mat,stands,groves)
  refreshForest=woodlandMeshes(stands,addObject,scene,groves?.canopy||mat,getWoods())
  groves?.floorShade(groundTexture,gw,gh)
  blur.grove.value=mistField(stands)
  renderer.shadowMap.needsUpdate=true
 }).catch(console.warn)
 packed('broad').then(async broad=>{
  const [dw,dh]=groundSize
  for(let row=0;row<dh;row+=256){
   // Keep the previous row encoded until all deltas are reconstructed.
   const end=Math.min(dh,row+256)*dw
   for(let i=Math.max(dw,row*dw);i<end;i++)broad[i]+=broad[i-dw]
   await new Promise(requestAnimationFrame)
  }
  for(let i=0;i<broad.length;i++)broad[i]=255-2*broad[i]
  distantAO.dispose()
  broadReady=performance.now();distantAO.image={data:broad,width:dw,height:dh};distantAO.needsUpdate=true
 }).catch(console.warn)
}
const rainCount=14000,snowCount=rainCount*1.5
const particles=new T.BufferGeometry(),drops=new Float32Array(snowCount*3)
for(let i=0;i<drops.length;i++)drops[i]=Math.random()*160-80
particles.setAttribute('position',new T.BufferAttribute(drops,3))
const flakes=new T.Points(particles,new T.PointsMaterial({color:0xffffff,size:.17,transparent:true,opacity:.83,depthWrite:false}))
const driftTime={value:new T.Vector3()},snowfall={value:0}
flakes.material.onBeforeCompile=s=>{
 // World-space lattice. Recycle a flake only beyond its visible radius.
 s.uniforms.driftTime=driftTime
 s.uniforms.snowfall=snowfall
 s.vertexShader='uniform vec3 driftTime; uniform float snowfall; varying float edgeFade;\n'+s.vertexShader.replace('#include <begin_vertex>',`
  float seed=fract(position.x*.731+position.y*1.213);
  vec3 drift=vec3(.31*driftTime.x+.24*sin(seed*19.+driftTime.x),.13*driftTime.x,
                  -driftTime.y-driftTime.z*seed);
  vec3 relative=mod(position+drift-cameraPosition+80.,160.)-80.;
  edgeFade=(1.-smoothstep(54.,79.,length(relative)))*smoothstep(.5,2.4,length(relative));
  vec3 transformed=cameraPosition+relative;`)
 // Retain perspective attenuation and vary diameter by particle, never by frame.
 s.vertexShader=s.vertexShader.replace('#include <logdepthbuf_vertex>',`
  // Weather lives inside the long-range gun camera's world near plane.
  // Reproject only depth, retaining the original perspective and size.
  if(gl_Position.w>=2.)gl_Position.z=max(gl_Position.z,-.9999*gl_Position.w);
  if(snowfall>0.5){
   float nearFlake=1.-smoothstep(3.,32.,length(relative));
   float diameter=gl_PointSize*(1.08+.36*seed)*(1.+.22*nearFlake);
   gl_PointSize=min(diameter,scale*.066);
   edgeFade*=.76+.24*nearFlake;
  }
  #include <logdepthbuf_vertex>`)
 s.fragmentShader='varying float edgeFade;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 diffuseColor.a*=edgeFade*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5)));`)
}
flakes.frustumCulled=false;scene.add(flakes)
const target=new T.Vector3(),clamp=T.MathUtils.clamp
let yaw,pitch,distance
const wideBlocks=new Set(['Karjalankadun kerrostalot','Syväraumankadun kerrostalot'])
const presets={
 'Karjalankadun kerrostalot':[-670,505,elevation(-670,505)+9,-18,14,205],
 'Syväraumankadun kerrostalot':[-1158,781,elevation(-1158,781)+10,115,14,252],
 'Kiikartorni':[-2145.1,1264.8,9,-126,14,76],
 ...bridgeViews,...neighbourhoods,
 'Northern sky':[0,78,176,0,-55,178],
 'Archipelago':[-5120,1030,0,66,21,1330],
 'Northern woods':[-630,2990,23,165,31,1040],
 'Savila court':[-274,-73,6,-6.35,76,197],
 'Kanali ja kaupungintalo':[-357,69,6,47,19,130],
 'Rautatiesilta':[-1580,267,3,37,29,133],
 'Kanali lights':[-413,-123,1,-57,16,69],
 'Töyryntie':[-226,-789,elevation(-226,-789)+11,-33,22,166],
 'Pursikatu':[-1375,872,elevation(-1375,872)+10,35,22,155],
 'Boulevard':[-684,-85,elevation(-684,-85)+1,-12,28,63],
 'Forest edge':[1055,882,elevation(1055,882)+6,49,21,178],
 'District edge':[-580,40,elevation(-580,40)+4,88,31,335],
 'Churchyard':[5.3,122.4,elevation(5,122)+2,-141,9,16], 'Fere side':[-4,53,elevation(-4,53)+3,-104,29,25],
 'Sorkantie':[95,1000,elevation(95,1000)+9,163,9,69],
 'Pyynpää houses':[97,1002,elevation(97,1002)+4,-5,22,145],
 'Kuninkaankatu east':[172,12,elevation(172,12)+2.35,-97,2,27],
 'KaffeBar':[158,9.3,elevation(158,10)+2.15,148,3,8.5],
 'Kuninkaankatu 32':[166,17,elevation(166,17)+3.6,-7,4,8],
 'Gallery 36':[215,11.8,elevation(215,12)+2.5,-39,3,7.6], 'Town hall clock':[-14.28,-52.27,15.35,170,4,10],'Church clock':[23.05,146,33.36+elevation(23,146),-9,3,12], 'Winter square':[0,-12,5,-146,14,100],'Snow at the eaves':[2,3,3.8,8,7,17], 'Miniature Tori':[0,0,6,-34,32,390], 'Roundabout':[-1397,943,elevation(-1397,943),0,58,82],
 'Rauma coast to golf':[-400,100,0,0,86,6150],
 'Vesitorni':[367,-709,43,-12,13,85],
 'Viljasiilot':[-4518,470,29,60,24,229],
 'Marina Vista':[-2123,1284,1,-137,19,87],
 'Otanlahti':[-2060,885,-1,-50,37,552],
 'Kivikylän Areena':[-450,-874,18,75,17,142],
 'Karin Kampus':[-590,-398,4,162,28,214],
 'Rauman teatteri':[-424,-178,1,168,12,56],
 'Nortamonkatu':[-277,-73,5,-58,33,166],
 'Old station':[-1027,411,3,16,9,54],
 'Station tracks':[-1030,438,0,126,25,142],'Canal basin':[-1124,-150,-4,32,28,156], 'Kanali west':[-837,-163,-4,90,7,166],
 'Anderssoninsilta':[-1725,-91,-4,-70,18,104],
 'Äyhönjärvi':[1608,-508,-2,31,43,1275],
 'Rauma Golf':[3025,1300,11,-37,52,1740],
 'Isometsä':[1055,882,5,49,34,710],
 'Pyynpää':[97,1002,6,-5,32,590],
 'Polari':[-340,-1280,10,155,33,540],'Kordelin':[441,-287,7,172,14,25],'Hospital':[630,163,9,-56,30,225],'Wänni':[-263,181,4,-78,9,38],'District':[355,0,5,0,86,1210],'Kaunisjärvenpuisto':[570,12,1,145,30,111],'Sunrise skyline':[12,4,9,-58,7,105],'Golden skyline':[0,0,10,57,6,110],'Tori':[-3,-13,4,151,31,96],'Everest Himal':[43.8,12,3,-87,4,19],'Tori gate':[3,-50,2,175,5,16],'Rauma Flikk 2022':[-17.7,-45.45,.8,164,9,4.55],'Market rows':[6,-6,3,102,49,94],'Shop':[59,-47.55,2.34,151,3,10.6],'Textiles':[-90,-41.3,1.34,197,2,4.8],'Pappilankatu':[-105,-6,1.75,195,1,7],'Shop above':[59,-47.55,2.34,155,28,26],'Kauppakatu':[-77,-35.6,2.36,62,1,10.4],'Courtyards':[-75,-18,3,179,46,57],'Town hall':[-14,-51,12,165,11,43],'Café Sali':[18,39,4.6,-7,7,21],'Canal':[9,105,-2.45,66,21,34],'Church':[29,144,elevation(23,146)+18,-42,12,65], 'Bridal':[25,-50,2.04,164,1,7.2],'Books':[108,16.3,2.1,166,2,5.1],'Marela':[193,-48,3.43,-61,4,13.4],'Kitukränn':[240.7,-47,1.55,0,1,7.4],'Kirsti':[233,100,1.06,119,3,9.7],'Pinnala':[317,-16,3.2,138,9,16],'Kalatori':[194,-81,2,12,25,52],'Ruins':[253,-169,3.2,29,59,48],'Tammela':[3,-155,2.1,116,3,10.4],'Naulamäki':[-76,-220,3.2,-74,5,17],'300 m':[0,0,0,7,75,310.58]}
// Analytic paths keep motion independent of frame rate. Close subjects
// use a limited arc so the lens does not pass through the façade.
let shot=null
const orbit=$('orbit')
function rollCamera(){
 const name=$('places').value
 const tower=['Church','Town hall','Vesitorni','Viljasiilot','Seminaarinmäki'].includes(name)
 const arc=distance<35?14:distance<61&&!tower?29:/bridge|silta|Canal|Kanali/i.test(name)?46:0
 const speed=Math.min(1.42,110/Math.max(1,distance)**.79)
 shot={time:0,yaw,pitch,distance,arc:arc*rad,rate:speed*rad*(.74+.26*Math.random())*(Math.random()<.5?-1:1),
  lift:rad*(tower?4:arc?1.8:3.3),push:(arc?.03:.055)*(.5+Math.random()),phase:Math.random()*pi*2}
}
function moveCamera(dt){
 if(!shot||!orbit.checked)return
 const s=shot
 s.time+=dt
 const t=s.time-1.6*(1-Math.exp(-s.time/1.6))
 const angle=s.rate*t
 yaw=s.yaw+(s.arc?s.arc*sin(angle/s.arc):angle)
 const drift=sin(.047*t+s.phase)-sin(s.phase)
 pitch=clamp(s.pitch+s.lift*drift,-1.53,1.56)
 distance=clamp(s.distance*(1+s.push*sin(.056*t)),3,6750)
}
// Coordinates stay in the normal orbit controller, including mid-flight handoff.
const demo=$('demo'),acro=$('acro'),drone=new RaumaFlight.Pilot()
let guiding=false,tiltAssist=0
const stick={pitch:0,roll:0,yaw:0,throttle:0}
const body=drone.body,droneLook=new T.Vector3()
function leaveAcro(){
 if(!acro.checked&&$('sticks').hidden)return
 acro.checked=false;$('sticks').hidden=true
 keys.clear()
 camera.getWorldDirection(droneLook)
 yaw=Math.atan2(-droneLook.x,droneLook.y)
 pitch=-Math.asin(clamp(droneLook.z,-1,1))
 distance=30
 target.copy(camera.position).addScaledVector(droneLook,distance)
}
acro.onchange=()=>{
 if(!acro.checked)return leaveAcro()
 endDemo();shot=null;orbit.checked=false;guiding=false
 keys.clear();acro.blur();$('sticks').hidden=false
 tiltAssist=0;drone.reset(camera.position,yaw)
}
function pilotFrame(dt){
 const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
 stick.pitch=axis('w','s')*.44;stick.roll=axis('d','a')*.53
 stick.yaw=axis('arrowright','arrowleft')*.58
 stick.throttle=drone.throttle=clamp(drone.throttle+dt*.65*axis('arrowup','arrowdown'),0,1)
 body.advance(dt,stick)
 const p=body.p
 if(reach(p.x,p.y)>1){travel(p,0,0);body.v.x=body.v.y=0}
 const floor=surfaceElevation(p.x,p.y)
 if(p.z<floor+1.25){p.z=floor+1.25;body.v.z=Math.max(0,body.v.z)}
 if(p.z>floor+540){p.z=floor+540;body.v.z=Math.min(0,body.v.z)}
 body.sample(camera.position)
 camera.quaternion.copy(body.q)
 const rate=body.vehicle.rate,omega=rate.length()
 if(omega>1e-8)camera.quaternion.multiply(body.vehicle.turn.setFromAxisAngle(droneLook.copy(rate).normalize(),omega*body.debt))
 // Let the lens follow a sustained forward lean. Ease compensation
 // away on inversion, retaining the pilot's full roll and yaw.
 droneLook.set(0,1,0).applyQuaternion(camera.quaternion)
 const lean=Math.asin(clamp(-droneLook.z,0,1))
 const assist=.83*lean*T.MathUtils.smoothstep(body.vehicle.up.z,.03,.35)
 tiltAssist+=(assist-tiltAssist)*(1-Math.exp(-dt/.22))
 camera.rotateX(pi/2+tiltAssist)
 camera.getWorldDirection(droneLook)
 distance=42
 target.copy(camera.position).addScaledVector(droneLook,distance)
 $('flightSpeed').value=Math.round(body.v.length()*3.6)+' km/h · '+Math.round(stick.throttle*100)+'% thrust'
}
window.addEventListener('keydown',e=>{
 if(!acro.checked)return
 if(e.key==='Escape')leaveAcro()
 else if(/INPUT|SELECT/.test(e.target.tagName))return
 else if(e.code==='Space'){
  e.preventDefault()
  if(!e.repeat){tiltAssist=0;keys.clear();camera.getWorldDirection(droneLook);drone.reset(camera.position,Math.atan2(-droneLook.x,droneLook.y))}
 }else if(e.key.startsWith('Arrow'))e.preventDefault()
},true)
canvas.addEventListener('pointerdown',leaveAcro,true)
canvas.addEventListener('wheel',leaveAcro,{capture:true,passive:true})
const stops=Object.keys(presets)
const openingStops=['Town hall','Café Sali','Church','Canal','Kirsti','Marela','Kitukränn','Pinnala','Kalatori','Ruins','Tammela','Naulamäki','Pappilankatu','Courtyards','Kauppakatu','Kuninkaankatu east','Vesitorni','Kivikylän Areena']
const visited=['Tori']
let demoStops=0
let lastStreet=0,sinceStreet=0,routeGoal=null
let flight=null,remaining=0,bag=[]
let seasonal=null
function stopSeason(){
 if(!seasonal)return
 seasonal.button.setAttribute('aria-pressed','false')
 seasonal=null
}
function endDemo(){
 stopSeason()
 if(!demo.checked&&!flight)return
 if(shot?.street){
  pitch=Math.asin(sin(pitch))
  yaw=Math.atan2(camera.position.x-target.x,target.y-camera.position.y)
 }
 routeGoal=null
 demo.checked=false
 document.body.classList.remove('showTour')
 flight=null
 shot=null
}
// Dolly fraction, vertical travel, lateral travel, arc degrees, gimbal tilt.
// Positive radial motion pulls away. Vertical travel scales with the subject.
const moves={
 rise:[0,1,.20,0,0],drop:[0,-1,.20,0,0],
 push:[-.32,0,0,0,0],pull:[.44,0,0,0,0],
 establish:[.48,1,0,0,0],close:[-.36,-1,0,0,0],
 slide:[0,0,.52,0,0],crane:[0,.8,.44,0,0],bypass:[-.23,-.5,.51,0,0],
 arc:[0,0,0,48,0],spiral:[.33,1,0,69,0],inward:[-.24,-.7,0,58,0],
 reveal:[-.24,.55,0,0,6],tiltDown:[.14,0,.36,0,-8],tiltUp:[-.12,0,.36,0,8],
 overhead:[0,1,0,55,0],plunge:[0,-1,0,0,0],flyover:[0,0,0,0,0],
 track:[0,0,0,0,0],pullSlide:[.32,.4,.36,0,0]
}
// Each leg adds [dolly, truck, lift, arc, tilt]. Overlap the two
// easing windows to carry velocity through the change of direction.
const combinations={
 climbPan:[[0,.55,.72,0,-5],[0,.46,.28,0,8]],
 sinkPan:[[0,.42,-.35,0,5],[0,.62,-.65,0,-7]],
 slideOrbit:[[-.12,.54,.35,0,-3],[.21,0,.52,42,6]],
 cranePush:[[0,.24,.8,0,-4],[-.35,.18,.1,0,7]],
 diveSlide:[[-.28,0,-.7,12,4],[.12,.64,-.25,0,-6]],
 arcReveal:[[0,0,.22,38,-3],[.56,.16,.78,9,7]],
 corkscrew:[[-.18,0,.72,40,4],[.28,0,.36,42,-7]],
 reverseSweep:[[.35,.25,.16,0,4],[.14,.6,.75,12,-8]],
 // Equal horizontal legs form a straight pass with a lateral offset.
 flyby:[[-.72,.44,.12,0,-3],[-.72,.44,.56,0,6]],
 descendingPass:[[-.68,.46,-.65,0,4],[-.68,.46,-.32,0,-6]],
 bankAway:[[-.55,.37,.1,0,-4],[.28,.6,.85,22,7]]
}
const pans=' climbPan sinkPan slideOrbit cranePush diveSlide arcReveal reverseSweep'
const passes=' flyby descendingPass bankAway'
const towers='rise drop spiral inward arc tiltUp reveal pullSlide establish corkscrew'+pans+passes
const openShots='flyover overhead plunge crane close establish slide bypass push'+pans+passes
const waterfront='track slide crane reveal pullSlide pull establish tiltDown'+pans+passes
const streetShots='slide rise pull close crane push tiltDown bypass'+pans
const profiles={
 Tori:[34,openShots],'Town hall':[35,towers],Church:[46,towers],Vesitorni:[65,towers],
 Viljasiilot:[76,towers],'Marina Vista':[32,waterfront],Otanlahti:[55,waterfront],
 'Kivikylän Areena':[48,openShots],'Karin Kampus':[47,openShots],
 'Rauman teatteri':[40,streetShots],'Old station':[35,streetShots],
 Seminaarinmäki:[49,streetShots],Yliopisto:[48,streetShots],'Canal basin':[35,waterfront],
 Kaunisjärvenpuisto:[38,openShots],Kordelin:[38,streetShots],Ruins:[34,openShots]
}
const recent=[]
function plan(name,opening=false){
 const [x,y,z,a,b,d]=presets[name], [floor,list]=profiles[name]||[41,/silta|kanal|lahti|meri|saari|harbour/i.test(name)?waterfront:d>145?openShots:streetShots]
 if(wideBlocks.has(name)){
  const dir=Math.random()<.5?1:-1
  return {name,kind:'wideOrbit',skyline:false,dir,x,y,z,a:a*rad-dir*.54,
   r:d*cos(b*rad),h:d*sin(b*rad),turn:dir*rad*62,out:0,up:0,tilt:0,travel:0,side:0}
 }
 const early=demoStops<10
 const options=list.split(' ').filter(k=>!recent.includes(k)&&(!early||!['tiltUp','tiltDown'].includes(k)))
 const kind=opening?'establish':options[Math.floor(Math.random()*options.length)]
 recent.push(kind)
 if(recent.length>5)recent.shift()
 const legs=combinations[kind]
 const [out,up,slide,arc,tilt]=moves[kind]||[0,0,0,0,0]
 const top=['overhead','plunge','flyover'].includes(kind)
 const span=clamp(d*.42,26,74),dir=Math.random()<.5?1:-1
 const base=Math.max(25,surfaceElevation(x,y)+floor-z,Math.min(135,d*sin(Math.min(21,b)*rad)),top?90:0)
 const minRange=({Church:100,Vesitorni:110,Viljasiilot:246,Yliopisto:205,'Kivikylän Areena':165,'Karin Kampus':222,'Town hall':69})[name]||50
 const r=top?17:clamp(Math.max(d*cos(b*rad),base*2.15),Math.max(minRange,82),390)
 // A passing shot needs clearance at its closest point. Start
 // descending shots high enough to finish above the local height limit.
 const pass=kind==='flyby'||kind==='descendingPass'
 const extra=legs?Math.max(0,-legs[0][2],-legs[0][2]-legs[1][2]):-up
 return {name,skyline:!top&&(opening||Math.random()<.84),kind,legs,span,dir,x,y,z:z+(name==="Church"?5:name==="Yliopisto"?6:0),a:a*rad,r:pass?Math.max(110,r):r,h:base+Math.max(0,extra)*span,out,up:up*span,
  side:slide*dir,turn:arc*dir*rad,tilt:tilt*rad,travel:kind==='flyover'?base*.76:kind==='track'?r*.52:0}
}
// A soft lateral impulse, followed by countersteer and a weaker settling
// correction. Camera-local +X is right, positive roll banks left.
function gustTrack(seconds){
 const pulses=[]
 for(let at=1.5+Math.random()*1.2;at<seconds-1;at+=3.1+Math.random()*2.9){
  const width=1.36+Math.random()*.68
  const side=(Math.random()<.5?-1:1)*(.26+.21*Math.random())
  pulses.push([at,width,side])
 }
 return (sec,amount=1)=>{
  let slip=0,roll=0
  for(const [at,w,side] of pulses){
   const u=(sec*.5-at)/w
   if(Math.abs(u)>1.65)continue
   const pulse=v=>Math.abs(v)<1?(.5+.5*cos(pi*v))**2:0
   slip+=side*(pulse(u)-.17*pulse((u-.83)*1.32))
   roll+=side*(-.152*pulse((u+.42)*2.12)+.131*pulse((u-.12)*1.78)-.052*pulse((u-.73)*2))
  }
  return [slip*amount,roll*amount]
 }
}
function streetRun(s,id){
 const road=features.find(f=>f[0]===id)
 if(!road)return
 const west=id===13876334,dir=west?-1:1
 // Follow the connected central carriageway. Ignore the offset western spur.
 const nodes=new Map()
 for(const [way,tags,line] of features)if(way!==1296288307&&tags.highway&&tags.name===road[1].name)
  for(const [x,y] of line)if(west||x>=-216)nodes.set(x,y)
 const points=[...nodes].sort((a,b)=>a[0]-b[0])
 const sample=x=>{
  let i=1
  while(i<points.length-1&&points[i][0]<x)i++
  const [a,b]=points[i-1],[c,d]=points[i]
  return b+(x-a)*(d-b)/(c-a)
 }
 const smooth=T.MathUtils.smoothstep
 const start=s.central?-25:west?360:-245,finish=west?-272:258
 const span=Math.abs(finish-start),bank=Math.random()<.5?1:-1
 const entryRoll=!s.central&&Math.random()<.48,low=2.15,barrel=!entryRoll&&Math.random()<.57
 const dropStart=s.central?12:entryRoll?72:53,diveLength=s.central?54:entryRoll?143:94
 const center=x=>(sample(x-9)+2*sample(x-4)+3*sample(x)+2*sample(x+4)+sample(x+9))/9
 const rawLane=q=>center(start+dir*q)+(s.central?0:bank*18)*(1-smooth(q,0,94))
 // Filter surveyed bumps spatially once. Cubic interpolation keeps velocity
 // continuous across street nodes and the two-metre elevation grid.
 const glide=sample=>{
  const knots=[]
  for(let i=-1;i<=Math.ceil(span/6)+2;i++){
   let sum=0
   for(let j=-4;j<=4;j++)sum+=(5-Math.abs(j))*sample(6*i+3*j)
   knots.push(sum/25)
  }
  return q=>{
   const i=Math.floor(q/6),u=q/6-i
   const a=knots[i],b=knots[i+1],c=knots[i+2],d=knots[i+3]
   return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
  }
 }
 const lane=s.central?glide(rawLane):rawLane
 const grade=s.central?glide(q=>surfaceElevation(start+q,lane(clamp(q,0,span)))):null
 // Keep the nose aligned with the street as a whole, even across a dogleg.
 const a=Math.atan2(-dir*span,center(finish)-center(start)),r=58,y=lane(0),base=grade?grade(0):surfaceElevation(start,y)
 const entrySlope=(lane(.01)-y)/.01
 if(s.central)s.entrySlope=entrySlope
 const endY=lane(span),ground=surfaceElevation(finish,endY)
 const [nx,ny]=presets[s.onward]||[finish+dir*550,endY]
 const delta=Math.atan2(finish-nx,ny-endY)-a
 const turn=Math.atan2(sin(delta),cos(delta))
 const speed=24,runTime=span/speed,radius=23.3,theta0=Math.atan(24/35)
 const gust=gustTrack(runTime)
 const angle=2*pi-theta0,baseTime=angle*radius/speed
 // Slow the pitch sweep around nadir for larger heading changes. Keep
 // both the pull-up and the level-out on their original time scale.
 const extra=2.65*Math.abs(turn)/pi
 const crest=(pi-theta0)*radius/speed,fallTime=baseTime+extra-crest
 // Ballistic descent with quadratic drag. Only restore vertical thrust
 // as the nose rises out of the dive. Integrate once per planned run.
 const gravity=9.81,terminal=20,steps=360,dt=fallTime/steps
 const fall=[0]
 for(let i=0;i<steps;i++){
  const t=(i+.5)*dt
  const down=terminal*Math.tanh(gravity*t/terminal)
  fall.push(fall[i]+dt*down*smooth(fallTime-t,0,1.42))
 }
 // Budget enough climb for this turn while keeping the original exit altitude.
 const lift=39+radius*(cos(theta0)-1)+fall[steps]
 const launch=24*speed/35,boost=24,attack=.62,coast=1.65
 const apex=(lift+.5*((boost-launch)*attack+boost*coast))/boost
 const loopTime=apex+fallTime
 const nadir=apex+pi*.5*radius/speed+extra/2
 // Integrate smooth pitch-rate changes so the camera crosses the
 // inverted position at the same angular speed on both sides.
 const integral=(t,d)=>{
  const q=clamp(t/d,0,1)
  return d*q*q*q*(1-.5*q)+Math.max(0,t-d)
 }
 const phase=t=>{
  if(t<apex){
   const slow=(apex-crest)/(apex-.62)
   return (t-slow*(integral(t,.62)-integral(t-apex+.62,.62)))/baseTime
  }
  const x=t-nadir+.96+extra/2
  return clamp((t-apex+crest-extra*(integral(x,.96)-integral(x-.96-extra,.96))/(.96+extra))/baseTime,0,1)
 }
 const altitude=t=>{
  if(t<apex)return launch*t+(boost-launch)*integral(t,attack)-boost*integral(t-apex+coast,coast)
  const f=clamp((t-apex)/dt,0,steps),i=Math.min(steps-1,Math.floor(f))
  return lift-fall[i]-(f-i)*(fall[i+1]-fall[i])
 }
 // Integrate forward velocity in the rotating frame. Rotating a position
 // around the entry point would kick the eye sideways during recovery.
 const halfTurn=.58+extra*.45
 const heading=t=>a+turn*T.MathUtils.smootherstep(t,nadir-halfTurn,nadir+halfTurn)
 const path=[new T.Vector2(finish,endY)],N=360
 for(let i=0;i<N;i++){
  const step=loopTime/N,t=(i+.5)*step,b=heading(t)
  const vz=(altitude((i+1)*step)-altitude(i*step))/step
  const horizontal=Math.sqrt(Math.max(0,27.5**2-vz*vz))
  const d=clamp(speed*cos(theta0+angle*phase(t)),-horizontal,horizontal)*step
  path.push(path[i].clone().add(new T.Vector2(-sin(b)*d,cos(b)*d)))
 }
 Object.assign(s,{street:true,kind:road[1].name,a,r,x:start-r*sin(a),y:y+r*cos(a),z:base+dropStart-r*Math.tan(.26),
  h:r*Math.tan(.26),travel:0,legs:null,seconds:runTime+loopTime+1.6,roll:0,barrel,entryRoll,runTime,loopTime})
 s.run=t=>{
  const sec=s.seconds*t,q=Math.min(span,sec*speed)
  const drift=smooth(q,0,diveLength)*(1-smooth(q,span-65,span))
  const dive=1-smooth(q,0,diveLength),pull=smooth(q,span-35,span)
  const flip=sec-(entryRoll?1.54:.42*runTime)
  // Zero angular velocity and acceleration at both ends. Stretch the
  // move so the softer shoulders do not increase peak rotation speed.
  const rollTime=entryRoll?1.58:1.16
  const rollPhase=T.MathUtils.smootherstep(flip,0,rollTime)
  const clear=entryRoll||barrel?smooth(Math.abs(flip-rollTime/2),rollTime/2,rollTime/2+.92):1
  const calm=s.central?.28*smooth(sec,2.7,5.5):1
  const [offset,bankCorrection]=gust(sec,.27*drift*clear*calm)
  const lateral=offset+.095*calm*drift*sin(sec*.415)
  let x=start+dir*q+lateral*cos(a),y=lane(q)+lateral*sin(a)
  // Carry the approach tangent through the first metres before following bends.
  if(s.central&&q<24)y+=(lane(0)+q*entrySlope-lane(q))*(1-smooth(q,0,24))
  s.flipAngle=(barrel||entryRoll)&&rollPhase>0&&rollPhase<1?bank*2*pi*rollPhase:0
  // Brief punch before cutting collective through inverted roll.
  const heave=barrel?1.55*(smooth(flip,-.66,.50)-smooth(flip,1.08,2.1)):0
  const roadZ=grade?T.MathUtils.lerp(grade(q),ground,smooth(q,span-20,span)):surfaceElevation(x,y)
  let z=roadZ+low+(dropStart-low)*dive+12*Math.max(0,(q-span+35)/35)**2+drift*(.25*calm*sin(sec*.56)+heave)
  if(s.central&&q<diveLength){
   // Cubic descent begins at 5.84 m/s and levels out with zero vertical speed.
   const u=q/diveLength
   z-=(dropStart-low)*1.333*u*(1-u)**2
   z+=(base-roadZ)*dive
  }
  yaw=a
  pitch=(s.central?.19*dive:.26*dive+.42*sin(pi*dive))-.022*(1-dive)-(theta0-.022)*pull
  s.roll=bankCorrection+bank*((s.central?0:.12*sin(2*pi*dive))+(entryRoll||barrel?2*pi*rollPhase:0))
  if(sec>=runTime){
   const elapsed=clamp(sec-runTime,0,loopTime),u=phase(elapsed),theta=theta0+angle*u
   const exit=Math.max(0,sec-runTime-loopTime)*speed
   yaw=heading(elapsed)
   const index=elapsed*N/loopTime,k=Math.min(N-1,Math.floor(index)),p=path[k].clone().lerp(path[k+1],index-k)
   x=p.x-exit*sin(yaw);y=p.y+exit*cos(yaw)
   z=ground+low+12+altitude(elapsed)
   // Round off angular velocity before the level outbound tangent.
   const v=clamp((u-.88)/.12,0,1)
   // Lead the climb with the lens, then ease back onto the real
   // trajectory at the crest. Preserve the nadir turn and exit tangent.
   const lead=2.45*T.MathUtils.smootherstep(elapsed,0,2.1)*(1-smooth(elapsed,1.3,apex+.9))
   pitch=-theta-angle*(phase(elapsed+lead)-u)-angle*.12*v*v*(1-v)+.095*smooth(u,.75,1)
   if(elapsed===loopTime)pitch+=2*pi
  }
  distance=r
  target.set(x-r*cos(pitch)*sin(yaw),y+r*cos(pitch)*cos(yaw),z-r*sin(pitch))
 }
}
// Resample long mapped corridors once. The eye cuts small bends while yaw
// follows a longer chord, leaving short offsets as lateral movement.
let corridors
// Smoothed centre lines tested at 2 m intervals against mapped footprints.
// Omit bends that cut inside the 2.4 m margin after smoothing.
const tightBends=new Set(["-215.6,-32.7","301.1,-1.5","-36.8,-94.1","-1003.9,735.5","-629.6,2140","-811.7,2191.3","881.2,1730.8","3169.6,338.2"])
const recentRuns=[]
function corridorRun(s,from,to,rail,low=false,divert=false){
 if(typeof regionalLines==='undefined')return false
 if(!corridors){
  corridors=[]
  // Join both sides of the mapped split south of the roundabout.
  const startAt=(x,y)=>regionalLines.find(([t,p])=>t.highway==='secondary'&&!t.junction&&p[0]?.[0]===x&&p[0][1]===y)?.[1]
  const north=startAt(-1357.4,938.8),south=startAt(-1164.6,784.1)
  if(north&&south)corridors.push({rail:false,local:true,syva:true,points:north.concat(south.slice(1))})
  for(const [tags,line] of regionalLines){
   const local=['residential','unclassified','living_street'].includes(tags.highway)
   if(tags.tunnel||(!local&&tags!=='rail'&&!['primary','trunk','secondary','tertiary'].includes(tags.highway)))continue
   let points=[],meters=0
   for(const [x,y] of line){
    if(reach(x,y)>.88){points=[];meters=0;continue}
    const p=points.at(-1)
    if(p)meters+=hypot(x-p[0],y-p[1])
    points.push([x,y])
    if(meters>=(local?176:315)){
     if((!local||!tightBends.has(points[0].join(',')))&&hypot(x-points[0][0],y-points[0][1])>(local?.975:.88)*meters)
      corridors.push({rail:tags==='rail',local,points})
     points=[[x,y]];meters=0
    }
   }
  }
 }
 const options=[]
 for(const c of corridors)if(c.rail===rail&&(!c.local||low)&&!recentRuns.includes(c))for(const rev of [false,true]){
  const p=rev?c.points.slice().reverse():c.points
  const [x,y]=p[0],[u,v]=p.at(-1)
  const next=hypot(to[0]-u,to[1]-v),approach=hypot(from.x-x,from.y-y)
  const dot=(u-x)*(to[0]-u)+(v-y)*(to[1]-v)
  const direct=hypot(to[0]-from.x,to[1]-from.y),length=hypot(u-x,v-y)
  if(approach>620||length>690||next<140)continue
  if(!divert&&(next>direct-180||dot<-.22*next*length))continue
  options.push({p,c,cost:approach+next*.58+Math.random()*310-(c.syva?380:0)})
 }
 if(!options.length)return false
 const {p,c}=options.sort((a,b)=>a.cost-b.cost)[0]
 recentRuns.push(c)
 if(recentRuns.length>10)recentRuns.shift()
 const backwards=low&&Math.random()<.2
 const curve=new T.CatmullRomCurve3(p.map(([x,y])=>new T.Vector3(x,y,0)))
 const span=curve.getLength(),n=Math.ceil(span/12),samples=curve.getSpacedPoints(n)
 const path=new T.CatmullRomCurve3(samples.map((v,i)=>{
  const a=new T.Vector3()
  for(let j=-5;j<=5;j++)a.addScaledVector(samples[clamp(i+j,0,n)],(6-Math.abs(j))/36)
  // Smooth the grade and keep clearance across steep cuts.
  let floor=-Infinity
  for(let j=-2;j<=2;j++){
   const q=samples[clamp(i+j,0,n)]
   floor=Math.max(floor,surfaceElevation(q.x,q.y)-Math.abs(j)*.85)
  }
  a.z=Math.max(floor,surfaceElevation(a.x,a.y))+(c.syva?5.8:c.local?12:low?14:rail?32:27)
  return a
 }))
 const start=path.getPoint(0),smooth=T.MathUtils.smoothstep
 const heading=t=>{
  const d=path.getPoint(Math.min(1,t+.21)).sub(path.getPoint(Math.max(0,t-.21)))
  return Math.atan2(-d.x,d.y)
 }
 const look=t=>heading(t)+(backwards?pi:0)
 const a=look(0),r=106
 Object.assign(s,{kind:c.syva?'Syväraumankatu':rail?'rail':low?'road pass':'highway',corridor:true,backwards,street:low,a,r,seconds:span/(backwards?18:low?21:24),travel:0,legs:null,
  x:start.x-r*sin(a),y:start.y+r*cos(a),z:start.z+29-r*Math.tan(.21),h:r*Math.tan(.21)})
 const gust=gustTrack(s.seconds)
 s.run=t=>{
  const p=path.getPointAt(t),dive=1-smooth(t,0,.32),lift=smooth(t,.69,1)
  yaw=look(path.getUtoTmapping(t))+.064*s.dir*sin(pi*t)**2
  pitch=.115+.095*dive+.052*lift-(c.syva?.084*(1-dive)*(1-lift):0)
  const [offset,correction]=gust(t*s.seconds,.68*(1-dive)*(1-lift))
  const drift=offset+.18*sin(t*4.5)*sin(pi*t)
  distance=r/cos(pitch)
  target.set(p.x-r*sin(yaw)+drift*cos(yaw),p.y+r*cos(yaw)+drift*sin(yaw),
   p.z+29*dive+24*lift+.35*sin(t*5.5)-r*Math.tan(pitch))
  const turn=heading(Math.min(1,t+.14))-heading(Math.max(0,t-.14))
  s.roll=(backwards?-1:1)*(correction+sin(t*pi)*(.065*sin(2*pi*t)+.18*sin(turn)))
 }
 return true
}
// Follow the midpoint between the two mapped banks. Average through
// the widening at the basin, then look ahead along the chord.
function canalRun(s,from,to){
 const banks=features.find(f=>f[0]===713721604)?.[2]
 if(!banks)return false
 const length=640+Math.random()*310
 const west=to[0]<from.x
 const start=-1680+(1240-length)*Math.random()
 const samples=[]
 for(let i=0;i<=48;i++){
  const x=start+length*(west?1-i/48:i/48),cuts=[]
  for(let j=0;j<banks.length;j++){
   const [a,b]=banks[j],[c,d]=banks[(j+1)%banks.length]
   if((a<x)!==(c<x))cuts.push(b+(x-a)*(d-b)/(c-a))
  }
  if(cuts.length<2)return false
  cuts.sort((a,b)=>a-b)
  const y=(cuts[0]+cuts.at(-1))/2
  samples.push(new T.Vector3(x,x>-1170&&x< -1060?-161:y,0))
 }
 const path=new T.CatmullRomCurve3(samples.map((p,i)=>{
  const q=p.clone().multiplyScalar(4)
  for(const d of [-2,-1,1,2])q.addScaledVector(samples[clamp(i+d,0,48)],Math.abs(d)===1?2:1)
  return q.multiplyScalar(.1)
 }))
 const head=t=>{
  const diff=path.getPoint(Math.min(1,t+.11)).sub(path.getPoint(Math.max(0,t-.065)))
  return Math.atan2(-diff.x,diff.y)
 }
 const p=path.getPoint(0),a=head(0),r=74,high=42+Math.random()*22
 Object.assign(s,{kind:'Kanali',canal:true,a,r,x:p.x-r*sin(a),y:p.y+r*cos(a),z:high-r*Math.tan(.26),
  h:r*Math.tan(.26),seconds:length/23,travel:0,legs:null})
 const gust=gustTrack(s.seconds)
 s.run=t=>{
  const p=path.getPoint(t),smooth=T.MathUtils.smoothstep
  const down=1-smooth(t,0,.24),up=smooth(t,.79,1)
  const z=8+(high-8)*down+39*up+.35*sin(t*6)
  yaw=head(t);pitch=.105+.155*down+.055*up
  distance=r/cos(pitch)
  const [offset,correction]=gust(t*s.seconds,.83*(1-down)*(1-up))
  const drift=offset+.16*sin(t*5)*sin(pi*t)
  target.set(p.x-r*sin(yaw)+drift*cos(yaw),p.y+r*cos(yaw)+drift*sin(yaw),z-r*Math.tan(pitch))
  s.roll=correction+.085*sin(t*pi)*sin(4*pi*t)
 }
 return true
}
function compose(s,t){
 if(s.run){
  s.run(t)
  if(s.reverse){
   const r=distance*cos(pitch),z=target.z+distance*sin(pitch)
   pitch=Math.min(.325,pitch-.10)
   distance=r/cos(pitch);target.z=z-r*Math.tan(pitch)
  }
  return
 }
 const ease=v=>v*v*(3-2*v)
 let u=s.turn ? .2*ease(t)+.8*t : .62*ease(t)+.38*t
 if(s.flow){
  // Integrate a smooth velocity ramp. Half a revolution brakes into
  // a constant angular speed, carried through the full remaining arc.
  const tail=Math.abs(s.turn)-pi
  const split=pi/(pi+1.25*tail),rate=tail/(1-split)
  const q=Math.min(1,t/split)
  const arc=rate*t+2*(pi-rate*split)*(q-q*q*q+.5*q*q*q*q)
  u=arc/Math.abs(s.turn)
 }
 let side=s.side*u,forward=1+s.out*u,h=s.h+s.up*u,turn=s.turn*u,tilt=s.tilt*u
 if(s.legs){
  const first=ease(Math.min(1,t/.68)),second=.68*ease(Math.max(0,(t-.32)/.68))+.32*Math.max(0,(t-.32)/.68)**2
  const blend=i=>s.legs[0][i]*first+s.legs[1][i]*second
  forward+=blend(0)
  side+=s.dir*blend(1)
  h+=s.span*blend(2)
  turn+=s.dir*rad*blend(3)
  tilt+=rad*blend(4)
 }
 yaw=s.a+turn+Math.atan2(side,forward)
 // Widen the shot when altitude or a passing move would hide the horizon.
 const raw=s.r*Math.hypot(forward,side)
 const r=s.skyline?Math.hypot(raw,1.98*h):raw
 const shift=s.travel*(u-.5)
 target.set(s.x-shift*sin(s.a),s.y+shift*cos(s.a),s.z+Math.hypot(r,h)*Math.tan(tilt))
 distance=Math.hypot(r,s.z+h-target.z)
 pitch=Math.atan2(s.z+h-target.z,r)
 if(s.skyline){
  const aim=Math.atan2(h,r)
  pitch=clamp(aim-.132-.36*tilt,.02,.333)
  if(s.sunPitch)pitch=Math.min(pitch,s.sunPitch)
  distance=r/cos(pitch)
  target.z=s.z+h-r*Math.tan(pitch)
 }
}
function linger(next){
 flight=null
 remaining=15+15*Math.random()
 shot=next||plan('Tori',true)
 if(shot.legs)remaining=22+8*Math.random()
 if(next){remaining=next.duration-next.lead}
 else shot.duration=remaining
 compose(shot,1-remaining/shot.duration)
}
// Quadratic Bezier interpolating the single lateral waypoint at u=2/3.
// Control point is at half range so longitudinal progress is strictly linear.
function flightArc(offset){
 const gain=4.5*offset
 return (u,order=0)=>order===2?-2*gain:order===1?gain*(1-2*u):gain*u*(1-u)
}
// Integrate a forward launch and a banked turn. Solve for the exit
// tangent of the onward Bezier, including its lateral bend.
function bankDeparture(f){
 const wrap=a=>Math.atan2(sin(a),cos(a)),smooth=T.MathUtils.smoothstep
 const L=hypot(f.dx,f.dy),v=f.velocity,speed=hypot(v.x,v.y)
 const moving=Math.atan2(-v.x,v.y)
 const course=f.startYaw+wrap(moving-f.startYaw)*smooth(speed,.35,4)
 const bend=Math.atan(f.path(0,1))
 const angle=wrap(f.bearing+bend-course)
 if(L<20||Math.abs(angle)<.62||Math.random()<.055)return
 const origin=f.eye.clone(),N=96
 const rollIn=.42+.32*Math.random()
 const cruise=clamp(L*.064,5,21)
 const arcSpeed=Math.min(cruise,Math.max(speed,14,L*.052))
 const turnTime=2.6+Math.abs(angle)*1.8
 const seconds=rollIn+turnTime
 const points=Array.from({length:N+1},()=>new T.Vector3())
 const yawAt=(sec,turn)=>course+turn*smooth(sec,rollIn,seconds)
 let turn=angle
 // Each trial starts from the original velocity, so an outgoing strafe
 // keeps sliding as thrust builds. The first stretch is always unbanked.
 function integrate(){
  points[0].copy(origin)
  for(let i=1;i<=N;i++){
   const dt=seconds/N,sec=(i-.5)*dt,a=yawAt(sec,turn)
   const thrust=smooth(sec,0,Math.min(seconds*.8,2.9))
   const p=points[i].copy(points[i-1])
   p.x+=dt*((1-thrust)*v.x-thrust*arcSpeed*sin(a))
   p.y+=dt*((1-thrust)*v.y+thrust*arcSpeed*cos(a))
   // Carry climb through rollout at the onward curve's initial grade.
   const rise=clamp((f.end.z-origin.z+4*f.lift)/L,-.32,.46)*arcSpeed*cos(bend)
   p.z+=dt*((1-thrust)*v.z+thrust*(rise+Math.min(4,f.lift*.05)*sin(pi*sec/seconds)**2))
  }
  const last=points[N]
  return wrap(Math.atan2(last.x-f.end.x,f.end.y-last.y)+bend-course-turn)
 }
 for(let i=0;i<10;i++){
  const error=integrate()
  if(Math.abs(error)<.0001)break
  turn+=error
 }
 if(Math.abs(integrate())>.008||Math.abs(turn)>pi*1.65)return
 const end=points[N],dx=f.end.x-end.x,dy=f.end.y-end.y
 const length=hypot(dx,dy)
 if(length<10)return
 const heading=course+turn
 f.depart={seconds,points,sample:new T.Vector3(),turn,rollIn,course,heading,arcSpeed,
  yaw:f.startYaw,pitch:f.startPitch,range:f.startD,spin:f.spin,
  bank:Math.sign(turn)*clamp(.15+.08*Math.abs(turn),.18,.39)}
 f.eye=end;f.dx=dx;f.dy=dy
 f.bearing=heading-bend
 f.startYaw=heading;f.cruiseYaw=f.bearing
 f.exitTurn=wrap(f.next.a-f.bearing)
 f.startPitch=.185;f.startD=clamp(length*.36,95,260)
 f.spin=0;f.velocity.set(0,0,0)
 f.duration+=seconds
 f.lift=Math.max(0,f.lift-(end.z-origin.z)*.5)
 // Decay the vertical speed mismatch smoothly over the first few seconds.
 const vz=(end.z-points[N-1].z)*N/seconds
 f.climbCarry=vz-(f.end.z-end.z+4*f.lift)*arcSpeed*cos(bend)/length
}
// Integrate the outgoing angular velocity down to zero. A decaying
// angle offset would unwind it, producing a second, unwanted pan.
function departurePan(start,delta,spin,t,duration){
 const tail=Math.min(1.6,duration*.38)
 const q=clamp(t/tail,0,1)
 const carry=spin*tail*q*(1-q*q*(1-.5*q))
 const rest=delta-spin*tail*.5
 const delay=spin*rest<0?tail*.78:0
 return start+carry+rest*T.MathUtils.smoothstep(t,delay,duration)
}
function flyDeparture(f){
 const d=f.depart,sec=f.time,smooth=T.MathUtils.smoothstep
 const u=sec/d.seconds,t=(d.points.length-1)*u,i=Math.floor(t)
 const eye=d.sample.lerpVectors(d.points[i],d.points[i+1],t-i)
 const phase=clamp((sec-d.rollIn)/(d.seconds-d.rollIn),0,1)
 // The aircraft can slide without pointing the lens along the slide.
 const delta=d.heading-d.yaw
 let pan=Math.atan2(sin(delta),cos(delta))
 if(Math.abs(pan)>2.65&&pan*d.spin<0&&Math.abs(d.spin)>.012)pan-=Math.sign(pan)*2*pi
 yaw=departurePan(d.yaw,pan,d.spin,sec,d.seconds)
 pitch=T.MathUtils.lerp(d.pitch,f.startPitch,smooth(u,0,.84))
 distance=T.MathUtils.lerp(d.range,f.startD,smooth(u,0,.84))
 f.roll=d.bank*sin(pi*phase)**2
 target.set(eye.x-distance*cos(pitch)*sin(yaw),eye.y+distance*cos(pitch)*cos(yaw),eye.z-distance*sin(pitch))
}
// Interpolate unbounded poses. Apply the map boundary once to the final eye.
function routeEye(out,p,a,b,d){
 const run=d*cos(b)
 out.set(p.x+run*sin(a),p.y-run*cos(a),p.z+d*sin(b))
}
// A sun shot is a moving interlude. Leave the chosen POI in the bag.
let lastSunPass=0
function goldenPass(next,from,vx,vy){
 if(!demo.checked||!$('running').checked||shot?.onward||routeGoal||shot?.street||shot?.intro||!shot)return false
 const light=tourSun(9)
 const phase=light.x>0?1:-1
 if(lastSunPass===phase||light.z<-.055||light.z>.14||wx.cloud>.86)return false
 const a=Math.atan2(-light.x,light.y),fx=-sin(a),fy=cos(a)
 const facing=cos(yaw-a),alignment=(vx*fx+vy*fy)/Math.max(.001,hypot(vx,vy))
 // Avoid spinning the camera or reversing an established line of travel.
 if(facing<.46||Math.abs(alignment)<.54||pitch>.79)return false
 const dir=Math.sign(alignment),r=230,b=.115
 const X=from.x+dir*fx*146,Y=from.y+dir*fy*146
 if(reach(X+dir*fx*108,Y+dir*fy*108)>.92)return false
 const height=Math.max(from.z+14,surfaceElevation(X,Y)+83)
 const h=r*Math.tan(b)
 Object.assign(next,{kind:'golden',roam:true,reverse:false,travel:0,turn:0,legs:null,
  x:X+r*fx,y:Y+r*fy,z:height-h,a,r,h,seconds:18})
 next.run=t=>{
  const u=t*t*(3-2*t),run=dir*108*t
  yaw=a+.07*next.dir*u
  pitch=b-.045*u
  distance=r/cos(pitch)
  target.set(X+fx*run-r*sin(yaw),Y+fy*run+r*cos(yaw),height+16*u-r*Math.tan(pitch))
  next.roll=0
 }
 lastSunPass=phase
 return true
}

function flyNext(){
 if(shot?.entry){
  const next=shot.entry
  lastStreet=13876403
  sinceStreet=0
  arrive({next})
  return
 }
 if(!bag.length)bag=stops.slice()
 const from=new T.Vector3()
 placeEye(from,target,yaw,pitch,distance)
 const permitted=n=>n!==$('places').value&&!visited.slice(-2).some(k=>k===n||hypot(presets[k][0]-presets[n][0],presets[k][1]-presets[n][1])<12)
 let choices=bag.filter(permitted)
 if(!choices.length){bag=stops.slice();choices=bag.filter(permitted)}
 // The opening street run is a lead-in, not one of the visits.
 const oldTownLeft=shot?.oldTownLeft||0
 if(oldTownLeft){
  const opening=choices.filter(n=>openingStops.includes(n))
  choices=opening.length?opening:openingStops.filter(permitted)
 }else if(!routeGoal&&!shot?.onward&&hypot(from.x,from.y)<550){
  // Leave the central cluster rather than chaining nearby micro-stops.
  const outside=choices.filter(n=>hypot(presets[n][0],presets[n][1])>570)
  if(outside.length)choices=outside
 }
 // Prefer destinations ahead of the actual camera motion, including strafes.
 let vx=-sin(yaw),vy=cos(yaw)
 if(shot?.duration){
  const saved=[yaw,pitch,distance,target.clone(),shot.roll],prior=new T.Vector3()
  compose(shot,Math.max(0,1-.08/shot.duration))
  placeEye(prior,target,yaw,pitch,distance)
  if(hypot(from.x-prior.x,from.y-prior.y)>.006){vx=from.x-prior.x;vy=from.y-prior.y}
  yaw=saved[0];pitch=saved[1];distance=saved[2];target.copy(saved[3]);shot.roll=saved[4]
 }
 const ahead=choices.filter(n=>{
  const dx=presets[n][0]-from.x,dy=presets[n][1]-from.y
  return dx*vx+dy*vy>.24*hypot(dx,dy)*hypot(vx,vy)
 })
 const pick=a=>a[Math.floor(Math.random()*a.length)]
 const dist=n=>hypot(presets[n][0]-from.x,presets[n][1]-from.y)
 const nearby=choices.filter(n=>dist(n)<610)
 const localAhead=ahead.filter(n=>dist(n)<610)
 const nearStreet=Math.min(hypot(from.x+245,from.y+40),hypot(from.x-360,from.y-10))<720
 const interlude=!oldTownLeft&&!shot?.onward&&!shot?.roam&&bag.length>1&&!!shot
 // Reserve the tenth transfer even when the previous run has a committed exit.
 const due=!oldTownLeft&&sinceStreet>=8
 const mode=oldTownLeft ? 1 : due ? .2 : interlude&&!routeGoal ? Math.random() : 1
 let roam=mode<.10&&reach(from.x,from.y)<.64
 const pool=oldTownLeft?choices:localAhead.length?localAhead:nearby
 let name=shot?.onward||routeGoal||pick(pool.length&&Math.random()<.57?pool:ahead.length?ahead:choices)
 let next=plan(name)
 if(oldTownLeft)next.oldTownLeft=oldTownLeft-1
 if(!due&&goldenPass(next,from,vx,vy)){
  roam=true
  next.oldTownLeft=oldTownLeft
 }else if(roam){
  const a=Math.atan2(-vx,vy),r=365,h=100+Math.random()*110
  const cx=from.x+440*vx/(hypot(vx,vy)||1),cy=from.y+440*vy/(hypot(vx,vy)||1)
  const sweep=next.dir*(.65+Math.random()*.95),radius=650+Math.random()*420
  Object.assign(next,{roam:true,x:cx-r*sin(a),y:cy+r*cos(a),z:h-r*Math.tan(.21),h:r*Math.tan(.21),a,r,travel:0,legs:null})
  next.run=t=>{
   yaw=a+sweep*t
   const x=cx+radius*(cos(yaw)-cos(a))*next.dir
   const y=cy+radius*(sin(yaw)-sin(a))*next.dir
   pitch=.21+.05*sin(pi*t)
   distance=r/cos(pitch)
   target.set(x-r*sin(yaw),y+r*cos(yaw),h+42*sin(pi*t)-r*Math.tan(pitch))
   next.roll=next.dir*.14*sin(pi*t)
  }
 }else if(nearStreet&&(mode<.39||mode<.64&&sinceStreet>=8)){
  const west=hypot(from.x+245,from.y+40)>720||hypot(from.x-360,from.y-10)<720&&(lastStreet?lastStreet!==13876334:from.x>0)
  const finish=west?-272:258
  const beyond=choices.filter(k=>(presets[k][0]-finish)*(west?-1:1)>170)
  const close=beyond.filter(k=>hypot(presets[k][0]-finish,presets[k][1])<640)
  if(close.length&&!routeGoal&&!shot?.onward)name=pick(close)
  next.onward=name
  streetRun(next,lastStreet=west?13876334:13876403)
 }else if(!due&&mode<.45&&canalRun(next,from,presets[name])&&hypot(next.x-from.x,next.y-from.y)<630){
  next.onward=name
 }else if(!oldTownLeft){
  // A distant destination remains in the bag until its own shot is reached.
  // Route via a nearby mapped road or a landmark that makes forward progress.
  next=next.canal?plan(name):next
  const far=dist(name)>745
  if(far)routeGoal=name
  const low=due||sinceStreet>=2||Math.random()<.32
  if((far||mode<.79)&&(corridorRun(next,from,presets[name],false,low)||
    due&&corridorRun(next,from,presets[name],false,true,true)||
    corridorRun(next,from,presets[name],true,due))){
   next.onward=name
  }else if(far){
   const [tx,ty]=presets[name],D=dist(name)
   const midway=nearby.filter(n=>dist(n)>165&&hypot(presets[n][0]-tx,presets[n][1]-ty)<D-240)
   if(midway.length){
    name=pick(midway)
    next=plan(name)
   }else{
    // Across water and industrial gaps use a moving reveal between short legs.
    const a=Math.atan2(from.x-tx,ty-from.y),r=165,h=94+Math.random()*64
    const run=Math.min(410,D*.42),lead=Math.min(345,D*.35)
    const x=from.x-lead*sin(a),y=from.y+lead*cos(a),side=next.dir*44
    Object.assign(next,{kind:'crossing',onward:name,a,r,h:r*Math.tan(.19),x:x-r*sin(a),y:y+r*cos(a),z:h-r*Math.tan(.19),seconds:run/21,legs:null,travel:0})
    next.run=t=>{
     const bend=side*sin(pi*t)**2
     yaw=a+.26*next.dir*sin(2*pi*t)
     pitch=.19+.18*sin(pi*t)**2
     distance=r/cos(pitch)
     target.set(x-run*t*sin(a)+bend*cos(a)-r*sin(yaw),y+run*t*cos(a)+bend*sin(a)+r*cos(yaw),h+26*sin(pi*t)**2-r*Math.tan(pitch))
     next.roll=next.dir*.12*sin(2*pi*t)
    }
   }
  }
 }
 sinceStreet=next.street?0:sinceStreet+1
 if(!next.onward&&!roam){
  if(name===routeGoal)routeGoal=null
  visited.push(name);if(visited.length>3)visited.shift()
  bag=bag.filter(k=>k!==name)
 }
 const {x,y,z}=next
 const eye=new T.Vector3(),end=new T.Vector3(),focus=new T.Vector3()
 routeEye(eye,target,yaw,pitch,distance)
 const range=hypot(x-eye.x,y-eye.y)
 const long=roam,high=range>360&&Math.random()<.12
 const side=Math.random()<.5?-1:1
 // Cap even the endpoint tangent at 19 degrees. Short hops arc less.
 const bend=side*(.028+.048*Math.random())*Math.min(1,range/380)
 const path=flightArc(bend)
 const peak=high?285+Math.random()*65:long?175+Math.random()*80:clamp(range*.12,72,235)
 const wrap=v=>Math.atan2(sin(v),cos(v))
 // Turn the camera back along the inbound course while the eye carries on.
 if(next.kind!=='wideOrbit'&&!next.run&&range>550&&Math.random()<.027){
  const a=Math.atan2(x-eye.x,eye.y-y),r=clamp(next.r,65,158)
  const h=Math.max(68,next.h),slide=90+Math.random()*110
  Object.assign(next,{kind:'lookBack',reverse:true,a,r,h,legs:null,travel:0})
  next.run=t=>{
   const run=r+slide*t*(1.45-.45*t)
   yaw=a+next.dir*.19*t*t
   target.set(x,y,z)
   const height=h+26*t
   distance=hypot(run,height)
   pitch=Math.atan2(height,run)
  }
 }
 const spiral=next.kind!=='wideOrbit'&&demoStops>=10&&!next.run&&range>next.r*2.5&&Math.random()<.32
 if(spiral){
  const drop=next.span*(.36+.44*Math.random())
  Object.assign(next,{kind:'inward',legs:null,travel:0,side:0,tilt:0,
   h:Math.max(39,Math.min(next.h,Math.max(53,next.r*.44)))+drop,up:-drop,r:Math.max(86,next.r),out:-.16-.16*Math.random(),
   turn:next.dir*pi*(1.5+.5*Math.random()),flow:true})
 }
 // Preorient the entire shot. Keep the eye on its original arc around
 // the subject with no continuous yaw correction or extra camera roll.
 if(!spiral&&!next.run&&next.skyline&&typeof tourSun==='function'){
  const light=tourSun(range/24+16)
  if(light&&light.z>-.155&&light.z<.24&&Math.random()<.86){
   const pose=[yaw,pitch,distance,target.clone()]
   compose(next,.5)
   const correction=wrap(Math.atan2(-light.x,light.y)-yaw+next.dir*.19)
   next.a+=correction
   next.sunPitch=clamp(.325-Math.max(0,light.z),.105,.305)
   yaw=pose[0];pitch=pose[1];distance=pose[2];target.copy(pose[3])
  }
 }
 // Match the horizontal tangent of the inbound sweep to the descending orbit.
 const intercept=Math.atan(path(1,1))
 for(let i=0;i<(spiral?6:1);i++){
  if(spiral)next.a=Math.atan2(eye.x-(i?end.x:x),(i?end.y:y)-eye.y)+intercept+
    next.dir*pi/2-Math.atan2(-next.out,Math.abs(next.turn))*next.dir
  focus.set(x+next.travel*.5*sin(next.a),y-next.travel*.5*cos(next.a),z)
  const startR=next.skyline&&!next.run?hypot(next.r,1.98*next.h):next.r
  routeEye(end,focus,next.a,Math.atan2(next.h,startR),hypot(next.h,startR))
 }
 // An orbit may otherwise start on the far side of a large landmark.
 if(!next.run&&hypot(end.x-eye.x,end.y-eye.y)>800){
  next.a=Math.atan2(eye.x-x,y-eye.y)+next.dir*.38
  focus.set(x+next.travel*.5*sin(next.a),y-next.travel*.5*cos(next.a),z)
  const R=next.skyline?hypot(next.r,1.98*next.h):next.r
  routeEye(end,focus,next.a,Math.atan2(next.h,R),hypot(next.h,R))
 }
 const dx=end.x-eye.x,dy=end.y-eye.y,length=hypot(dx,dy)
 const bearing=Math.atan2(-dx,dy)
 const duration=clamp(4.5+length/730+Math.abs(wrap(next.a-yaw))*.55,5,12)
 // Preserve the actual outgoing eye velocity through the launch.
 const velocity=new T.Vector3()
 let spin=0
 if(shot?.duration){
  // Use two nearby points on the outgoing shot, never the gap between
  // an interrupted/clamped pose and the planned end of that shot.
  const pose=[yaw,pitch,distance,target.clone(),shot.roll]
  const at=clamp(shot.duration-remaining,0,shot.duration)
  const dt=Math.min(.025,at)
  if(dt>.001){
   compose(shot,at/shot.duration)
   const prevYaw=yaw
   const here=new T.Vector3()
   routeEye(here,target,yaw,pitch,distance)
   compose(shot,(at-dt)/shot.duration)
   routeEye(velocity,target,yaw,pitch,distance)
   velocity.sub(here).multiplyScalar(-1/dt).clampLength(0,Math.min(26,length*.18))
   spin=clamp(wrap(prevYaw-yaw)/dt,-.45,.45)
  }
  yaw=pose[0];pitch=pose[1];distance=pose[2];target.copy(pose[3]);shot.roll=pose[4]
 }
 flight={fromFPV:isFPVRun(shot),departureFocus:target.clone(),velocity,spin,name,next,x,y,z,eye,end,focus,dx,dy,path,long,high,bearing,
  startYaw:yaw,startPitch:pitch,startD:distance,time:0,duration,
  lift:clamp(peak-(eye.z+end.z)*.5,0,length*.21),lead:1.55,
  cruiseYaw:yaw+wrap(bearing-yaw),exitTurn:wrap(next.a-bearing)}
 bankDeparture(flight)
 const leg=hypot(flight.dx,flight.dy,end.z-flight.eye.z,2*flight.lift)
 const delay=flight.depart?.seconds||0
 flight.duration=delay+Math.max(duration,leg/(22.5+3*Math.random())+(flight.depart?2:3))
 // Delay the moving intercept for short hops. A rapidly advancing street
 // entrance can otherwise overtake the entire remaining approach.
 next.lead=flight.lead=clamp(hypot(flight.dx,flight.dy)/105,.28,1.55)
 next.duration=next.seconds|| (next.legs||roam?22+8*Math.random():15+15*Math.random())+flight.lead
 // Normalize angular pace independently of arc length and preserve intercept time.
 if(!next.run&&!next.legs&&next.turn){
  const degrees=Math.abs(next.turn)/rad
  next.duration=flight.lead+degrees/(next.flow?6.6:3.85)
 }
 // Count actual visits only. Keep the opening reel moving between stops.
 if(demoStops<10&&!next.onward&&!next.roam){
  next.duration=flight.lead+(next.legs||next.turn||next.reverse?12:9)+3*Math.random()
 }
 if(next.kind==='wideOrbit'&&!next.run)next.duration=flight.lead+28
 shot=null
}
// Rate-limit time along the actual 3D eye path, including dives and orbits.
const tourStart=new T.Vector3(),tourEnd=new T.Vector3()
// Transfers, free flights and mapped runs fly the quad. Location shots
// use the planner's stabilized eye and a level horizon, including flybys.
function isFPVRun(s){
 return s?.kind!=="golden" && !!(s?.street||s?.corridor||s?.canal||s?.roam||s?.kind==='crossing')
}
function fpvWeight(f,s){
 const ramp=T.MathUtils.smootherstep
 if(!f)return isFPVRun(s)?1:0
 const launch=f.fromFPV?1:ramp(f.time,0,Math.min(1.65,f.duration*.35))
 const approach=isFPVRun(f.next)?1:ramp(f.duration-f.time,0,Math.min(2.6,f.duration*.48))
 return launch*approach
}
const physicalEye=new T.Vector3(),lastStableEye=new T.Vector3(),stableVelocity=new T.Vector3()
let stableSample=false
function tourFrame(dt){
 if(!flight&&!shot)return advanceTour(dt)
 placeEye(tourStart,target,yaw,pitch,distance)
 const f=flight,at=f?.time,left=remaining
 let step=f?Math.min(dt,f.duration-at):Math.min(dt,Math.max(0,left))
 for(let i=0;i<12;i++){
  advanceTour(step)
  // Spend the fractional frame on the new move at both boundaries.
  // Never replay time dropped by the route speed limiter.
  if(f!==flight){
   if(i===0&&dt-step>1e-8)tourFrame(dt-step)
   return
  }
  placeEye(tourEnd,target,yaw,pitch,distance)
  const travel=tourEnd.distanceTo(tourStart)
  if(!dt||travel<=26.7*dt||i===11){
   if(f&&f.time>=f.duration){
    arrive(f)
    if(i===0&&dt-step>1e-8)tourFrame(dt-step)
   }
   return
  }
  step*=i<3?26.55*dt/travel:.5
  if(f)f.time=at
  remaining=left
 }
}
function advanceTour(dt){
 if(!flight){
  remaining-=dt
  if(shot)compose(shot,clamp(1-remaining/shot.duration,0,1))
  if(remaining<=0)flyNext()
  return
 }
 const f=flight
 f.time=Math.min(f.duration,f.time+dt)
 const delay=f.depart?.seconds||0
 if(f.time<delay)return flyDeparture(f)
 const elapsed=f.time-delay,span=f.duration-delay
 const t=elapsed/span,smooth=T.MathUtils.smoothstep
 // Integrated trapezoidal speed, short launch, long braking tail.
 const launch=Math.min(.22,4/span),brake=Math.min(.41,7/span)
 const ramp=v=>v*v*v*(1-.5*v)
 const area=1-(launch+brake)/2
 let k=t<launch?launch*ramp(t/launch)/area:t>1-brake?1-brake*ramp((1-t)/brake)/area:(t-launch/2)/area
 if(f.depart){
  // Start the acceleration ramp at the turn's exit speed. Redistribute
  // the rest of the distance over the normal cruise and braking profile.
  const v=f.depart.arcSpeed*span/hypot(f.dx,f.dy)*cos(Math.atan(f.path(0,1)))
  const width=Math.min(launch,.7/v)
  const q=Math.min(1,t/width)
  k=k*(1-v*width*.5)+v*width*(q-ramp(q))
 }
 const curve=f.path(k)
 const tangent=Math.atan(f.path(k,1))
 const enter=smooth(t,0,Math.min(.39,5/span)),exit=smooth(t,1-Math.min(f.next.reverse?.6:.48,(f.next.reverse?13:9)/span),1)
 const blend=enter*(1-exit)
 const approach=clamp((f.time-f.duration+2*f.lead)/(2*f.lead),0,1)
 const lead=f.lead*approach*approach
 compose(f.next,lead/f.next.duration)
 const arrivalYaw=yaw-f.next.a,arrivalPitch=pitch,arrivalD=distance
 routeEye(f.end,target,yaw,pitch,distance)
 const h=4*k*(1-k)
 const carry=1.6*(1-Math.exp(-f.time/1.6))*(1-smooth(t,.08,.54))
 const eyeX=f.velocity.x*carry+f.eye.x+(f.end.x-f.eye.x)*k-f.dy*curve
 const eyeY=f.velocity.y*carry+f.eye.y+(f.end.y-f.eye.y)*k+f.dx*curve
 const eyeZ=(f.climbCarry||0)*elapsed*(1-smooth(elapsed,0,Math.min(5,span*.7)))+f.velocity.z*carry+f.eye.z+(f.end.z-f.eye.z)*k+h*f.lift
 // Look through the turn on longer runs. Keep short hops framed on the subject.
 const cruise=smooth(hypot(f.dx,f.dy),170,990)
 const direct=Math.atan2(sin(f.next.a-f.startYaw),cos(f.next.a-f.startYaw))
 // Aim along one stable chord first. Ease into following the changing
 // tangent after the pan, without steering back towards the first bend.
 const settleTime=Math.min(span*.39,5)
 const initial=Math.atan(f.path(0,1))
 const follow=smooth(elapsed,f.depart?0:settleTime,f.depart?2.8:Math.min(span*.67,settleTime+3))
 const course=initial+(tangent-initial)*follow
 const aligned=f.next.kind==='golden'?0:f.depart||f.next.reverse||f.next.street||f.long?1:Math.abs(f.cruiseYaw+f.exitTurn-f.startYaw)<=pi?cruise:Math.round(cruise)
 // Blend headings before easing. Mixing pans of different durations
 // caused a short counter-pan on intermediate-distance transfers.
 const launchTurn=direct*(1-aligned)+(f.cruiseYaw-f.startYaw+initial)*aligned

 yaw=departurePan(f.startYaw,launchTurn,f.spin,elapsed,aligned===0?span:settleTime)
   +aligned*(course-initial+(f.exitTurn-course)*exit)+arrivalYaw*exit
 if(f.depart)yaw=f.cruiseYaw+course*(1-exit)+(f.exitTurn+arrivalYaw)*exit
 pitch=f.startPitch*(1-enter)*(1-exit)+arrivalPitch*exit+blend*(f.long?11:highAngle(f,k))*rad
 distance=f.startD*(1-enter)*(1-exit)+arrivalD*exit+blend*(f.long?235:320)
 target.set(eyeX-distance*cos(pitch)*sin(yaw),eyeY+distance*cos(pitch)*cos(yaw),eyeZ-distance*sin(pitch))
 f.roll=Math.tanh(f.path(k,2)*1.3)*blend*(f.long?6:4)*rad+(f.next.roll||0)*exit
 }
function arrive(f){
  if(f.name&&!f.next.roam&&!f.next.onward)demoStops++
  $('places').value=f.next.roam||f.next.onward?'':f.name

  linger(f.next)
}
function highAngle(f,k){return f.high?14+5*k:10+4*k}
demo.onchange=()=>{
 stopSeason()
 leaveAcro();guiding=false
 document.body.classList.toggle('showTour',demo.checked)
 if(demo.checked){orbit.checked=true;lastSunPass=0;demoStops=0;bag=[];routeGoal=null;flyNext()}
 else{shot=null;flight=null}
}
canvas.addEventListener('pointerdown',endDemo,true)
canvas.addEventListener('wheel',endDemo,{capture:true,passive:true})
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'||(!/INPUT|SELECT/.test(e.target.tagName)&&/^[wasdeq]$/i.test(e.key)))endDemo()
},true)
orbit.onchange=()=>{leaveAcro();endDemo();if(orbit.checked)rollCamera();else shot=null}
function view(name){
 leaveAcro()
 endDemo()
 if(name!=='Recent'&&$('recent')){$('recent').value='';$('recentNote').textContent=''}
 const [x,y,z,a,b,d]=presets[name]
 if(name.startsWith('Shop')||['Everest Himal','Tori gate','Rauma Flikk 2022','Market rows','Textiles','Pappilankatu','Bridal','Books','Marela','Kitukränn','Kirsti','Pinnala','Kalatori','Ruins','Tammela','Naulamäki'].includes(name))$('mode').value='color'
 if(name!=='Pin'){
  $('address').value='';$('linkStatus').textContent=''
 }
 $('copyUrl').hidden=true
 $('places').value=name
 target.set(x,y,z);travel(target,0,0);yaw=a*rad;pitch=b*rad;distance=d
 if(orbit.checked)rollCamera()
 $('info').hidden=true

 updateLight()
}
// Keep stable camera keys for previously shared links.
const placeLabels={
 'Northern sky':'Pohjoinen taivas',Archipelago:'Saaristo','Northern woods':'Pohjoiset metsät',
 'Savila court':'Savilan piha','Kanali lights':'Kanalin valot',Boulevard:'Puistokatu',
 'Forest edge':'Metsänreuna','District edge':'Kaupunginosan reuna',Churchyard:'Kirkkopiha',
 'Fere side':'Feren sivusta','Pyynpää houses':'Pyynpään talot','Kuninkaankatu east':'Kuninkaankadun itäpää',
 'Gallery 36':'Galleria 36','Town hall clock':'Raatihuoneen kello','Church clock':'Kirkon kello',
 'Winter square':'Talvinen tori','Snow at the eaves':'Lumiset räystäät','Miniature Tori':'Tori pienoiskoossa',
 Roundabout:'Liikenneympyrä','Rauma coast to golf':'Rannikolta golfkentälle','Old station':'Vanha rautatieasema',
 'Station tracks':'Ratapiha','Canal basin':'Kanalin allas','Kanali west':'Kanalin länsipää',
 Hospital:'Sairaala',District:'Kaupunginosa','Sunrise skyline':'Kaupunki auringonnousussa',
 'Golden skyline':'Kaupunki kultaisessa valossa','Tori gate':'Torin portti','Market rows':'Torikojut',
 Shop:'Myymälä',Textiles:'Tekstiilikauppa','Shop above':'Myymälä ylhäältä',Courtyards:'Sisäpihat',
 'Town hall':'Vanha raatihuone',Canal:'Kanali',Church:'Pyhän Ristin kirkko',Bridal:'Morsiusliike',
 Books:'Kirjakauppa',Ruins:'Pyhän Kolminaisuuden kirkon rauniot','Northern timber bridge':'Pohjoinen puusilta',
 'Vähämaanpuisto bridge':'Vähämaanpuiston silta','Anderssoninsilta close':'Anderssoninsilta läheltä',
 'Kanali footbridge':'Kanalin kävelysilta','300 m':'Ilmakuva 300 m','Penunvahe southwest':'Penunvaheen lounaisosa'
}
const placeLabel=k=>placeLabels[k]||k.replace(/katu bridge$/,'kadun silta')
const placeholder=new Option('Valitse kohde…','')
placeholder.disabled=true
$('places').add(placeholder)
for(const name of Object.keys(presets).sort((a,b)=>placeLabel(a).localeCompare(placeLabel(b),'fi')))
 $('places').add(new Option(placeLabel(name),name))
$('places').value='Tori'
// The release includes only public area labels and framing, never review evidence.
if($('recentData')){
 const recent=JSON.parse($('recentData').textContent).slice(0,10).map(([k,...v])=>[placeLabel(k),...v])
 $('recentBox').hidden=!recent.length
 recent.forEach(([label,date],i)=>{
  const d=new Date(date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})
  $('recent').add(new Option(label+' · '+d,String(i)))
 })
 $('recent').onchange=()=>{
  if(!$('recent').value){$('recentNote').textContent='';return}
  const [label,date,n,x,y,a,b,d]=recent[Number($('recent').value)]
  presets.Recent=[x,y,surfaceElevation(x,y)+2.5,a,b,d]
  let entry=Array.from($('places').options).find(o=>o.value==='Recent')
  if(!entry){entry=new Option(label,'Recent');$('places').add(entry)}
  entry.textContent=label
  $('recentNote').textContent=n+(n===1?' building':' buildings')+' updated · '+date
  view('Recent')
 }
}
$('places').onchange=()=>view($('places').value)
const day=$('day'),hour=$('hour'),sky=$('sky'),snow=$('snow')
const air={
 horizonWidth:{value:.055},coastLight:uniforms.coastLight,localSky:{value:new T.Matrix4()},starlight:{value:0},trail:{value:-1},
 originRay:{value:new T.Vector3()},sweep:{value:new T.Vector3()},
 zenith:{value:new T.Color()},horizon:{value:new T.Color()},rim:{value:new T.Color()},
 lunar:{value:new T.Vector3()},solar:{value:new T.Vector3()},clouds:{value:.4},elapsed:uniforms.seconds,glow:{value:1}
}
const dome=new T.Mesh(new T.SphereGeometry(13000,48,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:air,
 vertexShader:`varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 ray;
 uniform vec2 coastLight; uniform vec3 zenith,horizon,rim,solar,lunar;
 uniform float horizonWidth,elapsed,clouds,glow,trail,starlight; uniform vec3 originRay,sweep;
 float randAt(vec2 p){
  vec3 r=fract(p.xyx*vec3(.1031,.103,.0973));
  r+=dot(r,r.yzx+33.33);
  return fract((r.x+r.y)*r.z);
 }
 float field(vec2 p){
  vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  return mix(mix(randAt(i),randAt(i+vec2(1,0)),u.x),mix(randAt(i+vec2(0,1)),randAt(i+1.),u.x),u.y);
 }
 float mist(vec2 p){
  float v=0.,a=.54;
  for(int j=0;j<5;j++){v+=a*field(p);p=mat2(1.72,1.12,-1.12,1.72)*p+3.1;a*=.49;}
  return v;
 }
 ${cloudField}
 void main(){
  vec3 d=normalize(ray);
  float h=max(0.,d.z),s=max(0.,dot(d,solar));
  float halo=pow(s,9.)*glow;
  vec3 sky=mix(horizon,zenith,1.-exp(-3.7*h));
  sky+=rim*(halo*.54+pow(s,120.)*glow)*smoothstep(0.,.062,h);
  float n;
  float opacity=cloudCover(d,n);
  vec3 vapour=mix(horizon,zenith,.45)*(.55+.55*(1.-n))+rim*(.19+halo)*(.96-n);
  if(coastLight.x>0.){
   float pink=coastLight.y;
   float facing=pow(s,3.);
   vec3 apricot=mix(vec3(1.,.66,.28),vec3(1.,.18,.12),pink);
   float ribbon=exp(-9.*abs(h-.065));
   vec3 sunset=mix(horizon,zenith,1.-exp(-4.6*h));
   sunset+=apricot*(ribbon*(.24+.64*facing)+halo*.39+pow(s,95.)*glow);
   vec3 underside=mix(vec3(.125,.14,.15),vec3(.052,.046,.128),pink);
   vec3 lining=apricot*(.23+facing)*smoothstep(.04,.44,.88-n);
   sky=mix(sky,sunset,coastLight.x);
   vapour=mix(vapour,underside+lining,coastLight.x);
  }
  // Sunlit tops and a coloured lower rim, strongest under broken clouds.
  float crest=smoothstep(.04,.8,opacity)*(1.-smoothstep(.77,1.,opacity));
  float scallop=field(d.xy*6./(h+.16)+elapsed*vec2(.045,.016));
  vapour+=rim*crest*(.055+.42*halo+.14*coastLight.x)*(.32+.8*scallop);
  vapour*=.82+.3*scallop;
  vapour+=vec3(.39,.42,.46)*smoothstep(.05,.42,solar.z)*(1.-clouds*.7)*(1.-smoothstep(.46,.79,n));
  sky=mix(sky,vapour,opacity*.96);
  // Carry the gradient down to the distant terrain. Keep the solar disc independent.
  sky=mix(horizon,sky,smoothstep(-.012,horizonWidth+.068*(1.-smoothstep(-.14,.02,solar.z)),d.z));
  sky+=vec3(1.,.84,.58)*glow*(1.-opacity)*2.*smoothstep(.99987,.99996,s)*smoothstep(-.006,.002,d.z);
  // Slightly enlarge the disc for readability. Surface normals face the observer.
  float md=length(d-lunar);
  if(md<.095&&d.z>0.){
   float radius=.0095;
   vec3 tangent=(d-lunar*dot(d,lunar))/radius;
   vec3 normal=tangent-lunar*sqrt(max(0.,1.-dot(tangent,tangent)));
   float lit=smoothstep(-.035,.035,dot(normal,solar));
   float disc=1.-smoothstep(radius-.00055,radius+.00055,md);
   float phase=.5-.5*dot(lunar,solar);
   float vis=(1.-opacity)*smoothstep(0.,.042,d.z)*(1.-.78*smoothstep(-.1,.2,solar.z));
   sky+=vec3(.89,.92,1.)*vis*(disc*(.019+1.6*lit)+phase*.17*exp(-md*64.));
  }
  if(trail>=0.&&dot(d,originRay)>.89){
   float along=atan(dot(d,sweep),dot(d,originRay));
   float width=max(.0006,fwidth(along)*.56);
   float across=dot(d,cross(originRay,sweep))/width;
   float lag=.36*trail-along;
   float flash=smoothstep(0.,.09,trail)*(1.-smoothstep(.62,1.,trail));
   float tail=exp(-max(0.,lag)*24.)*smoothstep(-2.*width,0.,lag);
   sky+=vec3(.69,.85,1.)*flash*tail*exp(-across*across)*starlight*(1.-opacity)*1.8;
  }
  // Stable interleaved gradient noise before the 8-bit linear target.
  float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  sky+=grain*(1.-smoothstep(-.12,.08,solar.z))/255.;
  gl_FragColor=vec4(max(sky,vec3(0.)),1.);
  #include <colorspace_fragment>
 }`
}))
dome.frustumCulled=false;dome.renderOrder=10;scene.add(dome)
const stars=makeStars(scene,air,dome)
let baseHaze=0
// Delay the 24-second seasonal blend by 15 seconds of camera travel.
// The next shot is the central street run, including its exit loop.
function openingSeason(){
 const delay=15
 if(shot?.intro)return clamp(1-(remaining+delay)/shot.duration,0,1)
 if(shot?.central)return clamp(1+(shot.duration-remaining-delay)/openingDuration,0,1)
 return null
}
const openingDuration=24
const climate=raumaClimate(Object.assign(id=>$(id),{rateAt:ms=>demoSpeed(solarAt(ms).direction.z),flight:()=>flight,descent:openingSeason,earlyTour:()=>demoStops<=10,opening:()=>shot?.intro||flight?.next.central||shot?.central,stop:()=>{if(demo.checked||seasonal)endDemo()}}),updateLight)
const wx=climate.state
function atmosphere(up,light,clear,decl){
 const style=Number($('styling').value)/100
 $('styleAmount').value=$('styling').value+'%'
 const baseSun=sun.color.clone(),baseSky=ambient.color.clone(),baseGround=ambient.groundColor.clone()
 const direct=sun.intensity,fill=ambient.intensity
 const cloud=wx.cloud,over=T.MathUtils.smoothstep(cloud,.32,.96)
 const frost=wx.cold*over
 const gold=T.MathUtils.smoothstep(up,-.16,.025)*(1-T.MathUtils.smoothstep(up,.075,.32))

 air.solar.value.subVectors(sun.position,sun.target.position).normalize()
 air.clouds.value=cloud
 air.glow.value=clamp((up+.065)*13,0,1)*(clear?1:.22)
 air.zenith.value.set(clear?0x367ac0:0x788da6).multiplyScalar(.16+.84*light)
 air.horizon.value.set(clear?0xc4e2f5:0xd3dce6).lerp(new T.Color(0xffc694),gold).multiplyScalar(.19+.81*light)
 air.rim.value.set(0xffe6bb).lerp(new T.Color(0xff9653),gold).multiplyScalar(.15+.85*light)
 const plainHorizon=air.horizon.value.clone(),plainZenith=air.zenith.value.clone(),plainRim=air.rim.value.clone()
 if(gold>0){
  ambient.color.lerp(new T.Color(0xb3b6ea),gold)
  ambient.groundColor.lerp(new T.Color(0xe5a77f),gold)
  sun.color.lerp(new T.Color(0xff9951),gold)
  sun.intensity=clamp(up*17,0,1)*(2.1+gold*1.14)
 }
 // Ease back to the usual daylight palette above roughly 15 degrees.
 const lowSun=clear?1-T.MathUtils.smoothstep(up,.055,.26):0
 uniforms.goldenLight.value=lowSun*style
 if(lowSun>0){
  sun.color.lerp(new T.Color(0xffa43e),lowSun*.68)
  sun.intensity*=1+.21*lowSun
  ambient.groundColor.lerp(new T.Color(0xffb66a),lowSun*light*.32)
 }
 // Clear high sun: stronger key, cooler skylight and less ground bounce.
 const noon=clear?T.MathUtils.smoothstep(up,.26,.68):0
 uniforms.dayContrast.value=noon*style
 if(noon>0){
  sun.intensity*=1+.59*noon
  sun.color.lerp(new T.Color(0xffefd7),noon)
  ambient.intensity*=1-.39*noon
  ambient.color.lerp(new T.Color(0xb6d2fb),noon)
  ambient.groundColor.lerp(new T.Color(0xd3c5b8),noon)
  air.zenith.value.lerp(new T.Color(0x2466a5),noon*.65)
  air.horizon.value.lerp(new T.Color(0xa6c8e8),noon*.7)
 }
 // Extended shoulders around astronomical dusk and dawn.
 const rising=air.solar.value.x>0
 const evening=(1-T.MathUtils.smoothstep(up,.06,.30))*T.MathUtils.smoothstep(up,-.21,-.055)*(1-.83*frost)
 const pink=(1-T.MathUtils.smoothstep(up,-.012,.063))*(rising?.68:1)
 uniforms.coastLight.value.set(evening*style,pink)
 if(evening>0){
  const tone=(a,b)=>new T.Color(a).lerp(new T.Color(b),pink)
  air.horizon.value.lerp(tone(0xc3b89b,0x63577d),evening)
  air.zenith.value.lerp(tone(0x50758a,0x443b6a),evening)
  air.rim.value.lerp(tone(0xffbf55,rising?0xff7025:0xff746b),evening)
  ambient.color.lerp(tone(0x95b5ce,0x6979ae),evening)
  ambient.groundColor.lerp(tone(0x997851,0x765474),evening)
  ambient.intensity*=1-.32*evening
  sun.color.lerp(tone(0xffb74d,0xff7955),evening*.64)
 }
 const golden=rising?0xff742a:0xff8c41
 const warmth=(1-T.MathUtils.smoothstep(up,.018,.14))*gold
 sun.color.lerp(new T.Color(golden),warmth)
 air.glow.value*=1-.88*over
 air.zenith.value.lerp(new T.Color(0x8292ae).multiplyScalar(.13+.84*light),over*.75)
 air.horizon.value.lerp(new T.Color(0xc2cbda).multiplyScalar(.16+.78*light),over*(1-evening)*.75)
 air.zenith.value.lerp(new T.Color(0x344377).multiplyScalar(.17+.83*light),frost)
 air.horizon.value.lerp(new T.Color(0xc0b7df).multiplyScalar(.18+.82*light),frost)
 ambient.color.lerp(new T.Color(0x9fafff),frost)
 ambient.groundColor.lerp(new T.Color(0xaba2d9),frost)
 ambient.intensity+=over*(.28+.41*light)
 air.rim.value.multiplyScalar(1+cloud*.62*evening)
 // Interpolate in linear light. The sun vector and precipitation remain physical inputs.
 sun.color.lerp(baseSun,1-style)
 ambient.color.lerp(baseSky,1-style)
 ambient.groundColor.lerp(baseGround,1-style)
 sun.intensity=direct+(sun.intensity-direct)*style
 ambient.intensity=fill+(ambient.intensity-fill)*style
 air.horizon.value.lerp(plainHorizon,1-style)
 air.zenith.value.lerp(plainZenith,1-style)
 air.rim.value.lerp(plainRim,1-style)
 sun.intensity*=1-.91*over
 uniforms.goldenLight.value*=1-.85*over
 const darkness=T.MathUtils.smoothstep(-up,.08,.28)
 ambient.intensity*=1-.62*darkness
 air.horizon.value.multiplyScalar(1-.8*darkness)
 air.zenith.value.multiplyScalar(1-.7*darkness)
 // Warm the shared sky, fog and sea endpoint at low sun.
 air.horizon.value.lerp(air.rim.value,.21*uniforms.coastLight.value.x)
 air.horizonWidth.value=.012+.028*Math.sqrt(Number($('haze').value)/200)
 scene.background.copy(air.horizon.value)
 scene.fog.color.copy(scene.background)
 baseHaze=(.00105+.00155*over+.00165*frost+.007*wx.fog+.00055*Math.abs(wx.wet)+.0004*evening)*Number($('haze').value)/100
}

function solarAt(advance){
 // Approximate solar time including equation of time and Finnish longitude.
 const g=2*pi*(wx.year/12+advance/(365.2425*86400000)-.00137)
 const decl=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g)
 const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g))
 const utc=(((wx.solarTime+advance)/60000%1440)+1440)%1440
 const L=61.1284*rad,A=((utc+eq)/4-180+21.5115)*rad
 const up=sin(L)*sin(decl)+cos(L)*cos(decl)*cos(A)
 return {decl,direction:new T.Vector3(-cos(decl)*sin(A),cos(L)*sin(decl)-sin(L)*cos(decl)*cos(A),up).normalize()}
}
function demoSpeed(up){
 const step=T.MathUtils.smoothstep
 const golden=step(up,-.11,-.045)*(1-step(up,.105,.17))
 return 240*(1+step(-up,0,.045))*(1-.75*golden)
}
function tourSun(seconds){
 const ms=$('running').checked?seconds*1000:0
 return solarAt(ms*demoSpeed(solarAt(ms*wx.demoRate*.5).direction.z)).direction
}
// Monthly linear RGB anchors for a representative cereal field.
const cropEnd=new T.Vector3()
const cropYear=[
 [.19,.14,.085],[.19,.14,.085],[.19,.14,.085],[.21,.145,.081],
 [.155,.103,.057],[.176,.30,.064],[.125,.265,.045],[.49,.353,.082],
 [.41,.298,.137],[.235,.159,.079],[.17,.118,.074],[.19,.14,.085],[.19,.14,.085]
]
function updateLight(){
 // The initial view is selected before climate.init supplies solar time.
 // Its first synchronous paint will apply lighting with a valid date.
 if(!Number.isFinite(wx.solarTime)||!Number.isFinite(wx.year))return
 const mins=wx.minutes
 uniforms.homeShare.value=litHomes(mins)
 setTowerTime(Math.floor(mins))
 const {direction,decl}=solarAt(0),up=direction.z
 wx.demoRate=demoSpeed(up)
 if(up>.2||up<-.14)lastSunPass=0
 const light=clamp((up+.13)*4,0,1),clear=true
 shade.aim(direction)
 if(wx.blend){
  const {from,to,u}=wx.blend
  raumaMoon(from,air.lunar.value).lerp(raumaMoon(to,new T.Vector3()),u).normalize()
 }else raumaMoon(wx.ms,air.lunar.value)
 sun.intensity=clamp(up*8,0,1)*(clear?2.05:.36)
 sun.color.set(0xffad6b).lerp(new T.Color(0xfff4dd),clamp(up*2.3,0,1))
 ambient.color.set(0x91b3e8).lerp(new T.Color(0xe8f2ff),light)
 ambient.groundColor.set(0xe7d8c8)
 ambient.intensity=.64+light*(clear?1.36:1.88)
 scene.background.set(0x273b58).lerp(new T.Color(clear?0xb7d4e4:0xc9d1da),light)
 atmosphere(up,light,clear,decl)
 uniforms.sunRay.value.copy(air.solar.value);uniforms.sunPower.value=sun.intensity
 stars.setTime(wx.solarTime,up,true)
 air.starlight.value*=1-.94*wx.cloud**3
 uniforms.glassSky.value.copy(scene.background)

 uniforms.coverage.value=wx.depth;uniforms.night.value=T.MathUtils.smoothstep(.15-up,0,.18)
 const phase=wx.year,step=T.MathUtils.smoothstep
 uniforms.freeze.value=wx.ice??Math.max(step(phase,10.65,11.5),1-step(phase,2.4,3.55))
 for(const update of marinaSeasons)update(uniforms.freeze.value)
 if(pondJet)pondJet.geometry.setDrawRange(0,uniforms.freeze.value>.18?0:Infinity)
 // Leave the last crowns on deciduous stands into late October. The
 // calibrated viewer keeps its own calendar for the original tree set.
 const drop=individualTrees?step(phase,9.34,10.43):step(phase,9.25,10)
 uniforms.leafCycle.value.set(step(phase,8.05,individualTrees?9.13:8.9),Math.max(1-step(phase,4.1,4.85),drop))
 const palette=[.87,.85,.67,.34,.09,0,0,.03,.35,.92,.89,.87,.87],m=Math.floor(phase)
 uniforms.cropTint.value.fromArray(cropYear[m]).lerp(cropEnd.fromArray(cropYear[m+1]),step(phase-m,0,1))
 uniforms.season.value=T.MathUtils.lerp(palette[m],palette[m+1],step(phase-m,0,1))
 const mode=$('mode').value,inspect=mode!=='color'
 for(const s of shopSigns)s.visible=!inspect&&!s.userData.lost
 lanterns.visible=!inspect&&uniforms.night.value>.001
 hands.visible=!inspect
 dome.visible=!inspect
 scene.overrideMaterial=inspect?clay:null
 renderer.shadowMap.enabled=!inspect
 if(inspect)scene.background.set(mode==='ao'?0xffffff:0xe9dbc5)
 $('environment').hidden=inspect
 uniforms.isolate.value=mode==='ao'
 setAO()
 fieldBeams.visible=!inspect&&uniforms.night.value>.01
 flakes.visible=!inspect&&Math.abs(wx.wet)>.08
 snowfall.value=wx.wet>0?1:0
 flakes.geometry.setDrawRange(0,Math.floor((snowfall.value?snowCount:rainCount)*Math.min(1,Math.abs(wx.wet)*1.4)))
 flakes.material.size=wx.wet<0?.095:wx.cloud<.54?.145:.104
 snowDepth(uniforms.coverage.value,inspect)
 $('cover').value=snow.value+'%'
 $('clock').value=[Math.floor(mins/60),Math.floor(mins%60)].map(x=>String(x).padStart(2,'0')).join(':')
 renderer.shadowMap.needsUpdate=true
}
$('styling').oninput=updateLight
$('haze').oninput=updateLight
function setAO(){
 uniforms.aoWeight.value=+$('ao').checked
 uniforms.strength.value=+$('strength').value/100
 $('strength').disabled=!$('ao').checked
 $('amount').value=$('ao').checked?$('strength').value+'%':'Off'
}
$('ao').onchange=setAO
$('strength').oninput=setAO
$('mode').onchange=updateLight
let start,keys=new Set()
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(e.button!==0&&e.button!==2)return
 shot=null
 canvas.setPointerCapture(e.pointerId)
 start=[e.clientX,e.clientY,yaw,pitch,e.button===2||e.ctrlKey,target.clone()]
}
canvas.onpointermove=e=>{
 if(!start)return
 if(start[4]){
  const scale=2*distance*Math.tan(camera.fov*rad/2)/canvas.clientHeight
  const dx=(start[0]-e.clientX)*scale,dy=(e.clientY-start[1])*scale/Math.max(.35,sin(pitch))
  travel(target,cos(yaw)*dx-sin(yaw)*dy,sin(yaw)*dx+cos(yaw)*dy)
  start[0]=e.clientX;start[1]=e.clientY
  return
 }
 yaw=start[2]-(e.clientX-start[0])*.005
 pitch=clamp(start[3]+(e.clientY-start[1])*.004,-1.53,1.56)
}
canvas.onpointercancel=()=>start=null
canvas.onpointerup=e=>{
 if(!start)return
 let click=!start[4]&&hypot(e.clientX-start[0],e.clientY-start[1])<4
 start=null;if(!click)return
 let ray=new T.Raycaster()
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
 let hit=ray.intersectObjects(buildings,false)[0],info=$('info')
 info.hidden=!hit
 if(hit){
 let {label,ref,id,landmark}=hit.object.userData
 if(landmark)id=landmark
 let title=document.createElement('strong');title.textContent=label
 let link=document.createElement('a');link.textContent='OSM '+id;link.target='_blank';link.href='https://www.openstreetmap.org/way/'+id
 const source=landmark?"Reference model · estimated dimensions":id===128246362?'Drone reference · estimated masonry':id===128190401?'Street View frontage · 2024':ref?'Frontage reference · '+ref:'Estimated appearance'
 info.replaceChildren(title,document.createElement('br'),source,document.createElement('br'),link)
 // Project the click to the nearest mapped street for a public comparison.
 let near=Infinity,street
 for(const [a,b] of roadSegments){
  const dx=b[0]-a[0],dy=b[1]-a[1]
  const f=clamp(((hit.point.x-a[0])*dx+(hit.point.y-a[1])*dy)/(dx*dx+dy*dy||1),0,1)
  const x=a[0]+f*dx,y=a[1]+f*dy,d=hypot(hit.point.x-x,hit.point.y-y)
  if(d<near){street=[x,y];near=d}
 }
 if(street){
  const [x,y]=street,angle=Math.atan2(hit.point.x-x,hit.point.y-y)/rad
  const compare=document.createElement('a')
  compare.textContent='Nearby Street View';compare.target='_blank';compare.rel='noopener noreferrer'
  compare.href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+(61.1284+y/111320).toFixed(7)+','+(21.5115+x/53750).toFixed(7)+'&heading='+Math.round((angle+360)%360)
  info.append(' · ',compare)
 }
 }
}
canvas.onwheel=e=>{shot=null;distance=clamp(distance*Math.exp(e.deltaY*.0018),3,6750)}
onkeydown=e=>{if(!['INPUT','SELECT'].includes(e.target.tagName))keys.add(e.key.toLowerCase())}
onkeyup=e=>keys.delete(e.key.toLowerCase());onblur=()=>{keys.clear();if(acro.checked)leaveAcro()}
// Depth-aware resolve. Keep nearby panes and silhouettes sharp, including
// when looking down on the whole district from above the roofs.
const buffer=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:renderer.capabilities.isWebGL2?2:0})
const resolve=new T.Scene(),screenCamera=new T.OrthographicCamera(-1,1,1,-1,0,1)
const lens=$('focus'),aperture=$('aperture')
aperture.oninput=()=>$('lensAmount').value=aperture.value+'%'
const softness=$('softness')
softness.oninput=()=>$('softAmount').value=softness.value+'%'
lens.onchange=()=>{
 $('distanceSettings').hidden=lens.value!=='distance'
 softness.oninput()
 $('lensSettings').hidden=lens.value!=='tiny'
 aperture.oninput()
}
// 40 m cells, softened across the forest edge. R = terrain, G = woodland density.
function mistField(stands){
 const w=225,h=130,data=new Uint8Array(w*h*2)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=2*(j*w+i),x=i*40-4880,y=j*40-2380
  let trees=0
  for(let b=0;b<8;b++)for(let a=0;a<8;a++)
   if(stands[(j*8+b)*1801+i*8+a]>55)trees++
  data[k]=clamp(Math.round((elevation(x,y)+12)*4),0,255)
  data[k+1]=Math.min(255,trees*7)
 }
 const map=new T.DataTexture(data,w,h,T.RGFormat)
 map.minFilter=map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
const blur={ice:uniforms.freeze,canalView:{value:false},grove:{value:null},dawn:{value:0},mistSun:air.solar,windTime:air.elapsed,
 eyeWorld:{value:camera.matrixWorld},invProj:{value:camera.projectionMatrixInverse},softSwitch:{value:0},distanceStrength:{value:0},airTint:air.horizon,airDensity:{value:0},night:uniforms.night,clearLens:{value:false},nearPlane:{value:camera.near},src:{value:buffer.texture},depthMap:{value:buffer.depthTexture},
 previousClip:{value:new T.Matrix4()},exposure:{value:0},streakLimit:{value:0},viewportFraction:{value:new T.Vector2(1,1)},texel:{value:new T.Vector2()},focusDistance:{value:1},mini:{value:0},pixelScale:{value:1}}
resolve.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:blur,depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D src,depthMap;
 uniform vec2 texel,viewportFraction;
 uniform mat4 previousClip;
 uniform float exposure,streakLimit;
 vec2 activeUV(vec2 p,float lod){
  vec2 edge=texel*exp2(ceil(lod))*.75;
  return clamp(p,edge,1.-edge)*viewportFraction;
 }
 uniform float softSwitch,distanceStrength,nearPlane,focusDistance,mini,pixelScale,night;
 uniform bool clearLens;
 uniform mat4 eyeWorld,invProj;
 uniform float ice;
 uniform bool canalView;
 uniform float dawn,windTime;
 uniform vec3 mistSun;
 uniform sampler2D grove;
 uniform vec3 airTint; uniform float airDensity;
 vec3 warmGlow(vec3 rgb){
  float excess=max(0.,rgb.r-rgb.b-.016);
  return vec3(1.,.58,.23)*excess*smoothstep(.04,.31,rgb.r);
 }
 varying vec2 v;
 void main(){
  float z=texture2D(depthMap,activeUV(v,0.)).r;
  float d=nearPlane*14500./(14500.*(1.-z)+nearPlane*z);
  // Ordinary lens keeps the entire orbit target and foreground sharp.
  float start=max(95.,focusDistance*1.08);
  float radius=clearLens?0.:2.2*distanceStrength*smoothstep(start,start+max(375.,focusDistance*.82),d);
  if(mini>0.){
   // Relative defocus plus a gentle tilt for near-vertical aerial views.
   float offset=abs(1.-focusDistance/d);
   float tilt=abs(v.y-.5)*(1.-.7*(1.-smoothstep(.07,.22,offset)));
   float coc=max(smoothstep(.055,.54,offset),smoothstep(.105,.50,tilt));
   radius=mini*10.*coc;
  }
  float r=z>=.9999999?0.:radius*pixelScale;
  vec3 c=texture2DLodEXT(src,activeUV(v,softSwitch),softSwitch).rgb;
  // Reproject into the previous camera without sampling a previous color frame.
  if(exposure>0. && z<.9999999){
   vec4 old=previousClip*vec4(v*2.-1.,z*2.-1.,1.);
   if(old.w>.001){
    vec2 span=(v-.5-.5*old.xy/old.w)*exposure;
    float px=length(span/texel);
    if(px>.65){
     span*=min(1.,streakLimit/max(.01,px));
     vec3 sum=c;
     float weight=1.;
     for(int k=-3;k<=3;k++){
      if(k==0)continue;
      vec2 uv=activeUV(v+span*(float(k)/6.),softSwitch);
      float sampleZ=texture2DLodEXT(depthMap,uv,0.).r;
      float w=1.-smoothstep(.04,.23,abs(sampleZ-z)/max(.000001,1.-z+nearPlane/14500.));
      sum+=texture2DLodEXT(src,uv,softSwitch).rgb*w;
      weight+=w;
     }
     c=mix(c,sum/weight,smoothstep(.65,1.8,px));
    }
   }
  }
  if(r>.25){
   float level=log2(max(1.,r*.86));
   vec2 stepUV=texel*r*.48;
   vec3 soft=texture2DLodEXT(src,activeUV(v+stepUV,level),level).rgb+
             texture2DLodEXT(src,activeUV(v-stepUV,level),level).rgb+
             texture2DLodEXT(src,activeUV(v+stepUV*vec2(1.,-1.),level),level).rgb+
             texture2DLodEXT(src,activeUV(v+stepUV*vec2(-1.,1.),level),level).rgb;
   c=mix(c,soft*.25,smoothstep(.25,1.35,r));
  }
  // Aerial perspective: remove local contrast gradually along the sightline.
  // Leave the sky itself and the focal neighbourhood alone.
  if(airDensity>0. && z<.9999999){
   float beyond=max(0.,d-max(78.,.87*focusDistance));
   float optical=airDensity*beyond/(1250.+focusDistance*.72);
   float veil=(1.-exp(-optical))*(.56-.18*night);
   float luma=dot(c,vec3(.2126,.7152,.0722));
   // Preserve the shared fog endpoint when the landscape is already fully faded.
   c=mix(mix(c,vec3(luma),veil*.36*(1.-smoothstep(2300.,7800.,d))),airTint,veil);
  }
  // Reflect nearby on-screen banks in the canal. The scene depth rejects
  // foreground objects. Offscreen rays fall back to the existing sky shader.
  if(canalView&&d<180.&&ice<1.){
   vec3 viewRay=(invProj*vec4(v*2.-1.,0.,1.)).xyz;
   vec3 ray=mat3(eyeWorld)*viewRay;
   vec3 water=eyeWorld[3].xyz+ray*d;
   float level=max(0.,2.15+.001*water.x+.00033*min(0.,water.x+500.))-6.13;
   float grazing=1.-smoothstep(.26,.82,-normalize(ray).z);
   if(abs(water.z-level)<.055&&grazing>0.&&ray.z<0.){
    vec2 p=water.xy;
    float t=windTime*.43;
    float ripple=sin(dot(p,vec2(.65,.39))+t+sin(.22*p.y))+.4*sin(1.7*p.x-.81*p.y-t);
    vec3 n=normalize(vec3(.009*ripple,.013*cos(.31*p.x+.88*p.y-t),1.));
    vec3 bounce=reflect(normalize(ray),n)*mat3(eyeWorld);
    vec2 scale=.5/vec2(invProj[0].x,invProj[1].y);
    float lastT=0.;
    for(int i=1;i<=12;i++){
     float reach=.54*float(i*i);
     vec3 q=viewRay*d+bounce*reach;
     if(q.z>=-.2)break;
     vec2 st=.5-scale*q.xy/q.z;
     vec2 edge=min(st,1.-st);
     if(min(edge.x,edge.y)<=0.)break;
     float depth=texture2DLodEXT(depthMap,activeUV(st,0.),0.).r;
     float sceneZ=nearPlane*14500./(14500.*(1.-depth)+nearPlane*depth);
     if(-q.z>sceneZ){
      float lo=lastT,hi=reach;
      for(int j=0;j<3;j++){
       float mid=.5*(lo+hi);
       q=viewRay*d+bounce*mid;
       st=.5-scale*q.xy/q.z;
       depth=texture2DLodEXT(depthMap,activeUV(st,0.),0.).r;
       sceneZ=nearPlane*14500./(14500.*(1.-depth)+nearPlane*depth);
       if(-q.z>sceneZ)hi=mid;else lo=mid;
      }
      float confidence=(1.-smoothstep(.6,3.,abs(-q.z-sceneZ)))*smoothstep(.0,.09,min(edge.x,edge.y));
      float fade=(1.-smoothstep(65.,110.,eyeWorld[3].z))*(1.-smoothstep(80.,180.,d))*(1.-smoothstep(48.,78.,reach))*(1.-ice);
      vec3 reflection=texture2DLodEXT(src,activeUV(st,1.65+.45*abs(ripple)),1.65+.45*abs(ripple)).rgb;
      c=mix(c,reflection,.36*grazing*confidence*fade);
      break;
     }
     lastT=reach;
    }
   }
  }
  // Sample only the last stretch of air in front of visible woodland.
  if(dawn>0. && d>110. && d<4200.){
   vec3 ray=mat3(eyeWorld)*(invProj*vec4(v*2.-1.,0.,1.)).xyz;
   vec3 hit=eyeWorld[3].xyz+ray*d;
   if(hit.z<65.){
    vec3 dir=normalize(ray);
    float forwardGlow=smoothstep(.35,1.,dot(dir,mistSun));
    float bank=0.;
    for(int i=0;i<5;i++){
     float t=float(i);
     vec3 p=hit-dir*(3.+t*(9.+4.*t));
     vec2 uv=(p.xy+vec2(4900.,2400.))/vec2(9000.,5200.);
     vec2 field=texture2D(grove,uv).rg;
     vec2 edge=min(uv,1.-uv);
     float fade=smoothstep(0.,.025,min(edge.x,edge.y));
     vec2 q=p.xy-vec2(.52,.18)*windTime;
     float wisp=.5+.27*sin(dot(q,vec2(.019,.032)))+.23*sin(dot(q,vec2(.047,-.021)));
     float height=p.z+12.-field.r*63.75;
     float layer=smoothstep(-5.,1.,height)*(1.-smoothstep(2.+3.*wisp,9.+7.*wisp,height));
     bank+=fade*field.g*layer*(.35+.85*wisp);
    }
    float strength=dawn*smoothstep(110.,470.,d)*(1.-smoothstep(1950.,4200.,d));
    vec3 tint=mix(vec3(.58,.65,.76),mix(airTint,vec3(1.,.76,.49),.46),forwardGlow);
    c=mix(c,tint,strength*(.18+.36*forwardGlow)*(1.-exp(-.55*bank)));
   }
  }
  // Reuse the lens mip chain. Warm highlights spread into darker pixels.
  if(night>.001){
   float lod=log2(max(1.,pixelScale));
   vec3 tight=texture2DLodEXT(src,activeUV(v,2.1+lod),2.1+lod).rgb;
   vec3 wide=texture2DLodEXT(src,activeUV(v,3.55+lod),3.55+lod).rgb;
   // Soften broad warm surfaces at both sun crossings, preserving bright lamp cores.
   float lowSun=(1.-smoothstep(.055,.20,mistSun.z))*smoothstep(-.13,-.035,mistSun.z);
   float spread=1.-.5*lowSun*(1.-smoothstep(.75,1.35,tight.r));
   c+=night*spread*(1.-smoothstep(.24,.88,c.r))*(warmGlow(tight)*.34+warmGlow(wide)*.52);
  }
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`
})))
buffer.texture.generateMipmaps=true
buffer.texture.minFilter=T.LinearMipmapLinearFilter
const transitBuffer=new T.WebGLRenderTarget(1,1,{samples:buffer.samples,depthTexture:new T.DepthTexture(1,1)})
transitBuffer.texture.generateMipmaps=true
transitBuffer.texture.minFilter=T.LinearMipmapLinearFilter
// Compile against the drawing pass that will actually use the lighting.
// The gunship has a different colour target from the city viewer.
function warmLandmarks(){
  for(const mesh of buildings){
   if(mesh.material===mat||mesh.material===interiors)continue
   if(mesh.userData.landmark||gunshipRequested)
    renderer.compileAsync(mesh,camera,scene).catch(console.warn)
  }
  // Compile one representative of each shared street shader before
  // a distant pan first reveals a shop window or bridge.
  for(const sample of [scene.children.find(m=>m.material===interiors),scene.children.find(m=>m.userData.span)]){
   if(sample)renderer.compileAsync(sample,camera,scene).catch(console.warn)
  }
}
function warmTransit(){
  const scale=Math.min(.68,.86/renderer.getPixelRatio())
  transitBuffer.setSize(Math.round(canvas.width*scale),Math.round(canvas.height*scale))
  renderer.setRenderTarget(transitBuffer)
  warmLandmarks()
  renderer.clear()
  renderer.setRenderTarget(null)
}
// Resize only the viewport under sustained pressure. Ignore isolated stalls.
const safariView=/Version\/.*Safari/.test(navigator.userAgent)
let quality=1,goalQuality=1,elapsedBudget=0,late=0,samples=0
function adapt(seconds,rate){
 if(display){quality=display.adapt(seconds,game?.paused,game?.chase||game?.isTitle,rate,game?.isTitle);return}
 if(document.hidden||seconds<=0||seconds>.09)return
 elapsedBudget+=seconds;samples++
 if(seconds>interval*.001+Math.max(.002,interval*.00012))late++
 if(elapsedBudget>.7){
  if(late>samples*.14)goalQuality=Math.max(safariView?.83:.69,goalQuality-.085)
  else if(late===0)goalQuality=Math.min(1,goalQuality+.021)
  samples=late=elapsedBudget=0
 }
 quality+=clamp(goalQuality-quality,-seconds*.14,seconds*.05)
}
const motionSelect=$('motion')
const lastClip=new T.Matrix4(),lastEye=new T.Vector3(),lastRotation=new T.Quaternion()
let motionMode='',motionStamp=0,nextDue=0,interval=0
let rafStamp=0,fastTicks=0
function scheduleRender(now,rate){
 const tick=now-rafStamp
 rafStamp=now
 // A delayed callback followed by a short interval is normal on 60 Hz
 // panels. Only engage the 60 Hz limiter for sustained faster callbacks.
 fastTicks=tick>100?0:clamp(fastTicks+(tick<13?1:-1),0,8)
 const mode=display?'game'+rate:motionSelect.value
 if(mode!==motionMode||document.hidden||now-nextDue>150){
  motionMode=mode;motionStamp=0;nextDue=now
  interval=1000/(display?rate:mode==='cinema'||mode==='plus'?30:60)
  framePeriod=interval*.001
 }
 if(interval<20&&fastTicks<4){nextDue=now+interval;return true}
 if(now+2<nextDue)return false
 nextDue+=interval
 if(nextDue<=now+2)nextDue=now+interval
 return true
}
function updateMotion(now){
 if(motionMode==="standard"){blur.exposure.value=0;motionStamp=0;return}
 camera.updateMatrixWorld()
 const seconds=(now-motionStamp)*.001
 const valid=motionStamp&&seconds>.003&&seconds<.09&&lastEye.distanceTo(camera.position)<15&&lastRotation.angleTo(camera.quaternion)<.55
 const shutter=motionMode==='standard'?0:motionMode==='smooth'?.25:motionMode==='plus'?2/3:.5
 blur.exposure.value=valid?shutter*Math.min(1,interval*.001/seconds):0
 blur.streakLimit.value=(flakes.visible?3.5:12)*blur.pixelScale.value
 blur.previousClip.value.copy(lastClip).multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
 lastClip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 lastEye.copy(camera.position);lastRotation.copy(camera.quaternion);motionStamp=now
}
function renderView(fast,now){
 const pass=fast?transitBuffer:buffer
 blur.src.value=pass.texture
 blur.depthMap.value=pass.depthTexture
 blur.distanceStrength.value=Number(softness.value)/100
 blur.clearLens.value=lens.value==='clear'
 blur.airDensity.value=lens.value==='distance'?Number($('haze').value)/56*(1-.33*uniforms.dayContrast.value-.38*uniforms.coastLight.value.x):0
 const solar=air.solar.value,stepMist=T.MathUtils.smoothstep
 blur.dawn.value=blur.grove.value&&$('mode').value==='color'?
  stepMist(solar.x,0,.4)*stepMist(solar.z,-.075,.025)*(1-stepMist(solar.z,.09,.29))*(1-.65*wx.cloud):0
 const eye=camera.position
 blur.canalView.value=eye.z<110&&eye.x> -1960&&eye.x<970&&eye.y> -440&&eye.y<520&&uniforms.freeze.value<1&&$('mode').value==='color'
 if(!dome.visible||(motionMode==='standard'&&!fast&&!blur.canalView.value&&!blur.dawn.value&&blur.clearLens.value&&uniforms.night.value<.001)){motionStamp=0;renderer.render(scene,camera);return}
 const {width:w,height:h}=canvas
 const tiny=lens.value==='tiny'
 // Reduce the scene pass on high-DPI displays. Keep at least one pixel per CSS pixel.
 const scale=fast?Math.min(safariView?.78:.68,.86/renderer.getPixelRatio()):Math.min(tiny?1.3/renderer.getPixelRatio():1,demo.checked?(safariView?.95:.86):1)
 pass.setSize(Math.round(w*scale),Math.round(h*scale))
 blur.nearPlane.value=camera.near
 blur.focusDistance.value=camera.position.distanceTo(target)
 blur.mini.value=tiny?Number(aperture.value)/100:0
 const rw=Math.max(1,Math.round(pass.width*quality)),rh=Math.max(1,Math.round(pass.height*quality))
 pass.viewport.set(0,0,rw,rh)
 blur.viewportFraction.value.set(rw/pass.width,rh/pass.height)
 blur.pixelScale.value=renderer.getPixelRatio()*scale*quality
 blur.texel.value.set(1/rw,1/rh)
 updateMotion(now)
 renderer.setRenderTarget(pass);renderer.render(scene,camera)
 renderer.setRenderTarget(null);renderer.render(resolve,screenCamera)
}
onresize=()=>{
 camera.aspect=innerWidth/innerHeight
 camera.updateProjectionMatrix()
 // The full-screen lens pass runs at output resolution even when the
 // scene viewport shrinks. Keep its cost bounded on large WebKit windows.
 const budget=safariView?Math.max(1,Math.sqrt(3000000/(innerWidth*innerHeight))):1.6
 renderer.setPixelRatio(display?display.pixelRatio():Math.min(devicePixelRatio,1.6,budget))
 renderer.setSize(innerWidth,innerHeight)
 game?.requestFrame()
}
onresize()
const initial=new URLSearchParams(location.search)
if(gunshipRequested){
 for(const key of [...initial.keys()])initial.delete(key)
 for(const [k,v] of Object.entries({demo:'0',s_day:'2026-09-10',s_hour:'1212',s_sky:'Clear',s_snow:'0',lens:'clear'}))initial.set(k,v)
 $('running').checked=false
}
if(initial.get('reflections')==='0'){$('reflections').checked=false;$('reflections').onchange()}
if(['color','clay','ao'].includes(initial.get('mode')))$('mode').value=initial.get('mode')
if(['tiny','clear','distance'].includes(initial.get('lens')))lens.value=initial.get('lens')
lens.onchange()
view(Object.hasOwn(presets,initial.get('place'))?initial.get('place'):'Tori')
for(const id of ['day','hour','sky','snow','haze','aperture','softness','styling']){
 const v=initial.get('s_'+id),input=$(id)
 if(v===null)continue
 if(id==='sky'&&!Array.from(input.options).some(o=>o.value===v))continue
 if(id==='day'&&(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v))continue
 input.value=v
}
lens.onchange()
await viewLinks(initial,()=>[target.x,target.y,target.z,yaw/rad%360,pitch/rad,distance],(pose,label,motion)=>{
 if(initial.get('groundEye')==='1'&&!motion)pose[2]=surfaceElevation(pose[0],pose[1])+2.4
 presets['Pin']=pose
 let entry=Array.from($('places').options).find(o=>o.value==='Pin')
 if(!entry){entry=new Option(label,'Pin');$('places').add(entry)}
 entry.textContent=label
 if(!motion)orbit.checked=false
 view('Pin')
})
const early=preview.stop()
if(!early&&!['address','view','place','s_day','s_hour','s_sky','s_snow'].some(k=>initial.has(k))&&initial.get('demo')!=='0'){
 demo.checked=true
 hour.value=210 // 03:30 Helsinki time, automatic tour only
 document.body.classList.add('showTour')
 linger()
 // The poster was captured at 16:9. Match object-fit:cover using projection
 // zoom, keeping the camera at the original capture point through the fade.
 shot.intro=true;shot.reverse=false;shot.roll=0
 // Precompute the actual first street pose so the descent can meet it
 // directly, without invoking the inter-POI flight planner.
 const exits=openingStops
 const entry={central:true,oldTownLeft:Math.random()<.5?2:3,onward:exits[Math.floor(Math.random()*exits.length)],lead:0}
 streetRun(entry,13876403)
 entry.duration=entry.seconds
 shot.entry=entry
 compose(entry,0)
 const gate=new T.Vector3()
 routeEye(gate,target,yaw,pitch,distance)
 const gatePitch=pitch,gateRange=distance
 const smooth=T.MathUtils.smoothstep
 shot.duration=remaining=openingDuration
 shot.run=t=>{
  const u=t*t*(2-t),align=smooth(t,.72,1)
  const radius=60+55*u,h=418-352*u
  const heading=.19-.26*t-1.10*smooth(t,0,.91)
  yaw=T.MathUtils.lerp(heading,entry.a,align)
  const reveal=T.MathUtils.lerp(Math.atan2(h,radius),.095,smooth(t,0,.74))
  pitch=T.MathUtils.lerp(reveal,gatePitch,align)
  distance=T.MathUtils.lerp(radius/cos(reveal),gateRange,align)
  // End at 24 m/s eastbound, matching the first street frame.
  const approach=smooth(t,.42,.88)
  const x=T.MathUtils.lerp(-3+radius*sin(heading),gate.x-96,approach)+96*t**6
  const last=24*(t-1)
  const join=T.MathUtils.smootherstep(last,-4,0)
  const y=T.MathUtils.lerp(-13-radius*cos(heading),gate.y,approach)+entry.entrySlope*(x-gate.x)*join
  const z=T.MathUtils.lerp(422,gate.z,smooth(t,0,1))-5.836*last*t**5
  target.set(x-distance*cos(pitch)*sin(yaw),y+distance*cos(pitch)*cos(yaw),z-distance*sin(pitch))
 }
 compose(shot,0)
}
if(early){
 shot=null;target.copy(early.focus);travel(target,0,0)
 yaw=early.yaw;pitch=early.pitch;distance=early.distance
 start=early.drag;keys=early.held
}
// Fixed weather, real Helsinki solar direction. Camera coordinates are metres.
const seasonViews=[
 ['02-20',900,'Snow',100,[-133,290,43],[-2060,1010,68],155],
 ['08-23',1230,'Clear',0,[-560,55,182],null,46],
 ['09-23',450,'Overcast',0,[-885,-951,103],[1608,-508,115],119],
 ['05-12',1170,'Clear',0,[-2390,1410,112],[367,-709,83],144]
]
function seasonFrame(dt){
 const s=seasonal,[,,,,a,b,duration]=seasonViews[s.i]
 const t=Math.min(1,s.time/duration),u=t+t*t-t*t*t
 const dx=b?b[0]-a[0]:320*cos(s.sun),dy=b?b[1]-a[1]:320*sin(s.sun)
 const x=a[0]+u*dx,y=a[1]+u*dy,z=a[2]+(b?u*(b[2]-a[2]):0)
 yaw=b?Math.atan2(-dx,dy):s.sun
 if(s.i===2)yaw+=Math.atan2(sin(s.sun-yaw),cos(s.sun-yaw))*T.MathUtils.smootherstep(t,0,.92)
 pitch=[.151,.067,.117,.17][s.i]
 distance=230
 target.set(x-distance*cos(pitch)*sin(yaw),y+distance*cos(pitch)*cos(yaw),z-distance*sin(pitch))
 if(t===1)stopSeason()
 else if(!document.hidden)s.time+=dt
}
$('seasons').querySelectorAll('button').forEach((button,i)=>button.onclick=()=>{
 const active=seasonal?.i===i
 leaveAcro();endDemo()
 if(active)return
 guiding=false;stableSample=false;shot=null;orbit.checked=false
 $('menu').open=false;$('places').selectedIndex=0;$('info').hidden=true
 const [date,minutes,weather,cover]=seasonViews[i]
 $('day').value='2026-'+date;hour.value=minutes;sky.value=weather;$('snow').value=cover
 $('mode').value='color'
 sky.onchange()
 const sun=solarAt(0).direction
 seasonal={i,button,time:0,sun:Math.atan2(-sun.x,sun.y)}
 button.setAttribute('aria-pressed','true')
 seasonFrame(0)
})
climate.init(initial)
if(gunshipRequested){
 await gameScripts
 orbit.checked=false;shot=null;guiding=false;flight=null
 const paths=await window.Nightfall.navigation()
 game=window.Nightfall.start({display,warmLandmarks,chart:()=>({water:sea.image,land:regional.image,roads:regionalLines,blocks:tileIndex,features}),woods:getWoods(),groves,paths,renderer,scene,canvas,camera,target,sea,impactLights,rescueLight,gridNight:uniforms.night,patchShadow:shade.patch,iceMask,iceDomain,sensorBand,flakes,solar:air.solar,
   ground:surfaceElevation,waterZ,bankDistance,gameAttachments,snowContact,roadside:streetHardware,
   channel:(x,y)=>x< -500?shoreDistance(x,y)<=0:x<526&&y<=250&&y>=-250&&bankDistance(x,y)<0,
   climate:climate.state,solarClock:climate.at,sunAhead:min=>solarAt(min*60000).direction.z,
   weather:(date,minutes,condition,snow=0)=>{
    $('day').value=date;hour.value=minutes;sky.value=condition;$('snow').value=snow;sky.onchange()
    return climate.state.ms
   }})
}
renderer.shadowMap.needsUpdate=true
if(!document.getElementById("aerial"))document.body.classList.remove('loading')
let previewImage=$('aerial'),fadeAt=null,initialRoll=0,initialZoom=1
function matchPreview(now){
 if(!previewImage)return
 const style=getComputedStyle(previewImage)
 const m=new DOMMatrix(style.transform)
 initialRoll=Math.atan2(m.b,m.a)
 initialZoom=hypot(m.a,m.b)*Math.max(1,camera.aspect*9/16)
 if(!shot?.intro||!demo.checked||fadeAt!==null&&Number(style.opacity)===0){
  previewImage.remove()
  previewImage=null
  document.body.classList.remove('loading')
 }else if(fadeAt===null&&now-firstDraw>450){
  // Let shader compilation and the first streaming uploads finish under cover.
  fadeAt=now
  previewImage.style.opacity='0'
 }
}
const coreBuildingCount=features.filter(f=>f[1].building).length
let firstDraw=Infinity
let slowestFrame=0
let first=true
let last=performance.now(),then=last,frames=0,framePeriod=1/60
// Keep the clock on visible wall time. Camera smoothing has its own delta.
let clockStamp=null
document.addEventListener('visibilitychange',()=>{clockStamp=document.hidden?null:performance.now()})
function clockDelta(now){
 const previous=clockStamp
 clockStamp=document.hidden||previewImage?null:Math.max(now,previous??now)
 return previous===null||clockStamp===null?0:(clockStamp-previous)/1000
}
function animate(now){
 // Nightfall's opening covers the entire canvas. Skip the world before
 // streaming, sun shadows and postprocessing. Keep the next step small
 // on Escape, and exclude this deliberate gap from resolution adaptation.
 const rate=game?.frameRate(now)??display?.fps
 if(rate===0||game?.opening.holdFrame()){
  last=then=now;frames=0
  requestAnimationFrame(animate);return
 }
 if(!scheduleRender(now,rate)){requestAnimationFrame(animate);return}
 const elapsed=Math.max(0,(now-last)/1000)
 last=Math.max(last,now)
 adapt(elapsed,rate)
 const dt=Math.min(.07,elapsed)
 matchPreview(now)
 if(['a','d','w','s','e','q'].some(k=>keys.has(k)))shot=null
 // Never replay elapsed time after a streaming stall or a background pause.
 if(demo.checked){
  // Filter alternating short/long RAF intervals. Never catch up a missed frame in one jump.
  if(elapsed>0&&elapsed<.1)framePeriod+=.16*(clamp(elapsed,1/144,1/24)-framePeriod)
  const step=elapsed===0?0:framePeriod
  slowestFrame=Math.max(slowestFrame,elapsed)
  if(!document.hidden&&!previewImage&&(!preview.aerial||!first))tourFrame(step)
 }else if(seasonal)seasonFrame(dt)
 else {guiding=false;stableSample=false;moveCamera(dt)}
 if(!game)climate.sync(clockDelta(now))
 let speed=dt*(keys.has('shift')?380:clamp(distance*.36,5,180))
 let f=(keys.has('w')-keys.has('s'))*speed,r=(keys.has('d')-keys.has('a'))*speed
 if(!demo.checked&&!acro.checked)travel(target,r*cos(yaw)-f*sin(yaw),f*cos(yaw)+r*sin(yaw))
 if(!demo.checked&&!acro.checked)target.z=clamp(target.z+speed*(keys.has('e')-keys.has('q')),-20,450)
 if(game){
  game.update(document.hidden?0:dt,now)
  distance=camera.position.distanceTo(target)
 }else placeEye(camera.position,target,yaw,pitch,distance)
 let floor=surfaceElevation(camera.position.x,camera.position.y)
 const fpv=demo.checked?fpvWeight(flight,shot):0
 if(demo.checked){
  const moving=!document.hidden&&!previewImage&&elapsed>0
  const runClearance=shot?.street?1.5:shot?.canal?5:shot?.corridor||flight?2:25
  const clearanceGoal=shot?.intro?1.5:T.MathUtils.lerp(25,runClearance,fpv)
  camera.position.z=Math.max(camera.position.z,floor+clearanceGoal)
  if(fpv===0){
   // Track the actual dolly velocity for release, without integrating wind
   // or feeding body drift into a stabilized pan.
   if(moving){
    if(stableSample)stableVelocity.subVectors(camera.position,lastStableEye).multiplyScalar(1/framePeriod).clampLength(0,30)
    else stableVelocity.setScalar(0)
    lastStableEye.copy(camera.position)
    stableSample=true
   }
   guiding=false
  }else{
   if(!guiding){
    drone.reset(stableSample?lastStableEye:camera.position,yaw)
    if(stableSample){
     body.v.copy(stableVelocity)
     drone.velocity.copy(stableVelocity)
    }
    guiding=true
    stableSample=false
   }
   if(moving)drone.follow(camera.position,yaw,framePeriod,shot?.flipAngle||0)
   body.sample(physicalEye)
   camera.position.lerp(physicalEye,fpv)
   floor=surfaceElevation(camera.position.x,camera.position.y)
   if(camera.position.z<floor+1.35){
    body.p.z=camera.position.z=floor+1.35
    body.v.z=Math.max(0,body.v.z)
   }
  }
 }else if(acro.checked){
  pilotFrame(document.hidden?0:dt)
  floor=surfaceElevation(body.p.x,body.p.y)
 }else camera.position.z=Math.max(camera.position.z,floor+1.25)
 // CSS clockwise rotation corresponds to a positive camera-local roll.
 const progress=shot?.intro?clamp(1-remaining/shot.duration,0,1):1
 const settle=1-T.MathUtils.smoothstep(progress,0,.65)
 const zoom=1+(initialZoom-1)*(1-T.MathUtils.smoothstep(progress,0,1))+
  .02125*24*progress*initialZoom*settle
 if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix()}
 // Precision scales with the near plane. Keep close inspection and low
 // passes clear, then increase precision continuously as the eye rises.
 const clearance=Math.max(0,camera.position.z-floor)
 const near=game?game.near:Math.max(.16,Math.min(distance*.085,clearance*.12,5.5),(camera.position.z-55)*.13)
 if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
 // Stream ahead without stopping fades for tiles visible in flight.
 const fast=flight!==null
 const left=fast?flight.duration-flight.time:0
 const cruise=fast&&left>1.45
 const ease=T.MathUtils.smoothstep
 uniforms.broadFade.value=ease(now-broadReady,0,1150)
 // Resolve full resolution before the handoff, easing the extra sharpness in.
 blur.softSwitch.value=fast ? .54*(flight.time<.32 ? ease(flight.time,0,.32) : left<.9 ? ease(left,.06,.9) : 0) : 0
 if(fast&&!flight.prefetched){
  flight.prefetched=true
  updateTiles.prefetch(flight.focus,flight.end,now)
 }
 uniforms.poolBlend.value=Math.min(1,uniforms.poolBlend.value+dt/1.35)
 const detailEye=game&&!game.isTitle&&!game.route?.scenic?.visible?game.detailEye:camera.position
 updateTiles(detailEye,target,now,fast,fast&&left<2.4,game)
 refreshRoads(detailEye,target)
 if(!cruise||now-(flight.forestTick||0)>100){
  if(fast)flight.forestTick=now
  refreshForest(camera)
  refreshFringe(camera.position,now)
 }
 // A world-up lookAt flips 180 degrees at each pole of a vertical loop.
 // Rotate the camera explicitly through the poles, including inverted flight.
 if(shot?.street)camera.rotation.set(pi/2-pitch,0,yaw,'ZXY')
 else if(game)game.orient()
 else if(!acro.checked)camera.lookAt(target)
 if(settle)camera.rotateZ(initialRoll*settle)
 const bankAngle=fpv*((flight?.roll??shot?.roll??0)+drone.bank)
 if(Number.isFinite(bankAngle)&&bankAngle)camera.rotateZ(bankAngle)
 dome.position.copy(camera.position);air.elapsed.value=now*.001;stars.animate(air.elapsed.value)
 scene.fog.density=baseHaze/(1+Math.max(0,camera.position.z-35)*.005)
 if(flakes.visible){
  const rain=sky.value==='Rain',gentle=sky.value==='Sun flurries'
  driftTime.value.x+=dt
  driftTime.value.y+=dt*(rain?26:gentle?.25:.33)
  driftTime.value.z+=dt*(rain?0:gentle?.34:.68)
 }
 offshoreView(scene.fog.density,1-uniforms.night.value,dome.visible)
 const horizon=2.7/Math.max(.00001,scene.fog.density)+450
 for(const m of regionalTiles){
  const sphere=m.geometry.boundingSphere
  const gap=sphere.center.distanceTo(camera.position)-sphere.radius
  m.visible=(!dome.visible||gap<horizon)&&(!m.userData.detail||(game?sphere.distanceToPoint(detailEye):gap)<1000)
 }
 // Track the visible ground through cruise, without parking the sun map.
 const focus=uniforms.roadFocus.value
 const shadowRange=Math.max(150,detailEye.distanceTo(target)*uniforms.dayContrast.value)
 // Prepare depth variants and allocate the shadow targets under the
 // opening preview. Restore the true solar intensity before colour rendering.
 const lightLevel=sun.intensity
 if(first&&previewImage&&demo.checked&&!lightLevel)sun.intensity=1e-6
 if(groves&&game)groves.update(camera,game,now)
 const close=game&&!game.chase&&!game.isTitle&&game.zoom>=4.8
 if(game)snowDepth.project(camera,canvas.height,preciseSnow||close)
 shade.update(focus,surfaceElevation(focus.x,focus.y),now,shadowRange)
 shade.distant(scene,now)
 sun.intensity=lightLevel
 cullGround(close)
 // Only trim remote stands beyond the local shadow footprint.
 for(const m of regionalTiles){
  if(!m.visible||m.userData.label!=='Woodland')continue
  const g=m.geometry
  if(g.boundingSphere.distanceToPoint(camera.position)<1600)continue
  if(!g.boundingBox)g.computeBoundingBox()
  m.visible=groundFrustum.intersectsBox(g.boundingBox)
 }
 if(game)game.render(now,quality)
 else renderView(fast&&flight.time>.32&&left>.9,now)
 frames++
 if(first){
  firstDraw=now
  first=false;performance.mark('city-visible');requestAnimationFrame(loadSurroundings);setTimeout(prepareTerrain,900);if(!game)setTimeout(warmTransit,2600)}
 if(now-then>700){
 const seconds=name=>(performance.getEntriesByName(name)[0].startTime/1000).toFixed(2)
 $('perf').title='First preview '+seconds('square-visible')+' s · City '+seconds('city-visible')+' s · '+updateTiles.stats()+' · Peak frame '+Math.round(slowestFrame*1000)+' ms';slowestFrame=0
 $('perf').value=Math.round(camera.position.z-floor)+' m AGL · '+(surfaceElevation(target.x,target.y)+datum).toFixed(1)+' m N2000 · '+Math.round(frames*1000/(now-then))+' FPS  ·  '+(coreBuildingCount+totalHouses+fringeHouses.length+1)+' buildings'
 then=now;frames=0
 }
 requestAnimationFrame(animate)
}
requestAnimationFrame(animate)

}
start().catch(err=>{
 window.gameLoadError?.(err)
 document.getElementById('perf').value='Loading failed · '+err.message
 console.error(err)
})
