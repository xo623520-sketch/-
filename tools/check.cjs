// 在隔離的瀏覽器使用者目錄測試，不讀寫玩家設定。
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {spawn}=require('node:child_process')
const {pathToFileURL}=require('node:url')
const root=path.resolve(__dirname,'..')
process.chdir(root)
const html=fs.readFileSync('index.html','utf8')
let scripts=0
for(const [,attrs,body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
  const src=attrs.match(/src=["']([^"']+)["']/)?.[1]
  if(!attrs.includes('type="module"'))new vm.Script(src?fs.readFileSync(src,'utf8'):body,{filename:src||'index.html'})
  scripts++
}
for(const [prefix,count] of [['atlas',7],['stride',6]])for(let i=0;i<count;i++){
  const name=prefix+i+'.js'
  new vm.Script(fs.readFileSync(name,'utf8'),{filename:name})
}
console.log('語法及路徑檢查通過，入口腳本 '+scripts+' 段，atlas 7 個、stride 6 個')
const browser=[process.env.EDGE_PATH,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(f=>f&&fs.existsSync(f))
if(!browser)throw Error('找不到 Edge 或 Chrome')
const profile=fs.mkdtempSync(path.join(root,'.qa-'))
const proc=spawn(browser,['--headless','--no-first-run','--disable-gpu','--disable-background-networking','--user-data-dir='+profile,'--remote-debugging-pipe','about:blank'],{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']})
const pending=new Map(),errors=[]
const urls=new Map(),contexts=new Map()
let id=0,buffer='',sessionId
const timer=setTimeout(()=>{console.error('瀏覽器測試逾時');proc.kill();process.exitCode=1},70000)
proc.stdio[4].setEncoding('utf8')
proc.stdio[4].on('data',chunk=>{
  buffer+=chunk
  let i
  while((i=buffer.indexOf('\0'))>=0){
    const msg=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1)
    if(msg.method==='Runtime.executionContextCreated'){
      const c=msg.params.context
      if(c.auxData?.isDefault)contexts.set(c.auxData.frameId,c.id)
    }
    if(msg.method==='Network.requestWillBeSent')urls.set(msg.params.requestId,msg.params.request.url)
    if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.exception?.description||JSON.stringify(msg.params.exceptionDetails).slice(0,450))
    if(msg.method==='Network.loadingFailed'&&msg.params.type==='Script')errors.push(msg.params.errorText+" "+urls.get(msg.params.requestId))
    if(pending.has(msg.id)){pending.get(msg.id)(msg);pending.delete(msg.id)}
  }
})
function send(method,params={},sid=sessionId){
 return new Promise((resolve,reject)=>{
  pending.set(++id,m=>m.error?reject(Error(m.error.message)):resolve(m.result))
  proc.stdio[3].write(JSON.stringify({id,method,params,sessionId:sid})+'\0')
 })
}
async function evaluate(expression){
 const r=await send('Runtime.evaluate',{expression,userGesture:true,returnByValue:true,awaitPromise:true})
 if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text)
 return r.result.value
}
async function test(){
 const {targetId}=await send('Target.createTarget',{url:'about:blank'})
 sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId
 for(const m of ['Runtime.enable','Network.enable','Page.enable'])await send(m)
 const ref=process.argv[2]
 if(ref&&!/^[a-f0-9]{40}$/.test(ref))throw Error('需要完整 Commit SHA')
 const url=ref?'https://'+(process.argv[3]==='cdn'?'rawcdn':'raw')+'.githack.com/xo623520-sketch/-/'+ref+'/index.html':pathToFileURL(path.resolve('index.html')).href
 await send('Emulation.setDeviceMetricsOverride',{width:915,height:412,deviceScaleFactor:1,mobile:true})
 await send('Page.navigate',{url})
 let ready=false,notice=false
 for(let i=0;i<150;i++){
   await new Promise(r=>setTimeout(r,300))
   if(ref&&!notice&&await evaluate("document.title.startsWith('External Content Notice')")){
    const seen=await evaluate(`(()=>{let b=Array.from(document.querySelectorAll('button,a')).find(el=>el.textContent.trim()==='Open the page'&&!el.disabled);if(!b)return false;b.click();return true})()`)
    if(seen){notice=true;console.log('已確認 RawGitHack 外部內容提示，正在核對實際遊戲')}
    errors.length=0;continue
   }
   if(errors.length)throw Error(errors.join('\n'))
   if(await evaluate("document.readyState==='complete'&&typeof CLASSES!=='undefined'&&!!document.getElementById('startBtn')")){ready=true;break}
 }
 if(!ready)throw Error('星辰王國入口未載入')
 const assert=require('node:assert/strict')
 await send('Emulation.setDeviceMetricsOverride',{width:915,height:412,deviceScaleFactor:1,mobile:true})
 const info=await evaluate(`(async()=>{
   $('startBtn').click()
   const keys=Object.keys(CLASSES)
   if(keys.length!==6||document.querySelectorAll('.classRow').length!==6)throw Error('創角')
   for(const card of [...document.querySelectorAll('.classRow')])card.click()
   selClass='baiye';selGender='male';renderClasses()
   $('nameInput').value='星辰測試';$('createBtn').click()
   const sprites=[]
   for(const k of keys)for(const v of ['side','front','back'])sprites.push(getClassSprite(k,DEFAULT_GENDER[k],v).img)
   await Promise.all(sprites.map(i=>i.decode()))
   if(P.cls!=='baiye'||P.name!=='星辰測試')throw Error('角色資料')
   const dirs=new Set()
   for(let i=0;i<8;i++)dirs.add(dirView(Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4),1).oct)
   if(dirs.size!==8)throw Error('朝向')
   const start=P.x
   for(let i=0;i<12;i++)moveEntity(P,1,0,.016,90)
   if(P.x===start||!P.moving)throw Error('行走')
   save()
   return [keys,Object.keys(MAPS),P.phase]
 })()`)
 console.log('創角、朝向、步行、存檔',info)
 if(process.env.V3_PREVIEW){
   for(const [mode,t] of [['walk',.25],['hit',.2],['spell',.76]]){
     await evaluate(`(()=>{
       window.requestAnimationFrame=()=>0
       P.phase=1.6;P.moving=true;P.atkT=0;P.castT=0
       setFacing(P,1,0)
       if('${mode}'==='hit')playerAttack({x:P.x+65,y:P.y,deadT:1})
       if('${mode}'==='spell'){
         P.learned.push(4);P.mp=300;target={x:P.x+140,y:P.y,hp:300,deadT:0}
         castSkill(4);Casting.draw(.6)
       }
       P.atkT=Math.max(0,P.atkT-${t});P.castT=Math.max(0,P.castT-${t})
       draw(performance.now(),.016)
       return true
     })()`)
     const shot=await send('Page.captureScreenshot',{format:'png'})
     fs.writeFileSync('.music-source/v3-'+mode+'.png',Buffer.from(shot.data,'base64'))
   }
 }
 const balance=await evaluate(`(async()=>{
   await Promise.all(Lens.skies.map(im=>im.decode()))
   if(P.gold!==500000000||$('pClass')||$('pName').textContent!==P.name)throw Error('開局或角色名')
   delete P.starterFunds;P.gold=1806;save()
   if(!load()||P.gold!==500000000)throw Error('舊檔補款')
   P.gold-=5000;save()
   if(!load()||P.gold!==499995000)throw Error('重複補款')
   await Promise.all([...new Set(Object.values(SPAWNS).flat().map(row=>row[0]))].map(k=>getMonImg(k).img.decode()))
   for(const zone of Object.keys(MAPS)){
     enterMap(zone)
     if(!canStand(P.x,P.y))throw Error('出生點 '+zone)
     if(zone==='grassland'){
       if(canStand(152*8.4,27*8.4)||!canStand(177.5*8.4,77.5*8.4))throw Error('城牆與噴泉北街')
     }
     await Promise.all([...new Set(map.objs.map(o=>o.type))].map(k=>OBJ_IMG[k].decode()))
     if(!map.objs.length)throw Error('場景缺少物件 '+zone)
     draw(performance.now(),.016)
     const gate=npcs.find(n=>n.kind==='tele')
     $('minimap').click()
     if(!gate||pendingNpc!==gate||!P.path.length||gate.x<map.W*TILE*.55||gate.y>map.H*TILE*.48)throw Error('傳送師 '+zone+' '+JSON.stringify(gate))
     for(const pos of [P,gate]){
       const x=P.x,y=P.y
       P.x=pos.x;P.y=pos.y;Depth.reset();draw(performance.now(),.016)
       const screen=Lens.point(P.x,P.y),floor=Lens.pick(screen.x,screen.y)
       if(!floor||dist(P,floor)>.01||Math.abs(screen.x-cv.width*.5)>1)throw Error('鏡頭 '+zone)
       if(pos===gate){
         pendingNpc=null
         cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:screen.x,clientY:screen.y-38}))
         if(currentNpc!==gate||$('panelModal').style.display==='none')throw Error('傳送師點擊 '+zone)
         closePanel()
       }
       P.x=x;P.y=y;Depth.reset()
     }
     if(monsters.some(m=>!canStand(m.x,m.y)||!monsterHit(m.x,m.y-26)))throw Error('怪物 '+zone)
   }
   enterMap('field')
   if(walkable(51,21)||walkable(21,18)||walkable(32,34)||!walkable(46,18))throw Error('河道、房屋或橋面錯誤')
   const testWalk=(x,y)=>{
     const path=findPath(P.x,P.y,(x+.5)*TILE,(y+.5)*TILE)
     if(!path.length)throw Error('無路徑 '+x+','+y)
     const e={x:P.x,y:P.y,phase:0}
     for(const goal of path){
       const dx=goal.x-e.x,dy=goal.y-e.y,l=Math.hypot(dx,dy)
       moveEntity(e,dx/l,dy/l,1,l)
       if(!canStand(e.x,e.y)||Math.hypot(e.x-goal.x,e.y-goal.y)>1)throw Error('橋面通行失敗')
     }
     return path.length
   }
   const steps=[testWalk(17,35),testWalk(49,28)]
   const e={x:51.5*TILE,y:15.5*TILE,phase:0}
   moveEntity(e,0,1,1,600)
   if(e.y>=21*TILE)throw Error('穿河')
   const m=monsters.find(m=>m.type==='slime')
   m.exp=100;const xp=P.exp;killMonster(m)
   if(P.exp-xp!==30||m.respawn!==30)throw Error('經驗或復活時間')
   reviveMonster(m,29.95);damageMonster(m,10)
   if(m.hp!==0||m.deadT<=0)throw Error('提前復活')
   reviveMonster(m,.06)
   if(m.hp!==m.maxhp||m.deadT!==0||!canStand(m.x,m.y))throw Error('復活失敗')
   draw(performance.now(),.016)
   return steps
 })()`)
 console.log('金幣、經驗、復活及兩條跨橋路線通過',balance)
 if(process.env.V3_PREVIEW){
   const shot=await send('Page.captureScreenshot',{format:'png'})
   fs.writeFileSync('.music-source/field-test.png',Buffer.from(shot.data,'base64'))
   await evaluate("enterMap('grassland',177.5*8.4,77.5*8.4);draw(performance.now(),.016);true")
   const city=await send('Page.captureScreenshot',{format:'png'})
   fs.writeFileSync('.music-source/north-street.png',Buffer.from(city.data,'base64'))
   for(const zone of await evaluate("Object.keys(MAPS)")){
     await evaluate("enterMap('"+zone+"');draw(performance.now(),.016);true")
     const shot=await send('Page.captureScreenshot',{format:'png'})
     fs.writeFileSync('.music-source/town-'+zone+'.png',Buffer.from(shot.data,'base64'))
   }
 }
 await evaluate(`(async()=>{
   enterMap('field')
   const foe=monsters.find(m=>m.type==='slime'),hp=foe.hp
   const spot=access.find(p=>dist(P,p)>135&&dist(P,p)<215&&clearRoute(P,p)&&npcs.every(n=>dist(n,p)>90)&&monsters.every(m=>dist(m,p)>60))
   Object.assign(foe,spot,{stunUntil:Date.now()+5000})
   draw(performance.now(),.016);const pt=Lens.point(foe.x,foe.y)
   cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:pt.x,clientY:pt.y-28*pt.k}))
   if(target!==foe)throw Error('點選野怪失敗')
   const start={x:P.x,y:P.y}
   for(let i=0;i<65;i++)update(.04)
   await new Promise(r=>setTimeout(r,320))
   if(dist(P,start)<20||foe.hp>=hp)throw Error('追擊野怪未命中')
   return true
 })()`)
 console.log('點擊野怪、追擊與命中通過')
 await evaluate("enterMap('village');true")
 const result=await evaluate(`(async()=>{
   const m=makeFighter();m.x=P.x+40;m.y=P.y;const hp=m.hp
   playerAttack(m)
   await new Promise(r=>setTimeout(r,260))
   if(m.hp>=hp)throw Error('普攻無傷害')
   const before=m.hp
   monsters.push(m);target=m;P.cds[0]=0;castSkill(0)
   if(m.hp!==before)throw Error('施放前提前命中')
   for(let i=0;i<4;i++)update(.05)
   const ok=m.hp<before;monsters.splice(monsters.indexOf(m),1);target=null
   return ok
 })()`)
 assert.ok(result,'月華連斬未命中')
 const report=await evaluate(`(()=>{
   const base=P
   let skills=0,poses=0
   settings.effects=true
   for(const k of Object.keys(CLASSES)){
     P=newPlayer('測試',k,DEFAULT_GENDER[k])
     P.x=base.x;P.y=base.y;P.lv=50;P.learned=SKILLS[k].map((_,i)=>i)
     const img=getClassSprite(k,P.gender,'side').img
     for(const mode of ['walk','attack','cast']){
       const hashes=new Set()
       for(let i=0;i<12;i++){
         const e={atkT:mode==='attack'?.48*(1-i/12):0,castT:mode==='cast'?.45*(1-i/12):0}
         const f=Motion.sample(e,img,k,'side',i*Math.PI/6,true,false)
         const rgba=f.img.getContext('2d').getImageData(0,0,f.img.width,f.img.height).data
         let h=0;for(let j=0;j<rgba.length;j+=16)h=(h*31+rgba[j])|0
         hashes.add(h)
       }
       if(hashes.size<6)throw Error(k+mode+' 動作不足')
       poses++
     }
     for(const [i,s] of SKILLS[k].entries()){
       if(s[4]==='passive')continue
       target={x:P.x+60,y:P.y,hp:100000,maxHp:100000,deadT:0,name:'試煉',def:0,lv:1}
       P.mp=1000;Casting.clear();castSkill(i);const event=pendingCasts.pop();if(!event)throw Error(s[0]);event.release(event.enemy)
       if(!Casting.count||P.mp>=1000||!P.cds[i])throw Error(k+s[0])
       for(let t=0;t<14;t++){Casting.ground();Casting.draw(.1)}
       skills++
     }
   }
   P=base;target=null;save();return [skills,poses]
 })()`)
 assert.deepEqual(report,[60,18])
 console.log('施放與動作取樣',report)
 await evaluate("location.reload();true")
 for(let i=0;i<100;i++){
   await new Promise(r=>setTimeout(r,200))
   if(await evaluate("document.readyState==='complete'&&document.getElementById('continueBtn')?.textContent.includes('星辰測試')"))break
 }
 assert.equal(await evaluate("$('continueBtn').click();P.name"),'星辰測試')
 if(errors.length)throw Error(errors.join('\n'))
 console.log('V3 讀檔通過',url)
}
test().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>{sessionId=undefined;send('Browser.close').catch(()=>{});})
proc.on('exit',code=>{
 clearTimeout(timer)
 if(code||pending.size>1)process.exitCode=1
 // 僅清理本次建立且未重新導向的測試目錄。
 const abs=fs.realpathSync(profile)
 if(path.dirname(abs)===root && abs===profile && path.basename(abs).startsWith('.qa-')){
   try{fs.rmSync(abs,{recursive:true,maxRetries:3})}catch{console.warn('測試設定檔仍在使用，留在本機',abs)}
 }
})
