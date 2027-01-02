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
  // 定案圖：人物裝備十格、擴充背包、一鍵出售。回收價未定，出售先停用。
  const wear=box('wear',frame);frame.classList.add('bagView')
  for(const [i,k] of d.worn.entries()){
   const name=StarStore.gear[d.job][i],slot=btn('',()=>show('裝備'),wear)
   slot.setAttribute('aria-label',name+(k?'　'+k:'　空位'));slot.className='wearSlot'
   if(k)itemIcon(slot,k)
   const tag=document.createElement('small');tag.textContent=i?name:'武器';slot.append(tag)
  }
  btn('擴充背包',()=>show('商城','擴充'),base)
  btn('出售未開放',()=>{},base).disabled=true
  const first=center.querySelector('button.item')
  if(first)first.click();else right.textContent='此分類沒有物品'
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
  picture(center)
  for(const el of original)(el.matches('button')?base:right).append(el)
  left.textContent=classes[d.job]+'　Lv.'+d.level
 }
}
