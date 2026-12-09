extends Control

const DB = preload("res://data.gd")
const Career = preload("res://career.gd")
var db = DB.new()
var career = Career.new()
var root: VBoxContainer
var body: VBoxContainer
var status: Label
var country = ""
var league_id = ""
var slot = 0
var manager = "Treinador"
var club_search = ""
var list_box: VBoxContainer
var dialog: FileDialog
var screen_name = ""

func _ready():
	var theme_native = Theme.new()
	theme_native.default_font_size = 23
	theme = theme_native
	db.load_default()
	show_menu()

func panel_style(color: Color, radius: int = 16) -> StyleBoxFlat:
	var s = StyleBoxFlat.new()
	s.bg_color = color
	s.set_corner_radius_all(radius)
	s.content_margin_left = 18
	s.content_margin_right = 18
	s.content_margin_top = 12
	s.content_margin_bottom = 12
	return s

func label(text: String, size_px: int = 23, color: Color = Color("#e7edf8")) -> Label:
	var l = Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size",size_px)
	l.add_theme_color_override("font_color",color)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	return l

func button(text: String, action: Callable, primary: bool = false, parent = null) -> Button:
	var b = Button.new()
	b.text = text
	b.custom_minimum_size.y = 60
	b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	b.add_theme_stylebox_override("normal",panel_style(Color("#b88a35") if primary else Color("#1c2b42")))
	b.add_theme_stylebox_override("hover",panel_style(Color("#485b79")))
	b.add_theme_stylebox_override("pressed",panel_style(Color("#36465e")))
	b.add_theme_color_override("font_color",Color("#101723") if primary else Color("#f0f4fa"))
	b.pressed.connect(action)
	if parent == null:
		body.add_child(b)
	else:
		parent.add_child(b)
	return b

func page(title: String, subtitle: String):
	if is_instance_valid(root):
		remove_child(root)
		root.queue_free()
	root = VBoxContainer.new()
	add_child(root)
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.offset_left = 24
	root.offset_right = -24
	root.offset_top = 24
	root.offset_bottom = -24
	root.add_theme_constant_override("separation",14)
	root.add_child(label("CLUBE CAMPEÃO  /  WORLD 3.0",20,Color("#e4ba65")))
	root.add_child(label(title,40))
	root.add_child(label(subtitle,20,Color("#a8b6cc")))
	var scroll = ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	root.add_child(scroll)
	body = VBoxContainer.new()
	body.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	body.add_theme_constant_override("separation",12)
	scroll.add_child(body)
	status=label("",17,Color("#e4ba65"))
	root.add_child(status)

func show_menu():
	screen_name = "menu"
	page("Sua carreira começa aqui","NATIVO • ALFA 0.1 • OFFLINE")
	button("NOVA CARREIRA",show_slots.bind(true),true)
	button("CONTINUAR CARREIRA",show_slots.bind(false))
	button("DATAPACK",show_datapack)
	body.add_child(label("Banco de dados",28))
	body.add_child(label("Demonstração • 20 clubes" if db.is_demo else "%d clubes cadastrados • %d países com ligas disponíveis" % [db.club_count,db.countries.size()]))
	body.add_child(label("Primeiro teste nativo. Competições em turno e returno simplificados. Saves web não são importados.",18,Color("#9eacc1")))

func show_slots(create: bool):
	page("Carreiras","Escolha um dos três espaços locais.")
	for i in range(3):
		var data = career.read_slot(i)
		if data.is_empty():
			var b = button("Slot %d  •  Vazio" % (i+1),choose_slot.bind(i))
			b.disabled = not create
		else:
			var b = button("Slot %d  •  %s  |  %s" % [i+1,data.club_name,data.season],open_slot.bind(i))
			b.disabled = create
	button("VOLTAR",show_menu)
	if create:
		body.add_child(label("Os slots ocupados não serão sobrescritos.",18))

func choose_slot(i: int):
	slot=i
	country=""
	league_id=""
	club_search=""
	show_countries()

func open_slot(i: int):
	var data = career.read_slot(i)
	if not data.is_empty():
		career.state=data
		slot=i
		show_home()

