import type { DemoDefinition } from '../DemoPlayer';
import { board, clamp } from './matching/board';
import './matching/layout.css';

const profit=[[9,2,3],[1,8,6],[9,7,3]];
const labels=['ℓ₁','ℓ₂','ℓ₃','r₁','r₂','r₃'];
const rows=[0,2,1,0,1,2];
const steps=[
  {part:'A',title:'先配两条紧边，ℓ₃ 仍自由',text:'标号取左 (9,8,9)、右 (0,0,0)。双圈是已达的顶点；图中只连松弛量为 0 的边，粗线是匹配边。矩阵仍保留所有九个差值。'},
  {part:'B',title:'经 r₁ 把已配的 ℓ₁ 纳入森林',text:'从 ℓ₃ 沿紧边到 r₁，再逆着匹配边到 ℓ₁。右侧 r₂、r₃ 都在树外；最小出口差是 ℓ₃–r₂ 的 2。'},
  {part:'C',title:'第一次 δ=2：让 ℓ₃–r₂ 变紧',text:'ℓ₁、ℓ₃ 各减 2，r₁ 加 2；左 (7,8,7)、右 (2,0,0)。树内匹配边一减一加，差一直是 0。调价不等于换搭档。'},
  {part:'D',title:'r₂ 已配：沿旧边纳入 ℓ₂',text:'从 ℓ₃ 走到 r₂，再到 ℓ₂。现在只剩树外的 r₃：按 ℓ₁、ℓ₂、ℓ₃ 看这一列，松弛量是 4、2、4。'},
  {part:'E',title:'第二次 δ=2：ℓ₂–r₃ 开通',text:'三个树内左标都减 2，r₁、r₂ 都加 2。左 (5,6,5)、右 (4,2,0)；到 r₃ 的三格变成 2、0、2。旧配对仍紧。'},
  {part:'F',title:'沿紧边到达自由 r₃',text:'增广路为 ℓ₃ → r₂ → ℓ₂ → r₃。箭头标出将要翻转的三条紧边；ℓ₁–r₁ 不在这条路上。'},
  {part:'G',title:'翻转后，收益达到标号和 22',text:'撤 ℓ₂–r₂，加 ℓ₃–r₂、ℓ₂–r₃，保留 ℓ₁–r₁。三个搭档各不重复，收益 9+7+6=22，等于所有标号之和。'},
];
const traceEdges=[[2,3],[3,0],[2,4],[4,1],[1,5]];
export default {id:'tight-frontier',figure:'图 25-C',title:'调两次标号，打开通往 r₃ 的紧边',legend:'双圈入树 · 粗线已配',steps,transitionMs:s=>s===2||s===4?1500:1100,
 createDrawing(canvas,ctx){
  const b=board(canvas,ctx),x=new Float64Array(6),y=new Float64Array(6),h=new Int8Array(6),inTree=new Uint8Array(6);
  function draw(p:number){
    const {w,h:height}=b;if(!w||!height)return;
    ctx.clearRect(0,0,w,height);
    const stacked=w<530, gw=stacked?w:w*.53, top=50,bottom=stacked?185:height-65,r=stacked?16:19;
    for(let i=0;i<6;i++){x[i]=i<3?gw*.25:gw*.75;y[i]=top+(bottom-top)*rows[i]/2;}
    const d1=Math.round(2*clamp(p-1)),d2=Math.round(2*clamp(p-3));
    h[0]=9-d1-d2;h[1]=8-d2;h[2]=9-d1-d2;h[3]=d1+d2;h[4]=d2;h[5]=0;
    const progress=2*clamp(p)+2*clamp(p-2)+clamp(p-4);
    const done=p>=5.62;
    inTree[0]=Number(progress>=2);inTree[1]=Number(progress>=4);inTree[2]=1;inTree[3]=Number(progress>=1);inTree[4]=Number(progress>=3);inTree[5]=Number(progress>=5);
    b.label(done?'完美匹配 · 收益 22':'等值子图 · 从 ℓ₃ 找路',1,13,15,b.ink,650,'left');
    function segment(a:number,d:number,color:string,thick:number,f?:number){
      const dx=x[d]-x[a],dy=y[d]-y[a],len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
      const sx=x[a]+(r+3)*ux,sy=y[a]+(r+3)*uy,ex=x[d]-(r+3)*ux,ey=y[d]-(r+3)*uy;
      if(f===undefined)b.line(sx,sy,ex,ey,color,thick);else b.arrow(sx,sy,ex,ey,color,thick,clamp(f));
    }
    for(let l=0;l<3;l++)for(let j=0;j<3;j++){
      if(h[l]+h[j+3]!==profit[l][j])continue;
      const match=l===0&&j===0||(done?l===2&&j===1||l===1&&j===2:l===1&&j===1);
      segment(l,j+3,match?b.ink:b.muted,match?4:1.5);
    }
    if(!done)traceEdges.forEach(([a,d],i)=>{
      const f=progress-i;if(f<=0)return;
      // At the free endpoint distinguish its actual predecessor chain from the unused branch.
      const active=p>4?i>=2:p>2?i===2||i===3:i<2;
      if(active)segment(a,d,b.accent,2.6,f);
    });
    for(let i=0;i<6;i++){
      b.ring(x[i],y[i],r,b.ink,1.5,b.paper);
      if(inTree[i]&&!done)b.ring(x[i],y[i],r-3,b.accent,1.7);
      b.label(labels[i],x[i],y[i],17,b.ink,650);
      b.label('h='+h[i],x[i]+(i<3?-1:1)*(r+6),y[i],14,b.muted,600,i<3?'right':'left');
    }
    const mx=stacked?3:gw+20, mw=stacked?w-6:w-mx-3, my=stacked?bottom+47:20;
    b.label('松弛量 = 左标 + 右标 − 收益',mx,my,stacked?14:15,b.ink,600,'left');
    const cw=(mw-34)/3,ch=stacked?28:37,ox=mx+34,oy=my+38;
    for(let j=0;j<3;j++)b.label(labels[3+j],ox+(j+.5)*cw,oy-12,15,b.muted);
    for(let l=0;l<3;l++){
      b.label(labels[l],mx+12,oy+(l+.5)*ch,15,b.muted);
      for(let j=0;j<3;j++){
        const xx=ox+j*cw, yy=oy+l*ch,slack=h[l]+h[j+3]-profit[l][j];
        const candidate=!done&&inTree[l]&&!inTree[j+3];
        const focus=candidate&&(progress>=2&&progress<3&&l===2&&j===1||progress>=4&&l===1&&j===2);
        if(candidate){ctx.fillStyle=b.soft;ctx.fillRect(xx+1,yy+1,cw-2,ch-2);}
        ctx.strokeStyle=focus?b.accent:b.rule;ctx.lineWidth=focus?2.5:1;ctx.strokeRect(xx+1,yy+1,cw-2,ch-2);
        b.label(String(slack),xx+cw/2,yy+ch/2,17,slack===0?b.accent:b.ink,slack===0||focus?750:500);
      }
    }
    const status=done?'9 + 7 + 6 = 22':p>=3&&p<=4?'到 r₃：'+[0,1,2].map(i=>h[i]+h[5]-profit[i][2]).join(' / '):p>=1&&p<=2?'到 r₂：ℓ₃ 的差 '+(h[2]+h[4]-profit[2][1]):p>=4?'ℓ₂–r₃ 的差 0':p>=2?'ℓ₃–r₂ 的差 0':'粗线：两条旧匹配';
    b.label(status,mx,oy+ch*3+19,15,b.accent,650,'left');
  }
  return {measure:b.measure,draw};
 },
} satisfies DemoDefinition;
