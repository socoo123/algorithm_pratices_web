import type { DemoDefinition } from '../DemoPlayer';
import { board } from './matching/board';
import './matching/layout.css';

const steps=[
  {part:'A',order:'51234',count:4,change:'5 与其余四项逆序',title:'第二次请求：3 在第 4 格',text:'从 12345 查过 5 后，MTF 是 51234；离线表仍是 12345。5 在另一份表排最后，已与四个元素构成逆序。'},
  {part:'B',order:'51324',count:5,change:'越 2：新增 (2,3)',title:'越过 2：增加一对逆序',text:'两份表本来都是 2 在 3 前。换成 51324 后，只有 (2,3) 的相对次序改变，I 从 4 到 5。'},
  {part:'C',order:'53124',count:6,change:'越 1：新增 (1,3)',title:'越过 1：再增加一对',text:'离线表中 1 仍在 3 前；MTF 中 3 现在先于 1。得到 53124，I 从 5 到 6。'},
  {part:'D',order:'35124',count:5,change:'越 5：消去 (3,5)',title:'越过 5：消去一对',text:'离线表本来就是 3 在 5 前。两者恢复同序，得到 35124，I 从 6 到 5。这三次交换净增一对；离线表的后续付费交换另算。'},
];
export default {id:'mtf-inversions',figure:'图 27-B',title:'查 3：每次只跨过一位邻居',legend:'双框：本次访问的 3',steps,transitionMs:()=>1250,
 createDrawing(canvas,ctx){
  const b=board(canvas,ctx);
  function draw(p:number){
    const {w,h}=b;if(!w||!h)return;ctx.clearRect(0,0,w,h);
    const i=Math.floor(p),f=p-i,a=steps[i].order,next=steps[Math.min(i+1,steps.length-1)].order,gap=Math.min((w-14)/5,83),origin=(w-gap*4)/2,cell=Math.min(42,gap-6);
    const tx=(idx:number)=>origin+idx*gap;
    b.label('离线表 · 本次不动',1,13,14,b.muted,600,'left');
    for(let j=0;j<5;j++){b.label(String(j+1),tx(j),45,19,b.muted);b.line(tx(j)-cell/2,64,tx(j)+cell/2,64,b.rule,1.3);}
    b.label('MTF · 相邻交换',1,94,15,b.ink,650,'left');
    b.label(`I = ${steps[i].count}`,w-1,94,18,b.accent,700,'right');
    const base=147,eased=f*f*(3-2*f),arc=Math.sin(Math.PI*f)*24;
    for(let j=0;j<5;j++){
      const key=a[j],k=next.indexOf(key),x=tx(j+(k-j)*eased),y=base+(j===k?0:key==='3'?-arc:arc);
      ctx.fillStyle=key==='3'?b.soft:b.paper;ctx.fillRect(x-cell/2,y-19,cell,38);
      ctx.strokeStyle=key==='3'?b.accent:b.muted;ctx.lineWidth=key==='3'?2.2:1.4;ctx.strokeRect(x-cell/2,y-19,cell,38);
      if(key==='3'){ctx.lineWidth=1;ctx.strokeRect(x-cell/2+3,y-16,cell-6,32);}
      b.label(key,x,y,20,key==='3'?b.accent:b.ink,650);
    }
    b.line(1,194,w-1,194,b.rule,1);
    b.label(steps[Math.ceil(p)].change,1,215,15,b.ink,600,'left');
    b.label(f>0?'交换中':i===3?'净增 1 对':'已停靠',w-1,215,14,b.muted,600,'right');
  }
  return {measure:b.measure,draw};
 },
} satisfies DemoDefinition;