func show_datapack():
	page("DataPack","Importe o ZIP original sem extrair.")
	body.add_child(label("Banco atual: demonstração" if db.is_demo else "Banco atual: %d clubes" % db.club_count,26))
	button("IMPORTAR ZIP",select_zip,true)
	button("VOLTAR",show_menu)
	body.add_child(label("Selecione ClubeCampeaoWorld_Datapack.zip. Os escudos e jogadores ficam disponíveis localmente. A primeira leitura pode levar alguns segundos.",18))

func select_zip():
	dialog=FileDialog.new()
	dialog.file_mode=FileDialog.FILE_MODE_OPEN_FILE
	dialog.access=FileDialog.ACCESS_FILESYSTEM
	dialog.add_filter("*.zip","DataPack ZIP")
	add_child(dialog)
	dialog.file_selected.connect(import_zip)
	dialog.popup_centered_ratio(0.92)

func import_zip(path: String):
	dialog.queue_free()
	status.text="Importando banco..."
	await get_tree().process_frame
	var error=db.load_zip(path)
	if error!="":
		status.text=error
	else:
		show_datapack()
		status.text="DataPack importado: %d clubes." % db.club_count

func show_countries():
	page("Novo treinador","1 / 3 • País")
	var name_input=LineEdit.new()
	name_input.text=manager
	name_input.placeholder_text="Nome do treinador"
	name_input.custom_minimum_size.y=58
	name_input.text_changed.connect(func(t): manager=t)
	body.add_child(name_input)
	button("VOLTAR",show_menu)
	for c in db.countries:
		button(str(c),choose_country.bind(c))

func choose_country(c: String):
	country=c
	page("Escolha a divisão","2 / 3 • "+country)
	button("VOLTAR",show_countries)
	for id in db.leagues_in(country):
		var l=db.leagues[id]
		button("%s  •  %d clubes" % [l.name,l.ids.size()],choose_league.bind(id))

func choose_league(id: String):
	league_id=id
	club_search=""
	page("Escolha seu clube","3 / 3 • "+str(db.leagues[id].name))
	button("VOLTAR",choose_country.bind(country))
	var search=LineEdit.new()
	search.placeholder_text="Buscar clube..."
	search.custom_minimum_size.y=58
	body.add_child(search)
	list_box=VBoxContainer.new()
	list_box.add_theme_constant_override("separation",8)
	body.add_child(list_box)
	search.text_changed.connect(filter_clubs)
	filter_clubs("")

func filter_clubs(query: String):
	for child in list_box.get_children():
		list_box.remove_child(child)
		child.queue_free()
	for id in db.leagues[league_id].ids:
		var c=db.clubs[id]
		if query.strip_edges()!="" and not str(c.name).to_lower().contains(query.to_lower()):
			continue
		button("%s  •  GER %d" % [c.name,int(c.get("rating",65))],confirm_club.bind(id),false,list_box)

func confirm_club(id: String):
	var c=db.clubs[id]
	page(str(c.name),"Confirme sua escolha")
	var texture=db.crest(id)
	if texture!=null:
		var icon=TextureRect.new()
		icon.texture=texture
		icon.custom_minimum_size=Vector2(112,112)
		icon.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
		icon.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		body.add_child(icon)
	body.add_child(label("Treinador: "+manager))
	body.add_child(label("Caixa inicial: "+money(float(c.get("balance",0)))))
	if db.leagues[league_id].ids.size()>24:
		body.add_child(label("Esta liga usará um grupo provisório nesta alfa."))
	button("INICIAR CARREIRA",create_career.bind(id),true)
	button("VOLTAR",choose_league.bind(league_id))

func create_career(id: String):
	if manager.strip_edges()=="":
		manager="Treinador"
	var saved=career.new_career(manager,id,db.leagues[league_id],db.clubs,db.is_demo,slot)
	show_home()
	if not saved:
		status.text="A carreira está aberta, mas houve erro ao salvar."

func money(value: float) -> String:
	return "R$ %.2f mi" % (value/1000000.0)

func nav():
	var row=HBoxContainer.new()
	body.add_child(row)
	for entry in [["INÍCIO",show_home],["ELENCO",show_squad],["TABELA",show_table],["JOGOS",show_history]]:
		var b=button(entry[0],entry[1],false,row)
		b.size_flags_horizontal=Control.SIZE_EXPAND_FILL
		b.add_theme_font_size_override("font_size",18)

