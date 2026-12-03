"""Rebuild chapter 12's pinned D2 plates with the chapter 13 straight-edge pass."""
from pathlib import Path
from runpy import run_path

if __name__ == '__main__':
    here = Path(__file__).resolve().parent
    figures = here.parent / 'public/clrs/figures'
    render = run_path(str(here / 'render-rb-figures.py'))['render']
    for name in ('search-tree', 'direct-successor', 'direct-successor-narrow', 'deep-successor'):
        render(figures / f'12-{name}.d2')
