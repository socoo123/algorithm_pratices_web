"""Render chapter 18 with D2/TALA, anchoring straight edges at the marked key gaps."""
from base64 import b64decode
from html import unescape
from pathlib import Path
import re
import subprocess
import xml.etree.ElementTree as ET

FIGURES = Path(__file__).resolve().parents[1] / 'public/clrs/figures'
SVG = 'http://www.w3.org/2000/svg'
ET.register_namespace('', SVG)
ET.register_namespace('xlink', 'http://www.w3.org/1999/xlink')


def render(name):
    plate = FIGURES / f'18-{name}.d2'
    # A narrow plate only changes node positions; the keys and connection ports are identical.
    source = FIGURES / f'18-{name.removesuffix("-narrow")}.d2'
    ports = {(a, b): (float(start), float(end)) for a, b, start, end in re.findall(
        r'^(\w+) (?:--|->) (\w+).*?# ports ([\d.]+) ([\d.]+)$', source.read_text(), re.M)}
    root = ET.fromstring(subprocess.check_output(['d2', '--scale', '1', str(plate), '-']))
    boxes, edges = {}, []
    for group in root.iter(f'{{{SVG}}}g'):
        classes = group.get('class', '').split()
        if not classes or len(classes) == 1 and group.find('{*}path[@class]') is None:
            continue
        try:
            obj = unescape(b64decode(classes[0], validate=True).decode())
        except (ValueError, UnicodeError):
            continue
        if {'page', 'badge'} & set(classes):
            rect = group.find('{*}g[@class="shape"]/{*}rect')
            boxes[obj] = [float(rect.attrib[k]) for k in ('x', 'y', 'width', 'height')]
        elif match := re.fullmatch(r'\((\w+) (?:--|->) (\w+)\)\[0\]', obj):
            edges.append((*match.groups(), group.find('{*}path')))
    markers = {m.get('id'): m for m in root.iter(f'{{{SVG}}}marker')}
    for a, b, path in edges:
        start, end = ports.pop((a, b))
        x, y, w, h = boxes[a]
        u, v, sw, sh = boxes[b]
        down = y < v
        tip = 0
        if marker := path.get('marker-end'):
            m = markers[marker[5:-1]]
            tip = float(m.attrib['markerWidth']) - float(m.attrib['refX'])
        path.set('d', f'M {x+w*start:.2f} {y+h if down else y:.2f} '
                      f'L {u+sw*end:.2f} {v-tip if down else v+sh+tip:.2f}')
    if ports:
        raise ValueError(f'{plate.name}: missing edges: {ports}')
    ET.ElementTree(root).write(plate.with_suffix('.svg'), encoding='utf-8', xml_declaration=True)
    print(plate.name, root.get('width'), root.get('height'))


if __name__ == '__main__':
    for figure in ('search-pages', 'split-child', 'split-child-narrow', 'root-merge', 'borrow-right'):
        render(figure)
