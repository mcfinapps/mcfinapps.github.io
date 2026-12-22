// Progressive breaks in authored building meshes. Undamaged buildings stay
// in the city's shared batches. A damaged section retains the original UVs,
// surface types and lighting on the intact roof, facade and glazing.
;(function(G){
'use strict'
const T=THREE,{smoothstep}=T.MathUtils
const {min,max,ceil,floor,abs,sin,cos,sqrt}=Math
function broad(b){
 const w=b.max.x-b.min.x,h=b.max.y-b.min.y
 return max(w,h)>=58&&min(w,h)>=16&&w*h>=1460
}
// Quantise the damage progression, not the gun. Every round applies its
// damage but a sustained burst needs only a few local topology changes.
function grade(z){
 const d=z?.[3]||0
 return d>=1?8:d>=.91?7:d>=.76?6:d>=.61?5:d>=.47?4:d>=.31?3:d>=.18?2:d>=.064?1:0
}
function envelope(z,small=false){
 const step=grade(z)
 if(!step)return null
 const r=z[2]*[0,.34,.50,.61,.72,.81,.90,.96,1][step]
 const face=z.length>=7&&z[5]*z[5]+z[6]*z[6]>.54,side=step<6&&face
 return {x:z[0],y:z[1],r:small?min(13.2,r):r,
   fall:[0,.13,.245,.37,.505,.65,.76,.86,small?.92:1][step],step,
   side,face,fx:z[5],fy:z[6],h:z[4],nx:side?z[5]:0,ny:side?z[6]:0}
}
function advance(previous,mark,index){
 const z=(mark.zones||mark.faults)[index]
 const prev=(previous?.zones||previous?.faults)?.[index]
 const changed=grade(z)>0&&(!previous?.revision||grade(z)!==grade(prev)||!prev||z[2]!==prev[2])
 mark.revision=(previous?.revision||0)+(changed?1:0)
 mark.last=changed?index:previous?.last??index
 mark.was=changed?prev?.slice():previous?.was
 return changed
}
function touches(state,box){
 return state.revision&&(state.zones||state.faults).some(z=>grade(z)>0&&
  z[0]+z[2]>=box.min.x&&z[0]-z[2]<=box.max.x&&z[1]+z[2]>=box.min.y&&z[1]-z[2]<=box.max.y)
}
// A mark stores a location, damage radius, cumulative loss and optional
// contact plane. Keep the centre through repeat fire into a recessed face.
function weaken(zones,p,normal,r,amount,limit,large=false){
 const [x,y,h]=p
 let index=-1,best=Infinity,weak=-1,lowest=Infinity
 for(let j=0;j<zones.length;j++){
  const z=zones[j],d=(x-z[0])**2+(y-z[1])**2
  if(d<best&&d<((large?.53:.47)*max(z[2],r))**2){index=j;best=d}
  if(z[3]<lowest){weak=j;lowest=z[3]}
 }
 if(index<0){
  if(zones.length>=limit){
   // A bounded journal must never erase a visible break to record a chip.
   if(grade(zones[weak]))return -1
   index=weak
  }else index=zones.length
  zones[index]=[x,y,r,0,h,normal?.[0]||0,normal?.[1]||0]
 }
 const z=zones[index],old=z[3]
 if(old===1&&r<=z[2])return -1
 if(r>z[2])z[2]=r
 z[3]=min(1,old+amount)
 return index
}
function hit(previous,mark,weapon,amount){
 const zones=previous?.zones?previous.zones.map(row=>row.slice()):
  (previous?.faults||[]).map(([x,y,r,d])=>[x,y,r>12?18:10,min(.95,d)])
 const index=weaken(zones,mark.p,mark.n,[5.8,10,18][weapon],amount,96,true)
 if(index<0)return null
 const z=zones[index]
 mark.zones=zones
 mark.localLoss=z[3]
 mark.loss=min(.99,max(previous?.loss||0,z[3]*.28))
 advance(previous,mark,index)
 mark.contact=index
 return mark
}
function inside(zones,x,y,f=1){
 return zones?.some(z=>z[3]>=1&&(x-z[0])**2+(y-z[1])**2<(z[2]*f)**2)
}
function interpolate(a,b,t){
 const v=new Array(a.length)
 for(let j=0;j<a.length;j++)v[j]=a[j]+(b[j]-a[j])*t
 return v
}
function split(poly,d,b){
 const left=[],right=[]
 let prev=poly[poly.length-1],s=prev[d]-b
 for(const cur of poly){
  const u=cur[d]-b
  if(s*u<0){
   const v=interpolate(prev,cur,s/(s-u))
   v[d]=b;left.push(v);right.push(v)
  }
  if(u<=0)left.push(cur)
  if(u>=0)right.push(cur)
  prev=cur;s=u
 }
 return [left,right]
}
function build(part,state,rubble){
 const small=!state.zones,F=G.fracture,glass=part.chunk.mesh.userData.openings
 const fields=(state.zones||state.faults).map(z=>envelope(z,small))
 const latest=fields[state.last],priorZone=envelope(state.was,small)
 const near=zone=>zone&&zone.x+zone.r>=part.box.min.x&&zone.x-zone.r<=part.box.max.x
                    &&zone.y+zone.r>=part.box.min.y&&zone.y-zone.r<=part.box.max.y
 const active=fields.filter(near),previous=fields.map(z=>z===latest?priorZone:z).filter(near)
 const base=state.base,attrs=part.attrs
 const channels=[],data={},offset={}
 let size=0
 for(const name of ['position',...Object.keys(attrs).filter(k=>k!=='position')]){
  const attr=attrs[name],src=part.original[name]
  data[name]=[]
  channels.push({name,n:attr.itemSize,attr,values:src||attr.array,start:src?part.first:0})
  offset[name]=size;size+=attr.itemSize
 }
 const index=[],from=[],to=[],flights=[],roof=[]
 const cell=small?1.36:1.84,material=state.fabric||F.material(part.id,part.box)
 const wood=material==='wood',sheet=material==='sheet'
 const colorScale=attrs.color?.normalized?255:1
 function read(j){
  const k=part.indices?part.indices[j]:j,v=[]
  for(const a of channels){
   const i=(k-a.start)*a.n
   for(let h=0;h<a.n;h++)v.push(a.values[i+h])
  }
  return v
 }
 // The front edge of the break stays at roof level. Its inner edge drops
 // to an exposed floor. Cut on a shared grid so window and shell batches
 // agree at the edges regardless of the authored triangle size.
 function field(v,group){
  const x=v[0],y=v[1],z=v[2]
  let best=-1,target=null
  for(let i=0;i<group.length;i++){
   const q=group[i],dx=x-q.x,dy=y-q.y,dz=q.side?(z-q.h)*1.1:0
   const d=(dx*dx+dy*dy+dz*dz)/(q.r*q.r)
   if(d>1.3)continue
   const rough=.102*sin(x*.93+y*.7)+.09*cos(y*1.39-x*.37)+.067*sin(y*.83+x*.11+dz)
   const f=.448+rough-d
   if(f>best){best=f;target=q}
  }
  return {f:best,q:target}
 }
 const at=(v)=>v.now||(v.now=field(v,active))
 function position(v,s,inside){
  const x=v[0],y=v[1],z=v[2],q=s.q
  if(!q||s.f<-.53)return [x,y,z]
  const f=smoothstep(s.f,-.48,.01)
  if(!inside)return [x,y,z-min(.39,max(0,z-base)*.12)*q.fall*f]
  const floorZ=base+.23+.096*sin(1.63*x-.91*y)
  const h=max(0,z-floorZ)
  if(q.side){
   const back=min(2.36,.72+q.r*.247)
   return [x-back*q.nx,y-back*q.ny,z-min(h,.24+q.r*.067)]
  }
  const drop=h*q.fall*(.962+.038*cos(y*.68+x*.81))
  return [x,y,z-drop]
 }
 function before(v){
  if(!previous.length)return v
  const p=v.prev||(v.prev=field(v,previous))
  return position(v,p,p.f>=0)
 }
 function push(p,a){
  const j=data.position.length
  for(let i=0;i<3;i++)if(abs(a[i]-p[i])>.001){
   index.push(j+i);from.push(a[i]);to.push(p[i])
  }
  data.position.push(p[0],p[1],p[2])
 }
 // Original attribute layouts vary by building type. Concrete, broken
 // glazing and wood use the same unlit-by-windows material tag (92).
 function skin(v,inside,exposed){
  const a=at(v),s=inside?.045:1-.71*smoothstep(a.f,-.5,.04)
  push(position(v,a,inside),before(v))
  for(let j=1;j<channels.length;j++){
   const c=channels[j],k=offset[c.name],out=data[c.name]
   if(c.name==='color'){
    for(let i=0;i<3;i++)out.push(inside?min(.039*colorScale,v[k+i]*s+.008*colorScale):v[k+i]*s)
   }else if(c.name==='kind'&&exposed)out.push(92)
   else for(let h=0;h<c.n;h++)out.push(v[k+h])
  }
 }
 function chip(p,start,color,tint){
  push(p,start)
  for(let j=1;j<channels.length;j++){
   const c=channels[j],out=data[c.name]
   if(c.name==='color')out.push(color[0]*tint*colorScale,color[1]*tint*colorScale,color[2]*tint*colorScale)
   else if(c.name==='kind')out.push(92)
   else if(c.name==='bakedAO'){
    out.push(c.attr.normalized?206:.81)
    for(let h=1;h<c.n;h++)out.push(0)
   }else for(let h=0;h<c.n;h++)out.push(0)
  }
 }
 const fresh=wood?[.18,.096,.042]:sheet?[.17,.179,.172]:[.275,.237,.19]
 const burnt=wood?[.029,.017,.011]:[.048,.042,.034]
 function bridge(a,b){
  if(glass)return
  const A=position(a,at(a),false),B=position(b,at(b),false)
  const C=position(a,at(a),true),D=position(b,at(b),true)
  const pa=before(a),pb=before(b)
  const h=max(abs(A[2]-C[2]),abs(B[2]-D[2])),n=min(5,max(1,Math.round(h/3.15)))
  const col=.55+.35*abs(sin(A[0]*3+B[1]*7))
  const line=(u,v,t)=>[u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t,u[2]+(v[2]-u[2])*t]
  function strip(t,u,shade,color){
   const l=line(A,C,t),r=line(B,D,t),s=line(A,C,u),w=line(B,D,u)
   chip(l,pa,color,shade);chip(s,pa,color,shade*.75);chip(r,pb,color,shade)
   chip(r,pb,color,shade);chip(s,pa,color,shade*.75);chip(w,pb,color,shade*.75)
  }
  for(let i=0;i<n;i++){
   const a=i/n,b=min((i+1)/n,a+min(.25/n,(sheet?.15:.34)/max(.4,h)))
   strip(a,b,col*(i?.69:1),fresh);strip(b,(i+1)/n,col,burnt)
  }
 }
 function fan(poly,inside,exposed){
  if(inside&&glass)return
  for(let j=1;j<poly.length-1;j++){
   skin(poly[0],inside,exposed);skin(poly[j],inside,exposed);skin(poly[j+1],inside,exposed)
  }
 }
 function cut(poly){
  let lo=2,hi=-1
  for(const v of poly){const s=at(v);lo=min(lo,s.f);hi=max(hi,s.f)}
  if(hi<0||lo>=0){fan(poly,lo>=0,hi>-.31);return}
  const out=[],inner=[],lip=[]
  let v=poly[poly.length-1],p=at(v)
  for(const b of poly){
   const q=at(b)
   if((p.f>=0)!==(q.f>=0)){
    const c=interpolate(v,b,p.f/(p.f-q.f))
    c.now={f:0,q:p.f>=0?p.q:q.q}
    out.push(c);inner.push(c);lip.push(c)
   }
   if(q.f>=0)inner.push(b);else out.push(b)
   v=b;p=q
  }
  fan(out,false,true);fan(inner,true,true)
  for(let j=1;j<lip.length;j+=2)bridge(lip[j-1],lip[j])
 }
 function divide(poly){
  if(poly.length<3)return
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity,h=Infinity,k=-Infinity
  for(const v of poly){l=min(l,v[0]);r=max(r,v[0]);b=min(b,v[1]);t=max(t,v[1]);h=min(h,v[2]);k=max(k,v[2])}
  let local=false,vertical=false,fine=false,coarse=true
  for(const q of active){
   const dz=q.side?max(0,h-q.h,q.h-k):0
   if(max(0,l-q.x,q.x-r)**2+max(0,b-q.y,q.y-t)**2+dz*dz<=q.r*q.r){
    local=true
    if(q.side)vertical=true
    if(q.r<3.8)fine=true
    if(q.r<13)coarse=false
   }
  }
  if(local){
   const scale=fine?cell*.5:coarse?cell*1.5:cell
   const ax=floor(l/scale+.0001)+1,bx=ceil(r/scale-.0001)-1
   const ay=floor(b/scale+.0001)+1,by=ceil(t/scale-.0001)-1
   const az=floor(h/scale+.0001)+1,bz=vertical?ceil(k/scale-.0001)-1:az-1
   if(ax<=bx||ay<=by||az<=bz){
    const d=bz-az>max(bx-ax,by-ay)?2:bx-ax>=by-ay?0:1
    const cutAt=scale*floor((d===0?ax+bx:d===1?ay+by:az+bz)*.5)
    const [u,v]=split(poly,d,cutAt)
    divide(u);divide(v);return
   }
  }
  // Untouched faces keep their original material and attributes.
  if(!local&&poly.length===3){copyFace(poly);return}
  cut(poly)
 }
 function copyFace(poly){
  // Avoid allocating field and pose data for the rest of a large hall.
  for(const v of poly){
   for(let j=0;j<channels.length;j++){
    const c=channels[j],k=offset[c.name],a=data[c.name]
    for(let i=0;i<c.n;i++)a.push(v[k+i])
   }
  }
 }
 for(let j=part.from;j<part.end;j+=3){
  const a=read(j),b=read(j+1),c=read(j+2)
  if(!glass){
   const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],area=dx*ey-dy*ex
   if(abs(area)>.064&&max(a[2],b[2],c[2])>base+1.6)roof.push({a,dx,dy,ex,ey,area,dz:b[2]-a[2],ez:c[2]-a[2]})
  }
  divide([a,b,c])
 }
 function ceiling(x,y){
  let z=-Infinity
  for(const a of roof){
   const dx=x-a.a[0],dy=y-a.a[1],u=(dx*a.ey-dy*a.ex)/a.area,v=(dy*a.dx-dx*a.dy)/a.area
   if(u>=-.001&&v>=-.001&&u+v<=1.001)z=max(z,a.a[2]+a.dz*u+a.ez*v)
  }
  return z
 }
 // Irregular panels rotate away from one another during the break.
 // Sample each section against real roof faces. Adjacent spans, narrow
 // wings and open courtyards must never inherit a floating slab.
 if(!glass&&roof.length){
  let count=0
  for(const q of active){
   if(q.side||count>=80)continue
   const seed=F.seed(part.id+':'+q.x+':'+q.y),rand=F.random(seed)
   const theta=rand()*6.28,ca=cos(theta),sa=sin(theta)
   const scale=q.r*.82
   for(const tile of F.cells(seed)){
    const dx=tile.x*ca-tile.y*sa,dy=tile.x*sa+tile.y*ca
    const x=q.x+dx*scale,y=q.y+dy*scale,z=ceiling(x,y)
    if(z<base+1.6||abs(dx)+abs(dy)<.21)continue
    const a=field([x,y,z],active)
    if(a.q!==q||a.f<-.19||q.step===8&&a.f>.23)continue
    const deep=a.f>0,pt=[x,y,z],bottom=position(pt,a,deep)
    if(!deep&&rand()<.38)continue
    const t=.43+rand()*.45,size=min(6,scale)*t
    const tilt=(.32+rand()*.83)*(rand()<.5?1:-1),pitch=(rand()-.5)*.8
    const depth=sheet?.12:wood?.22:.18+rand()*.17
    const angle=rand()*.68+theta,cs=cos(angle),sn=sin(angle)
    const h=bottom[2]-.019
    const tone=deep?.48+rand()*.58:.29+rand()*.48
    const col=wood?[.073,.043,.027]:sheet?[.182,.202,.193]:[.32,.293,.255]
    const start=data.position.length
    const project=(u,v,k)=>{
     const l=u*size,w=v*size*(wood?.34:1)
     return [x+l*cs-w*sn,y+l*sn+w*cs,h+depth*(k-.42)+l*tilt+w*pitch]
    }
    const add=(a,b,c,shade)=>{
     chip(a,a,col,tone*shade);chip(b,b,col,tone*shade);chip(c,c,col,tone*shade)
    }
    F.plate(tile.outline,project,add,true)
    if(q===latest){
     const old=before(pt),bounce=min(3.35,.17+q.r*(.1+.3*rand()))
     if(old[2]>h+.02||!deep)flights.push({start,end:data.position.length,x,y,h,dz:old[2]-h,dx,dy,
      turn:(rand()-.5)*6.8,bounce,axis:rand()<.5?0:1})
    }
    count++
   }
  }
 }
 // Expose torn floor edges behind facade breaches. The failed panel is
 // projected out of the opening, rotating down to the foot of the wall.
 // Stable seeds preserve fragments from previous hits in the same column.
 if(!glass){
  let pieces=0
  for(const q of active){
   if(!q.face||pieces>=40)continue
   const nx=q.fx,ny=q.fy,tx=-ny,ty=nx,depth=min(2.36,.72+q.r*.247)
   const key=F.seed(part.id+':face:'+q.x+':'+q.y),rand=F.random(key)
   const tile=F.cells(key)
   if(q.side){
    const R=q.r*.589
    const a=base+2.96*max(1,Math.round((q.h-base)/2.96))
    for(const z of [a-2.96,a,a+2.96]){
     if(z<base+.9||z>part.box.max.z-.26||abs(z-q.h)>=R*.98)continue
     const w=sqrt(max(.05,R*R-(z-q.h)**2))
     const point=(u,n,h)=>[q.x+tx*u+nx*n,q.y+ty*u+ny*n,z+h]
     for(let j=0;j<4;j++){
      const lo=w*(j*.5-1),hi=lo+w*.5
      const d=-.17-rand()*.46,fall=-rand()*.23
      const A=point(lo,-depth,0),B=point(hi,-depth,0)
      const C=point(lo,d,fall),D=point(hi,d+.17,fall-.07)
      const E=point(lo,d,fall-.21),H=point(hi,d+.17,fall-.28)
      for(const v of [A,C,B,B,C,D,C,E,D,D,E,H])chip(v,v,fresh,.63)
     }
    }
   }
   for(let j=0;j<min(14,3+q.step*2);j++){
    const u=(rand()-.5)*(1.26+min(j,6)*.72),d=.39+rand()*(1.12+min(j,8)*.16)
    const x=q.x+tx*u+nx*d,y=q.y+ty*u+ny*d,z=base+.13+rand()*.17
    const angle=rand()*.62+Math.atan2(ty,tx),ca=cos(angle),sa=sin(angle)
    const tilt=(rand()-.5)*.49,len=.89+rand()*2.13,dark=.37+.6*rand()
    const start=data.position.length
    const place=(a,b,h)=>{
     const l=a*len,s=b*len*(wood?.34:.71)
     return [x+l*ca-s*sa,y+l*sa+s*ca,z+l*tilt+h*(wood?.115:.175)]
    }
    const add=(a,b,c,t)=>{chip(a,a,fresh,t*dark);chip(b,b,fresh,t*dark);chip(c,c,fresh,t*dark)}
    F.plate(tile[j].outline,place,add,true)
    if(q===latest&&(!priorZone||j>=3+priorZone.step*2))flights.push({
     start,end:data.position.length,x,y,h:z,dz:q.h-z,dx:nx,dy:ny,ox:-d*nx,oy:-d*ny,
     turn:1.55+rand()*3.24,bounce:.37+rand()*.75,axis:abs(nx)>abs(ny)?0:1})
    pieces++
   }
  }
 }
 if(rubble){
  const pos=rubble.attrs.position.array,col=rubble.attrs.color.array
  for(let i=0;i<pos.length;i+=3){
   const p=[pos[i],pos[i+1],pos[i+2]],q=field(p,active)
   const start=q.q===latest?[p[0],p[1],base-.08]:p
   chip(p,start,[col[i],col[i+1],col[i+2]],1)
  }
  rubble.mesh.geometry.dispose()
 }
 const g=new T.BufferGeometry()
 for(const a of channels){
  const array=new a.attr.array.constructor(data[a.name])
  g.setAttribute(a.name,new T.BufferAttribute(array,a.n,a.attr.normalized))
 }
 if(g.attributes.normal&&g.attributes.kind){
  const {position,normal,kind}=g.attributes,a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3()
  for(let i=0;i<position.count;i+=3)if(kind.getX(i)===92){
   a.fromBufferAttribute(position,i);b.fromBufferAttribute(position,i+1);c.fromBufferAttribute(position,i+2)
   T.Triangle.getNormal(a,b,c,n)
   if(n.dot(a.fromBufferAttribute(normal,i))<0)n.negate()
   for(let j=i;j<i+3;j++)normal.setXYZ(j,n.x,n.y,n.z)
  }
 }
 g.computeBoundingBox();g.boundingBox.union(part.box);g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
 const mesh=new T.Mesh(g,part.chunk.material)
 mesh.name='Fractured masonry';mesh.castShadow=mesh.receiveShadow=true
 let last=-1,standing
 let rest=flights.length?g.attributes.position.array.slice():null
 function crush(t){
  const p=g.attributes.position
  standing??=p.array.slice()
  F.drop(p.array,standing,state.base,part.id,t)
  p.needsUpdate=true
 }
 function pose(t){
  if(last===t||last===1)return
  const p=g.attributes.position,v=p.array
  for(let j=0;j<index.length;j++)v[index[j]]=from[j]+(to[j]-from[j])*t
  for(const f of flights){
   const a=sqrt(t),b=4*a*(1-a),u=f.axis
   const spin=f.turn*(1-a),ca=cos(spin),sa=sin(spin)
   const dx=f.dx*f.bounce*.42*b+(f.ox||0)*(1-a),dy=f.dy*f.bounce*.42*b+(f.oy||0)*(1-a)
   const z=f.h+f.dz*(1-t)+f.bounce*b
   for(let i=f.start;i<f.end;i+=3){
    const l=rest[i+u]-(u?f.y:f.x),h=rest[i+2]-f.h
    v[i]=rest[i]+dx;v[i+1]=rest[i+1]+dy
    v[i+u]+=l*(ca-1)-h*sa
    v[i+2]=z+h*ca+l*sa
   }
  }
  p.needsUpdate=true
  if(t===1){index.length=from.length=to.length=flights.length=0;rest=null}
  last=t
 }
 return {mesh,attrs:g.attributes,box:g.boundingBox,from:0,end:g.attributes.position.count,section:true,revision:state.revision,pose,crush}
}
G.sections={broad,hit,build,inside,advance,touches,grade,weaken}
})(window.Nightfall ||= {})
