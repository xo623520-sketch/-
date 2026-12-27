// 場景採斜視投影。地表 z=0 對齊尋路座標，頂點高度決定鏡頭視差。
const Town=(()=>{
 const styles={
 village:['#65763a','#c4ad88','#6d5948','tree','house','stall'],
 grassland:['#687347','#a9a9a3','#525869','tree','house','tower'],
 field:['#849249','#cbb189','#766048','sakura','house','lamp'],
 pet:['#699050','#d3bb88','#716453','sakura','tent','stall'],
 forest:['#345e43','#bdc599','#46605a','tree','crystal','pillar'],
 arena:['#91633c','#be976d','#684134','pillar','pillar','lamp'],
 snow:['#d6e4ec','#bfc8cf','#526477','pine','house','crystal'],
 desert:['#c6914e','#dab77b','#815632','palm','tent','stall'],
 demon:['#372c3e','#645764','#312536','dead','tower','crystal']}
 function layout(m){
  const {id,W,H,tiles,objs}=m,style=styles[id]
  if(!m.backdrop){
   for(const [i,j,type,w] of [[16,23,style[4],235],[31,23,style[5],148],[18,28,style[3],172],[28,30,style[3],188],[20,24,'lamp',47],[27,24,'lamp',47],[15,31,'rock',94],[35,31,style[3],202]]){
    const span=Math.ceil(w/52),left=i-Math.floor(span/2)
    if(tiles[j].slice(left,left+span).some(t=>t!==m.base))continue
    for(let k=left;k<left+span;k++)tiles[j][k]='block'
    objs.push({type,x:(i+.5)*42,y:(j+.8)*42,size:w})
   }
   return
  }
  const put=(type,x,y,w,span=2)=>{
   if(x<1||y<1||x>=W-1||y>=H-1)return
   for(let i=x-Math.floor(span/2);i<x+Math.ceil(span/2);i++)
    if(tiles[y][i]!=='block')return
   if(objs.some(o=>Math.abs(o.y-(y+.85)*42)<Math.min(105,w*.57)&&Math.abs(o.x-(x+.5)*42)<(w+o.size)*.43))return
   objs.push({type,x:(x+.5)*42,y:(y+.85)*42,size:w})
  }
  if(id==='village'){
   for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    if(Math.abs(x-12+Math.round((y-13)*.29))<=2)tiles[y][x]=y>=17&&y<=20?'bridge':'water'
   }
   put('fountain',42,21,276,5)
   for(const x of [21,30,52,61,71])for(const y of [15,30])put('house',x,y,264,5)
   for(const x of [35,48])put('stall',x,14,171,3)
   for(const x of [35,49])put('stall',x,26,147,3)
  }
  if(id==='grassland')put('fountain',39,20,260,4)
  if(id==='forest')put('fountain',48,22,190,3)
  if(id==='arena'){
   for(let j=0;j<24;j++){
    const a=Math.PI*j/12
    put(j%3?'pillar':'lamp',Math.round(42+19*Math.cos(a)),Math.round(20+10*Math.sin(a)),j%3?103:52)
   }
   return
  }
  for(let j=0;j<250;j++){
   const x=4+Math.floor(hash(j,3,7)*(W-8)),y=4+Math.floor(hash(j,6,4)*(H-8))
   if(!['road','grass'].includes(tiles[y+2][x])||id==='village'&&Math.abs(x-42)<7)continue
   const type=style[j%4?4:5]
   if(j%3&&['field','pet','forest'].includes(id))continue
   put(type,x,y,type==='lamp'?45:type==='crystal'?118:type==='pillar'?94:246,type==='lamp'?1:5)
  }
  for(let y=2;y<H-1;y++)for(let x=2;x<W-2;x++){
   const h=hash(x,y,7)
   if(tiles[y][x]!=='block')continue
   if((tiles[y+1][x]==='road'||tiles[y-1][x]==='road')&&(x+3*y)%13===0)put('lamp',x,y,42,1)
   if(h>.77&&!(id==='village'&&Math.abs(x-42)<6&&y>22&&y<34))put(h>.951?'rock':style[3],x,y,h>.951?96:153+hash(x,y,8)*95,1)
  }
 }
 let last,base,ready
 function ground(now){
  const {tiles,W,H,id}=map,[grass,stone,dark]=styles[id]
  const plaza=TEX_IMG.plaza,water=TEX_IMG.sakuraGround,seal=TEX_IMG.arenaGround
  const tex=TEX_IMG[id==='desert'||id==='arena'?'sand':'grass']
  const key=[tex,plaza,water,seal].map(i=>i.naturalWidth).join();if(last!==map||ready!==key){
   last=map;ready=key
   base=document.createElement('canvas');base.width=W*42;base.height=H*42
   const g=base.getContext('2d')
   g.fillStyle=grass;g.fillRect(0,0,base.width,base.height)
   if(tex.naturalWidth){g.globalCompositeOperation='soft-light';g.fillStyle=g.createPattern(tex,'repeat');g.fillRect(0,0,base.width,base.height);g.globalCompositeOperation='source-over'}
   for(let i=0;i<240;i++){
    const x=hash(i,0,1)*base.width,y=hash(i,3,4)*base.height,r=45+hash(i,4,9)*165
    const b=g.createRadialGradient(x,y,0,x,y,r)
    b.addColorStop(0,i%3?'#18162d40':'#ffda8e56');b.addColorStop(1,'#28212100')
    g.fillStyle=b;g.fillRect(x-r,y-r,2*r,2*r)
   }
   for(let i=0;i<11200;i++){
    const x=hash(i,11,1)*base.width,y=hash(i,12,4)*base.height
    g.fillStyle=i%4?'#1917272d':'#ffeca951'
    g.beginPath();g.ellipse(x,y,1+hash(i,0,5)*5,1.4,hash(i,3,3)*2,0,7);g.fill()
   }
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const t=tiles[y][x],u=x*42,v=y*42
    if(t==='water'||t==='bridge'){
     g.fillStyle=id==='demon'?'#c43719':'#25616b';g.fillRect(u,v,42,42)
     for(let i=0;i<30;i++){
      g.fillStyle=i%2?'#102a522b':'#ffe89c36'
      g.fillRect(u+hash(x,y,i)*36,v+hash(y,x,i+9)*41,4+hash(x,i,y)*9,1.5)
     }
     for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0]]){
      if(['water','bridge'].includes(tiles[y+b]?.[x+a]))continue
      for(let i=0;i<7;i++){
       const px=u+21+a*21+b*(i-3)*7,py=v+21+b*21+a*(i-3)*7,r=6+hash(x,y,i)*6
       for(const [dy,c] of [[5,'#192a30'],[0,dark],[-3,stone]]){
        g.fillStyle=c;g.beginPath();g.ellipse(px,py+dy,r,r*.65,0,0,7);g.fill()
       }
      }
     }
    }
   }
   const mask=document.createElement('canvas')
   mask.width=W*6;mask.height=H*6
   const mg=mask.getContext('2d')
   for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    if(tiles[j][i]==='road')mg.fillRect(i*6,j*6,6,6)
    if(tiles[j][i]==='block'&&mature(id)){
     g.fillStyle='#14232545';g.fillRect(i*42,j*42,42,42)
    }
    if(tiles[j][i]==='water'&&water.naturalWidth&&id!=='demon'){
     g.globalAlpha=.56;g.drawImage(water,109+hash(i,j,5)*17,84,32,28,i*42,j*42,42,42);g.globalAlpha=1
    }
   }
   function mature(k){return ['field','pet','forest'].includes(k)}
   const smooth=document.createElement('canvas');smooth.width=mask.width;smooth.height=mask.height
   const sm=smooth.getContext('2d');sm.filter='blur(2px)';sm.drawImage(mask,0,0)
   const pixels=sm.getImageData(0,0,mask.width,mask.height).data
   const patch=document.createElement('canvas');patch.width=patch.height=96
   const pc=patch.getContext('2d')
   if(plaza.naturalWidth){pc.translate(48,48);pc.rotate(.7854);pc.drawImage(plaza,-84,-105,256,256)}
   const road=new Path2D()
   for(let y=0;y<H*3;y++)for(let x=-1;x<W*1.5+1;x++){
    const u=x*28+(y%2)*14,v=y*14,h=hash(x,y,99)
    const coverage=pixels[(y*2*mask.width+Math.floor((u+14)/7))*4+3]/255
    if(!coverage||coverage<.18+.23*h)continue
    const inset=coverage<.61?2:0
    const px=u+inset,py=v+inset,pw=27-2*inset,ph=13-2*inset
    g.fillStyle=dark;g.beginPath();g.roundRect(px,py+2,pw+1,ph,3);g.fill()
    g.fillStyle=stone;g.beginPath();g.roundRect(px,py,pw,ph,2+h*2);g.fill()
    g.globalAlpha=.22+.45*h
    g.drawImage(patch,41+hash(x,y,3)*28,23+hash(x,y,5)*43,24,12,px,py,pw,ph)
    g.globalAlpha=1
    g.fillStyle='#fff2cc75';g.fillRect(px+3,py+1,pw-6,1)
    g.fillStyle='#21142130';g.fillRect(px+2,py+ph-2,pw-4,1.4)
    if(h<.19){g.fillStyle=dark+'66';g.fillRect(px+3,py+4,3,1.5)}
   }
   if(id==='arena'&&seal.naturalWidth){
    g.save();g.translate(42*42,20.5*42);g.scale(1,.62)
    g.beginPath();g.arc(0,0,246,0,7);g.clip();g.drawImage(seal,84,0,133,124,-250,-250,500,500);g.restore()
   }
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const t=tiles[y][x],u=x*42,v=y*42
    if(t==='bridge'){
     g.fillStyle='#372621';g.fillRect(u,v,42,42)
     for(let i=0;i<3;i++){
      g.fillStyle=i%2?'#a2764c':'#bc8c58';g.fillRect(u+i*14,v,13,42)
      g.fillStyle='#f9cd88';g.fillRect(u+i*14,v,1,42)
      g.fillStyle='#462d23';g.fillRect(u+i*14+6,v+4,2,2)
     }
    }
    if(t==='block'&&id==='arena'){
     g.fillStyle='#583a2b';g.fillRect(u,v,42,42)
     g.fillStyle=stone;g.fillRect(u,v,41,34);g.fillStyle='#fff1bc';g.fillRect(u,v,41,2)
    }
   }
   for(let i=0;i<11500;i++){
    const x=hash(i,152,1)*base.width,y=hash(i,44,9)*base.height
    const tile=tiles[Math.floor(y/42)][Math.floor(x/42)]
    if(!['block','grass'].includes(tile)||id==='arena'||id==='demon')continue
    for(let n=0;n<5;n++){
     const a=hash(i,n,7),dx=a*16-8,dy=hash(n,i,5)*9
     g.fillStyle=n%2?'#2c361b67':'#d0d57370'
     g.beginPath();g.ellipse(x+dx,y+dy,1.1,2+a*3,dx*.12,0,7);g.fill()
     if(i%13===0){g.fillStyle=id==='field'||id==='pet'?'#ffd1eb':'#fff3b6';g.fillRect(x+dx,y+dy-4,2.6,2.1)}
    }
   }
   for(const o of map.objs){
    const w=o.size||OBJ_SIZE[o.type]||100
    g.save();g.translate(o.x,o.y-4);g.scale(w*.68,w*.21)
    const a=g.createRadialGradient(0,0,.2,0,0,1);a.addColorStop(0,'#120d1ac9');a.addColorStop(1,'#11122800')
    g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore()
   }
  }
  Lens.scene(base)
  const [sx,sy]=[Math.max(0,Math.floor(cam.x/42)-1),Math.max(0,Math.floor(cam.y/42)-1)]
  for(let j=sy;j<Math.min(H,sy+cv.height/42+5);j++)for(let i=sx;i<Math.min(W,sx+cv.width/42+4);i++){
   if(tiles[j][i]==='water'){
    ctx.fillStyle=id==='demon'?'#ffbd4177':'#bcfefb88'
    for(let k=0;k<3;k++){
     const t=now*.001+i*7+j*5+k*2
     const p=Lens.point(i*42+15+Math.sin(t)*12,j*42+k*13+6+Math.cos(t)*3);if(p.k>.35&&p.k<2)ctx.fillRect(p.x,p.y,5+Math.sin(t)*4,1)
    }
   }

  }
 }

 // 以物件圖上的控制點定義牆腳、屋簷、屋脊的高度，三角面共用頂點。
 const meshes=new Map()
 function model(type){
  if(meshes.has(type))return meshes.get(type)
  const rows=type==='house'?[
    [[0,0,257],[62,0,270],[142,0,265],[212,0,252],[300,0,250]],
    [[0,62,214],[62,85,227],[142,54,220],[212,20,215],[300,50,190]],
    [[0,164,116],[62,189,124],[142,222,126],[212,192,125],[300,154,122]],
    [[0,267,0],[62,292,0],[142,327,0],[212,293,0],[300,252,0]],
    [[0,346,0],[62,346,0],[142,346,0],[212,346,0],[300,346,0]]
   ].map(row=>row.map(([x,y,z])=>[x/300,y/346,z/346])):
   [0,.36,.78,1].map(v=>[0,.5,1].map(u=>[u,v,Math.max(0,.94-v)*(type==='fountain'?.65:1)]))
  const faces=[]
  for(let j=1;j<rows.length;j++)for(let i=1;i<rows[j].length;i++){
   const a=rows[j-1][i-1],b=rows[j-1][i],c=rows[j][i],d=rows[j][i-1]
   faces.push([a,b,c],[a,c,d])
  }
  meshes.set(type,faces);return faces
 }
 function face(im,tri,w,h,x,y){
  const pts=tri.map(([u,v,z])=>{
   const height=z*h,scale=1/(1-height/3400)
   return [u*w,v*h,(x+(u-.5)*w)*scale,(y+(v-1)*h+height)*scale-height]
  })
  const [[a,b,p,q],[c,d,r,s],[e,f,t,l]]=pts
  const det=(c-a)*(f-b)-(e-a)*(d-b)
  const A=((r-p)*(f-b)-(t-p)*(d-b))/det,B=((s-q)*(f-b)-(l-q)*(d-b))/det
  const C=((t-p)*(c-a)-(r-p)*(e-a))/det,D=((l-q)*(c-a)-(s-q)*(e-a))/det
  ctx.save();ctx.beginPath()
  const mx=(p+r+t)/3,my=(q+s+l)/3
  for(const [,,u,v] of pts){
   const k=.75/Math.max(1,Math.hypot(u-mx,v-my));ctx.lineTo(u+(u-mx)*k,v+(v-my)*k)
  }
  ctx.closePath();ctx.clip();ctx.transform(A,B,C,D,p-A*a-C*b,q-B*a-D*b)
  ctx.drawImage(im,0,0,w,h);ctx.restore()
 }
 function glow(x,y,r,c){
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,c);g.addColorStop(1,'#ffc55f00');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 function object(o,now){
  const im=OBJ_IMG[o.type],w=o.size||OBJ_SIZE[o.type]||110
  if(!im?.naturalWidth)return
  const h=w*im.naturalHeight/im.naturalWidth,x=o.x-cam.x,y=o.y-cam.y
  if(!Number.isFinite(x+y))return
  ctx.save()
  ctx.translate(x,y);ctx.transform(1,0,-.39,.23,0,0);ctx.globalAlpha=.29
  ctx.drawImage(silhouette(im),-w/2,-h,w,h);ctx.restore()
  ctx.save()
  const dx=Math.max(0,Math.abs(P.x-o.x)-w*.4),dy=Math.max(0,o.y-P.y-h*.87)
  const inFront=o.y>P.y+3
  ctx.globalAlpha=inFront?1-.88*(1-clamp(Math.hypot(dx,dy)/76,0,1)):1
  if(inFront&&target&&Math.abs(target.x-o.x)<w*.5&&o.y>target.y&&o.y-target.y<h)ctx.globalAlpha=Math.min(.32,ctx.globalAlpha)
  const ox=cv.width*.5,oy=cv.height*.54
  ctx.translate(ox,oy)
  const a=x-ox,b=y-oy
  if(['house','tower','tent','stall','pillar','fountain'].includes(o.type)){
   for(const tri of model(o.type))face(im,tri,w,h,a,b)
  }else{
   ctx.save();ctx.transform(1,0,-a/3400,1-b/3400,a,b);ctx.drawImage(im,-w/2,-h,w,h);ctx.restore()
  }
  const flicker=.94+.06*Math.sin(now*.005+o.x)
  if(o.type==='lamp'||o.type==='house'){
   ctx.globalCompositeOperation='lighter'
   for(const [u,v] of o.type==='lamp'?[[.5,.79]]:[[.25,.31],[.77,.41],[.84,.39]]){
    const z=v*h/3400
    glow(a*(1+z)+(u-.5)*w,b*(1+z)-v*h,(o.type==='lamp'?51:30)*flicker,'#ffaf427f')
   }
  }
  if(o.type==='fountain'){
   ctx.globalCompositeOperation='lighter'
   for(let i=0;i<40;i++){
    const k=(now/950+i*.317)%1
    const u=(i%2?1:-1)*(.09+(i%7)*.039)
    ctx.fillStyle='rgba(172,236,255,'+(.57*(1-k))+')'
    ctx.fillRect(a*(1+h*.56/3400)+w*u,b*(1+h*.56/3400)-h*(.59+.13*Math.sin(i*2)+.15*k-.31*k*k),1.6,4)
   }
  }
  ctx.restore()
 }
 return {layout,ground,object}
})()
