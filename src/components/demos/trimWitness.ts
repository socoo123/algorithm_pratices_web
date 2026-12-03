import type { DemoDefinition } from '../DemoPlayer';
import { board } from './approximation/board';
import './approximation/layout.css';

const cargo=[104,102,201,101];
let retained=[0];
const rounds=cargo.map((item,i)=>{
  const input=retained, merged=[...new Set([...input,...input.map(x=>x+item)])].sort((a,b)=>a-b);
  const rep=new Map<number,number>(); let last=0;
  for(const y of merged){if(y*20>last*21)last=y;rep.set(y,last);}
  retained=merged.filter(y=>y===rep.get(y) && y<=308);
  return {item,input,merged,rep,retained,exact:[104,206,206,307][i],z:[104,206,201,302][i]};
});
const notes=[
  ['从空装法 0 出发，选择 104 得到 104；不选仍为 0。','104 没有足够接近的较小代表，保留。','都不超过 308。保留 0、104，作为下一轮唯一输入。'],
  ['先用上轮的 104 生成 206＝104＋102；归并时旧 104 也还在。','104 ≤ 102×1.05，删 104、留 102。已生成的 206 不受这次删除影响。','保留 0、102、206。精确最优装法的前缀 206 仍由自己代表。'],
  ['加入 201：从 0 得到 201，从 102 得到 303，从 206 得到 407。归并也保留原列。','201 ≤ 206 ≤ 201×1.05，206 由 201 代表。407 与 303 不够近，TRIM 仍留 407。','407 > 308，才因超限剔除。0、102、201、303 进入下一轮，不再有 206。'],
  ['只从上轮的 0、102、201、303 出发；201＋101＝302。精确对照 206＋101＝307 没有生成。','101 代表 102，201 代表 203，302 代表 303；404 仍留在 TRIM 结果中。','404 超限。返回最大保留值 302（201＋101）；307 只在精确对照中，不是被本轮删掉的值。'],
];
const steps=[{part:'输入',title:'容量 308，从空集开始',text:'依次加入 104、102、201、101。每轮先归并，再按 δ=0.05 修剪，最后删除超限值。下方精确装法只供对照，不参与计算。'},...rounds.flatMap((r,i)=>['归并','TRIM','截断'].map((part,s)=>({part:`第 ${i+1} 轮 · ${part}`,title:[`旧列与旧列＋${r.item} 合并`,'只留相隔足够远的代表',i===3?'返回 302':'把可行代表交给下一轮'][s],text:notes[i][s]})))];
export default {
  id:'trim-witness',figure:'图 35.5',title:'装车：跟住精确和的较小代表',legend:'δ = 0.05　上限 308',steps,
  transitionMs:()=>1050,
  createDrawing(canvas,ctx){
    const b=board(canvas,ctx);
    return {measure:b.measure,draw(position){
      if(!b.w)return; ctx.clearRect(0,0,b.w,b.h);
      const step=Math.ceil(position), frac=position===step?1:position-Math.floor(position);
      const i=Math.max(0,Math.floor((step-1)/3)), stage=step===0?-1:(step-1)%3, r=rounds[i];
      const w=Math.min(408,b.w-16), x=(b.w-w)/2, cw=Math.min(63,(w-12)/4), gap=4;
      const cell=(j:number,top:number):[number,number]=>[x+(j%4)*(cw+gap),top+Math.floor(j/4)*31];
      function chip(v:number,cx:number,cy:number,kind:'normal'|'witness'|'removed',slash=0){
        const hot=kind==='witness';ctx.lineWidth=hot?2.7:1.25;ctx.strokeStyle=hot?b.action:b.faint;ctx.fillStyle=hot?b.tint:b.paper;ctx.setLineDash(kind==='removed'?[3,3]:[]);
        ctx.beginPath();ctx.roundRect(cx,cy,cw,25,4);ctx.fill();ctx.stroke();ctx.setLineDash([]);b.text(String(v),cx+cw/2,cy+12.5,15,hot,hot?b.action:b.ink,'center');
        if(slash)b.line(cx+4,cy+22,cx+4+(cw-8)*slash,cy+22-19*slash,b.ink,2.5);
      }
      b.text('货箱',x,14,14,true,b.faint);
      cargo.forEach((v,j)=>b.text(String(v),x+51+j*Math.min(56,(w-58)/4),14,17,step>0 && j===i,step>0 && j===i?b.action:b.ink));
      b.text(step===0?'上轮输入 L₀':`上轮输入 L${['₀','₁','₂','₃'][i]}　只从这里取数`,x,48,15,true);
      r.input.forEach((v,j)=>chip(v,...cell(j,63),'normal'));
      const prev=i===0?0:rounds[i-1].z, label=['归并 M　旧值与加货值','修剪 R　划去被代表项','截断 L　划去超限项'][stage];
      b.text(label??'当前候选　等待第一件货',x,183,16,true,b.action);
      if(stage<0){chip(0,x,111,'normal');}
      else r.merged.forEach((v,j)=>{
        const trimmed=v!==r.rep.get(v),over=v>308;
        if(stage===2 && trimmed)return;
        let [cx,cy]=cell(j,111);
        if(stage===0 && frac<1){
          const from=r.input.indexOf(r.input.includes(v)?v:v-r.item),[sx,sy]=cell(from,63);
          cx=sx+(cx-sx)*frac;cy=sy+(cy-sy)*frac;
        }
        const retired=(stage===1&&trimmed)||(stage===2&&over);
        chip(v,cx,cy,retired?'removed':(v===(i===2 && stage===0?prev:r.z)?'witness':'normal'),retired?frac:0);
      });
      const status=step===0?'每件最多取一次。':[
        ['104 = 0 + 104','104 保留','无超限值'],['206 = 104 + 102','104 由 102 代表','206 保留'],
        ['407 = 206 + 201','206 由 201 代表；407 留下','407 > 308，截掉'],['302 = 201 + 101','303 由 302 代表','404 > 308，截掉'],
      ][i][stage];
      b.text(status,x,209,15,true);
      b.line(x,230,x+w,230,b.faint,1,true);
      b.text('精确装法 · 只对照，不作输入',x,251,15,true,b.faint);
      b.text(step===0?'从 0 开始':[ '取 104：104','再取 102：206','不取 201：仍为 206','再取 101：307（未生成）'][i],x,279,17,true);
      b.text(step===0?'算法初值：0':stage===2?`截断后代表：${r.z} ≤ ${r.exact}`:'先完成本轮，再读代表。',x,305,15,false,b.action);
      b.text('每轮结束：y / 1.05ⁱ ≤ z ≤ y ≤ 308',x,330,14,false,b.faint);
    }};
  },
} satisfies DemoDefinition;
