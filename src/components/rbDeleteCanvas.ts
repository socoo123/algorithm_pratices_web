import { nodeIds, steps, type Key, type NodeId } from './rbDeleteSteps';

type Point = [number, number];
const black = '#252b32';
const red = '#ae3942';
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function repairDrawing(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const points: Record<NodeId, Point> = { '1': [0, 0], '2': [0, 0], '4': [0, 0], '5': [0, 0], x: [0, 0], far: [0, 0] };
  let width = 0, height = 0, radius = 0;
  let ink = '', muted = '', accent = '', font = '';

  function measure() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    if (!width || !height) return;
    const w = Math.round(width * window.devicePixelRatio), h = Math.round(height * window.devicePixelRatio);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    ctx.setTransform(w / width, 0, 0, h / height, 0, 0);
    radius = Math.min(25, 12.4 + width * .023);
    const style = getComputedStyle(canvas);
    ink = style.getPropertyValue('--theme-fg').trim();
    muted = style.getPropertyValue('--ui-muted').trim();
    accent = style.getPropertyValue('--ui-accent').trim();
    font = style.fontFamily;
  }

  function line(x0: number, y0: number, x1: number, y1: number) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  function text(label: string, x: number, y: number, size: number, color: string, weight = 500, align: CanvasTextAlign = 'center') {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(label, x, y);
  }

  function draw(position: number, forward: boolean) {
    if (!width || !height) return;
    const index = Math.floor(position), next = Math.min(index + 1, steps.length - 1);
    const a = steps[index], b = steps[next];
    const time = position - index, t = time * time * (3 - 2 * time);
    const turning = time > 0 && (b.motion === 'rotate-left' || b.motion === 'rotate-right');
    const recoloring = time > 0 && b.motion === 'recolor';
    const visible = t < .5 ? a : b;
    const labelSize = Math.min(15, 12 + width * .005);
    const nilWidth = radius * 1.55, nilHeight = radius * .96;
    const leafOpacity = mix(Number(a.tree.leftOf2 === '1'), Number(b.tree.leftOf2 === '1'), t);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // The lifted and lowered branches bow apart. Going backwards traces the
    // very same paths. NIL endpoints move with their own parent branch.
    for (const id of nodeIds) {
      const p = a.tree.at[id], q = b.tree.at[id];
      let bow = 0;
      if (turning && p !== q) {
        if (b.motion === 'rotate-right') bow = id === '4' ? -.035 : .035;
        else bow = id === '2' || id === 'x' ? -.035 : .035;
      }
      points[id][0] = (mix(p[0], q[0], t) + 4 * t * (1 - t) * bow) * width;
      points[id][1] = mix(p[1], q[1], t) * height;
    }

    if (turning) {
      const start = a.tree.at['4'], end = b.tree.at['4'];
      const sx = start[0] * width, sy = start[1] * height, ex = end[0] * width, ey = end[1] * height;
      const cx = (sx + ex) / 2 + (b.motion === 'rotate-right' ? -.07 : .07) * width, cy = (sy + ey) / 2;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(cx, cy, ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);
      const tipX = forward ? ex : sx, tipY = forward ? ey : sy;
      const angle = Math.atan2(tipY - cy, tipX - cx);
      for (const offset of [-.53, .53]) line(tipX, tipY, tipX - 8 * Math.cos(angle + offset), tipY - 8 * Math.sin(angle + offset));
    }

    // Each logical link is drawn once. When its attachment changes, its end
    // travels from the old node to the new one; the 4—5 pivot link stays live.
    function link(x: number, y: number, oldEnd: NodeId, newEnd: NodeId) {
      const p = points[oldEnd], q = points[newEnd];
      line(x, y, mix(p[0], q[0], t), mix(p[1], q[1], t));
    }
    const socketX = .565 * width, socketY = .051 * height;
    ctx.strokeStyle = muted;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    link(socketX, socketY, a.tree.root, b.tree.root);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(socketX, socketY, 2.8, 0, 2 * Math.PI);
    ctx.fillStyle = muted;
    ctx.fill();
    text('接根 7 左侧', socketX + 9, socketY, labelSize, muted, 500, 'left');
    ctx.lineWidth = 1.9;
    link(...points['2'], a.tree.leftOf2, b.tree.leftOf2);
    link(...points['2'], a.tree.bridgeTo2, b.tree.bridgeTo2);
    line(...points['4'], ...points['5']);
    line(...points['5'], ...points.far);
    if (leafOpacity > 0) {
      ctx.globalAlpha = leafOpacity;
      line(...points['1'], ...points.x);
      ctx.globalAlpha = 1;
    }

    for (const id of nodeIds) {
      if (id === '1' && leafOpacity === 0) continue;
      const [x, y] = points[id];
      const nil = id === 'x' || id === 'far';
      const isRed = !nil && visible.red.includes(id as Key);
      ctx.globalAlpha = id === '1' ? leafOpacity : 1;
      ctx.beginPath();
      if (nil) ctx.rect(x - nilWidth / 2, y - nilHeight / 2, nilWidth, nilHeight);
      else ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fillStyle = isRed ? red : black;
      ctx.fill();
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = '#d6dce1';
      ctx.stroke();
      if (nil) text('NIL', x, y + .5, Math.max(11.5, radius * .58), '#fff', 650);
      else {
        text(id, x, y - radius * .16, radius * .97, '#fff', 650);
        text(isRed ? 'R' : 'B', x, y + radius * .51, Math.max(11, radius * .52), '#fff', 600);
        if ((recoloring ? b : visible).focus.includes(id as Key)) {
          ctx.strokeStyle = accent;
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          const start = -Math.PI / 2;
          ctx.arc(x, y, radius + 3.5, start, start + (recoloring ? t : 1) * 2 * Math.PI);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    for (const id of nodeIds) {
      const label = visible.roles[id];
      if (!label || (turning && a.roles[id] !== b.roles[id])) continue;
      if (id === 'x' && a.debt) continue;
      const [x, y] = points[id];
      if (id === '2') text(label, x - radius - 9, y, labelSize, muted, 500, 'right');
      else if (id === '5' || (id === '4' && visible.tree.bridgeTo2 === '4')) text(label, x + radius + 9, y, labelSize, ink, 550, 'left');
      else text(label, x, y + (id === 'x' || id === 'far' ? nilHeight / 2 : radius) + 13, labelSize, muted);
    }
    // The debt is a note on the x slot, never a fill or glyph on NIL itself.
    if (a.debt) {
      const [x, y] = points.x;
      const top = y + nilHeight / 2 + 4;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.5;
      line(x - nilWidth / 2 - 2, top - 3, x - nilWidth / 2 - 2, top);
      line(x - nilWidth / 2 - 2, top, x + nilWidth / 2 + 2, top);
      line(x + nilWidth / 2 + 2, top, x + nilWidth / 2 + 2, top - 3);
      text('x  +1', x, top + 13, labelSize + 1, accent, 700);
    }
  }
  return { measure, draw };
}
