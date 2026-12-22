// Approximate Isometsä lighting district, based on local observation.
const lampZoneGLSL=`
float sodiumAt(vec2 xy){
 vec2 a=(xy-vec2(1055.,990.))/vec2(390.,420.);
 vec2 b=(xy-vec2(1340.,1320.))/vec2(450.,300.);
 return 1.-smoothstep(.40,1.,min(dot(a,a),dot(b,b)));
}
`
// Use the Lambert material hook. The shadow pass expands lights_fragment_begin first.
// Fixed fixture anchors in world metres. Bridge lights already include deck height.
const fixtures=[],wallFixtures=[]
function luminaire(p,height,absolute=false,power=1,owner){
 if(owner!==undefined)wallFixtures.push([owner,fixtures.length,power])
 const [x,y,z]=p
 return fixtures.push([x,y,z+(absolute?0:elevation(x,y)),height,power])-1
}
// Finnish local time. Each threshold is the fraction of homes with light.
// The solar night factor still keeps the lights subdued in daylight.
function litHomes(minutes){
 const h=minutes/60,ease=T.MathUtils.smoothstep
 return .125+.59*(1-ease(h+24,21,25.75))
  +.44*ease(h,4.25,7.5)-.275*ease(h,7.5,10)
  +.425*ease(h,15,19.5)-.59*ease(h,21,25.75)
}
// Stable percentile per opening in the existing low byte. Zero reserves
// commercial glass for the shop lighting model.
function roomRank(x,y,z){
 const h=Math.sin(x*63.1+y*18.4+z*79.3)*9841
 return 1+Math.floor((h-Math.floor(h))*255)
}
const spills=[]
function windowSpill(g,i,x,y,b,w,h,seed,rank){
 // Only permanent night lights and shops may paint the static spill map.
 if(rank>29)return
 if(seed<.35||w<.46||h<.6||w>12)return
 const sill=b-elevation(x,y)
 if(sill>2.05||sill<-.8)return
 const {normal,kind}=g.attributes
 const nx=normal.getX(i),ny=normal.getY(i)
 if(Math.abs(normal.getZ(i))>.05||kind.getX(i)>25)return
 const shop=kind.getX(i)===24||(w>=1.55&&h>=1.65&&sill<1.1)
 const intensity=T.MathUtils.smoothstep(seed,.35,.44)*(.38+.77*((seed*17)%1))
 const reach=shop?Math.min(5.3,1.8+h*1.35):Math.min(3.1,1+h)
 const power=intensity*(shop?.64:.23)*Math.min(1,w/1.1)
 if(power>.01)spills.push([x,y,nx,ny,w,reach,power])
}
// Cache a soft, outward-flaring beam in local window coordinates.
let beamStamp
function drawSpills(ctx,x,y,width,height){
 if(!beamStamp){
  beamStamp=document.createElement('canvas')
  beamStamp.width=beamStamp.height=96
  const pen=beamStamp.getContext('2d'),img=pen.createImageData(96,96)
  for(let j=0;j<96;j++)for(let i=0;i<96;i++){
   const u=Math.abs((i+.5)/48-1),v=(j+.5)/96
   const edge=1-T.MathUtils.smoothstep(u,.34-.16*v,.55+.45*v)
   const falloff=(1-v)**1.62*(.76+.24*T.MathUtils.smoothstep(v,0,.15))
   const k=(j*96+i)*4
   img.data[k+2]=255;img.data[k+3]=255*edge*falloff
  }
  pen.putImageData(img,0,0)
 }
 ctx.save()
 const matrix=ctx.getTransform()
 for(const [a,b,nx,ny,w,reach,power] of spills){
  if(Math.abs(a-x)>width/2+12||Math.abs(b-y)>height/2+12)continue
  ctx.setTransform(matrix)
  ctx.transform(-ny,nx,nx,ny,a,b)
  ctx.globalAlpha=power
  const half=w*.93+.47
  ctx.drawImage(beamStamp,-half,-.05,2*half,reach)
 }
 ctx.restore()
}
function occupiedRooms(g,district){
 const {kind,bakedAO}=g.attributes,n=kind.count
 const bytes=new Uint16Array(2*n)
 for(let i=0;i<n;i++)bytes[2*i]=257*bakedAO.array[i]
 if(district){
  const p=g.attributes.position
  for(let i=0;i<n;i+=6){
   const seed=1+(i/6*137)%254
   const x=p.getX(i),y=p.getY(i),b=p.getZ(i)
   const rank=kind.getX(i)<24?roomRank(x,y,b):0
   const code=seed*256+rank
   for(let j=i;j<i+6;j++)bytes[2*j+1]=code
   windowSpill(g,i,(x+p.getX(i+1))/2,(y+p.getY(i+1))/2,b,hypot(x-p.getX(i+1),y-p.getY(i+1)),p.getZ(i+2)-b,seed/255,rank)
  }
 }else if(g.index){
  const indices=g.index.array
  const root=new Map()
  function find(a){
   let b=a
   while(root.has(b))b=root.get(b)
   if(b!==a)root.set(a,b)
   return b
  }
  for(let i=0;i<indices.length;i+=3){
   if(kind.getX(indices[i])!==1)continue
   const a=find(indices[i])
   for(let j=1;j<=2;j++){
    const b=find(indices[i+j])
    if(a!==b)root.set(b,a)
   }
  }
  const p=g.attributes.position
  const bounds=new Map()
  for(let i=0;i<n;i++)if(kind.getX(i)===1){
   const a=find(i)
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   if(!bounds.has(a))bounds.set(a,[x,y,z,x,y,z])
   const box=bounds.get(a)
   box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y);box[2]=Math.min(box[2],z)
   box[3]=Math.max(box[3],x);box[4]=Math.max(box[4],y);box[5]=Math.max(box[5],z)
   bytes[2*i+1]=1+Math.floor(254*(Math.abs(Math.sin(p.getX(a)*13+p.getY(a)*47+p.getZ(a)*5)*43758)%1))
  }
  for(const [a,box] of bounds){
   const [x,y,z,u,v,t]=box,w=hypot(u-x,v-y),h=t-z
   const shop=w>=1.55&&h>=1.65&&z-elevation((x+u)/2,(y+v)/2)<1.1
   box[6]=shop?0:roomRank(x,y,z)
   windowSpill(g,a,(x+u)/2,(y+v)/2,z,w,h,bytes[2*a+1]/255,box[6])
  }
  for(let i=0;i<n;i++)if(kind.getX(i)===1)bytes[2*i+1]=bytes[2*i+1]*256+bounds.get(find(i))[6]
 }
 g.setAttribute('bakedAO',new T.BufferAttribute(bytes,2,true))
}
// One transparent draw for all radial glows and camera-facing shafts.
function lanternBatch(scene,night,sensor=null){
 const pos=[],uv=[],info=[]
 for(const [x,y,z,h,power] of fixtures){
  for(const shaft of [0,1])for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
   pos.push(x,y,z);uv.push(u,v);info.push(shaft,h,power)
  }
 }
 const geo=new T.BufferGeometry()
 for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['info',info,3]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
 const haze={value:0}
 const material=new T.ShaderMaterial({
  uniforms:{night,haze,band:sensor||{value:0}},defines:sensor?{GUNSHIP:1}:{},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:`
   ${lampZoneGLSL}
   varying float amber;
   attribute vec3 info;
   varying vec2 q;
   varying vec2 effect;
   uniform float haze;
   void main(){
    amber=sodiumAt(position.xy);
    q=uv;
    vec4 p=modelViewMatrix*vec4(position,1.);
    float d=length(p.xyz);
    float strength=info.z*exp(-haze*haze*d*d*.62);
    if(strength<.008){gl_Position=vec4(2.,2.,2.,1.);return;}
    if(info.x>.5){
     p+=modelViewMatrix*vec4(0.,0.,-info.y*uv.y,0.);
     p.x+=uv.x*(.19+info.y*.55*uv.y);
     strength*=1.-smoothstep(80.,225.,d);
    }else{
     q.y=q.y*2.-1.;
     float radius=min(15.,1.52+d*.018);
     #ifdef GUNSHIP
      // Fit the billboard above the road, still depth-testing the lamp.
      // Its maximum descent is radius * projected vertical.
      float tilt=length(modelViewMatrix[2].xy);
      float clearance=.82*max(1.,info.y)/max(.08,tilt);
      float halfFrame=max(1.,-p.z/projectionMatrix[1][1]);
      radius=min(radius,min(clearance,halfFrame*.16));
     #endif
     p.xy+=q*radius;
     p.z+=.105;
    }
    effect=vec2(info.x,strength);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   uniform float night,haze,band;
   varying float amber;
   varying vec2 q,effect;
   void main(){
    float r=length(q);
    float cone=(1.-smoothstep(.0,1.,abs(q.x)))*(1.-smoothstep(.02,1.,q.y));
    float glow=pow(max(0.,1.-r),3.)*(.70+.29*smoothstep(0.,1.,effect.y))+2.1*(1.-smoothstep(.025,.135,r));
    #ifdef GUNSHIP
     // A hot filament has a smaller signature than a visible lamp.
     float heat=step(.5,band)*(1.-step(2.5,band));
     glow=mix(glow,.22*pow(max(0.,1.-r),4.)+1.5*(1.-smoothstep(.012,.115,r)),heat);
    #endif
    float intensity=effect.x>.5?cone*(.21+min(.21,haze*34.)):glow;
    gl_FragColor=vec4(mix(mix(vec3(1.,.35,.065),vec3(1.,.19,.018),amber),mix(vec3(1.,.9,.65),vec3(1.,.48,.11),amber),smoothstep(.6,2.,intensity)),intensity*night*effect.y);
    #include <colorspace_fragment>
   }`
 })
 material.forceSinglePass=true
 const mesh=new T.Mesh(geo,material)
 mesh.name='Lantern halos and shafts'
 mesh.onBeforeRender=()=>{haze.value=scene.fog.density}
 scene.add(mesh)
 return mesh
}

