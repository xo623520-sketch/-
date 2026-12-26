// 演練場使用獨立的暫定數值。順序對應職業、技能等級。
const levels=[1,1,5,10,15,20,25,30,35,40]
const schools=[
 ['王族',3,'#ffce65','王族血脈','生命上限與防禦提高','星辰斬 星光劍氣 cut|王權光環 全隊攻防提高 aura|星光治癒 恢復全隊生命 heal|星光審判 單體星光束 beam|流星雨 群體星火 rain|女王護盾 全隊吸收傷害 guard|星辰束縛 定身敵人 bind|王者號令 全隊攻速提升 aura|天星墜落 大範圍星爆 nova|星辰復活 復活倒下的隊友 heal'],
 ['騎士',5,'#ff8552','騎士體魄','生命上限提高','騎士斬 近身斬擊 cut|鋼鐵護體 防禦提升 guard|重擊斬 重型劍擊 cut|盾擊 盾牌敲擊並暈眩 bash|戰吼 震暈周圍敵人 pulse|挑釁 吸引敵人攻擊自己 pulse|火焰斬 燃燒斬擊 cut|不屈意志 半血以下減傷 aura|地裂斬 撕裂地面攻擊群敵 crack|騎士護盾 吸收傷害 guard'],
 ['法師',9,'#99bdff','月蝕親和','魔力回復加快','月光彈 月能飛彈 orb|冰凍術 凍結目標 ice|火球術 火球爆炸 fire|閃電鏈 跳躍電擊 chain|暴風雪 範圍傷害與減速 snow|月光屏障 吸收傷害 guard|月蝕詛咒 降低敵人攻防 curse|隕石術 隕石轟擊群敵 meteor|時空停滯 範圍停止行動 clock|魔力護盾 消耗魔力抵傷 guard'],
 ['妖精',7,'#75efac','精靈敏捷','增加閃避率','連射 連射三箭 arrow|森林祝福 攻速提升 aura|穿透箭 直線貫穿 pierce|毒箭 持續毒傷 venom|箭雨 範圍箭擊 arrows|隱匿 暫時避免被鎖定 mist|爆裂箭 範圍爆炸 fire|鷹眼 暴擊與普攻射程提升 aura|藤蔓陷阱 纏住敵人 vine|分身箭 分身齊射影箭 clone'],
 ['刺客',5,'#cf91ff','暗影之心','暴擊傷害提高','暗影連刺 三次刺擊 stab|潛行 暫時避免被鎖定 mist|背刺 繞背必定暴擊 stab|毒刃 持續毒傷 venom|影分身 召喚分身追擊 clone|煙霧彈 降低敵方命中 mist|致命一擊 高傷暴擊 cut|暗影飛刀 遠程飛刀 knife|旋刃風暴 範圍旋刃 spin|割喉 生命低於三成時斬殺 stab'],
 ['白夜・銀月妖君',0,'#a5eaff','銀月血脈','生命越低攻速越快','月華連斬 三段連斬 cut|毒月爪 持續毒傷 claw|光鞭 拉近並定身 whip|月影斬 月牙劍氣 moon|蒼龍破 直線劍氣 dragon|妖氣護體 護盾、減傷與反彈 guard|冥道之門 漩渦吸引敵人 vortex|碎月牙 大範圍爆炸，擊殺連鎖 nova|毒霧領域 持續毒傷並降防 mist|殘月斬 高暴擊劍氣 moon']
].map(([name,id,color,passive,trait,list],job)=>({name,id,color,passive,trait,skills:list.split('|').map((row,i)=>{
 const [title,desc,fx]=row.split(' ')
 return {title,desc,fx,level:levels[i],key:job*10+i}
})}))
function duel(job,pvp=false,random=Math.random){
 const unit=(name,x,y,max)=>({name,x,y,max,hp:max,shield:0,mp:100,wait:1,status:{}})
 const hero=unit(schools[job].name,155,235,[580,650][job]||500),ally=unit('隊友',92,320,400)
 const mobs=[unit('霜棘狼',393,235,420),unit('赤蕈獠牙',533,237,460),unit('亡冠禁衛',475,127,500)]
 const team=[hero,ally],units=[...team,...mobs],events=[],effects=[]
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 let time=0,lock=0,auto=false,windup=null
 const live=u=>u.hp>0
 const buff=(u,k,n=6)=>u.status[k]=time+n
 const has=(u,k)=>u.status[k]>time
 function visual(fx,a,b,color,life=.8,text=''){
   effects.push({fx,a:{x:a.x,y:a.y},b:{x:b.x,y:b.y},color,life,start:time,text})
 }
 function hit(u,n,crit=false){
   if(!live(u))return
   if(u===hero){
     if(job===3&&random()<.22){visual('label',u,u,'#fff',.7,'閃避');return}
     if(job===0)n*=.85
     if(has(u,'不屈')&&u.hp<u.max*.5)n*=.4
     if(has(u,'妖氣'))n*=.6
     if(has(u,'魔盾')){const cost=Math.min(u.mp,n);u.mp-=cost;n-=cost}
   }
   if(has(u,'護體')||has(u,'王權'))n*=.65
   if(has(u,'降防'))n*=1.4
   const absorbed=Math.min(n,u.shield)
   u.shield-=absorbed
   const damage=Math.round(n-absorbed)
   u.hp=Math.max(0,u.hp-damage)
   visual('label',u,u,crit?'#ffca49':'#fff',.8,damage?(crit?'暴擊 ':'')+'−'+damage:'抵擋')
 }
 function cast(i,target=0,level=40){
   const s=schools[job].skills[i],k=s.key,t=mobs[target]
   if(time<lock||!live(hero)||level<s.level)return false
   const teamSpell=[1,2,5,7].includes(k),support=teamSpell||[9,11,17,19,25,29,31,35,37,41,44,55].includes(k)
   if(!support&&!live(t))return false
   if(k===9&&live(ally))return false
   const targets=teamSpell?team.filter(live):k===9?[ally]:support?[hero]:
     [32,54].includes(k)?mobs.filter(m=>live(m)&&m.x>=hero.x&&Math.abs((m.y-hero.y)-(t.y-hero.y)*(m.x-hero.x)/(t.x-hero.x))<42):
     [4,8,14,15,18,23,24,27,28,34,36,39,45,48,56,57,58].includes(k)?mobs.filter(live):[t]
   lock=time+.94
   windup={start:time,key:k,target:t}
   const col=[16,22,27,36].includes(k)?'#ff7834':[33,43,51,58].includes(k)?'#a6ed43':schools[job].color
   const count=[30,40,50].includes(k)?3:1
   for(let j=0;j<count;j++)targets.forEach((m,index)=>{
     const delay=.14+j*.17+(k===23?index*.14:0)
     if(k===56||k===57){
       if(!index)events.push([time+delay,()=>visual(s.fx,hero,{x:463,y:215},col,k===56?2:.76)])
     }else if(k!==54||m===t)events.push([time+delay,()=>visual(s.fx,k===23&&index?targets[index-1]:hero,m,col,[24,58].includes(k)?2:.76)])
     events.push([time+delay+.32,()=>{
       if(!live(m)&&k!==9)return
       visual('burst',m,m,col,.45)
       switch(k){
         case 1:return buff(m,'王權')
         case 2:m.hp=Math.min(m.max,m.hp+180);return visual('label',m,m,'#84ffbc',1,'治癒')
         case 5:case 19:case 25:m.shield=k===19?240:165;return
         case 6:case 38:return buff(m,'定身',3)
         case 7:case 31:return buff(m,'加速')
         case 9:m.hp=200;return
         case 11:return buff(m,'護體')
         case 13:case 14:case 21:buff(m,'暈眩',2.5);break
         case 15:return buff(m,'挑釁')
         case 17:return buff(m,'不屈')
         case 16:for(let n=1;n<=3;n++)events.push([time+n,()=>hit(m,15)]);break
         case 24:buff(m,'減速',4);break
         case 26:buff(m,'降攻');return buff(m,'降防')
         case 28:return buff(m,'停滯',3)
         case 29:return buff(m,'魔盾')
         case 33:case 43:case 51:case 58:
           if(k===58)buff(m,'降防')
           buff(m,'中毒',4)
           for(let n=1;n<=4;n++)events.push([time+n,()=>hit(m,22)])
           break
         case 35:case 41:return buff(m,'隱匿',4)
         case 37:return buff(m,'鷹眼')
         case 44:return buff(m,'分身')
         case 45:return buff(m,'煙霧')
         case 52:m.x=hero.x+100;m.y=hero.y;buff(m,'定身',pvp?1:3);break
         case 55:m.shield=120;return buff(m,'妖氣')
         case 56:m.x=425+index*38;m.y=215+index%2*40;break
       }
       const crit=k===42||k===46||random()<(k===59?.8:has(hero,'鷹眼')?.5:.08)
       const power=count===3?43:[8,12,18,27,46,57,59].includes(k)?170:95
       hit(m,k===49&&m.hp<=m.max*.3?m.hp:power*(crit?(job===4?2.3:1.65):1)*(k===52&&pvp?.45:1),crit)
       if(k===57&&!live(m)){
         const chain=[m]
         while(chain.length){
           const source=chain.pop()
           for(const enemy of mobs.filter(live)){
             visual('nova',source,enemy,col);hit(enemy,75)
             if(!live(enemy))chain.push(enemy)
           }
         }
       }
     }])
   })
   return true
 }
 function tick(dt){
   time+=dt
   for(const ev of events.slice())if(ev[0]<=time){events.splice(events.indexOf(ev),1);ev[1]()}
   for(let i=effects.length-1;i>=0;i--)if(time-effects[i].start>effects[i].life)effects.splice(i,1)
   hero.mp=Math.min(100,hero.mp+dt*(job===2?9:3))
   if(!auto)return
   for(const u of units.filter(live)){
     if(['暈眩','停滯'].some(k=>has(u,k)))continue
     const friend=team.includes(u)
     const target=friend?mobs.find(live):has(u,'挑釁')&&live(hero)?hero:[ally,hero].find(v=>live(v)&&!has(v,'隱匿'))
     if(!target)continue
     if(!friend&&dist(u,target)>220){
       if(!has(u,'定身')){const a=dt*(has(u,'減速')?18:64)/dist(u,target);u.x+=(target.x-u.x)*a;u.y+=(target.y-u.y)*a}
       continue
     }
     if(friend&&dist(u,target)>(has(u,'鷹眼')?600:350))continue
     u.wait-=dt*(has(u,'加速')?1.7:has(u,'減速')?.55:1)*(u===hero&&job===5?2-u.hp/u.max:1)
     if(u.wait>0)continue
     u.wait=1.45
     if(has(u,'煙霧')&&random()<.75)continue
     visual('arrow',u,target,friend?'#ffe08d':'#ff6852',.32)
     const crit=friend&&random()<(has(u,'鷹眼')?.55:.08)
     hit(target,(has(u,'降攻')?15:has(u,'王權')?48:32)*(crit?(u===hero&&job===4?2.3:1.65):1),crit)
     if(has(target,'妖氣'))hit(u,15)
     if(has(u,'分身'))hit(target,25)
   }
 }
 return {hero,ally,mobs,units,effects,cast,tick,has,get time(){return time},get windup(){return windup},fight:on=>auto=on}
}
if(typeof module!=='undefined')module.exports={schools,duel}
