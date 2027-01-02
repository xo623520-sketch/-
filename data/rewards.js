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
// 地圖與類型分開抽，怪種數量不影響兩類任務的機率。
function drawHunt(groups,level,random=Math.random){
 const maps=StarStore.maps.map((_,id)=>id).filter(id=>id!==0&&id!==2&&StarStore.maps[id]<=level)
 if(!maps.length)return null
 return makeHunt(groups,maps[Math.floor(random()*maps.length)],null,random)
}
function makeHunt(groups,id,legacy,random=Math.random){
 const group=groups[id]
 const low=group.find((name,i)=>Azure.monster(name,i)===80)
 const medium=group.filter((name,i)=>Azure.monster(name,i)===300)
 const ordinary=legacy?legacy===low:random()<.5
 const mid=legacy&&!ordinary?legacy:medium[Math.floor(random()*medium.length)]
 const names=ordinary?[low]:[mid]
 return {id,type:names.join('、'),n:names.length*25,targets:names.map(name=>({name,kills:0}))}
}
function huntXP(lv){return lv<=10?100:lv<=24?250:lv<=44?500:1000}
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
   d.huntDate=key;d.turns=0;d.huntGems=0;d.daily=0;d.hunt=null;d.chests=[]
  }
  d.huntGems??=Math.min(20,d.turns*2)
  d.chests??=[]
  if(d.hunt?.targets?.length>1){
   const t=d.hunt.targets[0];t.kills=Math.min(25,d.daily);d.daily=t.kills
   Object.assign(d.hunt,{targets:[t],type:t.name,n:25})
  }
  if(d.hunt&&!d.hunt.targets){
   const old=d.hunt
   d.previousHunt={...old,daily:d.daily}
   d.hunt=null;d.daily=0
   if(game.groups[old.id]?.includes(old.type)&&old.id!==2&&StarStore.maps[old.id]<=d.level){
    if(Azure.monster(old.type,game.groups[old.id].indexOf(old.type))>=900)return
    const next=makeHunt(game.groups,old.id,old.type)
    const target=next.targets.find(t=>t.name===old.type)
    if(target){d.hunt=next;target.kills=d.daily=Math.min(25,d.previousHunt.daily)}
   }
  }
 }
 function count(type){
  reset()
  const q=d.hunt
  if(!q||game.zone!==q.id)return
  const target=q.targets.find(t=>t.name===type)
  if(!target||target.kills>=25)return
  target.kills++;d.daily++
  if(d.daily===q.n)setTimeout(()=>{if(d.hunt===q&&!ui.current()&&game.hp>0)show('任務')},0)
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
  const valid=()=>{reset();return key===d.huntDate&&turn===d.turns&&turn<20&&d.hunt===q}
  line('討伐魔獸　'+turn+' / 20 次　｜　任務藍鑽　'+d.huntGems+' / 20 顆')
  line('清晨 5 點重置　·　指定怪物 25 隻')
  const prizes=line('');prizes.className='huntPrize'
  for(const [k,v] of [['紅藥水',10],['EXP',huntXP(lv)],['藍鑽',1]]){
   const el=document.createElement('span');itemIcon(el,k);el.append(k+' ×'+v);prizes.append(el)
  }
  const boxes=line('');boxes.className='chestStrip'
  // 活躍值：每完成 1 次討伐 +3，上限 60。三箱強化石 2、2、6，武器與防具各半。
  const active=Math.min(60,turn*3)
  for(const [i,need,each] of [[0,20,1],[1,40,1],[2,60,3]]){
   const taken=d.chests.includes(i),ready=!taken&&active>=need
   const span=document.createElement('span');span.textContent=need+' · '+(taken?'已領取':ready?'可領取':'未領取');boxes.append(span)
   if(!ready)continue
   span.className='ready';span.setAttribute('role','button');span.tabIndex=0
   span.onclick=()=>{
    reset()
    if(key!==d.huntDate||d.chests.includes(i)||d.turns*3<need)return show(elder?'村長':'任務','每日')
    if(grant({武器石:each,防具石:each},()=>d.chests.push(i))){show(elder?'村長':'任務','每日');say('武器石 ×'+each+'　防具石 ×'+each)}
   }
   span.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();span.onclick()}}
  }
  line('活躍 '+active+' / 60')
  if(turn>=20)return line('今日委託已完成')
  if(!q){
   if(!elder){
    line('請向初見村村長接取指定怪物委託。')
    btn(game.zone?'免費回村':'前往村長',()=>{ui.close();game.manual();if(game.zone)game.confirm(0);else game.interact(game.actors[0][5])})
    return
   }
   line('村子遭受魔物的襲擊，希望有正義的勇士幫忙去消滅，你願意協助村子去消滅魔物嗎？')
   btn('願意',()=>{
    if(!valid()||game.zone||game.p.distanceTo(game.actors[0][5].root.position)>3.65)return show('任務')
    d.hunt=drawHunt(game.groups,d.level)
    if(!d.hunt)return say('等級不足')
    d.daily=0;game.sync()
    ui.close();ui.game.manual();say('已接取 · '+game.names[d.hunt.id]+'　'+d.hunt.targets.map(t=>t.name+' ×25').join('、'))
   })
   btn('稍後再來',ui.close);return
  }
  const xp=huntXP(lv)
  const gem=Number(d.huntGems<20),even=turn%2===1
  line(game.names[q.id]+' · '+q.targets.map(t=>t.name+' '+t.kills+'/25').join('　'))
  if(even)line('強化石二選一')
  for(const k of even?['武器石','防具石']:['']){
   const b=btn('領取'+(k||'獎勵'),()=>{
    if(!valid()||q.targets.some(t=>t.kills!==25)||d.level!==lv)return show('任務')
    if(grant(k?{[k]:1,紅藥水:10}:{紅藥水:10},()=>{
     d.daily=0;d.hunt=null;d.turns++;d.diamonds+=gem;d.huntGems+=gem;game.gain(xp)
    })){
     show(elder?'村長':'任務');say((k?k+' ×1　':'')+'紅藥水 ×10　經驗 +'+xp+'　藍鑽 +'+gem)
    }
   });if(k)itemIcon(b,k);b.disabled=d.daily<q.n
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
