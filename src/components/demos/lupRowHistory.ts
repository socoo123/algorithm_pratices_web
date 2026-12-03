import type { DemoDefinition } from '../DemoPlayer';
import { board, clamp, smooth } from './numerical/board';
import './numerical/boards.css';

const input = [[2,0,2,.6],[3,3,4,-2],[5,5,4,2],[-1,-2,3.4,-1]];
const format = (n: number) => Number(n.toFixed(4)).toString().replace('-', '−');
const phases = [
  ['起点', '在原方程中找主元', 'π[i] 是位置 i 当前装的原行号。第一列的 2、3、5、−1 中，绝对值最大的是原行 3 的 5。'],
  ['换行 1', '让原行 3 占第一位', '把位置 1 的行暂存，原行 3 连同四个数升到位置 1；暂存行补到位置 3。此时还没有历史倍数。'],
  ['消元 1', '第一列改存倍数', '以 5 消元。下面三行在第一列分别写入 0.6、0.4、−0.2；右下块更新后，第二列候选才是 0、−2、−1。'],
  ['换行 2', '让原行 1 占第二位', '比较绝对值，选 −2。它左边的 0.4 是上轮倍数，不是原系数；换行仍带着它走。'],
  ['消元 2', '第三列只比较 1.6 和 4', '原行 2 的第二个倍数为 0，原行 4 的为 0.5。第三列的 1.6、4 来自这次更新的 Schur 补。'],
  ['换行 3', '原行 4 带着 −0.2、0.5 上移', '先暂存原行 2，再把原行 4 整行提到第三位。下划线的两格与主元 4 同行；原行 2 填回第四位后，π=(3,1,4,2)。'],
  ['消元 3', '末主元是 −3', '1.6/4=0.4 存入第三列；最后一格由 −3.2 变成 −3.2−0.4×(−0.5)=−3。现在矩阵打包了 L、U，并非它们的乘积。'],
  ['验算', '解包相乘，四行才还原为 PA', 'L 取下划线的倍数并补单位对角，U 取对角及上方。相乘后第三行是原行 4：−0.2·U₁+0.5·U₂+U₃=(−1,−2,3.4,−1)。'],
] as const;
const steps = phases.map(([part,title,text]) => ({part,title,text}));
type Frame = { ids: number[]; rows: number[][]; done: number; k: number; what: 'input'|'swap'|'reduce'|'product'; note: string };
function frames(): Frame[] {
  const ids = [0,1,2,3], rows = input.map(r => r.slice()), result: Frame[] = [];
  function save(what: Frame['what'], k: number, done: number, note: string) {
    result.push({ what, k, done, note, ids: ids.slice(), rows: rows.map(r => r.slice()) });
  }
  save('input',0,0,'候选列 1：2，3，5，−1');
  const hints = ['下一列：0，−2，−1','下一列：1.6，4','末主元：−3.2 − 0.4 × (−0.5) = −3'];
  for (let k=0;k<3;k++) {
    let p=k;
    for (let i=k+1;i<4;i++) if (Math.abs(rows[i][k])>Math.abs(rows[p][k])) p=i;
    [ids[k],ids[p]]=[ids[p],ids[k]]; [rows[k],rows[p]]=[rows[p],rows[k]];
    save('swap', k,k,`主元 ${format(rows[k][k])}　·　原行 ${ids[k]+1} → 位置 ${k+1}`);
    for (let i=k+1;i<4;i++) {
      rows[i][k]/=rows[k][k];
      for (let j=k+1;j<4;j++) rows[i][j]-=rows[i][k]*rows[k][j];
    }
    save('reduce', k,k+1,hints[k]);
  }
  const packed=rows.map(r=>r.slice());
  for (let i=0;i<4;i++) for(let j=0;j<4;j++) {
    let sum=0;
    for(let t=0;t<=Math.min(i,j);t++) sum+=(i===t ? 1 : packed[i][t])*packed[t][j];
    rows[i][j]=sum;
  }
  save('product',3,4,'逐行相乘：LU = PA');
  return result;
}
const states=frames();
function drawing(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const b=board(canvas,ctx);
  return { measure:b.measure, draw(pos:number) {
    if(!b.w || !b.h) return;
    ctx.clearRect(0,0,b.w,b.h);
    const hi=Math.ceil(pos), next=states[hi], prev=states[Math.max(0,hi-1)], f=hi===0?1:1-hi+pos;
    const moving=next.what==='swap' && f<1, product=next.what==='product' && f===1;
    const small=b.w<390, width=Math.min(b.w-10,490), x=(b.w-width)/2, nameW=small?38:56, slotW=small?22:32;
    const cell=(width-slotW-nameW-8)/4, tableX=x+slotW+3, colX=tableX+nameW, pitch=small?36:44;
    const first=small?66:74, rowH=pitch-5, textSize=small?16:20, midY=(slot:number)=>first+slot*pitch;
    const title=product?'乘积 LU（非打包阵）':next.what==='product'?'解包后逐行相乘':hi===0?'输入 A':'打包工作阵';
    b.text(title,x+2,15,small?15:19,b.ink,true,'left');
    b.text(moving?'π：整行交换中':`π = (${(f===1?next:prev).ids.map(i=>i+1).join(',')})`,x+width-2,15,small?13:17,b.accent,true,'right');
    b.text('位',x+slotW/2,first-pitch*.76,13,b.muted); b.text('原行',tableX+nameW/2,first-pitch*.76,13,b.muted);
    for(let j=0;j<4;j++) b.text(`${j+1}`,colX+(j+.5)*cell,first-pitch*.76,14,b.muted);
    for(let i=0;i<4;i++) b.text(String(i+1),x+slotW/2,midY(i),15,b.muted,true);
    const tempSlot=4.12;
    if(moving) {ctx.setLineDash([4,3]); b.box(tableX,midY(tempSlot)-rowH/2,nameW+4*cell,rowH,b.paper,b.rule);ctx.setLineDash([]); b.text('暂',x+slotW/2,midY(tempSlot),13,b.muted);}
    const row=(id:number)=>{
      const a=prev.ids.indexOf(id), z=next.ids.indexOf(id); let slot=z;
      if(moving && a!==z) {
        if(a<z) slot=f<.30?a+(tempSlot-a)*smooth(f/.30):tempSlot+(z-tempSlot)*smooth((f-.71)/.29);
        else slot=a+(z-a)*smooth((f-.30)/.41);
      }
      const cy=midY(slot), active=next.what==='swap' && z===next.k;
      const changed=next.what==='product'?f>=(z+1)/4:next.what==='reduce' && f>=clamp((z-next.k-.3)/(3-next.k+.1));
      const newValues=next.what==='input'||next.what==='swap'||changed||f===1;
      const current=newValues?next:prev, values=current.rows[newValues?z:a];
      const underline=next.what==='product'&&changed?0:current.done;
      b.box(tableX,cy-rowH/2,nameW+4*cell,rowH,b.paper,active?b.accent:b.rule,active?2:1);
      b.text(`原${id+1}`,tableX+nameW/2,cy,small?13:16,active?b.accent:b.muted,true);
      for(let j=0;j<4;j++) {
        const cx=colX+(j+.5)*cell, history=j<underline && j<z;
        const pivot=active && next.k===j;
        if(pivot) b.box(cx-cell/2+2,cy-rowH/2+2,cell-4,rowH-4,b.soft,b.accent,1.5);
        const val=format(values[j]); b.text(val,cx,cy,textSize,pivot||history?b.accent:b.ink,pivot||history);
        if(history) b.line(cx-cell*.31,cy+textSize*.65,cx+cell*.31,cy+textSize*.65,b.accent,1.8);
      }
    };
    for(const id of next.ids) if(!moving || prev.ids.indexOf(id)===next.ids.indexOf(id)) row(id);
    if(moving) {row(prev.ids[next.k]);row(next.ids[next.k]);}
    const noteY=b.h-36;
    b.text(next.what==='product'&&!product?'打包阵 → 相乘的结果':next.note,b.w/2,noteY,small?13:17,b.ink,true);
    b.text(product?'所得四行依次等于原行 3、1、4、2':'下划线：已存的 L 倍数　·　方框：本轮主元',b.w/2,b.h-12,small?12:14,b.muted);
  }};
}
export default {id:'lup-row-history',figure:'图 28-D',title:'换主元，历史倍数也要换行',legend:'π：新行取原行',steps,phases:['原方程','分解中','已验 PA=LU'],transitionMs:(i)=>states[i].what==='swap'?1750:1020,createDrawing:drawing} satisfies DemoDefinition;
