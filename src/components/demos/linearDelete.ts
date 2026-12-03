import type { DemoDefinition } from '../DemoPlayer';
import { drawingInk, mix, smooth } from './structures/ink';

const keys = [82,43,74,93,92] as const;
const initial = [2,3,4,5,6] as const, cut = [2,-1,4,5,6] as const;
const first = [2,-1,4,3,6] as const, second = [2,-1,4,3,5] as const;
function frame(part:string,title:string,text:string,slots:readonly number[],q:number,s:number,note:string) {
  return {part,title,text,slots,q,s,note};
}
const steps = [
  frame('起点','43 在槽 3','表长 10，起点是键模 10。这里只展开槽 2 到 7；槽 8、9 的 18、38 不动，槽 0、1 为空。',initial,-1,-1,'待删 43'),
  frame('A','先删 43，留下洞','清空槽 3；这是尚未修复的洞，不是永久墓碑。从它的下一槽 4 开始看。',cut,3,4,'槽 3 刚删空'),
  frame('A','74 就在起点，不搬','74 的起点是 4。到洞 3 的模距离是 9，到当前槽 4 是 0；查找会先遇到 74。洞仍在 3。',cut,3,4,'74：9 < 0 不成立'),
  frame('B','检查 93 的探测路径','93 从槽 3 起步，到洞 3 是 0 步，到当前槽 5 是 2 步。洞会让查找提前失败，必须搬。',cut,3,5,'93：0 < 2，须搬'),
  frame('B','93 从 5 补到 3','93 跨过槽 4 的 74，落到自己的起点。只有来源槽 5 成为新洞，74 从未换位。',first,5,5,'93：槽 5 → 槽 3'),
  frame('C','检查 92 的探测路径','92 从槽 2 起步，到新洞 5 是 3 步，到当前槽 6 是 4 步；它也会先遇洞。',first,5,6,'92：3 < 4，须搬'),
  frame('C','92 从 6 补到 5','把 92 搬进槽 5，洞转到来源槽 6。查找 92 现在会在遇空之前成功。',second,6,6,'92：槽 6 → 槽 5'),
  frame('停止','槽 7 原本就空','扫描到空槽 7，停止。最终空位是 6 和原有的 7；存活键都可沿自己的探测序列在首个空槽之前找到。',second,6,7,'槽 7 为空，停止'),
];
function createDrawing(canvas:HTMLCanvasElement,c:CanvasRenderingContext2D) {
  const {ink,measure,text}=drawingInk(canvas,c);
  function draw(position:number) {
    const {w,h}=ink;if(!w||!h)return;
    const i=Math.floor(position), a=steps[i], b=steps[Math.min(i+1,steps.length-1)], t=smooth(position-i);
    const pitch=(w-10)/6, width=Math.min(pitch-5,66), height=Math.min(47,pitch*.86), y=h*.53;
    const x=(slot:number)=>5+(slot-1.5)*pitch, small=w<350?13:16;
    c.clearRect(0,0,w,h);text('表长 10 · 槽 2–7',4,h*.085,small,ink.muted,500,'left');
    text(t?b.note:a.note,w/2,h*.23,small+3,ink.accent,650);
    const q=t===0?a.q:(a.q===-1?b.q:a.q);
    for(let slot=2;slot<=7;slot++) {
      const isHole=q===slot;
      c.lineWidth=isHole?2.8:1.2;c.strokeStyle=isHole?ink.accent:ink.muted;c.setLineDash(isHole?[4,3]:[]);
      c.beginPath();c.roundRect(x(slot)-width/2,y-height/2,width,height,3);c.stroke();c.setLineDash([]);
      if(!a.slots.includes(slot) && !b.slots.includes(slot) || (!t && !a.slots.includes(slot))) text('—',x(slot),y,small,ink.muted);
      text(`[${slot}]`,x(slot),y+height/2+17,small,ink.muted);
    }
    for(let j=0;j<keys.length;j++) {
      const s=a.slots[j],dest=b.slots[j];if(s<0)continue;
      const travel=dest>=0 && s!==dest, cx=x(travel?mix(s,dest,t):s),cy=y-(travel?Math.sin(t*Math.PI)*height*1.15:0);
      c.globalAlpha=dest<0?1-t:1;
      text(String(keys[j]),cx,cy,small+6,travel&&t?ink.accent:ink.fg,700);c.globalAlpha=1;
    }
    // The hole is the empty *source* only after the record lands. The scan cursor is independent.
    const scan=a.s<0?b.s:mix(a.s,b.s,t);
    if(a.s>=0 || t>0){const px=x(scan), marker=y+height/2+32;
      c.fillStyle=ink.fg;c.beginPath();c.moveTo(px,marker);c.lineTo(px-4.5,marker+7);c.lineTo(px+4.5,marker+7);c.fill();
      text('扫',px,marker+21,small,ink.fg,650);}
    const changed=t && a.q!==b.q && a.q>=0;
    text(q<0?'尚无空洞':changed?'补入后，洞转到来源槽':`虚框：洞 q = ${q}`,w/2,h*.92,small,ink.accent,600);
  }
  return {measure,draw};
}
export default {id:'linear-delete',figure:'图 11-D',title:'谁必须搬进洞里？',legend:'虚框：洞　▲：扫描',steps,phases:['删前','修复中','已停止'],transitionMs:(k)=>k===4||k===6?1200:740,createDrawing} satisfies DemoDefinition;
