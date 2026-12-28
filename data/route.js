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
 const queue=[{p:a.clone(),prev:null}],seen=new Set()
 for(let i=0;i<queue.length&&i<6800;i++){
  const item=queue[i],p=item.p
  if(p.distanceTo(b)<.85&&clearSegment(p,b,free)){
   const steps=[b]
   for(let node=item;node.prev;node=node.prev)steps.unshift(node.p)
   return steps
  }
  for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
   const q=new THREE.Vector3(p.x+x*.5,0,p.z+z*.5),key=Math.round(q.x*2)*256+Math.round(q.z*2)
   if(seen.has(key)||!free(q.x,q.z)||!clearSegment(p,q,free))continue
   seen.add(key);queue.push({p:q,prev:item})
  }
 }
 return []
}
// 以目標至鏡頭的掃掠範圍避開柱體。貼近障礙時升高俯角，保留全身構圖。
function orbitView(camera,p,solids,yaw,pitch,radius){
 const dx=Math.sin(yaw),dz=Math.cos(yaw),focus=1.18
 let run=radius*Math.cos(pitch),rise=radius*Math.sin(pitch)
 for(let d=.12;d<=run+.12;d+=.12){
  if(solids.some(b=>!b.low&&Math.abs(p.x+dx*d-b.x)<b.w+.24&&Math.abs(p.z+dz*d-b.z)<b.d+.24&&focus+d*rise/run<(b.high||8))){
   run=Math.max(.03,d-.2)
   rise=Math.max(rise,Math.sqrt(Math.max(0,5.3**2-run**2)))
   break
  }
 }
 camera.position.set(p.x+dx*run,focus+rise,p.z+dz*run)
 camera.lookAt(p.x,focus,p.z);camera.updateMatrixWorld()
}
