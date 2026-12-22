function renderedRoad(t,width){
  const major=['trunk','primary','secondary','tertiary'].includes(t.highway)
  const split=t.oneway==='yes'||t.oneway==='-1'
  const lanes=Math.min(5,parseInt(t.lanes)||((major&&!split)||t.name==='Nortamonkatu'?2:1))
  if(t.name==='Hakunintie'&&split&&!t.lanes&&!t.width&&t.highway==='trunk'&&t.shoulder==='no')return {major,split,lanes:1,avenue:false,w:4.3}
  const avenue=t.name==='Vähämaanpuisto'&&split
  const w=Math.min(28,Math.max(.7,t.highway==='track'&&!t.width?3:avenue?6.24:!t.width&&t.lanes?Math.max(lanes*3.25,lanes===1?(t.junction?5.8:4):6.5):width))
  // The two loops have bidirectional stems and one-way forks.
  if(t.highway==='trunk_link'&&!t.width&&t.vt8loop)return {major:true,split,lanes:split?lanes:Math.max(2,lanes),avenue,w:split?Math.max(4.55,w):Math.max(7.2,w)}
  return {major,split,lanes,avenue,w:!t.width&&t.highway==='trunk'?Math.max(w,split?lanes*3.55+.65:8.7):w}
}
// Fixed memory clipmaps. All levels share metre coordinates and the same vector paths.
function roadPaths(){
 const colors={parking:'#959490',pitch:'#729454',track:'#ae6349',green:'#94b760',tee:'#84aa54',bunker:'#d6c499',fairway:'#789b4c',beach:'#decb9f'}
 // A bridge and the two connecting roads must share a dash origin.
 const joints=new Map()
 for(const [id,type,,,path] of (typeof bridgeWays==="undefined"?[]:bridgeWays)){
  if(!['trunk','secondary','tertiary'].includes(type))continue
  const a=path[0],b=path.at(-1),length=Math.hypot(b[0]-a[0],b[1]-a[1])
  joints.set(String(a),{id,station:0,type})
  joints.set(String(b),{id,station:length,type})
 }
 // Shared surface nodes only. Grade-separated lines can cross in plan.
 const branches=new Map()
 for(const [t,p] of regionalLines){
  if(t.bridge||t.tunnel||t.area==='yes'||!['trunk','primary','secondary','tertiary','residential','unclassified','trunk_link','primary_link','secondary_link'].includes(t.highway))continue
  const {w}=renderedRoad(t,roadProfile(t).width)
  for(let i=0;i<p.length;i++){
   const k=String(p[i]),node=branches.get(k)||{count:0,r:0}
   node.count+=i===0||i===p.length-1?1:2
   node.r=Math.max(node.r,w*.5+.35)
   branches.set(k,node)
  }
 }
 const winter=[],layers=[],crossed=new Set()
 for(const [t,p] of regionalLines){
  if(t.bridge)continue // Deck geometry carries the upper route.
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
  const path=new Path2D()
  for(const [x,y] of p){
   x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
  }
  path.moveTo(...p[0])
  for(let i=1;i<p.length;i++){
   const a=p[i-1],b=p[i]
   if(t.junction!=='roundabout'){path.lineTo(...b);continue}
   // Interpolate through surveyed nodes, including the wrap of closed rings.
   const closed=p[0][0]===p.at(-1)[0]&&p[0][1]===p.at(-1)[1]
   const prev=p[i-2]||(closed?p.at(-2):a),next=p[i+1]||(closed?p[1]:b)
   const handle=(q,r,s)=>{
    const k=Math.min(1.6,Math.hypot(a[0]-b[0],a[1]-b[1])/3)/Math.max(.001,Math.hypot(r[0]-s[0],r[1]-s[1]))
    return [q[0]+(r[0]-s[0])*k,q[1]+(r[1]-s[1])*k]
   }
   path.bezierCurveTo(...handle(a,b,prev),...handle(b,a,next),...b)
  }
  function paint(order,color,width=0,mask='#000',line=path,dash=[],phase=0){
   layers.push({order,color,width,path:line,mask,dash,phase,x0,x1,y0,y1})
  }
  if(t.cover){
   const crops=t.cover==='farmland',garden=t.cover==='allotments'
   if(t.cover==='bare_rock'){
    // All markings are generated once in map metres. Clip them before roads.
    const shore=x0<-1900,dir=(shore?34:-22)*Math.PI/180
    let seed=(Math.abs(Math.round(x0*73+y0*13))%2147483646)+1
    const random=()=>((seed=seed*16807%2147483647)/2147483647)
    paint(shore?1.2:-3.9,shore?'#97938ef2':'#7f794fcc')
    const moss=new Path2D(),stone=new Path2D(),joints=new Path2D()
    for(let i=0;i<Math.min(1300,(x1-x0)*(y1-y0)/13);i++){
     const x=x0+(x1-x0)*random(),y=y0+(y1-y0)*random()
     const blob=random()<(shore?.17:.54)?moss:stone
     const rx=1+random()*5,ry=.5+random()*2
     for(let j=0;j<10;j++){
      const a=j*Math.PI/5,h=rx*Math.cos(a)*(.65+.55*random()),v=ry*Math.sin(a)*(.65+.55*random())
      const u=x+h*Math.cos(dir)-v*Math.sin(dir),b=y+h*Math.sin(dir)+v*Math.cos(dir)
      if(!j)blob.moveTo(u,b);else blob.lineTo(u,b)
     }
     blob.closePath()
     if(random()<.37){
      joints.moveTo(x,y)
      for(let j=1;j<=4;j++)joints.lineTo(x+j*1.6*Math.cos(dir),y+j*1.6*Math.sin(dir)+random()*.64)
     }
    }
    for(const [shape,col,w] of [[stone,'#c7c5be42',0],[moss,'#686d3963',0],[joints,'#413e388f',.105]]){
     paint(shore?1.3:-3.8,col,w,'#000',shape);layers.at(-1).clip=path
    }
    continue
   }
   const tint={sand:'#d5be91d9',heath:'#807746ac',wetland:'#64724bbb',scrub:'#546532aa',grassland:'#94a161aa',park:'#73854d59',garden:'#89945673',grass:'#8d9f59ab',meadow:'#a2a162b8',farmyard:'#ac9579b0',play:'#ceaf86ad',allotments:'#817447bb'}
   paint(t.cover==='park'?-5:-4,crops?['#b4a062df','#b9ac73d9','#94994bd9','#ada456df','#9c995bda'][t.tone]:tint[t.cover])
   if(crops)layers.at(-1).crop=true
   if(crops||garden){
    const rows=new Path2D(),r=Math.hypot(x1-x0,y1-y0)/2+1
    const c=Math.cos(t.dir*Math.PI/180),s=Math.sin(t.dir*Math.PI/180)
    for(let i=-r;i<r;i+=garden?4:6+t.tone*.5){
     const x=(x0+x1)/2-i*s,y=(y0+y1)/2+i*c
     rows.moveTo(x-r*c,y-r*s);rows.lineTo(x+r*c,y+r*s)
    }
    paint(-3,garden?'#4d6d3ac0':'#58582a35',garden?2.8:1.04,'#000',rows)
    layers.at(-1).clip=path
    paint(-2,'#6070429a',1.8)
   }
   continue
  }
  // Otanlahti sand-filled pesäpallo surfaces on either side of the stand.
  if(t==='pitch'&&y0>690&&y1<835&&x0>-1630&&x1<-1480){
   paint(1,x0<-1600?'#ceb594':'#cfab8d');continue
  }
  if(colors[t]){paint(t==='fairway'||t==='track'?0:1,colors[t]);continue}
  if(t==='rail'){paint(2,'#746a60',3.3);continue}
  if(t.highway==='trunk_link'&&x0>1000&&x1<1400&&y0>285&&y1<630)t.vt8loop=true
  const {kind,width,loose,stone,left,right}=roadProfile(t)
  const walk=kind==='walk'||kind==='cycle',track=loose||t.highway==='track'
  const {major,split,lanes,avenue,w}=renderedRoad(t,width)
  // The unsealed end of the Pursikasino causeway has a grey stone crown.
  const neck=track&&t.highway==='service'&&x0>-3095&&x1< -2914&&y0>2566&&y1<2625
  const fill=neck?'#928e89':track?'#baa88b':stone?'#a29b92':walk?(kind==='cycle'?'#929192':'#bcb4a5'):major?'#76777a':'#858486'
  const material=track?'#808000':stone||kind==='walk'?'#0f0':'#f00'
  if(t.area==='yes'){paint(3,fill,0,material);continue}
  const shifted=d=>{
   const line=new Path2D()
   for(let i=0;i<p.length;i++){
    const [x,y]=p[i],a=p[Math.max(0,i-1)],b=p[Math.min(i+1,p.length-1)]
    const k=d/(Math.hypot(b[0]-a[0],b[1]-a[1])||1)
    line.lineTo(x-(b[1]-a[1])*k,y+(b[0]-a[0])*k)
   }
   return line
  }
  const express=t.highway==='trunk'||t.highway==='trunk_link'
  if(express&&!t.junction&&!t.tunnel){
   // A grass batter, recessed swale and gravel shoulder below every paved path.
   const swale=split?2.45:3.75
   paint(2.11,'#788849',w+2*swale+.8)
   paint(2.12,'#61733e',w+2*swale)
   paint(2.13,'#455933',w+1.58*swale)
   paint(2.14,'#81914f',w+1.16*swale)
   paint(2.15,'#a09d8c',w+1.38)
  }
  // Red encodes compaction, green is extra wear in tyre paths.
  const stroke=(order,path,width,color)=>winter.push({order,path,width,color,x0,x1,y0,y1,dash:[],phase:0})
  stroke(walk||track?0:1,path,w*.92,walk?'#680000':track?'#480000':'#ff0000')
  if(!walk&&!track&&w>=2.4){
   const count=t.junction&&!t.lanes?1:!split&&!t.lanes&&w>=4.9?2:Math.max(1,lanes)
   const span=w/count
   for(let i=0;i<count;i++)for(const side of [-1,1]){
    const tyre=shifted((i+.5-count/2)*span+side*Math.min(.78,span*.28))
    stroke(2,tyre,.66,'#ff5600')
    stroke(3,tyre,.31,'#ffff00')
   }
  }
  if(!walk&&!track&&!t.junction){
   for(const side of [-1,1])if(side>0?left:right)
    paint(3,'#bdb7ad',1.73,'#0f0',shifted(side*(w/2+.83)))
   if(avenue)paint(7.5,'#997d70',.94,'#0f0',shifted(w/2+.35))
  }
  paint(walk?4:6,walk?'#928976':neck?'#9a9489':track?'#aa997b':'#b4aea6',w+(walk?.32:.56),'#0f0')
  if(!walk&&!track)paint(6.5,'#615f5d',w+.17,'#f00')
  paint(walk?5:major?7.1:7,fill,w,material)
  if(track&&!walk){
   // Compacted wheel strips leave a lighter, irregular gravel crown.
   for(const side of [-1,1])paint(8,'#68533746',.43,'#808000',shifted(side*Math.min(.8,w*.27)))
  }
  if(walk||track||stone||t.junction)continue
  const dist=[0],gaps=[]
  for(let i=1;i<p.length;i++)dist.push(dist[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
  const total=dist.at(-1)
  if(total<.1)continue
  for(let i=0;i<p.length;i++){
   const node=branches.get(String(p[i]))
   const r=Math.max(t.joins?.includes(i)?5.1:0,node?.count>=3&&!t.tunnel?node.r:0)
   if(r)gaps.push([dist[i]-r,dist[i]+r])
  }
  for(const i of t.zebra||[]){
   const [x,y]=p[i],a=p[Math.max(0,i-1)],b=p[Math.min(i+1,p.length-1)]
   gaps.push([dist[i]-2.45,dist[i]+2.45])
   const key=x+','+y
   if(crossed.has(key)||w<3.1)continue
   crossed.add(key)
   const theta=Math.atan2(b[1]-a[1],b[0]-a[0]),C=Math.cos(theta),S=Math.sin(theta)
   const bars=new Path2D(),n=Math.max(3,Math.floor(w/.94))
   for(let j=0;j<n;j++){
    const d=w*((j+.5)/n-.5)
    bars.moveTo(x-1.6*C-d*S,y-1.6*S+d*C);bars.lineTo(x+1.6*C-d*S,y+1.6*S+d*C)
   }
   paint(11,'#e5e3d8',.49,'#00f',bars)
  }
  const minor=kind==='limited'||(!major&&!t.lanes&&t.name!=='Nortamonkatu')||w<4.8
  // Keep distance along bends, clipping stripes back from junctions.
  const ranges=[]
  let start=0
  for(const [a,b] of gaps.sort((a,b)=>a[0]-b[0])){
   if(a>start)ranges.push([start,a])
   start=Math.max(start,b)
  }
  if(total>start)ranges.push([start,total])
  // Split once at the end of each bridge approach. All lines then use lane().
  const startJoint=joints.get(String(p[0])),endJoint=joints.get(String(p.at(-1)))
  const first=startJoint?.type===t.highway?startJoint:null
  const last=endJoint?.type===t.highway?endJoint:null
  const cuts=[0,total]
  if(first&&total>24)cuts.push(Math.min(24,last?total/2:total))
  if(last&&total>24)cuts.push(Math.max(total-24,first?total/2:0))
  cuts.sort((a,b)=>a-b)
  for(const [low,high] of ranges)for(let k=1;k<cuts.length;k++){
   const lo=Math.max(cuts[k-1],low),hi=Math.min(cuts[k],high)
   const startMatch=first&&k===1
   const joint=startMatch?first:k===cuts.length-1?last:null
   const bridgeId=joint?.id
   if(hi-lo<1)continue
   const points=[]
   for(let i=1;i<p.length;i++){
    const len=dist[i]-dist[i-1]
    if(len<.01||dist[i]<=lo||dist[i-1]>=hi)continue
    const a=p[i-1],b=p[i],dx=(b[0]-a[0])/len,dy=(b[1]-a[1])/len
    for(const s of [Math.max(0,lo-dist[i-1]),Math.min(len,hi-dist[i-1])])
     points.push([a[0]+s*dx,a[1]+s*dy,dx,dy])
   }
   const lane=d=>{
    const line=new Path2D()
    for(const [x,y,u,v] of points)line.lineTo(x-v*d,y+u*d)
    return line
   }
   if(minor){
    const paths=w>=5&&!split&&kind==='car'?2:1
    for(const side of [-1,1]){
     paint(8,'#473f372e',.17,'#f00',lane(side*(w*.5-.13)))
     if((left||right)&&w>3.8&&hi-lo>10)
      paint(9,'#514f4c',.26,'#ff0',lane(side*(w*.5-.23)),[.49,37],lo+side*7)
     for(let j=0;j<paths;j++){
      const d=(j+.5-paths/2)*w/paths+side*Math.min(.72,w*.23)
      paint(8,'#302f3314',.39,'#f00',lane(d))
     }
    }
    continue
   }
   // OSM turn:lanes runs left to right in the direction of travel.
   if(t['turn:lanes']&&hi-lo>10&&hi>=total-10){
    const arrows=t['turn:lanes'].split('|')
    const [x,y,u,v]=points.at(-1)
    arrows.forEach((dir,j)=>{
     if(!['through','left','right'].includes(dir)||j>=lanes)return
     const offset=w*(.5-(j+.5)/lanes)
     const pt=(a,b)=>[x+u*(a-6)-v*(offset+b),y+v*(a-6)+u*(offset+b)]
     const path=new Path2D()
     path.moveTo(...pt(-2,0));path.lineTo(...pt(.6,0))
     const side=dir==='left'?1:dir==='right'?-1:0
     path.lineTo(...pt(1.6,side*.88));path.lineTo(...pt(side?.86:.8,side?.9*side:.43))
     path.moveTo(...pt(1.6,side*.88));path.lineTo(...pt(side?1.55:.8,side?.18*side:-.43))
     paint(10,'#eeeae1',.23,'#00f',path)
    })
   }
   if(t.lane_markings!=='no'){
    const dash=split?[1.65,3.35]:[3,6]
    const anchor=first||last
    const phase=anchor?(!!anchor.station===!!first?anchor.station:dash[0]-anchor.station)-(first?0:total):0
    const stripe=(offset,size=.145,pattern=[])=>paint(10,'#e3e1d6',size,'#00f',lane(offset),pattern,lo+phase)
    if([96445889,111798369,96548183,725765397].includes(bridgeId))
     for(const side of [-1,1])stripe(side*(w/2-.28),.14)
    if([11753626,4215934,15801865,13273355,499451523].includes(bridgeId)){
     for(const side of [-1,1])stripe(side*(bridgeId===499451523?.54:.125),.125)
    }else if([15260116,459638010,11819103].includes(bridgeId)){
     const direction=!!joint.station===!!startMatch?1:-1
     stripe(-.14*direction,.13)
     stripe(.12*direction,.145,dash)
    }else if(bridgeId===124719749){
     for(const side of [-1,1])stripe(side*w/6,.14)
    }else if([13273412,725765395,96548183].includes(bridgeId))stripe(0,.145,dash)
    else for(let i=1;i<lanes;i++)stripe(w*(i/lanes-.5),.145,dash)
    if(express)for(const s of [-1,1])paint(10,'#dcdad0',.14,'#00f',lane(s*(w/2-.28)))
   }
   for(const s of [-1,1]){
    paint(8,'#39353148',.22,'#f00',lane(s*(w/2-.14)))
    if(express&&hi-lo>14){
     paint(8,'#39393836',.46,'#f00',lane(s*(w/2-.65)))
     paint(10,'#e1ddc2',.28,'#00f',lane(s*(w/2+.24)),[.24,21],lo)
    }
    if(!express)paint(9,'#464747',.32,'#ff0',lane(s*(w/2-.22)),[.64,28],lo+6+s*4)
    for(let i=0;i<lanes;i++)paint(8,'#37353918',.43,'#f00',lane(w*((i+.5)/lanes-.5)+s*.82))
   }
  }

 }
 // Local 100 m batches, drawn only in the two detailed clipmaps.
 // Paved aprons beneath markings and road surfaces.
 for(const corners of [
  [[-353,465],[-208,453],[-209,441],[-354,453]],
  [[-2398,2045],[-2343,2045],[-2343,2029],[-2398,2034]],
  [[-1225,34],[-1201,32],[-1205,-1],[-1228,1]]
 ]){
  const path=new Path2D(),[x,y]=corners[0]
  corners.forEach(([a,b])=>path.lineTo(a,b));path.closePath()
  layers.push({order:3,color:'#969491',width:0,path,mask:'#f00',x0:x-10,x1:x+155,y0:y-40,y1:y+5})
 }
 const parkingPaths=new Map()
 for(const [x,y,a] of parkingBays){
  const u=Math.floor(x/100)*100,v=Math.floor(y/100)*100,key=u+','+v
  if(!parkingPaths.has(key)){
   const path=new Path2D()
   parkingPaths.set(key,path)
   layers.push({order:8,color:'#d8d6ca',width:.115,path,mask:'#00f',dash:[],phase:0,x0:u-4,x1:u+104,y0:v-4,y1:v+104})
  }
  const P=frame(x,y,a),path=parkingPaths.get(key)
  for(const s of [-1,1]){
   const A=P(s*1.325,-2.36),B=P(s*1.325,2.36)
   path.moveTo(A[0],A[1]);path.lineTo(B[0],B[1])
  }
 }
 // Kyärintie court between the lake-facing slabs and the utility meadow.
 const court=frame(1176,-267,-30)
 const pad=new Path2D()
 for(const [u,v] of [[-36,-23],[35,-23],[35,19],[27,23],[-36,23]])pad.lineTo(...court(u,v))
 pad.closePath()
 const yard={path:pad,order:1.55,width:0,color:'#999894',mask:'#00f',dash:[],phase:0,x0:1129,x1:1223,y0:-309,y1:-225}
 layers.push(yard)
 const stalls=new Path2D()
 for(const y of [-18,-3,3,18])for(let j=-10;j<=9;j++){
  stalls.moveTo(...court(j*2.65,y-2.37));stalls.lineTo(...court(j*2.65,y+2.37))
 }
 layers.push({...yard,path:stalls,color:'#d4d1c7',width:.1,order:8})
 const apron=new Path2D()
 const sheds=frame(1281.35,-92.85,59)
 for(const [u,v] of [[-17,-12],[21,-12],[21,15],[-17,15]])apron.lineTo(...sheds(u,v))
 apron.closePath()
 layers.push({...yard,path:apron,color:'#96958d',x0:1256,x1:1306,y0:-117,y1:-65})
 // Play yards and painted activity rings, in the same clipmaps as pavement.
 for(const [x,y,a,b,angle] of [[55,1238,8,4,24],[16,1247,11,6,6],[-991,944,9,6,12]]){
  const path=new Path2D()
  path.ellipse(x,y,a,b,angle*rad,0,Math.PI*2)
  const pad={path,order:1.55,width:0,color:'#c4aa80',mask:'#000',dash:[],phase:0,x0:x-a-1,x1:x+a+1,y0:y-a-1,y1:y+a+1}
  layers.push(pad,{...pad,order:1.56,width:.24,color:'#86775e'})
 }
 for(const [x,y,r] of [[34,1238,4.4],[37,1237,1.6],[23,1258,3.4]]){
  const path=new Path2D()
  path.arc(x,y,r,0,2*Math.PI)
  layers.push({path,order:1.6,width:.14,color:'#ebe0bb',mask:'#000',dash:[],phase:0,x0:x-r,x1:x+r,y0:y-r,y1:y+r})
 }
 // Otanlahti swimming lawn and the darker wet sand along its waterline.
 for(const [color,width,coords] of [
  ['#809449',0,[[-2131,1047],[-2111,1084],[-2047,1057],[-2055,1021],[-2072,1004],[-2100,1011]]],
  ['#c5aa80',3,[[-2153,1030],[-2147,1014],[-2137,997],[-2134,979],[-2136,954],[-2131,937]]],
  ['#c6ad88',2,[[-2110,908],[-2091,893],[-2063,881],[-2036,865]]]
 ]){
  const path=new Path2D()
  for(const [x,y] of coords)path.lineTo(x,y)
  if(!width)path.closePath()
  layers.push({path,order:1.75,width,color,mask:'#000',dash:[],phase:0,x0:-2156,x1:-2030,y0:860,y1:1090})
 }
 // Quay access lanes traced from the 2 m NLS survey mosaic, local metre grid.
 // Rasterize once per clipmap update, with the same winter wear as local streets.
 for(const [w,...points] of [
  [8,[0,132],[55,128],[164,120],[345,105],[420,97],[488,126],[530,146],[595,162],[684,164],[745,164],[780,148]],
  [7,[0,190],[155,182],[345,168],[507,156],[595,162]],
  [6,[155,182],[164,255]], [7,[345,105],[345,168],[355,244]],
  [7,[242,114],[239,63],[228,12]], [6,[0,88],[239,63]],
  [8,[317,0],[420,97]], [6,[488,126],[507,156],[533,234]],
  [7,[747,165],[849,181],[929,182],[935,224],[1050,210]],
  [7,[652,410],[766,403],[851,402],[901,403],[903,373],[902,320],[999,315],[1068,302]],
  [6,[654,333],[698,325],[902,320]],
  [8,[652,425],[735,453],[818,489],[855,478],[999,469],[1150,459],[1156,400]],
  [7,[851,402],[901,403],[855,478]], [6,[999,315],[1001,381],[999,469]],
  [7,[818,489],[825,550],[879,600],[958,618],[1066,622],[1137,654]],
  [6,[825,550],[802,580],[741,552],[668,536],[605,534],[521,515]]
 ]){
  const path=new Path2D(),xy=points.map(([u,v])=>[2*u-4500,340-2*v])
  for(const [x,y] of xy)path.lineTo(x,y)
  const xs=xy.map(a=>a[0]),ys=xy.map(a=>a[1])
  const base={path,width:w,x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys),dash:[],phase:0}
  layers.push({...base,order:6.62,width:w+1.1,color:'#a29e94',mask:'#0f0'},{...base,order:7.08,color:'#828387',mask:'#f00'})
  winter.push({...base,order:1,color:'#ff0000'})
 }
 // VT12 ramp mouths, aligned to the 2025 orthophoto and mapped kerbs.
 // Use the ordinary clipmaps so these details receive snow, wear and distance filtering.
 {
  const stroke=(pts,width,color,order,mask='#000',dash=[])=>{
   const path=new Path2D()
   path.moveTo(...pts[0])
   for(const p of pts.slice(1))path.lineTo(...p)
   if(!width)path.closePath()
   layers.push({path,width,color,order,mask,dash,phase:0,x0:1000,x1:1380,y0:310,y1:605})
  }
  stroke([[1224,402],[1237,381],[1261,373],[1296,382],[1320,399],[1339,425],[1341,442],[1254,442]],0,'#71914c',1.72)
  // Wide painted tapers at the entry to the southern loop and at the west junction.
  for(const [a,b,c] of [
   [[1270,447.4],[1349,449.1],[1349,445.8]],
   [[1185,460.1],[1144,456.9],[1144,460.1]]
  ]){
   stroke([a,b,c],0,'#76777a',7.1,'#f00')
   stroke([a,c],.22,'#ece8d9',10,'#00f')
   stroke([a,b],.18,'#ece8d9',10,'#00f',[1.4,2.1])
  }
  // Grassed separator, widening east of the overpass.
  stroke([[1120,447.55],[1192,452.9],[1235,455.2],[1260,455.9],[1294,456.5],[1324,457.3],[1345,458.8]],1.18,'#818f4f',7.2)
  stroke([[1264,456.1],[1294,456.5],[1324,457.3],[1344,458.6]],2.42,'#879750',7.25)
  for(const [x,y,angle] of [[1097,441,5],[1120,451.4,4],[1358.9,442.3,92]]){
   const f=frame(x,y,angle)
   const pt=(a,b)=>f(a,b).slice(0,2)
   stroke([pt(-1.4,-3.3),pt(-1.4,3.3)],.43,'#ebe7d8',10,'#00f')
  }
 }
 // The road markings belong to the separate decks, never the trench below.
 for(const b of cycleCuts){
  if(!b.name)continue
  const P=frame(b.x,b.y,b.a/rad)
  for(const [w,color,mask] of [[19,'#75874e','#000'],[b.service?4.6:2.9,'#929192','#000']]){
   const path=new Path2D()
   const r=b.half+2.6
   for(const [u,v] of [[-w/2,-r],[w/2,-r],[w/2,r],[-w/2,r]])path.lineTo(...P(u+b.sk*v,v).slice(0,2))
   path.closePath()
   layers.push({path,order:13,width:0,color,mask,dash:[],phase:0,x0:b.x-27,x1:b.x+27,y0:b.y-27,y1:b.y+27})
  }
 }
 // Kalliokatu footway to the maritime school steps. Draw the stone
 // edging on the same road canvas at every zoom, including under snow.
 {
  const approach=new Path2D(),court=new Path2D()
  approach.moveTo(-907.23,61.05);approach.lineTo(-909.34,40.71)
  court.moveTo(-913.71,42.71);court.lineTo(-913.89,37.18)
  court.lineTo(-906.36,36.37);court.lineTo(-905.46,41.85);court.closePath()
  const paving={order:7.35,color:'#a09c91',width:0,path:court,mask:'#000',dash:[],phase:0,x0:-916,x1:-902,y0:35,y1:63}
  layers.push(paving,{...paving,path:approach,width:3.34,color:'#877f77'},
   {...paving,path:approach,width:2.86,color:'#b7b2a5',order:7.36})
 }
 // Pursikasino. The access road opens out into a single gravel yard.
 // Bake into both road passes to keep the shore clear of decal seams.
 {
  const edge=(color,points,width=0,order=7.6)=>{
   const path=new Path2D()
   for(const p of points)path.lineTo(...p)
   if(!width)path.closePath()
   layers.push({path,order,width,color,mask:'#000',dash:[],phase:0,x0:-3416,x1:-3134,y0:2466,y1:2655})
  }
  edge('#879352',[[-3244,2606],[-3249,2627],[-3240,2638],[-3211,2649],[-3193,2626],[-3180,2612],[-3154,2581],[-3160,2563],[-3205,2567],[-3233,2590]])
  edge('#7f914f',[[-3406,2627],[-3368,2637],[-3319,2639],[-3286,2617],[-3291,2592],[-3279,2584],[-3283,2561],[-3350,2588],[-3387,2608]])
  edge('#ab9c8a',[[-3281,2554],[-3274,2551],[-3223,2549],[-3220,2537],[-3211,2535],[-3207,2548],[-3166,2542],[-3163,2531],[-3152,2530],[-3151,2559],[-3174,2564],[-3227,2575],[-3277,2574]])
  edge('#9e9890',[[-3290,2609],[-3281,2588],[-3280,2581],[-3284,2562],[-3281,2557],[-3241,2552],[-3195,2554],[-3157,2547],[-3148,2554],[-3152,2560],[-3216,2571],[-3226,2577],[-3231,2602],[-3240,2606],[-3261,2609]])
  edge('#95918b',[[-3275,2559],[-3271,2577],[-3267,2593],[-3270,2607]],5,7.66)
  edge('#96928c',[[-3274,2569],[-3255,2569],[-3215,2564],[-3155,2556]],6.5,7.67)
  edge('#8e8980',[[-3289,2476],[-3278,2541],[-3275,2557]],11)
  edge('#a69a87',[[-3289,2477],[-3278,2542],[-3276,2556]],5.8,7.61)
  edge('#a1937e',[[-3282,2594],[-3315,2599],[-3332,2612],[-3358,2619]],2.3)
 }
 winter.sort((a,b)=>a.order-b.order)
 layers.sort((a,b)=>a.order-b.order)
 return {layers,winter}
}
// ImageBitmap uploads ignore WebGL flipY. Paint the worker pages in GPU row
// order directly. The ordinary canvas path still uses Three's vertical flip.
function paintPage(paths,image,ctx,ids,wear,x,y,width,height,pixels,rows,flipped){
 const {layers,winter}=paths,needWear=!!wear,sy=(flipped?1:-1)*rows/height
   ctx.setTransform(pixels/width,0,0,sy,pixels/2-x*pixels/width,rows/2-y*sy)
   ctx.fillStyle='#74855e';ctx.fillRect(x-width/2,y-height/2,width,height)
   ctx.save();ctx.scale(1,-1);ctx.drawImage(image,-4900,-2800,9000,5200);ctx.restore()
   if(ids){
    ids.setTransform(ctx.getTransform())
    ids.fillStyle='#000';ids.fillRect(x-width/2,y-height/2,width,height)
   }
   const draw=(dest,a,color)=>{
    if(!a.width){dest.fillStyle=color;dest.fill(a.path);return}
    dest.lineCap=a.order>=8?'butt':'round'
    dest.lineJoin='round'
    dest.strokeStyle=color;dest.lineWidth=width===1408&&a.order===10?Math.max(.19,a.width):a.width
    dest.setLineDash(a.dash);dest.lineDashOffset=a.phase
    dest.stroke(a.path)
   }
   golfGround(ctx,x,y,width,height)
   for(const a of layers){
    if(a.x1<x-width/2-18||a.x0>x+width/2+18||a.y1<y-height/2-18||a.y0>y+height/2+18)continue
    if(a.order>=8&&a.order!==10&&width/pixels>1||a.order===9&&!ids)continue
    if(a.clip){
     if(width/pixels<3){ctx.save();ctx.clip(a.clip);draw(ctx,a,a.color);ctx.restore()}
     continue
    }
    draw(ctx,a,a.color)
    // Reserve half the ground alpha for farmland. Later roads and paths
    // restore opacity, so their markings and colors survive every season.
    if(a.crop){
     ctx.save();ctx.globalCompositeOperation='destination-out'
     ctx.fillStyle='rgba(0,0,0,.5)';ctx.fill(a.path);ctx.restore()
    }
    if(ids)draw(ids,a,a.mask)
   }
   fieldLines(ctx,x,y,width,height)
   if(needWear){
    wear.setTransform(ctx.getTransform())
    wear.fillStyle='#000';wear.fillRect(x-width/2,y-height/2,width,height)
    for(const a of winter){
     if(a.x1<x-width/2-18||a.x0>x+width/2+18||a.y1<y-height/2-18||a.y0>y+height/2+18)continue
     draw(wear,a,a.color)
    }
    // Additive blue channel leaves plough and tyre data intact.
    wear.globalCompositeOperation='lighter'
    for(const [a,b,z,h,power] of fixtures){
     const r=h*.96
     if(Math.abs(x-a)>width/2+r||Math.abs(y-b)>height/2+r)continue
     const pool=wear.createRadialGradient(a,b,0,a,b,r)
     for(const [offset,v] of [[0,1],[.28,.8],[.62,.26],[1,0]])pool.addColorStop(offset,'rgba(0,0,255,'+v*power*.73+')')
     wear.fillStyle=pool;wear.fillRect(a-r,b-r,2*r,2*r)
    }
    drawSpills(wear,x,y,width,height)
    wear.globalCompositeOperation='source-over'
   }
}
function pageWorker(){
 const pi=Math.PI,rad=pi/180,{sin,cos,hypot}=Math
 let regionalLines,parkingBays,cycleCuts,bridgeWays,golfContours,pitches,fixtures,spills,beamStamp,image,paths
 const T={MathUtils:{smoothstep(x,a,b){const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}}}
 const document={createElement:()=>new OffscreenCanvas(96,96)}
 const cache={}
 self.onmessage=({data})=>{
  if(data.image){
   ;({regionalLines,parkingBays,cycleCuts,bridgeWays,golfContours,pitches,fixtures,image}=data)
   paths=roadPaths()
   self.postMessage({ready:true})
   return
  }
  const {name,x,y,width,pixels,seq}=data
  spills=data.spills
  const start=performance.now()
  const surface=(k,alpha=false)=>cache[name+k]??=new OffscreenCanvas(pixels,pixels).getContext('2d',{alpha})
  const ctx=surface('color',true),ids=name==='roadNear'?surface('ids'):null,wear=spills?surface('wear'):null
  paintPage(paths,image,ctx,ids,wear,x,y,width,width,pixels,pixels,true)
  // WebKit can defer canvas rasterization until the WebGL upload. Finish it
  // here and transfer ownership of the bytes instead of stalling the renderer.
  const pages=[ctx,ids,wear].map(c=>{
   if(!c)return null
   if(!data.raw)return c.canvas.transferToImageBitmap()
   const rgba=c.getImageData(0,0,pixels,pixels)
   return {data:new Uint8Array(rgba.data.buffer),width:pixels,height:pixels}
  })
  self.postMessage({name,x,y,seq,pages,ms:performance.now()-start},pages.filter(Boolean).map(p=>p.data?.buffer||p))
 }
}
function groundLOD(image,uniforms,renderer,limits){
 const paths=roadPaths()
 let worker,ready=false,serial=0
 const jobs=new Map(),stats={requests:0,applied:0,rejected:0,sync:0,workerMs:0,error:''}
 const close=pages=>pages?.forEach(bitmap=>bitmap?.close?.())
 function fallback(err){
  stats.error=String(err?.message||err);console.warn('Road worker fallback',stats.error)
  worker?.terminate();worker=null;ready=false
  for(const job of jobs.values())close(job.result?.pages)
  jobs.clear()
 }
 async function startWorker(){
  if(!window.Worker||!window.OffscreenCanvas||!window.createImageBitmap)return
  try{
   const source=[roadProfile,renderedRoad,frame,golfGround,fieldLines,drawSpills,roadPaths,paintPage].join('\n')
   const code='('+pageWorker.toString().replace(' const cache={}',()=>source+'\n const cache={}')+')()'
   const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
   try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
   worker.onerror=fallback
   worker.onmessage=({data})=>{
    if(data.ready){ready=true;return}
    const job=jobs.get(data.name)
    if(job?.seq===data.seq)job.result=data
    else close(data.pages)
   }
   const bitmap=await createImageBitmap(image)
   if(!worker){bitmap.close();return}
   worker.postMessage({image:bitmap,regionalLines,parkingBays,cycleCuts,bridgeWays,
    golfContours:golfContours.map(({path,...g})=>g),pitches,fixtures},[bitmap])
  }catch(err){fallback(err)}
 }
 const aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 function level(name,width,height,pixels,rows){
  const makeCanvas=()=>{
   if(name!=='regional'&&typeof OffscreenCanvas==='function'&&/Version\/.*Safari/.test(navigator.userAgent))return new OffscreenCanvas(pixels,rows)
   const canvas=document.createElement('canvas');canvas.width=pixels;canvas.height=rows;return canvas
  }
  const c=makeCanvas()
  c.width=pixels;c.height=rows
  const ctx=c.getContext('2d',{alpha:true})
  // Local material IDs share the existing clipmap transform and mip chain.
  const mask=name==='roadNear'?makeCanvas():null
  if(mask){mask.width=pixels;mask.height=rows}
  const ids=mask?.getContext('2d',{alpha:false})
  let material=ids?new T.CanvasTexture(mask):null
  if(material){material.anisotropy=aniso;uniforms.roadMaterial={value:material}}
  let wear=name==='regional'?null:makeCanvas().getContext('2d',{alpha:false})
  let snow=wear&&new T.CanvasTexture(wear.canvas)
  if(snow){snow.anisotropy=aniso;uniforms[name+'Snow']={value:snow}}
  // Ping-pong only the middle wear map. Preserve the last footprint in
  // world coordinates while new ground illumination fades in.
  const history=name==='roadMid'
  if(history){
   const spare=new T.CanvasTexture(makeCanvas())
   spare.anisotropy=aniso
   uniforms.previousWear={value:spare}
   uniforms.previousCenter={value:new T.Vector2()}
   uniforms.poolBlend={value:1}
  }
  const texture=new T.CanvasTexture(c)
  texture.colorSpace=T.SRGBColorSpace
  texture.minFilter=T.LinearMipmapLinearFilter;texture.anisotropy=aniso
  uniforms[name]={value:texture}
  const origin=new T.Vector2(Infinity,Infinity)
  uniforms[name+'Center']={value:origin}
  // A dry daylight frame never reads tyre tracks or light pools.
  // Refresh both before the first wet or dusk frame, even at rest.
  let spareMask=null
  let stale=false,revision=0
  // The GPU holds one complete page per level. Keep the CPU canvas for
  // first paint, teleport and worker failure only.
  const surfaces=new Map()
  function publish(tex,canvas,bitmap){
   tex.image?.close?.()
   tex.isDataTexture=!!bitmap?.data
   tex.image=bitmap||canvas
   tex.flipY=!bitmap
   tex.needsUpdate=true
  }
  if(history){
   surfaces.set(snow,wear.canvas)
   const spare=uniforms.previousWear.value
   surfaces.set(spare,spare.image)
  }
  return (x,y)=>{
   const needWear=!!wear&&(uniforms.coverage.value>0||uniforms.night.value>.001)
   const waking=needWear&&stale
   const gap=(u,v)=>Math.max(Math.abs(x-u),Math.abs(y-v))
   const delta=gap(origin.x,origin.y),step=ids?52:160
   const dirty=ids&&needWear&&revision!==(uniforms.roadRevision||0)
   let pages=null
   const job=jobs.get(name)
   if(job&&!job.result&&performance.now()-job.start>2500)fallback('Page timeout')
   if(job?.result&&ready){
    const result=job.result
    // Stage the material IDs separately on WebKit. Keep the current
    // mask active until its matching colour and centre are ready.
    if(material&&result.pages[1]?.data&&!job.staged&&gap(result.x,result.y)<step){
     if(!spareMask){
      spareMask=new T.Texture()
      spareMask.anisotropy=aniso
     }
     publish(spareMask,null,result.pages[1])
     renderer.initTexture(spareMask)
     job.staged=true
     return
    }
    jobs.delete(name)
    if(!!result.pages[2]===needWear&&gap(result.x,result.y)<step&&
      (gap(result.x,result.y)<delta||dirty||waking)){
     pages=result.pages;x=result.x;y=result.y
     revision=job.revision;stats.applied++;stats.workerMs+=result.ms
    }else{close(result.pages);stats.rejected++}
   }
   if(!pages){
    if(!waking&&!dirty&&delta<step)return
    if(ready&&wear&&!waking&&delta<(ids?116:340)){
     if(!jobs.has(name)){
      const seq=++serial
      jobs.set(name,{seq,revision:uniforms.roadRevision||0,start:performance.now()})
      stats.requests++
      try{
       const local=needWear?spills.filter(([a,b])=>Math.abs(x-a)<width/2+14&&Math.abs(y-b)<height/2+14):null
       worker.postMessage({name,x,y,width,pixels,seq,spills:local,raw:/Version\/.*Safari/.test(navigator.userAgent)})
       return
      }catch(err){fallback(err)}
     }else return
    }
    if(jobs.has(name))jobs.delete(name)
    revision=uniforms.roadRevision||0
    stats.sync++
   }
   stale=!needWear
   if(history&&needWear&&!waking&&Number.isFinite(origin.x)){
    const spare=uniforms.previousWear.value
    uniforms.previousWear.value=snow
    uniforms.previousCenter.value.copy(origin)
    uniforms.roadMidSnow.value=snow=spare
    wear=surfaces.get(spare).getContext('2d')
    uniforms.poolBlend.value=0
   }
   if(history&&(!needWear||waking))uniforms.poolBlend.value=1
   origin.set(x,y)
   if(!pages)paintPage(paths,image,ctx,ids,needWear?wear:null,x,y,width,height,pixels,rows,false)
   if(needWear)publish(snow,wear.canvas,pages?.[2])
   if(pages&&job.staged){
    const previous=material
    uniforms.roadMaterial.value=material=spareMask
    spareMask=previous
   }else if(material)publish(material,mask,pages?.[1])
   publish(texture,c,pages?.[0])
  }
 }
 level('regional',9000,5200,limits?.w??4050,limits?.h??2340)(-400,200)
 // WebKit transfers raw RGBA pages. Limit upload bandwidth while
 // keeping the same world coverage and texel-aligned two-metre steps.
 const rawPages=/Version\/.*Safari/.test(navigator.userAgent)
 const m=limits?.mid??(rawPages?1408:2112),n=limits?.near??(rawPages?1536:2304)
 const mid=level('roadMid',1408,1408,m,m),near=level('roadNear',512,512,n,n)
 let wasActive=false
 let started=false
 function refresh(camera,target){
  if(!started){started=true;setTimeout(startWorker,0)}
  const focus=uniforms.roadFocus.value
  const dx=target.x-camera.x,dy=target.y-camera.y
  const f=Math.min(.65,110/Math.max(1,Math.hypot(dx,dy)))
  const x=camera.x+dx*f,y=camera.y+dy*f
  focus.set(x,y)
  const mx=2*Math.round(x/2),my=2*Math.round(y/2)
  const n=uniforms.roadNearCenter.value
  const active=uniforms.coverage.value>0||uniforms.night.value>.001
  const wake=active&&!wasActive
  wasActive=active
  mid(mx,my)
  if(wake||camera.z<900||!Number.isFinite(n.x))near(mx,my)
 }
 refresh.stats=()=>({...stats,ready,pending:jobs.size})
 return refresh
}
