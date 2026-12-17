// Local metres, measured centre lines and approximate small props.
// Each neighbourhood has its own bounds for frustum and distance culling.
const neighbourhoods={}
const pitches=[
 [-600,-713,84.72,94,55,'training'],
 [-432,-782,4,105,66,'football'],[-1671,822,-10.1,98,57,'football'],
 [-1743,721,-9.4,94,58,'football'],[-247,1151,15.2,100,65,'football'],
 [-1780,847,-1.5,75,44,'pesis'],[-71,1364,15.7,64,40,'pesis'],
 [-1845,860,80,22,12,'volley'],[-1829,858,80,22,12,'volley'],
 [15,1376,3.5,72,48,'rink'],
 [3074,108,6.5,96,63,'football'],[957,-1671,64.3,92,55,'football'],
 [-1677,1537,67.1,20,10,'padel'],[-1662,1530,67.1,20,10,'padel'],
 [813,-2220,66.4,23.77,10.97,'tennis'],[796,-2213,66.6,23.77,10.97,'tennis'],
 [-1705,-817,148.7,23.77,10.97,'tennis'],[-1727,-834,58.7,23.77,10.97,'tennis']]
function fieldLines(ctx,x,y,w,h){
 // Otanlahti. The athletics oval sits inside the separate skating path.
 if(Math.abs(x+1741)<w/2+100&&Math.abs(y-721)<h/2+68){
  ctx.save();ctx.translate(-1741,721);ctx.rotate(-9.4*rad)
  const oval=r=>{
   ctx.beginPath();ctx.arc(43,0,r,-pi/2,pi/2)
   ctx.arc(-43,0,r,pi/2,pi*1.5);ctx.closePath()
  }
  oval(44);ctx.fillStyle='#484a51';ctx.fill()
  oval(42.4);ctx.fillStyle='#ad4a3e';ctx.fill()
  oval(34);ctx.fillStyle='#696764';ctx.fill()
  ctx.strokeStyle='#eee3ce';ctx.lineWidth=.11
  for(let i=0;i<=6;i++){oval(34+i*1.39);ctx.stroke()}
  for(let i=0;i<6;i++)ctx.strokeRect(38-i*2.7,-35.39-i*1.39,.06,1.39)
  ctx.restore()
 }

 for(const [a,b,angle,L,W,type] of pitches){
  if(Math.abs(x-a)>w/2+90||Math.abs(y-b)>h/2+90)continue
  ctx.save();ctx.translate(a,b);ctx.rotate(angle*rad) // Canvas already maps world north to screen up.
  ctx.fillStyle=({football:'#60934f',training:'#568348',pesis:'#b77e56',volley:'#dac699',rink:'#84927e',tennis:'#ab6c53',padel:'#45788c'})[type]
  ctx.fillRect(-L/2,-W/2,L,W)
  ctx.strokeStyle='#f3ebd5';ctx.lineWidth=.16
  if(type==='football'){
   ctx.fillStyle='rgba(200,218,162,.15)'
   for(let v=-L/2;v<L/2;v+=L/6)ctx.fillRect(v,-W/2,L/12,W)
   ctx.beginPath();ctx.arc(0,0,9.15,0,2*pi);ctx.stroke()
   for(const s of [-1,1]){
    ctx.strokeRect(s*L/2,-20,-16.5*s,40)
    ctx.strokeRect(s*L/2,-9,-5.5*s,18)
   }
  }
  if(type==='tennis'||type==='padel'){
   ctx.strokeRect(-6.4,-W/2,12.8,W)
   ctx.strokeRect(-6.4,-.035,12.8,.07)
   if(type==='tennis')ctx.strokeRect(-L/2,-4.115,L,8.23)
  }
  if(type==='training'){ctx.restore();continue}
  if(type==='pesis'){
   ctx.beginPath();ctx.moveTo(-L*.44,0);ctx.lineTo(-L*.21,-W*.44);ctx.lineTo(L*.43,-W*.44)
   ctx.lineTo(L*.43,W*.44);ctx.lineTo(-L*.21,W*.44);ctx.closePath();ctx.stroke()
   for(const [u,v] of [[-.27,.3],[.03,-.39],[.25,.36]])ctx.strokeRect(L*u,W*v,3,2)
  }else{
   ctx.strokeRect(-L/2,-W/2,L,W);ctx.fillRect(-.08,-W/2,.16,W)
   ctx.beginPath();ctx.moveTo(0,-W/2);ctx.lineTo(0,W/2);ctx.stroke()
  }
  ctx.restore()
 }
}
function districtDetails(add){
 const iron='42484b',pale='e6dfce',wood='ab7849',red='9d4133',light='c4c6be',glass='536f81'
 const at=(x,y,a=0,z=elevation(x,y))=>{
  const P=frame(x,y,a)
  return point=(u,v,h)=>P(u,v,z+h)
 }
 const view=(name,x,y,z,yaw,pitch,d)=>{neighbourhoods[name]=[x,y,elevation(x,y)+z,yaw,pitch,d]}
 const flush=label=>{if(positions.length)add(finish(),{label,regional:true,detail:true})}
 function beam(a,b,w,c){
  const A=point(...a),B=point(...b),dir=new T.Vector3(...B).sub(new T.Vector3(...A)).normalize()
  const u=new T.Vector3(0,Math.abs(dir.z)>.94?1:0,Math.abs(dir.z)>.94?0:1).cross(dir).normalize().multiplyScalar(w*.5)
  const v=dir.clone().cross(u)
  const p=(a,i)=>new T.Vector3(...a).addScaledVector(u,i<2?-1:1).addScaledVector(v,i===1||i===2?-1:1).toArray()
  for(let i=0;i<4;i++){const j=(i+1)%4;face(c,p(A,i),p(A,j),p(B,j),p(B,i))}
 }
 function bench(x,y,a){
  at(x,y,a)
  for(const s of [-1,1])solid(.76*s,0,-.18,.096,.52,.62,iron)
  solid(0,0,.42,2,.56,.11,wood);solid(0,.27,.54,2,.08,.36,wood)
 }
 function car(x,y,a,k,z=elevation(x,y)){
  at(x,y,a,z)
  const c=['8a9396','dddeda','3a424c','9c4c41','495871','686866'][Math.abs(k)%6]
  solid(0,0,.06,4.35,1.85,.78,c);solid(.1,0,.84,2.7,1.72,.52,'384658')
  solid(.1,0,1.36,2.29,1.7,.08,c)
  for(let s of [-1,1])solid(-2.18,s*.61,.48,.05,.38,.16,red)
 }
 function tree(x,y,h){
  at(x,y)
  forks(0,h)
  ring(0,0,-.45,.17,h*.68,.1,'695546',6)
  ring(0,0,h*.32,.8,h*.29,h*.31,'5c773b',8,8)
  ring(0,0,h*.61,h*.31,h*.29,h*.2,'71934f',8,8)
  ring(0,0,h*.9,h*.2,h*.14,.12,'8b9b52',8,8)
 }
 function stop(x,y,a){
  at(x,y,a)
  ring(0,0,-.15,.048,3.2,.048,iron,6)
  solid(0,0,2.35,.55,.09,.63,'2369a1');solid(0,-.05,2.5,.4,.02,.37,pale)
 }
 // Savila parking aisle, boarding posts and the tree belts on both banks.
 for(const [x,y] of [[-219,-88],[-225,-71],[-224,-56],[-228,-90],[-214,-56],[-229,-105],[-220,-102],[-223,-117]])stop(x,y,-6)
 for(let i=0;i<19;i++)if(i%4!==1)car(-204-i*.28,-85-i*2.7,-6,i)
 for(let i=0;i<11;i++){
  const y=-47-i*8
  tree(-192-i*.91,y,6+sin(i)*1.6);tree(-184-i*.93,y,7+cos(i))
  tree(-339-i*.88,y,7.3+cos(i*4))
 }
 for(let i=0;i<7;i++)car(-243,-121-i*2.6,-6,i+1)
 flush('Savila • parking and bus stops')
 // Steam locomotive on the surviving turntable.
 at(-777.1,489.1,-72,railGround(-777,489)+.23)
 ring(0,0,-.58,10,.79,10,'756e63',36)
 solid(0,0,.23,19.65,3,.44,iron)
 for(let s of [-1,1]){
  // White triangular turntable frame outside the engine.
  for(const dir of [-1,1]){
   const R=(u,v)=>point(dir*u,s*1.95,v)
   face('dddeda',R(0,5.27),R(9.8,.61),R(9.8,.93),R(0,5.59))
  }
  solid(0,s*1.95,.62,.18,.18,4.87,'dededb')
  solid(0,s*1.52,1.52,19.65,.065,.065,light)
  for(let i=-9;i<=9;i+=1.5)solid(i,s*1.52,.62,.045,.045,.94,light)
  solid(0,s*.77,.65,19.65,.09,.15,'85827c')
 }
 const cyl=(x,y,z,r,len,ax,c)=>{
  const Q=(j,d)=>ax?point(x+r*cos(j*pi/8),y+d,z+r*sin(j*pi/8)):point(x+d,y+r*cos(j*pi/8),z+r*sin(j*pi/8))
  for(let i=0;i<16;i++){
   face(c,Q(i,0),Q(i+1,0),Q(i+1,len),Q(i,len))
   for(let d of [0,len])face(c,ax?point(x,y+d,z):point(x+d,y,z),Q(i,d),Q(i+1,d))
  }
 }
 const black='292e2d'
 solid(0,0,1.59,16.9,2.32,.42,'413e36');solid(8.43,0,1.6,.24,2.7,.33,red)
 cyl(-1.6,0,3.02,1.04,9.5,0,black)
 solid(-2.7,0,2,2.8,2.72,2.51,'38443c');solid(-2.7,0,4.51,3.18,3,.18,black)
 solid(-6.34,0,2,4,2.66,1.81,black)
 ring(6.7,0,3.9,.37,1.23,.57,black,12);ring(6.7,0,5.08,.59,.11,.59,black)
 for(let x of [1.4,4.4])ring(x,0,3.83,.41,.62,.34,black,10)
 for(let s of [-1,1]){
  solid(-2.4,s*1.38,3.11,1.39,.06,1.03,glass)
  for(let x of [-7.5,-5.1,-.61,1.1,2.81,4.52,6.6])cyl(x,s*1.13-.08,1.46,.69,.16,1,black)
  solid(2,s*1.26,1.39,6.1,.08,.13,light)
 }
 for(let j=0;j<24;j++){
  const a=pi*j/12,b=a+pi/12
  ring(10.43*cos(a),10.43*sin(a),-.4,.063,1.43,.063,iron,4)
  beam([10.43*cos(a),10.43*sin(a),.97],[10.43*cos(b),10.43*sin(b),.97],.06,iron)
 }
 bench(-770,476,21);bench(-766,477,21)
 view('Veturipuisto',-777,489,2,45,19,30);flush('Veturipuisto • Pikku-Jumbo')
 // Tapered timber mill, open lattice tips and tail pole.
 at(-758.2,318,-12)
 ring(0,0,-.4,3.57,7,2.04,'823b2b',10)
 ring(0,0,6.6,2.29,2.38,2.39,'93422e',10)
 ring(0,0,8.98,2.74,1.43,.17,'544537',10)
 for(let k=0;k<4;k++){
  const a=pi*.21+k*pi/2
  const blade=(r,w)=>[r*cos(a)-w*sin(a),-2.95,7.44+r*sin(a)+w*cos(a)]
  for(let w of [-.57,.57])beam(blade(1,w),blade(7.7,w),.104,wood)
  beam(blade(0,0),blade(7.7,0),.15,wood)
  for(let j=1;j<8;j+=.72)beam(blade(j,-.57),blade(j,.57),.086,pale)
  face('c49a63',...[[1,-.5],[5,-.5],[5,.49],[1,.49]].map(q=>point(...blade(...q))))
 }
 beam([0,-2.36,7.45],[0,-3.3,7.45],.43,iron)
 beam([0,2,7.6],[0,9,.25],.3,wood)
 view('Seminaarinmäki',-758,318,6,24,16,34);view('Yliopisto',-906,304,6,-36,25,170)
 flush('Seminaarinmäki • Mamsellimylly')
 // Beach café terraces and wooden steps.
 function terrace(x,y,a,w,d){
  at(x,y,a)
  solid(0,0,-.64,w,d,1.17,wood)
  for(let i=-w/2;i<w/2;i+=.42)solid(i,0,.53,.39,d,.03,'bf986d')
  for(let i=-w/2;i<w/2-1;i+=2){
   if(Math.abs(i+1)<2.1)continue
   for(let h of [.65,1.51])solid(i+1,d/2,h,2,.1,.09,pale)
   solid(i,d/2,.55,.1,.1,1,pale)
   for(let s of [0,1])beam([i,d/2,.66+s*.84],[i+2,d/2,1.5-s*.84],.065,pale)
  }
  for(let j=0;j<4;j++)solid(0,d/2+j*.37,-.31,4,.4,.88-j*.15,wood)
  for(let i=-2;i<=2;i++){
   const u=i*w/5
   ring(u,0,.54,.08,.8,.08,iron);ring(u,0,1.34,.73,.11,.73,wood)
   for(let s of [-1,1])solid(u+s,0,.55,.49,.5,.5,iron)
   if(i%2===0){ring(u,0,1.43,.045,1.32,.045,iron);ring(u,0,2.7,1.79,.42,.12,'344466',4)}
  }
 }
 terrace(-2142,678.45,-20,17,6.58)
 // Lower deck and white cross-braced rail on the quay.
 at(-2140.52,682.62,-20,elevation(-2142,678.45))
 solid(0,0,-1.15,16.9,2.23,1.31,wood)
 for(let j=-4;j<4;j++){
  const a=2.1*j
  solid(a,1,.13,.105,.1,1.16,pale)
  solid(a+1.05,1,1.21,2.1,.11,.08,pale)
  for(const s of [-1,1])beam([a,1,.72+s*.44],[a+2.1,1,.72-s*.44],.076,pale)
 }
 // Rantatalo. The long beach deck extends west along the roof ridge.
 const beach=at(-1942.45,749.65,-15.16,elevation(-1942.45,749.65))
 solid(-17.2,0,-1.25,17.4,11.45,1.52,'ad8058')
 solid(-13.1,0,.27,8.6,11.39,.06,'758245')
 for(let j=0;j<4;j++){
  solid(-12-j*3.25,5.53,.28,2.68,1.86,2.31,'635849')
  solid(-12-j*3.25,5.53,2.59,2.93,2.07,.15,'9c9b95')
 }
 for(let j=0;j<4;j++)for(let k=0;k<3;k++){
  const a=-13.6-j*3.22,b=-3.8+3.37*k
  solid(a,b,.33,.15,.15,.76,iron)
  solid(a,b,1.09,1.35,.86,.08,'c2ab89')
  for(let m of [-1,1])solid(a,b+m*.89,.35,.58,.55,.44,(k+j)%2?'a9bd65':'e8e1ca')
 }
 for(const [a,b] of [[-12,-5.43],[-19,-5.43],[-24,-5.43],[-24,4.7]]){
  ring(a,b,.22,.21,4.16,.14,'876648')
  for(let k=0;k<9;k++){
   const leaf=(r,t,z)=>beach(a+r*cos(k*.698+t),b+r*sin(k*.698+t),z)
   face('4c8159',leaf(0,0,4.3),leaf(1.47,-.25,4.83),leaf(2.62,0,3.98),leaf(1.47,.25,4.83),8)
  }
 }
 for(let j=0;j<11;j++){
  const [x,y]=beach(-28,-7+j*1.35,0)
  at(x,y,-15)
  solid(0,0,.18,1.73,.78,.19,['f6cc45','93c339','e78144','65aec5'][j%4])
  solid(.74,0,.37,.11,.73,.68,wood)
 }
 for(let i=0;i<6;i++)bench(-2010+i*5,652-i*1.5,-16)
 view('Poroholma',-2165,711,3,-47,30,188)
 view('Ruormiehen terassi',-2143,675,2,171,15,37)
 view('Rantatalo',-1949,753,2,-109,17,48)
 view('Hiekkaranta',-1975,735,1,-125,26,92)
 view('Lomakeskus',-2002,641,2,130,27,84)
 flush('Poroholma • terraces and beach')
 // Moorings and the two historic sailing vessels.
 for(let [x,y,a,l] of [[-2222,715,7,31],[-2191,718,12,24]]){
  at(x,y,a,-datum)
  for(let s of [-1,1]){
   face(iron,point(-l*.48,s*2.4,.05),point(l*.46,s*2.4,.05),point(l*.4,s*3,2.1),point(-l*.5,s*3,2.1))
   face(iron,point(l*.4,s*3,2.1),point(l*.46,s*2.4,.05),point(l*.6,0,2.6))
   solid(0,s*2.95,2,l*.8,.15,.23,pale)
  }
  solid(-l*.05,0,1.91,l*.9,5.89,.2,wood)
  solid(-l*.24,0,2.1,5,4,2.14,pale)
  for(const u of [-.14*l,.23*l]){
   ring(u,0,2,.23,20,.084,wood)
   for(const h of [10,14,18])solid(u,0,h,.14,13-h*.38,.15,wood)
   for(const s of [-1,1])beam([u,0,21],[u+s*5,s*2.5,2],.062,iron)
  }
 }
 flush('Poroholma • harbour ships')
 // The open-air pool has a 50 m basin aligned with the surveyed footprint.
 // Level the slab against the highest sample in its footprint.
 const pool=frame(-2087,1054,-23.4)
 let rim=-Infinity
 for(let x=-28;x<=28;x+=4)for(let y=-12;y<=16;y+=4)rim=Math.max(rim,elevation(...pool(x,y)))
 at(-2087,1054,-23.4,rim-.25)
 solid(0,0,-4.23,57,23,4.66,'dbd7c6')
 solid(0,0,.43,51,17.8,.12,'4eb5c0')
 for(let j=-3;j<4;j++)solid(0,j*2.35,.565,50,.12,.075,j%2?'f6e8ac':'5482a9')
 for(let j=0;j<5;j++)solid(0,12+j*.83,-.2,46,.86,.92+j*.37,light)
 for(let s of [-1,1])solid(26,s*1.35,.46,.38,.42,9.95,pale)
 for(let j=0;j<3;j++)solid(24.4,0,3.37+j*3.47,4.1,3.22,.19,pale)
 view('Maauimala',-2087,1054,3,28,30,85)
 flush('Otanlahti • swimming pool')
 // Three seating sectors follow the fan-shaped roof.
 at(-1912,1043,-35)
 for(let i=0;i<24;i++){
  const arc=(j,r,z)=>point(r*sin((j-12)*.064),-r*cos((j-12)*.064),z)
  for(let j=0;j<12;j++){
   const r=10+j*.88,h=j*.32
   face('84776a',arc(i,r,h),arc(i+1,r,h),arc(i+1,r+.89,h),arc(i,r+.89,h))
   face('a59c90',arc(i,r,h-.34),arc(i+1,r,h-.34),arc(i+1,r,h),arc(i,r,h))
   if(i%8)face(wood,arc(i,r+.23,h+.46),arc(i+1,r+.23,h+.46),arc(i+1,r+.74,h+.46),arc(i,r+.74,h+.46))
  }
  face('575353',arc(i,9,7),arc(i+1,9,7),arc(i+1,21,8.35),arc(i,21,8.35))
  if(i%4===0)ring(20*sin((i-12)*.064),-20*cos((i-12)*.064),-.3,.14,8.63,.14,wood)
 }
 solid(0,-4,-.54,16,8,1.08,wood);solid(0,.1,0,15,.3,5,'594535')
 view('Kesäteatteri',-1922,1033,3,146,29,53)
 flush('Rauman kesäteatteri')
 for(const [x,y,a,l,w,type] of pitches){
  const Q=frame(x,y,a)
  for(let s of [-1,1]){
   const net=['volley','padel','tennis'].includes(type)
   const [u,v]=Q(net?0:s*l/2,net?s*w/2:0)
   at(u,v,a)
   if(type==='football'||type==='rink'||type==='training'){
    const r=type==='rink'?1.1:3.66,h=type==='rink'?1.4:2.44
    for(let b of [-r,r]){
     solid(0,b,-.2,.12,.12,h+.25,pale)
     beam([0,b,h],[s*1.7,b,.05],.067,pale)
    }
    solid(0,0,h,.14,2*r,.12,pale)
    for(let j=-r;j<r;j+=.42)beam([0,j,h],[s*1.7,j,.05],.022,'c7c7bc')
   }else if(net&&type!=='volley'){
    ring(0,0,-.17,.055,1.27,.055,iron)
    solid(0,-s*w/4,.96,.08,w/2,.055,pale)
   }else if(type==='volley'){
    ring(0,0,-.2,.075,2.77,.075,iron)
    solid(0,-s*w/4,2.4,.08,w/2,.12,pale)
   }
   for(let b of [-1,1]){
    const [X,Y]=Q(l*.43*s,(x===-1743?46.3:w*.5+2.6)*b)
    at(X,Y,a)
    if(net||type==='training')continue
    if(x===-432){
     ring(0,0,-.6,.27,20.6,.12,light,8)
     for(const side of [-1,1])beam([0,0,17],[side*2.35,0,22],.092,light)
     for(let j=0;j<4;j++){
      solid(0,0,20+j*.68,4.92,.1,.09,light)
      for(let k=0;k<6;k++){
       solid((k-2.5)*.81,0,20+j*.68,.55,.44,.51,iron)
       solid((k-2.5)*.81,-b*.24,20.06+j*.68,.48,.06,.42,pale)
      }
     }
     continue
    }
    ring(0,0,-.6,.18,12.6,.10,light,8)
    solid(0,0,11.86,2.4,.46,.97,iron)
    for(let i=-1;i<=1;i++)solid(i*.74,-b*.25,12,.62,.06,.55,pale)
    if(type==='pesis')for(let j=0;j<10;j++)ring(j*s*-.95,0,0,.052,4,.052,iron,5)
   }
  }
  flush(type+' • '+x)
 }
 // Covered home plate stand and stepped seating at Fera.
 at(-1559,727,-83)
 for(let j=0;j<5;j++){
  solid(0,4.36+j*.68,-.46,24,.76,1.97-j*.29,'889095')
  solid(0,4.36+j*.68,1.51-j*.29,24,.59,.14,'526977')
 }
 for(let j=-2;j<=2;j++)solid(j*5.87,4,-.14,.11,.14,4.31,iron)
 face('3c4e60',point(-12.4,3.55,4.4),point(12.4,3.55,4.4),point(12.4,8.2,3.85),point(-12.4,8.2,3.85),2)
 flush('Fera • stand')
 view('Otan kentät',-1724,808,2,27,43,265)
 view('Talviharjoitteluhalli',-679,-765,9,38,21,172)
 view('Buena Vista Stadion',-442,-744,3,7,9,72)
 view('Äijänsuo',-543,-808,6,-13,36,380)
 view('Pyynpään tekonurmi',-247,1149,2,14,32,144)
 // Railings, shaded seats, and play equipment.
 function play(x,y){
  at(x,y,6)
  for(let u of [-2,2]){
   for(let s of [-1,1])for(let t of [-1,1])solid(u+s*.95,t*.95,-.2,.12,.12,3.68,wood)
   solid(u,0,1.48,2,2,.19,'deac52')
   ring(u,0,3.48,1.73,.91,0,u>0?'64939c':'b05242',4)
  }
  solid(0,0,1.53,2,1.3,.14,wood)
  face('c45b39',point(3,-.56,1.65),point(3,.56,1.65),point(6,.56,.14),point(6,-.56,.14))
  for(let i of [-9,-5]){
   for(let s of [-1,1])beam([i,s*1.25,0],[i,0,3],.15,wood)
  }
  solid(-7,0,3,4.4,.16,.16,wood)
  for(let i of [-8,-6]){
   for(let s of [-1,1])solid(i+s*.34,0,.62,.025,.025,2.44,iron)
   solid(i,0,.56,.8,.36,.1,red)
  }
  bench(x,y-5,0)
 }
 play(-571,179);play(-969,-103);play(-51,1236)
 view('Keskuspuisto',-555,182,2,18,30,75)
 view('Kipparinpuisto',-974,-104,2,-33,27,72)
 view('Pyynpään koulu',-70,1287,4,36,20,115)
 view('Pyynpään päiväkoti',44,1267,3,-32,23,85)
 view('Raumanmeri ja kirjasto',175,1415,5,23,31,211)
 flush('Leikkipuistot')
 // Concrete banks, a hip, and grind rail in the school recreation area.
 at(-93,1234,11)
 solid(0,0,-.46,21,12,.59,'adaba6')
 for(let s of [-1,1]){
  face('bcbdb9',point(s*6,-4,.14),point(s*6,4,.14),point(s*10,4,1.49),point(s*10,-4,1.49))
  solid(10*s,0,.13,.32,8,1.38,'a6a6a2')
 }
 solid(0,1,.14,4,1.2,.54,'a3a6a0')
 for(let s of [-1,1])solid(s*2,-2,.14,.08,.08,.49,iron)
 solid(0,-2,.63,4.4,.1,.09,iron)
 view('Skeittirata',-93,1234,1,26,21,33);flush('Skeittirata')
 for(let [x,y] of [[-1527,1524],[-1564,1640],[-1533,1452]])stop(x,y,0)
 for(let i=0;i<12;i++){
  const x=-1485+i*13,y=1482+sin(i)*10
  tree(x,y,6.6+cos(i*3)*2)
  if(i%3===0)bench(x,y-3,0)
 }
 for(let i=0;i<12;i++){
  const x=367+25*cos(i*.524),y=-709+25*sin(i*.524)
  if(i>7&&i<11)continue
  tree(x,y,5+cos(i*3))
  if(i%3===0)bench(x,y-3,i*30)
 }
 view('Lönnströmin puisto',-1408,1485,3,-51,31,166)
 view('Kappelinsalmi',-1538,1552,1,19,32,182)
 view('Suvitie',-1795,1165,3,40,25,170)
 view('Vesitorninmäki',367,-709,8,30,31,127)
 flush('Puistot')
 // Stops from individual mapped platform nodes. No station hall.
 for(const [x,y] of [[21.7,273.9],[19.2,254.5],[5.5,262.8],[16,234.4],[.7,230.5],[14.7,217.3],[21.1,264]])stop(x,y,80)
 for(const [x,y] of [[7,242],[13,269]]){
  at(x,y,82);solid(0,0,.36,12,2.56,2.89,'e9e9df')
  solid(0,0,1.38,12.12,2.61,1.33,'344558')
  for(let j=-5;j<6;j+=1.55)solid(j,0,1.38,.074,2.66,1.34,iron)
  solid(0,0,.72,12.05,2.62,.45,'397daa')
  for(let u of [-3.8,3.8])solid(u,0,.03,1.08,2.65,.85,iron)
 }
 view('Uusi linja-autoasema',17,252,2,112,29,79)
 flush('Linja-autoasema')
 for(const [x,y,a,n,m] of [[877,895,24,16,4],[930,979,3,11,1],[-142,486,-5,18,4],[-35,438,5,8,2],[-206,-90,-6,0,0]]){
  const Q=frame(x,y,a)
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
   const [X,Y]=Q((i-(n-1)/2)*2.65,(j-(m-1)/2)*12)
   at(X,Y,a);solid(1.3,0,.08,.092,5,.03,pale)
   if(sin(i*22.3+j*5.7)>.02)car(X,Y,a+90,i+3*j)
  }
  flush('Pysäköinti '+x)
 }
 view('Oras',830,1040,6,26,37,439)
 view('Citymarket',-283,502,5,8,24,189)
 view('Prisma',234,520,4,28,32,238)
 view("McDonald's",15,420,2,15,20,47)
 view('Papinhaka',-509,1087,5,-25,30,219)
 view('Kaupungintalo',-379,67,7,86,20,86)
 view('Pääkirjasto',-518,-210,4,-33,24,117)
 view('Syväraumanlahti',-2040,1321,1,-37,30,204)
 view('Hakunintie',38,560,2,42,18,115)
}

