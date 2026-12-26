// 每區指定主景、左右配景、植被與岩石。座標以營地為原點。
const plans=`草 1 4 2 4 8
港 2 1 3 4 8
城 1 2 4 4 8
沙 1 7 2 7 8
城 14 1 0 4 8
城 3 2 1 5 9
草 1 4 1 4 8
冰 1 6 9 6 8
櫻 3 5 1 5 8
城 0 2 3 5 8
櫻 2 9 5 5 9
暗 13 12 11 8 13
城 0 4 1 4 8
沙 0 7 11 7 8
城 0 1 2 5 8
港 0 3 5 5 9
城 0 14 14 4 9
冰 0 6 6 6 9
櫻 5 14 4 5 9
暗 13 8 9 8 13
火 10 13 10 10 8
冰 9 6 9 6 9
冰 6 9 8 6 8
草 11 9 4 4 9
草 4 5 14 4 8
暗 11 8 12 8 9
暗 13 11 8 8 10
櫻 9 5 3 5 9
暗 11 13 11 8 13
沙 11 13 7 7 8
沙 3 7 7 7 9
暗 12 11 13 8 13
櫻 1 5 2 5 8
草 2 1 4 4 8
暗 13 9 13 8 9
暗 9 9 8 9 8
冰 12 9 6 6 9
暗 12 12 9 9 11
港 9 11 9 8 9
暗 11 8 13 8 11
暗 12 13 8 11 8
火 12 10 11 10 13
暗 13 12 9 9 13
冰 14 6 9 6 9
城 14 3 4 4 8
港 1 2 4 4 8
港 2 7 1 7 8
火 1 10 2 8 10
草 2 4 1 4 8
草 11 4 3 4 8
沙 11 7 13 7 8
城 11 14 0 5 8`.split('\n').map(s=>s.split(' ').map((v,i)=>i?+v:v))
const artwork=typeof module!=='undefined'?require('./scenes.js'):{scenes,sceneFloor}
const N=81,C=40,at=(x,y)=>y*N+x
function terrain(id,a=0,b=0,interior=true){
 let seed=(931+id*4597+Math.imul(a,1597334677)+Math.imul(b,3812015801))>>>0
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const [theme,main,left,right,tree,rock]=plans[id]
 const cells=new Uint8Array(N*N),objects=[],road=[]
 const river=[],width=theme==='港'?9:theme==='冰'?7:6
 const vertical=id%3===1
 for(let j=0;j<N;j++){
   road[j]=C+Math.round(Math.sin((j-C)/9)*(2+id%5))
   river[j]=C-(id%2?width-1:0)+(id%2?-1:1)*(14+Math.round(3*Math.sin((j-C)/7+id)))
 }
 river[0]=river[1]=river[N-2]=river[N-1]=C-(id%2?width-1:0)+(id%2?-14:14)
 for(const j of [C-22,C,C+22])for(let t=-2;t<=2;t++)river[j+t]=river[j]
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const p=at(x,y),v=vertical?y:x,w=vertical?x:y
   const bridge=Math.abs(v-C)<=1||Math.abs(Math.abs(v-C)-22)<=1
   const bank=river[v]
   const dx=x-C,dy=y-C,r=Math.hypot(dx,dy)
   const avenue=Math.abs(x-road[y])<=2,lane=Math.abs(dy-Math.round(Math.sin(dx/6)*(id%5)))<=1
   const layouts=[
     avenue||lane, Math.abs(dx-dy*.46)<2||Math.abs(dy+dx*.54)<1.8,
     Math.abs(r-9)<1.6||lane,avenue||Math.abs(dy-6)<1.6,
     Math.abs(dx)<2||Math.abs(dy)<2||Math.abs(r-12)<2,
     Math.abs(dx-6*Math.sin(dy/6))<2,Math.abs(dy-dx*.62)<2||Math.abs(dx+dy*.74)<2,
     lane||Math.abs(Math.abs(dx)-7)<1.7
   ]
   if(layouts[(id+Math.abs(a*3+b*7))%8]||r<(id%3+4))cells[p]=1
   if(w>=bank&&w<bank+width)cells[p]=bridge?3:2
   if(offset(a)+x<0||offset(b)+y<0||offset(a)+x>=SIDE||offset(b)+y>=SIDE)cells[p]=4
 }
 function prop(k,x,y,r,landmark=false){
   for(let j=y-r-1;j<=y+r+1;j++)for(let i=x-r-1;i<=x+r+1;i++){
     if(i<1||j<1||i>=N-1||j>=N-1||cells[at(i,j)]>1||(!landmark&&cells[at(i,j)]===1)||Math.hypot(i-C,j-C)<2)return
   }
   for(let j=y-r;j<=y+r;j++)for(let i=x-r;i<=x+r;i++)cells[at(i,j)]=5
   objects.push({x,y,r,k,landmark})
 }
 if(!a&&!b){
 prop(main,C,C-6,main===0?3:2,true)
 prop(left,C-7,C-3+id%4,2,true);prop(right,C+7,C-id%4,2,true)
 prop(tree,C-6+id%3,C+5+id%2,1,true);prop(rock,C+6-id%3,C+6-id%2,1,true)
 }
 for(let i=0;i<520;i++){
   const k=i<10?[main,left,right][i%3]:rand()<.59?tree:rock
   prop(k,4+Math.floor(rand()*73),4+Math.floor(rand()*73),i<10?2:rand()<.36?0:1)
 }
 const spec=interior&&!a&&!b&&artwork.scenes[id]
 const scene=spec?artwork.sceneFloor(spec,cells,N,C,at):null
 if(scene)objects.length=0
 const open=p=>cells[p]===0||cells[p]===1||cells[p]===3
 function legal(p,q){
   if(!open(p)||!open(q))return false
   const dx=q%N-p%N,dy=Math.floor(q/N)-Math.floor(p/N)
   return Math.max(Math.abs(dx),Math.abs(dy))===1&&open(p+dx)&&open(p+dy*N)
 }
 function search(p){
   const prev=new Int32Array(N*N).fill(-1),queue=[p]
   prev[p]=p
   for(let i=0;i<queue.length;i++){
     const a=queue[i]
     for(let d of [1,-1,N,-N,N+1,N-1,1-N,-1-N]){
       const b=a+d
       if(prev[b]===-1&&legal(a,b)){prev[b]=a;queue.push(b)}
     }
   }
   return {prev,queue}
 }
 const start=at(C,C),reachable=search(start)
 if(open(start))for(let p=0;p<cells.length;p++)if(open(p)&&reachable.prev[p]<0)cells[p]=4
 function route(p,q){
   if(!open(p)||!open(q))return []
   const {prev}=search(p),result=[]
   if(prev[q]<0)return []
   while(q!==p){result.push(q);q=prev[q]}
   return result.reverse()
 }
 return {scene,river,width,cells,theme,objects,vertical,open,legal,search,route,start}
}

