import type { DemoDefinition } from '../DemoPlayer';
import { board, pair } from './arraySelection/board';
import './dynamicProgramming/boards.css';

// Each lane has its own six capacities. The comparison lane is never an input to the correct run.
const lanes = [
  { v:[0,0,0,0,0,0], owner:[0,0,0,0,0,0] },
  { v:[0,0,0,0,0,3], owner:[0,0,0,0,0,1] },
  { v:[0,0,0,0,3,3], owner:[0,0,0,0,1,1] },
  { v:[0,0,0,3,3,3], owner:[0,0,0,1,1,1] },
  { v:[0,0,3,3,3,3], owner:[1,1,1,1,1,1] },
  { v:[0,0,3,3,3,7], owner:[1,1,1,1,1,2] },
  { v:[0,0,3,0,0,0], owner:[1,1,1,0,0,0] },
  { v:[0,0,3,3,0,0], owner:[1,1,1,1,0,0] },
  { v:[0,0,3,3,6,0], owner:[1,1,1,1,1,0] },
];
function step(part:string,title:string,text:string,lane:number,wrong:number,source:number,dest:number,formula:string,bad=false) {
  return {part,title,text,lane,wrong,source,dest,formula,bad};
}
const steps=[
  step('起点','六个容量都来自第 0 行','容量 0..5；第 1 件重 2、值 3。上排按 5→2 扫，下排单独演示错误的顺序。',0,0,-1,-1,'第 1 件：重量 2，价值 3'),
  step('倒扫','先写 w=5','从旧 dp[3]=0 取值，dp[5]=3。注意 dp[2] 也仍是 0。',1,0,3,5,'dp[5] ← 0 + 3 = 3'),
  step('倒扫','w=4 读的仍是第 0 行','读取 dp[2]=0，而不是 3。第 1 件只用一次，dp[4]=3。',2,0,2,4,'dp[4] ← 旧 dp[2] + 3 = 3'),
  step('倒扫','再写 w=3','旧 dp[1]=0，故 dp[3]=3；dp[2] 还没轮到。',3,0,1,3,'dp[3] ← 0 + 3 = 3'),
  step('倒扫','现在才写 w=2','dp[2]=0+3=3。0、1 两格装不下，原值继承到第 1 行。',4,0,0,2,'dp[2] ← 0 + 3 = 3'),
  step('错序','从小到大：先写 w=2','下排是独立反例，从同样的六个 0 开始；先把 dp[2] 改成第 1 行的 3。',4,6,0,2,'错序：dp[2] ← 0 + 3',true),
  step('错序','w=3 暂时看不出错','下排从 dp[1]=0 算出 3。但 w=4 要读的格 2 已经被改写。',4,7,1,3,'错序：dp[3] ← 0 + 3',true),
  step('错序','w=4 错读本轮的 3','下排 dp[2]=3 已经含第 1 件，再加 3 等于用它两次。上排同一格是 3，不是 6。',4,8,2,4,'错误：dp[4] ← 新 dp[2] + 3 = 6',true),
  step('第 2 件','从正确的第 1 行继续','第 2 件重 3、值 4。倒扫 w=5 时，旧 dp[2]=3 只含第 1 件，因此 3+4=7 是合法组合。',5,8,2,5,'dp[5] ← 旧 dp[2] + 4 = 7'),
];
export default {id:'knapsack-old-row',figure:'图 14 · 背包',title:'读 dp[2] 时，它是哪一行？',legend:'下标 w 不动 · R 表示行号',steps,
  createDrawing(canvas,ctx) {
    const {g,measure,clear,text,box,line}=board(canvas,ctx);
    return {measure,draw(position) {
      if(!g.w)return; clear();const {a,b,t}=pair(steps,position), narrow=g.w<410;
      const state=t>0?b:a, dx=Math.min(72,(g.w-8)/6), x=(j:number)=>g.w/2+(j-2.5)*dx;
      for(let r=0;r<2;r++) {
        const cy=g.h*(r?.715:.32), active=Number(state.bad)===r;
        text(r?'对照 · 错序  2 → 5':'正确 · 倒扫  5 → 2',4,cy-53,narrow?14:17,active?g.accent:g.muted,650,'left');
        const old=lanes[r?a.wrong:a.lane], next=lanes[r?b.wrong:b.lane];
        for(let j=0;j<6;j++) {
          const target=active&&j===state.dest, source=active&&j===state.source, show=t>.78?next:old;
          text('w'+j,x(j),cy-30,narrow?12:15,g.muted);
          if(source)ctx.setLineDash([3,2]);box(x(j),cy,dx-4,40,target?g.soft:'',target||source?g.accent:g.stroke,target?2.8:source?1.8:1);ctx.setLineDash([]);
          text(show.v[j],x(j),cy-6,narrow?17:21,g.fg,700);text('R'+show.owner[j],x(j),cy+11,12,g.muted);
        }
        if(active && state.source>=0) {
          const sy=cy+29,from=x(state.source),to=x(state.dest);line(from,sy,to,sy,g.accent,1.6);line(to-5,sy-3,to,sy,g.accent,1.6);line(to-5,sy+3,to,sy,g.accent,1.6);
          const travel=t?Math.min(1,t/.78):1;box(from+(to-from)*travel,sy,7,7,g.accent,g.accent,1,4);
        }
      }
      text(state.formula,g.w/2,g.h-12,narrow?14:19,g.fg,650);
    }};
  },transitionMs:()=>980,
} satisfies DemoDefinition;
