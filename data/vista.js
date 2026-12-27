'use strict'
// 以單一觀測點標定原畫。正前方為 -Z，地表 Y=-3.3，物件依各自的接地位置估深。
async function openVista(){
 const T=THREE,$=id=>document.getElementById(id),clamp=T.MathUtils.clamp
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(2*Math.atan(576/1350)*180/Math.PI,16/9,.1,150)
 const cv=renderer.domElement
 cv.setAttribute('aria-label','新手村，拖曳探索，滾輪或雙指縮放，點一下隱藏選單')
 document.body.prepend(cv)
 const resize=()=>{
  const w=Math.min(innerWidth,innerHeight*16/9),h=w*9/16
  renderer.setPixelRatio(Math.min(devicePixelRatio,2560/w,2))
  renderer.setSize(w,h);cv.style.left=(innerWidth-w)/2+'px';cv.style.top=(innerHeight-h)/2+'px'
 }
 resize();addEventListener('resize',resize)
 const tex=await new T.TextureLoader().loadAsync(villageMaterial)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 const shape=(...v)=>(x,y)=>{
  let b=false
  for(let j=0,k=v.length-2;j<v.length;k=j,j+=2)
   if((v[k+1]>y)!==(v[j+1]>y)&&x<(v[j]-v[k])*(y-v[k+1])/(v[j+1]-v[k+1])+v[k])b=!b
  return b
 }
 const canopy=shape(0,0,765,0,841,102,785,172,877,301,799,285,731,407,650,337,455,399,312,545,0,590)
 const inn=shape(0,0,107,0,184,146,396,230,258,357,259,449,426,457,599,596,564,851,354,944,0,1008)
 const shop=shape(391,460,499,336,666,356,706,325,692,367,775,519,732,544,739,795,399,836)
 const tent=shape(610,653,736,630,825,675,854,846,651,941,596,828)
 const garden=shape(0,763,173,790,298,846,415,906,460,1026,0,1152)
 const rim=shape(1076,1152,1169,985,1270,948,1310,902,1357,933,1623,861,1736,832,1700,905,1586,942,1476,1152)
 const bridge=shape(1600,894,1803,778,2048,788,2048,893,1960,873,1870,867,1801,903,1730,988,1611,1002)
 const tree=shape(891,535,1042,441,1135,467,1192,567,1124,676,1037,711,922,622)
 const stone=shape(1841,515,1954,406,2048,396,2048,834,1897,793,1882,646)
 const road=y=>4455/Math.max(54,y-480)
 function depth(x,y){
  const r=Math.abs(x-1322)
  if(garden(x,y))return 6.65+(x/460)*1.15
  if(inn(x,y))return 7.7+.007*x
  if(tent(x,y))return 10.4+.002*(x-706)
  if(shop(x,y))return 12.1+.002*(x-500)
  if(canopy(x,y))return 10.4+x*.004
  if(rim(x,y))return road(944+(1500-x)*.28)
  if(bridge(x,y))return 10.8+(x-1800)*.003
  if(x>1530&&y>839)return 5900/(y-480)
  if(((x-1334)/307)**2+((y-784)/70)**2<1)return Math.min(road(y),road(777+67*Math.sqrt(Math.max(0,1-(r/310)**2))))
  const radius=y<480?38:y<588?76:y<660?133:166
  if(y>354&&y<775&&r<radius)return 16.4-radius/90*Math.sqrt(1-(r/radius)**2)
  if(x>967&&x<1032&&y>554&&y<796)return 14.1
  if(tree(x,y))return 20
  if(stone(x,y))return 17
  if(y>706)return road(y)
  if(y>620)return Math.min(road(y),25)
  if(y>423)return 30+Math.sin(x/112)*4
  return y>293?54:88
 }
 const project=(x,y,d)=>[(x-1024)*d/1350,(480-y)*d/1350,-d]
 // 網格在不連續輪廓處加密。材質依原攝影機齊次座標投影，避免斜面接縫。
 const geom=new T.PlaneGeometry(1,1,512,288),a=geom.attributes.position
 for(let i=0;i<a.count;i++){
  const x=(i%513)*4,y=Math.floor(i/513)*4
  a.setXYZ(i,...project(x,y,depth(x,y)))
 }
 const clock={value:0}
 const material=new T.ShaderMaterial({
 uniforms:{paint:{value:tex},time:clock},side:T.DoubleSide,
 vertexShader:`varying vec3 world;
 void main(){world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D paint;uniform float time;varying vec3 world;
 float pool(vec2 p,vec2 c,vec2 r){return 1.-smoothstep(.75,1.,length((p-c)/r));}
 void main(){
 vec2 p=vec2(1024.,480.)+1350.*vec2(world.x,-world.y)/(-world.z);
 float basin=pool(p,vec2(1330.,780.),vec2(282.,44.));
 float river=pool(p,vec2(1840.,1120.),vec2(249.,141.))+pool(p,vec2(1886.,997.),vec2(92.,96.));
 float water=max(river,basin);
 vec3 c=texture2D(paint,vec2(p.x/2048.,1.-p.y/1152.)).rgb;
 float shine=sin(p.y*.54+time*3.+sin(p.x*.047+time))+sin(.061*p.x+p.y*.29-time*2.2);
 c+=vec3(.13,.16,.18)*water*pow(max(0.,shine*.5),6.)*(.45+c.b);
 float warm=pool(p,vec2(482.,680.),vec2(95.,98.))+pool(p,vec2(1002.,589.),vec2(50.,77.))+pool(p,vec2(1291.,925.),vec2(64.,56.))+pool(p,vec2(206.,623.),vec2(75.,89.));
 c+=warm*vec3(.13,.058,.009)*(.66+.14*sin(time*4.6+p.x*.01)+.12*sin(time*7.));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`})
 scene.add(new T.Mesh(geom,material))
 let seed=99
 function random(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
 // 噴泉分三層，拋射水滴及瀑布的加速落水。
 const drops=[]
 function flow(x,y,endX,endY,arc,count,d){
  for(let i=0;i<count;i++)drops.push([x+random()*7,y,endX+random()*13-6,endY,arc,random(),d])
 }
 for(const [x,y,u,v,h,n,d] of [[1309,372,1267,497,45,38,14.5],[1321,370,1360,502,52,40,14.5],[1256,504,1242,591,13,42,14],[1353,502,1364,596,8,30,14],[1371,505,1387,591,20,37,14],[1190,605,1172,757,10,61,13.8],[1238,604,1230,740,3,60,13.5],[1410,599,1427,744,10,52,13.6],[1433,602,1450,752,18,55,13.8],[1152,678,1115,765,49,38,13.2],[1490,676,1531,779,48,52,13.2],[1600,982,1667,1083,13,74,8.6],[1860,879,1888,958,3,52,10.2]])flow(x,y,u,v,h,n,d)
 const waterGeo=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(drops.length*3),3)
 waterGeo.setAttribute('position',xyz)
 const stream=new T.Points(waterGeo,new T.PointsMaterial({color:0xd6edff,size:1.55,sizeAttenuation:false,opacity:.34,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 stream.frustumCulled=false;scene.add(stream)
 const petals=new T.InstancedMesh(new T.SphereGeometry(1,7,4),new T.MeshBasicMaterial({color:0xffb9cb,side:T.DoubleSide,transparent:true,opacity:.78,depthWrite:false}),105)
 petals.frustumCulled=false;scene.add(petals)
 const seeds=Array.from({length:petals.count},()=>[random()*2030,random()*1250,5+random()*10,random()*5])
 const dummy=new T.Object3D()
 function animate(t){
  clock.value=t
  drops.forEach(([x,y,u,v,h,s,d],i)=>{
   const a=(s+t*(.92+15/(v-y)))%1
   xyz.setXYZ(i,...project(x+(u-x)*a,y+(v-y)*a*a-4*h*a*(1-a),d))
  })
  xyz.needsUpdate=true
  seeds.forEach(([x,y,d,w],i)=>{
   dummy.position.set(...project((x+Math.sin(t*.9+w)*32+t*20)%2110-33,(y+t*(37+w*7))%1250-52,d))
   dummy.rotation.set(w+t*1.25,t*.48+w,t*.76+w)
   dummy.scale.set(.019,.004,.033);dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix)
  })
  petals.instanceMatrix.needsUpdate=true
 }

 const points=[[1024,576,1.055,0],[574,664,1.93,-.14],[1312,588,1.82,.14],[1562,836,2.24,.19]]
 const current=points[0].slice(),goal=current.slice()
 let auto=false,live=true,time=0,last=performance.now(),elapsed=0,delay,press=null,pinch=0,dirty=true
 function wake(){
  document.body.classList.remove('quiet');clearTimeout(delay)
  delay=setTimeout(()=>{if(!document.querySelector('nav:hover')&&!document.querySelector('button:focus-visible'))document.body.classList.add('quiet')},4600)
 }
 const buttons=[...document.querySelectorAll('[data-id]')]
 function select(i){
  points[i].forEach((a,j)=>goal[j]=a)
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 }
 function cruise(on){auto=on;elapsed=0;$('auto').setAttribute('aria-pressed',on)}
 function manual(){
  cruise(false);buttons.forEach(b=>b.setAttribute('aria-pressed',false))
  goal[2]=clamp(goal[2],1.055,2.85)
  const w=1024/goal[2]+43,h=576/goal[2]+19
  goal[0]=clamp(goal[0],w,2048-w);goal[1]=clamp(goal[1],h,1152-h)
  goal[3]=clamp((goal[0]-1024)*.00035,-.18,.18)
 }
 buttons.forEach((b,i)=>b.onclick=()=>{cruise(false);select(i)})
 $('auto').onclick=()=>cruise(!auto)
 $('motion').onclick=()=>{live=!live;$('motion').setAttribute('aria-pressed',live)}
 $('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{document.body.classList.add('quiet')}
 }
 document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'退出全螢幕':'全螢幕'})
 if(!document.fullscreenEnabled)$('full').hidden=true
 const fingers=new Map()
 function length(){const [a,b]=fingers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
 cv.onpointerdown=e=>{
  cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY])
  press={x:e.clientX,y:e.clientY,start:goal.slice(),moved:false,hidden:document.body.classList.contains('quiet')}
  if(fingers.size===2)pinch=length()
 }
 cv.onpointermove=e=>{
  if(!press||!fingers.has(e.pointerId))return
  fingers.set(e.pointerId,[e.clientX,e.clientY])
  const x=e.clientX-press.x,y=e.clientY-press.y
  if(fingers.size>=2){goal[2]=press.start[2]*length()/Math.max(1,pinch)}
  else{
   if(Math.hypot(x,y)<4)return
   const k=2048/cv.clientWidth/press.start[2]
   goal[0]=press.start[0]-x*k;goal[1]=press.start[1]-y*k
  }
  press.moved=true;manual()
 }
 cv.onpointerup=e=>{
  if(press&&!press.moved&&fingers.size===1){
   if(press.hidden)wake();else document.body.classList.add('quiet')
  }
  fingers.delete(e.pointerId);press=null
 }
 cv.onpointercancel=()=>{fingers.clear();press=null}
 cv.onwheel=e=>{e.preventDefault();goal[2]*=Math.exp(-e.deltaY*.001);manual();wake()}
 cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!press&&document.body.classList.contains('quiet'))wake()})
 document.querySelector('nav').addEventListener('click',wake)
 window.addEventListener('keydown',e=>{wake();if(e.key==='Escape'||e.key==='0'){cruise(false);select(0)}})
 function frame(now){
  const dt=clamp((now-last)*.001,0,.08);last=now
  if(live){time+=dt;animate(time);dirty=true}
  if(auto){
   elapsed+=dt
   const idx=Math.floor(elapsed/7)%4,u=(elapsed%7)/7,k=u*u*(3-2*u)
   for(let j=0;j<4;j++)goal[j]=points[idx][j]*(1-k)+points[(idx+1)%4][j]*k
  }
  for(let i=0;i<4;i++){
   const gap=goal[i]-current[i]
   if(Math.abs(gap)>.00001){current[i]+=gap*(1-Math.exp(-dt*6));dirty=true}
  }
  if(dirty){
   const [x,y,zoom,side]=current,w=2048/zoom,h=1152/zoom
   camera.position.set(side,.02*Math.sin(time*.49),0)
   camera.setViewOffset(2048,1152,x-w/2,96+y-h/2,w,h)
   renderer.render(scene,camera);dirty=false
  }
  requestAnimationFrame(frame)
 }
 window.addEventListener('resize',()=>dirty=true)
 animate(0);frame(last);wake();$('load').hidden=true
 window.vista={renderer,scene,camera,current,goal,tex,get time(){return time}}
}
openVista().catch(e=>{document.getElementById('load').textContent='載入未完成，請確認瀏覽器支援 WebGL。';console.error(e)})