// Approximate only developed roads without surveyed fixtures. A spatial
// hash keeps junctions and divided carriageways from growing double rows.
function roadsideLights(add){
 const grid=new Map()
 function remember(x,y){
  const key=Math.floor(x/20)+','+Math.floor(y/20)
  if(!grid.has(key))grid.set(key,[])
  grid.get(key).push([x,y])
 }
 for(const [x,y] of fixtures)remember(x,y)
 function crowded(x,y){
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const list=grid.get((Math.floor(x/20)+i)+','+(Math.floor(y/20)+j))
   if(list?.some(([u,v])=>hypot(x-u,y-v)<19))return true
  }
  return false
 }
 // Reuse the oriented streaming bounds, including clearance for porches.
 const occupied=new Map()
 for(const [,,,boxes] of tileIndex)for(const [x,y,w,d,,angle] of boxes){
  const c=Math.cos(angle*.01),s=Math.sin(angle*.01),a=w*.5+2.35,b=d*.5+2.35
  const rx=Math.abs(a*c)+Math.abs(b*s),ry=Math.abs(b*c)+Math.abs(a*s)
  const rect=[x,y,c,s,a,b]
  for(let i=Math.floor((x-rx)/32);i<=Math.floor((x+rx)/32);i++)
   for(let j=Math.floor((y-ry)/32);j<=Math.floor((y+ry)/32);j++){
    const key=i+','+j
    if(!occupied.has(key))occupied.set(key,[])
    occupied.get(key).push(rect)
   }
 }
 const obstructed=(u,v)=>occupied.get(Math.floor(u/32)+','+Math.floor(v/32))?.some(
  ([x,y,c,s,a,b])=>Math.abs((u-x)*c+(v-y)*s)<a&&Math.abs((v-y)*c-(u-x)*s)<b)
 const poles=[],roads=new Map()
 for(const [t,path] of regionalLines){
  if(!t.highway||t.tunnel||t.area)continue
  const profile=roadProfile(t)
  if(['walk','cycle'].includes(profile.kind))continue
  const r=renderedRoad(t,profile.width).w*.5+.32
  for(let i=1;i<path.length;i++){
   const [x,y]=path[i-1],[u,v]=path[i],dx=u-x,dy=v-y
   const line=[x,y,dx,dy,r*r]
   for(let a=Math.floor((Math.min(x,u)-r)/32);a<=Math.floor((Math.max(x,u)+r)/32);a++)
    for(let b=Math.floor((Math.min(y,v)-r)/32);b<=Math.floor((Math.max(y,v)+r)/32);b++){
     const key=a+','+b
     if(!roads.has(key))roads.set(key,[])
     roads.get(key).push(line)
    }
  }
 }
 function roadway(a,b){
  return roads.get(Math.floor(a/32)+','+Math.floor(b/32))?.some(([x,y,u,v,r2])=>{
   const f=Math.max(0,Math.min(1,((a-x)*u+(b-y)*v)/(u*u+v*v||1)))
   return (a-x-f*u)**2+(b-y-f*v)**2<r2
  })
 }
 for(const [t,path] of regionalLines){
  // Include mapped lit trunk roads, notably VT12. Keep poles on the outside
  // shoulder of the divided road and clear of grade-separated crossings.
  const trunk=t.highway==='trunk'&&t.lit==='yes'
  if((!trunk&&!['primary','secondary','tertiary','residential','living_street'].includes(t.highway))||t.bridge||t.tunnel||t.area||t.lit==='no')continue
  const road=renderedRoad(t,roadProfile(t).width)
  const side=(road.w*.5+(trunk?1.55:.68))*(trunk&&road.split&&t.oneway!=='-1'?-1:1)
  const H=trunk?10.5:t.highway==='residential'||t.highway==='living_street'?4.8:6.7
  let next=16
  for(let i=1;i<path.length;i++){
   const [x,y]=path[i-1],dx=path[i][0]-x,dy=path[i][1]-y,len=hypot(dx,dy)
   for(;next<len;next+=trunk?43:H>6?34:39){
    let a=x+(next*dx-side*dy)/len,b=y+(next*dy+side*dx)/len
    if(roadway(a,b)||obstructed(a,b)){
     a=x+(next*dx+side*dy)/len;b=y+(next*dy-side*dx)/len
     if(roadway(a,b)||obstructed(a,b))continue
    }
    if(hypot(a,b)<68||crowded(a,b))continue
    // Do not seed automatic lampposts in the trench or through a deck.
    if(cycleCuts.some(c=>Math.abs(a-c.x)<19&&Math.abs(b-c.y)<19))continue
    if(trunk&&((Math.abs(a-1238)<19&&Math.abs(b-455)<25)||bridgeWays.some(([,type,,,line])=>{
     if(line.length<2)return false
     const [x,y]=line[0],[u,v]=line.at(-1),dx=u-x,dy=v-y
     const t=T.MathUtils.clamp(((a-x)*dx+(b-y)*dy)/(dx*dx+dy*dy||1),0,1)
     return hypot(a-x-t*dx,b-y-t*dy)<(type==='trunk'?9:5)
    })))continue
    const z=trunk?railGround(a,b):elevation(a,b)
    if(!Number.isFinite(z)||z<waterZ(a))continue
    remember(a,b)
    fixtures.push([a,b,z+H,H,trunk?.98:.74])
    poles.push([a,b,z,H])
   }
   next-=len
  }
 }
 if(!poles.length)return
 const g=new T.CylinderGeometry(.055,.085,1,5).rotateX(pi/2)
 g.setAttribute('kind',new T.Uint8BufferAttribute(new Uint8Array(g.attributes.position.count),1))
 g.setAttribute('bakedAO',new T.Uint8BufferAttribute(new Uint8Array(g.attributes.position.count).fill(230),1,true))
 const mesh=new T.InstancedMesh(g,new T.MeshLambertMaterial({color:0x505054}),poles.length)
 const m=new T.Matrix4()
 poles.forEach(([x,y,z,h],i)=>mesh.setMatrixAt(i,m.makeScale(1,1,h+.25).setPosition(x,y,z+h*.5-.125)))
 mesh.name='Estimated roadside poles'
 add(mesh)
}

