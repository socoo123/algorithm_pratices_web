"""Build the chapter 8 D2 plates; underline precisely the active digit of each key."""
from base64 import b64decode
from pathlib import Path
from runpy import run_path
import re
import xml.etree.ElementTree as ET

here = Path(__file__).resolve().parent
figures = here.parent/'public/clrs/figures'
render = run_path(str(here/'render-rb-figures.py'))['render']
for name in ('comparison-tree','comparison-tree-narrow','radix-passes'):
    source = figures/f'08-{name}.d2'
    render(source)
    svg = source.with_suffix('.svg')
    root = ET.parse(svg)
    if name == 'radix-passes':
        for group in root.iterfind('.//{*}g'):
            classes = group.get('class','').split()
            if 'key' not in classes: continue
            ident = b64decode(classes[0]).decode()
            if not re.fullmatch('[uth][1-7]',ident): continue
            text = group.find('{*}text')
            digits = text.text
            k = {'u':2,'t':1,'h':0}[ident[0]]
            text.text = digits[:k]
            marked = ET.SubElement(text,'{http://www.w3.org/2000/svg}tspan',{'text-decoration':'underline'})
            marked.text,marked.tail = digits[k],digits[k+1:]
        root.write(svg,encoding='utf-8',xml_declaration=True)
    print(svg.name,root.getroot().get('width'),root.getroot().get('height'))
