// Nightfall · procedural boughs. One shared bough atlas carries cutout
// coverage, leaf relief and local occlusion. Microdetail is optional.
// Branches lie along a real crown surface, never parallel to the camera.
;(function(G){
'use strict'
const T=THREE,{sin,cos,min,max,sqrt,PI,floor}=Math,tau=PI*2
function seed(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
function sprays(){
 const n=256,size=n*2,data=new Uint8Array(size*size*4)
 const rand=seed(59116)
 let U=0,V=0
 // Stamp elliptical needles and leaves into four independent quadrants.
 function dab(x,y,a,l,w,value,height,hue){
  const u=cos(a),v=sin(a)
  const dx=Math.abs(u*l)+Math.abs(v*w),dy=Math.abs(v*l)+Math.abs(u*w)
  const endY=min(252,y+dy),endX=min(252,x+dx)
  const s=1/(l*l),t=1/(w*w)
  for(let j=max(3,floor(y-dy));j<=endY;j++)for(let i=max(3,floor(x-dx));i<=endX;i++){
   const p=i-x,q=j-y,f=p*u+q*v,g=q*u-p*v
   const d=f*f*s+g*g*t
   if(d>1)continue
   const k=((U+i)+(V+j)*size)*4
   data[k]=min(255,value*(1.1-.27*d+.084*g/w))
   data[k+1]=min(255,height*(1.15-.39*d))
   data[k+2]=hue;data[k+3]=255
  }
 }
 for(let type=0;type<4;type++){
  U=type%2*n;V=(type>>1)*n
  const conifer=type<2,spokes=[17,22,32,28][type]
  // Deep interior, perforated outer silhouette and separate lit tips.
  dab(128,128,0,49,47,95,102,124)
  for(let j=0;j<spokes;j++){
   const a=tau*(j+rand()*.63)/spokes,r=79+rand()*35
   const tx=cos(a),ty=sin(a)
   dab(128+tx*r*.44,128+ty*r*.44,a,r*.46,conifer?6:11,79+rand()*19,92,145)
   const steps=conifer?17:10
   for(let i=0;i<steps;i++){
    const p=(i+.94)/steps,bend=sin(p*3.1)*12*(j%2?1:-1)
    const x=128+tx*p*r-ty*bend,y=128+ty*p*r+tx*bend
    const light=105+rand()*80+25*p
    const spread=(type===0?17:25)*(1.2-.89*p)
    if(conifer){
     for(let q=-1;q<=1;q+=2){
      const theta=a+q*(.42+.69*rand()),w=spread*(.43+.75*rand())
      dab(x+w*cos(theta)*.54,y+w*sin(theta)*.54,theta,3+w*.82,type?4:2.35,light,132+85*p,110+rand()*66)
      for(let f=0;f<3;f++){
       const t=theta+rand()-.5,m=w*(.6+.5*rand())
       dab(x+m*cos(theta),y+m*sin(theta),t,3+rand()*6,1+1.43*rand(),light+rand()*49-8,96+rand()*148,74+rand()*108)
      }
     }
    }else{
     for(let k=0;k<8;k++){
      const b=rand()*tau,d=rand()*spread,l=(type===3?4.7:6.4)*(1+rand()*.69)
      dab(x+cos(b)*d,y+sin(b)*d,a+b*.6,l,l*(.4+rand()*.39),light+42*rand()-11,99+rand()*131,75+rand()*123)
     }
    }
   }
  }
  // Sunlit new growth at the ends of smaller shoots inside the crown.
  for(let i=0;i<65;i++){
   let a=tau*rand(),r=70*sqrt(rand()),x=128+r*cos(a),y=128+r*sin(a)
   const value=102+rand()*106
   for(let k=0;k<12;k++){
    const b=a+rand()*4-2,d=18*rand()
    dab(x+cos(b)*d,y+sin(b)*d,b,3+rand()*6,conifer?1.9:4,value+rand()*27,123+rand()*116,70+rand()*136)
   }
  }
 }
 const tex=new T.DataTexture(data,size,size,T.RGBAFormat)
 tex.name='Nightfall · bough relief';tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipMapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
// Periodic, mipmapped clumps supply small shadows and sky-facing leaf tips.
// Stable world-space UVs keep the pattern fixed as the gunner pans and zooms.
function mottle(){
 const n=128,r=seed(141),data=new Uint8Array(n*n)
 const grid=Float32Array.from({length:n*n},r)
 const at=(x,y,n)=>grid[(x&(n-1))+((y&(n-1))*n)]
 function layer(x,y,size){
  const k=n/size,i=floor(x/size),j=floor(y/size),u=x/size-i,v=y/size-j
  return ((1-u)*at(i,j,k)+u*at(i+1,j,k))*(1-v)+v*((1-u)*at(i,j+1,k)+u*at(i+1,j+1,k))
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  data[x+y*n]=min(255,max(0,128+1.4*(114*layer(x,y,2)+67*layer(x,y,4)+46*layer(x,y,8)+29*r()-128)))
 }
 const texture=new T.DataTexture(data,n,n,T.RedFormat)
 texture.name='Nightfall · leaf clumps'
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipMapLinearFilter
 texture.generateMipmaps=true;texture.needsUpdate=true
 return texture
}
function silhouette(type,detail){
 const xyz=[],normal=[],uv=[],branch=[],root=[],idx=[]
 const birch=type===2,pine=type===1,spruce=type===0,bush=type===4,deciduous=type>=2
 const rand=seed(147+type*377+(detail?154:0)),u0=type===0||type===3?0:.5,v0=deciduous?.5:0
 const offset=(d=1)=>(rand()-.5)*d,rad=()=>rand()*tau
 // Scale the normals for an average crown with 3.2 m radius and 14 m height.
 const pos=(x,y,z,nx,ny,nz,u,v,light,mode,cx,cy,cz)=>{
  const k=xyz.length/3
  xyz.push(x,y,z);normal.push(nx,ny,nz*(bush?1.4:4.6))
  uv.push(u,v);branch.push(light,mode);root.push(cx,cy,cz)
  return k
 }
 // Irregular shallow domes. Each spoke has its own reach, pitch and
 // light exposure. Bent normals keep the volume round across the seams.
 function tuft(x,y,z,r,w,h,yaw,sides,drop,light,mode=1){
  const u=cos(yaw),v=sin(yaw),skew=offset(.29)
  const center=pos(x-r*u*.066,y-r*v*.066,z+h,-.08*u,-.08*v,1,u0+.25,v0+.25,light*1.14,mode,x,y,z)
  for(let i=0;i<sides;i++){
   const a=(i+.07*offset())*tau/sides,s=cos(a),t=sin(a)
   const d=1.02+offset(.29),dx=(s*r*u-t*w*v)*d,dy=(s*r*v+t*w*u)*d
   const dz=z-drop*s+h*(skew*t+offset(.33))
   const b=light*(.74+.28*rand()-.14*s)
   const k=pos(x+dx,y+dy,dz,.37*x+dx/r,.37*y+dy/w,.3+offset(.3),u0+.25+.23*s,v0+.25+.23*t,b,mode,x,y,z)
   if(!detail||spruce||h<.11)idx.push(center,k,i===sides-1?center+1:k+1)
  }
  if(detail&&!spruce&&h>=.11){
   for(let i=0;i<sides;i++){
    const a=tau*(i+.33)/sides,s=cos(a),t=sin(a)
    const dx=(s*r*u-t*w*v)*.701,dy=(s*r*v+t*w*u)*.701
    const k=pos(x+dx,y+dy,z+.70*h-.63*drop*s+offset(.22*h),.37*x+dx/r,.37*y+dy/w,.82,
     u0+.25+.147*s,v0+.25+.147*t,light*(1+offset(.25)-.085*s),mode,x,y,z)
    const q=i===sides-1?center+1:k+1-sides
    idx.push(center,k,i===sides-1?center+sides+1:k+1,k,k-sides,q,k,q,i===sides-1?center+sides+1:k+1)
   }
  }
 }
 // Tapered boles and forks, with depth and a bark tint separate from foliage.
 function limb(ax,ay,az,bx,by,bz,w,t,bark=1,facets=3,wood=-1){
  const a=Math.atan2(by-ay,bx-ax),v=cos(a),u=sin(a)
  const len=Math.hypot(bx-ax,by-ay),s=Math.atan2(len,(bz-az)*4)
  const j=xyz.length/3
  for(let i=0;i<facets;i++){
   const ca=cos(tau*i/facets),sa=sin(tau*i/facets)
   const nx=v*ca*cos(s)-sa*u,ny=u*ca*cos(s)+sa*v,nz=-ca*sin(s)
   for(let l=0;l<=1;l++){
    const q=l?t:w
    pos((l?bx:ax)+nx*q,(l?by:ay)+ny*q,(l?bz:az)+nz*q*.25,nx,ny,nz,bark,l,l?.95:.66,wood,ax,ay,az)
   }
   const k=j+i*2,b=j+2*((i+1)%facets)
   idx.push(k,b,k+1,b,b+1,k+1)
  }
 }
 if(!detail){
  if(!bush){
   const tilt=pine?.16:birch?-.12:.03
   limb(0,0,-.065,tilt,.02,pine?.73:.8,deciduous?.065:.063,.018,birch?2:pine?3:1)
   if(deciduous)for(let i=0;i<4;i++){
    const a=2.4*i-.54
    limb(tilt*.52,.01,.32+.1*i,.62*cos(a)+tilt,.63*sin(a),.71+.075*i,.034,.008,birch?2:1,3,-2)
   }
  }
  // The same scaffold persists through changes in lens and altitude.
  if(spruce){
   tuft(0,0,.18,1.08,1.04,.47,.16,7,.01,.79,2)
   tuft(0,0,.43,.847,.82,.39,1.05,7,.014,.96,2)
   tuft(0,0,.675,.52,.52,.334,2.1,7,.008,1.13,2)
  }else if(pine){
   tuft(.09,.04,.496,1.09,.94,.325,.28,7,.05,.79,2)
   tuft(.1,0,.707,.91,.85,.257,2.53,7,.015,1.09,2)
  }else if(bush){
   tuft(0,0,.09,1.13,.97,.86,.54,8,.01,1.01,2)
  }else{
   tuft(0,0,.32,1.04,1.06,.49,.5,8,.03,.87,2)
   tuft(-.06,.02,.56,.94,.94,.423,2.57,8,.035,1.04,2)
  }
 }else if(spruce){
  // Fanned descending whorls reaching down the bole.
  for(let i=0;i<34;i++){
   const p=i/34,a=2.397*i+offset(.35),z=.196+.77*p
   const d=.16+.85*(1-p**1.26),r=d*(.49+.26*rand())
   tuft(cos(a)*d*.55,sin(a)*d*.55,z,r,r*(.49+.18*rand()),.026+.041*d,a,6,.101*d+.018,.72+.42*p+offset(.25))
  }
 }else if(pine){
  // Open shafts beneath asymmetric, wind-trained Scots pine crowns.
  for(let i=0;i<16;i++){
   const a=2.4*i+.34,p=i/16,d=.45+.25*(1-p)+offset(.285)
   const x=.118+cos(a)*d,y=sin(a)*d,z=.488+p*.39+offset(.105)
   const r=.345+.226*rand()
   limb(.136,.008,z-.176,x,y,z+.08,.028,.008,3)
   tuft(x,y,z,r*1.22,r,.06+rand()*.062,a+.3,6,.018,.78+.36*p+offset(.29))
   if(i%2===0)tuft(x*1.23,y*1.23,z-.04,r*.68,r*.61,.061,a,5,.019,.83+.14*p)
  }
  tuft(.13,-.08, .871,.56,.52,.123,.1,7,.012,1.16)
 }else{
  const count=bush?8:14
  for(let i=0;i<count;i++){
   const a=2.397*i+offset(.35),p=i/count,d=(bush?.7:.78)*(1-.56*p*p)+offset(.15)
   const x=d*cos(a),y=d*sin(a)
   const z=(bush?.12:.333)+p*(bush?.52:.483)+offset(.117)
   const r=.417+rand()*.216
   if(!bush){
    const j=birch?-.1:.02
    limb(j*.6,0,z-.17,x*.69,y*.69,z+.048,.033,.016,1)
    limb(x*.69,y*.69,z+.046,x*1.19,y*1.19,z+.16,.017,.004,1,3,-2)
    limb(x*.69,y*.69,z+.047,x*.84-y*.35,y*.84+x*.35,z+.218,.016,.004,1,3,-2)
    if(i%2===0)limb(x*.84-y*.35,y*.84+x*.35,z+.218,x*.67-y*.53,y*.67+x*.53,z+.26,.009,.002,1,3,-2)
   }
   tuft(x,y,z,r,r*.99,bush?.291:birch?.158:.158,a,6,birch?.071:.018,.77+.38*p+offset(.232))
   if(birch)tuft(x*1.16,y*1.16,z-.032,r*.58,r*.56,.098,a,5,.101,.83+.18*p)
  }
  tuft(-.06,.05,bush?.61:.808,.65,.68,bush?.39:.19,1.2,8,.05,1.12)
 }
 const geo=new T.BufferGeometry()
 for(const [name,arr,size] of [['position',xyz,3],['normal',normal,3],['uv',uv,2],['twig',branch,2],['sprout',root,3]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 // Index ranges allow unopened buds and the twigs deep below a summer
 // crown to be skipped entirely. Never submit the winter shrub as a heap
 // of zero-area triangles. No mesh allocation when a season changes.
 const twigs=[],heart=[],blades=[]
 for(let i=0;i<idx.length;i+=3){
  const flag=branch[idx[i]*2+1]
  ;(flag< -1.5?twigs:flag<0?heart:blades).push(idx[i],idx[i+1],idx[i+2])
 }
 geo.userData.twigs=twigs.length;geo.userData.wood=deciduous?heart.length+twigs.length:idx.length
 geo.setIndex(twigs.concat(heart,blades));geo.computeBoundingSphere()
 return geo
}

// Distant stands need canopy colour, snow, fog and the heat response.
// Using the full city shader here also evaluates its ground, wall and
// window logic on hundreds of thousands of metres of wooded skyline.
function horizon(uniforms,sensorBand,pattern){
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 mat.name='Tree · distant stand'
 mat.customProgramCacheKey=()=> 'woodland-horizon-2'
 mat.onBeforeCompile=s=>{
  const vars=`
  uniform float coverage;
  uniform vec2 leafCycle;
  varying vec2 floorUV;
  varying vec3 groveShade;
  `
  Object.assign(s.uniforms,{coverage:uniforms.coverage,leafCycle:uniforms.leafCycle,
   groveCenter:uniforms.groveCenter,foliageGrain:pattern,sensorBand})
  s.vertexShader=vars+`uniform vec2 groveCenter;
  attribute float bakedAO;
  `+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float range=length(position.xy-groveCenter);
   float lift=smoothstep(535.,976.,range);
   // Near the camera even the deepest crater must clear the tucked-away
   // horizon mesh. Restore its normal depth before the canopy transition.
   transformed.z-=uv.x*(1.-lift)+7.*(1.-smoothstep(455.,535.,range));
   floorUV=(position.xy+position.z*vec2(.21,.41))*.013;
   groveShade=vec3(bakedAO,clamp(.24+normal.z*.78,0.,1.),uv.y);
  `)
  s.fragmentShader=vars+`uniform sampler2D foliageGrain;
   uniform float sensorBand;
   `+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float f=texture2D(foliageGrain,floorUV).r;
    float t=texture2D(foliageGrain,floorUV*2.83).r;
    float relief=.61+.54*f+.23*t;
    vec3 canopyColor=diffuseColor.rgb;
    if(leafCycle.x>0.){
     vec3 copper=mix(vec3(.32,.058,.015),vec3(.49,.266,.036),smoothstep(.24,.68,f));
     copper=mix(copper,vec3(.225,.028,.012),smoothstep(.55,.79,t)*leafCycle.x);
     canopyColor=mix(canopyColor,copper,groveShade.z*leafCycle.x*.91);
    }
    canopyColor=mix(canopyColor,vec3(.067,.079,.065),groveShade.z*leafCycle.y);
    float frost=coverage*clamp(groveShade.y+.36*(t-.5),0.,1.)*(1.-.49*groveShade.z*leafCycle.y);
    diffuseColor.rgb=mix(canopyColor,vec3(.77,.83,.88),frost)*relief;
   `).replace('#include <aomap_fragment>',`
    reflectedLight.indirectDiffuse*=groveShade.x;
   `).replace('#include <opaque_fragment>',`
    if(sensorBand>.5&&sensorBand<2.5){
     float heat=.034+.081*sqrt(clamp(outgoingLight.g,0.,1.))-.018*coverage*groveShade.y;
     outgoingLight=vec3(heat)+min(outgoingLight*.056,vec3(.037));
    }
    #include <opaque_fragment>`)
 }
 return mat
}
// The volume and its finer sprays share a lens-based transition. A tree
// does not change model simply because a 400 m packet came into range.
function materials({shade,uniforms,sensorBand,impactLights,rescueLight,display}){
 const sheet={value:sprays()},projection={value:1},centre=uniforms.groveCenter
 const high=display.setup.effects!=='low',grain={value:mottle()}
 const vs=`
  uniform vec2 groveCenter;
  uniform float groveLens,coverage;
  uniform vec2 leafCycle;
  attribute vec2 twig,treeWear;
  attribute vec3 sprout;
  varying vec2 treeUV;
  varying vec3 treeTint,treePoint;
  varying vec4 canopy;
 `
 const shape=`
  vec3 origin=instanceMatrix[3].xyz;
  float slope=length(instanceMatrix[0].xyz);
  float ht=length(instanceMatrix[2].xyz);
  float r=slope*groveLens/max(2.,length(cameraPosition-origin));
  float detail=smoothstep(11.5,26.,r);
  float outer=smoothstep(585.,1035.,length(origin.xy-groveCenter));
  bool bark=twig.y<0.;
  float leaf=step(.5,uv.y);
  float seed=fract(dot(origin.xy,vec2(.371,.161)));
  if(bark)leaf=0.;
  vec3 p=position;
  if(twig.y>1.5){
   p.xy*=1.-.27*detail;
   p.z-=.074*detail;
  }
  #ifdef SHOOTS
   p=mix(sprout,p,detail);
  #endif
  // Dormant crowns lose leaves progressively. Keep solid trunk forks.
  float shed=leafCycle.y*leaf;
  shed=clamp(shed+(seed-.5)*.81*shed*(1.-shed),0.,1.);
  if(!bark)shed=max(shed,treeWear.y);
  if(twig.y< -1.5)p=mix(sprout,p,smoothstep(.005,.36,max(leafCycle.y,treeWear.y)));
  if(shed>.998)p=sprout;
  // Distort the local branch axes, not screen space. A given bole keeps
  // its identity while turning, shedding foliage and falling to the ground.
  float bend=fract(seed*7.75)-.5;
  p.xy+=p.z*p.z*(seed-.5)*vec2(.48,-.22);
  p.z+=dot(p.xy,vec2(bend,seed-.5))*.069;
  p.xy*=1.+p.z*vec2(.22*bend,.23*(seed-.5));
  p.xy*=(1.-outer*.64)*smoothstep(.85,1.85,r);
  p.z*=1.-outer;
  p.z-=2.2*outer/max(ht,1.);
  vec3 transformed=p;
  treeUV=uv;
  treePoint=(instanceMatrix*vec4(transformed,1.)).xyz;
  vec3 base=instanceColor;
  if(bark){
   base=uv.x<1.5?vec3(.132,.093,.058):uv.x>2.5?mix(vec3(.085,.069,.061),vec3(.302,.143,.062),uv.y):vec3(.53,.517,.457);
  }else if(leaf>.5){
   // Upper right atlas quadrant holds the birch sprays. Birch tends to
   // straw and lemon. Neighbouring maples can turn scarlet or amber.
   float birch=step(.5,uv.x)*step(4.,ht);
   float grouping=.5+.5*sin(dot(origin.xy,vec2(.087,.054)));
   float variety=fract(seed*7.7+grouping*.41);
   float tip=clamp(.19*(sprout.z-.6)+.047*sprout.x,0.,.1);
   float ripe=smoothstep(.04+.34*seed,.74+.21*seed,leafCycle.x+tip);
   vec3 red=mix(vec3(.43,.018,.009),vec3(.75,.075,.012),seed);
   vec3 gold=mix(vec3(.75,.218,.019),vec3(.93,.65,.056),seed);
   vec3 tint=mix(red,gold,smoothstep(.29,.76,variety+tip));
   tint=mix(tint,mix(vec3(.72,.335,.021),vec3(.96,.75,.098),variety),birch);
   tint*=.81+.22*fract(seed*13.);
   base=mix(base,tint,ripe*(.94+.06*seed));
  }
  treeTint=mix(base,vec3(.029,.020,.014),treeWear.x)*twig.x;
  canopy=vec4(twig.y,twig.x,shed,coverage*(1.-treeWear.x)*clamp(.19+normal.z*.45+.16*seed,0.,1.));
 `
 const branchFS=`
  uniform sampler2D boughTexture;
  #ifdef LEAF_GRAIN
   uniform sampler2D foliageGrain;
  #endif
  varying vec2 treeUV;
  varying vec3 treeTint,treePoint;
  varying vec4 canopy;
 `
 const coverageFS=`
  // Sample outside the branch so gradients stay defined at leaf edges.
  vec4 spray=texture2D(boughTexture,treeUV);
  if(canopy.x>0.){
   if(spray.a<.43 || canopy.z>spray.b*.9+.08)discard;
  }
 `
 const paintFS=`
  ${coverageFS}
  vec3 paint=treeTint;
  if(canopy.x>0.){
   // Compensate for transparent edge texels in the filtered mip chain.
   vec3 leaf=spray.rgb/max(.32,spray.a);
   paint*=.15+leaf.r*1.32;
   float relief=smoothstep(.04,.48,leaf.g)-.56;
   paint*=.885+.21*relief;
   // Work in metres. Only the closest leaves resolve fine spray mottling.
   #ifdef LEAF_GRAIN
    vec2 weave=(treePoint.xy+treePoint.z*vec2(.51,.28))*.194;
    float vein=texture2D(foliageGrain,weave).r;
    paint*=.48+vein*1.04;
   #endif
   paint.r*=.76+.55*leaf.b;
   float snow=clamp(canopy.w*(.59+.8*leaf.g),0.,1.);
   paint=mix(paint,vec3(.77,.83,.88)*(.54+.52*leaf.r)*canopy.y,snow);
  }else if(paint.r>.28&&paint.g>.22){
   paint*=.42+.58*smoothstep(-.86,-.37,sin(treePoint.z*21.+treePoint.x*5.+sin(treePoint.y*19.)));
  }
  diffuseColor.rgb=paint;
 `
 function make(plus){
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide})
  if(high)mat.defines={LEAF_GRAIN:1}
  mat.name=plus?'Tree · branch clusters':'Tree · crowns'
  mat.customProgramCacheKey=()=>plus?'sprays-1':'crowns-1'
  mat.onBeforeCompile=s=>{
   shade.patch(s)
   if(high)s.uniforms.foliageGrain=grain
   Object.assign(s.uniforms,{boughTexture:sheet,groveLens:projection,groveCenter:centre,sensorBand,
    coverage:uniforms.coverage,leafCycle:uniforms.leafCycle,impactLights,rescueLight})
   s.vertexShader=(plus?'#define SHOOTS\n':'')+vs+s.vertexShader.replace('#include <begin_vertex>',shape)
   s.fragmentShader=branchFS+`uniform float sensorBand;
   uniform vec4 impactLights[4],rescueLight;
   `+s.fragmentShader.replace('#include <color_fragment>',paintFS).replace('#include <opaque_fragment>',`
    if(sensorBand>.5&&sensorBand<2.5){
     float heat=.034+.081*sqrt(clamp(outgoingLight.g,0.,1.))-.018*canopy.w;
     outgoingLight=vec3(heat)+min(outgoingLight*.056,vec3(.037));
    }else if(rescueLight.w>.001){
     vec3 toLamp=rescueLight.xyz-treePoint;
     float f=max(0.,1.-dot(toLamp,toLamp)*.000108);
     outgoingLight+=vec3(1.,.54,.21)*rescueLight.w*f*f*(diffuseColor.rgb+.075);
    }
    for(int j=0;j<4;j++){
     vec4 flash=impactLights[j];
     if(flash.w<.002)continue;
     vec3 d=flash.xyz-treePoint;
     float q=max(0.,1.-dot(d,d)/max(5.,flash.w*flash.w*73.+flash.w*17.));
     outgoingLight+=flash.w*q*q*vec3(.78,.32,.11);
    }
    #include <opaque_fragment>`)
  }
  return mat
 }
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 depth.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{boughTexture:sheet,groveLens:projection,groveCenter:centre,leafCycle:uniforms.leafCycle,coverage:uniforms.coverage})
  s.vertexShader=vs+s.vertexShader.replace('#include <begin_vertex>',shape.replace('vec3 base=instanceColor;','vec3 base=vec3(1.);').replace('smoothstep(11.5,26.,r);','0.;').replace('smoothstep(.85,1.85,r);','1.;'))
  s.fragmentShader=branchFS+s.fragmentShader.replace('#include <alphatest_fragment>',coverageFS)
 }
 return {projection,depth,main:make(false),detail:make(true),canopy:horizon(uniforms,sensorBand,grain)}
}
G.foliage={silhouette,materials}
})(window.Nightfall ||= {})
