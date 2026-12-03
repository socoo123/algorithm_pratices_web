// Scenes are built only on resize/theme changes. A key uses the same id when it crosses pages.
import type { DemoDefinition } from '../../DemoPlayer';
import './layout.css';

export type Role = 'normal' | 'muted' | 'focus';
type Kind = 'line' | 'arrow' | 'page' | 'key' | 'label' | 'count' | 'dot';
interface Mark { id: string; kind: Kind; x: number; y: number; u: number; v: number; role: Role; alpha: number; value: string; dashed: boolean; align: CanvasTextAlign }
export class Scene {
  readonly marks = new Map<string, Mark>();
  constructor(readonly status: string) {}
  private add(kind: Kind, id: string, x: number, y: number, u: number, v: number, role: Role, value = '', alpha = 1, dashed = false, align: CanvasTextAlign = 'center') {
    this.marks.set(`${kind}:${id}`, { kind, id, x, y, u, v, role, value, alpha, dashed, align });
  }
  line(id: string, x: number, y: number, u: number, v: number, role: Role = 'muted', alpha = 1, dashed = false) { this.add('line', id, x, y, u, v, role, '', alpha, dashed); }
  arrow(id: string, x: number, y: number, u: number, v: number) { this.add('arrow', id, x, y, u, v, 'focus'); }
  page(id: string, x: number, y: number, width: number, height: number, role: Role = 'normal', alpha = 1) { this.add('page', id, x, y, width, height, role, '', alpha); }
  key(value: string, x: number, y: number, size: number, role: Role = 'normal', alpha = 1) { this.add('key', value, x, y, size, 0, role, value, alpha); }
  keys(keys: string, x: number, y: number, pitch: number, size: number, focus = '') {
    for (let i = 0; i < keys.length; i++) if (keys[i] !== ' ') this.key(keys[i], x + (i - (keys.length - 1) / 2) * pitch, y, size, focus.includes(keys[i]) ? 'focus' : 'normal');
  }
  label(id: string, value: string, x: number, y: number, size = 15, role: Role = 'muted', align: CanvasTextAlign = 'center', alpha = 1) { this.add('label', id, x, y, size, 0, role, value, alpha, false, align); }
  count(id: string, n: number, x: number, y: number, size: number, role: Role) { this.add('count', id, x, y, size, n, role, id); }
  dot(id: string, x: number, y: number, alpha: number) { this.add('dot', id, x, y, 4.5, 0, 'focus', '', alpha); }
}

const layers: Record<Kind, number> = { line: 0, arrow: 1, page: 2, label: 3, count: 3, key: 4, dot: 5 };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
type Pair = { a: Mark; b: Mark };
export const restLeaves = ['NO', 'QRS', 'UV', 'YZ'] as const;

export function drawing(makeScenes: (width: number) => Scene[], task: string): DemoDefinition['createDrawing'] {
  return (canvas, ctx) => {
    let w = 0, h = 0, scenes: Scene[] = [], pairs: Pair[][] = [], font = '', surface = '', soft = '';
    const color: Record<Role, string> = { normal: '', muted: '', focus: '' };
    function measure() {
      ({ width: w, height: h } = canvas.getBoundingClientRect());
      if (!w || !h) return;
      const bw = Math.round(w * devicePixelRatio), bh = Math.round(h * devicePixelRatio);
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;
      ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
      const style = getComputedStyle(canvas), css = (name: string) => style.getPropertyValue(name).trim();
      color.normal = css('--theme-fg'); color.muted = css('--ui-muted'); color.focus = css('--ui-accent');
      surface = css('--ui-surface'); soft = css('--ui-accent-soft'); font = style.fontFamily;
      scenes = makeScenes(w);
      pairs = scenes.map((scene, i) => {
        const next = scenes[Math.min(i + 1, scenes.length - 1)].marks;
        const ids = new Set([...scene.marks.keys(), ...next.keys()]);
        return Array.from(ids, id => {
          const a = scene.marks.get(id), b = next.get(id);
          return { a: a ?? { ...b!, alpha: 0 }, b: b ?? { ...a!, alpha: 0 } };
        }).sort((p, q) => layers[p.a.kind] - layers[q.a.kind]);
      });
    }
    function text(value: string, x: number, y: number, size: number, role: Role, align: CanvasTextAlign = 'center', weight = 550) {
      ctx.font = `${weight} ${size}px ${font}`; ctx.fillStyle = color[role];
      ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(value, x, y);
    }
    function draw(position: number, forward: boolean) {
      if (!w || !h) return;
      const i = Math.floor(position), f = position - i, t = f * f * (3 - 2 * f);
      ctx.clearRect(0, 0, w, h); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      text(`t = 3   /   ${task}`, 2, 15, 15, 'normal', 'left', 650);
      text(f ? '处理中' : scenes[i].status, w - 2, 15, w < 400 ? 14 : 16, 'focus', 'right', 650);
      for (const { a, b } of pairs[i]) {
        const alpha = mix(a.alpha, b.alpha, t);
        if (!alpha) continue;
        ctx.globalAlpha = alpha;
        const x = mix(a.x, b.x, t), y = mix(a.y, b.y, t), u = mix(a.u, b.u, t), v = mix(a.v, b.v, t);
        const m = f < .5 ? a : b, traveling = a.kind === 'key' && a.y !== b.y && f > 0;
        const role = traveling ? 'focus' : m.kind === 'key' && f > 0 && a.role !== b.role ? 'normal' : m.role;
        ctx.strokeStyle = color[role]; ctx.lineWidth = role === 'focus' ? 2.5 : 1.2;
        switch (m.kind) {
          case 'line': case 'arrow': {
            ctx.setLineDash(m.dashed ? [4, 4] : []);
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(u, v); ctx.stroke(); ctx.setLineDash([]);
            if (m.kind === 'arrow') {
              const dir = Math.atan2(v - y, u - x);
              ctx.beginPath(); ctx.moveTo(u - 7 * Math.cos(dir - .48), v - 7 * Math.sin(dir - .48));
              ctx.lineTo(u, v); ctx.lineTo(u - 7 * Math.cos(dir + .48), v - 7 * Math.sin(dir + .48)); ctx.stroke();
            }
            break;
          }
          case 'page':
            ctx.beginPath(); ctx.roundRect(x - u / 2, y - v / 2, u, v, 5);
            ctx.fillStyle = surface; ctx.fill(); ctx.stroke(); break;
          case 'key':
            if (role === 'focus') {
              ctx.beginPath(); ctx.roundRect(x - u * .51, y - u * .65, u * 1.02, u * 1.3, 3);
              ctx.fillStyle = traveling ? surface : soft; ctx.fill(); ctx.lineWidth = 1.25; ctx.stroke();
            }
            text(m.value, x, y + .5, u, role, 'center', 700); break;
          case 'label': text(m.value, x, y, u, role, m.align); break;
          case 'count': {
            const count = f && a.v !== b.v ? (forward ? `${a.v}→${b.v}` : `${b.v}→${a.v}`) : m.v;
            text(`${m.value} · ${count} 键`, x, y, u, role); break;
          }
          case 'dot':
            ctx.beginPath(); ctx.arc(x, y, u, 0, 2 * Math.PI); ctx.fillStyle = color.focus; ctx.fill(); break;
        }
      }
      ctx.globalAlpha = 1;
    }
    return { measure, draw };
  };
}
