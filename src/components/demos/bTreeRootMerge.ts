import type { DemoDefinition } from '../DemoPlayer';
import { drawing, restLeaves, Scene } from './bTree/drawing';

// Leaf numbers are page identities, not depths. Only page 2 loses a key.
const steps = [
  { part: '3b', title: '两个内部孩子都不能借', text: '删 F、M、G 后，根为 P。D 在左边，但 [C L] 和右邻 [T X] 都只有两键，不能直接下降，也无键可借。', status: '合并前 · h = 2', merged: false, descend: false, leaf2: 'DEJK', root: 'old' },
  { part: '合', title: 'P 下移，两页合为一页', text: '左页接住 P 和右页的 T、X。原来的前三叶仍在左半，后三叶的指针接入右半。旧根暂空，仅有这一个孩子；D 还在。', status: '旧根暂空 · h = 2', merged: true, descend: false, leaf2: 'DEJK', root: 'old' },
  { part: '降', title: '从 C、L 之间下降', text: '沿合并页的第二条边进入叶 2。它有 D、E、J、K 四键，已满足下降条件，此刻尚未删除。', status: '下降到叶 2', merged: true, descend: true, leaf2: 'DEJK', root: 'old' },
  { part: '删', title: '只从叶 2 删 D', text: '同一叶页收紧为 [E J K]，另外五页一键未动。旧根仍为空，正在处理，还不能作为合法的最终根。', status: '旧根待换 · h = 2', merged: true, descend: true, leaf2: 'EJK', root: 'old' },
  { part: '根', title: '根指针改指合并页', text: 'T.root 从旧根转向其唯一孩子，旧空页释放。六个叶页的身份、内容和位置都没再变；从新根到每个叶页都只剩一条边。', status: '已换根 · h = 1', merged: true, descend: false, leaf2: 'EJK', root: 'merged' },
] as const;

function scenes(w: number) {
  const narrow = w < 530, pitch = narrow ? 22 : 29, rootX = w * .54;
  const left = w * .255, right = w * .765, mergedX = w * .51;
  const rootY = 68, middleY = 151, leafY = 232, ph = 36, keySize = narrow ? 17 : 21;
  const middleWidth = pitch * 2 + 12, mergedWidth = pitch * 5 + 12, rootWidth = narrow ? 38 : 46;
  const stepX = (w - 4) / 6;
  return steps.map(s => {
    const scene = new Scene(s.status), switched = s.root === 'merged';
    const mx = s.merged ? mergedX : left, rx = s.merged ? mergedX + 1.5 * pitch : right;
    scene.label('ptr', 'T.root', 2, rootY, 15, 'focus', 'left');
    scene.arrow('root', 51, rootY, switched ? mx - mergedWidth / 2 : rootX - rootWidth / 2, switched ? middleY : rootY);
    scene.page('old', rootX, rootY, rootWidth, ph, 'normal', switched ? 0 : 1);
    if (s.merged && !switched) scene.label('empty', '∅', rootX, rootY, 20);
    scene.line('first', rootX - (s.merged ? 0 : 9), rootY + ph / 2, mx, middleY - ph / 2, 'muted', switched ? 0 : 1);
    scene.line('last', rootX + 9, rootY + ph / 2, rx, middleY - ph / 2, 'muted', s.merged ? 0 : 1);
    scene.page('left', mx, middleY, s.merged ? mergedWidth : middleWidth, ph, s.merged ? 'focus' : 'normal');
    scene.page('right', rx, middleY, middleWidth, ph, 'normal', s.merged ? 0 : 1);
    if (s.merged) scene.keys('CLPTX', mx, middleY, pitch, keySize, 'P');
    else {
      scene.keys('P', rootX, rootY, pitch, keySize, 'P');
      scene.keys('CL', left, middleY, pitch, keySize); scene.keys('TX', right, middleY, pitch, keySize);
    }
    const leaves = ['AB', s.leaf2, ...restLeaves];
    leaves.forEach((keys, i) => {
      const lx = 2 + (i + .5) * stepX, active = i === 1 && s.descend;
      const sx = s.merged ? mx + (i - 2.5) * pitch : (i < 3 ? left : right) + (i % 3 - 1) * pitch;
      scene.line(`leaf${i}`, sx, middleY + ph / 2, lx, leafY - ph / 2, active ? 'focus' : 'muted', 1, active);
      if (i === 1 && !switched) scene.dot('descent', s.descend ? lx : sx, s.descend ? leafY - ph / 2 : middleY + ph / 2, s.descend ? 1 : 0);
      const leafPitch = narrow ? 16 : Math.min(21, (stepX - 12) / 4);
      const width = narrow ? Math.min(35, stepX - 6) : leafPitch * (i === 1 ? 4 : keys.length) + 8;
      scene.page(`leaf${i}`, lx, leafY, width, ph, active ? 'focus' : 'normal');
      // At phone width keep all six edges. Show each numbered leaf's contents below at reading size.
      const cx = narrow ? (i % 2 + .5) * w / 2 + 14 : lx;
      const cy = narrow ? 308 + Math.floor(i / 2) * 42 : leafY;
      if (narrow) {
        scene.label(`num${i}`, String(i + 1), lx, leafY, 17, active ? 'focus' : 'normal');
        scene.label(`id${i}`, `叶 ${i + 1}`, 4 + (i % 2) * w / 2, cy, 14, 'muted', 'left');
        scene.page(`contents${i}`, cx, cy, leafPitch * (i === 1 ? 4 : keys.length) + 10, 30, active ? 'focus' : 'normal');
      } else scene.label(`id${i}`, `叶 ${i + 1}`, lx, leafY + 34, 15);
      scene.keys(keys, cx, cy, leafPitch, narrow ? 15 : 18, active ? 'D' : '');
      if (i === 1 && !keys.includes('D')) scene.key('D', cx - 1.5 * leafPitch, cy + 25, narrow ? 15 : 18, 'focus', 0);
    });
    if (narrow) scene.label('directory', '叶页内容 · 编号不变', 3, 274, 14, 'muted', 'left');
    else scene.label('directory', '同一编号始终是同一个叶页', w / 2, 298, 15);
    return scene;
  });
}

export default { id: 'b-tree-root-merge', figure: '图 18-C', title: '删 D：合并之后，何时降根？', legend: '箭头指向当前根',
  phases: ['删前', '处理中', '已降根'], steps, transitionMs: step => step === 1 || step === 4 ? 1450 : 950,
  createDrawing: drawing(scenes, '删 D'),
} satisfies DemoDefinition;
