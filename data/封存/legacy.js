'use strict'
// 僅供辨識舊存檔。原數量留存在同一角色，不附加至現行掉落和商店。
const archivedSave=(()=>{
 const removed=['回城卷軸','肉','胡蘿蔔']
 const retired=k=>removed.includes(k)
 function migrate(d){
  for(const m of d.mail||[])if(m.title==='歡迎來到星辰王國')m.title='歡迎來到蒼藍幻想'
  for(const key of ['bag','vault','returns','bound']){
   const items=d[key]
   if(!items)continue
   if(items.加速藥水){items.經驗藥水=(items.經驗藥水||0)+items.加速藥水;delete items.加速藥水}
   for(const k of removed)if(items[k]){
    const history=d.retiredItems??={}
    history[key]??={}
    history[key][k]=(history[key][k]||0)+items[k]
    delete items[k]
   }
  }
  const back=(d.buyback||[]).filter(v=>retired(v.k))
  if(back.length){d.retiredBuyback=(d.retiredBuyback||[]).concat(back);d.buyback=d.buyback.filter(v=>!retired(v.k))}
  if(retired(d.stall?.item)){d.retiredStall=d.stall;d.stall=null}
  for(const row of [...(d.buyback||[]),d.stall,...(d.mail||[])])if(row)for(const k of ['item','k'])if(row[k]==='加速藥水')row[k]='經驗藥水'
  for(const key of ['quick','lock'])if(d[key])d[key]=d[key].map(k=>retired(k)?null:k==='加速藥水'?'經驗藥水':k)
 }
 return {migrate,retired}
})()
