'use strict'
// 手機直著開時以橫向顯示：外層只放一個轉 90° 的內框，遊戲在內框裡照橫向執行。
;(()=>{
 if(window.top!==window.self||!matchMedia('(pointer:coarse)').matches||innerHeight<=innerWidth)return
 // 外層其餘原始碼全部當成隱藏文字，不載入樣式與遊戲程式
 document.write('<body style="margin:0;overflow:hidden;background:#0b1128"><iframe id="turned" title="蒼藍幻想" allow="autoplay; fullscreen" style="position:fixed;border:0;left:0;top:0"></iframe><plaintext style="display:none">')
 const frame=document.getElementById('turned')
 function fit(){
  const w=innerWidth,h=innerHeight,turned=h>w
  Object.assign(frame.style,{transformOrigin:'0 0',width:(turned?h:w)+'px',height:(turned?w:h)+'px',left:(turned?w:0)+'px',transform:turned?'rotate(90deg)':'none'})
 }
 addEventListener('resize',fit);fit()
 frame.src=location.href
})()
