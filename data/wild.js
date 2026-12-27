'use strict'
function wildZone(boss){
 const T=THREE,zone=new T.Group(),solids=[],batch=new Map()
 let seed=328
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function put(kind,c,x,y,z,w,h,d,ry=0,rz=0){
  if(!batch.has(kind))batch.set(kind,[])
  batch.get(kind).push({c,x,y,z,w,h,d,ry,rz})
 }
 put('box',boss?0x302d42:0x627740,0,-.24,0,55,.45,55)
 for(let i=0;i<900;i++){
  const a=rand()*6.283,r=rand()*21,x=Math.cos(a)*r,z=Math.sin(a)*r
  if(boss||r<3||Math.abs(x)<2)continue
  put('rock',i%6?0x8caa4f:0xff9fba,x,.04,z,.11,.11+rand()*.19,.1,a)
 }
 for(let i=0;i<48;i++){
  const a=i*Math.PI/24,x=Math.sin(a),z=Math.cos(a),r=14+rand()*7
  put('rock',boss?0x474662:0x58717a,25*x,-.2,25*z,4,4+rand()*10,5,a)
  if(boss){
   put('box',0x70627b,x*11,.11,z*11,1.4,.26,1.5,a)
   if(i%4===0){
    put('pillar',0x454052,x*11,3,z*11,.78,6,.78,a)
    for(let k=0;k<4;k++)put('pillar',k%2?0x987655:0x39394a,x*11,1+k*1.34,z*11,.81-k*.036,.12,.81-k*.036)
    for(const y of [.45,5.8])put('pillar',0xb88555,x*11,y,z*11,1.15,.54,1.15)
    put('rock',0x52bcea,x*11,6.8,z*11,.42,1,.42)
    solids.push({x:x*11,z:z*11,w:.72,d:.72})
   }
  }else{
   put('pillar',0x583733,x*r,2.6,z*r,.4,5.3,.4,a,.18)
   for(let k=0;k<4;k++)put('pillar',0x573435,x*r+Math.sin(k*1.57),3.63,z*r+Math.cos(k*1.57),.18,3,.18,k*1.57,-.72)
   for(let j=0;j<12;j++)put('rock',[0xdd6695,0xffb0c7,0xf598af,0xffd3c7][j%4],x*r+rand()*4-2,4+rand()*3,z*r+rand()*4-2,1.8,1.56,1.84,rand()*4)
   solids.push({x:x*r,z:z*r,w:.57,d:.57})
  }
 }
 if(boss){
  for(let j=0;j<10;j++){
   const n=6+j*6,r=.55+j
   for(let i=0;i<n;i++){const a=i*6.283/n;put('box',j%3?0x52556a:0x716474,Math.sin(a)*r,.007,Math.cos(a)*r,6.24*r/n,.05,1,a)}
  }
 }else{
  for(let i=0;i<32;i++){
   const z=i-16,x=8+.6*Math.sin(z*.43)
   put('box',0x318d9b,x,.012,z,3,.07,1.05)
   for(const s of [-1,1])put('rock',0x6d7567,x+1.58*s,.03,z,.64,.34,.68,i)
   if(Math.abs(z)>1)solids.push({x,z,w:1.54,d:.53})
  }
  for(let i=0;i<16;i++)put('box',0x855242,5+i*.36,.11,0,.35,.17,3)
  for(let i=0;i<700;i++)put('rock',0xffbfcf,rand()*20-12,.019,rand()*24-12,.047,.012,.088,rand()*5)
 }
 for(const [k,arr] of batch){
  const geo=k==='box'?new T.BoxGeometry():k==='pillar'?new T.CylinderGeometry(.72,1,1,12):new T.DodecahedronGeometry(1)
  const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.74}),arr.length),o=new T.Object3D()
  arr.forEach(({c,x,y,z,w,h,d,ry,rz},i)=>{
   o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,ry,rz);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(c))
  })
  mesh.castShadow=mesh.receiveShadow=true;zone.add(mesh)
 }
 return {zone,solids}
}
