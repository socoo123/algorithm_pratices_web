import type { DemoDefinition } from '../DemoPlayer';
import { board, clamp, smooth } from './numerical/board';
import './numerical/boards.css';

const a=[0,1,2,3], branches=[[0,2],[1,3]].map(([i,j])=>[a[i]+a[j],a[i]-a[j]]);
const signed=(v:number)=>String(v).replace('-','−');
function complex(re:number,im:number) {
  if(!im) return signed(re);
  return `${re?signed(re):''}${im<0?'−':re?'+':''}${Math.abs(im)===1?'':Math.abs(im)}i`;
}
const pairs=branches[0].map((e,k)=>{
  const o=branches[1][k], re=k===0?o:0, im=k===0?0:o;
  return { e, o, t:complex(re,im), w:k===0?'1':'i', plus:complex(e+re,im), minus:complex(e-re,-im) };
});
const sub=['₀','₁','₂','₃'];
const steps=[
  {part:'输入',title:'按下标拆成偶、奇两路',text:'四个系数是 a=(0,1,2,3)。偶路读取 a₀、a₂，奇路读取 a₁、a₃。下方的四个 y 槽始终按自然下标排列。'},
  {part:'偶路',title:'同一对 0、2 求和与差',text:'二点变换的旋转因子是 1。0+2=2 写入 E₀，0−2=−2 写入 E₁；奇路和最终输出都还没写。'},
  {part:'奇路',title:'同一对 1、3 求和与差',text:'1+3=4 写入 O₀，1−3=−2 写入 O₁。现在两套子结果都可读，尚未合并到任何一个 y 槽。'},
  {part:'k = 0',title:'只让奇路乘 1',text:'从 E、O 同取第 0 格，E₀=2 不旋转，O₀=4 乘 1 得到 t=4。实线送 E，虚线送同一份 t；两个目标相隔 2 格。'},
  {part:'写 0、2',title:'同一个 4，分别加和减',text:'y₀=2+4=6，y₂=2−4=−2。这只蝴蝶并不写 y₁；自然序的槽 1、3 仍空着。'},
  {part:'k = 1',title:'只让奇路乘 i',text:'转到第 1 格：E₁=−2，O₁=−2。采用正指数根，t=i×(−2)=−2i。换接线不移动已经填好的 y₀ 和 y₂。'},
  {part:'写 1、3',title:'减去负虚数，虚部变正',text:'y₁=−2+(−2i)=−2−2i，y₃=−2−(−2i)=−2+2i。按 y₀ 到 y₃ 读，得到 (6,−2−2i,−2,−2+2i)。'},
];
function createDrawing(canvas:HTMLCanvasElement,ctx:CanvasRenderingContext2D) {
  const b=board(canvas,ctx);
  return {measure:b.measure,draw(pos:number) {
    if(!b.w || !b.h) return;
    ctx.clearRect(0,0,b.w,b.h);
    const small=b.w<400, w=Math.min(530,b.w-8), x=(b.w-w)/2, space=small?10:32, half=(w-space)/2;
    const color=(on:boolean)=>on?b.accent:b.rule;
    function dot(x1:number,y1:number,x2:number,y2:number,f:number,open:boolean) {
      if(f<=0 || f>=1) return;
      ctx.beginPath();ctx.arc(x1+(x2-x1)*f,y1+(y2-y1)*f,open?4:3,0,2*Math.PI);
      ctx.fillStyle=open?b.paper:b.accent;ctx.fill();ctx.strokeStyle=b.accent;ctx.lineWidth=1.5;ctx.stroke();
    }
    // Each two-point FFT is an actual pair of crossing sum/difference paths.
    for(let lane=0;lane<2;lane++) {
      const left=x+lane*(half+space), xs=[left+half*.24,left+half*.76], mid=left+half*.5;
      const f=clamp(pos-lane), show=f>=.9, lit=f>0;
      b.text(lane===0?'偶下标 · E':'奇下标 · O',mid,14,small?14:17,b.ink,true);
      for(let j=0;j<2;j++) {
        const i=lane+2*j; b.text(`a${sub[i]}: ${a[i]}`,xs[j],41,small?14:17,b.ink);
        for(let t=0;t<2;t++) b.line(xs[j],54,xs[t],83,color(lit),lit?1.7:1);
      }
      for(let j=0;j<2;j++) {
        for(let t=0;t<2;t++) dot(xs[j],54,xs[t],83,smooth(f/.9),j===1);
        const text=`${lane===0?'E':'O'}${sub[j]}: ${show?signed(branches[lane][j]):'—'}`;
        b.text(j===0?'+':'−',xs[j],88,13,b.muted,true); b.text(text,xs[j],106,small?14:18,show?b.ink:b.muted,show);
      }
    }
    b.line(x+1,126,x+w-1,126,b.rule);
    const k=pos>4?1:0,p=pairs[k], starts=k?4:2, writes=starts+1;
    const prep=clamp(pos-starts), travel=clamp(pos-writes), connected=prep>0;
    const sourceWidth=small?60:95, outWidth=small?91:143;
    const lx=x+sourceWidth, op=x+w-outWidth-18, right=op+17;
    const y=(i:number)=>187+i*39, srcTop=y(k),srcLo=y(k+2);
    b.text(connected?`k = ${k}　t = ${p.w} × (${signed(p.o)}) = ${p.t}`:'合并：偶路不动，奇路乘根',x+1,147,small?14:17,b.ink,true,'left');
    if(connected) {
      for(let j=0;j<2;j++) {
        const from=j===0?srcTop:srcLo;
        if(j)ctx.setLineDash([4,3]);
        b.line(lx,from,op,srcTop,b.accent,j?1.6:2);b.line(lx,from,op,srcLo,b.accent,j?1.6:2);
        ctx.setLineDash([]);
      }
      b.text(`E${sub[k]}=${signed(p.e)}`,x+(sourceWidth-3)/2,srcTop,small?14:19,b.ink,true);
      b.text(prep>=.7?`t=${p.t}`:`O${sub[k]}=${signed(p.o)}`,x+(sourceWidth-3)/2,srcLo,small?14:19,b.accent,true);
      for(let j=0;j<2;j++) for(let t=0;t<2;t++) dot(lx,j?srcLo:srcTop,op,t?srcLo:srcTop,smooth(travel/.83),j===1);
      for(let j=0;j<2;j++){
        const cy=j?srcLo:srcTop;
        ctx.beginPath();ctx.arc(op,cy,8,0,2*Math.PI);ctx.fillStyle=b.paper;ctx.fill();ctx.strokeStyle=b.accent;ctx.lineWidth=1.5;ctx.stroke();
        b.text(j?'−':'+',op,cy,15,b.accent,true);b.line(op+8,cy,right,cy,b.accent,1.6);
      }
    }
    for(let i=0;i<4;i++) {
      const pair=i%2, written=pos>=(pair?5.85:3.85), selected=connected && pair===k;
      const value=written?(i<2?pairs[pair].plus:pairs[pair].minus):'—';
      b.box(right,y(i)-15,outWidth,30,selected&&written?b.soft:b.paper,selected?b.accent:b.rule,selected?1.8:1);
      b.text(`y${sub[i]}`,right+(small?13:19),y(i),small?13:16,b.muted);
      b.text(value,right+outWidth*.65,y(i),small?15:19,written?b.ink:b.muted,written);
    }
  }};
}
export default {id:'fft-butterfly-pair',figure:'图 30-B',title:'同一个 t，写入两个输出槽',legend:'实线 E　虚线 t',steps,phases:['原系数','变换中','自然序输出'],transitionMs:(i)=>i===4||i===6?1400:1000,createDrawing} satisfies DemoDefinition;
