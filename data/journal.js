'use strict'
function journal(ui){
 const {d,day,give}=StarStore,{game:g,btn,line,show,box,field,ask,say,list,row}=ui
 const hunt=hunting(ui)
 const order=[1,6,3,4,5,7,2]
 const steps=['搖桿或 WASD 移動','點擊地面行走','找傳送師前往櫻花林，擊敗史萊姆','拾取戰利品','背包使用紅藥水','學習一本技能書','找傳送師出發','攻擊綠點野生寵物至殘血再捕捉']
 const tasks=order.map((id,i)=>({name:g.names[id]+' · '+(id===2?'討伐海妖':'狩獵委託'),id,n:id===2?1:3,count:()=>d.counts[id]}))
 tasks.push({name:'商人 · 收集掉落',id:1,n:5,count:()=>d.collected||0},{name:'守衛 · 拜訪村長',id:0,n:1,count:()=>+(d.talked==='村長')})
 const badges=[['初戰',()=>d.kills>=1],['旅者',()=>d.visits.length>=4],['馴獸師',()=>d.pets.length>0],['鍛造師',()=>d.enhanced],['海王剋星',()=>d.counts[2]],['成長',()=>d.level>=10]]
 const dateCheck=hunt.reset
 function reward(amount){d.gold+=amount;g.gain(30);say('獲得 '+amount+' 金幣與 30 經驗')}
 function quests(){
  hunt.daily()
  line('新手引導 · '+(steps[d.tutorial]||'已結束'))
  if(d.tutorial<steps.length)btn('跳過引導',()=>{d.tutorial=8;show('任務')})
  tasks.forEach((q,i)=>{
   if(q.id===2)return
   if(i>0&&i<7&&!d.done.includes(i-1))return
   const started=d.quests.includes(i),done=d.done.includes(i),count=Math.min(q.n,q.count())
   const r=row(q.name+'　'+count+'/'+q.n+'　'+(done?'已完成':'獎勵 $3000 ＋30 經驗'))
   if(done)return
   if(!started)btn('接取',()=>{d.quests.push(i);show('任務')},r)
   else if(count>=q.n)btn('領獎',()=>{if(!d.done.includes(i)){d.done.push(i);reward(3000)}show('任務')},r)
   else btn('尋路',()=>ui.route(q.id),r)
  })
  btn('每日簽到',()=>show('簽到'))
 }
 function calendar(){
  dateCheck();const t=day(),now=new Date(),cur=now.getDate(),last=new Date(now.getFullYear(),now.getMonth()+1,0).getDate()
  line((now.getMonth()+1)+' 月簽到 · 連續 '+d.chain+' 天')
  const cal=box('cal')
  for(let i=1;i<=last;i++){const n=document.createElement('span');n.textContent=i===cur?'今日':i;if(d.sign.includes(t+i-cur))n.className='signed';cal.append(n)}
  if(!d.sign.includes(t))btn('簽到領取',()=>{if(d.sign.includes(t))return;d.chain=d.sign.includes(t-1)?d.chain+1:1;d.sign.push(t);reward(300*d.chain);show('簽到')})
  btn('每日狩獵',()=>show('任務'))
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
  line('小霜狼 · 雪原／暗影貓 · 洞窟／小獵犬 · 草原／兔子 · 櫻花林／杜賓狗 · 沙漠')
  line('兔子使用胡蘿蔔，其他使用肉。捕捉會受傷，失敗時野獸會追擊。點選野生寵物攻擊至殘血，靠近後按捕捉。')
  if(pet?.root.visible)btn('尋找 '+pet.type,()=>{ui.close();g.manual();g.walkTo(pet.root.position.clone())})
  for(const a of d.pets){
   const r=row(a.name+' Lv.'+a.level+'　HP '+a.hp+'/'+Azure.petHP(a.level)+'　忠誠 '+a.loyal+'　經驗 '+a.xp)
   btn(d.activePet===a.name?'收回':'召喚',()=>{if(!a.hp)return say('請先復活');d.activePet=d.activePet===a.name?'':a.name;show('寵物')},r)
   const food=a.hp?a.kind===3?'胡蘿蔔':'肉':'復活羽毛'
   btn((a.hp?'餵食 ':'復活 ')+food,()=>{
    if(!give(food,-1))return say('缺少'+food)
    a.hp=a.hp?Math.min(Azure.petHP(a.level),a.hp+35):Azure.petHP(a.level);a.loyal=Math.min(100,a.loyal+5);show('寵物')
   },r)
   const modes=['跟隨','攻擊','待命'];list(modes,modes.indexOf(a.mode),v=>{a.mode=modes[v]},r)
  }
 }
 function skills(){
  const names=trialSkills[d.job]
  line('技能書 ×'+(d.bag['技能書']||0)+'　·　選擇已學招式配置快捷鍵')
  names.forEach((name,i)=>{
   const known=d.skills.includes(i),pass=passives.includes(name),lv=levelFor(d.job,i)
   const r=row(name+'　Lv.'+lv+'　'+(pass?'被動':(buffs[name]|| (splash.includes(name)?'範圍':'單體'))+' MP '+(3+i)+' · '+Azure.skill(d.job,i).cd+' 秒'))
   if(!known){
    const b=btn(lv>=30?'用高階技能書學習':'用書學習',()=>{const book=Azure.skill(d.job,i).book;if(d.skills.includes(i)||lv>d.level||!give(book,-1))return say('需要 '+book);d.skills.push(i);show('技能')},r)
    b.disabled=d.level<lv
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
  while([d.moved,d.clicked,d.counts[1],d.collected,d.drank,d.skills.length>3,d.visits.length>1,d.pets.length][d.tutorial])d.tutorial++
  if(prev<8&&d.tutorial===8){give('紅藥水',5);say('教學完成 · 紅藥水 ×5')}
  hunt.reset()
  const q=tasks[d.quests.find(i=>tasks[i]?.id!==2&&!d.done.includes(i))]
  tracker.textContent=d.daily>=50?'每日狩獵 · 可領 '+Math.floor(d.daily/50)+' 次':steps[d.tutorial]?'› '+steps[d.tutorial]:q?q.name+' '+Math.min(q.n,q.count())+'/'+q.n:'狩獵 '+d.daily+'/50 · '+d.turns+'/20'
 }
 function symbol(type){return type==='村長'||type==='守衛'||type==='雜貨商人'?(d.quests.some(i=>tasks[i]&&tasks[i].id!==2&&!d.done.includes(i)&&tasks[i].count()>=tasks[i].n)?' ？':' ！'):''}
 return {track,symbol,count:hunt.count,views:{序號:hunt.code,任務:quests,簽到:calendar,成就:awards,寵物:pet,技能:skills}}
}
