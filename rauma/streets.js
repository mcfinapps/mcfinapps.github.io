// Street View April 2024. Edge numbers refer to the original OSM polygon.
// Each bay is read from left to right while facing the facade. The numbers
// are estimated relative widths, not surveyed dimensions.
// t: T sash, f: four lights, m: divided transom, p: plate, a: awning,
// d: door, g: gateway, b: blank wall, s: small six light sash.
const eastSigns=[]
const eastIDs=new Set([128292992,128292962,128292926,128293041,128292959,128293042])
const survey={
 320242178:[6.75,'c2b5ae','efeee9','4b5762',{}],
 128293054:[5.05,'dfc39f','995e44','66676a',{0:'p p p d0.7 p p p d0.7 p p',7:'d',6:'p d0.68'}],
 // Luostarinkatu, seen from Prisma. Cool pale metal roof beside tiled apartment house.
 128525016:[6.65,'e6e5df','ededeb','bfc6c9',{}],
 128290059:[5.05,'e1c6a9','faf4de','bd3234',{}],
 128290082:[4.8,'e8c1ad','f6e8d6','aa4145',{}],
 // Eteläpitkäkatu. Trim and opening groups from the street, heights estimated.
 128395582:[4.55,'c1bba8','ede9d9','595755',{0:'f f f t'}],
 128395720:[4.72,'d6bc8e','f4efdf','504f4a',{4:'t t t t'}],
 128395819:[4.34,'c6c1af','f3eedc','555658',{6:'f f f'}],
 128395773:[4.56,'e2bf83','f4ecda','615950',{7:'f f f'}],
 128395446:[5.05,'e3dace','bc8270','555659',{1:'t t b0.5 t t t b0.5 t t',0:'t t t t t t'}],
 128395713:[4.61,'929e8e','f6f2e7','535657',{5:'t t t d t t'}],
 128395569:[4.96,'d5dce1','f8f6ee','4a5056',{3:'b t b',0:'t t t t'}],
 128395801:[4.63,'c7cdd9','f4f3ef','565862',{7:'b t t t t b',0:'t t t t'}],
 128395648:[4.63,'c7cdd9','f4f3ef','565862',{5:'b t b',0:'t t t b t t'}],
 128395704:[4.55,'dddcd4','a5a096','575851',{0:'t t t t'}],
 128395645:[4.95,'deceaf','ac7962','635854',{3:'t t t b t t t'}],
 128395717:[4.6,'b6a896','eee8dc','595756',{4:'t t t d t t'}],
 755602163:[4.35,'99ad9b','f2f1e7','555657',{1:'t t'}],
 128395637:[4.6,'96ac9a','f6f4ea','54575a',{3:'t t t t b t t'}],
 755471961:[4.35,'dfae56','f3ebd7','5a5350',{0:'t t b t t'}],
 128395687:[4.76,'c2bbb1','978576','504e4b',{0:'t t t t t'}],
 128292992:[4.96,'e3d6c9','a67860','575453',{0:'t p1.08 d0.62 p1.08 t t p1.08 d0.62 p1.08 t'}],
 128292962:[4.52,'daa041','885135','636362',{0:'p1.8 d'}],
 128292926:[6.05,'b9ad9b','92816c','444850',{3:'t t t1.52 t1.52 t t',4:'d f f'}],
 128293041:[5.43,'e6e3db','aaa394','a8593d',{6:'f f f f f'}],
 128292959:[5.58,'e2bfa5','b5b1a6','9c563c',{2:'t t t t t p1.15 d0.7'}],
 128293042:[4.75,'d5a142','cc9641','68666a',{0:'f f d p1.5 t d'}],
 128190386:[5.84,'ded5c9','75462e','919498',{1:'t t t t t d0.8',2:'t t t t t'}],
 128246418:[5.11,'b8b2a1','efece2','7f8386',{2:'t t t d t t t t',1:'b t t b t'}],
 128246387:[4.43,'8c99ac','e5e0d1','79818c',{3:'b u b2',2:'f f'}],
 128246380:[4.38,'cf9749','eee7db','575458',{0:'t t t t t',1:'b2 s b g b2 s b'}],
 128246382:[3.8,'c2863b','e9e1d1','92969b',{10:'b g1.4 b0.5 s s b s s b s'}],
 128395700:[5.36,'dacdbb','956f58','6b6764',{0:'t t t b0.5 t t b0.5 t t t'}],
 128395721:[4.85,'dcaa59','f4ecdf','8c9196',{0:'f f f f f f'}],
 128395518:[3.75,'d7bc9a','956a4e','444445',{1:'u u u u'}],
 128292985:[4.98,'e5d4b8','b19a82','965d48',{3:'t t t t b0.32 t t t b0.35 t0.72 d0.63 t0.72'}],
 128292999:[5.04,'9fb8ae','f8f3e7','494b51',{0:'m d0.5 m m d0.54 m m d0.5 m'}],
 // April 2024 side street views. u paired casements, l covered opening.
 128293004:[4.23,'dea74f','f1eee0','69594d',{5:'u u g1.45 u u'}],
 128190394:[3.35,'d9b67d','e4c594','685953',{2:'g b'}],
 128292929:[4.74,'bacac5','f1ede4','575755',{1:'t t f f t t'}],
 128395797:[4.8,'e8dfd3','af5b4b','676267',{4:'t t b1.4 t t t t'}],
 128395652:[4.55,'a7b3c2','f2eee1','61616a',{0:'t f t t b1.3 t t t'}],
 // Kuninkaankatu, north side from the photo shop to the jeweller.
 128202626:[4.9,'e4d8c6','f5ede1','47484d',{1:'a a a b0.5 d0.63 a a'}],
 128202624:[4.94,'e6b365','f7f1df','605856',{5:'t m d0.72 m t'}],
 128395724:[4.82,'afbfc9','497184','858e96',{4:'m m m d0.64 m m m'}],
 128395804:[4.65,'c2c7a6','faf5eb','85898c',{6:'a a d0.55 a a'}],
 128395622:[7.6,'c8d6e0','f2ebdf','646367',{3:'r d0.42 r d0.42 r r'}],
 128395728:[5.55,'e4ded2','f7f4e8','595855',{6:'a a d0.45 a a a'}],
 326748329:[5.04,'e7b367','f2eade','828991',{0:'a a d0.6 a a d0.6 a a'}],
 128395486:[4.54,'b7b7bf','efece7','747780',{2:'m d0.6 m'}],
 128395673:[5.3,'cdd4d6','f5f2ea','858b93',{0:'a d0.57 a b0.46 m d0.57 m'}],
 128292921:[4.5,'943f38','eee5d9','514d49',{10:'f f b0.5 a1.6 a1.6 d0.6 p t'}],
 128290093:[4.82,'bdc9bc','f5f2e9','9e5745',{6:'t t d0.65 t t t t',5:'b'}],
 128246419:[5.05,'e9d59b','f9f4e9','9eafbc',{7:'t t d0.65 t t',8:'t t t t t t t t'}],
 128290084:[4.95,'b9c9d2','f2eee6','646367',{0:'t t t d t t t t',1:'t t t'}],
 128246390:[7.1,'aebfb9','f0ede6','737375',{2:'f f f f f f',1:'f f f'}],
 128395439:[5.05,'acbfd8','f5f2eb','6e7379',{8:'f f f f f f f f f',10:'f f f f'}],
 128395454:[4.35,'e5b266','f8f2e4','71767a',{2:'f',3:'f f f f f f'}],
 128395514:[4.22,'9c3d32','f4eee3','534f4a',{3:'s s b0.5 f f b s s'}],
 128395499:[4.05,'e4e2d9','8d8a78','8d9297',{1:'d t t'}],
 128395437:[5.05,'ebe9e5','c0bdb4','515256',{1:'f f f f f f f'}],
 128202599:[5.9,'d0d5ce','f3f1e8','48474a',{0:'p d0.5 p p',9:'p p d0.6 p p'}],
 128202609:[4.21,'b3bbae','f6f2e7','666369',{3:'m d0.6 m m'}],
 128292986:[3.98,'993f32','b69569','67676a',{3:'b'}],
 128246376:[5.05,'956c55','f7efe0','636267',{6:'t t t t t t t t',9:'t t t t t t t t'}],
 // South side viewed toward the west.
 128202627:[4.64,'efe5d8','965d48','655551',{7:'p d0.5 p p'}],
 326748334:[4.63,'deb47b','886146','625552',{10:'p d0.57 p p'}],
 326748328:[4.58,'c8c4bd','f6f1e7','929aa0',{5:'p p d0.6 p p',6:'d'}],
 128293031:[4.97,'dea946','fbf5e7','666160',{6:'m m d0.6 m m m'}],
 128292932:[4.73,'be997a','f1e9db','524947',{0:'p d0.47 p p d0.47 p',2:'f f f f f b1.8 f f'}],
 128293056:[5.05,'e3af5e','929dae','75473c',{
  7:'t t b0.48 t t t t m1.3 m1.3 d0.72 m1.3 m1.3 m0.9 m1.6 m0.9 b0.45 m1.75',
  8:'f f g1.5 f f',6:'d',5:'m1.7 m1.7 d'}],
 128293052:[4.72,'eadfca','806c53','52535a',{7:'t t b2 t t',6:'b'}],
 128190409:[4.65,'dfcdb1','68483c','705e52',{5:'f f d f f',6:'a a d0.6 a a a d0.6 a a'}],
 128190377:[4.55,'9caebe','eeeada','414d5a',{0:'t0.8 t0.8 p p d0.55 p1.8 g1.4 p d0.6 p p d0.65 p p'}],
 128190403:[5.85,'96afb8','e9e8dd','384350',{5:'p p d0.65 p p',6:'d',7:'p d0.45 p t0.55 d0.6 p p d0.5 p'}],
 124862969:[10.85,'e6dfc9','f2eddb','40484b',{}],
 124862972:[6.5,'f4f0e2','f8f6ec','9aabb9',{}],
 128190368:[9.1,'d3afa1','dfc9bd','343746',{5:'b'}],
 128190408:[3.35,'d69e52','fff4db','565960',{0:'p',1:'p',2:'p',3:'p p d p p',7:'p p d p p'}],
 128190397:[4.65,'d6b981','f1eee1','46464b',{0:'p p d0.62 p p',4:'f f f',5:'f f f f f f f f f'}],
 128525031:[6.72,'d8b576','f4f0e2','52565c',{2:'f f b1.4 f f'}],
 128525047:[6.72,'d8b576','f4f0e2','52565c',{2:'f f b1.4 f f'}],
 128290064:[2.64,'afaf9e','76776d','484543',{0:'b',1:'b',2:'b',3:'b'}],
 128395722:[4.55,'e4dfd6','996f5e','555353',{4:'t t t t t t'}],
 320242193:[4.42,'dfc9aa','efece3','626369',{1:'f f f f f f f'}],
 128395461:[4.88,'e3c58f','927758','5a5755',{1:'t t t t t t t'}],
 128246381:[3.78,'c2baa9','e9dfcb','726f67',{0:'f f f f'}],
 128246383:[4.64,'d6a049','f3eadc','a2abb2',{11:'p p p d0.62 p p',13:'a a d0.6'}],
 128292988:[6.75,'c08867','e6e2d6','545658',{1:'t t t t t t',2:'t t'}],
 128293048:[4.78,'e4c384','f3ede1','757575',{6:'f f f f f'}],
 128293034:[5.05,'b5c1a8','eeeae3','5c6065',{5:'t t t t'}],
 128395440:[4.75,'d5a057','f2ebdd','636566',{0:'t t d t t'}],
 128190399:[4.7,'cab18c','f4ede2','616669',{4:'t t t t t'}],
 128190400:[5.04,'d0d5db','f8f6ec','686d73',{4:'f f f d t t t t t'}],
 128202590:[4.83,'c7c7c5','efede6','636668',{9:'t t d t t t d t t'}],
 128202614:[4.56,'e2dfd8','f9f6f1','6b6d6f',{5:'p d0.55 p t t'}],
 128202618:[7.55,'d9bb96','ede5d8','65544e',{4:'p p d0.6 p p p d0.6 p',5:'t t t t t t'}],
 128395763:[4.47,'dfcdb7','a26b55','aa5940',{0:'p p d0.52 p d0.52 p p p d0.52 p p'}],
 128292924:[5.23,'e6e1d9','c3b9ab','57565a',{10:'t t t d0.76 t t t'}],
 128293002:[5.48,'e3c991','513e35','574f4d',{0:'m m b0.55 d0.56 m0.84 m0.84 m',5:'b'}],
 128292919:[5.72,'dba443','374f66','626368',{9:'t t t d0.8 t t t b0.48 t t t d0.8 t t'}],
 128190371:[5.4,'e7c283','f3f0e5','606265',{9:'p p p d0.65 p p p d0.65 p p0.78 p0.78',0:'a d0.65 a'}],
 128246386:[4.8,'e5c4ba','aab3c0','79787b',{0:'f f f',3:'f f f'}],
 128292918:[4.9,'e6ce9d','94795b','43474d',{2:'m m d0.62 m d0.62 m'}],
 128292917:[4.84,'b24d38','e9e5d7','464850',{0:'p d0.55 p p',1:'d',2:'f p1.85 f f p1.85 f'}],
 128293044:[4.55,'d2b686','775040','62544f',{7:'m d m'}]
}
// Wall-specific sequences for custom buildings. The relevant face is
// specified by its midpoint and outward direction to preserve side walls.
function observedBlock(A,B,h){
 const x=(A[0]+B[0])/2,y=(A[1]+B[1])/2
 const dx=B[0]-A[0],dy=B[1]-A[1],horizontal=Math.abs(dx)>Math.abs(dy)
 if(wayID===128190373)return [dy>6?'p p':dx>6?'b d b':dx< -6?'p p':'b d b','77583f','483832']
 const rear=layout=>[layout,'e5dfce','aaa496']
 if(wayID===128292933&&dy<-24)return ['a a0.54 a d0.28 a','e9e6db','b48262']
 if(wayID===128292933&&dy>24)return rear('b b s d f b b')
 if(wayID===128292937&&dy<-18)return ['d0.6 p p d0.6 p p p','eee9df','85513e']
 if(wayID===128292937&&dy>10)return rear('b s b d b')
 if(wayID===128292937&&dx>30)return ['p t t d0.7 t t t t','efebe3','935345']
 if(wayID===128292998){
  if(horizontal)return rear('b')
  return dy>0?['p p p d0.45 p','eee5df','963e34']:rear('s b d f')
 }
 if(wayID===128293049&&x>-30){
  if(horizontal)return dx>0?rear('b'):['p p','eee6db','50535a']
  return dy>0?['p p p p d0.46','f0ece4','54545a']:rear('s d b b')
 }
 if(wayID===128395768&&dx>15)return ['a a a d0.5','a1ab94','66765f']
 if(wayID===128190393&&!horizontal)return rear('b')
 if(wayID===128190393&&dx>18)return rear('f b d f f')
 if(wayID===128395449&&dx>24)return rear('b f d b t t')
 if(wayID===326748333&&dx<-19)return rear('f d b b s')
 if(wayID===128190406&&h<6){
  if(dx<-10)return rear('b f d b s')
  if(!horizontal){
   if(x<0&&y<55)return ['t t d0.68 t t','f3e7d4','774339']
   if(x<0)return rear('f f b d0.7 f')
   if(x>37)return ['p t d0.6 p t','efe2c9','804636']
   if(y>55)return rear('f d b f')
   return rear('b')
  }
  if(y<43)return x>24?['d0.43 p d0.48 p1.3','e2be86','744238']:['p d0.45 p p d0.45 p','dab57d','874436']
 }
 if(Math.abs(x+49.5)<1.2&&y>20&&y<29&&Math.abs(A[0]-B[0])<1)return ['l b l','eee8dd','545354']
 if(A[0]<B[0]&&Math.abs(x-56)<2&&Math.abs(y-32)<2)return ['p d0.42 p d0.42 p p','e6e5dc','899ba6']
 if(A[0]>B[0]&&Math.abs(x+38)<2&&Math.abs(y-37)<2)return ['p d0.46 p p d0.46 p','eeeade','505660']
 if(A[0]>B[0]&&Math.abs(B[1]-A[1])<4){
  if(x<-30&&y<-40&&y>-46)return ['p1.8 f p d0.76 f f f f','d9dedb','8297a9']
  if(x>15&&x<28&&y<-48&&y>-53)return ['p1.55 d0.48 p p d0.48 p p','eeeae1','eae5d8']
  if(x>44&&y<-42&&y>-49)return ['m m m d0.55 m m d0.55 m m m','ad674b','9e563f']
 }
 if(A[0]<B[0]&&x>60&&y<-35&&y>-41)return ['p t t d0.7 t t t t','efebe3','935345']
 if(A[1]>B[1]&&Math.abs(x-42)<2&&y<-1&&y>-14)return ['t t d','eed7b2','80513d']
 if(A[1]>B[1]&&Math.abs(x-42)<2&&y<-14&&y>-36)return ['d p p p p d p','e7e5df','8c5447']
 return null
}
const roadSegments=[]
for(const [,t,p] of features)if(t.highway&&!['service','path','footway','cycleway','steps'].includes(t.highway))
 for(let i=1;i<p.length;i++)roadSegments.push([p[i-1],p[i],t.name])
