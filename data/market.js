'use strict'
function azureMarket(ui){
 const {d,give,save,tradeable,catalog}=StarStore
 const {btn,line,row,field,box,show,say,ask,game:g}=ui
 const pack={進階石:1,經驗藥水:2,武器石:1,防具石:1,紅藥水:30,藍藥水:30,喇叭:1}
 const eventPack={進階石:2,經驗藥水:5,武器石:3,防具石:2,復活羽毛:5,喇叭:3}
 const fees=[]
 let section='精選禮包'
 function payment(label){
  ui.clear()
  const ticket=box('checkout')
  itemIcon(ticket,label.startsWith('首充')?'精選禮包':'魔力水晶')
  const title=document.createElement('strong');title.textContent=label;ticket.append(title)
  const note=document.createElement('p');ticket.append(note)
  note.textContent='付款預覽 · 不會扣款或發放商品'
  const approve=btn('確認試算',()=>{
   approve.remove();cancel.remove()
   note.textContent='試算完成 · 未扣款，未發放商品'
   btn('返回商城',()=>show('商城'),ticket)
  },ticket,true)
  const cancel=btn('取消付款',()=>show('商城'),ticket)
 }
 // 單品價格依商城定案圖。
 const prices={喇叭:20,改名卡:200,背包擴充:100,倉庫擴充:100,經驗藥水:30}
 const notes={喇叭:'廣播訊息一次',改名卡:'更改角色名稱一次',背包擴充:'背包 +10 格',倉庫擴充:'倉庫 +10 格',經驗藥水:'30 分鐘經驗 +50%'}
 function sell(k){
  ask(k,'使用 '+prices[k]+' 藍鑽購買'+k+'（'+notes[k]+'）？',()=>{
   const price=prices[k],slot={背包擴充:'bagExtra',倉庫擴充:'vaultExtra'}[k]
   if(!Number.isSafeInteger(d.diamonds)||d.diamonds<price)return say('藍鑽不足')
   const bag={...d.bag},prev=d.bag,count=slot&&(d[slot]||0)
   if(slot){if(count>=2)return say('已達上限');d[slot]=count+1}
   else{if(!give(k,1,bag))return say('背包空間不足');d.bag=bag}
   d.diamonds-=price
   if(!save()){d.diamonds+=price;d.bag=prev;if(slot)d[slot]=count;return say('存檔失敗，未扣款')}
   show('商城');say(slot?'擴充完成':'已放入背包')
  })
 }
 function mall(kind){
  if(kind)section=kind
  line('金幣 '+d.gold.toLocaleString()+'　◆ '+d.diamonds.toLocaleString()+' 藍鑽')
  const cats=box('cats')
  for(const s of ['精選禮包','道具','擴充','限時特惠','藍鑽充值'])btn(s==='精選禮包'?'禮包':s,()=>{section=s;show('商城')},cats,s===section)
  const grid=box('shelf')
  function card(k,label){
   const el=box('product',grid);itemIcon(el,k)
   const title=document.createElement('strong');title.textContent=label||k;el.append(title);return el
  }
  if(section==='精選禮包'){
   // 版面依定案圖：一屏 4×2，七項商品加一格紋飾；禮包內容在卡片與確認視窗都看得到。
   grid.classList.add('gifts')
   const used=()=>d.packDate===StarStore.day()?d.packCount:0
   const enough=n=>Number.isSafeInteger(d.diamonds)&&d.diamonds>=n
   const list=o=>Object.entries(o).map(([k,v])=>k+' ×'+v).join('、')
   function goods(icon,name,price,note){
    const el=card(icon,name)
    if(!el.querySelector('i,img')){const t=document.createElement('i');t.className='plus';t.textContent='＋10';el.prepend(t)}
    if(note){const t=document.createElement('span');t.className='note';t.textContent=note;el.append(t)}
    if(price){const t=document.createElement('b');t.textContent='◆ '+price;el.append(t)}
    return el
   }
   const el=goods('精選禮包','精選禮包',280,list(pack))
   const purchase=btn('購買禮包',()=>ask('精選禮包','使用 280 藍鑽購買下列物品？'+list(pack),()=>{
    if(used()>=2)return say('今日已達限購次數')
    if(!Number.isSafeInteger(d.diamonds)||d.diamonds<280)return say('藍鑽不足')
    const bag={...d.bag}
    for(const [k,n] of Object.entries(pack))if(!give(k,n,bag))return say('背包空間不足')
    const prev=d.bag,date=d.packDate,count=d.packCount;d.packCount=used()+1;d.packDate=StarStore.day();d.bag=bag;d.diamonds-=280
    if(!save()){d.packDate=date;d.packCount=count;d.bag=prev;d.diamonds+=280;return say('存檔失敗，未扣款')}
    show('商城');say('已放入背包')
   }),el)
   const quota=document.createElement('em');el.insertBefore(quota,purchase)
   quota.textContent=used()>=2?'今日已購滿':'今日 '+used()+' / 2'+(enough(280)?'':'　藍鑽不足')
   if(used()>=2||!enough(280))purchase.disabled=true
   if(used()>=2)purchase.textContent='今日已購滿'
   // 活動禮包：另外新增，活動期間每角色限購 1 次。
   const event=goods('精選禮包','活動禮包',480,list(eventPack))
   const buy=btn(d.eventPack?'活動禮包已購':'購買活動禮包',()=>ask('活動禮包','使用 480 藍鑽購買下列物品？'+list(eventPack),()=>{
    if(d.eventPack)return say('活動期間限購 1 次')
    if(!Number.isSafeInteger(d.diamonds)||d.diamonds<480)return say('藍鑽不足')
    const bag={...d.bag}
    for(const [k,n] of Object.entries(eventPack))if(!give(k,n,bag))return say('背包空間不足')
    const prev=d.bag;d.eventPack=true;d.bag=bag;d.diamonds-=480
    if(!save()){delete d.eventPack;d.bag=prev;d.diamonds+=480;return say('存檔失敗，未扣款')}
    show('商城');say('已放入背包')
   }),event)
   const once=document.createElement('em');event.insertBefore(once,buy)
   once.textContent=d.eventPack?'已購買':'限購 1 次'+(enough(480)?'':'　藍鑽不足')
   if(d.eventPack||!enough(480))buy.disabled=true
   // 定案圖上的其他商品：價格未定前不開賣。
   for(const k of Object.keys(prices)){
    const el=goods(k,k,prices[k],notes[k]),slot={背包擴充:'bagExtra',倉庫擴充:'vaultExtra'}[k]
    const full=slot&&(d[slot]||0)>=2
    const b=btn(full?'已達上限':'購買',()=>sell(k),el)
    const state=document.createElement('em');el.insertBefore(state,b)
    state.textContent=slot?'已擴充 '+(d[slot]||0)+' / 2':'持有 '+(d.bag[k]||0)
    if(!enough(prices[k]))state.textContent+='　藍鑽不足'
    if(full||!enough(prices[k]))b.disabled=true
   }
   const blank=box('product',grid);blank.classList.add('blank');blank.textContent='❀'
  }else if(section==='藍鑽充值'){
   line('充值方案待定')
   for(const [price,n,extra] of fees){
    const el=box('product',grid)
    if(extra){const tag=document.createElement('em');tag.textContent='優惠 · 多送 '+extra;el.append(tag)}
    btn('$'+price+'　◆ '+n.toLocaleString(),()=>payment('$'+price+' / '+n+' 藍鑽'),el)
   }
  }else if(section==='限時特惠'){
   card('精選禮包','櫻花狐 · 首充限定')
   line('首次儲值 · 櫻花狐與整套 +1 裝備，1 級可穿、近 15 級強度，不可進階，不可強化或交易。')
   btn('首充 $50 · 預覽付款',()=>payment('首充 $50'))
  }else{
   grid.classList.add('gifts')
   for(const k of section==='道具'?['經驗藥水','喇叭']:['改名卡','背包擴充','倉庫擴充']){
    const el=card(k),t=document.createElement('b');t.textContent='◆ '+prices[k];const n=document.createElement('span');n.className='note';n.textContent=notes[k];el.append(n,t)
    if(!el.querySelector('i,img')){const plus=document.createElement('i');plus.className='plus';plus.textContent='＋10';el.prepend(plus)}
    const full=k.endsWith('擴充')&&(d[k==='背包擴充'?'bagExtra':'vaultExtra']||0)>=2
    const buy=btn(full?'已達上限':'購買',()=>sell(k),el)
    if(full||!Number.isSafeInteger(d.diamonds)||d.diamonds<prices[k])buy.disabled=true
   }
  }
 }
 // 同來源試玩。上架物先從背包保留，買家存檔的收據作為成交依據。
 const key='azure.stall.'+d.name
 const active=()=>Number(localStorage.getItem(key))
 const inside=()=>!g.zone&&Math.abs(g.p.x)<8&&g.p.z>=9&&g.p.z<=20
 const sold=id=>StarStore.list().some(a=>a.purchases?.includes(id))
 const lock=fn=>navigator.locks?navigator.locks.request('azure.market',fn).catch(()=>say('無法開啟攤位')):say('此瀏覽器不支援交易鎖')
 function settle(cancel=false){
  const a=d.stall
  if(!a)return
  const bought=sold(a.id)
  if(!cancel&&!bought)return
  if(bought)d.gold+=a.price
  else if(!give(a.item))give(a.item,1,d.returns??={})
  d.stall=null;save();localStorage.removeItem(key);say(bought?'成交 +'+a.price:'已收攤')
 }
 function bazaar(){
  line('南街市集 · 初見村噴泉南方。限本機不同角色分頁交易，每攤一件。移動或離線收攤。')
  for(const [k,n] of Object.entries(d.returns||{}))btn('取回 '+k+' ×'+n,()=>{if(give(k,n)){delete d.returns[k];show('擺攤')}})
  if(!navigator.locks||!crypto.randomUUID)return line('請使用 HTTPS 瀏覽器進行交易')
  if(!inside()){if(!g.zone)btn('前往市集',()=>{ui.close();g.manual();g.walkTo(new THREE.Vector3(0,0,13))});return}
  if(d.stall){
   line('營業中 · '+d.stall.item+'　$'+d.stall.price)
   btn('收攤',()=>lock(()=>{settle(true);show('擺攤')}));return
  }
  for(const owner of StarStore.list()){
   const a=owner.stall
   if(owner.name===d.name||!a||Date.now()-Number(localStorage.getItem('azure.stall.'+owner.name)||0)>12000||sold(a.id))continue
   const k=a.item
   if(!catalog[k]&&Azure.ranks.indexOf(k[0])>0&&catalog[k.slice(2)])StarStore.graded(k.slice(2),Azure.ranks.indexOf(k[0]))
   const meta=catalog[k],v=Azure.gear(meta)
   const r=row(owner.name+' · '+k+'　$'+a.price+(meta?'　'+Azure.ranks[meta.rank||0]+' 攻 '+v.low+'～'+v.high+' 防 '+v.def:''))
   itemIcon(r,k)
   btn('購買',()=>ask('請核對攤主及價格',owner.name+' · '+k+' ×1　$'+a.price,()=>lock(()=>{
    const live=StarStore.list().find(x=>x.name===owner.name)?.stall
    if(d.stall||!inside()||!live||live.id!==a.id||live.item!==k||live.price!==a.price||sold(a.id)||Date.now()-Number(localStorage.getItem('azure.stall.'+owner.name)||0)>12000)return say('攤位已變更')
    if(!Number.isSafeInteger(a.price)||a.price<1||d.gold<a.price||!give(k))return say('金幣或背包空間不足')
    d.gold-=a.price;(d.purchases??=[]).push(a.id)
    if(!save()){d.purchases.pop();give(k,-1);d.gold+=a.price;return say('存檔失敗')}
    show('擺攤');say('已購入 '+k)
   })),r)
  }
  line('我要擺攤 · 輸入單件金幣售價，鎖定與綁定物品不可上架。')
  for(const k of Object.keys(d.bag).filter(tradeable)){
   const r=row(k);itemIcon(r,k);const price=field('number','',1,Number.MAX_SAFE_INTEGER,r)
   btn('上架',()=>lock(()=>{
    const n=Number(price.value)
    if(!inside()||!Number.isSafeInteger(n)||n<1||!Number.isSafeInteger(n+d.gold))return say('請在市集輸入有效金額')
    if(d.stall||!tradeable(k)||!give(k,-1))return
    d.stall={item:k,price:n,id:crypto.randomUUID(),x:g.p.x,z:g.p.z}
    if(!save()){give(k);d.stall=null;return say('存檔失敗')}
    localStorage.setItem(key,Date.now());ui.close()
   }),r)
  }
 }
 let busy=false
 function pulse(){
  if(!d.stall||busy)return
  busy=true
  lock(()=>{
   try{
    const a=d.stall
    if(!a)return
    settle(!inside()||Math.hypot(g.p.x-a.x,g.p.z-a.z)>.1||!active())
    if(d.stall)localStorage.setItem(key,Date.now())
   }finally{busy=false}
  })
 }
 window.addEventListener('pagehide',()=>{if(d.stall)localStorage.removeItem(key)})
 if(d.stall)localStorage.removeItem(key)
 setInterval(pulse,1500)
 return {商城:mall,擺攤:bazaar}
}
