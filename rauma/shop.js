// One shared sheet. Back walls above, cutout displays below.
function shopSheet(){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=1024
 const c=canvas.getContext('2d')
 c.scale(.5,.5)
 function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 const palette=['#b35b38','#dcc99f','#456066','#966f50','#708068','#d6ae65','#e6ded1']
 let seed=812
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let i=0;i<4;i++){
  c.save();c.translate(i*256,0)
  box(0,0,256,256,['#887868','#776e60','#586465','#937960'][i])
  box(0,198,256,58,'#594333')
  if(i%2){
   box(21,61,73,102,'#503a2e');box(26,66,63,92,'#d7c8a9')
   box(35,76,45,56,i===1?'#9c674b':'#597371')
   box(35,139,32,3,'#765d4d')
  }
  for(let x of (i%2?[140]:[18,146])){
   box(x,57,90,140,'#382f2a')
   for(let y=95;y<197;y+=32){
    for(let j=x+6;j<x+78;){
     const w=4+random()*11,h=11+random()*16
     box(j,y-h,w,h,palette[Math.floor(random()*7)]);j+=w+2
    }
    box(x,y,90,4,'#a97d52')
   }
  }
  c.translate(0,256)
  let x=45+i*48
  box(x,0,2,48,'#493928')
  c.fillStyle='#ffdb96';c.beginPath();c.arc(x+1,60,15,Math.PI,2*Math.PI);c.fill()
  box(0,212,256,44,'#72503a');box(0,206,256,7,'#c49968')
  for(let q=6;q<256;q+=11)box(q,215,2,41,'#614332')
  if(i===2){
   for(let j=0;j<6;j++)box(65+j%2*71,196-Math.floor(j/2)*11,62,10,palette[j])
   box(101,137,48,36,'#d7c8a9');box(106,141,38,27,'#557776')
  }else for(let j=0;j<3;j++){
   let u=14+j*82,h=18+random()*30
   if(j===(i+1)%3){
    c.fillStyle='#496447'
    for(let k=-2;k<=2;k++){c.beginPath();c.ellipse(u+24+k*8,164,9,29,k*.46,0,Math.PI*2);c.fill()}
    box(u+7,179,35,27,'#c6774d')
   }else{
    box(u,206-h,51,h,palette[(j+i)%7]);box(u-2,206-h,55,5,'#edd3a2')
    box(u+19,206-h,6,h,'#ae8356')
   }
  }
  c.restore()
 }
 // Additional pairs of back wall and transparent display tiles.
 for(let i=4;i<16;i++){
  const alt=i%2
  c.save();c.translate(i%8*256,Math.floor(i/8)*512)
  box(0,0,256,256,alt?'#7b7166':'#645950')
  box(0,190,256,66,'#624634')
  if(i===4||i===5){
   box(0,0,256,256,'#4e433d')
   box(0,154,256,48,'#342b26')
   box(0,150,256,6,'#ac8c68')
   for(let x of (alt?[41,119,197]:[64,164])){
    box(x-23,49,46,74,'#b09a78')
    box(x-19,53,38,66,alt?'#435454':'#765346')
   }
  }
  if((i>=6&&i<10)||i>=14)for(let x of [19,144]){
   box(x,45,92,139,'#443933')
   for(let j=0;j<4;j++){
    box(x,73+j*30,92,4,'#af8762')
    if(i===6||i===7||i===9){for(let q=0;q<3;q++)box(x+6,51+j*30+q*7,78,6,palette[(j+q+x)%7])}
    else if(i<10)for(let k=0;k<8;k++)box(x+3+k*11,55+j*30,8,18,palette[(j+k+i)%7])
   }
  }
  c.translate(0,256)
  function oval(x,y,w,h,col){
   c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fill()
  }
  if(i<6){ // tables and pendant lights
   for(let x of (alt?[122]:[56,181])){
    box(x,0,2,63,'#302d26');oval(x,63,15,8,'#ffe7ae')
    box(x-36,173,72,6,'#cf9861');box(x-3,179,6,77,'#392c23')
    for(let d of [-48,48]){
     box(x+d,151,5,105,'#352e29');box(x+d-14,193,32,6,'#352e29')
    }
    box(x-10,162,12,11,'#eadcc5')
   }
   if(alt)for(let y=1;y<140;y+=5)box(0,y,256,2,'#acaa99')
  }else if(i<8){ // fabrics and clothing
   box(0,228,256,28,'#b49a7e')
   for(let x of [55,176]){
    const col=palette[(i+x)%7]
    box(x-2,104,4,125,'#baa780')
    oval(x,75,12,16,'#d7c8b3')
    c.fillStyle=col;c.beginPath()
    for(const [u,v] of [[-31,99],[-9,89],[9,89],[31,99],[39,134],[22,136],[18,120],[31,194],[-31,194],[-18,120],[-22,136],[-39,134]])c.lineTo(x+u,v)
    c.fill()
    for(let y=111;y<190;y+=17)oval(x+8*Math.sin(y),y,6,6,'#ebd3a6')
   }
   if(alt)for(let j=0;j<6;j++)oval(59,221-j*12,52,7,palette[j])
  }else if(i<10){ // patterned textile and flower display
   if(alt){box(18,0,85,224,'#e1c397');box(152,0,84,224,'#b14b3f')}
   for(let x=15;x<250;x+=42){
    const y=122+random()*76
    box(x,y,3,240-y,'#526132')
    for(let j=0;j<6;j++)oval(x+13*Math.cos(j*1.047),y+13*Math.sin(j*1.047),10,10,palette[(x+i+j%2)%7])
    oval(x,y,8,8,'#e1c276')
   }
   box(0,217,256,39,'#b49573')
  }else if(i<12){ // subdued lower infill and window blinds
   box(0,150,256,106,'#c7c9bc');box(0,140,256,10,'#92543e')
   for(let y=0;y<90;y+=5)box(0,y,256,2,'#686d68')
  }else if(i<14){ // domestic curtains
   for(let x=0;x<256;x+=6)if(x<44+alt*22||x>211-alt*22)
    box(x,0,6,256,x%12?'#c6b59d':'#ebdeca')
   box(0,0,256,34+alt*33,'#c6bfb0')
   if(alt)box(112,223,32,33,'#95604c')
   if(alt)for(let j=0;j<5;j++)oval(106+11*j,208+6*Math.cos(j),9,18,'#637449')
  }else if(i===14){
   box(0,144,256,112,'#314450')
   for(let j=0;j<8;j++)box(9+j*30,160+10*Math.sin(j),23,35,palette[j%7])
   for(let j=0;j<7;j++)box(32+j*29,215,23,20,'#d3b658')
  }else{
   box(27,98,202,99,'#d9cdb5')
   for(let x=42;x<222;x+=32)for(let y=109;y<194;y+=16){
    oval(x,y,6,4,'#403730');oval(x+13,y,6,4,'#403730')
   }
   box(0,239,256,17,'#483b79')
  }
  c.restore()
 }
 // Second bank of details from the April street panoramas.
 for(let i=16;i<32;i++){
  c.save();c.translate(i%8*256,Math.floor(i/8)*512)
  box(0,0,256,256,['#474647','#675446','#827165','#4f5355'][i%4])
  box(0,201,256,55,'#564339')
  for(let j=0;j<3;j++){
   box(18+j*81,54,59,114,i%2?'#383735':'#594b44')
   if(i<=22)for(let y of [81,109,137,165]){
    box(18+j*81,y,59,4,'#a78567')
    for(let n=0;n<6;n++)box(20+j*81+n*9,y-12-random()*9,7,13,palette[Math.floor(random()*7)])
   }
  }
  c.translate(0,256)
  function oval(x,y,w,h,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fill()}
  if(i<19){ // face-out books on stepped ledges
   for(let j=0;j<2;j++){
    const y=188+j*47
    box(0,y,256,10,'#89583f')
    for(let x=6;x<232;x+=31+i%3*3){
     const h=26+random()*21
     box(x,y-h,27,h,palette[Math.floor(random()*7)])
     box(x+4,y-h+5,18,3,'#eaddbd');box(x+6,y-11,13,6,'#553c36')
    }
   }
   oval(39+(i-16)*74,55,17,9,'#ffdea3')
  }else if(i<21){
   for(let j=0;j<3;j++){
    const y=128+43*j
    box(0,y,256,6,'#b49777')
    for(let x=13;x<240;x+=68){
     const color=palette[(i+j+x)%7]
     oval(x+22,y-9,24,7,color);box(x,y-23,18,15,color);box(x,y-5,46,4,'#cebda0')
    }
   }
  }else if(i<23){
   box(0,216,256,40,'#594237')
   for(let x of [49,129,207])for(let y=0;y<4;y++)oval(x,210-y*15,37,8,palette[(x+i+y)%7])
   if(i===21)for(let y=0;y<2;y++)for(let x=16;x<220;x+=52)box(x,126-y*41,46,34,palette[(x+y)%7])
  }else if(i<26){ // bridal gowns
   for(let x of i===25?[77,178]:[128]){
    oval(x,69,12,16,'#332e2b')
    c.fillStyle=i===23?'#f5f0e2':'#dfddd4';c.beginPath()
    for(let [a,b] of [[-26,78],[0,97],[26,78],[15,122],[i===23?94:45,225],[0,236],[i===23?-94:-45,225],[-15,122]])c.lineTo(x+a,b)
    c.fill()
    for(let a=-2;a<=2;a++)oval(x+a*11,184,3,31,'#cdc7bc')
   }
  }else if(i<28){
   box(0,224,256,32,'#d7d4cb')
   if(i===27)for(let y=0;y<197;y+=6)box(0,y,256,3,'#939594')
  }else if(i===28){
   box(0,164,256,92,'#656569')
   for(let x of [36,129,216]){box(x,0,2,73,'#312a25');oval(x,71,16,8,'#e8c48a')}
  }else if(i===29){
   box(0,141,256,115,'#737d80')
   for(let x=4;x<256;x+=12)box(x,141,5,115,'#5b6468')
  }else{
   const right=i===31
   for(let j=0;j<14;j++)box(right?252-j*5:j*5,0,5,256,j%2?'#cabfae':'#f0e6d4')
   if(right)box(0,0,256,96,'#ab9e8d')
  }
  c.restore()
 }
 // Silmäasema. A double poster bay followed by an open counter.
 c.clearRect(0,256,512,256)
 for(let x of [38,134]){
  box(x,369,80,89,x===38?'#7b8986':'#ad96b4')
  box(x+9,377,57,4,'#eee8df')
  for(let y of [399,428]){
   for(let j of [22,55]){
    c.fillStyle='#35383e';c.beginPath();c.ellipse(x+j,y,14,9,0,0,2*Math.PI);c.fill()
   }
   box(x+24,y-3,31,3,'#35383e')
  }
 }
 for(let x of [288,402]){
  box(x,396,80,15,'#dbd6ca')
  for(let j of [3,74])box(x+j,411,3,68,'#bdb6af')
  for(let j=0;j<4;j++)box(x+j*19,389,14,6,'#352f2d')
 }
 box(0,490,512,22,'#4e4b85')
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 return tex
}
// OSM shop locations and visual cues from streets around the square.
// All remaining broad panes receive a neutral curtained interior.
function displayTile(id,x,y,variant){
 if(id===128292992||id===128292962)return x<152?4+variant:2+variant
 if(id===128292959)return 10
 // Individual display bays, located by window centre in the model.
 if(id===128190393&&y>-52)return x<17?26:x<21?27:x<25?26:x<29?25:x<33?24:23
 if(id===128292999&&y>13)return 16+Math.abs(Math.floor(x/3))%3
 if(id===128190409&&y<-28)return x>-121?19+variant:21+variant
 if(id===128395449&&y>-46)return x>-40?28:x>-49?26:27
 if(id===128293049&&y>33)return x<-44?26:28
 if(id===326748333&&y<35)return x<50?21:x<58?26:27
 if(id===128293054&&y>-50)return x<49?27:x<62?10:x<71?11:26
 if(id===128395763&&y>-44)return x < -96?22:x < -92?21:x < -87?9:x < -81?7:6
 if(id===128395622)return x < -70?5:15
 if(id===326748329)return 14
 if(id===128395486)return 10
 if(id===128190406&&y<44)return x<0?22:x<4?6:x<10?7:x<13?4:x<18?28:x<22?5:x<26?4:x<31?28:x<34?2:3
 if(id===128293056&&y< -30)return x< -79?27:x< -72?1:x< -68?0:x< -63?15:x< -56?1:0
 if(id===128292933&&x<48)return y<3?8:y<11?29:4
 if(id===128292937&&x<48)return 4+variant
 if(id===128395449&&x>-42)return 4
 if([128190398,128292998,128292918,326748334].includes(id))return 4+variant
 if([128190393,128395724,128395804,128292917].includes(id))return 6+variant
 if(id===128292929||id===128293049)return 2+variant
 if(y>-45&&y<-28&&x<-106&&x>-154)return x>-127&&x<-115?2+variant:6+variant
 return 12+variant
}
// A framed window may comprise 16 coplanar quads. Recover its full
// rectangle from shared glass indices so the interior spans every panel.
function attachPanes(g,id){
 const {position:p,kind:k,normal:n}=g.attributes,idx=g.index.array
 const groups=new Map(),owner=new Map()
 for(let i=0;i<idx.length;i+=3){
  const a=idx[i],b=idx[i+1],d=idx[i+2]
  if(k.getX(a)!==1||Math.abs(n.getZ(a))>.01)continue
  let group=owner.get(a)||owner.get(b)||owner.get(d)||new Set()
  groups.set(group,true)
  for(const v of [a,b,d]){
   const old=owner.get(v)
   if(old&&old!==group){
    for(const j of old){group.add(j);owner.set(j,group)}
    groups.delete(old)
   }
   group.add(v);owner.set(v,group)
  }
 }
 const windows=[]
 for(const group of groups.keys()){
  const a=group.values().next().value
  const u=j=>p.getY(j)*n.getX(a)-p.getX(j)*n.getY(a)
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity
  for(const j of group){
   l=Math.min(l,u(j));r=Math.max(r,u(j));b=Math.min(b,p.getZ(j));t=Math.max(t,p.getZ(j))
  }
  const w=r-l,h=t-b
  if((b>.93&&b<1.01&&w<1.2)||w<.92||h<1.04||group.size<4)continue
  const x=p.getX(a)-(w/2+l-u(a))*n.getY(a),y=p.getY(a)+(w/2+l-u(a))*n.getX(a)
  const variant=Math.abs(Math.floor(x*.79+y*.31))%2
  const roomKey=Math.abs(Math.sin(x*23.731+y*29.31+b*71.4)*1874.21)%1
  let slot=b<1.05&&w>1.38?displayTile(id,x,y,variant):12+variant
  if(slot===12||slot===13)slot=[12,13,26,27,30,31][Math.floor(roomKey*6)]
  if(id===128190370)slot=26
  if(id===128395622&&b<1.05)slot=x<-70?5:x<-66?15:26
  if(id===128293056&&y<-32&&x<-79)slot=27
  if(id===128190393&&y>-52&&b<.9)slot=displayTile(id,x,y,variant)
  if(id===128292933&&x<46&&b<.9)slot=y<5?4:y<11?29:y<17?28:5
  if(id===128190386&&y<-44)slot=x<190?27:x>204?23:30
  windows.push({group,u,l,b,w,h,slot})
 }
 if(!windows.length)return 0
 const panes=new T.BufferAttribute(new Float32Array(p.count*4),4)
 for(const {group,u,l,b,w,h,slot} of windows)for(const j of group)
  panes.setXYZW(j,(u(j)-l)/w,(p.getZ(j)-b)/h,w,h+slot*8)
 g.setAttribute('pane',panes)
 return windows.length
}
function shopMaterial(base){
 const m=base.clone(),sheet=shopSheet()
 m.onBeforeCompile=s=>{
  base.onBeforeCompile(s)
  // Windowed buildings never use pavement light history. Leave one unit
  // available for the storefront atlas on devices with 16 fragment samplers.
  s.fragmentShader='#define SHOP_FRONT\n'+s.fragmentShader
  s.uniforms.shelf={value:sheet}
  s.vertexShader='attribute vec4 pane; varying vec4 bay;\n'+s.vertexShader.replace('roofNormal=normal;', 'bay=pane;roofNormal=normal;')
  s.fragmentShader='varying vec4 bay; uniform sampler2D shelf;\n'+s.fragmentShader.replace('totalEmissiveRadiance+=mix(reflection',`
  vec3 paneDelta=cameraPosition-worldP;
  float paneRange2=dot(paneDelta,paneDelta);
  if(bay.z>0.0 && paneRange2<33856.){
   vec3 tangent=vec3(-roofNormal.y,roofNormal.x,0.);
   vec2 ray=-vec2(dot(eye,tangent),eye.z)/max(.18,abs(dot(eye,roofNormal)));
   float slot=floor(bay.w/8.);
   vec2 dims=vec2(bay.z,bay.w-slot*8.);
   vec2 cell=vec2(mod(slot,8.),6.-2.*floor(slot/8.));
   vec2 anchor=worldP.xy-tangent.xy*(bay.x*dims.x);
   float seed=hash2(floor(anchor*3.+.15));
   vec2 uv=bay.xy+ray*(.8+seed*.53)/dims;
   uv.x=(uv.x-.5)*(.78+.36*seed)+.5;
   vec2 edge=min(uv,1.-uv);
   vec3 room=texture2D(shelf,(cell+vec2(0.,1.)+clamp(uv,.012,.988))*vec2(.125,.125)).rgb*.56;
   vec3 lining=uv.y<0.?vec3(.21,.149,.095):vec3(.085,.061,.045);
   room=mix(lining,room,smoothstep(0.,.04,min(edge.x,edge.y)));
   vec2 front=bay.xy+ray*.24/dims;
   if(slot==12.||slot==13.||slot>=30.){
    front.x=(front.x-.5)*(.8+.34*seed)+.5;
    front.y=front.y*(.83+.28*seed);
   }
   if(slot==4.||slot==5.||slot==6.||slot==7.||slot==28.){
    front.x=(front.x-.5)*(.74+.34*seed)+.5;
    if(seed>.54)front.x=1.-front.x;
   }
   front.y=max(.013,front.y);
   vec4 display=texture2D(shelf,(cell+clamp(front,.012,.988))*vec2(.125,.125));
   room=mix(room,display.rgb*.78,display.a*step(0.,min(front.x,front.y))*step(max(front.x,front.y),1.));
   room*=mix(vec3(.79,.84,.91),vec3(1.09,1.02,.92),seed);
   float nearView=1.-smoothstep(78.,184.,sqrt(paneRange2));
   vec3 behind=room*mix(vec3(.84),vec3(.23)+lamp*2.35,night);
   totalEmissiveRadiance+=mix(mix(reflection,lamp,night),behind+lamp*night*(.13+.16*bay.y)+reflection*(.19+.23*smoothstep(.18,.87,bay.y)+.64*grazing*grazing),nearView);
  }else totalEmissiveRadiance+=mix(reflection`)
 }
 return m
}
