import type { DemoDefinition } from '../DemoPlayer';
import { board, pair } from './arraySelection/board';
const input=[3,7,2,8,1,6,5,4,10,12,9,11];
const afterOne=[1,7,3,8,2,6,5,4,10,12,9,11], afterTwo=[1,2,7,8,3,6,5,4,10,12,9,11];
const columns=[1,2,3,4,5,6,7,8,9,11,10,12], rightSorted=[1,2,3,4,5,6,7,8,9,10,11,12];
interface Call { p:number; r:number; rank:number }
const whole={p:1,r:12,rank:8}, outer={p:3,r:12,rank:6}, median={p:7,r:8,rank:1}, right={p:8,r:12,rank:1}, left={p:8,r:9,rank:1};
function frame(part:string,title:string,text:string,slots:number[],call:Call,note:string,child?:Call,pivot?:number,q?:number) {return {part,title,text,slots,call,note,child,pivot,q};}
const steps=[
  frame('A','原问题：十二个键中找第 8 小','下标和秩都从 1 数。n=12 不能整除 5，先在整段中找出最小键。',input,whole,'先凑整组'),
  frame('A','剥掉最小键 1','扫描后 1 在 A[1]。目标不是第 1 小，于是从 A[2..12] 找第 7 小。',afterOne,{p:2,r:12,rank:7},'剥去 1'),
  frame('A','剥掉 2，保留第 6 小','再扫描把 2 放到 A[2]。现在有十个活动键，g=2；外层要在 A[3..12] 找第 6 小。',afterTwo,outer,'剥去 2'),
  frame('B','两列各自排序，中行是 7、8','隔一格取数。两列分别为 3,5,7,9,10 与 4,6,8,11,12；第三行占连续的 A[7..8]。',columns,outer,'中行 A[7..8]'),
  frame('B','挂起外层，只在中行选主元','小调用在 [7,8] 中找第 1 小。外层区间 [3..12] 和目标秩 6 都留在调用现场。',columns,outer,'外层等 x',median),
  frame('B','返回值 7 交给外层的 x','从小调用返回并恢复 A[3..12]、i=6。7 只是用来分区的主元；绝不是原题第 8 小的答案。',columns,outer,'恢复外层',undefined,7),
  frame('C','整段绕 7 分区，k=5','先找 x 移至段尾，再分区。落点 q=7，局部秩 k=7−3+1=5。i=6 更大，要转右。',columns,outer,'q=7，k=5',undefined,7,7),
  frame('C','右段不是找第 6 小','丢掉左边及主元共 5 个键。A[8..12]=[8,9,11,10,12]，新的目标为第 6−5=1 小。',columns,right,'向右：6 − 5 = 1'),
  frame('C','一组五个键，主元是 10','五键排成唯一一列，中间行只有 A[10]=10，小调用只返回 10。分区后 q=10，局部秩 k=3。',rightSorted,right,'q=10，k=3',undefined,10,10),
  frame('C','向左时目标秩不减','此处 i=1 < 3。在 A[8..9]=[8,9] 仍找第 1 小，不再扣主元的秩。',rightSorted,left,'向左：i 仍为 1'),
  frame('D','返回 8，这才是原题答案','长度 2 不整除 5。扫描得最小值 8，i 恰为 1，无需再造主元，返回到原调用。',rightSorted,left,'第 8 小 = 8'),
];
function createDrawing(canvas:HTMLCanvasElement,ctx:CanvasRenderingContext2D){
 const {g,measure,clear,text,box,line}=board(canvas,ctx);
 function draw(position:number){
  const {w,h}=g;if(!w||!h)return; clear(); const {a,b,t}=pair(steps,position), small=w<410;
  const pitch=(w-6)/12,x=(i:number)=>3+(i-.5)*pitch,cw=Math.min(43,pitch-2),ch=small?27:34,ay=h*.239;
  const returning=a.child&&!b.child&&t>0,calling=!a.child&&b.child&&t>0,final=a===steps[10];
  text('原题 · 第 8 小',3,14,small?15:18,g.fg,680,'left'); text(a.note,w-3,14,small?13:16,g.accent,650,'right');
  for(let i=1;i<=12;i++){
    const active=i>=a.call.p&&i<=a.call.r;
    const mark=a.q===i || (a===steps[3]||a.child)&&i>=7&&i<=8 || final&&i===8;
    text(i,x(i),ay-ch/2-12,small?11:14,g.muted);
    box(x(i),ay,cw,ch,mark?g.soft:active?g.surface:'',mark?g.accent:active?g.muted:g.stroke,mark?2.5:1);
    text(a.slots[i-1],x(i),ay,small?14:19,active?g.fg:g.muted,mark?750:550);
  }
  const l=x(a.call.p)-cw/2,r=x(a.call.r)+cw/2,base=ay+ch/2+9;
  line(l,base,r,base,g.muted,1.6); line(l,base,l,base-4,g.muted); line(r,base,r,base-4,g.muted);
  text(`${a.child?'挂起的外层':'活动区'} A[${a.call.p}..${a.call.r}]`,3,h*.413,small?14:17,g.muted,600,'left');
  if(a.q!==undefined)text(`q = ${a.q}`,w-3,h*.413,small?15:18,g.accent,650,'right');
  const cy=h*.568,subY=h*.835,cx=w*.867,bh=h*.19,sz=small?15:19;
  box(w/2,cy,w-8,bh,g.surface,g.muted,1.3);
  text(a.child?'外层 · 等待主元':final?'命中目标':'当前调用',12,cy-bh*.22,small?12:14,g.muted,650,'left');
  text(`A[${a.call.p}..${a.call.r}]　找第 ${a.call.rank} 小`,12,cy+bh*.16,sz,g.fg,670,'left');
  if(a.child||a.pivot){box(cx,cy,small?47:65,ch,'',g.stroke); text(a.child?'x=?':`x=${a.pivot}`,cx,cy,sz,a.child?g.muted:g.accent,700);}
  if(a.child||calling||returning){
    const sub=median;
    box(w/2,subY,w-16,bh,g.soft,g.accent,1.8);
    text('小调用 · 只造主元',15,subY-bh*.22,small?12:14,g.accent,650,'left');
    text(`A[${sub.p}..${sub.r}]　找第 ${sub.rank} 小`,15,subY+bh*.16,sz,g.fg,650,'left');
    if(!calling){const y=subY+(cy-subY)*(returning?t:0);box(cx,y,small?38:52,ch,g.soft,g.accent,2.7);text(7,cx,y,sz+2,g.accent,750);}
  }else{
    const note=a===steps[5]?'返回的是主元，不是答案':final?'向上返回 8，而不是 7':a===steps[6]?'i = 6 > k = 5，准备向右':a===steps[8]?'i = 1 < k = 3，准备向左':a===steps[7]?'只在未排序的右段选秩':a===steps[9]?'只有向右才扣掉 k':a===steps[3]?'两列中位数 → 连续的中间行':'丢一个最小值，目标秩减一';
    text(note,w/2,subY,small?15:19,final?g.accent:g.muted,650);
  }
 }
 return {measure,draw};
}
export default {id:'select-pivot-return',figure:'图 9-C',title:'小调用返回后，谁接着找第 6 小？',legend:'下标与秩均从 1 起',steps,createDrawing,transitionMs:(n:number)=>n===5?1250:650} satisfies DemoDefinition;
