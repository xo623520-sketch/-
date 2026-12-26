const el=id=>document.getElementById(id)
const viewport=el('viewport'),paper=el('paper'),page=el('atlasPage'),field=el('field')
const names=['村莊','城堡','野外','地城','據點'],colors=['#65cdb0','#ffbb41','#98ca44','#b787ed','#61bafc']
let selected=0,filter=-1,scale=1,px=0,py=0,drag=null
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
function button(parent,label,fn,on=false){
 const b=document.createElement('button')
 b.textContent=label;b.classList.toggle('on',on);b.onclick=fn;el(parent).append(b);return b
}
function position(){
 const w=viewport.clientWidth,h=viewport.clientHeight
 const W=Math.min(w,h*1672/941)*scale,H=W*941/1672
 px=W<w?(w-W)/2:clamp(px,w-W,0);py=H<h?(h-H)/2:clamp(py,h-H,0)
 Object.assign(paper.style,{width:W+'px',left:px+'px',top:py+'px'})
}
function focusPin(i,zoom){
 selected=i
 if(zoom)scale=zoom
 position()
 px=viewport.clientWidth/2-paper.offsetWidth*all[i][1]/1200
 py=viewport.clientHeight/2-paper.offsetHeight*all[i][2]/670
 position();list()
}
function list(){
 const query=el('query').value.trim()
 for(const k of ['locations','tabs'])el(k).replaceChildren()
 ;['全部',...names].forEach((name,n)=>button('tabs',name,()=>{filter=n-1;el('query').value='';list()},filter===n-1))
 let shown=0
 all.forEach(([name,x,y,group],i)=>{
   if((filter!==-1&&filter!==group)||!(name+regions[i][0]+(scenes[i]?.name||'')).includes(query))return
   shown++
   const choose=()=>focusPin(i,Math.max(scale,viewport.clientWidth<600?3:1.45))
   button('locations',name,()=>{const scroll=el('locations').scrollTop;choose();el('locations').scrollTop=scroll},i===selected)
 })
 if(!shown)el('locations').textContent='查無地點'
 el('desc').textContent=names[all[selected][3]]+' · '+(scenes[selected]?.name||regions[selected][0])
 el('target').textContent=all[selected][0]
}
el('query').oninput=()=>{list();const first=el('locations').querySelector('button');if(first&&el('query').value)first.click()}
el('plus').onclick=()=>focusPin(selected,Math.min(6,scale*1.45))
el('minus').onclick=()=>focusPin(selected,Math.max(1,scale/1.45))
el('fit').onclick=()=>focusPin(selected,1)
viewport.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,px,py}}
viewport.onpointermove=e=>{
 if(!drag)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.hypot(dx,dy)>6){viewport.setPointerCapture(e.pointerId);px=drag.px+dx;py=drag.py+dy;position()}
}
window.onpointerup=window.onpointercancel=()=>drag=null
const land=el('land'),g=land.getContext('2d')
const sprites=new Image(),ground=new Image()
sprites.src='../assets/props.webp';ground.src='../assets/ground.webp'
const stream=new Image(),channels=new Image(),bridge=new Image()
stream.src='../assets/stream.webp';channels.src='../assets/channels.webp';bridge.src='../assets/bridge.webp'
let world,approach,inside
const painted=new Map()
const ready=Promise.all([...sheets,heroes,...Object.values(paintings),sprites,ground,stream,channels,bridge].map(i=>i.decode()))
let area,player,path=[],step=0,debug=false,W,H,X,Y,base,camX,camY,active=-1,frame=0,last=0
const notice=el('notice')
function enter(id){
 mini.hidden=true;selected=active=id;world=realm(id);approach=null;player=world.start;path=[];step=0
 page.style.display='none';field.hidden=false
 el('zone').textContent=all[id][0];el('kind').textContent=names[all[id][3]]+' · '+regions[id][0]
 notice.textContent='點路面移動　·　左右路口通往野外'
 resize();cancelAnimationFrame(frame);last=performance.now();frame=requestAnimationFrame(loop)
}
function showAtlas(){

 if(active>=0){
   el('exit').textContent='返回原地'
   el('exit').onclick=e=>{e.preventDefault();back()}
 }
 cancelAnimationFrame(frame);field.hidden=true;page.style.display=''
 filter=-1;el('query').value='';focusPin(selected,viewport.clientWidth<600?2:1)
 el('locations').querySelector('.on')?.scrollIntoView({block:'nearest'})
}

