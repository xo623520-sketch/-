const castNames=['殺生丸 · 男','殺生丸 · 女','奈洛','霜棘狼','赤蕈獠牙','亡冠禁衛','冥燼骨龍']
const heroes=new Image(),foes=new Image()
heroes.src='../assets/spirits.webp'
foes.src='../assets/beasts.webp'
const clips=[
 [5,5,500,1011],[498,4,484,1014],[989,5,545,1014],
 [150,27,650,372],[989,12,638,390],[104,414,724,459],[907,414,843,468]
]
function figure(g,id,x,y,height,now,moving=false){
 const [l,t,w,h]=clips[id],width=height*w/h,art=id<3?heroes:foes
 if(!art.naturalWidth)return
 g.save()
 g.translate(x,y);g.scale(height,height)
 g.fillStyle='#11122370';g.beginPath();g.ellipse(0,-.028,width/height*.43,.058,0,0,7);g.fill()
 if(id===2){
   const halo=g.createRadialGradient(0,-.51,.34,0,-.51,.62)
   halo.addColorStop(0,'#7d1eff10');halo.addColorStop(.88,'#a643f546');halo.addColorStop(1,'#7827d80a')
   g.fillStyle=halo;g.beginPath();g.arc(0,-.51,.6,0,7);g.fill()
   g.strokeStyle='#e09bffb8';g.lineWidth=.005;g.stroke()
   g.strokeStyle='#f0caffee';g.lineWidth=.009
   const a=now*.00065
   for(let k of [a,a+Math.PI]){g.beginPath();g.arc(0,-.51,.587,k,k+.52);g.stroke()}
 }
 if(!moving||!gait(g,id,true))g.drawImage(art,l,t,w,h,-width/height/2,-1,width/height,1)
 if(id===2){
   for(let i=0;i<15;i++){
     const phase=(i/15+now/3000)%1,dx=Math.sin(phase*5+i*11)*.32,dy=-phase*.24
     const puff=g.createRadialGradient(dx,dy,0,dx,dy,.105)
     puff.addColorStop(0,'#b444ff');puff.addColorStop(1,'#6e18af00')
     g.fillStyle=puff;g.globalAlpha=.42*Math.sin(Math.PI*phase);g.fillRect(dx-.11,dy-.11,.22,.22)
   }
 }
 g.restore()
}
