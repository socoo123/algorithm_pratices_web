import type { DemoDefinition } from '../DemoPlayer';
import { clamp, inkFor, mix } from './connectivity/ink';
import './connectivity/figures.css';

const sites = { a:[25,40], b:[94,40], c:[163,40], d:[232,40], e:[25,130], f:[94,130], g:[163,130], h:[232,130] } as const;
type V = keyof typeof sites;
const vertices = Object.keys(sites) as V[];
const neighbors: Record<V, readonly V[]> = { a:['b'], b:['c','e','f'], c:['g','d'], d:['c','h'], e:['a','f'], f:['g'], g:['f','h'], h:['h'] };
const incoming = Object.fromEntries(vertices.map(v=>[v,vertices.filter(u=>neighbors[u].includes(v))])) as Record<V,V[]>;
const pairs = vertices.flatMap(u=>neighbors[u].filter(v=>v!==u && (!neighbors[v].includes(u) || v>u)).map(v=>({ u,v,both:neighbors[v].includes(u) })));
const order: V[]=[];
{
  const seen=new Set<V>();
  function finish(v: V) { if(seen.has(v)) return; seen.add(v); for(const u of neighbors[v]) finish(u); order.push(v); }
  for(const v of ['c','b','a','d','e','f','g','h'] as const) finish(v);
  order.reverse();
}
const steps = [
  {part:'A', title:'第一遍结束：保留完成逆序', text:'原图 G 上八点都已访问。逆读完成事件是 b、e、a、c、d、g、h、f；第二遍的外层按这一行想办法起根。'},
  {part:'B', title:'原位翻边，八个访问位清零', text:'例如 b → c 翻成 c → b。双向边仍双向，h 的自环仍是自环。顶点位置和完成逆序都不变。'},
  {part:'C', title:'b 起根，新收 {b,a,e}', text:'b → a → e 是转置图上的发现路径；e → b 遇到已访问的根。第一棵树只新收三个点。'},
  {part:'D', title:'轮到 e、a，不再起根', text:'它们是外层的第二、第三个候选，却已经属于第一组。跳过而不是清空访问位。'},
  {part:'E', title:'c 起根，新收 {c,d}', text:'c → b 确实能走，但 b 已在第一组；c → d 才发现新点。d → c 也不能重复收点。'},
  {part:'F', title:'跳过 d，然后由 g 新收 {g,f}', text:'g → c 遇到上一组。g → f 发现 f，f 的转置边再到 b、e、g 时都止于已访问者。'},
  {part:'G', title:'h 起根，只新收 {h}', text:'h → d、h → g 都到已访问组，h → h 也不能发现新点。h 成为一棵单点树。'},
  {part:'H', title:'最后跳过 f，四棵树即四个分量', text:'f 早在 g 的树里。八个候选只启动了 b、c、g、h 四次 DFS；转置没有改变互达划分。'},
] as const;

