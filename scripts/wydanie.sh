#!/bin/sh
# Publikacja i wycofanie DaRoPlanu na serwerze (PLAN-WYDANIA-2.0, sekcje 4 i 6).
# Uruchamiany przez workflowy "Publikuj DaRoPlan" i "Przywróć DaRoPlan":
#   ssh dhosting 'sh -s -- <polecenie> ...' < scripts/wydanie.sh
#
#   kopia      CEL ID                archiwum tar.gz obecnego katalogu
#   przygotuj  CEL ID PHP            nowy katalog w wydania/ (kod z paczki, dane z serwera)
#   podmien    CEL ID                zamiana nazw: nowy katalog staje się stroną
#   przywroc   CEL ID poprzednia     powrót do katalogu sprzed ostatniej podmiany
#   przywroc   CEL ID PLIK.tar.gz    powrót do archiwum z backup-daroplan/
#
# CEL: mapa (produkcja) albo mapa-proba. Niczego nie usuwa poza własną nieudaną próbą.
set -eu

BAZA="${DAROPLAN_BAZA:-$HOME/rowerowy.otwartyplan.org}"
KOD="index.html css js api assets"
DANE="velomalopolska.geojson velo-objazdy.geojson przejazdy-zdmk.geojson propozycje-spoleczne.geojson"

blad() { echo "BŁĄD: $*" >&2; exit 1; }

POLECENIE="${1:-}"; CEL="${2:-}"; ID="${3:-}"; ARG="${4:-}"
case "$CEL" in mapa|mapa-proba) ;; *) blad "niedozwolony cel: '$CEL'" ;; esac
case "$ID" in ''|*[!0-9A-Za-z-]*) blad "niepoprawny identyfikator: '$ID'" ;; esac

cd "$BAZA"
test -d public_html || blad "brak public_html"
test ! -L "public_html/$CEL" || blad "public_html/$CEL jest dowiązaniem"
mkdir -p wydania backup-daroplan
NOWY="wydania/nowa-$CEL-$ID"
PACZKA="wydania/paczka-$CEL-$ID.tar.gz"

# Wstawia katalog $1 jako stronę, a obecną stronę odkłada jako $2.
zamien() {
  test -d "$1" || blad "brak katalogu $1"
  test ! -e "$2" || blad "$2 już istnieje"
  if test -e "public_html/$CEL"; then
    mv "public_html/$CEL" "$2"
  fi
  if ! mv "$1" "public_html/$CEL"; then
    if test -e "$2"; then mv "$2" "public_html/$CEL"; fi
    blad "zamiana katalogów nie powiodła się; poprzednia strona zostaje"
  fi
}

case "$POLECENIE" in

kopia)
  if test ! -d "public_html/$CEL"; then
    test "$CEL" != mapa || blad "brak public_html/mapa"
    echo "KOPIA: $CEL jeszcze nie istnieje, nie ma czego kopiować"
    exit 0
  fi
  A="backup-daroplan/$CEL-$ID.tar.gz"
  tar -czf "$A" -C public_html "$CEL"
  tar -tzf "$A" > /dev/null
  echo "KOPIA OK: $A"
  ;;

