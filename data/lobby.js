(()=>{
 const get=id=>document.getElementById(id), gate=get('gate'), stage=get('stageBox')
 const audio=new Audio('assets/opening.mp3'), sound=get('bgmSwitch'), legacy='duskrealm.1'
 const jobs=['王族','騎士','妖精','法師','殺生丸','奈洛'],ids=[3,5,7,9,0,2]
 let gender=0
 audio.id='realmMusic'
 document.body.append(audio)
 audio.loop=true
 audio.volume=.38
 let profile='',job=1,started=false
 function play(){
   if(localStorage.duskMute==='1')return
   const track=audio.src
   audio.play().catch(()=>{if(audio.src===track&&audio.paused&&localStorage.duskMute!=='1')sound.textContent='♫ 播放音樂'})
 }
 audio.onplaying=()=>sound.textContent='♫ 音樂開'
 audio.onpause=()=>sound.textContent='♫ 音樂關'
 sound.onclick=()=>{
   if(audio.paused){localStorage.duskMute='0';play()}
   else{localStorage.duskMute='1';audio.pause()}
 }

 function classic(id){
   if(started)return
   started=true;gate.hidden=true
   window.realmSlot=id
   audio.src='assets/dusk.mp3';play()
   get('menu').append(sound,get('switchRole'))
   get('switchRole').hidden=false
   get('switchRole').onclick=()=>{save();location.reload()}
   const script=document.createElement('script')
   script.textContent=get('realmSource').textContent
   document.body.append(script)
 }
 function go(id){
   if(started)return
   started=true
   audio.src='assets/dusk.mp3'
   play()
   gate.hidden=true

   const role=JSON.parse(localStorage.getItem(id))
   const view=document.createElement('iframe')
   view.title='諸神黃昏'
   view.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:none;z-index:10001;background:#091723'
   view.src='data/world.html?play=1'
   window.addEventListener('message',e=>{
     if(e.source!==view.contentWindow||(location.protocol!=='file:'&&e.origin!==location.origin))return
     if(e.data==='ready')view.contentWindow.postMessage({avatar:role.avatar??[5,8,10][role.j]??5,journey:role.journey},'*')
     if(e.data==='music')sound.click()
     if(e.data==='leave')location.reload()
     if(e.data?.journey)localStorage.setItem(id,JSON.stringify({...role,journey:e.data.journey}))
   })
   document.body.append(view)
   view.focus()
 }
 const field=(caption,button)=>'<input required pattern="[一-龥a-zA-Z0-9_]{1,12}" maxlength="12" autocomplete="off" placeholder="'+caption+'" aria-label="'+caption+'" title="請輸入 1 至 12 個中文字、英文字母、數字或底線"><button class="enter">'+button+'</button>'
 function action(label,fn){
   const b=document.createElement('button')
   b.type='button';b.textContent=label;b.onclick=fn;stage.append(b)
   return b
 }
 function login(){
   gate.className=''
   stage.innerHTML=field('本機玩家名稱','登入遊戲')
   action('六職技能演練場',()=>location.href='data/arena.html')
   action('人物與魔物 · 外觀預覽',()=>location.href='data/cast.html')
   action('諸神黃昏 · 地圖預覽',()=>location.href='data/world.html')
   if(localStorage.getItem(legacy))action('繼續原有角色',()=>classic(legacy))
   stage.insertAdjacentHTML('beforeend','<small>本機登入　◆　進度儲存在此瀏覽器</small>')
   stage.onsubmit=e=>{
     e.preventDefault();play()
     profile=stage.querySelector('input').value
     localStorage.duskLast=profile
     roster(true)
   }
   stage.querySelector('input').value=localStorage.duskLast||''
 }
 function roster(first=false){
   gate.className='inside'
   stage.innerHTML='<h2>選擇角色</h2>'
   const prefix='duskrealm.slot.'+profile+'.'
   let n=0
   for(const id of Object.keys(localStorage).filter(k=>k.startsWith(prefix))){
     const role=JSON.parse(localStorage.getItem(id))
     const b=action(role.name+'　'+(role.className||jobs[role.j+1]||'旅人')+'　Lv.'+(role.lv||1),()=>go(id))
     b.className='roleRow';b.style.setProperty('--portrait',role.j*50+'%')
     if(role.avatar===undefined)action('舊版存檔 · '+role.name,()=>classic(id))
     n++
   }
   if(!n&&first)return create(prefix)
   if(n<11)action('＋ 新建角色',()=>create(prefix))
   action('登出 '+profile,login)
 }
 function create(prefix){
   stage.innerHTML='<h2>創建人物</h2><div id="sex"></div><div id="professions"></div>'+field('角色名稱','開始冒險')

   const genders=['男性','女性'].map((name,k)=>{
     const b=action(name,()=>{gender=k;choose(job)})
     get('sex').append(b);return b
   })
   const cards=jobs.map((label,i)=>{
     const b=action(label,()=>choose(i))
     b.prepend(document.createElement('canvas'))
     get('professions').append(b)
     return b
   })
   function choose(i){
     job=i
     if(i===5)gender=0
     genders[1].disabled=i===5
     genders.forEach((b,k)=>b.setAttribute('aria-pressed',gender===k))
     cards.forEach((b,k)=>{
       const id=ids[k]+(k===5?0:gender)
       const [img,l,t,w,h]=pose(id,false),c=b.firstChild
       img.decode().then(()=>{
         c.width=260;c.height=270
         const scale=260/h
         c.getContext('2d').drawImage(img,l,t,w,h,(260-w*scale)/2,4,w*scale,260)
       })
     })
     cards.forEach((b,k)=>b.setAttribute('aria-pressed',i===k))
   }
   choose(job)
   action('返回角色列表',()=>roster())
   const input=stage.querySelector('input')
   input.oninput=()=>input.setCustomValidity('')
   stage.onsubmit=e=>{
     e.preventDefault()
     const name=input.value,id=prefix+name
     if(localStorage.getItem(id)){input.setCustomValidity('角色名稱已使用');input.reportValidity();return}
     if(Object.keys(localStorage).filter(k=>k.startsWith(prefix)).length>=11)return roster()
     localStorage.setItem(id,JSON.stringify({name,j:[0,0,1,2,0,2][job],avatar:ids[job]+gender,className:jobs[job]}))
     go(id)
   }
 }
 window.addEventListener('error',e=>{
   if(!started&&['QuotaExceededError','SecurityError'].includes(e.error?.name))stage.innerText='請允許瀏覽器儲存遊戲資料並確認空間足夠，再重新整理。'
 })
 if(localStorage.duskMute==='1')sound.textContent='♫ 音樂關'
 login()
 function unlock(e){
   if(!started&&e.target!==sound&&audio.paused)play()
 }
 gate.addEventListener('click',unlock,true)
 gate.addEventListener('keydown',unlock,true)
 play()
})()
