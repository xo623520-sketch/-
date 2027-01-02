'use strict'
// 3D 地圖：直接用場景從斜上方俯看，可縮放、拖動、切換視角。大地圖不顯示怪物。
;(()=>{
 const world=window.world3D
 if(!world)return
 const {game:g,scene,camera,hero,free,walkTo}=world,T=THREE
 const {actors,gates,names,interact}=g.api
 const ui=document.createElement('section')
 ui.id='mapview';ui.hidden=true;ui.setAttribute('aria-label','地圖')
 ui.innerHTML='<h2></h2><div class="marks"></div><nav><div><button data-act="left" aria-label="向左旋轉">⟲</button><button data-act="right" aria-label="向右旋轉">⟳</button></div><button data-act="in" aria-label="放大">＋</button><button data-act="out" aria-label="縮小">－</button><button data-act="tilt">俯視</button><button data-act="me">找自己</button><button data-act="list">傳送</button><button data-act="close">✕ 關閉</button></nav><p>拖動移動　·　⟲⟳ 旋轉　·　雙指或滾輪縮放　·　點地面前往</p>'
 document.body.append(ui)
 const marks=ui.querySelector('.marks'),title=ui.querySelector('h2'),tiltButton=ui.querySelector('[data-act=tilt]')
 const view={x:0,z:0,dist:60,tilt:.9,yaw:0}
 let items=[]
 const limit=()=>g.zone?220:140
 const zoom=f=>view.dist=T.MathUtils.clamp(view.dist*f,20,limit())
 function mark(text,kind,point,go){
  const el=document.createElement(go?'button':'span')
  el.className=kind;el.textContent=text
  if(go)el.onclick=go
  marks.append(el);items.push({el,point})
 }
 function close(){ui.hidden=true;document.body.classList.remove('mapping')}
 function open(){
  g.sys.close()
  if(!document.getElementById('talk').hidden)return
  items=[];marks.replaceChildren()
  title.textContent=names[g.zone]
  for(const [i,a] of actors[g.zone].entries())if(a.npc&&a.root.visible&&!(g.zone===0&&i===2))mark(a.type,'npc',a.root.position,()=>{close();interact(a)})
  for(const gate of gates[g.zone])mark(names[gate.userData.to],'gate',gate.position,()=>{close();g.manual();walkTo(gate.position.clone().setY(0))})
  mark('▲ 自己','me',hero.position)
  view.x=hero.position.x;view.z=hero.position.z;view.dist=g.zone?110:85;view.yaw=0
  ui.hidden=false;document.body.classList.add('mapping')
 }
 const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0),pointers=new Map()
 let moved=false,span=0
 ui.onpointerdown=e=>{
  if(e.target.closest('button'))return
  ui.setPointerCapture(e.pointerId)
  if(!pointers.size)moved=false
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});span=0
 }
 ui.onpointermove=e=>{
  const p=pointers.get(e.pointerId)
  if(!p)return
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  p.x=e.clientX;p.y=e.clientY
  if(Math.hypot(p.x-p.sx,p.y-p.sy)>6)moved=true
  if(pointers.size>1){
   const [a,b]=[...pointers.values()],now=Math.hypot(a.x-b.x,a.y-b.y)
   if(span&&now)zoom(span/now)
   span=now;moved=true
  }else if(moved){
   const unit=2*view.dist*Math.tan(camera.fov*Math.PI/360)/innerHeight
   const across=dx*unit,down=dy*unit/Math.sin(view.tilt),c=Math.cos(view.yaw),s=Math.sin(view.yaw)
   view.x=T.MathUtils.clamp(view.x-across*c-down*s,g.zone?-170:-56,g.zone?170:56)
   view.z=T.MathUtils.clamp(view.z+across*s-down*c,g.zone?-170:-19,g.zone?170:74)
  }
 }
 ui.onpointerup=e=>{
  if(!pointers.delete(e.pointerId))return
  span=0
  if(moved||pointers.size)return
  ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
  const point=ray.ray.intersectPlane(ground,new T.Vector3())
  if(!point)return
  if(!free(point.x,point.z))return g.sys.say('無法通行')
  close();g.manual();walkTo(point)
 }
 ui.onpointercancel=e=>{pointers.delete(e.pointerId);span=0}
 ui.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?1.15:1/1.15)}
 ui.addEventListener('click',e=>{
  const act=e.target.dataset.act
  if(act==='left')view.yaw-=Math.PI/4
  if(act==='right')view.yaw+=Math.PI/4
  if(act==='in')zoom(1/1.35)
  if(act==='out')zoom(1.35)
  if(act==='tilt'){const top=view.tilt<1.2;view.tilt=top?1.5:.9;tiltButton.textContent=top?'斜視':'俯視'}
  if(act==='me'){view.x=hero.position.x;view.z=hero.position.z}
  if(act==='list'){close();g.sys.show('地圖')}
  if(act==='close')close()
 })
 const v=new T.Vector3()
 // 每格畫面：換成地圖鏡頭，畫完後還原
 world.beforeRender=()=>{
  if(ui.hidden){minimap();return}
  if(!document.getElementById('talk').hidden||g.sys.current()){close();return}
  const fog=scene.fog?.density,far=camera.far
  camera.far=1600;camera.updateProjectionMatrix()
  const flat=view.dist*Math.cos(view.tilt)
  camera.position.set(view.x+flat*Math.sin(view.yaw),view.dist*Math.sin(view.tilt),view.z+flat*Math.cos(view.yaw))
  camera.up.set(0,1,0);camera.lookAt(view.x,0,view.z);camera.updateMatrixWorld()
  if(scene.fog)scene.fog.density=Math.min(fog,.15/view.dist)
  const hidden=actors[g.zone].filter(a=>!a.npc&&a.root.visible)
  for(const a of hidden)a.root.visible=false
  for(const {el,point} of items){
   v.copy(point);v.y+=2.4;v.project(camera)
   const on=v.z<1&&Math.abs(v.x)<.96&&Math.abs(v.y)<.9
   el.hidden=!on
   if(on){el.style.left=(v.x+1)*50+'%';el.style.top=(1-v.y)*50+'%'}
  }
  return ()=>{
   for(const a of hidden)a.root.visible=true
   if(scene.fog)scene.fog.density=fog
   camera.far=far;camera.updateProjectionMatrix()
  }
 }
 // 小地圖：跟著鏡頭轉向的 3D 俯看。先畫到主畫布一角、複製後再畫主畫面
 const mini=document.getElementById('mini'),eye=new T.PerspectiveCamera(38,1,1,220),corner=new T.Vector4()
 let drawn=0
 function minimap(){
  const now=performance.now()
  if(now-drawn<250||!mini.offsetWidth)return
  drawn=now
  const {renderer}=world,p=hero.position,yaw=Math.atan2(camera.position.x-p.x,camera.position.z-p.z),ratio=renderer.getPixelRatio()
  const side=Math.min(220,renderer.domElement.width,renderer.domElement.height)
  eye.position.set(p.x+30*Math.sin(yaw),62,p.z+30*Math.cos(yaw));eye.lookAt(p.x,0,p.z);eye.updateMatrixWorld()
  const fog=scene.fog?.density,hidden=actors[g.zone].filter(a=>!a.npc&&a.root.visible)
  if(scene.fog)scene.fog.density=.002
  for(const a of hidden)a.root.visible=false
  renderer.getViewport(corner)
  renderer.setViewport(0,0,side/ratio,side/ratio);renderer.setScissor(0,0,side/ratio,side/ratio);renderer.setScissorTest(true)
  renderer.render(scene,eye)
  const ctx=mini.getContext('2d')
  ctx.drawImage(renderer.domElement,0,renderer.domElement.height-side,side,side,0,0,mini.width,mini.height)
  renderer.setScissorTest(false);renderer.setViewport(corner)
  for(const a of hidden)a.root.visible=true
  if(scene.fog)scene.fog.density=fog
  function dot(point,color,r){
   v.copy(point).project(eye)
   if(v.z>1||Math.hypot(v.x,v.y)>.94)return
   ctx.beginPath();ctx.arc((v.x+1)/2*mini.width,(1-v.y)/2*mini.height,r,0,Math.PI*2)
   ctx.fillStyle=color;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#0b1a33';ctx.stroke()
  }
  for(const a of actors[g.zone])if(a.npc&&a.root.visible)dot(a.root.position,'#ffda6a',9)
  if(StarStore.d.opts.dots!==false)for(const a of hidden)dot(a.root.position,'#f75d54',5)
  for(const gate of gates[g.zone])dot(gate.position,'#47ffee',10)
  ctx.save();ctx.translate(mini.width/2,mini.height/2);ctx.rotate(yaw-hero.rotation.y)
  ctx.fillStyle='#fff';ctx.strokeStyle='#0b1a33';ctx.lineWidth=3
  ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(11,12);ctx.lineTo(0,5);ctx.lineTo(-11,12);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()
 }
 // 選單地圖的底圖：正上方拍一張實景，同一範圍只拍一次。
 const shots=new Map()
 world.mapShot=(x,z,sx,sz)=>{
  const key=[g.zone,x,z,sx,sz].map(Math.round).join()
  if(shots.has(key))return shots.get(key)
  const {renderer}=world,ratio=renderer.getPixelRatio(),el=renderer.domElement
  const h=Math.min(el.height,Math.round(el.width*.55)),w=el.width
  // zoom 放大，讓遠景分級模型仍用精細版。
  const zoom=24,top=new T.OrthographicCamera(-sx*zoom/2,sx*zoom/2,sz*zoom/2,-sz*zoom/2,1,900)
  top.zoom=zoom;top.position.set(x+sx/2,320,z+sz/2);top.up.set(0,0,-1);top.lookAt(x+sx/2,0,z+sz/2);top.updateProjectionMatrix();top.updateMatrixWorld()
  const fog=scene.fog?.density,hidden=actors[g.zone].filter(a=>a.root.visible),was=hero.visible
  if(scene.fog)scene.fog.density=.00001
  for(const a of hidden)a.root.visible=false
  hero.visible=false
  renderer.getViewport(corner)
  renderer.setViewport(0,0,w/ratio,h/ratio);renderer.setScissor(0,0,w/ratio,h/ratio);renderer.setScissorTest(true)
  renderer.render(scene,top)
  const shot=document.createElement('canvas');shot.width=w;shot.height=h
  shot.getContext('2d').drawImage(el,0,el.height-h,w,h,0,0,w,h)
  renderer.setScissorTest(false);renderer.setViewport(corner)
  for(const a of hidden)a.root.visible=true
  hero.visible=was
  if(scene.fog)scene.fog.density=fog
  shots.set(key,shot);return shot
 }
 world.openMap=open
 document.getElementById('radar').onclick=open
})()
