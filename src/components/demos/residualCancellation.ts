import './residualCancellation.css';

const steps = [
  { part: 'A', title: '从图 1 的可行流出发', text: '源点发出 11 + 8 = 19 箱。原边 v₃ → v₂ 运 4 箱，最多运 9 箱：还能加 5 箱，也能撤 4 箱。', q: 0 },
  { part: 'B', title: '沿残量路找瓶颈', text: '从 s 到 v₂ 能加 5 箱，从 v₂ 到 v₃ 只能撤 4 箱，从 v₃ 到 t 能加 5 箱。取最小值 4；找路本身还没有改流。', q: 0 },
  { part: 'C', title: '先改 2 箱，核对守恒', text: '每撤 1 箱，s → v₂ 和 v₃ → t 都要多运 1 箱。到 q = 2 时，三条原边运 10、2、17 箱，总流 21；v₂ 仍收 10 + 2 = 12 箱。', q: 2 },
  { part: 'D', title: '撤满 4 箱，反向路断开', text: '到 q = 4 时，v₃ → v₂ 的原流变成 0/9，正向可加 9、反向可撤 0。首尾原边改为 12/13、19/20，总流 23；其余六条原边没有改变。', q: 4 },
] as const;

const names = ['s', 'v₁', 'v₂', 'v₃', 'v₄', 't'];
// The nine original shipping routes, in the chapter’s order. A reverse
// residual arc is an annotation on a route, never a tenth shipping route.
const routes = [
  { from: 0, to: 1, flow: 11, cap: 16, change: 0 },
  { from: 0, to: 2, flow: 8, cap: 13, change: 1 },
  { from: 1, to: 3, flow: 12, cap: 12, change: 0 },
  { from: 2, to: 1, flow: 1, cap: 4, change: 0 },
  { from: 2, to: 4, flow: 11, cap: 14, change: 0 },
  { from: 3, to: 2, flow: 4, cap: 9, change: -1 },
  { from: 4, to: 3, flow: 7, cap: 7, change: 0 },
  { from: 3, to: 5, flow: 15, cap: 20, change: 1 },
  { from: 4, to: 5, flow: 4, cap: 4, change: 0 },
] as const;
const source = routes[1], cancelled = routes[5], sink = routes[7];
const initialTotal = routes[0].flow + source.flow;
const pathNodes = [source.from, source.to, sink.from, sink.to];
const pathLimits = [source.cap - source.flow, cancelled.flow, sink.cap - sink.flow];
const bottleneck = Math.min(...pathLimits);
const dash = [5, 5], solid: number[] = [];
type Point = { x: number; y: number };

