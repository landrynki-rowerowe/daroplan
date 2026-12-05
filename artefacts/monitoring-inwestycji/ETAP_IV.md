# Monitoring inwestycji — etap IV (pilotaż integracji)

Stan 05.12.2026: branch monitoring-inwestycji-dev, wydzielony z dev (08292bcfa275d182409f2e374c65eca9c3fba1f5). Nie scalono, nie wdrożono, bez zmian w main/dev/workflows.

## Granice danych

- Źródło zatwierdzonych aktualności: branch monitoring-inwestycji, katalog data/investments/updates/IR-XXX. Nie pobierać projektów z Drive do publicznego repozytorium.
- Pilotaż: tylko IR-002-U0006 r0001 (approved), commit źródłowy ba8b033764fa0416bc7d1865ae2f54bff77c868a.
- Wygenerowane dane: data/investments/generated/index.json i IR-002.json. Nie redagować ręcznie; odbudowywać ze źródeł.
- Rejestr nazw: data/investments/registry.json. Na tym etapie tylko Nawojki.
- Geometria: data/investments/investments.geojson, obecnie pusta FeatureCollection. Nie zgadywać przebiegu ani współrzędnych. Po dostarczeniu sprawdzonej geometrii dodać Feature z properties.investment_id = IR-002 oraz opcjonalnym properties.name. Dopuszczalne geometrie punktowe, liniowe i poligonowe (w tym multi), wiele obiektów dla jednego ID.
- Kod UI: js/investments.js, css/investments.css oraz niewielkie zmiany index.html i js/app.js. INFRA: przycisk historii niezależny od geometrii oraz oddzielna, domyślnie wyłączona warstwa inwestycji. Dane i źródła prezentowane jako tekst i bezpieczne linki HTTP(S).

## Odtwarzanie danych lokalnie (bez deploy)

W katalogu roboczym gałęzi integracyjnej, na Macu z Python 3 i git:

```sh
python3 -m venv .venv-investments
source .venv-investments/bin/activate
python -m pip install 'jsonschema>=4.18,<5'
python scripts/test_build_investments.py -v

git fetch origin monitoring-inwestycji
TMP_DIR=$(mktemp -d)
git worktree add --detach "$TMP_DIR/source" FETCH_HEAD
git -C "$TMP_DIR/source" rev-parse HEAD
python scripts/build_investments.py \
  --input "$TMP_DIR/source/data/investments/updates" \
  --registry data/investments/registry.json \
  --output "$TMP_DIR/generated"
# Sprawdź indeks, zawartość, liczbę i różnice przed dalszym użyciem.
git diff --no-index data/investments/generated "$TMP_DIR/generated"
# git diff --no-index: kod 1 oznacza różnice, nie awarię generatora.
git worktree remove "$TMP_DIR/source"
```

Dane budować w świeżym katalogu, nie usuwać źródeł. Przed przekazaniem na hosting zatwierdzić dokładnie wynik i commit źródłowy; nie przenosić automatycznie całej gałęzi z treściami. Aktualnie brak mechanizmu wycofania wpisu i automatycznego wdrażania.

## Przed testem na DEV

1. Zweryfikować kod i testy na aktualnym dev; rozstrzygnąć ewentualne konflikty zamiast nadpisywać nowe zmiany.
2. Dodać sprawdzoną geometrię Nawojki (lub najpierw sprawdzić widok listy bez mapy).
3. Uzgodnić zmianę procedury deploy DEV: obecne workflow z main pobiera dev i wysyła index.html, css, js, api, ale nie nowy katalog data/investments. Do testu potrzebny jest również ten katalog; nie nadpisywać całego data ani innych źródeł.
4. Dopiero po akceptacji wykonać kontrolowane wdrożenie DEV i sprawdzić: INFRA, lista, historia, linki do źródeł, daty, map click, zmiana podkładu, mobile bottom sheet, dotychczasowe moduły, błędy sieciowe, brak treści draft. Potwierdzić brak zmian w produkcji.
5. Oddzielny etap V: automatyzacja odbudowy i publikacji po akceptacji, obsługa wycofania, weryfikacja rzeczywistego URL, synchronizacja statusu w karcie. Nie oznaczać jako opublikowane na DaRoPlanie przed udanym wdrożeniem.

## Testy

Generator: dziewięć testów lokalnych (round-trip, najwyższa rewizja, chronologia i brak daty, odrzucenie draft, domeny ZTP, błędnej ścieżki, niepoprawnej daty, brakującego źródła i pustego wejścia). Integracja przeglądarkowa i geografia nadal wymagają testu na DEV. Nie jest to ponowna weryfikacja informacji miejskich.
