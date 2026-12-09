extends RefCounted

var state: Dictionary = {}
const SAVE_PREFIX = "user://career_native_"

func new_career(manager: String, club_id: String, league: Dictionary, catalog: Dictionary, demo: bool, slot: int):
	var ids = league.ids.duplicate()
	# Large divisions use a clearly labelled provisional group, not a fabricated official format.
	var grouped = ids.size() > 24
	if grouped:
		var groups = int(ceil(float(ids.size()) / (6.0 if ids.size() == 96 else 20.0)))
		var offset = ids.find(club_id) % groups
		var group = []
		for i in range(ids.size()):
			if i % groups == offset:
				group.append(ids[i])
		ids = group
	var selected = catalog[club_id]
	var teams = {}
	for id in ids:
		var c = catalog[id]
		teams[id] = {"name":str(c.name), "rating":float(c.get("rating", 65)), "p":0,"w":0,"d":0,"l":0,"gf":0,"ga":0,"pts":0}
	var players = selected.get("players", []).duplicate(true)
	if players.is_empty():
		var roles = ["GOL","GOL","ZAG","ZAG","ZAG","ZAG","LD","LE","VOL","VOL","MEI","MEI","MEI","PD","PE","ATA","ATA","ATA"]
		for i in range(roles.size()):
			players.append({"id":"demo-"+str(i), "name":"Jogador "+str(i+1), "pos":roles[i], "age":21+i%10, "rating":int(selected.get("rating",65))-i%5,"potential":int(selected.get("rating",65))+3})
	state = {"version":1,"slot":slot,"manager":manager,"club":club_id,"club_name":str(selected.name),"league":str(league.name)+(" • grupo provisório" if grouped else ""),"demo":demo,"season":2027,"round":0,"balance":float(selected.get("balance",10000000)),"debt":float(selected.get("debt",0)),"formation":"4-3-3","teams":teams,"players":players,"fixtures":schedule(ids),"history":[]}
	return save()

func schedule(ids: Array) -> Array:
	var rotation = ids.duplicate()
	if rotation.size()%2 != 0:
		rotation.append("")
	var rounds = []
	var n = rotation.size()
	for r in range(n-1):
		var matches = []
		for i in range(int(n/2)):
			var a = rotation[i]
			var b = rotation[n-1-i]
			if a != "" and b != "":
				if (r+i)%2 == 0:
					matches.append({"home":a,"away":b})
				else:
					matches.append({"home":b,"away":a})
		rounds.append(matches)
		var last = rotation.pop_back()
		rotation.insert(1,last)
	var second = []
	for matches in rounds:
		var reverse = []
		for m in matches:
			reverse.append({"home":m.away,"away":m.home})
		second.append(reverse)
	return rounds+second

func slot_path(slot: int) -> String:
	return SAVE_PREFIX+str(slot)+".json"

func read_slot(slot: int) -> Dictionary:
	var path = slot_path(slot)
	if FileAccess.file_exists(path):
		var data = JSON.parse_string(FileAccess.get_file_as_string(path))
		if data is Dictionary and data.get("version") == 1 and data.has("teams") and data.has("fixtures"):
			return data
	return {}

func save() -> bool:
	var path = slot_path(int(state.get("slot",0)))
	var f = FileAccess.open(path+".tmp",FileAccess.WRITE)
	if f == null:
		return false
	f.store_string(JSON.stringify(state))
	f.close()
	return DirAccess.rename_absolute(ProjectSettings.globalize_path(path+".tmp"),ProjectSettings.globalize_path(path)) == OK

func sample_goals(mean: float, random: RandomNumberGenerator) -> Dictionary:
	var shots = 0
	var target = 0
	var goals = 0
	var xg = 0.0
	for i in range(24):
		var chance = random.randf()
		var quality = random.randf_range(0.035,0.205)
		var finish = random.randf()
		var on_target = random.randf()
		if chance >= minf(0.95,mean/(24.0*0.12)):
			continue
		shots+=1
		xg+=quality
		if finish < quality:
			goals+=1
			target+=1
		elif on_target < 0.29:
			target+=1
	return {"goals":goals,"shots":shots,"target":target,"xg":xg}

func next_round() -> Dictionary:
	if int(state.round) >= state.fixtures.size():
		return {}
	var result = {}
	for m in state.fixtures[int(state.round)]:
		var h = state.teams[m.home]
		var a = state.teams[m.away]
		var diff = clampf(float(h.rating)-float(a.rating),-18,18)
		var home_mean = clampf(1.44+diff*0.043,0.30,2.65)
		var away_mean = clampf(1.005-diff*0.043,0.25,2.50)
		var own_home = m.home == state.club
		var own_away = m.away == state.club
		if own_home or own_away:
			var posture = 0.08 if state.formation == "4-3-3" else -0.08 if state.formation == "5-3-2" else 0.0
			if own_home:
				home_mean += posture
				away_mean += posture*0.5
			else:
				away_mean += posture
				home_mean += posture*0.5
		var rng = RandomNumberGenerator.new()
		rng.seed = hash(str(state.season)+":"+str(state.round)+":"+str(m.home)+":"+str(m.away))
		var hs = sample_goals(home_mean,rng)
		var ascore = sample_goals(away_mean,rng)
		m["hg"] = hs.goals
		m["ag"] = ascore.goals
		h.p+=1
		a.p+=1
		h.gf+=hs.goals
		h.ga+=ascore.goals
		a.gf+=ascore.goals
		a.ga+=hs.goals
		if hs.goals>ascore.goals:
			h.w+=1
			a.l+=1
			h.pts+=3
		elif hs.goals<ascore.goals:
			a.w+=1
			h.l+=1
			a.pts+=3
		else:
			h.d+=1
			a.d+=1
			h.pts+=1
			a.pts+=1
		if own_home or own_away:
			result = {"home":h.name,"away":a.name,"hg":hs.goals,"ag":ascore.goals,"home_stats":hs,"away_stats":ascore,"round":int(state.round)+1}
			var won = hs.goals>ascore.goals if own_home else ascore.goals>hs.goals
			state.balance+=1200000 if won else 500000 if hs.goals==ascore.goals else 200000
			state.history.append(result)
	state.round=int(state.round)+1
	return result

func table() -> Array:
	var ids = state.teams.keys()
	ids.sort_custom(func(x,y):
		var a = state.teams[x]
		var b = state.teams[y]
		if a.pts != b.pts: return a.pts > b.pts
		if a.w != b.w: return a.w > b.w
		if a.gf-a.ga != b.gf-b.ga: return a.gf-a.ga > b.gf-b.ga
		if a.gf != b.gf: return a.gf > b.gf
		return str(a.name).naturalnocasecmp_to(str(b.name)) < 0)
	return ids
