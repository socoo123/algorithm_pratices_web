export type Point = readonly [number, number];
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (n: number) => Math.max(0, Math.min(1, n));

export function inkFor(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const pen = { w: 0, h: 0, fg: '', muted: '', accent: '', bg: '', rule: '', font: '' };
  function measure() {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    if (!w || !h) return;
    const pw = Math.round(w * devicePixelRatio), ph = Math.round(h * devicePixelRatio);
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    ctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    const cs = getComputedStyle(canvas), token = (key: string) => cs.getPropertyValue(key).trim();
    Object.assign(pen, { w, h, fg: token('--theme-fg'), muted: token('--ui-muted'), accent: token('--ui-accent'), bg: token('--ui-surface'), rule: token('--theme-border'), font: cs.fontFamily });
  }
  function text(s: string, x: number, y: number, size: number, color = pen.fg, bold = false, align: CanvasTextAlign = 'center') {
    ctx.font = `${bold ? 650 : 500} ${size}px ${pen.font}`; ctx.textBaseline = 'middle'; ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(s, x, y);
  }
  function circle(x: number, y: number, r: number, color: string, width: number, fill = '') {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  }
  function line(x: number, y: number, xx: number, yy: number, color: string, width = 1.7) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(xx, yy); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  }
  function head(x: number, y: number, angle: number, color: string, size = 8) {
    const dx = size * Math.cos(angle), dy = size * Math.sin(angle);
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x-dx+.46*dy,y-dy-.46*dx); ctx.lineTo(x-dx-.46*dy,y-dy+.46*dx); ctx.closePath(); ctx.fillStyle=color; ctx.fill();
  }
  return { pen, measure, text, circle, line, head };
}
