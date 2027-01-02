'use strict'
// TODO 待拍板：除首發硬性上限、強化、傳送和報名外，以下經濟、成長、獎勵、機率均為本機測試值。
const launchTime=null // 正式開服時間待確認，UTC 毫秒
const whiteOpen=()=>location.protocol==='file:'&&decodeURI(location.pathname)==='/D:/遊戲創作/index.html'&&location.search==='?bossPreview=1'||launchTime!==null&&Date.now()>=launchTime+14*86400000
const StarStore=(()=>{
 const prefix='sk2:',active='star.active.v2',fallback='旅人'
 const classes=['騎士','妖精','刺客','法師','白夜'],tiers=['新手','晨曦','月影','曜金','蒼銀','星辰'],levels=[5,10,20,30,40,50]
 const former=[['長劍','長矛','頭盔','盔甲','護腿','盾牌','披風','項鍊','戒指'],['長弓','短劍','頭冠','輕甲','護腿','箭筒','披風','耳環','戒指'],['匕首','雙刀','頭盔','皮甲','護腿','手套','腰甲','項鍊','戒指'],['月杖','魔杖','法帽','法袍','護腿','魔法書','披風','項鍊','戒指']]
 const pets=['小霜狼','暗影貓','小獵犬','兔子','杜賓狗']
 former.push(["妖刀",...former[0].slice(1)])
 const gear=former.map(([weapon])=>[weapon,'頭套','盔甲','手套','靴子','披風','項鍊','戒指','耳環','手鐲'])
 const prices={紅藥水:100,藍藥水:100,大紅藥水:300,大藍藥水:300,復活羽毛:500,瞬移卷軸:300,解毒劑:150,寵物項圈:1000,武器石:8000,防具石:5000}
 const maps=[1,2,40,15,20,24,10,36]
 const valid=n=>/^[\p{L}\p{N}_]{1,12}$/u.test(n)&&!/(管理員|系統|admin|^gm$)/i.test(n)
 const day=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000}
 const gearId=(job,i,t=0,n=0)=>(!t&&i?'共用':classes[job])+'·'+tiers[t]+gear[job][i]+' +'+n
 const catalog={}
 for(let j=0;j<5;j++)for(let t=0;t<6;t++)for(let i=0;i<10;i++)for(let n=0;n<=10;n++){
  if(t!==1)catalog[gearId(j,i,t,n)]={job:!t&&i?-1:j,t,i,n,level:levels[t]}
  if(i>=9)continue
  const legacy=classes[j]+'·'+tiers[t]+former[j][i]+' +'+n
  const slot=[0,0,1,2,3,4,5,j===1?8:6,7][i]
  catalog[legacy]??={job:j,t,i:slot,n,level:levels[t],legacy:true}
 }
 // 委託裝備保留實際等級。外觀沿用最近一階的圖示，強化不會重設等級。
 function rewardGear(job,i,lv,n=0){
  const t=Math.max(0,levels.findLastIndex(v=>v<=lv))
  return t!==1&&lv===levels[t]?gearId(job,i,t,n):classes[job]+'·Lv.'+lv+' 基礎'+gear[job][i]+' +'+n
 }
 for(let j=0;j<5;j++)for(let lv=1;lv<=50;lv++)for(const i of [0,2])for(let n=0;n<=10;n++){
  const k=rewardGear(j,i,lv,n)
  catalog[k]??={job:j,i,n,t:Math.max(0,levels.findLastIndex(x=>x<=lv)),level:lv}
 }
 const need=Azure.need
 function graded(k,rank){
  const base=catalog[k]?.base||k
  if(!rank)return base
  const name=Azure.ranks[rank]+'·'+base
  catalog[name]={...catalog[base],base,rank}
  return name
 }
 // 兼容舊版各職業基礎衣甲的實際等級與名稱。
 for(let j=0;j<5;j++)for(let level=1;level<=50;level++)for(let n=0;n<=10;n++){
  const k=classes[j]+'·Lv.'+level+' 基礎'+former[j][3]+' +'+n
  catalog[k]??={job:j,i:2,n,level,t:Math.max(0,levels.findLastIndex(x=>x<=level)),legacy:true}
 }
 // 僅定義首充內容，無前端付款或自行核發入口。
 const packs=gear.map((slots,job)=>slots.map((slot,i)=>{
  const k=classes[job]+'·櫻花'+slot+' +1'
  catalog[k]={job,i,t:1,n:1,level:1,gift:true}
  return k
 }))
 const firstPack=job=>({items:packs[job].slice(),pet:Azure.companion(5)})
 const fresh=(name,job=0,female=false)=>({
  version:2,name,job,female,level:5,xp:0,gold:1000000,testWallet31:true,azureV:1,hp:Azure.hp(5),mp:Azure.mp(5),bank:0,zone:0,loc:null,
  bag:{'紅藥水':10,'藍藥水':6,'武器石':6,'防具石':5,[ ['盾擊','火焰箭','致命本能','閃電鏈','瞬移'][job]+'技能書' ]:1,'復活羽毛':1},
  vault:{},lock:[],buyback:[],dec30:true,worn:gear[job].map((_,i)=>i<6?gearId(job,i):null),enchants:[],skills:[0,1],starterFixed:true,
  pets:[],activePet:'',visits:[0],quests:[],done:[],kills:0,counts:Array(8).fill(0),badges:[],boss:0,title:'',
  auto:{radius:40,kind:'全部',min:1,max:50,spells:[job===4?1:0],full:'停止',death:'回村'},
  quick:['紅藥水','藍藥水',0,1,2,'背包','寵物','地圖'],bar:[0,1,2,3],
  opts:{shadow:true,fx:true,red:45,blue:20,pick:true,scale:100,limit:60,power:false,stick:130,button:100,vibrate:false,dots:true,volume:50,sound:50,keys:{}},
  sign:[],chain:0,today:day(),daily:0,claimed:false,mail:[{title:'歡迎來到蒼藍幻想',text:'試玩補給，存檔限目前瀏覽器。',item:'紅藥水',qty:5,gold:500,end:day()+30}],
  contacts:[],blocked:[],reports:[],tutorial:0
 })
 function read(k){try{return localStorage.getItem(k)}catch{return null}}
 let name=sessionStorage.getItem(active)||read(active)||fallback
 if(!valid(name))name=fallback
 const key=prefix+name
 function parse(s){
  try{const v=JSON.parse(s);if(v?.version===2&&valid(v.name)&&Array.isArray(v.worn)&&v.bag&&v.opts&&v.auto&&v.zone>=0&&v.zone<8&&Number.isFinite(v.gold))return v}catch{}
 }
 function list(){return Object.keys(localStorage).filter(k=>k.startsWith(prefix)&&valid(k.slice(prefix.length))).map(k=>parse(read(k))||parse(read(k+':bak'))).filter(Boolean)}
 const initial=parse(read(key))||parse(read(key+':bak'))
 let failed=!!(!initial&&(read(key)||read(key+':bak'))),swapping=false
 const d=initial||fresh(name)
 // 舊版免費送的第三招保留學習記錄，達等才可使用。
 if(!d.starterFixed){
  if(d.level<10&&d.auto.spells.length===1&&d.auto.spells[0]===2)d.auto.spells=[d.job===4?1:0]
  if(d.auto.radius===15)d.auto.radius=40 // 舊預設 15 公尺打不到分散的怪物。
  d.starterFixed=true
 }
 if(!d.azureV){
  d.hp=Math.ceil(d.hp*Azure.hp(d.level)/100);d.mp=Math.ceil(d.mp*Azure.mp(d.level)/100)
  for(const p of d.pets)p.hp=Math.ceil(p.hp*Azure.petHP(p.level)/100)
  d.azureV=1
 }
 for(const k of [...d.worn,d.stall?.item,...Object.keys(d.returns||{}),...Object.keys(d.bag),...Object.keys(d.vault),...d.buyback.map(v=>v.k)]){
  if(k&&Azure.ranks.indexOf(k[0])>0&&catalog[k.slice(2)])graded(k.slice(2),Azure.ranks.indexOf(k[0]))
 }
 if(!d.testWallet31){
  d.gold=Math.max(d.gold,1000000)
  d.testWallet31=true
 }
 if(!d.dec30){
  const archive=d.legacy30={worn:d.worn.slice(),items:[],hunt:d.hunt}
  d.worn=Array(10).fill(null)
  for(const k of archive.worn){
   if(!k)continue
   const a=catalog[k]
   if(a&&!d.worn[a.i])d.worn[a.i]=k
   else if(!give(k)&&!give(k,1,d.vault))archive.items.push(k)
  }
  d.dec30=true
 }
 archivedSave.migrate(d)
 function save(){
  if(swapping||failed)return false
  try{
   const next=JSON.stringify(d),prev=read(key)
   if(prev===next)return true
   if(!parse(next))throw Error()
   if(parse(prev))localStorage.setItem(key+':bak',prev)
   localStorage.setItem(key,next);return true
  }catch{failed=true;return false}
 }
 function select(n,job,female,remember){
  if((job??list().find(a=>a.name===n)?.job)===4&&!whiteOpen())return '白夜於開服滿 14 天開放'
  if(job===4&&female)return '白夜女角保留中'
  if(!valid(n))return '限 1–12 個中英文字、數字或底線'
  if(job!=null&&(read(prefix+n)||read(prefix+n+':bak')))return '名稱已使用'
  if(window.world3D&&!save())return '存檔異常，已停止覆寫'
  if(job!=null)localStorage.setItem(prefix+n,JSON.stringify(fresh(n,job,female)))
  sessionStorage.setItem(active,n)
  if(remember)localStorage.setItem(active,n);else localStorage.removeItem(active)
  sessionStorage.removeItem('star.picker');sessionStorage.setItem('star.enter',n);swapping=true;location.reload()
 }
 // 綁定品按可用總量計算，移至倉庫不解除限制。
 // 舊版已兌換角色原有的綁定紀錄優先。更早的存檔僅有補給活動。
 d.bound??={紅藥水:d.redeemed?.length?20:0}
 function bindItems(items){for(const [k,n] of Object.entries(items))d.bound[k]=(d.bound[k]||0)+n}
 function tradeable(k){return !catalog[k]?.gift&&!d.lock.includes(k)&&(d.bag[k]||0)>(d.bound[k]||0)}
 // 背包與倉庫各 40 格，商城擴充每次 +5，最多兩次。
 const capacity=vault=>40+5*(vault?d.vaultExtra||0:d.bagExtra||0)
 function give(item,n=1,bag=d.bag){
  if(!item||archivedSave.retired(item)||!Number.isInteger(n)||!n||(bag[item]||0)+n<0||(!bag[item]&&Object.keys(bag).length>=capacity(bag===d.vault)))return false
  bag[item]=(bag[item]||0)+n
  if(!bag[item])delete bag[item]
  return true
 }
 // 改名卡：搬移本機存檔到新名稱，完成後重新載入。
 function rename(n){
  if(!valid(n))return '限 1–12 個中英文字、數字或底線'
  if(n===d.name||read(prefix+n)||read(prefix+n+':bak'))return '名稱已使用'
  if(d.stall)return '請先收攤'
  if(!d.bag.改名卡)return '沒有改名卡'
  const before=JSON.stringify(d)
  if(!save())return '存檔異常，未改名'
  try{
   const v=JSON.parse(before);v.name=n;if(!--v.bag.改名卡)delete v.bag.改名卡
   localStorage.setItem(prefix+n,JSON.stringify(v))
  }catch{return '存檔失敗，未改名'}
  swapping=true
  localStorage.removeItem(key);localStorage.removeItem(key+':bak')
  sessionStorage.setItem(active,n);if(localStorage.getItem(active))localStorage.setItem(active,n)
  sessionStorage.setItem('star.enter',n);location.reload()
 }
 function stats(){
  const weapon=Azure.gear(catalog[d.worn[0]])
  const def=d.worn.slice(1,6).reduce((sum,k)=>sum+Azure.gear(catalog[k]).def,0)
  const base=28+Math.max(0,d.level-5)
  return {attack:base+weapon.low,high:base+weapon.high,def,power:d.level*12+weapon.low+def}
 }
 return {capacity,rename,fresh,d,bindItems,tradeable,day,graded,firstPack,rewardGear,need,save,select,list,give,stats,valid,key,gearId,catalog,gear,classes,tiers,levels,pets,prices,maps,get failed(){return failed}}
})()
