// Tight draw ranges for the city viewed from Bravo Two. The same geometry
// also serves the sun, hit tests, cut surfaces and building collapse. Never
// change the object's visibility, index order or spatial ownership.
;(function(G){
'use strict'
const stride=3*48
function build(pos,index,start,end,canopy){
 const points=pos.array,ids=index?.array
 const spans=new Float32Array(6*Math.ceil((end-start)/stride))
 const box=new Float32Array([Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity])
 let m=0
 for(let from=start;from<end;from+=stride){
  let x=Infinity,y=Infinity,z=Infinity,u=-Infinity,v=-Infinity,w=-Infinity
  const stop=Math.min(end,from+stride)
  for(let i=from;i<stop;i++){
   const j=3*(ids?ids[i]:i),a=points[j],b=points[j+1],c=points[j+2]
   x=Math.min(x,a);y=Math.min(y,b);z=Math.min(z,c)
   u=Math.max(u,a);v=Math.max(v,b);w=Math.max(w,c)
   // Woodland slides below the individual trees as the flight approaches.
   if(canopy)z=Math.min(z,c-7-Math.max(0,canopy.getX(ids?ids[i]:i)))
  }
  // Enclose every corner, including triangles straddling a cell boundary.
  // Leave room for snow, roof offsets and seasonal road displacement.
  const k=m
  spans[m++]=x-1;spans[m++]=y-1;spans[m++]=z-1
  spans[m++]=u+1;spans[m++]=v+1;spans[m++]=w+1
  for(let t=0;t<3;t++){
   box[t]=Math.min(box[t],spans[k+t])
   box[t+3]=Math.max(box[t+3],spans[k+t+3])
  }
 }
 return {pos,index,canopy,pv:pos.version,iv:index?.version,cv:canopy?.version,start,end,spans,box}
}
// Whole batches rarely cross more than one or two frustum planes.
// Only those planes can reject any of the smaller spans.
function crossings(planes,a){
 let crossing=0
 for(let i=0;i<6;i++){
  const p=planes[i],n=p.normal
  if(n.x*a[n.x>0?3:0]+n.y*a[n.y>0?4:1]+n.z*a[n.z>0?5:2]+p.constant<0)return -1
  if(n.x*a[n.x>0?0:3]+n.y*a[n.y>0?1:4]+n.z*a[n.z>0?2:5]+p.constant<0)crossing|=1<<i
 }
 return crossing
}
function outside(planes,a,k,bits){
 for(let b=bits;b;b&=b-1){
  const i=31-Math.clz32(b&-b)
  const p=planes[i],n=p.normal
  if(n.x*a[k+(n.x>0?3:0)]+n.y*a[k+(n.y>0?4:1)]+n.z*a[k+(n.z>0?5:2)]+p.constant<0)return true
 }
 return false
}
// A ground tile only uses one surface. Masonry and glazing never need
// the ocean, land cover or leaf programs. Keep the original material on
// mixed geometry, damage, props and secondary views. Select at submission
// so draw sorting, the shadow pass and material ownership do not change.
function specialize(base,shops){
 if(!base)return null
 const variants=new Map(),types=new WeakMap()
 function variant(mat,key){
  if(variants.has(key))return variants.get(key)
  const copy=mat.clone()
  copy.onBeforeCompile=mat.onBeforeCompile
  copy.defines={...mat.defines,...(key>0?{NF_GROUND:key}:{NF_FACADE:1})}
  variants.set(key,copy)
  return copy
 }
 const masonry=new Uint8Array(82)
 for(const id of [0,1,2,3,5,6,9,10,11,12,20,21,22,23,24,25,26,46,47,48,49,50,80,81])masonry[id]=1
 function identify(k){
  if(k.itemSize!==1||k.normalized||k.isInterleavedBufferAttribute||!k.count)return 0
  const a=k.array,h=a[0]
  if(h===4||h===14){
   for(let i=1;i<k.count;i++)if(a[i]!==h)return 0
   return h
  }
  for(let i=0;i<k.count;i++)if(!masonry[a[i]])return 0
  return -1
 }
 return (mat,k)=>{
  if(!k||mat!==base&&mat!==shops)return mat
  let t=types.get(k)
  if(!t||t.version!==k.version){
   t={version:k.version,key:identify(k)}
   types.set(k,t)
  }
  if(!t.key||t.key>0&&mat===shops)return mat
  return variant(mat,mat===shops?-2:t.key)
 }
}
G.culling=function(renderer,scene,camera,frustum,baseMaterial,shopMaterial){
 const select=specialize(baseMaterial,shopMaterial)
 const cache=new WeakMap(),identity=new THREE.Matrix4()
 const submit=renderer.renderBufferDirect
 // Build only for objects already accepted by Three's sphere test. Budget
 // first visits across frames, drawing the ordinary range until it is ready.
 let budget=0,full=false
 renderer.renderBufferDirect=function(view,owner,geo,material,object,group){
  if(view===camera&&owner===scene&&object.isInstancedMesh&&object.userData.sightCount!==undefined){
   const count=object.count,visible=object.userData.sightCount
   if(!visible)return
   object.count=visible
   try{return submit.call(this,view,owner,geo,material,object,group)}
   finally{object.count=count}
  }
  if(view!==camera||owner!==scene||group||!object.isMesh||object.isInstancedMesh||
     geo.isInstancedBufferGeometry||(!geo.userData.snowRoofs&&(!geo.attributes.kind||!geo.attributes.bakedAO))||
     !object.matrixWorld.equals(identity)||material.wireframe||object.isSkinnedMesh)
   return submit.call(this,view,owner,geo,material,object,group)
  if(select&&!full)material=select(material,geo.attributes.kind)
  const pos=geo.attributes.position,index=geo.index,range=geo.drawRange
  const start=range.start,count=range.count,end=Math.min(start+count,index?index.count:pos.count)
  if(end-start<3*192||pos.itemSize!==3||pos.isInterleavedBufferAttribute)
   return submit.call(this,view,owner,geo,material,object,group)
  const canopy=geo.attributes.kind?.getX(0)===45?geo.attributes.uv:null
  let entry=cache.get(geo)
  if(!entry||pos!==entry.pos||index!==entry.index||pos.version!==entry.pv||
      index?.version!==entry.iv||start!==entry.start||end!==entry.end||
      canopy!==entry.canopy||canopy?.version!==entry.cv){
   if(budget<=0)return submit.call(this,view,owner,geo,material,object,group)
   budget-=end-start
   entry=build(pos,index,start,end,canopy)
   cache.set(geo,entry)
  }
  const spans=entry.spans,planes=frustum.planes
  const all=crossings(planes,entry.box)
  if(all<0)return
  if(!all)return submit.call(this,view,owner,geo,material,object,group)
  let first=0,last=spans.length-6
  while(first<=last&&outside(planes,spans,first,all))first+=6
  if(first>last)return
  while(last>first&&outside(planes,spans,last,all))last-=6
  // A culvert or crescent-shaped district can leave a large off-screen
  // hole in the middle. One extra draw is worthwhile for a few thousand
  // faces, never for a handful of tiny gaps. Keep the original depth order.
  let split=0,skip=0
  if(last-first>=6*96&&(!material.transparent||material.side!==THREE.DoubleSide)){
   let gap=0
   for(let i=first+6;i<last;i+=6){
    if(outside(planes,spans,i,all)){
     gap+=stride
     if(gap>skip&&gap>=3*3072){skip=gap;split=start+stride*(1+i/6)-gap}
    }else gap=0
   }
  }
  if(!skip&&!first&&last===spans.length-6)return submit.call(this,view,owner,geo,material,object,group)
  range.start=start+stride*(first/6)
  try{
   if(skip){
    range.count=split-range.start
    submit.call(this,view,owner,geo,material,object,group)
    range.start=split+skip
   }
   range.count=Math.min(end,start+stride*(1+last/6))-range.start
   return submit.call(this,view,owner,geo,material,object,group)
  }finally{range.start=start;range.count=count}
 }
 // Match the native shader at maximum sight zoom, including subpixel rounding.
 return close=>{budget=3*64000;full=close}
}
})(window.Nightfall ||= {})
