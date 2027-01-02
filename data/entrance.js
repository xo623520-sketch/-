'use strict'
const regionNames=['初見村','晨曦林','世界BOSS','草原','沙漠','雪原','洞窟','魔王城']
function showHero(node,job,female){
 node.classList.toggle('silver',job===4)
 node.classList.toggle('blade',job===4&&!female)
 node.style.setProperty('--classX',job*100/3+'%')
 node.style.setProperty('--sexY',female?'100%':'0%')
}
function skillPicture(button,job,i){
 const art=document.createElement('i')
 art.className='skillArt';art.setAttribute('aria-hidden','true')
 art.style.backgroundPosition=i*10+'% '+job*25+'%'
 button.prepend(art)
}
function entrance(pick=false,online=new Map()){
 const {d,list,classes,select}=StarStore
 const gate=document.getElementById('entry')
 gate.hidden=false
 function node(tag,parent,label,cls){
  const el=document.createElement(tag);el.className=cls||''
  if(label)el.textContent=label
  parent.append(el);return el
 }
 function action(parent,label,fn,cls){
  const b=node('button',parent,label,cls);b.onclick=fn;return b
 }
 function screen(cls){gate.replaceChildren();gate.className=cls;return node('div',gate,null,'stage')}
 function cover(){
  const stage=screen('cover')
  const info=node('div',stage,null,'bulletin')
  node('strong',info,'公 告')
  node('p',info,'初見村 · 櫻花季')
  node('p',info,'討伐魔獸　每日 20 次')
  node('p',info,'世界首領　每晚 20:00')
  const server=action(stage,'1 服　蒼藍幻想',()=>roster(),'server')
  node('small',server,'本機試玩 · 進度存於此瀏覽器')
  action(stage,'開始遊戲',()=>roster(),'start')
  action(stage,'選擇角色',()=>roster(true),'pick')
  action(stage,'創建角色',create,'new')
  action(stage,'說明',()=>{info.replaceChildren();info.classList.add('reading');node('strong',info,'本機登入');node('p',info,'選擇角色或建立新角色，無需密碼。');node('p',info,'請使用同一瀏覽器保留進度。');action(info,'返回',cover)},'help')
 }
 function login(n,job,female,remember,error){
  if(online.has(n))return error.textContent='該角色正在另一分頁'
  try{error.textContent=select(n,job,female,remember)||'進入初見村…'}catch{error.textContent='無法寫入存檔，請確認儲存權限'}
 }
 function layout(title){
  const stage=screen('choose'),hero=node('div',stage,null,'portrait')
  const panel=node('div',stage,null,'choices')
  node('small',panel,'蒼藍幻想　／　1 服')
  node('h2',panel,title)
  const error=node('output',panel)
  return {panel,hero,error}
 }
 function roster(force=false){
  const entries=list()
  if(!entries.length&&!force)return create()
  const {panel,hero,error}=layout('選擇角色')
  const remember=node('label',panel,'記住角色 ')
  const check=node('input',remember);check.type='checkbox';check.checked=true
  showHero(hero,d.job,d.female)
  for(const a of entries.sort((a,b)=>Number(b.name===d.name)-Number(a.name===d.name))){
   const line=node('div',panel,null,'slot')
   const preview=action(line,a.name+'　'+classes[a.job]+' Lv.'+a.level,()=>showHero(hero,a.job,a.female))
   preview.onmouseenter=preview.onclick
   node('small',preview,regionNames[a.zone])
   action(line,'進入',()=>login(a.name,null,null,check.checked,error),'enterSlot')
   if(a.name!==d.name)action(line,'刪除',()=>{
    if(online.has(a.name))return error.textContent='角色在線上'
    const start=Date.now()
    line.replaceChildren();node('span',line,'刪除 '+a.name+'？')
    action(line,'取消',()=>roster())
    action(line,'等待 10 秒後確認',()=>{
     if(Date.now()-start<10000||online.has(a.name))return error.textContent='請等待並確認角色已下線'
     for(const suffix of ['',':bak',':pos'])localStorage.removeItem('sk2:'+a.name+suffix)
     roster()
    })
   })
  }
  action(panel,'創建角色',create,'primary')
  action(panel,'返回登入',cover)
 }
 function create(){
  const {panel,hero,error}=layout('創建角色'),heading=panel.querySelector('h2')
  gate.classList.add('making')
  const bio=node('div',panel,'','bio'),intro=node('p',panel,'','intro'),kit=node('div',panel,null,'kit')
  // 定案版面（1/2 下午）：左職業頭像與性別、中角色、右職業介紹與技能、下方名字與創建鍵。
  const about=['以榮譽與信仰而戰，擅長劍盾近戰，守護同伴的堅實堡壘。','精通弓術的遠程射手，身手輕靈，從遠處壓制敵人。','雙刃突襲的潛行者，以速度與爆發取勝。','操縱火焰、冰霜與雷電的元素使，擅長大範圍法術。','手持銀月妖刀的特別職業。']
  let job=0,sex=0
  const group=(choices,cb,cls)=>{
   const row=node('div',panel,null,cls)
   choices.forEach((text,i)=>action(row,text,()=>{
    cb(i);showHero(hero,job,sex)
    bio.textContent=classes[job]+'　·　'+['劍盾近戰','遠程弓術','雙刃突襲','元素法術',whiteOpen()?'銀月妖刀':'開服滿 14 天開放'][job]
    Array.from(row.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
    heading.textContent=classes[job];intro.textContent=about[job];kit.replaceChildren()
    for(let n=0;n<4;n++){const slot=node('figure',kit);skillPicture(slot,job,n);node('figcaption',slot,trialSkills[job][n])}
   }))
   row.firstChild.click()
  }
  group(classes,v=>{
   job=v
   const choices=panel.querySelector('.sexPick')
   if(!choices)return
   if(job===4)choices.firstChild.click()
   choices.lastChild.disabled=job===4
  },'classPick')
  // 職業鍵附頭像。
  panel.querySelectorAll('.classPick button').forEach((b,i)=>{const face=document.createElement('i');face.className='face face'+i;face.setAttribute('aria-hidden','true');b.prepend(face)})
  group(['男','女'],v=>{sex=v;panel.querySelector('.classPick').classList.toggle('girls',v===1)},'sexPick')
  const input=node('input',panel);input.placeholder='角色名稱';input.maxLength=12;input.autocomplete='off'
  action(panel,'創建角色',()=>login(input.value.trim(),job,!!sex,true,error),'primary')
  const back=action(panel,'✕',()=>roster(true),'back');back.setAttribute('aria-label','返回選角')
  // 花影櫻扇：先展示人物，技能定案前不開放創建。
  const picks=panel.querySelector('.classPick'),create=panel.querySelector('.primary')
  const soon=action(picks,'花影',()=>{
   hero.className='portrait flower'
   picks.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===soon)))
   heading.textContent='花影';intro.textContent='花影櫻扇　·　尚未開放';bio.textContent='花影　·　尚未開放';kit.replaceChildren()
   panel.querySelectorAll('.sexPick button').forEach(b=>b.disabled=true)
   input.disabled=create.disabled=true;create.textContent='尚未開放'
  },'soon')
  const soonFace=document.createElement('i');soonFace.className='face face5';soonFace.setAttribute('aria-hidden','true');soon.prepend(soonFace)
  node('small',soon,'尚未開放')
  picks.querySelectorAll('button:not(.soon)').forEach(b=>b.addEventListener('click',()=>{
   hero.classList.remove('flower');soon.setAttribute('aria-pressed','false')
   panel.querySelectorAll('.sexPick button').forEach((x,i)=>x.disabled=i===1&&job===4)
   input.disabled=create.disabled=false;create.textContent='創建角色'
  }))
 }
 if(pick)roster(true);else cover()
}
