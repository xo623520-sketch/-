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
 function mall(){
  line('金幣 '+d.gold.toLocaleString()+'　◆ '+d.diamonds.toLocaleString()+' 藍鑽')
  const cats=box('cats')
  for(const s of ['精選禮包','道具','擴充','限時特惠','藍鑽充值'])btn(s,()=>{section=s;show('商城')},cats,s===section)
  const grid=box('shelf')
  function card(k,label){
   const el=box('product',grid);itemIcon(el,k)
   const title=document.createElement('strong');title.textContent=label||k;el.append(title);return el
  }
  if(section==='精選禮包'){
   const used=()=>d.packDate===StarStore.day()?d.packCount:0
   line('每日限購 2 次　·　已購 '+used()+' / 2')
   const el=card('精選禮包','精選禮包 · 280 藍鑽')
   const purchase=btn('購買禮包',()=>ask('精選禮包','使用 280 藍鑽購買下列六種物品？'+Object.entries(pack).map(([k,v])=>k+' ×'+v).join('、'),()=>{
    if(used()>=2)return say('今日已達限購次數')
    if(!Number.isSafeInteger(d.diamonds)||d.diamonds<280)return say('藍鑽不足')
    const bag={...d.bag}
    for(const [k,n] of Object.entries(pack))if(!give(k,n,bag))return say('背包空間不足')
    const prev=d.bag,date=d.packDate,count=d.packCount;d.packCount=used()+1;d.packDate=StarStore.day();d.bag=bag;d.diamonds-=280
    if(!save()){d.packDate=date;d.packCount=count;d.bag=prev;d.diamonds+=280;return say('存檔失敗，未扣款')}
    show('商城');say('已放入背包')
   }),el)
   if(used()>=2)purchase.disabled=true
   if(used()>=2){purchase.textContent='今日已購滿'}else if(!Number.isSafeInteger(d.diamonds)||d.diamonds<280){
    purchase.disabled=true
    const hint=document.createElement('span');hint.textContent='藍鑽不足 · 還差 '+(280-(d.diamonds||0))+' 顆';el.append(hint)
   }
   // 活動禮包：另外新增，活動期間每角色限購 1 次。
   const list=Object.entries(eventPack).map(([k,v])=>k+' ×'+v).join('、')
   const event=card('精選禮包','活動禮包 · 480 藍鑽')
   const text=document.createElement('span');text.textContent=list;event.append(text)
   const buy=btn(d.eventPack?'活動禮包已購':'購買活動禮包',()=>ask('活動禮包','使用 480 藍鑽購買下列物品？'+list,()=>{
    if(d.eventPack)return say('活動期間限購 1 次')
    if(!Number.isSafeInteger(d.diamonds)||d.diamonds<480)return say('藍鑽不足')
    const bag={...d.bag}
    for(const [k,n] of Object.entries(eventPack))if(!give(k,n,bag))return say('背包空間不足')
    const prev=d.bag;d.eventPack=true;d.bag=bag;d.diamonds-=480
    if(!save()){delete d.eventPack;d.bag=prev;d.diamonds+=480;return say('存檔失敗，未扣款')}
    show('商城');say('已放入背包')
   }),event)
   if(d.eventPack)buy.disabled=true
   else if(!Number.isSafeInteger(d.diamonds)||d.diamonds<480){buy.disabled=true;const hint=document.createElement('span');hint.textContent='藍鑽不足 · 還差 '+(480-(d.diamonds||0))+' 顆';event.append(hint)}
   for(const [k,n] of Object.entries(pack))card(k,k+' ×'+n)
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
   for(const k of section==='道具'?['經驗藥水','喇叭']:['改名卡','背包擴充','倉庫擴充'])btn('價格待定 · 未上架',()=>{},card(k)).disabled=true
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