function createDrawing(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const points: Point[] = names.map(() => ({ x: 0, y: 0 }));
  let w = 0, h = 0, gw = 0, radius = 0, local = false, beside = false;
  let ink = '', muted = '', accent = '', undo = '', paper = '', rule = '', font = '';

  function place(i: number, x: number, y: number) { points[i].x = x; points[i].y = y; }

  function measure() {
    const box = canvas.getBoundingClientRect();
    w = box.width; h = box.height;
    if (!w || !h) return;
    const pw = Math.round(w * devicePixelRatio), ph = Math.round(h * devicePixelRatio);
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    ctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    const style = getComputedStyle(canvas);
    const token = (key: string) => style.getPropertyValue(key).trim();
    ink = token('--theme-fg'); muted = token('--ui-muted'); accent = token('--ui-accent');
    undo = token('--ui-warning'); paper = token('--ui-surface'); rule = token('--theme-border'); font = style.fontFamily;
    local = w < 480; beside = w >= 680;
    gw = beside ? w * .62 : w;
    radius = local ? 15 : Math.min(21, gw / 25);
    if (local) {
      // An enlarged cutout: omit v₁/v₄ and their six unchanged routes.
      place(0, 22, 148); place(2, gw * .48, 148);
      place(3, gw * .48, 60); place(5, gw - 22, 60);
    } else {
      const top = beside ? 67 : 56, bottom = beside ? h - 83 : 173;
      place(0, gw * .07, (top + bottom) / 2); place(5, gw * .93, (top + bottom) / 2);
      place(1, gw * .32, top); place(2, gw * .32, bottom);
      place(3, gw * .68, top); place(4, gw * .68, bottom);
    }
  }

  function text(value: string, x: number, y: number, size: number, color: string,
    align: CanvasTextAlign = 'center', weight = 500, halo = false) {
    ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.font = `${weight} ${size}px ${font}`;
    if (halo) { ctx.strokeStyle = paper; ctx.lineWidth = 5; ctx.strokeText(value, x, y); }
    ctx.fillStyle = color; ctx.fillText(value, x, y);
  }
  function line(x: number, y: number, endX: number, endY: number, color: string, width: number) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(endX, endY); ctx.stroke();
  }
  function tip(x: number, y: number, dx: number, dy: number, color: string, size: number) {
    const len = Math.hypot(dx, dy); dx /= len; dy /= len;
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x - size * dx - size * .44 * dy, y - size * dy + size * .44 * dx);
    ctx.lineTo(x - size * dx + size * .44 * dy, y - size * dy - size * .44 * dx);
    ctx.closePath(); ctx.fill();
  }
  function arc(a: Point, b: Point, q: number, selected: boolean) {
    if (q === cancelled.flow) return; // This direction is absent from G_f, not a zero-flow original edge.
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
    const bow = local ? 56 : 55;
    const cx = (a.x + b.x) / 2 - dy / len * bow, cy = (a.y + b.y) / 2 + dx / len * bow;
    const sa = radius / Math.hypot(cx - a.x, cy - a.y), sb = radius / Math.hypot(cx - b.x, cy - b.y);
    const sx = a.x + sa * (cx - a.x), sy = a.y + sa * (cy - a.y);
    const ex = b.x + sb * (cx - b.x), ey = b.y + sb * (cy - b.y);
    ctx.strokeStyle = undo; ctx.lineWidth = selected ? 2.8 : 1.7; ctx.setLineDash(dash); ctx.beginPath();
    ctx.moveTo(sx, sy); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke(); ctx.setLineDash(solid);
    tip(ex, ey, ex - cx, ey - cy, undo, 9);
  }

  function graph(q: number, path: number) {
    text(local ? '图 1 局部 · 省略 v₁、v₄ 和六条边' : '图 1 · 九条原边的流量 / 容量', 3, 15, local ? 12 : 14, muted, 'left');
    text(`总流 ${initialTotal + q}`, gw - 3, 15, local ? 16 : 18, ink, 'right', 700);
    for (const edge of routes) {
      if (local && !edge.change) continue;
      const a = points[edge.from], b = points[edge.to];
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), nx = dx / len, ny = dy / len;
      const selected = edge === source ? path >= 1 / 6 : edge === sink && path >= 5 / 6;
      const color = selected ? accent : edge.change ? ink : muted;
      const ex = b.x - (radius + 1) * nx, ey = b.y - (radius + 1) * ny;
      line(a.x + radius * nx, a.y + radius * ny, ex, ey, color, edge.change ? 2.6 : 1.25);
      tip(ex, ey, dx, dy, color, edge.change ? 9 : 7.5);
      // Put numeric labels on the outside of the mesh. The cancellation
      // label stays beside its solid arrow, away from the curved undo arc.
      let offset = 13;
      if (edge.from === 0 && edge.to === 1 || edge.from === 1 || edge === sink) offset = -13;
      if (edge.from === 2 && edge.to === 1) offset = -17;
      if (edge === cancelled) offset = local ? 26 : 17;
      text(`${edge.flow + edge.change * q}/${edge.cap}`, (a.x + b.x) / 2 - ny * offset,
        (a.y + b.y) / 2 + nx * offset, local || !edge.change ? 14 : 16,
        selected ? accent : edge === cancelled && q ? undo : color, 'center', edge.change ? 700 : 500, true);
    }
    arc(points[cancelled.to], points[cancelled.from], q, path >= .5);
    for (let i = 0; i < names.length; i++) {
      if (local && (i === 1 || i === 4)) continue;
      const { x, y } = points[i];
      ctx.fillStyle = paper; ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (i === 0 || i === 5) { ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, radius - 3, 0, Math.PI * 2); ctx.stroke(); }
      text(names[i], x, y, local ? 16 : 20, ink, 'center', 650);
    }
  }

  function initialPath(y: number) {
    const left = 68, span = (gw - left - 55) / 3;
    text('走前残量', 3, y, 12, muted, 'left');
    for (let i = 0; i < pathNodes.length; i++) {
      const x = left + i * span;
      text(names[pathNodes[i]], x, y, 15, ink, 'center', 600);
      if (i === 3) break;
      const color = i === 1 ? undo : muted;
      if (i === 1) ctx.setLineDash(dash);
      line(x + 11, y, x + span - 12, y, color, 1.5); ctx.setLineDash(solid);
      tip(x + span - 11, y, 1, 0, color, 6);
      text(String(pathLimits[i]), x + span / 2, y - 13, 13, color, 'center', 650);
    }
    text(`瓶颈 ${bottleneck}`, gw - 2, y, 13, undo, 'right', 650);
  }

  function ledger(q: number, x: number, y: number, width: number) {
    const loaded = cancelled.flow - q, free = cancelled.cap - loaded, end = x + width;
    text('原边 v₃ → v₂', x, y, 16, ink, 'left', 650);
    text(`${loaded}/${cancelled.cap}`, end, y, 19, ink, 'right', 700);
    const gap = 3, cell = (width - (cancelled.cap - 1) * gap) / cancelled.cap;
    for (let i = 0; i < cancelled.cap; i++) {
      const start = x + i * (cell + gap);
      ctx.lineWidth = 1.25; ctx.strokeStyle = i < loaded ? undo : muted;
      if (i < loaded) { ctx.fillStyle = undo; ctx.fillRect(start, y + 18, cell, 12); }
      else ctx.strokeRect(start + .6, y + 18.6, cell - 1.2, 10.8);
    }
    text('正向 v₃ → v₂', x, y + 51, 14, muted, 'left');
    text(`可再加 ${free}`, end, y + 51, 16, ink, 'right', 600);
    text('反向 v₂ → v₃', x, y + 77, 14, undo, 'left');
    text(`可撤回 ${loaded}`, end, y + 77, 16, undo, 'right', 650);
    line(x, y + 96, end, y + 96, rule, 1);
    text(`已增广 q = ${q}`, x, y + 115, 14, accent, 'left', 650);
    if (!loaded) text('反向不可再走', end, y + 115, 14, undo, 'right', 650);
  }

  function draw(position: number) {
    if (!w || !h) return;
    const i = Math.floor(position), from = steps[i], to = steps[Math.min(i + 1, steps.length - 1)];
    // Advance one whole box at a time; all six readings use exactly the same q in each frame.
    const q = Math.round(from.q + (to.q - from.q) * (position - i));
    ctx.clearRect(0, 0, w, h); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    graph(q, Math.min(1, position));
    const pathY = beside ? h - 25 : local ? 196 : 218;
    initialPath(pathY);
    if (beside) {
      line(gw + 18, 39, gw + 18, h - 14, rule, 1);
      ledger(q, gw + 38, (h - 115) / 2, w - gw - 44);
    } else {
      line(2, pathY + 18, w - 2, pathY + 18, rule, 1);
      ledger(q, 4, pathY + 41, w - 8);
    }
  }
  return { measure, draw };
}

export default {
  id: 'residual-cancellation', figure: '图 2', title: '撤回旧流，为什么总到货增加？',
  legend: '实线 原边　虚线 撤回', steps, createDrawing,
};
