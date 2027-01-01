#!/usr/bin/env python3
"""Buduje assets/propozycje/propozycje.json (warstwa „Propozycje FOP”, P-7).

Rysunki ze streetmaker.app trafiają do pliku bez zmian (dochodzi tylko pole „propozycja”);
rysuje je na mapie oryginalny kod Street Makera (js/vendor/streetmaker.js).
Teksty propozycji i działania P-7 są w tym pliku.  Użycie: python3 scripts/propozycje_buduj.py
"""
import json
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
ZRODLO = REPO / 'artefacts/propozycje/streetmaker-2027-01-01.geojson'
WYNIK = REPO / 'assets/propozycje/propozycje.json'
NAZWY = {'roadway': 'Jezdnia', 'sidewalk': 'Chodnik', 'grass': 'Zieleń', 'bicycle_path': 'Droga dla rowerów',
         'pedestrian_crossing': 'Przejście dla pieszych', 'square_markings': 'Przejazd dla rowerów'}
ROWER = '#b85d4d'

# Cztery obszary z jednego pliku: środek wpisuje się w prostokąt [zachód, południe, wschód, północ].
PROJEKTY = [
    ('rondo-chrobrego', [19.9570, 50.0730, 19.9595, 50.0747], 'Rondo Grochowska i Chrobrego',
     'Nowy podział przestrzeni ronda u zbiegu Grochowskiej, Chrobrego i al. Beliny-Prażmowskiego: '
     'chodniki, zieleń, przejścia i droga dla rowerów.', 'osiedle-oficerskie'),
    ('beliny-mogilska', [19.9580, 50.0665, 19.9600, 50.0685], 'Aleja Beliny-Prażmowskiego przy Rondzie Mogilskim',
     'Jezdnia i droga dla rowerów na początku al. Beliny-Prażmowskiego, z połączeniem w stronę Lubomirskiego.', None),
    ('rakowicka-lubomirskiego', [19.9510, 50.0675, 19.9540, 50.0695], 'Rakowicka przy Lubomirskiego',
     'Droga dla rowerów wzdłuż Rakowickiej, przy kościele i klasztorze Karmelitów.', 'osiedle-oficerskie'),
    ('halicka-przemyska', [19.9505, 50.0515, 19.9525, 50.0530], 'Halicka i Przemyska',
     'Drogi dla rowerów i jezdnia o szerokości 4 m u zbiegu Halickiej i Przemyskiej na Kazimierzu.', None),
]

AUTOR = 'Fundacja Otwarty Plan'
L = 'kierunek'
OFICERSKIE = [
    ('filtr', [19.958695, 50.073995], 'Rondo bez przejazdu na wprost',
     'Filtr dzieli rondo na dwie pary. Samochody jadą tylko między al. Beliny-Prażmowskiego a wschodnią częścią '
     'Grochowskiej oraz między Grochowską od strony Rakowickiej a Chrobrego. Piesi i rowerzyści jadą bez ograniczeń.'),
    ('filtr', [19.9617, 50.07585], 'Most w ciągu Chrobrego tylko dla autobusów, pieszych i rowerów',
     'Samochody nie przejeżdżają przez Białuchę ulicą Chrobrego.'),
    (L, [[19.95876, 50.072419], [19.956268, 50.073201]], 'Olszańska w jednym kierunku',
     'Od al. Beliny-Prażmowskiego do Rakowickiej. To wyjazd z osiedla.'),
    (L, [[19.957218, 50.074422], [19.958299, 50.074098], [19.958695, 50.073995]], 'Grochowska w jednym kierunku',
     'Od Rakowickiej do ronda, a dalej w Chrobrego. Tędy dojeżdża się do osiedla.'),
    (L, [[19.949128, 50.078565], [19.950525, 50.07814], [19.951515, 50.077821], [19.958113, 50.075768]],
     'Prandoty w jednym kierunku', 'Od al. 29 Listopada do Rakowickiej. To wjazd do osiedla.'),
    (L, [[19.9529591, 50.0687346], [19.9528653, 50.0687782], [19.9516222, 50.0693766]],
     'Uliczka przy klasztorze: początek w jednym kierunku',
     'Od Rakowickiej w stronę ronda przy Wita Stwosza. Znika skrót, którym kierowcy omijają zakaz skrętu w lewo '
     'z II obwodnicy. Odcinek kończy się przy wjeździe do garażu.'),
    ('przekroj', [[19.9516222, 50.0693766], [19.9508608, 50.0697446], [19.950572, 50.06989], [19.9504846, 50.0699339],
                       [19.9503574, 50.0699956], [19.9502, 50.070335], [19.950118, 50.070862], [19.950053, 50.071214],
                       [19.950009, 50.071319]],
     'Dalsza część uliczki: spokojna i dwukierunkowa',
     'Ruch tylko do posesji. Szerokie pobocza dla rowerów po obu stronach i jeden wspólny pas dla samochodów (układ 2-1) '
     'albo ulica rowerowa. Ostatni fragment do ronda jest przybliżony.'),
]