function streetDistance(A,B){
 const dx=B[0]-A[0],dy=B[1]-A[1],w=hypot(dx,dy)
 let best=Infinity
 for(const [a,b] of roadSegments){
  const u=b[0]-a[0],v=b[1]-a[1],L=hypot(u,v)
  if(L<.1||Math.abs(dx*u+dy*v)<w*L*.65)continue
  const x=(A[0]+B[0])/2-a[0],y=(A[1]+B[1])/2-a[1]
  const f=Math.max(0,Math.min(1,(x*u+y*v)/(L*L)))
  const X=f*u-x,Y=f*v-y
  if(X*dy-Y*dx>0)best=Math.min(best,hypot(X,Y))
 }
 return best
}
function streetWall(A,B,h,paint,trim,layout,sash=trim,decorated=false,id=0){
 const dx=B[0]-A[0],dy=B[1]-A[1],w=hypot(dx,dy)
 if(w<.04)return
 const P=(u,z,o)=>[A[0]+(dx*u+dy*o)/w,A[1]+(dy*u-dx*o)/w,z]
 const strip=(x,z,W,H,col,o,k=0)=>face(col,P(x-W/2,z,o),P(x+W/2,z,o),P(x+W/2,z+H,o),P(x-W/2,z+H,o),k)
 const raised=(x,z,W,H,col,o)=>{
  strip(x,z,W,H,col,o)
  if(!decorated)return
  const l=x-W/2,r=x+W/2
  face(col,P(l,z+H,.03),P(r,z+H,.03),P(r,z+H,o),P(l,z+H,o))
  for(let a of [l,r])face(col,P(a,z,.03),P(a,z,o),P(a,z+H,o),P(a,z+H,.03))
 }
 // Kauppakatu, west to east. Dimensions estimated from the April street views.
 const nurmi=decorated&&id===128293054, salon=decorated&&id===128293002
 const blue=decorated&&id===128292919, linen=decorated&&id===128292985
 const tex=decorated&&id===128190371
 const base=salon?.96:linen?.73:nurmi?.38:.47
 strip(w/2,base,w,h-base,paint,0,id===320242178?0:id===128246382||id===128292986?12:h>6?9:10)
 strip(w/2,0,w,base,salon||linen||nurmi?'918b82':foundation(),0,11)
 strip(w/2,h-.19,w,.19,trim,.045)
 if(id===128290093&&w>15||id===128246419&&w>30||id===128202599&&w>14){
  strip(w/2,h-.91,w,.1,trim,.08)
  for(let i=1;i<w/3;i++)strip(i*3,h-.72,.7,.39,'555859',.094,1)
 }
 if(id===128246376&&w>20){
  for(const z of [.92,h-1])strip(w/2,z,w,.12,trim,.17)
  for(const x of [w*.25,w*.5,w*.75])strip(x,.44,.17,h-.44,trim,.165)
 }
 if(nurmi||salon||linen||blue||tex){
  raised(w/2,base,w,.105,trim,.061)
  if(!linen)raised(w/2,h-.99,w,.12,trim,.132)
  if(nurmi){
   strip(w/2,h-.87,w,.68,'a7694b',.025,12)
   strip(w/2,base+.11,w,.88,paint,.02,12)
   raised(w/2,1.35,w,.085,trim,.049)
   if(layout==='d'){
    // Lettered box over the diagonal entrance
    raised(w/2,h+.12,2.52,1.03,trim,.19)
    strip(w/2,h+.24,2.28,.78,'e2c89d',.203)
    raised(w/2,h+1.12,2.73,.11,'724331',.21)
    const strokes=[
     [[0,0,0,1,1,0,1,1]],[[0,1,0,0,1,0,1,1]],[[0,0,0,1,1,1,1,.54,0,.54,1,0]],
     [[0,0,0,1,.5,.5,1,1,1,0]],[[.5,0,.5,1]]
    ]
    strokes.forEach((lines,j)=>{
     for(const path of lines)for(let k=2;k<path.length;k+=2){
      const x=w/2-1+j*.43,z=h+.38
      const u=path[k-2]*.306,v=path[k-1]*.51,dx=path[k]*.306-u,dy=path[k+1]*.51-v
      const d=.038/hypot(dx,dy)
      const mark=(a,b)=>P(x+u+a*dx-b*dy,z+v+a*dy+b*dx,.228+j*.0001+k*.0006)
      face('433e40',mark(-d,-d),mark(1+d,-d),mark(1+d,d),mark(-d,d))
     }
    })
   }
  }
  if(tex){
   for(const a of [.28,w-.28]){
    strip(a,base,.56,h-base-.18,trim,.18)
    for(let j=1;j<11;j++)strip(a,base+j*.39,.56,.019,'b5aea2',.187)
   }
   if(w<16){
    raised(w/2,3.54,2.52,.62,'843343',.21)
    for(let j=-4;j<=4;j++)strip(w/2+j*.226,3.74,.116,.22,ivory,.222)
   }
  }
  if(tex||blue){
   strip(w/2,h-.84,w,.63,tex?'e1dcd2':paint,.023)
   const n=Math.round(w/(tex?1.32:1.75))
   for(let j=0;j<n;j++){
    const x=(j+.5)*w/n
    strip(x,h-.76,.83,.47,tex?'d1af7b':'ede4cf',.048)
    strip(x,h-.702,.715,.36,j%4===2?'515154':tex?'f2eee3':paint,.064)
    raised(x-.55,h-.805,.105,.62,trim,.215)
   }
  }
 }
 if(id===128292919&&w>35){
  strip(w/2,1.08,w,.16,trim,.058)

  const mid=w*.53
  for(const s of [-1,1]){
   const x=mid+3.45*s
   face(trim,P(x,h-.16,.24),P(mid,h+2.42,.24),P(mid,h-.16,.24))
   face(paint,P(x-.32*s,h,.27),P(mid,h+2.14,.27),P(mid,h,.27))
   face('575456',P(x,h,.53),P(mid,h+2.52,.53),P(mid,h+2.52,-4.5),P(x,h,-.38),2)
   strip(x,.46,.23,h-.53,trim,.21)
   strip(mid+s*.62,h-.13,.58,1.07,ivory,.28)
   strip(mid+s*.62,h,.43,.83,'455261',.3,1)
  }
 }
 if(w<1.3)return
 for(let x of [.09,w-.09])strip(x,.44,.17,h-.5,trim,.056)
 if(decorated&&!blue&&!tex&&!nurmi&&!salon){
  strip(w/2,h-.87,w,.085,trim,.065)
  if(id===128293052){
   strip(w*.29,.47,w*.58,h-.67,'dba755',.015,10)
   strip(w*.29,1.04,w*.58,.1,trim,.075)
  }
 }
 const bays=layout.split(' ').map(s=>[s[0],Number(s.slice(1))||1])
 const step=(w-.42)/bays.reduce((sum,b)=>sum+b[1],0)
 let cursor=.21
 for(let i=0;i<bays.length;i++){
  const [type,ratio]=bays[i],span=step*ratio,x=cursor+span/2
  cursor+=span
  if(type==='b'||span<.72)continue
  const door=type==='d',store='pmar'.includes(type),small=type==='s'||type==='u'
  if(type==='g'&&id===128246382){
   strip(x,.06,span-.1,2.6,'86532c',.09)
   for(let k=0;k<17;k++)strip(x,.08+k*.15,span-.16,.134,paint,.105)
   for(let k=-8;k<9;k++)strip(x+k*span/17,2.64-.32*(k/8)**2,span/17+.01,.13,'a56b36',.14)
   continue
  }
  if(type==='g'){
   raised(x,.06,span-.14,h-.83,trim,.075)
   strip(x,.06,span-.44,h-1.03,id===128293004?'535f70':'443934',.085)
   if(id===128293004)strip(x,.06,.05,h-1.03,trim,.093)
   continue
  }
  const W=door?(nurmi?1.22:tex?1.04:1.24):
   nurmi?Math.min(1.95,span*.7):salon?Math.min(3.26,span*.89):tex?Math.min(2.08,span*.7):linen?1.39:blue?1.53:
   Math.min(span*(store?.89:.75),door?1.26:store?4.7:small?1.06:type==='f'?1.68:1.41)
  const bottom=door?(salon?.36:.16):salon?1.09:blue?1.29:linen?1.21:nurmi?.79:tex?.69:store?.59:small?1.33:1.03
  const top=nurmi?3.46:salon?(door?3.09:3.88):blue?(door?3.26:3.73):linen?3.54:tex?(door?2.91:3.67):Math.min(h-(decorated?1.16:.85),door?3.05:store?3.35:small?2.45:3.18)
  if(id===128395700&&!door){
   strip(x,1.0,span,.13,trim,.07)
   for(let j of [-1,1])strip(x+j*(W*.5+.15),top-.23,.16,.44,trim,.21)
  }
  if(id===128190386&&!door){
   for(let j=-1;j<=1;j++){
    strip(x+j*.5,.6,.44,.38,trim,.29)
    strip(x+j*.5,.66,.3,.26,'e3d8c6',.3)
   }
   strip(x,top+.23,W+.5,.25,trim,.26)
   for(let j=-2;j<=2;j++)strip(x+j*.32,top+.27,.22,.17,'ded1bc',.27)
   face(trim,P(x-.9,top+.48,.24),P(x+.9,top+.48,.24),P(x,top+.82,.24))
  }
  if(id===128246376&&w>20){
   face(trim,P(x-.85,top+.19,.21),P(x+.85,top+.19,.21),P(x,top+.52,.21))
   strip(x,h-.84,.66,.57,trim,.08)
   strip(x,h-.75,.45,.39,'515558',.11,1)
  }
  const H=top-bottom,l=x-W/2,r=x+W/2
  if(H<.35)continue
  snowBay?.(P,x,bottom,W,door)
  for(let a of [l-.061,r+.061])raised(a,bottom-.085,.123,H+.17,trim,.16)
  raised(x,top,W+.32,.125,trim,.19)
  raised(x,bottom-.12,W+.32,.12,trim,.22)
  strip(x,bottom,W,H,door?sash:type==='l'?'dcd7d0':'40505a',.087,door||type==='l'?0:1)
  if(tex&&store){
   strip(x,bottom+.02,W,.165,'903440',.132)
   strip(x,top-.77,W,.06,trim,.147)
   strip(x,top+.018,W+.14,.13,'8f3240',.212)
  }
  if(nurmi||salon||linen||blue){
   if(i>0&&(!linen||i%3===0&&i<9))raised(x-span/2,base,.145,h-base-.17,trim,.15)
   if(nurmi||blue||salon){
    raised(x,top+.155,W+.54,.11,trim,.264)
    for(let j=-3;j<=3;j++)strip(x+j*W/7,top+.029,.062,.117,blue?ivory:trim,.208)
   }
   if(nurmi)strip(x,door?2.62:1.43,W,.098,trim,.17)
   if(blue&&!door){
    for(const side of [-1,1]){
     const a=x+side*.37
     face(trim,P(a-.34,.89,.091),P(a,.57,.091),P(a+.34,.89,.091),P(a,1.2,.091))
     face(paint,P(a-.23,.89,.106),P(a,.68,.106),P(a+.23,.89,.106),P(a,1.1,.106))
     strip(a,.84,.105,.105,ivory,.123)
    }
   }
   if(linen&&door){
    for(let j=0;j<8;j++){
     const v=k=>[x+(k-4)*.26,3.35+.32*Math.sin(pi*k/8)]
     face('564e48',P(...v(j),.25),P(...v(j+1),.25),P(...v(j+1),1.05),P(...v(j),1.05),2)
    }
   }
  }
  if(id===128246386&&!door){
   for(const s of [-1,1])face(trim,P(l,top-.3+s*.27,.17),P(r,top-.3-s*.27,.17),P(r,top-.24-s*.27,.17),P(l,top-.24+s*.27,.17))
  }
  if(door){
   if(nurmi||salon||linen||blue||tex){
    const steps=salon?2:1
    for(let j=0;j<steps;j++){
     // Let the timber sill stand above the top step.
     const z=(j+1)*bottom/steps-(j===steps-1?.014:0),d=.68-j*.27
     strip(x,z-bottom/steps-.04,W+.44,bottom/steps+.04,'878078',d)
     face('a69e92',P(l-.22,z,.04),P(r+.22,z,.04),P(r+.22,z,d),P(l-.22,z,d))
    }
   }
   strip(x,bottom+.86,W*.77,H-.99,'334450',.105,1)
   strip(x,bottom+.11,W*.76,.61,'604435',.11)
   strip(x+W*.31,bottom+.8,.055,.25,'d8b073',.136)
   if(!(nurmi||salon||linen||blue||tex))face('978a7f',P(l-.2,.12,.02),P(l-.2,.12,.54),P(r+.2,.12,.54),P(r+.2,.12,.02))
  }else if(type==='u'){
   strip(x,bottom,.065,H,sash,.129)
  }else if(type==='r'){
   for(let j=0;j<12;j++){
    const u=j/6-1,v=(j+1)/6-1
    const cap=(t,o)=>P(x+t*W/2,top+.51*Math.sqrt(Math.max(0,1-t*t)),o)
    face('40505a',P(x+u*W/2,top-.003,.096),P(x+v*W/2,top-.003,.096),cap(v,.096),cap(u,.096),1)
   }
   strip(x,top-.045,W,.09,'745441',.21)
  }else if(type!=='p'&&type!=='a'){
   const bar=bottom+H*(small?.6667:.7)
   strip(x,bar,W,.067,sash,.128)
   if(type==='m'){
    const count=Math.max(3,Math.round(W/.42))
    for(let n=1;n<count;n++)strip(l+n*W/count,bar,.04,top-bar,sash,.13)
    strip(x,(bar+top)/2,W,.04,sash,.132)
   }else{
    if(id!==128290093)strip(x,bottom,.068,type==='t'?bar-bottom:H,sash,.129)
    if(small)strip(x,bottom+H*.3333,W,.034,sash,.131)
   }
  }else if(id===128190397||id===128190403)strip(x,bottom+H*.74,W,.08,sash,.13)
  if(wayID===128395449&&dy<4&&dx<-24&&i===0){
   for(let j of [-1,1])strip(x+j*W/6,bottom,.089,H,sash,.16)
   strip(x,top-.65,W,.63,'aba7a0',.14)
   strip(x,bottom,W,.64,'706862',.14)
  }
  if(wayID===128190393&&dx<-20&&i===0)strip(x,bottom,.16,H,trim,.17)
  if(wayID===128292933&&type==='a'&&W>3)strip(x,bottom,.10,H,trim,.15)
  if(wayID===128293049&&store)strip(x,bottom+.77*H,W,.085,sash,.15)
  if(type==='a'||(id===128190377&&store)){
   const canvas=tex?'903440':wayID===128292933?'483735':[128202626,128395804,128395728].includes(id)?'393944':id===128292921?'b05b39':id===128190377?'707984':'eee2c9'
   face(canvas,P(l-.1,top+.13,.14),P(r+.1,top+.13,.14),P(r+.1,top-.48,1.08),P(l-.1,top-.48,1.08))
   strip(x,top-.6,W+.2,.13,canvas,1.08)
   if(id===326748329)for(let j=0;j<18;j+=2){
    let u=l-.1+j*(W+.2)/18,v=u+(W+.2)/18
    face('a4a4a6',P(u,top+.14,.14),P(v,top+.14,.14),P(v,top-.47,1.08),P(u,top-.47,1.08))
   }
  }
  if(!blue&&!tex&&!nurmi&&wayID!==128190373&&wayID!==128292933&&id!==128246382&&decorated&&h<6&&span>1.45&&(!store||i%2===0||type==='m')){
   const width=Math.min(W*.66,1.08)
   strip(x,h-.69,width+.14,.45,trim,.07)
   strip(x,h-.625,width,.31,'4b5357',.085,1)
   strip(x,h-.625,.048,.31,trim,.1)
  }
  if(decorated&&!store&&!door){
   raised(x,top+.12,W+.47,.08,trim,.24)
   for(let j=0;j<6;j++)strip(x+W*(j-2.5)/6,top-.055,.056,.12,trim,.193)
  }
 }
 if(h>6){
  const count=Math.max(1,Math.floor(w/3.45))
  for(let i=0;i<count;i++){
   let x=w*(i+.5)/count,W=Math.min(1.46,w/count*.57)
   strip(x,h-3,W+.18,2,trim,.064)
   strip(x,h-2.91,W,1.82,'495866',.088,1)
   strip(x,h-2.91,.068,1.82,trim,.11)
   for(let f of [.33,.66])strip(x,h-2.91+1.82*f,W,.049,trim,.115)
  }
 }
}
function joinedRoof(id,h,col,trim){
 const [count,nodes,faces]=roofPlans[id]
 const pitch=Math.min(.57,4.6/Math.max(...nodes.map(v=>v[2])))
 const xyz=nodes.map(([x,y,d])=>[x,y,h+.12+pitch*d])
 const draw=(indices,underside=false)=>{
  const at=i=>underside?[...xyz[indices[i]].slice(0,2),h-.025]:xyz[indices[i]]
  const pts=indices.map(i=>new T.Vector2(...xyz[i]))
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(pts,[])){
   if(underside)face(trim,at(c),at(b),at(a))
   else face(col,at(a),at(b),at(c),null,2)
  }
 }
 for(const f of faces)draw(f)
 draw(Array.from({length:count},(_,i)=>i),true)
 for(let i=0;i<count;i++){
  const a=xyz[i],b=xyz[(i+1)%count],low=v=>[v[0],v[1],h-.025]
  face(trim,low(a),low(b),b,a)
 }
}
function generic(id,t,poly){
 if(id===123835611)return districtBlock(id,t,poly)
 const spec=survey[id]
 const h=spec?.[0]??(3.25*Math.max(1,Math.floor(storeyData[id]?.[0]||Number(t['building:levels'])||1))+.9)
 const c=spec?.[1]||({yellow:'e0b66b',gold:'dea553',red:'a24d3a',azure:'afc6d5'})[t['building:colour']]||['d6a461','e4c890','a55241','c5c6aa','e3dac6','ce9f88','b1c2c3'][id%7]
 const trim=spec?.[2]||ivory
 const col=spec?.[3]||[slate,zinc,'74594c',slate,tile,zinc][id%6]
 const cw=T.ShapeUtils.isClockWise(poly.map(p=>new T.Vector2(...p)))
 const edges=poly.map((a,i)=>{
  let b=poly[(i+1)%poly.length]
  if(cw)[a,b]=[b,a]
  return {a,b,i,w:hypot(b[0]-a[0],b[1]-a[1]),d:streetDistance(a,b)}
 })
 const front=edges.filter(e=>e.w>3).sort((a,b)=>(b.w/(1+b.d))-(a.w/(1+a.d)))[0]
 for(const e of edges){
  const {a,b,i,w,d}=e
  if((id===128525031||id===128525047)&&i===2){
   const Q=point=frame(...a,Math.atan2(b[1]-a[1],b[0]-a[0])/rad),x=w/2
   solid(x,-.31,3.21,w,.12,.17,'f4f0e2')
   for(const z of [.3,3.49]){
    solid(x,-.15,z,4.48,.21,2.77,'72614c')
    solid(x,-.29,z+.16,2.63,.13,2.17,'41505a')
    solid(x,-.72,z,4.58,1.52,.16,'ded9c8')
    solid(x,-1.44,z+.17,4.48,.09,.93,'917e65')
    for(const dir of [-1,1])solid(x+dir*2.24,-.76,z,.15,1.5,3.17,'f3eee1')
   }
   solid(x,-.73,6.53,4.83,1.62,.16,'524e4b')
  }
  if((id===128246419&&i===7)||(id===128290084&&i===1)||(id===326748328&&i===5)){
   const Q=frame(...a,Math.atan2(b[1]-a[1],b[0]-a[0])/rad),x=w*.5
   for(const side of [-1,1]){
    const u=x+side*2.9
    face(c,Q(u,-.28,h-.16),Q(x,-.28,h+2.35),Q(x,-.28,h-.16),null,10)
    face(trim,Q(u,-.32,h-.16),Q(x,-.32,h+2.35),Q(x,-.32,h+2.55),Q(u,-.32,h+.04))
    face(col,Q(u,-.31,h),Q(x,-.31,h+2.51),Q(x,4.2,h+2.51),Q(u,.12,h),2)
   }
   face(trim,Q(x-.73,-.31,h-.18),Q(x+.73,-.31,h-.18),Q(x+.73,-.31,h+1.26),Q(x-.73,-.31,h+1.26))
   for(let j of [-.3,.3])face('455361',Q(x+j-.25,-.32,h),Q(x+j+.25,-.32,h),Q(x+j+.25,-.32,h+1.15),Q(x+j-.25,-.32,h+1.15),1)
  }
  if(id===128292986&&i===3){
   const f=(t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
   const cut=f(.48)
   streetWall(a,cut,h,'c9bd8f',trim,'b',trim,false,id)
   streetWall(cut,b,h,c,trim,'b',trim,false,id)
   const Q=point=frame(...a,Math.atan2(b[1]-a[1],b[0]-a[0])/rad)
   for(let n=0;n<10;n++)solid((n+.5)*w/10,-.1,.47,.12,.12,h-.59,trim)
   for(let x of [3.2,6.4,9.6,12.8]){
    const r=x===9.6?.8:.52
    solid(x,-.1,1.58,2*r+.14,.12,.98,'987c57')
    face('52616b',Q(x-r,-.18,1.7),Q(x+r,-.18,1.7),Q(x+r,-.18,2.4),Q(x-r,-.18,2.4),1)
   }
   continue
  }
  if(id===128202618&&i===5){
   streetWall(a,b,h,'a76056','f4eeeb','f f f f f f','f5f0e9',true,id)
   continue
  }
  if(id===128190368&&i===5){
   const Q=frame(...a,Math.atan2(b[1]-a[1],b[0]-a[0])/rad)
   point=Q
   solid(w/2,0,-.1,w,.14,h+.2,c)
   solid(w/2,-.18,4.35,w*.75,.25,1.68,'284466')
   for(let j=0;j<7;j++)solid(w*.22+j*w*.093,-.32,4.7,.76,.045,.93,'bec9cd')
   solid(w/2,-1.15,3.12,w+.5,2.4,.42,'484544')
   for(let j=0;j<10;j++){
    const x=(j+.5)*w/10
    solid(x,-.1,6.51,w/10-.09,.06,.72,'4a4741',1)
    if(j!==0&&j!==9)solid(x,-.1,.2,w/10-.13,.06,2.55,'674936',1)
   }
   continue
  }
  if(id===128190403&&i===7){
   const Q=frame(...a,Math.atan2(b[1]-a[1],b[0]-a[0])/rad),x=w*.51
   face(c,Q(x-2.55,-.23,h-.25),Q(x+2.55,-.23,h-.25),Q(x,-.23,h+2.34),null,10)
   for(let side of [-1,1]){
    const u=x+side*2.55
    face(trim,Q(u,-.28,h-.25),Q(x,-.28,h+2.34),Q(x,-.28,h+2.6),Q(u,-.28,h+.01))
    face(col,Q(u,-.23,h-.08),Q(x,-.23,h+2.4),Q(x,4.4,h+2.4),Q(u,0,h-.08),2)
   }
   face('575451',Q(x-.68,-.3,h+.1),Q(x+.68,-.3,h+.1),Q(x+.68,-.3,h+.93),Q(x-.68,-.3,h+.93))
  }
  let layout=spec?.[4][i]
  if(layout&&eastIDs.has(id)&&i!==4){
   if(id===128293042){
    const split=[a[0]*.49+b[0]*.51,a[1]*.49+b[1]*.51]
    eastFront(id,a,split,h,'eee4ce','72523e',layout)
    eastFront(id,split,b,h,c,trim,'f f f f b0.5 f f')
   }else eastFront(id,a,b,h,c,trim,layout)
   continue
  }
  if(!layout){
   const lane=d<9,retail=lane&&(t.building==='retail'||['Kuninkaankatu','Kauppakatu'].includes(t['addr:street']))
   const wing=w<4.4||['shed','outbuilding'].includes(t.building)
   const n=Math.max(1,Math.floor((w+.25)/(retail?3.55:lane?3.08:4.7)))
   const list=Array(n).fill(retail?'p':lane?(w>11?'t':'f'):'s')
   if(e===front&&(!spec||d>9))list[Math.floor(n*.42)]='d'
   if(!lane){
    const utility=['shed','outbuilding','garage','garages'].includes(t.building)||h<3.65
    const style=utility?'u':['t','f','u','t','s'][id%5]
    const count=Math.max(1,Math.round((w-.65)/(utility?5.8:3.55)))
    list.length=0
    for(let j=0;j<count;j++)list.push(style)
    if(wing||w<3.25)list.fill('b')
    if(utility&&w>6)list[0]='g'
    else if(w>7&&(e===front||i%3===0))list[Math.floor(count*.38)]='d0.82'
    if(count>=4)list.splice(Math.floor(count/2),0,'b0.68')
    if(w>5&&w<8&&style==='u')list.splice(1,0,'b0.8')
   }
   layout=list.join(' ')
  }
  streetWall(a,b,h,c,trim,layout,id===128190386||id===128292919||id===128292985?ivory:trim,!!spec?.[4][i],id)
 }
 // Courtyard doors span only the gaps between the mapped corners.
 if(id===128292919||id===128293002){
  const ornate=id===128292919
  const a=ornate?[162,-54.07]:[118.62,-50.82],b=ornate?[158.44,-53.91]:[114.03,-49.5]
  const w=hypot(a[0]-b[0],a[1]-b[1]),H=ornate?3.58:3.1
  point=frame(...a,Math.atan2(b[1]-a[1],b[0]-a[0])/rad)
  solid(w/2,.12,0,w,.17,H,c)
  for(const x of [.13,w/2,w-.13])solid(x,0,0,.18,.15,H+.16,trim)
  for(const z of [.16,1.14,2.24,H-.24,H])solid(w/2,0,z,w,.16,.12,trim)
  solid(w/2,.07,H+.14,w+.1,.57,.11,ornate?trim:'884735')
  if(ornate){
   for(let j=1;j<16;j++)solid(j*w/16,-.09,H-.18,.092,.04,.14,ivory)
   for(const x of [.14,w/2,w-.14])solid(x,-.01,H+.23,.21,.23,.33,trim)
  }
 }
 if(id===128395569){
  // West gable and slatted courtyard gate, aligned with the surveyed end wall.
  const Q=point=frame(38.965,-146.715,-18)
  for(const end of [0,17.18]){
   face(c,Q(end,-3.805,h),Q(end,3.805,h),Q(end,0,h+3.03),null,10)
   solid(end,0,h-.05,.16,7.63,.15,trim)
   solid(end,0,h+.14,.12,1.35,1.63,trim)
   for(const j of [-1,1])for(const z of [.24,.98])solid(end,j*.3,h+z,.15,.54,.67,'596773')
  }
  for(const d of [-1,1]){
   face(col,Q(-.35,0,h+3.09),Q(17.53,0,h+3.09),Q(17.53,d*4.22,h-.27),Q(-.35,d*4.22,h-.27),2)
   face(trim,Q(-.35,0,h+3.09),Q(-.35,d*4.22,h-.27),Q(-.35,d*4.22,h-.42),Q(-.35,0,h+2.94))
   solid(8.59,d*4.19,h-.42,17.88,.11,.15,trim)
  }
  solid(-.7,1.7,-.12,.13,9.7,1.77,c)
  solid(-.7,1.7,2.25,.18,9.7,.1,trim)
  for(let j=0;j<=48;j++)solid(-.7,-3.1+j*.2,1.65,.08,.066,.61,trim)
  for(let y of [-3.1,0,3.1,6.5])solid(-.7,y,-.15,.21,.2,2.56,trim)
  return
 }
 if(id===128290064){
  const Q=point=frame(378.42,82.48,-3.6)
  for(const d of [-1,1]){
   face(c,Q(-1.6,d*2.35,h),Q(1.6,d*2.35,h),Q(0,d*2.35,h+.91))
   face(col,Q(0,-2.62,h+.95),Q(d*1.83,-2.62,h-.1),Q(d*1.83,2.62,h-.1),Q(0,2.62,h+.95),2)
  }
  solid(-1.61,0,.68,.09,1.28,1.17,'e6e2d9')
  return
 }
 if(id===128395499){
  for(const [x,y,X,Y] of [[-12.56,61.94,-12.32,65.79],[-11.07,74.65,-10.47,76.99]]){
   const Q=point=frame(x,y,Math.atan2(Y-y,X-x)/rad),w=hypot(X-x,Y-y)
   solid(w/2,0,-.25,w,.18,2.74,'e7e5d7')
   for(const u of [.09,w-.09])solid(u,0,-.2,.22,.29,2.88,'8a8573')
   solid(w/2,0,2.5,w+.22,.54,.15,'66655b')
   for(let j=1;j<5;j++)solid(j*w/5,-.1,.17,.028,.03,2.19,'aaa797')
  }
 }
 if(id===128190408)savilaClock()
 if(id===128190368){
  // Iso-Hannu auditorium and lower courtyard return.
  const [a,b,c,d,e,f]=poly.map(p=>[...p,h])
  const ridge=(u,v)=>[(u[0]+v[0])/2,(u[1]+v[1])/2,h+2.53]
  const l=ridge(a,f),r=ridge(b,e)
  face(col,f,e,r,l,2)
  face(col,a,l,r,b,2)
  face(trim,a,f,l)
  face(trim,e,b,r)
  face('575866',e,d,c,b,2)
  point=frame(...l.slice(0,2),18)
  for(let i=0;i<3;i++)solid(5+i*5,-1,h+1.95,.74,.72,1.13,'383b43')
 }else joinedRoof(id,h,col,trim)
}

// Mapped access and surfaces are retained separately. Sidewalk widths are
// estimates. Separate OSM paths are drawn once, without parallel duplicates.
function roadProfile(t){
 const type=t.highway
 const walk=['footway','pedestrian','steps','path'].includes(type)
 const cycle=type==='cycleway'
 const access=t.motorcar||t.motor_vehicle||t.vehicle||t.access
 const limited=access&& !['yes','permissive','designated'].includes(access)
 const kind=walk?'walk':cycle?'cycle':limited||type==='service'?'limited':'car'
 const stone=['sett','unhewn_cobblestone','cobblestone','paving_stones'].includes(t.surface)
 const cobble=t.surface==='unhewn_cobblestone'
 const loose=['compacted','unpaved','fine_gravel','gravel','ground'].includes(t.surface)
 const avenue=['Kauppakatu','Kuninkaankatu'].includes(t.name)&&stone
 const width=parseFloat(t.width)||({pedestrian:5.4,path:1.55,steps:1.7,footway:2.1,cycleway:2.7,service:3.25,trunk:9,primary:8.2,secondary:7.3}[type]||(avenue?4.7:cobble?4.25:t.oneway==='yes'?4.3:5.6))
 const sidewalk=t.sidewalk||t['sidewalk:both']||(avenue?'both':'no')
 const side=key=>t['sidewalk:'+key]?t['sidewalk:'+key]==='yes':['both','yes',key].includes(sidewalk)
 return {kind,width,stone,loose,cobble,left:side('left'),right:side('right')}
}
function drawStreets(ctx,overlay){
 const roads=features.filter(([,t])=>t.highway).map(([,t,p])=>({t,p,...roadProfile(t)}))
 const colors={car:'#3279bd',walk:'#26a876',cycle:'#8557b7',limited:'#c78539'}
 const line=(p,w,col)=>{
  ctx.beginPath();for(let [x,y] of p)ctx.lineTo(x,y)
  ctx.strokeStyle=col;ctx.lineWidth=w;ctx.lineJoin='round';ctx.lineCap='butt';ctx.stroke()
 }
 const shift=(p,d)=>p.map(([x,y],i)=>{
  let a=p[Math.max(i-1,0)],b=p[Math.min(i+1,p.length-1)]
  const k=d/(hypot(b[0]-a[0],b[1]-a[1])||1)
  return [x-(b[1]-a[1])*k,y+(b[0]-a[0])*k]
 })
 for(const r of roads){
  for(const s of [-1,1])if(s===1?r.left:r.right){
   const w=r.cobble?1.12:1.54
   line(shift(r.p,s*(r.width+w)/2),w+.2,overlay?colors.walk:'#bfb7aa')
   if(!overlay)line(shift(r.p,s*(r.width+.14)/2),.34,'#947b70')
  }
 }
 for(const r of roads){
  const {p,width,kind,t}=r
  const col=overlay?colors[kind]:r.cobble?'#998d83':r.stone?kind==='walk'?'#c2b9ae':'#a19a91':r.loose?'#b8a689':kind==='walk'?'#bbb5ac':'#858587'
  if(t.area==='yes'){
   ctx.beginPath()
   for(const [x,y] of p)ctx.lineTo(x,y)
   ctx.closePath();ctx.fillStyle=col;ctx.fill()
  }else line(p,width,col)
  if(overlay&&['car','limited'].includes(kind)&&['yes','-1'].includes(t.oneway)){
   for(let j=1;j<p.length;j++){
    const [x,y]=p[j-1],[u,v]=p[j],d=hypot(u-x,v-y)
    for(let s=7;s<d-2;s+=19){
     const f=frame(x+(u-x)*s/d,y+(v-y)*s/d,Math.atan2(v-y,u-x)/rad+(t.oneway==='-1'?180:0))
     line([f(-1,-.8),f(.5,0),f(-1,.8)],.46,'#fffdf2')
    }
   }
  }
 }
}

// Modern masonry blocks. Preserve the hospital courtyard rings through triangulation.
// Rauma hospital. Local axes follow the south facade. Heights are relative
// to the median footing, including the ground floor below the drop-off.
function hospitalBlock(){
 const Q=point=frame(586,142.45,7.88)
 const ivory='eee9de',dark='47494a',glass='485259'
 // Split the plan at all changes of roof elevation. Only expose exterior
 // walls, including the returns into the five light wells.
 const volumes=[
 [-55,0,-22,13,7.5],[-53,13,-22,18,8],[-50,18,-22,27,6.9],
 [-28,12,-10,68,14.4],[-22,0,-11,24,11.3],[-11,0,7,24,15.1],[.5,-.35,7,15,21.8],
 [7,0,38,24,21.8],[-1,24,29,53,17.4],[29,24,45,36,8],
 [38,0,75,29,14.8],[45,29,58,57,8],[58,29,75,55,8],
 [75,0,82,29,11.3],[82,0,88,24,7.6],[88,0,156,43,7.6],
 [156,0,161,18,4.4],[38,-21,74,0,8],[32,-30,74,-21,8],
 [74,-34,82,0,11.8],[82,-32,85,0,11.8],[85,-16,115,0,7.6],
 [115,-16,161,0,4.4],[138,-20,176,-7,4.4],
 ...[[115,18,130,32],[105,-5,118,8],[140,-5,153,8],[85,-4,97,9],[56,-5,68,8]].map(p=>[...p,0])]
 const cuts=k=>[...new Set(volumes.flatMap(v=>[v[k],v[k+2]]))].sort((a,b)=>a-b)
 const X=cuts(0),Y=cuts(1)
 const height=(x,y)=>{
  let h=0
  for(const [a,b,c,d,z] of volumes)if(x>a&&y>b&&x<c&&y<d)h=z?Math.max(h,z):0
  return h
 }
 const H=X.slice(1).map((x,i)=>Y.slice(1).map((y,j)=>height((x+X[i])/2,(y+Y[j])/2)))
 for(let i=0;i<H.length;i++)for(let j=0;j<H[i].length;j++){
  const h=H[i][j]
  if(h)face(h>12?'646466':'777573',Q(X[i],Y[j],h),Q(X[i+1],Y[j],h),Q(X[i+1],Y[j+1],h),Q(X[i],Y[j+1],h),2)
 }
 for(const axis of [0,1])for(const side of [-1,1]){
  const A=axis?Y:X,B=axis?X:Y
  const get=(i,j)=>(axis?H[j]?.[i]:H[i]?.[j])||0
  for(let j=0;j<B.length-1;j++)for(let i=0;i<A.length-1;){
   const h=get(i,j),lo=get(i,j+side),v=B[j+(side>0?1:0)],start=i
   while(++i<A.length-1&&get(i,j)===h&&get(i,j+side)===lo){}
   if(h<=lo)continue
   const l=A[start],r=A[i],len=r-l,front=!axis&&side<0
   const P=(u,z,d)=>axis?Q(v+d*side,u,z):Q(u,v+d*side,z)
   const panel=(a,b,z,t,c,d=0,k=0)=>{
    if((axis?1:-1)*side<0)[a,b]=[b,a]
    face(c,P(a,z,d),P(b,z,d),P(b,t,d),P(a,t,d),k)
   }
   const band=(front&&v===0&&l< -21)||(axis&&side<0&&v===-28)
   panel(l,r,lo||-1,h-.23,h>=11||band?ivory:'d3cfc4',0,9)
   panel(l,r,h-.23,h,dark)
   if(!lo)panel(l,r,-.5,.51,'ada393',.04)
   if(len<2.8)continue
   if(front&&v===-34){
    for(let i=0;i<4;i++){
     const a=lo+(h-lo)*i/4
     panel(l+2,l+3.26,a+.16,a+(h-lo)/4-.2,'353d42',.08)
     panel(l+2.17,l+3.09,a+.28,a+(h-lo)/4-.34,glass,.11,1)
    }
    continue
   }
   if(front&&v===-30){
    for(let k=0;k<8;k++){
     const a=l+(k+.5)*len/8
     for(const dx of [-.68,.68])for(const z of [1.1,4.72]){
      panel(a+dx-.53,a+dx+.53,z,z+1.93,'494943',.08)
      panel(a+dx-.42,a+dx+.42,z+.11,z+1.8,glass,.12,1)
     }
     if(k%2===0)panel(a-2,a-1.67,.52,h-.24,'afa99e',.08)
    }
    continue
   }
   const n=Math.max(1,Math.round(len/(band?1.54:front&&h>10?3.12:3.72)))
   const levels=Math.round(h/3.65)
   for(let f=0;f<levels;f++){
    const z=1.04+3.58*f
    if(z<lo||z+1.79>h-.26)continue
    for(let b=0;b<n;b++){
     const x=l+(b+.5)*len/n,w=Math.min(len/n*.39,band?.68:.92)
     if(front&&v<=0&&v>=-.35&&x> -22&&x<8&&f<2)continue
     panel(x-w,x+w,z,z+(band?1.4:1.75),'433f39',.075)
     panel(x-w+.12,x+w-.12,z+.14,z+(band?1.27:1.61),glass,.115,1)
    }
   }
  }
 }
 for(let j=0;j<3;j++)solid(-43+3*j,3.42,9.33,1.7,.12,.96,'515655')
 solid(4,8,23.42,.39,.39,3.75,'503b35')
 // Stair heads, lift housings and lower wing roof plant.
 for(const [x,y,z,w,d,h] of [[3.8,6,21.8,6.5,12,1.66],[-13,14,14.4,8,7,2.6],[30,11,21.8,11,9,1.9],[-40,7,7.5,9,7,3.8],[44,-24,8,11,7,2.8],[78,-18,11.8,6,9,2.2],[132,13,7.6,10,8,2.6]]){
  solid(x,y,z,w,d,h,'e6e2d9');solid(x,y,z+h,w+.26,d+.26,.24,dark)
 }
 for(const x of [3,20,28,30,-15,-24,45,66,79,98,134]){
  const y=x===-24?34:x<0?17:x>40?12:18,z=height(x,y)
  if(z)solid(x,y,z,1.5,1.7,1.44,'989999')
 }
 solid(-7,-.5,3.95,29.8,.57,3.21,'414b51')
 for(let j=-21;j<=7;j+=2)solid(j,-.83,4,.09,.13,3.12,'aea99f')
 solid(-14.6,-1.7,7.1,14.4,3.7,.36,'5c6060')
 for(const x of [-4.7,-2.5,-.3,1.9,4.1])solid(x,-.94,4.1,.12,.15,2.95,'292e32')
 for(const x of [-5,1,7])solid(x,-1,6.15,1.5,.18,.25,'a4aaa8')
 for(const x of [27.5,30,32.5,35,37.5])solid(x,-11.56,4.6,.12,.18,2.54,'848581')
 solid(0,-3.05,7.2,15.7,6.4,.4,'494f50')
 for(const x of [-7,6.9])solid(x,-6,3.95,.19,.19,3.26,'ccc8bf')
 // Glazed connector to the projecting eastern wing.
 solid(32.4,-5.7,3.74,11.3,11.4,3.6,'47565b')
 for(let j=0;j<4;j++)solid(26.69,-1.5-2.65*j,4.2,.13,.1,3.15,'a09c91')
 for(let i=0;i<=6;i++)solid(26.85+i*1.83,-11.45,3.74,.09,.12,3.6,'a49d92')
 solid(32.4,-5.7,7.34,11.8,11.8,.28,'77736c')
}

function districtBlock(id,t,poly){
 if(id===115969567)return hospitalBlock()
 // Pohjankatu roundabout pair and the stepped red roof opposite Prisma.
 const tower=id===128525077,brick=tower||id===128525021
 const wing=id===115969582, longHouse=id===115969585
 const yellow=id===128525067
 const court=id===123835607||id===123835611
 const corner=id===292870809
 const mall=id===36873995
 const floors=court?(id===123835607?4:3):corner?2:brick?4:wing?2:longHouse?3:id===326748335?7:storeyData[id]?.[0]||Number(t['building:levels'])||(mall?1:id===36874015?2:t.building==='apartments'?3:2)
 const pitch=court?2.89:corner?3.54:brick?2.85:longHouse?3.32:wing?2.68:yellow?2.57:mall?5.4:3.05
 const h=floors*pitch+.55
 const loops=[poly,...(t.holes||[])].map((p,j)=>{
  let v=p.map(a=>new T.Vector2(...a))
  return T.ShapeUtils.isClockWise(v)===(j===0)?v.reverse():v
 })
 for(const loop of loops)loop.forEach((a,i)=>{
  const b=loop[(i+1)%loop.length],len=a.distanceTo(b)
  if(len<.02)return
  const P=frame(a.x,a.y,Math.atan2(b.y-a.y,b.x-a.x)/rad)
  const panel=(l,r,z,Z,col,d=0,k=0)=>face(col,P(l,-d,z),P(r,-d,z),P(r,-d,Z),P(l,-d,Z),k)
  if(brick){
   const end=tower?Math.abs(a.x-b.x)>Math.abs(a.y-b.y):Math.abs(a.x-b.x)<Math.abs(a.y-b.y)

   panel(0,len,0,.49,'77706b',0,11);panel(0,len,.49,h,'995441',0,0)
   if(tower){
    panel(0,len,0,pitch,'756359',.04)
    if(a.y<90&&b.y<90)for(let j=0;j<5;j++)panel(j*len/5+.1,(j+1)*len/5-.1,.39,2.52,'35484e',.09,1)
   }
   for(let f=tower?1:0;f<4;f++){
    const z=.49+f*pitch
    if(end){
     if(tower)panel(len*.43,len*.56,z,z+1.57,'718086',.06,1)
    }else{
     const n=tower?10:7
     panel(0,len,z-.42,z+pitch-.44,'e7e5df',.08)
     for(let j=0;j<n;j++){
      const u=len*(j+.5)/n
      panel(u-1.09,u+1.09,z+.44,z+pitch-.45,'4a5860',.11,1)
      panel(u+.96,u+1.27,z+.44,z+pitch-.45,'b16b59',.13)
     }
    }
   }
   panel(0,len,h-.18,h,'47484a',.16)
   return
  }
  if(longHouse||wing||yellow){
   panel(0,len,.56,h,yellow?'dfbc7d':'e6e3d9',0,0)
   panel(0,len,0,.56,'777571',0,11)
   if(len<5)return
   if(longHouse&&Math.max(a.y,b.y)<265){
    panel(1,len*.52,.6,h-.25,'3b4e56',.12,1)
    for(let f=1;f<floors;f++)panel(1,len*.52,f*pitch,f*pitch+.1,'adadac',.16)
    for(let f=0;f<floors;f++)panel(len*.61,len*.81,1+pitch*f,2.66+pitch*f,'54616a',.06,1)
    return
   }
   const n=Math.max(1,Math.round(len/3.45))
   for(let f=0;f<floors;f++)for(let j=0;j<n;j++){
    const u=(j+.5)*len/n,z=1+f*pitch
    panel(u-.88,u+.88,z,z+1.42,'eae8df',.055)
    panel(u-.79,u+.79,z+.08,z+1.35,'52606b',.08,1)
   }
   return
  }
  if(court||corner){
   panel(0,len,0,.54,'797776',0,11)
   panel(0,len,.54,h,court?'994f3d':'c5ad93')
   if(court&&((id===123835607&&i===2)||(id===123835611&&i===4)))return
   if(court&&len<14){
    if(id===123835607&&Math.max(a.y,b.y)>-449){
     panel(.4,3.6,.68,h-.12,'f1efea',.08)
     for(let j=0;j<floors;j++)panel(.45,3.55,1.58+j*pitch,2.96+j*pitch,'454956',.14,1)
    }
    return
   }
   const n=corner?(len>14?5:1):6
   if(court&&id===123835607&&len>21)panel(len*.43,len*.57,.56,h,'315d7e',.08)
   for(let f=0;f<floors;f++)for(let j=0;j<n;j++){
    const u=(j+.5)*len/n,z=1.18+f*pitch
    panel(u-.88,u+.88,z,z+1.48,'ede7da',.09)
    panel(u-.77,u+.77,z+.1,z+1.38,'515d66',.13,1)
   }
   return
  }
  const stripBlock=id===326748338, stairBlock=id===326748335
  if(stripBlock||stairBlock){
   panel(0,len,-.3,h,stripBlock?'e4e3df':'eae6e1',0,9)
   for(let f=2;f<floors;f++){
    const z=f*pitch+1
    if(len<15){
     const x=len*.5
     panel(x-1.6,x+1.6,z+.57,z+.57+(stripBlock?.48:.93),'42515c',.06,1)
    }else if(stripBlock){
     panel(0,len,z,z+1.5,'45505c',.04)
     for(let j=0;j<20;j++){
      if(j===8||j===9||j===10)continue
      panel(j*len/20+.06,(j+1)*len/20-.06,z,z+1.5,'536278',.06,1)
     }
    }else{
     for(let j=0;j<8;j++){
      const u=(j+.5)*len/8
      panel(u-.62,u+.62,z,z+1.42,'556375',.05,1)
     }
    }
   }
   return
  }
  if(id===124862967){
   panel(0,len,-.3,h,'e9e3ce',0,9)
   panel(0,len,-.32,.93,'827568',.04)
   panel(0,len,h-.26,h,'464741',.04)
   if(len>10){
    const bays=Math.round(len/6.4)
    for(let i=0;i<bays;i++){
     const x=len*(i+.5)/bays
     for(let j=0;j<3;j++){
      const z=1.42+3.46*j
      panel(x-1.87,x+1.87,z-.04,z+1.66,'36434a',.046)
      for(const d of [-1.25,0,1.25])panel(x+d-.55,x+d+.55,z,z+1.6,'465463',.14,1)
      panel(x-1.86,x+1.86,z-.09,z,'aea996',.09)
     }
     if(i===1||i===bays-2)panel(x+2.35,x+2.46,.93,h,'9c9180',.09)
    }
   }
   return
  }
  if(id===36874015&&Math.min(a.y,b.y)<-56&&Math.max(a.x,b.x)>-283&&Math.max(a.x,b.x)<-266&&len>34){
   panel(0,len,-.2,h,'999692')
   return
  }
  panel(0,len,0,.49,'77706b',0,11)
  panel(0,len,.49,h,id===128525066?'d2cec5':id===499358935?'bea593':id===36874015?'e2ded1':mall?'966748':'cecac5',0,9)
  panel(0,len,h-.2,h,'4a4847',.023)
  if(id===36874015&&((a.x<-315&&b.x<-315&&a.y>-40&&b.y>-40)||(a.y>-18&&b.y>-18))){
   panel(0,len,3.05,3.68,'e7e2db',.18)
   panel(0,len,3.71,6.1,'465665',.04)
   const panes=Math.ceil(len/2.1)
   for(let j=0;j<panes;j++)panel(j*len/panes+.035,(j+1)*len/panes-.035,3.73,6.07,'536782',.09,1)
   panel(0,len,4.14,4.21,'a2aaaa',.12)
  }
  if(len<2.1)return
  if(id===128525066 && len>24 && a.x>b.x){
   for(const u of [len*.31,len*.69]){
    for(const z of [.68,3.73]){
     panel(u-1.08,u+1.08,z,z+2.42,'40505a',.11,1)
     point=P
     solid(u,-.76,z,2.52,1.52,.16,'bcb8ab')
     solid(u,-1.47,z+.16,2.49,.08,.91,'99816d')
     for(const side of [-1,1])solid(u+side*1.21,-.74,z+.16,.08,1.36,.91,'988779')
    }
   }
   for(const f of [0,1])for(const x of [.1,.2,.425,.575,.8,.9]){
    const u=len*x,z=1.2+pitch*f
    panel(u-.76,u+.76,z,z+1.53,'576371',.075,1)
   }
   return
  }
  const n=Math.max(1,Math.round(len/(mall?4.6:3.25))),w=len/n
  for(let f=0;f<floors;f++){
   if(f&&id===36874015&&(a.x>-280||a.y>-40&&b.y>-40))continue
   const retail=!f&&(mall||id===36874015||id===36874014||id===499358935&&a.y>40&&b.y>40),z=.56+pitch*f+(retail?0:.64),Z=z+(retail?2.45:1.55)
   for(let j=0;j<n;j++){
    const u=w*(j+.5),r=w*(retail?.465:.34)
    panel(u-r,u+r,z,Z,'526274',.065,1)
    panel(u-.041,u+.041,z,Z,'444243',.08)
    if(!f&&j===1&&n>=4)panel(u-.65,u+.65,.06,Z,'494846',.091,1)
    if(mall&&a.x<-260&&b.x<-260){
     for(let s of [-1,1])face('895a40',P(u,-2.5,0),P(u+.16,-2.5,0),P(u+s*1.3+.16,-2.5,h),P(u+s*1.3,-2.5,h))
    }
   }
  }
  if(mall)face('886043',P(0,0,h),P(len,0,h),P(len,-3,h),P(0,-3,h))
 })
 if(id===326748338){
  point=frame(-313.6,-58.33,-6.7)
  solid(0,0,h-.12,12.4,26.5,1.58,'4b3b40')
  solid(0,0,h+1.46,13.2,27.5,.28,'bbb9b6')
  for(let j of [-9,-3,3,9])solid(0,j,h+1.74,1.25,1.23,.58,'848587')
 }
 if(id===326748335){
  point=frame(-319,-96.9,-5.75)
  solid(0,1,h-.03,8.4,15.2,1.52,'cbc9c4')
  solid(6.7,.1,6.6,2.1,3.2,h-5.8,'c9c7c3')
  for(let j=0;j<5;j++)solid(7.78,.1,7.3+j*3.05,.08,2.52,2.45,'69747b')
 }
 if(id===124862967){
  point=frame(-338.27,-147.39,-6.04)
  for(const x of [6,17,28,40,52,59])solid(x,-6,h,.85,1.22,.65,'888785')
  for(const x of [8,24,40])face('ba726a',point(x,-39,.07),point(x+13,-39,.07),point(x+13,-31,.07),point(x,-31,.07))
 }
 if(corner){joinedRoof(id,h,'ad503b','e9e1d7');return}
 if(yellow||longHouse||wing){
  joinedRoof(id,h,yellow?'333b45':'a64130','ece6db')
  return
 }
 if(brick){
  point=frame(tower?489:471,tower?100:127,-7.2)
  for(const d of [-1,1]){
   solid(tower?0:d*4,tower?d*7:0,h,1.9,1.9,.87,'797b7c')
   solid(tower?0:d*4,tower?d*7:0,h+.87,2,2,.14,'b4b6b5')
  }
 }
 if(id===128525066){
  const [a,b,c,d]=poly.map(p=>[...p,h])
  const ridge=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2,h+3.45]
  const l=ridge(a,d),r=ridge(b,c)
  face('a3503c',a,l,r,b,2)
  face('a3503c',d,c,r,l,2)
  face('d2cec5',a,d,l)
  face('d2cec5',c,b,r)
  return
 }
 const xyz=loops.flat().map(v=>[v.x,v.y,h])
 for(let [a,b,c] of T.ShapeUtils.triangulateShape(loops[0],loops.slice(1)))face(brick?'434548':id===124862967?'333a3e':id===499358935?'8997a4':id===36874015?'948f8c':'686b6b',xyz[a],xyz[b],xyz[c],null,2)
}
function chapel(){
 const P=point=frame(441.25,-287.08,-16.72)
 const stone='b79686',roof='81a39c'
 solid(0,0,0,9,14,.77,'938379')
 solid(0,0,.77,9,14,4.04,stone)
 for(let s of [-1,1]){
  face(stone,P(-4.5,s*7,4.81),P(4.5,s*7,4.81),P(0,s*7,11.1))
  face(roof,P(s*4.77,-7.2,4.58),P(s*4.77,7.2,4.58),P(0,7.2,11.22),P(0,-7.2,11.22),2)
  solid(0,s*7,11,.17,.2,.77,'425758')
  solid(0,s*7,11.47,.66,.2,.14,'425758')
  for(let y of [-5,0,5])solid(s*4.5,y,3.01,.07,.63,1.3,'4c4745')
  for(let y=-6;y<=6;y++)solid(s*4.5,y,1.12,.1,.79,.53,'947668')
 }
 for(let i=0;i<16;i++){
  const q=(j,r,y)=>P(r*cos(j*pi/16),y,3+r*sin(j*pi/16))
  face('d1b6a0',q(i,1.2,7.08),q(i+1,1.2,7.08),q(i+1,1.56,7.08),q(i,1.56,7.08))
 }
 solid(0,7,.35,2.25,.13,2.68,'624637')
 for(let j=0;j<4;j++)solid(0,7.22+j*.38,0,3.35,.4,.48-j*.11,'93817a')
}

