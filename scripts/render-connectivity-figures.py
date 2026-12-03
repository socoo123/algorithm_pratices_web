"""Rebuild chapters 19–21. Tree arrows are straight segments between D2's node outlines."""
from pathlib import Path
from runpy import run_path
import subprocess
from xml.etree import ElementTree as ET

if __name__ == '__main__':
    here = Path(__file__).resolve().parent
    figures = here.parent / 'public/clrs/figures'
    straight = run_path(str(here / 'render-rb-figures.py'))['render']
    for chapter in (19, 20, 21):
        for source in sorted(figures.glob(f'{chapter}-*.d2')):
            if source.stem in {'19-path-compression', '20-bfs-tree', '21-cut-exchange'}:
                straight(source)
                if source.stem == '21-cut-exchange':
                    # TALA reserves space for a detour outside the cycle. Its six edges
                    # are straight now; retain only the pinned nodes, labels and pad.
                    output = source.with_suffix('.svg')
                    svg = ET.parse(output)
                    outer = svg.getroot()
                    inner = outer.find('{*}svg')
                    for element, x, y in [(outer, 0, 0), (inner, -12, -13)]:
                        element.set('viewBox', f'{x} {y} 294 378')
                        element.set('width', '294')
                    svg.write(output, encoding='utf-8', xml_declaration=True)
            else:
                subprocess.run(['d2', '--scale', '1', str(source), str(source.with_suffix('.svg'))], check=True)
