// The Manifest · one batched mesh per independently damaged section.
// Coordinates are metres. The freighter uses exactly the same local axes
// and ramp profile as the worker's walking surface.
;(function(G){
'use strict'
const T=THREE,V=T.Vector3,{cos,sin,PI,max,min,hypot}=Math
const black=0x182226,navy=0x193449,hull=0x214963,red=0x933423,oxide=0xad512d,
 white=0xe6e9e2,steel=0x778588,mist=0xb3c4c6,iron=0x374649,windowBlue=0x172b32,
 lamp=0xffd697,ice=0xbedcf7,orange=0xee6926,gold=0xe0b456,rope=0x696759
function kit(){
 const p=[],color=[],light=[],skin=[]
 let baseZ=null
 const ink=new T.Color(),up=new V(0,0,1)
 function tri(a,b,c,col,emit=0){
  p.push(...a,...b,...c)
  ink.setHex(col)
  for(let i=0;i<3;i++){
   // Bake the ground bounce falloff into field-kit vertices just once.
   const ao=baseZ===null?1:.53+.47*T.MathUtils.smoothstep(p[p.length-7+i*3]-baseZ,-.24,1.18)
   color.push(ink.r*ao,ink.g*ao,ink.b*ao);light.push(emit);skin.push(-1,-1)
  }
 }
 function face(a,b,c,d,col,emit=0){
  tri(a,b,c,col,emit);tri(a,c,d,col,emit)
 }
 function wall(low,high,col,emit=0){
  for(let i=0;i<low.length;i++){
   const j=(i+1)%low.length
   face(low[i],low[j],high[j],high[i],col,emit)
  }
 }
 function close(list,col,emit){
  for(let k=2;k<list.length;k++)tri(list[0],list[k-1],list[k],col,emit)
 }
 function box(x,y,z,w,l,h,col,emit=0,yaw=0){
  const u=w*.5,v=l*.5,d=h*.5,c=cos(yaw),s=sin(yaw)
  const a=[[-u,-v],[u,-v],[u,v],[-u,v]].map(([i,j])=>[x+i*c-j*s,y+j*c+i*s,z-d])
  const b=a.map(([i,j])=>[i,j,z+d])
  wall(a,b,col,emit);close(b,col,emit);close(a.reverse(),col,emit)
 }
 function rod(a,b,r,col,n=5,emit=0,r2=r){
  const line=new V(...b).sub(new V(...a)).normalize()
  const u=new V().crossVectors(line,Math.abs(line.z)>.94?new V(1,0,0):up).normalize()
  const v=new V().crossVectors(line,u).normalize(),f=[],g=[]
  for(let j=0;j<n;j++){
   const t=2*PI*j/n,d=u.clone().multiplyScalar(cos(t)).addScaledVector(v,sin(t))
   f.push([a[0]+r*d.x,a[1]+r*d.y,a[2]+r*d.z])
   g.push([b[0]+r2*d.x,b[1]+r2*d.y,b[2]+r2*d.z])
  }
  wall(f,g,col,emit);close(g,col,emit);close(f.reverse(),col,emit)
 }
 // Parked and moving vehicles use the same silhouette. Copy the body
 // into this post so it remains one pickable, destructible section.
 function park(g,transform,livery){
  const {position:p0,color:c0,panel}=g.attributes
  ink.setHex(livery)
  for(let i=0;i<p0.count;i++){
   const v=transform(p0.getX(i),p0.getY(i),p0.getZ(i))
   const ao=.53+.47*T.MathUtils.smoothstep(v[2]-baseZ,-.24,1.18)
   p.push(...v)
   if(panel.getY(i))color.push(ink.r*ao,ink.g*ao,ink.b*ao)
   else color.push(c0.getX(i)*ao,c0.getY(i)*ao,c0.getZ(i)*ao)
   light.push(0);skin.push(-1,-1)
  }
 }
 function texel(v,tint,s,t){ink.setHex(tint);p.push(...v);color.push(ink.r,ink.g,ink.b);light.push(0);skin.push(s,t)}
 function geometry(){
  const q=new T.BufferGeometry()
  q.setAttribute('uv',new T.Float32BufferAttribute(skin,2))
  q.setAttribute('position',new T.Float32BufferAttribute(p,3))
  q.setAttribute('color',new T.Float32BufferAttribute(color,3))
  q.setAttribute('lit',new T.Float32BufferAttribute(light,1))
  q.computeVertexNormals();q.computeBoundingSphere();q.computeBoundingBox()
  return q
 }
 return {box,rod,face,tri,close,wall,geometry,park,texel,ground(height){baseZ=height}}
}
function freighter({berth,landing}){
 if(G.stagedShip)return G.stagedShip({berth,landing})
 const body=kit(),house=kit(),{box,rod,face,tri}=body
 const D=berth.deck,C=berth.cabin,R=berth.ramp
 // Waterline, antifouling stripe, flared bow, sheer strake and bulwark.
 // Overall length 158 m, beam 25 m. The bridge wings sit aft.
 const bands=[[-79,9],[-75,11.9],[-69,12.5],[46,12.5],[57,11.64],[65,9.7],[73,6],[78,2.5],[79,.68]]
 const edge=(z,t=1,f=1)=>[...bands.map(([u,v])=>[u*f,-v*t,z]),...bands.slice().reverse().map(([u,v])=>[u*f,v*t,z])]
 const keel=edge(-3,.74,.96),belt=edge(1.38,.938,.988),rail=edge(D),lip=edge(D+.54)
 body.wall(keel,belt,red);body.wall(belt,rail,hull);body.wall(rail,lip,white)
 body.close(rail,0x446161)
 for(const s of [-1,1]){
  box(-10,s*12.47,6.45,110,.11,.44,0xd18d35)
  for(let u=-69;u<50;u+=6){
   box(u,s*12.15,D+.81,.087,.095,1.28,white)
   if(s===1&&u<R+6||u>C-12&&u<C+12)continue
   box(u+3,s*12.15,D+1.39,6.13,.09,.09,mist)
   box(u+3,s*12.15,D+.94,6.13,.06,.055,steel)
  }
  for(const u of [-71,-57,-30,-16,0,16,32,49]){
   box(u,s*11,D+.16,2.5,1.21,.32,iron)
   for(const a of [-.72,.72])rod([u+a,s*11,D+.32],[u+a,s*11,D+1.02],.29,black,7)
   box(u,s*11.52,D+.52,.16,.22,1.04,gold)
  }
  for(let j=0;j<7;j++)box(-33+j*3.4,s*12.25,4.35,1.26,.18,.61,black)
  rod([63,s*8,D],[65,s*9.24,D+2.94],.16,white)
  box(66,8.85*s,5.31,1.45,.52,.86,black,0,-s*.35)
 }
 // Raised forecastle, anchor windlasses, jackstaff and foremast.
 const bow=rail.filter(p=>p[0]>=57),cap=bow.map(([x,y])=>[x,y,D+2.33])
 body.wall(bow,cap,navy);body.close(cap,0x56686b)
 for(let s of [-1,1]){
  rod([60,3*s,D+3],[60,6*s,D+3],1.11,oxide,10)
  box(60,4.5*s,D+2.5,3.8,4,.34,steel)
  rod([71,s*4,D+2.4],[69,0,D+10.4],.1,mist)
 }
 rod([69,0,D+1],[69,0,D+14],.37,mist,6,0,.085)
 box(69,0,D+10.3,.38,6.15,.22,white)
 box(69,0,D+14,.32,.32,.4,lamp,4)
 // Four weathered hatch covers with combings and locking dogs.
 for(let j=0;j<4;j++){
  const u=-20+j*20.8
  box(u,0,D+.49,19.84,16.75,.98,iron)
  box(u,0,D+1.18,20,17.1,.42,j%2?0x925141:0x9e5945)
  for(let q=-4;q<=4;q++)box(u+q*2.15,0,D+1.49,.18,16.66,.25,0x7d4237)
  for(const s of [-1,1]){
   box(u,s*9.25,D+.03,20.72,.16,.055,gold)
   for(let q=-2;q<=2;q++)box(u+q*3.86,s*8.52,D+.96,.55,.44,.53,black)
  }
 }
 // Cranes, coiled cables and white running lights. Booms are stowed
 // above the hatches, leaving the aft boarding route walkable.
 for(const x of [-11,31]){
  rod([x,-8.7,D],[x,-8.7,D+9.4],1.6,gold,9,0,1.26)
  box(x,-8.7,D+10.17,4.24,2.9,3.05,0xd29b42)
  box(x+1.8,-7.65,D+10.65,1.85,1.95,1.96,white)
  box(x+1.81,-7.65,D+11.01,1.92,2.03,.82,windowBlue)
  rod([x-.76,-8.7,D+10],[x+19,-4.75,D+4],1.1,gold,4,0,.34)
  for(const s of [-1,1]){
   rod([x-1,-8.7+s,D+10],[x-3,-8.7+s*.4,D+15.2],.16,steel)
   rod([x-3,-8.7+s*.4,D+15.2],[x+18.75,-4.75+s*.34,D+4.18],.064,black,4)
  }
  box(x-3,-8.7,D+15.32,.44,1,.26,orange,2)
  rod([x+17.6,-4.8,D+1.43],[x+18.3,-4.8,D+4],.26,white,6)
 }
 // The ramp joins the vehicle deck to the quay at its sampled height.
 if(landing!=null){
 const foot=landing+.18
 function span(u,v,z,w,c){
  const j=v-10,t=foot-D
  const p=x=>[u+x,10,D+z]
  const q=x=>[u+x,10+j,foot+z]
  face(p(-w),p(w),q(w),q(-w),c)
  face(p(-w),q(-w),[u-w,v,foot+z-.38],[u-w,10,D+z-.38],iron)
  face(q(w),p(w),[u+w,10,D+z-.38],[u+w,v,foot+z-.38],iron)
 }
 span(R,33,.13,7.36,0x657173)
 for(let j=0;j<14;j++){
  const v=11.2+j*1.52,z=D+.158+(foot-D)*(v-10)/23
  box(R,v,z,13.61,.14,.12,0x465152)
 }
 for(const s of [-1,1]){
  const u=R+7*s
  span(u,33,.24,.27,gold)
  rod([u,10,D+1.45],[u,33,foot+1.45],.14,white)
  for(let j=0;j<=5;j++){
   const t=j/5,y=10+t*23,z=D+(foot-D)*t
   box(u,y,z+.84,.2,.24,1.51,steel)
   box(u,y,z+1.64,.25,.25,.29,j?lamp:orange,1.85)
  }
 }
 for(const [x,y,a,b] of [[-75,10,-86,32],[56,10,75,31],[-31,12,-16,29]]){
  rod([x,y,D+.68],[a,b,foot+.34],.093,rope)
 }
 }else{
  box(R,11.98,D+2.35,14.7,.67,4.7,hull)
  for(let i=-6;i<=6;i+=2)box(R+i,12.37,D+2.4,.15,.28,4.62,iron)
 }
 // The protected deckhouse has a separate collider and damage shading.
 const h=house.box,pole=house.rod
 h(C,0,D+5.86,20.85,18.93,11.72,white)
 h(C+1.5,0,D+12.71,17.9,16.68,2.2,0xe3e4db)
 for(const s of [-1,1]){
  for(let j=0;j<3;j++){
   const z=D+2.36+3.16*j
   h(C,s*9.58,z+.98,21.5,.57,.23,mist)
   for(let i=-4;i<=4;i++){
    const on=(i*7+17*j+100+s)%5<2
    h(C+i*2.13,s*9.495,z,1.2,.17,1.01,on?lamp:windowBlue,on?1.64:0)
   }
   for(let t=-3;t<=3;t++)h(C+10.437*s,t*2.4,z,.15,1.4,.94,t===j?lamp:windowBlue,t===j?1.33:0)
  }
  h(C,s*9.73,D+11.76,21.5,.79,.27,iron)
  // Enclosed rescue craft on davits.
  for(let i of [-2.7,2.7])pole([C+i,9.4*s,D+3.9],[C+i,10.99*s,D+6.6],.12,steel)
  pole([C-4,s*10.54,D+5.25],[C+3.8,s*10.54,D+5.25],1.04,orange,10,0,.84)
  h(C,s*10.62,D+5.88,2.68,1.27,.64,white)
 }
 h(C+5.3,0,D+14.28,8.1,24.3,.45,iron)
 h(C+5.3,0,D+15.8,7.88,23.91,2.7,white)
 h(C+5.3,0,D+16.07,8.13,24.08,1.48,windowBlue)
 for(let i=-7;i<=7;i++)h(C+9.41,i*1.52,D+16.17,.16,1.11,1.16,i%4?0x1f392f:lamp,i%4?0:1.55)
 h(C+5.3,0,D+17.31,8.72,24.6,.47,white)
 h(C-4.9,-2,D+15.21,6.07,6.76,5.1,navy)
 h(C-4.9,-2,D+17.31,6.14,6.87,1.29,oxide)
 for(let j=0;j<3;j++)pole([C-4.9,-4+2*j,D+17.4],[C-4.9,-4+2*j,D+18.5],.69,black,9)
 pole([C+4,0,D+17.3],[C+4,0,D+29],.39,white,6,0,.12)
 for(let i of [20,23,26])h(C+4,0,D+i,.31,12-(i-20),.22,white)
 for(let s of [-1,1]){
  pole([C+4,s*6,D+17.5],[C+4,0,D+26],.08,steel,4)
  pole([C+4,s*8.6,D+17.4],[C+4,s*8.6,D+19.6],.72,white,9,0,.52)
  h(C+7.5,s*11.84,D+17.82,.38,.38,.51,s<0?0x1bff9a:0xeb3d2e,4.1)
 }
 h(C+4,0,D+29.23,.38,.42,.55,red,4.8)
 return [body.geometry(),house.geometry()]
}

// A torn sheet-metal transfer gallery. Three distinct silhouettes, each
// with its own heat signature and a buckled, unlit state after a hit.
function gallery(j){
 const {box,rod,face,geometry}=kit()
 const paint=[0x865447,0x646e6a,0x807045][j],ash=0x332929
 box(0,0,.37,15,12,1,iron)
 for(let i=0;i<6;i++)box(0,3.8-i*1.52,1,15,.25,.24,black)
 for(const s of [-1,1]){
  box(s*6.15,0,2.4,1.25,10,4.1,paint)
  box(0,4*s,5.6,14.4,.8,1,iron)
  box(s*5,0,5.75,1,10.6,1.15,paint)
  for(const u of [-5,5]){
   box(u,s*5,3.05,.46,.38,6.45,steel)
   box(u,5.12*s,4.74,.44,.68,.87,orange,3.4)
   if(j===0)rod([u,s*5,6.32],[.55*u,0,8.75],.19,black)
  }
  for(let i=0;i<4;i++){
   const k=i===j?-.33:.045
   const x=-4.5+3*i
   const v=1.36+(i+j)%3*.48
   face([x-1.42,v*s,6.5],[x+1.4,v*s,6.6+k],[x+1.39,5.34*s,5.93],[x-1.4,5.38*s,6],paint)
  }
 }
 if(j===2){
  rod([-5,2,0],[-5,2,9],1.27,steel,10)
  box(-5,2,9.34,2,2,.69,oxide)
 }
 for(let i=0;i<18;i++){
  const t=i*2.39,k=i%5
  const x=cos(t)*(2.2+k*.55),y=sin(t)*(2+k*.41)
  const h=2+((i*3+j)%7)*.4
  rod([x,y,.78],[x+.28*sin(i),y+.22*cos(t),h],1.3,i%4?ash:0x682e19,5,0,.55)
  box(x,y,h,.42,.45,.4,0xff6532,i%3?1.64:3)
 }
 rod([5.82,-2,2],[5.82,-2,9+j],.13,steel)
 rod([5.82,-2,8.4+j],[6.68,-2,8.7+j],.27,iron,7,0,.71)
 return geometry()
}
// Exposed vent in a fractured foundation. Everything from the cracked
// apron to the hot throat fits in one static geometry, like a gallery.
function vent(j){
 const {face,tri,rod,box,geometry}=kit()
 const N=17,turn=PI*2/N,crust=[0x554842,0x453e40,0x333139,0x686059]
 const ring=(r,k,z,skew,phase)=>Array.from({length:N},(_,i)=>{
  const a=turn*i,d=r+sin(i*2.7+j)*k+sin(i*4.86+phase)*k*.47
  return [cos(a)*d,sin(a)*d*.89,z+skew*sin(6.7*i+phase)+.42*skew*sin(i*3.86+j)]
 })
 const toe=ring(8.65,.72,-1.03,.18,4),crack=ring(6.25,.78,.64,.31,6)
 const lip=ring(3.83,.41,2.95,1.26,j*3),core=ring(2.42,.34,1.64,.35,j)
 const throat=ring(2.07,.15,1.48,.3,4)
 for(let i=0;i<N;i++){
  const n=(i+1)%N,h=(i+j)%4
  face(toe[i],toe[n],crack[n],crack[i],0x383033)
  face(crack[i],crack[n],lip[n],lip[i],crust[h])
  face(lip[i],lip[n],core[n],core[i],i%3?0x402022:0x341e20,.26)
  face(core[i],core[n],throat[n],throat[i],i%4?0xf3793c:0xda3824,.97)
  tri(throat[i],throat[n],[0,0,.68],0x53150c,.57)
  const a=turn*i,x=cos(a),y=sin(a)
  if(i%2!==j%2){
   const b=[4.4*x,4*y,1.78],t=[5.62*x+.23*y,5.04*y-.26*x,4.15+1.6*sin(i*3.3+j)]
   rod(b,t,.92,0x402f2c,5,0,.19)
   rod(lip[i],t,.16,0xba532a,5,.34,.037)
   rod(crack[i],[x*8.46,y*7.67,.28],.33,0x513638,5,0,.04)
  }else{
   rod([4.86*x,4.81*y,.31],[5.53*x,5.36*y,1.63],.73,crust[(h+1)%4],5,0,.42)
   box(6.23*x,5.72*y,.31,2,.97,.72,i%4?0x807777:0x615855,0,a+1.17)
  }
  if(h===1){
   rod([2.9*x,2.75*y,.9],[3.32*x,3.04*y,2.7],.52,0xac3f22,6,.64,.36)
   rod([3.32*x,3.04*y,2.68],[3.31*x,3.05*y,2.86],.31,0xff9a41,6,1.2,.11)
  }
 }
 return geometry()
}
// A field kitchen at the school and a separate control point at each
// entrance to the port. One draw per group, including railings and lights.
// Convert local coordinates to the position's frame while baking vertices.
function works(game,section){
 const {index,x,y,a,items}=section
 const base=kit(),floor=game.world.floor
 const z=section.z=floor(x,y)
 const cream=0xc4b99e,army=0x5c6952,canvas=0x758464,dark=0x313f38,coal=0x262b2c,brass=0xc99242
 const yellow=0xf5c240,snow=0xd8e2e5,blue=0x237ebd
 for(const part of items){
  const {kind,u,v,r,w,h}=part
  const c=cos(r),s=sin(r)
  const ground=part.z=floor(part.x,part.y)
  base.ground(ground-z)
  const p=(i,j,k)=>[u+c*i-s*j,v+c*j+s*i,k+ground-z]
  const box=(i,j,k,W,D,H,paint,value=0,turn=0)=>base.box(...p(i,j,k),W,D,H,paint,value,r+turn)
  const rod=(a,b,d,col,n=5,light=0,r2=d)=>base.rod(p(...a),p(...b),d,col,n,light,r2)
  const face=(a,b,c,d,paint,em=0)=>base.face(p(...a),p(...b),p(...c),p(...d),paint,em)
  function lampHead(i,j,k,w=1){
   box(i,j,k,w,.46,.54,coal)
   box(i,j-.246,k,w*.9,.12,.43,ice,3.8)
   box(i,j,k+.295,w*.77,.23,.09,ice,1.3)
  }
  function star(i,j,k,size){
   // White ambulance cross on a cobalt panel.
   box(i,j,k,size,size,.09,blue)
   box(i,j,k+.064,size*.77,size*.22,.06,white)
   box(i,j,k+.098,size*.22,size*.77,.04,white)
  }
  if(G.stagedProp?.(base.texel,part,p,box,section))continue
  if(kind==='wagon'){
   // A stationary cut of wagons, coupled along one surveyed track.
   const k=Number(section.name.slice(-1))||1
   const color=[0x74746b,0x864334,0x345868,0x8c543c][k%4]
   for(const i of [-5.7,-4.05,4.05,5.7]){
    rod([i,-1,.52],[i,1,.52],.13,coal)
    for(const j of [-.77,.77])rod([i,j-.13,.56],[i,j+.13,.56],.46,black,7)
   }
   box(0,0,1.08,15.46,2.88,.5,iron)
   box(0,0,2.45,14.5,3.04,2.57,color)
   for(const side of [-1,1]){
    for(let i=-6;i<=6;i+=2)box(i,side*1.555,2.45,.14,.12,2.63,iron)
    box(-4,side*1.62,2.64,.76,.08,.51,white)
    box(7.5*side,0,1.18,1.19,.25,.25,black)
   }
   box(0,0,3.82,14.85,3.21,.34,mist)
   box(0,0,4.05,14.81,2.88,.17,snow)
   for(const i of [-5.5,-1.7,2.2,5.7])box(i,0,4.16,.11,3.1,.13,steel)
  }else if(kind==='medic'||kind==='van'||kind==='bus'){
   const bus=kind==='bus',medic=kind==='medic'
   const livery=bus?0x2a8589:medic?0xd2c94b:0xd9e1d3
   const length=w/(bus?6.74:6.42),width=h/(bus?2.45:2.324)
   const body=G.parkedBody(kind==='van'?'supply':kind)
   base.park(body,(i,j,k)=>p(i*length,j*width,k),livery)
   for(const side of [-1,1]){
    box(w*.49,side*h*.36,1.04,.186,.39,.188,lamp,2.1)
    box(-w*.495,side*h*.424,1.184,.154,.193,.569,red,.92)
    if(!bus)box(.87*length,.668*side*width,3,.48,.64,.188,medic?0x3695ff:orange,1.86)
   }
   if(bus)box(w*.497,0,2.624,.13,1.091,.15,yellow,1.34)
  }else if(kind==='wall'){

   const n=Math.max(2,round(w/1.94)),span=w/n
   for(let j=0;j<n;j++){
    const i=span*(j-(n-1)*.5),t=j%5===1?1.64:1.55
    box(i,0,.49,span-.044,h,2.1,j%2?0xa89876:cream)
    box(i,0,t,span-.08,h-.09,.21,snow)
    box(i+span*.43,0,.87,.084,h+.065,1.52,rope)
    if(!j||j===n-1){
     box(i,0,1.12,span+.036,h+.06,.36,orange)
     box(i,0,1.85,.35,.29,.26,lamp,2.5)
    }
   }
  }else if(kind==='ward'){
   // Inflatable arched intake tent with ribbing and a lit vestibule.
   const cross=[[-3.5,-.74],[-3.5,2.5],[-2.38,4.1],[-1.45,4.59],[1.45,4.59],[2.38,4.1],[3.5,2.5],[3.5,-.74]]
   for(let j=1;j<cross.length;j++){
    const a=cross[j-1],b=cross[j]
    face([-6,...a],[6,...a],[6,...b],[-6,...b],j===4?snow:j%2?canvas:0xbfc7b8)
    for(const i of [-5.98,-3,3,5.98])rod([i,...a],[i,...b],.11,dark,4)
   }
   for(const sign of [-1,1]){
    base.close(cross.map(v=>p(sign*6,...v)),army)
    box(sign*6.04,0,1.3,.22,2.36,2.8,coal)
    box(sign*6.08,0,1.73,.19,1.88,1.5,lamp,.69)
    for(const i of [-4.6,-1.3,1.3,4.6])box(i,3.52*sign,1.72,1.39,.14,.8,lamp,.9)
    box(0,3.53*sign,.44,11.9,.12,.32,blue)
   }
   star(0,0,4.67,3.95)
  }else if(kind==='tower'){
   for(const i of [-1.6,1.6])for(const j of [-1.55,1.55]){
    box(i,j,2.72,.34,.34,7.36,army)
    rod([i,j,.14],[-i,j,5.25],.087,steel,4)
    rod([i,j,.14],[i,-j,5.25],.086,dark,4)
   }
   box(0,0,5.2,4,3.9,.66,dark)
   box(0,0,5.96,3.62,3.64,1,army)
   box(0,0,6.98,3.44,3.45,1.08,windowBlue)
   for(let j of [-1,1]){
    box(0,j*1.77,7.02,2.9,.08,.51,lamp,.47)
    box(j*1.76,0,7.02,.08,2.72,.49,lamp,.52)
    box(j*1.56,0,6.97,.16,3.69,1.22,iron)
   }
   box(0,0,7.67,4.35,4.21,.38,coal)
   box(0,0,7.89,4.28,4.15,.17,snow)
   box(0,0,8.05,1,4.13,.14,index===0?orange:index===1?blue:brass)
   rod([1.54,1.45,7.86],[1.54,1.45,10.22],.069,black)
   box(1.54,1.45,10.27,.27,.25,.28,red,4)
   lampHead(0,-2.05,6.12,1.68)
  }else if(kind==='signal'){
   rod([0,0,-.8],[0,0,11.6],.21,steel,6,0,.105)
   for(let i=0;i<3;i++)rod([cos(i*2.094),sin(i*2.094),0],[0,0,4],.089,dark,4)
   box(0,0,11,3.82,.33,.32,steel)
   for(const i of [-1.36,0,1.36])lampHead(i,0,11.31)
   box(0,0,12.12,.28,.26,.45,orange,3)
  }else if(kind==='power'){
   box(0,0,.35,w,h+.14,1.41,dark)
   box(0,0,1.57,w-.18,h,1.6,brass)
   box(0,0,2.43,w+.06,h+.07,.23,coal)
   for(let i=0;i<7;i++)box(i*.56-2.65,0,2.57,.24,h*.84,.12,steel)
   rod([2.4,-.79,1.5],[2.4,-.79,3.88],.18,iron)
   box(1.84,-1.52,1.56,1.3,.13,.52,lamp,.7)
  }else if(kind==='stores'){
   for(let j of [-1,1]){
    box(-1.5,j,1.01,4.8,1.92,2.93,army)
    box(-1.5,j,2.53,4.87,1.91,.27,j===1?snow:canvas)
    for(let i of [-3,.09])box(i,j,2.59,.18,2, .29,coal)
   }
   for(let i of [1.84,3.25])for(let j of [-1,1]){
    box(i,j,.4,1.33,1.82,1.83,0x966d42)
    box(i,j,1.38,1.35,1.86,.13,cream)
    box(i,j,1.49,.22,1.86,.1,iron)
   }
  }else{
   const radio=kind==='comms'
   box(0,0,.35,w+.05,h+.28,1.93,coal)
   box(0,0,2.15,w,h,2.48,radio?army:0xc9c9ae)
   box(0,0,3.46,w+.28,h+.21,.26,steel)
   box(0,0,3.63,w+.24,h+.18,.13,snow)
   for(const j of [-1,1]){
    for(let i of [-2.7,-.9,.9])box(i,j*2.03,2.2,1.27,.14,1.08,lamp,.64)
    box(0,j*2.04,1.18,8,.13,.34,radio?yellow:orange)
   }
   box(2.84,-2.18,1.32,1.44,.27,2.61,dark)
   lampHead(2.84,-2.21,2.99)
   if(radio){
    rod([-2.1,.24,3.7],[-2.1,.24,6.8],.12,iron)
    rod([-2.1,.24,5.31],[-1.61,.62,6.38],.32,mist,10,0,1.54)
    rod([-1.61,.62,6.38],[-1.15,.94,7.34],.075,iron)
    box(2,0,4.14,2.38,1.85,.92,dark)
    for(const i of [1.35,2.3])rod([i,0,4.49],[i,0,4.76],.41,iron,7)
   }else star(0,0,3.76,3.39)
  }
 }
 return base.geometry()
}
const round=Math.round
// A soft contact footprint per item, combined in one draw for the whole
// site. It sits on the local street, independently of the collapsing roof.
// Vehicles use a tighter, darker patch under the chassis.
function contactGeometry(stations,floor){
 const pos=[],uv=[],size=[],idx=[]
 for(const q of stations)for(const p of q.items){
  const wheels=['medic','van','bus','wagon'].includes(p.kind)
  const a=p.w*(wheels?.48:.50),b=p.h*(wheels?.42:.50)
  const reach=wheels?.87:Math.min(1.7,.52+.19*b),width=a+reach,depth=b+reach
  const head=pos.length/3
  for(const [u,v] of [[-width,-depth],[width,-depth],[width,depth],[-width,depth]]){
   const x=p.x+p.cos*u-p.sin*v,y=p.y+p.sin*u+p.cos*v
   pos.push(x,y,floor(x,y)+.095)
   uv.push(u,v);size.push(a,b,reach,wheels?.62:p.kind==='signal'?.21:.38)
  }
  idx.push(head,head+1,head+2,head,head+2,head+3)
 }
 const shape=new T.BufferGeometry()
 shape.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 shape.setAttribute('foot',new T.Float32BufferAttribute(size,4))
 shape.setIndex(idx)
 return shape
}
function contacts(){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:`attribute vec4 foot;varying vec4 shape;varying vec2 point;
   void main(){
    shape=foot;point=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec4 shape;varying vec2 point;
   void main(){
    vec2 d=abs(point)-shape.xy;
    float margin=length(max(d,vec2(0.)))+min(0.,max(d.x,d.y));
    float ao=1.-smoothstep(-.47*shape.z,shape.z,margin);
    gl_FragColor=vec4(.008,.015,.022,shape.w*ao);
   }`})
}
function scenery(game,{ship,d,nests,pier,berth,ending=false}){
 const {scene,solar}=game.env
 const root=new T.Group(),pickable=[],raycast=new T.Raycaster(),hits=[]
 root.name='Nightfall / '+d.id
 scene.add(root)
 const materials=new Set(),geometries=new Set()
 const mode={value:0}
 function surface(skin){
  const m=new T.ShaderMaterial({side:T.DoubleSide,defines:skin?{STAGED_SKIN:1}:{},
   uniforms:{skin:{value:skin},sunlight:solar||{value:new V(.3,.4,.7)},mode,damage:{value:0},blink:{value:1}},
   vertexShader:`
    attribute vec3 color;
    attribute float lit;
    uniform vec3 sunlight;
    uniform float damage,blink;
    varying vec3 base;
    varying float heat;
    varying vec2 skinUV;varying float light,snow;
    void main(){
     vec3 n=normalize(mat3(modelMatrix)*normal);
     float sun=max(0.,dot(n,sunlight));
     float day=smoothstep(-.19,.39,sunlight.z);
     float bounce=mix(.66,1.,.5+.5*n.z);
     float deck=max(n.z,0.);
     float glow=lit*blink*(1.-smoothstep(.2,.8,damage));
     #ifdef STAGED_SKIN
      skinUV=uv;light=bounce*mix(.127,.59,day)+sun*day*.56;snow=.14*deck;
     #endif
     vec3 paint=mix(color,vec3(.69,.75,.81),.14*deck);
     base=paint*(bounce*mix(.127,.59,day)+sun*day*.56)*(1.-damage*.86)+color*glow;
     base+=vec3(.008,.015,.022)*(1.-day);
     heat=min(.88,glow*.23+.065);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    uniform float mode;
    varying vec3 base;
    varying float heat;
    #ifdef STAGED_SKIN
     uniform sampler2D skin;varying vec2 skinUV;varying float light,snow;uniform float damage;
    #endif
    void main(){vec3 tone=base;
    #ifdef STAGED_SKIN
     if(skinUV.x>-.5)tone+=(mix(texture2D(skin,skinUV).rgb,vec3(.69,.75,.81),snow)-mix(vec3(1.),vec3(.69,.75,.81),snow))*light*(1.-damage*.86);
    #endif
    gl_FragColor=vec4(tone,mode>.5&&mode<2.5?1.-heat:1.);}`})
  return m
 }
 function add(geo,x,y,z,yaw=0,solid=true,paint=surface(geo.userData.skin)){
  const m=new T.Mesh(geo,paint)
  materials.add(paint)
  geometries.add(geo)
  m.position.set(x,y,z);m.rotation.z=yaw
  m.castShadow=true;m.receiveShadow=true
  root.add(m);if(solid)pickable.push(m)
  return m
 }
 let vessel,bridge
 if(ship){
  const opts={berth,landing:ending?null:game.site.landing-game.site.draft}
  const [a,b]=freighter(opts)
  const {x,y,yaw}=berth
  const level=ending?game.env.waterZ(x):game.site.draft
  vessel=add(a,x,y,level,yaw);bridge=add(b,x,y,level,yaw)
  vessel.name='M/V Aava  /  158 m';bridge.name='Aava deckhouse'
 }
 // Most nests are below street level. A patch follows the ground so
 // there is no silhouette, pickable air or telltale shadow in daylight.
 // Authored, exposed transfer galleries keep their ordinary materials.
 function signature(g,j){
  const geo=new T.PlaneGeometry(12,12,5,5),pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
   const x=g.p.x+pos.getX(i),y=g.p.y+pos.getY(i)
   pos.setZ(i,game.world.floor(x,y)-g.ground+.28)
  }
  const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
   uniforms:{beat:{value:0},phase:{value:j*1.6+g.p.x*.031}},
   vertexShader:`varying vec2 siteUV;
    void main(){siteUV=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float beat,phase;
    varying vec2 siteUV;
    void main(){
     vec2 q=siteUV*vec2(1.04,1.27);
     float a=atan(q.y,q.x)+phase;
     float r=length(q)+.055*sin(3.*a)+.04*sin(8.*a)+.025*cos(13.*a);
     float rim=1.-smoothstep(.013,.15,abs(r-.47));
     float core=1.-smoothstep(.1,.45,r);
     float fleck=.67+.33*sin(9.*a+sin(7.*a));
     float pulse=(rim*fleck+.38*core)*beat;
     float outer=1.-smoothstep(.49,.81,r);
     gl_FragColor=vec4(vec3(.008+min(.58,pulse)),outer*(.145+.37*pulse));
    }`})
  const m=new T.Mesh(geo,mat)
  m.position.set(g.p.x,g.p.y,g.ground);m.visible=false
  materials.add(mat);geometries.add(geo);root.add(m)
  return m
 }
 for(const [j,g] of nests.entries()){
  g.mesh=add(g.vent?vent(j):gallery(j),g.p.x,g.p.y,g.buried?g.ground:g.p.z-3.3,g.yaw,!g.buried)
  g.mesh.userData.gallery=g;g.mesh.name=g.name
  if(g.buried){
   g.mesh.visible=false;g.mesh.castShadow=false
   g.seam=signature(g,j)
  }
  g.sink=0
 }
 const stations=ending?[]:game.site.forts||[]
 for(const q of stations){
  const geo=works(game,q)
  q.mesh=add(geo,q.x,q.y,q.z,q.a,true,G.stagedField(game.env,mode,undefined,G.stagedAtlas()))
  q.mesh.name=q.name
  q.mesh.userData.post=q
 }
 let contact
 if(stations.length){
  contact=add(contactGeometry(stations,game.world.floor),0,0,0,0,false,contacts())
  contact.name='Field contact shadows';contact.castShadow=false;contact.receiveShadow=false
  game.env.renderer.shadowMap.needsUpdate=true
 }
 function impact(hit,i){
  if(!stations.length)return
  let lost=false
  for(const q of stations){
   if(q.hp<=0)continue
   const range=[2,6.8,17][i]
   let nearest=Infinity
   for(const p of q.items){
    const x=hit.p.x-p.x,y=hit.p.y-p.y
    const dist=hypot(max(0,Math.abs(x*p.cos+y*p.sin)-p.w*.5),
     max(0,Math.abs(y*p.cos-x*p.sin)-p.h*.5),max(0,Math.abs(hit.p.z-p.z-2.8)-3))
    if(dist<nearest)nearest=dist
   }
   if(nearest>=range&&hit.post!==q)continue
   const direct=hit.post===q||nearest<1.6
   q.hp=max(0,q.hp-[.052,.39,1.15][i]*(direct?1:.73*(1-nearest/range)))
   if(q.hp>0)continue
   lost=true
   const s=game.swarm.shelters[q.index]
   if(d.post&&s.shield){s.shield--;game.notice(q.name+' down   /   Perimeter breached',2.45)}
   const p=new V(q.x,q.y,q.z+1)
   game.fx.collapse(p);game.fx.ignite(p,1.55,9,'post-'+q.name)
   game.groundSound(p,'fracture','building_partial',game.pan(p))
  }
  if(lost)game.swarm.nav.refresh()
 }
 root.updateMatrixWorld(true)
 function tick(dt){
  mode.value=game.chase?0:game.sensor
  if(contact)contact.visible=!mode.value
  for(const q of stations){
   const m=q.mesh,sh=game.swarm.shelters[q.index]
   const u=m.material.userData.field
   u.damage.value=max(1-q.hp,sh.left?0:.93)
   u.blink.value=.91+.09*sin(2.5*game.t+q.x)
   if(q.hp<=0&&q.fall<1){
    q.fall=min(1,q.fall+dt*1.52)
    const t=q.fall*q.fall
    m.scale.z=1-.876*t;m.scale.y=1+.1*t
    m.rotation.x=t*.022
    m.updateMatrixWorld()
    if(t===1)game.env.renderer.shadowMap.needsUpdate=true
   }
  }
  if(bridge){
   const s=game.swarm.shelters[0]
   bridge.material.uniforms.damage.value=s.loss
   vessel.material.uniforms.blink.value=.91+.09*cos(game.t*1.5)
  }
  for(const [k,g] of nests.entries()){
   const m=g.mesh
   if(g.buried){
    m.visible=g.broken===true
    const seam=g.seam
    seam.visible=!m.visible&&!g.cover&&mode.value===3&&!game.airView?.active
    if(seam.visible){
     const beat=.5+.5*cos(game.t*2.35+seam.material.uniforms.phase.value)
     seam.material.uniforms.beat.value=.07+.84*beat*beat+g.flash*.48
    }
    if(!m.visible)continue
   }
   if(m.material.uniforms.damage.value!==1)m.material.uniforms.damage.value=(1-g.hp)*.79
   m.material.uniforms.blink.value=.76+.26*sin(2.3*game.t+4*k)+1.2*g.flash
   if(g.hp<=0&&g.sink<1){
    g.sink=min(1,g.sink+dt*1.3)
    const t=g.sink*g.sink
    if(g.buried)m.scale.set(.74+t*.26,.71+t*.29,.49-.37*t)
    else{m.scale.z=1-.91*t;m.scale.y=1+.22*t}
    m.rotation.x=.066*t*(k%2?1:-1)
    if(t===1){m.material.uniforms.damage.value=1;game.env.renderer.shadowMap.needsUpdate=true}
    m.updateMatrixWorld()
   }
  }
 }
 function intercept(ray,surface){
  raycast.ray.copy(ray)
  raycast.far=surface?ray.origin.distanceTo(surface.p):Infinity
  hits.length=0;raycast.intersectObjects(pickable,false,hits)
  const top=hits[0]
  if(!top)return surface
  const m=top.object
  return {p:top.point,n:top.face.normal.clone().transformDirection(m.matrixWorld),
   post:m.userData.post,gallery:m.userData.gallery,id:m===bridge?'aava':null,loose:true,layer:m===bridge||m===vessel?'ship':'installation'}
 }
 function dispose(){
  root.removeFromParent()
  for(const a of materials)a.dispose()
  for(const g of geometries)g.dispose()
  game.env.renderer.shadowMap.needsUpdate=true
 }
 return {tick,dispose,intercept,vessel,bridge,impact}
}
// Outbound along the dredged channel north of the grain terminal. The
// artist's camera follows the beam while the pilot takes her out at dawn.
// The fairway exists only during Aava's departure. Build one strip of
// irregular fractured slabs in sea coordinates. Their local offsets tilt
// outwards as the bow reaches them, then bob and drift into the wake.
// No per-frame instance uploads, rigid bodies or changes to the city ice.
function iceSlabs(travel,elapsed){
 let seed=2178
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pos=[],anchor=[],tone=[]
 function plate(x,y,r,bank){
  const count=4+Math.floor(rand()*4),a=rand()*6.28,n=rand()
  const deep=.24+r*(.08+rand()*.1),stretch=.63+rand()*.49
  const rim=[]
  for(let i=0;i<count;i++){
   const k=a+(i+rand()*.32)*PI*2/count,d=r*(.67+rand()*.44)
   rim.push([cos(k)*d,sin(k)*d*stretch,.03+rand()*.085])
  }
  const add=(p,c)=>{pos.push(...p);anchor.push(x,y,bank,n);tone.push(c)}
  const base=.63+.31*rand()
  for(let i=0;i<count;i++){
   const p=rim[i],q=rim[(i+1)%count],c=.22+rand()*.16
   const b=[p[0],p[1],-deep],d=[q[0],q[1],-deep]
   add([0,0,.06],base);add(p,base+.075);add(q,base+.075)
   add(p,c);add(b,c*.44);add(q,c);add(q,c);add(b,c*.44);add(d,c*.44)
  }
 }
 for(const s of [-1,1]){
  for(let u=-272;u<312;){
   const r=1.6+rand()*2.9
   plate(u,s*(10+rand()*5.4),r,1)
   u+=r*(1.1+rand()*1.23)
  }
  for(let u=-246;u<310;){
   const r=.54+rand()*1.86
   plate(u,s*(.42+rand()*9.7),r,0)
   u+=r*(1.25+rand()*2.3)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('anchor',new T.Float32BufferAttribute(anchor,4))
 geo.setAttribute('tone',new T.Float32BufferAttribute(tone,1))
 const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,uniforms:{travel,elapsed},
 vertexShader:`
  uniform float travel,elapsed;
  attribute vec4 anchor;
  attribute float tone;
  varying vec4 paint;
  void main(){
   float along=anchor.x-travel, side=sign(anchor.y), r=abs(anchor.y), bank=anchor.z, n=anchor.w;
   float passed=81.-along-.059*r*r+n*2.;
   if(passed<0.||along< -272.){gl_Position=vec4(3.,3.,3.,1.);return;}
   float push=1.-exp(-passed*(.116+.09*n));
   float surge=smoothstep(.0,4.2,passed)*exp(-.074*passed);
   float trail=smoothstep(0.,118.,-along-75.);
   float radius=mix(r,12.5+bank*4.3+(n-.38)*5.1,push);
   radius+=surge*3.1+trail*(bank>0.?3.7:-10.*n);
   float yaw=(n-.5)*(push*2.7+trail*3.);
   float roll=side*(surge*(.75+1.12*n)+.09*sin(2.3*elapsed+anchor.x)+(.5-n)*.32);
   vec3 p=position;
   p.xy=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*p.xy;
   p.yz=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p.yz;
   p.x+=along+surge*(n-.5)*3.;
   p.y+=side*radius;
   p.z+=-.68+smoothstep(.0,2.4,passed)*(.81+.22*n)+surge*(.64+n*1.65)+.076*sin(elapsed*1.45+n*36.);
   float value=tone*(.72+surge*.38-trail*.13);
   vec3 shade=mix(vec3(.026,.068,.107),vec3(.39,.55,.72),value*value);
   shade+=vec3(.68,.42,.18)*max(0.,p.z-.14)*tone*.21;
   paint=vec4(shade,smoothstep(0.,1.8,passed)*smoothstep(-270.,-183.,along));
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,
 fragmentShader:`
  varying vec4 paint;
  void main(){gl_FragColor=paint;}`})
 const floes=new T.Mesh(geo,mat)
 floes.name='Aava / pressure ice';floes.frustumCulled=false;floes.renderOrder=4
 return floes
}
// Sheet cracks and churn share the slabs' world-anchored coordinates.
function iceLead(){
 const geo=new T.PlaneGeometry(420,76)
 geo.translate(-104,0,0)
 const travel={value:0},elapsed={value:0}
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{travel,elapsed},
 vertexShader:`
  varying vec2 uv0;
  void main(){
   uv0=position.xy;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
 fragmentShader:`
  varying vec2 uv0;
  uniform float travel,elapsed;
  float hash(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  // Fractures propagate into the sheet ahead of the wedge. Use the
  // difference between the two nearest cells to keep each fracture fixed.
  float fracture(vec2 p){
   vec2 cell=floor(p),f=fract(p);
   float a=4.,b=4.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 k=vec2(float(i),float(j)),g=cell+k;
    vec2 h=k+.12+.76*vec2(hash(g),hash(g+17.))-f;
    float q=dot(h,h);
    b=min(b,max(a,q));a=min(a,q);
   }
   return 1.-smoothstep(.015,.092,b-a);
  }
  void main(){
   float ahead=81.-uv0.x;
   float astern=max(0.,-uv0.x-76.);
   vec2 sea=uv0+vec2(travel,0.);
   float body=min(15.6,sqrt(max(0.,ahead))*3.96)+min(5.,astern*.041);
   float d=body-abs(uv0.y);
   if(d< -19.||ahead< -21.)discard;
   float edge=noise(sea*.35)*2.1+noise(sea*.095)*3.54-2.44;
   float ice=d+edge;
   float a=smoothstep(-.7,1.1,ice)*smoothstep(-2.,.7,ahead)*smoothstep(-314.,-162.,uv0.x);
   float bow=1.-smoothstep(5.,36.,ahead);
   vec2 flow=vec2(uv0.x+.72*travel,uv0.y);
   float spray=noise(flow*vec2(.36,1.44));
   float ripple=noise(flow*vec2(.19,.62)+elapsed*.093);
   float swell=.14+.72*noise(sea*vec2(.072,.35));
   float wash=(1.-smoothstep(0.,107.,abs(uv0.x+83.)))*(1.-smoothstep(1.,8.,abs(abs(uv0.y)-3.4)));
   float foam=smoothstep(.22,.91,spray*.61+ripple*.4+wash*.27);
   vec3 water=mix(vec3(.002,.011,.024),vec3(.014,.049,.075),swell);
   water=mix(water,vec3(.19,.262,.315),foam*(.83*wash+.09+.44*bow));
   float crust=1.-smoothstep(.11,3.8,abs(ice));
   vec2 p=sea*.91;
   vec2 q=abs(fract(p)-.5);
   float chips=smoothstep(.42,.58,hash(floor(p))-.61*max(q.x,q.y)-.41*q.y);
   water=mix(water,vec3(.41,.57,.68),min(.98,crust*(.24+.54*spray)+chips*(.23+.46*crust)));
   if(a<.99&&ice<2.2&&uv0.x> -205.){
    float limit=length(vec2(max(0.,-ahead),max(0.,-ice)));
    float extent=1.-smoothstep(1.,8.+bow*12.,limit);
    float line=fracture(sea*.132+edge*.029)*extent*(1.-a)*smoothstep(-205.,-126.,uv0.x);
    water=mix(water,vec3(.004,.012,.029),line);
    a=max(a,line*.94);
   }
   gl_FragColor=vec4(water,a);
  }`})
 const ribbon=new T.Mesh(geo,mat)
 ribbon.name='Aava / broken lead';ribbon.renderOrder=3
 const floes=iceSlabs(travel,elapsed)
 ribbon.add(floes)
 return {ribbon,travel,elapsed,dispose(){
  floes.geometry.dispose();floes.material.dispose();geo.dispose();mat.dispose()
 }}
}
function departure(game){
 const {env}=game,{scene,camera,target}=env
 const berth={...G.special.berth,x:-4285,y:979,yaw:174.5*PI/180}
 const {x,y,yaw}=berth
 const hull=scenery(game,{ship:true,d:{id:'outbound'},nests:[],berth,ending:true})
 const {vessel,bridge}=hull
 const wave=iceLead()
 const lastWeather=game.isTitle
 game.shipAmount=game.shake=game.sensor=0
 game.chase=false;game.fx.clear();game.fx.snow(0);game.air.set('Clear')
 env.weather('2026-02-21',498,'Clear',100)
 env.renderer.shadowMap.needsUpdate=true
 scene.add(wave.ribbon)
 wave.ribbon.rotation.z=yaw
 const dx=cos(yaw),dy=sin(yaw)
 let t=0
 function move(dt){
  t+=min(.085,dt)
  const travel=216*(1-Math.exp(-t/60))
  const u=x+travel*dx,v=y+travel*dy,h=env.waterZ(u)
  const heave=.057*sin(t*.91)+.026*sin(t*1.72)
  vessel.position.set(u,v,h+heave)
  vessel.rotation.x=.0036*sin(t*.69);vessel.rotation.y=.0016*cos(t*.81)
  bridge.position.copy(vessel.position);bridge.quaternion.copy(vessel.quaternion)
  vessel.material.uniforms.blink.value=.91+.09*cos(t*1.5)
  wave.travel.value=travel;wave.elapsed.value=t
  wave.ribbon.position.set(u,v,h+.5)
  const progress=1-Math.exp(-t/27)
  const pan=1.09-.76*progress
  const portrait=camera.aspect<1
  const half=Math.tan((portrait?48:37)*PI/360)
  const distance=(portrait?157:236)+63*progress
  const scale=max(1,(portrait?1.02:1.55)/camera.aspect)
  const d=distance*scale
  const offset=d*half*min(1.86,camera.aspect)*(portrait?.01:.217)
  const z=(portrait?51:62)+progress*17
  const X=u+cos(pan)*offset,Y=v+sin(pan)*offset
  camera.position.set(X-sin(pan)*d,Y+cos(pan)*d,h+z*scale)
  target.set(X,Y,camera.position.z-d*half*(portrait?.59:.42))
  game.detailEye.copy(camera.position)
  camera.fov=portrait?48:37;camera.updateProjectionMatrix()
 }
 move(0)
 return {move,dispose(){
  wave.ribbon.removeFromParent();wave.dispose();hull.dispose()
  if(lastWeather){game.shipAmount=1;env.weather('2026-09-10',1212,'Clear')}
 }}
}
G.scenery=Object.assign(scenery,{departure})
})(window.Nightfall ||= {})