// Savilankatu's low retail frontage and the service court seen from above.
function savila(poly){
 districtBlock(36874015,{},poly)
 // Local origin at the north-west roof corner. The service court is
 // a raised parking deck over the shops, between two apartment slabs.
 point=frame(-320.3,-11.7,-6.27)
 const top=6.65
 solid(90,-19,top,5.9,5.2,6.1,'c8c6c2')
 for(let j=0;j<4;j++)solid(93,-20.77+j*1.17,top+.11,.12,1.06,5.78,'516571')
 solid(90,-19,top+6.1,6.2,5.5,.21,'adaba9')
 solid(71, -1.02,3.22,46,2.32,.23,'79746b')
 for(let x=50;x<94;x+=7.1)ring(x,-1.9,-.15,.19,3.4,.19,'aaa8a1',6)
 // Potkur. Keep the mapped notch open from Pakkahuoneenkatu to the landing.
 const z=top+.1
 solid(78,-40,z-.09,37,77,.089,'999392')
 solid(27,-60,z-.09,29,69,.089,'ac9f94')
 solid(78,-84,z,36,16,.21,'535256')
 solid(74,-84,z+.21,2.4,1.3,.55,'a6a6a4')
 for(const [x,y,w,d] of [[24,.26,48,.25],[.25,10,.25,20],[47,11,.3,22],[97,47,.3,92],[27,22,18,.25],[78.4,93,37.4,.28],[94,1,7,.28]]){
  solid(x,-y,top,w,d,.83,'d9d4c8')
 }
 const Q=point
 for(const x of [48.41,52.36]){
  solid(x,-60.4,z,.24,39.6,.64,'cbc6bf')
  solid(x,-60.4,z+.9,.09,39.6,.08,'55575a')
  for(let y=41;y<81;y+=3)solid(x,-y,z+.6,.08,.08,.36,'575555')
 }
 const ramp=(x,y,d=0)=>Q(x,-y,.085+(z-.085)*Math.max(0,Math.min(1,(119-y)/(x>52.6?39.1:78.4)))+d)
 for(const [u,v] of [[40.6,79.9],[79.9,119],[119,124]]){
  for(const [x,w,c] of [[48.24,4.27,'646365'],[52.65,5.97,'777477']]){
   if(x>52&&u<79)continue
   const rise=0
   face(c,ramp(x,v,rise),ramp(x+w,v,rise),ramp(x+w,u,rise),ramp(x,u,rise),2)
   for(const a of [x,x+w-.15]){
    face('c0bbb4',ramp(a,v,.62),ramp(a+.15,v,.62),ramp(a+.15,u,.62),ramp(a,u,.62))
    for(const b of [a,a+.15])face('a7a29b',ramp(b,u,-.09),ramp(b,v,-.09),ramp(b,v,.62),ramp(b,u,.62))
   }
  }
 }
 for(const x of [48.24,52.36,58.47])face('999690',ramp(x,80),ramp(x,119),Q(x,-119,0),Q(x,-80,0))
 for(const x of [63,70,76,89])for(let i=0;i<22;i++){
  const y=-(16+i*2.65)
  face('ded9ca',Q(x-2.45,y,z+.03),Q(x+2.45,y,z+.03),Q(x+2.45,y+.085,z+.03),Q(x-2.45,y+.085,z+.03))
  if((i*7+x*3)%17>3)continue
  const paint=['3b424d','a63631','e7e5df','515962','343338'][(i+x)%5]
  solid(x,y-1.25,z,4.45,1.8,.74,paint)
  solid(x+.16,y-1.25,z+.74,2.68,1.68,.56,'384554')
  solid(x+.16,y-1.25,z+1.3,2.54,1.63,.06,paint)
 }
 solid(90,-8,z,12,13,.14,'846960')
 for(let x of [86,89,92])for(let y of [3,6,9,12]){
  solid(x,-y,z+.14,.12,.12,.7,'373438')
  solid(x,-y,z+.84,1.17,.85,.08,'544749')
 }
 for(let y of [21,24,27]){
  solid(93,-y,z,5.2,2.84,.025,'537ba1')
  solid(93,-y,z+.03,.8,.82,.018,'efeff0')
 }
 for(let x=3;x<44;x+=3.8)for(let y=3;y<18;y+=3.5){
  if(x>15&&x<21)continue
  solid(x,-y,top+.08,2.4,1.56,.36,'b9b8b2')
  if(x<16)ring(x,-y,top+.44,.54,.15,.54,'656562')
  else solid(x,-y,top+.44,1.86,1.22,.04,'e1e2d9')
 }
 for(let j=0;j<12;j++){
  const y=-37-j*2.7
  solid(35,y,top+.09,5.1,.09,.028,'f2edda')
  if(j%4===0)continue
  solid(35,y-1.28,top+.12,4.26,1.83,.74,['595758','853e38','dedbd4','3f5366','a3a6a4'][j%5])
  solid(34.85,y-1.28,top+.86,2.5,1.67,.51,'455057')
  solid(34.85,y-1.28,top+1.37,2.1,1.65,.06,'b2b4b1')
 }

 point=frame(-278,-74,-6.35)
 for(let y=-13;y<48;y+=9){
  solid(48.6,y,3.54,2.3,8.94,.17,'393738')
  solid(49.72,y,3.33,.12,8.94,.27,'383539')
 }
 for(let y of [-12,19,42]){
  solid(53,y,2.58,2,5.3,.14,'393938')
  for(let s of [-1,1])solid(52.23,y+s*2.52,0,.12,.12,2.58,'383c39')
  solid(52.43,y,.45,.54,3.1,.12,'9b7254')
 }
}