// 全區使用線性索引。分區中心以 81 格為間距，邊緣分區依實際邊界裁切。
const SIDE=32767,MID=(SIDE-1)/2,globalAt=(x,y)=>y*SIDE+x
const block=x=>Math.floor((x-MID+C)/N),offset=k=>MID-C+k*N
function realm(id){
 const cache=new Map()
 function chunk(a,b){
   const key=a+','+b
   if(!cache.has(key)){
     if(cache.size>=25)cache.delete(cache.keys().next().value)
     cache.set(key,terrain(id,a,b))
   }
   return cache.get(key)
 }
 function open(x,y){
   if(x<0||y<0||x>=SIDE||y>=SIDE)return false
   const a=block(x),b=block(y)
   return chunk(a,b).open(at(x-offset(a),y-offset(b)))
 }
 function legal(p,q){
   const x=p%SIDE,y=Math.floor(p/SIDE),u=q%SIDE,v=Math.floor(q/SIDE)
   return Math.max(Math.abs(u-x),Math.abs(v-y))===1&&open(x,y)&&open(u,v)&&open(u,y)&&open(x,v)
 }
 // 點地導航只搜尋周圍區塊，避免建立十億格的陣列。
 function route(p,q){
   const x=p%SIDE,y=Math.floor(p/SIDE),u=q%SIDE,v=Math.floor(q/SIDE)
   if(!open(u,v)||Math.max(Math.abs(u-x),Math.abs(v-y))>N)return []
   const prev=new Map([[p,p]]),queue=[p]
   for(let i=0;i<queue.length&&!prev.has(q);i++){
     const a=queue[i]
     for(let d of [1,-1,SIDE,-SIDE,SIDE+1,SIDE-1,1-SIDE,-1-SIDE]){
       const b=a+d
       if(prev.has(b)||Math.abs(b%SIDE-x)>N||Math.abs(Math.floor(b/SIDE)-y)>N||!legal(a,b))continue
       prev.set(b,a);queue.push(b)
     }
   }
   const path=[]
   if(prev.has(q))while(q!==p){path.push(q);q=prev.get(q)}
   return path.reverse()
 }
 return {id,cache,chunk,open,legal,route,start:globalAt(MID,MID)}
}
if(typeof module!=='undefined')module.exports={terrain,N,C,at,plans,realm,SIDE,MID,globalAt,block,offset}
