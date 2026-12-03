export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };

// CSS-pixel drawing coordinates; only the bitmap resolution changes with screen density.
export function board(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const b = { w: 0, h: 0, ink: '', muted: '', accent: '', soft: '', rule: '', paper: '', font: '' };
  return Object.assign(b, {
    measure() {
      const { width, height } = canvas.getBoundingClientRect(); b.w = width; b.h = height;
      if (!width || !height) return;
      const pw = Math.round(width * devicePixelRatio), ph = Math.round(height * devicePixelRatio);
      if (canvas.width !== pw) canvas.width = pw;
      if (canvas.height !== ph) canvas.height = ph;
      ctx.setTransform(pw / width, 0, 0, ph / height, 0, 0);
      const css = getComputedStyle(canvas), token = (k: string) => css.getPropertyValue(k).trim();
      b.font = css.fontFamily; b.ink = token('--theme-fg'); b.muted = token('--ui-muted'); b.accent = token('--ui-accent');
      b.soft = token('--ui-accent-soft'); b.rule = token('--theme-border'); b.paper = token('--ui-surface');
    },
    text(value: string, x: number, y: number, size: number, color: string = b.ink, bold = false, align: CanvasTextAlign = 'center') {
      ctx.fillStyle = color; ctx.font = `${bold ? 700 : 500} ${size}px ${b.font}`;
      ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(value, x, y);
    },
    box(x: number, y: number, w: number, h: number, fill: string, stroke: string, weight = 1) {
      ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); ctx.strokeStyle = stroke; ctx.lineWidth = weight; ctx.strokeRect(x, y, w, h);
    },
    line(x: number, y: number, x2: number, y2: number, color: string, weight = 1) {
      ctx.strokeStyle = color; ctx.lineWidth = weight; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x2,y2); ctx.stroke();
    },
  });
}
