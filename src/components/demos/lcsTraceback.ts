import type { DemoDefinition } from '../DemoPlayer';
import { board, pair } from './arraySelection/board';
import './dynamicProgramming/boards.css';

const X = 'ABCBDAB', Y = 'BDCABA';
const lengths = Array.from({ length: X.length + 1 }, () => Array<number>(Y.length + 1).fill(0));
for (let i = 1; i <= X.length; ++i) for (let j = 1; j <= Y.length; ++j) {
  lengths[i][j] = X[i-1] === Y[j-1] ? 1 + lengths[i-1][j-1] : Math.max(lengths[i-1][j], lengths[i][j-1]);
}
function trace() {
  let i = X.length, j = Y.length, collected = '';
  const result = [];
  while (i && j) {
    const x = X[i-1], y = Y[j-1], match = x === y;
    const up = !match && lengths[i-1][j] >= lengths[i][j-1];
    const di = i - Number(match || up), dj = j - Number(!up);
    const arrow = match ? '↖' : up ? '↑' : '←';
    result.push({ i, j, di, dj, collected, arrow, part:'回溯', title:`(${i},${j}) ${arrow} (${di},${dj})`, text:match ? `${x} 与 ${y} 相同，走斜步时收下 ${x}。` : `${x} 与 ${y} 不同。${up && lengths[i-1][j] === lengths[i][j-1] ? '上、左等长，按正文约定向上。' : `沿${up?'上':'左'}格保留长度 ${lengths[i][j]}。`}这一步不收字。` });
    if (match) collected += x;
    i = di; j = dj;
  }
  result.push({ i,j,di:i,dj:j,collected,arrow:'',part:'停止',title:'一条前缀已空',text:`j = 0，停止回溯。按刚才的收集顺序得到 ${collected}，并不是输出顺序。` });
  result.push({ ...result[result.length-1], part:'反读',title:'从最后收下的 B 开始读',text:'反转收集顺序 ABCB，得到 BCBA。X 的下标是 2、3、4、6；Y 的下标是 1、3、5、6。' });
  return result;
}
const steps = trace();
const visitedAt = lengths.map(row => row.map(() => Infinity));
steps.forEach(({i,j}, n) => { visitedAt[i][j] = Math.min(n, visitedAt[i][j]); });
export default {
  id:'lcs-traceback', figure:'图 14 · 回溯', title:'走哪一步才收一个字符？', legend:'实框当前格 · 虚框下一格', steps,
  createDrawing(canvas,ctx) {
    const {g,measure,clear,text,box,line}=board(canvas,ctx);
    return {measure,draw(position) {
      if (!g.w) return; clear();
      const {a,b,t}=pair(steps,position), narrow=g.w<410;
      const dx=Math.min((g.w-12)/8,57), dy=Math.min((g.h-124)/9,33), left=(g.w-8*dx)/2;
      const cx=(j:number)=>left+(1.5+j)*dx, cy=(i:number)=>12+(1.5+i)*dy;
      text('X／Y',left+dx/2,cy(-1),narrow?12:15,g.muted);
      for(let j=0;j<=Y.length;j++) text(j ? `${j}${Y[j-1]}`:'0',cx(j),cy(-1),narrow?13:17,g.muted);
      for(let i=0;i<=X.length;i++) {
        text(i ? `${i}${X[i-1]}`:'0',left+dx/2,cy(i),narrow?13:17,g.muted);
        for(let j=0;j<=Y.length;j++) {
          const visited=visitedAt[i][j]<=position;
          box(cx(j),cy(i),dx-2,dy-2,visited?g.soft:'',g.stroke,1,2);
          text(lengths[i][j],cx(j),cy(i),narrow?14:18,visited?g.accent:g.fg,visited?750:480);
        }
      }
      if(a.arrow) { ctx.setLineDash([3,3]); box(cx(a.dj),cy(a.di),dx-6,dy-6,'',g.accent,1.7,2); ctx.setLineDash([]); }
      box(cx(a.j+(b.j-a.j)*t),cy(a.i+(b.i-a.i)*t),dx-2,dy-2,'',g.accent,3,2);
      const top=g.h-62, bottom=g.h-23; line(4,top-24,g.w-4,top-24);
      const output=t>.7 ? b.collected : a.collected, width=narrow?26:39, start=g.w/2+5;
      const progress=Math.max(0,position-(steps.length-2))*output.length;
      const done=Math.floor(progress), travel=progress-done, source=output.length-1-done;
      text('倒序收集',left+3,top,narrow?14:18,g.muted,550,'left');
      text('正序输出',left+3,bottom,narrow?14:18,g.muted,550,'left');
      if(!output) text('∅',start,top,17,g.muted);
      if(!progress) text('待反读',start+width*.5,bottom,narrow?13:16,g.muted);
      // Read a stable source from right to left, building the result in a separate row.
      for(let k=0;k<output.length;k++) {
        const sampled=travel>0 && k===source;
        box(start+width*k,top,width-3,25,sampled?g.soft:g.surface,g.accent,sampled?2.5:1);
        text(output[k],start+width*k,top,17,g.fg,700);
        if(k<done) {box(start+width*k,bottom,width-3,25,g.soft,g.accent,1);text(output[output.length-1-k],start+width*k,bottom,17,g.fg,700);}
      }
      if(travel>0) {
        const u=travel*travel*(3-2*travel), x=start+width*(source+(done-source)*u), y=top+(bottom-top)*u;
        box(x,y,width-3,23,g.soft,g.accent,1.8);text(output[source],x,y,16,g.fg,700);
      }
    }};
  }, transitionMs:i=>i===steps.length-1?2500:800,
} satisfies DemoDefinition;
