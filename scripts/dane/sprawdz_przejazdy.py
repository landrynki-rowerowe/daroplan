#!/usr/bin/env python3
"""Walidacja danych Gładkich przejazdów przed publikacją."""
import json
import math
from pathlib import Path

FILES = {
    "data/przejazdy-zdmk.geojson": {
        "minimum": 50,
        "folder": "Przejazdy poprawione przez ZDMK"
    },
    "data/propozycje-spoleczne.geojson": {
        "minimum": 20,
        "folder": "Propozycje strony społecznej"
    },
}

def fail(msg):
    raise SystemExit("BŁĄD WALIDACJI: " + msg)

for path, config in FILES.items():
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
    except Exception as e:
        fail(f"{path}: nie można odczytać JSON: {e}")

    if data.get("type") != "FeatureCollection":
        fail(f"{path}: root.type != FeatureCollection")

    features = data.get("features")
    if not isinstance(features, list):
        fail(f"{path}: features nie jest listą")

    if len(features) < config["minimum"]:
        fail(
            f"{path}: podejrzanie mało obiektów: {len(features)} "
            f"(minimum {config['minimum']})"
        )

    for i, feature in enumerate(features):
        if feature.get("type") != "Feature":
            fail(f"{path}, feature #{i}: to nie Feature")

        geom = feature.get("geometry") or {}
        props = feature.get("properties") or {}

        if geom.get("type") != "Point":
            fail(
                f"{path}, feature #{i}: "
                f"oczekiwano Point, jest {geom.get('type')!r}"
            )

        coords = geom.get("coordinates")
        if (
            not isinstance(coords, list)
            or len(coords) < 2
            or not all(isinstance(x, (int, float)) for x in coords[:2])
        ):
            fail(f"{path}, feature #{i}: błędne współrzędne")

        lon, lat = coords[:2]
        if not (
            math.isfinite(lon)
            and math.isfinite(lat)
            and -180 <= lon <= 180
            and -90 <= lat <= 90
        ):
            fail(f"{path}, feature #{i}: współrzędne poza zakresem")

        if props.get("source_folder") != config["folder"]:
            fail(
                f"{path}, feature #{i}: nieoczekiwany source_folder "
                f"{props.get('source_folder')!r}"
            )

        # Odrzucaj kolory niepasujace do kategorii i folderu.
        categories = {
            "Przejazdy poprawione przez ZDMK": {"zdmk": "#000000", "remont": "#FFD600"},
            "Propozycje strony społecznej": {"propozycja": "#0288D1", "priorytet": "#A52714", "nzdr": "#BDBDBD"},
        }
        allowed = categories[config["folder"]]
        cat = props.get("category")
        if cat not in allowed or props.get("original_pin_color", "").upper() != allowed.get(cat):
            fail(f"{path}, feature #{i}: niespojny kolor/kategoria: {cat!r}, {props.get('original_pin_color')!r}")

        description = props.get("description") or ""
        if "<" in description and ">" in description:
            fail(
                f"{path}, feature #{i}: opis nadal zawiera tagi HTML"
            )

    print(f"OK: {path} | {len(features)} punktów")
