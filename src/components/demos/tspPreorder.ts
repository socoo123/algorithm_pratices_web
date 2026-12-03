import type { DemoDefinition } from '../DemoPlayer';
import { board } from './approximation/board';
import './approximation/layout.css';

const points: Record<string, readonly [number, number]> = {a:[1,4],b:[1,2],c:[0,1],d:[3,4],e:[4,3],f:[3,2],g:[5,2],h:[2,0]};
const tree = ['ab','bc','bh','ad','de','ef','eg'];
const legs = ['ab','bc','cbh','hbad','de','ef','feg','geda'];
const walk = 'abcbhbadefegeda';
const tour = legs.map(p=>p[0]).join('')+'a';
const length = (path: string) => [...path.slice(1)].reduce((a,v,i)=>a+Math.hypot(points[v][0]-points[path[i]][0],points[v][1]-points[path[i]][1]),0);
const cost = (path: string) => length(path).toFixed(3);
const shortcuts = [2,3,6,7];
const detours = shortcuts.map(k => {
  const path=legs[k], direct=path[0]+path.at(-1);
  return {path,via:[...path].join(' → '),direct:[...direct].join(' → '),comparison:`约 ${cost(direct)} ≤ ${cost(path)}`};
});
const walkCost=cost(walk), tourCost=cost(tour);
const steps = [
  {part:'树', title:'八个点不动，先固定一棵最小生成树', text:'根是 a。细线是树边；两点间按同一比例量欧氏距离。现在还没有旅行商环。'},
  {part:'走', title:'沿树下去再回来', text:'跟随游标从 a 出发再回 a。每条树边恰走两次，错开的虚线区分去、回两趟；W 允许重复访问。'},
  ...shortcuts.map((k,i)=>{const p=legs[k],direct=p[0]+p.at(-1);return {part:`短路 ${i+1}`,title:`${[...p].join(' → ')} 改走 ${[...direct].join(' → ')}`,text:[`c、h 都是首次到达；中间的 b 已见过。虚线是绕路，沿实线直达 h。`,`从 h 去下一个新点 d，跳过已见的 b 和 a；不是只跳一个中间点。`,`d→e→f 已直达；接下来从 f 跳过重复的 e，直达首次出现的 g。`,`结尾的 a 是回根，要保留。g 到 a 的直线不比经 e、d 绕回去更贵。`][i]};}),
  {part:'环',title:'只留首次到达和最后的 a',text:'a→b→c→h→d→e→f→g→a 是合法环，长度约 19.074；不是最优性的证明。每一次短路都不增费。'},
];
export default {
  id:'tsp-preorder',figure:'图 35.2',title:'把重复的树游走剪成一个环', legend:'虚线：绕树　实线：直达', steps,
  transitionMs: s=>s===1?4200:s===6?2250:1550,
  createDrawing(canvas,ctx) {
    const b=board(canvas,ctx);
    const xy: Record<string,[number,number]> = {};
    let small=false, mapW=0, scale=0;
    const startY=28;
    return {measure() {
      b.measure();small=b.w<525;mapW=small?b.w:b.w*.56;
      scale=Math.min((mapW-44)/5,(small?195:236)/4);
      const left=(mapW-5*scale)/2;
      for(const v in points)xy[v]=[left+points[v][0]*scale,startY+(4-points[v][1])*scale];
    },draw(position) {
      if (!b.w) return;
      ctx.clearRect(0,0,b.w,b.h);
      function segment(a:string,v:string,t:number,col:string,width:number,dash=false,offset=0,marker=false){
        const [x,y]=xy[a],[u,z]=xy[v],len=Math.hypot(u-x,z-y), ox=-(z-y)*offset/len,oy=(u-x)*offset/len;
        const endX=x+ox+(u-x)*t,endY=y+oy+(z-y)*t;
        b.line(x+ox,y+oy,endX,endY,col,width,dash);
        if(marker && t>0 && t<1)b.dot(endX,endY,4,b.paper,col,3);
      }
      for(const [a,v] of tree) segment(a,v,1,b.faint,1.5);
      const step=Math.ceil(position), frac=position===step?1:position-Math.floor(position);
      const activeLeg=shortcuts[step-2], info=detours[step-2], p=info?.path??'';
      if(step>=1){
        const extent=step===1?frac*(walk.length-1):walk.length-1;
        for(let j=0;j<extent;j++)segment(walk[j],walk[j+1],Math.min(1,extent-j),b.faint,2,true,3.6,step===1);
      }
      if(step>=2){
        for(let i=0;i<legs.length;i++){
          if(step<6 && i>activeLeg)break;
          const leg=legs[i];
          if(i===activeLeg){for(let j=0;j<leg.length-1;j++) segment(leg[j],leg[j+1],1,b.ink,3,true,4);}
          segment(leg[0],leg[leg.length-1],i===activeLeg?frac:1,b.action,3.4,false,0,i===activeLeg);
        }
      }
      for(const v in points){const [x,y]=xy[v],hot=p.length>0 && (v===p[0] || v===p.at(-1));b.dot(x,y,10,b.paper,hot?b.action:b.ink,hot?2.8:1.4);b.text(v,x,y,14,true,b.ink,'center');}
      if(step===6) {
        const pos=frac*(tour.length-1), j=Math.min(tour.length-2,Math.floor(pos)), t=pos-j;
        const [x,y]=xy[tour[j]], [u,v]=xy[tour[j+1]];
        ctx.beginPath();ctx.arc(x+(u-x)*t,y+(v-y)*t,frac===1?13:6,0,2*Math.PI);
        ctx.lineWidth=2.5;ctx.strokeStyle=b.action;ctx.stroke();
      }
      const left=small?10:mapW+10,top=small?startY+4*scale+34:42;
      const line=(s:string,n:number,em=false)=>b.text(s,left,top+n*25,em?17:14,em,em?b.action:b.ink);
      if(step===0){line('根 a · 最小生成树',0,true);line('7 条树边，8 个固定格点。',1);line('先让每条树边各走两次。',2);}
      else if(step===1){line('W · 两趟树边',0,true);line('a b c b h b a d',1);line('d e f e g e d a（接上行 d）',2);line(`c(W) = 2c(T) ≈ ${walkCost}`,3);}
      else if(info){line(`绕树　${info.via}`,0);line(`直达　${info.direct}`,1,true);line(info.comparison,2);line(step===5?'保留最后一次回根 a。':'固定端点，跳过重复访问。',3);}
      else {line('H · 首访次序闭环',0,true);line('a → b → c → h → d',1);line('d → e → f → g → a',2);line(`路长约 ${tourCost} ≤ ${walkCost}`,3);}
    }};
  },
} satisfies DemoDefinition;