type Owner = Partial<Record<V,number>>;
interface Event { action:'root'|'scan'|'skip'; u:V; v:V; before:Owner; after:Owner; index:number; group:number }
// Each attempted edge records its actual visit test. Read-only snapshots also make rewind exact.
const rounds: Event[][] = [[],[],[],[],[],[],[],[]];
const schedule = [2,3,3,4,5,5,6,7];
const members: V[][]=[];
let owner: Owner = {};
const tallies = new Map<Owner,string>([[owner,'尚无第二遍分量']]);
order.forEach((root,index)=>{
  const list=rounds[schedule[index]];
  function event(action:Event['action'],u:V,v:V,claim:boolean) {
    const before=owner;
    if(claim) {
      owner={...owner,[v]:members.length};
      members[members.length-1].push(v);
      tallies.set(owner,members.map(group=>`{${group.join(',')}}`).join(' '));
    }
    list.push({action,u,v,before,after:owner,index,group:members.length});
  }
  if(owner[root]) {event('skip',root,root,false);return;}
  members.push([]);event('root',root,root,true);
  function visit(u:V) { for(const v of incoming[u]) {const fresh=!owner[v];event('scan',u,v,fresh);if(fresh)visit(v);} }
  visit(root);
});
function createDrawing(canvas: HTMLCanvasElement,ctx:CanvasRenderingContext2D) {
  const {pen,measure,line,head,text,circle} = inkFor(canvas,ctx);
  return {measure,draw(position:number) {
    if(!pen.w)return;
    const {w,h,fg,muted,accent,bg,rule}=pen, wide=w>496, stage=Math.ceil(position), previous=Math.floor(position), fraction=position-previous;
    const tick=clamp(position), graphW=wide ? w*.50 : w, scale=Math.min(graphW/269,1.1), lx=wide?graphW+20:8, ly=wide?28:205;
    const list=rounds[stage], phase=fraction ? fraction*list.length : list.length;
    const evt=list.length ? list[Math.min(Math.floor(phase),list.length-1)] : undefined;
    const t=fraction ? clamp((phase%1)/.80) : 1;
    const marks=evt ? t===1 || evt.action==='root' ? evt.after : evt.before : undefined;
    const old=position<.72;
    ctx.clearRect(0,0,w,h); ctx.save();ctx.translate((graphW-265*scale)/2,wide ? (h-162*scale)/2 : 13);ctx.scale(scale,scale);
    for(const {u,v,both} of pairs){
      const [ax,ay]=sites[u],[bx,by]=sites[v],angle=Math.atan2(by-ay,bx-ax), dx=18*Math.cos(angle),dy=18*Math.sin(angle);
      const scan=evt?.action==='scan' && ((evt.u===u&&evt.v===v)||(evt.u===v&&evt.v===u)) && !!fraction;
      const color=scan ? accent : muted, x0=ax+dx,y0=ay+dy,x1=bx-dx,y1=by-dy;
      line(x0,y0,x1,y1,color,scan ? 3.1 : 1.6);
      if(both){head(x0,y0,angle+Math.PI,color);head(x1,y1,angle,color);}
      else head(mix(x1,x0,tick),mix(y1,y0,tick),angle+Math.PI*tick,color);
      if(scan && t<1){const forward=evt.u===u;circle(mix(x0,x1,forward?t:1-t),mix(y0,y1,forward?t:1-t),4.8,accent,2,bg);}
    }
    const loop=evt?.u==='h'&&evt.v==='h'&&evt.action==='scan'&&!!fraction;
    ctx.beginPath();ctx.moveTo(246,121);ctx.bezierCurveTo(273,99,269,155,248,139);ctx.strokeStyle=loop?accent:muted;ctx.lineWidth=loop?3:1.6;ctx.stroke();head(248,139,-2.64,loop?accent:muted,7);
    for(const v of vertices){const [x,y]=sites[v],n=marks?.[v];circle(x,y,17,fg,1.6,bg);text(v,x,y,19,fg,true);
      if(n||old){circle(x,y,20.5,old?muted:accent,1.8);if(n)text(`组 ${n}`,x,y+(y===sites.a[1]?-32:32),14,accent,true);}
    }
    ctx.restore();
    const heading=old?'G · 第一遍已结束':position<1?'翻边中 · 清访问位':'Gᵀ · 第二遍';
    text(heading,lx,ly,17,fg,true,'left');text('按完成逆序选根',lx,ly+27,14,muted,false,'left');
    const slot=Math.min((w-lx-6)/8,28), oy=ly+50;
    order.forEach((v,i)=>{const x=lx+slot*(i+.5);if(i===evt?.index){ctx.strokeStyle=accent;ctx.lineWidth=2;ctx.strokeRect(x-slot/2+1,oy-12,slot-2,24);}text(v,x,oy,17,evt && i===evt.index?accent:fg,true);});
    let status='保留首遍完成顺序';
    if(stage===1)status=position===1?'尚未从任何点起根':'各顶点不换位置';
    if(evt)status=evt.action==='root'?`${evt.u} 起根 · 新组 ${evt.group}`:evt.action==='skip'?`跳过 ${evt.u} · 已在组 ${evt.before[evt.u]}`:`${evt.u} → ${evt.v}　${evt.before[evt.v]?'已访问，止步':t===1?'新收 '+evt.v:'沿转置边扫描'}`;
    text(status,lx,ly+81,15,accent,true,'left');
    line(lx,ly+99,w-(wide?6:8),ly+99,rule,1);
    text(marks?tallies.get(marks)!:'尚无第二遍分量',lx,ly+118,15,fg,false,'left');
  }};
}
export default {id:'transpose-search',figure:'图 5b',title:'在转置图上重新起根',legend:'双圈 已访问　框内 候选根',steps,transitionMs:step=>step===1 ? 1450 : 440+rounds[step].length*560,phases:['首遍完成','沿转置边搜索','四个分量'],createDrawing} satisfies DemoDefinition;