// Kuninkaankatu east, April 2024 panoramas. Coordinates along each wall
// run left to right as seen from the pavement.
function eastFront(id,A,B,h,paint,trim,layout){
 const w=hypot(B[0]-A[0],B[1]-A[1])
 const P=frame(...A.slice(0,2),Math.atan2(B[1]-A[1],B[0]-A[0])/rad)
 const q=(x,z,o)=>P(x,-o,z)
 const panel=(x,z,W,H,col,o=.08,k=0)=>face(col,q(x-W/2,z,o),q(x+W/2,z,o),q(x+W/2,z+H,o),q(x-W/2,z+H,o),k)
 const shelf=(x,z,W,d,c)=>{
  panel(x,z,W,.07,c,d)
  face(c,q(x-W/2,z+.07,.02),q(x+W/2,z+.07,.02),q(x+W/2,z+.07,d),q(x-W/2,z+.07,d))
 }
 const cafe=id===128292992||id===128292962,antique=id===128292926,gallery=id===128292959
 const paired=id===128293042,cream=paired&&A[0]>210
 const white='ede8dc',iron='37383b'
 panel(w/2,0,w,.49,foundation(),0,11)
 panel(w/2,.49,w,h-.49,paint,0,cream?12:10)
 shelf(w/2,h-.91,w,.115,trim)
 shelf(w/2,.46,w,.12,trim)
 if(antique){
  panel(w/2,.35,w,.72,'a35d42',.032,6)
  panel(w/2,1.08,w,.76,'dad6cb',.035,12)
  for(const z of [1.06,1.78])shelf(w/2,z,w,.16,'525c71')
 }else if(!cafe&&!paired){
  panel(w/2,.54,w,.79,paint,.03,12)
  shelf(w/2,1.29,w,.15,trim)
 }
 for(const x of [.1,w-.1])panel(x,.48,.2,h-.5,trim,.17)
 const items=layout.split(' ').map(s=>[s[0],Number(s.slice(1))||1])
 const unit=(w-.5)/items.reduce((a,b)=>a+b[1],0)
 let cursor=.25
 items.forEach(([type,ratio],i)=>{
  const span=unit*ratio,x=cursor+span/2
  cursor+=span
  if(type==='b')return
  const door=type==='d',store=type==='p'
  const W=Math.min(span-.17,door?1.06:store?2.12:paired?1.22:1.45)
  const l=x-W/2,r=x+W/2
  const z=door?.33:store?.71:antique?1.93:cafe?1.15:paired?1.04:1.41
  const top=h-(cafe?1.53:paired?1.51:1.54)
  const sash=cafe?trim:gallery?'e6e2d9':id===128293041?'cea789':white
  snowBay?.(q,x,z,W,door)
  panel(x,z-.09,W+.19,top-z+.19,trim,.08)
  panel(x,z,W,top-z,door?(gallery?white:'593829'):'617381',.105,door?0:1)
  for(const a of [l-.045,r+.045])panel(a,z-.09,.105,top-z+.2,trim,.165)
  if(door){
   panel(x,z+.69,W-.21,top-z-.89,'546672',.143,1)
   panel(x,z+.11,W-.2,.44,gallery?'c6c1b6':'724836',.15)
   panel(x+.36,z+.68,.055,.23,'c9a961',.17)
   for(let j=0;j<2;j++){
    panel(x,j*.16,W+.37,.16,'88817a',.91-j*.36)
    face('a69e92',q(l-.185,.16+j*.16,.08),q(r+.185,.16+j*.16,.08),q(r+.185,.16+j*.16,.91-j*.36),q(l-.185,.16+j*.16,.91-j*.36))
   }
  }else{
   shelf(x,z-.08,W+.28,.23,trim)
   if(!store||cream)panel(x,z,.056,top-z,sash,.143)
  }
  if(!paired||cream)panel(x,top-.54,W,.07,sash,.15)
  if(cafe&&!store&&!door)for(const d of [-.32,-.16,.16,.32])panel(x+d*W,top-.54,.032,.54,trim,.14)
  shelf(x,top+.22,W+.4,.28,trim)
  if(!paired&&!cafe){
   for(let j=-3;j<=3;j++)panel(x+j*W/7,top+.096,.07,.124,trim,.22)
   face(trim,q(l-.14,top+.29,.18),q(r+.14,top+.29,.18),q(x,top+.48,.18))
  }
  if(antique){
   panel(x,.43,1.05,.53,'444648',.12)
   for(let s of [-1,1])panel(x+.18*s,.43,.042,.53,'a3a193',.15)
   if([0,1,4,5].includes(i)){
    const arch=(j,R,o)=>q(x+R*cos(j*pi/12),h-.29+R*sin(j*pi/12),o)
    for(let j=0;j<12;j++){
     face('58616d',q(x,h-.29,.54),arch(j,.57,.54),arch(j+1,.57,.54))
     face('d9ccae',arch(j,.57,.56),arch(j,.73,.56),arch(j+1,.73,.56),arch(j+1,.57,.56))
     face('48474a',arch(j,.74,.57),arch(j,.74,-.94),arch(j+1,.74,-.94),arch(j+1,.74,.57),2)
    }
    panel(x,h-.78,1.17,.49,'545864',.55)
    panel(x,h-.78,.055,1.04,trim,.59)
   }
  }
  if(!antique&&(!gallery||i%2===0)){
   panel(x,h-.73,.58,.49,trim,.093)
   panel(x,h-.67,.46,.37,'58626a',.117,1)
   if(cafe||paired)panel(x,h-.67,.04,.37,trim,.14)
  }
  if(gallery&&i>=3&&i<=5){
   for(let j=0;j<12;j++){
    const a=l-.08+j*(W+.16)/12,b=a+(W+.16)/12
    face(j%2?'f5efe0':'99978e',q(a,top+.2,.27),q(b,top+.2,.27),q(b,top+.04,.59),q(a,top+.04,.59))
   }
  }
  if(cafe&&store){
   panel(x,z,W,.69,'949b9c',.16)
   for(let j=0;j<24;j++){
    const oval=(n,s,o)=>q(x+W*.36*s*cos(n*pi/12),z+.34+.237*s*sin(n*pi/12),o)
    for(const [s,c,o] of [[1,'692d37',.17],[.91,white,.18]])face(c,q(x,z+.34,o),oval(j,s,o),oval(j+1,s,o))
   }
   eastSigns.push([q(x,z+.34,.20),Math.atan2(B[1]-A[1],B[0]-A[0]),W*.59])
  }
 })
 if(id===128292992){
  // Two-sided pavement board beside the middle pair of casements.
  const X=w*.5+.58
  for(const s of [-1,1]){
   const board=(u,z)=>q(X+s*(.23-.2*z),z,1.04+u)
   face('463b32',board(-.33,.04),board(.33,.04),board(.33,1.13),board(-.33,1.13))
   const ink=(u,z)=>q(X+s*(.24-.2*z),z,1.04+u)
   face('272b2c',ink(-.28,.13),ink(.28,.13),ink(.28,1.08),ink(-.28,1.08))
   for(let j=0;j<6;j++){
    const z=.9-j*.105,r=j===0?.21:.13+.04*sin(j)
    const line=(u,h)=>q(X+s*(.247-.2*h),h,1.04+u)
    face('ede4d6',line(-r,z),line(r,z),line(r,z+.016),line(-r,z+.016))
   }
  }
  for(const d of [0,.24,1.15,2.1,3.04,3.9,4.52])panel(-d,0,.11,1.87,'a67d60',.05)
  for(const z of [.21,1.39])panel(-2.26,z,4.52,.11,'a67d60',.07)
  for(let j=0;j<28;j++)panel(-.15-j*.153,.34,.11,1.04,'e5dbcd',.045)
 }
 if(antique){
  for(const x of [.28,w*.33,w*.67,w-.28]){
   panel(x,1.1,.29,h-1.17,'807767',.17)
   panel(x,1.26,.19,h-1.64,'afa08b',.18)
   for(const z of [1.73,h-.94,h-.79])shelf(x,z,.44,.25,'605f62')
  }
 }
 // Drainpipes, wall-mounted lamps and entry gates.
 for(const x of [w-.16,...(w>15&&!gallery?[w*.5]:[])]){
  point=frame(...P(x,-.29).slice(0,2),0)
  ring(0,0,.12,.064,h-.12,.064,'808486',7)
 }
 point=frame(...P(w*.37,-.55).slice(0,2),0)
 ring(0,0,h-.84,.18,.12,.055,iron)
 if(typeof luminaire==='function')luminaire(point(0,0,h-.92),h-.92,false,.54,id)
 ring(0,0,h-.94,.062,.1,.086,'f1ebcf')
 face(iron,q(w*.37-.025,h-.73,.55),q(w*.37+.025,h-.73,.55),q(w*.37+.025,h-.73,.04),q(w*.37-.025,h-.73,.04))
 if(id===128293041||gallery){
  const gap=gallery?2.35:4.7
  for(let j=0;j<=16;j++)panel(-gap*j/16,.08,.04,1.44+.14*cos(j*pi/8),iron,.06)
  for(let z of [.19,1.37])panel(-gap/2,z,gap,.062,iron,.09)
 }
}

