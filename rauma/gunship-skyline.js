// The long-lens fallback uses the actual roof planes already in city.bin.
// One indexed mesh per district. Window rows are filtered in the shader,
// so distant homes don't need a second pane batch or thousands of quads.
;(function(G){
'use strict'
const T=THREE,{hypot,abs,min,max,cos,sin,round}=Math
const paint=[]
const shallow=new Set([295621030,295621066,295621075,295621042,295621033,748925118,295621050,295621073,295621091,748950546,295621065,295379039])
function rectangle(x,y,w,d,angle){
 const c=cos(angle),s=sin(angle)
 const a=max(1,w)*.5,b=max(1,d)*.5
 return [[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>[x+u*c-v*s,y+u*s+v*c])
}
G.skyline=function(key,boxes,elevation,plans,skip){
 const rows=G.roofs.tiles[key]
 if(!rows||!boxes.length||rows.length!==boxes.length)return null
 if(!paint.length)for(const pair of G.roofs.colors){
  paint.push([pair.slice(0,6),pair.slice(6)].map(s=>new T.Color('#'+s).toArray().map(c=>round(255*c))))
 }
 const xyz=[],rgb=[],uv=[],kind=[],ao=[],index=[],runs=[]
 let salt=0
 function vertex(a,z,c,s,u=0,v=0,light=255){
  xyz.push(a[0],a[1],z);rgb.push(c[0],c[1],c[2])
  uv.push(u,v);kind.push(s);ao.push(light,salt)
 }
 function cap(nodes,c,face=null){
  const ring=face?face.map(i=>nodes[i]):nodes
  if(ring.length<3)return
  const n=kind.length
  for(const a of ring)vertex(a,a[2],c,2)
  if(ring.length===3)index.push(n,n+1,n+2)
  else if(ring.length===4)index.push(n,n+1,n+2,n,n+2,n+3)
  else{
   const points=ring.map(p=>new T.Vector2(p[0],p[1]))
   for(const [a,b,c] of T.ShapeUtils.triangulateShape(points,[]))index.push(n+a,n+b,n+c)
  }
 }
 for(let i=0;i<rows.length;i++){
  const [x,y,w,d,h,angle]=boxes[i]
  if(skip.has(x+','+y))continue
  const record=rows[i],[id,swatch]=record
  const spec=plans[id]
  if(!spec)return null
  const [style,,height,flat,plan,,,levels,,detail]=spec
  let ring=detail?.outline
  if(!ring&&record.length>2){
   ring=[]
   for(let j=2;j<record.length;j+=2)ring.push([x+record[j]*.1,y+record[j+1]*.1])
  }
  if(!ring)ring=plan?plan[1].slice(0,plan[0]):rectangle(x,y,w,d,angle*.01)
  if(ring.length<3)continue
  const floor=ring.map(a=>elevation(a[0],a[1]))
  const base=floor.reduce((a,b)=>a+b)/floor.length
  const H=max(1,height||h),top=base+H
  const [wall,roof]=paint[swatch],from=kind.length
  const industrial=style>=3
  const rowsUp=industrial?1:levels||max(1,Math.floor(H/2.95))
  const band=industrial?81:80
  salt=(id*103)%251+1
  let longest=0,axis=0
  for(let j=0;j<ring.length;j++){
   const k=(j+1)%ring.length,A=ring[j],B=ring[k]
   const width=hypot(B[0]-A[0],B[1]-A[1])
   if(width>longest){axis=j;longest=width}
   if(width<.05)continue
   const n=kind.length,z0=floor[j]-.8,z1=floor[k]-.8
   const panes=width>2.65&&H>3.1?max(1,round(width/(industrial?5.7:3.24))):0
   vertex(A,z0,wall,band,0,rowsUp*(z0-base)/H,164)
   vertex(B,z1,wall,band,panes,rowsUp*(z1-base)/H,164)
   vertex(B,top,wall,band,panes,rowsUp,242)
   vertex(A,top,wall,band,0,rowsUp,242)
   index.push(n,n+1,n+2,n,n+2,n+3)
  }
  if(!flat&&plan){
   const [,nodes,faces]=plan
   const scale=min(shallow.has(id)?.225:.56,3.9/max(.01,...nodes.map(a=>a[2])))
   const points=nodes.map(([a,b,z])=>[a,b,top+z*scale])
   for(const face of faces)cap(points,roof,face)
  }else if(!flat&&ring.length===4){
   const [a,b,c,d]=[0,1,2,3].map(k=>ring[(k+axis)%4])
   const width=hypot(a[0]-d[0],a[1]-d[1])
   const rise=min(3.55,width*(shallow.has(id)?.155:.26))
   const ridge=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5,top+rise]
   const u=ridge(a,d),v=ridge(b,c)
   for(const [l,r] of [[a,b],[d,c]])cap([[l[0],l[1],top],[r[0],r[1],top],v,u],roof)
   for(const [l,r,q] of [[a,d,u],[b,c,v]]){
    const n=kind.length
    vertex(l,top,wall,0);vertex(r,top,wall,0);vertex(q,q[2],wall,0)
    index.push(n,n+1,n+2)
   }
  }else cap(ring.map(([a,b])=>[a,b,top]),roof)
  runs.push({id:String(id),from,to:kind.length,base})
 }
 if(!kind.length)return null
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Uint8BufferAttribute(rgb,3,true))
 g.setAttribute('kind',new T.Uint8BufferAttribute(kind,1))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('bakedAO',new T.Uint8BufferAttribute(ao,2,true))
 g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere()
 g.userData.houses=runs
 return g
}
// A house already reduced to rubble must not spring back to full height
// when leaving the detailed area. Copy just the affected vertices.
G.skylineState=function(geometry,resolve){
 const p=geometry.attributes.position,c=geometry.attributes.color
 let dirty=false
 for(const r of geometry.userData.houses){
  const loss=resolve(r.id)?.loss>=1
  if(loss===!!r.backup)continue
  const first=r.from*3,last=r.to*3
  if(loss){
   r.backup=[p.array.slice(first,last),c.array.slice(first,last)]
   for(let j=first;j<last;j+=3){
    p.array[j+2]=min(p.array[j+2],r.base+.75)
    c.array[j]=26;c.array[j+1]=24;c.array[j+2]=22
   }
  }else{
   p.array.set(r.backup[0],first);c.array.set(r.backup[1],first);r.backup=null
  }
  dirty=true
 }
 if(dirty)p.needsUpdate=c.needsUpdate=true
}
})(window.Nightfall ||= {})
