extends "res://interface.gd"

signal entered
var db
var job := 0
var sex := 0
var draft := ""
var entry: LineEdit
var figure: Control
var selected := {}
var countdown: Button
const DESCRIPTIONS := ["守住前線，近身迎擊","拉開距離，連續射擊","伺機出手，擅長暴擊","控制敵群，範圍爆發"]

func start(store):
	db=store
	size=Vector2(1280,720)
	if db.account.is_empty():
		login()
	else:
		listing()

func field(hint,x,y,w) -> LineEdit:
	var input := LineEdit.new()
	input.placeholder_text=hint
	input.max_length=12
	input.add_theme_font_size_override("font_size",23)
	input.alignment=HORIZONTAL_ALIGNMENT_CENTER
	return frame(input,x,y,w,54)

func login():
	wipe()
	block(0,0,1280,720)
	var cover := sprite(0,0,1280,720)
	if not cover:
		text("星辰王國",250,36,780,96,64,GOLD)
	block(228,153,250,219,Color("081933"))
	text("王國公告",238,173,230,36,25,GOLD)
	text("新手村開放探索\n橋北可找傳送師\n進度僅存這台裝置",238,219,230,125,20)
	block(808,153,244,219,Color("081933"))
	text("伺服器",819,173,222,36,25,GOLD)
	text("１服　星辰王國",819,234,222,45,24)
	text("新服推薦　·　流暢",819,291,222,38,19,Color("85e3c1"))
	block(0,477,1280,245,Color("08162c"))
	text("本機試玩　／　輸入新名稱即可建立獨立存檔，請勿輸入密碼",80,490,1120,37,20,GOLD)
	entry=field("本機帳號",300,542,410)
	entry.text=db.data.remember
	var remember := CheckBox.new()
	remember.text="記住帳號"
	remember.button_pressed=not entry.text.is_empty()
	var stay := CheckBox.new()
	stay.text="下次自動進入"
	for pair in [[remember,380],[stay,600]]:
		pair[0].add_theme_font_size_override("font_size",21)
		frame(pair[0],pair[1],606,230,44)
	var go := func():
		if db.login(entry.text.strip_edges(),remember.button_pressed,stay.button_pressed):
			listing()
		else:
			notify_user(db.warning if db.blocked else "請用 1–12 個中英文字、數字或底線，並確認可以存檔")
	button("進入星辰王國",732,542,248,54,go,true,24)
	entry.text_submitted.connect(func(_t):go.call())
	info=text(db.warning,50,661,1180,39,20,GOLD)

func logout():
	db.account=""
	db.data.until=0
	db.save()
	login()

func listing():
	wipe()
	selected={}
	block(0,0,1280,720)

	block(290,36,700,650)
	text("選擇角色",320,56,640,48,31,GOLD)
	var i := 0
	for c in db.roster():
		var pending: bool=c.delete_at>0
		var line := "%s　　%s %s　　Lv.%d　　新手村"%[c.title,Profiles.JOBS[int(c.job)],["男","女"][int(c.sex)],c.level]
		button(line,314,114+i*57,513,50,choose.bind(c)).disabled=pending
		button("確認刪除" if pending else "刪除",838,114+i*57,124,50,ask_delete.bind(c,pending))
		i+=1
	if i==0:
		text("還沒有角色，從建立第一位冒險者開始。",302,270,676,54,24)
	info=text(db.warning,304,574,672,34,18,GOLD)
	button("切換帳號",317,615,204,51,logout)
	button("建立新角色",536,615,426,51,begin,true).disabled=i>=Profiles.LIMIT

func ask_delete(c: Dictionary,pending: bool):
	wipe()
	block(0,0,1280,720)
	selected=c
	text("刪除角色　·　"+c.title,220,164,840,68,34,GOLD)
	text("完成後將失去這個角色及所有物品。",200,251,880,58,24)
	button("取消刪除",346,415,260,60,func(): c.delete_at=0;db.save();listing())
	if not pending:
		button("開始等待",650,415,280,60,func():
			c.delete_at=int(Time.get_unix_time_from_system())+Profiles.WAIT
			db.save()
			ask_delete(c,true))
	else:
		countdown=button("等待確認",650,415,280,60,func():
			if db.remove(c):
				listing()
			else:
				notify_user("尚未到期或寫入失敗"))
		countdown.disabled=true
	info=text("",200,503,880,48)

func choose(c):
	if c.delete_at>0:
		return
	db.active=c
	entered.emit()

func begin():
	draft=""
	create_screen(0,0)

func create_screen(j: int,s: int):
	if is_instance_valid(entry) and entry.get_parent()==self and entry.placeholder_text=="角色名字":
		draft=entry.text
	wipe()
	job=j
	sex=s
	block(0,0,1280,720)
	block(0,0,1280,720,Color(["343445","173b37","2c233c","162c4c"][j]))
	block(0,0,1280,720,Color("05132966")).mouse_filter=Control.MOUSE_FILTER_IGNORE
	block(54,96,244,466)
	text("選擇職業",66,117,220,45,27,GOLD)
	for i in 4:
		button(Profiles.JOBS[i],77,183+76*i,198,60,create_screen.bind(i,s),j==i,25)
	for i in 2:
		button(["男","女"][i],77+103*i,491,95,50,create_screen.bind(j,i),s==i)
	figure=text(Profiles.JOBS[j]+"　"+["男","女"][s]+"\n人物模型待交付",352,25,554,554,30,GOLD)
	block(935,96,290,466)
	text(Profiles.JOBS[j],950,116,260,57,36,GOLD)
	text(DESCRIPTIONS[j],950,185,260,43,20)
	var v=Profiles.STATS[j]
	text("生命　%d　 魔力　%d\n攻擊　%d　  防禦　%d"%v,948,237,264,88,21)
	text("代表技能",950,345,260,38,21,GOLD)
	text("　·　".join(Profiles.MOVES[j].slice(0,2)),942,389,276,48,20)
	button("配點尚未開放",965,478,230,50,func():pass).disabled=true
	block(0,583,1280,137)
	button("返回",65,608,175,58,listing)
	entry=field("角色名字",338,610,422)
	entry.text=draft
	button("建立角色",785,608,280,58,submit,true,25)
	entry.text_submitted.connect(func(_t):submit())
	info=text("此階段為測試數值",50,671,1180,35,18,GOLD)

func submit():
	var msg: String=db.create(entry.text.strip_edges(),job,sex)
	if msg=="":
		listing()
	else:
		notify_user(msg)

func _process(_dt):
	if is_instance_valid(figure):
		figure.position.y=25+sin(Time.get_ticks_msec()*0.0024)*4
	if is_instance_valid(countdown) and not selected.is_empty():
		var left := maxi(0,ceili(selected.delete_at-Time.get_unix_time_from_system()))
		countdown.disabled=left>0
		countdown.text="再等 %d 秒"%left if left else "確定永久刪除"
