import type { DemoDefinition } from '../DemoPlayer';
import { input, state, exchange, drawing } from './arraySelection/heap';
const e1 = exchange(input,1,10), d1 = exchange(e1,1,2), d2 = exchange(d1,2,4), h1 = exchange(d2,4,9);
const e2 = exchange(h1,1,9), d3 = exchange(e2,1,3), h2 = exchange(d3,3,6);
const steps = [
  state('A','根是前缀最大键','十个数组槽都是活动槽。跟住粗框的 1；16 在根，即将与最后一个叶子换位。',input,10,4,'轮初 · 最大堆'),
  state('A','16 与 1 换位，暂不缩堆','16 已到格 10，1 来到根。m 仍是 10；此时不能开始选孩子。',e1,10,4,'已换根 · 待缩堆'),
  state('A','把格 10 划出堆','m 从 10 减到 9。树少一个叶子，数组没有少一格；16 从现在起不得参与下沉。',e1,9,4,'修复中 · 禁访 [10]'),
  state('B','14 上升，1 降到格 2','根的孩子 14 和 10 中，14 较大。交换 1、14；其余分支不动。',d1,9,4,'修复中 · 1 → 2'),
  state('B','8 上升，1 降到格 4','孩子 8 大于 7。1 与 8 交换，只需继续检查格 4 的孩子。',d2,9,4,'修复中 · 2 → 4'),
  state('B','4 上升，1 落在叶子 9','在孩子 2、4 中取 4。1 的路径是 1 → 2 → 4 → 9；前九格恢复为堆，根是 14。',h1,9,4,'首轮完成 · 最大堆'),
  state('C','次轮换出 14','只在活动区交换：根的 14 与格 9 的 1 换位，不碰格 10 的 16。m 仍是 9。',e2,9,4,'已换根 · 待缩堆'),
  state('C','活动区再缩一格','m 变成 8。末两格是已归位的 14、16，都不得参加孩子比较。',e2,8,4,'修复中 · 禁访 [9..10]'),
  state('C','根选右孩子 10','孩子 8 与 10 中选 10。1 由格 1 降到格 3。',d3,8,4,'修复中 · 1 → 3'),
  state('C','再选 9，第二轮完成','格 3 的孩子为 9、3。交换后 1 在叶子 6；前八格成堆，后缀仍为 [14,16]。',h2,8,4,'次轮完成 · 最大堆'),
];
export default { id:'heap-active-prefix', figure:'图 6-B', title:'换根之后，1 怎样下沉？', legend:'粗框：键 1', steps, createDrawing:drawing(steps,false), transitionMs:(i:number)=>steps[i].slots===steps[i-1].slots?550:1050 } satisfies DemoDefinition;