przygotuj)
  test -s "$PACZKA" || blad "brak paczki $PACZKA"
  test ! -e "$NOWY" || blad "$NOWY już istnieje"
  trap 'rm -rf "$NOWY" "$NOWY.kod" "$PACZKA"' EXIT

  if test -d "public_html/$CEL"; then
    cp -a "public_html/$CEL" "$NOWY"
  else
    mkdir "$NOWY"
    chmod 755 "$NOWY"
  fi
  mkdir -p "$NOWY/data"
  # Próba generalna zawsze dostaje te same dane, co produkcja.
  if test "$CEL" = mapa-proba; then
    for f in $DANE; do
      if test -s "public_html/mapa/data/$f"; then
        cp -p "public_html/mapa/data/$f" "$NOWY/data/$f"
      fi
    done
  fi

  mkdir "$NOWY.kod"
  tar -xzf "$PACZKA" -C "$NOWY.kod"
  ( cd "$NOWY.kod" && sha256sum -c SUMY.txt > /dev/null ) || blad "sumy plików w paczce się nie zgadzają"
  for f in $KOD; do
    test -e "$NOWY.kod/$f" || blad "w paczce brakuje: $f"
    rm -rf "${NOWY:?}/$f"
    mv "$NOWY.kod/$f" "$NOWY/$f"
  done
  cp "$NOWY.kod/data/studio-layers.json" "$NOWY.kod/data/.htaccess" "$NOWY/data/"

  for f in $DANE; do
    test -s "$NOWY/data/$f" || blad "brak danych data/$f; najpierw uruchom workflowy danych PROD"
  done
  PHP="$ARG"
  case "$PHP" in php8|php8[0-9]) ;; *) blad "niepoprawna nazwa PHP: '$PHP'" ;; esac
  command -v "$PHP" > /dev/null || blad "na serwerze nie ma $PHP"
  for f in "$NOWY"/api/*.php; do
    "$PHP" -l "$f" > /dev/null || blad "składnia PHP: $f"
  done
  # Sumy jeszcze raz, już w gotowym katalogu.
  ( cd "$NOWY" && sha256sum -c "../nowa-$CEL-$ID.kod/SUMY.txt" > /dev/null ) || blad "sumy w gotowym katalogu się nie zgadzają"

  rm -rf "$NOWY.kod" "$PACZKA"
  trap - EXIT
  echo "PRZYGOTOWANE: $NOWY"
  ;;

podmien)
  zamien "$NOWY" "wydania/$CEL-poprzednia-$ID"
  test -s "public_html/$CEL/index.html"
  echo "PODMIANA OK: $CEL (poprzednia wersja: wydania/$CEL-poprzednia-$ID)"
  ;;

przywroc)
  WADLIWA="wydania/$CEL-wadliwa-$ID"
  if test "$ARG" = poprzednia; then
    # Nazwy kończą się datą, więc ostatnia alfabetycznie jest najnowsza.
    ZRODLO=""
    for d in "wydania/$CEL-poprzednia-"*; do
      if test -d "$d"; then ZRODLO="$d"; fi
    done
    test -n "$ZRODLO" || blad "nie ma poprzedniej wersji $CEL w wydania/; wskaż archiwum z backup-daroplan/"
  else
    case "$ARG" in ''|*/*|.*|*[!0-9A-Za-z._-]*) blad "niepoprawna nazwa archiwum: '$ARG'" ;; esac
    case "$ARG" in *.tar.gz) ;; *) blad "archiwum musi mieć rozszerzenie .tar.gz" ;; esac
    test -s "backup-daroplan/$ARG" || blad "nie ma backup-daroplan/$ARG"
    ROB="wydania/archiwum-$CEL-$ID"
    mkdir "$ROB"
    trap 'rm -rf "$ROB"' EXIT
    tar -xzf "backup-daroplan/$ARG" -C "$ROB"
    test -d "$ROB/$CEL" || blad "archiwum $ARG nie zawiera katalogu $CEL"
    ZRODLO="$ROB/$CEL"
  fi
  test -s "$ZRODLO/index.html" || blad "$ZRODLO nie zawiera index.html"
  echo "Przywracam: $ZRODLO"
  # Dane należą do nocnych workflowów: świeże zostają, kod wraca do starszej wersji.
  if test -d "$ZRODLO/data" && test -d "public_html/$CEL/data"; then
    for f in $DANE; do
      if test -s "public_html/$CEL/data/$f"; then cp -p "public_html/$CEL/data/$f" "$ZRODLO/data/$f"; fi
    done
  fi
  zamien "$ZRODLO" "$WADLIWA"
  echo "PRZYWRÓCONE: $CEL (odłożona wersja: $WADLIWA)"
  ;;

*) blad "nieznane polecenie: '$POLECENIE'" ;;
esac
