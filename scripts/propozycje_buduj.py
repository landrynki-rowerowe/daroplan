#!/usr/bin/env python3
"""Buduje assets/propozycje/propozycje.json (warstwa „Propozycje FOP”, P-7).

Źródła: eksport ze streetmaker.app (artefacts/propozycje/) i opis działań P-7 w tym pliku.
Rysunki są zamieniane na powierzchnie w metrach, więc mapa nie musi liczyć szerokości linii.
Wymaga biblioteki shapely.  Użycie: python3 scripts/propozycje_buduj.py
"""
import json
import math
from pathlib import Path
from shapely.geometry import LineString, Point, Polygon, mapping
from shapely.ops import transform  # noqa: działa w 2.x, w razie usunięcia: shapely.transform

REPO = Path(__file__).resolve().parent.parent
ZRODLO = REPO / 'artefacts/propozycje/streetmaker-2027-01-01.geojson'
WYNIK = REPO / 'assets/propozycje/propozycje.json'
X0, Y0 = 19.955, 50.065
KX, KY = 111320 * math.cos(math.radians(Y0)), 111200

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
    ('filtr', '✕', [19.958695, 50.073995], 'Rondo bez przejazdu na wprost',
     'Filtr dzieli rondo na dwie pary. Samochody jadą tylko między al. Beliny-Prażmowskiego a wschodnią częścią '
     'Grochowskiej oraz między Grochowską od strony Rakowickiej a Chrobrego. Piesi i rowerzyści jadą bez ograniczeń.'),
    ('filtr', 'BUS', [19.9617, 50.07585], 'Most w ciągu Chrobrego tylko dla autobusów, pieszych i rowerów',
     'Samochody nie przejeżdżają przez Białuchę ulicą Chrobrego.'),
    (L, '3', [[19.95876, 50.072419], [19.956268, 50.073201]], 'Olszańska w jednym kierunku',
     'Od al. Beliny-Prażmowskiego do Rakowickiej. To wyjazd z osiedla.'),
    (L, '4', [[19.957218, 50.074422], [19.958299, 50.074098], [19.958695, 50.073995]], 'Grochowska w jednym kierunku',
     'Od Rakowickiej do ronda, a dalej w Chrobrego. Tędy dojeżdża się do osiedla.'),
    (L, '5', [[19.949128, 50.078565], [19.950525, 50.07814], [19.951515, 50.077821], [19.958113, 50.075768]],
     'Prandoty w jednym kierunku', 'Od al. 29 Listopada do Rakowickiej. To wjazd do osiedla.'),
    (L, '6', [[19.9529591, 50.0687346], [19.9528653, 50.0687782], [19.9516222, 50.0693766]],
     'Uliczka przy klasztorze: początek w jednym kierunku',
     'Od Rakowickiej w stronę ronda przy Wita Stwosza. Znika skrót, którym kierowcy omijają zakaz skrętu w lewo '
     'z II obwodnicy. Miejsce, w którym kończy się ten odcinek, jest przybliżone.'),
    ('przekroj', '7', [[19.9516222, 50.0693766], [19.9508608, 50.0697446], [19.950572, 50.06989], [19.9504846, 50.0699339],
                       [19.9503574, 50.0699956], [19.9502, 50.070335], [19.950118, 50.070862], [19.950053, 50.071214],
                       [19.950009, 50.071319]],
     'Dalsza część uliczki: spokojna i dwukierunkowa',
     'Ruch tylko do posesji. Szerokie pobocza dla rowerów po obu stronach i jeden wspólny pas dla samochodów (układ 2-1) '
     'albo ulica rowerowa. Ostatni fragment do ronda jest przybliżony.'),
]


def do_m(x, y, z=None):
    return (x - X0) * KX, (y - Y0) * KY


def do_st(x, y, z=None):
    return round(x / KX + X0, 7), round(y / KY + Y0, 7)


