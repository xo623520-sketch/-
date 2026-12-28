extends RefCounted
const TIERS := ["Lv5新手","Lv10晨曦","Lv20月影","Lv30曜金","Lv40蒼銀","Lv50星辰"]
const LEVELS := [5,10,20,30,40,50]
const PARTS := [
	["長劍","長矛","頭盔","盔甲","護腿","盾牌","披風","項鍊","戒指"],
	["長弓","短劍","頭冠","輕甲","護腿","箭筒","披風","耳環","戒指"],
	["匕首","雙刀","頭巾","皮甲","護腿","手套","腰甲","項鍊","戒指"],
	["法杖","魔杖","法帽","法袍","護腿","魔法書","披風","項鍊","戒指"]
]
const ROOT := "../首發圖片包/"
const JOBS := ["騎士","妖精","刺客","法師"]
# [欄數,列數,九個部位的圖格]，-1 為不規則版面，以文字代替。
const LAYOUT := [
	[[4,4,0,1,3,8,9,11,12,14,15],[4,4,0,1,2,8,9,11,12,14,15],[],[4,4,0,1,3,8,9,11,12,14,15],[],[]],
	[[4,4,0,1,2,8,9,11,12,13,15],[4,4,0,1,3,8,9,11,12,13,15],[4,4,0,1,2,8,9,11,12,14,15],[3,3,0,1,2,-1,4,5,-1,7,8],[],[]],
	[[],[4,3,0,1,3,4,5,7,8,10,11],[4,4,0,1,3,8,9,11,12,14,15],[4,3,0,1,3,4,5,7,8,10,11],[],[]],
	[[4,4,0,1,3,8,9,11,12,13,15],[4,4,0,1,3,-1,9,11,12,13,15],[4,4,0,1,3,8,9,11,12,13,15],[4,4,0,1,3,8,9,11,12,14,15],[],[]]
]
static var cache := {}

static func sheet(key:String):
	if cache.has(key):
		return cache[key]
	var path:=ProjectSettings.globalize_path("res://").path_join(ROOT+key+".webp").simplify_path()
	if not FileAccess.file_exists(path):
		return null
	var img:=Image.load_from_file(path)
	if not img:
		return null
	if img.get_width()>1024:
		img.resize(1024,roundi(img.get_height()*1024.0/img.get_width()))
	if cache.size()>=5:
		cache.erase(cache.keys()[0])
	cache[key]=ImageTexture.create_from_image(img)
	return cache[key]

static func crop(src,rect:Rect2):
	if not src:
		return null
	var tex:=AtlasTexture.new()
	tex.atlas=src
	tex.region=Rect2(rect.position*src.get_size(),rect.size*src.get_size())
	tex.filter_clip=true
	return tex

static func gear(j:int,t:int,k:int):
	var layout=LAYOUT[j][t]
	var cols:int=3 if layout.is_empty() else layout[0]
	var rows:int=3 if layout.is_empty() else layout[1]
	var cell:int=k if layout.is_empty() else layout[2+k]
	var src=sheet("03-裝備4職業/%s/%s-%s"%[TIERS[t],TIERS[t],JOBS[j]])
	if cell<0:
		if j==1:
			return crop(src,Rect2(0.01,0.35,0.36,0.31) if k==3 else Rect2(0.01,0.69,0.42,0.23))
		return crop(src,Rect2(0,0.31,0.27,0.32))
	var offset:=0.1 if j==1 and t==4 else 0.0
	return crop(src,Rect2((cell%cols+0.02)/cols,offset+float(cell/cols)*(1-offset)/rows,0.96/cols,0.79*(1-offset)/rows))

static func skill(job:int,i:int):
	var x:float=(i%4)*0.25+0.035 if i<8 else 0.153+(i-8)*0.25
	return crop(sheet("02-職業4個技能圖/"+JOBS[job]+"技能11招"),Rect2(x,0.056+(i/4)*0.315,0.2,0.209))

static func toggle(c:Dictionary,item:Dictionary)->String:
	if item.get("broken",false):
		return "裝備已消失"
	if item.job!=c.job:
		return "職業不符"
	if item.tier>0 and c.level<LEVELS[int(item.tier)]:
		return "等級不足"
	item.worn=not item.worn
	return "已裝備" if item.worn else "已卸下"

static func enhance(c:Dictionary,i:int,roll:float)->String:
	var item=c.gear[i]
	if item.get("broken",false) or item.plus>=10:
		return "沒有可強化的裝備"
	var stone:="武器強化石" if i<2 else "防具強化石"
	if c.items.get(stone,0)<=0:
		return "強化石不足"
	c.items[stone]-=1
	var label=PARTS[int(item.job)][i]
	var result:String
	if item.plus<4 or roll<0.20:
		item.plus+=1
		result=label+" 強化成功 +"+str(int(item.plus))
	else:
		item.worn=false
		item.broken=true
		result=label+" 強化失敗，裝備消失"
	c.enhancements.append(result)
	return result
