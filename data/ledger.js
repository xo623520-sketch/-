'use strict'
function ledger(ui){
 const {d,give,catalog,gearId,gear,prices,levels,tiers,stats,save}=StarStore
 const {say,show,line,btn,row,field,list,box,ask,game,bind}=ui
 let filter='全部',query='',tier=0,store='雜貨商人'
 const label=k=>catalog[k]?'裝備':k.includes('素材')?'材料':['肉','胡蘿蔔'].includes(k)?'寵物':'消耗'
 const price=k=>prices[k]|| (catalog[k]?500*(1+catalog[k].t)+100*catalog[k].n:320)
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
 function enhance(i){
  const k=d.worn[i],a=catalog[k],stone=i<2?'武器石':'防具石'
  if(!a||a.n>=10||d.lock.includes(k))return say('裝備已鎖或達上限')
  ask('強化 '+k,'能力 '+a.value+' → '+(a.value+1)+'，消耗 '+stone+' ×1。'+(a.n<4?'成功率 100%':'成功率 20%，失敗裝備消失！'),()=>{
   if(d.worn[i]!==k||!give(stone,-1))return say('缺少強化石')
   const ok=a.n<4||Math.random()<.2
   d.worn[i]=ok?gearId(a.job,i,a.t,a.n+1):null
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
    if(a?.job===d.job&&a.level<=d.level&&a.value>(catalog[d.worn[a.i]]?.value||0))equip(k)
   }
   show('裝備')
  })
  btn('卸下全部',()=>{d.worn.forEach((k,i)=>{if(k&&give(k))d.worn[i]=null});show('裝備')})
  d.worn.forEach((k,i)=>{
   const a=catalog[k],r=row(k?k+'　Lv.'+a.level+'　'+(i<2?'攻擊':'防禦')+' '+a.value:'空位 · '+gear[d.job][i])
   if(!a)return
   btn('強化 '+(a.n===10?'上限':a.n<4?'100%':'20%'),()=>enhance(i),r)
   btn('卸下',()=>{if(!give(k))return say('背包已滿');d.worn[i]=null;show('裝備')},r)
  })
  line(d.enchants.join('\n'))
 }
 function sell(k,n=1){
  if(game.zone||d.lock.includes(k)||!Number.isInteger(n)||n<1||!give(k,-n))return say('請在村莊出售未鎖定物品，並核對數量')
  const pay=Math.floor(price(k)/2)*n
  d.gold+=pay;d.buyback.unshift({k,n,pay});d.buyback.length=Math.min(8,d.buyback.length)
  show('商店');say('已售出　+'+pay)
 }
 function detail(k,bag){
  const a=catalog[k]
  line(k+' × '+bag[k]+(a?'　Lv.'+a.level+'　'+(a.i<2?'攻擊':'防禦')+' '+(catalog[d.worn[a.i]]?.value||0)+' → '+a.value+'　職業限定 '+StarStore.classes[a.job]:''))
  const n=field('number',1,1,bag[k])
  btn(d.lock.includes(k)?'解鎖':'鎖定',()=>{d.lock=d.lock.includes(k)?d.lock.filter(x=>x!==k):[...d.lock,k];show('背包')})
  if(bag===d.bag){
   if(a)btn('穿戴',()=>equip(k))
   if(['紅藥水','藍藥水','復活羽毛'].includes(k)){btn('使用',()=>{game.use(k);show('背包')});bind(k)}
   if(k==='技能書')btn('學習',()=>show('技能'))
   if(['肉','胡蘿蔔'].includes(k))btn('餵食與捕捉',()=>show('寵物'))
   if(!game.zone)btn('賣出 $'+Math.floor(price(k)/2)+'／件',()=>sell(k,+n.value))
   btn('丟棄',()=>{const qty=+n.value;ask('丟棄確認',k+' × '+qty,()=>{if(d.lock.includes(k)||qty<1||!give(k,-qty))return say('已鎖定或數量錯誤');show('背包')})})
  }
  if(!game.zone)btn(bag===d.bag?'存入倉庫':'取回',()=>{if(+n.value>0)swap(k,bag,+n.value)})
 }
 function items(bag,vault){
  const grid=box('grid')
  const entries=Object.keys(bag).filter(k=>vault?k.includes(query):filter==='全部'||label(k)===filter)
  for(const k of entries){
   const b=btn((d.lock.includes(k)?'鎖 · ':'')+k+' ×'+bag[k],()=>{ui.clear();btn('返回',()=>show(vault?'倉庫':'背包'));detail(k,bag)},grid)
   b.className='item';b.draggable=true;b.ondragstart=e=>e.dataTransfer.setData('text/plain',k)
  }
  if(vault){
   grid.ondragover=e=>e.preventDefault()
   grid.ondrop=e=>{const k=e.dataTransfer.getData('text/plain'),other=bag===d.bag?d.vault:d.bag;if(other[k])swap(k,other)}
  }
  if(filter==='全部'&&!vault)for(let i=entries.length;i<40;i++)box('item empty',grid)
 }
 function bag(){
  line('金幣 '+d.gold.toLocaleString()+'　背包 '+Object.keys(d.bag).length+'/40')
  for(const f of ['全部','裝備','消耗','材料','寵物'])btn(f,()=>{filter=f;show('背包')},null,filter===f)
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
  if(kind)store=kind
  if(game.zone)return line('商店限村莊使用。')
  line('金幣 $'+d.gold.toLocaleString())
  for(const s of ['雜貨商人','武器商人','出售','回購'])btn(s,()=>{store=s;show('商店')},null,s===store)
  if(store==='回購'){
   if(!d.buyback.length)line('沒有售出紀錄')
   d.buyback.forEach(({k,n,pay},i)=>btn(k+' ×'+n+' $'+pay,()=>{
    if(d.gold<pay||!give(k,n))return say('金幣或空間不足')
    d.gold-=pay;d.buyback.splice(i,1);show('商店')
   }));return
  }
  if(store==='武器商人')list(tiers.map((s,i)=>'Lv.'+levels[i]+' '+s),tier,i=>{tier=+i;show('商店')})
  const selling=store==='出售'
  for(const k of selling?Object.keys(d.bag):store==='雜貨商人'?Object.keys(prices):gear[d.job].map((_,i)=>gearId(d.job,i,tier))){
   const unit=selling?Math.floor(price(k)/2):price(k),r=row(k+'　$'+unit+'　持有 '+(d.bag[k]||0))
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
