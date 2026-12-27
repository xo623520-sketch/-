// 斜視攝影機。世界單位沿用碰撞座標，地表掃描線與選點使用互逆投影。
const Lens=(()=>{
 const skies=[0,1,2,3].map(k=>{const img=new Image();img.src='assets/sky'+k+'.webp';return img})
 const skyId={village:0,field:2,pet:2,forest:3,grassland:1,arena:1,desert:0,snow:1,demon:1}
 const moods={village:'#f69c65',field:'#ffe6d1',pet:'#ffdcca',forest:'#9acdb7',grassland:'#819dd7',arena:'#dda066',snow:'#d8ebff',desert:'#feb75f',demon:'#be5077'}
 const focal=()=>Math.max(340,cv.height*.84)
 function point(x,y){
  const d=y-cam.y-cv.height*.54,k=1/(1-d/focal())
  return {x:cv.width/2+(x-cam.x-cv.width/2)*k,y:cv.height*.62+d*.62*k,k}
 }
 function pick(x,y){
  const d=(y-cv.height*.62)/.62,k=1+d/focal()
  if(k<.34||y<cv.height*.23)return null
  return {x:cam.x+cv.width/2+(x-cv.width/2)/k,y:cam.y+cv.height*.54+d/k}
 }
 function at(o,fn){
  const p=point(o.x,o.y)
  if(p.k<.28||p.k>3||p.x< -380*p.k||p.x>cv.width+380*p.k||p.y>cv.height+420*p.k)return
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.k,p.k);ctx.translate(cam.x-o.x,cam.y-o.y);fn();ctx.restore()
 }
 function scene(base){
  const w=cv.width,h=cv.height,im=skies[skyId[map.id]],tone=moods[map.id]
  ctx.fillStyle='#242436';ctx.fillRect(0,0,w,h)
  if(im?.naturalWidth){
   const sw=Math.max(w*1.17,h*1.75),sh=Math.max(sw*.3,h*.42)
   ctx.drawImage(im,-(sw-w)*clamp((cam.x+w/2)/base.width,0,1),h*.4-sh,sw,sh)
  }
  const start=Math.floor(h*.238),v=focal()
  ctx.fillStyle='#25302c';ctx.fillRect(0,h*.4,w,h)
  for(let y=start;y<h;y+=2){
   const d=(y-h*.62)/.62,k=1+d/v,sy=cam.y+h*.54+d/k,sx=cam.x+w/2-w/(2*k)
   ctx.globalAlpha=clamp((y-start)/(h*.12),0,1)
   const row=clamp(sy,0,base.height-10)
   const height=Math.min(10,2.1/(.62*k*k))
   ctx.drawImage(base,sx,row,w/k,height,0,y,w,2)
   if(sx<0)ctx.drawImage(base,0,row,80,height,0,y,-sx*k,2)
   const edge=(base.width-sx)*k
   if(edge<w)ctx.drawImage(base,base.width-80,row,80,height,edge,y,w-edge,2)
  }
  ctx.globalAlpha=1
  const fog=ctx.createLinearGradient(0,h*.13,0,h*.55)
  fog.addColorStop(0,tone+'00');fog.addColorStop(.37,tone+'77');fog.addColorStop(1,tone+'00')
  ctx.fillStyle=fog;ctx.fillRect(0,0,w,h)
 }
 function finish(){
  const w=cv.width,h=cv.height
  const g=ctx.createLinearGradient(0,0,0,h)
  g.addColorStop(0,'#080e2300');g.addColorStop(.28,moods[map.id]+'29');g.addColorStop(.68,'#190f291c');g.addColorStop(1,'#0b0b235c')
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
  const night=['grassland','village','demon','forest'].includes(map.id)
  if(night){
   ctx.fillStyle=map.id==='village'?'#29122643':'#00113546';ctx.fillRect(0,0,w,h)
  }
 }
 return {skies,point,pick,at,scene,finish}
})()

Lens.actorHit=(x,y)=>{
 let best=Infinity,hit=null
 for(const m of monsters){
  const p=Lens.point(m.x,m.y)
  if(p.k<.28||p.k>3||m.deadT>0)continue
  const dx=(x-p.x)/p.k,dy=(y-p.y)/p.k
  const d=Math.hypot(dx,dy+(monsterSizes[m.type]||72)*.5)
  if(d<best&&monsterHit(m.x+dx,m.y+dy)===m){hit=m;best=d}
 }
 return hit
}