func show_home():
	var s=career.state
	page(str(s.club_name),"%s  •  %d  •  %s" % [s.manager,int(s.season),s.league])
	nav()
	var row=s.teams[s.club]
	body.add_child(label("%d PONTOS  |  %dº LUGAR" % [int(row.pts),career.table().find(s.club)+1],30,Color("#e4ba65")))
	body.add_child(label("Caixa  "+money(s.balance)+"  •  Jogos  "+str(int(row.p))))
	var current=int(s.round)
	if current<s.fixtures.size():
		var next=""
		for m in s.fixtures[current]:
			if m.home==s.club or m.away==s.club:
				next=str(s.teams[m.home].name)+"  ×  "+str(s.teams[m.away].name)
		body.add_child(label("RODADA %d / %d" % [current+1,s.fixtures.size()],20))
		body.add_child(label(next if next!="" else "Folga nesta rodada",30))
		button("SIMULAR RODADA",simulate_round,true)
	else:
		body.add_child(label("TEMPORADA ENCERRADA",30))
		body.add_child(label("A transição de temporada e os acessos serão portados posteriormente.",18))
	button("TÁTICA  •  "+str(s.formation),show_tactics)
	if not s.history.is_empty():
		var last=s.history.back()
		body.add_child(label("Último resultado"))
		body.add_child(label("%s %d × %d %s" % [last.home,int(last.hg),int(last.ag),last.away],26))
	button("SALVAR E SAIR",save_and_exit)

func simulate_round():
	var result=career.next_round()
	var saved=career.save()
	if result.is_empty():
		show_home()
	else:
		show_result(result)
	if not saved:
		status.text="Erro ao salvar. Não feche antes de tentar salvar novamente."

func show_result(r: Dictionary):
	page("Apito final","Rodada "+str(int(r.round)))
	body.add_child(label(str(r.home)+"  ×  "+str(r.away),28))
	body.add_child(label("%d   —   %d" % [int(r.hg),int(r.ag)],56,Color("#e4ba65")))
	for item in [["Finalizações","shots"],["No alvo","target"],["Gols esperados","xg"]]:
		var k=item[1]
		body.add_child(label("%s    |    %s    |    %s" % ["%.2f" % float(r.home_stats[k]) if k=="xg" else str(int(r.home_stats[k])),item[0],"%.2f" % float(r.away_stats[k]) if k=="xg" else str(int(r.away_stats[k]))]))
	button("CONTINUAR",show_home,true)

func show_tactics():
	page("Tática","Formação para a simulação rápida.")
	for f in ["4-3-3","4-4-2","3-5-2","5-3-2"]:
		button(f+("  •  ATUAL" if career.state.formation==f else ""),set_formation.bind(f),career.state.formation==f)
	button("VOLTAR",show_home)

func set_formation(f: String):
	career.state.formation=f
	career.save()
	show_tactics()

func show_squad():
	page("Elenco",str(career.state.club_name))
	nav()
	for p in career.state.players:
		body.add_child(label("%s  •  %s  •  %d anos  •  GER %d  /  POT %d" % [p.get("name","Jogador"),p.get("pos","?"),int(p.get("age",0)),int(p.get("rating",p.get("ovr",60))),int(p.get("potential",p.get("rating",60)))],20))

func show_table():
	page("Classificação",str(career.state.league))
	nav()
	body.add_child(label("#  CLUBE  |  J  V  E  D  SG  P",18,Color("#a8b6cc")))
	var rank=0
	for id in career.table():
		rank+=1
		var r=career.state.teams[id]
		body.add_child(label("%d. %s   |  %d  %d  %d  %d  %d  %d" % [rank,r.name,int(r.p),int(r.w),int(r.d),int(r.l),int(r.gf-r.ga),int(r.pts)],20,Color("#e4ba65") if id==career.state.club else Color("#e7edf8")))

func show_history():
	page("Jogos","Resultados salvos da carreira")
	nav()
	for i in range(career.state.history.size()-1,-1,-1):
		var r=career.state.history[i]
		button("R%d  •  %s %d × %d %s" % [int(r.round),r.home,int(r.hg),int(r.ag),r.away],show_result.bind(r))

func save_and_exit():
	if career.save():
		show_menu()
	else:
		status.text="Não foi possível salvar. Tente novamente."
