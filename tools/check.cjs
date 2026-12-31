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
const proc=spawn(browser,['--headless','--no-first-run','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking','--user-data-dir='+profile,'--remote-debugging-pipe','about:blank'],{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']})
const pending=new Map(),errors=[]
const urls=new Map(),contexts=new Map()
let id=0,buffer='',sessionId
const timer=setTimeout(()=>{console.error('瀏覽器測試逾時');proc.kill();process.exitCode=1},300000)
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
    if(msg.method==='Runtime.consoleAPICalled'&&msg.params.type==='error')errors.push(msg.params.args.map(a=>a.value).join(' ').slice(0,500))
    if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.exception?.description||JSON.stringify(msg.params.exceptionDetails).slice(0,450))
    if(msg.method==='Network.loadingFailed'&&msg.params.type==='Script'&&!String(urls.get(msg.params.requestId)).startsWith('https://server.ethicalads.io/'))errors.push(msg.params.errorText+" "+urls.get(msg.params.requestId))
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
 const preview=process.env.VISTA==='1',entry=preview?'data/vista.html':'index.html'
 const url=ref?'https://'+(process.argv[3]==='cdn'?'rawcdn':'raw')+'.githack.com/xo623520-sketch/-/'+ref+'/'+entry:pathToFileURL(path.resolve(entry)).href
 await send('Emulation.setDeviceMetricsOverride',{width:preview?1536:915,height:preview?864:412,deviceScaleFactor:1,mobile:true})
 await send('Page.navigate',{url})
 let ready=false,notice=false
 for(let i=0;i<150;i++){
   await new Promise(r=>setTimeout(r,300))
   if(ref&&!notice&&await evaluate("(document.title.startsWith('External Content Notice')||document.body?.innerText.includes('One more step'))")){
    const seen=await evaluate(`(()=>{let b=Array.from(document.querySelectorAll('button,a')).find(el=>el.textContent.trim()==='Open the page'&&!el.disabled);if(!b)return false;b.click();return true})()`)
    if(seen){notice=true;console.log('已確認 RawGitHack 外部內容提示，正在核對實際遊戲')}
    errors.length=0;continue
   }
   if(errors.length)throw Error(errors.join('\n'))
   if(!preview&&await evaluate("!!document.querySelector('#entry.cover .start')")){
    await evaluate(`(async()=>{
     await Promise.all(['lake','cherry31','heroes31','winter-skills','winter-loot','chests','night','silver','silver-blade','shrine','skill-book'].map(async name=>{const im=new Image();im.src='assets/'+name+'.webp';await im.decode()}))
     return true
    })()`)
    const captureEntry=async name=>{if(!ref){await new Promise(r=>setTimeout(r,350));fs.writeFileSync('.music-source/'+name+'.png',Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'))}}
    await captureEntry('login31')
    await evaluate("document.querySelector('#entry .start').click();true")
    await captureEntry('create31')
    await evaluate(`(async()=>{
     if(document.querySelectorAll('.classPick button').length!==5)throw Error('創角入口')
     if(whiteOpen()||!StarStore.select('檢查鎖定',4,false,false).includes('14 天'))throw Error('白夜尚未公開')
     document.querySelector('#entry input').value='旅人'
     document.querySelector('#entry .primary').click()
     return true
    })()`)
    await new Promise(r=>setTimeout(r,1100));continue
   }
   if(await evaluate(preview?"!!window.vista":"document.readyState==='complete'&&!!window.world3D")){ready=true;break}
 }
 if(!ready)throw Error('蒼藍幻想入口未載入')
 if(!ref&&process.argv.includes('--rewards-only')){
  await evaluate("world3D.game.api.confirm(1);document.querySelector('#actions button').click();true")
  await require('./rewards-check.cjs')({evaluate,snapshot:async()=>{}})
  if(errors.length)throw Error(errors.join('\n'))
  return
 }
 if(preview){
  const assert=require('node:assert/strict')
  const sleep=ms=>new Promise(r=>setTimeout(r,ms))
  const info=await evaluate('[vista.tex.image.width,vista.tex.image.height,vista.renderer.info.render.triangles,vista.renderer.domElement.width]')
  assert.deepEqual(info.slice(0,2),[2048,1152]);assert.ok(info[2]>290000)
  console.log('材質、網格與畫布',info)
  async function shot(label){
   if(ref)return
   await evaluate("document.body.classList.add('quiet');true")
   await sleep(680)
   const capture=await send('Page.captureScreenshot',{format:'png'})
   fs.writeFileSync('.music-source/hd-'+label+'.png',Buffer.from(capture.data,'base64'))
  }
  await shot('overview')
  for(const i of [1,2,3,0]){
   await evaluate("document.querySelectorAll('[data-id]')["+i+"].click();true")
   for(let n=0;n<60;n++){
    await sleep(160)
    if(await evaluate('Math.abs(vista.current[0]-vista.goal[0])<1'))break
   }
   assert.ok(await evaluate('Math.abs(vista.current[0]-vista.goal[0])<1'))
   if(i===2)await shot('fountain')
  }
  await send('Emulation.setTouchEmulationEnabled',{enabled:true})
  const touch=(type,touchPoints)=>send('Input.dispatchTouchEvent',{type,touchPoints})
  await touch('touchStart',[{x:610,y:390,id:1},{x:780,y:390,id:2}])
  await touch('touchMove',[{x:570,y:390,id:1},{x:860,y:390,id:2}])
  await touch('touchEnd',[])
  assert.ok(await evaluate('vista.goal[2]>1.3'),'雙指縮放失敗')
  await evaluate("document.querySelector('[data-id]').click();true")
  console.log('雙指縮放通過')
  const pause=await evaluate("document.getElementById('motion').click();vista.time")
  await sleep(350);assert.equal(pause,await evaluate('vista.time'))
  await evaluate("document.getElementById('auto').click();true")
  await sleep(980);assert.ok(await evaluate('vista.goal[0]<1024'))
  if(errors.length)throw Error(errors.join('\n'))
  console.log('四處觀景、動態開關與漫遊通過',url)
  return
 }
 const assert=require('node:assert/strict')
 const gates=await evaluate(`world3D.game.api.gates.map(row=>row.map(g=>g.position.toArray()))`)
 assert.equal(gates.length,8)
 for(const row of gates)if(row.length===2)assert.ok(Math.hypot(row[0][0]-row[1][0],row[0][2]-row[1][2])>=6,'兩座光圈重疊')
 const result=await evaluate(`(()=>{
  const {hero,camera,renderer,keys,move,free,scene,frame,save}=world3D,p=hero.position
  if(!renderer.getContext().getParameter(renderer.getContext().VERSION))throw Error('WebGL 未啟用')
  const start=p.clone()
  keys.add('KeyW');for(let i=0;i<9;i++)move(.03);keys.clear()
  const walked=p.distanceTo(start)
  if(walked<.8||!free(p.x,p.z))throw Error('行走')
  const canvas=renderer.domElement,initial=camera.position.clone()

  canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:-1}));frame()
  if(camera.position.distanceTo(initial)<.3)throw Error('鏡頭')
  canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:1}))
  p.set(0,0,3.2);keys.add('KeyW')
  for(let i=0;i<10;i++)move(.04)
  keys.clear()
  if(p.z<2.69||p.z>2.9||free(-7,-9)||free(0,0))throw Error('碰撞 '+p.z)
  p.copy(start);frame();save()
  return {walked,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls}
 })()`)
 assert.ok(result.triangles>5000)
 console.log('WebGL 場景、移動、噴泉與房屋碰撞、鏡頭縮放通過',result)
 const mouse=(type,x,y)=>send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1})
 const angle=await evaluate('world3D.camera.position.x')
 await mouse('mousePressed',450,200);await mouse('mouseMoved',590,200);await mouse('mouseReleased',590,200)
 assert.ok(await evaluate('world3D.frame();Math.abs(world3D.camera.position.x-('+angle+'))>1'))
 await evaluate("world3D.frame();true")
 if(!ref){
  const shot=await send('Page.captureScreenshot',{format:'png'})
  fs.writeFileSync('.music-source/star3d.png',Buffer.from(shot.data,'base64'))
 }
 if(errors.length)throw Error(errors.join('\n'))
 const start=await evaluate('world3D.hero.position.toArray()')
 await mouse('mousePressed',538,313);await mouse('mouseReleased',538,313)
 const after=await evaluate('for(let i=0;i<18;i++)world3D.move(.03);world3D.hero.position.toArray()')
 assert.ok(Math.hypot(start[0]-after[0],start[2]-after[2])>.3,'點地移動')
 await send('Emulation.setTouchEmulationEnabled',{enabled:true})
 const stick=await evaluate('(()=>{const b=document.getElementById("pad").getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2,b.width*.35]})()')
 assert.ok(stick[0]>await evaluate('innerWidth/2'),"右側搖桿")
 const driftTouch=await evaluate('world3D.game.manual();world3D.hero.position.toArray()')
 await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:stick[0],y:stick[1]}]})
 await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:stick[0]+2,y:stick[1]+1}]})
 assert.ok(await evaluate("document.getElementById('pad').classList.contains('steering')"),'固定右搖桿')
 const still=await evaluate('for(let i=0;i<10;i++)world3D.move(.03);world3D.hero.position.toArray()')
 assert.ok(Math.hypot(still[0]-driftTouch[0],still[2]-driftTouch[2])<.01,'搖桿死區')
 await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 assert.ok(await evaluate("!document.getElementById('pad').classList.contains('steering')"),'放開回中')

 for(const type of ['touchStart','touchMove']){
  await send('Input.dispatchTouchEvent',{type,touchPoints:[{x:stick[0]+(type==='touchStart'?0:stick[2]),y:stick[1]}]})
 }
 const saved=await evaluate('for(let i=0;i<12;i++)world3D.move(.03);world3D.save();world3D.hero.position.toArray()')
 await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 assert.ok(Math.hypot(saved[0]-after[0],saved[2]-after[2])>.3,'搖桿')
 await evaluate('world3D.save();true')
 const before=await evaluate('world3D.hero.position.toArray()')
 await send('Page.reload')
 await new Promise(r=>setTimeout(r,1400))
 for(let i=0;i<50;i++){
  if(await evaluate('!!window.world3D'))break
  await new Promise(r=>setTimeout(r,300))
 }
 const loaded=await evaluate('world3D.hero.position.toArray()')
 assert.ok(Math.hypot(loaded[0]-before[0],loaded[2]-before[2])<.25,'讀檔')
 if(errors.length)throw Error(errors.join('\n'))
 const snapshot=async name=>{
  await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
  if(!ref){const s=await send('Page.captureScreenshot',{format:'png'})
  fs.writeFileSync('.music-source/'+name+'.png',Buffer.from(s.data,'base64'))}
 }
 await require('./trial-check.cjs')({send,evaluate,snapshot})
 await require('./systems-check.cjs')({evaluate,snapshot})
 await require('./rewards-check.cjs')({evaluate,snapshot})
 if(errors.length)throw Error(errors.join('\n'))
 console.log('轉鏡頭、點地、觸控搖桿與讀檔通過',url)

}
test().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>{sessionId=undefined;send('Browser.close').catch(()=>{});})
proc.on('exit',code=>{
 clearTimeout(timer)
 if(sessionId||pending.size>1||code)process.exitCode=1
 // 僅清理本次建立且未重新導向的測試目錄。
 const abs=fs.realpathSync(profile)
 if(path.dirname(abs)===root && abs===profile && path.basename(abs).startsWith('.qa-')){
   try{fs.rmSync(abs,{recursive:true,maxRetries:3})}catch{console.warn('測試設定檔仍在使用，留在本機',abs)}
 }
})
