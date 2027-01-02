'use strict'
// 僅在瀏覽器測試端注入模擬時鐘，不在遊戲內保留免付費入口。
module.exports=async({send,evaluate,snapshot})=>{
 const run=fn=>evaluate('('+fn.toString()+')()')
 const drift=await run(()=>{
  const {hero,boots,move,walkTo,free,keys,game}=world3D,p=hero.position
  const saved=p.clone(),turn=hero.rotation.y
  const result=[]
  for(const run of [false,true]){
   p.set(0,0,9);hero.rotation.y=Math.PI
   walkTo(new THREE.Vector3(0,0,55))
   if(run)keys.add('ShiftLeft')
   const planted=[null,null]
   let max=0,samples=0
   for(let i=0;i<300;i++){
    move(1/60)
    if(!free(p.x,p.z))throw Error('步態測試穿牆')
    boots.forEach((b,j)=>{
     if(!b.userData.planted||i<100){planted[j]=null;return}
     const point=b.getWorldPosition(new THREE.Vector3())
     if(!planted[j])planted[j]=point.clone()
     max=Math.max(max,point.distanceTo(planted[j]))
     samples++
    })
   }
   keys.clear();game.manual()
   if(samples<70||max>.035)throw Error('腳底偏移 '+max+' '+samples)
   result.push([samples,max])
  }
  p.copy(saved);hero.rotation.y=turn
  return result
 })
 console.log('直行步態落腳採樣與最大偏移（公尺）',drift)
 const test=await run(()=>{
  const {game:g,hero,body,free,frame,move,keys,camera}=world3D,p=hero.position
  const el=id=>document.getElementById(id),press=id=>el(id).click(),choose=i=>el('actions').children[i].click()
  const tick=n=>{for(let i=0;i<n;i++)g.tick(.05,i*.05)}
  const check=(b,msg)=>{if(!b)throw Error(msg)}
  const talk=(x,z)=>{p.set(x,0,z);tick(1);press('use')}
  const back=()=>{press('back');choose(0)}
  const visit=i=>{talk(72,84.25);choose(i);choose(0)}
  check(!el('home')&&!el('plus')&&!el('minus'),'移除鏡頭按鈕')
  for(const [x,z,r] of [[6,5.7,1.2],[0,0,3]]){
   check(!free(x,z),'障礙物中心')
   const start=new THREE.Vector3(x,0,z+r),end=new THREE.Vector3(x,0,z-r)
   const path=streetRoute(start,end,free)
   check(path.length>2&&path.every((q,i)=>clearSegment(path[i-1]||start,q,free)),'繞行 '+x+' '+path.length)
   p.copy(start);world3D.walkTo(end)
   for(let i=0;i<170&&p.distanceTo(end)>.08;i++){move(.03);check(free(p.x,p.z),'繞行穿模')}
   check(p.distanceTo(end)<.08,'尋路卡住 '+x)
   p.copy(start);keys.add('KeyW')
   for(let i=0;i<12;i++){move(.03);check(free(p.x,p.z),'穿模')}
   keys.clear();check(p.distanceTo(start)>.25,'無法行走')
  }
  p.set(0,0,6.2);tick(1)
  for(const npc of g.actors[0]){
   check(g.actors[0].every(a=>a===npc||a.home.distanceTo(npc.home)>40),'街道 NPC 間距')
   check(!free(npc.home.x,npc.home.z),'NPC 碰撞')
   p.set(0,0,6.2);world3D.walkTo(npc.home.clone())
   for(let j=0;j<3200&&p.distanceTo(npc.home)>2;j++){move(.03);check(free(p.x,p.z),'NPC 穿模')}
   check(p.distanceTo(npc.home)<=3.65,'NPC 無法接近 '+npc.type)
   g.manual()
  }
  for(const [i,a] of g.actors[0].entries()){
   const q=a.root.position.clone()
   q.z+=1.25
   check(free(q.x,q.z),'NPC 落點 '+a.type)
   p.copy(q);tick(1)
   check(!el('use').hidden&&el('use').textContent===a.type,'互動錯位 '+a.type)
   press('use')
   if([0,2,4].includes(i)){
    check(el('speaker').textContent===a.type,'對話 '+a.type);press('cancel')
   }else{
    check(el('topic').textContent===a.type,'開啟 '+a.type)
    if(i===1)check(el('page').innerText.includes('鍛造'),'鍛造入口')
    g.sys.close()
   }
  }
  p.set(0,0,6.2)
  check(free(0,190)&&free(144,190)&&free(430,6)&&!free(441,0),'村莊擴展')
  check(streetRoute(p,new THREE.Vector3(0,0,190),free).length>0,'長距離尋路')
  StarStore.d.title='測試稱號';tick(1)
  check(el('heroTitle').textContent==='測試稱號'&&el('heroTitle').getBoundingClientRect().bottom<=el('heroLabel').getBoundingClientRect().top+2,'稱號排列')
  StarStore.d.title=''
  const height=new THREE.Box3().setFromObject(body).expandByObject(world3D.hips).getSize(new THREE.Vector3()).y
  const npc=new THREE.Box3().setFromObject(g.actors[0][0].torso).getSize(new THREE.Vector3()).y
  check(height>1.45&&height<npc&&height<1.85,'人物比例 '+height+' '+npc)
  press('job');check(g.sys.current()==='角色'&&!el('page').textContent.includes('切換外觀'),'角色');g.sys.close()
  talk(-72,84.25);check(g.sys.current()==='商店','武器商店');g.sys.close();press('gear');check(el('page').textContent.includes('長劍'),'領裝');g.sys.close()
  talk(72,84.25);check([...el('actions').children].length===6&&[...el('actions').children].every(x=>x.textContent.includes('$5000')),'標價')
  choose(0);check(g.gold===1000000&&g.zone===0,'未確認扣款');choose(1);check(g.gold===1000000,'取消')
  visit(0);check(g.gold===995000&&g.zone===1,'扣款')
  tick(39);check(g.actors[1].every(a=>a.root.position.distanceTo(p)>=8)&&g.hp===212,'安全距離')
  press('strike');tick(13);check(g.actors[1][0].hp===80,'隔空傷害')
  p.set(0,0,-.5);g.manual();tick(1);check(!StarStore.d.skills.includes(2),'新角不應預學重擊斬');g.api.cast(2);check(!g.api.cooldown[2],'不得越級施法');press('skill');tick(14);press('strike');tick(14);check(!g.actors[1][0].root.visible&&g.api.cooldown[0]>0,'初級斬擊與普攻')
  check(el('combo').textContent.includes('連擊'),'命中回饋')
  back();check(el('combo').hidden,'換圖結束連擊');check(el('guide').textContent.includes('生命與魔力已恢復'),'回村說明')
  g.api.gain(10000000);check(g.actors[2][0].max===65000&&g.actors[2][0].def===60,'首領能力');const earned=g.gold-995000;check(earned>0,"擊殺金幣");const old=Date.prototype.getHours
  try{
   Date.prototype.getHours=()=>19;talk(118,172.25);choose(0);choose(0);check(g.zone===0&&g.gold===995000+earned,'非開放時間')
   Date.prototype.getHours=()=>20;talk(118,172.25);choose(0);check(g.gold===995000+earned,'未確認報名');choose(0)
  }finally{Date.prototype.getHours=old}
  tick(1);frame()
  check(g.zone===2&&g.gold===970000+earned&&g.target.type==='深海海妖王','首領報名')
  const visible=v=>{const q=v.clone().project(camera);return Math.abs(q.x)<.98&&Math.abs(q.y)<.99&&q.z<1}
  check(visible(p)&&visible(p.clone().setY(2.33))&&visible(g.target.root.position.clone().setY(5.35)),'首領構圖')
  const spawn=p.clone()
  for(const b of g.solids){
   check(!free(b.x,b.z),'障礙物')
   if(Math.hypot(b.x,b.z)>20)continue // 外圍為岩石，祭壇石柱逐一繞行
   for(let i=0;i<24;i++){
    p.set(b.x+Math.cos(i*Math.PI/12)*2.31,0,b.z+Math.sin(i*Math.PI/12)*2.31)
    frame();check(free(p.x,p.z)&&visible(p)&&visible(p.clone().setY(2.35)),'繞柱失焦')
    check(!g.solids.some(o=>Math.abs(o.x-camera.position.x)<o.w&&Math.abs(o.z-camera.position.z)<o.d&&camera.position.y<8),'鏡頭入柱')
   }
  }
  p.copy(spawn);frame();press('defend');tick(2)
  check(g.api.mp===Azure.mp(50)-12&&hero.children.some(c=>c.isGroup&&c.visible&&c!==body),'護盾')
  return {height,npc,columns:g.solids.length}
 })
 console.log('角色、路徑、傳送確認、報名與繞柱通過',test)
 await snapshot('altar')
 for(const [width,height] of [[844,390],[915,412],[667,375],[390,844],[1280,720]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true})
  await run(()=>{
   const boxes=[...document.querySelectorAll('header,aside,#location,#squad,#dock,#enemy,#hud,#pad,#wheel button,#quick,#tracker,#radar,#openChat,#chatbox')].filter(e=>e.offsetWidth).map((e,i)=>[e.id||e.tagName+i,e.getBoundingClientRect()])
   for(const [name,b] of boxes){
    if(b.left<0||b.right>innerWidth||b.top<0||b.bottom>innerHeight)throw Error('超出畫面 '+innerWidth+' '+name+' '+JSON.stringify(b))
    for(const [id,r] of boxes)if(name!==id&&b.left<r.right&&r.left<b.right&&b.top<r.bottom&&r.top<b.bottom)throw Error('HUD 重疊 '+innerWidth+' '+name+' '+id)
   }
   return true
  })
 }
 await run(()=>{
  const {game:g,hero,frame}=world3D,p=hero.position
  const tick=()=>g.tick(.05,0)
  const wait=state=>{for(let i=0;i<160;i++){if(g.warning.visible===state)return;tick()}throw Error('缺少預警')}
  for(let i=0;i<8;i++){
   wait(true);const hp=g.hp,q=g.warning.position,r=g.warning.scale.x
   p.set(q.x+r+(i<4?.15:-.15),0,q.z)
   wait(false)
   if(i<4?hp!==g.hp:hp<=g.hp)throw Error('紅圈判定 '+i)
   p.set(0,0,5.9)
   if(Math.abs(parseFloat(document.getElementById('life').style.width)-100*g.hp/Azure.hp(50))>.001)throw Error('血條比例')
  }
  g.target.hp=10 // 僅測尾刀
  for(let i=0;i<36&&g.target;i++){
   if(g.warning.visible){p.set(0,0,5.9);wait(false)}
   p.set(0,0,-.3)
   document.getElementById('strike').click()
   for(let j=0;j<14;j++)tick()
  }
  if(g.zone!==2||g.target||g.actors[2][0].root.visible)throw Error('首領擊敗 '+g.zone+' '+g.hp+' '+g.actors[2][0].hp)
  StarStore.d.level=5;document.getElementById('back').click();document.getElementById('actions').firstChild.click()
  if(g.hp!==212||g.zone!==0)throw Error('回血')
  frame();return true
 })
 console.log('四尺寸 HUD、血條、四種紅圈內外、首領擊敗及回村通過')
 for(let batch=0;batch<2;batch++){
  await evaluate('StarStore.d.gold=25000;StarStore.save();true')
  await send('Page.reload')
  for(let n=0;n<80;n++){
   await new Promise(r=>setTimeout(r,250))
   if(await evaluate('!!window.world3D && world3D.game.gold===25000'))break
  }
  await evaluate('('+function(start){
   const {game:g,hero,frame,free}=world3D,p=hero.position
   const press=id=>document.getElementById(id).click(),choose=i=>document.getElementById('actions').children[i].click()
   for(let j=0;j<5;j++){
    const i=(start+j)%6
    p.set(72,0,84.25);g.tick(.04,0);press('use');choose(i);choose(0)
    if(g.zone!==[1,3,4,5,6,7][i]||!free(p.x,p.z))throw Error('傳送落點')
    const monsters=g.actors[g.zone]
    frame()
    if(!free(0,460)||free(0,469)||!monsters.some(a=>a.home.length()>410))throw Error('野外分布')
    if(p.distanceTo(world3D.camera.position)<9)throw Error('落地鏡頭 '+i)
    for(let n=0;n<39;n++)g.tick(.05,n*.05)
    if(g.hp!==212||monsters.length!==44||!monsters.every(a=>a.hp>0&&a.root.visible&&a.home.distanceTo(p)>=8&&a.root.position.equals(a.home)&&free(a.home.x,a.home.z)))throw Error('出生保護 '+i)
    frame()
    const foe=monsters[0]
    p.copy(foe.home);p.z+=1.3
    for(let k=0;k<25;k++)g.tick(.05,k*.05)
    if(g.hp>=212)throw Error('近戰未命中')
    press('back');choose(0)
   }
   p.set(72,0,84.25);g.tick(.04,0);press('use');choose(0);choose(0)
   if(g.gold!==0||g.zone!==0||document.getElementById('guide').textContent!=='金幣不足')throw Error('餘額不足')
   return true
  }.toString()+')('+batch*5+')')
 }
 console.log('六個野外輪替十次，安全出生、保護與金幣不足通過')
}
