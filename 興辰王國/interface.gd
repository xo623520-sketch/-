extends Control

const Profiles := preload("res://profiles.gd")
const Compass := preload("res://compass.gd")
const INK := Color("0b192ff5")
const GOLD := Color("f6d590")
const LIGHT := Color("f5f1e5")
const Equipment := preload("res://equipment.gd")
var info: Label

func frame(node: Control,x,y,w,h):
	add_child(node)
	node.position=Vector2(x,y)
	node.size=Vector2(w,h)
	return node

func skin(color: Color,radius:=8) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color=color
	s.border_color=Color("ba955c")
	s.set_border_width_all(1)
	s.set_corner_radius_all(radius)
	return s

func block(x,y,w,h,color:=INK):
	var p := Panel.new()
	p.add_theme_stylebox_override("panel",skin(color))
	return frame(p,x,y,w,h)

func text(value,x,y,w,h,px:=22,color:=LIGHT,center:=true) -> Label:
	var l := Label.new()
	l.text=value
	l.mouse_filter=Control.MOUSE_FILTER_IGNORE
	l.add_theme_font_size_override("font_size",px)
	l.add_theme_color_override("font_color",color)
	l.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER if center else HORIZONTAL_ALIGNMENT_LEFT
	l.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
	return frame(l,x,y,w,h)

func button(value,x,y,w,h,fn: Callable,primary:=false,px:=21) -> Button:
	var b := Button.new()
	b.text=value
	b.focus_mode=Control.FOCUS_NONE
	b.add_theme_font_size_override("font_size",px)
	b.add_theme_color_override("font_color",Color("2a1c13") if primary else LIGHT)
	b.add_theme_color_override("font_hover_color",Color.WHITE)
	b.add_theme_stylebox_override("normal",skin(GOLD if primary else Color("132b49f5")))
	b.add_theme_stylebox_override("hover",skin(Color("44557a")))
	b.add_theme_stylebox_override("pressed",skin(Color("996428")))
	b.add_theme_stylebox_override("disabled",skin(Color("223044")))
	b.pressed.connect(fn)
	return frame(b,x,y,w,h)

func wipe():
	for node in get_children():
		remove_child(node)
		node.queue_free()
	info=null

func notify_user(value):
	if is_instance_valid(info):
		info.text=value

func sprite(x,y,w,h) -> TextureRect:
	var tex=Equipment.sheet("06-道具介面/登入封面只顯示1服")
	if not tex:
		return null
	var t := TextureRect.new()
	t.texture=tex
	t.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	t.mouse_filter=Control.MOUSE_FILTER_IGNORE
	return frame(t,x,y,w,h)
