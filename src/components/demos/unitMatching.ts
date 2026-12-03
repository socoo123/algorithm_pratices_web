import type { DemoDefinition } from '../DemoPlayer';
import { board, clamp } from './matching/board';
import './matching/layout.css';

// The row order deliberately agrees with the static flow network.
const names = ['s','u₂','u₁','u₃','v₁','v₂','v₃','t'];
const edges = [[0,1],[0,2],[0,3],[1,4],[2,4],[2,5],[3,5],[3,6],[4,7],[5,7],[6,7]];
const first = [1,4,8], second = [2,6,9];
// Edge indices in residual-path order. Only indices 4 and 6 are traversed backwards.
const path = [0,3,4,5,6,7,10];
const steps = [
  {part:'A',pairs:0,arcs:0,title:'零流：每条边容量都是 1',text:'中间层只有五条候选边。每个左点只有一条来自 s 的边，每个右点只有一条通往 t 的边。'},
  {part:'B',pairs:1,arcs:0,title:'先配 u₁–v₁',text:'单位流经过 s → u₁ → v₁ → t。只数中间层，当前有一对。'},
  {part:'C',pairs:2,arcs:0,title:'再配 u₃–v₂，留下两个不相邻的自由点',text:'中间层两条粗线是旧匹配。虚圈中的 u₂ 只能到已配的 v₁，不能一步到自由 v₃。'},
  {part:'D',pairs:2,arcs:3,title:'从 s 找到第一条撤旧边',text:'从自由 u₂ 向右到 v₁，再沿旧配对反走 v₁ → u₁。新增箭头只是找路，粗线上的流还没改。'},
  {part:'E',pairs:2,arcs:5,title:'穿过第二条撤旧边',text:'u₁ 可改走 v₂；再逆着 u₃–v₂ 回到 u₃。两处虚线箭头都是撤流方向，不是新增的候选边。'},
  {part:'F',pairs:2,arcs:7,title:'走到自由 v₃，再到 t',text:'u₃ → v₃ → t 尚有容量。中间层现有三个「加」、两个「撤」；整条路找齐，仍是旧的两对。'},
  {part:'G',pairs:3,arcs:7,title:'同时翻转，净增一对',text:'u₂–v₁、u₁–v₂、u₃–v₃ 各载流 1。两对旧边一起退出，三对新边一起进入；每个端点恰用一次。'},
];
export default {id:'unit-matching',figure:'图 3',title:'两对旧匹配怎样换成三对',legend:'粗线载流 · 虚圈自由',steps,transitionMs: s => s===3 ? 1550 : 1050,
  createDrawing(canvas,ctx) {
    const b=board(canvas,ctx); const xs=new Float64Array(8), ys=new Float64Array(8);
    const dash=[5,4],solid:number[]=[];
    function draw(p:number) {
      const {w,h}=b; if(!w||!h)return;
      const narrow=w<420,r=narrow?15:21,top=53,bottom=h-83,mid=(top+bottom)/2;
      const left=w*.3,right=w*.7;
      xs[0]=r+2;xs[7]=w-r-2;ys[0]=ys[7]=mid;
      for(let i=0;i<3;i++){xs[1+i]=left;xs[4+i]=right;ys[1+i]=ys[4+i]=top+(mid-top)*i;}
      ctx.clearRect(0,0,w,h);
      const phase=Math.floor(p),f=p-phase,from=steps[phase],to=steps[Math.min(phase+1,steps.length-1)];
      const pairCount=f<.58?from.pairs:to.pairs,trace=from.arcs+(to.arcs-from.arcs)*f;
      b.label('单位容量网络',1,15,14,b.muted,550,'left');b.label(`匹配 ${pairCount} 对`,w-1,15,17,b.accent,700,'right');
      function segment(i:number,reverse:boolean,color:string,width:number,progress:number) {
        const edge=edges[i],a=edge[reverse?1:0],d=edge[reverse?0:1],dx=xs[d]-xs[a],dy=ys[d]-ys[a],len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
        const offset=reverse?5:0;
        const x=xs[a]+ux*(r+1)-uy*offset,y=ys[a]+uy*(r+1)+ux*offset,xx=xs[d]-ux*(r+1)-uy*offset,yy=ys[d]-uy*(r+1)+ux*offset;
        ctx.setLineDash(reverse?dash:solid);
        b.arrow(x,y,xx,yy,color,width,progress);
        ctx.setLineDash(solid);
      }
      edges.forEach((_,i)=>{
        const used=pairCount===3?i!==4&&i!==6:pairCount>=1&&first.includes(i)||pairCount===2&&second.includes(i);
        segment(i,false,used?b.ink:b.muted,used?3.6:1,1);
      });
      if(p>2 && pairCount!==3)path.forEach((e,j)=>{
        const progress=clamp(trace-j); if(!progress)return;
        const reverse=e===4||e===6;
        segment(e,reverse,reverse?b.undo:b.accent,2.8,progress);
        if(progress>.55&&j>0&&j<6){const [a,d]=edges[e];b.label(reverse?'撤':'加',(xs[a]+xs[d])/2,(ys[a]+ys[d])/2-12,13,reverse?b.undo:b.accent,700,'center',true);}
      });
      // The first two augmentations grow along the three original edges.
      if(p<2&&f>0&&f<.58){const route=phase===0?first:second;route.forEach((e,i)=>segment(e,false,b.accent,2.5,clamp(f/.58*3-i)));}
      if(pairCount===2){
        ctx.setLineDash(dash);
        b.ring(xs[1],ys[1],r+4,b.accent,1.5);b.ring(xs[6],ys[6],r+4,b.accent,1.5);
        ctx.setLineDash(solid);
      }
      names.forEach((s,i)=>{b.ring(xs[i],ys[i],r,b.ink,1.4,b.paper);if(i===0||i===7)b.ring(xs[i],ys[i],r-3,b.ink,1);b.label(s,xs[i],ys[i],narrow?16:19,b.ink,650);});
      b.line(1,h-53,w-1,h-53,b.rule,1);
      b.label(pairCount===3?'翻转后 · 只读中间层':p>=2?'找路时保留旧匹配':'已选中间边',2,h-36,14,b.muted,600,'left');
      const pairs=pairCount===3?'u₂–v₁   u₁–v₂   u₃–v₃':pairCount===2?'u₁–v₁   u₃–v₂':pairCount===1?'u₁–v₁':'∅';
      b.label(pairs,2,h-13,narrow?16:19,b.ink,650,'left');
    }
    return {measure:b.measure,draw};
  },
} satisfies DemoDefinition;
