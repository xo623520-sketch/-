'use strict'
// 施法圖只取光效語彙。軌跡用世界座標，地面圈沿用戰鬥半徑。
function casting(scene){
 const T=THREE,active=new Set(),V=T.Vector3
 function remove(f){
  scene.remove(f.group)
  for(const o of f.group.children){o.geometry.dispose();o.material.dispose()}
  active.delete(f)
 }
 function cast(name,from,to){
  if(!StarStore.d.opts.fx)return
  const group=new T.Group(),frames=[]
  const f={group,frames,time:0,duration:/毒霧|冥道|暴風雪/.test(name)?1.45:.66}
  scene.add(group);active.add(f)
  const base=to.clone().setY(.14),start=from.clone().setY(1.08),end=to.clone().setY(.91)
  const rot=Math.atan2(from.x-to.x,from.z-to.z)
  const color=/火|爆裂|戰吼/.test(name)?0xff792f:/毒|森林/.test(name)?0x76f594:/冰|雷|閃電|暴風|蒼龍|魔力/.test(name)?0x68dcff:/暗|煙|冥|妖|弱化|旋刃|飛刀/.test(name)?0xbe7aff:/月|銀|瞬/.test(name)?0xc6cfff:/背刺|致命|割喉/.test(name)?0xff354f:/箭|連射/.test(name)?0xff99dc:0xffdf84
  function add(geo,pos,animate,tint=color,delay=0){
   const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:tint,side:T.DoubleSide,transparent:true,depthWrite:false,blending:tint?T.AdditiveBlending:T.NormalBlending}))
   group.add(m);m.position.copy(pos)
   frames.push(t=>{m.visible=t>=delay;if(!m.visible)return
    const u=(t-delay)/(1-delay)
    m.material.opacity=Math.min(1,(1-u)*3)*(tint?.78:1)
    animate(m,u)
   })
  }
  function trail(points,radius,tint=color,delay=0){
   const curve=new T.CatmullRomCurve3(points)
   add(new T.TubeGeometry(curve,40,radius,5,false),points[0].clone().multiplyScalar(0),(m,u)=>{
    const a=Math.floor(Math.max(0,u-.52)*80),b=Math.min(40,Math.ceil(u*100))
    m.geometry.setDrawRange(a*30,(b-a)*30)
   },tint,delay)
  }
  if(splash.includes(name)||buffs[name]){
   const radius=splash.includes(name)?3:1
   for(const w of [.02,.085])add(new T.RingGeometry(radius-w,radius,80),base,(m,u)=>{
    m.rotation.x=-Math.PI/2;m.scale.setScalar(w>.03?1-(1-u)**4:1)
   })
  }
  if(name==='冥道之門'){
   add(new T.SphereGeometry(1,32,20),end,(m,u)=>m.scale.setScalar(Math.sin(Math.PI*u)**.45),0)
   for(let i=0;i<4;i++)add(new T.TorusGeometry(1.05+i*.09,.025,6,64),end,(m,u)=>m.rotation.set(.3+i*.41,u*4+i,.5))
  }else if(/閃電/.test(name)){
   for(let i=0;i<3;i++){
    const a=name==='閃電鏈'?start:end.clone().setY(6)
    const points=Array.from({length:13},(_,k)=>a.clone().lerp(end,k/12).add(new V(Math.sin(k*2.4+i),0,Math.sin(k*5+i)).multiplyScalar(.44*Math.sin(k*Math.PI/12))))
    trail(points,.075,color,i*.12);trail(points,.032,0xffffff,i*.12)
   }
  }else if(/蒼龍|鞭/.test(name)){
   for(let i=0;i<4;i++)trail(Array.from({length:40},(_,k)=>{
    const u=k/39,a=u*10+i*.3
    return name==='蒼龍破'?base.clone().add(new V(Math.sin(a)*2,u*3,Math.cos(a)*2)):start.clone().lerp(end,u).add(new V(0,Math.sin(a)*.48,0))
   }),i?.045:.14)
  }else if(/箭|連射|飛刀|月光彈|火球/.test(name)){
   const count=name==='箭雨'?14:/連射|連箭/.test(name)?3:1
   for(let i=0;i<count;i++){
    const b=name==='箭雨'?end.clone().add(new V(Math.sin(i*4)*2,0,Math.cos(i*3)*2)):end
    const a=name==='箭雨'?b.clone().setY(6):start
    trail([a,a.clone().lerp(b,.5).add(new V(0,.2+i%3*.25,0)),b],/彈|球/.test(name)?.17:.044,color,i/count*.55)
   }
  }else if(!buffs[name]&&!splash.includes(name)||name==='旋刃風暴'){
   const count=/連|爪|旋/.test(name)?3:1
   for(let i=0;i<count;i++)add(new T.RingGeometry(1.15,1.31,48,1,0,3.6),end,(m,u)=>{
    m.rotation.set(1.1+i*.6,rot,u*3+i,'YXZ');m.scale.setScalar(.55+u)
   },color,i*.18)
  }
  for(let i=0;i<19;i++){
   const a=i*2.4,spread=splash.includes(name)?2.8:1,ice=/冰|暴風/.test(name)
   add(new T.OctahedronGeometry(ice?.19:.066),base,(m,u)=>{
    const r=spread*(name==='冥道之門'?1-u:Math.min(1,u*2))*(.4+i%5*.15)
    m.position.set(base.x+r*Math.sin(a),.16+(ice?3*(1-u):u*(1+i%4*.5)),base.z+r*Math.cos(a))
    m.scale.y=ice?3:1.65;m.rotation.z=ice?.25:a+u
   },i%4?color:0xffffff,i%5*.05)
  }
  frames.forEach(fn=>fn(0))
 }
 function tick(dt){for(const f of active){f.time+=dt;if(f.time>=f.duration||!StarStore.d.opts.fx)remove(f);else f.frames.forEach(fn=>fn(f.time/f.duration))}}
 return {cast,tick,clear(){active.forEach(remove)}}
}
