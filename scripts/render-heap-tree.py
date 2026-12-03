"""Rebuild chapter 6's pinned tree using the same outline clipping as chapter 13."""
from pathlib import Path
from runpy import run_path

here = Path(__file__).resolve().parent
render = run_path(str(here / 'render-rb-figures.py'))['render']
render(here.parent / 'public/clrs/figures/06-heap-tree.d2')
