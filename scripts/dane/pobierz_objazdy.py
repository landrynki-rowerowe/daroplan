#!/usr/bin/env python3
"""Objazdy i utrudnienia VeloMałopolski: Google My Maps -> data/velo-objazdy.geojson."""
import io
import json
import re
import urllib.request
import zipfile
import xml.etree.ElementTree as ET
from html import unescape
from pathlib import Path

MID = "16UMazp6pz-IQxUXpUl1c3suxCMHPcpFE"
URL = f"https://www.google.com/maps/d/kml?mid={MID}&forcekml=1"
NS = {"k": "http://www.opengis.net/kml/2.2"}
FOLDER = "Objazdy / utrudnienia"
TARGET = Path("data/velo-objazdy.geojson")

def clean_description(raw):
    text = unescape(raw or "")

    # KML/Google My Maps: zachowaj strukturę tekstu przed usunięciem HTML.
    text = re.sub(r"(?i)<br\s*/?>", "\n", text)
    text = re.sub(r"(?i)</?(p|div|li|tr|h[1-6])[^>]*>", "\n", text)

    # Obrazki i elementy wykonywalne nie są potrzebne w panelu.
    text = re.sub(r"(?is)<img\b[^>]*>", "", text)
    text = re.sub(r"(?is)<script\b.*?</script>", "", text)
    text = re.sub(r"(?is)<style\b.*?</style>", "", text)

    # Usuń pozostałe tagi, ale zostaw ich treść tekstową.
    text = re.sub(r"(?s)<[^>]+>", "", text)
    text = text.replace("\xa0", " ")

    # Google/My Maps potrafi dopisać techniczne pola warstwy GIS.
    # Jeśli taki blok występuje, odetnij go od pierwszego znanego pola.
    technical_markers = (
        "JPT_SJR_KO:", "JPT_POWIER:", "JPT_KOD_JE:", "JPT_NAZWA",
        "JPT_JOR_ID:", "WERSJA_OD:", "WAZNY_OD:", "JPT_ORGAN1:",
        "JPT_WAZNA", "ID_BUFORA", "ID_TECHNIC:", "IIP_PRZEST:",
        "IIP_IDENTY:", "IIP_WERSJA:", "JPT_KJ_IIP:", "JPT_SPS_KO:",
        "JPT_ID:", "JPT_GEOMET:", "Shape_Leng:", "Shape_Area:",
        "REGON:"
    )
    positions = [text.find(marker) for marker in technical_markers if text.find(marker) >= 0]
    if positions:
        text = text[:min(positions)]

    # Porządkuj białe znaki, zachowując maksymalnie jedną pustą linię.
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

def parse_coords(text):
    out = []
    for token in (text or "").split():
        parts = token.split(",")
        if len(parts) < 2:
            continue
        lon = float(parts[0])
        lat = float(parts[1])
        if not (-180 <= lon <= 180 and -90 <= lat <= 90):
            raise ValueError(f"Niepoprawne współrzędne: {lon}, {lat}")
        out.append([lon, lat])
    return out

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

folder = None
for f in root.findall(".//k:Folder", NS):
    if f.findtext("k:name", "", NS) == FOLDER:
        folder = f
        break

if folder is None:
    raise SystemExit(f'Nie znaleziono folderu "{FOLDER}"')

features = []
line_count = 0
point_count = 0

for pm in folder.findall("./k:Placemark", NS):
    name = pm.findtext("k:name", "", NS)
    description = clean_description(pm.findtext("k:description", "", NS))

    for node in pm.findall(".//k:LineString/k:coordinates", NS):
        coords = parse_coords(node.text)
        if len(coords) < 2:
            continue
        features.append({
            "type": "Feature",
            "properties": {
                "name": name,
                "description": description,
                "kind": "line",
                "source": "VeloMałopolska / Google My Maps"
            },
            "geometry": {
                "type": "LineString",
                "coordinates": coords
            }
        })
        line_count += 1

    for node in pm.findall(".//k:Point/k:coordinates", NS):
        coords = parse_coords(node.text)
        if not coords:
            continue
        features.append({
            "type": "Feature",
            "properties": {
                "name": name,
                "description": description,
                "kind": "point",
                "source": "VeloMałopolska / Google My Maps"
            },
            "geometry": {
                "type": "Point",
                "coordinates": coords[0]
            }
        })
        point_count += 1

# Ochrona przed pustym lub niepełnym eksportem.
if len(features) < 10:
    raise SystemExit(
        f"Podejrzanie mało obiektów objazdów/utrudnień: {len(features)}"
    )
if line_count < 1 or point_count < 1:
    raise SystemExit(
        f"Brak oczekiwanych geometrii: linie={line_count}, punkty={point_count}"
    )

data = {
    "type": "FeatureCollection",
    "features": features
}

TARGET.write_text(
    json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n",
    encoding="utf-8"
)

print(
    "OBJAZDY:",
    len(features),
    "obiektów | linie:",
    line_count,
    "| punkty:",
    point_count
)
