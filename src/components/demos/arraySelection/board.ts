// Drawing coordinates are CSS pixels. Theme and DPR are sampled on resize, not per frame.
export function board(canvas: HTMLCanvasElement, c: CanvasRenderingContext2D) {
  const g = { w: 0, h: 0, fg: '', muted: '', accent: '', stroke: '', surface: '', soft: '', font: '' };
  function measure() {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    g.w = w; g.h = h;
    if (!w || !h) return;
    const bw = Math.round(w * devicePixelRatio), bh = Math.round(h * devicePixelRatio);
    if (canvas.width !== bw) canvas.width = bw;
    if (canvas.height !== bh) canvas.height = bh;
    c.setTransform(bw / w, 0, 0, bh / h, 0, 0);
    const css = getComputedStyle(canvas), color = (name: string) => css.getPropertyValue(name).trim();
    Object.assign(g, { fg: color('--theme-fg'), muted: color('--ui-muted'), accent: color('--ui-accent'), stroke: color('--theme-border'), surface: color('--ui-surface'), soft: color('--ui-accent-soft'), font: css.fontFamily });
  }
  function text(value: string | number, x: number, y: number, size = 16, color = g.fg, weight = 550, align: CanvasTextAlign = 'center') {
    c.font = `${weight} ${size}px ${g.font}`; c.textBaseline = 'middle'; c.textAlign = align; c.fillStyle = color; c.fillText(String(value), x, y);
  }
  function line(x1: number, y1: number, x2: number, y2: number, color = g.stroke, weight = 1) {
    c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.strokeStyle = color; c.lineWidth = weight; c.stroke();
  }
  function box(x: number, y: number, w: number, h: number, fill: string, stroke: string, weight = 1, radius = 3) {
    c.beginPath(); c.roundRect(x-w/2,y-h/2,w,h,radius);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = weight; c.stroke(); }
  }
  return { g, measure, text, box, line, clear: () => c.clearRect(0, 0, g.w, g.h) };
}

export function swap<T>(slots: readonly T[], a: number, b: number) {
  const next = [...slots]; [next[a], next[b]] = [next[b], next[a]]; return next;
}
export function pair<T>(steps: readonly T[], position: number) {
  const index = Math.floor(position), elapsed = position - index;
  return { a: steps[index], b: steps[Math.min(index + 1, steps.length - 1)], t: elapsed * elapsed * (3 - 2 * elapsed) };
}