// Kauppakatu at Savila. The municipal storey count applies to the back slab.
function amarillo(p){
 // Cut both wings along a shared line just south of the courtyard return.
 // The former seam crossed the inner wall and triangulated across the void.
 const [x,y]=p[6],slope=(p[11][1]-p[10][1])/(p[11][0]-p[10][0])
 function cut([ax,ay],[bx,by]){
  const t=(y-1+slope*(ax-x)-ay)/(by-ay-slope*(bx-ax))
  return [ax+t*(bx-ax),ay+t*(by-ay)]
 }
 const west=cut(p[8],p[9]),east=cut(p[11],p[12])
 districtBlock(499358935,{},[...p.slice(0,9),west,east,...p.slice(12)])
 const south=[p[10],p[11],east,west]
 const P=frame(...p[10],-7.5)
 for(let i=0;i<4;i++){
  const a=south[i],b=south[(i+1)%4]
  streetWall(a,b,5.55,'eae7db','faf7ec',i===0?'f f f f f f':i===1?'f f f f d f':i===2?'b':'t t t t','d6d3c7',true)
  if(i>1)continue
  const Q=frame(...a,Math.atan2(b[1]-a[1],b[0]-a[0])/rad),w=hypot(b[0]-a[0],b[1]-a[1])
  for(let j=0;j<6;j++){
   const x=.21+(j+.5)*(w-.42)/6
   if(i&&j===4)continue
   face('27262c',Q(x-1,-.44,2),Q(x+1,-.44,2),Q(x+1,-.15,3.54),Q(x-1,-.15,3.54))
  }
  face('e7e5df',Q(0,-.18,.44),Q(w,-.18,.44),Q(w,-.18,1.02),Q(0,-.18,1.02))
 }
 // Savilankatu restaurant terrace along the east frontage.
 point=frame(...p[11],-7.5)
 solid(3.1,10,.035,5.8,18,.13,'998474')
 for(let j=0;j<6;j++){
  solid(5.83,2.6+j*3,.16,.42,2.14,.73,'49563a')
  for(const x of [1.71,4.04]){
   solid(x,2.5+j*3,.17,.13,.13,.68,'534841')
   solid(x,2.5+j*3,.85,1.12,.84,.075,'ddd4bf')
  }
 }
 point=P
 solid(11.45,10.6,7.88,8.8,1.6,.68,'83909b')
 for(const x of [8.6,11.4,14.2])solid(x,10.6,8.56,.64,.78,.62,'6d7880')
 const e=south.map(([x,y])=>[x,y,5.55]),r=P(11.45,10.6,8.35)
 for(let i=0;i<4;i++)face('98a9b8',e[i],e[(i+1)%4],r,null,2)
}
function savilaClock(){
 for(let i=0;i<4;i++){
  const Q=point=frame(-206.64,-49.5,90*i-5)
  if(!i){
   solid(0,0,3.8,1.74,1.74,3.75,'ce9c54')
   solid(0,0,7.55,2,2,.14,'f5ecda')
  }
  face('474849',Q(-1,-1,7.69),Q(1,-1,7.69),Q(0,0,8.65),null,2)
  face('f6eedc',Q(-.72,-.89,6.11),Q(.72,-.89,6.11),Q(.72,-.89,7.45),Q(-.72,-.89,7.45))
  for(let k=0;k<12;k++){
   let x=.55*sin(k*pi/6),z=6.78+.55*cos(k*pi/6)
   face('524941',Q(x-.035,-.91,z-.05),Q(x+.035,-.91,z-.05),Q(x+.035,-.91,z+.05),Q(x-.035,-.91,z+.05))
  }
  clockDials.push((u,v,d)=>Q(.42*u,-.93-d,6.78+.42*v))
 }
}

