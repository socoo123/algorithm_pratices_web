import type { DemoDefinition } from '../DemoPlayer';
import { drawing, restLeaves, Scene } from './bTree/drawing';

const steps = [
  { part: '3a', title: '左叶缺一个下降余量', text: '紧接删 D 的结果。目标叶 1 是 [A B]，只有 t−1 个键；紧邻的叶 2 有 [E J K]，可以借出一键。', status: '下降前 · h = 1', parent: 'CLPTX', target: 'AB', lender: 'EJK', focus: 'C' },
  { part: '下', title: 'C 下降，父槽暂空', text: '把父页首键 C 放到叶 1 的最右端。B 没有删，E 也没动；父页第一槽尚未补回，借位还在进行。', status: '借位中 · 父槽待补', parent: ' LPTX', target: 'ABC', lender: 'EJK', focus: 'C' },
  { part: '上', title: '右叶最小的 E 补回父槽', text: 'E 上移，叶 2 剩 [J K]，父页恢复为五键。现在 C < E < J，区间仍分开；叶 1 有 A、B、C 三键，才可下降。', status: '可下降 · B 仍在', parent: 'ELPTX', target: 'ABC', lender: 'JK', focus: 'E' },
  { part: '删', title: '进入三键叶，再删 B', text: '从叶 1 删 B，留下 [A C]。它和右邻 [J K] 都有两键，达到下限；父页和其余四叶不再改动。', status: '已删 B · h = 1', parent: 'ELPTX', target: 'AC', lender: 'JK', focus: '' },
] as const;
const others = restLeaves.map((keys, i) => `叶 ${i + 3}：${[...keys].join(' ')}`);

function scenes(w: number) {
  const narrow = w < 530, rx = w * .54, ry = 87, ly = 200;
  const parentPitch = narrow ? 26 : 37, keySize = narrow ? 18 : 22, ph = 40;
  const x1 = w * .24, x2 = w * .72, pitch = narrow ? 21 : 30, pw = 3 * pitch + 14;
  return steps.map(s => {
    const scene = new Scene(s.status), gap = rx - 2 * parentPitch;
    scene.label('root', '根页 · 首槽是两叶的分隔位', rx, 48, narrow ? 14 : 16);
    scene.page('root', rx, ry, parentPitch * 5 + 14, ph);
    scene.keys(s.parent, rx, ry, parentPitch, keySize, s.focus);
    if (s.parent.startsWith(' ')) scene.label('gap', '□', gap, ry, keySize, 'focus');
    scene.line('left', rx - 2.5 * parentPitch, ry + ph / 2, x1, ly - ph / 2, 'muted');
    scene.line('right', rx - 1.5 * parentPitch, ry + ph / 2, x2, ly - ph / 2, 'muted');
    scene.page('target', x1, ly, pw, ph, 'focus');
    scene.page('lender', x2, ly, pw, ph);
    scene.keys(s.target, x1, ly, pitch, keySize, s.focus);
    scene.keys(s.lender, x2, ly, pitch, keySize, s.focus);
    if (s.target === 'AC') scene.key('B', x1, ly + 28, keySize, 'focus', 0);
    scene.count('叶 1', s.target.length, x1, ly + 40, narrow ? 14 : 16, 'focus');
    scene.count('叶 2', s.lender.length, x2, ly + 40, narrow ? 14 : 16, 'muted');
    scene.label('rest', '根页其余四个孩子不动', w / 2, ly + 69, narrow ? 14 : 15);
    if (narrow) {
      scene.label('other3/4', `${others[0]}       ${others[1]}`, w / 2, ly + 95, 15);
      scene.label('other5/6', `${others[2]}       ${others[3]}`, w / 2, ly + 121, 15);
    } else scene.label('others', others.join('     '), w / 2, ly + 96, 16);
    return scene;
  });
}

export default { id: 'b-tree-borrow-right', figure: '图 18-D', title: '删 B：向右借，为何要经过父页？', legend: '方框标出移动的键',
  phases: ['借前', '处理中', '已删除'], steps, transitionMs: step => step === 3 ? 950 : 1350,
  createDrawing: drawing(scenes, '删 B'),
} satisfies DemoDefinition;