// A single lettering atlas for distant retail and factory façades.
function districtSigns(scene){
 const marks=[
  [15688488,-352.5,462.9,-278.2,456.8,'K-CITYMARKET','#bc3931',27],
  [15688491,236.6,466.74,288.5,470.8,'PRISMA','#177338',22],
  [118337736,-518.1,1064.8,-481.5,1080.6,'K-RAUTA','#df641d',14],
  [118337740,-471.4,981,-441.9,994.1,'LIDL','#154091',6],
  [37095322,2.1,411.4,29.1,415.1,"McDonald’s",'#3d413b',7],
  [114316209,857.8,1011,945.3,1014.9,'Oras','#cc2029',8],
  [122118556,-522.1,-257.34,-507.7,-258.83,'KIRJASTO','#78908f',14],
  [0,-442.25,-743.55,3.98,-5.7,'BUENA VISTA STADION','#ece8df',24],
  [1,-679.1,-759.2,-5.28,-64.75,'TALVIHARJOITTELUHALLI','#737b84',12]]
 const sheet=document.createElement('canvas')
 sheet.width=512;sheet.height=128*marks.length
 const pen=sheet.getContext('2d'),pos=[],uv=[]
 pen.textAlign='center';pen.textBaseline='middle'
 marks.forEach(([id,x,y,u,v,name,col,w],i)=>{
  let z,P,h=Math.min(w*.21,2.2)
  if(id===0||id===1){
   const Q=frame(x,y,u)
   P=frame(...Q(0,v).slice(0,2),u)
   if(!id){z=elevation(-442,-751)+2.12;h=1.36}
   else{
    const V=frame(x,y,84.72)
    z=[[-54.61,0],[54.61,0],[0,36.1],[0,-36.1]].reduce((a,p)=>a+elevation(...V(...p))/4,0)+5.71
    h=1.17
   }
  }else{
   const p=outerHouses.find(h=>h[0]===id)[3]
   z=p.reduce((a,b)=>a+elevation(...b),0)/p.length+districtPlans[id][2]
   if(id===122118556)z-=.34
   P=frame((x+u)/2,(y+v)/2,Math.atan2(v-y,u-x)/rad)
  }
  pen.fillStyle=col;pen.fillRect(0,i*128,512,128)
  pen.fillStyle=id===0?'#266853':id===1?'#24272d':id===37095322?'#ffcd37':'#fff'
  pen.font='bold 92px Arial';pen.fillText(name,256,i*128+68,478)
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
   pos.push(...P(w*(a-.5),-.36,z-.06-h*(1-b)));uv.push(.01+.98*a,1-(i+.97-b*.94)/marks.length)
  }
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshBasicMaterial({map:tex})
 const mesh=new T.Mesh(g,mat)
 mesh.name='Building signs'
 scene.add(mesh)
 return mesh
}
