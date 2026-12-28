extends "res://interface.gd"

const Skills:=preload("res://abilities.gd")
const ZONES := [
	["新手村","安全區","商店、倉庫與村長"],
	["櫻花林","Lv.2–7","櫻花史萊姆、櫻花花妖精、櫻樹精、櫻花蜜蜂"],
	["洞窟","Lv.10–14","森林蜘蛛、毒蘑菇怪、洞窟蝙蝠、水晶蜥蜴"],
	["草原","Lv.15–18","翡翠鹿靈、草原野牛、草原獅王、哥布林酋長"],
	["沙漠","建議 Lv.20–27","沙漠毒蠍、沙蟲、沙漠巨人、沙漠盜墓者"],
	["雪原","建議 Lv.24–31","雪原雪狼、雪女、冰原巨熊、冰晶狐"],
	["魔王城","建議 Lv.36–45","魔族小惡魔、魔族士兵、亡靈法師、死亡騎士"],
	["世界 BOSS 地圖","20:00 報名","深海海妖王　·　報名費 25,000"]
]
var g
var db
var c: Dictionary
var modal
var clock: Label
var hp: Label
var mp: Label
var slots := []
var timer := 0.0
var hint := 0.0
var last_status := ""

func begin(game,store):
	g=game
	db=store
	c=db.active
	size=Vector2(1280,720)
	mouse_filter=Control.MOUSE_FILTER_IGNORE
	block(16,14,336,145)
	button(Profiles.JOBS[int(c.job)],27,25,70,62,show_stats,false,19)
	text("%s   Lv.%d"%[c.title,c.level],106,19,236,37,20,GOLD,false)
	hp=meter(106,59,226,"b64154")
	mp=meter(106,91,226,"316cb9")
	xpbar=meter(28,124,305,"a57734")
	block(911,14,196,70)
	clock=text("",921,19,176,60,19,GOLD)
	var mini := Compass.new()
	map_btn=mini
	mini.setup(g,142)
	frame(mini,1121,14,142,142)
	mini.picked.connect(func(_p):world())
	button("PVP 關",910,93,98,53,safe)
	auto_btn=button("掛機",1015,93,93,53,auto_start)
	button("設置",1166,168,97,50,settings)
	button("背包",1166,226,97,50,inventory)
	button("技能",1166,284,97,50,skills)
	button("寵物",1166,342,97,50,pet_page)
	button("攻擊",1120,537,137,113,attack.bind(-1),true,28)
	button("回正",1045,168,109,50,g.reset_camera)
	button("裝備",1045,226,109,50,equipment.bind(-1))
	button("轉左",1045,284,109,50,func():g.yaw-=PI/6)
	button("轉右",1045,342,109,50,func():g.yaw+=PI/6)
	target_bar=text("",360,18,532,78,23,GOLD)
	target_bar.add_theme_stylebox_override("normal",skin(INK))
	states=text("",24,166,335,40,19,GOLD)
	interact_btn=button("",486,478,310,64,func():g.battle.interact(interact_btn.text.trim_prefix("對話 · ")),true)
	lesson=button("",24,220,320,52,guide,false,19)
	skip=button("跳過",24,280,95,52,func():c.lesson=99;g.persist())
	for i in 4:
		var xy: Vector2=[Vector2(954,545),Vector2(981,467),Vector2(1052,400),Vector2(1165,465)][i]
		buttons.append(button("",xy.x,xy.y,106,60,func():attack(int(c.buttons[i])),false,18))
	button("喝水",965,621,104,67,use.bind(0))
	for i in 8:
		slots.append(button("",267+i*84,630,79,73,use.bind(i),false,17))
	button("聊天",267,566,94,51,chat)
	var banner=block(374,567,551,50,Color("0b192fdc"))
	banner.mouse_filter=Control.MOUSE_FILTER_IGNORE
	info=text("",380,570,539,43,19)
	apply_settings()
	refresh()
	update_combat()
	say(ZONES[g.battle.zone][0]+"　·　點小地圖尋路，左下拖曳移動")

func meter(x,y,w,tint: String) -> Label:
	var bg=block(x,y,w,27,Color("101928"))
	bg.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var fill=ColorRect.new()
	fill.color=Color(tint)
	fill.mouse_filter=Control.MOUSE_FILTER_IGNORE
	frame(fill,x+2,y+2,0,23)
	var l=text("",x,y,w,27,17)
	l.set_meta("fill",fill)
	l.set_meta("width",w-4)
	l.set_meta("left",x+2)
	return l

