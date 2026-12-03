import type { DemoDefinition } from '../DemoPlayer';
import { clamp, inkFor, mix, type Point } from './connectivity/ink';
import './connectivity/figures.css';

const nodes = { a: [125, 196], c: [53, 112], b: [212, 112], d: [125, 39] } as const;
const ranks = { a: 0, b: 0, c: 1, d: 2 };
const ids = Object.keys(nodes) as (keyof typeof nodes)[];
const trail = ['a','c','d','c','a'] as const;
const steps = [
  { part: 'A', title: '从 a 发起查找', text: '同秩时选择第二个根。最后一条边 (b,c) 没有查询 a，所以 a 仍先指向 c，不是 d。' },
  { part: 'B', title: '上行到 c，不写父指针', text: '读 a.p 得 c；递归调用尚未返回，赋值的右侧还没有结果。a 仍指向 c。' },
  { part: 'C', title: '到 d 才知道代表', text: '读 c.p 得 d。d.p 等于 d，递归在这里停下并返回 d；到目前为止没有改动父指针。' },
  { part: 'D', title: '返回 c，父边不变', text: 'c 收到 d，写回的仍是原值 d。c 保留秩 1；轮到 a 接收返回值。' },
  { part: 'E', title: '返回 a，只换这一条边', text: 'a 收到 d，把 a.p 由 c 改为 d；b、c 仍直接指向 d。代表仍是 d，四个秩全未改变。' },
] as const;
const actions = ['调用 FIND-SET(a)', '读 a.p，进入 c', 'd.p = d，返回 d', 'c.p 已是 d'];

function createDrawing(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const { pen, measure, circle, line, head, text } = inkFor(canvas, ctx);
  function edge(u: Point, parent: Point, color: string, width: number) {
    const dx = parent[0]-u[0], dy = parent[1]-u[1], len=Math.hypot(dx,dy), ux=dx/len, uy=dy/len;
    const xx=parent[0]-18*ux, yy=parent[1]-18*uy;
    line(u[0]+18*ux,u[1]+18*uy,xx,yy,color,width); head(xx,yy,Math.atan2(dy,dx),color);
  }
  return { measure, draw(position: number) {
    if (!pen.w) return;
    const { w,h,fg,muted,accent,bg,rule }=pen, wide=w>496;
    const box=wide ? w*.51 : w, scale=Math.min(box/255,(wide ? h : 235)/228,1.14);
    ctx.clearRect(0,0,w,h); ctx.save(); ctx.translate((box-250*scale)/2,wide ? (h-232*scale)/2 : 0);ctx.scale(scale,scale);
    const i=Math.floor(position), f=position-i, step=Math.ceil(position);
    // The call ring returns to a first. Its assignment then commits in one frame:
    // a stored parent is a vertex identity, never an interpolated screen point.
    const returned=clamp((position-3)/.50), parent=position>=3.72 ? 'd' : 'c';
    edge(nodes.c,nodes.d,fg,1.8);edge(nodes.b,nodes.d,muted,1.5);
    edge(nodes.a,nodes[parent],parent==='d' ? accent : fg,parent==='d' ? 3.1 : 1.8);
    // Root's actual self-pointer is distinct from the ring tracing the call stack.
    ctx.beginPath();ctx.moveTo(134,23);ctx.bezierCurveTo(161,-7,172,37,145,36);ctx.strokeStyle=muted;ctx.lineWidth=1.6;ctx.stroke();head(145,36,Math.PI,muted,6);
    for(const u of ids){
      const [nx,ny]=nodes[u];
      circle(nx,ny,17,fg,1.6,bg);text(u,nx,ny,20,fg,true);
      // The shortcut ends directly below d; keep its rank out of the arrow's path.
      text(`秩 ${ranks[u]}`,u==='d'?nx-44:nx,u==='d'?ny:ny+30,13,muted);
    }
    const from=nodes[trail[i]],to=nodes[trail[step]],phase=step===4 ? returned : f, tx=mix(from[0],to[0],phase),ty=mix(from[1],to[1],phase);
    circle(tx,ty,21,accent,2.6);ctx.restore();
    const lx=wide ? box+22 : 8, ly=wide ? h/2-61 : 259;
    if(wide)line(box+3,25,box+3,h-25,rule,1);else line(lx,ly-16,w-8,ly-16,rule,1);
    const action=step<4 ? actions[step] : parent==='d' ? '写入后：已改父' : returned===1 ? '写入前：已返回 a' : '写入前：正返回 a';
    text(action,lx,ly,16,muted,false,'left');
    text(`a.p = ${parent}`,lx,ly+34,25,accent,true,'left');
    text('b.p = d　　c.p = d',lx,ly+66,16,fg,false,'left');
    text('代表 d　·　秩不变',lx,ly+94,15,muted,false,'left');
  } };
}
export default { id:'path-compression',figure:'图 19-C',title:'找到根以后，谁要换父亲？',legend:'箭头指父　外圈是本次调用', steps, transitionMs: step=>step===4 ? 1800 : 950, phases:['查找前','读父与返回','压缩完成'], createDrawing } satisfies DemoDefinition;
