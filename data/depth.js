// 以各張底圖的參考尺寸標記前景輪廓和物件落腳深度。
const Depth=(()=>{
 const layers={
  city:[[108,177,97,184,91,190,90,195,74,201,75,205,90,215,92,218,100,210,106,188,107],
   [68,132,54,147,43,159,49,165,57,153,64,145,62,134,66],
   [139,265,112,282,102,299,107,310,118,304,126,290,124,277,134,264,130]],
  village:[[111,195,94,203,88,207,76,210,64,215,79,218,90,227,96,221,105,207,108,197,102],
   [104,28,99,45,96,64,96,82,100,82,104,64,101,45,101,28,104],
   [132,271,120,278,111,293,111,300,124,291,130,279,128]],
  elf:[[118,230,107,239,100,243,88,247,98,257,105,252,114,238,115],
   [117,168,98,177,89,192,92,199,103,192,113,179,115,171,109],
   [148,239,136,249,121,261,121,271,128,272,143,255,147,243,144]],
  sakura:[[305,372,270,389,251,413,242,439,251,447,270,429,282,414,278,396,288],
   [230,49,189,76,159,104,151,135,171,155,200,138,215,103,205,81,221],
   [213,454,194,470,180,492,168,518,159,521,172,494,181,471,195,454,210],
   [227,656,209,679,197,699,201,712,213,695,222,675,217]]
 }
 const tracks=[]
 let snap=true
 function follow(dt){
  const w=cv.width,h=cv.height
  const x=clamp(P.x-w/2,0,Math.max(0,map.W*TILE-w)),y=clamp(P.y-h*.54,0,Math.max(0,map.H*TILE-h))
  const a=snap||Math.hypot(cam.x-x,cam.y-y)>260?1:1-Math.exp(-13*dt)
  cam.x+=(x-cam.x)*a;cam.y+=(y-cam.y)*a;snap=false
 }
 function front(list){
  const rows=layers[map.backdrop],im=BACKDROP_IMG[map.backdrop]
  if(!rows||!im?.naturalWidth)return
  const scale=map.W*TILE/(map.backdrop==='sakura'?840:420)
  for(const [base,...points] of rows){
   const y=base*scale
   if(y<cam.y||y>cam.y+cv.height+400)continue
   list.push({y,f(){
    ctx.save();ctx.translate(-cam.x,-cam.y);ctx.scale(scale,scale)
    ctx.beginPath()
    for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
    ctx.closePath();ctx.clip()
    const near=Math.hypot(P.x-points[0]*scale,P.y-y)<260
    ctx.globalAlpha=near?.44:.8
    ctx.drawImage(terrainLayer(im),0,0,map.W*TILE/scale,map.H*TILE/scale)
    ctx.restore()
   }})
  }
 }
 function contact(x,y,w){
  ctx.save();ctx.translate(x,y);ctx.scale(Math.min(39,w*.38),6.7)
  const shade=ctx.createRadialGradient(0,0,0,0,0,1)
  shade.addColorStop(0,'#181020aa');shade.addColorStop(.5,'#20132855');shade.addColorStop(1,'#20132800')
  ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 function step(e,dx,dy){
  if(e!==P)return
  const side=Math.floor(e.phase/Math.PI)%2?5:-5
  const tile=map.tiles[Math.floor(e.y/TILE)]?.[Math.floor(e.x/TILE)]
  const color=map.kind==='snow'?'#426b98':map.kind==='desert'?'#825329':tile==='grass'?'#4e4923':'#373034'
  tracks.push({x:e.x-dy*side,y:e.y+dx*side*.6,a:Math.atan2(dy,dx),color,t:0,life:['road','bridge'].includes(tile)?.55:2.2})
  if(tracks.length>24)tracks.shift()
 }
 function ground(dt){
  ctx.save()
  for(let i=tracks.length-1;i>=0;i--){
   const p=tracks[i];p.t+=dt
   if(p.t>=p.life){tracks.splice(i,1);continue}
   ctx.globalAlpha=.34*(1-p.t/p.life);ctx.fillStyle=p.color
   ctx.beginPath();ctx.ellipse(p.x-cam.x,p.y-cam.y,6,2.8,p.a,0,7);ctx.fill()
  }
  ctx.restore()
 }
 function light(now){
  if(!settings.effects)return
  ctx.save()
  const forest=['sakura','elf'].includes(map.backdrop)
  const g=ctx.createLinearGradient(0,0,cv.width*.46,cv.height)
  g.addColorStop(0,map.kind==='snow'?'#9ee4ff21':'#ffe5a620');g.addColorStop(.55,'#ffce8804');g.addColorStop(1,map.kind==='demon'?'#43112624':'#12234820')
  ctx.fillStyle=g;ctx.fillRect(0,0,cv.width,cv.height)
  if(forest){
   ctx.translate(-cam.x,-cam.y)
   for(let i=0;i<64;i++){
    const x=(i*937)%map.W*TILE+Math.sin(now*.00064+i)*14,y=(i*17)%map.H*TILE
    if(x<cam.x-240||x>cam.x+cv.width+240||y<cam.y-240||y>cam.y+cv.height+240)continue
    const b=ctx.createRadialGradient(x,y,10,x,y,215)
    b.addColorStop(0,i%3?'#10274a30':'#ffe98831');b.addColorStop(1,'#31395100')
    ctx.fillStyle=b;ctx.fillRect(x-215,y-215,430,430)
   }
  }
  ctx.restore()
 }
 return {follow,front,contact,step,ground,light,reset(){snap=true;tracks.length=0}}
})()

// 快取每張怪物圖的主輪廓邊界，排除孤立邊框與底部透明留白。
const spriteBounds=new WeakMap()
function monsterFrame(img){
 if(spriteBounds.has(img))return spriteBounds.get(img)
 const w=img.naturalWidth,h=img.naturalHeight
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const g=canvas.getContext('2d')
 g.drawImage(img,0,0)
 const data=g.getImageData(0,0,w,h).data
 const seen=new Uint8Array(w*h),queue=new Int32Array(w*h)
 let largest=0,rect=[0,0,w,h]
 function add(i){
  if(!seen[i]&&data[i*4+3]>55){seen[i]=1;queue[end++]=i}
 }
 let end
 for(let start=0;start<w*h;start++){
  if(seen[start]||data[start*4+3]<=55)continue
  let left=w,right=0,top=h,bottom=0
  end=0;add(start)
  for(let j=0;j<end;j++){
   const i=queue[j],x=i%w,y=(i/w)|0
   left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
   if(x)add(i-1)
   if(x<w-1)add(i+1)
   if(y)add(i-w)
   if(y<h-1)add(i+w)
  }
  if(end>largest){
   largest=end
   rect=[left,top,right-left+1,bottom-top+1]
  }
 }
 if(rect[2]<w*.58||rect[3]<h*.56)rect=[0,0,w,h]
 const frame={rect,ratio:rect[2]/rect[3]}
 spriteBounds.set(img,frame)
 return frame
}
