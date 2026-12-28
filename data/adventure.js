'use strict'
// TODO 待拍板：試用資金、戰鬥數值、出生間隔、保護時間、報名截止時間。試煉道具不影響正式存檔。
function adventure({scene,hero,arms,body,village,villageRoot,travel,stop,sky,free,outfit}){
 const T=THREE,$=id=>document.getElementById(id),p=hero.position
 const names=['新手村','櫻花林','深海祭壇','草原','沙漠','雪原','洞窟','魔王城']
 const groups=[[],['櫻花史萊姆','櫻花花妖精','櫻樹精','櫻花蜜蜂'],['深海海妖王'],
  ['翡翠鹿靈','草原野牛','草原獅王','哥布林酋長'],['沙漠毒蠍','沙蟲','沙漠巨人','沙漠盜墓者'],
  ['雪原雪狼','雪女','冰原巨熊','冰晶狐'],['森林蜘蛛','毒蘑菇怪','洞窟蝙蝠','水晶蜥蜴'],
  ['魔族小惡魔','魔族士兵','亡靈法師','死亡騎士']]
 const zones=names.map((n,i)=>i?wildZone(i):{zone:villageRoot,solids:village.solids})
 const actors=names.map(()=>[])
 let area=0,gold=50000,hp=100,mp=100,target=null,slot=false,equipped=false,cd=0,wind=0,hit=null,skill=false,skillCD=0
 let timer=0,stage=0,notice=0,guard=0,safe=0,job=0,female=false,rooted=0,guardCD=0,range=0
 const banner=$('guide'),dialog=$('talk'),buttons=$('actions')
 function msg(s,t=3){banner.textContent=s;notice=t}
 function actor(id,name,x,z,life){
  const a=Figures.actor(zones[id].zone,name,x,z)
  Object.assign(a,{hp:life,max:life,cool:1.5,home:a.root.position.clone(),size:a.root.scale.x})
  if(!id)a.root.scale.setScalar(1.1)
  actors[id].push(a)
  return a
 }
 const npcs=['傳送師','武器商人','世界BOSS報名員','雜貨商人','守衛','村長']
 ;[[2.6,4.4],[-2.65,4.7],[4.4,1.7],[-4,1.9],[3.1,-4.1],[-3.2,-4.4]].forEach(([x,z],i)=>actor(0,npcs[i],x,z))
 zones.forEach(({zone},id)=>{
  if(!id)return
  zone.visible=false;scene.add(zone)
  groups[id].forEach((n,i)=>{
   const [x,z]=[[0,-2.4],[-4.6,-2],[1,-7],[5,-3]][i]
   actor(id,n,x,z,id===2?420:[65,85,140,70][i])
  })
 })

 const ring=new T.Mesh(new T.RingGeometry(.87,1,64),new T.MeshBasicMaterial({color:0xffd079,side:T.DoubleSide}))
 const warning=new T.Mesh(new T.CircleGeometry(1,64),new T.MeshBasicMaterial({color:0xff2146,transparent:true,opacity:.5,depthWrite:false,side:T.DoubleSide}))
 const arc=new T.Mesh(new T.RingGeometry(1.22,1.74,48,1,.23,2.68),new T.MeshBasicMaterial({color:0xffda85,transparent:true,side:T.DoubleSide,depthWrite:false}))
 const shot=new T.Mesh(new T.OctahedronGeometry(.15),new T.MeshBasicMaterial({color:0xffe6aa}))
 for(const m of [ring,warning,arc,shot]){m.visible=false;m.rotation.x=-Math.PI/2}
 scene.add(ring,warning,shot);hero.add(arc);arc.position.y=1.05
 const shield=mantle(hero)
 function close(){dialog.hidden=true;buttons.replaceChildren()}
 function panel(title,text,options=[]){
  stop();dialog.hidden=false;$('speaker').textContent=title;$('line').textContent=text;buttons.replaceChildren()
  for(const [name,action] of options){
   const b=document.createElement('button');b.textContent=name
   b.onclick=()=>{if(b.parentNode!==buttons)return;close();action()}
   buttons.append(b)
  }
 }
 $('cancel').onclick=close
 function enter(id){
  close();area=id;stop();target=hit=null;wind=timer=stage=rooted=0
  shot.visible=arc.visible=warning.visible=ring.visible=false
  zones.forEach(({zone},i)=>zone.visible=i===area)
  scene.fog.color.setHex([0xe4b9a0,0xeac7c7,0x294562,0xbcdeaa,0xffcca1,0xc3e5ff,0x3d3656,0x59343d][area])
  sky.material.uniforms.storm.value=[2,6,7].includes(area)?1:0
  document.querySelector('h1').textContent=names[area]
  $('back').hidden=$('strike').hidden=$('skill').hidden=$('defend').hidden=!area
  travel(id);hero.rotation.y=0;safe=id?2:0
  if(!id){hp=mp=100;guard=0;msg('回到村莊，生命與魔力已恢復');return}
  for(const a of actors[id]){
   a.hp=a.max;a.root.visible=true;a.root.position.copy(a.home);a.cool=1;a.attack=a.hit=a.swing=0
   a.root.scale.setScalar(a.titan?a.size:.01)
  }
  if(id===2)target=actors[2][0]
  msg(id===2?'深海海妖王 · 看地面紅圈閃避':'出生保護 2 秒 · 點選怪物再攻擊')
 }
 const open=()=>new Date().getHours()===20
 function confirm(id){
  const fee=id===2?25000:5000,action=id===2?'報名世界 BOSS':'傳送到'+names[id]
  panel('確認費用',action+'，費用 $'+fee+'，確定？目前金幣 '+gold.toLocaleString(),[
   ['確定',()=>{
    if(id===2&&!open()){msg('世界 BOSS 每晚 20:00 開放');return}
    if(gold<fee){msg('金幣不足');return}
    gold-=fee;enter(id)
   }],['取消',close]])
 }
 function interact(a){
  if(!a)return
  if(!a.npc){stop();target=a;msg(a.type+' · 選定目標');return}
  if(p.distanceTo(a.root.position)>3.65){msg('請再靠近'+a.type);return}
  switch(npcs.indexOf(a.type)){
   case 0:panel(a.type,'選擇目的地，確認後才扣款。',[1,3,4,5,6,7].map(i=>[names[i]+'　$5000',()=>confirm(i)]));break
   case 1:panel(a.type,slot?'已領取裝備。':'領取本職業試用裝備。',slot?[]:[['領取並裝備',()=>{slot=equipped=true;msg('已裝備新手'+loadout[job])}]]);break
   case 2:panel(a.type,'深海海妖王 · 每晚 20:00 開放，費用 $25000。',[['報名 $25000',()=>confirm(2)]]);break
   case 3:panel(a.type,'村莊安全區可以恢復生命與魔力。藥水商店待開放。');break
   case 4:panel(a.type,'面朝噴泉，右側為傳送師，沿路往北是世界 BOSS 報名員。');break
   case 5:help()
  }
 }
 function help(){panel('冒險指南','回到村莊，生命與魔力已恢復。野外不自動補滿。傳送每次 $5000，世界 BOSS 報名 $25000。鍵盤 E 交談、空白鍵攻擊、Q 技能、R 護盾。')}
 function choose(){
  if(area){help();return}
  panel('試玩角色',trialJobs[job]+' · '+(female?'女':'男')+'　切換時使用對應試用武器。',[
   ...trialJobs.map((name,i)=>[name,()=>{job=i;outfit(job,female);choose()}]),
   ['切換性別',()=>{female=!female;outfit(job,female);choose()}],['安全區與操作',help]])
 }
 $('job').onclick=choose
 $('gear').onclick=()=>panel(trialJobs[job]+'裝備',slot?'Lv.5 新手'+loadout[job]+' · '+(equipped?'已裝備':'已卸下'):'請向武器商人領取試用裝備。',slot?[[equipped?'卸下':'裝備',()=>{equipped=!equipped}]]:[])
 $('back').onclick=()=>confirm(0)
 function near(npc){
  return actors[area].filter(a=>a.root.visible&&a.npc===npc).sort((a,b)=>p.distanceToSquared(a.root.position)-p.distanceToSquared(b.root.position))[0]
 }
 $('use').onclick=()=>interact(near(true))
 function inRange(a,reach){
  return a.root.visible&&p.distanceTo(a.root.position)<=reach&&clearSegment(p,a.root.position,free)
 }
 function attack(big){
  if(!area||cd>0||big&&skillCD>0||!dialog.hidden)return
  const a=target?.root.visible?target:near(false)
  if(!a){msg('目前沒有目標');return}
  target=a;range=[1.74,7,1.55,6][job]+(a.titan?1.04:.38)
  if(!inRange(a,range)){msg('Miss · 太遠或有障礙物');return}
  if(big&&mp<10){msg('魔力不足');return}
  stop();skill=big;if(big){skillCD=3.5;mp-=10}
  hit=a;wind=.5;cd=.62;hero.rotation.y=Math.atan2(p.x-a.root.position.x,p.z-a.root.position.z)
 }
 function defend(){
  if(!area||guardCD>0||!dialog.hidden)return
  if(mp<12){msg('魔力不足');return}
  mp-=12;guard=4;guardCD=9;msg('試用護盾 · 4 秒內減傷')
 }
 $('strike').onclick=()=>attack(false);$('skill').onclick=()=>attack(true);$('defend').onclick=defend
 window.addEventListener('keydown',e=>{
  if(e.repeat)return
  if(e.code==='Escape')close()
  if(e.code==='KeyE'&&dialog.hidden)interact(near(true))
  if(e.code==='Space')attack(false)
  if(e.code==='KeyQ')attack(true)
  if(e.code==='KeyR')defend()
 })
 function hurt(n){
  if(safe>0)return
  if(guard>0)n=Math.ceil(n/2)
  hp=Math.max(0,hp-n);$('hurt').style.opacity='.6';msg('受到 '+n+' 點傷害',.8)
 }
 const moves=[['海嘯衝擊',3,18],['水牢束縛',2,21],['觸手拍擊',3.4,24],['海妖歌聲',5,17]]
 function kraken(a,dt){
  if(timer>0){
   timer-=dt
   if(timer>0)return
   warning.visible=false;a.attack=1
   if(Math.hypot(p.x-warning.position.x,p.z-warning.position.z)<=warning.scale.x){
    hurt(moves[stage][2]);if(stage===1)rooted=1
   }else msg('閃避成功',.9)
   stage=(stage+1)%4;a.cool=1.75
  }else if(a.cool<=0){
   timer=1.65;warning.visible=true;warning.position.copy(stage>=2?a.root.position:p);warning.position.y=.15
   warning.scale.setScalar(moves[stage][1]);msg(moves[stage][0]+' · 半徑 '+moves[stage][1]+' 公尺，離開紅圈',1.65)
  }
 }
 function tick(dt,t){
  if(!dialog.hidden)return
  cd-=dt;skillCD-=dt;notice-=dt;guard-=dt;guardCD-=dt;safe-=dt;rooted-=dt
  $('hurt').style.opacity=Math.max(0,Number($('hurt').style.opacity)-dt*2)
  $('skill').textContent=skillCD>0?skillCD.toFixed(1):strikes[job]
  $('defend').textContent=guardCD>0?guardCD.toFixed(1):'護盾'
  $('defend').disabled=guardCD>0;$('strike').disabled=cd>0;$('skill').disabled=skillCD>0||cd>0
  shield(guard>0,t)
  const ranged=job===1||job===3
  arc.visible=wind>0&&!ranged
  if(wind>0){
   wind=Math.max(0,wind-dt)
   const u=1-wind*2
   body.rotation.y=Math.sin(u*6.283)*.54;arms[1].rotation.x=(job===3?2.3:1.85)*Math.sin(u*3.14)
   arms[1].rotation.z=-.91*Math.sin(u*6.28)
   arc.rotation.z=u*1.2-.6;arc.material.opacity=Math.sin(u*Math.PI)*.85
   arc.scale.setScalar(job===2?.89:1)
   if(hit&&ranged){shot.visible=true;shot.position.copy(p).lerp(hit.root.position,Math.min(1,u*2));shot.position.y=1.24}
   if(hit&&wind<=.24){
    const a=hit;hit=null;shot.visible=false
    if(inRange(a,range)){
     const amount=Math.round((equipped?33:22)*(skill?2.2:1))
     a.hp=Math.max(0,a.hp-amount);a.hit=.25;msg(a.type+'　−'+amount,.72)
     if(!a.hp){a.root.visible=false;target=null;warning.visible=false;timer=0;msg(a.type+' 已擊敗',2)}
    }else msg('Miss')
   }
   if(!wind){body.rotation.y=0;arms[1].rotation.z=0}
  }
  for(const a of actors[area]){
   if(!a.root.visible)continue
   a.animate(t,dt)
   const q=a.root.position,d=p.distanceTo(q)
   a.root.rotation.y=Math.atan2(p.x-q.x,p.z-q.z)
   if(a.npc)continue
   if(a.root.scale.x<a.size)a.root.scale.setScalar(Math.min(a.size,a.root.scale.x+dt*2))
   if(safe>0)continue
   a.cool-=dt
   if(a.titan){kraken(a,dt);continue}
   if(a.swing>0){
    a.swing-=dt
    if(a.swing<=0&&inRange(a,1.6))hurt(8)
   }else if(d<5){
    if(d>1.48){
     const v=Math.min(1,dt*1.15/d),x=q.x+(p.x-q.x)*v,z=q.z+(p.z-q.z)*v
     if(free(x,q.z))q.x=x
     if(free(q.x,z))q.z=z
    }else if(a.cool<=0){a.attack=1;a.swing=.2;a.cool=1.9}
   }
  }
  if(hp<=0)enter(0)
  const n=near(true),closeBy=n&&p.distanceTo(n.root.position)<3.65
  $('use').hidden=!closeBy
  if(closeBy)$('use').textContent=n.type
  if(notice<=0)banner.textContent=area?'點選怪物 · 空白鍵攻擊 · Q 技能':'左側領裝 · 右側傳送 · E 交談'
  $('status').textContent=trialJobs[job]+' Lv.5　◈ '+gold.toLocaleString()
  for(const [id,value] of [['life',hp],['energy',mp]]){
   $(id).style.width=value+'%';$(id).parentNode.dataset.label=(id==='life'?'HP ':'MP ')+value+'/100'
  }
  $('enemy').hidden=!target;ring.visible=!!target
  if(target){
   ring.position.copy(target.root.position);ring.position.y=.11;ring.scale.setScalar(target.titan?2:1)
   $('enemy').textContent=target.type+'　'+target.hp+' / '+target.max
   $('enemy').style.setProperty('--hp',100*target.hp/target.max+'%')
  }
 }
 function select(ray){
  const pick=ray.intersectObjects(actors[area].filter(a=>a.root.visible).map(a=>a.root),true)[0]
  if(!pick)return false
  let o=pick.object
  while(o&&!o.userData.actor)o=o.parent
  if(o)interact(o.userData.actor)
  return true
 }
 for(const id of ['strike','skill','back','defend'])$(id).hidden=true
 outfit(0,false)
 return {tick,select,get zone(){return area},get solids(){return zones[area].solids},get target(){return target},get hp(){return hp},get gold(){return gold},get locked(){return rooted>0||wind>0},actors,warning}
}
