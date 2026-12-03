import type { DemoDefinition } from '../DemoPlayer';
import { board, pair } from './arraySelection/board';
const keys=[2,5,3,0,2,3,0,3], labels=['2','5','3a','0','2','3b','0','3c'];
interface Frame { part:string; title:string; text:string; j:number; v:number; dest:number; c:number[]; out:number[]; written:boolean }
function trace() {
  let c=[2,2,4,7,7,8], out=Array<number>(8).fill(-1);
  const steps:Frame[]=[{part:'A',title:'前缀和给出各段右端',text:'固定原数组，逆序复制记录到 B。C[3]=7，键 3 的一段是 B[5..7]。先检查最右的 3c。',j:7,v:3,dest:7,c,out,written:false}];
  for(let j=7;j>=0;j--) {
    const v=keys[j], id=labels[j], dest=c[v], part=j>=5?'A':j>=2?'B':'C';
    out=out.slice(); out[dest-1]=j;
    steps.push({part,title:`先写：${id} → B[${dest}]`,text:`读 A[${j+1}]=${id}，用 C[${v}]=${dest} 定位，把整条记录复制到 B[${dest}]。写完时 C 还没减。`,j,v,dest,c,out,written:true});
    c=c.slice(); c[v]--;
    const next=j-1;
    steps.push({part,title:`再减：C[${v}] 从 ${dest} 到 ${dest-1}`,text:j===0?'回填完毕。B[5..7] 从左到右是 3a、3b、3c；先读的 3c 在最右。':`只改键 ${v} 的指针。${v===3?(dest===5?'三个 3 都已写完。':'下一条 3 要往左一格。'):`C[3] 仍是 ${c[3]}。`}下一次读 A[${j}]=${labels[next]}。`,j:next,v,dest,c,out,written:false});
  }
  return steps;
}
const steps=trace();
function createDrawing(canvas:HTMLCanvasElement,ctx:CanvasRenderingContext2D){
  const {g,measure,text,box,line,clear}=board(canvas,ctx);
  function draw(position:number){
    const {w,h}=g;if(!w||!h)return; clear();const {a,b,t}=pair(steps,position);
    const pitch=(w-8)/8,x=(i:number)=>4+pitch*(i+.5), small=w<410, cw=Math.min(53,pitch*.88), ch=small?24:32;
    const ay=h*.225,by=h*.515,cs=h*.92,writing=!!t&&b.written, decrement=!!t&&a.written;
    const size=small?15:19;
    text('输入 A · 从右向左读',4,14,size,g.fg,680,'left'); text(a.j>=0?`j = ${a.j+1}`:'扫描结束',w-4,14,size,g.muted,600,'right');
    for(let i=0;i<8;i++){
      text(i+1,x(i),ay-ch/2-11,small?12:14,g.muted);
      box(x(i),ay,cw,ch,i===a.j?g.soft:g.surface,i===a.j?g.accent:g.muted,i===a.j?2.6:1);
      text(labels[i],x(i),ay,size,i===a.j?g.accent:g.fg,i===a.j?720:550);
      box(x(i),by,cw,ch,a.out[i]>=0?g.surface:'',a.out[i]>=0?g.muted:g.stroke);
      if(a.out[i]>=0)text(labels[a.out[i]],x(i),by,size,i>=4&&i<7?g.accent:g.fg,i>=4&&i<7?700:550);
      text(i+1,x(i),by+ch/2+10,small?12:14,g.muted);
    }
    const left=x(4)-cw/2,right=x(6)+cw/2;
    line(left,by-ch/2-4,right,by-ch/2-4,g.accent,2.5);
    text('输出 B',4,h*.662,size,g.fg,680,'left');text('键 3 专属：[5..7]',w-4,h*.662,small?13:16,g.accent,650,'right');
    if(writing){
      const cx=x(a.j+(b.dest-1-a.j)*t),cy=ay+(by-ay)*t;
      box(cx,cy,cw,ch,g.soft,g.accent,2.6); text(labels[a.j],cx,cy,size,g.accent,720);
    }
    const cp=(w-8)/6;
    text('C · 下标是键值',4,h*.76,small?14:17,g.fg,650,'left');
    text(`C[3] = ${a.c[3]}`,w-4,h*.76,small?14:17,g.accent,700,'right');
    for(let v=0;v<6;v++){
      const cx=4+cp*(v+.5), changed=decrement&&a.v===v;
      text(`C[${v}]`,cx,cs-ch/2-10,small?12:14,g.muted);
      box(cx,cs,Math.min(70,cp*.90),ch,changed?g.soft:g.surface,changed?g.accent:v===3?g.fg:g.stroke,changed?2.6:v===3?2:1);
      text(changed?`${a.c[v]}→${b.c[v]}`:a.c[v],cx,cs,size,changed?g.accent:g.fg,v===3?700:550);
    }
  }
  return {measure,draw};
}
export default {id:'counting-backfill',figure:'图 8-B',title:'先写入 B，还是先减 C？',legend:'a、b、c 是记录身份',steps,createDrawing,transitionMs:(n:number)=>steps[n].written?1000:650} satisfies DemoDefinition;
