'use strict'
// 正式活動由營運決定，公開網頁只適用本機體驗，不能保護付費序號。
const eventCodes=new Map([['STAR20',{紅藥水:20}],['VIP666',Object.fromEntries(Azure.stones.map(k=>[k,5]))]])
function hunting(ui){
 const {d,day,rewardGear,give}=StarStore
 const {game,btn,field,line,show,say,row}=ui
 function reset(){
  const now=new Date()
  now.setHours(now.getHours()-5)
  const key=now.toDateString()
  d.diamonds??=0
  if(d.huntDate!==key){
   if(!d.huntDate)d.previousHunt={daily:d.daily,turns:d.turns,today:d.today}
   d.huntDate=key;d.turns=0;d.daily=0;d.hunt=null
  }
 }
 function count(type){
  reset()
  if(d.hunt&&d.hunt.type===type&&d.daily<d.hunt.n){
   d.daily++
   if(d.daily===d.hunt.n)setTimeout(()=>{if(d.hunt&&d.daily===d.hunt.n&&!ui.current()&&game.hp>0)show('任務')},0)
  }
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
 function daily(elder=false){
  reset()
  const q=d.hunt,lv=d.level,turn=d.turns,key=d.huntDate
  const valid=()=>{reset();return key===d.huntDate&&turn===d.turns&&turn<10&&d.hunt===q}
  line('每日狩獵　'+turn+' / 10　◆ '+(turn*2)+' / 20　清晨 5 點重置')
  if(turn>=10)return line('今日委託已完成')
  if(!q){
   if(!elder){
    line('請向新手村村長接取指定怪物委託。')
    if(!game.zone)btn('前往村長',()=>{ui.close();game.manual();game.walkTo(game.actors[0][5].root.position.clone())})
    return
   }
   line('村子遭受魔物的襲擊，希望有正義的勇士幫忙去消滅，你願意協助村子去消滅魔物嗎？')
   btn('願意',()=>{
    if(!valid()||game.zone||game.p.distanceTo(game.actors[0][5].root.position)>3.65)return show('任務')
    const pool=game.groups.flatMap((group,id)=>id===2?[]:group.map((type,i)=>({type,id,n:Azure.monster(type,i)===300?25:50})))
    d.hunt=pool[Math.floor(Math.random()*pool.length)]
    show('村長')
   })
   btn('稍後再來',ui.close);return
  }
  // TODO 25 級後暫用 2.5%。
  const xp=lv>=50?0:Math.round(StarStore.need(lv)*(lv<25?.05:.025))
  line(game.names[q.id]+' · '+q.type+'　'+d.daily+' / '+q.n)
  line('經驗 +'+xp+'　紅藥水 ×20　藍鑽 +2　強化石二選一')
  for(const k of ['武器石','防具石']){
   const b=btn('領取'+k,()=>{
    if(!valid()||d.daily<q.n||d.level!==lv)return show('任務')
    if(grant({[k]:1,紅藥水:20},()=>{d.daily=0;d.hunt=null;d.turns++;d.diamonds+=2;game.gain(xp)})){
     show(elder?'村長':'任務');say(k+' ×1　紅藥水 ×20　經驗 +'+xp+'　藍鑽 +2')
    }
   });itemIcon(b,k);b.disabled=d.daily<q.n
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
     (d.redeemed??=[]).push(k);StarStore.bindItems(items)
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
