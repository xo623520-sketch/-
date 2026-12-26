const assert=require('node:assert/strict')
const {terrain,N,C,at,plans}=require('../data/terrain')
const layouts=new Set()
let steps=0,blocked=0
assert.equal(plans.length,52)
for(let i=0;i<52;i++){
 const {scene,cells,open,legal,start,route,objects,search}=terrain(i)
 layouts.add(cells.join(''))
 assert(open(start))
 if(scene){
   const {queue}=search(start)
   assert(queue.length>130)
   assert(queue.some(p=>p%N===0)&&queue.some(p=>p%N===N-1))
   assert(!open(at(C,C-22)))
   const points=i===0?[[11,30],[70,30],[54,60],[13,50]]:i===14?[[40,22],[41,73],[16,53],[62,55]]:[[40,25],[40,74]]
   for(let [x,y] of points)assert(route(start,at(x,y)).length>5)
   if(i===14)assert(!open(at(C,54)))
   if(i===0)assert(!open(at(C,47)))
   console.log(scene.spec.name,queue.length)
   continue
 }
 assert.equal(objects.filter(o=>o.landmark).length,5)
 const {queue}=search(start)
 assert(queue.length>2500)
 assert.equal(queue.length,cells.filter((_,p)=>open(p)).length)
 for(const o of objects)for(let x=-o.r;x<=o.r;x++)for(let y=-o.r;y<=o.r;y++)assert(!open(at(o.x+x,o.y+y)))
 for(const p of queue){
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
     const q=p+dx+dy*N
     if(!open(q)||!open(p+dx)||!open(p+dy*N)){assert(!legal(p,q));blocked++}
   }
 }
 const bridge=cells.indexOf(3)
 assert(bridge>0)
 for(const target of [bridge,queue.at(-1),queue[Math.floor(queue.length/2)]]){
   let p=start
   for(const q of route(start,target)){assert(legal(p,q));p=q;steps++}
   assert.equal(p,target)
 }
 assert.equal(route(start,cells.indexOf(2)).length,0)
}
assert.equal(layouts.size,52)
console.log('52 區通行驗證通過', {steps,blocked})

const {realm,MID,SIDE,globalAt,offset,block}=require('../data/terrain')
assert.equal(SIDE,32767)
let crossings=0
for(let i=0;i<52;i++){
 const w=realm(i)
 for(const dx of [-1,1])for(const dy of [-1,1]){
   const x=MID+dx*41,y=MID+dy*41
   let p=w.start
   for(const q of w.route(p,globalAt(x,y))){assert(w.legal(p,q));p=q}
   assert.equal(p,globalAt(x,y))
   crossings++
 }
 for(const limit of [0,SIDE-1]){
   const out=limit===0?-1:SIDE
   assert(!w.open(out,MID)&&!w.open(MID,out))
   assert(!w.legal(globalAt(limit,MID),globalAt(out,MID)))
   for(let j of [0,MID,SIDE-1]){
     assert.equal(w.open(limit,j),w.chunk(block(limit),block(j)).open(at(limit-offset(block(limit)),j-offset(block(j)))))
   }
 }
 const check=w.chunk(7,9).cells
 for(let j=0;j<26;j++)w.chunk(j,-3)
 assert.deepEqual(w.chunk(7,9).cells,check)
 assert(w.cache.size<=25)
}
console.log('52 張大地圖邊界、分區重載及跨區路線通過',crossings)