func update_meter(l: Label,n,max_n,caption: String):
	var ratio := clampf(float(n)/max_n,0,1)
	l.get_meta("fill").size.x=l.get_meta("width")*ratio
	l.text="%s %d/%d   %d%%"%[caption,n,max_n,roundi(ratio*100)]

func refresh():
	var v=Profiles.STATS[int(c.job)].duplicate()
	v[0]=g.max_hp()
	update_meter(xpbar,c.xp,100,"經驗")
	update_meter(hp,c.hp,v[0],"HP")
	update_meter(mp,c.mp,v[1],"MP")
	for i in 8:
		var key=c.slots[i]
		slots[i].text="F%d\n%s"%[i+1,key+str(int(c.items.get(key,0))) if key and key in c.items else (key if key else "—")]

func use(i):
	var key=c.slots[i]
	if key in c.skills:
		attack(Skills.LIST[int(c.job)].find(key))
		return
	if key=="" or c.items.get(key,0)<1:
		say("快捷欄未配置或物品不足")
		return
	var v=Profiles.STATS[int(c.job)].duplicate()
	v[0]=g.max_hp()
	var prop := "hp" if key=="紅藥水" else "mp"
	var limit=v[0 if prop=="hp" else 1]
	if c[prop]>=limit:
		say("已滿，不消耗"+key)
		return
	var prev=c[prop]
	c[prop]=mini(limit,int(c[prop])+40) # TODO 待拍板：藥水回復量
	g.battle.number(g.hero.position,"+"+str(c[prop]-prev),Color.GREEN)
	c.items[key]-=1
	refresh()
	say("使用"+key)
	g.persist()

func safe():
	say("新手村為安全區，禁止戰鬥與掛機" if g.battle.zone==0 else "本機試玩未開放玩家對戰")

func say(msg: String):
	notify_user(msg)
	hint=3.5

func close():
	g.battle.pending=-1
	if is_instance_valid(modal):
		remove_child(modal)
		modal.queue_free()
	modal=null
	g.paused=false
	g.pad.visible=true
	g.status.text="點地面尋路　·　拖曳搖桿移動"

func open_page(title: String):
	close()
	g.stop_input()
	g.paused=true
	g.pad.hide()
	modal=load("res://interface.gd").new()
	frame(modal,0,0,1280,720)
	modal.block(0,0,1280,720,Color("081427"))
	modal.text(title,42,21,800,58,30,GOLD,false)
	modal.button("關閉",1122,19,122,55,close).disabled=c.hp<=0
	return modal

func navigate(p: Vector2):
	close()
	g.battle.stop()
	g.go(Vector3(p.x,0,p.y))
	hint=0

func world(zone:=0):
	var m=open_page("世界地圖　／　"+ZONES[g.battle.zone][0])
	var map := Compass.new()
	map.setup(g,528)
	m.frame(map,44,98,528,528)
	map.picked.connect(navigate)
	m.text("點左圖空地尋路　·　金色商店　藍色傳送師",39,643,540,42,20,GOLD)
	for i in 8:
		var z=ZONES[i]
		m.button(z[0]+"   "+z[1],606+315*(i%2),99+69*(i/2),302,58,world.bind(i),zone==i,19)
	if zone==6:
		m.button("死亡騎士示意",1049,446,177,48,preview_asset.bind("05-怪物24/死亡騎士-魔王城"))
	m.text(ZONES[zone][2],600,397,628,52,20,GOLD)
	m.button("地圖示意圖",758,446,280,48,show_art.bind(zone))
	m.text("區域移動須向傳送師確認，每次 $5000",596,494,636,76,20)
	var key: String="村長" if zone==0 and g.battle.zone==0 else "傳送師"
	m.button("自動尋路至"+key,673,591,475,64,func():close();g.battle.walk_to(key),true)

func show_art(idx:int):
	var names=["01-新手村","02-櫻花林","06-洞窟","03-草原","04-沙漠","05-雪原","07-魔王城縮減版","08-世界BOSS地圖"]
	var m=open_page(ZONES[idx][0]+" · 美術示意，非實機畫面")
	var art:=TextureRect.new()
	art.texture=Equipment.sheet("01-地圖8張/"+names[idx])
	art.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	art.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	m.frame(art,80,91,1120,526)
	m.button("返回地圖",460,636,360,60,world.bind(idx))