// Local façade coordinates keep the washes fixed as the camera moves.
// Only the two landmark programs evaluate these light fields.
function monumentMaterial(base,hall,baseZ){
 const material=base.clone()
 material.customProgramCacheKey=()=>hall?'hallWash1':'churchWash1'
 const door=hall?frame(-14.28,-52.27,-5.3):frame(23.05,146,-8)
 const [x,y]=hall?door(0,6.12):door(-5.65,0)
 const angle=(hall?84.7:172)*rad
 spills.push([x,y,cos(angle),sin(angle),hall?2.45:2.9,hall?4.1:3.3,hall?.39:.16])
 const wash=hall?`
   vec2 delta=worldP.xy-vec2(-14.28,-52.27);
   vec2 q=mat2(.99572,.09237,-.09237,.99572)*delta;
   float front=smoothstep(5.2,5.75,q.y);
   float entry=front*exp(-.31*q.x*q.x-.22*(heightM-3.1)*(heightM-3.1));
   float plaster=(.17+.28*front+.09*smoothstep(-9.,9.,q.x))*(1.-smoothstep(8.,11.7,heightM));
   float tower=(1.-smoothstep(2.4,3.,max(abs(q.x),abs(q.y))))*smoothstep(12.1,13.7,heightM)*(1.-smoothstep(16.7,17.65,heightM));
   float lantern=smoothstep(18.8,19.1,heightM)*(1.-smoothstep(20.3,21.2,heightM));
   vec3 wash=vec3(.87,.75,.66)*plaster*(.55+.45*smoothstep(0.,6.,heightM));
   wash+=vec3(1.,.76,.49)*(entry*2.15+tower*.81+lantern*.42);
   wash+=vec3(.21,.17,.12)*smoothstep(21.,24.,heightM);
   if(abs(surface-1.)<.1)totalEmissiveRadiance*=mix(1.,.085,night);
  `:`
   vec2 delta=worldP.xy-vec2(23.05,146.);
   vec2 q=mat2(.99027,.13917,-.13917,.99027)*delta;
   float tower=1.-smoothstep(5.94,6.1,max(abs(q.x),abs(q.y)));
   float west=clamp(-dot(roofNormal.xy,vec2(.99027,-.13917)),0.,1.);
   float clock=smoothstep(27.4,28.6,heightM)*(1.-smoothstep(34.15,34.8,heightM));
   float bell=smoothstep(17.7,19.,heightM)*(1.-smoothstep(25.15,26.3,heightM));
   float portal=exp(-.15*q.y*q.y-.088*(heightM-3.8)*(heightM-3.8))*west*tower;
   float masonry=(.12+.19*west+.07*cos(q.x*.47))*(1.-smoothstep(7.,18.,heightM));
   vec3 wash=vec3(.94,.91,.85)*(masonry+tower*(bell*(.16+.42*west)+clock*(.74+.26*west+.18*smoothstep(28.,32.,heightM))));
   wash+=vec3(.78,.52,.29)*portal;
   wash+=vec3(1.,.89,.57)*smoothstep(35.8,37.,heightM);
  `
 material.onBeforeCompile=s=>{
  base.onBeforeCompile(s)
  s.uniforms.plinth={value:baseZ}
  s.fragmentShader='uniform float plinth;\n'+s.fragmentShader.replace('#include <lights_lambert_fragment>',`
   if(night>.001){
    float heightM=worldP.z-plinth;
    ${wash}
    float exposed=mix(.3,1.,visibilityAO)*mix(1.,.09,smoothstep(.15,.83,abs(roofNormal.z)));
    if(abs(surface-1.)>.1&&abs(surface-2.)>.1)
     totalEmissiveRadiance+=night*wash*diffuseColor.rgb*exposed;
   }
   #include <lights_lambert_fragment>`)
 }
 return material
}

