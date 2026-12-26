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
 await send('Page.addScriptToEvaluateOnNewDocument',{source:`
 const originalDraw=CanvasRenderingContext2D.prototype.drawImage
 CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
   if(img.src?.endsWith('walk2.webp')&&this.canvas.id==='land')this.canvas.dataset.steps=(this.canvas.dataset.steps||'')+args[0]+','
   if(img.src?.endsWith('valley.webp')&&this.canvas.id==='land')this.canvas.dataset.valley='1'
   return originalDraw.call(this,img,...args)
 }
 `})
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
   if(await evaluate("!!document.querySelector('#stageBox input')&&document.readyState==='complete'")){ready=true;break}
 }
 if(!ready)throw Error('入口未就緒')
 const assert=require('node:assert/strict')
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
 assert.equal(await evaluate(`(async()=>{
   await realmMusic.play()
   if(!document.title.includes('諸神黃昏')||!realmMusic.loop)throw Error('標題或音樂')
   stageBox.querySelector('input').value='晨星';stageBox.requestSubmit()
   const cards=[...document.querySelectorAll('#professions button')]
   for(const card of cards){
     card.click()
     if(!sex.lastChild.disabled)sex.lastChild.click()
   }
   await Promise.all(sheets.map(s=>s.decode()))
   if(!sex.lastChild.disabled||!cards.every(c=>c.firstChild.width===260))throw Error('職業圖像')
   stageBox.querySelector('input').value='雲';stageBox.requestSubmit()
   return cards.map(c=>c.textContent).join()
 })()`),'王族,騎士,妖精,法師,殺生丸,奈洛')
 let ctx,worldFrame
 for(let i=0;i<60;i++){
   await new Promise(r=>setTimeout(r,250))
   if(errors.length)throw Error(errors.join('\n'))
   const f=(await send('Page.getFrameTree')).frameTree.childFrames?.find(x=>x.frame.url.includes('world.html'))
   if(!f)continue
   worldFrame=f.frame.id
   ctx=(await send('Page.createIsolatedWorld',{frameId:f.frame.id,worldName:'QA'})).executionContextId
   if((await send('Runtime.evaluate',{contextId:ctx,expression:"!!document.querySelector('#coord')?.textContent"})).result.value)break
 }
 const field=async expression=>{
   const v=await send('Runtime.evaluate',{contextId:ctx,expression,returnByValue:true,awaitPromise:true})
   if(v.exceptionDetails)throw Error(v.exceptionDetails.exception?.description)
   return v.result.value
 }
 assert.ok(await field("document.querySelector('#coord').textContent"))
 assert.equal(await field(`(()=>{
 const $=id=>document.getElementById(id)
 $('overview').click()
 if($('localMap').offsetWidth<350)throw Error('地形尺寸')
 $('overview').click()
 $('atlasBtn').click()
 if($('pins')||$('enter')||$('locations').children.length!==52)throw Error('地圖瀏覽')
 $('locations').children[29].click();$('exit').click()
 if($('field').hidden||$('zone').textContent!=='燃柳村')throw Error('地圖返回')
 for(let i=0;i<4;i++)window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))
 return $('coord').textContent
 })()`).then(async before=>{
   await new Promise(r=>setTimeout(r,1800))
   return before!==await field("document.getElementById('coord').textContent")
 }),true)
 assert.ok(await field("new Set(document.querySelector('#land').dataset.steps?.split(',').filter(Boolean)).size>=2"))
 assert.ok(await evaluate("JSON.parse(localStorage['duskrealm.slot.晨星.雲']).journey.player"))
 const worldContext=contexts.get(worldFrame)
 assert.ok(worldContext)
 const result=await send('Runtime.evaluate',{contextId:worldContext,returnByValue:true,expression:`(()=>{
   const saved=player
   for(const side of [1,-1]){
     player=globalAt(MID+side*45,MID+2)
     delete land.dataset.valley
     render(performance.now())
     if(land.dataset.valley||projection||!approach)throw Error('村外混入村內插畫')
     player=globalAt(MID+side*(C+1),MID)
     render(performance.now())
     groundClick({clientX:W/2-side*X,clientY:H/2-45})
     if(path.at(-1)!==globalAt(MID+side*C,MID))throw Error('村口點選')
     player=path.pop();render(performance.now())
     if(!projection||!land.dataset.valley)throw Error('回村失敗')
   }
   player=saved;render(performance.now());return true
 })()`})
 assert.equal(result.result.value,true,result.exceptionDetails?.exception?.description)
 console.log('東西村口切換及回村指示驗證通過')
 await field("document.getElementById('trial').click()")
 let sub
 for(let i=0;i<80;i++){
   await new Promise(r=>setTimeout(r,150))
   const world=(await send('Page.getFrameTree')).frameTree.childFrames.find(f=>f.frame.id===worldFrame)
   sub=contexts.get(world?.childFrames?.[0]?.frame.id)
   if(sub&&(await send('Runtime.evaluate',{contextId:sub,expression:"typeof job!=='undefined'&&document.querySelectorAll('#skills button').length===10"})).result.value)break
 }
 assert.ok(sub)
 await send('Runtime.evaluate',{contextId:sub,expression:"document.getElementById('exit').click()"})
 await new Promise(r=>setTimeout(r,300))
 assert.ok(await field("!document.querySelector('iframe')&&!document.getElementById('field').hidden"))
 await field("document.getElementById('leave').click()")
 for(let i=0;i<80;i++){
   await new Promise(r=>setTimeout(r,200))
   if(await evaluate("!document.querySelector('iframe')&&!!document.querySelector('#stageBox input')"))break
 }
 assert.ok(await evaluate("stageBox.requestSubmit();stageBox.innerText.includes('奈洛')"))
 if(errors.length)throw Error(errors.join('\n'))
 console.log('行動版入口、音樂、六角色、移動存檔、地形與唯讀地圖通過',url)
 require('./terrain-test.cjs')
 require('./skill-test.cjs')
 await evaluate("Array.from(document.querySelectorAll('#stageBox button')).find(b=>b.innerText.startsWith('登出')).click();Array.from(document.querySelectorAll('#stageBox button')).find(b=>b.innerText.includes('技能演練')).click()")
 let arenaReady=false
 for(let i=0;i<80;i++){
   await new Promise(r=>setTimeout(r,200))
   if(await evaluate("typeof state!=='undefined'&&document.querySelectorAll('#skills button').length===10&&sheets.every(img=>img.naturalWidth)&&foes.naturalWidth>0")){arenaReady=true;break}
 }
 assert.ok(arenaReady,'技能圖集未載入')
 assert.equal(await evaluate(`(()=>{
   let n=0
   for(const b of by('classes').children){
     b.click()
     for(let i=0;i<10;i++){
       by('hurt').click();by('skills').children[i].click()
       if(!state.windup)throw Error('未施放 '+i)
       state.tick(.55);for(const e of state.effects)fx(e)
       n++
     }
   }
   return n
 })()`),60)
 assert.ok(await evaluate("document.documentElement.scrollWidth<=innerWidth"))
 if(errors.length)throw Error(errors.join('\n'))
 if(process.env.SPELL_PREVIEW){
   for(const [i,t] of [[4,.39],[6,.82],[7,.65]]){
     const clip=await evaluate(`(()=>{
       window.requestAnimationFrame=()=>0
       job=5;reset();state.cast(${i})
       for(let n=0;n<${Math.round(t*100)};n++)state.tick(.01)
       draw(last)
       const {x,y,width,height}=canvas.getBoundingClientRect()
       return {x:x+scrollX,y:y+scrollY,width,height,scale:1.5}
     })()`)
     const shot=await send('Page.captureScreenshot',{format:'png',clip})
     fs.writeFileSync('.music-source/spell'+i+'.png',Buffer.from(shot.data,'base64'))
   }
 }
 console.log('手機尺寸技能演練場 60 招特效繪製通過')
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
