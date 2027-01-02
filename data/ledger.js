'use strict'
function itemIcon(el,k){
 const a=StarStore.catalog[k]
 if(a){
  if(a.t!==0)el.style.border='2px solid '+Azure.colors[a.t]
  // 定案裝備圖：第 0～4 列為各職業新手裝，其後為騎士／妖精／刺客 10～50 級整套。
  const tier=[5,10,20,30,40,50].findIndex(l=>l>=a.level),job=a.job<0?StarStore.d.job:a.job
  if(tier<0||tier&&job>2||!(a.i>=0))return
  const art=document.createElement('i')
  art.className='gearIcon';art.setAttribute('aria-hidden','true')
  art.style.backgroundPosition=(a.i*100/9)+'% '+((tier?5+job*5+tier-1:job)*100/19)+'%'
  el.querySelector('.gearIcon')?.remove();el.prepend(art)
  return
 }
 const icons=['紅藥水','藍藥水','經驗藥水','解毒劑','武器石','防具石','進階石','技能書','寵物項圈',null,'瞬移卷軸','喇叭','改名卡','精選禮包','大紅藥水','大藍藥水','復活羽毛','EXP','藍鑽','強化石']
 const n=icons.findIndex(v=>v&&k.endsWith(v)&&(!k.startsWith('大')||v.startsWith('大')))
 if(n<0)return
 const icon=document.createElement('i')
 icon.className='lootIcon decIcon';icon.setAttribute('aria-hidden','true')
 icon.style.backgroundPosition=n%5*25+'% '+Math.floor(n/5)*100/3+'%'
 if(n===7)icon.classList.add('bookIcon')
 if(n===6)icon.dataset.stone=k
 el.prepend(icon)
 return icon
}
function ledger(ui){
 const {d,give,catalog,gearId,gear,prices,levels,tiers,stats,save}=StarStore
 const {say,show,line,btn,row,field,list,box,ask,game,bind}=ui
 let category='全部',merchant='雜貨商人',filter='全部',query='',tier=0,store='雜貨商人'
 const label=k=>catalog[k]?'裝備':k.includes('素材')?'材料':'消耗'
 const price=k=>prices[k]
 function swap(k,bag,n=1){
  const other=bag===d.bag?d.vault:d.bag
  if(game.zone)return say('請先回初見村')
  if(!(bag[k]>=n)||!give(k,n,other))return say('格數不足或物品已移動')
  give(k,-n,bag);save();show('倉庫')
 }
 function equip(k){
  const a=catalog[k]
  if(!a||!d.bag[k])return
  if(a.job!==-1&&a.job!==d.job||d.level<a.level)return say('職業或等級不符')
  const old=d.worn[a.i]
  give(k,-1)
  if(old&&!give(old)){give(k);return say('背包已滿')}
  d.worn[a.i]=k;save();show('裝備')
 }
 const enhanceable=k=>catalog[k]?.i<6&&!catalog[k].gift
 const sellable=k=>false // 回收價未定，保留舊回購紀錄
 function describe(a){
  const stats=Azure.gear(a)
  return Azure.ranks[a.rank||0]+' · '+(a.i===0?'攻擊 '+stats.low+'～'+stats.high:a.i<6?'防禦 '+stats.def:'飾品屬性待 Boss 拍板')+(a.gift?' · 首充限定':'')
 }
 function promote(i){
  const k=d.worn[i],a=catalog[k],rank=a?.rank||0,stone=Azure.stones[i===0?0:i<6?1:2]
  if(!a||a.gift||rank>=5||d.lock.includes(k))return say('無法升品或已鎖定')
  // 通用「進階石」任何裝備都能用；持有分類進階石時先用分類的。
  const use=d.bag[stone]?stone:'進階石'
  ask('升品 '+k,use+' ×1 · 成功率 '+Azure.promote[rank]+'%，每階屬性 +5%，失敗降一階，最低凡品。',()=>{
   if(d.worn[i]!==k||d.lock.includes(k)||!give(use,-1))return say('請確認裝備及進階石')
   const ok=Math.random()*100<Azure.promote[rank]
   d.worn[i]=StarStore.graded(k,ok?rank+1:Math.max(0,rank-1))
   save();show('裝備');say((ok?'升品成功 · ':'升品失敗 · ')+d.worn[i])
  })
 }
 function enhance(i){
  const k=d.worn[i],a=catalog[k],stone=i===0?'武器石':'防具石'
  if(!a||!enhanceable(k)||a.n>=10||d.lock.includes(k))return say('裝備已鎖或達上限')
  ask('強化 '+k,'消耗 '+stone+' ×1，成功率 '+Azure.enhance[a.n]+'%'+(a.n<4?'':'，失敗裝備消失！'),()=>{
   if(d.worn[i]!==k||!give(stone,-1))return say('缺少強化石')
   const ok=Math.random()*100<Azure.enhance[a.n]
   d.worn[i]=ok?StarStore.graded(a.legacy?k.replace(/\+\d+$/,'+'+(a.n+1)):StarStore.rewardGear(d.job,i,a.level,a.n+1),a.rank):null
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
    if((a?.job===d.job||a?.job===-1)&&a.level<=d.level&&(!d.worn[a.i]||a.level>catalog[d.worn[a.i]].level||a.level===catalog[d.worn[a.i]].level&&a.n>catalog[d.worn[a.i]].n))equip(k)
   }
   show('裝備')
  })
  btn('卸下全部',()=>{d.worn.forEach((k,i)=>{if(k&&give(k))d.worn[i]=null});show('裝備')})
  d.worn.forEach((k,i)=>{
   const a=catalog[k],r=row(k?k+'　Lv.'+a.level+'　'+describe(a):'')
   r.dataset.slot=gear[d.job][i];r.classList.add('gearSlot')
   if(!a){r.classList.add('emptySlot');r.setAttribute('aria-label',gear[d.job][i]+'空位');return}
   itemIcon(r,k)
   if(enhanceable(k))btn('強化 '+(a.n===10?'上限':Azure.enhance[a.n]+'%'),()=>enhance(i),r)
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
  if(k==='武器石'||k==='防具石')line('強化'+k.slice(0,2)+'、珍貴物品')
  line(display(k)+' × '+bag[k]+(a?'　Lv.'+a.level+'　'+describe(a)+'　職業限定 '+(StarStore.classes[a.job]||'共用'):''))
  const n=field('number',1,1,bag[k])
  btn(d.lock.includes(k)?'解鎖':'鎖定',()=>{d.lock=d.lock.includes(k)?d.lock.filter(x=>x!==k):[...d.lock,k];show('背包')})
  if(bag===d.bag){
   if(a)btn('穿戴',()=>equip(k))
   if(['紅藥水','藍藥水','經驗藥水','復活羽毛'].includes(k)){btn('使用',()=>{game.use(k);show('背包')});bind(k)}
   if(k==='改名卡')btn('使用',()=>{
    ui.clear();line('輸入新的角色名稱');const name=field('text','');name.maxLength=12
    btn('確定改名',()=>{const error=StarStore.rename(name.value.trim());if(error)say(error)});btn('取消',()=>show('背包'))
   })
   if(k==='喇叭')btn('使用',()=>{
    ui.clear();line('喇叭：向本機所有分頁廣播一則訊息');const text=field('text','');text.maxLength=30
    btn('廣播',()=>{if(!text.value.trim())return say('請輸入內容');if(!give('喇叭',-1))return;ui.shout(text.value.trim());show('背包')});btn('取消',()=>show('背包'))
   })
   if(k.endsWith('技能書'))btn('學習',()=>show('技能'))
   if(k.endsWith('寵物項圈'))btn('捕捉說明',()=>show('寵物'))
   if(!game.zone&&sellable(k))btn('賣出 $'+Math.floor(price(k)/2)+'／件',()=>sell(k,+n.value))
   btn('丟棄',()=>{const qty=+n.value;ask('丟棄確認',k+' × '+qty,()=>{if(d.lock.includes(k)||qty<1||!give(k,-qty))return say('已鎖定或數量錯誤');show('背包')})})
  }
  if(!game.zone)btn(bag===d.bag?'存入倉庫':'取回',()=>{if(+n.value>0)swap(k,bag,+n.value)})
 }
 function display(k){
  return k==='技能書'?'通用':k.replace(/(技能書|寵物項圈)$/,'')||k
 }
 function items(bag,vault){
  const grid=box('grid')
  const entries=Object.keys(bag).filter(k=>vault?k.includes(query):filter==='全部'||label(k)===filter)
  for(const k of entries){
   const b=btn((d.lock.includes(k)?'鎖 · ':'')+display(k)+' ×'+bag[k],()=>{
    const pane=document.getElementById('detail31')
    if(!pane||vault){ui.clear();btn('返回',()=>show(vault?'倉庫':'背包'));detail(k,bag);return}
    grid.querySelectorAll('.item').forEach(el=>el.classList.toggle('on',el===b))
    pane.replaceChildren();itemIcon(pane,k)
    detail(k,bag)
    for(const el of [...document.getElementById('page').children])if(!el.matches('.kingFrame'))pane.append(el)
   },grid)
   const tag=document.createElement('span'),cut=b.textContent.lastIndexOf(' ×'),name=document.createElement('em')
   name.textContent=b.textContent.slice(0,cut);tag.append(name,b.textContent.slice(cut));b.title=b.textContent;b.replaceChildren(tag)
   itemIcon(b,k);b.className='item';b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/plain',k)
  }
  if(vault){
   grid.ondragover=e=>e.preventDefault()
   grid.ondrop=e=>{const k=e.dataTransfer.getData('text/plain'),other=bag===d.bag?d.vault:d.bag;if(other[k])swap(k,other)}
  }
  if(filter==='全部'&&!vault)for(let i=entries.length;i<StarStore.capacity();i++)box('item empty',grid)
 }
 function bag(){
  line('金幣 '+d.gold.toLocaleString());line('容量 '+Object.keys(d.bag).length+' / '+StarStore.capacity())
  for(const f of ['全部','裝備','消耗','材料'])btn(f==='消耗'?'道具':f,()=>{filter=f;show('背包')},null,filter===f)
  btn('整理',()=>{d.bag=Object.fromEntries(Object.entries(d.bag).sort(([a],[b])=>(label(a)+a).localeCompare(label(b)+b,'zh-TW')));show('背包')})
  items(d.bag,false)
 }
 function vault(){
  if(game.zone)return line('倉庫只在初見村開放。')
  line('身上 $'+d.gold+'　倉庫 $'+d.bank)
  const n=field('number',100,1,999999999)
  for(const [src,dst] of [['gold','bank'],['bank','gold']])btn(src==='gold'?'存款':'提款',()=>{
   const amount=+n.value;if(!Number.isSafeInteger(amount)||amount<=0||d[src]<amount)return say('金額錯誤或不足')
   d[src]-=amount;d[dst]+=amount;show('倉庫')
  })
  line('點選或拖至另一側移動')
  const q=field('search',query);q.placeholder='搜尋物品';btn('搜尋',()=>{query=q.value;show('倉庫')})
  btn('整理',()=>{d.vault=Object.fromEntries(Object.entries(d.vault).sort());show('倉庫')})
  line('倉庫 '+Object.keys(d.vault).length+'/'+StarStore.capacity(true));items(d.vault,true);line('背包');items(d.bag,true)
 }
 function shop(kind){
  if(kind){store=merchant=kind;category='全部'}
  document.getElementById('topic').textContent=merchant
  if(game.zone)return line('商店限村莊使用。')
  line('金幣 $'+d.gold.toLocaleString())
  if(merchant==='雜貨商人'){
   const cats=box('cats')
   for(const s of ['全部','藥水','卷軸','道具','石頭'])btn(s,()=>{category=s;store=merchant;show('商店')},cats,store===merchant&&category===s)
   for(const s of ['出售','回購'])btn(s,()=>{store=s;show('商店')},cats,s===store)
  }
  if(merchant==='武器商人')btn('鍛造與強化',()=>show('裝備'))
  if(store==='回購'){
   if(!d.buyback.length)line('沒有售出紀錄')
   d.buyback.forEach(({k,n,pay},i)=>itemIcon(btn(k+' ×'+n+' $'+pay,()=>{
    if(d.gold<pay||!give(k,n))return say('金幣或空間不足')
    d.gold-=pay;d.buyback.splice(i,1);show('商店')
   }),k));return
  }
  if(store==='武器商人')return line('裝備售價待定')
  const selling=store==='出售',goods=box('goods')
  for(const k of selling?Object.keys(d.bag).filter(sellable):store==='雜貨商人'?Object.keys(prices).filter(k=>category==="全部"||(k.endsWith('藥水')?'藥水':k.endsWith('卷軸')?'卷軸':k.endsWith('石')?'石頭':'道具')===category):[]){
   const unit=selling?Math.floor(price(k)/2):price(k),r=row(k+(catalog[k]?' · '+StarStore.classes[d.job]+' '+describe(catalog[k]):'')+'　$'+unit+'　持有 '+(d.bag[k]||0))
   goods.append(r);itemIcon(r,k)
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
 ui.equip=equip;ui.describe=describe
 return {背包:bag,倉庫:vault,商店:shop,裝備:wear}
}
