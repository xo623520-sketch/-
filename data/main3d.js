'use strict'
function launch(){
 const T=THREE,renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 document.body.append(renderer.domElement)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.12,150)
 const resize=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
 addEventListener('resize',resize);resize()
 scene.fog=new T.FogExp2(0xf2e0ce,.019)
 const sky=new T.Mesh(new T.SphereGeometry(100,40,24),new T.ShaderMaterial({
 uniforms:{storm:{value:0},night:{value:new T.Color().setRGB(.075,.084,.18)}},side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float storm;uniform vec3 night;varying vec3 dir;void main(){
 vec3 d=normalize(dir);float h=smoothstep(.03,.62,d.y);
 vec3 col=mix(vec3(.98,.85,.71),vec3(.19,.57,.94),h);
 float sun=pow(max(0.,dot(d,normalize(vec3(-.55,.27,-1.)))),28.);
 float clouds=sin(d.x*32.+sin(d.z*18.))*sin(d.y*53.+d.z*24.)*.5+.5;
 col+=vec3(.17,.09,.04)*smoothstep(.3,.84,clouds)*(1.-h);
 gl_FragColor=vec4(mix(col+vec3(1.,.61,.17)*sun,night+clouds*.06,storm),1.);
 #include <colorspace_fragment>
 }`}))
 scene.add(sky)
 scene.add(new T.HemisphereLight(0xffe6dc,0xa6a1ca,1.47))
 const sun=new T.DirectionalLight(0xffd093,2.6)
 sun.position.set(-14,21,-10);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:.2,far:75})
 sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.035;sun.shadow.bias=-.00035;scene.add(sun,sun.target)
 const villageRoot=new T.Group();scene.add(villageRoot)
 const village=buildVillage(villageRoot),hero=new T.Group(),body=new T.Group()
 hero.scale.setScalar(.73);hero.add(body);scene.add(hero)
 const silver=0xb3c3d6,gold=0xefbb51,dark=0x26273e,red=0x163c78
 function piece(parent,c,x,y,z,w,h,d,geo=new T.BoxGeometry()){
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,metalness:c===silver||c===gold?.36:.04,roughness:.55}))
  m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;parent.add(m);return m
 }
 const shape=()=>new T.SphereGeometry(.5,12,9)
 const limb=(x,y)=>{const p=new T.Group();p.position.set(x,y,0);body.add(p);return p}
 piece(body,dark,0,1,0,.47,.43,.33)
 piece(body,silver,0,1.32,0,.72,.72,.48,shape())
 piece(body,gold,0,1.04,0,.54,.11,.38)
 piece(body,silver,0,1.86,0,.52,.59,.52,shape())
 piece(body,dark,0,1.86,-.196,.4,.106,.13)
 piece(body,gold,0,1.88,-.255,.05,.34,.05)
 piece(body,red,0,2.17,.12,.105,.28,.56,shape())
 piece(body,gold,0,2.07,0,.078,.21,.56,shape())
 const cloth=new T.PlaneGeometry(1,1,12,16)
 const cape=piece(body,red,0,1.58,.24,1,1,1,cloth)
 cape.material.side=T.DoubleSide
 const verts=cloth.attributes.position,colors=[]
 for(let i=0;i<verts.count;i++){
  const edge=Math.abs(i%13-6),row=Math.floor(i/13)
  colors.push(...new T.Color(edge===6||row===15||Math.abs(edge)+Math.abs(row-6)===2?gold:red).toArray())
 }
 cape.material.color.set(0xffffff);cape.material.vertexColors=true
 cloth.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 function drape(time,pace,bank){
  for(let i=0;i<verts.count;i++){
   const u=(i%13-6)/6,v=Math.floor(i/13)/16
   const delay=time-3*v+u*.6
   const lift=v*(.25+pace*.55)+v*v*(.075+pace*.14)*Math.sin(delay)
   verts.setXYZ(i,u*(.31+v*.15)+v*v*(bank+.068*Math.sin(delay)), -v*1.29+lift*lift*.48+.07*u*u*v,
    lift+.06*Math.sin(u*11+delay*.36)-u*u*.08)
  }
  verts.needsUpdate=true;cloth.computeVertexNormals()
 }
 const legs=[],arms=[],knees=[],boots=[],hips=new T.Group()
 hero.add(hips)
 let pace=0,sprint=0,bank=0,clockCloth=0
 for(const side of [-1,1]){
  const leg=limb(side*.155,.93),arm=limb(side*.4,1.52)
  hips.add(leg)
  const knee=new T.Group();leg.add(knee);knee.position.y=-.45;knees.push(knee);legs.push(leg);arms.push(arm)
  piece(leg,dark,0,-.31,0,.231,.55,.26)
  piece(knee,silver,0,-.19,0,.25,.43,.28,new T.CylinderGeometry(.54,.41,1,8))
  const ankle=new T.Group();ankle.position.y=-.37;knee.add(ankle);boots.push(ankle)
  piece(ankle,dark,0,0,-.047,.26,.18,.38)
  piece(arm,dark,0,-.32,0,.195,.63,.22)
  piece(arm,silver,0,-.06,0,.38,.36,.49,shape())
  piece(arm,gold,0,-.14,0,.37,.06,.42,shape())
  piece(arm,silver,0,-.49,0,.23,.28,.25)
 }
 piece(arms[1],gold,0,-.6,-.22,.32,.065,.065)
 piece(arms[1],silver,0,-.49,-.66,.114,.065,.91).rotation.x=.23
 piece(arms[0],0x244985,-.117,-.49,-.04,.13,.74,.62,new T.IcosahedronGeometry(.6,1))
 for(const side of [-1,1]){
  for(let i=0;i<3;i++){
    piece(arms[side===1?1:0],silver,0,-.175-i*.059,0,.34-i*.023,.095,.395,shape())
    piece(body,dark,side*(.05+i*.045),1.746,-.203,.018,.119,.057)
    piece(body,gold,side*(.08+i*.072),1.973,.21-i*.043,.035,.035,.04,shape())
  }
  piece(legs[side===1?1:0],gold,0,-.445,-.13,.19,.18,.08,shape())
 }
 piece(arms[0],gold,-.19,-.49,-.04,.034,.62,.056)
 piece(arms[0],gold,-.19,-.43,-.04,.034,.058,.54)
 const outfit=dressKnight(body,arms,piece,silver,gold,red)
 // 有主角模型時，原本的方塊人只保留動作骨架供計算，不顯示。
 const lead=heroine(hero)
 if(lead)body.visible=hips.visible=false
 let game
 const pos=hero.position,keys=new Set(),canvas=renderer.domElement
 const spatial=new WeakMap()
 function free(x,z){
  const id=game?.zone||0
  if(id?Math.hypot(x,z)>=(id===2?207:468):Math.abs(x)>=441||z<=-162||z>=603)return false
  if(!id&&game?.actors[0].some(a=>Math.hypot(x-a.home.x,z-a.home.z)<1.08))return false
  const walls=game?.solids||village.solids
  let index=spatial.get(walls)
  if(!index){
   index=new Map();spatial.set(walls,index)
   for(const b of walls){
    for(let i=Math.floor((b.x-b.w-.5)/8);i<=Math.floor((b.x+b.w+.5)/8);i++)
     for(let j=Math.floor((b.z-b.d-.5)/8);j<=Math.floor((b.z+b.d+.5)/8);j++){
      const key=i*128+j
      if(!index.has(key))index.set(key,[])
      index.get(key).push(b)
     }
   }
  }
  return !index.get(Math.floor(x/8)*128+Math.floor(z/8))?.some(b=>b.round?Math.hypot(x-b.x,z-b.z)<b.w+.42:Math.abs(x-b.x)<b.w+.42&&Math.abs(z-b.z)<b.d+.42)
 }
 const spawn=()=>pos.set(0,0,6.2)
 spawn()
 const saveKey=StarStore.key==='sk2:旅人'?'star3d:walk:v1':StarStore.key+':pos'
 try{const [x,z]=JSON.parse(localStorage.getItem(saveKey));if(Number.isFinite(x)&&Number.isFinite(z)&&free(x,z))pos.set(x,0,z)}catch{}
 function save(){if(game?.zone)return;try{localStorage.setItem(saveKey,JSON.stringify([pos.x,pos.z]))}catch{}}
 addEventListener('pagehide',save)
 let yaw=.28,pitch=.34,radius=10.6,dest=null,path=[],drag=null,joy=null,jx=0,jz=0,phase=0
 const trail=pos.clone()
 function frame(dt=.016){
  body.userData.wear(StarStore.d.job)
  if(trail.distanceToSquared(pos)>1||game?.zone===2)trail.copy(pos)
  else trail.lerp(pos,1-Math.exp(-dt*16))
  sun.target.position.set(Math.round(pos.x),0,Math.round(pos.z))
  sun.position.set(sun.target.position.x-14,21,sun.target.position.z-10)
  orbitView(camera,trail,game?.solids||village.solids,yaw,pitch,radius,game?.zone===2?4.5:0);sky.position.copy(camera.position)
 }
 function walkTo(point){
  if(!game.zone&&game.actors[0].some(a=>a.home.distanceTo(point)<1.08)){
   const angle=Math.atan2(pos.x-point.x,pos.z-point.z)
   for(let n=0;n<16;n++){
    const q=point.clone();q.x+=Math.sin(angle+n*.393)*1.65;q.z+=Math.cos(angle+n*.393)*1.65
    if(free(q.x,q.z)){point=q;break}
   }
  }
  path=streetRoute(pos,point,free);dest=path.shift()
 }
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0)
 canvas.onpointerdown=e=>{
  if(drag)return;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId,yaw,pitch,moved:false}}
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const x=e.clientX-drag.x,y=e.clientY-drag.y
  if(!drag.moved&&Math.hypot(x,y)<6)return
  drag.moved=true;yaw=drag.yaw-x*.006;pitch=T.MathUtils.clamp(drag.pitch+y*.005,.12,1.18)
 }
 canvas.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  if(game.paused||!document.getElementById('talk').hidden){drag=null;return}
  if(!drag.moved){
   ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
   if(game.select(ray,e.clientX,e.clientY)){drag=null;return}
   const p=ray.ray.intersectPlane(plane,new T.Vector3())
   StarStore.d.clicked=true;game.manual();walkTo(p)
  }
  drag=null
 }
 canvas.onpointercancel=()=>drag=null
 const pad=document.getElementById('pad')
 let originX,originY
 function startStick(e){
  if(joy!==null)return
  const b=pad.getBoundingClientRect()
  joy=e.pointerId;originX=b.left+b.width/2;originY=b.top+b.height/2
  pad.classList.add('steering')
  pad.setPointerCapture(joy);pad.onpointermove(e)
 }
 pad.onpointerdown=startStick
 pad.onpointermove=e=>{
  if(joy!==e.pointerId)return
  const b=pad.getBoundingClientRect(),x=e.clientX-originX,z=e.clientY-originY,reach=b.width*.31,len=Math.hypot(x,z),l=len<reach*.21?Infinity:Math.max(reach,len)
  jx=x/l;jz=z/l;pad.firstChild.style.transform='translate('+jx*reach+'px,'+jz*reach+'px)'
 }
 pad.onpointercancel=pad.onpointerup=pad.onlostpointercapture=()=>{joy=null;jx=jz=0;pad.classList.remove('steering');pad.style.left=pad.style.bottom='';pad.firstChild.style.transform=''}
 onkeydown=e=>{if(!e.target.matches("input,textarea,select"))keys.add(e.code)};onkeyup=e=>keys.delete(e.code)
 window.onblur=()=>{keys.clear();drag=dest=null;pad.onlostpointercapture()}
 const zoom=n=>radius=T.MathUtils.clamp(radius+n,4,15)

 canvas.onwheel=e=>zoom(Math.sign(e.deltaY))
 function move(dt){
  if(!document.getElementById("talk").hidden)return
  if(game.locked){stridePose(0,false,dt);return}
  const f=(a,b)=>Number(keys.has(a)||keys.has(b))
  let x=jx+f('KeyD','ArrowRight')-f('KeyA','ArrowLeft'),z=jz+f('KeyS','ArrowDown')-f('KeyW','ArrowUp')
  let dx=x*Math.cos(yaw)+z*Math.sin(yaw),dz=z*Math.cos(yaw)-x*Math.sin(yaw)
  if(Math.hypot(x,z)>.06){StarStore.d.moved=true;game.manual();dest=null;path=[]}
  else {
   while(dest&&pos.distanceTo(dest)<.06)dest=path.shift()
   if(dest){dx=dest.x-pos.x;dz=dest.z-pos.z}
  }
  const running=keys.has("ShiftLeft")||keys.has("ShiftRight")||Math.hypot(jx,jz)>.93
  const l=Math.hypot(dx,dz),step=Math.min((running?5.1:3.18)*dt*(game?.speed||1),dest?l:Infinity),old=pos.clone()
  if(l>.06){
   const delta=Math.atan2(-dx,-dz)-hero.rotation.y
   const turn=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*16))
   bank=T.MathUtils.clamp(bank-turn*.31,-.36,.36);hero.rotation.y+=turn
   const advance=step*Math.max(0,Math.cos(delta-turn))
   const X=pos.x+dx/l*advance,Z=pos.z+dz/l*advance
   if(free(X,Z))pos.set(X,0,Z)
   else if(Math.abs(X-pos.x)>1e-5&&free(X,pos.z))pos.x=X
   else if(free(pos.x,Z))pos.z=Z
  }
  const dist=pos.distanceTo(old)
  if(!dist&&l>.06&&Math.cos(Math.atan2(-dx,-dz)-hero.rotation.y)>.08){dest=null;path=[]}
  stridePose(dist,running,dt)
 }
 function stridePose(dist,running,dt){
  const ease=1-Math.exp(-dt*13)
  sprint+=((running&&dist?1:0)-sprint)*ease
  pace+=((dist?1:0)-pace)*ease
  // 以實際位移決定相位。著地腳相對髖部向後移，擺動腳屈膝再落地。
  const stride=1.50+.65*sprint,stance=.43-.145*sprint
  phase=(phase+dist/stride)%1
  clockCloth+=dt*2+dist*2.3
  const swing=Math.cos((phase-stance*.5+.25)*Math.PI*2)*pace
  const dip=Math.cos((phase-stance*.5)*4*Math.PI)
  hips.position.y=body.position.y=-.02-pace*(.083+.018*sprint-.058*dip)
  if(StarStore.d.stall&&pace<.05){hips.position.y=body.position.y=-.44}
  body.rotation.x=-.042*pace-.095*sprint;body.rotation.z=.02*swing+bank*.11
  if(!game.locked)body.rotation.y=-.067*swing-bank*.42
  legs.forEach((leg,i)=>{
   const u=(phase+i*.5)%1,t=Math.max(0,(u-stance)/(1-stance))
   const lift=Math.sin(Math.PI*t)**2
   const forward=pace*stride/.73*(u<stance?stance*.5-u:-stance*.5+stance*t*t*(3-2*t))
   const down=.84+hips.position.y-(.20+.14*sprint)*lift*pace
   const bend=Math.acos(T.MathUtils.clamp((down*down+forward*forward-.45**2-.37**2)/(.9*.37),-1,1))
   leg.rotation.x=Math.atan2(forward,down)+Math.atan2(.37*Math.sin(bend),.45+.37*Math.cos(bend))
   knees[i].rotation.x=-bend
   boots[i].rotation.x=bend-leg.rotation.x-.32*lift*pace
   boots[i].userData.planted=u<stance&&pace>.995
   if(!game.locked)arms[i].rotation.x=(i?1:-1)*forward*(.86+sprint*.52)
  })
  bank*=Math.exp(-dt*6);drape(clockCloth,pace*.65+sprint*.35,bank)
 }
 game=adventure({renderer,walkTo,scene,hero,body,arms,village,villageRoot,camera,sky,free,outfit,stop(){dest=null;path=[]},travel(id){spawn();yaw=0;pitch=id===2?.38:id?.59:.34;radius=id===2?15:12.8;if(id===2)pos.set(0,0,5.9);body.rotation.y=arms[1].rotation.z=0}})
 const mood=atmosphere(scene,hero,game,sun)
 const clock=new T.Clock()
 let lastFrame=0
 if(!game.zone&&!free(pos.x,pos.z))spawn()
 function tick(now=0){
  if(now&&now-lastFrame<1000/(StarStore.d.opts.power?30:StarStore.d.opts.limit)-1){requestAnimationFrame(tick);return}
  lastFrame=now
  const dt=Math.min(.08,clock.getDelta());if(!game.paused)move(dt);frame(dt);game.tick(dt,clock.elapsedTime);lead?.update(dt,body,arms[1]);if(!game.zone)village.animate(clock.elapsedTime);mood(clock.elapsedTime);const restore=window.world3D?.beforeRender?.(),lift=game.zone?0:village.deck(pos.x,pos.z);pos.y+=lift;renderer.render(scene,camera);pos.y-=lift;restore?.()
  requestAnimationFrame(tick)
 }
 tick()
 document.getElementById('error').hidden=true
 return {game,hero,scene,renderer,camera,free,move,save,keys,frame,body,arms,walkTo,boots,hips}
}
if(StarStore.d.job===4&&!whiteOpen()||performance.getEntriesByType('navigation')[0]?.type!=='reload'||sessionStorage.getItem('star.enter')!==StarStore.d.name||sessionStorage.getItem('star.picker')){
 entrance(!!sessionStorage.getItem('star.picker'))
}else try{window.world3D=launch()}catch(e){document.getElementById('error').textContent='無法啟動 3D 場景，請確認瀏覽器可使用 WebGL。';throw e}
