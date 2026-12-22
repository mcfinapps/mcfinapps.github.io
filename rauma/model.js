// Coordinates in metres, east/north/up. Base pigments only. One geometry per OSM way.
// Frontage sections: centre, width, depth, angle, eaves, rise, wall, roof, style, bays.
const slate='41474e', tile='b65639', zinc='939ea4', ivory='efe8d5', copper='659c91'
const blocks={
128190370:['Vanha Raatihuone','2024',[-14.28,-52.27,19.3,11.55,-5.3,9,4.4,'efbe69',tile,'hall',5]],
128190373:['Öysti','2016–17',[-7.635,-20.915,7.76,8.07,-6.32,3.35,1.8,'896346','38373a','shop',3]],
128190404:['Kauppatori · Market canopy','2016–17',[8.3,7.3,32,8,-7,3.6,1.65,'554c45',slate,'open'],[19.3,-8.7,30,8,83,3.6,1.65,'554c45',slate,'open'],[10.9,-23.3,19.5,8,-7,3.6,1.65,'554c45',slate,'open']],
128190406:['Kuninkaankatu 22 · Rivéri / Café Sali','2024',[3.45,55.94,17.22,29.9,-7.6,5.05,3.68,'dfbd82',tile,'mansard',5],[17.66,45.85,15.12,13.5,-7.75,8.5,4.2,'e6bc7e',tile,'sali',5],[31.75,45.55,13.35,16.85,-4.2,4.9,3.9,'e8bc78',tile,'mansard',5]],
128190393:['Kauppakatu 15','2024',[23.47,-58.6,23.87,15.46,-2.72,4.7,4.3,'e7dccc',tile,'mansard',5]],
128395449:['Kauppakatu 11','2016–17',[-45.3,-49.95,28.3,13.25,-1.7,5.25,2.4,'b0c9cd',zinc,'wood',8],[-38.75,-64.4,16.75,10.25,79.5,4,2,'b0c9cd',zinc]],
128190398:['Isokirkkokatu 9','2016–17',[-29,-13,22,11,85,7.3,2.2,'c69369',copper,'brick',4],[-41,-16.5,13,12,-5,7.3,2.2,'c69369',copper,'brick',3]],
128292998:['Isokirkkokatu 7','2009',[-25.01,7.07,15.66,11.39,82.15,5,2,'bd9f82','544f4a','shop',4]],
128293049:['Isokirkkokatu 5','2009',[-22,25,19,10,83,5,2.5,'9d4335','545253','shop',4],[-38,32,23,10,-7,5,2.5,'9d4335','545253','shop'],[-47.54,23.48,13.2,5.4,89,3,1.5,'9d4335','545253']],
128395768:['Isokirkkokatu 3','2009',[-22.5,47.5,16.5,12,-6.8,4.6,3,'d9decb',zinc,'turret',4],[-17.15,57.5,9.85,8.1,83.65,4.6,2,'d9decb',zinc]],
128292933:['Vähäkirkkokatu · north','2024',[49.13,11.86,26.35,10.48,84.6,4.7,2.2,'e9e5db',slate,'shop',6],[60.6,18.19,14.4,11.2,-9.6,4,2,ivory,slate],[59.44,1.71,16.3,6.11,-13.6,3.8,1.75,'e9e5db',slate],[62.12,4.87,5.55,4.4,-13,3.5,1.2,ivory,slate]],
128292937:['Vähäkirkkokatu 10','2024',[47.1,-8.02,12.74,9.72,86.55,5.7,1.65,'ce924b','70655b','crest',3],[46.38,-25.5,22.58,10.27,86.55,5,2.1,'acc4d7','656567','shop',7],[70.51,-34.2,39,8.6,-3.48,4.8,2,'b5c6db',zinc,'wood'],[64.72,-28.76,27,3.6,-3.48,3.46,1.15,'b5c6db',zinc]],
326748333:['Kuninkaankatu 24','2024',[55.93,37.99,21.14,13.17,-7.85,5,3.6,'b5c7d4',tile,'gable',5],[63.42,45.66,6.86,4.33,-7.85,4.25,1.55,'b5c7d4',zinc]]
}
const T=THREE,pi=Math.PI,rad=pi/180,{sin,cos,hypot}=Math
let positions=[],colors=[],types=[],point
const pigments={}
const clockDials=[]
let snowBay=null
function face(c,a,b,d,e,k=0){
 const color=pigments[c]??=new T.Color('#'+c).toArray()
 for(let p of e?[a,b,d,a,d,e]:[a,b,d]){positions.push(...p);colors.push(...color);types.push(k)}
}
// Analytic ellipsoid normals across duplicated triangle edges.
function finishCrowns(groups){
 const geo=finish(),{position,normal}=geo.attributes
 for(const [start,end,x,y,z,aspect] of groups){
  for(let i=start;i<end;i++){
   const a=position.getX(i)-x,b=position.getY(i)-y,c=(position.getZ(i)-z)*aspect*aspect
   const r=hypot(a,b,c)||1
   normal.setXYZ(i,a/r,b/r,c/r)
  }
 }
 return geo
}
function finish(){
 const geo=new T.BufferGeometry()
 for(const [key,data,n] of [['position',positions,3],['color',colors,3],['kind',types,1]])geo.setAttribute(key,new T.Float32BufferAttribute(data,n))
 geo.computeVertexNormals();geo.computeBoundingSphere()
 positions=[];colors=[];types=[]
 return geo
}
function frame(x,y,degrees){
 const u=cos(degrees*rad),v=sin(degrees*rad)
 return (a,b,h)=>[x+a*u-b*v,y+a*v+b*u,h]
}
function ring(x,y,z,r,h,s,c,n=8,kind=0){
 const p=(j,H,R)=>point(x+R*cos(j*2*pi/n),y+R*sin(j*2*pi/n),H)
 for(let i=0;i<n;i++){
 face(c,p(i,z,r),p(i+1,z,r),p(i+1,z+h,s),p(i,z+h,s),kind)
 if(s)face(c,point(x,y,z+h),p(i,z+h,s),p(i+1,z+h,s),null,kind)
 }
}
function facade(A,B,h,c,style,bays,front=true){
 const dx=B[0]-A[0],dy=B[1]-A[1],w=hypot(dx,dy)
 if(w<.05)return
 const measured=observedBlock(A,B,h)
 if(measured)return streetWall(A,B,h,c,measured[1],measured[0],measured[2],true)
 const p=(x,z,o=0)=>[A[0]+(x*dx+o*dy)/w,A[1]+(x*dy-o*dx)/w,z]
 const panel=(x,z,width,height,col,o,k=0)=>face(col,p(x-width/2,z,o),p(x+width/2,z,o),p(x+width/2,z+height,o),p(x-width/2,z+height,o),k)
 const hall=style==='hall',brick=style==='brick',sali=style==='sali',shop=['shop','mansard','gable','turret'].includes(style)
 const trim=hall?'f5ce85':brick?'60443a':sali?'b69a7c':ivory
 panel(w/2,.47,w,h-.47,c,0,['shop','wood','gable','turret'].includes(style)?10:9)
 panel(w/2,0,w,.47,foundation(),0,11)
 panel(w/2,h-.2,w,.2,trim,.04)
 if(brick&&A[1]<B[1]&&dy>20){
  const window=(x,z,W,H)=>{
   panel(x,z-.1,W+.22,H+.2,'493834',.073)
   panel(x,z,W,H,'565c5c',.094,1)
  }
  for(const [u,W] of [[.214,3.2],[.395,2.52],[.576,3.02],[.82,3.85]])window(u*w,4.79,W,1.44)
  window(.22*w,.45,3.65,2.52)
  for(let i=0;i<5;i++)window(w*(.409+i*.116),.58,w*.113,2.32)
  panel(.641*w,2.96,.6*w,.15,'49443e',.16)
  for(let i=0;i<2;i++){
   const l=(.34+.3*i)*w,r=l+.299*w
   face('ebe5d7',p(l,3.18,.2),p(r,3.18,.2),p(r,2.69,1.53),p(l,2.69,1.53))
   panel((l+r)/2,2.55,r-l,.14,'e8e2d4',1.53)
  }
  return
 }
 if(w<2.1)return
 const rows=h>6?2:1,n=bays||Math.max(1,Math.round(w/(shop?3.9:3.25))),step=w/n
 if(!brick&&!sali&&!hall){
 panel(w/2,h-.58,w,.09,trim,.035)
 for(const x of [.12,w-.12])panel(x,.45,.22,h-.6,trim,.055)
 }
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
 const door=front&&!j&&i===(style==='crest'?0:Math.floor(n/2)),x=(i+.5)*step
 const z=door?.1:j?(sali?5.62:h*.59):shop?.68:1.04
 const top=j?h-.96:rows===2?3.45:h-1.08
 const width=Math.min(step*.76,door?1.52:shop?3.1:brick?2.45:1.55)
 snowBay?.(p,x,z,width,door)
 const frameColor=hall?'903f32':sali?'49352c':trim
 panel(x,z-.08,width+.24,top-z+.2,trim,.06)
 if(sali&&!j&&!door)for(let l=0;l<12;l++){
 const arc=(a,r)=>p(x+r*cos(a*pi/12),top+r*sin(a*pi/12),r<width/2?.107:.08)
 face(trim,arc(l,width/2+.1),arc(l+1,width/2+.1),p(x,top,.08))
 face('35434b',arc(l,width/2-.05),arc(l+1,width/2-.05),p(x,top,.08+.015))
 }
 // Model the depth of the joinery on surveyed frontages. The pane grid
 // concentrates bake vertices next to the reveals, away from the flat centre.
 if(style!=='plain'){
  const left=x-width/2,right=x+width/2
  const raised=(a,b,l,u,o,col)=>{
   const corners=[[a,l],[b,l],[b,u],[a,u]]
   const edge=(i,d)=>p(...corners[i%4],d)
   face(col,edge(0,o),edge(1,o),edge(2,o),edge(3,o))
   for(let i=0;i<4;i++)face(col,edge(i,.066),edge(i+1,.066),edge(i+1,o),edge(i,o))
  }
  raised(left-.11,left,z-.075,top+.085,.205,trim)
  raised(right,right+.11,z-.075,top+.085,.205,trim)
  raised(left,right,top,top+.085,.205,trim)
  raised(left,right,z-.075,z,.24,trim)
  const grid=(a,b)=>[a,a+.09,(a+b)*.5,b-.09,b]
  const xs=grid(left,right),zs=grid(z,top)
  for(let m=1;m<xs.length;m++)for(let l=1;l<zs.length;l++)
   panel((xs[m]+xs[m-1])/2,zs[l-1],xs[m]-xs[m-1],zs[l]-zs[l-1],door?'793e31':'344755',.099,door?0:1)
 }else panel(x,z,width,top-z,door?'793e31':'344755',.099,door?0:1)
 if(sali&&!j&&!door){
 for(let f of [-1,1])face(ivory,p(x,top,.14),p(x+f*.52,top+.51,.14),p(x+f*.49,top+.54,.14),p(x,top+.06,.14))
 panel(x,top,width,.07,ivory,.144)
 }
 if(door&&((sali&&A[0]<B[0])||(hall&&A[0]>B[0])))continue
 if(door){
 panel(x,z+.94,width*.74,top-z-1.14,'3a4953',.115,1)
 panel(x,z+.12,width*.75,.65,'57332b',.12)
 panel(x+width*.38,z+.85,.08,.23,'d3ac69',.14)
 face('928779',p(x-width*.65,.12,.08),p(x-width*.65,.12,.55),p(x+width*.65,.12,.55),p(x+width*.65,.12,.08))
 }else{
 panel(x,z,width*.043,top-z,frameColor,.118)
 panel(x,z+(top-z)*.69,width,.073,frameColor,.12)
 if(hall||sali)for(let f of [.25,.75])panel(x+width*(f-.5),z,.024,top-z,frameColor,.13)
 if(hall||sali)panel(x,z+(top-z)*.34,width,.06,frameColor,.12)
 panel(x,z-.12,width+.36,.1,trim,.13)
 }
 if(!sali&&!brick&&!hall){
 panel(x,top+.1,width+.42,.12,trim,.12)
 if(step>2.3)panel(x,h-.49,.44,.22,'675d50',.06)
 if(i&&style!=='plain')panel(i*step,.45,.16,h-.65,trim,.06)
 }
 }
}
// Single continuous U roof. Each inside corner shares its valley edge
// with the adjacent slope instead of passing through a second roof.
function copperCorner(poly){
 // Shrink the whole L footprint together. The inside corner gets a
 // single valley, without a roof continuing through the adjoining wing.
 const outline=(offset,z)=>poly.map(([x,y],i)=>{
  const left=j=>{
   const a=poly[(j+6)%6],b=poly[(j+7)%6]
   return new T.Vector2(a[1]-b[1],b[0]-a[0]).normalize()
  }
  const u=left(i-1),v=left(i),m=u.clone().add(v).multiplyScalar(offset/(1+u.dot(v)))
  return [x+m.x,y+m.y,z]
 })
 const base=outline(-.5,7.36),top=outline(1.62,9.5)
 for(let i=0;i<6;i++){
  const j=(i+1)%6
  facade(poly[i],poly[j],7.3,'be8964','brick',i<2?4:undefined,i<2)
  if(i===1){
   const q=(u,t)=>base[i].map((v,k)=>(1-u)*(v*(1-t)+top[i][k]*t)+u*(base[j][k]*(1-t)+top[j][k]*t)+(k===0?.04:0))
   face('424c49',q(.24,.18),q(.30,.18),q(.30,.69),q(.24,.69))
  }
  face(copper,base[i],base[j],top[j],top[i],2)
  face(copper,base[j],base[i],[...poly[i],7.2],[...poly[j],7.2])
 }
 for(let [a,b,c] of T.ShapeUtils.triangulateShape(top.map(v=>new T.Vector2(...v)),[]))
  face(copper,top[a],top[b],top[c],null,2)
}
function canopy(poly){
 const p=poly.map(([x,y])=>[x,y,3.69])
 const ridge=(i,j)=>[(p[i][0]+p[j][0])/2,(p[i][1]+p[j][1])/2,5.25]
 const a=ridge(2,7),b=ridge(3,6)
 const end=(i,j,v)=>{
  const t=ridge(i,j),f=3.1/hypot(v[0]-t[0],v[1]-t[1])
  return [t[0]+(v[0]-t[0])*f,t[1]+(v[1]-t[1])*f,5.25]
 }
 const c=end(0,1,a),d=end(4,5,b)
 const top=[c,c,a,b,d,d,b,a]
 point=frame(0,0,0)
 for(let i=0;i<8;i++){
  const j=(i+1)%8,A=p[i],B=p[j]
  face(slate,A,B,top[j],top[i]===top[j]?null:top[i],2)
  face(slate,A,B,[B[0],B[1],3.53],[A[0],A[1],3.53])
  const len=hypot(B[0]-A[0],B[1]-A[1]),count=Math.ceil(len/4)
  for(let k=0;k<count;k++){
   let f=k/count
   ring(A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f,-.5,.135,4.14,.135,'554c45')
  }
 }
}
function block(x,y,w,d,a,h,r,c,roof,style='plain',n){
 point=frame(x,y,a);r=+r
 const W=w/2,D=d/2,P=point
 if(style==='open'){
 for(let j of [-1,1])for(let i=0;i<=Math.ceil(w/4);i++)ring((W-.7)*(2*i/Math.ceil(w/4)-1),j*(D-.7),0,.14,h,.14,c)
 }else{
 for(let i=0;i<4;i++){
 let corners=[P(-W,-D),P(W,-D),P(W,D),P(-W,D)]
 if(wayID===128190406&&style==='mansard'&&x<10&&(i===2||i===3)){
  const north=i===2,L=north?w:d,N=north?5:9
  const Q=(u,z,o=0)=>north?P(W-u,D+o,z):P(-W-o,D-u,z)
  const rect=(u,b,r,t,col,o,k=0)=>face(col,Q(u,b,o),Q(r,b,o),Q(r,t,o),Q(u,t,o),k)
  rect(0,-.3,L,.78,'958578',0,11)
  rect(0,.78,L,h,c,0,9)
  for(const z of [4.39,4.89])rect(0,z,L,z+.095,'754939',.06)
  for(let n=0;n<N;n++){
   const u=L*(n+.5)/N,v=L/N*.408
   rect(u-v,.79,u+v,3.39,north?'907d6d':'684538',.028)
   if(!north){
    rect(u-v+.08,.88,u+v-.08,3.28,'506072',.046,1)
    rect(u-.04,.82,u+.04,3.32,'674138',.062)
   }
   for(let j=0;j<10;j++){
    const dot=k=>Q(u+.235*cos(k*pi/5),3.93+.26*sin(k*pi/5),.041)
    face('85674f',Q(u,3.93,.041),dot(j),dot(j+1))
   }
  }
  for(const u of (north?[L/2-3,L/2,L/2+3]:[5,10,15,20,25])){
   const q=(v,z,b)=>Q(u+v,h+z,-b)
   face('61483d',q(-.65,.42,.04),q(.65,.42,.04),q(.65,1.96,.04),q(-.65,1.96,.04))
   face('45515a',q(-.49,.47,.02),q(.49,.47,.02),q(.49,1.85,.02),q(-.49,1.85,.02),1)
   for(const sign of [-1,1]){
    face(c,q(sign*.65,.42,.04),q(sign*.65,1.96,.04),q(sign*.65,1.96,1.1))
    face('794f41',q(sign*.78,1.91,-.08),q(0,2.24,-.08),q(0,2.24,1.24),q(sign*.78,1.91,1.24),2)
   }
  }
  continue
 }
 facade(corners[i],corners[(i+1)%4],h,c,style,i%2?undefined:n,i%2===0)
 }
 }
 const gabled=style==='gable'||(wayID===128292933&&w>24)||(wayID===128292937&&a>80)||wayID===128292998||(wayID===128293049&&a===83)
 const tier=(u,v,z,U,V,Z,col)=>{
 let rect=(b,f,t)=>[P(-b,-f,t),P(b,-f,t),P(b,f,t),P(-b,f,t)]
 let low=rect(u,v,z),high=rect(U,V,Z)
 for(let i=0;i<4;i++)if(!(gabled&&V===0&&i%2))face(col,low[i],low[(i+1)%4],high[(i+1)%4],high[i],col===roof?2:0)
 if(V)face(col,...high,2)
 }
 const eave=(u,v)=>P(u*(W+.5),v*(D+.5),h-.045)
 face(ivory,eave(-1,-1),eave(-1,1),eave(1,1),eave(1,-1))
 tier(W+.5,D+.5,h-.045,W+.5,D+.5,h+.09,roof)
 const inset=gabled?-.5:Math.min(W*.68,D*.84)
 if(style==='brick'||style==='mansard')tier(W+.5,D+.5,h+.09,W-1.65,D-1.65,h+r,roof)
 else tier(W+.5,D+.5,h+.09,W-inset,0,h+r,roof)
 if(gabled){
  for(const s of [-1,1]){
   face(c,P(s*W,-D,h),P(s*W,D,h),P(s*W,0,h+r))
   // Partition the gable face. The dark triangle and both rake boards
   // share their edges, so no surface is drawn underneath the trim.
   const end=(v,z)=>P(s*(W+.5),v,z)
   const inner=(D+.5)*(1-.16/(r-.09))
   const apex=end(0,h+r-.16)
   face(roof,end(-inner,h+.09),end(inner,h+.09),apex,null,2)
   for(const j of [-1,1])
    face(ivory,end(j*(D+.5),h+.09),end(0,h+r),apex,end(j*inner,h+.09))
  }
 }
 if(wayID===326748333&&style==='gable'){
  for(let x of [-6.4,-2.14,2.14,6.4]){
   const q=(a,z,o=0)=>P(x+a,-D+o,h+z)
   face('dddcd5',q(-.97,.1),q(.97,.1),q(.97,1.74),q(-.97,1.74))
   face('51616b',q(-.55,.31,-.02),q(.55,.31,-.02),q(.55,1.43,-.02),q(-.55,1.43,-.02),1)
   face(ivory,q(-.04,.31,-.03),q(.04,.31,-.03),q(.04,1.43,-.03),q(-.04,1.43,-.03))
   for(let j of [-1,1])face('b5c7d4',q(j*.97,.1),q(j*.97,1.74),q(j*.97,1.74,3.2))
   face(zinc,q(-1.1,1.76,-.22),q(1.1,1.76,-.22),q(1.1,1.76,3.25),q(-1.1,1.76,3.25))
  }
 }
 if(style==='hall'||style==='mansard'){
 for(let s of (wayID===128190406?[-1]:[-1,1]))for(let i of (style==='hall'?[-1.16,1.16]:[-1.5,-.5,.5,1.5])){
 const X=i*w*.22,Y=s*(D+(style==='hall'?.08:.36)),Z=h+.12
 let q=(l,t,b=0)=>P(X+l,Y-s*b,Z+t)
 face(ivory,q(-.85,0),q(.85,0),q(.85,1.68),q(-.85,1.68))
 face(ivory,q(-.85,1.68),q(.85,1.68),q(0,2.33))
 for(let l of [-1,1]){
 face(c,q(l*.85,0),q(l*.85,1.68),q(l*.85,1.68,2.6),q(l*.85,0,2.6))
 face(roof,q(l,1.68,-.14),q(0,2.39,-.14),q(0,2.39,3),q(l,1.68,3))
 }
 face('394651',q(-.52,.1,-.04),q(.52,.1,-.04),q(.52,1.53,-.04),q(-.52,1.53,-.04),1)
 }
 }
 if(style==='sali'){
  saliDetails(P,D)
  for(const u of [-2.4,2.4])stack(u,.3,h+r-.94,1.96,'ab6449')
 }
 if(wayID===128190406&&style==='mansard'&&x>10){
  for(let i of [-1,0,1]){
   const light=(u,v,o)=>P(i*3+u,D+.5-v,h+.09+v*(r-.09)/2.15+o)
   for(let [b,l,t,o,col] of [[.62,.45,1.4,.04,zinc],[.51,.52,1.33,.06,'65777f']])
    face(col,light(-b,l,o),light(b,l,o),light(b,t,o),light(-b,t,o))
  }
 }
 if(wayID===128292933&&w>24){
  const q=(u,v,b=0)=>P(1.45+u,D+.54-b,h+v)
  const arch=(j,R,b)=>q(R*cos(j*pi/20),R*sin(j*pi/20),b)
  for(let j=0;j<20;j++){
   face(c,q(0,0),arch(j,2.26,0),arch(j+1,2.26,0))
   face(slate,arch(j,2.32,-.12),arch(j+1,2.32,-.12),arch(j+1,2.32,5.72),arch(j,2.32,5.72),2)
   face(ivory,arch(j,2.32,-.12),arch(j+1,2.32,-.12),arch(j+1,2.15,-.12),arch(j,2.15,-.12))
  }
  for(let k=-1;k<=1;k++)face('627582',q(k*.44-.19,.06,-.04),q(k*.44+.19,.06,-.04),q(k*.44+.19,1.15,-.04),q(k*.44-.19,1.15,-.04))
 }
 if(wayID===128190406&&style==='mansard'&&x>25){
  const q=(u,z,o)=>P(u,-D-o,z)
  face('252526',q(-5,3.51,.2),q(-.38,3.51,.2),q(-.38,3.31,.84),q(-5,3.31,.84))
  for(let j=0;j<32;j++){
   let l=.3+j*.17
   face(j%2?'f5ebc7':'355580',q(l,3.46,.21),q(l+.17,3.46,.21),q(l+.17,3.13,.91),q(l,3.13,.91))
  }
  face('e7bf36',q(.49,3.63,.24),q(5.52,3.63,.24),q(5.52,4.04,.24),q(.49,4.04,.24))
 }
 if(style==='turret'){ring(6,-5,4,1.6,3,1.6,'acbea7');ring(6,-5,7,1.9,2.9,.25,slate);ring(6,-5,9.9,.08,1.4,0,slate)}
 if(style==='crest'){
 let q=(X,Z)=>P(X,D+.34,Z)
 face(ivory,q(-2,h),q(2,h),q(0,h+1.4))
 }
 if(style==='hall'){
 hallDetails(P,D,h)
 for(let X of [-6.4,6.4]){ring(X,0,11,.58,3.2,.58,'a7553c',4);ring(X,0,14.2,.77,.32,.77,ivory,4)}
 tier(2,2,12,2,2,17.4,'f7dcaa')
 tier(2.12,2.12,13.3,2.12,2.12,13.51,ivory)
 tier(2.18,2.18,17.25,2.25,2.25,17.46,ivory)
 for(let j=0;j<4;j++){
 const Q=(u,z,o=2.03)=>P(u*cos(j*pi/2)+o*sin(j*pi/2),u*sin(j*pi/2)-o*cos(j*pi/2),z+15.35)
 face('6c453c',Q(-.46,-1.99),Q(.46,-1.99),Q(.46,-1.47),Q(-.46,-1.47))
 for(let a of [-.23,0,.23])face(ivory,Q(a,-1.99,2.05),Q(a+.034,-1.99,2.05),Q(a+.034,-1.47,2.05),Q(a,-1.47,2.05))
 for(let k=0;k<48;k++){
 const R=(l,r,b)=>Q(r*sin(l*pi/24),r*cos(l*pi/24),b)
 face('383639',Q(0,0),R(k,1.45),R(k+1,1.45))
 if(k%4===0)face('ffe3a2',R(k-.3,1,2.06),R(k+.3,1,2.06),R(k+.3,1.34,2.06),R(k-.3,1.34,2.06))
 }
 clockDials.push((u,v,d)=>Q(u,v,2.095+d))
 }
 tier(2.42,2.42,17.4,1.28,1.28,19,copper)
 ring(0,0,19,1.52,.23,1.52,ivory);ring(0,0,20.84,1.54,.18,1.54,ivory)
 for(let j=0;j<8;j++)ring(1.3*cos(j*pi/4),1.3*sin(j*pi/4),19,.13,2,.13,ivory)
 for(let args of [[21,1.8,1,.6],[22,.6,.85,1.12],[22.85,1.12,.54,.88],[23.39,.88,.84,.14],[24.23,.14,1.9,0]])ring(0,0,...args,copper)
 }
}
function hallDetails(P,D,h){
 for(let side of [-1,1]){
 const q=(x,z,o=.31)=>P(x,side*(D+o),z)
 face('ebbd70',q(-3,h),q(3,h),q(0,h+2.35))
 for(let i of [-1,1]){
 face(ivory,q(i*3.35,h),q(0,h+2.6),q(0,h+2.26),q(i*2.94,h))
 face(tile,q(i*3.35,h),q(0,h+2.6),q(0,h+2.6,-3.6),q(i*3.35,h,-3.6))
 }
 if(side===1){
  const rect=(x,z,w,H,c,o)=>face(c,q(x-w/2,z,o),q(x+w/2,z,o),q(x+w/2,z+H,o),q(x-w/2,z+H,o))
  rect(0,.27,1.79,3.02,'f1dfbf',.25)
  for(let x of [-.39,.39]){
   rect(x,.3,.76,2.88,'78342b',.28)
   for(let z of [.45,1.16,1.86,2.56])rect(x,z,.54,.47,'8d3f32',.32)
  }
  rect(0,3.37,.38,.55,'3f3933',.49);rect(0,3.45,.29,.4,'e0c895',.52)
  for(let i=-3;i<=3;i++)face('764d33',q(i*.26,3.3),q(i*.26+.028,3.3),q(i*.45+.028,4.4),q(i*.45,4.4))
 }
 for(let i=0;i<20;i++){
 let rim=j=>q(.43*cos(j*pi/10),h+.88+.43*sin(j*pi/10),.35)
 face('33343a',q(0,h+.88,.35),rim(i),rim(i+1))
 }
 for(let i=0;i<3;i++){
 let z=.12+i*.11,o=1.3-i*.36
 face('98938e',q(-1.3,z,o),q(1.3,z,o),q(1.3,z,o-.36),q(-1.3,z,o-.36))
 face('98938e',q(-1.3,z,o),q(1.3,z,o),q(1.3,z-.12,o),q(-1.3,z-.12,o))
 }
 for(let i of [-1,1])for(let z=.55;z<4.4;z+=.36)face('a57548',q(i*1.1,z,.02),q(i*2.34,z,.02),q(i*2.34,z+.028,.02),q(i*1.1,z+.028,.02))
 }
}
function saliDetails(P,D){
 const q=(x,z,o=.16)=>P(x,-D-o,z)
 face('d1b798',q(-.79,.15),q(.79,.15),q(.79,3.32),q(-.79,3.32))
 for(let z of [.94,1.6,2.26])face('302e31',q(0,z-.28,.18),q(.19,z,.18),q(0,z+.28,.18),q(-.19,z,.18))
 for(let i=0;i<16;i++){
 const a=(j,o)=>q(1.27*cos(j*pi/16),2.72+1.23*sin(j*pi/16),o)
 face('aba9a4',a(i,0),a(i+1,0),a(i+1,1.23),a(i,1.23))
 face('bcbab5',a(i,1.23),a(i+1,1.23),q(0,2.72,1.23))
 }
 // Raised lettering
 const letters=['111100111001111','010101111101101','100100100100111','111010010010111']
 letters.forEach((s,j)=>[...s].forEach((v,i)=>{
 if(v==='0')return
 let x=(j-2)*.69+(i%3)*.16,z=4.92-Math.floor(i/3)*.125
 face('23242a',q(x,z),q(x+.16,z),q(x+.16,z+.125),q(x,z+.125))
 }))
 for(let side of [-1,1]){
  const X=side*3.93
  for(let z of [.47,.63,.74,.85,.96])face('333435',q(X-1.42,z,.51),q(X+1.42,z,.51),q(X+1.42,z+.075,.51),q(X-1.42,z+.075,.51))
  for(let j of [-1,1])ring(X+j*1.14,-D-.6,0,.048,.64,.048,'292e30')
  face('353332',q(X-1.42,.49,.5),q(X+1.42,.49,.5),q(X+1.42,.49,.99),q(X-1.42,.49,.99))
 }
 for(let side of [-1,1])for(let i=0;i<3;i++){
 let x=side*(2.45+i*1.54)
 ring(x,-D-1.42,0,.053,.75,.053,'292e30');ring(x,-D-1.42,.75,.54,.07,.54,'414447',12)
 }
}
function churchModel(){
 const stone='94857f',white='f3eee6',roof='524b46'
 function section(x,y,w,d,h,H,r,col,kind=0){
 const P=frame(x,y,-8)
 for(let i=0;i<4;i++){
 let side=(u,v,z)=>[P(u,-v,z),P(v,u,z),P(-u,v,z),P(-v,-u,z)][i]
 let a=i%2?d:w,b=i%2?w:d
 face(col,side(-a,b,h),side(a,b,h),side(a*r,b*r,H),side(-a*r,b*r,H),kind)
 }
 face(col,P(-w*r,-d*r,H),P(w*r,-d*r,H),P(w*r,d*r,H),P(-w*r,d*r,H))
 }
 const P=frame(43.2,141.65,-8)
 function arch(Q,width,z,height){
 for(let [r,c,o] of [[width+.22,white,.04],[width,'343539',.09]]){
 face(c,Q(-r,z,o),Q(r,z,o),Q(r,z+height,o),Q(-r,z+height,o))
 let a=j=>Q(r*cos(pi*j/12),z+height+r*sin(pi*j/12),o)
 for(let i=0;i<12;i++)face(c,Q(0,z+height,o),a(i),a(i+1))
 }
 }
 section(43.2,141.65,18,10,0,9,1,stone,6)
 for(let s of [-1,1]){
 face(roof,P(-18.5,s*10.45,8.85),P(18.5,s*10.45,8.85),P(18.5,0,21),P(-18.5,0,21),2)
 face(stone,P(s*18,-10,9),P(s*18,10,9),P(s*18,0,21),null,6)
 for(let x of [-12,-5,2,11])arch((u,z,o)=>P(x+u,s*(10+o),z),1.25,2.15,4.1)
 }
 arch((u,z,o)=>P(18+o,u,z),1.9,3,6)
 section(53,125,4.15,6.1,0,6,1,stone,6)
 section(53,125,4.6,6.6,6,11,.05,roof)
 const Q=frame(23.05,146,-8)
 const tier=(w,h,H,r,c,k)=>section(23.05,146,w,w,h,H,r,c,k)
 tier(5.52,0,18,1,stone,6);tier(5.7,18,18.75,1,white)
 tier(5.25,18.75,26,1,white);tier(5.9,26,28,.62,copper)
 tier(3.43,28,34.25,1,white);tier(3.85,34.25,34.65,.53,copper)
 tier(2.05,34.65,36,.12,copper)
 for(let i=0;i<4;i++){
 const wall=d=>(u,z,o)=>Q(u*cos(i*pi/2)+(d+o)*sin(i*pi/2),u*sin(i*pi/2)-(d+o)*cos(i*pi/2),z)
 for(let x of [-2.2,2.2])arch((u,z,o)=>wall(5.25)(x+u,z,o),.82,19.65,3.24)
 const dial=wall(3.43)
 for(let j=0;j<48;j++){
  const R=(a,r,o)=>dial(r*sin(a*pi/24),33.36+r*cos(a*pi/24),o)
  face('f0ece4',dial(0,33.36,.5),R(j,1.56,.5),R(j+1,1.56,.5))
  face('292e32',dial(0,33.36,.54),R(j,1.32,.54),R(j+1,1.32,.54))
  if(j<12||j>=36){
   face(white,R(j,1.52,.47),R(j,1.73,.47),R(j+1,1.73,.47),R(j+1,1.52,.47))
   face(copper,R(j,1.74,.51),R(j,1.74,-1.3),R(j+1,1.74,-1.3),R(j+1,1.74,.51))
  }
  if(j%4===0){
   const marks=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'][j/4]
   for(let k=0;k<marks.length;k++){
    const x=j+(k-(marks.length-1)/2)*.61
    const stroke=(u,v)=>face('dbb666',R(x+u-.135,.76,.58),R(x+u+.135,.76,.58),R(x+v+.11,1.23,.58),R(x+v-.11,1.23,.58))
    if(marks[k]==='I')stroke(0,0)
    else for(const sign of [-1,1])stroke(marks[k]==='V'?0:sign*.22,-sign*.23)
   }
  }
 }
 clockDials.push((u,v,d)=>dial(u,33.36+v,.62+d))
 for(let j=-4;j<=4;j++)face(white,dial(j*.2,28.25,.12),dial(j*.2+.05,28.25,.12),dial(j*.2+.05,29.3,.12),dial(j*.2,29.3,.12))
 arch(wall(3.43),.91,28.22,2.7)
 if(i!==1){arch(wall(5.52),1.32,0,3.4);arch(wall(5.52),.61,12,1)}
 }
 point=Q
 for(let j=0;j<12;j++){
  const ray=(r,a)=>Q(r*cos(a),0,37.54+r*sin(a))
  face('c79f44',ray(.29,j*pi/6-.1),ray(1.24,j*pi/6),ray(.29,j*pi/6+.1))
 }
 tier(3.55,31.54,31.66,1,copper)
 tier(3.61,31.32,31.54,1,white)
 ring(0,0,35.86,.34,.33,.63,copper)
 ring(0,0,36.19,.63,.36,.63,copper)
 ring(0,0,36.55,.63,.33,.32,copper)
 ring(0,0,36,.13,2.8,.12,'b99748')
 face('b99748',Q(-.9,0,37.55),Q(.9,0,37.55),Q(.9,0,37.8),Q(-.9,0,37.8))
}
function inside(x,y,p){
 let hit=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
 const [a,b]=p[i],[c,d]=p[j]
 if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit
 }
 return hit
}
// Reference colors interpreted in daylight. Unseen foundations use local stone families.
let wayID=0
const stoneBases={
 128292992:'71655b',128292962:'95887b',128292926:'56504a',128293041:'6d665c',128292959:'4c4843',128293042:'92887c',
 128190370:'514c49',128190393:'4a423d',128190406:'967b64',128395449:'a09d96',
 128293054:'86776a',128292937:'917962',128292933:'766b5c',128395763:'805f50',
 128293056:'816f64',128190409:'744f42',128293004:'8c8a83',128292929:'595551',
 128395652:'766965',128395797:'817769',128395622:'918781',326748333:'5e625b',
 128395724:'786052',326748329:'776656',128395673:'544942',128292917:'66544a',
 128190386:'998775',128246382:'877560',128246418:'786959',128190401:'a99b8c',
 128395700:'888583',128246387:'6f6b6b',128292985:'877766'
}
function foundation(){
 return stoneBases[wayID]||['807571','746856','978d80','685e59','767574','8f786b','908989'][wayID%7]
}
const heritageNames={128190386:'Marela',128246382:'Kirsti',128190401:'Pinnala · Rauman taidemuseo',128395700:'Tammela',128246362:'Pyhän Kolminaisuuden kirkon rauniot'}
function solid(x,y,z,w,d,h,c){
 const p=(i,t)=>point(x+(i===0||i===3?-.5:.5)*w,y+(i<2?-.5:.5)*d,z+t)
 for(let i=0;i<4;i++){const j=(i+1)%4;face(c,p(i,0),p(j,0),p(j,h),p(i,h))}
 face(c,p(0,h),p(1,h),p(2,h),p(3,h))
}
function stack(x,y,z,h,c){
 solid(x,y,z,.71,.83,h,c)
 solid(x,y,z+h,.87,.96,.16,'504b48')
}
function landmarkDetail(id){
 if(id===128190398){
  point=frame(-29,-13,-5)
  for(let [x,y] of [[0,6],[1,-6],[-11,-3]])stack(x,y,9.43,.68,'6b7976')
 }
 if(id===128190370){
  point=frame(3.1,-50.5,-5.3)
  const plaster='dcb679'
  for(let side of [-1,1])solid(side*5.26,0,-.25,6.14,.65,2.09,plaster)
  solid(-4.4,.34,1.03,.82,.055,.34,'49413b')
  solid(0,0,-.25,4.4,.9,4.12,plaster)
  for(let [x,w,z] of [[0,4.65,3.87],[-5.28,6.16,1.84],[5.28,6.16,1.84]])
   for(let sign of [-1,1]){
    let q=(a,b)=>point(x+a*w/2,sign*b*.68,z+.34*(1-b))
    face('99543b',q(-1,1),q(1,1),q(1,0),q(-1,0),2)
    solid(x,sign*.59,z-.1,w,.13,.11,'8b8274')
   }
  for(let i=-9;i<9;i++){
   const q=(k,b)=>point(k*.15,.47,b?2.54+.49*Math.sqrt(1-(k/9)**2):.01)
   face(i%2?'872e28':'92372d',q(i,0),q(i+1,0),q(i+1,1),q(i,1))
  }
  solid(0,.49,0,.065,.05,3,'662c25')
  solid(0,.5,1.06,2.7,.04,.07,'702925')

 }
 if(id===128190386){
  const P=point=frame(192.4,-47.96,-5.85),q=(x,z,o=.25)=>P(x,-o,z)
  const band=(x,z,w,h,col,o)=>face(col,q(x-w/2,z,o),q(x+w/2,z,o),q(x+w/2,z+h,o),q(x-w/2,z+h,o))
  const trim='794835',cream='eadaca'
  for(let z of [4.76,5.64])band(0,z,34.4,.13,trim,.24)
  for(let z of [.54,1.02]){
   band(-9.75,z,14.9,.13,trim,.24);band(8.42,z,17.56,.13,trim,.24)
  }
  for(let x of [-1.64,-1.05]){
   band(x,.16,.58,2.95,'684229',.34)
   band(x,1.34,.4,1.46,'393535',.35)
   for(let z of [.42,.86])band(x,z,.4,.32,'976641',.36)
  }
  face(slate,q(-2.44,3.54,.18),q(-.25,3.54,.18),q(-.25,3.28,1.11),q(-2.44,3.28,1.11))
  for(let x of [-17,-11.15,-3.08,.32,6.95,13.74,17]){
   band(x,.54,.42,5.23,trim,.31);band(x,1.33,.18,2.88,cream,.32)
   for(let z of [1.01,4.22,5.35])band(x,z,.63,.18,trim,.35)
  }
  for(let j=0;j<52;j++)band(j*.66-16.83,4.82,.095,.8,trim,.28)
  for(let s of [-1,1]){
   face(trim,q(3.45,7.92),q(3.45+s*3.63,5.65),q(3.45,5.65))
   face(cream,q(3.45,7.58,.29),q(3.45+s*3.26,5.71,.29),q(3.45,5.71,.29))
   face(zinc,q(3.45,8,.56),q(3.45+s*3.85,5.76,.56),q(3.45+s*3.85,5.76,-4),q(3.45,8,-4))
  }
  face(trim,q(3.45,7.24,.32),q(4.5,6.49,.32),q(3.45,5.8,.32),q(2.4,6.49,.32))
  band(3.45,7.95,.072,2.4,trim,.28)
  for(let x of [-12,11])ring(x,6.8,8.4,.45,2.4,.45,'bbb8ad',4)
  for(let x of [17.36,20.28]){
   band(x,0,.38,4,trim,.24);band(x,3.8,.8,.2,trim,.31)
   ring(x,0,4,.37,.98,0,trim,4)
  }
  band(18.82,3.22,3,.32,trim,.28)
 }
 if(id===128190401){
  // Pink masonry museum and the attached ochre timber corner.
  block(321.7,-20.85,13.6,9.65,7,7.85,2.6,'d59983',tile,'museum',5)
  block(309.65,-33.16,13.8,23.42,1,5.2,3.35,'d69c49',tile,'museum',3)
  const portal=frame(329,-15,7)
  const post=(x,z)=>portal(x,0,z)
  for(let j of [0,3.4])face('966032',post(j,0),post(j+.29,0),post(j+.29,3.67),post(j,3.67))
  face('b07838',post(0,3.1),post(3.69,3.1),post(3.69,3.7),post(0,3.7))
  face(slate,portal(-.22,-.45,3.73),portal(3.92,-.45,3.73),portal(3.92,.45,3.73),portal(-.22,.45,3.73))
  const p=frame(0,0,0)
  streetWall([315.45,-16.65],[305.6,-17.8],5.2,'d69c49',ivory,'s s s',ivory,true)
  streetWall([305.6,-17.8],[302.4,-21.1],5.2,'d69c49',ivory,'s s',ivory,true)
  face(tile,p(302.4,-21.1,5.23),p(305.6,-17.8,5.23),p(315.45,-16.65,5.23),p(309.65,-26,8.55),2)
  face('d69c49',p(315.45,-16.65,0),p(315.45,-21.5,0),p(315.45,-21.5,5.2),p(315.45,-16.65,5.2))
 }
 if(id===128246362){
  // The mapped perimeter doubles back along the inside of the masonry.
  const stone=['938878','938d80','776e62','b5ab93','817d70','9d948b']
  const walls=[[239.95,-176.8,267.35,-174.9],[267.35,-174.9,266.25,-159.65],
   [266.25,-159.65,261.4,-160.05],[261.4,-160.05,260.25,-155.64],
   [260.25,-155.64,254.5,-157.32],[254.5,-157.32,255.45,-160.47],
   [239.95,-176.8,239.17,-171.93],[238.99,-169.37,238.98,-163.05],
   [238.98,-163.05,253.55,-162.04],[258.54,-161.51,262.35,-160.8]]
  walls.forEach(([x,y,u,v],k)=>{
   const L=hypot(u-x,v-y),Q=point=frame(x,y,Math.atan2(v-y,u-x)/rad)
   const w=k>=3&&k<=5?1.14:1.52,n=Math.ceil(L/.91)
   const height=t=>1.15+.22*sin(t*.71+k)+.14*cos(t*1.63)-.36*Math.max(0,1-Math.min(t,L-t))
   for(let i=0;i<n;i++){
    const a=i*L/n,b=(i+1)*L/n,h=height((a+b)/2)
    solid((a+b)/2,0,-.45,b-a,w-.12,h+.34,'69665b')
    for(let r=0;r<3;r++)for(const side of [-1,1]){
     const m=i*17+r*7+k*19+side+2
     const f=(t,l)=>Q(t,side*(w*.5+.054*sin(m+t*2+l)),h*l/3-.01)
     face(stone[m%6],f(a,r),f(b-.016,r),f(b-.016,r+.94),f(a,r+.94),6)
    }
    const edge=(t,d)=>Q(t,d*w*.5,h+.09*sin(4*t+d))
    for(const d of [-1,1])face(i%4?'979281':'777952',edge(a,d),edge(b,d),Q(b,0,h+.17),Q(a,0,h+.11),6)
   }
  })
 }
}
function buildWorld(add){for(const step of worldSteps(add)){}}
// Shared across the centre and offline district packing. Radii are in metres.
function crownSpace(){
 const bins=new Map(),key=(i,j)=>i*65536+j
 return (x,y,r,insert=true)=>{
  const u=Math.floor(x/16),v=Math.floor(y/16),reach=Math.ceil((r+12)/16)
  for(let i=u-reach;i<=u+reach;i++)for(let j=v-reach;j<=v+reach;j++){
   const list=bins.get(key(i,j))
   if(list&&list.some(([a,b,s])=>(x-a)**2+(y-b)**2<(s+r+.25)**2))return false
  }
  if(insert){
   const k=key(u,v)
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push([x,y,r])
  }
  return true
 }
}
function reserveRows(claim){
 for(let i=0;i<11;i++){
  const y=-47-i*8
  claim(-192-i*.91,y,2.4);claim(-184-i*.93,y,2.55);claim(-339-i*.88,y,2.6)
 }
 for(let i=0;i<12;i++){
  claim(-1485+i*13,1482+sin(i)*10,2.7)
  if(i<8||i===11)claim(367+25*cos(i*.524),-709+25*sin(i*.524),1.9)
 }
}
function treeScale(x,y){return .84+.23*(.5+.5*Math.sin(71.3*x+43.7*y))}
function forks(z,h){
 for(let j=0;j<3;j++){
  const a=j*2.094,u=Math.cos(a),v=Math.sin(a),w=.029*h
  const p=point(0,0,z+h*(.35+j*.08)),q=point(-v*w,u*w,z+h*(.35+j*.08)),b=point(u*w,v*w,z+h*(.35+j*.08))
  const tip=point(u*h*.255,v*h*.255,z+h*(.71+j*.09))
  face('655f56',p,q,tip);face('655f56',q,b,tip);face('655f56',b,p,tip)
 }
}
function* worldSteps(add,claim=crownSpace(),plant=null,interactive=false){
 reserveRows(claim)
 let seed=341,rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const buildings=features.filter(f=>f[1].building),trees=[],parks=[]
 for(let [id,t,p] of buildings){
 wayID=id
 const def=blocks[id]
 // The two mapped central carports share the district parking court.
 if(id===333056291||id===333056303){
  const [a,b,c]=p
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),W=Math.hypot(b[0]-c[0],b[1]-c[1])
  point=frame((a[0]+c[0])/2,(a[1]+c[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0])/rad)
  solid(0,0,2.67,L+.18,W+.2,.24,'545b62')
  const n=Math.round(L/5.5)
  for(const s of [-1,1]){
   solid(s*(L/2-.08),0,-.55,.16,W,3.22,'c9caca')
   for(let j=1;j<n;j++)solid(L*(j/n-.5),s*(W/2-.23),-.55,.15,.15,3.22,'8e9497')
  }
 }
 else if(id===128190404)canopy(p)
 else if(id===128190398)copperCorner(p)
 else if(id===123835606)chapel()
 else if(id===1366057448){
  // Pyyrman. Two tall floors below a slate hip and octagonal lantern.
  // Rauma and Raumajoki drone panoramas and the 2025 height grid.
  const cream='f4dfbb',roof='424d60',wall='db995f'
  const outline=p.map(a=>new T.Vector2(...a))
  if(T.ShapeUtils.isClockWise(outline))outline.reverse()
  outline.forEach((a,i)=>{
   const b=outline[(i+1)%outline.length],len=a.distanceTo(b)
   const P=frame(a.x,a.y,Math.atan2(b.y-a.y,b.x-a.x)/rad)
   const panel=(l,r,z,Z,col,d=0,k=0)=>face(col,P(l,-d,z),P(r,-d,z),P(r,-d,Z),P(l,-d,Z),k)
   panel(0,len,-.6,1.04,'918477')
   panel(0,len,1.04,11.6,wall)
   for(const z of [1.04,5.86,10.99,11.34])panel(0,len,z,z+.23,cream,.1)
   if(len<3.1)return
   const bays=Math.max(1,Math.round(len/3.65))
   for(let j=0;j<bays;j++){
    const u=(j+.5)*len/bays
    for(const z of [1.75,7.14]){
     const door=i===25&&z<2
     panel(u-1.08,u+1.08,door?.12:z-.22,z+2.96,cream,.11)
     panel(u-.88,u+.88,door?.2:z,z+2.73,door?'704a32':'495665',.17,door?0:1)
     panel(u-.055,u+.055,z,z+2.73,cream,.23)
     panel(u-.9,u+.9,z+1.94,z+2.06,cream,.24)
     panel(u-1.19,u+1.19,z+2.94,z+3.1,cream,.21)
    }
   }
  })
  joinedRoof(id,11.6,roof,cream)
  point=frame(-375,68,-7)
  solid(0,0,13,4.7,4.5,5.8,'545663')
  solid(0,0,18.8,5.1,4.9,.35,roof)
  for(const [x,y] of [[-8,-4],[7,-9],[-6,6],[1,8]]){
   solid(x,y,12,1.04,1.19,4.35,roof)
   solid(x,y,16.35,1.32,1.44,.36,'637181')
  }
  point=frame(-360,68,0)
  for(const [z,r,h,s,c] of [[-.5,2.95,15.9,2.95,wall],[15.4,3.38,.49,3.38,cream],[15.89,3.49,1.54,2.26,roof],[17.43,2.25,2.82,2.25,cream],[20.25,2.55,1.93,1.22,roof],[22.18,1.21,1.82,1.21,roof],[24,1.48,2.71,.12,roof],[26.71,.09,1.6,.06,'95794d']])ring(0,0,z,r,h,s,c,8)
  for(const z of [1,5.86,11.34,14.95])ring(0,0,z,3.05,.21,3.05,cream,8)
  for(let i=0;i<8;i++){
   const a=pi*(i+.5)/4
   for(const [r,w,z,h] of [[2.78,.44,2,2.33],[2.78,.44,7.23,2.36],[2.78,.36,12.58,1.34],[2.15,.51,17.92,1.64],[1.17,.23,22.58,.85]]){
    const q=(s,t)=>point(r*cos(a)-s*sin(a),r*sin(a)+s*cos(a),z+t)
    face('303842',q(-w,0),q(w,0),q(w,h),q(-w,h),1)
   }
  }
 }
 else if(id===758106985){
  // Square gatehouse opposite the Kalatori hotel.
  const Q=point=frame(225.42,-136.77,30.75)
  solid(0,0,-.55,4.58,4.12,.92,'827d70')
  solid(0,0,.37,4.53,4.1,3.98,'e6d9b6')
  solid(0,0,4.35,4.89,4.46,.22,'d8cfb4')
  for(const x of [-1.12,1.12])solid(x,2.09,2.83,.42,.09,.63,'44433d')
  solid(-2.31,0,.29,.12,1.54,2.58,'493932')
  const corners=[[-2.56,-2.36],[2.56,-2.36],[2.56,2.36],[-2.56,2.36]]
  for(let j=0;j<4;j++){
   const v=(i,r,z)=>Q(corners[i%4][0]*r,corners[i%4][1]*r,z)
   face('466e57',v(j,1,4.57),v(j+1,1,4.57),v(j+1,.13,7.53),v(j,.13,7.53),2)
  }
  solid(0,0,7.53,.71,.67,.2,'385644')
  ring(0,0,7.73,.11,.84,.04,'38463e',5)
 }
 else if(id===128190375)kalatoriHotel(p)
 else if(id===36874014)nortamoCorner(p)
 else if(id===499358935)amarillo(p)
 else if(id===36874015)savila(p)
 else if([115969567,36873995,320242191,320242215,755256636,115969592].includes(id)||t.building==='apartments'||t.building==='hospital'||(!def&&!survey[id]&&id!==128246361&&id!==128246391&&id!==128246362&&id!==128190401&&storeyData[id]?.[0]>=3))districtBlock(id,t,p)
 else if(def)def.slice(2).forEach(args=>block(...args))
 else if(id===128246361)churchModel()
 else if(id===128246391){
  // Timber belfry on the north side of the service lane.
  point=frame(45,164,5)
  solid(0,0,-.55,9.3,9.3,1.3,'867f73')
  for(let i=0;i<4;i++){
   point=frame(45,164,5+90*i)
   const level=(w,z)=>[point(-w,-w,z),point(w,-w,z)]
   for(const [w,z,u,v,c] of [[4.6,.75,4.2,5,'594339'],[4.95,5,3.15,7,'413c39'],[3.15,7,3.15,10,'594339'],[3.65,10,.12,14,'393738']]){
    const [a,b]=level(w,z),[d,e]=level(u,v)
    face(c,a,b,e,d,u<w-1?2:0)
   }
   for(const x of [-1.25,1.25]){
    solid(x,-3.17,7.36,1.75,.09,2.1,'211f1c')
    for(let j=0;j<7;j++)solid(x,-3.25,7.45+j*.28,1.76,.14,.095,'806951')
   }
   if(!i)solid(0,-4.55,.18,2.32,.24,3.12,'382d26')
  }
 }
 else if(id!==128246362&&id!==128190401)generic(id,t,p)
 landmarkDetail(id)
 const label=heritageNames[id]||def?.[0]||t.name||[t['addr:street'],t['addr:housenumber']].filter(Boolean).join(' ')||'Building '+id
 add(finish(),{id,label,outline:p,ref:def?.[1]||(survey[id]?'2024':id===128246361?'2009':null)})
 yield
 }
 // Hauenguan well and the seated lace maker at Helsingintori.
 point=frame(309,-8,0)
 for(let [z,r,h,s,c] of [[0,1.3,.22,1.3,'635f58'],[.22,1.08,.22,1.08,'a8a198'],[.44,.95,1.56,.86,'798894'],[2,.96,.12,.96,ivory],[2.12,.97,.68,.39,slate],[2.8,.12,.38,.07,slate]])ring(0,0,z,r,h,s,c,8)
 for(let i=0;i<8;i++)ring(.88*cos(i*pi/4),.88*sin(i*pi/4),.45,.055,1.58,.055,ivory,4)
 add(finish(),{label:'Hauenguanon kaivo',site:[309,-8]})
 point=frame(-76,-220,0)
 ring(0,0,0,.96,.85,.96,'38363a',4)
 for(let s of [-1,1]){
  const arm=(x,y,z)=>point(x,s*y,z)
  face('415b52',arm(-.12,.22,1.74),arm(.15,.32,1.53),arm(.49,.21,1.6),arm(.13,.31,1.41))
  ring(.41,s*.19,.87,.115,.47,.13,'40594f',6)
  ring(.54,s*.18,.87,.12,.08,.105,'33423c',6)
 }
 ring(.43,0,1.31,.08,.17,.11,'43594b')
 for(let [x,z,r,h,s] of [[0,.85,.53,.44,.41],[0,1.29,.34,.52,.24],[.09,1.81,.16,.29,.12],[.45,1.48,.29,.12,.32]])ring(x,0,z,r,h,s,'40594f',9)
 add(finish(),{label:'Nyplääjä',site:[-76,-220]})
 // Rauma Flikk, Town Hall placement photographed by Soila Ojanen for Yle (2022).
 const [fx,fy]=frame(-14.28,-52.27,-5.3)(-4.1,6.45)
 point=frame(fx,fy,174.7)
 const skin='cc977d',coat='83acaf',dress='343441',hair='914837',leather='342d30'
 const oval=(x,y,z,rx,ry,rz,c,lean=0)=>{
  const p=(j,k)=>{
   const a=j*pi/5,b=k*pi/6
   return point(x+rx*cos(a)*sin(b),y+ry*sin(a)*sin(b)+lean*cos(b),z+rz*cos(b))
  }
  for(let j=0;j<10;j++)for(let k=0;k<6;k++){
   const a=p(j,k),b=p(j,k+1),d=p(j+1,k+1),e=p(j+1,k)
   if(k!==5)face(c,a,b,d)
   if(k!==0)face(c,a,d,e)
  }
 }
 for(let s of [-1,1]){
  solid(s*.84,0,0,.085,.38,.4,leather)
  solid(s*.84,-.25,.36,.29,.02,.095,'bd955b')
 }
 solid(0,0,.3,2.1,.48,.12,'762923')
 for(let j=-1;j<=1;j++)solid(0,j*.16,.42,2.1,.15,.043,'944338')
 solid(.22,.04,.47,.29,.17,.22,leather)
 oval(.22,.04,.7,.15,.087,.05,leather)
 for(let s of [-1,1])solid(.22+s*.085,.04,.69,.02,.035,.15,leather)
 solid(.22,.04,.83,.19,.035,.02,leather)
 for(let s of [-1,1]){
  const x=-.49+s*.094
  oval(x,-.35,.31,.069,.077,.24,skin,s*.074)
  oval(x,-.4-s*.074,.072,.062,.14,.054,dress,.066)
  oval(x,-.29,.548,.091,.146,.094,skin)
  oval(x,-.1,.566,.106,.217,.108,dress)
  oval(-.49+s*.155,.018,.838,.079,.114,.247,coat)
  oval(-.49+s*.216,s*.093,.72,.066,.081,.19,coat,-s*.098)
 }
 oval(-.49,0,.808,.192,.13,.296,dress)
 oval(-.49,.082,.808,.224,.103,.288,coat)
 oval(-.72,-.285,.547,.048,.095,.056,skin,.05)
 oval(-.177,.13,.501,.103,.053,.035,skin)
 ring(-.49,0,1.017,.084,.144,.065,skin)
 oval(-.49,-.035,1.214,.111,.108,.142,skin)
 oval(-.5,.008,1.29,.124,.135,.091,hair)
 oval(-.593,.016,1.18,.063,.1,.161,hair,.025)
 oval(-.46,-.136,1.206,.021,.023,.024,skin)
 for(let x of [-.505,-.427])oval(x,-.134,1.239,.012,.007,.008,leather)
 oval(-.46,-.132,1.17,.026,.008,.007,'863f39')
 add(finish(),{label:'Rauma Flikk · 2022',site:[fx,fy]})
 point=frame(3.1,-50.5,-5.3)
  solid(4.5,1,.41,2.32,.52,.09,'745441')
  for(let x of [3.6,5.4])solid(x,1,0,.07,.45,.43,'383a39')
  for(let z of [.62,.78,.94])solid(4.5,.76,z,2.32,.08,.13,'745441')
  ring(2.8,1,0,.23,.91,.23,'383a39')
 for(let x of [3.6,5.4])solid(x,.76,.43,.06,.06,.55,'383a39')
 // Drone nadir registration relative to Öysti, horizontal image axis points north.
 const fittings=interactive?[]:null
 const market=frame(-7.635,-20.915,-7)
 const locate=(u,v)=>{let [x,y]=market((v-251)*.09,(u-395)*.09);point=frame(x,y,-7)}
 for(const [u,v] of [[319,141],[481,144],[646,145],[818,145],[987,145],[321,624],[483,615],[648,609],[816,597],[982,587]]){
 locate(u,v)
 const first=types.length,slots=[]
 const iron='32393b'
 ring(0,0,2.86,.34,.33,.52,'454742')
 ring(0,0,3.17,.54,.24,.31,'728242')
 for(let j=0;j<7;j++)ring(.41*cos(j*.898),.41*sin(j*.898),3.14,.13,.21,.08,j%2?'ae4953':'d8a44b',5)
 ring(0,0,0,.19,.56,.14,iron);ring(0,0,.56,.086,4.76,.062,iron)
 for(let sign of [-1,1]){
 const arc=(j,d)=>point(sign*(.43+.43*cos(j*pi/10)),0,5.04+.63*sin(j*pi/10)+d)
 for(let j=0;j<10;j++)face(iron,arc(j,0),arc(j+1,0),arc(j+1,.055),arc(j,.055))
 ring(sign*.86,0,4.98,.31,.22,.07,iron)
 if(typeof luminaire==='function')slots.push(luminaire(point(sign*.86,0,4.87),4.87,false,.82))
 ring(sign*.86,0,4.86,.13,.115,.23,'fff0cd')
 }
 fittings?.push([first,types.length,'lantern',-7,{foot:point(0,0,0).slice(0,2),slots}])
 }
 for(let v of [207,375,531]){
  locate(979,v)
  ring(0,0,0,.88,.25,.91,'676361')
  trees.push(point(0,0,4.35))
 }
 for(let u of [823,934]){
  locate(u,199)
  for(let i=-2;i<=2;i++){
   const first=types.length
   for(let x of [-.42,.42])solid(x,i*.87,0,.063,.06,.82,'484b4b')
   solid(0,i*.87,.8,.91,.06,.06,'484b4b')
   fittings?.push([first,types.length,'rack',-7])
  }
 }
 for(let v of [332,396,462,524]){
  locate(1050,v)
  const first=types.length
  solid(0,0,.02,1.88,.67,.52,'565555')
  for(let j=-2;j<=2;j++)ring(j*.34,0,.52,.28,.29,.17,j%2?'a45461':'829352',6)
  fittings?.push([first,types.length,'planter',-7])
 }
 for(const [,t,[[x,y]]] of features){
  if(!t.prop&&t.amenity!=='bench')continue
  const first=types.length
  point=frame(x,y,0)
  if(t.prop==='bus_stop'){
   ring(0,0,0,.044,2.85,.044,'636967',6)
   solid(0,0,2.33,.47,.08,.56,'e6b342')
   solid(0,0,2.47,.32,.09,.19,'364960')
   fittings?.push([first,types.length,'stop',0,{foot:[x,y]}])
  }else if(t.prop==='street_lamp'){
   ring(0,0,0,.104,6,.053,'4e5455',6)
   const lamp=typeof luminaire==='function'?luminaire(point(.26,0,5.97),5.97):null
   solid(.26,0,6,.72,.26,.16,'434847')
   fittings?.push([first,types.length,'lantern',0,{foot:[x,y],slots:[lamp]}])
  }else{
   solid(0,0,.44,1.95,.49,.09,'85634a')
   for(let s of [-1,1])solid(.76*s,0,0,.09,.46,.44,'454646')
   fittings?.push([first,types.length,'bench',0])
  }
 }
 for(let s of [-1,1]){
  point=frame(441.25,-287.08,-16.72)
  for(let y of [8.6,14]){
   ring(s*3.47,y,0,.99,5.55,.13,'425b38')
  }
 }
 // Cemetery rows are representative. Keep paths, the chapel and its approach clear.
 const cemetery=features.find(f=>f[0]===23656149)[2]
 const paths=features.filter(f=>f[1].highway&&f[2].some(([x,y])=>x>340&&x<650&&y< -150))
 for(let i=-16;i<17;i++)for(let j=-10;j<=10;j++){
  const [x,y]=frame(482,-300,-16.72)(i*5.7,j*8.4)
  if(!inside(x,y,cemetery)||hypot(x-444,y+280)<25)continue
  if(paths.some(([,t,p])=>p.some(([u,v],k)=>{
    if(!k)return false
    const a=p[k-1][0]-u,b=p[k-1][1]-v
    const f=Math.max(0,Math.min(1,((x-u)*a+(y-v)*b)/(a*a+b*b||1)))
    return hypot(x-u-a*f,y-v-b*f)<3
  })))continue
  point=frame(x,y,-16.72)
  solid(0,0,0,1.04,.26,.56+.16*cos(i*j),'686462')
 }
 add(finish(),{label:'Kauppatori lamps',looseProps:fittings})
 for(let [,t,p] of features){
  if(t.natural==='tree')trees.push(p[0])
  if(t.landuse==='cemetery'||t.leisure==='park'||t.natural==='wood'||t.landuse==='forest')parks.push(p)
 }
 trees.push([7,141,8],[4,153,9],[17,134,9],[29,124,11],[38,122,10],[61,124,9],[14,154,7],[20,140,2],[22,139,2.3],[9,129,1.65],[14,107,6],[24,106,7],[37,107,5],[52,111,6],[24,92,6],[51,94,5],[12,122,9],[2,133,10])
 // Pohjankatu waterside, keep the short bridge approaches open.
 trees.push([305,91,9],[316,89,10],[327,86,8],[340,83,10],[353,81,8],[365,81,9],
  [389,82,9],[403,81,10],[417,79,8],[428,78,10],[437,77,8],[448,74,9],[460,72,8])
 // Individual tree groups seen in the aerial views. Avoid building interiors.
 for(let [x,y,r] of [[-126,20,7],[-119,14,5],[-135,-14,4],[-91,25,4],[-66,-129,6],[-37,-14,5],[91,-83,5],[101,-12,4],[138,-24,6],[181,-23,6],[200,-8,5],[240,72,6],[255,69,9],[272,56,8],[327,-43,9],[315,-52,7],[233,-144,11],[269,-151,12],[264,-189,10],[-71,-227,4]]){
  if(!buildings.some(b=>inside(x,y,b[2])))trees.push([x,y,r])
 }
 // Reserve mapped streets, shorelines and building envelopes before infilling
 // woodland. The satellite image constrains stands, not individual trunks.
 const occupied=new Set(),cell=(x,y)=>Math.floor(x/3)*10000+Math.floor(y/3)
 for(const [,t,p] of features){
  if(!t.highway&&!t.building)continue
  const pad=t.highway?roadProfile(t).width*.5+1:2
  for(let i=0;i<p.length-(t.highway?1:0);i++){
   const [x,y]=p[i],[u,v]=p[(i+1)%p.length],n=Math.ceil(hypot(u-x,v-y)/2)||1
   for(let j=0;j<=n;j++)for(let a=-pad;a<=pad;a+=2)for(let b=-pad;b<=pad;b+=2)
    occupied.add(cell(x+(u-x)*j/n+a,y+(v-y)*j/n+b))
  }
 }
 const waterAreas=features.filter(f=>f[1].natural==='water')
 const wet=(x,y)=>waterAreas.some(([,t,p])=>inside(x,y,p)&&!t.holes?.some(h=>inside(x,y,h)))
 const inGarden=(x,y)=>!occupied.has(cell(x,y))&&!wet(x,y)&&!buildings.some(b=>inside(x,y,b[2]))
 for(let [x0,y0,w,d,n] of [[-208,240,706,105,390],[520,-110,255,86,280],[776,-176,95,206,270],[710,178,320,174,325],[360,-400,265,215,220],[353,-173,322,135,190],[870,50,175,290,260]]){
  for(let i=0;i<n;i++){
   let x=x0+w*rand(),y=y0+d*rand()
   if(x>970+.59*y||!inGarden(x,y))continue
   trees.push([x,y,6+rand()*9]);occupied.add(cell(x,y))
  }
 }
 for(let p of parks){
 let xs=p.map(a=>a[0]),ys=p.map(a=>a[1])
 let x0=Math.min(...xs),y0=Math.min(...ys)
 for(let i=0;i<Math.min(230,(Math.max(...xs)-x0)*(Math.max(...ys)-y0)/95);i++){
 let x=x0+rand()*(Math.max(...xs)-x0),y=y0+rand()*(Math.max(...ys)-y0)
 if(inside(x,y,p)&&inGarden(x,y))trees.push([x,y,rand()<.22?1.6:6+rand()*7])
 }
 }
 for(let [x,y] of [[-90,7],[-122,6],[-79,-174],[-146,-135],[95,63],[133,58],[67,-110],[-31,85],[8,153],[35,123],[78,145],[-99,126],[104,97]]){
 for(let i=0;i<8;i++){
 let a=x+rand()*23-11,b=y+rand()*20-10
 if(!(a>-6&&a<65&&b<119&&b>89)&&!buildings.some(f=>inside(a,b,f[2])))trees.push([a,b,i%4?6+rand()*7:1.5])
 }
 }
 // 2025 orthophoto canopy rows. Leave the cross streets and canal bridges open.
 for(const [x,y,dx,dy,n] of [[-185,-54,-1,-9,10],[-207,-82,-1,-9,7],[-349,-50,-2.1,-9,10],[-356,-146,-1,-9,7],[-370,-152,-1,-8,6],[-383,-152,-1,-9,5],[-345,12,1,9,6],[-357,-12,-3,-8,4],[-194,-164,-1,-9,7],[-224,-163,-1,-9,7],[-245,-181,-1,-9,5]]){
  for(let i=0;i<n;i++){
   const a=x+i*dx,b=y+i*dy,h=12.8+1.8*sin(a+b)
   const old=trees.find(t=>hypot(a-t[0],b-t[1])<5)
   if(old)old[2]=Math.max(old[2]||0,h)
   else trees.push([a,b,h])
  }
 }
 for(const [x,y,h] of [[232,-160,11],[237,-151,14],[249,-149,13],[267,-149,14],[276,-162,12],[274,-177,11],[260,-187,13],[243,-185,14],[231,-179,11]])trees.push([x,y,h])
 const groups=[],sphere=new T.IcosahedronGeometry(1,1).attributes.position
 const treeWalls=buildings.map(([,t,p])=>{
  const xs=p.map(a=>a[0]),ys=p.map(a=>a[1])
  return [Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys),p]
 })
 for(let [x,y,h=9] of trees){
 if(x>611&&x<652&&y> -19&&y<24)continue
 if(x>30&&x<155&&Math.abs(y+98+.118*x)<3.05)continue
 h=Math.min(22,h*treeScale(x,y))
 const radius=.5*h+.25
 if(treeWalls.some(([l,r,b,t,p])=>{
  if(x<l-radius||x>r+radius||y<b-radius||y>t+radius)return false
  return inside(x,y,p)||p.some(([a,b],j)=>{
   const [u,v]=p[(j+1)%p.length],dx=u-a,dy=v-b
   const k=Math.min(1,Math.max(0,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
   return (x-a-k*dx)**2+(y-b-k*dy)**2<radius**2
  })
 }))continue
 if(hypot(x-445,y+278)<24||wet(x,y))continue
 if(x>-104&&x< -73&&y>-227&&y< -210)continue
 if(!claim(x,y,radius))continue
 if(plant){plant(x,y,h);for(let n=0;n<10;n++)rand();continue}
 point=frame(x,y,rand()*180)
 forks(0,h)
 ring(0,0,0,h*.024,h*.73,h*.013,'625144',5)
 for(let j=0;j<3;j++){
 let a=rand()*.32-.16,b=rand()*.32-.16
 const plaza=x>-224&&x< -187&&y>-42&&y<40
 const R=plaza?.19:.27
 let q=i=>point(h*(a+sphere.getX(i)*R),h*(b+sphere.getY(i)*R),h*((plaza?.65:.57)+j*.102+sphere.getZ(i)*(plaza?.28:.34)))
 let c=['68874e','80994e','507348','91a763'][Math.floor(rand()*4)]
 groups.push([types.length,types.length+sphere.count,...point(h*a,h*b,h*(.57+j*.102)),.27/.34])
 for(let i=0;i<sphere.count;i+=3)face(c,q(i),q(i+1),q(i+2),null,8)
 }
 }
 if(!plant)add(finishCrowns(groups),{label:'Trees'})
}
