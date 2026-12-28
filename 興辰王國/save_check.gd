extends SceneTree

func _init():
	var args=OS.get_cmdline_user_args()
	var db=preload("res://profiles.gd").new()
	if args.size()!=2 or not args[1].is_valid_int():
		quit(2)
		return
	db.file="user://qa-process-"+args[1]+".json"
	db.restore()
	if args[0]=="write":
		if not db.login("測試旅人",true,true) or db.create("行者",0,1)!="":
			quit(1)
			return
		var c=db.roster()[0]
		db.upgrade(c)
		c.coin=34321
		c.skills.append("重擊斬")
		c.slots[6]="重擊斬"
		c.pets.append({"kind":3,"hp":45,"level":2,"loyal":60,"xp":2,"mode":1,"out":false})
		c.settings.shadows=false
		c.gear[0].plus=3
		c.zone=4
		c.x=2
		quit(0 if db.save() else 1)
		return
	if db.account!="測試旅人" or db.roster().is_empty():
		quit(1)
		return
	var c=db.roster()[0]
	if c.coin!=34321 or c.slots[6]!="重擊斬" or c.gear[0].plus!=3 or c.settings.shadows or c.zone!=4 or c.pets[0].level!=2:
		quit(1)
		return
	print("REOPEN PASS")
	for suffix in ["",".bak"]:
		DirAccess.remove_absolute(db.file+suffix)
	quit(0)
