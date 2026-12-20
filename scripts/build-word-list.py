#!/usr/bin/env python3
"""Build the vendored five-letter guess list from the public-domain ENABLE list."""

import re
from pathlib import Path
from urllib.request import urlopen

SOURCE = ('https://raw.githubusercontent.com/brokensandals/wordlists/'
          '456e3754f23ff60e6b23873454b403a11b944afc/lists/enable1.txt')
DESTINATION = Path(__file__).resolve().parents[1] / 'wordle' / 'allowed-words.txt'


def main():
    with urlopen(SOURCE, timeout=60) as response:
        lines = response.read().decode('utf-8').splitlines()
    words = sorted({line.upper() for line in lines if re.fullmatch(r'[a-z]{5}', line)})
    if len(words) < 5000:
        raise RuntimeError('Downloaded word list was unexpectedly small')
    DESTINATION.parent.mkdir(parents=True, exist_ok=True)
    DESTINATION.write_text('\n'.join(words) + '\n', encoding='utf-8')
    print(f'Wrote {len(words)} five-letter words to {DESTINATION}')


if __name__ == '__main__':
    main()
