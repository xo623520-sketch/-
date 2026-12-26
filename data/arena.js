const by=id=>document.getElementById(id),canvas=by('battle'),g=canvas.getContext('2d')
const startSkin=Number(new URLSearchParams(location.search).get('skin')??0)
let job=[5,5,0,0,0,1,1,3,3,2,2][startSkin]??5,state,selected,auto,last=performance.now()
const tau=Math.PI*2,log=s=>by('log').textContent=s
function choice(parent,html,fn){
 const b=document.createElement('button')
 b.innerHTML=html;b.onclick=fn;by(parent).append(b);return b
}
schools.forEach((c,i)=>choice('classes',c.name,()=>{job=i;reset()}))
for(const n of new Set(levels))by('level').add(new Option('Lv.'+n,n))
by('level').value='40'
function reset(){
 const c=schools[job]
 state=duel(job,by('pvp').checked);selected=0;auto=false
 by('fight').textContent='交戰'
 document.body.style.setProperty('--accent',c.color)
 Array.from(by('classes').children).forEach((b,i)=>b.classList.toggle('on',job===i))
 by('passive').textContent='✦ 被動　'+c.passive+' · '+c.trait
 by('skills').replaceChildren()
 c.skills.forEach((s,i)=>{
   const b=choice('skills','<small>Lv.'+s.level+'</small>'+s.title,()=>{
     if(!state.hero.hp)return log('已倒下，請重置')
     if(s.key===9&&state.ally.hp)return log('隊友仍存活，先按「殘血演練」')
     if(!state.mobs[selected].hp)selected=Math.max(0,state.mobs.findIndex(m=>m.hp))
     if(!state.cast(i,selected,+by('level').value))return log('等待收招，或重置已擊倒的敵人')
     for(const el of by('skills').children)el.classList.toggle('on',el===b)
     log(s.title+'　·　'+s.desc)
   })
   b.title=s.desc;b.disabled=s.level>+by('level').value
 })
 by('rule').textContent=by('pvp').checked?'光鞭傷害 45% · 定身 1 秒':'演練不影響角色存檔'
 log('點選敵人和技能試招，按「交戰」開啟互攻')
}
by('fight').onclick=()=>{auto=!auto;state.fight(auto);by('fight').textContent=auto?'停戰':'交戰'}
by('hurt').onclick=()=>{reset();state.hero.hp=145;state.ally.hp=0;state.mobs[0].hp=98;log('隊友倒下 · 敵我殘血')}
by('reset').onclick=by('level').onchange=by('pvp').onchange=reset
by('exit').onclick=()=>{if(parent!==window)parent.postMessage('exitArena','*');else location.href='../index.html'}
canvas.onclick=e=>{
 const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*640/r.width,y=(e.clientY-r.top)*400/r.height
 const i=state.mobs.findIndex(m=>m.hp&&Math.hypot(m.x-x,m.y-32-y)<66)
 if(i>=0){selected=i;log('鎖定　'+state.mobs[i].name)}
}
function line(points,w,color){
 g.beginPath();for(const [x,y] of points)g.lineTo(x,y)
 g.strokeStyle=color;g.lineWidth=w;g.stroke()
}
function ring(x,y,r,h,w,color,from=0,to=tau){
 g.beginPath();g.ellipse(x,y,r,h,0,from,to);g.strokeStyle=color;g.lineWidth=w;g.stroke()
}
function label(str,x,y,color,size=17){
 g.textAlign='center';g.font='bold '+size+'px system-ui';g.lineWidth=4;g.strokeStyle='#060c19'
 g.strokeText(str,x,y);g.fillStyle=color;g.fillText(str,x,y)
}
function fx({a,b,fx:f,color:c,start,life,text}){
 const p=(state.time-start)/life,q=Math.min(1,p*2.4),x=b.x,y=b.y-37
 g.save();g.globalAlpha=Math.min(1,3*(1-p))
 if(f==='label'){label(text,x,Math.max(22,y-72-37*p),c,22);g.restore();return}
 g.globalCompositeOperation='lighter';g.shadowBlur=['moon','dragon','beam','whip','fire','chain','orb','knife'].includes(f)?9:0;g.shadowColor=c
 const X=a.x+(x-a.x)*q,Y=a.y-42+(y-a.y+42)*q
 if(f==='dragon')dragon(a,b,p)
 else if(f==='vortex')abyss(x,y,p)
 else if(f==='burst')impact(x,y,p,c)
 else if(['moon','nova','guard','ice','spin','vine'].includes(f))jewel(f,f==='moon'?X:x,f==='moon'?Y:y,p,c)
 else if(['aura','heal','pulse','clock','curse'].includes(f)){
   glow(x,y,88,c)
   seal(x,y+40,64,p*2,c)
   const r=f==='pulse'?15+p*110:52
   g.translate(x,y);g.rotate(p*3)
   ring(0,0,r,r,3,c)
   for(let i=0;i<12;i++){
     g.rotate(tau/12)
     line([[0,r-8],[0,r+5]],2,c)
     if(f==='heal')line([[-6,r-2],[6,r-2]],2,c)
     if(f==='clock'&&i%6===1)line([[0,0],[0,r*.8]],3,c)
     if(f==='aura')ring(0,0,r*.8,r*.62,3,c,0,.45)
   }
 }else if(['beam','rain','arrows','snow','meteor','mist','bind'].includes(f)){
   if(f==='beam'){
     glow(x,y,113,c);star(x,y,79,'#fff')
     seal(x,y+32,75,p,c)
     for(const i of [-1,1])line([[x+i*24,0],[x+i*6,y]],4,c)
   }
   if(f==='meteor'||f==='rain'||f==='snow')glow(x,y,96,c,.32)
   const n=f==='beam'?1:f==='meteor'?3:20
   for(let i=0;i<n;i++){
     const d=(i*2.4),v=(p+i*.19)%1,u=x+Math.cos(d)*i*3
     if(f==='mist')ring(u,y+30-90*v,18,12,9,c+'65')
     else if(f==='bind')line([[u,y+38],[u+Math.sin(d)*12,y+15],[u-8,y+36-q*90]],3,c)
     else if(f==='arrows'){
       const end=y-200+v*280
       line([[u+23,end-46],[u,end],[u+9,end-4]],2,c)
     }
     else if(f==='beam')line([[x,-10],[x,y+25]],15,c)
     else line([[u+24,y-245+v*280],[u,y-200+v*280]],f==='meteor'?17:f==='snow'?4:2,c)
   }
 }else if(['chain','whip','crack'].includes(f)){
   const pts=[]
   for(let i=0;i<=30;i++){
     const k=i/30
     pts.push([a.x+(x-a.x)*k,a.y-40+(y-a.y+40)*k+(f==='crack'?36:0)+Math.sin(k*Math.PI)*Math.sin(i*(f==='chain'||f==='crack'?2.7:.46)+p*18)*22])
   }
   line(pts,15,c+'52')
   line(pts,5,c)
   if(f==='crack')for(let i=4;i<30;i+=5){
     const [u,v]=pts[i]
     line([[u,v],[u+12,v-34],[u+19,v-21],[u+30,v-61]],3,'#ff813b')
   };line(pts,2,'white')
 }else if(['cut','claw','stab','bash'].includes(f)){
   g.translate(x,y);g.rotate(-.9+p*2)
   if(f==='bash')ring(-26,0,24,38,10,c)
   else if(f==='stab')line([[-115,0],[32,0]],5,c)
   else for(let i=0;i<(f==='claw'?3:1);i++){
     ring(-18+i*12,0,60,63,7,c,-1.4,1.4)
     ring(-18+i*12,0,64,65,2,'#fff',-1.2,1.2)
   }
 }else{
   g.translate(X,Y);g.rotate(Math.atan2(y-a.y+42,x-a.x))
   glow(0,0,45,c)
   if(f==='fire'||f==='orb')for(let i=0;i<9;i++)star(-i*9,Math.sin(i+p*18)*11,10-i,c,p)
   if(f==='knife')shape('M-42 0 L-23 -10 L13 0 L-23 10 Z',c,'#fff')
   line([[-62,0],[0,0]],5,c)
   if(['fire','orb','venom'].includes(f))ring(0,0,11,11,12,c)
   else line([[-14,-6],[0,0],[-14,6]],4,'#fff')
 }
 g.restore()
}
function draw(now){
 state.tick(Math.min(.08,(now-last)/1000));last=now
 g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,640,400)
 const h=state.hero,w=state.windup,p=w?(state.time-w.start)/.9:2
 if(p<1)castLight(h,p,schools[job].color)
 const bars=[]
 const packed=state.mobs.every(m=>Math.abs(m.x-463)<45&&Math.abs(m.y-235)<30)
 for(const [i,u] of state.units.entries()){
   let x=u.x,y=u.y
   const action=i===0&&p<1
   if(action&&[10,12,13,16,40,42,43,46,49,50,51].includes(w.key)){
     const t=Math.min(1,p*3,(1-p)*3)
     x+=(w.target.x+(w.key===42?52:-58)-x)*t;y+=(w.target.y-y)*t
   }
   g.save();g.globalAlpha=u.hp?state.has(u,'隱匿')?.3:1:.25
   if(i===selected+2)ring(x,y,54,14,3,'#ffce63')
   if(i>=2)figure(g,i+1,x,y,68,now)
   else{
     g.translate(x,y);g.scale(102,102)
     if(!i&&job===4)g.filter='hue-rotate(265deg) brightness(.73)'
     strideState.row=2;strideState.phase=action?p*6:0
     if(action&&w.key===42)g.scale(-1,1)
     if(action)g.rotate(Math.sin(p*tau)*.13)
     const id=i?8:schools[job].id+Number(job!==4&&[1,4,6,8,10].includes(startSkin))
     if(state.has(u,'分身')||action&&w.key===39){
       g.save();g.translate(-.5,-.14);g.globalAlpha=.5;gait(g,id,action);g.restore()
     }
     gait(g,id,action)
   }
   g.restore()
   if(u.shield>0)ring(x,y-50,51,63,2,'#95ceff')
   bars.push(()=>{
   const bar=i>=2?'#ff8e76':'#79efbf'
   const grouped=packed&&i>=2
   const bx=grouped?460+(i-3)*114:x
   const top=grouped?66:y-(i<2?114:80)
   g.fillStyle='#09111d';g.fillRect(bx-48,top,96,8);g.fillStyle=bar;g.fillRect(bx-48,top,96*u.hp/u.max,7)
   label(u.hp?u.name.split('・')[0]+' '+u.hp:'倒下',bx,top-5,'white',15)
   const tags=Object.keys(u.status).filter(k=>state.has(u,k))
   if(u.shield>0){tags.push('盾'+Math.ceil(u.shield))}
   if(tags.length)label(tags.join(' '),bx,y+22,'#ffdfa2',15)
   })
 }
 label('MP '+Math.floor(h.mp),52,28,'#b5ddff')
 for(const e of state.effects)if(e.fx!=='label')fx(e)
 for(const paint of bars)paint()
 for(const e of state.effects)if(e.fx==='label'){
   const i=packed?state.mobs.findIndex(m=>m.x===e.b.x&&m.y===e.b.y):-1
   fx(i<0?e:{...e,b:{x:460+(i-1)*114,y:142}})
 }
 requestAnimationFrame(draw)
}
reset()
Promise.all([...sheets,foes].map(img=>img.decode())).then(()=>requestAnimationFrame(draw)).catch(()=>log('圖集載入失敗，請重新整理'))
