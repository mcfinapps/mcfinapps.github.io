// Extract before AO subdivision. Shared ridge and valley edges stay inside the snow.
function winterLayer(scene,coverage,patchShadows){
 const details=winterDetails(scene,patchShadows)
 const vertices=[],lift=[],indices=[]
 function collect(g,data){
  const {position:p,kind,normal}=g.attributes
  const samples=data.outline.map(([x,y])=>elevation(x,y)).sort((a,b)=>a-b)
  const base=samples[Math.floor(samples.length/2)]
  details.collect(base)
  const edges=new Map(),shared=new Map()
  // Weld the outer ring across roof planes. The inset holds the slope
  // normal away from each crease so only a narrow band rounds over.
  function top(a){
   const key=a.join(',')
   if(shared.has(key))return shared.get(key)
   const k=vertices.length/3
   vertices.push(...a)
   lift.push(0,0,.37+.026*Math.sin(a[0]*.74+a[1]*.3))
   shared.set(key,k)
   return k
  }
  for(let i=0;i<p.count;i+=3){
   if(kind.getX(i)!==2||Math.abs(normal.getZ(i))<.435)continue
   const tri=[i,i+1,i+2].map(j=>[p.getX(j),p.getY(j),base+p.getZ(j)])
   if(normal.getZ(i)<0)tri.reverse()
   const outer=tri.map(top)
   const center=tri[0].map((_,k)=>(tri[0][k]+tri[1][k]+tri[2][k])/3)
   const inner=tri.map(a=>{
    const f=Math.min(.38,.68/(.001+Math.hypot(a[0]-center[0],a[1]-center[1])))
    return top(a.map((x,k)=>x+(center[k]-x)*f))
   })
   indices.push(...inner)
   for(let j=0;j<3;j++){
    const a=tri[j],b=tri[(j+1)%3]
    const t=(j+1)%3
    indices.push(outer[j],outer[t],inner[t],outer[j],inner[t],inner[j])
    const key=[a.join(','),b.join(',')].sort().join('/')
    if(!edges.delete(key))edges.set(key,[a,b])
   }
  }
  // Adjacent strips share their outward bisector so the lip closes at corners.
  const outward=new Map()
  for(const [a,b] of edges.values()){
   const x=b[1]-a[1],y=a[0]-b[0],l=Math.hypot(x,y)
   if(l<.001)continue
   for(const p of [a,b]){
    const k=p.join(','),v=outward.get(k)||new T.Vector2()
    outward.set(k,v.add(new T.Vector2(x/l,y/l)))
   }
  }
  for(const v of outward.values())v.normalize()
  for(const [a,b] of edges.values()){
   const steps=6
   // The same exposed ends drive both the overhanging lip and its fall line.
   const load=p=>Math.max(0,Math.sin(.21*p[0]+.14*p[1])*.79+Math.cos(.4*p[1])*.53-.31)
   const len=Math.hypot(b[0]-a[0],b[1]-a[1])
   if(len>5&&Math.abs(a[2]-b[2])<.45&&Math.max(load(a),load(b))>.49){
    const t=load(a)>load(b)?.27:.73,angle=Math.atan2(b[1]-a[1],b[0]-a[0])
    const x=a[0]+t*(b[0]-a[0])+.64*Math.sin(angle),y=a[1]+t*(b[1]-a[1])-.64*Math.cos(angle)
    if(bankDistance(x,y)>2)details.fall(x,y,angle,Math.min(2.35,len*.23))
   }
   if(!outward.has(a.join(','))||!outward.has(b.join(',')))continue
   for(let j=0;j<=steps;j++){
    const angle=Math.PI*j/steps
    const index=vertices.length/3
    for(const p of [a,b]){
     const v=outward.get(p.join(','))
     const depth=.37+.026*Math.sin(p[0]*.74+p[1]*.3)
     const sag=load(p)
     const reach=Math.sin(angle)*depth*(.84+.86*sag)
     vertices.push(...p)
     lift.push(reach*v.x,reach*v.y,depth*.5*(1+Math.cos(angle))-.42*sag*Math.sin(angle)**2*(j/steps))
    }
    if(j)indices.push(index-2,index,index-1,index-1,index,index+1)
   }
  }
 }
 function finish(){
  const g=new T.BufferGeometry()
  // Construct at full depth for valid edge normals, then morph toward bare roofs.
  g.setAttribute('position',new T.Float32BufferAttribute(vertices.map((v,i)=>v+lift[i]),3))
  g.setIndex(indices)
  indices.length=0
  // Equal face weights prevent long triangles dominating hip normals.
  const normals=new T.BufferAttribute(new Float32Array(vertices.length),3)
  const p=g.attributes.position,I=g.index.array
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  for(let i=0;i<I.length;i+=3){
   a.fromBufferAttribute(p,I[i]);b.fromBufferAttribute(p,I[i+1]);c.fromBufferAttribute(p,I[i+2])
   b.sub(a).cross(c.sub(a)).normalize()
   for(let t=i;t<i+3;t++){
    const j=I[t]
    normals.setXYZ(j,normals.getX(j)+b.x,normals.getY(j)+b.y,normals.getZ(j)+b.z)
   }
  }
  g.setAttribute('normal',normals)
  g.normalizeNormals()
  g.morphTargetsRelative=true
  g.morphAttributes.position=[new T.Float32BufferAttribute(lift.map(v=>-v),3)]
  vertices.length=lift.length=0
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({color:0xf1f6ff,side:T.DoubleSide}))
  mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  for(const material of [mesh.material,mesh.customDepthMaterial]){
   material.onBeforeCompile=s=>{
    if(material===mesh.material)patchShadows(s)
    s.uniforms.snowAmount=coverage
    s.vertexShader='varying vec2 snowXY;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n snowXY=position.xy;')
    s.fragmentShader='varying vec2 snowXY; uniform float snowAmount;\n'+snowFieldGLSL+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
     if(snowAmount<.999 && snowField(snowXY)>(snowAmount-.018)*smoothstep(.16,.36,snowAmount))discard;`)
   }
  }
  mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
  const accumulate=details.finish()
  return (amount,inspect)=>{
   accumulate(inspect?0:amount)
   mesh.visible=!inspect&&amount>.16
   mesh.morphTargetInfluences[0]=1-Math.max(0,(amount-.16)/.84)
  }
 }
 return {collect,finish}
}

// A stable melt pattern in local metres. The roof shell, its shadow and
// the pigment below all use the same coordinates, including at the eaves.
const snowFieldGLSL=`
float frostHash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float frostNoise(vec2 p){
 vec2 a=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(frostHash(a),frostHash(a+vec2(1.,0.)),f.x),
            mix(frostHash(a+vec2(0.,1.)),frostHash(a+1.),f.x),f.y);
}
float snowField(vec2 p){
 mat2 turn=mat2(.8,.6,-.6,.8);
 p=turn*p*vec2(.17,.24)+vec2(15.7,8.3);
 float n=.52*frostNoise(p);
 p=turn*p*2.39+7.7;n+=.28*frostNoise(p);
 p=turn*p*2.61+2.3;n+=.14*frostNoise(p);
 p=turn*p*2.8+9.1;n+=.06*frostNoise(p);
 return clamp(.5+(n-.5)*1.85,.035,.965);
}
`

// Reuse the actual opening positions, including irregular shop bays.
function winterDetails(scene,patchShadows){
 let seed=8193
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const pending=[],doors=[],groups=new Map()
 const add=(x,y,z,angle,w,d,h,ledge=false)=>{
  const key=Math.floor(x/125)+','+Math.floor(y/125)
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push({x,y,z,angle,w,d,h,ledge})
 }
 snowBay=(P,u,z,w,door)=>pending.push({P,u,z,w,door})
 function collect(base){
  for(const {P,u,z,w,door} of pending){
   const [x,y]=P(u,z,.15),[a,b]=P(u+1,z,.15)
   if(door){doors.push([x,y,w*.5]);continue}
   const angle=Math.atan2(b-y,a-x)
   add(x,y,z+base-.012,angle,w*.5+.13,.118,.085+.023*Math.sin(x*5),true)
   if(z>1.55||w<1||Math.sin(x*9+y)<-.24)continue
   const [cx,cy]=P(u,0,.24)
   const size=Math.min(1.75,w*(.36+.42*rand()))
   add(cx,cy,elevation(cx,cy),angle,size,.34+.43*rand(),.28+.47*rand())
   const [sx,sy]=P(u+(rand()>.5?1:-1)*.68*size,0,.32)
   add(sx,sy,elevation(sx,sy),angle,size*(.32+.52*rand()),.28+.26*rand(),.21+.28*rand())
  }
  pending.length=0
 }
 function finish(){
  snowBay=null
  const streets=[]
  for(const [,t,p] of features){
   if(!t.highway||t.bridge||t.tunnel||t.area==='yes')continue
   const {width,kind}=roadProfile(t)
   for(let i=1;i<p.length;i++){
    const [x,y]=p[i-1],[a,b]=p[i],l=Math.hypot(a-x,b-y)
    if(l<.1)continue
    streets.push({x,y,l,u:(a-x)/l,v:(b-y)/l,r:width/2,drive:kind==='car'})
   }
  }
  const clear=(x,y,r)=>!doors.some(([a,b,w])=>Math.hypot(a-x,b-y)<w+r+.58)
  for(const s of streets){
   if(!s.drive||s.l<8)continue
   for(const side of [-1,1])for(let t=2.8+rand()*2.5;t<s.l-2.7;t+=5.5+rand()*7){
    const x=s.x+t*s.u-side*(s.r+.29)*s.v,y=s.y+t*s.v+side*(s.r+.29)*s.u
    if(Math.sin(x*31+y*11)<-.12||bankDistance(x,y)<2||!clear(x,y,2.4))continue
    if(streets.some(q=>{
     if(q===s||Math.abs(x-q.x)>q.l+8||Math.abs(y-q.y)>q.l+8)return false
     const f=Math.max(0,Math.min(q.l,(x-q.x)*q.u+(y-q.y)*q.v))
     return Math.hypot(x-q.x-f*q.u,y-q.y-f*q.v)<q.r+.9
    }))continue
    const large=rand()<.24,count=large?5:1+Math.floor(rand()*4)
    const height=large?1.48+1.12*rand():.34+.48*rand()
    for(let i=0;i<count;i++){
     const off=(i-(count-1)*.5)*(.68+.35*rand()),lat=side*((large?.71:.1)+.33*(rand()-.5))
     const a=x+s.u*off-s.v*lat,b=y+s.v*off+s.u*lat
     const f=1-.23*Math.abs(off)
     add(a,b,elevation(a,b),Math.atan2(s.v,s.u)+.36*(rand()-.5),.72+.82*rand(),(large?1.32:.42)+.35*rand(),height*f*(.78+.29*rand()))
    }
   }
  }
  const sphere=new T.SphereGeometry(1,12,8)
  const material=new T.MeshLambertMaterial({color:0xf1f6ff})
  material.onBeforeCompile=patchShadows
  const batches=[]
  for(const entries of groups.values()){
   const items=entries.filter(o=>o.ledge||clear(o.x,o.y,o.w))
   if(!items.length)continue
   const mesh=new T.InstancedMesh(sphere,material,items.length)
   mesh.receiveShadow=mesh.castShadow=true
   mesh.visible=false
   scene.add(mesh);batches.push({items,mesh})
  }
  let previous=-1
  const m=new T.Matrix4(),scale=new T.Vector3()
  return amount=>{
   if(amount===previous)return
   previous=amount
   for(const {items,mesh} of batches){
    let count=0
    for(const o of items){
     const onset=.18+.31*(1+Math.sin(o.x*3+o.y*7))
     const growth=Math.max(0,(amount-onset)/(1-onset))
     if(growth<.01)continue
     const size=Math.sqrt(growth)
     m.makeRotationZ(o.angle).scale(scale.set(o.w*size,o.d*size,o.h*growth))
     m.setPosition(o.x,o.y,o.z+(o.ledge?0:.115*amount*amount))
     mesh.setMatrixAt(count++,m)
    }
    mesh.count=count;mesh.visible=count>0
    if(count){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()}
   }
  }
 }
 function fall(x,y,angle,w){
  add(x,y,elevation(x,y),angle,w,.86,.92)
  const u=x+w*.74*Math.cos(angle),v=y+w*.74*Math.sin(angle)
  add(u,v,elevation(u,v),angle,w*.66,.63,.54)
 }
 return {collect,finish,fall}
}
