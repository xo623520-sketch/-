'use strict'
// 同一來源、同瀏覽器之分頁測試。真連線的身分、經驗分配與郵件必須由伺服器裁定。
function localHall(ui){
 const {d,save,day,valid,list,classes}=StarStore
 const {game,say,line,btn,field,row,show,ask,box}=ui
 const bus=typeof BroadcastChannel==='function'?new BroadcastChannel('star.party.v2'):null
 const online=new Map(),messages=[],me=d.name
 let leader='',invite='',channel='全服',to='',rank='等級',last=0
 const party=document.getElementById('party')
 function send(type,extra={}){bus?.postMessage({type,name:me,leader,job:d.job,female:!!d.female,level:d.level,zone:game.zone,x:game.p.x,z:game.p.z,hp:game.hp,max:Azure.hp(d.level),...extra})}
 function note(text){messages.push(text);if(messages.length>60)messages.shift();if(ui.current()==='聊天')show('聊天');dock()}
 // 主畫面常駐聊天窗：綜合顯示全部，發話預設到全服
 const chatbox=document.getElementById('chatbox'),log=document.getElementById('chatLog'),entry=document.getElementById('chatInput')
 let view='綜合'
 function dock(){
  log.replaceChildren(...messages.filter(s=>view==='綜合'||s.startsWith('['+(view==='世界'?'全服':view)+']')).slice(-5).map(s=>{
   const p=document.createElement('p'),tag=document.createElement('b'),m=s.match(/^\[(.+?)\]/)
   if(!m){p.textContent=s;return p}
   tag.textContent=m[0];tag.dataset.channel=m[1];p.append(tag,s.slice(m[0].length));return p
  }))
  if(!log.childElementCount)log.textContent='暫無訊息'
 }
 function speak(text){
  text=text.trim().slice(0,100)
  if(!text)return false
  const c=view==='隊伍'?'隊伍':'全服'
  if(c==='隊伍'&&!leader){say('尚未組隊');return false}
  send('chat',{channel:c,to:'',text});note('['+c+'] '+me+'　'+text);return true
 }
 for(const b of document.querySelectorAll('#chatTabs [data-view]'))b.onclick=()=>{
  view=b.dataset.view;document.querySelectorAll('#chatTabs [data-view]').forEach(el=>el.classList.toggle('on',el===b));entry.disabled=view==='系統';dock()
 }
 for(const b of document.querySelectorAll('#chatQuick [data-say]'))b.onclick=()=>speak(b.dataset.say)
 const submitDock=()=>{if(speak(entry.value))entry.value=''}
 document.getElementById('chatSend').onclick=submitDock
 entry.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')submitDock()}
 const fold=v=>document.body.classList.toggle('chatFolded',v)
 document.getElementById('chatFold').onclick=()=>fold(true)
 document.getElementById('openChat').addEventListener('click',()=>fold(false))
 document.getElementById('chatFull').onclick=document.getElementById('chatMore').onclick=()=>show('聊天')
 document.getElementById('invite').onclick=()=>show('好友')
 if(Math.min(innerWidth,innerHeight)<520)fold(true) // 手機畫面小，聊天窗預設收起。
 dock()
 let offline=false
 function leave(){if(!offline)send('bye');offline=true;clearInterval(pulse)}
 function heartbeat(){
  if(offline)return
  if(Date.now()-last<1100)return
  last=Date.now()
  for(const [name,o] of online)if(last-o.time>14000)online.delete(name)
  if(leader&&leader!==me&&!online.has(leader))leader=''
  send('here')
  party.replaceChildren()
  const members=[{name:me,hp:game.hp,max:Azure.hp(d.level),job:d.job,female:d.female,level:d.level},...[...online.values()].filter(o=>leader&&o.leader===leader)]
  for(const member of members){
   const row=document.createElement('div'),face=document.createElement('i'),name=document.createElement('span'),bar=document.createElement('progress')
   row.className='member';face.className='avatar';showHero(face,member.job||0,member.female)
   name.textContent=member.name+(member.level?' Lv.'+member.level:'')
   bar.max=member.max||100;bar.value=member.hp
   const hp=document.createElement('small');hp.textContent=Math.ceil(member.hp)+' HP'
   row.append(face,name,hp,bar);party.append(row)
  }
  document.getElementById('partyCount').textContent=members.length+'/5'
  if(members.length<5){const slot=document.createElement('button');slot.className='recruit';slot.textContent='＋ 招募隊員';slot.onclick=()=>show('組隊');party.append(slot)}
 }
 if(bus)bus.onmessage=e=>{
  const o=e.data,n=o?.name
  if(typeof n!=='string'||!valid(n)||n===me||d.blocked.includes(n))return
  if(o.type==='shout'&&typeof o.text==='string'){const t=n+'：'+o.text.slice(0,30);note('[喇叭] '+t);say('📣 '+t);return}
  if(o.type==='bye'){online.delete(n);return}
  if(o.type==='here'){online.set(n,{...o,time:Date.now()});return}
  if(o.type==='invite'&&o.to===me&&!leader){invite=n;say(n+' 邀請組隊，請開啟隊伍');if(ui.current()==='組隊')show('組隊')}
  if(o.type==='accept'&&o.to===me&&leader===me)say(n+' 已加入隊伍')
  if(o.type==='disband'&&leader===n)leader=''
  if(o.type!=='chat'||typeof o.text!=='string')return
  if(o.channel==='私訊'&&o.to!==me||o.channel==='隊伍'&&(!leader||leader!==o.leader)||o.channel==='附近'&&(game.zone!==o.zone||Math.hypot(o.x-game.p.x,o.z-game.p.z)>16))return
  note('['+o.channel+'] '+n+'　'+o.text.slice(0,100));say(messages.at(-1))
 }
 let pulse=setInterval(heartbeat,1500)
 addEventListener('pagehide',()=>{clearInterval(pulse);send('bye')})
 addEventListener('pageshow',e=>{if(e.persisted)pulse=setInterval(heartbeat,1500)})
 function contacts(){
  line('本機試玩 · 同瀏覽器不同分頁可互動')
  const input=field('text','');input.placeholder='角色名稱'
  btn('新增好友',()=>{
   const s=input.value.trim()
   if(!valid(s)||s===me||d.blocked.includes(s)||d.contacts.includes(s))return say('名稱無效、重複或已封鎖')
   d.contacts.push(s);show('好友')
  })
  for(const n of new Set([...d.contacts,...online.keys()])){
   const r=row(n+(online.has(n)?' · 在線':' · 離線'))
   btn('私訊',()=>{channel='私訊';to=n;show('聊天')},r)
   btn('邀請',()=>inviteUser(n),r)
   if(d.contacts.includes(n))btn('移除',()=>{d.contacts=d.contacts.filter(v=>v!==n);show('好友')},r)
   btn('封鎖',()=>{d.contacts=d.contacts.filter(v=>v!==n);d.blocked.push(n);online.delete(n);show('好友')},r)
  }
  for(const n of d.blocked)btn('解除封鎖 '+n,()=>{d.blocked=d.blocked.filter(v=>v!==n);show('好友')})
 }
 function inviteUser(n){
  if(!online.has(n)||leader&&leader!==me)return say('對方離線或你不是隊長')
  leader=me;send('invite',{to:n});send('here');say('已邀請 '+n)
 }
 function team(){
  line('本機分頁組隊 · 尚未開放跨裝置戰鬥與經驗共享')
  if(invite&&online.has(invite)&&!leader){
   btn('接受 '+invite+' 的邀請',()=>{leader=invite;invite='';send('accept',{to:leader});send('here');show('組隊')})
   btn('拒絕',()=>{invite='';show('組隊')})
  }
  line(leader?'隊長 '+leader:'尚未加入隊伍')
  if(leader)btn(leader===me?'解散':'離隊',()=>{if(leader===me)send('disband');leader='';send('here');show('組隊')})
  for(const o of online.values())if(o.leader&&o.leader===leader)line(o.name+'　生命 '+o.hp+'/'+(o.max||100));else if(!o.leader)btn('邀請 '+o.name,()=>inviteUser(o.name))
  btn('重新整理',()=>show('組隊'))
 }
 function chat(){
  line('本機分頁聊天 · '+me)
  for(const c of ['全服','附近','隊伍','私訊','系統'])btn(c,()=>{channel=c;show('聊天')},null,c===channel)
  line(messages.filter(s=>s.startsWith('['+channel+']')).slice(-7).join('\n')||'暫無訊息')
  if(channel==='系統')return
  const dest=channel==='私訊'?field('text',to):null
  if(dest)dest.placeholder='收件角色'
  const input=field('text','');input.maxLength=100;input.placeholder='輸入訊息'
  function submit(){
   const text=input.value.trim().slice(0,100)
   if(!text)return
   if(channel==='隊伍'&&!leader)return say('尚未組隊')
   to=dest?.value||''
   if(channel==='私訊'&&!online.has(to))return say('對方不在線')
   send('chat',{channel,to,text});note('['+channel+'] '+me+'　'+text)
  }
  input.onkeydown=e=>{if(e.key==='Enter'){e.stopPropagation();submit()}}
  btn('送出',submit);btn('集合',()=>{input.value='準備出發，一起集合！';submit()})
 }
 function board(){
  line('本機角色排行 · 當前裝置')
  const types={等級:a=>a.level,戰力:a=>a.level*12,首領傷害:a=>a.boss,紅人:a=>a.red||0}
  for(const k in types)btn(k,()=>{rank=k;show('排行')},null,k===rank)
  const value=types[rank],all=list().sort((a,b)=>value(b)-value(a))
  all.forEach((a,i)=>line((i+1)+'　'+a.name+'　'+classes[a.job]+' Lv.'+a.level+'　'+value(a)))
  line('我的名次　'+(all.findIndex(a=>a.name===me)+1))
 }
 let mailKind='系統信件',mailPick=0
 function inbox(){
  d.mail=d.mail.filter(m=>m.end>=day())
  function claim(m){
   if(m.taken)return
   if(m.item&&!StarStore.give(m.item,m.qty))return say('背包已滿')
   d.gold+=m.gold||0;m.taken=m.read=true
  }
  // 版面依定案圖：左側信件分類，右側信紙。分類依信件的 kind，未標示者為系統信件。
  document.getElementById('topic').textContent='信箱'
  const kindOf=m=>m.kind||'系統信件'
  const cats=box('cats')
  for(const k of ['系統信件','活動獎勵','維護補償']){
   const fresh=d.mail.some(m=>kindOf(m)===k&&!m.taken)
   const tab=btn(k,()=>{mailKind=k;mailPick=0;show('郵件')},cats,k===mailKind)
   if(fresh)tab.classList.add('dot')
  }
  const letter=box('letter'),mails=d.mail.filter(m=>kindOf(m)===mailKind)
  const put=(tag,text,cls)=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;letter.append(el);return el}
  put('h3',mailKind)
  const m=mails[Math.min(mailPick,mails.length-1)]
  if(mails.length>1){const list=box('mailList',letter);mails.forEach((x,i)=>btn((x.taken?'':'● ')+x.title,()=>{mailPick=i;show('郵件')},list,x===m))}
  if(!m)put('p','目前沒有信件。')
  else{
   m.read=true
   put('strong',m.title+'　剩 '+(m.end-day())+' 天')
   put('p',m.text,'body')
   const files=put('p','附件獎勵：','files')
   for(const t of [m.item&&m.item+' × '+m.qty,m.gold&&'金幣 × '+m.gold])if(t){const chip=document.createElement('span');chip.textContent=t;files.append(chip)}
   if(!m.taken)btn('領取',()=>{claim(m);show('郵件')},letter)
   else btn('刪除',()=>{d.mail=d.mail.filter(x=>x!==m);show('郵件')},letter)
  }
  btn('全部領取',()=>{d.mail.forEach(claim);show('郵件')}).className='claimAll'
 }
 function support(){
  line('蒼藍幻想　1 服 · 櫻花噴泉試玩版\n目前為單機存檔，請勿輸入密碼或個人資料。')
  const type=ui.list(['錯誤','帳號','建議','檢舉'],0,()=>{})
  const text=field('text','');text.placeholder='問題說明'
  btn('儲存本機回報',()=>{if(!text.value.trim())return;d.reports.push('#'+Date.now()+' '+type.selectedOptions[0].textContent+' '+text.value.slice(0,250));show('公告')})
  line(d.reports.slice(-4).join('\n'))
 }
 function shout(text){send('shout',{text});note('[喇叭] '+me+'　'+text);say('📣 '+me+'：'+text)}
 return {shout,heartbeat,leave,online,inviteUser,leader:()=>leader,note,views:{好友:contacts,組隊:team,聊天:chat,排行:board,郵件:inbox,公告:support}}
}
