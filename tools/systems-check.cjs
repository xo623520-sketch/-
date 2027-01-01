'use strict'
module.exports=async({evaluate,snapshot})=>{
 const run=f=>evaluate('('+f.toString()+')()')
 await run(()=>{
  const {game:g,hero,move,frame,free,walkTo}=world3D,p=hero.position
  const {d}=StarStore,ui=g.sys
  const click=t=>[...document.querySelectorAll('#page button')].find(b=>b.textContent===t).click()
  const assert=(v,s)=>{if(!v)throw Error(s)}
  d.gold=50000
  for(const page of '背包 角色 裝備 技能 寵物 地圖 任務 掛機 商店 倉庫 簽到 成就 好友 組隊 聊天 排行 郵件 設置 公告'.split(' ')){
   ui.show(page);assert(ui.current()===page&&document.querySelector('#page').children.length,page)
  }
  ui.show('倉庫');click('存款');assert(d.gold===49900&&d.bank===100,'存款')
  click('提款');assert(d.gold===50000&&d.bank===0,'提款')
  const qty=d.bag['紅藥水']
  ui.show('商店','雜貨商人');click('石頭');click('購買');assert(d.gold===42000&&d.bag.武器石===7,'商店')
  ui.show('簽到');click('簽到領取');assert(d.sign.length===1&&!document.querySelector('#page').innerText.includes('簽到領取'),'簽到')
  ui.show('郵件');click('一鍵領取');const after=d.gold;click('一鍵領取')
  assert(d.gold===after&&d.bag['紅藥水']===qty+5,'郵件')
  ui.close()
  assert(!free(10,34)&&free(0,34)&&free(-29,34)&&free(29,34),'水道')
  p.set(0,0,6);walkTo(new THREE.Vector3(0,0,55))
  for(let i=0;i<360;i++){move(.05);assert(free(p.x,p.z),'南街碰撞')}
  assert(p.z>54,'南街尋路')
  p.set(0,0,37);frame();return true
 })
 await snapshot('south')
 const ok=await run(async()=>{
  const ch=new BroadcastChannel('star.party.v2'),hall=world3D.game.sys.hall
  ch.postMessage({name:'試玩者',type:'here',zone:0,hp:100})
  await new Promise(resolve=>setTimeout(resolve,450))
  const received=hall.online.has('試玩者');ch.close();return received
 })
 if(!ok)throw Error('分頁通訊')
 await run(()=>{
  const {game:g,hero,move,frame}=world3D,p=hero.position,{d}=StarStore
  const tick=n=>{for(let i=0;i<n;i++){move(.05);g.tick(.05,i*.05)}}
  p.set(72,0,84.25);tick(1);document.getElementById('use').click()
  for(let i=0;i<2;i++)document.getElementById('actions').firstChild.click()
  if(g.zone!==1)throw Error('捕寵地點')
  tick(42)
  const pet=g.api.wild[1],food=d.bag['寵物項圈']
  p.copy(pet.home);p.x+=1.25
  g.api.capture()
  if(d.pets.length||d.bag['寵物項圈']!==food)throw Error('滿血禁止捕捉')
  pet.root.updateMatrixWorld(true)
  if(!g.select(new THREE.Raycaster(pet.home.clone().setY(3),new THREE.Vector3(0,-1,0))))throw Error('未選中兔子')
  tick(67)
  if(pet.hp>25||pet.hp<1||g.hp>=212)throw Error('殘血反擊 '+pet.hp+' '+g.hp)
  const random=Math.random
  try{
   if(food||Object.keys(d.bag).some(archivedSave.retired))throw Error('新角未移除舊食物或發放項圈')
   g.api.capture();if(d.pets.length)throw Error('無項圈捕捉')
   d.bag.寵物項圈=2
   Math.random=()=>.9;g.api.capture()
   if(g.hp>=212||d.pets.length)throw Error('捕寵反擊')
   tick(43);Math.random=()=>.1;g.api.capture()
   if(!d.activePet)throw Error('捕寵成功路徑')
  }finally{Math.random=random}
  const count=d.kills;d.opts.red=95;g.api.toggle()
  for(let i=0;i<24&&d.kills===count;i++)tick(20)
  if(d.kills===count)throw Error('掛機找怪及擊殺')
  g.manual();frame();g.api.sync()
  return true
 })
 await snapshot('field')
 await run(()=>{
  const {game:g,move,hero,frame}=world3D,d=StarStore.d,p=hero.position
  const el=id=>document.getElementById(id)
  const tick=n=>{for(let i=0;i<n;i++){move(.05);g.tick(.05,i*.05)}}
  for(const id of [1,3,4,5,6,7]){
   const list=g.actors[id]
   if(list.some((a,i)=>list.slice(i+1).some(b=>a.home.distanceTo(b.home)<=9)))throw Error('出生過密 '+id)
  }
  const back=()=>{el('back').click();el('actions').firstChild.click()}
  const go=i=>{
   p.set(72,0,84.25);tick(1);el('use').click()
   el('actions').children[i].click();el('actions').firstChild.click();tick(41);frame()
  }
  back()
  d.hunt={type:'櫻花史萊姆',id:1,n:25,targets:[{name:'櫻花史萊姆',kills:24}]};d.daily=24;d.turns=0;d.opts.red=85
  const total=d.kills,gold=d.gold
  go(1)
  const start=p.clone()
  el('strike').click()
  for(let i=0;i<350&&d.kills===total;i++)tick(1)
  if(d.daily!==24||p.distanceTo(start)<3||d.kills!==total+1)throw Error('攻擊鍵未追擊 '+p.toArray()+' '+d.daily)
  back();go(0)
  const foe=g.actors[1][0],pet=d.pets[0]
  pet.hp=100
  foe.root.updateMatrixWorld(true)
  const ray=new THREE.Raycaster(foe.home.clone().setY(5),new THREE.Vector3(0,-1,0))
  if(!g.select(ray)||g.target!==foe)throw Error('未選中怪物')
  for(let i=0;i<410&&d.kills===total+1;i++)tick(1)
  if(d.kills!==total+2||d.daily!==25)throw Error('指定怪計數或點怪追擊 '+d.daily)
  if(d.gold>=gold||d.gold<gold-10000)throw Error('野外傳送費用')
  if(pet.hp>=100)throw Error('寵物未助戰')
  const wild=g.api.wild[1]
  if(new THREE.Box3().setFromObject(wild.root).getSize(new THREE.Vector3()).y>.52)throw Error('兔子過大')
  return true
 })
 console.log('攻擊鍵、點選追擊、寵物助戰、兔子比例、出生間距及跨圖合計通過')

 console.log('19 個選單、倉庫、購物、簽到、郵件、分頁通訊、過橋、捕寵反擊及掛機擊殺通過')
}