const embedded=parent!==window
function back(){
 page.style.display='none';field.hidden=false;resize()
 last=performance.now();frame=requestAnimationFrame(loop)
}
if(embedded){
 el('skin').hidden=el('bounds').hidden=true
 el('music').hidden=el('leave').hidden=false
 el('music').onclick=()=>parent.postMessage('music','*')
 el('leave').onclick=()=>parent.postMessage('leave','*')
}
el('atlasBtn').onclick=showAtlas
for(const [id,dir] of [['before',-1],['after',1]]){
 const btn=el(id)
 btn.title='步行至路口'
 btn.onclick=()=>{
   const x=player%SIDE,y=Math.floor(player/SIDE)
   const next=(active+dir+all.length)%all.length
   if(Math.abs(x-MID-dir*C)<=2&&Math.abs(y-MID)<=2&&!path.length){
     enter(next);checkpoint();return
   }
   walk(MID+dir*C,MID)
   if(path.length)notice.textContent='步行至路口 · 抵達後再按一次前往'+all[next][0]
 }
}
el('bounds').onclick=()=>{debug=!debug;el('bounds').classList.toggle('on',debug);notice.textContent=debug?'紅色禁止通行':'點擊地面移動'}
function texture(n){
 const tile=document.createElement('canvas');tile.width=320;tile.height=200
 const t=tile.getContext('2d')
 t.drawImage(ground,n%2*627+5,Math.floor(n/2)*627+5,615,615,0,0,320,200)
 return base.getContext('2d').createPattern(tile,'repeat')
}
function bake(area){
 base=document.createElement('canvas')
 base.width=N*X;base.height=N*Y
 const b=base.getContext('2d'),theme=area.theme,hot=theme==='火',sand=theme==='沙'
 const turf=texture(({冰:2,火:3,暗:3,沙:1})[theme]??0),paving=texture(hot||theme==='暗'?3:1)
 b.fillStyle=turf;b.fillRect(0,0,base.width,base.height)
 b.fillStyle=sand?'#e4a345be':hot?'#3c1318aa':theme==='暗'?'#20163288':'#0b3c3f40'
 b.fillRect(0,0,base.width,base.height)
 b.fillStyle=paving
 for(let i=0;i<area.cells.length;i++)if(area.cells[i]===1){
   const x=i%N*X,y=Math.floor(i/N)*Y
   b.beginPath();b.ellipse(x+X/2,y+Y/2,X*.82,Y*.82,0,0,7);b.fill()
 }
 for(let i=0;i<area.cells.length;i++){
   const x=i%N*X,y=Math.floor(i/N)*Y,k=area.cells[i]
   if(k===4){b.fillStyle='#172525';b.fillRect(x,y,X,Y)}
 }
 const vertical=area.vertical
 const U=vertical?Y:X,V=vertical?X:Y
 b.save()
 if(vertical)b.transform(0,1,1,0,0,0)
 const type=['冰','火','暗'].indexOf(area.theme)
 const art=type<0?stream:channels
 const strip=document.createElement('canvas')
 const depth=area.width*V
 strip.height=Math.round(depth/0.54)
 strip.width=Math.round(strip.height*(type<0?3:6)*(vertical?.72:1.35))
 const ctx=strip.getContext('2d'),height=art.height/(type<0?1:3)
 ctx.drawImage(art,0,Math.max(0,type)*height+2,art.width,height-4,0,0,strip.width,strip.height)
 ctx.globalCompositeOperation='destination-in'
 const fade=ctx.createLinearGradient(0,0,0,strip.height)
 for(let [stop,alpha] of [[0,0],[.19,1],[.81,1],[1,0]])fade.addColorStop(stop,'rgba(0,0,0,'+alpha+')')
 ctx.fillStyle=fade;ctx.fillRect(0,0,strip.width,strip.height)
 for(let x=0;x<N*U;x++){
   const u=x/U-.5,i=Math.floor(u),q=u-i
   const center=(area.river[clamp(i,0,N-1)]*(1-q)+area.river[clamp(i+1,0,N-1)]*q+area.width/2)*V
   const h=strip.height*(1+.035*Math.sin(x/31))
   let sx=x%strip.width
   if(Math.floor(x/strip.width)%2)sx=strip.width-sx-1
   b.drawImage(strip,sx,0,1,strip.height,x,center-h/2,1,h)
 }
 for(const j of [C-22,C,C+22]){
   const w=U*4.25,h=depth+V*3,x=(j+.5)*U-w/2,y=(area.river[j]-1.5)*V
   b.save()
   b.shadowColor='#100d1abe';b.shadowBlur=9;b.shadowOffsetX=3;b.shadowOffsetY=4
   if(hot||theme==='暗')b.filter='saturate(0.35) brightness(0.78)'
   b.drawImage(bridge,bridge.width*.193,0,bridge.width*.62,bridge.height,x,y,w,h)
   b.restore()
 }
 b.restore()
}
function glints(now,left,top,area){
 const v=area.vertical,U=v?Y:X,V=v?X:Y
 g.save()
 g.translate(left,top)
 if(v)g.transform(0,1,1,0,0,0)
 g.strokeStyle=area.theme==='火'?'#fff066':'#e6ffff'
 for(let i=0;i<210;i++){
   const x=(i*113.27+now*.012)%(N*U),j=Math.floor(x/U)
   if([C-22,C,C+22].some(k=>Math.abs(j-k)<=2))continue
   const y=(area.river[j]+(.28+(i*.681%1)*.44)*area.width)*V+Math.sin(i+now/460)*2
   g.globalAlpha=.5*Math.sin(now/560+i)**4
   g.beginPath();g.moveTo(x,y);g.lineTo(x+3,y-1);g.lineTo(x+7,y);g.stroke()
 }
 g.restore()
}
function resize(){
 if(field.hidden){position();return}
 W=innerWidth;H=innerHeight
 const ratio=Math.min(devicePixelRatio,2)
 land.width=W*ratio;land.height=H*ratio;g.setTransform(ratio,0,0,ratio,0,0)
 X=clamp(Math.round(Math.min(W/15,H/21)),22,40);Y=Math.round(X*.64)
 painted.clear();render(performance.now())
}
window.addEventListener('resize',resize)

