extends RefCounted

const JOBS := ["騎士","妖精","刺客","法師"]
const MOVES := [
	["騎士斬","鋼鐵護體","重擊斬","盾擊"],
	["連射","森林祝福","穿透箭","毒箭"],
	["暗影連刺","煙霧彈","背刺","毒刃"],
	["月光彈","冰凍術","火球術","閃電鏈"]
]
# TODO 待拍板：初始能力、角色上限、延遲刪除、背包、長效登入與敏感詞表。
const STATS := [[160,60,13,16],[110,90,16,9],[120,75,18,8],[95,160,20,6]]
const LIMIT := 8
const WAIT := 10
const DAYS := 7
var file := "user://kingdom-v1.json"
var data := {"version":1,"accounts":{},"remember":"","until":0}
var account := ""
var active := {}
var warning := ""
var blocked := false

func valid(d) -> bool:
	if not d is Dictionary or d.get("version")!=1 or not d.get("accounts") is Dictionary:
		return false
	if not d.get("remember") is String or not (d.get("until") is float or d.get("until") is int):
		return false
	for group in d.accounts.values():
		if not group is Array:
			return false
		for c in group:
			if not c is Dictionary or not c.has_all(["title","job","sex","level","x","z","hp","mp","xp","coin","delete_at","slots","settings","items"]):
				return false
			if not c.title is String or not c.settings is Dictionary or not c.slots is Array or c.slots.size()!=8 or not c.items is Dictionary:
				return false
			for field in ["job","sex","level","x","z","hp","mp","xp","coin","delete_at"]:
				if typeof(c[field]) not in [TYPE_INT,TYPE_FLOAT]:
					return false
			if c.has("zone"):
				if typeof(c.zone) not in [TYPE_INT,TYPE_FLOAT] or int(c.zone) not in range(8):
					return false
				if not c.has_all(["gear","buttons","lesson","pets","skills"]) or not c.gear is Array or c.gear.size()!=9 or not c.buttons is Array or c.buttons.size()!=4:
					return false
				if not c.settings.has_all(["shadows","auto_hp"]):
					return false
				for slot in c.buttons:
					if typeof(slot) not in [TYPE_INT,TYPE_FLOAT] or int(slot) not in range(11):
						return false
				for item in c.gear:
					if not item is Dictionary or not item.has_all(["worn","plus","slot","job","tier"]) or int(item.tier) not in range(6):
						return false
			if int(c.job) not in range(4) or int(c.sex) not in [0,1]:
				return false
	return true

func read_file(p):
	if not FileAccess.file_exists(p):
		return null
	var parser := JSON.new()
	if parser.parse(FileAccess.get_file_as_string(p))==OK and valid(parser.data):
		return parser.data
	return null

func restore():
	var any := false
	for suffix in ["",".new",".bak"]:
		any=any or FileAccess.file_exists(file+suffix)
		var d=read_file(file+suffix)
		if d==null:
			continue
		data=d
		if suffix!="":
			warning="已從備份還原，請核對角色進度"
		if data.until>Time.get_unix_time_from_system() and data.accounts.has(data.remember):
			account=data.remember
		return
	if any:
		blocked=true
		warning="存檔與備份無法讀取，已停止寫入"

func save() -> bool:
	if blocked or not valid(data):
		return false
	var out := FileAccess.open(file+".new",FileAccess.WRITE)
	if out==null:
		return false
	out.store_string(JSON.stringify(data))
	out.close()
	if read_file(file+".new")==null:
		return false
	if read_file(file)!=null and DirAccess.copy_absolute(file,file+".bak")!=OK:
		return false
	return DirAccess.rename_absolute(file+".new",file)==OK

func acceptable(text: String) -> bool:
	var re := RegEx.new()
	re.compile("^[a-zA-Z0-9_\\x{3400}-\\x{9FFF}]{1,12}$")
	return re.search(text)!=null and not ("管理員" in text or "官方" in text or text.to_lower().begins_with("gm"))

func login(id: String,remember: bool,auto_login: bool) -> bool:
	if blocked or not acceptable(id):
		return false
	if not data.accounts.has(id):
		data.accounts[id]=[]
	account=id
	data.remember=id if remember or auto_login else ""
	data.until=int(Time.get_unix_time_from_system())+DAYS*86400 if auto_login else 0
	return save()

func roster() -> Array:
	return data.accounts[account]

func create(title: String,job: int,sex: int) -> String:
	if not acceptable(title):
		return "限 1–12 個中英文字、數字或底線，請避開管理稱呼"
	for group in data.accounts.values():
		for c in group:
			if c.title.to_lower()==title.to_lower():
				return "角色名稱已使用"
	if roster().size()>=LIMIT:
		return "角色欄已滿"
	var c := {"title":title,"job":job,"sex":sex,"level":1,"x":0,"z":12,"hp":STATS[job][0],"mp":STATS[job][1],"xp":0,"coin":0,"delete_at":0,
		"slots":["紅藥水","藍藥水","","","","","",""],"settings":{"shadows":true,"dots":true},"items":{"紅藥水":5,"藍藥水":5},
		"warehouse":[],"skills":[],"pets":[],"quests":{},"achievements":[],"attendance":{},"auto":{}}
	roster().append(c)
	if save():
		return ""
	roster().pop_back()
	return "建立失敗，請檢查儲存空間"

func remove(c: Dictionary) -> bool:
	if c.delete_at<=0 or Time.get_unix_time_from_system()<c.delete_at:
		return false
	var pos := roster().find(c)
	if pos<0:
		return false
	roster().remove_at(pos)
	if save():
		return true
	roster().insert(pos,c)
	return false

# TODO 待拍板：試玩資金、技能書、裝備能力、教學進度。
func upgrade(c:Dictionary):
	if not c.has("enhancements"):
		c.enhancements=[]
		c.items.merge({"肉":8,"胡蘿蔔":8,"武器強化石":6,"防具強化石":6})
	if not c.has("zone"):
		c.zone=0
		c.coin+=100000
		c.gear=[]
		for i in 9:
			c.gear.append({"slot":i,"job":c.job,"tier":0,"plus":0,"worn":true})
		c.lesson=0
		c.slots=["紅藥水","藍藥水","","","","","",""]
		c.settings.merge({"music":true,"sound":true,"fx":true,"auto_hp":true})
		c.buttons=[0,1,2,3]
		for i in 11:
			var key=preload("res://abilities.gd").LIST[int(c.job)][i]
			c.items["技能書·"+key]=1
			if i<2:
				c.skills.append(key)
				c.items.erase("技能書·"+key)
		c.slots[2]=c.skills[0]
