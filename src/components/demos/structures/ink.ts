// Chapter 10–12 drawings share the reader's type, ink and pixel density, not playback state.
export function drawingInk(canvas: HTMLCanvasElement, c: CanvasRenderingContext2D) {
  const ink = { w: 0, h: 0, fg: '', muted: '', accent: '', soft: '', surface: '', border: '', font: '' };
  function measure() {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    ink.w = w; ink.h = h;
    if (!w || !h) return;
    const bw = Math.round(w * devicePixelRatio), bh = Math.round(h * devicePixelRatio);
    if (canvas.width !== bw) canvas.width = bw;
    if (canvas.height !== bh) canvas.height = bh;
    c.setTransform(bw / w, 0, 0, bh / h, 0, 0);
    const style = getComputedStyle(canvas), color = (name: string) => style.getPropertyValue(name).trim();
    Object.assign(ink, { fg: color('--theme-fg'), muted: color('--ui-muted'), accent: color('--ui-accent'),
      soft: color('--ui-accent-soft'), surface: color('--ui-surface'), border: color('--theme-border'), font: style.fontFamily });
  }
  function text(value: string, x: number, y: number, size = 16, color = ink.fg, weight = 550, align: CanvasTextAlign = 'center') {
    c.font = `${weight} ${size}px ${ink.font}`;
    c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(value, x, y);
  }
  return { ink, measure, text };
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
