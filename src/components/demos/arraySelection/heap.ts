import { board, pair, swap } from './board';
export const input = [16,14,10,8,7,9,3,2,4,1];
// Object identity is its original key. Increasing x.key never changes its ID (4).
interface HeapFrame {
  part: string; title: string; text: string; slots: number[]; m: number; key: number; status: string;
}
export function state(part: string, title: string, text: string, slots = input, m = 10, key = 4, status = '') {
  return { part, title, text, slots, m, key, status };
}
export const exchange = (slots: number[], i: number, j: number) => swap(slots, i-1, j-1);
const treeX = [.52,.29,.77,.135,.445,.66,.89,.045,.225,.355];
export function drawing(steps: readonly HeapFrame[], handles: boolean) {
  return (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => {
    const { g, measure, box, text, line, clear } = board(canvas, ctx);
    const tracked = handles ? 4 : 1;
    function draw(position: number) {
      const {w,h} = g; if (!w || !h) return;
      clear(); const {a,b,t} = pair(steps,position), small = w < 410;
      const pitch = (w-8)/10, x = (slot: number) => 4+(slot+.5)*pitch;
      const treeY = (i: number) => h*(.155+.114*Math.floor(Math.log2(i+1)));
      const rowY = h*.755, tileW = Math.min(48,pitch-3), tileH = small ? 26 : 32;
      text(`m = ${a.m}`,3,12,small?15:18,g.fg,700,'left');
      text(t && a.slots !== b.slots ? '交换中 · 尚未落位' : a.status,w-3,12,small?13:16,g.muted,550,'right');
      if (!handles) {
        const rad = Math.min(15,pitch*.43);
        // Tree edges always end at the *slot* circumference, even when its key is in flight.
        for(let i=1;i<a.m;i++) {
          const p=(i-1)>>1, px=w*treeX[p], py=treeY(p), cx=w*treeX[i], cy=treeY(i);
          const dx=cx-px, dy=cy-py, f=rad/Math.hypot(dx,dy);
          line(px+dx*f,py+dy*f,cx-dx*f,cy-dy*f,g.muted);
        }
        if (t && a.slots !== b.slots) {
          ctx.setLineDash([2.5,2]);
          for(let i=0;i<a.m;i++) {
            if (a.slots[i]===b.slots[i]) continue;
            box(w*treeX[i],treeY(i),2*rad,2*rad,g.surface,g.muted,1.4,rad);
            text(`[${i+1}]`,w*treeX[i],treeY(i),small?10:12,g.muted);
          }
          ctx.setLineDash([]);
        }
        for (const id of input) {
          const i = a.slots.indexOf(id), j = b.slots.indexOf(id);
          if (i >= a.m) continue;
          const cx = w*((1-t)*treeX[i]+t*treeX[j]);
          const cy = (1-t)*treeY(i)+t*treeY(j) + Math.sign(j-i)*Math.sin(Math.PI*t)*rad;
          box(cx,cy,2*rad,2*rad,id===tracked?g.soft:g.surface,id===tracked?g.accent:g.muted,id===tracked?2.5:1,rad);
          text(id,cx,cy,small?14:17,id===tracked?g.accent:g.fg,id===tracked?750:550);
        }
      } else {
        const xs = [w*.19,w*.51,w*.82];
        text('对象',xs[0],h*.142,14,g.muted); text('键',xs[1],h*.142,14,g.muted); text('句柄下标',xs[2],h*.142,14,g.muted);
        [4,8,14].forEach((id,r) => {
          const cy = h*(.24+.122*r), old = a.slots.indexOf(id)+1, next = b.slots.indexOf(id)+1;
          if (r===0) box(w/2,cy,w-8,h*.105,g.soft,g.accent,1.4);
          else line(6,cy+h*.061,w-6,cy+h*.061);
          const color = r===0 ? g.accent : g.fg;
          text(['x','u','v'][r],xs[0],cy,small?15:18,color,650);
          text(id===4 ? (t && a.key!==b.key ? `${a.key} → ${b.key}` : a.key) : id,xs[1],cy,small?16:20,color);
          text(t && old!==next ? `${old} → ${next}` : old,xs[2],cy,small?16:20,color,700);
        });
      }
      for(let i=0;i<10;i++) {
        text(i+1,x(i),h*.578,small?12:15,g.muted);
        box(x(i),rowY,tileW,tileH,'',g.stroke);
      }
      for(const id of input) {
        const i = a.slots.indexOf(id), j = b.slots.indexOf(id);
        const cx=x(i+(j-i)*t), cy=rowY+Math.sign(j-i)*4*t*(1-t)*h*.106;
        const color = id===tracked ? g.accent : g.fg;
        box(cx,cy,tileW,tileH,id===tracked?g.soft:g.surface,id===tracked?g.accent:g.muted,id===tracked?2.7:1);
        text(id===4 ? a.key : id,cx,cy,small?16:22,color,id===tracked?750:550);
      }
      const end = x(a.m-1)+pitch*.45, base = h*.898;
      line(4,base,end,base,g.muted,1.5); line(end,base,end,base-6,g.muted,1.5);
      if (a.m < 10) {
        const start = end+5;
        line(start,base,w-4,base,g.fg,3); line(start,base,start,base-6,g.fg,3);
      }
      text(handles?'数组存对象引用 · 粗框跟着 x':`可访问 [1..${a.m}]`,4,h*.96,small?13:16,g.muted,550,'left');
      if (!handles && a.m<10) text(`归位：${a.slots.slice(a.m).join('、')}`,w-4,h*.96,small?13:16,g.fg,650,'right');
    }
    return {measure,draw};
  };
}
