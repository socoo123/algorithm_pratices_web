export function board(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const b = {w: 0, h: 0, ink: '', faint: '', action: '', paper: '', tint: ''};
  return Object.assign(b, {
    measure() {
      b.w = canvas.clientWidth; b.h = canvas.clientHeight;
      const d = window.devicePixelRatio || 1;
      canvas.width = Math.round(b.w*d); canvas.height = Math.round(b.h*d);
      ctx.setTransform(d,0,0,d,0,0);
      const css = getComputedStyle(canvas), color = (s: string) => css.getPropertyValue(s).trim();
      b.ink = color('--theme-fg'); b.faint = color('--ui-muted'); b.action = color('--ui-accent'); b.paper = color('--ui-surface'); b.tint = color('--ui-accent-soft');
    },
    text(s: string, x: number, y: number, size = 15, bold = false, color: string = b.ink, align: CanvasTextAlign = 'left') {
      ctx.font = `${bold ? 680 : 490} ${size}px system-ui,sans-serif`; ctx.textAlign = align; ctx.textBaseline='middle'; ctx.fillStyle=color; ctx.fillText(s,x,y);
    },
    line(x: number,y: number,u: number,v: number, color: string, width = 1.5, dash = false) {
      ctx.beginPath();ctx.lineWidth=width;ctx.strokeStyle=color;ctx.setLineDash(dash?[4,4]:[]);ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();ctx.setLineDash([]);
    },
    dot(x: number, y: number, r: number, fill: string, stroke: string, width = 1.5) {
      ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();
    },
  });
}
