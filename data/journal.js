'use strict'
function journal(ui){
 const {d,day,give}=StarStore,{game:g,btn,line,show,box,field,ask,say,list,row}=ui
 const hunt=hunting(ui)

 const steps=['搖桿或 WASD 移動','點擊地面行走','找傳送師前往晨曦林，擊敗史萊姆','拾取戰利品','背包使用紅藥水','學習一本技能書','找傳送師出發','攻擊綠點野生寵物至殘血再捕捉']
 const badges=[['初戰',()=>d.kills>=1],['旅者',()=>d.visits.length>=4],['馴獸師',()=>d.pets.length>0],['鍛造師',()=>d.enhanced],['海王剋星',()=>d.counts[2]],['成長',()=>d.level>=10]]
 const dateCheck=hunt.reset
 function reward(amount){d.gold+=amount;g.gain(30);say('獲得 '+amount+' 金幣與 30 經驗')}
 function quests(tab){
  dateCheck()
  const q=d.hunt
  tab=tab||(q?'每日':d.tutorial<8?'主線':'每日')
  for(const k of ['主線','支線','每日'])btn(k,()=>show('任務',k),null,k===tab)
  const main=tab==='主線',side=tab==='支線'
  const current=main?steps[d.tutorial]||'引導完成':side?'探索成就':q?g.names[q.id]+' · '+q.type:'村長委託'
  const done=main?Math.min(8,d.tutorial):side?badges.filter(([,ok])=>ok()).length:q?d.daily:d.turns
  const max=main?8:side?badges.length:q?q.n:20
  line(current+'　'+done+' / '+max).className='objective'
  const bar=document.createElement('progress');bar.max=max;bar.value=done;bar.setAttribute('aria-label',current)
  document.getElementById('page').append(bar)
  if(main){
   if(d.tutorial<8){
    btn('追蹤',()=>{ui.close();say(steps[d.tutorial])})
    btn('前往',()=>{
     if([4,5].includes(d.tutorial))return show(d.tutorial===4?'背包':'技能')
     if(d.tutorial===7)return show('寵物')
     if([2,6].includes(d.tutorial))return show('地圖')
     ui.close();say(steps[d.tutorial])
    })
    btn('跳過引導',()=>{d.tutorial=8;show('任務','主線')})
   }
  }else if(side){
   for(const [k,ok] of badges)line(k+'　'+(ok()?'已達成':'進行中'))
   btn('前往成就',()=>show('成就'))
  }else{
   if(q){
    btn('前往',()=>{
     if(g.zone!==q.id){ui.close();g.manual();g.confirm(q.id);return}
     const foe=g.actors[q.id].filter(a=>q.targets.some(t=>t.name===a.type&&t.kills<25)&&a.root.visible).sort((a,b)=>g.p.distanceTo(a.root.position)-g.p.distanceTo(b.root.position))[0]
     if(!foe)return say('目標尚未重生')
     ui.close();g.interact(foe)
    })
    btn('追蹤',()=>{ui.close();say(g.names[q.id]+' · '+q.type)})
   }
   hunt.daily()
   btn('每日簽到',()=>show('簽到'))
  }
 }
 function calendar(){
  dateCheck();const t=day(),done=Math.min(30,new Set(d.sign).size)
  line('累計簽到 '+done+' / 30　·　第 30 天 兔子')
  const cal=box('cal')
  for(let i=1;i<=30;i++){const n=document.createElement('span');n.textContent=i===30?'兔子':i;if(i<=done)n.className='signed';cal.append(n)}
  if(done<30&&!d.sign.includes(t))btn('簽到領取',()=>{
   if(d.sign.includes(day())||day()!==t)return
   d.chain=d.sign.includes(t-1)?d.chain+1:1;d.sign.push(t)
   if(done===29&&!d.pets.some(a=>a.kind===3))d.pets.push(Azure.companion(3))
   reward(300*d.chain);g.sync();show('簽到')
  })
  btn('討伐魔獸',()=>show('任務'))
  line('世界 BOSS 每晚 20:00 · 其他活動後續開放')
 }
 function awards(){
  line('成就點數 '+d.badges.length+'　稱號 '+(d.title||'無'))
  for(const [name,ok] of badges){
   const r=row(name+'　'+(ok()?'已達成':'未達成'))
   if(d.badges.includes(name))btn('佩戴',()=>{d.title=name;show('成就')},r)
   else if(ok())btn('領取 $1000',()=>{if(!d.badges.includes(name)){d.badges.push(name);reward(1000)}show('成就')},r)
  }
 }
 function pet(){
  const pet=g.wild[g.zone]
  line('小霜狼 · 雪原／暗影貓 · 洞窟／小獵犬 · 草原／兔子 · 晨曦林／杜賓狗 · 沙漠')
  line('僅能使用寵物項圈，取得方式待定。捕捉會受傷，失敗時野獸會追擊。點選野生寵物攻擊至殘血，靠近後按捕捉。')
  if(pet?.root.visible)btn('尋找 '+pet.type,()=>{ui.close();g.manual();g.walkTo(pet.root.position.clone())})
  for(const a of d.pets){
   const r=row(a.name+' Lv.'+a.level+'　HP '+a.hp+'/'+Azure.petHP(a.level)+'　忠誠 '+a.loyal+'　經驗 '+a.xp)
   btn(d.activePet===a.name?'收回':'召喚',()=>{if(!a.hp)return say('請先復活');d.activePet=d.activePet===a.name?'':a.name;show('寵物')},r)
   if(!a.hp)btn('復活 復活羽毛',()=>{
    if(!give('復活羽毛',-1))return say('缺少復活羽毛')
    a.hp=Azure.petHP(a.level);a.loyal=Math.min(100,a.loyal+5);show('寵物')
   },r)
   const modes=['跟隨','攻擊','待命'];list(modes,modes.indexOf(a.mode),v=>{a.mode=modes[v]},r)
  }
 }
 function skills(){
  const names=trialSkills[d.job]
  line('已學 '+names.filter((_,i)=>learnedAtLevel(d,i)).length+' / '+names.length+' 招　高階技能書 ×'+(d.bag.高階技能書||0))
  line('背包有 '+Object.keys(d.bag).filter(k=>k.endsWith('技能書')).reduce((sum,k)=>sum+d.bag[k],0)+' 本　·　選擇已學招式配置技能位')
  names.forEach((name,i)=>{
   const known=learnedAtLevel(d,i),pass=passives.includes(name),lv=levelFor(d.job,i)
   const r=row(name+'　Lv.'+lv+'　'+(pass?'被動':(buffs[name]|| (splash.includes(name)?'範圍':'單體'))+' MP '+(3+i)+' · '+Azure.skill(d.job,i).cd+' 秒'))
   skillPicture(r,d.job,i)
   r.title=spellNotes[d.job][i]
   r.classList.add('skillRow')
   const state=document.createElement('b');state.textContent=known?'已學':'未學';state.className=known?'learned':'locked';r.append(state)
   if(!known){
    const b=btn(lv>=30?'用高階技能書學習':'用書學習',()=>{const book=d.bag[name+'技能書']?name+'技能書':Azure.skill(d.job,i).book;if(d.skills.includes(i)||lv>d.level||!give(book,-1))return say('需要 '+book);d.skills.push(i);show('技能')},r)
    b.disabled=d.level<lv;if(d.skills.includes(i))b.textContent='Lv.'+lv+' 恢復使用'
   }else if(!pass){
    btn('配置',()=>{ui.clear();line(name);ui.bind(i);btn('返回',()=>show('技能'))},r)
    btn(d.auto.spells.includes(i)?'掛機已選':'掛機使用',()=>{d.auto.spells=d.auto.spells.includes(i)?d.auto.spells.filter(x=>x!==i):[...d.auto.spells,i];show('技能')},r,d.auto.spells.includes(i))
   }
  })
 }
 const tracker=document.getElementById('tracker')
 tracker.onclick=()=>show('任務')
 function track(){
  const prev=d.tutorial
  while([d.moved,d.clicked,d.counts[1],d.collected,d.drank,d.skills.length>2,d.visits.length>1,d.pets.length][d.tutorial])d.tutorial++
  if(prev<8&&d.tutorial===8){give('紅藥水',5);say('教學完成 · 紅藥水 ×5')}
  hunt.reset()
  const q=d.hunt
  const label=q?(d.daily>=q.n?'可領獎':g.names[q.id])+' · '+d.turns+'/20\n'+q.targets.map(t=>t.name+' '+t.kills+'/25').join('　'):steps[d.tutorial]||'討伐魔獸 '+d.turns+'/20 次 · 藍鑽 '+d.huntGems+'/20'
  const lines=q&&steps[d.tutorial]?steps[d.tutorial]+'\n'+label:label
  if(tracker.textContent!==lines)tracker.textContent=lines
  tracker.classList.toggle('tracking',!!q)
  tracker.classList.toggle('ready',!!q&&d.daily>=q.n)
 }
 function symbol(){return ''}
 return {track,symbol,count:hunt.count,views:{村長:()=>hunt.daily(true),序號:hunt.code,任務:quests,簽到:calendar,成就:awards,寵物:pet,技能:skills}}
}
