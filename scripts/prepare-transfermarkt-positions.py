"""Build a compact position-only index from the public Transfermarkt-derived snapshot.
No direct scraping, no bypassing site restrictions. Fail closed on malformed or unavailable data.
Source: https://github.com/dcaribou/transfermarkt-datasets (snapshot through 2026-07-06).
"""
import csv,gzip,json,io,urllib.request,pathlib,sys
url="https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/players.csv.gz"
target=pathlib.Path("src/lib/game/data/transfermarkt-positions.json")
try:
    with urllib.request.urlopen(url,timeout=25) as response:
        raw=response.read(32*1024*1024+1)
    if len(raw)>32*1024*1024: raise ValueError("Unexpectedly large input")
    rows=[]
    for row in csv.DictReader(io.TextIOWrapper(gzip.GzipFile(fileobj=io.BytesIO(raw)),encoding="utf-8-sig")):
        ident,name,club,birth,position=(row.get(k,"") or "" for k in ("player_id","name","current_club_name","date_of_birth","sub_position"))
        if ident and name and club and position and birth[:4].isdigit():
            rows.append([ident,name,club,birth[:4],position])
    if len(rows)<10000: raise ValueError(f"Incomplete snapshot: {len(rows)} rows")
    target.write_text(json.dumps({"source":url,"date":"2026-07-06","rows":rows},ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    print(f"Transfermarkt snapshot: {len(rows)} position records embedded")
except Exception as exc:
    print(f"::warning::Transfermarkt snapshot unavailable; using directly checked Corinthians reference only: {exc}")
