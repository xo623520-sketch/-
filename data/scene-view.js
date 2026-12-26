const paintings={}
for(const [id,s] of Object.entries(scenes)){
 const im=paintings[id]=new Image()
 im.src='../assets/'+s.file+'.webp'
}
const requestedSkin=new URLSearchParams(location.search).get('walk')
let skin=['0','1','2'].includes(requestedSkin)?Number(requestedSkin):0
document.getElementById('skin').onclick=()=>{
 skin=(skin+1)%3
 notice.textContent=castNames[skin]+'　·　外觀試走'
}
let projection=null
function drawScene(now,scene){
 const {project,sx,sy,spec}=scene,art=paintings[active]
 if(!art?.naturalWidth)return
 const [u,v]=project(camX-MID+C,camY-MID+C)
 const z=Math.max(H/spec.height,W/spec.width)
 const ox=W>spec.width*z?(W-spec.width*z)/2:clamp(W/2-u*z,W-spec.width*z,0)
 const oy=H>spec.height*z?(H-spec.height*z)/2:clamp(H/2-v*z,H-spec.height*z,0)
 projection={ox,oy,z,spec,sx,sy}
 g.fillStyle='#0b1318';g.fillRect(0,0,W,H)
 if(ox>0){g.save();g.globalAlpha=.26;g.drawImage(art,0,0,W,H);g.restore()}
 g.save();g.translate(ox,oy);g.scale(z,z)
 g.drawImage(art,0,0,spec.width,spec.height)
 g.globalCompositeOperation='lighter'
 for(const [x,y] of spec.lights){
   const radius=60+7*Math.sin(now/410+x)
   const light=g.createRadialGradient(x,y,0,x,y,radius)
   light.addColorStop(0,active===34&&x>400?'#5f89ff67':'#ffaf3880');light.addColorStop(1,'#00000000')
   g.fillStyle=light;g.fillRect(x-radius,y-radius,2*radius,2*radius)
 }
 for(let [x,y] of spec.water)for(let i=0;i<26;i++){
   g.globalAlpha=.75*Math.sin(now/500+i)**6
   g.fillStyle='#c2faff';g.fillRect(x+Math.sin(i*9)*78,y+Math.cos(i*4)*40+now/120%12,5,1.7)
 }
 if(active===0)for(let i=0;i<40;i++){
   g.globalAlpha=.14
   g.fillStyle='#edffff';g.fillRect(513+Math.sin(i*9)*25,132+(i*23+now*.15)%178,2,15)
 }
 g.globalCompositeOperation='source-over';g.globalAlpha=1
 if(debug){
   for(let i=0;i<area.cells.length;i++){
     const [x,y]=project(i%N,Math.floor(i/N))
     g.fillStyle=area.open(i)?'#22f1ac47':'#951f333b'
     g.fillRect(x-sx/2,y-sy/2,sx-1,sy-1)
   }
 }
 for(let i=0;i<path.length;i+=2){
   const p=path[i],[x,y]=project(p%SIDE-MID+C,Math.floor(p/SIDE)-MID+C)
   g.beginPath();g.arc(x,y,4,0,7);g.fillStyle='#fff7b7';g.fill()
 }
 const unit=active===14?102:116
 g.fillStyle='#17203173';g.beginPath();g.ellipse(u,v-3,unit*.31,unit*.09,0,0,7);g.fill()
 actor(u,v,unit*1.18,now)
 for(let i=0;i<48;i++){
   const x=(i*297.8+now/38)%spec.width,y=(i*373+now/24)%spec.height
   g.fillStyle=active===34?'#63ddff':active===0?'#ffc3ce':'#fff2ac'
   g.globalAlpha=.53+.36*Math.sin(i+now/810)
   g.beginPath();g.ellipse(x,y,4,1.9,i+now/600,0,7);g.fill()
 }
 g.restore()
 el('coord').textContent=(32767+Math.round(camX)-MID)+' , '+(32767+Math.round(camY)-MID)
}
function groundClick(e){
 if(!projection){
   const x=Math.round(camX+(e.clientX-W/2)/X),y=Math.round(camY+(e.clientY-H/2)/Y)
   if(approach){
     for(const dir of [-1,1]){
       const edge=MID+dir*C,dx=e.clientX-W/2-(edge-camX)*X,dy=e.clientY-H/2-(MID-camY)*Y
       if(Math.abs(dx)<=65&&dy>=-60&&dy<=0)return walk(edge,MID)
     }
     if(block(x)===0&&block(y)===0)return walk(MID+Math.sign(camX-MID)*C,MID)
   }
   return walk(x,y)
 }
 const {ox,oy,z,sx,sy,spec}=projection
 const x=Math.round(((e.clientX-ox)/z-spec.width/2)/sx)
 const y=Math.round(((e.clientY-oy)/z-spec.cy)/sy)
 if(Math.abs(x)>C+1||Math.abs(y)>C){notice.textContent='請點擊場景內的道路';return}
 if(Math.abs(x)>=C-1&&Math.abs(y)<4)return walk(MID+Math.sign(x)*(C+2),MID+1)
 walk(MID+x,MID+y)
}
