const canvas=document.getElementById('portrait'),ctx=canvas.getContext('2d')
const groupsView=[[0,1,2],[3,4],[5],[6]],places=['valley','capital','crypt']
let group=0,solo=-1,locationId=0
const tabs=[...document.querySelectorAll('nav button')]
function select(n,id=-1){
 group=n;solo=id
 tabs.forEach((b,i)=>b.classList.toggle('on',i===group))
 document.getElementById('nameplate').textContent=solo<0?['妖族行旅','溪谷獸群','亡冠禁衛','冥燼骨龍'][group]:castNames[solo]
 const list=document.getElementById('choices')
 list.replaceChildren()
 for(let i of groupsView[n]){
   const b=document.createElement('button');b.textContent=castNames[i];b.classList.toggle('on',i===id)
   b.onclick=()=>select(group,i===solo?-1:i);list.append(b)
 }
 document.getElementById('caption').textContent=solo===2?'常駐結界　·　紫霧環繞':group<2?'點選下方名稱放大查看':'造型展示　·　戰鬥尚未接入'
 const use=document.getElementById('use')
 use.textContent=group===0&&solo>=0?'用此外觀試走':'試走燃柳村'
 use.href='world.html?walk='+(group===0&&solo>=0?solo:0)
}
function changeScene(n){locationId=n;document.getElementById('back').src='../assets/'+places[n]+'.webp'}
tabs.forEach((b,i)=>b.onclick=()=>{select(i);changeScene(Math.max(i-1,0))})
document.getElementById('change').onclick=()=>changeScene((locationId+1)%3)
document.getElementById('reset').onclick=()=>{select(0);changeScene(0)}
function redraw(t){
 const w=canvas.clientWidth,h=canvas.clientHeight,k=Math.min(2,devicePixelRatio)
 if(canvas.width!==Math.round(w*k)||canvas.height!==Math.round(h*k)){canvas.width=Math.round(w*k);canvas.height=Math.round(h*k)}
 ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,w,h)
 const shade=ctx.createLinearGradient(0,0,0,h)
 shade.addColorStop(0,'#0e1c3638');shade.addColorStop(.73,'#141a305e');shade.addColorStop(1,'#0e1424db')
 ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
 const actors=solo<0?groupsView[group]:[solo]
 actors.forEach((id,i)=>{
   const multi=actors.length>1
   let height=Math.min(h*.65,w*[.75,.75,.74,.48,.53,.55,.50][id])
   if(multi)height=group===0?Math.min(w*.395,h*.34):Math.min(w*.253,h*.34)
   const x=w*(multi?(group===0?[.141,.431,.75][i]:[.25,.746][i]):.5)
   const floor=[.454,.51,.505][locationId]
   const feet=multi?Math.max(height*1.22+12,h*floor):h*.51+height*.5
   if(!multi){
     ctx.beginPath();ctx.ellipse(x,feet-3,Math.min(w*.45,height*.72),height*.085,0,0,Math.PI*2)
     ctx.fillStyle='#122039c9';ctx.fill();ctx.strokeStyle='#f0c880bb';ctx.lineWidth=1.5;ctx.stroke()
   }
   figure(ctx,id,x,feet,height,t)
 })
 requestAnimationFrame(redraw)
}
select(0);requestAnimationFrame(redraw)
