// 所有粒子依技能時間定位，低幀率也不會增加粒子數。
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
function glow(x,y,r,c,strength=.5){
 const v=g.createRadialGradient(x,y,0,x,y,r)
 v.addColorStop(0,c);v.addColorStop(.32,c+'88');v.addColorStop(1,c+'00')
 g.save();g.globalAlpha*=strength;g.fillStyle=v;g.fillRect(x-r,y-r,r*2,r*2);g.restore()
}
function shape(d,fill,stroke,w=1){
 const path=new Path2D(d)
 g.fillStyle=fill;g.fill(path)
 if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(path)}
}
function star(x,y,r,c,angle=0){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(r,r)
 shape('M0 -1 Q.045 -.05 .65 0 Q.045 .05 0 1 Q-.045 .05 -.65 0 Q-.045 -.05 0 -1',c)
 g.restore()
}
function seal(x,y,r,t,c){
 g.save();g.translate(x,y);g.scale(1,.36);g.rotate(t)
 ring(0,0,r,r,2,c);ring(0,0,r*.83,r*.83,1,c)
 for(let i=0;i<12;i++){
   g.rotate(tau/12)
   line([[0,-r],[r*.31,-r*.54],[-r*.31,-r*.54],[0,-r]],1,c+'aa')
   star(0,-r,9,'#fff')
 }
 g.restore()
}
function dragon(a,b,p){
 const length=Math.hypot(b.x-a.x,b.y-a.y),u=Math.min(1,p/.42)
 g.save();g.translate(a.x,a.y-46);g.rotate(Math.atan2(b.y-a.y,b.x-a.x))
 const end=length*u+Math.max(0,p-.42)*145
 const wave=x=>Math.sin((end-x)*.033)*Math.sin(Math.min(1,(end-x)/80)*1.57)*27
 const trail=[]
 for(let i=0;i<=48;i++){
   const x=end-i*Math.min(310,end+10)/48
   trail.push([x,wave(x)])
 }
 line(trail,42,'#1675ef44');g.globalCompositeOperation='source-over';line(trail,24,'#1674cebb');line(trail,6,'#85ffff')
 for(let i=2;i<48;i+=2){
   const [x,y]=trail[i],r=17*(1-i/50)
   ring(x,y,r*.54,r,1.5,'#ccffff',-1.7,1.7)
   line([[x,y-r],[x-14,y-r-11],[x-6,y-r+1]],2,'#58e9ff')
 }
 g.translate(end,0);glow(0,0,85,'#149fff')
 g.globalCompositeOperation='source-over'
 const scale=Math.min(1,p*7);g.scale(scale,scale)
 for(const sign of [-1,1]){
   g.save();g.scale(1,sign)
   shape('M8 -8 Q-19 -54 -82 -32 L-53 -29 L-107 -12 Q-65 -15 -36 -5 L-72 8 Q-28 0 8 -8','#0878dbcf','#6bffff',2)
   shape('M-8 -15 L-59 -52 L-37 -26 L-55 -30 L-10 -5','#baf7ff','#fff')
   g.restore()
 }
 shape('M-35 -18 L-14 -29 L10 -16 L19 -9 L42 -7 L47 2 L21 10 L0 4 L-18 17 L-41 14 L-25 3 Z','#0768a4','#a6ffff',2)
 shape('M-17 14 L11 16 L39 11 L24 23 L-17 24 L-34 14','#098cc4','#d2ffff',2)
 shape('M-26 -22 L12 -10 L0 -3 Z','#fff9a7','#fff',2)
 shape('M30 6 L35 15 L38 5 M14 6 L20 12 L21 7','#fff')
 for(const sign of [-1,1]){
   g.beginPath();g.moveTo(36,0);g.bezierCurveTo(10,sign*65,-58,sign*13,-97,sign*(38+12*Math.sin(p*11)))
   g.strokeStyle='#aeffff';g.lineWidth=1.6;g.stroke()
 }
 g.restore()
}
function abyss(x,y,p){
 g.save();g.translate(x,y);g.rotate(-.27)
 const size=Math.min(1,.14+p*5,(1-p)*5)
 g.scale(size,size)
 glow(0,0,148,'#8f35ff',.88)
 g.globalCompositeOperation='source-over'
 const disk=g.createRadialGradient(0,0,23,0,0,77)
 disk.addColorStop(0,'#030314');disk.addColorStop(.72,'#21104d');disk.addColorStop(1,'#ab59ff')
 g.fillStyle=disk;g.beginPath();g.arc(0,0,77,0,tau);g.fill()
 g.globalCompositeOperation='lighter'
 for(let i=0;i<10;i++){
   const points=[]
   for(let j=0;j<=36;j++){
     const r=18+j*2.5,angle=i*2.4+j*.085-p*8
     points.push([r*Math.cos(angle),r*Math.sin(angle)])
   }
   line(points,i%3?1:4,i%3?'#cf98ffad':'#7642ff88')
 }
 for(let i=0;i<54;i++){
   const f=(i*.618+p*1.85)%1,a=i*17+f*4,r=160*(1-f)
   star(r*Math.sin(a),r*Math.cos(a),2+i%6,'#f0caff',a)
 }
 ring(0,0,76,76,2,'#fdeaff')
 ring(0,0,123,19,3,'#9f58ff')
 g.globalCompositeOperation='source-over'
 g.fillStyle='#02020c';g.beginPath();g.arc(0,0,35,0,tau);g.fill()
 ring(0,0,36,36,2,'#f9edff')
 g.restore()
}
function jewel(f,x,y,p,c){
 g.save();g.translate(x,y)
 if(f==='nova'){
   const r=p<.42?95-180*p:20+150*Math.sqrt((p-.42)/.58)
   glow(0,0,r+30,c,.31);ring(0,0,r,r,2,c)
   for(let i=0;i<16;i++){
     g.rotate(tau/16);g.save();g.translate(r*(i%2?.78:1),0);g.rotate(p*4)
     shape('M-6 0 L0 -23 L6 0 L0 10 Z',c+'a0','#fff')
     g.restore()
   }
   star(0,0,62,c+'ad')
 }else if(f==='moon'){
   g.rotate(-.32+p*.6)
   glow(0,0,85,c)
   shape('M-32 -92 Q114 0 -32 92 Q62 0 -32 -92',c,'#fff',2)
   shape('M-44 -79 Q65 0 -44 79 Q41 0 -44 -79','#528affaa')
 }else if(f==='guard'){
   glow(0,0,80,c,.45)
   shape('M0 -60 L47 -42 Q56 26 0 60 Q-56 26 -47 -42 Z',c+'44',c,3)
   shape('M0 -50 L38 -35 Q42 22 0 48 Z',c+'44','#ffffffaa')
   star(0,0,34,'#fff')
 }else if(f==='ice'){
   for(let i=-2;i<=2;i++){
     g.save();g.translate(15*i,40);g.rotate(.2*i);g.scale(1,Math.min(1,p*3)*(1-Math.abs(i)*.16))
     shape('M-13 0 L-17 -55 L0 -122 L15 -55 L11 0 Z','#40b8ff99','#cefaff',2)
     shape('M0 -122 L-15 -54 L0 -18 Z','#c9fcff')
     g.restore()
   }
 }else if(f==='vine'){
   for(let i=0;i<3;i++){
     const pts=[]
     for(let j=0;j<34;j++){
       const a=i*2.1+j*.19+p*3,X=Math.cos(a)*43,Y=48-j*3+Math.sin(a)*10
       pts.push([X,Y])
       if(j%7===0)line([[X,Y],[X+14,Y-16],[X+4,Y-12],[X,Y]],3,'#aeef51')
     }
     line(pts,4,'#38ad65')
   }
 }else if(f==='spin'){
   for(let i=0;i<6;i++){
     g.rotate(tau/6);g.save();g.rotate(p*6)
     shape('M0 -48 Q43 -49 69 -12 Q49 -29 0 -34 Z','#9960ff','#fff',1.5)
     g.restore()
   }
 }
 g.restore()
}
function castLight(h,p,c){
 if(p>=1)return
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=Math.sin(Math.PI*Math.sqrt(p))
 seal(h.x,h.y,76,p*1.45,c)
 glow(h.x+24,h.y-57,72,c)
 for(let i=0;i<13;i++)star(h.x+Math.sin(i*47+p)*62,h.y-((i*19+p*104)%124),3+i%6,c,p)
 g.restore()
}
function impact(x,y,p,c){
 glow(x,y,61,c,.36)
 star(x,y,26*(1-p),c+'bd',.25)
 for(let i=0;i<(reduceMotion.matches?6:18);i++){
   const a=i*2.4,r=(42+i%7*10)*Math.sqrt(p),dx=Math.cos(a),dy=Math.sin(a)
   line([[x+dx*r,y+dy*r+p*p*25],[x+dx*r*.78,y+dy*r*.78+p*p*25]],i%3+1,c)
 }
}
