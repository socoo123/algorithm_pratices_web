import type { DemoDefinition } from '../DemoPlayer';
import { arrayInk } from './foundations/arrayInk';

const L = [2,4,6,7], R = [1,2,3,5], p = 9;
// Record IDs 0..3 belong to L, 4..7 to R; equal keys keep distinct identities.
const records = [...L,...R];
const label = (id: number) => records[id] === 2 ? (id < L.length ? '2左' : '2右') : String(records[id]);
const steps = [{ part: 'A', title: '两段各自有序，尚未写回', text: 'MERGE(A,9,12,16)：L、R 是两段的副本。i、j 从 0 开始，k 从 9 开始。下方只显示 A 已写回的部分；点线格不是空数组。', i: 0, j: 0, k: p, record: -1 }];
while (steps.length <= records.length) {
  const {i,j,k} = steps[steps.length-1];
  const fromLeft = j === R.length || (i < L.length && L[i] <= R[j]);
  const id = fromLeft ? i : L.length+j, side = fromLeft ? '左' : '右';
  const reason = j===R.length ? '右边已耗尽，不再比较两个队首。' : L[i]===R[j] ? '两边同为 2；条件 L[i] ≤ R[j] 成立，原来靠左的记录先写。' : `队首是左 ${L[i]}、右 ${R[j]}，取较小的${side} ${records[id]}。`;
  const ni=i+Number(fromLeft), nj=j+Number(!fromLeft);
  const title = k===9 ? '先取右 1，露出一对 2' : k===10 ? '打平先写左 2' : k===11 ? '再写右 2，两条记录不逆序' : k===14 ? '取右 5，右段恰好耗尽' : k===16 ? '写完左 7，停在 k = 17' : `${j===R.length ? '顺抄' : '取'}${side} ${records[id]} 到 A[${k}]`;
  steps.push({part: j===R.length ? 'C' : k<=11 ? 'A' : 'B', title, text: `${reason}写入 A[${k}] 后，${fromLeft ? 'i' : 'j'} 到 ${fromLeft ? ni : nj}，${fromLeft ? 'j' : 'i'} 仍为 ${fromLeft ? nj : ni}，k 到 ${k+1}。${k===14 ? '只剩左边的 6、7。' : k===16 ? '不写 A[17]。' : ''}`, i: ni, j: nj, k: k+1, record: id});
}

const demo: DemoDefinition = {
  id: 'stable-merge', figure: '演示 2-B', title: '两边都是 2，谁先写回？', legend: '粗框：当前队首', steps,
  transitionMs: () => 1100,
  createDrawing(canvas,ctx) {
    const {ink, measure, text, tile} = arrayInk(canvas,ctx);
    function draw(position: number) {
      const {w,h,fg,muted,accent,soft,surface,border}=ink;
      if (!w || !h) return;
      ctx.clearRect(0,0,w,h);
      const s=Math.floor(position), v=position-s,t=v*v*(3-2*v), a=steps[s], b=steps[Math.min(s+1,8)];
      const small=w<410 ? 13 : 15, columns=w<410 ? 4 : 8;
      const margin=w<410 ? 38 : 62, pitch=(w-margin-5)/4, sw=Math.min(62,pitch-4), sh=w<410 ? 27 : 35;
      const ox=(index: number)=>3+((index%columns)+.5)*((w-6)/columns);
      const oy=(index: number)=>h*(columns===4 ? .64 + Math.floor(index/4)*.205 : .72);
      const sx=(id: number)=>margin+((id%4)+.5)*pitch, sy=(id: number)=>h*(id<4 ? .21 : .42);
      const ow=Math.min(56,(w-6)/columns-5);
      const header = s===8 ? '完成 · 不写 A[17]' : a.j===4 ? '右段已尽 · 顺抄左段' : L[a.i]===R[a.j] ? '2 = 2 · 先左' : `比较 ${L[a.i]} 与 ${R[a.j]}`;
      text(header,3,h*.045,small+1,fg,680,'left');text(`i=${a.i}  j=${a.j}  k=${a.k}`,w-3,h*.045,small,accent,650,'right');
      for (let id=0;id<8;id++) {
        const left=id<4, cursor=left ? a.i : a.j, col=id%4, head=col===cursor, consumed=col<cursor;
        if (!col) text(left ? 'L' : 'R', 8,sy(id),18,fg,680,'left');
        tile(sx(id),sy(id),sw,sh,head ? accent : consumed ? border : muted,head ? soft : surface,head ? 2.5 : 1,consumed);
        text(label(id),sx(id),sy(id),small+3,head ? accent : consumed ? muted : fg,head ? 700 : 520);
        if (head) text(`${left ? 'i' : 'j'}=${col}`,sx(id),sy(id)-sh/2-8,small,accent,650);
        if (!col && cursor===4) text('尽',25,sy(id),small,muted,600);
      }
      text('A · 写回区',3,h*.53,small,fg,680,'left');
      text(v ? `正在写 A[${a.k}]` : `k = 9 + ${a.i} + ${a.j} = ${a.k}`,w-3,h*.53,small,muted,550,'right');
      for (let index=0;index<8;index++) {
        const active=index===s;
        tile(ox(index),oy(index),ow,sh,active ? accent : index<s ? muted : border,index<s ? surface : '',active ? 2 : 1,index>=s);
        text(`[${p+index}]`,ox(index),oy(index)+sh/2+10,small,muted);
        if (index<s) text(label(steps[index+1].record),ox(index),oy(index),small+3,fg,650);
        if (active && !v) text('k',ox(index),oy(index),small,accent,680);
      }
      if (v) {
        const id=b.record, x=sx(id)+(ox(s)-sx(id))*t, y=sy(id)+(oy(s)-sy(id))*t;
        ctx.beginPath();ctx.moveTo(sx(id),sy(id));ctx.lineTo(ox(s),oy(s));ctx.setLineDash([3,5]);ctx.strokeStyle=accent;ctx.lineWidth=1.3;ctx.stroke();ctx.setLineDash([]);
        tile(x,y,ow,sh,accent,soft,2.5);text(label(id),x,y,small+3,accent,700);
      }
    }
    return {measure,draw};
  },
};
export default demo;
