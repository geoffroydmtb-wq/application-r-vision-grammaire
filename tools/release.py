#!/usr/bin/env python3
"""Publie une nouvelle version de l'app.

Usage : python3 tools/release.py 1.4.1 "Ce qui change" "Autre nouveauté"

Met à jour, d'un coup :
- version.json (lu par l'app pour proposer la mise à jour) ;
- APP_VERSION et APP_DATE dans js/app.js (version affichée dans Réglages) ;
- les ?v= de index.html (pour que les téléphones rechargent les nouveaux fichiers) ;
- le nom du cache dans sw.js.
"""
import json, re, sys, datetime, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
ver = sys.argv[1]
notes = sys.argv[2:]
assert re.fullmatch(r"\d+\.\d+\.\d+", ver), "Version attendue : X.Y.Z"
mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
d = datetime.date.today()
date_fr = f"{d.day} {mois[d.month - 1]} {d.year}"
(root / "version.json").write_text(json.dumps({"version": ver, "date": d.isoformat(), "notes": notes}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
js = (root / "js/app.js").read_text(encoding="utf-8")
js = re.sub(r"const APP_VERSION = '[^']*';", f"const APP_VERSION = '{ver}';", js)
js = re.sub(r"const APP_DATE = '[^']*';", f"const APP_DATE = '{date_fr}';", js)
(root / "js/app.js").write_text(js, encoding="utf-8")
html = (root / "index.html").read_text(encoding="utf-8")
html = re.sub(r'(css/app\.css|js/app\.js|js/config\.js)(\?v=[^"]*)?"', lambda m: f'{m.group(1)}?v={ver}"', html)
(root / "index.html").write_text(html, encoding="utf-8")
sw = (root / "sw.js").read_text(encoding="utf-8")
sw = re.sub(r"const CACHE = '[^']*';", f"const CACHE = 'grammaire-{ver}';", sw)
(root / "sw.js").write_text(sw, encoding="utf-8")
print("Version", ver, "prête :", date_fr)
