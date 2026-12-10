"""Switch only the canonical Maven Central URL in generated Gradle files."""
from pathlib import Path
import re
import sys

ALTERNATE = "https://repo1.maven.org/maven2"
PRIMARY = "https://repo.maven.apache.org/maven2"
changed = 0
for root in map(Path, sys.argv[1:]):
    for path in root.rglob("*"):
        if not path.is_file() or path.suffix != ".gradle":
            continue
        text = path.read_text(encoding="utf-8")
        updated = re.sub(r"(?m)^(\s*)mavenCentral\s*\(\s*\)\s*;?(?=\s*(?://[^\n]*)?$)", lambda match: match.group(1) + 'maven { url = uri("' + ALTERNATE + '") }', text)
        updated = updated.replace(PRIMARY, ALTERNATE)
        if updated != text:
            path.write_text(updated, encoding="utf-8")
            changed += 1
print(f"Updated {changed} generated Gradle files to the alternate canonical Maven Central endpoint.")
if not changed:
    raise SystemExit("No Maven Central configuration found; refusing an identical retry.")
