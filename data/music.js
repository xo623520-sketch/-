'use strict'
// 背景音樂：登入、初見村、世界 BOSS（海妖王血量四成以下換曲）。其他野外尚無曲目。
;(()=>{
 const audio=new Audio();audio.loop=true;audio.preload='auto'
 let track='',unlocked=false
 function want(){
  const gate=document.getElementById('entry')
  if(gate&&!gate.hidden)return 'lantern'
  const game=window.world3D?.game
  if(!game)return ''
  if(!game.zone)return 'hanami'
  if(game.zone!==2)return ''
  const boss=game.api.actors[2]?.find(a=>a.titan)
  return boss&&boss.hp>0&&boss.hp<boss.max*.4?'rebirth':'abyss'
 }
 function update(){
  const next=want(),level=Math.max(0,Math.min(100,StarStore.d.opts.volume??50))/100
  if(next!==track){track=next;audio.pause();if(next)audio.src='assets/audio/'+next+'.mp3'}
  audio.volume=level
  if(!track||!level||document.hidden){if(!audio.paused)audio.pause()}
  else if(unlocked&&audio.paused)audio.play().catch(e=>{if(e.name==='NotAllowedError')unlocked=false})
 }
 // 瀏覽器要求使用者先點一下或按鍵，才能出聲。
 for(const type of ['pointerdown','keydown','touchend'])addEventListener(type,()=>{unlocked=true;update()},true)
 document.addEventListener('visibilitychange',update)
 setInterval(update,500);update()
 window.bgm={get track(){return track},get playing(){return !audio.paused},get time(){return audio.currentTime}}
})()
