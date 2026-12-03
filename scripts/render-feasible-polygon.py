"""Draw the LP's straight supporting line, filled polygon and axes through D2's pinned vertices."""
from base64 import b64decode
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET

SOURCE = Path(__file__).resolve().parents[1] / 'public/clrs/figures/29-feasible-polygon.d2'
NS = 'http://www.w3.org/2000/svg'
ET.register_namespace('', NS)
ET.register_namespace('xlink', 'http://www.w3.org/1999/xlink')

def render():
    root = ET.fromstring(subprocess.check_output(['d2', '--scale', '1', str(SOURCE), '-']))
    inner = root.find('{*}svg')
    layer = ET.Element(f'{{{NS}}}g')
    pins = {}
    for node in inner.findall('{*}g'):
        if 'pin' not in node.get('class', '').split():
            continue
        if not pins:
            inner.insert(list(inner).index(node), layer)
        name = b64decode(node.get('class').split()[0]).decode()
        dot = node.find('.//{*}ellipse')
        pins[name] = tuple(float(dot.get(a)) for a in ('cx', 'cy'))
    x0, y0 = pins['origin']; unit_x = (pins['foot'][0] - x0) / 2; unit_y = y0 - pins['rise'][1]
    def xy(x, y): return f'{x0 + x * unit_x:.2f},{y0 - y * unit_y:.2f}'
    def path(d, cls='stroke-N2', width='1.6', **attrs):
        ET.SubElement(layer, f'{{{NS}}}path', {'d': d, 'class': cls, 'fill': 'none', 'stroke-width': width, **attrs})
    vertices = ' '.join(f'{pins[k][0]},{pins[k][1]}' for k in ('origin','foot','right','best','rise'))
    ET.SubElement(layer, f'{{{NS}}}polygon', {'points':vertices, 'class':'fill-B4 stroke-B2', 'stroke-width':'2.5'})
    path(f'M{xy(0,7.65)} L{xy(0,0)} L{xy(4.65,0)}'); path(f'M{xy(-.09,7.48)} L{xy(0,7.65)} L{xy(.09,7.48)}'); path(f'M{xy(4.51,.12)} L{xy(4.65,0)} L{xy(4.51,-.12)}')
    for t in (2,4): path(f'M{xy(t,0)} l0,4')
    for t in (2,4,6): path(f'M{xy(0,t)} l-4,0')
    path(f'M{xy(.5,7.5)} L{xy(4.65,3.35)}', 'stroke-N1', '2', **{'stroke-dasharray':'6 4'})
    # D2 emits color rules on demand: use its theme slots on a dedicated layer too.
    ET.SubElement(inner, f'{{{NS}}}style').text = '.fill-B4{fill:#dceafb}.stroke-B2{stroke:#155bb5}.stroke-N2{stroke:#34465a}.stroke-N1{stroke:#18273a}@media(prefers-color-scheme:dark){.fill-B4{fill:#27425f}.stroke-B2{stroke:#a8ceff}.stroke-N2{stroke:#d5e0ed}.stroke-N1{stroke:#e7eff8}}'
    ET.ElementTree(root).write(SOURCE.with_suffix('.svg'), encoding='utf-8', xml_declaration=True)

if __name__ == '__main__': render()