func show_stats():
	var m=open_page("角色　／　"+c.title)
	var v=Profiles.STATS[int(c.job)].duplicate()
	v[0]=g.max_hp()
	v[2]+=g.gear_bonus(true)
	v[3]+=g.gear_bonus(false)
	m.text("%s　Lv.%d\n生命 %d / %d　　 魔力 %d / %d\n攻擊 %d　　 防禦 %d\n經驗 %d / 100　　 金幣 %d"%[Profiles.JOBS[int(c.job)],c.level,c.hp,v[0],c.mp,v[1],v[2],v[3],c.xp,c.coin],180,147,920,350,29)

func inventory():
	step(6)
	var m=open_page("背包　／　金幣 %d"%c.coin)
	for i in 2:
		var item=c.slots[i]
		var icon=m.button("%s　× %d　 使用"%[item,c.items[item]],419,190+i*85,442,63,func():close();use(i))
		icon.icon=Equipment.crop(Equipment.sheet("06-道具介面/道具圖示"),Rect2(i*0.5+0.03,0,0.19,0.19))
		icon.expand_icon=true
	var cargo: Array[String]=[]
	for key in c.items:
		if not key.begins_with("技能書") and not key in c.slots.slice(0,2):
			cargo.append(key+" ×"+str(int(c.items[key])))
	m.button("掉落物圖示",350,606,240,58,preview_asset.bind("06-道具介面/掉落物圖示"))
	m.button("飾品圖示",673,606,244,58,preview_asset.bind("06-道具介面/飾品圖示"))
	m.text("　".join(cargo.slice(0,5))+"\n"+"　".join(cargo.slice(5)),54,400,1172,75,19,GOLD)
	m.button("技能書",264,511,230,66,skills)
	m.button("裝備",515,511,230,66,equipment.bind(-1))
	m.button("角色",766,511,230,66,show_stats)


func chat():
	var m=open_page("聊天　／　本機測試")
	m.text("\n".join(g.battle.log_lines.slice(-4)),100,404,1080,190,19)
	m.text("多人頻道尚未開放，文字只在本機顯示",200,179,880,55,23,GOLD)
	var input := LineEdit.new()
	input.placeholder_text="輸入本機訊息"
	input.max_length=20
	input.add_theme_font_size_override("font_size",22)
	m.frame(input,274,291,530,62)
	var post := func():
		var msg=input.text.strip_edges()
		if not msg.is_empty():
			close()
			say("本機　"+msg)
	m.button("送出",828,291,160,62,post,true)
	input.text_submitted.connect(func(_s):post.call())
	input.grab_focus()

func settings():
	var m=open_page("設置　／　本機試玩")
	m.text("回村恢復生命與魔力，野外不自動補滿。",160,90,960,48,21,GOLD)
	m.button("自動喝水 "+("開" if c.settings.auto_hp else "關"),880,155,247,60,func():
		c.settings.auto_hp=not c.settings.auto_hp
		g.persist()
		settings())
	m.button("陰影　"+("開" if c.settings.shadows else "關"),421,155,440,60,toggle_shadow)
	m.button("儲存並返回選角",421,243,440,60,g.leave.bind(false))
	m.button("登出帳號",421,331,440,60,g.leave.bind(true))
	m.text("M 地圖　 B 背包　 C 角色　 K 技能　 P 寵物\nEnter 聊天　 Esc 設置／關閉　 F1–F8 快捷欄",194,465,892,105,23,GOLD)

func toggle_shadow():
	c.settings.shadows=not c.settings.shadows
	apply_settings()
	g.persist()
	settings()

func apply_settings():
	g.sun.shadow_enabled=c.settings.shadows

func keyboard(key):
	if key==KEY_ESCAPE:
		if c.hp<=0: return
		if modal: close()
		else: settings()
		return
	if modal or c.hp<=0:
		return
	if key>=KEY_F1 and key<=KEY_F8:
		use(key-KEY_F1)
	match key:
		KEY_M: world()
		KEY_C: show_stats()
		KEY_B: inventory()
		KEY_K: skills()
		KEY_P: pet_page()
		KEY_ENTER: chat()

func _process(dt):
	if not g.paused:
		update_combat()
	timer-=dt
	hint-=dt
	if timer<=0:
		clock.text="金幣  %d\n%s"%[c.coin,Time.get_time_string_from_system()]
		timer=1
	if hint<=0:
		info.text=g.status.text

