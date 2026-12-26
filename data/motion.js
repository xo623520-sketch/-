// 在原圖上依身體區域分配關節權重。快取每個姿勢，陰影與人物共用同一幀。
const Motion=(()=>{
 const warmed=new WeakSet()
 const cache=new WeakMap(),tau=Math.PI*2
 const clamp01=x=>Math.max(0,Math.min(1,x))
 function pose(img,job,view,phase,mode,progress){
   if(!img.complete||!img.naturalWidth)return img
   const frame=mode==='walk'?Math.floor(phase/tau*32)%32:Math.min(11,Math.floor(progress*12))
   let rig=cache.get(img)
   const H=136,W=Math.round(H*img.naturalWidth/img.naturalHeight),pad=24,width=W+2*pad,height=H+pad
   if(!rig){
     const src=document.createElement('canvas');src.width=width;src.height=height
     const c=src.getContext('2d',{willReadFrequently:true})
     c.drawImage(img,pad,pad,W,H)
     rig={pixels:new Uint32Array(c.getImageData(0,0,width,height).data.buffer),frames:new Map()}
     cache.set(img,rig)
   }
   const key=mode+view+frame
   if(rig.frames.has(key))return rig.frames.get(key)
   const out=document.createElement('canvas');out.width=width;out.height=height
   const dc=out.getContext('2d'),data=dc.createImageData(width,height)
   const walk=mode==='walk',a=frame*tau/32,side=view==='side',mid=side?.625:.5
   const t=frame/11,release=t<.25?-t*4:t<.42?-1+2*(t-.25)/.17:Math.cos((t-.42)/.58*Math.PI/2)
   const lift=Math.sin(Math.PI*Math.min(1,t*1.45)),robe=['royal','mage','elf','baiye'].includes(job)
   const stride=Math.sin(a),swing=Math.sin(a-.6)
   for(let y=0;y<height;y++){
     const v=(y-pad)/H,foot=clamp01((v-.63)/.33),hem=clamp01((v-.37)/.58)
     const arm=clamp01((v-.16)*6)*clamp01((.7-v)*5)
     for(let x=0;x<width;x++){
       const u=(x-pad)/W-mid,leg=Math.tanh(u*17),edge=clamp01((Math.abs(u)-.1)*4)
       let dx=0,dy=0
       if(walk){
         const support=Math.max(0,leg*Math.cos(a))
         const trailing=side?clamp01(-u*4):edge
         dx=foot*leg*stride*(side?12:3)*(robe?.68:1)+hem*trailing*swing*3
         dx-=arm*stride*(side?4:leg*3)
         dy=-foot*support*(side?8:10)+hem*trailing*Math.sin(a+v*4)*1.8
         dx+=Math.sin(a-.85)*(1-foot)*1.6
       }else{
         const reach=side?clamp01(.45+u*3):edge
         const hand=arm*reach
         dx=release*(1-foot)*6+hand*(job==='elf'?9:13)*release
         dy=(1-foot)*(t<.3?t*12:3*(1-t))-hand*lift*(mode==='cast'?17:10)
         dx-=hem*edge*lift*5
         dy-=lift*clamp01((1-v)*2)*(job==='mage'?4:1)
       }
       const sx=x-dx,sy=y-dy,xx=Math.floor(sx),yy=Math.floor(sy)
       if(xx<0||xx+1>=width||yy<0||yy+1>=height)continue
       const index=yy*width+xx,px=rig.pixels
       const u0=px[index],u1=px[index+1],v0=px[index+width],v1=px[index+width+1]
       if(!(u0|u1|v0|v1))continue
       const frac=sx-xx,b=sy-yy
       const A=(1-frac)*(1-b)*(u0>>>24),B=frac*(1-b)*(u1>>>24),C=(1-frac)*b*(v0>>>24),D=frac*b*(v1>>>24)
       const alpha=A+B+C+D
       if(alpha<1)continue
       const offset=4*(y*width+x)
       data.data[offset+3]=alpha
       for(let k=0;k<3;k++){
         const shift=k*8
         data.data[offset+k]=(((u0>>>shift)&255)*A+((u1>>>shift)&255)*B+((v0>>>shift)&255)*C+((v1>>>shift)&255)*D)/alpha
       }
     }
   }
   dc.putImageData(data,0,0);rig.frames.set(key,out)
   return out
 }
 function sample(e,img,job,view,phase,walk,dead,player=false){
   if(dead||!img.complete||!img.naturalWidth)return null
   if(player&&!warmed.has(img)&&window.requestIdleCallback){
     warmed.add(img)
     let i=0
     function build(){
       pose(img,job,view,(i+.1)*tau/32,'walk',0)
       if(++i<32)requestIdleCallback(build)
     }
     requestIdleCallback(build)
   }
   const mode=e.castT>0?'cast':e.atkT>0?'attack':walk?'walk':''
   if(!mode)return null
   const p=mode==='cast'?1-e.castT/.45:1-e.atkT/.48
   const frame=pose(img,job,view,phase,mode,clamp01(p))
   const scale=Math.min(player?80/136:.5,(player?78:62)/(frame.width-48))
   return {img:frame,w:frame.width*scale,h:frame.height*scale}
 }
 return {sample}
})()
