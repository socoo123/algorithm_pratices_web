import type { DemoDefinition } from '../DemoPlayer';
import { drawingInk, mix, smooth } from './structures/ink';

// Contents are live records (and the explicitly staged write), not stale array memory.
function frame(part:string,title:string,text:string,head:number,tail:number,cells:readonly number[],out:string,status:string) {
  return {part,title,text,head,tail,cells,out,status};
}
const empty=[0,0,0,0], three=[0,0,3,0], four=[0,0,3,4], five=[5,0,3,4], lastTwo=[5,0,0,4];
const steps=[
  frame('起点','两个端点都在槽 1','head 指下一次读的位置，tail 指下一次写的位置。两者相等，队列为空。',1,1,empty,'—','空队列'),
  frame('A','入 1','写槽 1，再让 tail 指向槽 2。head 留在槽 1。',1,2,[1,0,0,0],'—','队内 1'),
  frame('A','入 2','写槽 2，再把 tail 推到槽 3；已经入队的 1 不动。',1,3,[1,2,0,0],'—','队内 1、2'),
  frame('A','入 3，留下一个空槽','槽 3 收下 3，tail 到 4。NEXT(4) 等于 head，不能再写，尽管槽 4 空着。',1,4,[1,2,3,0],'—','满 · 留槽 4'),
  frame('B','出 1','从 head 读槽 1，再让 head 指向槽 2。2、3 的物理位置不变。',2,4,[0,2,3,0],'1','队内 2、3'),
  frame('B','出 2','读槽 2，head 到 3。只剩槽 3 里的 3，tail 仍在 4。',3,4,three,'1、2','队内 3'),
  frame('C','把 4 写进槽 4','先写 Q[4] = 4；这是入队操作的中间态，tail 尚未提交，head 也没有变。',3,4,four,'1、2','已写 · 待移写端'),
  frame('C','写端从 4 回到 1','tail 沿外弧从末槽回到首槽。4 留在槽 4，队首 3 仍在槽 3。',3,1,four,'1、2','队内 3、4'),
  frame('C','把 5 写进槽 1','现在写端在 1，所以写的是 Q[1] = 5，而不是把 3、4 平移。暂不做满空判断。',3,1,five,'1、2','已写 · 待移写端'),
  frame('C','写端到 2，再满','head = 3，tail = 2，NEXT(2) 恰是 3。沿环读槽 3、4、1，队内顺序是 3、4、5。',3,2,five,'1、2','满 · 留槽 2'),
  frame('D','出 3，读端到 4','最老的是槽 3 的 3，不是物理位置最靠左的 5。读完 3，head 到 4。',4,2,lastTwo,'1、2、3','队内 4、5'),
  frame('D','先读出槽 4 的值','取 x = Q[4] = 4，读端还没前进。5 仍在槽 1 等待。',4,2,lastTwo,'1、2、3','已读 4 · 待移读端'),
  frame('D','读端从 4 回到 1','head 由末槽回到首槽，结束这次出队并返回 4。槽 1 的 5 从未移动。',1,2,[5,0,0,0],'1、2、3、4','队内 5'),
  frame('结束','出 5，两端在 2 重合','最后读槽 1，返回 5，head 到 2 与 tail 重合。五项按入队顺序返回。横线只表示不属于队列。',2,2,empty,'1、2、3、4、5','空队列'),
];
function createDrawing(canvas:HTMLCanvasElement,c:CanvasRenderingContext2D) {
  const {ink,measure,text}=drawingInk(canvas,c);
  function draw(position:number) {
    const {w,h}=ink;if(!w||!h)return;
    const i=Math.floor(position),a=steps[i],b=steps[Math.min(i+1,steps.length-1)],t=position-i;
    const pitch=(w-8)/4,x=(slot:number)=>4+(slot-.5)*pitch, cy=h*.50;
    const bw=Math.min(82,pitch-6),bh=Math.min(60,bw*.88),small=w<350?13:16;
    c.clearRect(0,0,w,h);
    text('Q[1..4]',3,h*.06,small,ink.muted,600,'left');
    const moving = a.head!==b.head ? 'head' : a.tail!==b.tail ? 'tail' : '';
    const status=t&&moving?`${moving}：${a[moving]} → ${b[moving]}`:t?b.title:a.status;
    text(status,w-3,h*.06,small,ink.accent,650,'right');
    for(let j=0;j<4;j++) {
      const old=a.cells[j],next=b.cells[j];
      // Write before advancing tail; on reads the record leaves the logical queue at the dock.
      const newValue=(!old && next && t>=.24)?next:old, cx=x(j+1);
      c.fillStyle=newValue?ink.soft:ink.surface;c.strokeStyle=ink.muted;c.lineWidth=1.4;
      c.beginPath();c.roundRect(cx-bw/2,cy-bh/2,bw,bh,3);c.fill();c.stroke();
      text(`[${j+1}]`,cx,cy-bh*.26,small,ink.muted,500);
      text(newValue?String(newValue):'—',cx,cy+bh*.17,small+8,newValue?ink.fg:ink.muted,650);
    }
    function pointer(name:'tail'|'head',side:number) {
      const from=a[name],to=b[name],wrap=from===4&&to===1;
      const delay=name==='tail' && from!==to && a.cells!==b.cells ? .28 : 0;
      const k=smooth(Math.max(0,(t-delay)/(1-delay))), cx=mix(x(from),x(to),k);
      const lift=wrap?Math.sin(Math.PI*k)*h*.15:0;
      const tip=cy+side*(bh/2+5+lift), base=tip+side*8;
      c.fillStyle=name==='tail'?ink.accent:ink.fg;
      c.beginPath();c.moveTo(cx,tip);c.lineTo(cx-4.5,base);c.lineTo(cx+4.5,base);c.closePath();c.fill();
      text(name,cx,base+side*12,small+1,c.fillStyle,650);
    }
    pointer('tail',-1);pointer('head',1);
    text(`已出队：${a.out}`,w/2,h*.94,small,ink.muted,550);
  }
  return {measure,draw};
}
export default {id:'ring-queue',figure:'图 10-B',title:'四个槽，谁在回绕？',legend:'head 读 · tail 写',steps,phases:['空','端点更新','空'],transitionMs:(k)=>k===7||k===12?1300:720,createDrawing} satisfies DemoDefinition;
