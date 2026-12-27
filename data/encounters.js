// 原畫座標。地表覆蓋層與怪物出生點共用同一份資料。
const paintedActors=[
 [704,145,10,'goblin'],[732,137,11,'rabbit'],[784,135,12,'rabbit'],[720,160,10,'goblin'],
 [669,176,13,'boar'],[757,172,12,'rabbit'],[721,187,11,'boar'],
 [471,255,10,'goblin'],[512,264,13,'rabbit'],[553,279,11,'goblin'],[484,305,10,'goblin'],
 [550,307,13,'boar'],[206,361,13,'boar'],[254,347,13,'rabbit'],[279,368,14,'rabbit']
]
let meadow
function terrainLayer(im){
 if(map.backdrop!=='sakura'||!im.naturalWidth)return im
 if(meadow)return meadow
 const c=meadow=document.createElement('canvas')
 c.width=im.naturalWidth;c.height=im.naturalHeight
 const g=c.getContext('2d'),sx=c.width/840,sy=c.height/400
 g.drawImage(im,0,0)
 const tile=document.createElement('canvas');tile.width=tile.height=112
 const b=tile.getContext('2d'),fade=b.createRadialGradient(56,56,33,56,56,56)
 fade.addColorStop(0,'white');fade.addColorStop(1,'transparent')
 for(const [x,y,r] of paintedActors){
   b.globalCompositeOperation='copy'
   b.drawImage(im,619*sx,165*sy,32*sx,29*sy,0,0,112,112)
   b.globalCompositeOperation='destination-in';b.fillStyle=fade;b.fillRect(0,0,112,112)
   const d=r*1.45
   g.drawImage(tile,(x-d)*sx,(y-d)*sy,2*d*sx,2*d*sy)
 }
 return c
}
function regionAccess(){
 const cells=[],seen=new Set()
 function add(x,y){
   const id=x+map.W*y
   if(seen.has(id)||!walkable(x,y))return
   seen.add(id);cells.push({x:(x+.5)*TILE,y:(y+.5)*TILE})
 }
 add(Math.floor(P.x/TILE),Math.floor(P.y/TILE))
 for(const p of cells){
   const x=Math.floor(p.x/TILE),y=Math.floor(p.y/TILE)
   add(x-1,y);add(x+1,y);add(x,y-1);add(x,y+1)
 }
 if(!cells.length)throw Error('找不到可通行區域')
 return cells
}
let access=[]
function available(x,y,gap=0){
 let nearest=null,best=Infinity
 for(const p of access){
   const d=(p.x-x)**2+(p.y-y)**2
   if(d>=best||gap&&map.gate&&dist(map.gate,p)<120||gap&&(dist(P,p)<gap||monsters.some(m=>m.deadT<=0&&dist(m,p)<gap)))continue
   best=d;nearest=p
 }
 return nearest||access[0]
}
function placeActors(){
 const tele=npcs.find(n=>n.kind==='tele')
 const upperRight=map.gate=available(map.W*TILE-70,108)
 Object.assign(tele,upperRight)
 for(const n of npcs)if(n!==tele)Object.assign(n,available(n.x,n.y))
 for(const m of monsters)if(dist(m,tele)<120){const p=randWalkPos();Object.assign(m,p,{home:{...p},tx:p.x,ty:p.y})}
 if(map.backdrop!=='sakura')return
 const assigned=new Set()
 for(const [x,y,,type] of paintedActors){
   const k=map.id==='pet'?(type==='boar'?'dog':type==='goblin'?'cat':'rabbit'):type
   let m=monsters.find(m=>m.type===k&&!assigned.has(m))
   if(!m){spawnMonster(k);m=monsters.at(-1)}
   const pos=available(x*TILE/10,y*TILE/10,84)
   Object.assign(m,pos,{home:{...pos},tx:pos.x,ty:pos.y})
   assigned.add(m)
 }
}
function monsterHit(wx,wy){
 let picked=null,best=Infinity
 for(const m of monsters){
   if(m.deadT>0||m.hp<=0)continue
   const h=monsterSizes[m.type]||72,img=m.isPlayerLike?null:getMonImg(m.type).img
   const width=img?.naturalHeight?h*monsterFrame(img).ratio:60
   const dx=wx-m.x,dy=wy-m.y+h*.52
   if(Math.abs(dx)>Math.max(33,width*.52+8)||dy< -h*.55-28||dy>h*.55+7)continue
   const d=Math.hypot(dx,dy)
   if(d<best){best=d;picked=m}
 }
 return picked
}
function clearRoute(a,b){
 const steps=Math.ceil(dist(a,b)/6)
 for(let i=1;i<=steps;i++)if(!canStand(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps))return false
 return true
}
function visitGate(){
 const npc=npcs.find(n=>n.kind==='tele')
 if(!P||!npc)return
 autoBattle=false;$('autoBtn').style.background=''
 target=null;pendingNpc=npc;P.path=findPath(P.x,P.y,npc.x,npc.y)
 msg('前往右上方傳送師')
}
function patrol(m,d,dt,speed){
 if(clearRoute(m,P))return moveEntity(m,(P.x-m.x)/d,(P.y-m.y)/d,dt,speed)
 if(!m.route?.length||performance.now()>m.repath){
   m.route=findPath(m.x,m.y,P.x,P.y);m.repath=performance.now()+650
 }
 while(m.route.length&&dist(m,m.route[0])<2)m.route.shift()
 const p=m.route[0]
 if(p){const l=dist(m,p);moveEntity(m,(p.x-m.x)/l,(p.y-m.y)/l,Math.min(dt,l/speed),speed)}
}

