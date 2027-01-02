'use strict'
// TODO 待拍板：試用資金、戰鬥數值、出生間隔、保護時間、報名截止時間。試煉道具不影響正式存檔。
function adventure({scene,camera,hero,arms,body,village,villageRoot,travel,stop,sky,free,outfit,walkTo,renderer}){
 const {d,give,stats,save}=StarStore
 const T=THREE,$=id=>document.getElementById(id),p=hero.position
 const fx=casting(scene)
 let roar=0,leaves=0,silverMoon=0,veil=false
 const names=regionNames
 const groups=[[],['櫻花史萊姆','櫻花花妖精','櫻樹精','櫻花蜜蜂'],['深海海妖王'],
  ['翡翠鹿靈','荒原巨牛','荒原劍齒虎','哥布林酋長'],['沙漠毒蠍','沙蟲','沙漠巨人','沙漠盜墓者'],
  ['冰原霜狼','雪姬','冰原巨熊','冰晶狐'],['森林蜘蛛','毒蘑菇怪','洞窟蝙蝠','水晶蜥蜴'],
  ['魔族小惡魔','魔族士兵','亡靈法師','死亡騎士']]
 const zones=names.map((n,i)=>i?wildZone(i):{zone:villageRoot,solids:village.solids})
 const maxHP=()=>Math.round(Azure.hp(d.level)*(d.job===0&&learned()?1.12:1)),maxMP=()=>Math.round(Azure.mp(d.level)*(d.job===3&&learned()?1.12:1))
 const actors=names.map(()=>[])
 let arena=null,area=0,hp=d.hp,mp=d.mp,target=null,cd=0,wind=0,hit=null,skill=false,skillCD=0
 let timer=0,stage=0,notice=0,guard=0,safe=0,job=d.job,female=d.female,rooted=0,guardCD=0,range=0
 const marks=markerLayer(camera,hero)
 let approach=null,chain=0,remaining=0
 const combo=$('combo')
 // 命中瞬間短暫展開的光刃，與實際受擊點同步。
 const sparks=new T.Group(),rayGeo=new T.OctahedronGeometry(1),shine=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 for(let i=0;i<9;i++){
  const ray=new T.Mesh(rayGeo,shine),angle=i*2.4
  ray.rotation.z=angle;ray.position.set(Math.cos(angle),Math.sin(angle),0).multiplyScalar(.42)
  ray.scale.set(i%3?.28:.58,.028,.02);sparks.add(ray)
 }
 sparks.visible=false;scene.add(sparks)
 let flash=0
 function impact(a,critical){
  if(!d.opts.fx)return
  remaining=2;combo.textContent=++chain+' 連擊';combo.hidden=chain<2
  shine.color.setHex(critical?0xffb045:0xffebaf)
  sparks.position.copy(a.root.position);sparks.position.y=a.titan?1.55:a.pet?.38:.87
  flash=.16
 }
 let sys,auto=false,follow=null,nextWalk=0,petTime=0,mode='',rage=0,loot=[],buddy=null,buddyName='',petBite=0,skillName='',haste=0,hidden=0
 // TODO 被動與鷹眼倍率待定，騎士體魄採等效生命換算，介面維持百分比。
 const learned=()=>trialSkills[job].some((name,i)=>name===passives[job]&&learnedAtLevel(d,i))
 let eagle=0
 // TODO 捕捉門檻暫採剩餘生命 25%，野生生命上限 100。
 const weak=25
 let buddyBite=0
 const cooldown={},wild=[],log={time:0,kills:0,xp:0,gold:0,drops:{}}
 const banner=$('guide'),dialog=$('talk'),buttons=$('actions')
 function msg(s,t=3){banner.textContent=s;notice=t;sys?.say(s)}
 function actor(id,name,x,z,life){
  const a=Figures.actor(zones[id].zone,name,x,z)
  Object.assign(a,{hp:life,max:life,cool:1.5,home:a.root.position.clone(),size:a.root.scale.x})
  if(!id)a.root.scale.setScalar(.86)
  actors[id].push(a)
  return a
 }
 const npcs=['傳送師','武器商人','世界BOSS報名員','雜貨商人','守衛','村長']
 // 村民面向中央廣場。
 villageServices.forEach(([x,z],i)=>{actor(0,npcs[i],x,z).root.rotation.y=Math.atan2(-x,20-z)})
 zones.forEach(({zone},id)=>{
  if(!id)return
  zone.visible=false;scene.add(zone)
  if(id===2)actor(2,groups[2][0],0,-2.4,65000).def=60
  else populateField(id,zones[id],groups[id],actor)
 })

 for(const [kind,id] of [5,6,3,1,4].entries()){
  const root=petModel(zones[id].zone,kind)
  root.position.set(-3,0,8.8)
  const a={root,pet:true,hp:100,max:100,kind,type:StarStore.pets[kind],home:root.position.clone()}
  root.userData.actor=a;wild[id]=a
 }
 // 傳送門：Tripo 石拱門加程式光渦，只有外觀，進入判定仍是門中央的光圈。
 function arch(g){
  if(!window.StarModels?.portal)return
  const m=starModel('portal'),k=7.6,stone=new T.Mesh(m.g,m.mat);stone.scale.setScalar(k);stone.position.y=-.14;stone.castShadow=true
  const shape=new T.Shape();shape.moveTo(-.225,0);shape.lineTo(-.225,.4);shape.quadraticCurveTo(-.2,.6,.018,.635);shape.quadraticCurveTo(.23,.6,.258,.4);shape.lineTo(.258,0)
  const swirl=new T.Mesh(new T.ShapeGeometry(shape,32),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:{value:0}},
   vertexShader:'varying vec2 v;void main(){v=position.xy-vec2(.018,.31);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float t;varying vec2 v;void main(){
    vec2 q=v*vec2(1.25,1.);float r=length(q),a=atan(q.y,q.x);
    float band=.5+.5*sin(a*3.+r*34.-t*3.2),thin=pow(.5+.5*sin(a*5.-r*58.+t*2.1),5.);
    vec3 c=mix(vec3(.03,.16,.5),vec3(.18,.72,1.),band)+thin*vec3(.5,.8,.85)+smoothstep(.17,0.,r)*vec3(.55,.85,.9);
    gl_FragColor=vec4(c,.9);}`}))
  swirl.scale.setScalar(k);swirl.position.y=-.14
  swirl.onBeforeRender=()=>{swirl.material.uniforms.t.value=performance.now()/1000}
  g.add(stone,swirl)
  // 門面朝向地圖中心。
  g.rotation.y=Math.atan2(-g.position.x,-g.position.z)
 }
 // 免費步行光圈，祭壇僅允許離場。
 const loop=[0,1,3,4,5,6,7]
 const gates=zones.map(({zone,solids},id)=>{
  const j=loop.indexOf(id),placed=[]
  return (id===2?[0]:[loop[(j+6)%7],loop[(j+1)%7]]).map((to,i)=>{
   const g=new T.Group()
   for(let k=0;k<200;k++){
    const angle=(i?1:-1)*(Math.PI/2+k*.17),r=id===2?201:160
    const x=id?Math.sin(angle)*r:(i?52:-52),z=id?Math.cos(angle)*r:k*2
    if(solids.some(b=>Math.abs(x-b.x)<b.w+3&&Math.abs(z-b.z)<(b.d??b.w)+3)||actors[id].some(a=>Math.hypot(a.home.x-x,a.home.z-z)<4))continue
    if(placed.some(pt=>Math.hypot(pt.x-x,pt.z-z)<6))continue
    g.position.set(x,.14,z);placed.push(g.position);break
   }
   if(!g.position.y)throw Error(names[id]+' 缺少光圈空地')
   for(const r of [2.2,2.6]){
    const band=new T.Mesh(new T.RingGeometry(r-.08,r,64),new T.MeshBasicMaterial({color:0x52ffed,transparent:true,opacity:.85,side:T.DoubleSide}))
    band.rotation.x=-Math.PI/2;g.add(band)
   }
   arch(g);zone.add(g);g.userData.to=to;return g
  })
 })
 const gateway=()=>gates[area].find(g=>p.distanceTo(g.position)<2.6)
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
 function enter(id,restore=false){
  remaining=chain=flash=0;combo.hidden=true;sparks.visible=false
  const returning=area!==0&&id===0&&!restore
  fx.clear();roar=leaves=silverMoon=0;marks.reset();manual();d.auto.kind="全部";if(buddy)buddy.position.set(0,0,6);safe=0;auto=false;loot.forEach(v=>scene.remove(v.root));loot=[];rage=0;haste=hidden=eagle=0
  close();area=id;stop();target=hit=null;wind=timer=stage=rooted=0
  shot.visible=arc.visible=warning.visible=ring.visible=false
  zones.forEach(({zone},i)=>zone.visible=i===area)
  scene.fog.color.setHex([0xe4e7e8,0xeac7c7,0x294562,0xbcdeaa,0xffcca1,0xc3e5ff,0x3d3656,0x59343d][area])
  sky.material.uniforms.storm.value=[2,6,7].includes(area)?1:0
  const theme=area===2?zones[2].zone.userData.theme(StarStore.day()):null
  sky.material.uniforms.night.value.setHex(theme?theme.sky:0x13152e,T.LinearSRGBColorSpace);if(theme)scene.fog.color.setHex(theme.fog)
  arena=theme
  document.querySelector('h1').textContent=names[area]
  $('back').hidden=$('strike').hidden=$('skill').hidden=$('defend').hidden=!area
  travel(id);d.zone=id;if(!d.visits.includes(id))d.visits.push(id);if(restore&&d.loc&&free(...d.loc))p.set(d.loc[0],0,d.loc[1]);hero.rotation.y=0;safe=id?2:0
  if(returning&&free(1.65,6.2))p.set(1.65,0,6.2)
  refreshUse()
  if(!id){hp=maxHP();mp=maxMP();guard=0;sync();msg('回到村莊，生命與魔力已恢復');return}
  if(wild[id]){wild[id].hp=100;wild[id].root.visible=!d.pets.some(pet=>pet.name===wild[id].type);wild[id].root.position.copy(wild[id].home)}
  for(const a of actors[id]){
   a.hp=a.max;a.respawn=0;a.weakTime=a.slow=a.stun=a.poison=0;a.root.visible=true;a.root.position.copy(a.home);a.cool=1;a.swung=false;a.attack=a.hit=a.swing=0
   a.root.scale.setScalar(a.titan?a.size:.01)
  }
  sync()
  if(id===2)target=actors[2][0]
  msg(id===2?'深海海妖王 · '+arena.name+'競技場 · 看地面紅圈閃避':'出生保護 2 秒 · 點選怪物即追擊')
 }
 const open=()=>new Date().getHours()===20
 function confirm(id){
  const fee=id===0?0:id===2?25000:5000,action=id===2?'報名世界 BOSS':'傳送到'+names[id]
  panel(id?'確認費用':'免費回村',action+'，費用 $'+fee+'，確定？目前金幣 '+d.gold.toLocaleString(),[
   ['確定',()=>{
    if(id===2&&!open()){msg('世界 BOSS 每晚 20:00 開放');return}
    if(d.gold<fee){msg('金幣不足');return}
    d.gold-=fee;enter(id)
   }],['取消',close]])
 }
 function interact(a){
  if(!a||!dialog.hidden||sys.current())return
  if(a.pet&&a.hp<=weak){manual();target=a;if(p.distanceTo(a.root.position)>2.5)walkTo(a.root.position.clone());msg('已殘血，靠近按捕捉');return}
  if(!a.npc){manual();target=follow=a;nextWalk=0;msg(a.type+' · 追擊');return}
  manual()
  if(p.distanceTo(a.root.position)>3.65){approach=a;walkTo(a.root.position.clone());msg('前往'+a.type+'，靠近後交談');return}
  d.talked=a.type
  switch(npcs.indexOf(a.type)){
   case 0:panel(a.type,'選擇目的地，確認後才扣款。',[1,3,4,5,6,7].map(i=>[names[i]+' Lv.'+StarStore.maps[i]+'　$5000',()=>confirm(i)]));break
   case 1:sys.show('商店','武器商人');break
   case 2:panel(a.type,'深海海妖王 · 每晚 20:00 開放，費用 $25000。',[['報名 $25000',()=>confirm(2)]]);break
   case 3:sys.show('商店','雜貨商人');break
   case 4:panel(a.type,'傳送師位於東南街口，打開地圖可前往，回村免費。');break
   case 5:sys.show('村長')
  }
 }
 function help(){panel('冒險指南','回到村莊，生命與魔力已恢復。野外不自動補滿。免費回村，野外傳送每次 $5000，世界 BOSS 報名 $25000。走入青色光圈免費換圖。鍵盤 E 交談、空白鍵攻擊、Q 技能、R 護盾。')}
 $('job').onclick=()=>sys.show('角色')
 $('gear').onclick=()=>sys.show('裝備')
 $('back').onclick=()=>confirm(0)
 function near(npc){
  return actors[area].filter(a=>a.root.visible&&!!a.npc===npc).sort((a,b)=>p.distanceToSquared(a.root.position)-p.distanceToSquared(b.root.position))[0]
 }
 function refreshUse(){
  const n=near(true),ready=n&&p.distanceTo(n.root.position)<=3.65
  $('use').hidden=!ready
  $('use').textContent=ready?n.type:'交談'
  return ready?n:null
 }
 $('use').onclick=()=>interact(refreshUse())
 function inRange(a,reach){
  return a.root.visible&&p.distanceTo(a.root.position)<=reach&&clearSegment(p,a.root.position,free)
 }
 const quickSkill=()=>learnedAtLevel(d,2)?2:job===4?1:0
 function attack(big,index){
  if(!area||cd>0||big&&cooldown[index]>0||!dialog.hidden||sys.current())return
  const a=target?.root.visible?target:near(false)
  if(!a){msg('目前沒有目標');return}
  target=a;range=reach(a)
  if(big&&/飛刀|妖光鞭|連射|蒼龍|冥道/.test(trialSkills[job][index]))range=Math.max(6,range)
  if(a.pet&&a.hp<=weak){manual();msg('已殘血，靠近按捕捉');return}
  if(!inRange(a,range)){if(!big){follow=a;nextWalk=0;msg('接近 '+a.type)}else msg('Miss · 太遠或有障礙物');return}
  if(big&&mp<3+index){msg('魔力不足');return}
  stop();skill=big;skillName=big?trialSkills[job][index]:'';if(big){cooldown[index]=Azure.skill(job,index).cd;mp-=3+index}
  hit=a;wind=.5;cd=haste>0?.5:.62;hero.rotation.y=Math.atan2(p.x-a.root.position.x,p.z-a.root.position.z)
 }
 function defend(){
  if(!area||guardCD>0||!dialog.hidden)return
  if(mp<12){msg('魔力不足');return}
  mp-=12;guard=4;guardCD=30;sync()
 }
 function pursue(){if(!area||!dialog.hidden||sys.current())return
  const a=target?.root.visible?target:near(false)
  if(!a)return msg('目前沒有目標')
  interact(a);if(follow)attack(false)
 }
 $('strike').onclick=pursue;$('skill').onclick=()=>cast(quickSkill());$('defend').onclick=defend
 window.addEventListener('keydown',e=>{
  if(e.repeat||e.target.matches('input,textarea,select')||sys.current())return
  if(e.code==='Escape'&&!dialog.hidden){e.stopImmediatePropagation();$('cancel').click()}
  if(e.code==='KeyE'&&dialog.hidden)$('use').click()
  if(e.code==='Space'){e.preventDefault();pursue()}
  if(e.code==='KeyQ')cast(quickSkill())
  if(e.code==='KeyR')defend()
 })
 function hurt(n){
  if(safe>0)return
  if((haste>0||leaves>0)&&Math.random()<.1){marks.popup(hero,'Miss','white');return}
  if(guard>0)n=Math.ceil(n/2)
  n=Math.max(1,n-Math.floor(stats().def/12));if(d.opts.vibrate)navigator.vibrate?.(45);marks.popup(hero,'−'+n,'#ff706a');hp=Math.max(0,hp-n);$('hurt').style.opacity='.6';msg('受到 '+n+' 點傷害',.8)
 }
 const moves=['海嘯衝擊','水牢束縛','觸手拍擊','海妖歌聲']
 function kraken(a,dt){
  a.charge=timer>0?1:0
  if(a.swing>0){
   a.swing-=dt
   if(a.swing<=0&&inRange(a,2.8))hurt(120)
   return
  }
  if(timer<=0&&a.cool>0&&!a.swung&&inRange(a,2.8)){
   a.swung=true;a.swing=.42;a.attack=1;return
  }
  if(timer>0){
   timer-=dt
   if(timer>0)return
   warning.visible=false;a.attack=1
   if(Math.hypot(p.x-warning.position.x,p.z-warning.position.z)<=warning.scale.x){
    hurt(300);if(stage===1)rooted=1
   }else msg('閃避成功',.9)
   a.swung=false;stage=(stage+1)%4;a.cool=1.75
  }else if(a.cool<=0){
   timer=1.65;warning.visible=true;warning.position.copy(stage>=2?a.root.position:p);warning.position.y=.15
   const radius=camera.position.distanceTo(warning.position)*Math.tan(camera.fov*Math.PI/360)*camera.aspect/2
   warning.scale.setScalar(radius);msg(moves[stage]+' · 離開紅圈',1.65)
  }
 }
 function tick(dt,t){
  if(!dialog.hidden||sys.current())return
  for(const k in cooldown)cooldown[k]-=dt
  skillCD=cooldown[quickSkill()]||0;haste-=dt;hidden-=dt;eagle-=dt
  fx.tick(dt);roar-=dt;leaves-=dt;silverMoon-=dt
  if(veil!==(hidden>0)){
   veil=hidden>0
   for(const part of [body,...hero.children.filter(c=>!c.isGroup)])part.traverse(m=>{if(!m.isMesh)return;const mat=m.material
    if(veil){mat.userData.base=[mat.transparent,mat.opacity];mat.transparent=true;mat.opacity=.37}
    else if(mat.userData.base)[mat.transparent,mat.opacity]=mat.userData.base
   })
  }
  assist(dt,t)
  if(approach&&p.distanceTo(approach.root.position)<=3.5){interact(approach);return}
  if((remaining-=dt)<=0||!d.opts.fx){chain=0;combo.hidden=true}
  sparks.visible=(flash-=dt)>0&&d.opts.fx
  if(sparks.visible){
   sparks.quaternion.copy(camera.quaternion);sparks.scale.setScalar(1.65-flash*7)
   shine.opacity=flash/.16
  }
  cd-=dt;skillCD-=dt;notice-=dt;guard-=dt;guardCD-=dt;safe-=dt;rooted-=dt
  $('hurt').style.opacity=Math.max(0,Number($('hurt').style.opacity)-dt*2)
  $('skill').title=trialSkills[job][quickSkill()]
  if(skillCD>0)$('skill').textContent=skillCD.toFixed(1)
  else $('skill').textContent=trialSkills[job][quickSkill()]
  $('defend').textContent=guardCD>0?guardCD.toFixed(1):'護盾'
  $('defend').disabled=guardCD>0;$('strike').disabled=false;$('strike').textContent=follow?'追擊中':'攻擊';$('skill').disabled=skillCD>0||cd>0
  shield(guard>0,t)
  const ranged=job===1||job===3
  arc.visible=d.opts.fx&&wind>0&&!ranged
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
     const center=a.root.position
     if(skill)fx.cast(skillName,p,center)
     const s=stats(),baseHit=s.attack+Math.floor(Math.random()*(s.high-s.attack+1))+(skill?Azure.skill(job,trialSkills[job].indexOf(skillName)).bonus:0)
     const amount=Math.round(baseHit*(roar>0?1.1:1)*(job===4&&learned()?2-hp/maxHP():1))
     const critical=skillName==='背刺'?Math.cos(a.root.rotation.y-hero.rotation.y)>0:Math.random()<(eagle>0||silverMoon>0||job===2&&learned()?.24:.1)
     for(const victim of a.pet?[a]:actors[area]){
      if(victim!==a){
       if(!victim.root.visible||victim.npc)continue
       const q=victim.root.position
       if(/穿透箭|妖光鞭/.test(skillName)){
        const ray=new T.Line3(p.clone(),p.clone().add(center.clone().sub(p).normalize().multiplyScalar(range)))
        if(ray.closestPointToPoint(q,true,new T.Vector3()).distanceTo(q)>.65||!clearSegment(p,q,free))continue
       }else if(!splash.includes(skillName)||q.distanceTo(center)>3||!clearSegment(center,q,free))continue
       if(skillName==='閃電鏈')fx.cast(skillName,center,q)
       if(skillName==='冥道之門'&&!victim.titan)q.lerp(center,.65)
      }
      if(skillName==='弱化術'){victim.weakTime=6;continue}
      if(/毒|火焰箭/.test(skillName)){victim.poison=4;victim.dot=0}
      if(/冰凍|冰霜|暴風雪/.test(skillName))victim.slow=4
      if(/盾擊/.test(skillName)&&!victim.titan)victim.stun=2
      impact(victim,critical)
      damage(victim,critical?Math.round(amount*(silverMoon>0||skillName==="致命一擊"?1.85:1.5)):amount,critical)
     }
    }else msg('Miss')
   }
   if(!wind){body.rotation.y=0;arms[1].rotation.z=0}
  }
  for(const a of actors[area]){
   if(!a.root.visible){revive(a,dt);continue}
   if(a.root.position.distanceToSquared(p)<900)a.animate(t,dt)
   const q=a.root.position,d=p.distanceTo(q)
   a.root.rotation.y=Math.atan2(p.x-q.x,p.z-q.z)
   if(a.npc)continue
   if(a.root.scale.x<a.size)a.root.scale.setScalar(Math.min(a.size,a.root.scale.x+dt*2))
   if(a.poison>0){a.poison-=dt;a.dot-=dt;if(a.dot<=0){damage(a,4);a.dot=1;if(!a.root.visible)continue}}
   if(safe>0||hidden>0||(a.stun-=dt)>0)continue
   a.slow=(a.slow||0)-dt;a.weakTime=(a.weakTime||0)-dt
   a.cool-=dt
   if(a.titan){kraken(a,dt);continue}
   if(a.swing>0){
    a.swing-=dt
    if(a.swing<=0&&inRange(a,1.6))hurt(a.weakTime>0?4:8)
   }else if(d<5){
    if(d>1.48){
     const v=Math.min(1,dt*(a.slow>0?.58:1.15)/d),x=q.x+(p.x-q.x)*v,z=q.z+(p.z-q.z)*v
     if(free(x,q.z))q.x=x
     if(free(q.x,z))q.z=z
    }else if(a.cool<=0){a.attack=1;a.swing=.2;a.cool=1.9}
   }
  }
  if(hp<=0)death()
  refreshUse()
  const gate=gateway()
  if(gate&&hp>0){enter(gate.userData.to);return}

  if(notice<=0)banner.textContent=area?'點選怪物 · 空白鍵攻擊 · Q 技能':'打開地圖尋找商人及傳送師 · E 交談'
  $('district').textContent=area?('Lv.'+StarStore.maps[area]+'　·　'+Math.round(p.x)+' , '+Math.round(p.z)):('安全區　·　'+Math.round(p.x)+' , '+Math.round(p.z))
  $('status').textContent=d.name+' · '+trialJobs[job]+' '+d.level+' ◈ '+d.gold.toLocaleString()
  for(const [id,value] of [['life',hp],['energy',mp]]){
   const max=id==='life'?maxHP():maxMP()
   $(id).style.width=value*100/max+'%';$(id).parentNode.dataset.label=(id==='life'?'HP ':'MP ')+value+'/'+max
  }
  const tag=$('heroName'),head=p.clone().setY(2.1).project(camera)
  const caption=(d.stall?'擺攤 · '+d.stall.item+' $'+d.stall.price+'\n':'')+(d.title||'冒險者')
  if($('heroTitle').textContent!==caption)$('heroTitle').textContent=caption
  if($('heroLabel').textContent!==d.name)$('heroLabel').textContent=d.name
  tag.style.left=(head.x+1)*50+'%';tag.style.top=(1-head.y)*50+'%'
  sys.hud(dt,t)
  $('enemy').hidden=!target;ring.visible=!!target
  if(target){
   ring.position.copy(target.root.position);ring.position.y=.11;ring.scale.setScalar(target.titan?2:1)
   $('enemy').textContent=target.type+(target.pet?' · 野生':' Lv.'+(target.lv||40))+'　'+target.hp+' / '+target.max
   $('enemy').style.setProperty('--hp',100*target.hp/target.max+'%')
  }
 }
 function select(ray,x,y){
  if(sys.current()||!dialog.hidden)return true
  const label=marks.pickLabel(x,y)
  if(label){interact(label);return true}
  const pick=ray.intersectObjects([...actors[area],wild[area]].filter(Boolean).filter(a=>a.root.visible).map(a=>a.root),true)[0]
  if(!pick){
   // 小型野生寵物的觸控範圍只在未直接命中實體時補足。
   const pet=wild[area]
   if(!pet?.root.visible||!Number.isFinite(x))return false
   const screen=pet.root.position.clone().setY(pet.kind===3?.22:.48).project(camera)
   if(Math.abs(screen.z)>1||Math.hypot((1+screen.x)*innerWidth/2-x,(1-screen.y)*innerHeight/2-y)>22)return false
   interact(pet);return true
  }
  let o=pick.object
  while(o&&!o.userData.actor)o=o.parent
  if(o)interact(o.userData.actor)
  return true
 }
 for(const id of ['strike','skill','back','defend'])$(id).hidden=true
 const reach=a=>[1.74,7,1.55,6,1.74][job]+(eagle>0?2:0)+(a.titan?1.04:.38)
 function manual(){approach=null;auto=false;follow=null;stop()}
 function sync(){
  Object.assign(d,{hp,mp,zone:area,loc:[p.x,p.z],job,female})
  return save()
 }
 function gain(xp){
  if(d.expUntil>Date.now()){
   const bonus=xp+(d.halfXP||0);xp+=Math.floor(bonus/2);d.halfXP=bonus%2
  }
  d.xp+=xp
  while(d.level<50&&d.xp>=StarStore.need(d.level)){d.xp-=StarStore.need(d.level);d.level++;hp+=28;mp+=15}
  if(d.level===50)d.xp=0
  return xp
 }
 function damage(a,amount,crit=false){
  if(!a.root.visible||a.npc)return
  if(a.pet){
   const before=a.hp;a.hp=Math.max(1,a.hp-amount);rage=8
   marks.popup(a.root,String(before-a.hp),'white')
   if(a.hp<=weak){manual();msg('已殘血，停止攻擊 · 靠近捕捉')}
   return
  }
  if(a.titan)amount=Math.max(1,amount-a.def)
  // 越級限制：怪物高於角色超過 2 級，每多 1 級傷害少 10%，最低剩 10%。
  if(!a.titan&&a.lv-d.level>2)amount=Math.max(1,Math.round(amount*Math.max(.1,1-.1*(a.lv-d.level-2))))
  if(a.titan)d.boss+=Math.min(a.hp,amount)
  a.hp=Math.max(0,a.hp-amount);a.hit=.25
  marks.popup(a.root,(crit?'暴擊 ':'')+amount,crit?'#ffe074':'white')
  if(a.hp)return
  a.root.visible=false;a.respawn=a.max>=900?30:10
  if(target===a)target=null
  if(follow===a)follow=null
  if(a.titan){warning.visible=false;timer=0}
  // 擊殺經驗：一般怪 12＋怪物等級，首領 100。
  const base=a.titan?100:12+(a.lv||1),coins=base*24
  d.kills++;sys.count(a.type);d.counts[area]++;d.gold+=coins;const xp=gain(base)
  if(auto){log.kills++;log.xp+=xp;log.gold+=coins}
  const pet=d.pets.find(x=>x.name===d.activePet&&x.hp)
  if(pet&&pet.level<30){pet.xp+=base;if(pet.xp>=pet.level*40){pet.xp-=pet.level*40;pet.hp+=Azure.petHP(pet.level+1)-Azure.petHP(pet.level);pet.level++}}
  const text=a.type+'　經驗 +'+xp+'　金幣 +'+coins
  msg(text);sys.note('[系統] '+text)
  const root=new T.Mesh(new T.OctahedronGeometry(.19),new T.MeshBasicMaterial({color:0xffce68}))
  root.position.copy(a.root.position);root.position.y=.28;scene.add(root)
  // TODO 暫用擊殺計數輪替掉落，強怪獨立計數。
  if(a.max>=900)d.elites=(d.elites||0)+1
  const slot=6+Math.floor(d.kills/10)%4,tier=Math.max(0,StarStore.levels.findLastIndex((l,i)=>i!==1&&l<=(a.lv||40)))
  const roll=Math.random(),strong=a.max>=900
  const stone=a.type==='死亡騎士'?.01:strong?.005:.002
  const book=[.05,.05,.03,.03][groups[area].indexOf(a.type)]
  const name=roll<stone?Azure.stones[Math.floor(Math.random()*3)]:strong&&roll<stone+book?nextBook(job,true):d.kills%10===0?StarStore.gearId(job,slot,tier):d.kills%6===0?nextBook(job,false):a.type+'素材'
  loot.push({root,name,life:90})
  if(!a.titan)pickup(auto||d.opts.pick?8:1.6)
  sync()
 }
 function pickup(radius=2){
  loot=loot.filter(l=>{
   if(l.life>0&&l.root.position.distanceTo(p)>radius)return true
   if(l.life>0){
    if(!give(l.name)){
     if(auto){manual();if(d.auto.full==='回村'){setTimeout(()=>enter(0),0)}}
     msg('背包已滿');return true
    }
    if(auto)log.drops[l.name]=(log.drops[l.name]||0)+1
    d.collected=(d.collected||0)+1;marks.popup(hero,'取得 '+l.name,'#ffde82')
   }
   scene.remove(l.root);l.root.geometry.dispose();l.root.material.dispose();return false
  })
 }
 function revive(a,dt){
  if(a.titan||!a.respawn)return
  a.respawn=Math.max(.001,a.respawn-dt)
  if(a.respawn>.01||p.distanceTo(a.home)<8)return
  a.root.position.copy(a.home);a.root.visible=true;a.root.scale.setScalar(.01)
  a.hp=a.max;a.slow=a.weakTime=0;a.cool=2;a.respawn=a.poison=a.stun=a.swing=0
 }
 function death(){
  const wasAuto=auto;manual()
  function feather(){
   if(!give('復活羽毛',-1))return enter(0)
   hp=maxHP();safe=2;sync();msg('羽毛復活 · 2 秒保護')
  }
  if(wasAuto){if(d.auto.death==='羽毛')feather();else enter(0);return}
  const options=[['回村復活',()=>enter(0)]]
  if(d.bag['復活羽毛'])options.push(['消耗羽毛',feather])
  panel('生命耗盡',rage>0?'野生寵物反擊 · 未掉落裝備':'戰鬥倒下 · 未掉落裝備',options)
  $('cancel').onclick=()=>{close();$('cancel').onclick=close;enter(0)}
  for(const b of buttons.children){const fn=b.onclick;b.onclick=()=>{$('cancel').onclick=close;fn()}}
 }
 function use(k){
  if(k==='經驗藥水'){
   if(d.expUntil>Date.now())return sys.say('加成尚餘 '+Math.ceil((d.expUntil-Date.now())/60000)+' 分鐘')
   if(!give(k,-1))return sys.say('經驗藥水不足')
   d.expUntil=Date.now()+1800000
   if(!sync()){give(k);d.expUntil=0;return sys.say('存檔失敗')}
   return sys.say('經驗 +50% · 30 分鐘')
  }
  const red=k==='紅藥水'
  if(!red&&k!=='藍藥水')return msg('復活羽毛在倒下時使用')
  const max=red?maxHP():maxMP()
  if((red?hp:mp)>=max)return sys.say('已滿')
  if(!give(k,-1))return sys.say(k+'不足')
  const value=Math.min(45,max-(red?hp:mp))
  if(red)hp+=value;else mp+=value
  marks.popup(hero,'+'+value,'#85ffae');d.drank=true;sync()
 }
 function cast(i){
  if(!learnedAtLevel(d,i))return sys.say('尚未學習')
  const name=trialSkills[job][i]
  if(passives.includes(name)||cooldown[i]>0||!area)return
  if(mp<3+i)return msg('魔力不足')
  if(!buffs[name])return attack(true,i)
  mp-=3+i;cooldown[i]=Azure.skill(job,i).cd
  if(name==='瞬移'){
   manual();for(let k=0;k<20;k++){
    const q=p.clone().add(new T.Vector3(-Math.sin(hero.rotation.y)*.2,0,-Math.cos(hero.rotation.y)*.2))
    if(!clearSegment(p,q,free))break;p.copy(q)
   }
  }else if(name==='戰吼')roar=30
  else if(name==='森林祝福')leaves=30
  else if(name==='銀月爆擊')silverMoon=6
  else if(buffs[name]==='護盾'){if(name!=='不屈意志'||hp<maxHP()/2)guard=4}
  else if(buffs[name]==='隱匿')hidden=4
  else if(name==='鷹眼')eagle=6
  else haste=6
  fx.cast(name,p,p)
  sync()
 }
 function capture(){
  const a=wild[area]
  if(!a?.root.visible||p.distanceTo(a.root.position)>2.5)return sys.say('先靠近小地圖上的綠色足跡')
  if(a.hp>weak)return msg('先攻擊到殘血才能捕捉')
  if(!clearSegment(p,a.root.position,free))return msg('有障礙物，請靠近寵物')
  if(safe>0||petTime>0)return msg('請稍候再嘗試')
  const food=d.bag[a.type+'寵物項圈']?a.type+'寵物項圈':'寵物項圈'
  if(!give(food,-1))return msg('需要'+food)
  manual();petTime=2;rage=7;petBite=1.2
  hurt(12)
  if(hp<=0){death();return}
  if(Math.random()<.36){
   d.pets.push({name:a.type,kind:a.kind,level:1,hp:100,xp:0,loyal:50,mode:'攻擊'})
   d.activePet=a.type;target=null;a.root.visible=false;marks.label(a,'',false);rage=0;msg('捕捉成功 · '+a.type)
  }else msg(a.type+' 反擊！拉開距離或再次捕捉')
  sync()
 }
 $('catch').onclick=capture
 function pets(dt,t){
  petTime-=dt;petBite-=dt;buddyBite-=dt;rage-=dt
  const a=wild[area],show=a?.root.visible
  $('catch').hidden=!show||a.hp>weak||p.distanceTo(a.root.position)>2.5
  if(show){
   const q=a.root.position
   q.y=0;marks.label(a,a.type+' '+a.hp+'%'+(a.hp<=weak?' · 可捕捉':rage>0?' · 敵對':' · 野生'),p.distanceTo(q)<13)
   if(rage>0){
    const dist=p.distanceTo(q)
    if(dist>1.3){
     const next=q.clone().lerp(p,Math.min(1,dt*2.7/dist))
     if(free(next.x,next.z))q.copy(next)
    }else if(petBite<=0&&clearSegment(q,p,free)){hurt(9);petBite=1.15}
    if(petBite>.85)q.y+=.08*Math.sin((petBite-.85)*10)
   }else if(q.distanceTo(a.home)>.2&&clearSegment(q,a.home,free))q.lerp(a.home,dt*2)
   petStride(a.root,dt);a.root.rotation.y=Math.atan2(p.x-q.x,p.z-q.z)
  }
  const pet=d.pets.find(v=>v.name===d.activePet&&v.hp>0)
  if(!pet){if(buddy)buddy.visible=false;return}
  if(buddyName!==pet.name){
   if(buddy)scene.remove(buddy)
   buddy=petModel(scene,pet.kind);buddyName=pet.name;buddy.position.copy(p)
  }
  buddy.visible=true
  const q=buddy.position;q.y=0
  const foe=pet.mode==='攻擊'&&target?.root.visible&&!target.pet&&p.distanceTo(target.root.position)<7?target:null
  const side=p.clone();side.x+=Math.cos(hero.rotation.y)*1.27;side.z-=Math.sin(hero.rotation.y)*1.27
  const next=foe?foe.root.position:free(side.x,side.z)?side:p
  if(p.distanceTo(q)>11&&pet.mode!=='待命'&&clearSegment(q,p,free))q.lerp(p,Math.min(1,dt*1.4))
  if(pet.mode!=='待命'&&q.distanceTo(next)>(foe?1:.28)){
   const v=q.clone().lerp(next,Math.min(1,dt*4.8/q.distanceTo(next)))
   if(clearSegment(q,v,free))q.copy(v)
   else{
    if(!buddy.userData.route?.length||buddy.userData.retry<=0){buddy.userData.route=streetRoute(q,next,free);buddy.userData.retry=.5}
    buddy.userData.retry-=dt
    const go=buddy.userData.route[0]
    if(go&&clearSegment(q,go,free)){q.lerp(go,Math.min(1,dt*4.8/Math.max(.01,q.distanceTo(go))));if(q.distanceTo(go)<.05)buddy.userData.route.shift()}
   }
  }
  petStride(buddy,dt)
  buddy.rotation.y=Math.atan2(next.x-q.x,next.z-q.z)
  if(foe&&q.distanceTo(next)<1.4&&buddyBite<=0&&clearSegment(q,next,free)){
   buddyBite=1.4;damage(foe,4+pet.level);pet.hp=Math.max(0,pet.hp-3)
  }
 }
 function toggle(){
  if(!area)return sys.say('安全區不能掛機')
  if(auto){manual();return}
  auto=true;Object.assign(log,{time:0,xp:0,gold:0,kills:0,drops:{}});msg('開始掛機 · 手動移動即停止')
 }
 let drink=0,lastSync=0,labels=0
 function assist(dt,t){
  drink-=dt;nextWalk-=dt;labels-=dt;lastSync-=dt
  marks.begin();pets(dt,t)
  if(labels<=0){
   labels=.04
   for(const a of actors[area]){
    const visible=a.root.visible&&p.distanceToSquared(a.root.position)<225
    if(visible||a.marked){marks.label(a,a.npc?['遠行','鍛造','深海','補給','巡防','委託'][npcs.indexOf(a.type)]+'\n'+a.type+sys.symbol(a.type):a.type+' Lv.'+(a.lv||40),visible);a.marked=visible}
   }
  }
  if(lastSync<=0){sync();lastSync=2}
  for(const l of loot){l.root.rotation.y+=dt;l.life-=dt}
  if(loot.length)pickup((auto||d.opts.pick)?8:1.2)
  if(!area||hp<=0)return
  if(auto){
   log.time+=dt
   if(drink<=0){
    if(hp*100/maxHP()<d.opts.red&&d.bag['紅藥水'])use('紅藥水')
    if(mp*100/maxMP()<d.opts.blue&&d.bag['藍藥水'])use('藍藥水')
    drink=1
   }
   if(!follow?.root.visible){
    follow=actors[area].filter(a=>a.root.visible&&(d.auto.kind==='全部'||d.auto.kind===a.type)&&(a.lv||40)>=d.auto.min&&(a.lv||40)<=d.auto.max).sort((a,b)=>p.distanceToSquared(a.root.position)-p.distanceToSquared(b.root.position))[0]
    // 半徑內有怪就打最近的；沒有就走向全圖最近的怪，不原地發呆。
    if(follow)target=follow
   }
  }
  if(!follow?.root.visible||wind>0||!area)return
  if(!inRange(follow,reach(follow))){
   if(nextWalk<=0){walkTo(follow.root.position.clone());nextWalk=.7}
   return
  }
  stop()
  if(cd<=0){
   const i=auto?d.auto.spells.find(i=>i<11&&!passives.includes(trialSkills[job][i])&&learnedAtLevel(d,i)&&!(cooldown[i]>0)&&mp>=3+i):undefined
   if(i!==undefined)cast(i)
   if(cd<=0)attack(false)
  }
 }
 const api={interact,confirm,gates,p,hero,actors,zones,names,groups,wild,log,renderer,camera,walkTo,free,manual,sync,toggle,cast,capture,use,help,gain,pickup,cooldown,
  get zone(){return area},get auto(){return auto},get hp(){return hp},get mp(){return mp},get effects(){return {護盾:guard,加速:haste,定身:rooted,保護:safe,隱匿:hidden,戰吼:roar,森林祝福:leaves,銀月爆擊:silverMoon,'經驗+50% ':(d.expUntil-Date.now())/1000}}}
 sys=kingdomSystems(api)
 outfit(job,female)
 if(area!==d.zone&&d.zone!==2)enter(d.zone,true)
 else if(d.zone===2)enter(0)
 if(sessionStorage.getItem('star.picker'))sys.logout()
 addEventListener('pagehide',sync)
 addEventListener('visibilitychange',()=>{if(document.hidden)sync()})
 return {tick,select,manual,sys,api,get paused(){return !!sys.current()},get speed(){return haste>0||job===1&&learned()?1.25:1},get arena(){return arena},get zone(){return area},get solids(){return zones[area].solids},get target(){return target},get hp(){return hp},get gold(){return d.gold},get locked(){return rooted>0||wind>0},actors,warning}
}
