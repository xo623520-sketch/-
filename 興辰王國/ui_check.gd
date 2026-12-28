extends Node
var failures := []
func test(ok: bool,label: String):
	if not ok:
		failures.append(label)
		push_error(label)

func snap(label):
	if DisplayServer.get_name()=="headless":
		return
	await RenderingServer.frame_post_draw
	var img := get_viewport().get_texture().get_image()
	img.resize(800,450)
	img.save_png("res://../screen-"+label+".png")

func press(ui,label: String):
	for b in ui.get_children():
		if b is Button and b.text.begins_with(label) and not b.disabled:
			b.pressed.emit()
			return
	test(false,"找不到按鈕 "+label)

func run(g):
	var db=g.db
	var gate=g.gate
	await get_tree().process_frame
	await snap("login")
	gate.entry.text="旅人"
	press(gate,"進入星辰")
	press(gate,"建立新角色")
	for j in 4:
		for s in 2:
			gate.create_screen(j,s)
			test(gate.figure!=null,"角色待補 %d %d"%[j,s])
			await get_tree().process_frame
	await snap("create")
	gate.entry.text="星澄"
	press(gate,"建立角色")
	test(db.roster().size()==1,"建立角色")
	test(db.create("星澄",1,0)!="" and db.create("官方測試",1,1)!="","名稱")
	press(gate,"星澄")
	await get_tree().process_frame
	test(g.dash!=null and not g.paused,"進入遊戲")
	var c=db.active
	var d=g.dash
	d.safe()
	test(d.info.text.contains("安全區"),"PVP")
	await snap("hud")
	d.keyboard(KEY_M)
	await snap("map")
	press(d.modal,"魔王城")
	var coin=c.coin
	press(d.modal,"自動尋路至")
	test(not g.path.is_empty() and g.path[-1]==Vector2(4,-14) and c.coin==coin and not g.paused,"不可傳送")
	g.stop_input()
	for k in [KEY_B,KEY_C,KEY_K,KEY_ENTER,KEY_ESCAPE]:
		d.keyboard(k)
		test(g.paused and d.modal!=null,"熱鍵 "+str(k))
		d.keyboard(KEY_ESCAPE)
		test(not g.paused,"關閉")
	d.keyboard(KEY_ESCAPE)
	press(d.modal,"陰影")
	test(not g.sun.shadow_enabled,"陰影")
	press(d.modal,"關閉")
	c.hp=1
	d.keyboard(KEY_F1)
	test(c.hp==41 and c.items["紅藥水"]==4,"F1")
	d.inventory()
	press(d.modal,"紅藥水")
	test(c.hp==81 and c.items["紅藥水"]==3,"點擊使用")
	d.equipment()
	await snap("gear")
	d.skills()
	await snap("skills")
	d.close()
	await catalog(g)
	await arena(g)
	g.hero.position=Vector3(1.5,0,9)
	g.leave(false)
	var store=preload("res://profiles.gd").new()
	store.file=db.file
	store.restore()
	test(store.data.accounts["旅人"][0].items["紅藥水"]==3 and store.data.accounts["旅人"][0].x==1.5 and not store.data.accounts["旅人"][0].settings.shadows,"讀檔")
	test(not db.remove(c),"阻擋立即刪除")
	press(gate,"刪除")
	press(gate,"開始等待")
	test(not db.remove(c),"等待刪除")
	press(gate,"取消刪除")
	test(db.roster().size()==1 and c.delete_at==0,"取消")
	c.delete_at=1
	test(db.remove(c) and db.roster().size()==0,"到期確認刪除")
	var out=FileAccess.open(db.file,FileAccess.WRITE)
	out.store_string("bad")
	out.close()
	store.restore()
	test(not store.warning.is_empty() and store.data.accounts["旅人"].size()==1,"備份還原")
	for suffix in ["",".bak",".new"]:
		if FileAccess.file_exists(db.file+suffix):
			DirAccess.remove_absolute(db.file+suffix)
	print("UI CHECK errors=",failures)
	get_tree().quit(0 if failures.is_empty() else 1)