// 沿底圖街道、廣場、木橋中心線配置半徑。保護道路以外的屋頂及水岸。
function streetFloor(name,tiles){
 const roads={
 village:[[9,8,93,155,96,175,98],[9,245,100,407,98],[11,210,5,210,69],[12,210,123,210,196],
 [11,169,99,183,79,210,68,237,78,251,99,238,116,210,128,182,118,169,99],
 [6,93,98,128,121,134,138],[6,283,98,335,97,389,85]],
 city:[[8,118,106,169,75,208,69,242,89,235,110,199,132,150,117,118,106],
 [9,32,76,113,110],[6,159,43,188,70],[6,213,72,235,42],[9,236,89,325,123,375,89],[7,230,120,293,159,352,121],[8,287,157,326,176,380,144],[7,26,192,102,143,120,109]],
 elf:[[8,30,101,72,116,166,119,204,132,238,145,287,134,316,107,300,77,343,60,384,41],
 [10,199,125,220,97,243,91,271,96,292,118,266,144,232,146],
 [7,287,136,324,139,372,166],[7,167,117,170,86,195,87],[6,215,146,228,183]]
 }[name]
 if(!roads)return
 for(let j=1;j<39;j++)for(let i=1;i<83;i++){
   const x=i*5+2.5,y=j*5+2.5
   const valid=roads.some(row=>{
     for(let k=1;k+3<row.length;k+=2){
       const dx=row[k+2]-row[k],dy=row[k+3]-row[k+1],u=x-row[k],v=y-row[k+1]
       const t=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy)))
       if(Math.hypot(u-t*dx,v-t*dy)<=row[0])return true
     }
     return false
   })
   tiles[j][i]=valid?(tiles[j][i]==='bridge'?'bridge':'road'):'block'
 }
}

function separateActors(dt){
 const live=monsters.filter(m=>m.deadT<=0&&!m.isPlayerLike&&dist(m,P)<160)
 for(const m of live){
   for(const other of [P,...live]){
     if(m===other)continue
     const d=dist(m,other),limit=other===P?46:38
     if(d>=limit)continue
     const step=Math.min(limit-d,dt*85)
     const x=m.x+(d?(m.x-other.x)/d:1)*step,y=m.y+(d?(m.y-other.y)/d:0)*step
     if(canStand(x,y))Object.assign(m,{x,y})
   }
 }
}
