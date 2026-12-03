import type { DemoDefinition } from '../DemoPlayer';
import './dijkstraRelaxation.css';

const sites = { s: [130, 29], y: [56, 112], z: [56, 237], t: [205, 112], x: [205, 237] } as const;
type Vertex = keyof typeof sites;
const vertices = Object.keys(sites) as Vertex[];
const radius = 19;

interface Edge {
  from: Vertex; to: Vertex; weight: number;
  ax: number; ay: number; bx: number; by: number;
  cx: number; cy: number; lx: number; ly: number;
}

// The curve and its arrow belong to the original edge, never to the current predecessor tree.
function edge(from: Vertex, to: Vertex, weight: number, cx: number, cy: number, lx: number, ly: number): Edge {
  const [ax, ay] = sites[from], [bx, by] = sites[to];
  const a = (radius + 4) / Math.hypot(cx - ax, cy - ay), b = (radius + 4) / Math.hypot(cx - bx, cy - by);
  return { from, to, weight, cx, cy, lx, ly, ax: ax + a * (cx - ax), ay: ay + a * (cy - ay),
    bx: bx + b * (cx - bx), by: by + b * (cy - by) };
}
const outgoing: Record<Vertex, Edge[]> = {
  s: [edge('s', 't', 10, 168, 70, 173, 69), edge('s', 'y', 5, 93, 70, 92, 69)],
  y: [edge('y', 't', 3, 130, 81, 131, 93), edge('y', 'x', 9, 130, 175, 131, 175), edge('y', 'z', 2, 56, 175, 56, 174)],
  z: [edge('z', 'x', 6, 130, 211, 131, 220), edge('z', 's', 7, -63, 65, 18, 130)],
  t: [edge('t', 'x', 1, 205, 175, 205, 175), edge('t', 'y', 2, 130, 143, 131, 131)],
  x: [edge('x', 'z', 4, 130, 266, 131, 254)],
};
const edges = vertices.flatMap(u => outgoing[u]);
const steps = [
  { part: 'A', title: '初始化：还没有取出任何点', text: '只有源点 s 的距离是 0。x 的估计为 ∞，前驱为空；单圈表示顶点仍在队列中。' },
  { part: 'B', title: '取出 s，先发现 t 和 y', text: 's → t 给出 10，s → y 给出 5。s 没有到 x 的直接边，x 仍为 ∞；下一个最小键是 y 的 5。' },
  { part: 'C', title: '取出 y，第一次发现 x', text: 'y → t 把 10 降到 8。沿 y → x 得 5 + 9 = 14，前驱记为 y；y → z 给出 7。x 还在队列里，14 只是上界。' },
  { part: 'D', title: '取出 z，改走 z → x', text: 'z 以 7 定案。7 + 6 = 13 小于 14，把 x 的估计改为 13、前驱换成 z。旧边 y → x 仍在原图中，只是不再给出当前最好的路线。' },
  { part: 'E', title: '取出 t，9 也先作为候选', text: 't 的距离已由 y 改为 8。8 + 1 = 9 小于 13，于是 x 的前驱从 z 换成 t。此刻定案的是 t，不是 x。' },
  { part: 'F', title: '取出 x，9 才定案', text: 'x 以有效最小键 9 取出，距离不变，只新增定案的外圈。按前驱还原 s → y → t → x，权为 5 + 3 + 1 = 9。' },
] as const;

interface State {
  d: Record<Vertex, number>;
  parent: Edge | null; // The edge witnessing x.d.
}
const initial: State = { d: { s: 0, y: Infinity, z: Infinity, t: Infinity, x: Infinity }, parent: null };
// A round begins with EXTRACT-MIN. Each later event commits exactly one scanned edge's result.
// Precompute the snapshots so forward and reverse scrubbing use the very same instants.
const rounds = (() => {
  let state = initial;
  const settled: Vertex[] = [];
  return vertices.map(() => {
    const u = vertices.filter(v => !settled.includes(v)).reduce((a, b) => state.d[a] <= state.d[b] ? a : b);
    settled.push(u);
    const before = state;
    const scans = outgoing[u].map(e => {
      const candidate = state.d[u] + e.weight;
      if (candidate < state.d[e.to]) {
        state = { d: { ...state.d, [e.to]: candidate }, parent: e.to === 'x' ? e : state.parent };
      }
      return { e, after: state };
    });
    return { u, before, scans, after: state, taken: settled.join(' → ') };
  });
})();
const settledAt = Object.fromEntries(rounds.map((r, i) => [r.u, i + 1])) as Record<Vertex, number>;

