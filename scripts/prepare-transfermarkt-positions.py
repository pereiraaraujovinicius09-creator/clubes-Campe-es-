"""Build a position-only reference from publicly published football datasets."""
import csv,gzip,json,io,urllib.request,pathlib,re
target=pathlib.Path("src/lib/game/data/transfermarkt-positions.json")
sources=[
 ("https://raw.githubusercontent.com/salimt/football-datasets/da9227e1f42baf74561324290dbf1ad2e3c00edd/datalake/transfermarkt/player_profiles/player_profiles.csv","snapshot date unspecified","salimt"),
 ("https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/players.csv.gz","2026-07-06","dcaribou")
]
for url,date,kind in sources:
    try:
        with urllib.request.urlopen(url,timeout=45) as response:
            raw=response.read(64*1024*1024+1)
        if len(raw)>64*1024*1024: raise ValueError("Unexpectedly large input")
        if raw[:2]==b"\x1f\x8b": raw=gzip.decompress(raw)
        data=raw.decode("utf-8-sig")
        if data.startswith("version https://git-lfs.github.com/spec/v1"):
            raise ValueError("Source contains a Git LFS pointer, not CSV")
        try:
            dialect=csv.Sniffer().sniff(data[:16384],delimiters=",;\t|")
        except csv.Error:
            dialect=csv.excel
        reader=csv.DictReader(io.StringIO(data),dialect=dialect)
        print(f"{kind} CSV: {len(raw)} bytes, columns: {reader.fieldnames}")
        def norm(value):
            return re.sub(r"[^a-z0-9]","",str(value).lower())
        rows=[]
        missing={"id":0,"name":0,"club":0,"position":0,"birth":0}
        for source_row in reader:
            row={norm(k):str(v or "").strip() for k,v in source_row.items() if k is not None}
            def get(*keys):
                return next((row[norm(k)] for k in keys if row.get(norm(k))),"")
            ident=get("player_id","id","playerId")
            name=get("player_name","name","full_name")
            club=get("current_club_name","current_club","club_name","club","team_name","team")
            birth=get("date_of_birth","birth_date","birthdate","dob","birth_year")
            position=get("player_main_position","sub_position","main_position","position")
            secondary=get("player_sub_position","secondary_positions","other_positions")
            name=re.sub(r"\s*\(\d+\)$","",name)
            years=re.findall(r"(?:19|20)\d{2}",birth)
            for k,v in (("id",ident),("name",name),("club",club),("position",position),("birth",years)):
                if not v: missing[k]+=1
            if ident and name and club and position and years and club.lower() not in ("retired","without club","n/a","-"):
                rows.append([ident,name,club,years[0],position,secondary])
        print(f"{kind} missing fields: {missing}")
        clubs=len({r[2] for r in rows})
        if len(rows)<10000 or clubs<300: raise ValueError(f"Incomplete snapshot: {len(rows)} players, {clubs} clubs")
        target.write_text(json.dumps({"source":url,"date":date,"rows":rows},ensure_ascii=False,separators=(",",":")),encoding="utf-8")
        print(f"Transfermarkt snapshot: {len(rows)} position records embedded, {clubs} clubs ({kind})")
        break
    except Exception as exc:
        print(f"::warning::Transfermarkt snapshot {kind} unavailable: {exc}")
else:
    raise SystemExit("International position reference unavailable; do not publish a Corinthians-only update.")
