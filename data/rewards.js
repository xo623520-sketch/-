'use strict'
// 正式活動由營運決定，公開網頁只適用本機體驗，不能保護付費序號。
const eventCodes=new Map([['STAR20',{紅藥水:20}],['VIP666',Object.fromEntries(Azure.stones.map(k=>[k,5]))]])
function hunting(ui){
 const {d,day,rewardGear,give}=StarStore
 const {game,btn,field,line,show,say,row}=ui
 function reset(){
  if(d.today!==day()){d.today=day();d.daily=0;d.turns=0}
  if(!Number.isInteger(d.turns))d.turns=0
  d.daily=Math.min(d.daily,1000-d.turns*50)
 }
 function count(){
  reset()
  if(d.turns*50+d.daily<1000)d.daily++
 }
 function grant(items,update){
  const next={...d.bag}
  for(const [item,n] of Object.entries(items))if(n&&!give(item,n,next))return say('背包空間不足，獎勵仍保留')
  const before=JSON.stringify(d)
  d.bag=next;update()
  if(!game.sync()){
   Object.assign(d,JSON.parse(before))
   return say('無法存檔，未發獎。請確認儲存空間。')
  }
  return true
 }
 function daily(){
  reset()
  const lv=d.level,today=d.today,turn=d.turns
  // TODO 單次經驗暫採本級基礎需求的八成，25 級之後不隨額外需求增加。
  const xp=lv===50?0:Math.round(StarStore.need(lv)*(lv<25?.8:.4))
  line('每日狩獵　已完成 '+turn+' / 20　累積擊殺 '+(turn*50+d.daily)+' / 1000')
  if(turn===20)return line('今日已完成，午夜重置')
  line('任意地圖合計 50 隻 · '+Math.min(d.daily,50)+' / 50　可領 '+Math.floor(d.daily/50)+' 次')
  line('經驗 +'+xp+'　紅藥水 20 瓶　Lv.'+lv+' 裝備二選一')
  for(const slot of [0,3]){
   const k=rewardGear(d.job,slot,lv)
   const r=row(k);itemIcon(r,k)
   const b=btn('選擇並領取',()=>{
    reset()
    if(today!==d.today||turn!==d.turns||d.daily<50||lv!==d.level||d.turns>=20)return show('任務')
    if(grant({[k]:1,紅藥水:20},()=>{d.daily-=50;d.turns++;game.gain(xp)})){
     show('任務');say('已領取 '+k+'、紅藥水 20 瓶、經驗 +'+xp)
    }
   },r)
   b.disabled=d.daily<50
  }
 }
 function code(){
  const claimed=k=>!!localStorage.getItem('azure.claim.'+k)||StarStore.list().some(a=>a.redeemed?.includes(k))
  line('同一瀏覽器共用試玩帳號，每組限領一次。')
  for(const [k,text] of [['STAR20','紅藥水 20 瓶'],['VIP666','小霜狼、金幣 100,000、三種進階石各 5']])line(k+' · '+text+'　'+(claimed(k)?'已領取':'可領取'))
  line('首充預覽 · 櫻花狐與櫻花 +1 套裝（10 等強度，不可強化）。尚未開放付款。')
  const input=field('text','');input.placeholder='輸入活動序號';input.maxLength=64
  btn('兌換',async()=>{
   const k=input.value.trim().toUpperCase(),items=eventCodes.get(k)
   if(!items)return say('序號無效或活動尚未開放')
   if(!navigator.locks)return say('請使用支援安全鎖的 HTTPS 瀏覽器')
   try{await navigator.locks.request('azure.claim',()=>{
    if(claimed(k))return say('此帳號已領取')
    const key='azure.claim.'+k
    localStorage.setItem(key,d.name)
    if(!grant(items,()=>{
     (d.redeemed??=[]).push(k)
     if(k==='VIP666'){
      d.gold+=100000
      if(!d.pets.some(x=>x.kind===0))d.pets.push(Azure.companion(0))
      if(game.wild[game.zone]?.kind===0)game.wild[game.zone].root.visible=false
     }
    })){localStorage.removeItem(key);return}
    show('序號');say('已放入背包 · '+Object.entries(items).map(([k,v])=>k+' ×'+v).join('、'))
   })}catch{say('無法確認兌換紀錄，請檢查儲存權限')}
  })
 }
 return {daily,code,count,reset}
}
