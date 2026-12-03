import type { DemoDefinition } from '../DemoPlayer';
import { drawingInk, mix, smooth } from './structures/ink';

type Key = 1 | 3 | 4 | 5 | 6 | 7 | 10 | 13 | 14;
type Point = readonly [number, number];
type Layout = Record<Key, Point>;
// Only reciprocal pairs are branches: TREE-DELETE need not erase stale fields on detached records.
const start: Layout = { 10:[.58,.14], 3:[.28,.33], 1:[.095,.52], 6:[.60,.52], 4:[.40,.71], 7:[.78,.71], 5:[.53,.89], 14:[.88,.33], 13:[.78,.52] };
const lifted: Layout = { ...start, 5:start[4], 4:[.46,.33] };
const placed: Layout = { ...lifted, 4:start[3], 3:[.105,.32] };
const base = [[10,14],[14,13],[6,7]] as const;
type Edge = readonly [Key, Key];
function frame(part: string, title: string, text: string, writes: string, xy: Layout, edges: readonly Edge[], hot?: Edge) {
  return { part, title, text, writes, xy, edges: [...base, ...edges], hot };
}
const steps = [
  frame('起点','删的是 3，后继是原记录 4','8 已删，根是 10。沿 3 的右子树向左到 4；双圈标的是这个对象，不是一个可以抄写的键。','10.left = 3', start, [[10,3],[3,1],[3,6],[6,4],[4,5]]),
  frame('①','先让 5 补 4 的旧位','移植中。5 上升到 6 的左侧，4 暂离原位。现在即使覆盖 4.right，也不会把 5 从树里弄丢。','6.left = 5    5.p = 6', lifted, [[10,3],[3,1],[3,6],[6,5]], [6,5]),
  frame('②','让 4 接走 6','看 6 向上连到谁：从 3 改为 4 后，5 和 7 依旧在 6 下。这一对写入只处理右子树；10 的左入口由步骤③改接。','4.right = 6    6.p = 4', lifted, [[10,3],[3,1],[4,6],[6,5]], [4,6]),
  frame('③','把 10 的左入口交给 4','跟住双圈 4。10.left 仍指向 3 时是改接前；入口换成 4 时，4.p 也指回 10。1 要到下一步才离开原记录 3。','10.left = 4    4.p = 10', placed, [[10,4],[3,1],[4,6],[6,5]], [10,4]),
  frame('④','接回 1，只少原记录 3','1 成为 4 的左孩子，父指针也改妥。根和右支不变，最终中序为 1、4、5、6、7、10、13、14。','4.left = 1    1.p = 4', placed, [[10,4],[4,1],[4,6],[6,5]], [4,1]),
];
// Read the old field until the reciprocal pair commits, including when stepping backward.
const beforeWrite = ['6.left = 4', '6.p = 3', '10.left = 3', '1.p = 3'];
const keys: readonly Key[] = [10,14,13,3,1,6,7,5,4];
function createDrawing(canvas: HTMLCanvasElement, c: CanvasRenderingContext2D) {
  const { ink, measure, text } = drawingInk(canvas, c);
  const xs = new Float64Array(15), ys = new Float64Array(15);
  function draw(position: number) {
    const { w, h } = ink;
    if (!w || !h) return;
    const i = Math.floor(position), a = steps[i], b = steps[Math.min(i + 1, steps.length - 1)], t = smooth(position-i);
    const r = Math.min(20, w * .048), font = w < 380 ? 14 : 17;
    c.clearRect(0,0,w,h);
    for (const key of keys) {
      xs[key] = mix(a.xy[key][0],b.xy[key][0],t)*w;
      ys[key] = mix(a.xy[key][1],b.xy[key][1],t)*(h-21)+16;
    }
    const linked = t < .5 ? a : b;
    for (const [p,k] of linked.edges) {
      const dx=xs[k]-xs[p], dy=ys[k]-ys[p], d=Math.hypot(dx,dy);
      const hot = p===linked.hot?.[0] && k===linked.hot?.[1];
      c.lineWidth=hot?3:1.6; c.strokeStyle=hot?ink.accent:ink.muted;
      c.beginPath(); c.moveTo(xs[p]+dx*r/d,ys[p]+dy*r/d);
      c.lineTo(xs[k]-dx*r/d,ys[k]-dy*r/d); c.stroke();
    }
    for (const k of keys) {
      if(k===3 && i===4) continue;
      if(k===3 && i===3 && t>.5) c.globalAlpha=2*(1-t);
      const x=xs[k], y=ys[k], selected=k===4;
      c.fillStyle=selected?ink.soft:ink.surface; c.strokeStyle=selected?ink.accent:ink.fg; c.lineWidth=selected?2:1.5;
      c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fill(); c.stroke();
      if(selected){c.beginPath(); c.arc(x,y,r+3.5,0,2*Math.PI); c.stroke();}
      text(String(k),x,y+.5,font+2,ink.fg,650); c.globalAlpha=1;
    }
    text(t ? (t<.5?'改接前':'已改接') : i===0?'删前':i===4?'已接好':'移植中',4,12,font,ink.muted,550,'left');
    text(t>0 && t<.5 ? beforeWrite[i] : linked.writes,w-3,12,font,ink.accent,650,'right');
  }
  return { measure, draw };
}
export default {id:'deep-successor',figure:'图 3',title:'深后继 4 如何顶替 3？',legend:'双圈：原记录 4',phases:['删前','移植中','已接好'],steps,transitionMs:()=>1150,createDrawing} satisfies DemoDefinition;
