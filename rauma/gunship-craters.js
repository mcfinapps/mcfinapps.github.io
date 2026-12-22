// Local terrain cuts. Retain the original index triples for Reset map.
// Only triangles touched by an impact get a finer mesh, including on the
// outer 20 m terrain. No copies of the city vertex buffers are needed.
;(function(G){
'use strict'
const T=THREE,{smoothstep}=T.MathUtils
const {min,max,ceil,floor,sqrt,hypot,sin,cos,abs,exp}=Math
const cell=(x,y)=>floor(x/3)*65536+floor(y/3)
const inside=(a,b,c,x,y)=>{
 const q=(b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x)
 const w=(c.x-b.x)*(y-b.y)-(c.y-b.y)*(x-b.x)
 const e=(a.x-c.x)*(y-c.y)-(a.y-c.y)*(x-c.x)
 return min(q,w,e)>=-1e-5||max(q,w,e)<=1e-5
}
function radius(m){return m.r*(m.heavy?.99:.744)}
// Both calibres use the same smooth floor/shoulder profile. The lip
// blends back to level before the unmodified edge of the source mesh.
function shape(m,x,y){
 const dx=x-m.p[0],dy=y-m.p[1],r=radius(m)
 if(dx*dx+dy*dy>=r*r)return 0
 const f=hypot(dx,dy)/r,a=Math.atan2(dy,dx)+m.spin
 const t=f*(1+.023*cos(4*a)+.014*sin(7*a+.7)+.008*sin(12*a))
 const bed=1-smoothstep(t,.025,.696)
 const rim=exp(-((t-.704)**2)/.022)*(.159+.019*cos(5*a)+.011*sin(9*a))
 return m.depth*(rim-bed)*(1-smoothstep(f,.8,.991))
}
G.craters=function(triangles,wet,ground,next){
 const cells=new Map(),cuts=new Set()
 const pivot=new T.Vector3()
 function sample(x,y,owner){
  const list=cells.get(cell(x,y))
  if(!list)return
  for(const tri of list){
   const {a,b,c,area}=tri
   if(owner&&owner!==tri.cut||!inside(a,b,c,x,y))continue
   const u=((x-a.x)*(c.y-a.y)-(y-a.y)*(c.x-a.x))/area
   const v=((y-a.y)*(b.x-a.x)-(x-a.x)*(b.y-a.y))/area
   const delta=a.d+(b.d-a.d)*u+(c.d-a.d)*v
   if(!delta)return
   return a.z+(b.z-a.z)*u+(c.z-a.z)*v+delta
  }
 }
 function level(x,y){
  return cells.size?sample(x,y)??ground(x,y):ground(x,y)
 }
 function register(cut,a,b,c){
  const area=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
  if(abs(area)<1e-5)return
  const tri={a,b,c,area,cut}
  cut.sides.push(tri)
  const l=floor(min(a.x,b.x,c.x)/3),r=floor(max(a.x,b.x,c.x)/3)
  const bottom=floor(min(a.y,b.y,c.y)/3),top=floor(max(a.y,b.y,c.y)/3)
  for(let i=l;i<=r;i++)for(let j=bottom;j<=top;j++){
   const k=i*65536+j
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push(tri);cut.keys.add(k)
  }
 }
 // The metre lattice is shared by adjacent triangles. Interpolate the bank,
 // floodlight and AO channels as well as the original road elevation.
 function split(cut,attrs,i,j,k,a,b,c){
  const w=max(a.x,b.x,c.x)-min(a.x,b.x,c.x)
  const h=max(a.y,b.y,c.y)-min(a.y,b.y,c.y)
  const n=max(1,ceil(max(w,h)))
  const line=[]
  const {color,normal,bakedAO}=attrs
  for(let q=0;q<=n;q++){
   const v=q/n,row=[]
   for(let p=0;p<=n-q;p++){
    const u=p/n,t=1-u-v
    const x=Math.fround(t*a.x+u*b.x+v*c.x),y=Math.fround(t*a.y+u*b.y+v*c.y)
    const key=Math.round(x*100)*1048576+Math.round(y*100)
    let pt=cut.points.get(key)
    if(!pt){
     const read=(attr,d=0)=>{
      const s=attr.itemSize,z=attr.array
      return (t*z[i*s+d]+u*z[j*s+d]+v*z[k*s+d])/(attr.normalized&&z.BYTES_PER_ELEMENT===1?255:1)
     }
     pt={x,y,z:t*a.z+u*b.z+v*c.z,d:0,soil:0,red:read(color),green:read(color,1),
      nx:read(normal),ny:read(normal,1),nz:read(normal,2),ao:bakedAO?read(bakedAO):1,water:wet(x,y)}
     cut.points.set(key,pt)
    }
    row.push(pt)
    if(!q)continue
    const above=line[q-1]
    register(cut,above[p],above[p+1],pt)
    if(p)register(cut,above[p],pt,row[p-1])
   }
   line.push(row)
  }
 }
 function dig(part,m){
  if(!m.depth||part.layer!=='terrain'||!part.indices||part.cut?.hits.has(m.key))return false
  const {indices,attrs,chunk}=part
  const r=radius(m),[x,y]=m.p,index=chunk.g.index
  const cut=part.cut||{faces:new Map(),points:new Map(),keys:new Set(),sides:[],hits:new Map()}
  const first=cut.points.size
  pivot.set(x,y,m.p[2])
  let lo=Infinity,hi=-1
  triangles(part,(a,b,c,i,j,k,n)=>{
   if(i===j||i===k||j===k)return
   const dx=max(0,min(a.x,b.x,c.x)-x,x-max(a.x,b.x,c.x))
   const dy=max(0,min(a.y,b.y,c.y)-y,y-max(a.y,b.y,c.y))
   if(dx*dx+dy*dy>=r*r)return
   split(cut,attrs,i,j,k,a,b,c)
   cut.faces.set(n,[i,j,k])
   indices[n+1]=indices[n+2]=i
   lo=min(lo,n);hi=max(hi,n+3)
  },box=>box.distanceToPoint(pivot)<r+9)
  if(!cut.sides.length)return false
  if(lo<hi){
   index.addUpdateRange(lo,hi-lo);index.needsUpdate=true
   part.cut=cut;cuts.add(part)
   chunk.mesh.craterSurface=true
   if(chunk.mesh.fullGround)chunk.mesh.geometry=chunk.mesh.fullGround
  }
  let changed=false,i=0
  for(const pt of cut.points.values()){
   const fresh=i++>=first
   if(pt.water)continue
   if(fresh)for(const h of cut.hits.values())displace(pt,h)
   if(abs(pt.x-x)<r&&abs(pt.y-y)<r&&displace(pt,m))changed=true
  }
  if(changed)cut.hits.set(m.key,m)
  return cut.dirty=!!(cut.dirty||changed||hi>lo)
 }
 function displace(p,m){
  const {x,y}=p,d=shape(m,x,y)
  if(abs(d)<.002||(d<0?p.d<=d:p.d<0||p.d>=d))return false
  p.d=d
  // Take derivatives in world space so the lighting is continuous on
  // both sides of tile seams, even when the neighbour streams in later.
  const e=m.heavy?.39:.24
  p.dx=(shape(m,x-e,y)-shape(m,x+e,y))/(2*e)
  p.dy=(shape(m,x,y-e)-shape(m,x,y+e))/(2*e)
  const f=hypot(x-m.p[0],y-m.p[1])/radius(m)
  const a=Math.atan2(y-m.p[1],x-m.p[0])+m.spin
  const spread=f*(1+.028*sin(6*a)+.018*sin(13*a)+.017*sin(23*a))
  p.soil=(1-smoothstep(spread,.643,1))*(.94+.05*cos(y*4.1-x))
  p.char=1-smoothstep(f,.14,.67)
  p.spray=(m.earth?-1:1)*(.05+(.34+.6*cos(a*13)**2)*smoothstep(f,.43,.67)*(1-smoothstep(spread,.71,1)))
  return true
 }
 // Use the ordinary city material and keep the soil and broken slabs in
 // the same draw. Loose fragments don't intercept a round or block cover.
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3()
 const colors=[0x302724,0x44332a,0x625244,0x6a6158,0x78736a,0x908679,0x585350,0x453f3a].map(q=>new T.Color(q))
 function rebuild(part){
  const cut=part.cut
  if(!cut?.dirty)return
  cut.dirty=false
  const surface=part.attrs.kind.getX(part.first)
  const pos=[],rgb=[],kind=[],normal=[],ao=[],uv=[]
  const vertex=(x,y,z,r,g,b,k,shade,nx,ny,nz)=>{
   pos.push(x,y,z);rgb.push(r,g,b);kind.push(k);ao.push(shade*255);normal.push(nx,ny,nz)
  }
  function point(p){
   const {x,y,z,d,nx,ny,nz}=p
   const gx=nx+(p.dx||0),gy=ny+(p.dy||0)
   const inv=1/sqrt(gx*gx+gy*gy+nz*nz||1)
   // Terrain blue normally stays at 1. Its spare floating-point range
   // holds a soft exposed-earth mask without a texture or extra pass.
   uv.push(p.char||0,p.spray||0)
   vertex(x,y,z+d,p.red,p.green,1+p.soil,surface,p.ao,gx*inv,gy*inv,nz*inv)
  }
  for(const tri of cut.sides){point(tri.a);point(tri.b);point(tri.c)}
  const end=kind.length
  const face=(v,w,l,tint,s)=>{
   T.Triangle.getNormal(v,w,l,n);uv.push(0,0,0,0,0,0)
   for(const p of [v,w,l])vertex(p.x,p.y,p.z,tint.r*s,tint.g*s,tint.b*s,92,.83,n.x,n.y,n.z)
  }
  const pts=Array.from({length:8},()=>new T.Vector3())
  for(const m of cut.hits.values())if(m.heavy){
   const rng=next(floor(m.spin*1e6))
   const r=radius(m)
   for(let j=0;j<(m.earth?33:39);j++){
    const large=j<17
    const theta=(j+rng()*.83)*2.399963+m.spin
    const size=(large?.62+rng()*.59:.2+rng()*.36)*min(1,r/13)*(m.earth?.4:1)
    const s=sin(theta),co=cos(theta),d=r*(large?.631+rng()*.16:.45+rng()*.47)
    const x=m.p[0]+co*d,y=m.p[1]+s*d
    const h=(.46+.47*rng())*size,w=size*(.81+.85*rng()),l=size*(.36+.44*rng())
    const tint=colors[2+floor(6*rng())],slope=.54+rng()*.61
    // Derive every random value before culling so a tile boundary cannot
    // change the fragment sequence on a later visit.
    const z=sample(x,y,cut)
    if(m.earth){
     if(z===undefined||z<ground(x,y)-.25||wet(x,y))continue
     const dirt=colors[1+(j%3)]
     for(let q=0;q<5;q++){
      const a=theta+q*1.256637
      pts[q].set(x+cos(a)*size,y+sin(a)*size,z-size*.43)
     }
     pts[5].set(x+.1*co,y+.1*s,z+h*.66)
     for(let q=0;q<5;q++)face(pts[q],pts[(q+1)%5],pts[5],dirt,1)
     continue
    }
    if(z===undefined||z<ground(x,y)-1.4||wet(x,y))continue
    for(let i=0;i<4;i++){
     const v=i<2?-w:w,u=i===1||i===2?l:-l
     const X=x+co*u-s*v,Y=y+s*u+co*v
     pts[i].set(X,Y,z-size*1.65-.22)
     pts[4+i].set(X-.12*size*co,Y-.12*size*s,z+h-u*slope+v*.12)
    }
    face(pts[4],pts[5],pts[6],tint,1.24);face(pts[4],pts[6],pts[7],tint,1.03)
    for(let i=0;i<4;i++){
     const j=(i+1)%4
     face(pts[i],pts[j],pts[j+4],tint,.29)
     face(pts[i],pts[j+4],pts[i+4],tint,.56)
    }
   }
  }
  // Grow in blocks and update in place. A second hit on the same road
  // never allocates a chain of meshes, materials or GPU bindings.
  const len=kind.length,old=part.basin
  let mesh=old?.mesh
  const grow=!mesh||old.attrs.position.count<len
  if(grow){
   const g=new T.BufferGeometry(),cap=2**ceil(Math.log2(max(96,len)))
   for(const name of ['position','normal','color','kind','bakedAO','uv']){
    const dim=name==='uv'?2:name==='kind'||name==='bakedAO'?1:3
    const attr=name==='bakedAO'?new T.Uint8BufferAttribute(cap,dim,true):new T.Float32BufferAttribute(cap*dim,dim)
    g.setAttribute(name,attr.setUsage(T.DynamicDrawUsage))
   }
   if(mesh){mesh.geometry.dispose();mesh.geometry=g}
   else{
    mesh=new T.Mesh(g,part.chunk.material);mesh.name='Impact terrain'
    mesh.receiveShadow=true;part.chunk.mesh.add(mesh)
   }
  }
  const g=mesh.geometry,attrs=g.attributes
  for(const [name,values] of Object.entries({position:pos,color:rgb,normal,kind,bakedAO:ao,uv})){
   const attr=attrs[name]
   attr.array.set(values);attr.addUpdateRange(0,values.length);attr.needsUpdate=true
  }
  const box=new T.Box3()
  for(let i=0;i<pos.length;i+=3)box.expandByPoint(a.fromArray(pos,i))
  g.boundingBox=box;g.boundingSphere=box.getBoundingSphere(new T.Sphere());g.setDrawRange(0,len)
  part.basin={mesh,attrs,layer:'terrain',box,from:0,end}
 }
 function release(part,reset=false){
  const cut=part.cut
  if(!cut)return
  if(reset){
   const index=part.chunk.g.index
   for(const [n,face] of cut.faces){
    index.array.set(face,n);index.addUpdateRange(n,3)
   }
   index.needsUpdate=true
   part.chunk.mesh.craterSurface=false
  }
  for(const key of cut.keys){
   const remaining=cells.get(key).filter(t=>t.cut!==cut)
   if(remaining.length)cells.set(key,remaining)
   else cells.delete(key)
  }
  if(part.basin){
   part.basin.mesh.removeFromParent()
   part.basin.mesh.geometry.dispose()
   part.basin=null
  }
  cuts.delete(part);part.cut=null
 }
 function reset(){for(const part of cuts)release(part,true)}
 return {level,dig,rebuild,reset,release}
}
})(window.Nightfall ||= {})
