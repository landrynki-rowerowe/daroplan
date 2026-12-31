#!/bin/sh
# Podmiana plików danych na serwerze: PLIK.new staje się PLIKIEM, poprzedni zostaje jako .bak.
#   ssh dhosting 'sh -s -- mapa|mapa-dev plik1.geojson plik2.geojson' < scripts/dane/podmien.sh
set -eu
BAZA="${DAROPLAN_BAZA:-$HOME/rowerowy.otwartyplan.org}"
CEL="$1"; shift
case "$CEL" in mapa|mapa-dev) ;; *) echo "BŁĄD: niedozwolony cel: $CEL" >&2; exit 1 ;; esac
test $# -gt 0
cd "$BAZA/public_html/$CEL/data"

for f in "$@"; do
  case "$f" in *[!a-z0-9.-]*|.*) echo "BŁĄD: niedozwolona nazwa: $f" >&2; exit 1 ;; esac
  test -s "$f.new" || { echo "BŁĄD: brak $f.new" >&2; exit 1; }
done

cofnij() {
  echo "Błąd podczas publikacji, przywracam poprzednią wersję" >&2
  for p in "$@"; do
    if test -s "$p.bak"; then cp -p "$p.bak" "$p"; fi
    rm -f "$p.new"
  done
}

# Przy pierwszym uruchomieniu poprzednich plików może jeszcze nie być.
for f in "$@"; do
  if test -f "$f"; then cp -p "$f" "$f.bak"; fi
done
for f in "$@"; do
  mv -f "$f.new" "$f" && test -s "$f" || { cofnij "$@"; exit 1; }
done
echo "DANE OK: $CEL ($*)"
