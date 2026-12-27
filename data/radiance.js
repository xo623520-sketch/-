// 一次建立柔光貼圖，施法時只做合成，粒子依時間取樣。
const Radiance=(()=>{
 const lights=new Map(),turn=Math.PI*2
 function flare(g,x,y,w,h,c){
   if(!lights.has(c)){
     const tile=document.createElement('canvas');tile.width=tile.height=128
     const b=tile.getContext('2d'),v=b.createRadialGradient(64,64,0,64,64,64)
     v.addColorStop(0,'#fff');v.addColorStop(.07,c);v.addColorStop(.24,c+'80');v.addColorStop(1,c+'00')
     b.fillStyle=v;b.fillRect(0,0,128,128);lights.set(c,tile)
   }
   g.drawImage(lights.get(c),x-w,y-h,w*2,h*2)
 }
 function ring(g,r,h,c,w=1){
   g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.ellipse(0,0,r,h,0,0,turn);g.stroke()
 }
 function glyph(g,r,t,c,n){
   g.save();g.scale(1,.43);g.rotate(t)
   ring(g,r,r,c,2);ring(g,r*.92,r*.92,c+'90')
   for(let i=0;i<n;i++){
     g.rotate(turn/n);g.beginPath();g.moveTo(0,r);g.lineTo(7,r*.75);g.lineTo(0,r*.5);g.lineTo(-7,r*.75);g.closePath()
     g.strokeStyle=c;g.stroke()
     flare(g,0,r,9,16,c)
   }
   g.restore()
 }
 function light(e){
   const {t,c,type}=e
   const life=Math.min(1,t*8,(1.15+e.flight-t)*3)
   if(life<=0)return
   const g=ctx,{x,y}=Lens.point(e.tx,e.ty)
   g.save();g.globalAlpha=.38*life;g.fillStyle='#020522';g.fillRect(0,0,cv.width,cv.height)
   g.globalCompositeOperation='lighter'
   g.translate(x,y)
   flare(g,0,0,215,96,c)
   if(['rain','aoe','shield','heal','buff'].includes(type))glyph(g,45+Math.min(1,t*3)*90,t*.7,c,12)
   g.restore()
 }
 function draw(g,e,x,y,v){
   const {n,type,c,t,job}=e
   g.save()
   const charge=Math.min(1,t/.16)
   if(t<.46){
     g.globalAlpha*=Math.sin(t/.46*Math.PI)
     glyph(g,35+charge*20,-t*2,c,job==='royal'?5:8)
     for(let i=0;i<15;i++){
       const a=i*2.4+t*5,d=(1-charge)*55+12
       flare(g,Math.cos(a)*d,Math.sin(a)*d*.48-44*charge,5,11,c)
     }
   }
   g.restore()
   if(v<0&&t>.12){
     const f=Math.min(1,(t-.12)/(.03+e.flight))
     g.save();g.translate(x*f,y*f-37);g.rotate(Math.atan2(y,x))
     flare(g,-16,0,76,14,c)
     if(job==='elf'||job==='assassin'){
       for(const k of n==='連射'?[-1,0,1]:[0]){
         g.save();g.translate(0,k*13*Math.sin(f*Math.PI))
         g.fillStyle='#fff';g.beginPath();g.moveTo(18,0);g.lineTo(-1,-4);g.lineTo(-42,0);g.lineTo(-1,4);g.fill();g.restore()
       }
     }
     g.restore()
   }
   if(v<0)return
   g.save();g.translate(x,y-26);g.globalAlpha*=Math.max(0,1-v/1.1)
   const r=Math.sqrt(v)*145
   flare(g,0,0,150*(1-v/1.1),14,c)
   if(job==='royal'){
     if(/審判|墜落|流星/.test(n)){
       for(let i=0;i<(n==='星光審判'?1:9);i++){
         const u=i?Math.sin(i*5)*103:0,z=i?Math.cos(i*5)*48:0
         const q=v-i*.046;if(q<0||q>.64)continue
         g.save();g.translate(u,z);g.rotate(.13)
         flare(g,0,-116,27,370,'#ffb74d');flare(g,0,0,81,32,c)
         g.fillStyle='#fff4c9';g.fillRect(-2,-400,4,400);g.restore()
       }
     }else{
       for(let i=0;i<8;i++){
         const a=turn*i/8+v,d=22+v*55
         flare(g,Math.cos(a)*d,Math.sin(a)*d,11,28,c)
       }
     }
   }else if(job==='knight'){
     if(/地裂|重擊|火焰|騎士斬/.test(n)){
       for(let i=0;i<9;i++){
         g.save();g.scale(1,.48);g.rotate(i*2.4);g.beginPath();g.moveTo(0,0)
         for(let j=1;j<10;j++)g.lineTo(j*r*.12,Math.sin(i*8+j*4)*8)
         g.strokeStyle='#ff8428';g.lineWidth=6;g.stroke();g.strokeStyle='#ffefd2';g.lineWidth=1.5;g.stroke()
         g.restore()
       }
     }else{
       g.beginPath();g.moveTo(0,-55);g.lineTo(42,-39);g.quadraticCurveTo(44,19,0,42);g.quadraticCurveTo(-44,19,-42,-39);g.closePath()
       g.fillStyle=c+'32';g.fill();g.strokeStyle=c;g.lineWidth=3;g.stroke()
       flare(g,0,-10,15,72,c)
     }
   }else if(job==='elf'){
     for(let i=0;i<22;i++){
       g.save()
       const a=i*2.4+v*3
       g.translate(Math.cos(a)*r*.7,Math.sin(a)*r*.3-v*50)
       g.rotate(a+v*4);g.fillStyle=i%2?'#95e757':'#fff5ad'
       g.beginPath();g.moveTo(-8,0);g.quadraticCurveTo(0,-6,8,0);g.quadraticCurveTo(0,5,-8,0);g.fill();g.restore()
     }
   }else if(job==='assassin'){
     for(let i=0;i<5;i++){
       g.save();g.rotate(i*turn/5+v*5)
       g.translate(0,16+r*.38);g.fillStyle='#b58affae';g.strokeStyle='#f4ceff'
       g.beginPath();g.moveTo(-44,0);g.quadraticCurveTo(16,33,64,-22);g.quadraticCurveTo(14,10,-44,0);g.fill();g.stroke();g.restore()
     }
   }else if(job==='mage'){
     if(/火|隕石/.test(n)){
       for(let i=0;i<13;i++){
         const a=i*2.4,d=r*(.3+i%4*.18)
         flare(g,Math.cos(a)*d,Math.sin(a)*d*.46-55*v,33,64,'#ff6614')
       }
     }else if(n==='時空停滯'){
       ring(g,85,85,c,3)
       for(let i=0;i<12;i++){g.rotate(turn/12);g.fillStyle=c;g.fillRect(-1,-85,3,13)}
       g.rotate(Math.min(v,.22)*5);g.fillRect(0,-63,3,63);g.fillRect(0,0,44,3)
     }else{
       for(let i=0;i<12;i++){g.rotate(turn/12);flare(g,0,36+v*43,9,46,c)}
     }
   }else if(n==='冥道之門'){
     for(let i=0;i<48;i++){
       const q=(v*1.4+i*.618)%1,a=i*2.4+q*5,d=(1-q)*180
       flare(g,d*Math.cos(a),d*Math.sin(a)*.8,6,8,'#b26cff')
     }
   }else{
     for(let i=0;i<3;i++){
       const q=v-i*.1;if(q<0||q>.68)continue
       g.save();g.rotate(q*2+i*2.1);g.strokeStyle='#96eeff';g.lineWidth=3
       g.beginPath();g.arc(0,0,30+q*120,-1.7,.22);g.stroke()
       flare(g,30+q*120,0,27,21,c);g.restore()
     }
   }
   for(let i=0;i<18;i++){
     const a=i*2.4,u=r*Math.cos(a),z=r*Math.sin(a)*.5-110*v+100*v*v
     flare(g,u,z,4,7,c)
   }
   g.restore()
 }
 return {draw,light}
})()
