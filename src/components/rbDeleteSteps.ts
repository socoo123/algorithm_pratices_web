type Point = readonly [number, number];
export const nodeIds = ['1', '2', '4', '5', 'x', 'far'] as const;
export type NodeId = (typeof nodeIds)[number];
export type Key = Exclude<NodeId, 'x' | 'far'>;

// x and far are distinct leaf *positions*, even though both point to T.nil.
// Coordinates are fractions of the drawing area; the socket to 7 never moves.
interface Tree {
  at: Record<NodeId, Point>;
  root: '2' | '4';
  leftOf2: '1' | 'x';
  bridgeTo2: '4' | '5';
}
const before: Tree = {
  at: { '1': [.14, .43], '2': [.39, .205], '4': [.48, .70], '5': [.66, .43], x: [.27, .70], far: [.87, .70] },
  root: '2', leftOf2: '1', bridgeTo2: '5',
};
const deleted: Tree = {
  ...before, leftOf2: 'x', at: { ...before.at, '1': [.10, .52], x: before.at['1'] },
};
const rightRotated: Tree = {
  ...deleted, bridgeTo2: '4',
  at: { ...deleted.at, '4': [.59, .43], '5': [.75, .69], far: [.89, .92] },
};
const leftRotated: Tree = {
  ...rightRotated, root: '4',
  at: { ...rightRotated.at, '2': [.245, .43], '4': before.at['2'], '5': before.at['5'], x: [.09, .70], far: before.at.far },
};

interface Step {
  part: 'A' | 'B' | 'C';
  title: string;
  text: string;
  tree: Tree;
  red: readonly Key[];
  focus: readonly Key[];
  roles: Partial<Record<NodeId, string>>;
  debt: boolean;
  motion: 'before' | 'delete' | 'recolor' | 'rotate-right' | 'rotate-left';
}
const nephews = { '2': '父', '4': '近侄', '5': '兄弟', far: '远侄' };
const newSibling = { '2': '父', '4': '新兄弟', '5': '远侄' };

export const steps: readonly Step[] = [
  {
    part: 'A', title: '找到黑叶 1', motion: 'before',
    text: '2R 的左孩子是 1B，右孩子是 5B；4R 在 5 的左边。1 没有存键的孩子，删它时由右侧的 NIL 接替。',
    tree: before, red: ['2', '4'], focus: ['1'], roles: { '1': '待删', x: '右孩子' }, debt: false,
  },
  {
    part: 'A', title: '删去 1，留下欠黑位', motion: 'delete',
    text: 'NIL 接到 2 的左边。这条路径少了一个黑节点，把 +1 记在这个 x 位置，不加给其他 NIL。',
    tree: deleted, red: ['2', '4'], focus: [], roles: nephews, debt: true,
  },
  {
    part: 'B', title: '情况 3：先换近侄的颜色', motion: 'recolor',
    text: '兄弟 5 的近侧是红侄 4，远侧是黑 NIL。把 4 染黑、5 染红，暂不动边；x 仍带 +1。',
    tree: deleted, red: ['2', '5'], focus: ['4', '5'], roles: nephews, debt: true,
  },
  {
    part: 'B', title: '右旋 5，造出红色远侄', motion: 'rotate-right',
    text: '2 的右边改接 4B，5R 落到 4 的右边。新兄弟有了红色远侄 5，但经过 x 的路径还没有补黑。',
    tree: rightRotated, red: ['2', '5'], focus: ['4'], roles: newSibling, debt: true,
  },
  {
    part: 'C', title: '情况 4：把父色交给 4', motion: 'recolor',
    text: '4 继承旧父 2 的红色；2 和远侄 5 都染黑。这是旋转前的配色，x 的 +1 还在。',
    tree: rightRotated, red: ['4'], focus: ['2', '4', '5'], roles: newSibling, debt: true,
  },
  {
    part: 'C', title: '左旋 2，撤下 +1', motion: 'rotate-left',
    text: '左旋后，7 的左边接 4R，4 的两个孩子是 2B 和 5B。通向原 x 位的路径多经过一个黑色的 2，这时才撤下 +1。',
    tree: leftRotated, red: ['4'], focus: ['2'], roles: { '4': '局部根', x: '原 x 位' }, debt: false,
  },
];
