// Pixel coordinates in this chapter's drawings are CSS pixels, not backing pixels.
export function board(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const b = { w: 0, h: 0, ink: '', muted: '', rule: '', accent: '', undo: '', paper: '', soft: '', font: '', measure, label, line, arrow, ring };
  function measure() {
    const { width: w, height: h } = canvas.getBoundingClientRect();
    b.w = w; b.h = h;
    if (!w || !h) return;
    const pw = Math.round(w * devicePixelRatio), ph = Math.round(h * devicePixelRatio);
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    ctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
    const style = getComputedStyle(canvas), token = (s: string) => style.getPropertyValue(s).trim();
    b.ink = token('--theme-fg'); b.rule = token('--theme-border'); b.accent = token('--ui-accent'); b.undo = token('--ui-warning'); b.muted = token('--ui-muted'); b.paper = token('--ui-surface'); b.soft = token('--ui-accent-soft'); b.font = style.fontFamily;
  }
  function label(s: string, x: number, y: number, size = 16, color = b.ink, weight = 550, align: CanvasTextAlign = 'center', halo = false) {
    ctx.font = `${weight} ${size}px ${b.font}`; ctx.textBaseline = 'middle'; ctx.textAlign = align;
    if (halo) { ctx.strokeStyle = b.paper; ctx.lineWidth = 5; ctx.strokeText(s, x, y); }
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  }
  function line(x: number, y: number, xx: number, yy: number, color: string, width: number) {
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(xx,yy); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  }
  function arrow(x: number, y: number, xx: number, yy: number, color: string, width: number, fraction = 1) {
    if (fraction <= 0) return;
    const dx=xx-x, dy=yy-y, length=Math.hypot(dx,dy), nx=dx/length, ny=dy/length;
    const ex=x+dx*fraction, ey=y+dy*fraction;
    line(x,y,ex,ey,color,width);
    const size=Math.min(9,length*fraction);
    ctx.beginPath();ctx.moveTo(ex,ey);ctx.lineTo(ex-size*nx+size*.5*ny,ey-size*ny-size*.5*nx);ctx.lineTo(ex-size*nx-size*.5*ny,ey-size*ny+size*.5*nx);ctx.closePath();ctx.fillStyle=color;ctx.fill();
  }
  function ring(x: number, y: number, r: number, color: string, width: number, fill?: string) {
    ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI);
    if (fill) {ctx.fillStyle=fill;ctx.fill();}
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  }
  return b;
}
export const clamp = (v: number) => Math.max(0,Math.min(1,v));