var buttons := []
var interact_btn: Button
var target_bar: Label
var states: Label
var auto_btn: Button
var map_btn
var lesson: Button
var skip: Button
var xpbar: Label
var hint_steps := ["拖動左下搖桿移動","點地面沿街尋路","靠近傳送師並對話","確認傳送至櫻花林","點怪物走近攻擊","點亮起的技能","打開背包查看物品"]

func step(n:int):
	if c.lesson==n:
		c.lesson+=1
		g.persist()

func update_combat():
	var a=g.battle
	clock.text="金幣 %d\n%s"%[c.coin,Time.get_time_string_from_system()]
	auto_btn.text="掛機中" if a.auto else "掛機"
	var found:=""
	for key in a.npcs:
		if a.near(key):
			found=key
			break
	interact_btn.visible=not found.is_empty()
	interact_btn.text="對話 · "+found
	var m=a.target
	if a.zone==7 and not a.mobs.is_empty():
		m=a.mobs[0]
	target_bar.text="" if m.is_empty() else "%s Lv.%d　%d / %d"%[m.title,m.level,m.hp,m.max]
	target_bar.visible=not m.is_empty()
	if a.zone==7 and not m.is_empty():
		target_bar.text+="\n本機傷害 1. %s　%d"%[c.title,a.total]
	var tags: Array[String]=[]
	if a.grace>0 and a.zone>0:
		tags.append("保護 %.1f"%a.grace)
	for key in a.effects:
		if a.active(key):
			tags.append(key+" "+str(ceili(a.effects[key]-a.clock)))
	states.text="  ".join(tags)
	for i in 4:
		var key=Skills.LIST[int(c.job)][int(c.buttons[i])]
		var left:float=a.cd.get(key,0)-a.clock
		buttons[i].text=key+("\n%.1fs"%left if left>0 else "")
		buttons[i].modulate=Color.WHITE if key in c.skills and left<=0 else Color("90949a")
	lesson.visible=c.lesson<hint_steps.size()
	skip.visible=lesson.visible
	if lesson.visible:
		lesson.text="› "+hint_steps[int(c.lesson)]
	map_btn.queue_redraw()

func guide():
	if c.lesson in [2,3]:
		g.battle.walk_to("傳送師")
	elif c.lesson==6:
		inventory()
	else:
		say(hint_steps[int(c.lesson)])

func npc(key):
	step(2)
	var m=open_page(key)
	if key=="傳送師":
		m.text("選擇目的地　·　持有 %d 金幣"%c.coin,130,85,1020,46,24,GOLD)
		for i in 8:
			var label="%s   %s    $5000"%[ZONES[i][0],ZONES[i][1]]
			m.button(label,120+530*(i%2),160+104*(i/2),510,78,confirm_trip.bind(i),false,22).disabled=i==g.battle.zone
	elif key=="世界 BOSS 報名員":
		m.text("深海海妖王　·　每日 20:00 開放\n報名費 $25000　·　已報名 %d 人\n本機傷害 %d　·　獎勵待定"%[int(g.battle.registered),g.battle.total],130,135,1020,214,28,GOLD)
		m.button("報名　$25000",425,402,430,67,confirm_trip.bind(8),true)
		m.button("首領示意",425,497,200,60,preview_asset.bind("04-世界BOSS深海海妖王/深海海妖王"))
		m.button("招式示意",650,497,205,60,preview_asset.bind("04-世界BOSS深海海妖王/深海海妖王技能4招"))
	elif key in ["雜貨商人","武器商人"]:
		shop(key)
	else:
		m.text("從橋上往北，傳送師會帶你到櫻花林。" if key=="村長" else "新手村是安全區，不能攻擊。",80,211,1120,142,26,GOLD)

func confirm_trip(dest:int):
	var m=open_page("確認費用")
	g.battle.pending=dest
	var prompt="報名深海海妖王，費用 $25000，確定？" if dest==8 else "傳送到%s，費用 $5000，確定？"%ZONES[dest][0]
	m.text(prompt,100,196,1080,102,32,GOLD)
	m.button("取消",356,385,250,70,func():g.battle.pending=-1;close())
	m.button("確定",669,385,250,70,func():
		var receipt=g.battle.pay(dest,Time.get_time_dict_from_system().hour)
		close()
		if g.battle.zone==1:
			step(3)
		say(receipt),true)