func arena(g):
	var a=g.battle
	var d=g.dash
	var c=g.db.active
	var hero=g.hero
	hero.position=Vector3(4,0,-13)
	d.npc("傳送師")
	press(d.modal,"櫻花林")
	press(d.modal,"取消")
	test(c.coin==100000 and a.zone==0 and a.pending==-1,"取消傳送")
	c.coin=4999
	d.npc("傳送師")
	press(d.modal,"櫻花林")
	press(d.modal,"確定")
	test(c.coin==4999 and a.zone==0 and d.info.text=="金幣不足","金幣不足")
	c.coin=100000
	d.npc("傳送師")
	press(d.modal,"世界 BOSS")
	press(d.modal,"確定")
	test(c.coin==95000 and a.zone==7,"確認傳送")
	await get_tree().physics_frame
	hero.position=Vector3(-3,0,12)
	a.pending=8
	test(a.pay(8,19).contains("晚上") and c.coin==95000,"非八點")
	a.pending=8
	c.coin=24999
	test(a.pay(8,20)=="金幣不足" and c.coin==24999,"報名餘額不足")
	c.coin=95000
	a.pending=8
	test(a.pay(8,20).contains("成功") and c.coin==70000 and a.mobs.size()==1,"八點報名")
	a.pending=8
	test(a.pay(8,20).contains("重複") and c.coin==70000,"不能重複")
	hero.position=Vector3(0,0,12)
	a.grace=0
	a.clock+=1
	for n in 4:
		a.phase=n
		a.warn()
		var old=c.hp
		hero.position=a.impact+Vector3.RIGHT*(a.MOVES[n][1]+0.1)
		a.resolve()
		test(c.hp==old,"圈外 "+str(n))
		a.phase=n
		a.warn()
		hero.position=a.impact
		a.resolve()
		test(c.hp<old and c.hp>0,"圈內 "+str(n))
		c.hp=95
		hero.position=Vector3(0,0,12)
	a.effects.clear()
	a.ai(a.mobs[0],0.02)
	test(c.hp==95,"遠距近戰")
	for i in 55:
		await get_tree().physics_frame
	await snap("altar")
	var hero_screen=g.camera.unproject_position(hero.position+Vector3.UP)
	var boss_screen=g.camera.unproject_position(Vector3(0,1.5,0))
	if DisplayServer.get_name()!="headless":
		test(hero_screen.y<563 and boss_screen.y>90,"玩家與祭壇可見")
	if "--long" in OS.get_cmdline_user_args():
		hero.position=Vector3(2.5,0,2.5)
		a.grace=99
		a.boss_timer=99
		for pt in [Vector3(5.5,0,2.5),Vector3(5.5,0,5.5),Vector3(2.5,0,5.5),Vector3(2.5,0,2.5)]:
			g.go(pt)
			for k in 130:
				await get_tree().physics_frame
				test(not Rect2(2.91,2.91,2.18,2.18).has_point(Vector2(hero.position.x,hero.position.z)),"石柱穿模")
				if g.path.is_empty():
					break
			test(hero.position.distance_to(pt)<0.12,"繞柱抵達 "+str(pt)+" "+str(hero.position))
		g.reset_camera()
	for n in 10:
		g.travel(1+n%6)
		await get_tree().physics_frame
		test(a.mobs.size()==4 and a.grace>1,"出生 "+str(n))
		for m in a.mobs:
			test(m.body.position.distance_to(hero.position)>=8 and not m.aggro,"距離保護")
		if "--long" in OS.get_cmdline_user_args():
			for t in 115:
				await get_tree().physics_frame
			test(a.mobs.all(func(mob):return not mob.aggro),"保護期間不追擊")
		test(c.hp==95,"入圖無損")
	g.travel(1)
	for i in 50:
		await get_tree().physics_frame
	d.pet_page()
	d.close()
	a.target=a.mobs[0]
	await snap("forest")
	var m=a.target
	var prev=m.hp
	a.strike()
	test(m.hp==prev and not g.path.is_empty(),"遠處不能普攻")
	g.stop_input()
	hero.position=m.body.position+Vector3(0,0,1)
	hero.rotation.y=0
	a.cooldown=0
	var mana=c.mp
	a.request(0)
	a.strike()
	test(m.hp<prev and c.mp<mana and a.cd.has("月光彈"),"技能命中")
	a.hit(m,999,true)
	test(c.coin>70000 and c.xp>0 and a.drops.size()==1,"擊殺收益")
	a.tick(0.02)
	test(c.items.has("花蜜"),"拾取")
	if "--long" in OS.get_cmdline_user_args():
		var count=a.mobs.size()
		a.auto=true
		for tick in 700:
			await get_tree().physics_frame
			if a.mobs.size()<count:
				break
		test(a.mobs.size()<count,"掛機擊殺")
		print("AUTO CHECK remaining ",a.mobs.size())
	c.hp=10
	g.travel(0)
	test(c.hp==95 and c.mp==160,"回村恢復")
	print("ARENA CHECK 10 arrivals + 4 danger zones + fees + loot")

func catalog(g):
	var gear=preload("res://equipment.gd")
	var art_count:=0
	var d=g.dash
	for j in 4:
		for tier in 6:
			for k in 9:
				test(gear.gear(j,tier,k)!=null,"裝備圖格")
				art_count+=1
		for i in 11:
			test(gear.skill(j,i)!=null,"技能圖格")
	for z in 8:
		d.show_art(z)
		for l in d.modal.get_children():
			if l is TextureRect:
				test(l.texture!=null,"首發地圖 "+str(z))
		d.close()
	for key in ["04-世界BOSS深海海妖王/深海海妖王","04-世界BOSS深海海妖王/深海海妖王技能4招","05-怪物24/死亡騎士-魔王城","06-道具介面/強化石","06-道具介面/掉落物圖示","06-道具介面/道具圖示","06-道具介面/飾品圖示","06-道具介面/登入封面只顯示1服"]:
		test(gear.sheet(key)!=null,key)
	var c=g.db.active.duplicate(true)
	var item=c.gear[0]
	test(gear.toggle(c,item)=="已卸下" and gear.toggle(c,item)=="已裝備","穿脫")
	item.job=1
	test(gear.toggle(c,item)=="職業不符","職業限制")
	item.job=3
	for i in 4:
		gear.enhance(c,0,0.99)
	test(item.plus==4,"安定")
	gear.enhance(c,0,0.199)
	test(item.plus==5,"20% 內")
	gear.enhance(c,0,0.20)
	test(item.broken and not item.worn and c.items["武器強化石"]==0,"失敗消耗")
	c.gear[1].plus=10
	c.items["武器強化石"]=1
	gear.enhance(c,1,0)
	test(c.gear[1].plus==10 and c.items["武器強化石"]==1,"上限")
	print("ASSETS CHECK ",art_count," equipment slots + 44 skills + 8 maps")
	await get_tree().process_frame
