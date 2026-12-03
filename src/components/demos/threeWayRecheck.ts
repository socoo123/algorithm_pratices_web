import type { DemoDefinition } from '../DemoPlayer';
import { board, pair, swap } from './arraySelection/board';
const keys=[4,2,4,6,4,1,4,5], input=keys.map((_,i)=>i);
const first=swap(input,0,1), large6=swap(first,3,7), large5=swap(large6,3,6), done=swap(large5,1,5);
function step(part:string,title:string,text:string,slots:number[],lt:number,i:number,gt:number) { return {part,title,text,slots,lt,i,gt}; }
const steps=[
  step('A','记住主元值 4','首元素 4 已在等值区，lt=0。i 从 1 开始；右端 gt=7 仍属于未知区。',input,0,1,7),
  step('A','2 进小区，两个左指针前进','2 小于 4，与格 0 的 4 换位。lt=1，i=2；移出去的 4 已知等于主元。',first,1,2,7),
  step('A','扫过一个 4，在格 3 遇到 6','只推进 i。现在小区是 [2]，等值区 [4,4]；格 3 至 7 还没分类。',first,1,3,7),
  step('B','6 与右端 5 交换','6 > 4，送到旧 gt。两个对象落位，边界还待收紧；i 仍指格 3。',large6,1,3,7),
  step('B','收进 6，复查格 3 的 5','gt 从 7 退到 6。不要推进 i：换回的 5 来自未知区，不是已分类的 4。',large6,1,3,6),
  step('B','5 也过大，与格 6 的 4 换','同一格第二次判为 >。这次送走 5，换回另一个 4；边界仍待收紧。',large5,1,3,6),
  step('B','收进 5，再看同一格','gt 退到 5，大区为 [5,6]。格 3 的 4 到此才参与比较，i 尚未前进。',large5,1,3,5),
  step('C','换回的是 4，这次才推进 i','4 等于主元，不交换，i 从 3 到 4，等值区扩一格。',large5,1,4,5),
  step('C','格 4 又是 4','同样只推进 i。最后一个未知元素是格 5 的 1；lt 仍是 1。',large5,1,5,5),
  step('C','1 进小区；未知区空','与 lt 的 4 交换，同时推进 lt 和 i。i=6 > gt=5。返回等值段 [2..5]，无需递归这四个 4。',done,2,6,5),
];
function createDrawing(canvas:HTMLCanvasElement,ctx:CanvasRenderingContext2D) {
  const {g,measure,box,line,text,clear}=board(canvas,ctx);
  function draw(position:number) {
    const {w,h}=g; if(!w||!h)return; clear();
    const {a,b,t}=pair(steps,position), pitch=(w-8)/8, x=(i:number)=>4+(i+.5)*pitch, y=h*.50, small=w<410;
    const pending=a===steps[3]||a===steps[5];
    text('主元值 x = 4',3,15,small?15:18,g.fg,700,'left');
    text(pending||t?'更新中 · 括线标轮初':a.i>a.gt?'未知区空':'循环头',w-3,15,small?13:16,g.muted,550,'right');
    const sz=small?14:17, cw=Math.min(57,pitch*.84), ch=small?31:40;
    text(`lt = ${a.lt}      i = ${a.i}      gt = ${a.gt}`,w/2,h*.17,sz,g.muted);
    for(let i=0;i<8;i++){text(`[${i}]`,x(i),h*.28,small?13:16,g.muted); box(x(i),y,cw,ch,'',g.stroke);}
    for(const id of input){
      const i=a.slots.indexOf(id), j=b.slots.indexOf(id), cx=x(i+(j-i)*t), cy=y+Math.sign(j-i)*4*t*(1-t)*h*.115;
      const active=i===a.i&&a.i<=a.gt || t>0&&i!==j;
      box(cx,cy,cw,ch,active?g.soft:g.surface,active?g.accent:g.muted,active?2.6:1);
      text(keys[id],cx,cy,small?19:25,active?g.accent:g.fg,active?700:550);
    }
    if(a.i<=a.gt){ const cx=x(a.i+(b.i-a.i)*t); text('▲ i',cx,h*.685,sz,g.accent,700); }
    const bounds=[0,a.lt,a.i,a.gt+1,8];
    for(let r=0;r<4;r++){
      const l=bounds[r],stop=bounds[r+1]; if(l>=stop)continue;
      const left=x(l)-pitch*.46,right=x(stop-1)+pitch*.46, base=h*.79;
      const color=r===2?g.accent:g.muted; if(r===2)ctx.setLineDash([4,3]);
      line(left,base,right,base,color,1.7); line(left,base,left,base-7,color); line(right,base,right,base-7,color); ctx.setLineDash([]);
      text(['< 4','= 4','未知','> 4'][r],(left+right)/2,base+16,sz,color,r===2?700:550);
    }
    text(`未知 ${Math.max(0,a.gt-a.i+1)} 格`,3,h*.964,sz,g.fg,600,'left');
    text(a.i>a.gt?'等值段 [2..5]':a.i===3?'同一格：只查 A[3]':'每轮少一格',w-3,h*.964,sz,g.fg,600,'right');
  }
  return {measure,draw};
}
export default {id:'three-way-recheck',figure:'图 7-C',title:'为什么 i 要留在格 3？',legend:'0 起始 · gt 指最后未知格',steps,createDrawing,transitionMs:(n:number)=>steps[n].slots===steps[n-1].slots?640:1100} satisfies DemoDefinition;
