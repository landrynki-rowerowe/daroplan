#!/usr/bin/env python3
"""Walidacja danych VeloMałopolski przed publikacją."""
import json
import math
from collections import Counter
from pathlib import Path

ALLOWED = {"ddr", "droga", "inna", "budowa", "plan", "nieokreslone"}

def fail(msg):
    raise SystemExit("BŁĄD WALIDACJI: " + msg)

def walk_coords(value):
    if (
        isinstance(value, list)
        and len(value) >= 2
        and all(isinstance(x, (int, float)) for x in value[:2])
    ):
        lon, lat = value[:2]
        if not (math.isfinite(lon) and math.isfinite(lat)):
            fail("NaN/Inf we współrzędnych")
        if not (-180 <= lon <= 180 and -90 <= lat <= 90):
            fail(f"Współrzędne poza zakresem: {lon}, {lat}")
        return 1

    if isinstance(value, list):
        return sum(walk_coords(x) for x in value)

    return 0

def load(path):
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
    except Exception as e:
        fail(f"{path}: {e}")

    if data.get("type") != "FeatureCollection":
        fail(f"{path}: root.type != FeatureCollection")

    features = data.get("features")
    if not isinstance(features, list) or not features:
        fail(f"{path}: brak features")

    return features

main = load("data/velomalopolska.geojson")
if len(main) < 500:
    fail(f"Główna warstwa ma podejrzanie mało obiektów: {len(main)}")

cats = Counter()
for i, feature in enumerate(main):
    geom = feature.get("geometry") or {}
    props = feature.get("properties") or {}

    if geom.get("type") != "LineString":
        fail(f"Główna warstwa, feature #{i}: nie jest LineString")

    if walk_coords(geom.get("coordinates")) < 2:
        fail(f"Główna warstwa, feature #{i}: za mało współrzędnych")

    cat = props.get("category")
    if cat not in ALLOWED:
        fail(f"Główna warstwa, feature #{i}: nieznana kategoria {cat!r}")
    cats[cat] += 1

for required in ("ddr", "droga", "inna", "budowa", "plan"):
    if cats[required] == 0:
        fail(f"Brak kategorii {required}")

detours = load("data/velo-objazdy.geojson")
if len(detours) < 10:
    fail(f"Objazdy mają podejrzanie mało obiektów: {len(detours)}")

geoms = Counter()
for i, feature in enumerate(detours):
    geom = feature.get("geometry") or {}
    props = feature.get("properties") or {}

    gtype = geom.get("type")
    if gtype not in {"LineString", "Point"}:
        fail(f"Objazdy, feature #{i}: niedozwolona geometria {gtype!r}")

    if walk_coords(geom.get("coordinates")) < 1:
        fail(f"Objazdy, feature #{i}: brak współrzędnych")

    expected = "line" if gtype == "LineString" else "point"
    if props.get("kind") != expected:
        fail(
            f"Objazdy, feature #{i}: kind={props.get('kind')!r}, "
            f"oczekiwano {expected!r}"
        )

    description = props.get("description") or ""
    if "<" in description and ">" in description:
        fail(f"Objazdy, feature #{i}: opis nadal zawiera tagi HTML")

    geoms[gtype] += 1

if geoms["LineString"] == 0 or geoms["Point"] == 0:
    fail("Objazdy muszą zawierać zarówno linie, jak i punkty")

print("WALIDACJA OK")
print("VeloM:", len(main), "obiektów", dict(cats))
print("Objazdy:", len(detours), "obiektów", dict(geoms))
