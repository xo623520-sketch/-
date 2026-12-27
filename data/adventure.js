'use strict'
// 單機試煉的數值僅供驗證操作，所有金幣皆為本輪試用。
function adventure({scene,hero,arms,body,village,villageRoot,camera,travel,stop,sky}){
 const T=THREE,$=id=>document.getElementById(id)
 const grove=wildZone(false),arena=wildZone(true)
 const zones=[{zone:villageRoot,solids:village.solids},grove,arena]
 const names=['新手村','櫻花林','雷霆祭壇']
 const actors=[[],[],[]],p=hero.position
 let area=0,gold=50000,hp=100,target=null,menu=null,slot=false,equipped=false,cd=0,wind=0,hit=null,skill=false,skillCD=0,boss=null,timer=0,stage=0,notice=0,guard=0
 const banner=$('guide'),dialog=$('talk'),buttons=$('actions')
 function msg(s,t=3){banner.textContent=s;notice=t}
 function actor(id,name,x,z,life){
  const a=Figures.actor(zones[id].zone,name,x,z)
  Object.assign(a,{hp:life,max:life,cool:1.5,home:a.root.position.clone()})
  actors[id].push(a);return a
 }
 grove.zone.visible=arena.zone.visible=false;scene.add(grove.zone,arena.zone)
 actor(0,'傳送師',2.6,4.4);actor(0,'武器商人',-2.65,4.7)
 actor(1,'櫻花史萊姆',0,2,65);actor(1,'櫻花花妖精',-4,-2,85);actor(1,'櫻樹精',1,-5,140);actor(1,'櫻花蜜蜂',5,-1,70)
 actor(2,'世界BOSS報名員',-2.1,5)
 const ring=new T.Mesh(new T.RingGeometry(.87,1,64),new T.MeshBasicMaterial({color:0xffd079,side:T.DoubleSide}))
 ring.rotation.x=-Math.PI/2;scene.add(ring)
 const warning=new T.Mesh(new T.CircleGeometry(1,64),new T.MeshBasicMaterial({color:0xff2146,transparent:true,opacity:.51,depthWrite:false,side:T.DoubleSide}))
 warning.rotation.x=-Math.PI/2;scene.add(warning);warning.visible=false
 const arc=new T.Mesh(new T.RingGeometry(1.15,1.76,48,1,.15,2.8),new T.MeshBasicMaterial({color:0xffdb7b,transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending}))
 arc.rotation.x=-Math.PI/2;arc.position.y=1.05;hero.add(arc)
 const shield=new T.Mesh(new T.IcosahedronGeometry(3.26,1),new T.MeshBasicMaterial({color:0x57c9ff,wireframe:true,transparent:true,opacity:.37}))
 const wave=new T.Mesh(new T.TorusGeometry(1,.039,6,64),new T.MeshBasicMaterial({color:0x85dfff,transparent:true,blending:T.AdditiveBlending}))
 wave.rotation.x=-Math.PI/2
 const chain=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:24},()=>new T.Vector3())),new T.LineBasicMaterial({color:0xb0efff}))
 scene.add(shield,wave,chain)
 let burst=0,kind=-1
 const flash=new T.PointLight(0x55ccff,0,9);scene.add(flash)
 const bolt=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:19},(_,i)=>new T.Vector3(i%2?.42:-.12,i*.65,Math.sin(i)*.37))),new T.LineBasicMaterial({color:0xc1faff}))
 scene.add(bolt);bolt.visible=false
 function close(){dialog.hidden=true;menu=null}
 function panel(title,text,options){
  stop();dialog.hidden=false;$('speaker').textContent=title;$('line').textContent=text;buttons.replaceChildren()
  for(const [name,action] of options){
   const b=document.createElement('button');b.textContent=name;b.onclick=()=>{close();action()};buttons.append(b)
  }
 }
 $('cancel').onclick=close
 function pay(n){if(gold<n){msg('試用金幣不足，重新載入可重設試煉');return false}gold-=n;return true}
 function enter(id){
  close();area=id;stop();target=hit=null;wind=0;timer=guard=burst=flash.intensity=0;warning.visible=ring.visible=false
  zones.forEach(({zone},i)=>zone.visible=i===area)
  scene.fog.color.setHex([0xe4b9a0,0xeac7c7,0x424366][area])
  sky.material.uniforms.storm.value=area===2?1:0
  document.querySelector('h1').textContent=names[area]
  $('back').hidden=!area;$('strike').hidden=$('skill').hidden=!area
  travel();hero.rotation.y=0;hp=100
  if(area===1)for(const a of actors[1]){a.hp=a.max;a.root.visible=true;a.root.position.copy(a.home);a.cool=1.5}
  if(area===0&&boss){boss.root.visible=false;boss.hp=0;boss=null}
  msg(['靠近武器商人領裝，或找傳送師出發','點怪物選取，靠近後按攻擊','單機試煉 · 請找報名員'][area])
 }
 function interact(a){
  if(!a)return
  if(!a.npc){stop();target=a;msg(a.type+' · 靠近後攻擊');return}
  if(p.distanceTo(a.root.position)>3.65){msg('請再靠近'+a.type);return}
  menu=a
  if(a.type==='傳送師')panel(a.type,'每次傳送 5,000 金幣。試用金幣與裝備重載後重設。',[
    ['櫻花林',()=>{if(pay(5000))enter(1)}],['世界 BOSS 地圖',()=>{if(pay(5000))enter(2)}]])
  if(a.type==='武器商人')panel(a.type,slot?'長劍已領取，請在裝備欄切換。':'騎士 Lv.5 初測 · 領取新手長劍。',slot?[]:[['領取並裝備',()=>{slot=equipped=true;msg('新手長劍已裝備 · 試煉傷害提升')} ]])
  if(a.type==='世界BOSS報名員')panel(a.type,boss?'本場已報名。':'測試專用 · 立即報名 25,000 金幣。正式規劃每日 20:00 開放。',boss?[]:[['確認報名',()=>{
    if(boss||!pay(25000))return
    boss=actors[2][1]||actor(2,'雷霆泰坦',0,-3,420)
    boss.root.visible=true;boss.hp=boss.max;boss.root.position.copy(boss.home)
    boss.cool=2;stage=0;target=boss;msg('雷霆泰坦 · 避開紅色區域')
  }]])
 }
 $('gear').onclick=()=>panel('騎士裝備',slot?'試用裝備，重載時重設。Lv.5 新手長劍 · '+(equipped?'已裝備':'已卸下')+'。僅改試煉攻擊力，造型不變。':'先找村莊的武器商人領取新手長劍。',slot?[[equipped?'卸下':'裝備',()=>{equipped=!equipped;msg(equipped?'已裝備':'已卸下')}]]:[])
 $('back').onclick=()=>enter(0)
 function near(npc){
  return actors[area].filter(a=>a.root.visible&&a.npc===npc).sort((a,b)=>p.distanceToSquared(a.root.position)-p.distanceToSquared(b.root.position))[0]
 }
 $('use').onclick=()=>interact(near(true))
 function attack(big){
  if(!area||cd>0||big&&skillCD>0||!dialog.hidden)return
  const a=target?.root.visible?target:near(false)
  if(!a){msg('目前沒有目標');return}
  target=a
  if(p.distanceTo(a.root.position)>(a.titan?3.55:2.85)){msg('距離太遠，請靠近目標');return}
  stop();skill=big;if(big)skillCD=3.5
  hit=a;wind=.5;cd=.62;hero.rotation.y=Math.atan2(p.x-a.root.position.x,p.z-a.root.position.z)
 }
 $('strike').onclick=()=>attack(false);$('skill').onclick=()=>attack(true)
 window.addEventListener('keydown',e=>{
  if(e.repeat)return
  if(e.code==='Escape')close()
  if(e.code==='KeyE'&&dialog.hidden)interact(near(true))
  if(e.code==='Space')attack(false)
  if(e.code==='KeyQ')attack(true)
 })
 function hurt(n){hp=Math.max(0,hp-n);$('hurt').style.opacity='.6';msg('受到 '+n+' 點傷害',.8)}
 function tick(dt,t){
  cd-=dt;skillCD-=dt;notice-=dt;guard-=dt
  $('hurt').style.opacity=Math.max(0,Number($('hurt').style.opacity)-dt*2)
  $('skill').textContent=skillCD>0?skillCD.toFixed(1):'重擊斬'
  $('strike').disabled=cd>0;$('skill').disabled=skillCD>0||cd>0
  arc.visible=wind>0;flash.intensity=Math.max(0,flash.intensity-dt*125);burst-=dt
  bolt.visible=burst>0&&kind===0
  wave.visible=burst>0&&kind===2
  chain.visible=burst>0&&kind===1
  shield.visible=!!boss?.root.visible&&guard>0
  if(shield.visible){shield.position.copy(boss.root.position);shield.position.y=2.44;shield.rotation.y=t}
  if(wave.visible){wave.position.copy(warning.position);wave.scale.setScalar(.1+4.5*(1-burst/.44));wave.material.opacity=burst/.44}
  if(chain.visible){
   const start=boss.root.position,end=warning.position,buf=chain.geometry.attributes.position
   for(let i=0;i<24;i++){
    const u=i/23
    buf.setXYZ(i,start.x*(1-u)+end.x*u+Math.sin(i*9+t*38)*.26,3.1*(1-u)+Math.sin(i*12+t*41)*.32,start.z*(1-u)+end.z*u)
   }
   buf.needsUpdate=true;chain.frustumCulled=false
  }
  if(wind>0){
   wind=Math.max(0,wind-dt)
   const u=1-wind*2
   body.rotation.y=Math.sin(u*6.283)*.54;arms[1].rotation.x=1.85*Math.sin(u*3.14)
   arms[1].rotation.z=-.91*Math.sin(u*6.28)
   arc.rotation.z=u*2-1;arc.material.opacity=Math.sin(u*Math.PI)*.85
   arc.scale.setScalar(skill?1.55:1);arc.material.color.setHex(skill?0xff7235:0xffe3a0)
   if(hit&&wind<=.24){
    const a=hit;hit=null
    if(p.distanceTo(a.root.position)<(a.titan?3.9:3)){
     const amount=Math.round((equipped?33:22)*(skill?2.2:1)*(a.titan&&guard>0?.35:1))
     a.hp=Math.max(0,a.hp-amount);a.hit=.25;msg(a.type+'　−'+amount,.72)
     if(!a.hp){a.root.visible=false;target=null;warning.visible=false;timer=0;msg(a.type+' 已擊敗',2)}
    }
   }
   if(!wind){body.rotation.y=0;arms[1].rotation.z=0}
  }
  for(const a of actors[area]){
   if(!a.root.visible)continue
   a.animate(t,dt)
   const q=a.root.position,d=p.distanceTo(q)
   a.root.rotation.y=Math.atan2(p.x-q.x,p.z-q.z)
   if(a.npc)continue
   if(a.titan){
    a.cool-=dt
    if(timer>0){
     timer-=dt
     if(timer<=0){
      warning.visible=false;flash.position.copy(warning.position);flash.position.y=2.5;flash.intensity=46
      bolt.position.copy(warning.position);a.attack=1;kind=stage;burst=.44
      if(p.distanceTo(warning.position)<warning.scale.x)hurt([18,21,24][stage])
      stage=(stage+1)%4;a.cool=1.75
     }
    }else if(a.cool<=0){
     if(stage===3){guard=2;stage=0;a.cool=2.3;msg('雷電護盾 · 減傷',2)}
     else{
      timer=1.65;warning.visible=true;warning.position.copy(stage===2?q:p);warning.position.y=.11
      warning.scale.setScalar([1.9,2.6,4.6][stage]);msg(['天雷擊','連鎖閃電','雷霆震波'][stage]+' · 快離開紅圈',1.6)
     }
    }
   }else if(d<5){
    a.cool-=dt
    if(d>1.6){const v=Math.min(1,dt*1.15/d);q.lerp(p,v)}else if(d<.84){if(d<.001)q.x+=.02;else q.lerp(p,-Math.min(.84-d,dt*2)/d)}
    else if(a.cool<=0){a.attack=1;hurt(8);a.cool=1.9}
   }
  }
  if(hp<=0){enter(0);msg('試煉結束 · 已返回村莊')}
  const n=near(true),closeBy=n&&p.distanceTo(n.root.position)<3.65
  $('use').hidden=!closeBy
  if(closeBy)$('use').textContent=n.type
  if(notice<=0&&guard<=0)banner.textContent=area?'點選怪物　·　空白鍵攻擊　·　Q 重擊':'左側領取長劍　·　右側傳送出發'
  $('status').textContent='騎士 Lv.5　HP '+hp+'　◈ '+gold.toLocaleString()
  $('enemy').hidden=!target
  ring.visible=!!target
  if(target){ring.position.copy(target.root.position);ring.position.y=.105;ring.scale.setScalar(target.titan?2:1)
   $('enemy').textContent=target.type+'　'+target.hp+' / '+target.max}
 }
 function select(ray){
  const pick=ray.intersectObjects(actors[area].filter(a=>a.root.visible).map(a=>a.root),true)[0]
  if(!pick)return false
  let o=pick.object
  while(o&&!o.userData.actor)o=o.parent
  if(o)interact(o.userData.actor)
  return true
 }
 return {tick,select,get zone(){return area},get solids(){return zones[area].solids},get target(){return target},get hp(){return hp},get gold(){return gold},actors}
}
