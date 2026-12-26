// 櫻花林及寵物區共用原畫，以 840 × 400 為校對座標。
function sakuraFloor(tiles){
 const paths=rows=>rows
 const land=paths([
 [51,271,134,286,220,282,316,237,363,204,305,198,307,154,387,174,436,193,459,215,371,254,292,311,237,326,159,329,85,312],
 [148,309,245,314,284,332,320,397,154,396,139,365],
 [377,99,425,98,551,132,618,147,677,128,740,146,771,172,728,202,646,212,589,206,501,169,430,155],
 [425,281,473,243,556,249,626,286,606,323,547,348,498,335,444,318],
 [220,272,272,225,303,220,324,241,290,274],
 [623,348,669,343,705,384,685,392,627,372]
 ])
 const water=paths([
 [90,0,189,0,221,78,356,134,468,167,535,207,624,223,746,278,719,309,602,258,500,230,402,198,296,145,129,91],
 [275,314,339,305,386,336,362,400,315,400]
 ])
 const bridges=paths([
 [409,195,483,145,522,162,448,215],
 [548,242,593,209,613,215,566,251],
 [559,339,630,311,672,340,603,373]
 ])
 const inPath=(list,x,y)=>list.some(p=>{
   let inside=false
   for(let a=0,b=p.length-2;a<p.length;b=a,a+=2){
     if((p[a+1]>y)!==(p[b+1]>y)&&x<(p[b]-p[a])*(y-p[a+1])/(p[b+1]-p[a+1])+p[a])inside=!inside
   }
   return inside
 })
 for(let j=1;j<39;j++)for(let i=1;i<83;i++){
   const x=i*10+5,y=j*10+5
   tiles[j][i]=inPath(bridges,x,y)?'bridge':inPath(water,x,y)?'water':inPath(land,x,y)?'grass':'block'
 }
 // 只保留由傳送師所在道路能走到的區域，防止怪物生成在孤島。
 const queue=[[69,17]],seen=new Set(['69,17'])
 for(const [i,j] of queue)for(const [x,y] of [[i-1,j],[i+1,j],[i,j-1],[i,j+1]]){
   const k=x+','+y
   if(!seen.has(k)&&['grass','bridge'].includes(tiles[y]?.[x])){seen.add(k);queue.push([x,y])}
 }
 for(let j=1;j<39;j++)for(let i=1;i<83;i++)if(!seen.has(i+','+j)&&tiles[j][i]!=='water')tiles[j][i]='block'
}
const playBalance={gold:500000000,monsterXP:.3,respawn:30}
function starterFunds(player){
 if(!player.starterFunds){
   player.gold=Math.max(player.gold||0,playBalance.gold)
   player.starterFunds=true
 }
}
function reviveMonster(m,dt){
 m.respawn=Math.max(0,m.respawn-dt)
 m.deadT=Math.max(.0001,m.deadT-dt)
 if(m.respawn>0)return
 const pos=randWalkPos()
 Object.assign(m,{...pos,home:pos,hp:m.maxhp,deadT:0,state:'idle',moving:false,
   poisonUntil:0,poisonDps:0,stunUntil:0,atkCd:1,atkT:0,hurtT:0,tx:pos.x,ty:pos.y})
}
