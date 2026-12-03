"""Rebuild the retained plates for chapters 14–17. D2 owns the pinned geometry and adaptive palette."""
from base64 import b64decode
from html import unescape
from math import sqrt
from pathlib import Path
from runpy import run_path
import re
import subprocess
import xml.etree.ElementTree as ET

here = Path(__file__).resolve().parent
figures = here.parent / 'public/clrs/figures'
boundary = run_path(str(here / 'render-rb-figures.py'))['boundary']
straight = {'14-optimal-bst', '14-chain-split', '14-path-independence', '14-rod-reuse', '15-huffman-tree', '17-select-path', '17-interval-search', '17-rotation-sizes'}


def render(source):
    dest = source.with_suffix('.svg')
    if source.stem not in straight:
        subprocess.run(['d2', '--scale', '1', str(source), str(dest)], check=True)
        return
    root = ET.fromstring(subprocess.check_output(['d2', '--scale', '1', str(source), '-']))
    nodes, edges = {}, []
    for group in root.iterfind('.//{*}g'):
        cls = group.get('class', '').split()
        path = group.find('{*}path')
        if path is not None and 'connection' in path.get('class', '').split():
            edge_id = unescape(b64decode(cls[0]).decode())
            a, b = re.fullmatch(r'\((\w+) (?:--|->|<->) (\w+)\)\[0\]', edge_id).groups()
            edges.append((a, b, path, group.find('{*}text')))
        elif cls and (s := group.find('{*}g[@class="shape"]/*')) is not None:
            if s.tag.endswith('ellipse'):
                nodes[b64decode(cls[0]).decode()] = (*[float(s.get(k)) for k in ('cx', 'cy', 'rx', 'ry')], True)
            elif s.tag.endswith('rect'):
                x, y, w, h = (float(s.get(k)) for k in ('x', 'y', 'width', 'height'))
                nodes[b64decode(cls[0]).decode()] = (x+w/2, y+h/2, w/2, h/2, False)
    markers = {m.get('id'): m for m in root.iterfind('.//{*}marker')}
    for a, b, path, label in edges:
        first, last = nodes[a], nodes[b]
        dx, dy = last[0]-first[0], last[1]-first[1]
        gaps = []
        for side in ('start', 'end'):
            key = path.get(f'marker-{side}')
            if key:
                m = markers[key[5:-1]]; ref = float(m.get('refX'))
                gaps.append(.5+(ref if side == 'start' else float(m.get('markerWidth'))-ref))
            else:
                gaps.append(.5)
        parallel_return = source.stem == '14-path-independence' and {a,b} == {'t','r'}
        if parallel_return:
            # Two antiparallel arrows need two different contacts on the same circles.
            off = -9 if a == 't' else 9
            direction = 1 if dy > 0 else -1
            start = f'{first[0]+off} {first[1]+direction*(sqrt(first[2]**2-off**2)+gaps[0])}'
            end = f'{last[0]+off} {last[1]-direction*(sqrt(last[2]**2-off**2)+gaps[1])}'
        else:
            start, end = boundary(first,dx,dy,gaps[0]), boundary(last,-dx,-dy,gaps[1])
        path.set('d', f'M {start} L {end}')
        path.attrib.pop('mask', None)  # No empty gap at the elbow label's former location.
        if label is not None:
            x, y = (first[0]+last[0])/2, (first[1]+last[1])/2
            if source.stem == '15-huffman-tree':
                x += -13 if dx < 0 else 13; y += 4
                label.set('style', 'text-anchor:middle;font-size:19px')
            elif parallel_return:
                x += -27 if a == 't' else 27; y += 6
            elif dx == 0:
                x += 16; y += 6
            else:
                y -= 9
            label.set('x', str(x)); label.set('y', str(y))
    ET.ElementTree(root).write(dest, encoding='utf-8', xml_declaration=True)


if __name__ == '__main__':
    for chapter in ('14', '15', '16', '17'):
        for source in sorted(figures.glob(f'{chapter}-*.d2')):
            render(source)