const cropX=[1,317,632,942,1253],cropY=[1,311,629,891,1246]
function paint(o,x,y,hero=false){
 if(hero)return actor(x,y,X*2.95,performance.now())
 const col=o.k%4,row=Math.floor(o.k/4),w=X*(hero?2.45:(2*o.r+1)*(o.k>=4&&o.k<=7?1.65:1.12)),h=w*(cropY[row+1]-cropY[row])/(cropX[col+1]-cropX[col])
 const foot=y+(hero?0:Y*(o.r+.5))
 if(x+w/2<0||x-w/2>W||foot<0||foot-h>H)return
 g.save()
 if(!hero&&o.y>camY&&Math.abs(x-W/2)<w*.53&&foot-h<H/2)g.globalAlpha=.38
 g.fillStyle='#16222a60';g.beginPath();g.ellipse(x,foot-h*.077,w*.46,h*.105,0,0,7);g.fill()
 g.drawImage(sprites,cropX[col]+2,cropY[row]+2,cropX[col+1]-cropX[col]-4,cropY[row+1]-cropY[row]-4,x-w/2,foot-h,w,h)
 g.restore()
}
function render(now){
 const next=path[0]??player
 camX=player%SIDE+(next%SIDE-player%SIDE)*step
 camY=Math.floor(player/SIDE)+(Math.floor(next/SIDE)-Math.floor(player/SIDE))*step
 const xOf=x=>W/2+(x-camX)*X,yOf=y=>H/2+(y-camY)*Y
 const bx=block(Math.floor(camX)),by=block(Math.floor(camY))
 area=world.chunk(bx,by)
 projection=null
 const interior=!!area.scene
 if(inside!==undefined&&inside!==interior&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   land.animate([{opacity:0},{opacity:1}],{duration:280,easing:'ease-out'})
 }
 inside=interior
 if(area.scene){
   painted.clear()
   if(el('kind').textContent!==area.scene.spec.name)el('kind').textContent=area.scene.spec.name
   drawScene(now,area.scene);return
 }
 const subtitle=names[all[active][3]]+' · '+regions[active][0]
 if(el('kind').textContent!==subtitle)el('kind').textContent=subtitle
 g.fillStyle='#13252b';g.fillRect(0,0,W,H)
 const actors=[{x:camX,y:camY,k:15,r:0}],visible=new Set(),tiles=[]
 for(let a=block(Math.floor(camX-W/X/2-4));a<=block(Math.ceil(camX+W/X/2+4));a++)
 for(let b=block(Math.floor(camY-H/Y/2-3));b<=block(Math.ceil(camY+H/Y/2+10));b++){
   const x=offset(a),y=offset(b)
   if(x+N<=0||y+N<=0||x>=SIDE||y>=SIDE)continue
   let tile=world.chunk(a,b)
   // 村外只繪製同尺度的進村道路，穿過入口後再整幕顯示村內原畫。
   if(tile.scene)tile=approach??=terrain(active,0,0,false)
   const left=Math.floor(xOf(x)-X/2),top=Math.floor(yOf(y)-Y/2)
   visible.add(tile)
   if(!painted.has(tile)){bake(tile);painted.set(tile,base)}
   g.drawImage(painted.get(tile),left,top)
   tiles.push({tile,x,y,left,top})
   for(let o of tile.objects){
     if(Math.abs(x+o.x-camX)<W/X/2+5&&Math.abs(y+o.y-camY)<H/Y/2+11)actors.push({...o,x:x+o.x,y:y+o.y})
   }
 }
 for(let tile of painted.keys())if(!visible.has(tile))painted.delete(tile)
 for(let {tile,left,top} of tiles)glints(now,left,top,tile)
 if(path.length){
   g.fillStyle='#ffeac0';g.strokeStyle='#ffdf8c';g.lineWidth=2
   for(let p of path){g.beginPath();g.arc(xOf(p%SIDE),yOf(Math.floor(p/SIDE)),p===path.at(-1)?9:2,0,7);p===path.at(-1)?g.stroke():g.fill()}
 }
 if(approach){
   for(const dir of [-1,1]){
     const x=xOf(MID+dir*C),y=yOf(MID)
     if(x<-90||x>W+90||y<-30||y>H+80)continue
     g.save();g.textAlign='center';g.font='bold 15px sans-serif'
     g.fillStyle='#0b1828e6';g.fillRect(x-65,y-60,130,30)
     g.fillStyle='#ffe09e';g.fillText('進入'+all[active][0],x,y-39)
     g.fillText('▼',x,y-9);g.restore()
   }
 }
 actors.sort((a,b)=>a.y-b.y)
 for(let o of actors)paint(o,xOf(o.x),yOf(o.y),o.k===15)
 if(debug)for(let {tile,left,top} of tiles)for(let i=0;i<tile.cells.length;i++){
   if(tile.open(i)&&tile.cells[i]!==3)continue
   g.fillStyle=tile.cells[i]===3?'#00ffc947':'#fa162d73'
   g.fillRect(left+i%N*X,top+Math.floor(i/N)*Y,X-1,Y-1)
 }
 const aura=g.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.hypot(W,H)/2)
 aura.addColorStop(.5,'#00112400');aura.addColorStop(1,'#05112780');g.fillStyle=aura;g.fillRect(0,0,W,H)
 g.fillStyle=area.theme==='火'?'#ff963b':area.theme==='櫻'?'#ffd4de':'#fffde5'
 for(let i=0;i<44;i++){
   g.globalAlpha=.42+.32*Math.sin(i+now/850)
   g.beginPath();g.arc((i*157+now/55)%W,(i*83+now/34)%H,i%3+.7,0,7);g.fill()
 }
 g.globalAlpha=1
 el('coord').textContent=(32767+Math.round(camX)-MID)+' , '+(32767+Math.round(camY)-MID)
}
const mini=el('localMap')
function overview(){
 const b=mini.getContext('2d');b.setTransform(3,0,0,3,0,0)
 if(area.scene){
   const {spec,sy}=area.scene
   b.fillStyle='#0c1c25';b.fillRect(0,0,486,486)
   b.drawImage(paintings[active],0,243-spec.cy*6/sy,486,spec.height*6/sy)
   b.fillStyle='#05182766';b.fillRect(0,0,486,486)
 }
 for(let i=0;i<area.cells.length;i++){
   if(area.scene&&!area.open(i))continue
   b.fillStyle=area.scene?'#ffe8a594':['#406450','#baa47c','#184a6b','#ffd295','#0c1c25','#202c30'][area.cells[i]]
   b.fillRect(i%N*6,Math.floor(i/N)*6,6,6)
 }
 for(const o of area.objects.filter(o=>o.landmark)){
   b.fillStyle='#eab669';b.fillRect(o.x*6,o.y*6,6,6)
 }
 b.fillStyle='#ffe186'
 const ox=offset(block(Math.floor(camX))),oy=offset(block(Math.floor(camY)))
 for(let p of path)b.fillRect((p%SIDE-ox)*6,(Math.floor(p/SIDE)-oy)*6,5,5)
 b.beginPath();b.arc((camX-ox)*6+3,(camY-oy)*6+3,7,0,7);b.fillStyle='white';b.fill();b.strokeStyle='#a32d22';b.lineWidth=3;b.stroke()
}
el('overview').onclick=()=>{
 mini.hidden=!mini.hidden;el('overview').textContent=mini.hidden?'附近地形':'收起地形'
 notice.textContent=mini.hidden?'點擊地面移動':'白點是角色，點選空地可尋路'
 if(!mini.hidden)overview()
}
mini.onclick=e=>{
 const rect=mini.getBoundingClientRect()
 walk(offset(block(Math.floor(camX)))+Math.floor((e.clientX-rect.left)/rect.width*N),offset(block(Math.floor(camY)))+Math.floor((e.clientY-rect.top)/rect.height*N))
 mini.hidden=true;el('overview').textContent='附近地形'
}
function tick(dt){
 if(!path.length)return
 if(!world.legal(player,path[0])){path=[];step=0;return}
 advance(dt,path[0]%SIDE-player%SIDE,Math.floor(path[0]/SIDE)-Math.floor(player/SIDE))
 step+=dt*.006/(Math.abs(player-path[0])===1||Math.abs(player-path[0])===SIDE?1:Math.SQRT2)
 if(step>=1){player=path.shift();checkpoint();step=path.length?step-1:0;if(!path.length)notice.textContent='已抵達　·　點擊地面繼續探索'}
}
function loop(now){
 tick(clamp(now-last,0,65));if(!mini.hidden)overview();last=now;render(now);frame=requestAnimationFrame(loop)
}
function walk(x,y){
 if(!world.open(x,y)){notice.textContent='此處無法通行';return}
 const origin=path[0]??player
 const route=world.route(origin,globalAt(x,y))
 if(!route.length&&origin!==globalAt(x,y)){notice.textContent='請選擇較近的可達地面';return}
 path=path.length?[origin,...route]:route
 notice.textContent=path.length?'移動中　·　剩餘 '+path.length+' 步':'已抵達'
}
land.onclick=groundClick
window.onkeydown=e=>{
 if(arena||field.hidden||e.target.tagName==='INPUT')return
 if(e.key==='Escape')return showAtlas()
 const dir={ArrowLeft:-1,ArrowRight:1,ArrowUp:-SIDE,ArrowDown:SIDE,a:-1,d:1,w:-SIDE,s:SIDE}[e.key]
 if(!dir)return
 e.preventDefault()
 if(path.length>1)return
 const origin=path[0]??player,q=origin+dir
 if(world.legal(origin,q))path.push(q)
 else notice.textContent='前方有障礙物'
}
if(embedded||requestedSkin===null)showAtlas()