def punkty(g):
    c = g['coordinates']
    return [c] if g['type'] == 'Point' else c if g['type'] == 'LineString' else c[0]


def srodek_linii(p):
    """Punkt w połowie długości linii, na numer działania."""
    odc = [((b[0] - a[0]) ** 2 * .41 + (b[1] - a[1]) ** 2) ** .5 for a, b in zip(p, p[1:])]
    reszta = sum(odc) / 2
    for a, b, d in zip(p, p[1:], odc):
        if reszta <= d:
            return [round(a[i] + (b[i] - a[i]) * reszta / d, 6) for i in (0, 1)]
        reszta -= d


def main():
    zrodlo = json.loads(ZRODLO.read_text(encoding='utf-8'))['features']
    obszar, rysunki, propozycje = [], [], []

    dzialania = []
    for nr, (rodzaj, wsp, nazwa, opis) in enumerate(OFICERSKIE, 1):
        wl = {'propozycja': 'osiedle-oficerskie', 'nr': nr}
        if rodzaj != 'filtr':
            obszar.append({'type': 'Feature', 'geometry': {'type': 'LineString', 'coordinates': wsp},
                           'properties': {**wl, 'rodzaj': rodzaj}})
        obszar.append({'type': 'Feature', 'geometry': {'type': 'Point', 'coordinates': wsp if rodzaj == 'filtr' else srodek_linii(wsp)},
                       'properties': {**wl, 'rodzaj': 'numer', 'zamkniecie': rodzaj == 'filtr'}})
        dzialania.append({'nr': nr, 'nazwa': nazwa, 'opis': opis})
    propozycje.append({
        'id': 'osiedle-oficerskie', 'tytul': 'Osiedle Oficerskie bez tranzytu', 'typ': 'obszar', 'srodek': [19.9562, 50.0731],
        'bbox': [19.9491, 50.0686, 19.9619, 50.0786], 'data': '2026-12-16', 'autor': AUTOR,
        'opis': 'Cel: osiedle przestaje być skrótem, a dojazd do każdego adresu zostaje. '
                'Siedem zmian w organizacji ruchu zamienia przelot w pętlę.',
        'dzialania': dzialania})

    uzyte = 0
    for pid, (z, pd, w, pn), tytul, opis, powiazana in PROJEKTY:
        czesc = []
        for f in zrodlo:
            p = punkty(f['geometry'])
            if z < sum(c[0] for c in p) / len(p) < w and pd < sum(c[1] for c in p) / len(p) < pn:
                czesc.append(f)
        uzyte += len(czesc)
        opisy = {}
        for f in czesc:
            p = f['properties']
            rysunki.append({**f, 'properties': {**p, 'propozycja': pid}})
            nazwa = NAZWY.get(p['infrastructureType'])
            if not nazwa:
                continue
            kolor = p['color'].lower()
            if nazwa == 'Chodnik' and kolor == ROWER:
                nazwa = 'Droga dla rowerów'
            szer = {p['widthMeters']} if p['infrastructureType'] in ('roadway', 'bicycle_path') and 'widthMeters' in p else set()
            opisy.setdefault((nazwa, kolor), set()).update(szer)
        x, y = zip(*[c[:2] for f in czesc for c in punkty(f['geometry'])])
        propozycje.append({
            'id': pid, 'tytul': tytul, 'typ': 'projekt', 'srodek': [round((min(x) + max(x)) / 2, 6), round((min(y) + max(y)) / 2, 6)],
            'bbox': [min(x), min(y), max(x), max(y)], 'data': max(f['properties']['createdAt'] for f in czesc)[:10],
            'autor': AUTOR, 'opis': opis, 'powiazana': powiazana,
            'legenda': [{'nazwa': n, 'kolor': k, 'szerokosci': sorted(s)} for (n, k), s in opisy.items()]})
    assert uzyte == len(zrodlo), f'Poza obszarami zostało {len(zrodlo) - uzyte} obiektów'

    fc = lambda f: {'type': 'FeatureCollection', 'features': f}
    WYNIK.write_text(json.dumps({'wersja': 2, 'propozycje': propozycje, 'obszar': fc(obszar), 'rysunki': fc(rysunki)},
                                ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'OK: {len(propozycje)} propozycji, {len(rysunki)} obiektów rysunków, {WYNIK.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
