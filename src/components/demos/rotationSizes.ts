import type { DemoDefinition } from '../DemoPlayer';
import { board, pair } from './arraySelection/board';

const steps=[
  {part:'定位',title:'42 管整棵局部树',text:'42.size=19，93.size=12。三个折叠子树按中序分别有 6、4、7 项；下面只动指针和两个摘要。',rot:0,x:19,y:12,status:'旋转前 · 两个摘要均正确'},
  {part:'接边',title:'换父，不改任何 size',text:'93 升为根，42 成为其左孩子；中间 4 项从 93.left 转给 42.right。此刻 42 仍记 19，93 仍记 12：摘要待更新。',rot:1,x:19,y:12,status:'摘要待更新 · 两个值都还没写'},
  {part:'传值',title:'先把旧总数 19 传给 93',text:'93 现在管的正是原来 42 管的 19 项。执行 93.size = 42.size；42 仍暂记 19。',rot:1,x:19,y:19,status:'摘要待更新 · 仅 42 尚未重算'},
  {part:'重算',title:'最后把 42 的 size 改为 11',text:'42 的孩子现在是 6 项与 4 项：6+1+4=11。93 保持 19；三个子树的大小和所有键的中序次序未变。',rot:1,x:11,y:19,status:'摘要一致 · 6 + 1 + 4 = 11'},
];
const before=[[.35,.21],[.70,.49],[.14,.51],[.50,.76],[.86,.76]], after=[[.32,.49],[.65,.21],[.14,.76],[.50,.76],[.86,.51]];
export default {id:'rotation-sizes',figure:'图 17-B',title:'先接边，再按顺序写 size',legend:'椭圆数字 = 整棵子树的大小',steps,
  createDrawing(canvas,ctx){
    const {g,measure,clear,text,box,line}=board(canvas,ctx);
    return {measure,draw(position){
      if(!g.w)return;clear();const {a,b,t}=pair(steps,position),narrow=g.w<410;const turn=a.rot+(b.rot-a.rot)*t;
      const px=(i:number)=>g.w*(before[i][0]+(after[i][0]-before[i][0])*turn), py=(i:number)=>g.h*(before[i][1]+(after[i][1]-before[i][1])*turn);
      const midRot=turn>0&&turn<1, passing=a.y!==b.y&&t>0, reducing=a.x!==b.x&&t>0;
      text(midRot?'转接中 · 摘要待更新':passing?'传值中 · 42 仍保留 19':reducing?'重算中 · 93 保持 19':a.status,g.w/2,15,narrow?14:18,g.muted,650);
      const keyW=narrow?67:89,keyH=narrow?42:51, r=narrow?16:21;
      function edge(i:number,j:number,emphasis=false) {line(px(i),py(i),px(j),py(j),emphasis?g.accent:g.muted,emphasis?2.8:1.6);}
      edge(0,1);edge(0,2);edge(1,4);
      // Release beta from y before attaching it to x. Its position in inorder never changes.
      if(turn<.42)edge(1,3,true);else if(turn>.58)edge(0,3,true);
      for(let i=0;i<5;i++){
        const cx=px(i),cy=py(i);
        if(i<2){
          const val=i===0?(t>.78?b.x:a.x):(t>.78?b.y:a.y), changed=position>=2&&(i===1?position<3:position===3);
          box(cx,cy,keyW,keyH,changed?g.soft:g.surface,changed?g.accent:g.fg,changed?2.7:1.6,5);
          text(i===0?'42':'93',cx,cy-7,narrow?17:21,g.fg,720);text('size '+val,cx,cy+11,narrow?13:16,g.fg,550);
        }else{
          ctx.beginPath();ctx.ellipse(cx,cy,r*1.28,r,0,0,Math.PI*2);ctx.fillStyle=i===3?g.soft:g.surface;ctx.fill();ctx.lineWidth=i===3?2.5:1.4;ctx.strokeStyle=i===3?g.accent:g.muted;ctx.stroke();text([6,4,7][i-2],cx,cy,narrow?16:19,g.fg,650);
        }
      }
      if(passing && t<.81) {
        const u=t/.81, margin=keyW/2+16;
        const cx=px(0)+margin+(px(1)-px(0)-2*margin)*u, cy=py(0)+(py(1)-py(0))*u;
        box(cx,cy,29,23,g.soft,g.accent,1.5,5);text(19,cx,cy,15,g.accent,700);
      }
      text(midRot && turn>=.42 && turn<=.58?'4 项子树：正在换父':turn<.5?'4 项子树：93.left':'4 项子树：42.right',g.w/2,g.h-15,narrow?15:19,g.accent,650);
    }};
  },transitionMs:i=>i===1?1450:1000,
} satisfies DemoDefinition;
