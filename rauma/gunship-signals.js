// Nightfall · field signals. All times use the simulation clock, including
// the drift and decay of the distress flare. No new render passes or timers.
;(function(G){
'use strict'
const {Vector3,Vector4,MathUtils:{smoothstep}}=THREE
G.signals=function(game){
 const {fx,air,swarm,env}=game
 const light=env.rescueLight.value,squall=new Vector4(),p=new Vector3()
 const distress=new Vector3()
 let bank='',cut=0,mist=false,age=0,armed=0,spent=false,called=false
 let signal=null,puff=0,strobe=0,flame=0,steam=0,windTime=0
 function reset(){
  bank='';cut=0;mist=false;age=armed=flame=0;spent=called=false
  signal=null;squall.w=light.w=steam=windTime=0
 }
 function pickup(dt){
  const op=swarm.support.current
  if(!op||op.end||op.going){signal=null;return}
  if(op!==signal){signal=op;puff=strobe=0}
  // Mark the stationary pickup/drop point. The radio and diamonds still
  // follow the vehicles after departure. Keep the centre clear of smoke.
  p.copy(op.origin);p.z+=.52
  const night=1-air.deck.z
  if((strobe-=dt)<=0){
   strobe=.96
   fx.emit(20,p,0,0,.24,5+night*3,.52,0,.84+.95*night)
  }
  if((puff-=dt)<=0){
   puff=.18
   fx.emit(19,p,1.63+.43*Math.sin(op.age*2),-.62+.21*Math.cos(op.age*3),3.7,4.2,3.8,.22,.33-.2*night)
  }
 }
 function trigger(order){
  spent=true
  // No extra visibility penalty if the weather is already opaque.
  const dark=air.dark
  if(dark&&order.roll<.46){
   bank='power'
   const first=swarm.shelters.find(s=>s.left>0)
   if(!first){bank='';return}
   distress.copy(first.pos)
  }else if(!air.clear&&!air.poor()&&order.roll>=.46&&order.roll<.73)bank='mist'
  if(!bank)return
  if(game.messageEnd<=game.t)game.notice(bank==='power'?'Power failure   /   Flare inbound':'Mist bank   /   Visibility falling',2.45)
 }
 function blackout(dt){
  // A single short dip before the grid fails, then a soft recovery.
  cut=(.32*smoothstep(age,0,.35)*(1-smoothstep(age,.35,.72))+
   smoothstep(age,.68,2.1))*(1-smoothstep(age,14,18))
  const t=age-1.6
  if(t<=0)return
  const flare=smoothstep(t,0,.72)*(1-smoothstep(t,11,15))
  p.copy(distress)
  p.x+=t*1.7;p.y-=t*.63
  p.z+=5+37*smoothstep(t,0,1.6)-2.38*Math.max(0,t-1.6)
  light.set(p.x,p.y,p.z,flare*(2.45+.12*Math.sin(t*7.1)+.07*Math.sin(t*13)))
  if((flame-=dt)<=0&&flare>.01){
   flame=.115
   fx.emit(21,p,1.7,-.63,-1.7,10,.29,0,2.13*flare)
   fx.emit(0,p,2.16,-.67,1.15,2.4,1.87,0,.19*flare)
  }
 }
 function tick(dt){
  if(game.isTitle)return
  // Only the mill district needs this emitter. Reuse the existing particle
  // draw and keep the high plume out of the thermal targeting channel.
  if(Math.abs(game.focus.x+2485)<810&&Math.abs(game.focus.y+1745)<760){
   windTime+=dt
   if((steam-=dt)<=0){
    steam=.34
    const light=air.deck.z
    if(!air.thermal()&&light>.07){
     p.set(-2485.2,-1745.1,env.ground(-2485.2,-1745.1)+120.1)
     fx.emit(22,p,5.86+Math.sin(windTime*.48),-2.14+.62*Math.cos(windTime*.87),5.46,18,8.4,.51,.22*light)
    }
   }
  }
  if(game.route||game.practice)return
  pickup(dt)
  const incident=game.site.order?.incident
  if(!incident)return
  if(!spent&&game.stats.wave>=incident.wave&&!swarm.ending){
   armed+=dt
   if(armed>=incident.delay)trigger(incident)
  }
  if(!bank)return
  age+=dt
  if(bank==='power')blackout(dt)
  else{
   const along=(age-13)*25
   const density=smoothstep(age,0,4)*(1-smoothstep(age,21,26))
   squall.set(game.base.x+.94*along,game.base.y-.342*along,1/179,density)
   mist=age>1.3&&age<22
  }
  if(!called&&(mist||cut>.56)){
   called=true
   if(!air.thermal())swarm.radio.visibility()
  }
  if(age>=(bank==='power'?18:26)){
   bank='';cut=squall.w=light.w=0;mist=false
  }
 }
 return {tick,reset,squall,get cut(){return cut},get mist(){return mist},get event(){return bank}}
}
})(window.Nightfall ||= {})

