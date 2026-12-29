'use strict'
function itemIcon(el,k){
 const a=StarStore.catalog[k]
 if(!a){
  const icons={精選禮包:48,進階石:49,加速藥水:50,強化石:51,武器石:51,防具石:52,喇叭:69,改名卡:70,地圖:54,紅藥水:56,藍藥水:57,肉:58,胡蘿蔔:59,技能書:60,高階技能書:60,復活羽毛:61,回城卷軸:62,寵物:63,倉庫擴充:72,背包:71,背包擴充:71}
  if(k.endsWith('素材')){
   const mob=k.slice(0,-2),alias={荒原劍齒虎:'草原獅王',荒原巨牛:'草原野牛',冰原霜狼:'雪原雪狼',雪姬:'雪女'}
   const index='亡靈法師 冰原巨熊 冰晶狐 哥布林酋長 森林蜘蛛 櫻樹精 櫻花史萊姆 櫻花花妖精 櫻花蜜蜂 死亡騎士 毒蘑菇怪 水晶蜥蜴 沙漠巨人 沙漠毒蠍 沙漠盜墓者 沙蟲 洞窟蝙蝠 翡翠鹿靈 草原獅王 草原野牛 雪原雪狼 雪女 魔族士兵 魔族小惡魔'.split(' ').indexOf(alias[mob]||mob)
   if(index>=0)return azureIcon(el,280+index)
  }
  const index=Azure.stones.indexOf(k)
  if(index<0)return azureIcon(el,icons[k]??65)
  const icon=azureIcon(el,49)
  icon.dataset.stone=['劍','盾','戒'][index]
  icon.title=k
  return icon
 }
 const slot=StarStore.gear[a.job][a.i],rank=a.rank||0
 const n=a.i<7?112+(a.job*6+a.t)*7+a.i:80+['項鍊','耳環','戒指','手鐲'].indexOf(slot)*5+Math.max(0,a.t-1)
 const img=azureIcon(el,n)
 const border=document.createElement('i')
 border.className='grade';border.style.backgroundPosition=(100+rank)%16*100/15+'% 100%'
 img.append(border);el.style.color=Azure.colors[rank]
 return img
}
function ledger(ui){
 const {d,give,catalog,gearId,gear,prices,levels,tiers,stats,save}=StarStore
 const {say,show,line,btn,row,field,list,box,ask,game,bind}=ui
 let category='藥水',merchant='雜貨商人',filter='全部',query='',tier=0,store='雜貨商人'
 const label=k=>catalog[k]?'裝備':k.includes('素材')?'材料':'消耗'
 const price=k=>prices[k]|| (catalog[k]?500*(1+catalog[k].t)+100*catalog[k].n+50*catalog[k].i:320)
 function swap(k,bag,n=1){
  const other=bag===d.bag?d.vault:d.bag
  if(game.zone)return say('請先回新手村')
  if(!(bag[k]>=n)||!give(k,n,other))return say('格數不足或物品已移動')
  give(k,-n,bag);save();show('倉庫')
 }
 function equip(k){
  const a=catalog[k]
  if(!a||!d.bag[k])return
  if(a.job!==d.job||d.level<a.level)return say('職業或等級不符')
  const old=d.worn[a.i]
  give(k,-1)
  if(old&&!give(old)){give(k);return say('背包已滿')}
  d.worn[a.i]=k;save();show('裝備')
 }
 const sellable=k=>!catalog[k]||catalog[k].i<7&&!catalog[k].gift
 function describe(a){
  const stats=Azure.gear(a)
  return Azure.ranks[a.rank||0]+' · '+(a.i<2?'攻擊 '+stats.low+'～'+stats.high:a.i<7?'防禦 '+stats.def:'飾品屬性待 Boss 拍板')+(a.gift?' · 首充限定':'')
 }
 function promote(i){
  const k=d.worn[i],a=catalog[k],rank=a?.rank||0,stone=Azure.stones[i<2?0:i<7?1:2]
  if(!a||a.gift||rank>=5||d.lock.includes(k))return say('無法升品或已鎖定')
  ask('升品 '+k,stone+' ×1 · 成功率 '+Azure.promote[rank]+'%，每階屬性 +5%，失敗降一階，最低凡品。',()=>{
   if(d.worn[i]!==k||d.lock.includes(k)||!give(stone,-1))return say('請確認裝備及進階石')
   const ok=Math.random()*100<Azure.promote[rank]
   d.worn[i]=StarStore.graded(k,ok?rank+1:Math.max(0,rank-1))
   save();show('裝備');say((ok?'升品成功 · ':'升品失敗 · ')+d.worn[i])
  })
 }
 function enhance(i){
  const k=d.worn[i],a=catalog[k],stone=i<2?'武器石':'防具石'
  if(!a||!sellable(k)||a.n>=10||d.lock.includes(k))return say('裝備已鎖或達上限')
  ask('強化 '+k,'消耗 '+stone+' ×1，成功率 '+Azure.enhance[a.n]+'%'+(a.n<4?'':'，失敗裝備消失！'),()=>{
   if(d.worn[i]!==k||!give(stone,-1))return say('缺少強化石')
   const ok=Math.random()*100<Azure.enhance[a.n]
   d.worn[i]=ok?StarStore.graded(StarStore.rewardGear(a.job,i,a.level,a.n+1),a.rank):null
   if(ok)d.enhanced=true
   const note=k+(ok?' 強化成功':' 強化失敗，裝備消失')
   d.enchants.unshift(note);d.enchants.length=Math.min(12,d.enchants.length);show('裝備');say(note)
  })
 }
 function wear(){
  const s=stats()
  line(StarStore.classes[d.job]+'　Lv.'+d.level+'　攻擊 '+s.attack+'　防禦 '+s.def+'　戰力 '+s.power)
  btn('一鍵穿戴',()=>{
   for(const k of Object.keys(d.bag)){
    const a=catalog[k]
    if(a?.job===d.job&&a.level<=d.level&&(!d.worn[a.i]||a.level>catalog[d.worn[a.i]].level||a.level===catalog[d.worn[a.i]].level&&a.n>catalog[d.worn[a.i]].n))equip(k)
   }
   show('裝備')
  })
  btn('卸下全部',()=>{d.worn.forEach((k,i)=>{if(k&&give(k))d.worn[i]=null});show('裝備')})
  d.worn.forEach((k,i)=>{
   const a=catalog[k],r=row(k?k+'　Lv.'+a.level+'　'+describe(a):'空位 · '+gear[d.job][i])
   if(!a)return
   itemIcon(r,k)
   if(sellable(k))btn('強化 '+(a.n===10?'上限':Azure.enhance[a.n]+'%'),()=>enhance(i),r)
   if(!a.gift&&(a.rank||0)<5)btn('升品 '+Azure.promote[a.rank||0]+'%',()=>promote(i),r)
   btn('卸下',()=>{if(!give(k))return say('背包已滿');d.worn[i]=null;show('裝備')},r)
  })
  line(d.enchants.join('\n'))
 }
 function sell(k,n=1){
  if(!sellable(k)||game.zone||d.lock.includes(k)||!Number.isInteger(n)||n<1||!give(k,-n))return say('請在村莊出售未鎖定物品，並核對數量')
  const pay=Math.floor(price(k)/2)*n
  d.gold+=pay;d.buyback.unshift({k,n,pay});d.buyback.length=Math.min(8,d.buyback.length)
  show('商店');say('已售出　+'+pay)
 }
 function detail(k,bag){
  const a=catalog[k]
  line(k+' × '+bag[k]+(a?'　Lv.'+a.level+'　'+describe(a)+'　職業限定 '+StarStore.classes[a.job]:''))
  const n=field('number',1,1,bag[k])
  btn(d.lock.includes(k)?'解鎖':'鎖定',()=>{d.lock=d.lock.includes(k)?d.lock.filter(x=>x!==k):[...d.lock,k];show('背包')})
  if(bag===d.bag){
   if(a)btn('穿戴',()=>equip(k))
   if(['紅藥水','藍藥水','回城卷軸','復活羽毛'].includes(k)){btn('使用',()=>{game.use(k);show('背包')});bind(k)}
   if(k.endsWith('技能書'))btn('學習',()=>show('技能'))
   if(['肉','胡蘿蔔'].includes(k))btn('餵食與捕捉',()=>show('寵物'))
   if(!game.zone&&sellable(k))btn('賣出 $'+Math.floor(price(k)/2)+'／件',()=>sell(k,+n.value))
   btn('丟棄',()=>{const qty=+n.value;ask('丟棄確認',k+' × '+qty,()=>{if(d.lock.includes(k)||qty<1||!give(k,-qty))return say('已鎖定或數量錯誤');show('背包')})})
  }
  if(!game.zone)btn(bag===d.bag?'存入倉庫':'取回',()=>{if(+n.value>0)swap(k,bag,+n.value)})
 }
 function items(bag,vault){
  const grid=box('grid')
  const entries=Object.keys(bag).filter(k=>vault?k.includes(query):filter==='全部'||label(k)===filter)
  for(const k of entries){
   const b=btn((d.lock.includes(k)?'鎖 · ':'')+k+' ×'+bag[k],()=>{ui.clear();btn('返回',()=>show(vault?'倉庫':'背包'));detail(k,bag)},grid)
   itemIcon(b,k);b.className='item';b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/plain',k)
  }
  if(vault){
   grid.ondragover=e=>e.preventDefault()
   grid.ondrop=e=>{const k=e.dataTransfer.getData('text/plain'),other=bag===d.bag?d.vault:d.bag;if(other[k])swap(k,other)}
  }
  if(filter==='全部'&&!vault)for(let i=entries.length;i<40;i++)box('item empty',grid)
 }
 function bag(){
  line('金幣 '+d.gold.toLocaleString()+'　背包 '+Object.keys(d.bag).length+'/40')
  for(const f of ['全部','裝備','消耗','材料'])btn(f,()=>{filter=f;show('背包')},null,filter===f)
  btn('整理',()=>{d.bag=Object.fromEntries(Object.entries(d.bag).sort(([a],[b])=>(label(a)+a).localeCompare(label(b)+b,'zh-TW')));show('背包')})
  items(d.bag,false)
 }
 function vault(){
  if(game.zone)return line('倉庫只在新手村開放。')
  line('身上 $'+d.gold+'　倉庫 $'+d.bank)
  const n=field('number',100,1,999999999)
  for(const [src,dst] of [['gold','bank'],['bank','gold']])btn(src==='gold'?'存款':'提款',()=>{
   const amount=+n.value;if(!Number.isSafeInteger(amount)||amount<=0||d[src]<amount)return say('金額錯誤或不足')
   d[src]-=amount;d[dst]+=amount;show('倉庫')
  })
  line('點選或拖至另一側移動')
  const q=field('search',query);q.placeholder='搜尋物品';btn('搜尋',()=>{query=q.value;show('倉庫')})
  btn('整理',()=>{d.vault=Object.fromEntries(Object.entries(d.vault).sort());show('倉庫')})
  line('倉庫 '+Object.keys(d.vault).length+'/40');items(d.vault,true);line('背包');items(d.bag,true)
 }
 function shop(kind){
  if(kind){store=merchant=kind;category='藥水'}
  document.getElementById('topic').textContent=merchant
  if(game.zone)return line('商店限村莊使用。')
  line('金幣 $'+d.gold.toLocaleString())
  if(merchant==='雜貨商人'){
   for(const s of ['藥水','道具','石頭'])btn(s,()=>{category=s;store=merchant;show('商店')},null,store===merchant&&category===s)
   for(const s of ['出售','回購'])btn(s,()=>{store=s;show('商店')},null,s===store)
   if(category==='道具'&&store===merchant)line('回城卷軸 · 金幣售價待確認')
  }
  if(merchant==='武器商人')btn('鍛造與強化',()=>show('裝備'))
  if(store==='回購'){
   if(!d.buyback.length)line('沒有售出紀錄')
   d.buyback.forEach(({k,n,pay},i)=>itemIcon(btn(k+' ×'+n+' $'+pay,()=>{
    if(d.gold<pay||!give(k,n))return say('金幣或空間不足')
    d.gold-=pay;d.buyback.splice(i,1);show('商店')
   }),k));return
  }
  if(store==='武器商人')list(tiers.map((s,i)=>'Lv.'+levels[i]+' '+s),tier,i=>{tier=+i;show('商店')})
  const selling=store==='出售'
  for(const k of selling?Object.keys(d.bag).filter(sellable):store==='雜貨商人'?Object.keys(prices).filter(k=>(k.endsWith('藥水')?'藥水':k.endsWith('石')?'石頭':'道具')===category):gear[d.job].slice(0,7).map((_,i)=>gearId(d.job,i,tier))){
   const unit=selling?Math.floor(price(k)/2):price(k),r=row(k+(catalog[k]?' · '+StarStore.classes[d.job]+' '+describe(catalog[k]):'')+'　$'+unit+'　持有 '+(d.bag[k]||0))
   itemIcon(r,k)
   const input=field('number',1,1,999,r)
   btn(selling?'出售':'購買',()=>{
    const n=+input.value
    if(!Number.isInteger(n)||n<1||n>999)return say('數量錯誤')
    if(selling)return sell(k,n)
    if(d.gold<unit*n)return say('金幣不足')
    if(!give(k,n))return say('背包已滿')
    d.gold-=unit*n;show('商店');say('已購入 '+k+' ×'+n)
   },r)
  }
 }
 return {背包:bag,倉庫:vault,商店:shop,裝備:wear}
}
