// Local fracture library for Nightfall. Each pattern is a sheet of
// Voronoi polygons. Reuse it for chipped roof edges, broken floors and
// collapsed slabs. No per-fragment Object3Ds, textures or physics bodies.
;(function(G){
'use strict'
const {abs,min,max,sqrt,cos,sin,PI}=Math
function seed(key){
 let n=2166136261
 for(let i=0;i<key.length;i++)n=Math.imul(n^key.charCodeAt(i),16777619)
 n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15
 return n>>>0
}
function random(n){
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
}
// The regional building plan distinguishes blocks, halls and low housing.
// Hand-authored Old Rauma assets have no district use code. For those,
// only use the timber treatment on low, small footprints.
function materialOf(id,box){
 const plan=typeof districtPlans!=='undefined'&&districtPlans[id]
 const h=box.max.z-box.min.z,w=box.max.x-box.min.x,d=box.max.y-box.min.y
 const style=plan?.[0],facade=plan?.[8],levels=plan?.[7]
 if((levels>=3||h>13)&&style!==3&&style!==2)return 'concrete'
 if(style===3||style===2||plan?.[9]?.type==='terminal'||facade===3)return 'sheet'
 if(facade===5||style===4||((style===0||!plan)&&h<=11.8&&w*d<1000&&facade!==1&&facade!==2))return 'wood'
 return facade===2?'brick':'concrete'
}
const templates=[]
function cells(key){
 const slot=key&7
 if(templates[slot])return templates[slot]
 // A small dense core, broader plates near the edge. The boundary of
 // each cell is the perpendicular bisector with each neighbouring seed.
 const rand=random((slot+3)*0x456791)
 const sites=[[0,0]],edge=[]
 for(let i=0;i<22;i++){
  const theta=2.399963*i+.38*rand(),r=.14+.745*((i+rand())/22)**.73
  sites.push([cos(theta)*r,sin(theta)*r])
  const a=2*PI*i/22,h=.89+.11*rand()
  edge.push([cos(a)*h,sin(a)*h])
 }
 const out=[]
 for(const [x,y] of sites){
  let cell=edge
  for(const [p,q] of sites){
   const u=p-x,v=q-y
   if(!u&&!v)continue
   const c=.5*(u*(x+p)+v*(y+q)),poly=[]
   let a=cell[cell.length-1],s=a[0]*u+a[1]*v-c
   for(const b of cell){
    const t=b[0]*u+b[1]*v-c
    if(t*s<0){
     const f=s/(s-t)
     poly.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])
    }
    if(t<=0)poly.push(b)
    a=b;s=t
   }
   cell=poly
  }
  let cx=0,cy=0
  for(const [a,b] of cell){cx+=a;cy+=b}
  cx/=cell.length;cy/=cell.length
  out.push({x:cx,y:cy,outline:cell.map(([a,b])=>[a-cx,b-cy])})
 }
 return templates[slot]=out
}
// Emit the broken cross-section of a plate in caller coordinates. Keep
// caps and freshly exposed edges separate for material and normal variation.
function plate(outline,project,tri,base=false){
 const top=[],foot=[]
 for(const [u,v] of outline){top.push(project(u,v,1));foot.push(project(u,v,0))}
 for(let i=1;i<top.length-1;i++){
  tri(top[0],top[i],top[i+1],1)
  if(base)tri(foot[0],foot[i+1],foot[i],.44)
 }
 for(let i=0;i<top.length;i++){
  const j=(i+1)%top.length
  tri(foot[i],foot[j],top[j],.64);tri(foot[i],top[j],top[i],.64)
 }
}
// A failed floor drops before the next floor bears its weight. The bias
// follows one side of the building so the roof tips as the bays give way.
function drop(v,rest,base,key,t){
 const s=seed(key)*.00001,dx=cos(s),dy=sin(s)
 for(let i=0;i<rest.length;i+=3){
  const x=rest[i],y=rest[i+1],z=rest[i+2],h=max(0,z-base)
  const delay=.09+.082*sin((x*dx+y*dy)*.151+s)+min(.17,h*.008)
  const u=max(0,(t-delay)/(1-delay)),d=u*u*(2.2-1.2*u)
  v[i]=x+dx*d*min(h*.046,.76)
  v[i+1]=y+dy*d*min(h*.046,.76)
  v[i+2]=z-(h+.42)*d
 }
}
// Use a low, continuous heap to support the larger pieces. The mask is
// the union of real roof triangles, including gaps and setbacks. The mesh
// never needs a physics step after the collapse finishes.
function ruins(part,state,ground,grid){
 const {W,H,edge,top,start,wet}=grid
 const material=state.fabric||materialOf(part.id,part.box)
 const wood=material==='wood',metal=material==='sheet',brick=material==='brick'
 const partial=!!state.zones
 const hash=seed(part.id+(partial?'':':'+state.p.map(Math.round).join('/')))
 const variant=hash%4,pattern=cells(hash>>2)
 const pos=[],colors=[],vents=[],bed=new Float32Array(W*H),mask=new Uint8Array(W*H)
 const pile=new Float32Array(W*H)
 const roofH=part.box.max.z-state.base
 const pale=[.364,.326,.266],cement=[.203,.193,.18],chalk=[.47,.422,.36]
 const brickRed=[.26,.081,.039],burnt=[.026,.018,.015],ash=[.093,.079,.066],steel=[.086,.092,.094]
 const rust=[.152,.061,.029],oak=[.065,.033,.016],tan=[.218,.132,.068],sheet=[.21,.228,.234]
 const grit=wood?[ash,burnt,oak,burnt]:metal?[steel,ash,steel,rust]:[cement,ash,brick?brickRed:cement,ash]
 const angle=hash*.001,dx=cos(angle),dy=sin(angle)
 const x0=start.x,y0=start.y
 const value=(x,y)=>sin(x*1.715+y*2.568+angle)*.5+.5
 const occupied=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&mask[x+y*W]
 let total=0,rim=0
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=x+y*W
  if(top[i]<-999)continue
  const X=x0+(x+.5)*edge,Y=y0+(y+.5)*edge
  if(partial&&!G.sections.inside(state.zones,X,Y,.624))continue
  // Measure distance to the edge of this footprint. Broken stair cores
  // and surviving wall fragments use the same neighbourhood information.
  mask[i]=1;total++
  bed[i]=ground(X,Y)
 }
 if(!total)return {pos,colors,vents}
 const limit=wood?69:partial?108:144
 const density=min(1,limit/total)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=x+y*W
  if(!mask[i])continue
  const X=x0+(x+.5)*edge,Y=y0+(y+.5)*edge,z=bed[i],h=top[i]-z
  const wall=!occupied(x-1,y)||!occupied(x+1,y)||!occupied(x,y-1)||!occupied(x,y+1)
  let depth=1
  if(wall)depth=.39
  else if(!occupied(x-2,y)||!occupied(x+2,y)||!occupied(x,y+2)||!occupied(x,y-2))depth=.74
  else if(!occupied(x-3,y)||!occupied(x+3,y)||!occupied(x,y+3)||!occupied(x,y-3))depth=.92
  const wave=sin((x*dx+y*dy)*.44+angle)
  const mound=variant===0?.85+.25*wave:variant===1?.71+.37*abs(wave):variant===2?.86+.19*cos(x*.62-y*.28):1
  const height=wood?min(1.09,h*.157):metal?min(2.61,h*.23):min(6.7,max(.93,h*.286))
  let scar=1
  if(partial){
   for(const a of state.zones)if(a[3]>=1){
    const t=min(1,Math.hypot(X-a[0],Y-a[1])/(a[2]*.49))
    scar=min(scar,.25+.75*t)
   }
  }else{
   scar=.61+.39*min(1,Math.hypot(X-state.p[0],Y-state.p[1])/6)
  }
  pile[i]=z+max(.18,height*depth*mound*(.82+.37*value(x,y))*scar)
  if(wall){
   const ex=+!!occupied(x-1,y)-!!occupied(x+1,y),ey=+!!occupied(x,y-1)-!!occupied(x,y+1)
   const p=[X,Y,z+.27,ex,ey]
   // Stable reservoir for broad or complicated footprints.
   rim++
   const j=rim<=28?rim-1:Math.floor(value(x+16,y-8)*rim)
   if(j<28)vents[j]=p
  }
 }
 function tri(a,b,c,col,s){
  pos.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2])
  const r=col[0]*s,g=col[1]*s,k=col[2]*s
  colors.push(r,g,k,r,g,k,r,g,k)
 }
 // Jitter shared corners once. A ragged ash apron hides the straight
 // footprint boundary and makes a lowered outer skirt around courtyards.
 const corners=new Array((W+1)*(H+1))
 function corner(x,y){
  const n=x+y*(W+1)
  if(corners[n])return corners[n]
  let count=0,z=0,a=0,ox=0,oy=0
  for(let j=y-1;j<=y;j++)for(let k=x-1;k<=x;k++)if(occupied(k,j)){
   const i=k+j*W
   z+=pile[i];a+=bed[i];count++
   ox+=x-k-.5;oy+=y-j-.5
  }
  const b=value(x+4,y)
  return corners[n]=[x0+(x+.36*(b-.5)+ox*(.39+.34*b))*edge,
   y0+(y+.35*(value(x,y+7)-.5)+oy*(.44+.36*b))*edge,count===4?z/count-.12:a/count-.24]
 }
 const quad=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]
 function slab(outline,x,y,z,w,d,h,theta,slope,bank,col,shade){
  const co=cos(theta),si=sin(theta)
  plate(outline,(u,v,t)=>{
   const a=u*w,b=v*d
   return [x+a*co-b*si,y+b*co+a*si,z+t*h+a*slope+b*bank]
  },(a,b,c,k)=>tri(a,b,c,col,k*shade))
 }
 let chimney=null,core=null
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=x+y*W
  if(!mask[i])continue
  const rand=random(hash^Math.imul(i+1,0x45d9f3b))
  const X=x0+(x+.29+.42*rand())*edge,Y=y0+(y+.29+.42*rand())*edge
  const z=bed[i],h=pile[i],P=[X,Y,h]
  const points=[corner(x,y),corner(x+1,y),corner(x+1,y+1),corner(x,y+1)]
  const tone=grit[Math.floor(rand()*grit.length)]
  for(let j=0;j<4;j++)tri(points[j],points[(j+1)%4],P,tone,.41+rand()*.41)
  const ex=+!!occupied(x-1,y)-!!occupied(x+1,y),ey=+!!occupied(x,y-1)-!!occupied(x,y+1)
  const wall=!!(ex||ey),bearing=ex?PI*.5:0
  if(!wall&&(!core||h-z>core.h-core.z))core={x:X,y:Y,z,h}
  if(!wall&&(!chimney||chimney.score<value(x-2,y+7)))chimney={x:X,y:Y,z,h,score:value(x-2,y+7)}
  if(rand()>density)continue
  const a=rand()*PI,tilt=(rand()-.5)*.8,shade=.61+.5*rand()
  if(wood){
   // Blackened rafters over a bed of ash. A few beams keep their
   // unburnt heartwood and the occasional snapped gable or brick flue.
   const w=1.05+rand()*4.18,theta=variant%2?a:angle+(rand()-.5)*1.44+(rand()<.31?PI*.49:0)
   slab(quad,X,Y,h-.08,w,.17+rand()*.14,.16+rand()*.12,theta,tilt*.86,.11,
    rand()<.39?burnt:rand()<.65?oak:tan,shade)
   if(wall&&rand()<.19+variant*.065){
    const n=1+Math.floor(rand()*3)
    for(let k=0;k<n;k++)slab(quad,X+cos(bearing)*k*.36,Y+sin(bearing)*k*.36,z-.3,
     .34,.17,.94+rand()*1.8,bearing,tilt,.45,rand()<.32?oak:burnt,shade)
   }else if(rand()<.4){
    slab(quad,X,Y,h-.19,1.3+rand(),.69,.13,a+.4,tilt*.9,tilt,rand()<.28?rust:ash,shade)
   }
   continue
  }
  if(metal){
   const len=min(6,edge*(.86+rand()*1.71))
   const c=rand()<.27?steel:rand()<.14?rust:sheet
   const theta=a+tilt
   // Folded sheet with a ridge. Avoid the thick concrete-floor silhouette.
   for(const side of [-1,1]){
    slab(quad,X+sin(theta)*.33*side,Y-cos(theta)*.33*side,h-.14,len,.68,.113,theta,tilt*.87,.57*side,c,shade)
   }
   if(rand()<.31)slab(quad,X,Y,h+.16,len*1.31,.16,.22,a+1.6,-tilt,.18,rust,shade)
   continue
  }
  const beam=rand()<[.14,.36,.065,.19][variant]
  const scale=beam?min(8.9,edge*(3.9+rand()*2.49)):min(5.3,edge*(1.12+rand()*2.16))
  const fragment=pattern[Math.floor(rand()*pattern.length)].outline
  const col=brick&&rand()<.32?brickRed:rand()<.24?chalk:rand()<.31?pale:cement
  const layers=variant===1&&beam&&rand()<.65?3:beam&&rand()<.29?2:1
  for(let l=0;l<layers;l++){
   slab(fragment,X+.17*l,Y-.083*l,h-.145+.28*l,scale,scale*(.52+rand()*.59),.213+rand()*.176,
    a+.13*l,tilt*(beam?.76:1.55),.28*rand(),col,shade)
  }
  if(wall&&rand()<[.33,.26,.12,.47][variant]){
   const height=min(roofH*.34,1.3+rand()*(h-z+1.88))
   slab(quad,X,Y,z-.23,edge*(1.15+rand()*.88),.36,height+.27,bearing+.18*rand(),tilt,1.3*tilt,col,shade)
   if(rand()<.52)for(let k=0;k<2;k++){
    slab(quad,X+.24*k,Y+.18*k,z,.074,.074,height+.69+rand()*.44,bearing,tilt,0,rust,.61)
   }
  }else if(rand()<.23){
   slab(quad,X,Y,h-.11,1.52+rand()*2.9,.26,.24,a+1.22,-tilt,tilt,rand()<.45?steel:rust,shade)
  }
 }
 if(!partial&&wood&&chimney&&(variant!==1||total>100)){
  const {x,y,z,h}=chimney,length=min(3.2,h-z+.92+variant*.57)
  slab(quad,x,y,z-.18,.84,.73,length+.16,angle,.21,0,brickRed,.54)
  slab(quad,x,y,z+length-.11,.93,.8,.15,angle,.23,0,burnt,.91)
 }
 if(!partial&&!wood&&!metal&&core&&roofH>10&&variant!==2){
  // Remnants of a staircase core or a floor leaning off the rubble.
  const {x,y,h,z}=core
  const height=min(roofH*.48,h-z+(variant===3?2.45:1.04))
  const a=angle
  slab(quad,x,y,z-.54,3.8,.4,height+.57,a,.37,.31,cement,.85)
  for(let i=0;i<3;i++)slab(quad,x+cos(a+PI/2)*.94,y+sin(a+PI/2)*.94,
   z+height-.37-i*.79,4.1-i*.19,2.77,.31,a,.137,-.49-.12*i,pale,.82)
 }
 // A collapsed frontage sometimes throws a ridge out onto the pavement.
 // Put it on a real outward-facing edge. The debris and the navigation
 // obstacle share their centre, radius and height, including after reload.
 const spills=[]
 if(!partial&&roofH>4&&vents.length&&(!wood||total>21)){
  const [hx,hy]=state.p
  const gap=v=>(v[0]-hx)**2+(v[1]-hy)**2
  const rand=random(hash^23619282)
  const sorted=vents.filter(v=>v[3]||v[4]).sort((a,b)=>gap(a)-gap(b))
  for(const [x,y,,u,v] of sorted){
   if(spills.length>=(wood||metal||roofH<10?1:2))break
   const dir=Math.atan2(v,u),extent=min(3.1,wood?1.57:1.04+roofH*.104)
   const cx=x+cos(dir)*extent,cy=y+sin(dir)*extent
   const z=ground(cx,cy),r=wood?1.94:min(3.65,1.94+roofH*.105)
   if(!Number.isFinite(z)||abs(z-state.base)>2||wet?.(cx,cy)||
    spills.some(([a,b])=>(cx-a)**2+(cy-b)**2<(2.35*r)**2))continue
   const h=wood?.68:metal?1.15:min(2.42,.84+roofH*.079)
   spills.push([cx,cy,r,h])
   const A=[cx,cy,z+h]
   const skirt=[],ledge=[]
   for(let j=0;j<12;j++){
    const a=dir+2*PI*j/12,b=r*(.84+.32*rand())
    const X=cx+cos(a)*b,Y=cy+sin(a)*b
    const d=.31+.23*value(j,cx)
    skirt.push([X,Y,ground(X,Y)-.17])
    ledge.push([cx+d*(X-cx),cy+d*(Y-cy),z+h*(1-d)*(.67+.66*value(j+cy,j+cx))])
   }
   for(let j=0;j<12;j++){
    const k=(j+1)%12,tint=.51+rand()*.32
    tri(A,ledge[j],ledge[k],grit[j&3],tint)
    tri(ledge[j],skirt[j],skirt[k],grit[(j+2)&3],tint*.82)
    tri(ledge[j],skirt[k],ledge[k],grit[j&3],tint*.87)
   }
   for(let j=0;j<13;j++){
    const a=dir+rand()*2*PI,b=.24+rand()*.72,X=cx+cos(a)*b*r,Y=cy+sin(a)*b*r
    if(wood)slab(quad,X,Y,z+h*(1-b)-.05,.82+rand()*1.8,.21,.23,a,rand()-.5,.2,rand()<.6?burnt:oak,.81)
    else slab(pattern[j].outline,X,Y,z+h*(1-b)-.11,2.73+rand()*3.34,2.91,.27,a,rand()-.54,rand()-.5,metal?sheet:rand()<.65?cement:pale,.87)
   }
  }
 }
 // Low fans of fragments travel farther than the main masonry. They
 // share the pile mesh, not the blocking ridges above. Use an independent
 // seed so neither navigable openings nor the old collapse shape change.
 const outward=random(hash^0x617bc029)
 const unused=vents.slice()
 const distance=wood?2.93:metal?3.29:min(4.55,2.47+.099*roofH)
 const budget=min(partial?6:wood?8:13,Math.ceil(sqrt(total)*.91))
 const outside=(x,y)=>{
  const u=Math.floor((x-x0)/edge),v=Math.floor((y-y0)/edge)
  return (u<0||v<0||u>=W||v>=H||top[u+v*W]<-999)&&!wet?.(x,y)
 }
 let fans=0
 while(unused.length&&fans<budget){
  const [x,y,z,u,v]=unused.splice(Math.floor(outward()*unused.length),1)[0]
  if(!u&&!v)continue
  const a=Math.atan2(v,u)+(outward()-.5)*.81,co=cos(a),si=sin(a)
  const reach=distance*(.67+.55*outward())*(partial?.77:1)
  const X=x+co*reach,Y=y+si*reach
  if(!outside(X,Y)||!outside(x+co*reach*.66,y+si*reach*.66))continue
  const h=ground(X,Y)
  if(!Number.isFinite(h)||abs(h-(z-.27))>.33*reach)continue
  const side=reach*(.174+.295*outward()),n=3+Math.floor(outward()*4)
  // Scattered snapped boards, bent panels, or angular masonry chips.
  for(let j=0;j<n;j++){
   const k=(j+.5)/n
   const spread=side*(outward()*2-1),d=reach*(.47+.88*k)
   const cx=x+co*d-si*spread,cy=y+si*d+co*spread
   if(!outside(cx,cy))continue
   const base=ground(cx,cy)
   if(!Number.isFinite(base)||abs(h-base)>.58)continue
   const t=a+outward()*2.2-1.1,size=(1-k*.67)*(.86+1.24*outward())
   const shade=.64+.46*outward()
   if(j===0&&!wood&&!metal){
    const c=brick?brickRed:outward()<.33?chalk:cement
    slab(quad,cx,cy,base-.093,1.52*size,.84*size,.31,t,(outward()-.5)*.24,.088,c,shade)
   }else if((wood||metal)&&j<2){
    const c=wood?(outward()<.52?burnt:oak):(outward()<.61?sheet:rust)
    slab(quad,cx,cy,base-.024,size*(wood?1.61:1.23),wood?.26:.48*size,
     wood?.15:.12,t,(outward()-.5)*.22,(outward()-.5)*.32,c,shade)
   }else{
    const w=size*(wood?.64:metal?.83:1.19)
    const col=wood||metal||outward()<.67?grit[j&3]:brick?brickRed:pale
    const px=cos(t)*w,py=sin(t)*w
    const p=[cx+px*.68,cy+py*.68,base-.04],q=[cx-py*.46,cy+px*.46,base-.04]
    const b=[cx-px*.76,cy-py*.76,base-.04],c=[cx+py*.37,cy-px*.37,base-.04]
    const tip=[cx+.09*px,cy+.11*py,base+.09+min(.39,w*(.16+.42*outward()))]
    tri(p,q,tip,col,shade);tri(q,b,tip,col,shade*.75)
    tri(b,c,tip,col,shade*.62);tri(c,p,tip,col,shade*.83)
   }
  }
  fans++
 }
 return {pos,colors,vents,spills}

}
G.fracture={seed,random,material:materialOf,cells,plate,drop,ruins}
})(window.Nightfall ||= {})
