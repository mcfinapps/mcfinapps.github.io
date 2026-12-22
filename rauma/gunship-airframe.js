// Original aircraft, model axes +X forward, +Y port, +Z up.
// Kept separate from the city so the key and edge light never affect its shadows.
;(function(G){
const T=THREE, V=T.Vector3, PI=Math.PI, TAU=2*PI
const matte=(color,specular=0x303743)=>new T.MeshPhongMaterial({color,specular,shininess:22,side:T.DoubleSide})
const unlit=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide})
function paintMap(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const g=c.getContext('2d');paint(g,w,h)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function tube(parent,a,b,r1,r2,m,n=12){
 const from=new V(...a),to=new V(...b)
 const o=new T.Mesh(new T.CylinderGeometry(r2,r1,from.distanceTo(to),n),m)
 o.position.copy(from).lerp(to,.5)
 o.quaternion.setFromUnitVectors(new V(0,1,0),to.sub(from).normalize())
 parent.add(o);return o
}
function model(parent){
 // Near-black paint with a satin edge so wing roots, nacelles and
 // control surfaces still separate against the night sky.
 const skin=matte(0x282d32,0x292d32), dark=matte(0x14181c,0x202327), upper=matte(0x363b41,0x31363a), fin=matte(0x202429)
 const bottom=matte(0x1b2024), seams=matte(0x0d1114,0x15181b),black=matte(0x070b0d,0x111315)
 const trim=matte(0xbbc5c7),orange=matte(0xf29536),glass=matte(0x092331,0xc0eaff)
 const props=[],lights=[]
 const cube=new T.BoxGeometry()
 function box(x,y,z,a,b,c,m,rot=0,o=parent){
  const piece=new T.Mesh(cube,m);piece.scale.set(a,b,c);piece.position.set(x,y,z);piece.rotation.z=rot;o.add(piece);return piece
 }
 function ball(x,y,z,a,b,c,m){
  const o=new T.Mesh(new T.SphereGeometry(1,18,12),m);o.scale.set(a,b,c);o.position.set(x,y,z);parent.add(o);return o
 }
 function polygon(points,m,o=parent){
  const points3=[]
  for(let i=1;i<points.length-1;i++)points3.push(...points[0],...points[i],...points[i+1])
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points3,3));g.computeVertexNormals()
  const mesh=new T.Mesh(g,m);o.add(mesh);return mesh
 }
 // Cross-section loft. Rings support both longitudinal bodies and spanwise airfoils.
 function loft(stations,m,y0=0,axis=0,n=28){
  const p=[],indices=[]
  stations.forEach(([x,mid,w,h,center=0],j)=>{
   for(let i=0;i<n;i++){
    const a=TAU*i/n
    const l=w*Math.cos(a)+center,z=mid+h*Math.sin(a)
    if(axis)p.push(l,x,z);else p.push(x,y0+l,z)
    const k=j*n+i,later=j*n+(i+1)%n
    if(j)indices.push(k-n,later-n,k, k,later-n,later)
   }
  })
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(indices);g.computeVertexNormals()
  const o=new T.Mesh(g,m);parent.add(o);return o
 }
 function line(a,b,r,m=seams){return tube(parent,a,b,r,r,m,7)}
 function strip(path,r,m){for(let i=1;i<path.length;i++)line(path[i-1],path[i],r,m)}
 // Closed, gently upswept tail cone and stepped flight deck.
 loft([[-15.98,1.58,.01,.01],[-15.6,1.52,.38,.31],[-14.45,1.36,.74,.58],[-12.6,1.11,1.11,.88],[-10.15,.84,1.53,1.21],[-8,.43,1.85,1.68],[-6,.04,1.99,2.1],[-4,0,2.06,2.16],[5.3,0,2.06,2.16],[7.8,0,2,2.12],[9.6,-.045,1.93,2.02],[10.5,-.1,1.84,1.86],[11.3,-.24,1.66,1.62],[12.35,-.52,1.36,1.26],[13.17,-.55,1.01,1.03],[13.65,-.56,.52,.56],[13.76,-.55,.02,.02]],skin)
 loft([[12.07,-.46,1.47,1.37],[12.64,-.51,1.31,1.22],[13.35,-.51,1.01,1],[13.94,-.49,.58,.64],[14.21,-.46,.01,.01]],dark)
 loft([[-7,.05,.01,.01],[-5.7,.02,1.52,2.16],[-3.9,.015,1.86,2.25],[3.6,.01,1.85,2.26],[5.2,.03,1.72,2.17],[6,.02,.01,.01]],bottom)
 // Paint follows the same key, sky fill and bank as the skin. A stencil
 // faces outwards only. The transparent prop tips are seen from both sides.
 const inks=[]
 function stencil(w,h,paint,disc=false){
  const m=new T.MeshPhongMaterial({map:paintMap(w,h,paint),specular:0x161a20,shininess:22,
   transparent:true,depthWrite:false,side:disc?T.DoubleSide:T.FrontSide,
   polygonOffset:!disc,polygonOffsetFactor:-2})
  inks.push(m)
  return m
 }
 const registration=stencil(768,220,(g,w,h)=>{
  g.fillStyle='#e7e7dc';g.textAlign='center';g.textBaseline='middle'
  g.font='800 180px Helvetica, Arial, sans-serif';g.fillText('OH-CAD',w/2,h/2+6,731)
 })
 // Finnish military roundel, three equal radial bands (1266/2014).
 const roundel=stencil(256,256,g=>{
  for(const [radius,ink] of [[126,'#f5f6ef'],[84,'#003b86'],[42,'#f5f6ef']]){
   g.fillStyle=ink
   g.beginPath();g.arc(128,128,radius,0,TAU);g.fill()
  }
 })
 const sigil=stencil(400,200,(g,w,h)=>{
  g.translate(200,100);g.fillStyle='#dfe3dd'
  for(const s of [-1,1]){
   g.save();g.scale(s,1);g.beginPath();g.moveTo(20,0);g.lineTo(170,-32);g.lineTo(135,12);g.lineTo(20,24);g.fill();g.restore()
  }
  g.beginPath()
  for(let i=0;i<8;i++){let a=i*PI/4,r=i%2?34:93;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}
  g.fill()
 })
 function label(x,y,z,w,h,m){
  const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.order='ZXY';o.rotation.z=y>0?PI:0;o.rotation.x=PI/2;parent.add(o)
 }
 const spinner=stencil(256,256,(g,w,h)=>{
  g.translate(w/2,h/2)
  const grad=g.createRadialGradient(0,0,8,0,0,127)
  grad.addColorStop(0,'#1c202635');grad.addColorStop(.8,'#2c303443');grad.addColorStop(.94,'#ecebd128');grad.addColorStop(.96,'#ffb43d50');grad.addColorStop(.99,'#adbdcd00')
  g.fillStyle=grad;g.fillRect(-128,-128,256,256)
  for(let i=0;i<4;i++){g.rotate(PI/2);for(let b=0;b<14;b++){g.fillStyle='rgba(12,21,28,'+(.055-b*.003)+')';g.beginPath();g.moveTo(0,0);g.arc(0,0,119,b*.04,b*.04+.15);g.fill()}}
 },true)
 const glow=paintMap(128,128,g=>{
  const q=g.createRadialGradient(64,64,1,64,64,64);q.addColorStop(0,'#ffffff');q.addColorStop(.23,'#ffffff88');q.addColorStop(1,'#ffffff00')
  g.fillStyle=q;g.fillRect(0,0,128,128)
 })
 function beacon(x,y,z,color,rate=0,size=1.6){
  const bulb=ball(x,y,z,.105,.105,.1,unlit(color))
  const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color,depthWrite:false,blending:T.AdditiveBlending,transparent:true}))
  halo.position.copy(bulb.position);halo.scale.setScalar(size);parent.add(halo)
  lights.push({halo,rate,bulb,color:new T.Color(color)})
 }
 for(const s of [-1,1]){
  const p=(x,y,z)=>[x,y*s,z]
  const low=[p(12.45,0,.72),p(12.22,.84,.72),p(11.57,1.46,.74),p(10.47,1.86,.75),p(9.54,1.93,.77)]
  const high=[p(11.48,0,1.64),p(11.36,.75,1.57),p(10.96,1.29,1.44),p(10.38,1.61,1.38),p(9.64,1.72,1.35)]
  for(let i=0;i<4;i++){
   polygon([low[i],low[i+1],high[i+1],high[i]],glass)
   line(low[i],high[i],.047,dark)
  }
  strip(low,.063,dark);strip(high,.048,trim);line(low[4],high[4],.048,dark)
  polygon([high[0],high[1],high[2],p(10.2,1.1,1.61),p(9.5,0,2.08)],upper)
  polygon([low[0],low[1],low[2],p(12.32,1.1,.44)],dark)
  label(7.28,s*2.061,.23,2.86,.89,registration)
  label(-3.74,s*2.09,s>0?.52:.25,2.36,1.17,sigil)
  // Recessed door and portholes. Wheels are retracted in the side fairings.
  strip([p(4.32,2.03,-.58),p(4.32,2.088,.3),p(4.55,1.93,.88),p(5.58,1.93,.88),p(5.83,2.073,.28),p(5.83,2,-.63),p(5.65,1.88,-1),p(4.5,1.88,-1),p(4.32,2.03,-.58)],.023,seams)
  for(const [x,y,z] of [[5.08,2.064,.26],[3.1,2.05,.48],[-5.45,2.01,.24],[-6.3,1.97,.24],...(s<0?[[-7.16,1.92,.24],[-8.16,1.84,.35]]:[]),[9.7,1.92,-.45]]){
   tube(parent,p(x,y-.15,z),p(x,y+.045,z),.22,.22,dark,16)
   tube(parent,p(x,y+.04,z),p(x,y+.056,z),.16,.16,glass,16)
  }
  loft([[-5.9,-.85,.01,.01],[-4.2,-.81,.58,.76],[-2.2,-.8,.71,.82],[1.82,-.79,.72,.84],[3.08,-.78,.53,.74],[3.95,-.65,.01,.01]],bottom,1.97*s)
  for(let i=0;i<5;i++)box(-3.1+i*.24,2.66*s,-.69,.13,.06,.36,black)
  line(p(-4.3,2.38,-1.28),p(2.9,2.38,-1.28),.04,seams)
  // High wing box, outer taper, separate trailing edge panels and tips.
  loft([[0,1.77,3.38,.63,.36],[5*s,1.76,3.32,.56,.34],[10*s,1.78,3.1,.49,.28],[19.85*s,2.17,1.72,.18,-.34],[20.15*s,2.18,1.55,.12,-.38]],upper,0,1,20)
  polygon([p(-2.39,2,2.11),p(-2.16,10,2.06),p(-1.6,19.92,2.31),p(-2.18,19.92,2.25),p(-2.9,10,1.97),p(-3.07,2,1.95)],skin)
  line(p(3.61,2,1.83),p(3.35,10,1.88),.104,dark)
  line(p(3.34,10,1.86),p(1.37,19.9,2.17),.092,dark)
  line(p(-1.52,19.8,2.28),p(1.36,19.8,2.22),.09,orange)
  for(const y of [6.9,12.76,15.2,17.92]){
   const k=Math.max(0,y-10)/10
   strip([p(-2.92+k*.77,y,1.97+k*.31),p(.18-.5*k,y,2.31+.054*k),p(3.26-k*1.94,y,1.95+.3*k)],.017,fin)
  }
  beacon(-.1,20.15*s,2.2,s>0?0xff341d:0x1af69a,0,2.3)
  // Port and starboard turboprops with intake lips, nozzles, gearbox and arcs.
  for(const [j,y] of [5.06,10.05].entries()){
   const yc=y*s,z=1.24+(j*.04)
   loft([[-2.2,1.53,.1,.18],[-.7,1.32,.77,.96],[1.9,1.31,.86,1.03],[3.8,z,.8,.93],[4.77,z,.72,.86],[5.28,z,.57,.65]],skin,yc)
   tube(parent,p(4.98,y,z+.03),p(5.36,y,z+.03),.66,.61,dark,24)
   tube(parent,p(5.37,y,z),p(5.74,y,z),.5,.42,black,20)
   tube(parent,p(5.78,y,z),p(6.65,y,z),.44,.04,upper,20)
   ball(5.13,yc,z-.55,.42,.49,.37,dark)
   ball(5.45,yc,z-.55,.13,.4,.26,black)
   tube(parent,p(-.1,y,.94),p(-1.86,y,.64),.44,.32,dark)
   tube(parent,p(-1.75,y,.65),p(-1.94,y,.62),.278,.26,black)
   for(let k=0;k<6;k++)box(3.04+k*.16,yc+s*.796,z,.083,.045,.36,seams)
   const disc=new T.Mesh(new T.PlaneGeometry(4.42,4.42),spinner)
   disc.position.set(5.76,yc,z);disc.rotation.y=PI/2
   parent.add(disc);props.push(disc)
  }
  // Auxiliary tank.
  box(.36,7.53*s,.82,2.5,.18,1.4,fin)
  loft([[-3.7,.06,.01,.01],[-2.4,.06,.53,.51],[-1.3,.06,.64,.59],[2.5,.06,.64,.59],[3.89,.06,.48,.46],[4.87,.06,.01,.01]],bottom,7.53*s)
  // Tailplanes.
  loft([[0,1.7,2.56,.3,-12.58],[3*s,1.73,2.24,.249,-12.85],[8.06*s,2.07,1.21,.11,-13.93]],skin,0,1,16)
  line(p(-10.2,.52,1.82),p(-12.72,8,2.07),.048,dark)
  const rudder=[p(-15.53,.12,1.4),p(-15.74,.12,8.52),p(-12.67,.12,8.52),p(-8.94,.23,2.33),p(-6.48,.21,1.94)]
  polygon(rudder,fin);polygon([rudder[0],rudder[1],p(-14.76,.13,8.51),p(-14.05,.22,1.49)],bottom)
  polygon([p(-15.74,.14,8.62),p(-12.66,.14,8.62),p(-12.19,.15,7.88),p(-15.73,.14,7.88)],orange)
  line(p(-14.73,.17,7.85),p(-13.96,.29,2.1),.033,seams)
  line(rudder[2],rudder[3],.1,dark)
  label(-13.55,s*.19,6.29,1.77,1.77,roundel)
 }
 box(-14.16,0,8.54,3.16,.265,.27,orange)
 box(-15.63,0,5.23,.18,.27,6.49,fin)
 beacon(-15.5,0,8.85,0xff4731,1.37,2.8)
 beacon(1.63,0,2.56,0xff5230,1.24,2.4)
 beacon(-15.93,0,1.53,0xfff9d1,1.37,1.3)
 ball(10.44,0,-1.89,.56,.59,.63,dark)
 ball(10.65,.41,-2.07,.27,.25,.24,glass)
 ball(-6.06,0,2.05,1.01,.63,.32,upper)
 for(const x of [6.65,4.9,-7.42])polygon([[x-.46,0,1.94],[x-.4,0,2.79],[x,0,2.8],[x+.43,0,1.94]],fin)
 // The port silhouette comes from three distinct profiles. Build the
 // recessed nacelles, flexible shrouds and muzzle rims in one static draw.
 const muzzles=[],verts=[],indices=[],tones=[]
 const steel=new T.Color(0x50545a),wear=new T.Color(0x858986),sleeve=new T.Color(0x34383b)
 const rubber=new T.Color(0x181817),bore=new T.Color(0x030403),paint=new T.Color(0x3c4145)
 function profile(at,rings,n=16,slope=0){
  let prev
  for(const [d,r,tint,w=1,ripple=0] of rings){
   const [x,y,z]=at(d),base=verts.length/3
   for(let j=0;j<n;j++){
    const a=TAU*j/n,c=Math.cos(a),s=Math.sin(a)
    const radius=r*(1+ripple*Math.sin(6*a+d*6))
    verts.push(x+c*radius*w,y+s*radius*slope,z+s*radius)
    tones.push(tint.r,tint.g,tint.b)
    if(prev!=null){
     const u=(j+1)%n
     indices.push(prev+j,base+j,prev+u,prev+u,base+j,base+u)
    }
   }
   prev=base
  }
 }
 for(const [i,x,y,z,len,r,m] of [
  [0,7.12,1.79,-.87,2.55,.155,.62],
  [1,-4.08,2.34,-.67,3.04,.156,.77],
  // On the straight port fairing, clear of the cargo ramp and wing roots.
  [2,.38,2.60,-.81,5.08,.242,.935]
 ]){
  const at=d=>[x-.032*d,y+d,z-.267*d]
  // Painted flat-sided armour over the cut-out. A second lip casts
  // a narrow dark reveal around the folded fabric.
  profile(d=>[x,y+d,z],[[-.68,m*1.14,skin.color,1.34],[.11,m*1.13,paint,1.19],[.24,m,upper.color,1.05],
   [.25,.89*m,steel],[.20,.84*m,seams.color],[.08,.83*m,bore],[.08,0,bore]],16)
  profile(at,[[.11,.86*m,rubber],[.29,.82*m,sleeve,1,.065],[.34,.73*m,black.color,1,.12],
   [.48,.64*m,rubber,1,.14],[.52,.51*m,black.color,1,.13],[.65,.43*m,rubber,1,.09],[.64,1.27*r,seams.color]],24,.13)
  const tube=(rows,n=12)=>profile(at,rows.map(([t,f,c])=>[t,f*r,c]),n,.267)
  if(i===0){
   // Compact cluster, recessed between two retaining bands.
   for(let j=0;j<5;j++){
    const a=TAU*j/5
    profile(d=>{const p=at(d);p[0]+=.147*Math.cos(a);p[2]+=.147*Math.sin(a);return p},
     [[.54,.073,steel],[len,.073,sleeve],[len+.008,.047,wear],[len-.015,.041,bore],[len-.014,0,bore]],7,.267)
   }
   for(const d of [.63,1.51,len-.32])tube([[d,1.38,dark.color],[d+.04,1.57,paint],[d+.18,1.57,steel],[d+.21,1.38,seams.color]])
  }else{
   const collar=i===2?1.94:1.04
   tube([[.57,1.35,seams.color],[.71,1.45,steel],[collar,1.45,sleeve],[collar+.05,1.36,wear],
    // A straight tube and a narrow, recessed crown. Keep the larger
    // recoil sleeve at the breech, well clear of the muzzle.
    [collar+.09,1,steel],[len-.042,1,sleeve],[len,.975,wear],[len,.752,steel],
    [len-.054,.735,bore],[len-.43,.72,bore],[len-.425,0,bore]],16)
   for(const d of [.77,collar+.19])tube([[d,1.1,seams.color],[d+.025,1.54,steel],[d+.122,1.54,paint],[d+.15,1,seams.color]])
  }
  muzzles.push(new V(...at(len)))
 }
 const fittings=new T.BufferGeometry()
 fittings.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 fittings.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 fittings.setIndex(indices);fittings.computeVertexNormals()
 parent.add(new T.Mesh(fittings,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x31343a,shininess:22})))
 // Depth-only window. During the close pass the city already in the
 // colour buffer remains visible through this opening. No extra city draw.
 const mask=new T.Mesh(new T.CircleGeometry(glassRadius,80),new T.MeshBasicMaterial({colorWrite:false,depthWrite:true,side:T.DoubleSide}))
 mask.renderOrder=-50
 mask.rotation.x=PI/2;mask.visible=false;parent.add(mask)
 const close=new T.Group();close.visible=false;parent.add(close)
 const collar=new T.Mesh(new T.RingGeometry(glassRadius-.002,.221,80),matte(0x48515a,0x444c56))
 close.add(collar)
 for(const [radius,section,depth,mat] of [[.159,.006,.003,black],[.17,.003,.001,trim],[.216,.006,.002,dark]]){
  const ring=new T.Mesh(new T.TorusGeometry(radius,section,8,80),mat)
  ring.position.z=depth
  close.add(ring)
 }
 const bolts=new T.InstancedMesh(new T.CylinderGeometry(.006,.007,.004,6),upper,12)
 const boltMatrix=new T.Matrix4()
 for(let n=0;n<12;n++){
  const angle=(n+.5)*TAU/12
  bolts.setMatrixAt(n,boltMatrix.makeRotationX(PI/2).setPosition(.194*Math.cos(angle),.194*Math.sin(angle),.003))
 }
 close.add(bolts)
 function port(side,detailed){
  mask.visible=!!side
  close.visible=!!detailed
  mask.position.set(windowX,side*windowY,windowZ)
  if(detailed){
   close.position.set(windowX,detailed*(windowY-.002),windowZ)
   close.rotation.x=-detailed*PI/2
  }
 }
 return {muzzles,port,animate(t,light){
  // The aircraft has a studio rim light for its silhouette. Ease out the
  // extra exposure on pale paint as the sun drops, before the night bloom.
  const exposure=.29+.71*T.MathUtils.smoothstep(light,-.125,.21)
  for(const ink of inks)ink.color.setScalar(exposure)
  props.forEach((p,i)=>{p.rotation.order='YZX';p.rotation.z=t*(i%2?22:24)+i*1.6})
  for(const {halo,rate,bulb,color} of lights){
   const f=rate?.09+.91*Math.pow(Math.max(0,Math.cos(t*TAU/rate)),22):.85
   halo.material.opacity=f;bulb.material.color.copy(color).multiplyScalar(.15+f*3)
  }
 }}
}
// The city and the airframe have independent depth buffers. Give them one
// lens, one viewing direction and the same camera offset in aircraft axes.
// A real aft porthole acts as the live sight while crossing the fuselage.
const windowX=-6.3,windowZ=.24,windowY=2.034,glassRadius=.154
G.airView=function(game){
 const {clamp,smoothstep,lerp}=T.MathUtils,{sin,cos,atan2,atan}=Math
 const wrap=a=>atan2(sin(a),cos(a))
 const quiet=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches
 const duration=quiet?.38:1.55
 const eye=new V(),look=new V(),pivot=new V(),normal=new V(),origin=new V(),attitude=new T.Euler()
 const lens={position:eye,target:look,attitude,bob:0,port:0,fov:42,night:false,snow:false}
 const anchor=new V(),end=new V(),iris=new T.Vector2()
 let track=null,lastHeading=null,ground=0,roll=0
 let p=0,rate=0,want=false,side=0,yaw=0,pitch=0,range=0,az=0,el=0,logRange=0
 function center(){
  yaw=pitch=range=0
 }
 function reset(){
  center();az=el=logRange=rate=p=side=0
  game.chase=want=false;iris.set(0,0);track=lastHeading=null;roll=0
 }
 // Open the hold under the launch fade. The flight starts all the way
 // outside, looking inboard with room around the aircraft and horizon.
 function overview(){
  reset()
  want=game.chase=true;p=1
  logRange=range=.74
  az=yaw=.52
  el=pitch=.038
 }
 function request(out){
  if(out===want)return
  want=out
  if(!out&&!p)reset()
 }
 function drag(dx,dy){
  if(!want)return
  // Explorer orbit is independent of the gunner's map and sight pan.
  const factor=-3.45/Math.max(350,Math.min(innerHeight,innerWidth))
  yaw+=dx*factor
  pitch=clamp(pitch+dy*Math.abs(factor),-.52,1.065)
 }
 function zoom(factor){
  if(want)range=clamp(range-Math.log(factor),-.5,.82)
 }
 function tick(dt,held){
  if(!want&&!p)return
  if(want){
   const step=-dt
   yaw+=step*1.04*(held.has('d')-held.has('a'))
   pitch=clamp(pitch+dt*.72*(held.has('w')-held.has('s')),-.52,1.065)
  }
  const weight=1-Math.exp(-dt*12.5)
  az+=wrap(yaw-az)*weight;el+=(pitch-el)*weight;logRange+=(range-logRange)*weight
  // A second C in mid-zoom brakes before reversing the dolly.
  rate+=clamp((want?1:-1)-rate,-dt*15,dt*15)
  p=clamp(p+dt*rate/duration,0,1)
  if(p===1)rate=0
  if(!want&&!p)reset()
 }
 function pose(camera,target){
  const r=game.route,s=r?.scenic,t=game.t,aspect=camera.aspect
  const sun=game.env.solar.value
  let heading=game.practice?game.patrol.heading:game.angle+PI*.5
  let a=.86,d=60*Math.max(1,1.45/aspect),h=.277,slope=.205,fov=42,bank=-.314
  if(s){
   game.flight.orbit(r,anchor,end,camera)
   heading=atan2(end.y-anchor.y,end.x-anchor.x)-s.azimuth
   a=s.azimuth;d=s.range;h=s.elevation;slope=s.slope;fov=s.fov;bank=s.bank
   anchor.x=game.base.x;anchor.y=game.base.y;anchor.z-=d*h
   if(s.from){
    // A mission can finish while already outside. Carry that viewpoint
    // into the flyover instead of cutting across the radius of the hold.
    const blend=smoothstep(s.time,0,4)
    anchor.lerp(s.from.point,1-blend)
    const base=heading
    heading+=wrap(s.from.heading-heading)*(1-blend)
    a+=base-heading+wrap(s.from.bearing-base-a)*(1-blend)
    d=lerp(s.from.range,d,blend);fov=lerp(42,fov,blend)
    h=lerp(.277,h,blend);slope=lerp(.205,slope,blend)
    bank=lerp(-.115,bank,blend)
   }
  }else{
   anchor.copy(game.handling.orbit())
   const dt=game.dt
   ground=lastHeading==null?game.base.z:lerp(ground,game.base.z,1-Math.exp(-1.45*dt))
   anchor.z=ground+195+.022*game.altitude.now
   {
    // Follow from just off the tail on passage. Let the pilot bank
    // through course changes before the camera catches up.
    const leg=game.practice&&game.patrol.leg,cruise=leg?.cruise||0
    const turn=lastHeading==null||!dt?0:wrap(heading-lastHeading)/dt
    const bearing=heading+.86-.64*cruise
    track=track==null?bearing:track+wrap(bearing-track)*(1-Math.exp(-2.2*dt))
    // The orbital centre is fixed under the port wing. The compressed
    // orbit rate alone would imply almost level wings. Blend an 18°
    // hold into the turn on departure and back again on arrival.
    const holding=-.314*(1-cruise)
    const courseTurn=leg?turn-G.flight.turnSpeed*(1-cruise):0
    const demand=clamp(holding-courseTurn*.38,-.50,.50)
    if(lastHeading==null)roll=holding
    else if(dt>0){
     const delta=(demand-roll)*(1-Math.exp(-2.2*dt))
     roll+=clamp(delta,-.52*dt,.52*dt)
    }
    a=wrap(track-heading)
    bank=roll
   }
   lens.point=anchor;lens.bearing=heading+a;lens.range=d
  }
  lastHeading=heading
  a+=az
  lens.night=s?s.night:sun.z<-.115
  lens.snow=s?s.snow:game.conditions?.snow>.12
  lens.golden=s?s.golden:sun.z<.24
  lens.keyAngle=atan2(sun.y,sun.x)-heading
  lens.rimAngle=a+.63
  lens.light=sun.z
  lens.bob=.24*sin(.73*t)
  attitude.set(bank+.016*sin(.53*t),-.018+.01*sin(.64*t),0)
  // Retract on the nearer side. Lock that window for the whole zoom,
  // even when an automatic flyover crosses the aircraft centreline.
  if(!side||p===1)side=sin(a)>0?-1:1
  pivot.set(windowX,side*windowY,windowZ).applyEuler(attitude)
  pivot.z+=lens.bob
  normal.set(0,side,0).applyEuler(attitude)
  const f=smoothstep(p,.3,.92)
  lens.fov=lerp(42,fov,f)
  const half=Math.tan(lens.fov*PI/360)
  const first=glassRadius*.94/(half*Math.hypot(1,aspect))
  const last=Math.hypot(d,d*h)*Math.exp(logRange)
  const pull=1-Math.pow(1-p*p*(3-2*p),1.68)
  const distance=first*Math.pow(last/first,pull)
  const clearance=distance/first
  const start=atan2(-normal.y,-normal.x)
  const arc=smoothstep(p,.51,1)*smoothstep(distance,6,19)
  const axis=start+wrap(a-start)*arc
  const up=lerp(Math.asin(normal.z),clamp(atan(h)+el,-.34,1.36),arc)
  const sight=up-(atan(h)-atan(slope))*arc
  const lateral=distance*cos(up),x=cos(axis),y=sin(axis)
  pivot.multiplyScalar(1-smoothstep(distance,5,Math.min(40,last*.88)))
  eye.set(-lateral*x,-lateral*y,distance*sin(up)).add(pivot)
  look.set(x,y,-Math.tan(sight)).add(eye)
  // Switch city projections only when solid fuselage fills every corner.
  // The lens closes on the live imagery while the alloy surround stays lit.
  game.chase=clearance>=5.4
  if(s)s.visible=game.chase
  lens.port=game.chase?0:side
  lens.detail=distance<18?side:0
  const shade=game.chase?1-smoothstep(clearance,7.7,15):smoothstep(clearance,2.25,4.35)
  iris.set(clearance<15?glassRadius/(2*distance*half):0,shade)
  lens.heading=heading
  if(!game.chase)return
  origin.copy(eye)
  const c=cos(heading),b=sin(heading)
  camera.position.set(anchor.x+c*origin.x-b*origin.y,anchor.y+b*origin.x+c*origin.y,anchor.z+origin.z)
  target.set(c*x-b*y,b*x+c*y,-Math.tan(sight)).multiplyScalar(970).add(camera.position)
  camera.fov=lens.fov;camera.updateProjectionMatrix()
  game.detailEye.copy(camera.position)
 }
 return {get active(){return want||p>0},get open(){return want},get progress(){return p},get lens(){return p>0?lens:null},
  iris,duration,tick,pose,drag,zoom,center,reset,request,overview}
}
G.airframe=function(){
 const scene=new T.Scene(),plane=new T.Group(),camera=new T.PerspectiveCamera(42,1,.4,1500)
 camera.up.set(0,0,1);scene.add(plane)
 const rig=model(plane)
 const bounce=new T.HemisphereLight(0xd0e5ff,0x483e40,1.25);bounce.position.set(0,0,1)
 const edge=new T.DirectionalLight(0xffc28b,3.35);edge.position.set(-5,-8,3.5)
 const fill=new T.DirectionalLight(0xb7d8f8,1.12);fill.position.set(7,5,4)
 scene.add(edge,bounce,fill)
 const daylight=new T.Color(0xfff1d4),lowSun=new T.Color(0xffb079),blue=new T.Color(0xa6c8ee)
 let outside=false
 const muzzle=new T.PointLight(0xffab50,0,16);scene.add(muzzle)
 const glow=new T.Mesh(new T.SphereGeometry(.48,8,8),unlit(0xffefbc));scene.add(glow)
 let shot=0
 const clickRay=new T.Raycaster()
 return {
  covers(ndc){
   if(!outside)return false
   clickRay.setFromCamera(ndc,camera)
   // Exclude the invisible window, lamps and transparent prop discs.
   return clickRay.intersectObject(plane,true).some(({object:o})=>{
    if(!o.isMesh||o.material?.opacity<.45||!o.material?.visible)return false
    for(let n=o;n;n=n.parent)if(!n.visible)return false
    return true
   })
  },
  fire(i){shot=[.35,.62,1][i];muzzle.position.copy(rig.muzzles[i]);plane.localToWorld(muzzle.position);glow.position.copy(muzzle.position)},
  render(renderer,t,dt,amount,intro,shotEye,drops,approach=1){
   // Share the aircraft pass to avoid a second full multisample resolve.
   if(drops?.visible&&!drops.parent)scene.add(drops)
   if(!shotEye&&amount<.003)return
   const ratio=renderer.domElement.width/renderer.domElement.height
   const mobile=ratio<1.12
   camera.aspect=ratio
   rig.port(shotEye?.port||0,shotEye?.detail||0)
   if(shotEye){
    outside=true
    // Blend across twilight. Snapping from sun to rim at one elevation
    // would otherwise flash the pale markings as the key switches sides.
    const {light,keyAngle:key,rimAngle:rim,snow}=shotEye
    const night=1-T.MathUtils.smoothstep(light,-.16,.025),day=1-night
    bounce.intensity=day*(snow?1.54:1.04)+night*.73
    edge.position.set(day*Math.cos(key)+night*Math.cos(rim),day*Math.sin(key)+night*Math.sin(rim),Math.max(.14,light))
    edge.color.copy(snow?blue:shotEye.golden?lowSun:daylight).lerp(blue,night)
    edge.intensity=day*(snow?.92:3.72)+night*2.16
    fill.intensity=day*1.16+night*.67
    plane.rotation.copy(shotEye.attitude)
    plane.position.z=shotEye.bob
    camera.clearViewOffset()
    camera.position.copy(shotEye.position)
    camera.lookAt(shotEye.target)
    camera.near=shotEye.detail?.005:.25
    camera.fov=shotEye.fov;camera.updateProjectionMatrix()
   }else{
    if(outside){
     outside=false;bounce.intensity=1.25;fill.intensity=1.12
     edge.color.set(0xffc28b);edge.intensity=3.35;edge.position.set(-5,-8,3.5)
    }
    plane.rotation.x=-.19+.055*Math.sin(.63*t)
    plane.rotation.y=.035+.018*Math.sin(.89*t)
    plane.position.z=.29*Math.sin(.73*t)
    // Real camera translation in the plane's local space. The end pose
    // and its derivatives join the live menu orbit without a cut.
    const pull=intro?1-approach:0
    const a=intro?.77+.105*Math.sin(.155*t)-1.12*pull:PI
    const d=(intro?(mobile?41:57):79)*Math.max(1,1.55/ratio)+pull*pull*280
    camera.position.set(d*Math.sin(a),d*Math.cos(a),d*(intro?.227+.043*Math.sin(.28*t):.91))
    camera.lookAt(0,0,.15)
    camera.near=.4;camera.fov=39
    camera.setViewOffset(1000*ratio,1000,intro&&!mobile?(-171+129*pull)*ratio:0,intro?(mobile?191-170*pull:8+54*pull):205,1000*ratio,1000)
   }
   rig.animate(t,shotEye?.light??1)
   shot=Math.max(0,shot-dt*4)
   glow.visible=shot>0;glow.scale.setScalar(shot*2.8);muzzle.intensity=550*shot
   renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,camera);renderer.autoClear=true
  }
 }
}
})(window.Nightfall ||= {})
