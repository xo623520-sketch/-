'use strict'
// 正式活動由營運決定，公開網頁只適用本機體驗，不能保護付費序號。
const eventCodes=new Map([
 ['45384562b63827ec2d08317fe498eae47f0ad429dabcfc88d246695128f802af',{id:'supply',items:{紅藥水:20}}],
 ['8ce9ccba49e7dbc76fead4996190c16cb501ce19f8b97db3be484506f8be03be',{id:'wolf',items:Object.fromEntries(Azure.stones.map(k=>[k,5]))}]
])
async function couponKey(value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
}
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
  line('今日完成　'+turn+' / 10 次　｜　任務藍鑽　'+(turn*2)+' / 20 顆')
  line('清晨 5 點重置　·　指定怪 50 隻，中型怪 25 隻')
  if(turn>=10)return line('今日委託已完成')
  if(!q){
   if(!elder){
    line('請向新手村村長接取指定怪物委託。')
    btn(game.zone?'免費回村':'前往村長',()=>{ui.close();game.manual();if(game.zone)game.confirm(0);else game.interact(game.actors[0][5])})
    return
   }
   line('村子遭受魔物的襲擊，希望有正義的勇士幫忙去消滅，你願意協助村子去消滅魔物嗎？')
   btn('願意',()=>{
    if(!valid()||game.zone||game.p.distanceTo(game.actors[0][5].root.position)>3.65)return show('任務')
    const pool=game.groups.flatMap((group,id)=>id===2?[]:group.map((type,i)=>({type,id,n:Azure.monster(type,i)===300?25:50})))
    d.hunt=pool[Math.floor(Math.random()*pool.length)]
    ui.close();ui.game.manual();say('已接取 · '+game.names[d.hunt.id]+'　'+d.hunt.type+' ×'+d.hunt.n)
   })
   btn('稍後再來',ui.close);return
  }
  // TODO 25 級後暫用 2.5%。
  const xp=lv>=50?0:Math.round(StarStore.need(lv)*(lv<25?.05:.025))
  line(game.names[q.id]+' · '+q.type+'　擊殺 '+d.daily+' / '+q.n+' 隻')
  const reward=line('經驗 +'+xp+'　紅藥水 ×20　藍鑽 +2　強化石二選一')
  reward.className='prize';itemIcon(reward,'紅藥水')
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
  line('同一瀏覽器共用試玩帳號，每組限領一次。')
  const input=field('password','');input.autocomplete='off';input.spellcheck=false;input.placeholder='輸入活動序號';input.maxLength=64
  btn('兌換',async()=>{
   const raw=input.value.trim().toUpperCase()
   if(!raw||!crypto.subtle)return say('請在安全連線下輸入序號')
   const reward=eventCodes.get(await couponKey(raw))
   input.value=''
   if(!reward)return say('序號無效或活動尚未開放')
   const {id:k,items}=reward
   if(!navigator.locks)return say('請使用支援安全鎖的 HTTPS 瀏覽器')
   try{await navigator.locks.request('azure.claim',()=>{
    if([k,raw].some(x=>localStorage.getItem('azure.claim.'+x)||StarStore.list().some(a=>a.redeemed?.includes(x))))return say('此帳號已領取')
    const key='azure.claim.'+k
    localStorage.setItem(key,d.name)
    if(!grant(items,()=>{
     (d.redeemed??=[]).push(k);StarStore.bindItems(items)
     if(k==='wolf'){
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
