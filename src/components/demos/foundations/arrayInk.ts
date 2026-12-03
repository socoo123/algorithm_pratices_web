// Local to chapter 2: both drawings keep array slots fixed and move their records.
export function arrayInk(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const ink = { w: 0, h: 0, fg: '', muted: '', accent: '', soft: '', surface: '', border: '', font: '' };
  function measure() {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    ink.w = w; ink.h = h;
    if (!w || !h) return;
    const bw = Math.round(w * devicePixelRatio), bh = Math.round(h * devicePixelRatio);
    if (canvas.width !== bw) canvas.width = bw;
    if (canvas.height !== bh) canvas.height = bh;
    ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
    const style = getComputedStyle(canvas), color = (name: string) => style.getPropertyValue(name).trim();
    ink.font = style.fontFamily; ink.fg = color('--theme-fg'); ink.muted = color('--ui-muted');
    ink.accent = color('--ui-accent'); ink.soft = color('--ui-accent-soft');
    ink.surface = color('--ui-surface'); ink.border = color('--theme-border');
  }
  function text(value: string, x: number, y: number, size: number, color = ink.fg, weight = 550, align: CanvasTextAlign = 'center') {
    ctx.font = `${weight} ${size}px ${ink.font}`; ctx.fillStyle = color;
    ctx.textBaseline = 'middle'; ctx.textAlign = align; ctx.fillText(value, x, y);
  }
  function tile(x: number, y: number, w: number, h: number, stroke: string, fill: string, line = 1, dashed = false) {
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 4);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.strokeStyle = stroke; ctx.lineWidth = line;
    if (dashed) ctx.setLineDash([4, 3]);
    ctx.stroke(); if (dashed) ctx.setLineDash([]);
  }
  return { ink, measure, text, tile };
}
