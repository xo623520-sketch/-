'use strict'
// 背景音樂：登入、初見村（三首輪播）、晨曦林、草原、沙漠、洞窟、魔王城、
// 世界 BOSS（跟著競技場主題換曲，血量四成以下換曲）。
// 雪原尚無曲目。
;(()=>{
 const audio=new Audio();audio.preload='auto'
 const village=['hanami','blossom','eaves'],field={1:'dawnwood',3:'breeze',4:'dunes',6:'spring'}
 const arena={深海:'abyss',熔火:'crimson',雷霆:'legion'}
 let track='',scene='',turn=0,unlocked=false
 function want(){
  const gate=document.getElementById('entry')
  if(gate&&!gate.hidden)return 'lantern'
  const game=window.world3D?.game
  if(!game)return ''
  if(!game.zone)return 'village'
  if(game.zone!==2)return game.zone===7?'oath':field[game.zone]||'' // 2027-01-03：取消交戰音樂，只放地區曲。
  const boss=game.api.actors[2]?.find(a=>a.titan)
  return boss&&boss.hp>0&&boss.hp<boss.max*.4?'rebirth':arena[game.arena?.name]||'abyss'
 }
 function play(name){
  track=name;audio.pause();audio.loop=scene!=='village'
  if(name)audio.src='assets/audio/'+name+'.mp3'
 }
 audio.addEventListener('ended',()=>{if(scene==='village'){turn=(turn+1)%village.length;play(village[turn]);update()}})
 function update(){
  const next=want(),level=Math.max(0,Math.min(100,StarStore.d.opts.volume??50))/100
  if(next!==scene){scene=next;play(next==='village'?village[turn]:next)}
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
