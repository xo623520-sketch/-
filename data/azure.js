'use strict'
// 2026-12-29 定案。TODO 中間等級暫用端點間插值，技能分級與材料分類待確認。
const Azure=(()=>{
 const hp=l=>100+28*(l-1),mp=l=>50+15*(l-1)
 const petHP=l=>Math.round(100+400*(l-1)/29)
 const need=l=>Math.round(l<=10?2000*Math.pow(l/10,2):l<=25?2000*Math.pow(10,(l-10)/15):20000*Math.pow(10,(l-25)/25))
 const ranks=['凡','靈','寶','仙','神','聖'],colors=['#fff','#88ed92','#6abaff','#d0a4ff','#ffd066','#ff8585']
 const promote=[45,25,7,4,1],enhance=[100,100,100,100,44,33,21,9,4,1]
 const stones=['武器進階石','防具進階石','飾品進階石']
 const levels=[5,10,20,30,40,50]
 const interpolate=(l,lo)=>{
  const table=lo===2?[2,14,30,52,76,100]:lo===6?[6,20,38,62,88,112]:[9,17,29,44,64,88]
  const i=levels.findIndex(x=>x>=l)
  return i<1?table[0]:Math.round(table[i-1]+(table[i]-table[i-1])*(l-levels[i-1])/(levels[i]-levels[i-1]))
 }
 function gear(a){
  if(!a)return {low:0,high:0,def:0}
  const level=a.gift?15:a.level,m=1+.05*(a.rank||0)
  const round=n=>Math.round(n*m)
  // TODO 普通強化暫以每級 +1 試算，首充 +1 按 15 級基礎強度，不額外疊加。
  const n=a.gift?0:a.n
  if(a.i===0)return {low:round(interpolate(level,2,100)+n),high:a.gift?28:round(interpolate(level,6,112)+n),def:0}
  const total=interpolate(level,9,88)
  return {low:0,high:0,def:a.i>=6?0:round(Math.floor(total/5)+(a.i-1<total%5?1:0)+n)}
 }
 function skill(job,i){
  const lv=levelFor(job,i),name=trialSkills[job][i]
  const tier=spellNotes[job][i].split('，')[0]
  const index=tier==='小招'?0:tier==='中招'?1:tier.endsWith('大招')?2:3
  return {name,lv,cd:[3,8,20,30][index],bonus:[20,50,120,0][index],book:lv>=30?'高階技能書':'技能書'}
 }
 function monster(type,slot){
  if(type==='死亡騎士')return 2500
  return [80,300,900,300][slot]
 }
 const companion=kind=>({name:['小霜狼','暗影貓','小獵犬','兔子','杜賓狗','櫻花狐'][kind],kind,level:1,hp:100,xp:0,loyal:50,mode:'攻擊'})
 return {hp,mp,petHP,need,ranks,colors,promote,enhance,stones,gear,skill,monster,companion}
})()
