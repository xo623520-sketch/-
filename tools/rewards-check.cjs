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
  const before=g.gold
  $('#back').click();$('#actions button').click()
  ok(g.zone===0&&g.gold===before,'免費回村')
  $('#menu').click()
  ok(!btn('寵物')&&$('#page .lootIcon'),'背包分類與圖示')
  const image=new Image();image.src=getComputedStyle($('#page .lootIcon')).backgroundImage.slice(5,-2)
  await image.decode();ok(image.naturalWidth===1280&&image.naturalHeight===1200,'圖示載入')
  ui.close()
  $('#tasks').click()
  ok(ui.current()==='任務','主畫面任務')
  d.level=15;d.xp=0;d.daily=0;d.turns=0;d.today=StarStore.day()
  for(let i=0;i<49;i++)ui.count()
  ui.show('任務')
  ok(btn('選擇並領取').disabled,'第 49 隻')
  ui.count();ui.show('任務')
  ok(!btn('選擇並領取').disabled,'第 50 隻')
  const old=d.bag
  d.bag=Object.fromEntries(Array.from({length:40},(_,i)=>['測試'+i,1]))
  btn('選擇並領取').click()
  ok(d.daily===50&&!d.turns&&!d.xp,'滿格領獎不可部分入帳')
  d.bag=old
  const blue=d.bag.藍藥水,pot=()=>d.bag.紅藥水,qty=pot(),k=rewardGear(0,3,15),unused=rewardGear(0,0,15)
  const stale=btn('選擇並領取')
  btn('選擇並領取',1).click();stale.click()
  ok(d.daily===0&&d.turns===1&&d.xp===Math.round(need(15)*.8)&&pot()===qty+20&&d.bag[k]===1&&!d.bag[unused]&&catalog[k].level===15,'二選一、經驗及重複提交')
  d.level=10;d.xp=0
  for(let i=0;i<1005;i++)ui.count()
  ok(d.daily===950,'每日擊殺儲備上限')
  for(let i=1;i<20;i++){
   ui.show('任務');btn('選擇並領取').click()
  }
  ok(d.turns===20&&d.daily===0&&pot()===qty+400&&d.bag.藍藥水===blue&&!btn('選擇並領取')&&d.bag[rewardGear(0,0,10)],'第 20 次及等級 10')
  ui.count();ok(!d.daily,'不可第 21 次')
  d.today--;ui.count();ok(d.daily===1&&d.turns===0,'跨日重算')
  ok(need(25)-need(24)>need(24)-need(23),'25 級經驗')
  ui.show('序號')
  const code='STAR20',stock=pot()
  for(const value of ['INVALID','STARTEST',' star20 ',code]){
   $('#page input').value=value;await btn('兌換').onclick()
  }
  ok(pot()===stock+20&&d.bag.藍藥水===blue&&d.redeemed.length===1,'序號及重複兌換')
  ok(d.redeemed[0]===code,'活動補給序號')
  ui.show('裝備')
  ok($('#page .lootIcon')&&$('#page').textContent.includes('防禦'),'裝備圖示')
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
  ui.show('商店','武器商人')
  ok(!$('#tabs').children.length&&document.querySelectorAll('#page .lootIcon').length===7,'獨立商店')
  for(const el of document.querySelectorAll('#page .lootIcon')){
   const r=el.getBoundingClientRect()
   ok(r.width===r.height&&r.width>32,'商店圖示比例')
  }
  return true
 })
 await snapshot('shop')
 await run(async()=>{world3D.game.sys.show('背包');return true})
 await snapshot('bag')
 await run(async()=>{world3D.game.sys.show('任務');return true})
 await snapshot('daily')
 console.log('每日 50 隻 ×20、等級裝備、跨日、滿格、圖集、強化、活動序號與獨立商店通過')
 await run(async()=>{
  const ui=world3D.game.sys
  ui.show('角色')
  ;[...document.querySelectorAll('#page button')].find(b=>b.textContent==='登出換角').click()
  if(ui.current()!=='選擇角色'||!document.querySelector('#exit').hidden)throw Error('選角')
  return true
 })
 await snapshot('picker')
 await run(async()=>{
  document.querySelector('#page input[type=text]').value='逐風測試'
  document.querySelector('#page select').value='1'
  ;[...document.querySelectorAll('#page button')].find(b=>b.textContent==='建立並進入').click()
  return true
 })
 await wait("!!window.world3D&&StarStore.d.name==='逐風測試'&&StarStore.d.job===1")
 await run(async()=>{
  if(StarStore.d.gold!==50000||StarStore.d.level!==5||StarStore.d.redeemed)throw Error('角色資料混用')
  world3D.game.sys.show('序號')
  document.querySelector('#page input').value='STAR20'
  await document.querySelector('#page button').onclick()
  if(StarStore.d.bag.紅藥水!==10||StarStore.d.bag.藍藥水!==6||StarStore.d.redeemed)throw Error('第二名角色重領')
  world3D.game.sys.logout()
  ;[...document.querySelectorAll('#page .row')].find(r=>r.textContent.includes('旅人')).querySelector('button').click()
  return true
 })
 await wait("!!window.world3D&&StarStore.d.name==='旅人'&&StarStore.d.job===0&&StarStore.d.redeemed?.length===1")
 await run(async()=>{
  const d=StarStore.d,red=d.bag.紅藥水
  world3D.game.sys.show('序號')
  document.querySelector('#page input').value='STAR20'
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
  document.querySelector('#page input').value='vip666'
  await Promise.all([btn('兌換').onclick(),btn('兌換').onclick()])
  if(d.gold!==gold+100000||d.pets.filter(p=>p.kind===0).length!==1||Azure.stones.some((k,i)=>d.bag[k]!==stock[i]+5))throw Error('VIP666 併發兌換')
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
  for(let j=0;j<4;j++){
   for(const [t,lo,hi,def] of [[0,2,6,9],[5,100,112,88]]){
    const set=StarStore.gear[j].map((_,i)=>Azure.gear(catalog[gearId(j,i,t)]))
    if(set[0].low!==lo||set[0].high!==hi||set.reduce((n,x)=>n+x.def,0)!==def)throw Error('裝備端點')
   }
   if(StarStore.firstPack(j).items.some(k=>!catalog[k].gift)||trialSkills[j].length!==11)throw Error('職業資料')
   trialSkills[j].forEach((name,i)=>{
    const skill=Azure.skill(j,i)
    if(![3,8,20,30].includes(skill.cd)||skill.lv>=30&&skill.book!=='高階技能書')throw Error('技能分級')
   })
  }
  ui.close()
  for(const to of [1,3,4,5,6,7,0]){
   const gate=g.api.gates[g.zone].find(e=>e.userData.to===to),before=d.gold
   if(!g.api.free(gate.position.x,gate.position.z)||gate.position.length()<3)throw Error('光圈落點 '+to)
   g.api.p.copy(gate.position).setY(0);g.tick(.05,1)
   document.getElementById('use').click()
   if(d.gold!==before)throw Error('提前扣款')
   document.querySelector('#actions button').click()
   if(g.zone!==to||d.gold!==before-(to?5000:0))throw Error('光圈通聯 '+[to,g.zone,d.gold,before,document.querySelector('#use').textContent])
  }
  return true
 })
 console.log('VIP666 併發限領、升降品、四職數值與七段光圈通過')
 console.log('登出、建立妖精、讀回騎士及 STAR20 共用限領通過')
}