func death():
	var m=open_page("戰敗")
	m.text("生命耗盡　·　回到新手村恢復生命與魔力",140,230,1000,73,29,GOLD)
	m.button("回村復活",431,395,418,68,func():
		close()
		g.travel(0)
		say("回到村莊，生命與魔力已恢復"),true)

func auto_start():
	if g.battle.zone==0:
		safe()
	elif g.battle.auto:
		g.battle.stop()
	else:
		g.battle.auto=true
		say("自動尋敵已開啟，手動移動可停止")

func shop(key):
	modal.text("測試商店　／　持有 %d 金幣"%c.coin,120,100,1040,48,25,GOLD)
	if key=="雜貨商人":
		modal.button("出售全部掉落物",390,401,500,64,func():
			var sold:=0
			for drop in g.battle.DROPS:
				if drop!="" and c.items.has(drop):
					sold+=int(c.items[drop])
					c.items.erase(drop)
			close()
			c.coin+=sold*200 # TODO 待拍板：材料售價
			g.persist()
			say("出售 %d 件　金幣 +%d"%[sold,sold*200]))
		for i in 2:
			var item=c.slots[i]
			modal.button("買 "+item+"　$100",390,202+i*90,500,65,func():
				close()
				if c.coin<100:
					say("金幣不足")
					return
				c.coin-=100
				c.items[item]+=1
				refresh()
				g.persist()
				say("已購入 "+item))
	else:
		for i in 6:
			modal.button(Equipment.TIERS[i]+"　裝備預覽",391,160+i*75,498,60,equipment.bind(i))

func attack(i):
	g.battle.request(i)
	if not g.battle.target.is_empty():
		step(4)
	if i>=0 and Skills.LIST[int(c.job)][i] in c.skills and g.battle.zone>0:
		step(5)

func equipment(tier: int=-1,slot: int=0):
	var preview:=tier>=0
	var job:=int(c.job)
	var m=open_page("裝備　／　"+Profiles.JOBS[job]+("　·　預覽" if preview else ""))
	for i in 9:
		var t:=tier if preview else int(c.gear[i].tier)
		var b=m.button(Equipment.PARTS[job][i],60+i%3*213,104+i/3*186,196,172,equipment.bind(tier,i),i==slot)
		b.icon=Equipment.gear(job,t,i)
		b.expand_icon=true
		b.icon_alignment=HORIZONTAL_ALIGNMENT_CENTER
		b.vertical_icon_alignment=VERTICAL_ALIGNMENT_TOP
		if not preview and c.gear[i].get("broken",false):
			b.icon=null
			b.text="空位"
		if not preview and not c.gear[i].worn:
			b.modulate=Color("a4a4a4")
	var item=c.gear[slot]
	var t:=tier if preview else int(item.tier)
	var n:=0 if preview else int(item.plus)
	m.text("%s　%s +%d"%[Equipment.TIERS[t],Equipment.PARTS[job][slot],n],695,142,545,70,30,GOLD)
	m.text("職業　%s\n等級　%d%s\n%s +%d　（試算）"%[Profiles.JOBS[job],Equipment.LEVELS[t],"　新手裝備可直接穿戴" if t==0 else "","攻擊" if slot<2 else "防禦",1+t+n],695,223,545,165,23)
	if not preview:
		if item.get("broken",false):
			m.text("強化失敗，裝備已消失",695,455,545,70,24,GOLD)
			return
		m.button("強化",780,589,380,62,enhance_page.bind(slot))
		m.button("卸下" if item.worn else "穿戴",780,438,380,65,func():
			var result=Equipment.toggle(c,item)
			g.persist()
			equipment(-1,slot)
			modal.text(result,735,535,470,44,20,GOLD),true)
	else:
		m.button("返回商店",780,438,380,65,npc.bind("武器商人"))

