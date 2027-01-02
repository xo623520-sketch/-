'use strict'
// 點地及近戰共用障礙檢查。路徑以半公尺採樣，終點保留實際點擊座標。
function clearSegment(a,b,free){
 const n=Math.ceil(a.distanceTo(b)/.12)
 for(let i=1;i<=n;i++)if(!free(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false
 return true
}
function streetRoute(a,b,free){
 if(!b||!free(b.x,b.z))return []
 if(clearSegment(a,b,free))return [b]
 const heap=[],cost=new Map()
 function push(node){
  let i=heap.length
  while(i>0&&heap[(i-1)>>1].f>node.f){heap[i]=heap[(i-1)>>1];i=(i-1)>>1}
  heap[i]=node
 }
 function pop(){
  const first=heap[0],last=heap.pop()
  if(heap.length){
   let i=0
   while(2*i+1<heap.length){
    let j=2*i+1
    if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++
    if(heap[j].f>=last.f)break
    heap[i]=heap[j];i=j
   }
   heap[i]=last
  }
  return first
 }
 push({p:a.clone(),g:0,f:0,key:0});cost.set(0,0)
 for(let i=0;heap.length&&i<42000;i++){
  const item=pop(),p=item.p
  if(cost.get(item.key)<item.g)continue
  if(p.distanceTo(b)<.92&&clearSegment(p,b,free)){
   const steps=[b]
   for(let n=item;n.prev;n=n.prev)steps.unshift(n.p)
   return steps
  }
  for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
   if(!x&&!z)continue
   const key=item.key+x*4096+z,g=item.g+.6*Math.hypot(x,z)
   if((cost.get(key)??Infinity)<=g+.0001)continue
   const q=new THREE.Vector3(p.x+x*.6,0,p.z+z*.6)
   if(!free(q.x,q.z)||!clearSegment(p,q,free))continue
   cost.set(key,g);push({p:q,g,key,f:g+q.distanceTo(b)*1.15,prev:item})
  }
 }
 return []
}
// 以目標至鏡頭的掃掠範圍避開柱體。貼近障礙時升高俯角，保留全身構圖。
// look 大於 0 時視線往角色前方抬高，讓大型首領整尊入鏡。
function orbitView(camera,p,solids,yaw,pitch,radius,look=0){
 const dx=Math.sin(yaw),dz=Math.cos(yaw),focus=1.18+.59*Math.min(1,Math.max(0,(9-radius)/3))
 let run=radius*Math.cos(pitch),rise=radius*Math.sin(pitch)
 const open=!look // 副本維持原本避柱；村莊與野外不因燈柱、樹幹拉近，也不拉到俯看地板。
 for(let d=.12;d<=run+.12;d+=.12){
  if(solids.some(b=>!b.low&&!(open&&b.w<1&&b.d<1)&&Math.abs(p.x+dx*d-b.x)<b.w+.62&&Math.abs(p.z+dz*d-b.z)<b.d+.62&&focus+d*rise/run<Math.max(8,b.high||8))){
   if(open){run=Math.min(run,Math.max(3.6,d-.2));rise=Math.min(rise,Math.max(1.2,run*.7))}
   else{run=Math.max(.03,d-.2);rise=Math.max(rise,Math.sqrt(Math.max(0,5.3**2-run**2)))}
   look=0 // 鏡頭被柱子拉近時看回角色，避免角色出鏡
   break
  }
 }
 camera.position.set(p.x+dx*run,focus+rise,p.z+dz*run)
 camera.lookAt(p.x-dx*look,focus+look*.6,p.z-dz*look);camera.updateMatrixWorld()
}
