'use strict'
function launch(){
 const T=THREE,renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 document.body.append(renderer.domElement)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.12,150)
 const resize=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
 addEventListener('resize',resize);resize()
 scene.fog=new T.FogExp2(0xe0afac,.027)
 const sky=new T.Mesh(new T.SphereGeometry(100,40,24),new T.ShaderMaterial({
 uniforms:{storm:{value:0}},side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float storm;varying vec3 dir;void main(){
 vec3 d=normalize(dir);float h=smoothstep(.03,.62,d.y);
 vec3 col=mix(vec3(1.,.52,.30),vec3(.095,.13,.33),h);
 float sun=pow(max(0.,dot(d,normalize(vec3(-.55,.27,-1.)))),28.);
 float clouds=sin(d.x*32.+sin(d.z*18.))*sin(d.y*53.+d.z*24.)*.5+.5;
 col+=vec3(.17,.09,.04)*smoothstep(.3,.84,clouds)*(1.-h);
 gl_FragColor=vec4(mix(col+vec3(1.,.61,.17)*sun,vec3(.075,.084,.18)+clouds*.06,storm),1.);
 #include <colorspace_fragment>
 }`}))
 scene.add(sky)
 scene.add(new T.HemisphereLight(0xffe6dc,0xa6a1ca,1.47))
 const sun=new T.DirectionalLight(0xffd093,2.6)
 sun.position.set(-14,21,-10);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:.2,far:75})
 sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.035;sun.shadow.bias=-.00035;scene.add(sun)
 const villageRoot=new T.Group();scene.add(villageRoot)
 const village=buildVillage(villageRoot),hero=new T.Group(),body=new T.Group()
 hero.add(body);scene.add(hero)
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
 const cape=piece(body,red,0,1.05,.31,.77,1.08,.17,new T.CylinderGeometry(.35,.52,1,10))
 cape.rotation.x=-.19
 piece(body,gold,0,1.25,.412,.22,.22,.04).rotation.z=.785
 const legs=[],arms=[]
 for(const side of [-1,1]){
  const leg=limb(side*.155,.93),arm=limb(side*.4,1.52)
  legs.push(leg);arms.push(arm)
  piece(leg,dark,0,-.31,0,.231,.55,.26)
  piece(leg,silver,0,-.64,0,.25,.43,.28,new T.CylinderGeometry(.54,.41,1,8))
  piece(leg,dark,0,-.82,-.047,.26,.18,.38)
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
 piece(body,gold,0,1.16,.436,.054,.37,.029)
 piece(body,gold,0,1.39,.418,.322,.046,.03)
 piece(body,0x418cdc,0,1.267,.46,.111,.111,.06,new T.OctahedronGeometry(.77))
 piece(arms[0],gold,-.19,-.49,-.04,.034,.62,.056)
 piece(arms[0],gold,-.19,-.43,-.04,.034,.058,.54)
 let game
 const pos=hero.position,keys=new Set(),canvas=renderer.domElement
 const free=(x,z)=>Math.abs(x)<(game?.zone?10:20)&&Math.abs(z)<(game?.zone?10:19)&&!(game?.solids||village.solids).some(b=>Math.abs(x-b.x)<b.w+.42&&Math.abs(z-b.z)<b.d+.42)
 const spawn=()=>pos.set(0,0,6.2)
 spawn()
 const saveKey='star3d:walk:v1'
 try{const [x,z]=JSON.parse(localStorage.getItem(saveKey));if(Number.isFinite(x)&&Number.isFinite(z)&&free(x,z))pos.set(x,0,z)}catch{}
 function save(){if(game?.zone)return;try{localStorage.setItem(saveKey,JSON.stringify([pos.x,pos.z]))}catch{}}
 addEventListener('pagehide',save)
 let yaw=.34,pitch=.225,radius=9.1,dest=null,drag=null,joy=null,jx=0,jz=0,phase=0
 function frame(){
  let length=radius
  const dx=Math.sin(yaw)*Math.cos(pitch),dz=Math.cos(yaw)*Math.cos(pitch)
  for(let d=.5;d<radius;d+=.18){
   const x=pos.x+dx*d,z=pos.z+dz*d
   if((game?.solids||village.solids).some(b=>b.w>2.8&&Math.abs(x-b.x)<b.w+.24&&Math.abs(z-b.z)<b.d+.24&&1.1+d*Math.sin(pitch)<7.6)){
    length=Math.max(.65,d-.28);break
   }
  }
  const r=length*Math.cos(pitch)
  camera.position.set(pos.x+r*Math.sin(yaw),1.1+length*Math.sin(pitch)+Math.max(0,3-length)*.65,pos.z+r*Math.cos(yaw))
  camera.lookAt(pos.x,1.91,pos.z);camera.updateMatrixWorld();sky.position.copy(camera.position)
 }
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0)
 canvas.onpointerdown=e=>{if(drag)return;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId,yaw,pitch,moved:false}}
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const x=e.clientX-drag.x,y=e.clientY-drag.y
  if(!drag.moved&&Math.hypot(x,y)<6)return
  drag.moved=true;yaw=drag.yaw-x*.006;pitch=T.MathUtils.clamp(drag.pitch+y*.005,.12,1.18)
 }
 canvas.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  if(!drag.moved){
   ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
   if(game.select(ray)){drag=null;return}
   const p=ray.ray.intersectPlane(plane,new T.Vector3())
   dest=p&&free(p.x,p.z)?p:null
  }
  drag=null
 }
 canvas.onpointercancel=()=>drag=null
 const pad=document.getElementById('pad')
 pad.onpointerdown=e=>{joy=e.pointerId;pad.setPointerCapture(joy);pad.onpointermove(e)}
 pad.onpointermove=e=>{
  if(joy!==e.pointerId)return
  const b=pad.getBoundingClientRect(),x=e.clientX-b.left-55,z=e.clientY-b.top-55,l=Math.max(32,Math.hypot(x,z))
  jx=x/l;jz=z/l;pad.firstChild.style.transform='translate('+jx*32+'px,'+jz*32+'px)'
 }
 pad.onlostpointercapture=()=>{joy=null;jx=jz=0;pad.firstChild.style.transform=''}
 onkeydown=e=>keys.add(e.code);onkeyup=e=>keys.delete(e.code)
 window.onblur=()=>{keys.clear();drag=dest=null;pad.onlostpointercapture()}
 const zoom=n=>radius=T.MathUtils.clamp(radius+n,4,15)
 document.getElementById('plus').onclick=()=>zoom(-1.4)
 document.getElementById('minus').onclick=()=>zoom(1.4)
 document.getElementById('home').onclick=()=>{yaw=.34;pitch=.225;radius=9.1}
 canvas.onwheel=e=>zoom(Math.sign(e.deltaY))
 function move(dt){
  if(!document.getElementById("talk").hidden)return
  const f=(a,b)=>Number(keys.has(a)||keys.has(b))
  let x=jx+f('KeyD','ArrowRight')-f('KeyA','ArrowLeft'),z=jz+f('KeyS','ArrowDown')-f('KeyW','ArrowUp')
  let dx=x*Math.cos(yaw)+z*Math.sin(yaw),dz=z*Math.cos(yaw)-x*Math.sin(yaw)
  if(Math.hypot(x,z)>.06)dest=null
  else if(dest){dx=dest.x-pos.x;dz=dest.z-pos.z;if(Math.hypot(dx,dz)<.06){dest=null;dx=dz=0}}
  const l=Math.hypot(dx,dz),step=Math.min(3.85*dt,dest?l:Infinity),old=pos.clone()
  if(l>.06){
   const X=pos.x+dx/l*step,Z=pos.z+dz/l*step
   if(free(X,pos.z))pos.x=X
   if(free(pos.x,Z))pos.z=Z
   const delta=Math.atan2(-dx,-dz)-hero.rotation.y
   hero.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*15)
  }
  const dist=pos.distanceTo(old)
  if(!dist)dest=null
  phase+=dist*3.1
  const swing=dist?Math.sin(phase)*.56:0
  legs.forEach((leg,i)=>{leg.rotation.x=swing*(i?1:-1);arms[i].rotation.x=-leg.rotation.x*.7})
  body.position.y=.025+Math.abs(swing)*.11;cape.rotation.x=-.19-Math.abs(swing)*.46
 }
 game=adventure({scene,hero,body,arms,village,villageRoot,camera,sky,stop(){dest=null},travel(){spawn();yaw=.2;pitch=.28;radius=8.6;body.rotation.y=arms[1].rotation.z=0}})
 const mood=atmosphere(scene,hero,game,sun)
 const clock=new T.Clock()
 function tick(){
  const dt=Math.min(.05,clock.getDelta());move(dt);frame();game.tick(dt,clock.elapsedTime);if(!game.zone)village.animate(clock.elapsedTime);mood(clock.elapsedTime);renderer.render(scene,camera)
  requestAnimationFrame(tick)
 }
 tick()
 document.getElementById('error').hidden=true
 return {game,hero,scene,renderer,camera,free,move,save,keys,frame}
}
try{window.world3D=launch()}catch(e){document.getElementById('error').textContent='無法啟動 3D 場景，請確認瀏覽器可使用 WebGL。';throw e}
