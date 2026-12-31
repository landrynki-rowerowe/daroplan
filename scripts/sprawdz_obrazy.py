#!/usr/bin/env python3
"""Sprawdza, czy obrazy w assets/ dają się w całości otworzyć (wymaga Pillow)."""
import sys
from pathlib import Path

from PIL import Image

ROZSZERZENIA = {'.jpg', '.jpeg', '.png', '.webp', '.gif'}


def main():
    katalog = Path(sys.argv[1] if len(sys.argv) > 1 else 'assets')
    pliki = sorted(p for p in katalog.rglob('*') if p.suffix.lower() in ROZSZERZENIA)
    if not pliki:
        sys.exit(f'BŁĄD: brak obrazów w {katalog}')
    bledy = 0
    for plik in pliki:
        try:
            with Image.open(plik) as obraz:
                obraz.load()  # pełne dekodowanie wykrywa też ucięty plik
                print(f'OK    {plik} {obraz.width}x{obraz.height}')
        except Exception as blad:
            bledy += 1
            print(f'BŁĄD  {plik}: {blad}')
    sys.exit(1 if bledy else 0)


if __name__ == '__main__':
    main()
