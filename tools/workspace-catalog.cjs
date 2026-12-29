'use strict'
// 只索引本機開發資料，不變更來源，不進入存檔、認證、瀏覽器設定或其他工程。
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto')
const root=path.resolve(__dirname,'..'), pack='蒼藍幻想-最新進度包', out='00-遊戲創作總覽.html'
const dirs=['03-美術素材','04-裝備與道具','05-技能與動作','06-地圖與建築','07-音樂與音效','08-企劃與數值','09-參考影片','90-舊版封存','91-測試資料','99-其他專案']
const live=pack+'/新版', inbox=live+'/00-更新放這裡'
const groups=new Map(), hashes=new Map(), names=new Map()
const abs=p=>path.join(root,p)
const entries=p=>fs.readdirSync(abs(p),{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'zh-Hant',{numeric:true}))
function add(map,k,v){if(!map.has(k))map.set(k,[]);map.get(k).push(v)}
const source=/\.(png|jpe?g|webp|gif|svg|glb|mp[34]|ogg|wav|zip|md|txt|html|js|css|cjs|gd|ps1|cs|apk|idsig|exe)$/i
function record(group,p){
 const f=abs(p),name=path.basename(p)
 if(!source.test(name)||/secret|credential|password|token|密碼|金鑰/i.test(name))return
 const hash=crypto.createHash('sha256'),fd=fs.openSync(f,'r'),buf=Buffer.allocUnsafe(65536)
 try{let n;while((n=fs.readSync(fd,buf))>0)hash.update(buf.subarray(0,n))}finally{fs.closeSync(fd)}
 const row={p,sha:hash.digest('hex')}
 add(groups,group,row);add(hashes,row.sha,row);add(names,name.toLowerCase(),row)
}
function walk(group,p){
 for(const e of entries(p)){
  if(e.name.startsWith('.')||e.isSymbolicLink()||/^(saves?|node_modules|private|認證|存檔)$/i.test(e.name))continue
  const child=p+'/'+e.name
  if(e.isDirectory())walk(group,child)
  else if(e.isFile()&&child!==pack+'/00-資料總覽.html')record(child.startsWith(inbox+'/')?'待整理':group,child)
 }
}
const roots=entries(''),known=new Set(roots.filter(e=>e.isDirectory()).map(e=>e.name))
if(!known.has(pack)||!known.has(dirs[0]))process.exit(0)
for(const [title,p] of [['新版資料',live],['進度包舊版',pack+'/舊版'],...dirs.map(d=>[d,d]),...['首發圖片包','assets','data','css','tools','attack-frames','motion-frames','monster-frames'].map(d=>[d,d])]){
 if(!known.has(p.split('/')[0])||!fs.existsSync(abs(p))||fs.lstatSync(abs(p)).isSymbolicLink())continue
 walk(title,p)
}
for(const e of roots){
 const n=e.name
 if(!e.isFile()||n.startsWith('.')||n===out)continue
 record(/^(index\.html|atlas\d+\.js|stride\d+\.js|.+\.md)$/.test(n)?'入口與共用文件':/\.html$/.test(n)?'原位保留 · 舊頁及測試':/\.(js|cjs|ps1|gd)$/.test(n)?'原位保留 · 開發工具與程式':'原位保留 · 素材及其他',n)
}
const repeated=[...hashes.values()].filter(g=>g.length>1)
const different=[...names.values()].filter(g=>new Set(g.map(x=>x.sha)).size>1&&g.some(x=>x.p.startsWith(live+'/')))
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(p,t=p)=>'<a href="'+p.split('/').map(encodeURIComponent).join('/')+'">'+esc(t)+'</a>'
const section=(title,rows)=>'<details><summary>'+esc(title)+' · '+rows.length+'</summary>'+rows.map(x=>'<div>'+x+'</div>').join('')+'</details>'
const report=(title,sets)=>section(title,sets.map(set=>set.map(x=>link(x.p)).join('<br>')))
const title='<title>蒼藍幻想｜遊戲創作總覽</title>'
const html='<!doctype html><html lang="zh-Hant"><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">'+title+
'<style>body{background:#0e1a2e;color:#ebf2ff;max-width:1050px;margin:5vh auto;padding:0 20px;font:16px/1.65 system-ui}h1,summary{color:#ffda93}a{color:#afe2ff;overflow-wrap:anywhere}nav{display:flex;flex-wrap:wrap;gap:12px}nav a,input,details{background:#192e48;border:1px solid #39516c;padding:12px;border-radius:9px;margin:6px 0}input{color:white;width:100%;box-sizing:border-box;font:inherit}summary{cursor:pointer}div{padding:7px;border-top:1px solid #34465b}</style>'+
'<small>蒼藍幻想　／　本機資料庫　·　'+new Date().toLocaleString('zh-TW')+'</small><h1>遊戲創作總覽</h1><nav>'+
[[live,'01 最新開發資料'],[inbox,'02 奶茶更新放這裡'],[pack+'/00-資料總覽.html','圖文總覽'],...dirs.filter(d=>known.has(d)).map(d=>[d,d])].map(x=>link(...x)).join('')+'</nav>'+
'<p>開發先讀新版現行規格和拍板圖。分類素材供核對，舊版僅供回查。相同內容可能有多種用途，同名不同內容須核對後採用。私人資料、快取與獨立工程內部不列入。</p>'+
'<input type=search aria-label="搜尋檔名或路徑" placeholder="搜尋檔名或路徑">'+report('新版與其他來源同名但內容不同',different)+report('內容相同的檔案',repeated)+
[...groups].map(([k,rows])=>section(k,rows.map(x=>link(x.p)))).join('')+
'<script>document.querySelector("input").oninput=e=>{const q=e.target.value.trim().toLowerCase();for(const d of document.querySelectorAll("details")){let count=0;for(const r of d.querySelectorAll("div")){r.hidden=!r.textContent.toLowerCase().includes(q);if(!r.hidden)count++}d.hidden=!count;d.open=!!q&&count>0}}</script></html>'
console.log('本機查重',hashes.size,'種內容，相同',repeated.length,'組，新版同名異檔',different.length,'組')
if(!process.argv.includes('--preview')){
 const dest=abs(out)
 if(fs.existsSync(dest)&&(fs.lstatSync(dest).isSymbolicLink()||!fs.readFileSync(dest,'utf8').includes(title)))throw Error('總覽位置已有其他檔案')
 fs.writeFileSync(dest,html)
}
