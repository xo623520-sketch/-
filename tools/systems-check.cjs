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
  ui.show('商店');click('購買');assert(d.gold===49880&&d.bag['紅藥水']===qty+1,'商店')
  ui.show('簽到');click('簽到領取');assert(d.sign.length===1&&!document.querySelector('#page').innerText.includes('簽到領取'),'簽到')
  ui.show('郵件');click('一鍵領取');const after=d.gold;click('一鍵領取')
  assert(d.gold===after&&d.bag['紅藥水']===qty+6,'郵件')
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
  p.set(2,0,5);tick(1);document.getElementById('use').click()
  for(let i=0;i<2;i++)document.getElementById('actions').firstChild.click()
  if(g.zone!==1)throw Error('捕寵地點')
  tick(42);p.copy(g.api.wild[1].home)
  const random=Math.random
  try{
   Math.random=()=>.9;g.api.capture()
   if(g.hp>=100||d.pets.length)throw Error('捕寵反擊')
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
 console.log('19 個選單、倉庫、購物、簽到、郵件、分頁通訊、過橋、捕寵反擊及掛機擊殺通過')
}
