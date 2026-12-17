// Signed approach bearings relative to each deck, from the two adjacent road segments.
const approachTurns={"113369990": [-0.08734, 0.03439], "751627376": [0.12713, -0.00844], "4215934": [0.04469, -0.04558], "11819103": [-0.00444, -0.00603], "13051987": [0.01312, -0.0473], "13051995": [0.00492, -0.01229], "13273412": [0.04267, -0.05124], "13871057": [-0.10729, -0.03848], "13876380": [0.17458, -0.0371], "15801865": [-0.02149, -0.0323], "16581726": [-0.05973, 0.05527], "20888878": [-0.02596, -0.01989], "21131225": [0.02189, -0.02073], "22719889": [0.00205, -0.04718], "35973425": [-0.0025, -0.00138], "42776568": [-0.02856, -0.02856], "96445889": [-0.00347, -0.04482], "96548183": [0.06091, -0.08122], "111798369": [0.05435, -0.00592], "316578976": [0.03792, 0.07497], "725765395": [-0.05516, 0.06522], "725765397": [-0.0835, 0.02838], "13052005": [-0.01864, -0.00556], "17333139": [0.00958, 0.0165], "17333489": [0.00179, 0.01432], "123042073": [-0.0692, 0.11834], "124719749": [0.01526, -0.00936], "129200075": [-0.01888, -0.0504], "499451523": [-0.02602, 0.08463], "1169256006": [-0.02587, -0.04709], "1214427243": [0.01389, 0.01585], "13054944": [0.19319, -0.14654], "15260108": [-0.00164, -0.00206], "15260116": [-0.00649, 0.02504], "15689857": [-0.04999, 0.0455], "15802491": [0.06296, -0.00236], "33725869": [-0.02484, 0.04403], "34524123": [-0.13017, 0.04824], "11753626": [0.09063, -0.04911], "12862986": [-0.00295, -0.05449], "13273355": [-0.0007, 0.01068], "459637995": [0.20665, -0.06858], "459638010": [-0.01416, 0.0341], "459638018": [0.16, -0.04879], "479713472": [0.06964, -0.00834], "832581216": [-0.04326, 0.00431], "1162032493": [0.39481, -0.04661], "1233290747": [0, -0.00451]}
// Parallel mapped paths are integrated into the corresponding deck.
const sharedDecks=new Set([58985900,112475071,539385033,756349474,128395400,50490034,35973422,35973425,35973428,1348502530])
const bridgeViews={}
// Two deck meshes above the mapped cycle tunnels. Keep both carriageways on
// one continuous grade and vary the median as they converge to the east.
for(const b of cycleCuts)bridgeWays.push([b.id,'cycle-deck','','',[],[]])
function cycleDeck(b,add){
 const P=frame(b.x,b.y,b.a/rad),w=b.half
 const z=u=>b.z+b.slope*u
 const pt=(u,v,h=0)=>P(u+(b.sk||0)*v,v,z(u+(b.sk||0)*v)+h)
 point=pt
 const band=(a,e,left,right,h,col)=>{
  const at=(f,x)=>typeof f==='function'?f(x):f
  face(col,pt(a,at(left,a),h),pt(e,at(left,e),h),pt(e,at(right,e),h),pt(a,at(right,a),h),h>0?44:0)
 }
 const divided=w>6
 const taper=b.id===129163016
 const lo=u=>taper?-4.89+.059*u:divided?-w*.5:0,hi=u=>taper?2.99-.064*u:divided?w*.5:0
 const edgeLo=u=>taper?lo(u)-2.275:-w+.2,edgeHi=u=>taper?hi(u)+3.875:w-.2
 const asphalt=['service','residential'].includes(b.kind)?'858486':'76777a'
 for(const side of [-1,1]){
  const edge=side<0?edgeLo:edgeHi
  // Backfill the cut behind each portal cheek, up to the underside.
  solid(side*7.795,0,-6,8.41,2*w,5.55,'74805a')
  solid(side*3.35,0,-6,.48,2*w+.035,5.56,'928f85')
  for(const end of [-1,1]){
   const bank=(u,v,h)=>pt(side*u,end*(w+v),h)
   face('77885a',bank(3.59,0,-.45),bank(11.98,0,-.45),bank(11.98,3,-2.5),bank(3.59,3,-4.3))
   face('928f85',bank(3.59,0,-.45),bank(3.59,3,-4.3),bank(3.59,3,-6),bank(3.59,0,-6))
  }
  solid(0,side*(w-.08),-.51,19,.19,.64,'b7b3a8')
  solid(0,side*(w-.08),.53,19,.12,.24,'858a89')
  solid(0,side*(w-.08),1,19,.09,.07,'a8aaa4')
  for(let u=-9;u<=9;u+=3)solid(u,side*(w-.08),0,.085,.085,1,'696e72')
  if(!b.kind||b.kind==='trunk')band(-12,12,u=>edge(u)-side*.34-.075,u=>edge(u)-side*.34+.075,.026,'eeeadd')
 }
 solid(0,0,-.44,24,2*w,.44,asphalt)
 band(-12,12,-w,w,.009,asphalt)
 band(-12,12,-w,w,-.445,'706f6a')
 if(taper)band(-12,12,u=>lo(u)+2.275,u=>hi(u)-3.875,.021,'93917c')
 if(b.id===115467977)band(-12,12,-.45,.45,.021,'93917c')
 if(b.id===24871200)band(-12,12,.85,1.3,.021,'93917c')
 const center=u=>b.id===24871200?-3.5:hi(u)
 if(b.id!==115467977&&!['service','residential'].includes(b.kind))for(let u=-10;u<11;u+=taper?5:9)band(u,u+(taper?1.65:3),x=>center(x)-.072,x=>center(x)+.072,.03,'eeeadd')
 // Feather both deck ends onto the measured road surface.
 for(const sign of [-1,1])for(let i=0;i<12;i++){
  const join=(u,j)=>{
   const v=w*(j/6-1),[x,y]=pt(sign*u,v)
   return [x,y,T.MathUtils.lerp(z(sign*u+(b.sk||0)*v)+.01,elevation(x,y)+.035,(u-12)/4)]
  }
  face(asphalt,join(12,i),join(16,i),join(16,i+1),join(12,i+1),44)
 }
 add(finish(),{label:(b.name||'Äyhönjärventie')+' underpass',bridge:b.id,bake:'span'+b.id})
}
function buildBridges(add){
 for(const [id,type,surface,name,path,blocked=[]] of bridgeWays){
  if(type==='cycle-deck'){cycleDeck(cycleCuts.find(b=>b.id===id),add);continue}
  if(sharedDecks.has(id))continue
  const church=id===13876380,iso=id===42776568,kallio=id===13051995,valta=id===13051987
  const stone=kallio||valta,nort=id===13052005,kaunis=id===13871057,wide=id===20888878,port=id===21131225
  const rail=type==='rail',walk=['cycleway','footway','path'].includes(type)
  const kaija=id===37061322,king=id===13871066,north=id===13876389
  const wood=surface==='wood'||[13876389,128273419].includes(id)
  const central=stone||church||iso||nort||kaunis||wood||id===13871066
  const canal=[37061322,20888878,20903019,21131225,20888932,98446641,1263423089].includes(id)
  const [x,y]=wide?[-698.2,-183.6]:path[0],[u,v]=wide?[-695.8,-160.3]:path.at(-1)
  const angle=Math.atan2(v-y,u-x)/rad,P=frame(x,y,angle)
  const pad=stone?5:central?3.2:canal?1.5:0,L=hypot(u-x,v-y)+2*pad
  // Widths in metres from the connecting ways, following renderedRoad.
  const single=[13273412,96548183,725765395,725765397,459637995,459638018,123042073,1169256006,832581216].includes(id)
  const split=single||[17333139,17333489,12862986,124719749,1214427243].includes(id)
  // The mapped one-way segments include turn pockets on these decks.
  const turnPair=[13273412,725765395,96548183].includes(id)
  const doubleWhite=[4215934,15801865,13273355].includes(id)
  const solidWithDash=[15260116,459638010,11819103].includes(id)
  const edgeLines=type==='trunk'||[96445889,111798369,96548183,725765397].includes(id)
  const lanes=id===124719749?3:turnPair?2:single||type==='service'||type==='residential'&&!nort?1:id===129200075?4:id===17333489?3:2
  const roadWidth=single?(type==='trunk'?(id===832581216?4.2:4.3):7.3):
    id===124719749?11.3:id===1214427243?9:id===129200075?13:type==='trunk'?(split?(lanes===3?11.3:7.75):8.7):
    type==='secondary'?(id===13054944?6.9:7.3):type==='service'?3.25:5.6
  const regular=!walk&&!rail&&!central&&!canal&&id!==11753626
  const w=stone?9.25:wide?10.7:nort?6.25:kaunis?5.8:port?4.4:church?3.12:iso?2.36:rail?2.02:walk?(wood?1.12:type==='cycleway'?1.55:1.04):id===11753626?5.15:roadWidth/2+.28
  const shift=kaunis?1.75:0
  const ground=(s,b=0)=>{const [a,c]=P(s-pad,b+shift);return elevation(a,c)}
  // Sample the intact carriageway beyond eroded DEM abutments.
  const raised=[15689857,751627376,4215934,13273412,22719889,96548183,725765395,725765397,123042073,1169256006,499451523,34524123,459637995,459638010,459638018].includes(id)
  const z0=raised?Math.max(ground(0),ground(-12)):ground(0),z1=raised?Math.max(ground(L),ground(L+12)):ground(L)
  const floor=id===15689857?waterZ(x)+1.2:central||canal?waterZ(x)+(stone?1.85:wood?1.04:canal?1.85:1.4):-100
  const level=id===1263423089?harbourRailLevel:rail&&canal?floor:Math.max(floor,z0+.1,z1+.1)
  const crossing=id===11753626,overpass=id===495915707
  const lensu=id===11819103
  // VT8 over VT12. Anchor to the embankment crests rather than the DEM cut below.
  const approach=.5*(ground(-8)+ground(-14)),exit=.5*(ground(L)+ground(L+7))
  const z=s=>crossing?.16+approach+(exit-approach)*s/L:lensu?8.37-.009*s:overpass?z0+.14+(z1-z0)*s/L+6.6*Math.min(1,s/37,(L-s)/37):central||canal||id===15689857||id===751627376?level:z0+.105+(z1-z0)*s/L
  point=(s,b,h)=>P(s-pad,b+shift,z(s)+h)
  const q=point
  const strip=(a,b,c,d,h,col,k=0)=>face(col,q(a,c,h),q(b,c,h),q(b,d,h),q(a,d,h),k)
  const iron=kaija?'49463e':king?'aa9b79':church?'292c2a':wood?'89634e':nort?'869490':kaunis?'333b42':port?'49433b':'636c71'
  const deck=king?'b2a28b':kaija?'8e8371':wood?'897561':stone?'817e7b':church||iso?'999792':walk?'98958f':regular?(['service','residential'].includes(type)?'858486':'76777a'):nort?'858486':'76777a'
  const title=crossing?"VT8 × VT12":({13876380:'Kirkkosilta',13051995:'Kalliokatu bridge',13051987:'Valtakatu bridge',13876389:'Northern timber bridge',42776568:'Isopoikkikatu bridge',20888878:'Vähämaanpuisto bridge',21131225:'Anderssoninsilta close',13052005:'Nortamonkatu bridge',13871057:'Kaunisjärvenkatu bridge',13871072:'Itäkatu bridge',37061322:'Kanali footbridge',20903019:'Laivurinpolku',13871066:'Kuninkaankatu bridge'})[id]
  if(title)bridgeViews[title]=[(x+u)/2,(y+v)/2,z(L/2)+.9,north?168:valta?-73:id===13871072?-80:church?-12:iso?0:kallio||valta?-98:wide?-6:nort?-5:kaunis?-17:port?173:angle-120,north?10:valta?34:id===13871072?44:stone?12:central?16:21,valta?31:id===13871072?15:stone?24:wide?41:central?19:Math.max(28,L*1.3)]
  if(overpass){
   for(let i=0;i<L;i+=2){
    const end=Math.min(i+2,L)
    for(let s of [-1,1])face(iron,q(i,w*s,-.42),q(end,w*s,-.42),q(end,w*s,0),q(i,w*s,0))
   }
  }else solid(L/2,0,-.42,L,w*2,.42,deck)
  if(id===1263423089){
   for(const at of [.75,L-.75])solid(at,0,-4.65,1.52,2*w,4.24,'777470')
  }
  // Sample the middle of the road as well as the shadowed rail edges.
  const paving=stone?41:church||iso||regular||crossing||wide||port||nort||kaunis?43:0
  const rows=central||canal||overpass?Math.ceil(L/2):2,cols=central||canal?Math.ceil(w*1.6):2
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++)
   strip(L*i/rows,L*(i+1)/rows,w*(2*j/cols-1),w*(2*(j+1)/cols-1),.008,deck,paving)
  const ramp=raised?12:crossing?9:lensu?10:stone?5:canal?8:wood?1.35:central?2.8:1.6
  // Carry paint and shoulder bands over the same four grade intervals as the asphalt.
  const widthAt=t=>id===17333489?7.75+3.55*t/L:id===124719749?9+2.3*t/L:id===1214427243?4.2+4.8*t/L:roadWidth
  const paintRoad=(a,b,sample)=>{
   const line=(offset,size,color,h=.037)=>{
    const at=(t,j)=>{const p=sample(t,offset(widthAt(Math.min(L,Math.max(0,t))))+j*size/2);p[2]+=h;return p}
    face(color,at(a,-1),at(b,-1),at(b,1),at(a,1))
   }
   for(const side of [-1,1]){
    line(width=>side*(width/2+.12),.23,'a09c91',.018)
    if(edgeLines)line(width=>side*(width/2-.28),.14,'dcdad0')
   }
   for(let i=0;i<lanes;i++)for(const side of [-1,1])
    line(width=>width*((i+.5)/lanes-.5)+side*.82,.4,'717275',.017)
   if(doubleWhite||id===499451523){
    for(const side of [-1,1])line(()=>side*(id===499451523?.54:.125),.125,'edece5')
    return
   }
   if(solidWithDash)line(()=>-.14,.13,'edece5')
   if(id===124719749){
    for(const side of [-1,1])line(width=>side*width/6,.14,'e8e7dd')
    return
   }
   if(id===1214427243||id===33725869)return
   const period=split?5:9,len=split?1.65:3
   for(let i=1;i<lanes;i++)for(let j=Math.floor(a/period)*period;j<b;j+=period){
    const from=Math.max(a,j),to=Math.min(b,j+len)
    if(to<=from)continue
    const off=t=>{const width=widthAt(Math.min(L,Math.max(0,t)))
     if(solidWithDash)return .12
     return id===17333489?(i===1?0:3.875)+(width-7.75)*(i===1?-1.883:-1.992)/3.55:width*(i/lanes-.5)}
    const at=(t,k)=>{const p=sample(t,off(t)+k*.0725);p[2]+=.04;return p}
    face('e3e1d6',at(from,-1),at(to,-1),at(to,1),at(from,1))
   }
  }
  if(regular)paintRoad(0,L,(t,v)=>q(t,v,0))
  if(id===499451523)for(let t=1;t<L-1;t+=3.8)
   face('ebe9dd',q(t,-.5,.04),q(t+.28,-.5,.04),q(t+1,.5,.04),q(t+.72,.5,.04))
  if(id===124719749||id===17333489){
   // Direction arrows at the lane fan before the signals.
   const t=L*.62,span=widthAt(t)/3
   for(const side of [-1,0,1]){
    const v=side*span,turn=id===17333489?side===-1?-1:0:side===1?1:0
    strip(t-1.6,t+.6,v-.095,v+.095,.034,'ebe9df')
    if(turn)strip(t+.45,t+.64,Math.min(v,v+.65*turn),Math.max(v,v+.65*turn),.034,'ebe9df')
    const arrow=(f,r)=>turn?q(t+.54+r,v+turn*f,.037):q(t+.55+f,v+r,.037)
    face('ebe9df',arrow(.98,0),arrow(.25,.36),arrow(.25,-.36))
   }
  }
  for(const s of [-1,1]){
   const end=s<0?0:L
   const land=(a,b)=>{
    const t=end+s*a,r=a/ramp
    if(regular||crossing){
     const angle=approachTurns[id]?.[s<0?0:1]||0
     const c=cos(angle),sn=sin(angle)
     const width=widthAt(end)
     const lateral=b*(1+r*((width/2+.28)/w-1))
     const [X,Y]=q(end+s*a*c-lateral*sn*r,s*a*sn+lateral*(1+r*(c-1)),0)
     return [X,Y,(1-r)*z(end)+r*(elevation(X,Y)+.025)]
    }
    const [X,Y]=q(t,b,0)
    if(id===1263423089)return [X,Y,harbourTrack(X,Y,ground(t,b))+.012]
    return [X,Y,(1-r)*z(end)+r*(ground(t,b)+(wood?-.035:.025))]
   }
   for(let j=0;j<4;j++)for(let m=0;m<6;m++){
    const a=ramp*j/4,b=ramp*(j+1)/4,c=w*(m/3-1),d=c+w/3
    face(deck,land(a,c),land(b,c),land(b,d),land(a,d),paving)
   }
   if(id===1263423089)for(const side of [-w,w]){
    const foot=t=>q(end+s*t,side,ground(end+s*t,side)-level-.5)
    for(let i=0;i<4;i++){
     const a=ramp*i/4,b=a+ramp/4
     face('696660',land(a,side),land(b,side),foot(b),foot(a))
    }
   }
   // The raised paving descends to meet the ground at each abutment.
   if(stone||wide||kaunis||nort||port)for(const side of [-1,1]){
    if(kaunis&&side<0)continue
    const inner=stone?3.25:wide?6.75:nort?3.8:kaunis?2:3.4
    const at=(a,v)=>{const p=land(a,v*side);p[2]+=.018+.124*(1-a/ramp);return p}
    for(let j=0;j<4;j++){
     const a=ramp*j/4,b=ramp*(j+1)/4
     face('bcb6ab',at(a,inner),at(b,inner),at(b,w),at(a,w),42)
     face('978f83',at(a,inner),at(b,inner),land(b,inner*side),land(a,inner*side))
    }
   }
   if(regular)for(let j=0;j<4;j++){
    const a=end+s*ramp*j/4,b=end+s*ramp*(j+1)/4
    paintRoad(Math.min(a,b),Math.max(a,b),(t,v)=>land(Math.abs(t-end),v/(1+Math.abs(t-end)/ramp*((widthAt(end)/2+.28)/w-1))))
   }
   if(crossing)for(const side of [-1,1]){
    for(let i=0;i<4;i++){
     const a=i*ramp/4,b=a+ramp/4
     const shoulder=(t,v)=>{const p=land(t,side*v);p[2]+=.021;return p}
     face('878787',shoulder(a,4.01+a/ramp*.44),shoulder(b,4.01+b/ramp*.44),shoulder(b,4.87),shoulder(a,4.87))
    }
   }
   if(crossing)for(const y of [-3.86,-.13,.13,3.86]){
    const stripe=(a,b)=>{
     const r=a/ramp
     const target=Math.abs(y)>1?Math.sign(y)*4.07:y
     const v=land(a,(b+(target-y)*r)/(1+r*(4.63/w-1)));v[2]+=.042;return v}
    for(let i=0;i<4;i++){
     const a=i*ramp/4,b=a+ramp/4
     face('eeeae0',stripe(a,y-.07),stripe(b,y-.07),stripe(b,y+.07),stripe(a,y+.07))
    }
   }
   solid(end-s*.72,0,-3.9,.87,w*2-.08,3.5,stone?'92776b':'807b74')
   if(central||canal)for(let i=0;i<4;i++)solid(end-s*.72,0,-.55-i*.42,1,w*2+.06,.11,'706b63')
  }
  if(crossing){
   // Lower lanes intersect the deck at approximately 25 and 39 m.
   for(const a of [9,50,61]){
    const depth=Math.max(1,z(a)-ground(a)+1.4)
    for(const b of [-2.9,2.9])solid(a,b,-depth,.83,.94,depth-.53,'98968d')
    solid(a,0,-.79,1.15,9.7,.38,'aba79f')
   }
   strip(0,L,-w,w,-.425,'646365')
   for(const side of [-1,1]){
    solid(L/2,side*(w-.12),-.68,L,.26,.81,'b1aea3')
    strip(0,L,side*3.86-.09,side*3.86+.09,.035,'eeeae0')
    strip(0,L,side*4.44-.43,side*4.44+.43,.022,'878787')
    strip(0,L,side*.13-.055,side*.13+.055,.035,'e5e3d8')
   }
  }else if(lensu){
   // Lensunkatu runs at 14.6 m along the span, flanked by two cycle tracks.
   for(const a of [5.4,24]){
    for(const b of [-2.85,0,2.85])solid(a,b,-6,.74,.84,5.48,'968f82')
    solid(a,0,-.8,1.08,8.15,.42,'aba498')
   }
   strip(0,L,-w,w,-.419,'6e6965')
   for(const side of [-1,1]){
    solid(L/2,side*(w-.2),.08,L,.12,.76,'c6c4ac')
    solid(L/2,side*w,-.52,L,.17,.57,'bdb9ac')
   }
  }else for(let i=17;i<L-9;i+=17)if(!blocked.includes(i))solid(i,0,-7,.89,1.56*w,6.6,'8b8880')
  if(overpass){
   for(const side of [-1,1])for(let i=0;i<L;i+=2.4){
    const end=Math.min(i+2.4,L),b=side*(w-.08)
    ring(i,b,0,.052,1.62,.052,'767e84',5)
    for(const h of [.48,1.,1.58])face('929aa0',q(i,b,h),q(end,b,h),q(end,b,h+.05),q(i,b,h+.05))
   }
  }
  if(wood||kaija)for(let j=0;j<L;j+=.21)strip(j,Math.min(L,j+.197),-w,w,.024,['a6937b','b39b81','aa9176'][Math.round(j/.21)%3])
  const curb=stone?3.25:wide?6.75:nort?3.8:kaunis?2:port?3.4:0
  const beam=(a,b,c,d,y,h,col)=>{
   for(const side of [-.035,.035])face(col,q(a,y+side,b),q(c,y+side,d),q(c,y+side,d+h),q(a,y+side,b+h))
   face(col,q(a,y-.035,b+h),q(c,y-.035,d+h),q(c,y+.035,d+h),q(a,y+.035,b+h))
  }
  for(const s of [-1,1]){
   if(crossing){
    const y=s*(w-.18)
    for(let i=0;i<=30;i++)solid(i*L/30,y,0,.1,.11,1.05,iron)
    solid(L/2,y,.43,L,.17,.32,'8c9293')
    solid(L/2,y,1,L,.095,.075,'bdbfbe')
    continue
   }
   if(overpass)continue
   // Low acoustic panels along the outer edges, with a solid concrete base.
   const screen=[4215934,15801865,15260108].includes(id)||s<0&&[15260116,459638010,12862986,832581216].includes(id)
   if(screen){
    const from=id===12862986||id===832581216?L*.34:0
    const to=from?L*.66:L
    const y=s*(w-.12)
    solid((from+to)/2,y,0,to-from,.18,.78,'a4a197')
    solid((from+to)/2,y,.78,to-from,.08,.72,'859392')
    solid((from+to)/2,y,1.5,to-from,.1,.06,'686f70')
    for(let t=from;t<=to;t+=3)solid(t,y,.78,.08,.14,.72,'676e72')
    if(!from)continue
   }
   const y=s*(w-.12),paved=curb&&(!kaunis||s>0),h=paved?.135:0
   if(paved){
    solid(L/2,s*(curb+w)/2,.01,L,w-curb,.125,'b4afa7')
    solid(L/2,s*curb,.01,L,.21,.14,'999189')
   }
   if(stone){
    const checked=s===1
    if(checked){
     strip(0,L,curb,w,.146,'85736d')
     const N=Math.round(L/1.65),step=L/N
     for(let j=0;j<N;j++)for(let m=0;m<3;m++){
      const b=curb+.29+m*1.85
      strip(j*step+.13,(j+1)*step-.13,b,b+1.54,.157,'c9c5bc',42)
     }
    }else strip(0,L,-w,-curb,.146,'c3bdb3',42)
    const n=Math.ceil(L/2.5)
    for(let i=0;i<n;i++)solid((i+.5)*L/n,s*(w-.26),h,L/n-.026,.49,.79,i%2?'a48778':'98786d')
    solid(L/2,s*(w-.26),.91,L,.54,.088,'71594d')
    for(let a of [.28,L-.28,L/2])solid(a,s*(w-.26),h,.62,.62,.96,'967566')
    continue
   }
   const n=iso?5:Math.max(2,Math.round(L/(wood?1.45:kaunis?2.6:church?2.45:2)))
   for(let i=0;i<=n;i++){
    const a=i*L/n,r=iso?.24:wood?.105:.084
    solid(a,y,h,r,r,iso?.76:1.08,iso?'797568':iron)
    if((nort||wide||port)&&(i===0||i===n))solid(a,y,h,.35,.35,1.16,'837e75')
    if(i&&(wood||kaunis)){
     const b=(i-1)*L/n
     beam(b,h+.14,a,h+.94,y,.075,iron);beam(b,h+.94,a,h+.14,y,.075,iron)
    }
   }
   for(const k of (iso?[.47]:wood||kaunis?[.12,1]:[.22,.61,1.01]))solid(L/2,y,h+k,L,wood?.14:.087,wood?.095:.055,iron)
   if(kaija){
    solid(L/2,y,.51,L,.14,.12,iron)
    solid(L/2,y,1.04,L,.19,.09,iron)
    for(let j=.1;j<L;j+=.145)solid(j,y,.12,.061,.079,.42,iron)
    for(let a=0;a<L;a+=2)solid(a,y,-.4,.15,.39,.21,'49463e')
   }
   if(wide)solid(L/2,y,h+.28,L,.06,.57,'9baebe')
   if(wood||kaunis||king)for(const e of [-1,1]){
    const a=e<0?0:L
    beam(a,h+1,a+e*1.45,h,y,.084,iron)
   }
  }
  if(nort||port||wide||kaunis)for(let a=wide?3.2:pad;a<L;a+=wide?5:9){
   for(const b of (wide?[-3.55,3.55]:kaunis?[-1.85]:[0]))strip(a,Math.min(L,a+(wide?1.65:3)),b-.072,b+.072,.025,'e5e3d8')
  }
  if(valta)for(let i=-3;i<=3;i++)strip(L-3.1,L-.4,i*.86-.21,i*.86+.21,.028,'696965',41)
  if(wide){
   solid(L/2,0,.01,L,.86,.14,'987666')
   for(let b=-6.3;b<6.4;b+=.88)if(Math.abs(b)>.68)strip(0,2.7,b,b+.43,.03,'eee9d9')
  }
  const lanterns=kaija||king||north||(canal&&walk)
  if(church||iso||port||wide||nort||kaunis||stone||lanterns){
   for(const s of [-1,1]){
    if((church||iso)&&s>0)continue
    const b=(iso?1:church?-1:s)*(w-.49),a=church?L-.4:s<0?.45:L-.45
    const H=church||iso||stone||lanterns?4.2:7.3
    ring(a,b,0,.16,.48,.12,iron)
    ring(a,b,.46,.085,H-.46,.048,iron)
    if(typeof luminaire==='function')luminaire(point(a,H<5?b:b-s*1.46,H<5?H+.21:H-.18),H,true)
    if(H<5){
     ring(a,b,H,.16,.45,.29,'e2d7b6')
     ring(a,b,H+.45,.35,.21,.045,iron)
     ring(a,b,H+.66,.045,.15,.02,iron)
    }else{
     solid(a,b-s*.67,H-.08,.09,1.4,.09,iron)
     solid(a,b-s*1.46,H-.16,.29,.64,.15,'55595a')
    }
   }
  }
  if(church){
   const a=L-2.25,b=w-.78
   ring(a,b,0,.44,.49,.8,'896455',16)
   ring(a,b,.49,.83,.09,.83,'a57860',16)
   ring(a,b,.58,.77,.07,.68,'536335',16,8)
   for(let i=0;i<24;i++)ring(a+.61*cos(i*2.4)*Math.sqrt(i/24),b+.61*sin(i*2.4)*Math.sqrt(i/24),.64,.073,.12,.086,i%3?'e3ba41':'e7cc88',5)
   for(const s of [-1,1])for(let i=0;i<4;i++){
    const b=s*(w+i*1.55)
    solid(L,b,0,.072,.072,1,'292c2a')
    for(const k of [.22,.61,.98])solid(L,b+s*.775,k,.067,1.55,.055,'292c2a')
   }
  }
  if(valta)for(const a of [L+1.5,L+4.4]){
   const b=-w-1.6,H=ground(a,b)-level
   for(const dx of [-.85,.85])solid(a+dx,b,H,.1,.54,.49,'333430')
   for(let i=0;i<4;i++){
    solid(a,b-.23+i*.15,H+.47,2.26,.131,.065,'dba538')
    solid(a,b-.3,H+.58+i*.12,2.26,.07,.102,'dba538')
   }
  }
  // Street furniture anchored to the bank, independent of the deck plane.
  const at=(a,b)=>ground(a,b)-z(a)
  if(north){
   for(const b of [w+1.25,w+2.03]){
    const a=-1.85,h=at(a,b)
    ring(a,b,h,.038,2.38,.038,'787c7e')
    solid(a,b,h+1.76,.08,.54,.63,'f6eee0')
    solid(a,b,h+1.79,.1,.49,.57,'345786')
    for(const k of [.13,.25,.37])solid(a,b+.12,h+1.83+k,.11,.056,.14,'f6eee0')
    for(const k of [2.12,2.27])solid(a,b,h+k,.11,.24,.051,'f6eee0')
    solid(a,b-.1,h+2.12,.11,.05,.19,'f6eee0')
   }
  }
  if(kaija)for(const b of [-w-1.6,w+1.6]){
   const h=at(L+1,b)
   ring(L+1,b,h-.12,.105,.87,.105,'eeede4')
   ring(L+1,b,h+.75,.107,.095,.03,'eeede4')
  }
  if(nort){
   for(let j=0;j<52;j++){
    const a=L+.5+j*.19,b=-w-.35,h=at(a,b)
    solid(a,b,h-.14,.105,.072,1.34,'f0eee3')
    for(const k of [.29,.99])solid(a,b,h+k,.198,.1,.085,'e7e4dc')
   }
  }
  if(port)for(const b of [-4.6,4.6]){
   const a=L+4,h=at(a,b)
   ring(a,b,h,.07,3.8,.055,'767571')
   for(const t of [-1,1]){
    beam(a-.75,h+3-.4*t,a+.75,h+3+.4*t,b,.21,'b54d38')
    beam(a-.66,h+3.06-.35*t,a+.66,h+3.06+.35*t,b-.013,.09,'edbb49')
   }
   for(const dx of [-.21,.21])solid(a+dx,b,h+2.35,.37,.18,.37,'282928')
  }
  if(wide)for(const b of [-w+.25,w-.25]){
   ring(.25,b,.13,.052,3.22,.052,'76777a')
   solid(.25,b,2.38,.08,.82,.82,'f0eee3')
   solid(.25,b,2.41,.1,.76,.76,'2a5da4')
   for(const a of [.19,.31])face('efece2',q(a,b-.32,2.5),q(a,b+.32,2.5),q(a,b,3.08))
  }
  if(stone){
   // Direction of travel changes between Valtakatu and Kalliokatu.
   for(const s of [-1,1]){
    const a=s<0?0:L
    for(let i=0;i<6;i++){
     const l=-w+i*w/3,r=l+w/3
     const end=(b,d)=>q(a+s*d,b,(ground(a+s*d,b)-level+.04)*d/ramp+.04*(1-d/ramp))
     face('99958e',end(l,0),end(r,0),end(r,ramp),end(l,ramp),41)
    }
   }
   for(const end of [0,L])for(const side of [-1,1]){
    const sign=end===0?-1:1
    const bank=j=>{
     const y=(w+j*1.48)*side
     let a=L/2
     for(let step=0;step<54;step++){
      const [X,Y]=q(a,y,0)
      if(bankDistance(X,Y)>.1)break
      a+=sign*.21
     }
     const h=Math.max(-.55,at(end,y))
     const p=(s,d)=>q(s,y,d)
     return [p(a,-2.5),p(a,h-.13),p(a,h),p(a+sign*.44,h),p(end+.7*sign,at(end+.7*sign,y)+.035),p(end+.7*sign,-2.5)]
    }
    let prev=bank(0)
    for(let j=1;j<=12;j++){
     const next=bank(j)
     for(let i=0;i<5;i++)face(['776e64','ad9e8b','c1b6a4','aba293','817c77'][i],prev[i],next[i],next[i+1],prev[i+1],i===3?42:0)
     if(j===12)face('817c77',next[0],next[2],next[4],next[5])
     prev=next
    }
   }
  }
  if(church||iso||north||kaija||port||king||wide||nort||kaunis){
   const sites=church?[[3,-5],[4,-9],[L-3,9]]:iso?[[2,6],[1,-7],[L,8],[L,-9]]:north?[[1,-5.1],[1,5.6]]:kaija?[[.4,6],[1,-6],[2,-13]]:port?[[L-1,-8],[L-2,-10]]:wide?[[L+3,14],[L+4,20]]:nort?[[L+3,8]]:[[1,w+3],[L,-w-2]]
   for(const [a,b] of sites){
    const h=at(a,b),r=2.1+.44*cos(a+b)
    if(ground(a,b)<waterZ(x)+.3)continue
    ring(a,b,h-.36,.19,6,.11,'c3b9a7',7)
    for(let j=0;j<9;j++)ring(a,b,h+j*.47,.193-j*.006,.06,.19-j*.006,'645947',7)
    for(let m=0;m<3;m++){
     const A=a+cos(m*2.1)*.86,B=b+sin(m*2.1)*.86,H=h+4.25+m*.95
     ring(A,B,H,.64,2.03,r,m?'627e42':'516e3a',7,8)
     ring(A,B,H+2.03,r,2.51,.21,m?'799448':'638340',7,8)
    }
   }
  }
  if(church||iso||north||king){
   for(const s of [-1,1])for(const a of [1.8,L-1.8])for(let j=0;j<17;j++){
    const b=s*(w+.36+j*.62),A=a+.46*sin(j*4+b),h=at(A,b),r=.31+.15*cos(b*8)
    ring(A,b,h-.22,r,.31+r*.45,r*.69,j%2?'888279':'706c66',6)
   }
  }
  add(finish(),{label:title||name||'Bridge '+id,bridge:id,span:central||canal||nort||kaunis?{center:q(L/2,0,0),angle:angle*rad,L,w,z:z(L/2)}:null,bake:'span'+id})
 }
}