def wygladz(p, zamkniety=False, n=8):
    """Krzywa Catmulla-Roma (dośrodkowa) przez wszystkie punkty."""
    if len(p) < 3:
        return p
    q = [p[-2]] + p + [p[1]] if zamkniety else \
        [(2 * p[0][0] - p[1][0], 2 * p[0][1] - p[1][1])] + p + [(2 * p[-1][0] - p[-2][0], 2 * p[-1][1] - p[-2][1])]
    wynik = []
    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]):
        t = [0]
        for u, v in ((a, b), (b, c), (c, d)):
            t.append(t[-1] + max(math.dist(u, v), 1e-6) ** .5)

        def mix(u, v, t0, t1, s):
            k = (s - t0) / (t1 - t0)
            return u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k
        for i in range(n):
            s = t[1] + (t[2] - t[1]) * i / n
            a1, a2, a3 = mix(a, b, t[0], t[1], s), mix(b, c, t[1], t[2], s), mix(c, d, t[2], t[3], s)
            b1, b2 = mix(a1, a2, t[0], t[2], s), mix(a2, a3, t[1], t[3], s)
            wynik.append(mix(b1, b2, t[1], t[2], s))
    return wynik + [p[-1]]


def kawalki(linia, pelne, przerwa):
    s = 0
    while s < linia.length - .05:
        a, b = linia.interpolate(s), linia.interpolate(min(s + pelne, linia.length))
        if a.distance(b) > .05:
            yield a, b
        s += pelne + przerwa


def kreski(linia, pelne, przerwa, szer):
    return [LineString([a, b]).buffer(szer / 2, cap_style=2) for a, b in kawalki(linia, pelne, przerwa)]


def zeby(linia, bok):
    wynik = []
    for a, b in kawalki(linia, bok, bok / 2):
        dx, dy = (b.x - a.x) / a.distance(b), (b.y - a.y) / a.distance(b)
        wynik.append(Polygon([(a.x, a.y), (b.x, b.y), ((a.x + b.x) / 2 - dy * bok * 1.3, (a.y + b.y) / 2 + dx * bok * 1.3)]))
    return wynik


def strzalka(p, dl, obrot):
    k = math.radians(obrot)
    ksztalt = [(-.09, -.5), (.09, -.5), (.09, .05), (.28, .05), (0, .5), (-.28, .05), (-.09, .05)]
    return Polygon([(p.x + dl * (x * math.cos(k) + y * math.sin(k)), p.y + dl * (-x * math.sin(k) + y * math.cos(k)))
                    for x, y in ksztalt])


def powierzchnie(f):
    """Zwraca listę (geometria w metrach, kolor, na_wierzchu)."""
    w, g = f['properties'], f['geometry']
    typ, kolor = w['infrastructureType'], w['color'].lower()
    if g['type'] == 'Point':
        return [(strzalka(Point(do_m(*g['coordinates'])), max(w['widthMeters'], 3), w['rotation']), kolor, True)]
    if g['type'] == 'Polygon':
        p = [do_m(*c) for c in g['coordinates'][0]]
        return [(Polygon(wygladz(p, True) if w['smooth'] else p).buffer(0), kolor, False)]
    p, s = [do_m(*c) for c in g['coordinates']], w['widthMeters']
    linia = LineString(wygladz(p) if w['smooth'] else p)
    if typ == 'pedestrian_crossing':
        return [(k, kolor, True) for k in kreski(linia, .5, .5, s)]
    if typ == 'square_markings':
        return [(k, kolor, True) for k in kreski(linia, s, s, s)]
    if typ == 'triangle_markings':
        return [(k, kolor, True) for k in zeby(linia, s)]
    if typ == 'dashed_line':
        return [(k, kolor, True) for k in kreski(linia, 1, 1, s)]
    wynik = [(linia.buffer(s / 2, cap_style=2, join_style=1), kolor, typ == 'continuous_line')]
    if w.get('isDouble'):
        wynik += [(k, '#ffffff', True) for k in kreski(linia, 1, 1, .12)]
    return wynik


