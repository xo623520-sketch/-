'use strict'
function kingdomSystems(game){
 const {d,save,stats,list:accounts,select,classes,maps}=StarStore,g=game,o=d.opts
 const $=id=>document.getElementById(id),panel=$('console'),page=$('page'),mini=$('mini')
 let title='',timeout,pvp=false,switchAt=0
 const current=()=>title,clear=()=>page.replaceChildren()
 function node(tag,parent,text){
  const n=document.createElement(tag);if(text!=null)n.textContent=text;(parent||page).append(n);return n
 }
 function box(cls,parent){const n=node('div',parent);n.className=cls;return n}
 function line(s){return node('p',page,s)}
 function row(s){const r=box('row');node('span',r,s);return r}
 function field(type,value,min,max,parent){
  const el=node('input',parent);el.type=type;el.value=value
  if(min!=null)el.min=min;if(max!=null)el.max=max;return el
 }
 function list(options,index,on,parent){
  const el=node('select',parent)
  options.forEach((s,i)=>{const opt=node('option',el,s);opt.value=i})
  el.value=index;el.onchange=()=>{on(el.value);save()};return el
 }
 function btn(text,action,parent,active=false){
  const b=node('button',parent,text);b.classList.toggle('on',active)
  b.onclick=()=>{if(!b.isConnected)return;const result=action();save();return result};return b
 }
 function say(text){
  $('notice').textContent=text;$('notice').hidden=false
  clearTimeout(timeout);timeout=setTimeout(()=>$('notice').hidden=true,2400)
 }
 function ask(name,text,yes){
  clear();line(name);line(text);btn('確定',yes);btn('取消',()=>show(title))
 }
 function close(){
  if(title==='選擇角色')return
  title='';panel.hidden=true;clear();g.sync();updateKeys();quests.track()
 }
 function show(t,arg){
  if(title==='選擇角色'&&t!==title)return
  if(!views[t]||!$('talk').hidden)return
  g.sync();title=t;panel.dataset.view=t;panel.hidden=false;clear();$('topic').textContent=t
  $('tabs').replaceChildren()
  const single=['村長','商店','選擇角色'].includes(t)
  $('sections').hidden=single;$('sections').setAttribute('aria-expanded','false')
  panel.classList.remove('expanded')
  panel.classList.toggle('single',single);panel.classList.toggle('picking',t==='選擇角色')
  $('exit').hidden=t==='選擇角色'
  if(!single)for(const k in views)if(!['村長','商店','選擇角色'].includes(k))btn(k,()=>show(k),$('tabs'),k===t)
  page.parentNode.scrollTop=0
  if(!single)btn(pvp?'PVP 關閉':'PVP 開啟',()=>{$('pvp').click();show(t,arg)},$('tabs'))
  if(t!=='聊天'){panel.style.width='';panel.style.height=''}
  else if(o.chatSize){panel.style.width=o.chatSize[0]+'px';panel.style.height=o.chatSize[1]+'px'}
  views[t](arg)
 }
 function bind(value){
  if(typeof value==='number')d.bar.forEach((v,i)=>btn('技能位 '+(i+1),()=>{
   const old=d.bar.indexOf(value)
   if(old>=0)d.bar[old]=v
   d.bar[i]=value;updateKeys();say('已指定技能位 '+(i+1))
  }))
  line('指定鍵盤快捷欄')
  d.quick.forEach((v,i)=>btn('F'+(i+1),()=>{d.quick[i]=value;updateKeys();say('已指定 F'+(i+1))}))
 }
 function route(id){
  if(id===2)return
  let q
  if(id===g.zone)q=g.actors[id].find(a=>a.root.visible)?.root.position
  else if(g.zone===0)q=g.actors[0][0].root.position
  else return say('請先免費回村，再找傳送師')
  if(!q)return say('目前無目標')
  close();g.manual();g.walkTo(q.clone())
 }
 const ui={btn,row,line,field,list,box,game,close,show,current,say,ask,clear,bind,route}
 const hall=localHall(ui),quests=journal(ui)
 function bounds(canvas){
  const id=g.zone
  if(canvas===mini)return [g.p.x-22,g.p.z-22,44,44]
  if(canvas.dataset.local)return [-14,-11,28,32]
  return landExtent(id)
 }
 function draw(canvas){
  const big=canvas!==mini
  if(big){
   canvas.width=Math.max(320,canvas.clientWidth*2)
   canvas.height=Math.max(320,canvas.clientHeight*2)
  }
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,id=g.zone,[x,z,sx,sz]=bounds(canvas)
  const X=v=>(v-x)/sx*w,Y=v=>(v-z)/sz*h
  ctx.fillStyle=['#244339','#354c39','#142d48','#465a39','#916c43','#466580','#3d334e','#422d3d'][id];ctx.fillRect(0,0,w,h)
  const grad=ctx.createRadialGradient(w/2,w/2,0,w/2,w/2,w*.7)
  grad.addColorStop(0,'#98c5a834');grad.addColorStop(1,'#00091aac')
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
  if(!id){
   ctx.fillStyle='#ead8ac65'
   for(const i of [-366,-235,-118,-72,-29,0,29,72,118,235,366]){
    const from=Math.abs(i)>118?-162:-54,end=[29,72].includes(Math.abs(i))?201:603
    ctx.fillRect(X(i-2),Y(from),4*w/sx,(end-from)*h/sz)
   }
   for(const i of [-41,0,32,57,83,127,171])ctx.fillRect(X(-147),Y(i-2),294*w/sx,4*h/sz)
   for(const i of [-120,241,356,471,575])ctx.fillRect(0,Y(i-2),w,4*h/sz)
   for(const i of [-441,147])ctx.fillRect(X(i),Y(4),294*w/sx,4*h/sz)
  }else{
   ctx.strokeStyle='#cef0fd70';ctx.beginPath();ctx.ellipse(X(0),Y(0),landExtent(id)[2]*.5*w/sx,landExtent(id)[3]*.5*h/sz,0,0,Math.PI*2);ctx.stroke()
  }
  function dot(p,c,r){
   ctx.fillStyle=c;ctx.beginPath();ctx.arc(X(p.x),Y(p.z),r*(canvas===mini?1:1.35),0,Math.PI*2);ctx.fill()
   ctx.strokeStyle='#092332';ctx.lineWidth=1;ctx.stroke()
  }
  for(const b of g.zones[id].solids){
   if(b.x+b.w<x||b.x-b.w>x+sx||b.z+b.d<z||b.z-b.d>z+sz)continue
   if(!id&&b.round&&b.x===0&&b.z===0){
    for(const [scale,color] of [[1,'#ddc196'],[.88,'#347995'],[.58,'#64b9bf'],[.25,'#f4db9e']])dot(b,color,scale*b.w*Math.min(w/sx,h/sz)/(big?1.35:1))
    continue
   }
   if(b.round||b.w<1.6&&!b.low){
    const size=Math.max(1,b.w*Math.min(w/sx,h/sz))
    dot(b,b.high?'#477655':'#657565',size)
    if(size>5)dot(b,b.high?'#83a970':'#a9a68a',size*.56)
    continue
   }
   const left=X(b.x-b.w),top=Y(b.z-b.d),bw=2*b.w*w/sx,bh=2*b.d*h/sz
   const roof=ctx.createLinearGradient(0,top,0,top+bh)
   roof.addColorStop(0,'#754f46');roof.addColorStop(.5,'#d8a66b');roof.addColorStop(.51,'#875749');roof.addColorStop(1,'#523c3b')
   ctx.fillStyle=b.low?'#388ea9':roof
   ctx.beginPath();ctx.roundRect(left,top,bw,bh,3);ctx.fill()
   ctx.strokeStyle='#382e29';ctx.stroke()
   if(bw>48&&bh>48&&!b.low){
    ctx.strokeStyle='#ffc98255'
    for(let k=1;k<12;k++){ctx.beginPath();ctx.moveTo(left+k*bw/12,top);ctx.lineTo(left+k*bw/12,top+bh);ctx.stroke()}
   }
  }
  for(const gate of g.gates[id]){
   dot(gate.position,'#47ffee',7);dot(gate.position,'#073346',4)
   if(big&&X(gate.position.x)>=0&&X(gate.position.x)<=w&&Y(gate.position.z)>=0&&Y(gate.position.z)<=h){
    ctx.fillStyle='#befaff';ctx.font='bold 21px system-ui';ctx.fillText(g.names[gate.userData.to],Math.min(w-90,X(gate.position.x)+10),Math.max(25,Y(gate.position.z)-10))
   }
  }
  g.actors[id].forEach((a,i)=>{
   if(!a.root.visible||a.npc&&i===2||!a.npc&&!o.dots)return
   const p=a.root.position
   if(a.npc&&canvas!==mini&&!canvas.dataset.local){
    if(!i){dot({x:0,z:0},'#ffd373',5);ctx.fillStyle='#fff';ctx.font='bold 19px system-ui';ctx.fillText('噴泉廣場',X(0)+12,Y(0)-12)}
    return
   }
   dot(p,a.npc?['#69d7ff','#ffe76b','#ff916a','#ffdb39','#ddddff','#6df67e'][i]:'#f75d54',a.npc?6:3)
   if(a.npc&&canvas.dataset.local){
    ctx.font='bold '+Math.min(26,Math.max(14,w/27))+'px system-ui';ctx.textAlign=p.x<0?'right':'left'
    ctx.lineWidth=4;ctx.strokeStyle='#071526';ctx.fillStyle='#fff3cf'
    const coords=[a.type,X(p.x)+Math.sign(p.x)*13,Y(p.z)+7]
    ctx.strokeText(...coords);ctx.fillText(...coords)
    ctx.textAlign='left'
   }
  })
  if(g.wild[id]?.root.visible)dot(g.wild[id].root.position,'#67ffb6',5)
  for(const a of hall.online.values())if(hall.leader()&&a.leader===hall.leader()&&a.zone===id)dot(a,'#64a6ff',4)
  ctx.save();ctx.translate(X(g.p.x),Y(g.p.z));ctx.scale(canvas===mini?.85:1.1,canvas===mini?.85:1.1);ctx.rotate(-g.hero.rotation.y)
  ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(6,7);ctx.lineTo(0,4);ctx.lineTo(-6,7);ctx.fill();ctx.restore()
 }
 function map(){
  const chart=box('chart'),c=node('canvas',chart),side=box('atlasSide',chart)
  c.width=c.height=720
  node('strong',side,g.names[g.zone])
  if(!g.zone){
   if(Math.abs(g.p.x)<13&&g.p.z>-11&&g.p.z<15)c.dataset.local='1'
   const toggle=btn('',()=>{if(c.dataset.local)delete c.dataset.local;else c.dataset.local='1';update()},side)
   function update(){toggle.textContent=c.dataset.local?'檢視全村':'噴泉廣場';draw(c)}
   update()
   for(const [i,a] of g.actors[0].entries()){
    if(i===2)continue // 報名員只在場景內互動
    btn(a.type,()=>{close();g.interact(a)},side)
   }
   btn('前往鍛造',()=>{close();g.interact(g.actors[0][1]);say('武器商人提供鍛造與強化')},side)
  }else node('p',side,'紅點　敵人　綠點　寵物')
  btn('尋找自己',()=>{delete c.dataset.local;draw(c);const b=side.querySelector('button');if(!g.zone)b.textContent='噴泉廣場'},side)
  draw(c)
  c.onclick=e=>{
   const b=c.getBoundingClientRect(),[x,z,w,h]=bounds(c)
   const q=new THREE.Vector3(x+(e.clientX-b.left)*w/b.width,0,z+(e.clientY-b.top)*h/b.height)
   if(!g.zone){
    if(!c.dataset.local&&Math.hypot(q.x,q.z)<7){side.querySelector('button').click();return}
    const npc=g.actors[0].find((a,i)=>i!==2&&a.root.position.distanceTo(q)<1.25)
    if(npc){close();g.interact(npc);return}
   }
   if(!g.free(q.x,q.z))return say('無法通行')
   close();g.manual();g.walkTo(q)
  }
  line('青色光圈 · 步行免費　｜　傳送師 · 野外 $5000，回村免費')
  for(const gate of g.gates[g.zone])btn('走向光圈 · '+g.names[gate.userData.to],()=>{close();g.manual();g.walkTo(gate.position.clone().setY(0))})
  g.names.forEach((name,i)=>{
   if(i===2)return
   const r=row(name+' Lv.'+maps[i]+'　'+(g.groups[i].join('、')||'安全區'))
   btn(i===g.zone?'區內尋路':i?'傳送 $5000':'免費回村',()=>{if(i===g.zone)return route(i);close();g.manual();g.confirm(i)},r)
  })

 }
 function role(){
  const s=stats()
  line((d.title?'【'+d.title+'】\n':'')+classes[d.job]+'　Lv.'+d.level+' / 50\n經驗 '+d.xp+' / '+StarStore.need(d.level)+'　攻擊 '+s.attack+'　防禦 '+s.def+'　戰力 '+s.power)
  line('生命 '+g.hp+'/'+Azure.hp(d.level)+'　魔力 '+g.mp+'/'+Azure.mp(d.level)+'　攻擊上限 '+s.high)
  line('稱號　'+(d.title||'冒險者'))
  btn('切換稱號',()=>show('成就'));btn('恢復冒險者',()=>{d.title='';show('角色')})
  btn('登出換角',logout)
 }
 function logout(){
  if(!g.sync())return say('存檔失敗，暫停登出')
  g.manual();sessionStorage.setItem('star.picker','1');hall.leave();show('選擇角色')
 }
 function picker(){
  line('1 服 · 本機角色　目前裝置限定，無需密碼。不同分頁請選不同角色。')
  const remember=field('checkbox','');remember.checked=true;node('span',page,'記住角色')
  for(const a of accounts()){
   const r=row(a.name+'　'+classes[a.job]+' '+a.level+'　'+g.names[a.zone])
   btn('進入',()=>{if(hall.online.has(a.name))return say('該角色正在另一分頁');const err=select(a.name,null,null,remember.checked);if(err)say(err)},r)
   if(a.name===d.name)continue
   btn('刪除',()=>ask('刪除 '+a.name,'等待 10 秒後再次確認。',()=>{
    if(hall.online.has(a.name))return say('角色在線上')
    const key='sk2:'+a.name,at=Number(sessionStorage.getItem('delete:'+key))
    if(!at){sessionStorage.setItem('delete:'+key,Date.now());return say('已開始等待，10 秒後重新確認刪除')}
    if(Date.now()-at<10000)return say('尚在等待')
    for(const suffix of ['',':bak',':pos'])localStorage.removeItem(key+suffix)
    sessionStorage.removeItem('delete:'+key);show('選擇角色')
   }),r)
  }
  line('建立新角色 · 起始配點待定')
  const input=field('text','');input.maxLength=12;input.placeholder='角色名稱'
  const job=list(classes,0,()=>{}),sex=list(['男','女'],0,()=>{})
  btn('建立並進入',()=>{g.sync();const err=select(input.value.trim(),+job.value,!!+sex.value,remember.checked);if(err)say(err)})
 }
 function toggle(key,text){
  const r=row(text);btn(o[key]?'開':'關',()=>{o[key]=!o[key];apply();show('設置')},r,o[key])
 }
 function number(obj,k,text,min,max){
  const r=row(text),el=field('number',obj[k],min,max,r)
  el.onchange=()=>{obj[k]=Math.max(min,Math.min(max,Math.round(+el.value)));el.value=obj[k];apply();save()}
 }
 function apply(){
  g.renderer.shadowMap.enabled=o.shadow&&!o.power
  g.renderer.setPixelRatio((o.power?1:Math.min(devicePixelRatio,1.65))*o.scale/100)
  document.documentElement.style.setProperty('--stick',o.stick+'px')
  document.documentElement.style.setProperty('--key',Math.round(o.button*.46)+'px')
 }
 const keys={KeyM:'地圖',KeyB:'背包',KeyC:'角色',KeyK:'技能',KeyP:'寵物',Enter:'聊天'}
 function settings(){
  btn(pvp?'關閉 PVP':'開啟 PVP',()=>{$('pvp').click();show('設置')})
  btn(g.auto?'停止掛機':'啟動掛機',()=>{close();g.toggle()})
  line('操作與顯示 · 繁體中文')
  for(const [k,t] of Object.entries({shadow:'即時陰影',fx:'技能光效',power:'省電模式',dots:'小地圖怪物',pick:'自動拾取',vibrate:'受擊震動'}))toggle(k,t)
  number(o,'scale','解析度 %',50,100);number(o,'limit','幀率上限',20,120)
  number(o,'stick','搖桿尺寸',86,152);number(o,'button','技能鍵大小 %',94,125)
  number(o,'red','掛機喝紅藥 %',0,100);number(o,'blue','掛機喝藍藥 %',0,100)
  line('快捷鍵 · F1–F8 可在背包或技能欄配置')
  for(const [k,t] of Object.entries(keys)){
   if(k==='Enter')continue
   const r=row(t),n=field('text',(o.keys[t]||k).slice(-1),null,null,r);n.maxLength=1
   n.onchange=()=>{
    const key='Key'+n.value.toUpperCase()
    if(!/^Key[A-Z]$/.test(key)||['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyR'].includes(key)||Object.entries(keys).some(([a,b])=>b!==t&&(o.keys[b]||a)===key))say('按鍵無效或重複')
    else o.keys[t]=key
    show('設置')
   }
  }
  btn('說明',()=>{close();g.help()});btn('登出換角',logout)
 }
 function bot(){
  const a=d.auto,l=g.log
  line('本輪 '+Math.floor(l.time)+' 秒　擊殺 '+l.kills+'　經驗 +'+l.xp+'　金幣 +'+l.gold+'\n'+Object.entries(l.drops).map(([k,v])=>k+' ×'+v).join('　'))
  btn(g.auto?'停止掛機':'開始掛機',()=>{close();g.toggle()})
  number(a,'radius','搜尋半徑（公尺，全圖 110）',2,110)
  number(a,'min','最低等級',1,50);number(a,'max','最高等級',1,50)
  const kinds=['全部',...g.groups[g.zone]]
  list(kinds,Math.max(0,kinds.indexOf(a.kind)),v=>{a.kind=kinds[v]},row('怪物種類'))
  for(const [k,text,opts] of [['full','背包滿',['停止','回村']],['death','死亡',['回村','羽毛']]])list(opts,opts.indexOf(a[k]),i=>{a[k]=opts[i]},row(text+(k==='full'?' · 免費回村':'')))
  btn('指定掛機技能',()=>show('技能'));btn('喝水設定',()=>show('設置'))
 }
 const views={選擇角色:picker,背包:null,角色:role,裝備:null,技能:null,寵物:null,地圖:map,任務:null,掛機:bot,商店:null,倉庫:null,簽到:null,成就:null,好友:null,組隊:null,聊天:null,排行:null,郵件:null,設置:settings,公告:null,...azureMarket(ui),...ledger(ui),...hall.views,...quests.views}
 function shortcut(i){
  if(title||!$('talk').hidden)return
  const v=d.quick[i]
  if(typeof v==='number')g.cast(v)
  else if(views[v])show(v)
  else g.use(v)
 }
 d.bar=Array.from({length:5},(_,i)=>d.bar?.[i]??i)
 function updateKeys(){
  $('wheel').replaceChildren()
  d.bar.forEach(i=>{
   const ready=i<10&&d.skills.includes(i)&&!passives.includes(trialSkills[d.job][i])
   const b=node('button',$('wheel'),ready?trialSkills[d.job][i]:'配置')
   b.onclick=()=>{if(!title&&$('talk').hidden){if(ready)g.cast(i);else show('技能')}}
   b.dataset.id=i
  })
  $('quick').replaceChildren()
  d.quick.forEach((v,i)=>{
   const b=node('button',$('quick'),'F'+(i+1))
   const label=typeof v==='number'?trialSkills[d.job][v]:v
   b.title=label;b.setAttribute('aria-label','F'+(i+1)+' '+label)
   if(typeof v==='string')itemIcon(b,v)
   b.onclick=()=>shortcut(i)
  })
 }
 $('mall').onclick=()=>show('商城')
 for(const [i,b] of [...document.querySelectorAll('aside button')].entries()){
  const label=b.textContent;b.title=label;b.setAttribute('aria-label',label)
  b.dataset.label=label
 }
 new ResizeObserver(()=>{
  if(title==='聊天'&&!panel.hidden&&panel.offsetWidth)o.chatSize=[panel.offsetWidth,panel.offsetHeight]
 }).observe(panel)
 $('openChat').onclick=()=>show('聊天')
 $('sections').onclick=()=>$('sections').setAttribute('aria-expanded',String(panel.classList.toggle('expanded')))
 $('tasks').onclick=()=>show('任務');$('exit').onclick=close;$('menu').onclick=()=>show('背包');$('radar').onclick=()=>show('地圖')
 $('auto').onclick=g.toggle
 $('pvp').onclick=()=>{
  if(!g.zone)return say('安全區禁止 PVP')
  if(Date.now()<switchAt)return say('切換冷卻中')
  switchAt=Date.now()+3000;pvp=!pvp;say('本機狀態預覽 · 尚未跨裝置連線')
 }
 addEventListener('keydown',e=>{
  if(e.repeat||e.target.matches('input,textarea,select')||!$('talk').hidden)return
  if(e.code==='Escape'){e.preventDefault();title?close():show('設置');return}
  if(/^F[1-8]$/.test(e.code)){e.preventDefault();shortcut(+e.code.slice(1)-1);return}
  for(const [k,t] of Object.entries(keys))if((o.keys[t]||k)===e.code){e.preventDefault();title===t?close():show(t);return}
 })
 let time=0
 function hud(dt,t){
  if(!g.zone)pvp=false
  if(!$('skill').getAttribute('aria-label'))$('skill').setAttribute('aria-label',trialSkills[d.job][2])
  for(const b of $('wheel').children){
   const cd=g.cooldown[b.dataset.id]||0
   b.disabled=cd>0;b.dataset.delay=cd>0?Math.ceil(cd)+'s':''
  }
  $('pvp').classList.toggle('on',pvp);$('auto').classList.toggle('on',g.auto)
  $('xp').style.width=(d.level===50?100:100*d.xp/StarStore.need(d.level))+'%'
  $('xp').parentNode.dataset.label='EXP '+Math.floor(d.level===50?100:d.xp*100/StarStore.need(d.level))+'%'
  $('effects').textContent=Object.entries(g.effects).filter(([,v])=>v>0).map(([k,v])=>k+Math.ceil(v)+'s').join(' ')
  time-=dt;if(time>0)return;time=.18
  if(StarStore.failed)say('無法安全存檔，請保留目前分頁')
  $('clock').textContent=new Date().toTimeString().slice(0,5)+' · '+(g.auto?'掛機':'1 服')
  draw(mini);hall.heartbeat();quests.track()
  d.quick.forEach((v,i)=>{
   const key=$('quick').children[i],cd=typeof v==='number'?g.cooldown[v]||0:0
   key.disabled=cd>0
   key.dataset.count=cd>0?Math.ceil(cd)+'s':typeof v==='string'&&!views[v]?d.bag[v]||0:''
   key.dataset.short=typeof v==='number'?trialSkills[d.job][v]:v
  })
 }
 updateKeys();apply()
 return {show,close,current,hud,hall,say,note:hall.note,symbol:quests.symbol,count:quests.count,logout}
}
