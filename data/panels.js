'use strict'
function arrangePanel(t,ui){
 const {d,stats,classes}=StarStore
 const page=document.getElementById('page'),{box,btn,show}=ui
 const original=[...page.children]
 const frame=box('kingFrame'),nav=box('kingTabs',frame)
 for(const [label,view] of [['背包','背包'],['人物','角色'],['裝備','裝備'],['稱號','成就']])
  btn(label,()=>show(view),nav,t===view)
 const money=box('purse',nav)
 money.textContent='◉ '+d.gold.toLocaleString()+'　◆ '+(d.diamonds||0)
 const left=box('kingSide',frame),center=box('kingCenter',frame),right=box('kingInfo',frame)
 const base=box('kingBottom',frame)
 const picture=parent=>showHero(box('portrait',parent),d.job,d.female)
 if(t==='背包'){
  for(const n of original){
   if(n.matches('.grid'))center.append(n)
   else if(n.matches('p')||n.textContent==='整理')base.append(n)
   else left.append(n)
  }
  right.id='detail31'
  // 定案圖（1/2 下午版）：左分類、右大格子、底部金幣｜容量｜整理｜出售。物品資訊點選後才彈出。
  frame.classList.add('bagView')
  const first=center.querySelector('button.item')
  if(first)first.click();else right.textContent='此分類沒有物品'
  right.hidden=true
  center.addEventListener('click',e=>{
   if(!e.target.closest('button.item'))return
   right.hidden=false
   const shut=document.createElement('button');shut.textContent='✕';shut.className='shut';shut.setAttribute('aria-label','關閉');shut.onclick=()=>right.hidden=true
   right.prepend(shut)
  })
  btn('出售',()=>ui.say('回收價尚未定案，暫不開放出售'),base)
 }else if(t==='成就'){
  document.getElementById('topic').textContent='稱號'
  left.append(original.shift())
  const title=box('titleMedal',left);title.textContent='♛　'+(d.title||'冒險者')
  right.textContent='稱號詳細'
  for(const row of original){
   center.append(row)
   const name=row.firstChild.textContent.split('　')[0]
   row.tabIndex=0
   row.onclick=()=>{right.textContent=row.firstChild.textContent+(d.title===name?'　已佩戴':'')}
  }
  btn('卸下稱號',()=>{d.title='';show(t)},base)
 }else if(t==='裝備'){
  const slots=original.filter(n=>n.matches('.gearSlot'))
  const body=box('fit',center);picture(body)
  const caption=box('caption',body);caption.textContent=classes[d.job]+'　戰力 '+stats().power
  const summary=original[0]
  right.append(summary)
  const selected=box('slotInfo',right)
  for(const [i,slot] of slots.entries()){
   const col=i<5?left:body
   const card=btn(d.worn[i]?slot.dataset.slot:'',()=>{for(const n of slots)n.hidden=n!==slot},col)
   card.className='fitButton';card.setAttribute('aria-label',slot.dataset.slot)
   card.style.borderColor=slot.style.borderColor
   if(i>=5){card.style.position='absolute';card.style.top=((i-5)*20)+'%';card.style.right='0'}
   selected.append(slot);slot.hidden=i!==Math.max(0,d.worn.findIndex(Boolean))
  }
  for(const el of original.slice(1))if(!slots.includes(el))(el.matches('button')?base:right).append(el)
 }else{
  // 定案人物版面（1/2 下午）：左頁籤、中角色與左右各五格裝備、右側數值。
  frame.classList.add('roleView')
  document.getElementById('topic').textContent='人物'
  btn('裝備',()=>show('裝備'),left,true);btn('稱號',()=>show('成就'),left)
  const slots=k=>{
   const col=box('wear',center)
   for(let i=k;i<k+5;i++){
    const name=i?StarStore.gear[d.job][i]:'武器',item=d.worn[i],slot=btn('',()=>show('裝備'),col)
    slot.className='wearSlot';slot.setAttribute('aria-label',name+(item?'　'+item:'　空位'))
    if(item)itemIcon(slot,item)
    const tag=document.createElement('small');tag.textContent=(item?'+'+(StarStore.catalog[item]?.n||0)+' ':'')+name;slot.append(tag)
   }
  }
  slots(0);picture(box('doll',center));slots(5)
  const s=stats(),g=ui.game
  for(const [k,v] of [['職業',classes[d.job]],['等級',d.level],['生命',g.hp+' / '+Azure.hp(d.level)],['魔力',g.mp+' / '+Azure.mp(d.level)],['攻擊',s.attack+'～'+s.high],['防禦',s.def],['戰力',s.power],['經驗',d.xp+' / '+StarStore.need(d.level)],['稱號',d.title||'冒險者']]){
   const stat=box('stat',right);stat.append(document.createElement('span'),document.createElement('b'))
   stat.firstChild.textContent=k;stat.lastChild.textContent=v
  }
  for(const el of original){if(el.matches('button')&&el.textContent!=='切換稱號')base.append(el);else el.remove()}
 }
}