// The Kuninkaankatu shops extend behind the narrower residential slab.
// Local x points east, y north. Keep the existing parcel for ground contact.
function nortamoCorner(poly){
 const Q=point=frame(...poly[1],-6.72),cream='e2ded6',edge='443436'
 const pane=(a,b,z,Z,c,k=0)=>face(c,Q(...a,z),Q(...b,z),Q(...b,Z),Q(...a,Z),k)
 const w=24.14,l=52.48
 solid(w/2,l/2,-.33,w,l,4.14,'d4cfc5')
 solid(w/2,l/2,3.32,w+.51,l+.51,.89,edge)
 for(const [a,b,n] of [[[0,-.08],[w,-.08],8],[[w+.08,0],[w+.08,l],16],[[w,l+.08],[0,l+.08],8],[[-.08,l],[-.08,0],16]]){
  const at=t=>[a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n]
  for(let i=0;i<n;i++)pane(at(i+.025),at(i+.975),i%5===1?.06:.43,3.14,'536474',1)
 }
 solid(w/2,-.33,3.2,w,.58,.16,'477353')
 solid(18.9,37,4.18,7.3,19,2.1,'454146')
 solid(7.25,26.1,4.18,13.7,46,18.05,'b49c83')
 for(let j=0;j<6;j++){
  const z=4.23+3*j
  for(const y of [3.05,49.15])pane([6.7,y],[7.82,y],z+.7,z+2.35,'48525e',1)
  for(const x of [.32,14.18]){
   for(let i=0;i<14;i++){
    const a=3.12+i*3.28
    pane([x,a],[x,a+3.1],z+.12,z+2.84,'54606a',1)
    pane([x-.015,a],[x-.015,a+3.1],z+.12,z+.93,i===0||i===13?cream:'414048')
   }
   pane([x-.035,3.08],[x-.035,49.11],z,z+.17,cream)
  }
 }
 for(let i=0;i<=14;i++){
  const y=3.11+3.28*i
  pane([.23,y-.085],[.23,y+.085],4.22,22.26,cream)
 }
 solid(7.25,26.1,22.23,14.1,46.4,.31,'739a91')
 solid(8,26,22.51,7.7,32,1.22,'61958d')
}

