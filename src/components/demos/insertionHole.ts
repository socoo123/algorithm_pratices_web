import type { DemoDefinition } from '../DemoPlayer';
import { arrayInk } from './foundations/arrayInk';

// id is the record's original slot in this round, not its current array slot.
const input = [2, 4, 5, 6, 1, 3] as const;
const keyId = 4;
const steps = [
  { part: 'A', title: '从 i = 5 的轮头开始', text: '原输入 [5,2,4,6,1,3] 已做完前三轮。前四格 2、4、5、6 有序；本轮处理第 5 格的 1，第 6 格的 3 不参加。' },
  { part: 'A', title: '先把 1 留在 key 中', text: 'key = A[5]，j = 4。虚框表示旧值已不计入有效记录，不是真的把数组格子删掉。现在读 A[4] = 6。' },
  ...[6, 5, 4, 2].map((key, i) => ({ part: 'B', title: `${key} 右移，第 ${4-i} 格成为空位`, text: `${key} > 1，先复制 A[${4-i}] 到 A[${5-i}]，再令 j = ${3-i}。${i === 3 ? 'j > 0 已为假，不访问 A[0]。' : `下一次比较 A[${3-i}] 与 key。`}暂存的 1 和空位外的五条记录合起来仍是原来的六条。` })),
  { part: 'C', title: '只写回一次：A[1] = key', text: 'j = 0，所以写在 j+1 = 1。前五格成为 1、2、4、5、6；末格 3 从未移动。这一轮结束，不是整个排序结束。' },
];
// -1 is the key register, not an array slot. All actual slots below are 0-based internally.
function slot(id: number, s: number) {
  if (!s) return id;
  if (id === keyId) return s === 6 ? 0 : -1;
  return id < keyId && id >= 5-s ? id+1 : id;
}

const demo: DemoDefinition = {
  id: 'insertion-hole', figure: '演示 2-A', title: '1 暂存在哪里？空位向哪边走？', legend: '虚框：逻辑空位', steps,
  transitionMs: () => 1050,
  createDrawing(canvas, ctx) {
    const { ink, measure, text, tile } = arrayInk(canvas, ctx);
    function draw(position: number) {
      const { w, h, fg, muted, accent, soft, surface, border } = ink;
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      const s = Math.floor(position), v = position-s, t = v*v*(3-2*v), next = Math.min(s+1,6);
      const pitch = (w-6)/6, width = Math.min(63,pitch-4), height = w < 400 ? 35 : 46;
      const x = (n: number) => 3 + ((n < 0 ? 3 : n)+.5)*pitch;
      const y = (n: number) => n < 0 ? h*.23 : h*.61;
      const hole = s > 0 && s < 6 ? 5-s : -1, small = w < 400 ? 13 : 15;
      text('i = 5', 4, h*.055, 16, fg, 680,'left');
      text(!s ? '轮头 · 前四格有序' : s === 6 ? '轮末 · 前五格有序' : `j = ${5-s} · ${v ? '写入中' : s===5 ? '停止比较' : '准备比较'}`, w-4, h*.055, small, accent,650,'right');
      text('暂存 key',x(-1)-width/2-10,y(-1),small,fg,650,'right');
      tile(x(-1), y(-1), width, height, border, '', 1);
      for (let n=0;n<input.length;n++) {
        const isHole = n===hole;
        tile(x(n),y(n),width,height,isHole ? accent : border,'',isHole ? 2 : 1,isHole);
        text(`[${n+1}]`,x(n),y(n)+height/2+18,small,muted);
        if (isHole) text('空',x(n),y(n),small,accent,650);
      }
      // Draw the in-flight record last so it remains visible against stationary anchors.
      for (const flying of [false,true]) for (let id=0;id<input.length;id++) {
        const a=slot(id,s), b=slot(id,next), moving=!!v && a!==b;
        if (moving!==flying) continue;
        const cy=y(a)+(y(b)-y(a))*t-(moving && a>=0 && b>=0 ? 4*t*(1-t)*height*.8 : 0);
        const cx=x(a)+(x(b)-x(a))*t;
        const focus=moving || id===keyId;
        tile(cx,cy,width-2,height-2,focus ? accent : muted,focus ? soft : surface,focus ? 2.5 : 1.2);
        text(String(input[id]),cx,cy,w<400 ? 20 : 25,focus ? accent : fg,650);
      }
      const end=x(s===6 ? 4 : 3)+width/2, left=x(0)-width/2;
      if (!s || s===6) {
        const base=h*.86;ctx.strokeStyle=muted;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(left,base-5);ctx.lineTo(left,base);ctx.lineTo(end,base);ctx.lineTo(end,base-5);ctx.stroke();
        text('有序前缀',(left+end)/2,base+13,small,fg);
      } else text(s===5 ? 'j = 0，不读 A[0]' : `空位在 A[${hole+1}] · 旧值不计数`,4,h*.91,small,accent,600,'left');
      text('未动',x(5),h*.91,small,muted);
    }
    return { measure, draw };
  },
};
export default demo;
