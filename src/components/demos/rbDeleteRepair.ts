import type { DemoDefinition } from '../DemoPlayer';
import { repairDrawing } from '../rbDeleteCanvas';
import { steps } from '../rbDeleteSteps';

export default {
  id: 'rb-delete-repair',
  figure: '图 13-D',
  title: '删除黑叶 1 的两次旋转',
  legend: 'R 红　B 黑',
  phases: ['删前', '修复中', '已修复'],
  transitionMs: (step) => steps[step].motion.startsWith('rotate-') ? 1250 : 820,
  steps,
  createDrawing: repairDrawing,
} satisfies DemoDefinition;
