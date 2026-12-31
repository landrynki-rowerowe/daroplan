#!/usr/bin/env python3
"""Sprawdza opublikowaną mapę przez HTTP.

Użycie:
  sprawdz_wydanie.py ADRES KATALOG_PACZKI   po publikacji: pliki muszą być takie jak w paczce
  sprawdz_wydanie.py ADRES                  po przywróceniu: strona i app.js muszą odpowiadać

Kod wyjścia 1 = błąd własnych plików (wycofać). Niedostępne ZTP lub CMS to tylko ostrzeżenie.
"""
import gzip
import json
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

DANE = ('velomalopolska', 'velo-objazdy', 'przejazdy-zdmk', 'propozycje-spoleczne')
PROBY = 4
PRZERWA = 5


def pobierz(url):
    """Zwraca (kod, treść). Kod 0 = brak połączenia."""
    zapytanie = urllib.request.Request(url, headers={
        'User-Agent': 'DaRoPlan-kontrola/1.0', 'Accept-Encoding': 'gzip', 'Cache-Control': 'no-cache'})
    try:
        with urllib.request.urlopen(zapytanie, timeout=40) as odp:
            tresc = odp.read()
            if odp.headers.get('Content-Encoding') == 'gzip':
                tresc = gzip.decompress(tresc)
            return odp.status, tresc
    except urllib.error.HTTPError as blad:
        return blad.code, blad.read()
    except (urllib.error.URLError, OSError) as blad:
        return 0, str(blad).encode()


def powtarzaj(test):
    """test() zwraca None (dobrze) albo opis problemu."""
    for nr in range(PROBY):
        problem = test()
        if problem is None:
            return None
        if nr < PROBY - 1:
            time.sleep(PRZERWA)
    return problem


def main():
    adres = sys.argv[1].rstrip('/')
    paczka = Path(sys.argv[2]) if len(sys.argv) > 2 else None
    znacznik = f'?kontrola={int(time.time())}'
    bledy = []

    def sprawdz(nazwa, test):
        problem = powtarzaj(test)
        print(('OK    ' if problem is None else 'BŁĄD  ') + nazwa + ('' if problem is None else f': {problem}'))
        if problem is not None:
            bledy.append(nazwa)

    def plik(sciezka, wzorzec=None):
        def test():
            kod, tresc = pobierz(f'{adres}/{sciezka}{znacznik}')
            if kod != 200:
                return f'HTTP {kod}'
            if not tresc:
                return 'pusty plik'
            if wzorzec is not None and tresc != wzorzec:
                return 'treść inna niż w paczce'
        return test

    if paczka is None:
        sprawdz('strona', plik(''))
        sprawdz('js/app.js', plik('js/app.js'))
        sys.exit(1 if bledy else 0)

    index = (paczka / 'index.html').read_bytes()
    sprawdz('strona', plik('', index))
    # Wszystkie własne pliki, do których odwołuje się strona, oraz awatar Landrynek.
    odwolania = {m.split('?')[0] for m in re.findall(r'(?:src|href)="([^":]+)"', index.decode('utf-8'))}
    odwolania |= {'assets/landrynki-avatar.jpg', 'data/studio-layers.json'}
    for sciezka in sorted(odwolania):
        if (paczka / sciezka).is_file():
            sprawdz(sciezka, plik(sciezka, (paczka / sciezka).read_bytes()))

    def dane(nazwa):
        def test():
            kod, tresc = pobierz(f'{adres}/data/{nazwa}.geojson{znacznik}')
            if kod != 200:
                return f'HTTP {kod}'
            try:
                return None if json.loads(tresc)['features'] else 'brak obiektów'
            except (ValueError, KeyError, TypeError) as blad:
                return f'niepoprawny GeoJSON: {blad}'
        return test

    for nazwa in DANE:
        sprawdz(f'data/{nazwa}.geojson', dane(nazwa))

    # Proxy odpowiadają 502 z polem "error", gdy nie działa źródło (ZTP lub CMS).
    # To nie jest wina wydania. Każda inna awaria oznacza błąd naszego PHP.
    for nazwa, zrodlo in (('api/landrynki.php', 'CMS'), ('api/audyty.php', 'ZTP')):
        stan = {}

        def test(nazwa=nazwa, stan=stan):
            kod, tresc = pobierz(f'{adres}/{nazwa}')
            stan['zrodlo'] = False
            try:
                odp = json.loads(tresc)
            except ValueError:
                return f'HTTP {kod}, odpowiedź nie jest JSON'
            if kod == 502 and isinstance(odp, dict) and 'error' in odp:
                stan['zrodlo'] = True
                return 'źródło niedostępne'
            return None if kod == 200 else f'HTTP {kod}'

        problem = powtarzaj(test)
        if problem and stan['zrodlo']:
            print(f'::warning::{nazwa}: {zrodlo} nie odpowiada; to nie jest błąd wydania')
        elif problem:
            print(f'BŁĄD  {nazwa}: {problem}')
            bledy.append(nazwa)
        else:
            print(f'OK    {nazwa}')

    if bledy:
        print(f'\nBłędów: {len(bledy)}')
        sys.exit(1)
    print('\nWYDANIE OK')


if __name__ == '__main__':
    main()
