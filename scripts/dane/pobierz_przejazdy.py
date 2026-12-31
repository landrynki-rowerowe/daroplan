#!/usr/bin/env python3
"""Gładkie przejazdy: Google My Maps -> dwa pliki GeoJSON w data/."""
import io
import json
import re
import urllib.request
import zipfile
import xml.etree.ElementTree as ET
from html import unescape
from pathlib import Path

MID = "1WhaTsv1tTIX968oqzBFcrABayYjnE5I"
URL = f"https://www.google.com/maps/d/kml?mid={MID}&forcekml=1"
NS = {"k": "http://www.opengis.net/kml/2.2"}

FOLDERS = {
    "Przejazdy poprawione przez ZDMK": "data/przejazdy-zdmk.geojson",
    "Propozycje strony społecznej": "data/propozycje-spoleczne.geojson",
}

def clean_description(raw):
    text = unescape(raw or "")
    text = re.sub(r"(?i)<br\s*/?>", "\n", text)
    text = re.sub(r"(?i)</?(p|div|li|tr|h[1-6])[^>]*>", "\n", text)
    text = re.sub(r"(?is)<img\b[^>]*>", "", text)
    text = re.sub(r"(?is)<script\b.*?</script>", "", text)
    text = re.sub(r"(?is)<style\b.*?</style>", "", text)
    text = re.sub(r"(?s)<[^>]+>", "", text)
    text = text.replace("\xa0", " ")

    lines = [" ".join(line.split()) for line in text.splitlines()]
    cleaned = []
    previous_blank = False

    for line in lines:
        if line:
            cleaned.append(line)
            previous_blank = False
        elif cleaned and not previous_blank:
            cleaned.append("")
            previous_blank = True

    while cleaned and cleaned[-1] == "":
        cleaned.pop()

    return "\n".join(cleaned).strip()

def parse_point_coords(text):
    tokens = (text or "").split()
    if not tokens:
        return None

    parts = tokens[0].split(",")
    if len(parts) < 2:
        return None

    lon = float(parts[0])
    lat = float(parts[1])

    if not (-180 <= lon <= 180 and -90 <= lat <= 90):
        raise ValueError(f"Niepoprawne współrzędne: {lon}, {lat}")

    return [lon, lat]

req = urllib.request.Request(
    URL,
    headers={"User-Agent": "Mozilla/5.0 (GitHub Actions DaRoPlan)"}
)

with urllib.request.urlopen(req, timeout=60) as response:
    raw = response.read()

if len(raw) < 1000:
    raise SystemExit("Pobrany plik z Google jest podejrzanie mały")

print("Pobrano z Google:", len(raw), "bajtów")

if raw[:2] == b"PK":
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        names = [n for n in z.namelist() if n.lower().endswith(".kml")]
        if not names:
            raise SystemExit("KMZ nie zawiera pliku KML")
        raw = z.read(names[0])

root = ET.fromstring(raw)

COLOR_TO_CATEGORY = {"000000": "zdmk", "FFD600": "remont", "0288D1": "propozycja", "A52714": "priorytet", "BDBDBD": "nzdr"}
ALLOWED_BY_FOLDER = {"Przejazdy poprawione przez ZDMK": {"zdmk", "remont"}, "Propozycje strony społecznej": {"propozycja", "priorytet", "nzdr"}}
styles = {s.get("id"): s for s in root.findall(".//k:Style", NS) if s.get("id")}
stylemaps = {}
for sm in root.findall(".//k:StyleMap", NS):
    sid = sm.get("id")
    if not sid:
        continue
    pairs = sm.findall("k:Pair", NS)
    normal = next((p for p in pairs if p.findtext("k:key", "", NS) == "normal"), None)
    chosen = normal if normal is not None else (pairs[0] if pairs else None)
    if chosen is not None:
        stylemaps[sid] = (chosen.findtext("k:styleUrl", "", NS) or "").strip().rsplit("#", 1)[-1]

def pin_category(pm, folder_name, name):
    raw_ref = (pm.findtext("k:styleUrl", "", NS) or "").strip()
    style_id = raw_ref.rsplit("#", 1)[-1]
    seen = set()
    while style_id in stylemaps:
        if style_id in seen:
            raise ValueError(f"Zapetlona StyleMap: {style_id}")
        seen.add(style_id)
        style_id = stylemaps[style_id]
    match = re.search(r"(?i)icon-\d+-([0-9a-f]{6})(?:-|$)", style_id)
    color_hex = match.group(1).upper() if match else None
    if not color_hex:
        style = pm.find("k:Style", NS)
        if style is None:
            style = styles.get(style_id)
        raw_color = (style.findtext("k:IconStyle/k:color", "", NS) if style is not None else "").strip()
        if re.fullmatch(r"[0-9a-fA-F]{8}", raw_color):
            color_hex = (raw_color[6:8] + raw_color[4:6] + raw_color[2:4]).upper()
    category = COLOR_TO_CATEGORY.get(color_hex)
    if category is None:
        raise ValueError(f"Nieznany styl pinezki: {folder_name}, {name!r}, {raw_ref!r}, {color_hex!r}")
    if category not in ALLOWED_BY_FOLDER[folder_name]:
        raise ValueError(f"Nieoczekiwana kategoria w folderze {folder_name}: {name!r}, {category}")
    return category, "#" + color_hex, raw_ref

for folder_name, target_path in FOLDERS.items():
    folder = None

    for f in root.findall(".//k:Folder", NS):
        if f.findtext("k:name", "", NS).strip() == folder_name:
            folder = f
            break

    if folder is None:
        raise SystemExit(f'Nie znaleziono folderu "{folder_name}"')

    features = []

    for pm in folder.findall("./k:Placemark", NS):
        name = pm.findtext("k:name", "", NS).strip()
        description = clean_description(
            pm.findtext("k:description", "", NS)
        )

        point = pm.find(".//k:Point/k:coordinates", NS)
        if point is None:
            print("UWAGA: pominięto obiekt bez Point:", name)
            continue

        coords = parse_point_coords(point.text)
        if coords is None:
            print("UWAGA: pominięto punkt bez współrzędnych:", name)
            continue

        category, original_color, original_style = pin_category(pm, folder_name, name)

        features.append({
            "type": "Feature",
            "properties": {
                "name": name,
                "description": description,
                "source_folder": folder_name,
                "source": "Google My Maps",
                "category": category,
                "original_pin_color": original_color,
                "original_style": original_style
            },
            "geometry": {
                "type": "Point",
                "coordinates": coords
            }
        })

    if not features:
        raise SystemExit(f'Folder "{folder_name}" nie zawiera punktów')

    data = {
        "type": "FeatureCollection",
        "features": features
    }

    Path(target_path).write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8"
    )

    print(folder_name, ":", len(features), "punktów")