function createDrawing(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  let w = 0, h = 0, wide = false, scale = 1, gx = 0, gy = 0, ledgerX = 0, ledgerY = 0;
  let ink = '', muted = '', accent = '', paper = '', rule = '', scanColor = '', font = '';
  function measure() {
    const box = canvas.getBoundingClientRect(); w = box.width; h = box.height;
    if (!w || !h) return;
    const pw = Math.round(w * devicePixelRatio), ph = Math.round(h * devicePixelRatio);
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    ctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    const style = getComputedStyle(canvas), token = (name: string) => style.getPropertyValue(name).trim();
    ink = token('--theme-fg'); muted = token('--ui-muted'); accent = token('--ui-accent');
    paper = token('--ui-surface'); rule = token('--theme-border'); scanColor = token('--ui-warning'); font = style.fontFamily;
    wide = w >= 550;
    const graphW = wide ? w * .53 : w;
    scale = Math.min(graphW / 260, 1.23);
    gx = (graphW - 260 * scale) / 2;
    gy = wide ? (h - 270 * scale) / 2 : 0;
    ledgerX = wide ? graphW + 18 : 4;
    ledgerY = wide ? h / 2 - 61 : 270 * scale + 20;
  }
  function text(label: string, x: number, y: number, size: number, color: string, bold = false, align: CanvasTextAlign = 'center', halo = false) {
    ctx.font = `${bold ? 650 : 500} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
    if (halo) { ctx.strokeStyle = paper; ctx.lineWidth = 5; ctx.strokeText(label, x, y); }
    ctx.fillStyle = color; ctx.fillText(label, x, y);
  }
  function circle(x: number, y: number, r: number, stroke: string, width: number, fill?: string) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke();
  }
  function arrow(e: Edge, chosen: boolean) {
    const color = chosen ? accent : muted;
    ctx.beginPath(); ctx.moveTo(e.ax, e.ay); ctx.quadraticCurveTo(e.cx, e.cy, e.bx, e.by);
    ctx.strokeStyle = color; ctx.lineWidth = chosen ? 3.8 : 1.3; ctx.stroke();
    const len = Math.hypot(e.bx - e.cx, e.by - e.cy), ux = (e.bx - e.cx) / len, uy = (e.by - e.cy) / len;
    const tip = chosen ? 8.2 : 7;
    ctx.beginPath(); ctx.moveTo(e.bx, e.by);
    ctx.lineTo(e.bx - tip * ux + .52 * tip * uy, e.by - tip * uy - .52 * tip * ux);
    ctx.lineTo(e.bx - tip * ux - .52 * tip * uy, e.by - tip * uy + .52 * tip * ux);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }
  function draw(position: number) {
    if (!w || !h) return;
    const dock = Math.floor(position), fraction = position - dock;
    let taken = dock, state = dock ? rounds[dock - 1].after : initial, scanning: Edge | undefined, travel = 0;
    if (fraction > 0) {
      const round = rounds[dock];
      taken = dock + 1;
      // Give extraction its own moment; only commit d and π on arrival, never interpolate fictional costs.
      const progress = Math.max(0, (fraction - .1) / .9) * round.scans.length;
      const i = Math.min(Math.floor(progress), round.scans.length - 1), scan = round.scans[i];
      travel = Math.min(1, (progress - i) / .80);
      state = travel >= 1 ? scan.after : i ? round.scans[i - 1].after : round.before;
      if (fraction >= .1) scanning = scan.e;
    }
    const fixed = taken === rounds.length, parent = state.parent;
    ctx.clearRect(0, 0, w, h); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.save(); ctx.translate(gx, gy); ctx.scale(scale, scale);
    for (const e of edges) if (e !== parent) arrow(e, false);
    if (parent) arrow(parent, true);
    for (const e of edges) text(String(e.weight), e.lx, e.ly, 15, e === parent ? accent : ink, e === parent, 'center', true);
    let xDistance = '';
    for (const v of vertices) {
      const [x, y] = sites[v];
      if (settledAt[v] <= taken) circle(x, y, radius + 3.8, ink, 1.7);
      circle(x, y, radius, ink, 1.4, paper);
      const label = state.d[v] === Infinity ? '∞' : String(state.d[v]);
      if (v === 'x') xDistance = label;
      text(v, x, y - 7, 15, ink, true); text(label, x, y + 8, 14.5, ink);
    }
    if (scanning && travel < 1) {
      const e = scanning, a = 1 - travel;
      const x = a * a * e.ax + 2 * a * travel * e.cx + travel * travel * e.bx;
      const y = a * a * e.ay + 2 * a * travel * e.cy + travel * travel * e.by;
      circle(x, y, 4.6, scanColor, 2.3, paper);
    }
    ctx.restore();
    const x = ledgerX, y = ledgerY;
    ctx.beginPath();
    if (wide) { ctx.moveTo(x - 17, 26); ctx.lineTo(x - 17, h - 26); }
    else { ctx.moveTo(x, y - 17); ctx.lineTo(w - 4, y - 17); }
    ctx.lineWidth = 1; ctx.strokeStyle = rule; ctx.stroke();
    const order = taken ? rounds[taken - 1].taken : '尚未取出';
    text(`已取出　${order}`, x, y, 14, muted, false, 'left');
    text(`x.d = ${xDistance}`, x, y + 34, 25, accent, true, 'left');
    text(`π = ${parent?.from ?? 'NIL'}　·　${fixed ? '已定案' : '仍在队列'}`, x, y + 62, 16, ink, true, 'left');
    const witness = parent ? `${state.d[parent.from]} + ${parent.weight} = ${state.d.x}` : '还没有到 x 的已知路线';
    text(scanning ? `扫描 ${scanning.from} → ${scanning.to}：${state.d[scanning.from]} + ${scanning.weight}` : witness, x, y + 88, 15, muted, false, 'left');
  }
  return { measure, draw };
}

export default {
  id: 'dijkstra-relaxation', figure: '图 22-D', title: '谁给出了到 x 的最短路？',
  legend: '双圈 已取出　粗边 x 的前驱', steps, phases: ['初始化', '取出与松弛', 'x 已定案'],
  transitionMs: step => 360 + rounds[step - 1].scans.length * 760,
  createDrawing,
} satisfies DemoDefinition;
