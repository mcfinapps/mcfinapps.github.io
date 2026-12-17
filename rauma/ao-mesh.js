// Split the larger surfaces where interpolation from just the corners would
// darken a whole facade. The original model and its pigments stay untouched.
function prepareAO(g,detail){
 const attr=g.attributes,src=attr.position.array
 const xyz=[],rgb=[],kinds=[],normals=[],indices=[]
 // Share bake samples across coplanar faces. Preserve hard edges and pigments.
 const lookup=new Map()
 const tri=new T.Triangle(),N=attr.normal.array,C=attr.color.array
 let previous=-1,ox,oy,oz 
 let key=2166136261
 for(const x of src)key=Math.imul(key^Math.round(x*1000),16777619)
 const limit=typeof detail==="number"?detail:detail?.74:4.8
 function distance(a,b){return (a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2}
 for(let i=0;i<src.length;i+=9){
  const n=attr.normal.array.subarray(i,i+3),c=attr.color.array.subarray(i,i+3),k=attr.kind.array[i/3]
  if(!n[0]&&!n[1]&&!n[2])continue
  const same=j=>Math.round(N[i+j]*10000)===Math.round(N[previous+j]*10000)&&C[i+j]===C[previous+j]
  if(previous<0||attr.kind.array[previous/3]!==k||!same(0)||!same(1)||!same(2)){
   lookup.clear();previous=i
   ox=Math.round(src[i]*10000);oy=Math.round(src[i+1]*10000);oz=Math.round(src[i+2]*10000)
  }
  tri.a.fromArray(src,i);tri.b.fromArray(src,i+3);tri.c.fromArray(src,i+6)
  const area=tri.getArea()
  function split(a,b,d,size){
   if(size>limit*limit*.34 && !(detail&&k===1)){
    let ab=distance(a,b),bd=distance(b,d),da=distance(d,a)
    if(bd>ab&&bd>=da)[a,b,d]=[b,d,a]
    else if(da>ab)[a,b,d]=[d,a,b]
    const m=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]
    split(a,m,d,size/2);split(m,b,d,size/2)
    return
   }
   for(const v of [a,b,d]){
    // Three signed 17-bit offsets fit exactly in a JS number.
    const x=Math.round(v[0]*10000)-ox,y=Math.round(v[1]*10000)-oy,z=Math.round(v[2]*10000)-oz
    const coord=Math.max(Math.abs(x),Math.abs(y),Math.abs(z))<65536?(x*131072+y)*131072+z:x+','+y+','+z
    let ix=lookup.get(coord)
    if(ix===undefined){
     ix=kinds.length;lookup.set(coord,ix)
     xyz.push(v[0],v[1],v[2]);rgb.push(c[0],c[1],c[2]);normals.push(n[0],n[1],n[2]);kinds.push(k)
    }
    indices.push(ix)
   }
  }
  // Keep the eave and foundation gradients on horizontal rows, even on long walls.
  if((k===9||k===10||k===11)&&i+18<=src.length&&src[i+2]===src[i+5]&&
     src[i+6]===src[i+3]&&src[i+7]===src[i+4]&&src[i+8]>src[i+2]&&
     src[i+15]===src[i]&&src[i+16]===src[i+1]&&src[i+17]===src[i+8]){
   const h=src[i+8]-src[i+2],dx=src[i+3]-src[i],dy=src[i+4]-src[i+1]
   const nx=Math.ceil(Math.hypot(dx,dy)/(k===11?(detail?2.45:5.2):detail?limit*1.35:2.6))
   // Footings are stretched to grade. Diagonal subdivision leaves very
   // thin opposing triangles across their centres. Sample by course instead.
   const rows=k===11?[0,h]:[0,.24,.68,h-.82,h-.33,h-.1,h].filter(y=>y>=0&&y<=h)
   if(detail&&k!==11)for(let y=1.35;y<h-1.1;y+=limit)rows.push(y)
   rows.sort((a,b)=>a-b)
   const v=(x,y)=>[src[i]+dx*x/nx,src[i+1]+dy*x/nx,src[i+2]+rows[y]]
   for(let x=0;x<nx;x++)for(let y=1;y<rows.length;y++){
    if(rows[y]-rows[y-1]<1e-6)continue
    let a=v(x,y-1),b=v(x+1,y-1),c=v(x+1,y),d=v(x,y)
    split(a,b,c,0);split(a,c,d,0)
   }
   i+=9;continue
  }
  split(src.subarray(i,i+3),src.subarray(i+3,i+6),src.subarray(i+6,i+9),area)
 }
 for(const [name,arr,size] of [['position',xyz,3],['normal',normals,3],['color',rgb,3],['kind',kinds,1]])
  g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 g.setIndex(indices)
 return key
}
// Limit subdivision on outlying rows with simple trim, regardless of paint overrides.
const simpleFrontages=new Set([128395582,128395720,128395819,128395773,128395446,128395713,128395801,128395648,128395704,128395645,128395717,755602163,128395637,755471961,128395687,128525031,128525047,128290064,128395722,320242193,128395461,128246381,128246383,128292988,128293048,128293034,128395440,128190399,128190400,128202590,128202614,128246390,128290084,128202609,128292986,128395499,128395437])
function aoDensity(id){if(simpleFrontages.has(id))return 2.65;return blocks[id]||id===128246361?true:survey[id]?1.45:false}
