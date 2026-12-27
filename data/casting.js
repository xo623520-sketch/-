// 與 V3 戰鬥事件共用世界座標及遊戲時間。
const Casting=(()=>{
 const queue=[],tau=Math.PI*2
 function begin(name,type,c,x,y,tx,ty,enemy){
   if(!settings.effects)return
   if(['buff','shield','heal','taunt','invis'].includes(type)){tx=x;ty=y}
   const flight=['proj','poison'].includes(type)?Math.hypot(tx-x,ty-y)/550:0
   queue.push({enemy,n:name,job:P.cls,name,type,c,x,y,tx,ty,t:0,flight})
 }
 function draw(dt){
   for(let j=queue.length-1;j>=0;j--){
     const e=queue[j];e.t+=dt;if(e.enemy&&e.t<.16+e.flight){e.tx=e.enemy.x;e.ty=e.enemy.y}
     const {name:n,type,c,t,flight}=e,v=t-.15-flight
     if(v>1.1||!settings.effects){queue.splice(j,1);continue}
     const from=Lens.point(e.x,e.y),to=Lens.point(e.tx,e.ty)
     if(from.k<.25||to.k<.25)continue
     const g=ctx,p=Math.min(1,t/.17),x=to.x-from.x,y=to.y-from.y
     g.save();g.translate(from.x,from.y);g.globalCompositeOperation='lighter';Radiance.draw(g,e,x,y,v)
     const line=(pts,w,color)=>{g.beginPath();for(const [u,v] of pts)g.lineTo(u,v);g.strokeStyle=color;g.lineWidth=w;g.stroke()}
     function halo(u,v,r,color){
       const grad=g.createRadialGradient(u,v,0,u,v,r)
       grad.addColorStop(0,color);grad.addColorStop(.28,color+'80');grad.addColorStop(1,color+'00')
       g.fillStyle=grad;g.fillRect(u-r,v-r,2*r,2*r)
     }
     function arc(u,v,r,h,a,b,w,col){
       g.beginPath();g.ellipse(u,v,r,h,0,a,b);g.strokeStyle=col;g.lineWidth=w;g.stroke()
     }
     if(t<.52){
       g.save();g.globalAlpha=Math.sin(Math.PI*t/.52)
       g.scale(1,.36);g.rotate(t*3)
       const r=24+p*28
       arc(0,0,r,r,0,tau,2,c)
       for(let i=0;i<8;i++){
         g.rotate(Math.PI/4);line([[0,-r],[9,-r*.69],[-9,-r*.69],[0,-r]],1.3,c)
       }
       g.restore()
       halo(0,-40,23*p,c)
     }
     if(v<0){g.restore();continue}
     g.translate(x,y-18);g.globalAlpha=Math.max(0,1-v/1.1)
     const r=12+Math.sqrt(v)*100
     if(n==='蒼龍破'){
       const q=Math.min(1,v*2.6)
       const points=Array.from({length:54},(_,i)=>{
         const f=i/53*q,a=f*9-v*4
         return [Math.sin(a)*(26+f*23),-125*f+Math.cos(a)*15]
       })
       line(points,22,'#1a66fb69');line(points,10,'#1fa9ffb8');line(points,3,'#cbffff')
       for(let i=1;i<54;i+=3){const [u,z]=points[i];line([[u-9,z+2],[u,z-9],[u+8,z]],2,'#9affff')}
       const [u,z]=points.at(-1);halo(u,z,29,'#60eaff')
       for(const sign of [-1,1])line([[u+sign*21,z-21],[u+sign*6,z-5],[u,z+13]],3,'#adffff')
       if(v>.32){
         for(let k=-1;k<=1;k++){
           const bolt=Array.from({length:18},(_,i)=>[k*(24+i*3)+Math.sin(i*19+k*31+Math.floor(v*16))*13,-i*16])
           line(bolt,9,'#2361ff80');line(bolt,2,'#b9fbff')
         }
         halo(0,0,96,'#299bff');arc(0,14,(v-.32)*202,(v-.32)*67,0,tau,4,'#66eaff')
       }
     }else if(n==='冥道之門'){
       g.rotate(-.36);const scale=Math.min(1,v*6,(1.1-v)*5);g.scale(scale,scale)
       halo(0,0,136,c);g.globalCompositeOperation='source-over'
       g.fillStyle='#060421';g.beginPath();g.arc(0,0,63,0,tau);g.fill()
       g.globalCompositeOperation='lighter'
       for(let i=0;i<64;i++){
         const f=(i*.618+v*1.2)%1,a=i*2.4+f*4,r=123*(1-f)
         arc(0,0,r,r,a,a+.33,1+i%3,'#b87aff99')
       }
       arc(0,0,66,66,0,tau,3,'#dfadff');arc(0,0,108,19,0,tau,2,c)
     }else if(/月|斬|爪|刺|刃/.test(n)&&!['buff','shield'].includes(type)){
       const count=/連|爪/.test(n)?3:1
       for(let i=0;i<count;i++){
         const z=v-i*.12;if(z<0||z>.55)continue
         g.save();g.rotate((i%2?-1:1)*(z*3-1.1))
         g.globalAlpha*=Math.sin(z/.55*Math.PI)
         g.fillStyle=c;g.beginPath();g.moveTo(-55,33);g.quadraticCurveTo(0,-90,58,24);g.quadraticCurveTo(0,-62,-55,33);g.fill();g.restore()
       }
       if(n==='碎月牙')for(let i=0;i<22;i++){
         g.rotate(2.4);line([[r,0],[r+24,-6],[r+7,4],[r,0]],2,'#bafaff')
       }
     }else if(type==='shield'||type==='buff'||type==='heal'){
       for(let i=0;i<18;i++){
         const a=i*2.4+v*4,u=Math.sin(a)*40,z=12-(v*85+i*17)%88
         line([[u,z],[u,z-9]],2,c)
         if(type==='heal')line([[u-5,z-5],[u+5,z-5]],2,c)
       }
       if(type==='shield')arc(0,-19,42,52,0,tau,2,c)
     }else{
       const ice=/冰|雪/.test(n),toxic=/毒|霧/.test(n)
       halo(0,0,68,c)
       for(let i=0;i<20;i++){
         const a=i*2.4,u=Math.cos(a)*r,z=Math.sin(a)*r*.35
         if(toxic)halo(u,z-v*42,22,c)
         else if(ice)line([[u,z],[u-7,z-38],[u+2,z-58],[u+9,z]],2,c)
         else line([[u,z],[u*1.25,z*1.3-v*24]],2,c)
       }
     }
     g.restore()
   }
 }
 return {begin,draw,ground(){if(settings.effects)for(const e of queue)Radiance.light(e)},clear(){queue.length=0},get count(){return queue.length}}
})()
