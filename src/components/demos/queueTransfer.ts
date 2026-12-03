import type { DemoDefinition } from '../DemoPlayer';
import { board, pair } from './arraySelection/board';

// Stack arrays are bottom first. Emitted records keep their identity in the output strip.
function state(op:number,title:string,text:string,input:number[],out:number[],sent:number[],cost:number){return {part:op?'操作 '+op:'起点',op,title,text,input,out,sent,cost};}
const steps=[
  state(0,'两个栈都为空','每次压栈或弹栈各计 1。一次跨栈是弹出再压入，计 2。',[],[],[],0),
  state(1,'入 1，只压入 in','第 1 次操作花 1。最先到的 1 现在是 in 的栈底。',[1],[],[],1),
  state(2,'入 2，叠在 1 上面','第 2 次操作也花 1。此时 out 为空，下一次出队必须先翻栈。',[1,2],[],[],1),
  state(3,'先搬栈顶 2','出队发现 out 为空：先弹出 in 顶的 2，压入 out。此时不能返回 2，in 里还有更早的 1。',[1],[2],[],2),
  state(3,'再搬 1，盖在 2 上','再花 2，累计 4。翻栈结束，out 顶的 1 才是队首。',[],[2,1],[],4),
  state(3,'从 out 弹出 1','再花 1，第三次操作实际花 5。out 中的 2 留给下一次出队。',[],[2],[1],5),
  state(4,'入 3，两个栈各有一项','新到的 3 只压入 in，实际花 1。它不能越过 out 中较早的 2。',[3],[2],[1],1),
  state(5,'out 非空，直接弹 2','第 5 次操作只花 1。注意 in 中的 3 完全没动。',[3],[],[1,2],1),
  state(6,'out 空了才搬 3','第 6 次操作从空 out 开始。3 跨栈一次，实际先花 2。',[],[3],[1,2],2),
  state(6,'弹出 3，恢复空队列','最后弹栈再花 1，操作成本 3。返回顺序 1、2、3；三项都只跨栈一次。',[],[],[1,2,3],3),
];
export default {id:'queue-transfer',figure:'图 16 · 双栈',title:'何时翻栈，何时直接弹出？',legend:'栈顶在上 · 返回顺序向右',steps,
  createDrawing(canvas,ctx){const {g,measure,clear,text,box,line}=board(canvas,ctx);
    return {measure,draw(position){
      if(!g.w)return;clear();const {a,b,t}=pair(steps,position), narrow=g.w<410, dx=Math.min(96,g.w*.25),h=narrow?29:34;
      const xs=[g.w*.26,g.w*.73],base=g.h*.64, y=(level:number)=>base-(level+.51)*h;
      const next=t?b:a;
      text(next.op?`${['','入 1','入 2','出队','入 3','出队','出队'][next.op]} · 第 ${next.op} 次`:'6 次操作 · 从空队开始',6,17,narrow?15:19,g.fg,700,'left');
      const previousCost=a.op===b.op?a.cost:0, transferring=b.out.length>a.out.length;
      const cost=!t? a.cost : transferring ? previousCost+Number(t>=.24)+Number(t>=.96) : t<.92?previousCost:b.cost;
      text(`本次累计 ${cost}`,g.w-5,17,narrow?14:18,g.accent,700,'right');
      for(let i=0;i<2;i++) {const x=xs[i];text(i?'out · 出队':'in · 入队',x,base+15,narrow?15:18,g.fg,650); ctx.beginPath();ctx.moveTo(x-dx/2,base-h*2.12);ctx.lineTo(x-dx/2,base);ctx.lineTo(x+dx/2,base);ctx.lineTo(x+dx/2,base-h*2.12);ctx.lineWidth=2;ctx.strokeStyle=g.muted;ctx.stroke();}
      line(5,g.h*.76,g.w-5,g.h*.76);text('已返回',7,g.h*.85,narrow?14:17,g.muted,650,'left');
      function spot(s:typeof a,id:number){const ii=s.input.indexOf(id),oi=s.out.indexOf(id),ri=s.sent.indexOf(id);if(ii>=0)return [xs[0],y(ii),0];if(oi>=0)return [xs[1],y(oi),1];if(ri>=0)return [g.w*.40+ri*dx*.8,g.h*.85,2];return [xs[0],y(2.7),-1];}
      for(let id=1;id<=3;id++) {const [x1,y1,k1]=spot(a,id),[x2,y2,k2]=spot(b,id);if(k1<0&&(k2<0||!t))continue;
        const cross=k1===0&&k2===1, u=cross?Math.max(0,Math.min(1,(t-.24)/.52)):t;
        const cx=x1+(x2-x1)*u,top=base-h*3.45,cy=cross?(t<.24?y1+(top-y1)*t/.24:t>.76?top+(y2-top)*(t-.76)/.24:top):y1+(y2-y1)*t;
        const width=dx*(.83-.23*((k1===2?1-t:0)+(k2===2?t:0)));box(cx,cy,width,h-3,g.soft,g.accent,k1!==k2&&t?2.7:1.4,4);text(id,cx,cy,narrow?17:21,g.fg,700);
      }
    }};
  },transitionMs:i=>[3,4,8].includes(i)?1400:800,
} satisfies DemoDefinition;