def main():
    zrodlo = json.loads(ZRODLO.read_text(encoding='utf-8'))['features']
    obiekty, propozycje, uzyte = [], [], 0

    dzialania = []
    for nr, (rodzaj, znak, wsp, nazwa, opis) in enumerate(OFICERSKIE, 1):
        punkt = not isinstance(wsp[0], list)
        obiekty.append({'type': 'Feature', 'geometry': {'type': 'Point' if punkt else 'LineString', 'coordinates': wsp},
                        'properties': {'propozycja': 'osiedle-oficerskie', 'rodzaj': rodzaj, 'znak': znak, 'nr': nr}})
        dzialania.append({'nr': nr, 'nazwa': nazwa, 'opis': opis})
    propozycje.append({
        'id': 'osiedle-oficerskie', 'tytul': 'Osiedle Oficerskie bez tranzytu', 'typ': 'obszar', 'srodek': [19.9562, 50.0731],
        'bbox': [19.9491, 50.0686, 19.9619, 50.0786], 'data': '2026-12-16', 'autor': AUTOR,
        'opis': 'Cel: osiedle przestaje być skrótem, a dojazd do każdego adresu zostaje. '
                'Siedem zmian w organizacji ruchu zamienia przelot w pętlę.',
        'dzialania': dzialania})

    for pid, (z, pd, w, pn), tytul, opis, powiazana in PROJEKTY:
        czesc = []
        for f in zrodlo:
            g = f['geometry']
            s = (Point if g['type'] == 'Point' else LineString if g['type'] == 'LineString' else Polygon)(
                g['coordinates'][0] if g['type'] == 'Polygon' else g['coordinates']).centroid
            if z < s.x < w and pd < s.y < pn:
                czesc.append(f)
        uzyte += len(czesc)
        # Przy równym zIndex linie leżą nad wielokątami: właściciel podnosił zIndex chodnika i obniżał jezdni tylko tam,
        # gdzie chodnik ma je zakryć, a przejścia leżą na jezdniach.
        czesc.sort(key=lambda f: (f['properties']['zIndex'], f['geometry']['type'] != 'Polygon',
                                  f['properties']['infrastructureType'] != 'roadway', f['properties']['createdAt']))
        gran, opisy = None, {}
        for i, f in enumerate(czesc):
            p = f['properties']
            kolor = p['color'].lower()
            nazwa = NAZWY.get(p['infrastructureType'], 'Oznakowanie na jezdni')
            if nazwa == 'Chodnik' and kolor == ROWER:
                nazwa = 'Nawierzchnia dla rowerów'
            szer = p.get('widthMeters') if p['infrastructureType'] in ('roadway', 'bicycle_path') else None
            if nazwa != 'Oznakowanie na jezdni':
                opisy.setdefault((nazwa, kolor), set()).update({szer} - {None})
            for g, k, wierzch in powierzchnie(f):
                if g.is_empty:
                    continue
                gran = g if gran is None else gran.union(g)
                wlas = {'propozycja': pid, 'rodzaj': 'rysunek', 'kolor': k, 'kolejnosc': i + (1000 if wierzch else 0), 'nazwa': nazwa}
                if szer:
                    wlas['szerokosc'] = szer
                obiekty.append({'type': 'Feature', 'geometry': mapping(transform(do_st, g)), 'properties': wlas})
        a = transform(do_st, gran).bounds
        propozycje.append({
            'id': pid, 'tytul': tytul, 'typ': 'projekt', 'srodek': [round((a[0] + a[2]) / 2, 6), round((a[1] + a[3]) / 2, 6)],
            'bbox': list(a), 'data': max(f['properties']['createdAt'] for f in czesc)[:10], 'autor': AUTOR, 'opis': opis,
            'powiazana': powiazana,
            'legenda': [{'nazwa': n, 'kolor': k, 'szerokosci': sorted(s)} for (n, k), s in opisy.items()]})
    assert uzyte == len(zrodlo), f'Poza obszarami zostało {len(zrodlo) - uzyte} obiektów'

    WYNIK.write_text(json.dumps({'wersja': 1, 'propozycje': propozycje,
                                 'obiekty': {'type': 'FeatureCollection', 'features': obiekty}},
                                ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(f'OK: {len(propozycje)} propozycji, {len(obiekty)} obiektów, {WYNIK.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
