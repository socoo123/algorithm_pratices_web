import type { DemoDefinition } from '../DemoPlayer';
import { input, state, exchange, drawing } from './arraySelection/heap';
const first = exchange(input,9,4), second = exchange(first,4,2);
const steps = [
  state('A','调用者传入的是对象 x','句柄给出位置 9，键是 4。u、v 是父链上另外两个对象，键分别是 8、14。',input,10,4,'定位 · 读 x 的句柄'),
  state('A','只改 x.key，不换位置','4 变成 15，句柄仍是 9。现在 15 大于父键 8，只有这条边可能出错。',input,10,15,'增键 · 位置未变'),
  state('B','与 u 换位，两处句柄一起更新','15 超过 8。x 从格 9 到 4，u 从格 4 到 9；v 仍在格 2。',first,10,15,'修复中 · 9 → 4'),
  state('B','与 v 换位，再更新两处','15 又超过 14。x 从格 4 到 2，v 从格 2 到 4。上一步移到 9 的 u 不再变动。',second,10,15,'检查父边 · 4 → 2'),
  state('C','16 ≥ 15，不交换','根键 16 压得住 15，停止。调用者仍传 x；句柄现在是 2，而不是输入时的 9。',second,10,15,'停止 · 父键 16'),
];
export default { id:'heap-increase-key', figure:'图 6-C', title:'同一个 x，现在在哪里？', legend:'句柄记录下标，不是键', steps, createDrawing:drawing(steps,true), transitionMs:(i:number)=>i===2||i===3?1150:700 } satisfies DemoDefinition;
