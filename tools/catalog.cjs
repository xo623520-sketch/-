'use strict'
// 本機素材索引。僅在指定進度包建立導覽，不匯入遊戲，不修改原圖。
const fs=require('node:fs'),path=require('node:path')
const base=path.resolve(__dirname,'../01-蒼藍幻想')
const paths=['01-現行規格','02-拍板圖片','03-分類素材','04-參考資料','05-原始壓縮包','舊版','00-更新放這裡'].map(p=>p==='舊版'?'../04-歷史版本封存/進度包舊版':p==='00-更新放這裡'?'../02-奶茶更新放這裡':'新版/'+p)
const list=p=>fs.readdirSync(path.join(base,p),{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'zh-Hant',{numeric:true})).flatMap(e=>{
 const q=p+'/'+e.name
 if(e.isSymbolicLink())throw Error('請檢查連結 '+q)
 return e.isDirectory()?list(q):e.isFile()?[q]:[]
})
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=p=>p.split('/').map(encodeURIComponent).join('/')
const groups=paths.map(list)
const card=p=>{
 const name=esc(path.basename(p).replace(/VIP\d+/gi,'活動'))
 const thumb=/\.(webp|png|jpg|jpeg)$/i.test(p)?'<img loading="lazy" src="'+link(p)+'" alt="">':''
 return '<a href="'+link(p)+'" target="_blank" rel="noopener">'+thumb+'<span>'+name+'</span></a>'
}
const grid=files=>'<div class="grid">'+files.map(card).join('')+'</div>'
const labels=['歷次規格','早期拍板圖片','分類素材','參考資料','原始壓縮包','舊版 · 歷史文件','更新放這裡']
const hints=['依最新修繕指令，衝突的舊規格停用。','已確認美術方向。是否已套用，請對照遊戲實際畫面。','依用途整理，含候選圖與初版特效。未確認的圖不直接進遊戲。','僅供構圖、操作與節奏參考。','原始交付留存。解壓後的舊指令不會取代現行規格。','僅供追溯，禁止套用。','更新請放入「02-奶茶更新放這裡」。下次發布會比對相同項目，不會刪除不同項目的拍板資料。']
const heading=i=>'<h2>'+labels[i]+' <small>'+groups[i].length+' 份</small></h2><p>'+hints[i]+'</p>'
let html=`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>蒼藍幻想 · 資料總覽</title>
<style>
*{box-sizing:border-box}body{background:#091522;color:#e5edf5;font:16px/1.6 system-ui;margin:0 auto;max-width:1120px;padding:4vw}header{border-bottom:1px solid #8c754a;padding-bottom:24px}h1,h2,summary{color:#f1d39a}small,p{font-weight:400;color:#a7bed2}h1{margin:0;font-size:clamp(25px,4vw,40px)}h2{margin:0}section,details{padding:16px 0;border-bottom:1px solid #25394b}a{color:#f8e4bf;text-decoration:none;border:1px solid #455771;background:#14283e;border-radius:9px;overflow:hidden;display:flex;align-items:center}a:hover,a:focus-visible{border-color:#ecbd66;background:#263f55}nav{display:flex;flex-wrap:wrap;gap:8px}nav a,span{padding:9px 12px}span{overflow-wrap:anywhere;font-size:14px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(186px,100%),1fr));gap:11px}.grid a:has(img){display:block}img{width:100%;height:145px;object-fit:contain;background:#08121d;display:block}.grid a:has(img) span{display:block}summary{cursor:pointer;font-weight:650}#g5{opacity:.8}
</style><header><h1>蒼藍幻想 · 資料總覽</h1><p>優先使用全部統整定案包。01 技能圖示、02 僅看施法特效、03 介面道具。04 套裝停用。<br>本機工作區　／　${groups.flat().length} 份檔案　／　點圖可查看原檔</p><nav>${labels.map((n,i)=>'<a href="#g'+i+'">'+n+'</a>').join('')}</nav></header>`
for(const i of [6,0,1,2,3,4,5]){
 const files=groups[i]
 html+='<section id="g'+i+'">'+heading(i)
 if(i===6){
  const buckets=new Map()
  for(const p of files){
   const key=p.includes('全部統整定案包/')?(/\/04/.test(p)?'停用 · 裝備待重製':'最新 · '+p.split('/').at(-2)):/裝備定案20套|白夜/.test(p)?'停用 · 待重製或未開放':p.includes('技能圖示統一套44')?'技能圖示 · '+path.basename(path.dirname(p)):/介面|稱號|分頁|背包|裝備欄/.test(p)?'介面參考':p.endsWith('.txt')?'交接文件':'場景與道具參考'
   if(!buckets.has(key))buckets.set(key,[])
   buckets.get(key).push(p)
  }
  for(const [title,items] of buckets)html+='<details'+(title==='介面參考'?' open':'')+'><summary>'+esc(title)+'　'+items.length+' 份</summary>'+grid(items)+'</details>'
 }else if(i===2||i===3){
  for(const dir of new Set(files.map(p=>p.split('/')[2]))){
   const batch=files.filter(p=>p.split('/')[2]===dir)
   html+=batch[0].split('/').length===3?grid(batch):'<details><summary>'+esc(dir)+'　'+batch.length+' 份</summary>'+grid(batch)+'</details>'
  }
 }else if(i===5)html+='<details><summary>查看歷史文件</summary>'+grid(files)+'</details>'
 else html+=grid(files)
 html+='</section>'
}
html+='</html>'
const out=path.join(base,'00-資料總覽.html')
if(fs.existsSync(out)&&(fs.lstatSync(out).isSymbolicLink()||!fs.readFileSync(out,'utf8').includes('<title>蒼藍幻想 · 資料總覽</title>')))throw Error('已存在其他檔案')
fs.writeFileSync(out,html)
console.log(labels.map((n,i)=>n+' '+groups[i].length).join(' · '))
