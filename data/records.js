'use strict'
// TODO 待拍板：除首發硬性上限、強化、傳送和報名外，以下經濟、成長、獎勵、機率均為本機測試值。
const StarStore=(()=>{
 const prefix='sk2:',active='star.active.v2',fallback='旅人'
 const classes=['騎士','妖精','刺客','法師'],tiers=['新手','晨曦','月影','曜金','蒼銀','星辰'],levels=[5,10,20,30,40,50]
 const gear=[['長劍','長矛','頭盔','盔甲','護腿','盾牌','披風','項鍊','戒指'],['長弓','短劍','頭冠','輕甲','護腿','箭筒','披風','耳環','戒指'],['匕首','雙刀','頭盔','皮甲','護腿','手套','腰甲','項鍊','戒指'],['月杖','魔杖','法帽','法袍','護腿','魔法書','披風','項鍊','戒指']]
 const pets=['小霜狼','暗影貓','小獵犬','兔子','杜賓狗']
 const prices={'紅藥水':120,'藍藥水':150,'肉':80,'胡蘿蔔':60,'武器石':750,'防具石':600,'復活羽毛':3500,'技能書':500}
 const maps=[1,2,40,15,20,24,10,36]
 const valid=n=>/^[\p{L}\p{N}_]{1,12}$/u.test(n)&&!/(管理員|系統|admin|^gm$)/i.test(n)
 const day=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000}
 const gearId=(job,i,t=0,n=0)=>classes[job]+'·'+tiers[t]+gear[job][i]+' +'+n
 const catalog={}
 for(let j=0;j<4;j++)for(let t=0;t<6;t++)for(let i=0;i<9;i++)for(let n=0;n<=10;n++)
  catalog[gearId(j,i,t,n)]={job:j,t,i,n,level:levels[t]}
 // 委託裝備保留實際等級。外觀沿用最近一階的圖示，強化不會重設等級。
 function rewardGear(job,i,lv,n=0){
  const t=Math.max(0,levels.findLastIndex(v=>v<=lv))
  return lv===levels[t]?gearId(job,i,t,n):classes[job]+'·Lv.'+lv+' 基礎'+gear[job][i]+' +'+n
 }
 for(let j=0;j<4;j++)for(let lv=1;lv<=50;lv++)for(const i of [0,3])for(let n=0;n<=10;n++){
  const k=rewardGear(j,i,lv,n)
  catalog[k]??={job:j,i,n,t:Math.max(0,levels.findLastIndex(x=>x<=lv)),level:lv}
 }
 // TODO 經驗曲線暫供測試。25 級後每級需求增幅加大。
 const need=lv=>lv*20+Math.max(0,lv-24)*40
 const fresh=(name,job=0,female=false)=>({
  version:2,name,job,female,level:5,xp:0,gold:50000,hp:100,mp:100,bank:0,zone:0,loc:null,
  bag:{'紅藥水':10,'藍藥水':6,'肉':6,'胡蘿蔔':5,'武器石':6,'防具石':5,'技能書':1,'復活羽毛':1},
  vault:{},lock:[],buyback:[],worn:gear[job].map((_,i)=>gearId(job,i)),enchants:[],skills:[0,1,2],
  pets:[],activePet:'',visits:[0],quests:[],done:[],kills:0,counts:Array(8).fill(0),badges:[],boss:0,title:'',
  auto:{radius:15,kind:'全部',min:1,max:50,spells:[2],full:'停止',death:'回村'},
  quick:['紅藥水','藍藥水',0,1,2,'背包','寵物','地圖'],bar:[0,1,2,3],
  opts:{shadow:true,fx:true,red:45,blue:20,pick:true,scale:100,limit:60,power:false,stick:110,button:100,vibrate:false,dots:true,volume:50,sound:50,keys:{}},
  sign:[],chain:0,today:day(),daily:0,claimed:false,mail:[{title:'歡迎來到星辰王國',text:'試玩補給，存檔限目前瀏覽器。',item:'紅藥水',qty:5,gold:500,end:day()+30}],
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
  if(!valid(n))return '限 1–12 個中英文字、數字或底線'
  if(job!=null&&(read(prefix+n)||read(prefix+n+':bak')))return '名稱已使用'
  if(!save())return '存檔異常，已停止覆寫'
  if(job!=null)localStorage.setItem(prefix+n,JSON.stringify(fresh(n,job,female)))
  sessionStorage.setItem(active,n)
  if(remember)localStorage.setItem(active,n);else localStorage.removeItem(active)
  sessionStorage.removeItem('star.picker');swapping=true;location.reload()
 }
 function give(item,n=1,bag=d.bag){
  if(!item||!Number.isInteger(n)||!n||(bag[item]||0)+n<0||(!bag[item]&&Object.keys(bag).length>=40))return false
  bag[item]=(bag[item]||0)+n
  if(!bag[item])delete bag[item]
  return true
 }
 function stats(){
  // 保留原試玩角色的基礎戰鬥力，正式裝備屬性待 Boss 拍板。
  return {attack:28+Math.max(0,d.level-5),def:0,power:d.level*12}
 }
 return {d,day,rewardGear,need,save,select,list,give,stats,valid,key,gearId,catalog,gear,classes,tiers,levels,pets,prices,maps,get failed(){return failed}}
})()