if(!embedded&&requestedSkin!==null)ready.then(()=>enter(0))

function checkpoint(){
 if(embedded&&active>=0)parent.postMessage({journey:{area:active,player}},'*')
}
if(embedded){
 window.addEventListener('message',async e=>{
   if(e.source!==parent||(location.protocol!=='file:'&&e.origin!==location.origin)||!Number.isInteger(e.data?.avatar)||active>=0)return
   const {avatar,journey}=e.data
   skin=avatar
   await ready
   enter(all[journey?.area]?journey.area:0)
   const p=journey?.player
   if(Number.isInteger(p)&&p>=0&&p<SIDE*SIDE&&world.open(p%SIDE,Math.floor(p/SIDE)))player=p
 })
 parent.postMessage('ready','*')
}

let arena=null
el('trial').onclick=()=>{
 if(arena)return
 cancelAnimationFrame(frame)
 arena=document.createElement('iframe')
 arena.title='六職技能演練場'
 arena.src='arena.html?skin='+skin
 arena.style.cssText='position:fixed;inset:0;width:100%;height:100%;background:#0c1621;border:0;z-index:99'
 document.body.append(arena)
 arena.focus()
}
window.addEventListener('message',e=>{
 if(!arena||e.source!==arena.contentWindow||e.data!=='exitArena')return
 arena.remove();arena=null
 window.focus();last=performance.now();frame=requestAnimationFrame(loop)
})
