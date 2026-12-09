extends RefCounted

const PACK = "user://world-datapack.zip"
var clubs: Dictionary = {}
var leagues: Dictionary = {}
var countries: Array = []
var logos: Dictionary = {}
var pack_path = ""
var is_demo = true
var club_count = 0

func key(value) -> String:
	if value is float or value is int:
		return str(int(value))
	return str(value)

func load_default():
	if FileAccess.file_exists(PACK) and load_zip(PACK) == "":
		return
	var raw = JSON.parse_string(FileAccess.get_file_as_string("res://data/demo.json"))
	if raw is Dictionary:
		build(raw, true)

func load_zip(path: String) -> String:
	var reader = ZIPReader.new()
	if reader.open(path) != OK:
		return "Não foi possível abrir o ZIP."
	if not reader.file_exists("datapack.json"):
		reader.close()
		return "O ZIP precisa conter datapack.json na raiz."
	var bytes = reader.read_file("datapack.json")
	reader.close()
	if bytes.size() > 80000000:
		return "Banco acima do limite desta versão."
	var raw = JSON.parse_string(bytes.get_string_from_utf8())
	if not raw is Dictionary or not raw.get("clubs") is Array or not raw.get("members") is Array or not raw.get("stages") is Array or not raw.get("competitions") is Array:
		return "Estrutura do DataPack incompatível."
	if raw.clubs.is_empty() or raw.clubs.size() > 15000:
		return "Quantidade de clubes inválida."
	if path != PACK:
		var result = DirAccess.copy_absolute(path, ProjectSettings.globalize_path(PACK + ".tmp"))
		if result != OK:
			return "Não foi possível copiar o DataPack para o jogo."
		result = DirAccess.rename_absolute(ProjectSettings.globalize_path(PACK + ".tmp"), ProjectSettings.globalize_path(PACK))
		if result != OK:
			return "Não foi possível guardar o DataPack."
	build(raw, false)
	pack_path = PACK
	return ""

func build(raw: Dictionary, demo: bool):
	clubs.clear()
	leagues.clear()
	countries.clear()
	is_demo = demo
	logos = raw.get("logos", {}) if raw.get("logos", {}) is Dictionary else {}
	var counts = {}
	for c in raw.get("clubs", []):
		if not c is Dictionary or not c.has("id") or not c.has("name"):
			continue
		var id = key(c.id)
		var country = str(c.get("countryName", "Outros"))
		clubs[id] = c
		counts[country] = int(counts.get(country, 0)) + 1
	club_count = clubs.size()
	var stages = {}
	for s in raw.get("stages", []):
		if s is Dictionary:
			stages[key(s.get("id"))] = key(s.get("competition"))
	var memberships = {}
	for m in raw.get("members", []):
		if not m is Dictionary:
			continue
		var id = key(m.get("club"))
		var comp = stages.get(key(m.get("stage")), "")
		if comp == "" or not clubs.has(id):
			continue
		if not memberships.has(comp):
			memberships[comp] = {}
		memberships[comp][id] = true
	for comp in raw.get("competitions", []):
		if not comp is Dictionary:
			continue
		var code = str(comp.get("code", ""))
		if not code.begins_with("D") or not code.substr(1).is_valid_int():
			continue
		var id = key(comp.get("id"))
		var ids = memberships.get(id, {}).keys()
		if ids.size() < 2:
			continue
		var country = str(clubs[ids[0]].get("countryName", "Outros"))
		if counts.get(country, 0) < 15 or (country == "Brasil" and code == "D5"):
			continue
		ids.sort_custom(func(a,b): return str(clubs[a].name).naturalnocasecmp_to(str(clubs[b].name)) < 0)
		leagues[id] = {"name":str(comp.get("name", "Liga")), "country":country, "ids":ids, "tier":int(code.substr(1))}
		if not countries.has(country):
			countries.append(country)
	countries.sort()

func leagues_in(country: String) -> Array:
	var ids = leagues.keys().filter(func(id): return leagues[id].country == country)
	ids.sort_custom(func(a,b): return int(leagues[a].tier) < int(leagues[b].tier))
	return ids

func crest(id: String):
	if pack_path == "" or not logos.has(id):
		return null
	var reader = ZIPReader.new()
	if reader.open(pack_path) != OK:
		return null
	var bytes = reader.read_file(str(logos[id]))
	reader.close()
	if bytes.is_empty():
		return null
	var img = Image.new()
	if img.load_webp_from_buffer(bytes) != OK:
		if img.load_png_from_buffer(bytes) != OK:
			return null
	return ImageTexture.create_from_image(img)
