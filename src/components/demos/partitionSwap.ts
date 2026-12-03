import './partitionSwap.css';

// This input has distinct keys, so a key identifies its record even while its slot changes.
const input = [2, 8, 7, 1, 3, 5, 6, 4] as const;
type Key = typeof input[number];
type Slots = Readonly<Record<Key, number>>;
const start = Object.fromEntries(input.map((key, index) => [key, index])) as Slots;
function swap(slots: Slots, a: Key, b: Key): Slots {
  return { ...slots, [a]: slots[b], [b]: slots[a] };
}
const first = swap(start, 1, 8), second = swap(first, 3, 7), result = swap(second, 4, 8);
const pivot = 4, r = input.length - 1;

type Bounds = readonly [i: number, j: number];
const round1: Bounds = [0, 3], round3: Bounds = [1, 4];
const round5: Bounds = [2, 5], round6: Bounds = [2, 6], exhausted: Bounds = [2, 7];

// The braces describe a loop head, not a speculative classification half-way through an exchange.
function step(part: string, title: string, text: string, slots: Slots, head: Bounds, focus: readonly Key[], i = head[0]) {
  return { part, title, text, slots, head, focus, i, j: head[1] };
}
const steps = [
  step('A', '扫描到 1', '从下标 3 接着看。2 已进低区，8、7 在高区；j 指向的 1 不大于末端主元 4，要收进低区。', start, round1, [1]),
  step('A', '先让 i 从 0 到 1', '更新中。i 指向原高区首格的 8，只是选好了落点，1 还在下标 3。j 和八个元素都没动。', start, round1, [1, 8], 1),
  step('A', '交换 1 和 8，j 不动', '更新中。1 走上方，从下标 3 到 1；8 走下方，从 1 到 3。中间的 7 没动，2 和主元 4 也没动。', first, round1, [1, 8], 1),
  step('A', '再让 j 从 3 到 4', '回到循环头。低区由 [2] 变成 [2,1]；高区由 [8,7] 变成 [7,8]，仍是两格。j 现在指向 3。', first, round3, [3]),
  step('B', '3 也要进低区', '3 ≤ 4。先把 i 推到下标 2，选中那里的 7；j 仍在 4，主元仍在 7。', first, round3, [3, 7], 2),
  step('B', '交换 3 和 7', '更新中。3 从下标 4 到 2，7 从 2 到 4，8 留在下标 3。j 还没有前进。', second, round3, [3, 7], 2),
  step('B', '推进 j，检查 5', 'j 到下标 5，高区现在是 [8,7]。5 大于主元 4，不交换，也不增加 i。', second, round5, [5]),
  step('B', '跳过 5，再检查 6', 'j 前进一格，5 并入高区。6 也大于 4，仍然只需推进 j。', second, round6, [6]),
  step('C', '未知区已空，主元还没归位', 'j 到 7，扫描结束，不再比较 A[j]。低区止于 i = 2；要把末端主元 4 与下标 i + 1 = 3 的 8 交换。', second, exhausted, [4, 8]),
  step('C', '4 与 8 换位，返回 q = 3', '得到 2 1 3 │ 4 │ 7 5 6 8。只有主元 4 已到最终位置；它的左侧都 ≤ 4，右侧都 > 4，两侧内部不保证有序。', result, exhausted, [4]),
];

