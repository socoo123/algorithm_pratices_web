import type { DemoDefinition } from '../DemoPlayer';
import './kmpFallback.css';

const text = 'abababacaba', pattern = 'ababaca';
const current = 5; // T[6], in zero-based drawing coordinates. It never moves in this example.
const steps = [
  { part: 'A', title: '前五格已经匹配', text: 'T[1..5] 与 P[1..5] 都是 ababa，q = 5。粗框是本轮要读的 T[6]，还不计入已读字符。', q: 5, shift: 0, read: 5, compare: '' },
  { part: 'B', title: '比较 b 与 c：失配', text: '文本第六格是 b，模式第六格是 c。比较失败，q 仍是 5；既不消费 b，也不重读前五格。', q: 5, shift: 0, read: 5, compare: '≠' },
  { part: 'C', title: '只移模式，保留 aba', text: '取 π[5] = 3，模式右移两格，让 P[1..3] 对齐 T[3..5]。这三格已经相等；粗框里的 b 仍未消费。', q: 3, shift: 2, read: 5, compare: '' },
  { part: 'D', title: '同一个 b，这时才消费', text: '现在 T[6] 对着 P[4]，两格都是 b。把它计入已读前缀，q 从 3 增到 4；下一个才是 T[7]。', q: 4, shift: 2, read: 6, compare: '=' },
] as const;

const demo: DemoDefinition = {
  id: 'kmp-fallback', figure: '图 32-B', title: '失配后，第六格的 b 去哪里？', legend: '粗框 · 当前字符　底线 · 已匹配',
  steps, phases: ['已读五格', '跟踪第六格', '已读六格'],
  transitionMs: to => to === 2 ? 1600 : 850,
  createDrawing(canvas, ctx) {
    let w = 0, h = 0, pitch = 0, left = 0, tileH = 0;
    let font = '', fg = '', muted = '', accent = '', soft = '', surface = '';
    function measure() {
      ({ width: w, height: h } = canvas.getBoundingClientRect());
      if (!w || !h) return;
      const bw = Math.round(w * devicePixelRatio), bh = Math.round(h * devicePixelRatio);
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;
      ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
      pitch = Math.min(51, (w - 8) / text.length);
      left = (w - pitch * text.length) / 2;
      tileH = Math.min(39, pitch + 5);
      const style = getComputedStyle(canvas);
      const color = (token: string) => style.getPropertyValue(token).trim();
      fg = color('--theme-fg'); muted = color('--ui-muted'); accent = color('--ui-accent');
      soft = color('--ui-accent-soft'); surface = color('--ui-surface'); font = style.fontFamily;
    }
    const x = (slot: number) => left + pitch * (slot + .5);
    function label(s: string, cx: number, cy: number, size: number, color: string, bold = false, align: CanvasTextAlign = 'center') {
      ctx.font = `${bold ? 650 : 500} ${size}px ${font}`;
      ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, cx, cy);
    }
    function tile(char: string, slot: number, cy: number, focus: boolean) {
      const cx = x(slot), width = pitch - 2.5;
      ctx.beginPath(); ctx.roundRect(cx - width / 2, cy - tileH / 2, width, tileH, 2);
      ctx.fillStyle = focus ? soft : surface; ctx.fill();
      ctx.strokeStyle = focus ? accent : muted; ctx.lineWidth = focus ? 2.4 : 1; ctx.stroke();
      label(char, cx, cy - 1, pitch < 32 ? 18 : 23, focus ? accent : fg, focus);
    }
    function underline(slot: number, length: number, y: number) {
      const start = left + pitch * slot + 2, end = left + pitch * (slot + length) - 2;
      ctx.strokeStyle = accent; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(start, y - 3); ctx.lineTo(start, y); ctx.lineTo(end, y); ctx.lineTo(end, y - 3); ctx.stroke();
    }
    function draw(position: number) {
      if (!w || !h) return;
      const k = Math.floor(position), a = steps[k], b = steps[Math.min(k + 1, steps.length - 1)];
      const time = position - k, t = time * time * (3 - 2 * time);
      const shifting = time > 0 && a.shift !== b.shift, consuming = time > 0 && a.read !== b.read;
      const shift = a.shift + (b.shift - a.shift) * t;
      const common = shifting ? b.q : consuming ? a.q + t : a.q;
      const relation = shifting ? '' : time > 0 ? b.compare : a.compare;
      const small = w < 380 ? 13 : 15, textY = h * .30, patternY = h * .67, middle = (textY + patternY) / 2;
      const axis = x(current), right = w - left;
      ctx.clearRect(0, 0, w, h); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      label('文本 T', left, h * .055, small + 1, fg, true, 'left');
      label(`已读 ${a.read} 格`, right, h * .055, small, muted, false, 'right');
      for (let i = 0; i < text.length; i++) {
        label(String(i + 1), x(i), h * .16, small, i === current ? accent : muted, i === current);
        tile(text[i], i, textY, i === current);
      }
      // The retained text suffix stays put while the same indexed P cells slide under it.
      underline(shifting ? b.shift : a.shift, common, textY + tileH / 2 + 5);
      const textBottom = textY + tileH / 2 + 8, patternTop = patternY - tileH / 2 - 4;
      ctx.strokeStyle = muted; ctx.lineWidth = 1.2; ctx.setLineDash([2, 4]); ctx.beginPath();
      ctx.moveTo(axis, textBottom); ctx.lineTo(axis, relation ? middle - 11 : patternTop);
      if (relation) { ctx.moveTo(axis, middle + 11); ctx.lineTo(axis, patternTop); }
      ctx.stroke(); ctx.setLineDash([]);
      if (relation) label(relation, axis, middle, 22, accent, true);
      label('模式 P', left, middle, small + 1, fg, true, 'left');
      for (let j = 0; j < pattern.length; j++) {
        tile(pattern[j], j + shift, patternY, !shifting && position > 0 && j === current - a.shift);
      }
      underline(shift, common, patternY + tileH / 2 + 5);
      const evolving = shifting || consuming;
      label(`q = ${evolving ? `${a.q} → ${b.q}` : a.q}`, left, h * .89, small + 3, fg, true, 'left');
      label(shifting ? '位移 0 → 2' : `位移 ${a.shift}`, right, h * .89, small, muted, false, 'right');
    }
    return { measure, draw };
  },
};
export default demo;