// Light fields in the same metre frame as each assembly. No light arrays
// or extra shadow renders. The bridge program is shared across crossings.
function harbourMaterial(base,data){
 const tower=data.landmark===73048955,silo=data.landmark===124812750
 const span=data.span
 const campus=data.landmark===972314082,lookout=data.landmark===129200069,marina=data.landmark===1362815334
 if(!tower&&!silo&&!span&&!lookout&&!marina&&!campus)return base
 const m=base.clone(),[x,y]=span?span.center:data.site
 const a=span?span.angle:campus?0:(tower?1.1:3.35)*rad
 const source=span?`
  float along=min(abs(p.x-spanSize.x+.85),abs(p.x+spanSize.x-.85));
  float across=abs(abs(p.y)-spanSize.y);
  float pool=exp(-.086*along*along-.16*across*across);
  float deck=1.-smoothstep(.0,1.35,abs(p.z));
  float edge=exp(-14.*across*across)*smoothstep(.08,.84,p.z);
  float inside=1.-smoothstep(spanSize.x,spanSize.x+.4,abs(p.x));
  wash=vec3(1.,.61,.29)*inside*(pool*(.23+.46*edge)+.056*edge)*deck;
 `:campus?`
  float entry=exp(-.009*(p.x-44.)*(p.x-44.)-.018*(p.y+24.)*(p.y+24.));
  float hall=smoothstep(62.,73.,p.y);
  float activity=smoothstep(.15,.55,homeShare);
  wash=vec3(1.,.72,.44)*(.065+.82*entry*exp(-.13*(p.z-3.)*(p.z-3.)));
  if(abs(surface-1.)<.1){
   float row=floor((p.z-2.8)/4.4);
   float section=fract(dot(floor((roofNormal.xy+.1)*3.),vec2(.37,.23))+row*.41);
   float lit=1.-smoothstep(.0,.13,section-.28*activity);
   accent=mix(vec3(.94,.83,.66),vec3(1.,.65,.33),hall)*
    (.008+lit*(.04+.23*activity)+entry*.30+hall*(.105+.14*activity));
  }
 `:lookout?`
  float column=smoothstep(.7,3.,p.z)*(1.-smoothstep(14.,16.,p.z));
  float beam=.45+.55*pow(abs(sin(4.*atan(p.y,p.x))),4.);
  float gallery=exp(-.9*(p.z-15.9)*(p.z-15.9));
  wash=vec3(1.,.72,.39)*(.09+column*(.20+.68*beam)+gallery*1.35);
 `:marina?`
  float cornice=exp(-3.*pow(abs(p.z-7.15),2.))+exp(-4.*pow(abs(p.z-3.85),2.));
  wash=vec3(1.,.61,.3)*(.105+.72*cornice);
  if(abs(surface-1.)<.1&&p.z>.4&&p.z<7.1)
   accent=vec3(1.,.56,.24)*(.11+.24*smoothstep(.05,.6,homeShare))*(.8+.2*sin(p.x*1.7+p.y*.6));
 `:tower?`
  float pillar=1.-smoothstep(19.8,20.2,p.z);
  float brick=smoothstep(19.9,20.3,p.z)*(1.-smoothstep(33.6,34.,p.z));
  float front=1.-smoothstep(-12.2,-11.8,p.y);
  float mark=front*step(1.7,p.x)*step(28.55,p.z)*step(p.z,31.25)*step(.76,vColor.r);
  float fall=exp(-.007*(p.x+4.)*(p.x+4.)-.017*(p.z-26.)*(p.z-26.));
  vec3 pillarColor=mix(vec3(1.,.56,.055),vec3(.49,.61,1.),smoothstep(-3.,3.,p.x));
  wash=pillarColor*pillar*(.19+.84*exp(-.019*(p.z-3.)*(p.z-3.))+.38*smoothstep(12.,20.,p.z));
  wash+=vec3(1.,.79,.65)*brick*(.105+1.15*fall+.13*front);
  if(brick>.1&&mark<.1){
   float row=floor(p.z*6.);
   float joint=step(.93,fract(p.z*6.))+step(.965,fract((p.x+p.y)*2.8+.5*mod(row,2.)));
   wash*=1.-.34*min(1.,joint)*(1.-smoothstep(.025,.16,length(fwidth(p))));
  }
  if(p.z>34.1&&p.z<36.7)wash+=vec3(1.,.55,.18)*(.19+.7*smoothstep(7.,11.,abs(p.x)));
  accent=vec3(1.,.96,.89)*mark;
 `:`
  float apron=exp(-.0017*(p.z-5.)*(p.z-5.));
  float scallop=.5+.5*cos((p.x+41.8)*.6471);
  float side=.3+.7*max(0.,dot(roofNormal,normalize(vec3(.78,-.59,.18))));
  wash=vec3(1.,.78,.53)*(.055+apron*(.34+.48*scallop))*side;
  if(p.x>29.37&&p.x<29.5&&p.y< -12.2&&p.y> -15.95&&p.z>1.&&vColor.b>vColor.r)
   accent=vec3(.68,.53,.29)*step(.34,fract(floor(p.z/6.)*.613+floor(p.y/4.)*.37));
 `
 m.customProgramCacheKey=()=>campus?'campusLighting':lookout?'lookoutLighting':marina?'marinaLighting':span?'spanLighting':tower?'waterTowerLighting':'siloLighting'
 m.onBeforeCompile=s=>{
  base.onBeforeCompile(s)
  s.uniforms.originM={value:new T.Vector3(x,y,span?span.z:(campus||lookout||marina?0:elevation(x,y)))}
  s.uniforms.axisM={value:new T.Vector2(cos(a),sin(a))}
  s.uniforms.spanSize={value:new T.Vector2(span?span.L/2:0,span?span.w:0)}
  s.fragmentShader='uniform vec3 originM;uniform vec2 axisM,spanSize;\n'+s.fragmentShader.replace('#include <lights_lambert_fragment>',`
   if(night>.001){
    vec3 p=worldP-originM;
    p.xy=mat2(axisM.x,-axisM.y,axisM.y,axisM.x)*p.xy;
    vec3 wash=vec3(0.),accent=vec3(0.);
    ${source}
    totalEmissiveRadiance+=night*(wash*diffuseColor.rgb*(.28+.72*visibilityAO)+accent);
   }
   #include <lights_lambert_fragment>`)
 }
 return m
}
