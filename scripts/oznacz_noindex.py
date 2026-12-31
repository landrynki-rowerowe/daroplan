#!/usr/bin/env python3
"""Zamienia adres kanoniczny w index.html na noindex — dla mapa-dev i mapa-proba.

Kopie testowe nie mogą trafiać do wyszukiwarek. Plik w repozytorium zostaje bez zmian:
skrypt działa na kopii przygotowanej do wysłania.
"""
import re
import sys
from pathlib import Path

plik = Path(sys.argv[1])
html = plik.read_text(encoding='utf-8')
NOINDEX = '<meta name="robots" content="noindex,nofollow">'
html = re.sub(r'<link rel="canonical"[^>]*>', '', html)
html, ile = re.subn(r'(<meta charset="utf-8">)', r'\1' + NOINDEX, html, count=1)
if ile != 1:
    sys.exit('BŁĄD: nie znaleziono miejsca na znacznik noindex')
plik.write_text(html, encoding='utf-8')
print('NOINDEX OK:', plik)
