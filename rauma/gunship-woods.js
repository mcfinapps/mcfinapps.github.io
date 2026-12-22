// Nightfall · the stand surface doubles as the sensor's line-of-sight map.
// This module is never loaded for ordinary city flights.
;(function(G){
'use strict'
const T=THREE,{floor,min,max,ceil,abs}=Math
G.woods=band=>{
 const tiles=new Array(18*11),ray=new T.Ray()
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),q=new T.Vector3()
 const matrix=new T.Matrix4(),center=new T.Vector3(),extent=new T.Vector3()
 const clip=new T.Vector3()
 // Draw real trees *after* opaque buildings and people. In thermal only,
 // leave the underlying body heat in the sensor's spare alpha channel.
 // A solid wall between the contact and the lens still wins the depth test.
 // Preserve shared city materials. LOD blends can change them every frame.
 function surface(m){
  if(!m)return
  m.renderOrder=12
  const before=m.onBeforeRender,after=m.onAfterRender
  let saved=null,src,dst,srcAlpha,dstAlpha
  m.onBeforeRender=function(renderer,scene,camera,geometry,mat,group){
   before.call(this,renderer,scene,camera,geometry,mat,group)
   if(band.value!==1&&band.value!==2)return
   saved=mat.blending
   src=mat.blendSrc;dst=mat.blendDst
   srcAlpha=mat.blendSrcAlpha;dstAlpha=mat.blendDstAlpha
   mat.blending=T.CustomBlending
   mat.blendSrc=T.DstAlphaFactor;mat.blendDst=T.OneMinusDstAlphaFactor
   mat.blendSrcAlpha=T.ZeroFactor;mat.blendDstAlpha=T.OneFactor
  }
  m.onAfterRender=function(renderer,scene,camera,geometry,mat,group){
   if(saved!==null){
    mat.blending=saved;saved=null
    mat.blendSrc=src;mat.blendDst=dst
    mat.blendSrcAlpha=srcAlpha;mat.blendDstAlpha=dstAlpha
   }
   after.call(this,renderer,scene,camera,geometry,mat,group)
  }
 }
 function add(i,j,lookup,mesh,m,crowns){
  surface(m);surface(crowns)
  if(cover.flora)return
  tiles[(j/100)*18+i/100]={i,j,lookup,m,crowns,p:mesh.attributes.position.array}
 }
 // Index the sparse individual crowns lazily, only in active sectors.
 function index(tile){
  const tree=tile.crowns,n=tree.instanceMatrix.count
  const shape=tile.shape=new Float32Array(6*n)
  const heads=tile.heads=new Uint16Array(101*101),links=tile.links=new Uint16Array(n)
  for(let k=0;k<n;k++){
   tree.getMatrixAt(k,matrix)
   center.setFromMatrixPosition(matrix);extent.setFromMatrixScale(matrix)
   const x=Math.round((center.x+4900)*.2)-tile.i,y=Math.round((center.y+2400)*.2)-tile.j
   const j=y*101+x
   center.toArray(shape,k*6)
   extent.toArray(shape,k*6+3)
   links[k]=heads[j];heads[j]=k+1
  }
 }
 function intersects(tile,u,v){
  const {p,lookup,crowns}=tile
  const j=v*101+u
  if(tile.m.visible){
   const ia=lookup[j],ib=lookup[j+1],ic=lookup[j+101],id=lookup[j+102]
   if(ib>=0&&ic>=0){
    b.fromArray(p,ib*3);c.fromArray(p,ic*3)
    if(ia>=0&&ray.intersectTriangle(a.fromArray(p,ia*3),b,c,false,q))return true
    if(id>=0&&ray.intersectTriangle(b,a.fromArray(p,id*3),c,false,q))return true
   }
  }
  if(!crowns?.visible)return false
  if(!tile.heads)index(tile)
  const {heads,shape,links}=tile,d=ray.direction,o=ray.origin
  for(let k=heads[j]-1;k>=0;k=links[k]-1){
   if(k>=crowns.count)continue
   const s=k*6,rx=shape[s+3],ry=shape[s+4],rz=shape[s+5]
   if(shape[s+2]+rz<o.z)continue
   const x=(o.x-shape[s])/rx,y=(o.y-shape[s+1])/ry,z=(o.z-shape[s+2])/rz
   const l=d.x/rx,m=d.y/ry,n=d.z/rz
   const t=max(0,-(l*x+m*y+n*z)/(l*l+m*m+n*n))
   if((x+t*l)**2+(y+t*m)**2+(z+t*n)**2<.87)return true
  }
  return false
 }
 function obscured(p,height,eye){
  if(cover.flora)return cover.flora.obscured(p,height,eye)
  const o=ray.origin.copy(p);o.z+=height
  const d=ray.direction.subVectors(eye,o)
  if(d.z<2)return false
  // Only test cells along the first 36 vertical metres of the sight line.
  // Include one neighbour for jittered edges and individual crowns.
  const k=min(1,36/d.z)
  const x=(o.x+4900)*.2,y=(o.y+2400)*.2,X=x+k*d.x*.2,Y=y+k*d.y*.2
  const u0=max(0,floor(min(x,X))-1),u1=min(1799,ceil(max(x,X))+1)
  const v0=max(0,floor(min(y,Y))-1),v1=min(1039,ceil(max(y,Y))+1)
  d.normalize()
  for(let j=v0;j<=v1;j++)for(let i=u0;i<=u1;i++){
   const tile=tiles[floor(j/100)*18+floor(i/100)]
   if(tile&&intersects(tile,i-tile.i,j-tile.j))return true
  }
  return false
 }
 let since=0,hintEnd=0,next=0
 function update(game,mobs){
  const camera=game.env.camera
  if(!camera)return
  // Exterior view uses the optical image even when the previous sight
  // was thermal. Keep the tactical display masked there too.
  const visual=!game.air.thermal()
  const outside=!!(game.chase||game.route?.scenic)
  let hidden=false
  for(const m of mobs){
   if(m.inside){m.wall=m.screened=true;m.leaves=false;m.survey=m.wallAt=0;continue}
   if(m.sinking||m.gone){m.screened=m.wall=m.leaves=false;m.survey=m.wallAt=0;continue}
   const h=m.fall?.16:m.scale*(m.type===6?.39:1.04)
   // Real walls block all bands. Heat can show through foliage, but
   // neither processor is allowed to recover an occluded contact.
   if(outside){m.wall=false;m.wallAt=0}
   else if(!m.wallAt||game.t>=m.wallAt||m.wallMode!==visual){
    m.wallAt=game.t+.083+.006*(m.id%5)
    m.wallMode=visual
    m.wall=!!game.world?.screened?.(m.p,h,camera.position)
   }
   if(!visual){m.leaves=false;m.survey=0}
   else if(!m.survey||game.t>=m.survey){
    m.survey=game.t+.044+.006*(m.id%5)
    if(obscured(m.p,h,camera.position))m.coverEnd=game.t+.13
    m.leaves=game.t<(m.coverEnd||0)
   }
   m.screened=m.wall||m.leaves
   if(m.leaves&&!m.wall&&!hidden&&!m.hidden&&!m.fall&&m.age>1.3){
    clip.copy(m.p).project(camera)
    if(clip.z<1&&abs(clip.x)<.88&&abs(clip.y)<.86)hidden=true
   }
  }
  if(outside||!visual||!mobs.length||game.hangar?.thermal===false){since=hintEnd=0;return}
  if(!hidden){since=0;return}
  if(!since)since=game.t
  if(game.t-since>.65&&game.t>next){next=game.t+45;hintEnd=game.t+5.4}
 }
 const cover={add,surface,obscured,update,hint:t=>t<hintEnd,reset(){since=hintEnd=next=0}}
 return cover
}
})(window.Nightfall ||= {})