function createDrawing(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  let w = 0, h = 0, pitch = 0, tileW = 0, tileH = 0, y = 0, lift = 0;
  let fg = '', muted = '', accent = '', surface = '', border = '', soft = '', font = '';
  function measure() {
    ({ width: w, height: h } = canvas.getBoundingClientRect());
    if (!w || !h) return;
    const bw = Math.round(w * devicePixelRatio), bh = Math.round(h * devicePixelRatio);
    if (canvas.width !== bw) canvas.width = bw;
    if (canvas.height !== bh) canvas.height = bh;
    ctx.setTransform(bw / w, 0, 0, bh / h, 0, 0);
    pitch = (w - 8) / input.length;
    tileW = Math.min(55, pitch * .79);
    tileH = Math.min(48, 24 + pitch * .25);
    y = h * .55;
    lift = h * .2;
    const style = getComputedStyle(canvas);
    const color = (name: string) => style.getPropertyValue(name).trim();
    fg = color('--theme-fg'); muted = color('--ui-muted'); accent = color('--ui-accent');
    border = color('--theme-border'); surface = color('--ui-surface'); soft = color('--ui-accent-soft');
    font = style.fontFamily;
  }
  const x = (slot: number) => 4 + (slot + .5) * pitch;
  const narrow = () => w < 410;
  function text(value: string, cx: number, cy: number, size: number, color: string, weight = 500, align: CanvasTextAlign = 'center') {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.fillText(value, cx, cy);
  }
  function box(cx: number, cy: number, width: number, height: number) {
    ctx.beginPath();
    ctx.roundRect(cx - width / 2, cy - height / 2, width, height, 3);
  }
  function pointer(name: string, at: number) {
    const cx = x(at), base = h * .26;
    ctx.beginPath(); ctx.moveTo(cx, base - 13); ctx.lineTo(cx - 3.5, base - 8); ctx.lineTo(cx + 3.5, base - 8); ctx.closePath();
    ctx.fillStyle = accent; ctx.fill();
    text(name, cx, base, 15, accent, 680);
  }
  function brace(a: number, b: number, label: string, detail: string, dashed = false) {
    if (a > b) return;
    const left = x(a) - pitch / 2 + 2, right = x(b) + pitch / 2 - 2, base = h * .87;
    ctx.strokeStyle = muted; ctx.lineWidth = 1.4; ctx.setLineDash(dashed ? [3, 3] : []);
    ctx.beginPath(); ctx.moveTo(left, base - 6); ctx.lineTo(left, base); ctx.lineTo(right, base); ctx.lineTo(right, base - 6); ctx.stroke(); ctx.setLineDash([]);
    const size = narrow() ? 13 : 15;
    ctx.font = `550 ${size}px ${font}`;
    const full = `${label} ${detail}`;
    text(ctx.measureText(full).width + 5 <= right - left ? full : label, (left + right) / 2, base + 15, size, fg, 550);
  }
  function draw(position: number, forward: boolean) {
    if (!w || !h) return;
    const index = Math.floor(position), a = steps[index], b = steps[Math.min(index + 1, steps.length - 1)];
    const time = position - index, t = time * time * (3 - 2 * time);
    const done = a.slots === result;
    const updating = !done && (time !== 0 || a.i !== a.head[0]);
    const focus = time && forward && a.slots === b.slots ? b.focus : a.focus;
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const top = h * .065, small = narrow() ? 13 : 15;
    const iLabel = time && a.i !== b.i ? `${a.i}→${b.i}` : a.i;
    const jLabel = time && a.j !== b.j ? `${a.j}→${b.j}` : a.j;
    text(done ? `q = ${result[pivot]}` : `i = ${iLabel}   j = ${jLabel}`, 4, top, small + 1, fg, 650, 'left');
    text(done ? '主元已归位' : updating ? '更新中 · 括线标轮初' : a.j === r ? '扫描结束' : '循环头', w - 4, top, small, updating ? accent : muted, 550, 'right');
    for (let k = 0; k <= r; ++k) {
      text(`[${k}]`, x(k), h * .16, small, muted);
      box(x(k), y, tileW, tileH); ctx.strokeStyle = border; ctx.lineWidth = 1; ctx.stroke();
    }
    if (done) pointer('q', result[pivot]);
    else {
      pointer('i', a.i + (b.i - a.i) * t);
      pointer('j', a.j + (b.j - a.j) * t);
    }
    if (time && a.slots !== b.slots) {
      ctx.strokeStyle = accent; ctx.lineWidth = 1.4; ctx.setLineDash([3, 5]);
      for (const key of input) {
        const from = a.slots[key], to = b.slots[key];
        if (from === to) continue;
        ctx.beginPath(); ctx.moveTo(x(from), y);
        ctx.quadraticCurveTo(x((from + to) / 2), y + Math.sign(to - from) * 2 * lift, x(to), y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    for (const key of input) {
      const from = a.slots[key], delta = b.slots[key] - from;
      const cx = x(from + delta * t), cy = y + Math.sign(delta) * 4 * t * (1 - t) * lift;
      const current = focus.includes(key);
      box(cx, cy, tileW, tileH);
      ctx.fillStyle = current ? soft : surface; ctx.fill();
      ctx.strokeStyle = current ? accent : muted; ctx.lineWidth = current ? 2.5 : 1.2; ctx.stroke();
      if (key === pivot) {
        box(cx, cy, tileW - 6, tileH - 6); ctx.lineWidth = 1; ctx.stroke();
      }
      text(String(key), cx, cy, narrow() ? 19 : 25, current ? accent : fg, current || key === pivot ? 700 : 560);
    }
    if (done) {
      const q = result[pivot];
      brace(0, q - 1, '低区', '≤ 4'); brace(q, q, '主元', '4'); brace(q + 1, r, '高区', '> 4');
    } else {
      const [i, j] = a.head;
      brace(0, i, '低区', `${i + 1} 格`);
      brace(i + 1, j - 1, '高区', `${j - i - 1} 格`);
      brace(j, r - 1, '未查', `${r - j} 格`, true);
      brace(r, r, '主元', '4');
    }
  }
  return { measure, draw };
}

export default {
  id: 'partition-swap', figure: '图 7-A', title: '1 换进低区，8 去哪里？', legend: '低 ≤ 4　高 > 4',
  steps, createDrawing,
  transitionMs: (to: number) => steps[to].slots === steps[to - 1].slots ? 660 : 1250,
};
