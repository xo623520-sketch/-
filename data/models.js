'use strict'
// 立體模型載入：assets/models 內的資料轉成網格與材質，同名只建一次。
window.starModel=(()=>{
 const T=THREE,models={}
 function model(name){
  if(models[name])return models[name]
  const m=window.StarModels?.[name]
  if(!m)return null
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes(m.p).buffer),3))
  g.setAttribute('normal',new T.BufferAttribute(new Int8Array(bytes(m.n).buffer),3,true))
  g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(bytes(m.u).buffer),2,true))
  g.setIndex(new T.BufferAttribute(new (m.w?Uint32Array:Uint16Array)(bytes(m.i).buffer),1))
  g.computeBoundingBox();g.computeBoundingSphere()
  const image=new Image(),map=new T.Texture(image)
  image.onload=()=>{map.needsUpdate=true};image.src='data:image/jpeg;base64,'+m.t
  map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const size=g.boundingBox.getSize(new T.Vector3())
  return models[name]={g,size,mat:new T.MeshStandardMaterial({map,roughness:.85,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.1})}
 }
 return model
})()
