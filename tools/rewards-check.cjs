'use strict'
// 隔離瀏覽器專用，正式遊戲沒有這些測試資料及機率覆寫。
module.exports=async({evaluate,snapshot})=>{
 const run=fn=>evaluate('('+fn.toString()+')()')
 const wait=async(expr)=>{
  for(let i=0;i<90;i++){
   await new Promise(r=>setTimeout(r,300))
   try{if(await evaluate(expr))return}catch(e){if(!/context/i.test(e.message))throw e}
  }
  throw Error('切換角色逾時 '+expr)
 }
 await run(async()=>{
  const {d,need,catalog,rewardGear}=StarStore,{game:g}=world3D,ui=g.sys
  const $=s=>document.querySelector(s),btn=(s,i=0)=>[...document.querySelectorAll('#page button')].filter(b=>b.textContent===s)[i]
  const ok=(v,m)=>{if(!v)throw Error(m)}
  if(ui.current()==='任務')$('#exit').click()
  ok(!ui.current(),'關閉領獎面板')
  for(let job=0;job<4;job++){
   const fresh=StarStore.fresh('星河',job)
   ok(fresh.skills.join()==='0,1'&&fresh.auto.spells.join()==='0','四職新角初始技能 '+job)
   const book=Object.keys(fresh.bag).find(k=>k.endsWith('技能書'))
   const el=document.createElement('div')
   $('#page').append(el)
   const icon=itemIcon(el,book)
   ok(getComputedStyle(icon).backgroundImage.includes('skill-book.webp'),'技能書圖示 '+book)
   el.remove()
  }
  // 每個地圖區間檢查類型邊界，涵蓋僅一種中怪的魔王城。
  for(const level of [5,9,10,14,15,19,20,23,24,35,36,50]){
   const eligible=[1,3,4,5,6,7].filter(id=>StarStore.maps[id]<=level)
   for(const [j,id] of eligible.entries())for(const type of [0,.499999,.5,.999999]){
    for(const offset of [.001,.999]){
     const sequence=[(j+offset)/eligible.length,type,offset]
     const q=drawHunt(g.api.groups,level,()=>sequence.shift())
     ok(q.id===id&&q.n===25&&q.targets.length===1,'地圖等機率與任務各半')
     const group=g.api.groups[id]
     const mid=group.filter((v,i)=>Azure.monster(v,i)===300)
     if(type>=.5)ok(q.targets.at(-1).name===(offset<.5?mid[0]:mid.at(-1)),'中怪均勻抽取')
     if(type<.5)ok(q.targets[0].name===group[0],'普通任務含低血怪')
    }
   }
  }
  const original=g.gold
  d.gold=20000
  const before=g.gold
  $('#back').click();$('#actions button').click()
  ok(g.zone===0&&g.gold===before,'免費回村')
  for(let j=0;j<2;j++){
   g.api.p.set(72,0,84.25);g.tick(.05,0)
   ok(!$('#use').hidden&&$('#use').textContent==='傳送師','回村後傳送師 '+[g.api.p.toArray(),$('#use').textContent,g.zone,ui.current()])
   $('#use').click();$('#actions button').click();$('#actions button').click()
   ok(g.zone===1&&g.gold===before-5000*(j+1),'回村後再次傳送')
   $('#back').click();$('#actions button').click()
  }
  d.gold=original
  ok(document.querySelectorAll('aside button').length===3&&document.querySelectorAll('#wheel .skillArt').length===5,'功能圖示')
  $('#menu').click()
  ok(!btn('寵物')&&$('#page .lootIcon'),'背包分類與圖示')
  ok($('#page .item .decIcon').getBoundingClientRect().width>=56&&document.querySelectorAll('#page .grid .item').length===40,'背包大圖及空格')
  ok(!$('#page').textContent.includes('技能書')&&$('#page').textContent.includes('盾擊'),'技能書僅顯示招式')
  ok(getComputedStyle($('#page .decIcon')).backgroundBlendMode==='normal','道具不得與底色相乘變黑')
  const stoneIcons=document.createElement('div')
  for(const k of Azure.stones)itemIcon(stoneIcons,k)
  ok(new Set([...stoneIcons.children].map(n=>n.dataset.stone)).size===3,'進階石標記')
  ok(getComputedStyle($('#tabs')).display==='none','預設收合')
  $('#sections').click();ok(getComputedStyle($('#tabs')).display!=='none','展開選單')
  $('#sections').click()
  ok(document.querySelectorAll('#wheel button').length===5&&document.querySelectorAll('#quick .decIcon').length>=2,'五鍵與藥水')
  const image=new Image();image.src=getComputedStyle($('#page .lootIcon.decIcon')).backgroundImage.slice(5,-2)
  await image.decode();ok(image.naturalWidth===640&&image.naturalHeight===512,'圖示載入')
  ui.close()
  ui.show('技能')
  ok(document.querySelectorAll('#page .skillRow').length===11&&document.querySelectorAll('#page .learned').length===d.skills.length,'技能圖片與已學數')
  ok(document.querySelectorAll('#page .skillRow .skillArt').length===11&&$('#page').textContent.includes('重擊震波'),'五十級技能')
  ui.close()
  $('#tasks').click()
  ok(ui.current()==='任務'&&btn('主線')&&btn('支線')&&btn('每日')&&$('#page progress'),'主畫面任務')
  btn('支線').click();ok(btn('前往成就'),'支線')
  btn('主線').click();ok($('#page .objective'),'主線')
  const known=d.skills.slice()
  ui.show('技能');btn('配置').click();btn('技能位 4').click();ui.close()
  ok(d.bar[3]===known[0]&&$('#wheel').children[3].textContent==='騎士斬','技能鍵配置')
  $('#openChat').click();ok(ui.current()==='聊天'&&getComputedStyle($('#console')).resize==='both','聊天開啟與縮放');ui.close()
  d.hunt=null;d.daily=d.turns=0;ui.close()
  g.api.p.copy(g.actors[0][5].root.position);g.tick(.05,0);$('#use').click()
  ok(ui.current()==='村長'&&!$('#tabs').children.length&&btn('願意'),'村長對話')
  btn('願意').click()
  ok(d.hunt&&d.hunt.id!==2&&[25,50].includes(d.hunt.n),'每日委託')
  d.level=15;d.xp=0
  const old=d.bag,blue=old.藍藥水,pot=()=>d.bag.紅藥水,qty=pot(),unused=rewardGear(0,0,15)
  const stones=[old.武器石,old.防具石],diamonds=d.diamonds
  for(let i=0;i<20;i++){
   if(i){ui.show('村長');btn('願意').click()}
   const {n,id,targets}=d.hunt
   ok(id&&id!==2&&StarStore.maps[id]<=d.level&&n===targets.length*25,'任務地圖與等級')
   const group=g.api.groups[id]
   ok(targets.every((t,j)=>Azure.monster(t.name,group.indexOf(t.name))<900),'排除強怪')
   ui.hud(.3,0)
   ok(!ui.current()&&targets.every(t=>$('#tracker').textContent.includes(t.name)),'接取追蹤')
   ui.count(targets[0].name);ok(!d.daily,'村莊不計')
   g.api.confirm(id);d.gold+=5000;$('#actions button').click()
   ok(g.zone===id,'進入指定地圖')
   ui.count('深海海妖王');ok(!d.daily,'排除首領')
   for(const t of targets)for(let j=0;j<24;j++)ui.count(t.name)
   if(n!==25)throw Error("任務目標應為 25")
   const label=i%2?(i%4===1?'領取防具石':'領取武器石'):'領取獎勵'
   ui.show('任務');ok(btn(label).disabled&&d.daily===n-1,'不足不可領')
   ui.count(targets.at(-1).name);ui.close()
   g.api.confirm(0);$('#actions button').click()
   g.api.p.copy(g.actors[0][5].root.position);ui.show('村長')
   if(!i){
    d.bag=Object.fromEntries(Array.from({length:40},(_,i)=>['測試'+i,1]))
    btn(label).click()
    ok(d.daily===n&&!d.turns&&!d.xp,'背包滿')
    d.bag=old
   }
   const b=btn(label);b.click();b.click()
   ok(d.turns===i+1&&d.diamonds===diamonds+i+1&&!d.hunt,'防重領')
  }
  ok(!btn('願意')&&pot()===qty+200&&d.bag.武器石===stones[0]+5&&d.bag.防具石===stones[1]+5&&d.level===16&&d.xp===5000-need(15),'二十輪獎勵')
  d.huntDate='昨天';ui.show('村長');ok(d.turns===0&&btn('願意'),'跨日重置')
  ui.show('商城');ok(btn('購買禮包')&&$('#page').textContent.includes('金幣 '+d.gold.toLocaleString()),'商城餘額')
  btn('藍鑽充值').click();ok(!btn('$50　◆ 300'),'未定充值方案')
  btn('限時特惠').click();btn('首充 $50 · 預覽付款').click();btn('取消付款').click()
  btn('首充 $50 · 預覽付款').click();btn('確認試算').click()
  ok($('#page').textContent.includes('未扣款')&&d.diamonds===diamonds+20,'試算不入帳')
  btn('返回商城').click()
  btn('精選禮包').click();ok(btn('購買禮包').disabled&&!btn('確定'),'餘額不足禁止購買')
  ok(d.diamonds===diamonds+20,'餘額不足')
  d.diamonds=280;const 石=[d.bag.武器石||0,d.bag.防具石||0];ui.show('商城');btn('購買禮包').click();btn('確定').click()
  ok(!d.diamonds&&d.bag.喇叭===1&&d.bag.進階石===1&&d.bag.經驗藥水===2&&d.bag.武器石===石[0]+1&&d.bag.防具石===石[1]+1&&d.bag.藍藥水===blue+30&&pot()===qty+230,'禮包內容')
  ok([1,10,11,24,25,44,45,50].map(huntXP).join()==='100,100,250,250,500,500,1000,1000','每日分級')
  ok(Object.keys(StarStore.prices).length===10&&!whiteOpen(),'十項商店及白夜鎖定')
  const bagCopy={...d.bag},oldXP=d.xp
  g.api.use('經驗藥水');g.api.gain(1);g.api.gain(1)
  ok(d.xp===oldXP+3&&d.expUntil>Date.now()+1790000,'經驗藥水')
  d.xp=oldXP;d.expUntil=0;d.diamonds=560;ui.show('商城');btn('購買禮包').click();btn('確定').click()
  ok(d.diamonds===280&&btn('今日已購滿').disabled,'每日限兩次')
  d.diamonds=0;d.bag=bagCopy
  const sign=d.sign,pets=d.pets.slice(),gold=d.gold,chain=d.chain
  d.sign=Array.from({length:29},(_,i)=>StarStore.day()-i-1);ui.show('簽到');btn('簽到領取').click()
  ok(d.pets.some(a=>a.kind===3)&&!btn('簽到領取'),'兔子簽到')
  Object.assign(d,{sign,pets,gold,chain,xp:oldXP});ui.show('序號')
  const code='TEST-ONLY-A',stock=pot()
  ok($('#page input').type==='password','遮蔽活動碼')
  eventCodes.set(await couponKey(code),[...eventCodes.values()][0])
  for(const value of ['INVALID','STARTEST',' test-only-a ',code]){
   $('#page input').value=value;await btn('兌換').onclick()
  }
  ok(pot()===stock+20&&d.bag.藍藥水===blue+30&&d.redeemed.length===1,'序號及重複兌換')
  ok(d.redeemed[0]==='supply','活動補給序號')
  ui.show('裝備')
  ok(d.worn.length===10&&$('#page').textContent.includes('防禦'),'十格裝備')
  const equipped=d.worn[0]
  btn('卸下').click();world3D.frame()
  ok(!d.worn[0]&&!world3D.arms[1].children[5].visible,'卸下武器外觀')
  btn('一鍵穿戴').click();world3D.frame()
  ok(d.worn[0]===equipped&&world3D.arms[1].children[5].visible,'穿回武器外觀')
  const saved=Math.random
  d.bag.武器石=20;d.worn[0]=unused
  try{
   for(let i=0;i<10;i++){
    ui.show('裝備')
    Math.random=()=>i<4?.999:.009
    btn('強化 '+Azure.enhance[i]+'%').click();btn('確定').click()
    ok(d.worn[0]===rewardGear(0,0,15,i+1),'強化保留等級 '+i)
   }
   btn('強化 上限').click();ok(d.bag.武器石===10,'+10 不再消耗')
   d.worn[0]=rewardGear(0,0,15,4);Math.random=()=>.44
   ui.show('裝備');btn('強化 44%').click();btn('確定').click()
   ok(!d.worn[0]&&d.bag.武器石===9,'失敗消失')
  }finally{Math.random=saved}
  ui.show('地圖')
  ok(!/深海祭壇|報名員/.test($('#page').innerText),'不引導祭壇')
  ok($('.chart').clientWidth>$('#page').clientWidth*.9,'地圖填滿面板')
  ok($('#page .chart canvas')&&document.querySelectorAll('.atlasSide button').length>=8,'地圖側欄')
  ui.show('商店','武器商人')
  ok(!$('#tabs').children.length&&!btn('購買')&&$('#page').textContent.includes('售價待定'),'獨立商店')
  ui.show('商店','雜貨商人');ok(document.querySelectorAll('.goods .row').length===10,'商店十格');btn('石頭').click();ok(document.querySelectorAll('#page .decIcon').length===2,'兩種石頭')
  for(const el of document.querySelectorAll('#page .lootIcon')){
   const r=el.getBoundingClientRect()
   ok(r.width===r.height&&r.width>32,'商店圖示比例')
  }
  btn('全部').click()
  return true
 })
 await snapshot('shop')
 for(const [tab,file] of [['技能','skills'],['商城','mall'],['地圖','region']]){
  await evaluate("world3D.game.sys.show('"+tab+"');true")
  await snapshot(file)
 }
 await run(async()=>{world3D.game.sys.show('背包');return true})
 await snapshot('bag')
 await run(async()=>{world3D.game.sys.show('任務','每日');if(document.querySelectorAll('.chestStrip span').length!==3)throw Error('每日寶箱');return true})
 await snapshot('daily')
 console.log('討伐魔獸 ×20、商城假付款、跨日、滿格、圖集、強化、活動序號與獨立商店通過')
 await run(async()=>{
  const ui=world3D.game.sys
  ui.show('角色')
  ;[...document.querySelectorAll('#page button')].find(b=>b.textContent==='登出換角').click()
  if(ui.current()!=='選擇角色'||!document.querySelector('#exit').hidden)throw Error('選角')
  return true
 })
 await snapshot('picker')
 await run(async()=>{
  document.querySelector('#entry .primary').click()
  document.querySelector('#entry input').value='逐風測試'
  document.querySelectorAll('#entry .classPick button')[1].click()
  document.querySelectorAll('#entry .sexPick button')[1].click()
  document.querySelector('#entry .primary').click()
  return true
 })
 await wait("!!window.world3D&&StarStore.d.name==='逐風測試'&&StarStore.d.job===1&&document.getElementById('heroLabel').textContent==='逐風測試'")
 await run(async()=>{
  if(!StarStore.d.female||StarStore.d.gold!==1000000||StarStore.d.level!==5||StarStore.d.redeemed)throw Error('角色資料混用')
  world3D.game.sys.show('序號')
  eventCodes.set(await couponKey('TEST-ONLY-A'),[...eventCodes.values()][0])
  document.querySelector('#page input').value='TEST-ONLY-A'
  await document.querySelector('#page button').onclick()
  if(StarStore.d.bag.紅藥水!==10||StarStore.d.bag.藍藥水!==6||StarStore.d.redeemed)throw Error('第二名角色重領')
  world3D.game.sys.logout()
  ;[...document.querySelectorAll('#entry .slot')].find(r=>r.textContent.includes('旅人')).querySelector('.enterSlot').click()
  return true
 })
 await wait("!!window.world3D&&StarStore.d.name==='旅人'&&StarStore.d.job===0&&StarStore.d.redeemed?.length===1")
 await run(async()=>{
  const d=StarStore.d,red=d.bag.紅藥水
  world3D.game.sys.show('序號')
  eventCodes.set(await couponKey('TEST-ONLY-A'),[...eventCodes.values()][0])
  document.querySelector('#page input').value='TEST-ONLY-A'
  await document.querySelector('#page button').onclick()
  if(red!==d.bag.紅藥水||d.redeemed.length!==1||!document.querySelector('#notice').textContent.includes('已領取'))throw Error('重新登入重領')
  world3D.game.sys.close()
  return true
 })
 await run(async()=>{
  const {game:g}=world3D,{d,catalog,gearId}=StarStore,ui=g.sys
  const btn=s=>[...document.querySelectorAll('#page button')].find(b=>b.textContent===s)
  const gold=d.gold,stock=Azure.stones.map(k=>d.bag[k]||0)
  ui.show('序號')
  eventCodes.set(await couponKey('TEST-ONLY-B'),[...eventCodes.values()][1])
  document.querySelector('#page input').value='TEST-ONLY-B'
  await Promise.all([btn('兌換').onclick(),btn('兌換').onclick()])
  if(d.gold!==gold+100000||d.pets.filter(p=>p.kind===0).length!==1||Azure.stones.some((k,i)=>d.bag[k]!==stock[i]+5))throw Error('霜狼獎勵 併發兌換')
  const random=Math.random
  try{
   d.worn[0]=gearId(0,0);ui.show('裝備')
   for(const [chance,result] of [[0,1],[0,2],[.99,1]]){
    Math.random=()=>chance
    btn('升品 '+Azure.promote[catalog[d.worn[0]].rank||0]+'%').click()
    btn('確定').click()
    if(catalog[d.worn[0]].rank!==result)throw Error('升品或降級')
   }
  }finally{Math.random=random}
  if(Azure.petHP(30)!==500||Azure.need(10)!==2000||Azure.need(25)!==20000||Azure.need(50)!==200000)throw Error('成長端點')
  const stage=new THREE.Scene(),preview=casting(stage)
  for(let j=0;j<5;j++){
   const gift=StarStore.firstPack(j).items.map(k=>Azure.gear(catalog[k]))
   if(gift[0].low!==22||gift[0].high!==28||gift.reduce((s,v)=>s+v.def,0)!==23)throw Error('首充套裝')
   for(const [t,lo,hi,def] of [[0,2,6,9],[5,100,112,88]]){
    const set=StarStore.gear[j].map((_,i)=>Azure.gear(catalog[gearId(j,i,t)]))
    if(set[0].low!==lo||set[0].high!==hi||set.reduce((n,x)=>n+x.def,0)!==def)throw Error('裝備端點')
   }
   for(const tier of [0,2,3,4,5]){
    const slots=StarStore.gear[j].map((_,i)=>catalog[gearId(j,i,tier)])
    if(slots.length!==10||slots.some((a,i)=>!a||a.i!==i||a.legacy))throw Error('套裝十件 '+j+'/'+tier)
   }
   if(StarStore.firstPack(j).items.some(k=>!catalog[k].gift)||trialSkills[j].length!==11)throw Error('職業資料')
   trialSkills[j].forEach((name,i)=>{
    const skill=Azure.skill(j,i)
    if(!passives.includes(name)){
     preview.cast(name,new THREE.Vector3(),new THREE.Vector3(1,0,2));preview.tick(.25)
     if(!stage.children.length)throw Error(name+' 未產生特效')
     preview.tick(2);if(stage.children.length)throw Error(name+' 特效未回收')
    }
    if(![3,8,20,30].includes(skill.cd)||skill.lv>=30&&skill.book!=='高階技能書')throw Error('技能分級')
   })
  }
  ui.close()
  g.api.p.set(0,0,13);ui.show('擺攤')
  const own=d.bag.紅藥水
  if(StarStore.tradeable('武器進階石'))throw Error('序號綁定')
  const row=[...document.querySelectorAll('#page .row')].find(r=>r.textContent.includes('紅藥水'))
  row.querySelector('input').value='321';await row.querySelector('button').onclick()
  if(!d.stall||d.bag.紅藥水!==own-1)throw Error('開攤')
  ui.show('擺攤');await btn('收攤').onclick()
  if(d.stall||d.bag.紅藥水!==own)throw Error('收攤退貨')
  const seller='逐風測試',other=JSON.parse(localStorage.getItem('sk2:'+seller))
  other.stall={item:'藍藥水',price:123,id:'fixture',x:0,z:13}
  localStorage.setItem('sk2:'+seller,JSON.stringify(other));localStorage.setItem('azure.stall.'+seller,Date.now())
  const money=d.gold,meat=d.bag.藍藥水
  ui.show('擺攤');btn('購買').click()
  if(d.gold!==money)throw Error('提前扣款')
  await btn('確定').onclick()
  if(d.gold!==money-123||d.bag.藍藥水!==meat+1||btn('購買'))throw Error('擺攤扣款')
  ui.close()
  for(const to of [1,3,4,5,6,7,0]){
   const gate=g.api.gates[g.zone].find(e=>e.userData.to===to),before=d.gold
   if(!g.api.free(gate.position.x,gate.position.z)||gate.position.length()<430||!streetRoute(g.api.p,gate.position.clone().setY(0),g.api.free).length)throw Error('光圈落點 '+to)
   g.api.p.copy(gate.position).setY(0);g.tick(.05,1)
   if(g.zone!==to||d.gold!==before)throw Error('光圈通聯 '+[to,g.zone,d.gold,before,document.querySelector('#use').textContent])
  }
  return true
 })
 console.log('霜狼獎勵 併發限領、升降品、五職數值與七段光圈通過')
 console.log('登出、建立妖精、讀回騎士及 補給品共用限領通過')
}
