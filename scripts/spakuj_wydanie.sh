#!/bin/sh
# Paczka wydania z jawnej listy plików. Pliki .geojson należą do workflowów danych
# i nigdy nie trafiają do paczki.  Użycie: sh scripts/spakuj_wydanie.sh mapa|mapa-proba KATALOG
set -eu
CEL="$1"; WYJSCIE="$2"
rm -rf "$WYJSCIE"
mkdir -p "$WYJSCIE/data"
cp -R index.html css js api assets "$WYJSCIE/"
cp data/studio-layers.json data/.htaccess "$WYJSCIE/data/"
if test "$CEL" != mapa; then
  python3 scripts/oznacz_noindex.py "$WYJSCIE/index.html"
fi
( cd "$WYJSCIE" && find . -type f ! -name SUMY.txt -print | LC_ALL=C sort | xargs sha256sum > SUMY.txt )
if find "$WYJSCIE" -name '*.geojson' | grep -q .; then
  echo "BŁĄD: w paczce są pliki .geojson" >&2
  exit 1
fi
tar -czf "$WYJSCIE.tar.gz" -C "$WYJSCIE" .
echo "PACZKA OK: $(wc -l < "$WYJSCIE/SUMY.txt") plików"
