'use strict'
// 正式活動由營運決定，公開網頁只適用本機體驗，不能保護付費序號。
const eventCodes=new Map([['STAR20',{紅藥水:20}]])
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
  const xp=lv===50?0:lv*16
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
  line('活動序號 · 獎勵直接放入背包，每個本機角色限領一次')
  line('活動補給 · STAR20　紅藥水 20 瓶　'+(d.redeemed?.includes('STAR20')?'已領取':'可領取'))
  const input=field('text','');input.placeholder='輸入活動序號';input.maxLength=64
  btn('兌換',()=>{
   const k=input.value.trim().toUpperCase(),items=eventCodes.get(k)
   if(!items)return say('序號無效或活動尚未開放')
   if(d.redeemed?.includes(k))return say('此角色已領取')
   if(grant(items,()=>{(d.redeemed??=[]).push(k)})){
    show('序號');say('已放入背包 · '+Object.entries(items).map(([k,v])=>k+' ×'+v).join('、'))
   }
  })
 }
 return {daily,code,count,reset}
}