func skills(idx:=0):
	var job:=int(c.job)
	var m=open_page("技能　／　"+Profiles.JOBS[job])
	for i in 11:
		var title=Skills.LIST[job][i]
		var b=m.button(title,42+i%4*177,103+i/4*181,161,164,skills.bind(i),i==idx,19)
		b.icon=Equipment.skill(job,i)
		b.expand_icon=true
		b.icon_alignment=HORIZONTAL_ALIGNMENT_CENTER
		b.vertical_icon_alignment=VERTICAL_ALIGNMENT_TOP
		if title not in c.skills:
			b.modulate=Color("949baa")
	var key=Skills.LIST[job][idx]
	var required=Skills.required(job,idx)
	m.text(key+"　Lv."+str(required),780,146,440,60,30,GOLD)
	var passive=key in Skills.PASSIVE
	m.text("被動" if passive else "魔力 %d　冷卻 %.1f 秒"%[Skills.cost(idx),Skills.recovery(idx)],780,216,440,65,21)
	if key not in c.skills:
		m.button("使用技能書學習",834,333,320,65,func():
			if c.level<required:
				m.text("等級不足",820,414,350,50)
				return
			if c.items.get("技能書·"+key,0)>0:
				c.skills.append(key)
				c.items.erase("技能書·"+key)
				g.persist()
				skills(idx),true)
	elif not passive:
		m.text("放到技能按鈕",780,289,440,43,21,GOLD)
		for i in 4:
			m.button(str(i+1),806+i*100,344,88,55,func():c.buttons[i]=idx;g.persist();close())
		for i in range(2,8):
			m.button("F"+str(i+1),800+(i-2)%3*135,443+(i-2)/3*65,120,52,func():c.slots[i]=key;refresh();g.persist();close())
	else:
		m.text("已學習　·　被動生效",780,325,440,60,21,GOLD)

const Pets := preload("res://companions.gd")
func pet_page():
	var m=open_page("寵物　／　項圈")
	for i in 5:
		var y:=108+i*103
		m.text(Pets.NAMES[i],53,y,170,65,23,GOLD)
		var owned=c.pets.filter(func(p):return p.kind==i)
		if owned.is_empty():
			m.text("出沒地　"+ZONES[Pets.AREAS[i]][0],223,y,352,65,22)
			if g.battle.zone==Pets.AREAS[i]:
				for n in 2:
					var food=["肉","胡蘿蔔"][n]
					m.button(food+"捕捉",636+n*217,y,200,57,func():
						var result=g.battle.pets.capture(food)
						g.persist()
						close()
						say(result))
			continue
		var p=owned[0]
		m.text("Lv.%d　HP %d　忠誠 %d　經驗 %d"%[p.level,p.hp,p.loyal,p.xp],217,y,383,65,19)
		m.button("收回" if p.out else "召喚",605,y,134,59,func():
			g.battle.pets.summon({} if p.out else p)
			g.persist()
			pet_page()).disabled=p.hp<=0
		m.button(["跟隨","攻擊","待命"][int(p.mode)],750,y,135,59,func():
			p.mode=(int(p.mode)+1)%3
			g.persist()
			pet_page())
		var food:="胡蘿蔔" if i==3 else "肉"
		m.button(("餵食" if p.hp>0 else "復活")+" · "+food,901,y,252,59,func():
			if c.items[food]>0:
				c.items[food]-=1
				p.hp=50
				p.loyal=mini(100,int(p.loyal)+10)
				g.persist()
				pet_page()
			else:
				close()
				say("食物不足"))
	m.text("靠近野生寵物後使用肉或胡蘿蔔　·　點模式切換跟隨、攻擊、待命",40,643,1200,56,20,GOLD)

func enhance_page(i):
	var m=open_page("裝備強化")
	m.button("強化石圖示",110,470,212,56,preview_asset.bind("06-道具介面/強化石"))
	var item=c.gear[i]
	var stone:="武器強化石" if i<2 else "防具強化石"
	var desc="已達上限" if item.plus>=10 else "成功率 100%" if item.plus<4 else "成功率 20%　·　失敗會失去裝備與強化石"
	m.text("%s +%d　／　%s × %d"%[Equipment.PARTS[int(c.job)][i],item.plus,stone,c.items[stone]],90,152,1100,65,30,GOLD)
	m.text(desc,60,228,1160,78,26)
	m.button("返回裝備",320,366,289,66,equipment.bind(-1,i))
	m.button("確定消耗一顆強化石",655,366,310,66,func():
		var result=Equipment.enhance(c,i,randf())
		g.persist()
		close()
		say(result),true).disabled=item.plus>=10 or item.get("broken",false)
	m.text("\n".join(c.enhancements.slice(-4)),120,465,1040,196,22,GOLD)

func preview_asset(asset:String):
	var m=open_page("首發圖鑑　／　美術參考")
	var art:=TextureRect.new()
	art.texture=Equipment.sheet(asset)
	art.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	art.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	m.frame(art,100,98,1080,580)
	if art.texture==null:
		m.text("待補素材",200,300,880,65)