// Hotel on Kalatori. Reuse the footprint and represent each awning by a
// single sloping surface with alternating narrow fabric panels.
function kalatoriHotel(poly){
 const wall='ede9e2',metal='494847',h=7.6
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],w=hypot(b[0]-a[0],b[1]-a[1])
  const Q=frame(...a,Math.atan2(b[1]-a[1],b[0]-a[0])/rad)
  const panel=(x,z,W,H,col,o,k=0)=>face(col,Q(x,-o,z),Q(x+W,-o,z),Q(x+W,-o,z+H),Q(x,-o,z+H),k)
  panel(0,-.55,w,1.02,'938880',0,11)
  panel(0,.47,w,h-.47,wall,0,9)
  panel(0,h-.13,w,.16,'acada9',.04)
  if(i===4){
   panel(0,3.54,w,.28,metal,.1)
   for(let j=0;j<11;j++){
    const x=(j+.5)*w/11
    for(let level=0;level<2;level++){
     const top=level?6.26:3.01,W=level?1.87:2.08,H=level?1.41:(j===3||j===7?2.91:2.54)
     panel(x-W/2-.07,top-H-.06,W+.14,H+.12,metal,.08)
     panel(x-W/2,top-H,W,H,'455665',.1,1)
     panel(x-.035,top-H,.07,H,metal,.12)
     for(let k=0;k<11;k++){
      const u=x-W*.54+W*1.08*k/11,v=u+W*1.08/11
      face(k%2?'f6f2e6':'373843',Q(u,-.85,top-.62),Q(v,-.85,top-.62),Q(v,-.12,top+.11),Q(u,-.12,top+.11))
     }
    }
   }
  }else if(i===0){
   for(let j=0;j<4;j++){
    const u=(j+.5)*w/4
    for(let k=0;k<12;k++){
     const p=(n,r,d)=>Q(u+r*cos(n*pi/6),-d,5.66+r*sin(n*pi/6))
     face('555350',p(k,.56,.11),p(k+1,.56,.11),p(k+1,.44,.11),p(k,.44,.11))
     face('3a4952',p(k,.44,.08),p(k+1,.44,.08),p(0,0,.08),null,1)
    }
   }
   for(let j=0;j<7;j++)panel(j*w/7+.13,.45,w/7-.26,2.77,'69757d',.08,1)
   panel(0,3.28,w,.21,metal,.38)
  }else if(i===1||i===8){
   for(let x=1;x<w-1;x+=3.1)panel(x,4.76,.86,1.57,'4f575d',.06,1)
  }
 }
 point=frame(222,-96,-3)
 for(let x of [-4,0,4])solid(x,0,h,1.14,1.4,.51,'6a7479')
 for(let x of [1,5,9])solid(x,6,h,.62,.65,.87,'d6dbd7')
 const v=poly.map(p=>new T.Vector2(...p))
 for(const tri of T.ShapeUtils.triangulateShape(v,[]))face('abb7bd',...tri.map(j=>[...poly[j],h]),null,2)
}
