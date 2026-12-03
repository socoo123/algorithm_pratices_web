"""Render chapter 13 plates. Keep D2's pinned nodes, but use BST edges, not TALA elbows."""
from base64 import b64decode
from html import unescape
from math import hypot
from pathlib import Path
import re
import subprocess
import xml.etree.ElementTree as ET

FIGURES = Path(__file__).resolve().parents[1] / 'public/clrs/figures'
SVG = 'http://www.w3.org/2000/svg'
ET.register_namespace('', SVG)
ET.register_namespace('xlink', 'http://www.w3.org/1999/xlink')


def boundary(node, dx, dy, gap):
    x, y, rx, ry, round_node = node
    scale = 1 / (hypot(dx/rx, dy/ry) if round_node else max(abs(dx)/rx, abs(dy)/ry))
    scale += gap / hypot(dx, dy)
    return f'{x + dx*scale:.2f} {y + dy*scale:.2f}'


def render(source):
    root = ET.fromstring(subprocess.check_output(['d2', '--scale', '1', str(source), '-']))
    nodes, edges = {}, []
    # D2 groups carry the base64-encoded object / connection ID as their first class.
    for group in root.iter(f'{{{SVG}}}g'):
        classes = group.get('class', '').split()
        if len(classes) < 2:
            continue
        obj = unescape(b64decode(classes[0]).decode())
        edge = group.find('{*}path')
        if edge is not None:
            a, b = re.fullmatch(r'\((\w+) (?:--|<->) (\w+)\)\[0\]', obj).groups()
            edges.append((a, b, edge))
        elif {'key', 'nil', 'subtree'}.intersection(classes):
            shape = group.find('{*}g[@class="shape"]')[0]
            if shape.tag == f'{{{SVG}}}ellipse':
                nodes[obj] = (*[float(shape.attrib[k]) for k in ('cx', 'cy', 'rx', 'ry')], True)
            else:
                x, y, w, h = [float(shape.attrib[k]) for k in ('x', 'y', 'width', 'height')]
                nodes[obj] = (x+w/2, y+h/2, w/2, h/2, False)

    markers = {m.get('id'): m for m in root.iter(f'{{{SVG}}}marker')}
    def arrow_gap(edge, side):
        marker = edge.get(f'marker-{side}')
        if not marker:
            return 0.5
        m = markers[marker[5:-1]]  # url(#id)
        ref = float(m.attrib['refX'])
        return 0.5 + (ref if side == 'start' else float(m.attrib['markerWidth']) - ref)

    for a, b, edge in edges:
        parent, child = nodes[a], nodes[b]
        dx, dy = child[0]-parent[0], child[1]-parent[1]
        start = boundary(parent, dx, dy, arrow_gap(edge, 'start'))
        end = boundary(child, -dx, -dy, arrow_gap(edge, 'end'))
        edge.set('d', f'M {start} L {end}')
    ET.ElementTree(root).write(source.with_suffix('.svg'), encoding='utf-8', xml_declaration=True)


if __name__ == '__main__':
    for plate in sorted(FIGURES.glob('13-*.d2')):
        render(plate)
