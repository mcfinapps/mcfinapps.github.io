// The same cartography drives the campaign chart and the live glass.
// No downloadable tiles. Coast, streets and block footprints are already
// present in the game. Draw the chart only when opened or resized.
;(function(G){
'use strict'
const {cos,sin,abs,min,max,PI,hypot}=Math
const TAU=2*PI
const paint='#f0c183',cyan='#93d7e4'
function route(ctx,pts,pair){
 ctx.beginPath()
 for(let j=0;j<pts.length;j++){
  const [x,y]=pair(pts[j])
  if(!j)ctx.moveTo(x,y)
  else ctx.lineTo(x,y)
 }
}
// The search boundary is a circle on the street. Projecting it like
// the terrain keeps the vent inside at high zoom and at oblique angles.
const rim=new THREE.Vector3()
const sector=Array.from({length:44},(_,i)=>[cos(TAU*i/44),sin(TAU*i/44)])
function sweepArea(e,c,cam,label,w,h){
 const {p,nest,radius}=e
 let upper=Infinity,topX=0
 c.save();c.beginPath()
 for(const [x,y] of sector){
  rim.set(p.x+x*radius,p.y+y*radius,p.z).project(cam)
  const u=(rim.x+1)*w*.5,v=(1-rim.y)*h*.5
  c.lineTo(u,v)
  if(v<upper){upper=v;topX=u}
 }
 c.closePath();c.setLineDash([6,8])
 c.strokeStyle='#09131e8f';c.lineWidth=2.7;c.stroke()
 c.strokeStyle='#ffd598bb';c.lineWidth=1.28;c.stroke()
 c.setLineDash([])
 const f=min(1,nest.scan/nest.duration)
 if(f>.1){
  rim.copy(nest.p).project(cam)
  const u=(rim.x+1)*w*.5,v=(1-rim.y)*h*.5
  c.beginPath();c.arc(u,v,16,-PI*.5,TAU*f-PI*.5)
  c.strokeStyle='#051016';c.lineWidth=4;c.stroke()
  c.strokeStyle='#cef8d5';c.lineWidth=2.1;c.stroke()
 }
 if(upper>22&&upper<h-12&&topX>32&&topX<w-32)label(nest.cover?'CLEAR  '+nest.cover:'SEARCH',topX,upper-9,'#ffdea6')
 c.restore()
}
function sight(game,scene,c,xy,edge,label,w,h,small){
 c.save()
 if(scene.chart.length){
  route(c,scene.chart,xy);c.strokeStyle='#89e2ff99';c.lineWidth=1.35;c.setLineDash([6,7])
  c.lineDashOffset=-10*game.t;c.stroke();c.setLineDash([])
 }
 const cam=game.env.camera
 // A dashed ring is a street to search, separate from a positive
 // identification. Draw broad sectors on the radar even in poor weather.
 for(const e of scene.echoes){
  if(!e.search)continue
  const [x,y]=xy(e.p)
  if(e.nest){
   sweepArea(e,c,cam,label,w,h)
   if(x<0||y<0||x>w||y>h)edge(x,y,paint)
   continue
  }
  if(x<0||y<0||x>w||y>h){
   if(e.group||scene.echoes.length<3)edge(x,y,paint)
   continue
  }
  const r=min(h*.24,max(small?16:21,23*h/(2*Math.tan(cam.fov*PI/360)*max(1,cam.position.distanceTo(e.p)))))
  c.save();c.translate(x,y)
  c.beginPath();c.arc(0,0,r,0,TAU);c.setLineDash([6,6])
  c.strokeStyle='#18212cc9';c.lineWidth=3.2;c.stroke()
  c.strokeStyle='#ffdc9cd9';c.lineWidth=1.5;c.stroke()
  c.setLineDash([])
  if(e.group){
   const g=e.group
   label(g.code+'  '+(g.size-g.live)+' / '+g.need,0,-r-9,'#ffdea6')
  }
  c.restore()
 }
 for(const m of scene.markers){
  if(m.broken)continue
  const [x,y]=xy(m.p)
  const tone=m.small?cyan:'#ffc482'
  if(x<6||y<6||x>w-6||y>h-6){
   if(!m.small||scene.convoy)edge(x,y,tone)
   continue
  }
  const r=m.small?6:min(42,max(13,8*h/(2*Math.tan(cam.fov*PI/360)*max(1,cam.position.distanceTo(m.p)))))
  c.save();c.translate(x,y)
  c.strokeStyle=tone;c.lineWidth=m.small?1:1.75
  if(m.small)c.strokeRect(-r,-r,r*2,r*2)
  else{
   c.beginPath()
   for(let j=0;j<4;j++){
    c.arc(0,0,r,PI*.09,PI*.41)
    c.moveTo(r*1.11,0);c.lineTo(r*1.28,0)
    c.rotate(.5*PI)
    c.moveTo(r*cos(PI*.09),r*sin(PI*.09))
   }
   c.stroke()
   c.fillStyle='#061315cf';c.fillRect(-18,r+5,36,4)
   c.fillStyle=tone;c.fillRect(-18,r+5,36*m.hp,3)
  }
  label(m.name.toUpperCase(),0,-r-9,tone)
  c.restore()
 }
 c.restore()
}
function radar(game,scene,c){
 c.save();c.translate(-game.base.x,-game.base.y)
 if(scene.chart.length){
  route(c,scene.chart,p=>[p.x,p.y]);c.lineWidth=2.3;c.strokeStyle='#83dfffad'
  c.setLineDash([5,4]);c.lineDashOffset=-10*game.t;c.stroke();c.setLineDash([])
 }
 for(const p of scene.echoes){
  if(p.search){
   c.beginPath();c.arc(p.p.x,p.p.y,p.radius||29,0,TAU)
   c.strokeStyle='#ffcd82';c.lineWidth=5;c.setLineDash([13,7])
   c.fillStyle='#ffb55d33';c.fill();c.stroke()
   continue
  }
  c.strokeStyle='rgba(255,176,105,'+min(.9,max(0,p.until-game.t)*.23)+')'
  c.lineWidth=2.5;c.setLineDash([4,3]);c.beginPath()
  c.arc(p.x,p.y,13+min(18,max(0,p.at-game.t)),0,TAU);c.stroke()
 }
 c.setLineDash([])
 for(const m of scene.markers)if(!m.broken){
  const {x,y}=m.p;c.strokeStyle=m.small?cyan:paint;c.lineWidth=2.6
  c.beginPath();c.arc(x,y,m.small?6:11,0,TAU);c.stroke()
  c.fillStyle=c.strokeStyle;c.fillRect(x-2.5,y-2.5,5,5)
 }
 c.restore()
}
// Keep the coastline, streets and building footprint renderer identical in both charts.
function basemap(game,c,W,H,fit,cx,cy,scale,zoom){
  const {canvas}=c,extentX=W*.5/scale,extentY=H*.5/scale
  const {water,land,roads,blocks,features}=game.env.chart()
  c.fillStyle='#0a1a22';c.fillRect(0,0,W,H)
  const base=fit(-4900,2800)
  const rw=water.width*2*scale,rh=water.height*2*scale
  // Convert the coastline mask to ink at final display size. A two-pixel
  // shoreline accent also lets the most distant coves read at a glance.
  c.drawImage(water,...base,rw,rh)
  const img=c.getImageData(0,0,canvas.width,canvas.height),buffer=img.data,w=canvas.width
  const copy=new Uint8Array(buffer.length/4)
  for(let i=0;i<copy.length;i++)copy[i]=buffer[4*i]
  for(let i=0;i<copy.length;i++){
   const k=i*4,sea=copy[i]>117,off=copy[i]===10&&buffer[k+2]===34
   const foam=!sea&&!off&&(copy[i-1]>130||copy[i+1]>130||copy[i-w]>130||copy[i+w]>130)
   const speck=((i*4837)^(i>>3))%5
   const bay=off||sea
   buffer[k]=(foam?78:bay?9:30)+speck
   buffer[k+1]=(foam?125:bay?26:51)+speck
   buffer[k+2]=(foam?137:bay?37:54)+speck
  }
  c.putImageData(img,0,0)
  c.globalAlpha=.16;c.globalCompositeOperation='soft-light';c.drawImage(land,...base,rw,rh)
  c.globalCompositeOperation='source-over';c.globalAlpha=1
  const visible=(x,y,r=0)=>abs(x-cx)<extentX+r&&abs(y-cy)<extentY+r
  // Thin secondary routes, ochre primary roads, conspicuous railway void.
  const lanes=Array.from({length:5},()=>new Path2D())
  function add(t,line){
   if(!line?.length)return
   const h=t?.highway
   const depth=t==='rail'||t?.railway?0:/^(motorway|trunk|primary)/.test(h)?4:/^(secondary|tertiary)/.test(h)?3:
    h==='residential'||h==='unclassified'?2:h?1:-1
   if(depth<0||!line.some(q=>visible(q[0],q[1],340)))return
   const path=lanes[depth]
   for(let j=0;j<line.length;j++){
    const [x,y]=fit(line[j][0],line[j][1])
    if(j)path.lineTo(x,y)
    else path.moveTo(x,y)
   }
  }
  for(const [t,p] of roads)add(t,p)
  const houses=new Path2D()
  for(const [,t,p] of features){
   if(t?.building&&p.length>2){
    for(let i=0;i<p.length;i++){
     const [a,b]=fit(...p[i])
     if(!i)houses.moveTo(a,b);else houses.lineTo(a,b)
    }
    houses.closePath()
   }else if(t?.highway)add(t,p)
  }
  c.fillStyle='#63838285';c.fill(houses)
  for(const [,x,y,list] of blocks)if(visible(x,y,480)){
   for(const [a,b,u,v,,t] of list){
    if(!visible(a,b,110)||!v||!u)continue
    const [i,j]=fit(a,b)
    c.save();c.translate(i,j);c.rotate(-t*PI/1800)
    c.fillRect(-u*scale*.5,-v*scale*.5,u*scale,v*scale);c.restore()
   }
  }
  for(const [j,lane] of lanes.entries()){
   c.lineWidth=[.68,.47,.71,.97,1.3][j]*(zoom===1?1:1.33)
   c.strokeStyle=['#a6c4be6e','#88b7b62e','#a6c3ba56','#c2d0b998','#f0cfa8bc'][j]
   if(!j)c.setLineDash([3.5,2])
   c.stroke(lane);c.setLineDash([])
  }
}
function map(game,host,selected,onSelect){
 const {main,side}=G.manifest,book=game.campaign.book
 const canvas=host.querySelector('canvas'),layer=host.querySelector('.mf-pins')
 const pos=d=>d.kind==='ship'?G.special.berth:game.sites[d.site]
 let zoom=1,W,H,scale,cx,cy,dx=0,dy=0,drag,token
 const fit=(x,y)=>[W*.5+(x-cx)*scale,H*.5-(y-cy)*scale]
 const project=d=>{const p=pos(d);return fit(p.x,p.y)}
 function draw(){
  const ratio=min(2,window.devicePixelRatio||1)
  W=host.clientWidth;H=host.clientHeight
  if(W<4||H<4)return
  canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)
  const c=canvas.getContext('2d',{alpha:false})
  c.scale(ratio,ratio)
  const p=pos(selected)
  const frame=zoom===1?[min(6800,max(3550,Math.abs(p.x+1500)*2.65)),min(5250,max(2750,Math.abs(p.y-150)*2.28))]:[1790,1560]
  scale=min(W/frame[0],H/frame[1])
  // Always keep the current station well inside the right and left keys.
  const extentX=W*.5/scale,extentY=H*.5/scale
  cx=(zoom===1?-.68*1220+p.x*.32:p.x)+dx
  cy=(zoom===1?120+p.y*.41:p.y)+dy
  if(!dx&&!dy){
   cx=max(p.x-extentX*.6,min(p.x+extentX*.6,cx))
   cy=max(p.y-extentY*.63,min(p.y+extentY*.55,cy))
  }
  basemap(game,c,W,H,fit,cx,cy,scale,zoom)
  const grad=c.createRadialGradient(...project(selected),0,...project(selected),max(W,H)*.8)
  grad.addColorStop(0,'#2d555024');grad.addColorStop(.63,'#07121935');grad.addColorStop(1,'#030e16bc')
  c.fillStyle=grad;c.fillRect(0,0,W,H)
  c.lineWidth=.6;c.strokeStyle='#a5d8d929';c.fillStyle='#99c4c797'
  c.font='10px Menlo,monospace'
  const unit=zoom===1?1000:500
  for(let x=Math.ceil((cx-extentX)/unit)*unit;x<=cx+extentX;x+=unit){
   const [u]=fit(x,0);c.beginPath();c.moveTo(u,0);c.lineTo(u,H);c.stroke()
   for(let y=Math.ceil((cy-extentY)/unit)*unit;y<=cy+extentY;y+=unit){
    const v=fit(x,y)[1]
    c.fillRect(u-2.1,v-.45,4.2,.9);c.fillRect(u-.45,v-2.1,.9,4.2)
   }
  }
  for(let y=Math.ceil((cy-extentY)/unit)*unit;y<=cy+extentY;y+=unit){
   const k=fit(0,y)[1];c.beginPath();c.moveTo(0,k);c.lineTo(W,k);c.stroke()
  }
  c.font='600 10px Menlo,monospace';c.textAlign='center'
  for(const [x,y,t] of [[-3910,1360,'RAUMANMERI'],[-3540,-248,'PORT OF RAUMA'],[-1920,1637,'SYVÄRAUMA'],[-510,-808,'ÄIJÄNSUO'],[175,390,'OLD RAUMA'],[2550,625,'UOTILA'],[725,-1979,'LÄHDEPELTO'],[-1240,805,'OTANLAHTI']]){
   const [u,v]=fit(x,y),[a,b]=project(selected)
   if(u<44||u>W-44||v<42||v>H-42||hypot(u-a,v-b)<85)continue
   c.fillStyle='#10212acc';c.fillText(t,u+1,v+1);c.fillStyle='#a7c7c692';c.fillText(t,u,v)
  }
  const list=main.filter(d=>book.data.log[d.id])
  c.lineWidth=1.15;c.strokeStyle='#a3ccc59c';c.setLineDash([3,5])
  route(c,list,project);c.stroke()
  const [u,v]=project(selected)
  if(list.length&&list.at(-1)!==selected){
   c.strokeStyle='#ffce8799';c.setLineDash([6,5]);route(c,[list.at(-1),selected],project);c.stroke()
  }
  c.setLineDash([])
  for(const d of list)if(d!==selected){
   c.beginPath();c.arc(...project(d),3.22,0,TAU);c.fillStyle='#b9e0ca';c.fill()
  }
  c.beginPath();c.arc(u,v,Math.max(31,scale*167),0,TAU);c.strokeStyle='#ffd38e83';c.stroke()
  c.fillStyle='#ffb04918';c.fill()
  c.strokeStyle='#ffe2a734';c.beginPath();c.arc(u,v,Math.max(53,scale*310),0,TAU);c.stroke()
  const pins=[]
  const q=(d,a,b)=>{if(!pins.some(k=>k.d===d))pins.push({d,a,b})}
  q(selected,u,v)
  for(const d of game.campaign.briefing?[]:[book.next,...side.filter(book.open)])if(d&&d!==selected){
   const [a,b]=project(d)
   if(a<22||b<48||a>W-25||b>H-40||pins.some(p=>hypot(a-p.a,b-p.b)<34))continue
   q(d,a,b)
  }
  layer.replaceChildren()
  for(const {a,b,d} of pins){
   const node=document.createElement('button')
   node.className='mf-pin'+(d===selected?' focus':'')+(d.side?' side':'')
   node.type='button';node.title=d.title+' · '+game.sites[d.site].location
   node.setAttribute('aria-label',node.title)
   node.style.left=a+'px';node.style.top=b+'px';node.dataset.act='ops-pick-'+d.id
   node.innerHTML='<i>'+d.number+'</i>'
   if(d===selected){
    const label=document.createElement('span')
    label.textContent=game.sites[d.site].location.split(' · ')[0]
    if(b<H*.5)label.className='below'
    // Centre on the marker, then slide the caption in at either edge.
    // Percentages resolve against the label itself, even after font loading.
    if(a>=0&&a<=W&&b>=0&&b<=H){
     const left=b<H*.5&&b+64>H-42?58:7
     const right=b<H*.5&&b+64>H-55?58:7
     label.style.maxWidth=max(20,W-left-right)+'px'
     label.style.transform=`translateX(clamp(${left-a}px,-50%,calc(${W-a-right}px - 100%)))`
     node.append(label)
    }
   }
   layer.append(node)
  }
  host.querySelector('.mf-scale').innerHTML='<i style="width:'+unit*scale+'px"></i>'+unit+' m'
 }
 function queue(){if(!token)token=requestAnimationFrame(()=>{token=null;draw()})}
 const resize=new ResizeObserver(queue);resize.observe(host)
 host.querySelector('.mf-magnify').onclick=e=>{e.stopPropagation();zoom=3-zoom;dx=dy=0;e.currentTarget.textContent=zoom===1?'+':'−';queue()}
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,a:dx,b:dy}
 }
 canvas.onpointermove=e=>{
  if(!drag)return
  dx=max(-4300,min(4300,drag.a-(e.clientX-drag.x)/scale))
  dy=max(-2400,min(2400,drag.b+(e.clientY-drag.y)/scale));queue()
 }
 canvas.onlostpointercapture=()=>drag=null
 queue()
 return ()=>{resize.disconnect();if(token)cancelAnimationFrame(token);canvas.width=1;canvas.height=1}
}
// One visible track, independent of how the processor was acquired.
function priority(game,xy,w,h,origin=game.handling.orbit()){ 
 if(!G.canTrack(game))return null
 let closest=Infinity,candidate=null
 for(const m of game.swarm.mobs){
  if(!G.visibleContact(m)||G.trackStrength(origin,m.p,true,game)<.12)continue
  const [x,y]=xy(m.p)
  if(x<8||x>w-8||y<8||y>h-8)continue
  const d=game.practice?Infinity:Math.sqrt(G.coverRange(game,m.p))
  const urgency=m.type===8?4.6:m.type===9?1.7:m.type===1||m.type===2?1.4:1
  const score=d<Infinity?d/(m.speed*urgency):
                1000+hypot(game.aim.x-x,game.aim.y-y)/urgency
  if(score<closest){candidate=m;closest=score}
 }
 return candidate
}
G.chart={map,radar,sight,priority,basemap}
})(window.Nightfall ||= {})
