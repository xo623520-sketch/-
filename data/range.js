'use strict'
function landExtent(id){return id===0?[-441,-162,882,765]:id===2?[-207,-207,414,414]:[-468,-468,936,936]}
function populateField(id,zone,types,actor){
 const homes=[]
 const usable=(x,z)=>Math.hypot(x,z)<453&&Math.hypot(x,z-6.2)>=8&&!zone.solids.some(b=>Math.abs(x-b.x)<b.w+1.2&&Math.abs(z-b.z)<b.d+1.2)&&homes.every(h=>Math.hypot(h.x-x,h.z-z)>9)
 for(let i=0;i<44;i++){
  let x,z
  for(let k=0;k<400;k++){
   const angle=i*2.39996+k*.339+id*.29,r=k>80?15+(k*13%425):i<4?10+k*.17:Math.sqrt((i-3)/41)*438+Math.sin(k*2.7)*7
   x=i<4&&k===0?[0,-11,1,11][i]:Math.sin(angle)*r
   z=i<4&&k===0?[-2.4,6.2,16.4,-12][i]:Math.cos(angle)*r
   if(usable(x,z))break
  }
  if(!usable(x,z))throw Error('野外出生位置不足 '+id)
  const a=actor(id,types[i%4],x,z,Azure.monster(types[i%4],i%4))
  a.lv=StarStore.maps[id]+i%4
  homes.push(a.home)
 }
}
function petModel(parent,kind){
 const {group,part}=Figures,pet=group(parent),rabbit=kind===3,cat=kind===1
 const c=[0x91bed4,0x343248,0xba7649,0xffeee5,0x412b27,0xf48ca8][kind]
 pet.scale.setScalar(rabbit?.34:.82)
 pet.userData.feet=[]
 part(pet,c,0,.38,0,.29,.27,.49)
 part(pet,c,0,.62,.36,.29,.29,.27)
 for(const s of [-1,1]){
  part(pet,c,s*.16,rabbit?1:.85,.33,.09,rabbit?.35:.13,.08,undefined,-s*.24)
  part(pet,cat?0xffc348:0x162634,s*.12,.67,.588,.042,.041,.038)
  for(const z of [-.3,.27]){
   const joint=group(pet,s*.14,.31,z)
   part(joint,c,0,-.14,0,.089,.17,.102)
   part(joint,c,0,-.24,.05,.098,.065,.14)
   pet.userData.feet.push(joint)
  }
 }
 part(pet,0xf3d8b5,0,.52,.59,.13,.085,.1)
 part(pet,c,0,.57,-.44,.113,cat?.39:.18,.117)
 return pet
}
function petStride(pet,dt){
 const u=pet.userData,q=pet.position
 const step=Math.hypot(q.x-(u.x??q.x),q.z-(u.z??q.z))
 u.x=q.x;u.z=q.z;u.phase=((u.phase||0)+step*6)%(Math.PI*2)
 u.speed=(u.speed||0)+((step>.001?1:0)-(u.speed||0))*(1-Math.exp(-15*dt))
 const rabbit=pet.scale.x<.5
 u.feet.forEach((foot,i)=>{foot.rotation.x=u.speed*.68*Math.sin(u.phase+Math.PI*(rabbit?i%2:+(i===1||i===2)))})
 pet.rotation.x=Math.cos(u.phase)*u.speed*(rabbit?.21:.045)
 q.y=Math.max(q.y,u.speed*Math.abs(Math.sin(u.phase))*(rabbit?.105:.038))
}
function markerLayer(camera,hero){
 const v=new THREE.Vector3(),nodes=new Map(),rects=[]
 let labelBox,radar
 const popups=new Set()
 function collides(x,y,w,h,r){return x+w+5>r.left&&x-w-5<r.right&&y>r.top-5&&y-h<r.bottom+5}
 function label(a,text,active){
  let n=nodes.get(a)
  if(!n){n=document.createElement('span');n.className='worldtag';document.body.append(n);nodes.set(a,n)}
  n.hidden=!active
  if(!active)return
  v.copy(a.root.position);v.y=a.pet?(a.kind===3?.64:1.3):a.npc?2.36:2.94;v.project(camera)
  if(v.z>=1||v.z< -1||Math.abs(v.x)>.96||Math.abs(v.y)>(a.npc?1:.82)){n.hidden=true;return}
  n.textContent=text
  n.classList.toggle('villager',a.npc===true)
  const x=(1+v.x)*innerWidth/2,w=Math.max(...text.split('\n').map(t=>t.length))*6.5
  let y=(1-v.y)*innerHeight/2
  const label=labelBox??=document.getElementById('heroName').getBoundingClientRect()
  const anchor=y
  if(a.npc)y=Math.max(y,36)
  while(collides(x,y,w,a.npc?38:21,radar)||(x+w>label.left-6&&x-w<label.right+6&&y>label.top-5&&y-19<label.bottom+5)||rects.some(r=>Math.abs(x-r.x)<r.w+w+4&&Math.abs(y-r.y)<(a.npc?38:21)))y-=a.npc?38:21
  n.style.setProperty('--leader',(anchor-y)+'px')
  if(y<(a.npc?33:45)||y>innerHeight-90||x<160&&y<150||x>innerWidth-110&&y<190){n.hidden=true;return}
  rects.push({x,y,w});n.style.left=x+'px';n.style.top=y+'px'
  n.style.color=a.npc?'#ffe7a2':a.pet?'#a8f7d1':'#ffd3c8'
 }
 function popup(a,text,color){
  v.copy(a.position);v.y=1.7;v.project(camera)
  if(v.z>1)return
  const n=document.createElement('b');n.className='worldtag rising';n.textContent=text
  n.style.color=color;document.body.append(n)
  const w=n.offsetWidth/2,h=n.offsetHeight+56
  const obstacles=[...document.querySelectorAll('#heroName,#radar,#enemy,#tracker,.worldtag:not(.rising)')].filter(el=>el.offsetWidth).map(el=>el.getBoundingClientRect())
  for(const other of popups)obstacles.push(other)
  const x0=(1+v.x)*innerWidth/2,y0=(1-v.y)*innerHeight/2
  for(const dy of [0,-44,48,-88,92])for(const dx of [0,65,-65,130,-130,200,-200]){
   const x=Math.max(w+5,Math.min(innerWidth-w-5,x0+dx)),y=Math.max(h+6,Math.min(innerHeight-65,y0+dy))
   if(obstacles.some(r=>collides(x,y,w,h,r)))continue
   n.style.left=x+'px';n.style.top=y+'px'
   const rect={left:x-w,right:x+w,top:y-h,bottom:y,node:n}
   popups.add(rect);setTimeout(()=>{popups.delete(rect);n.remove()},900);return
  }
  n.remove()
 }
 function pickLabel(x,y){
  for(const [actor,n] of nodes){
   if(n.hidden||!actor.root.visible)continue
   const r=n.getBoundingClientRect()
   if(x>=r.left-4&&x<=r.right+4&&y>=r.top-4&&y<=r.bottom+4)return actor
  }
 }
 return {label,popup,pickLabel,begin(){rects.length=0;labelBox=null;radar=document.getElementById('radar').getBoundingClientRect()},reset(){for(const a of popups)a.node.remove();popups.clear();for(const n of nodes.values())n.hidden=true}}
}
