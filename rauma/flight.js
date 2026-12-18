// East, north, up. Body axes right, forward, up. SI units and radians.
// The stepper owns time and translation. Vehicles supply attitude and force.
const RaumaFlight=(()=>{
 const V=THREE.Vector3,Q=THREE.Quaternion,G=9.81,dt=1/120
 const limit=THREE.MathUtils.clamp
 const fiveInch=Object.freeze({mass:.75,thrust:19.2,drag:.01015,motor:.052,servo:.047,
  rates:[3.8,4.9,2.7],wind:1})
 class Body{
  constructor(vehicle){
   this.vehicle=vehicle
   this.p=new V();this.v=new V();this.q=new Q();this.force=new V()
   this.wind=new V();this.time=this.debt=0
  }
  // Present the residual fraction of a tick without altering physics.
  // Especially important on displays running faster than 120 Hz.
  sample(out){
   return out.copy(this.p).addScaledVector(this.v,this.debt)
  }
  advance(seconds,control){
   this.debt+=limit(seconds,0,.075)
   while(this.debt+1e-10>=dt){
    this.debt-=dt;this.time+=dt
    this.force.setScalar(0)
    this.vehicle.step(this,control,dt)
    this.force.z-=G*this.vehicle.mass
    this.p.addScaledVector(this.v,dt).addScaledVector(this.force,.5*dt*dt/this.vehicle.mass)
    this.v.addScaledVector(this.force,dt/this.vehicle.mass)
   }
  }
 }
 class Quad{
  constructor(spec){
   this.spec=spec;this.mass=spec.mass;this.power=G*this.mass
   this.rate=new V();this.up=new V();this.turn=new Q();this.axis=new V()
   this.relative=new V()
  }
  step(b,u,h){
   const spec=this.spec,t=b.time
   b.wind.set(2.4*Math.sin(.84*t)+1.55*Math.sin(1.72*t),1.85*Math.sin(.63*t),.42*Math.sin(1.03*t)).multiplyScalar(spec.wind)
   const air=this.relative.subVectors(b.v,b.wind)
   b.force.copy(air).multiplyScalar(-spec.drag*air.length())
   let thrust
   if(u.guide){
    // Pilot requests acceleration. Compensate still-air drag; gusts must
    // be corrected by feedback, not by reading the wind ahead of time.
    const n=u.command(b,h).multiplyScalar(this.mass)
    n.z+=G*this.mass
    n.addScaledVector(b.v,spec.drag*b.v.length())
    thrust=n.length()
    if(thrust>1e-6){
     n.normalize()
     if(u.flip){
      n.applyAxisAngle(u.forward,-u.flip)
      thrust*=Math.max(0,Math.cos(u.flip))**2
     }
     this.up.set(0,0,1).applyQuaternion(b.q)
     this.turn.setFromUnitVectors(this.up,n)
     const angle=2*Math.acos(limit(this.turn.w,-1,1))
     this.axis.set(this.turn.x,this.turn.y,this.turn.z).normalize()
     b.q.premultiply(this.turn.setFromAxisAngle(this.axis,Math.min(8*h,angle*(1-Math.exp(-h/spec.servo))))).normalize()
    }
   }else{
    // Acro sticks command body rates. Releasing a stick holds the attitude.
    const [x,y,z]=spec.rates
    this.axis.set(-u.pitch*x,u.roll*y,-u.yaw*z)
    this.rate.lerp(this.axis,1-Math.exp(-h/spec.servo))
    const speed=this.rate.length()
    if(speed>1e-8)b.q.multiply(this.turn.setFromAxisAngle(this.axis.copy(this.rate).normalize(),speed*h)).normalize()
    thrust=u.throttle*spec.thrust
   }
   this.power+=(limit(thrust,0,spec.thrust)-this.power)*(1-Math.exp(-h/spec.motor))
   this.up.set(0,0,1).applyQuaternion(b.q)
   b.force.addScaledVector(this.up,this.power)
  }
 }
 class Pilot{
  constructor(spec=fiveInch){
   this.body=new Body(new Quad(spec));this.guide=false
   this.prev=new V();this.ref=new V();this.velocity=new V();this.dv=new V()
   this.want=new V();this.a=new V();this.forward=new V();this.reset(new V(),0)
  }
  reset(p,yaw){
   const b=this.body
   b.p.copy(p);b.v.setScalar(0);b.q.setFromAxisAngle(this.a.set(0,0,1),yaw)
   b.time=b.debt=this.bank=this.flip=0
   b.vehicle.rate.setScalar(0);b.vehicle.power=b.vehicle.mass*G
   this.prev.copy(p);this.velocity.setScalar(0);this.dv.setScalar(0)
   this.throttle=b.vehicle.power/b.vehicle.spec.thrust
  }
  command(b,h){
   this.ref.addScaledVector(this.want,h)
   this.a.subVectors(this.ref,b.p).multiplyScalar(15)
   this.a.addScaledVector(this.velocity,7.1).addScaledVector(b.v,-7.1)
   return this.a.addScaledVector(this.dv,.72)
  }
  follow(p,yaw,seconds,flip=0){
   if(seconds<=0)return
   this.guide=true;this.flip=flip;this.forward.set(-Math.sin(yaw),Math.cos(yaw),0)
   this.ref.copy(this.prev).addScaledVector(this.velocity,-this.body.debt)
   this.want.subVectors(p,this.prev).multiplyScalar(1/seconds).clampLength(0,42)
   this.prev.copy(p)
   const k=1-Math.exp(-seconds/.085)
   this.dv.subVectors(this.want,this.velocity).multiplyScalar(k/seconds).clampLength(0,32)
   this.velocity.lerp(this.want,k)
   this.body.advance(seconds,this)
   const n=this.body.vehicle.up
   const lateral=n.x*Math.cos(yaw)+n.y*Math.sin(yaw)
   this.bank+=((flip?0:limit(-lateral*.43,-.35,.35))-this.bank)*(1-Math.exp(-seconds/.29))
  }
 }
 return {Body,Quad,Pilot,fiveInch}
})()

