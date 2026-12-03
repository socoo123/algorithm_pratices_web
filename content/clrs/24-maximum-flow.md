# 第二十四章：最大流（Maximum Flow）

Lucky Puck 公司每天能从温哥华工厂向温尼伯仓库运多少箱冰球？这不是求最快的路线。卡车可以分头走，目标是**稳定运行时每天到货的总箱数**。有时要提高这个数，反而得让某条线路**少运**一些。为什么减去一段旧流量有用？又怎样证明已经运到了极限？

按原书顺序读：**24.1 流网络**（第 671–676 页）定义什么样的运输计划可行；**24.2 Ford–Fulkerson 方法**（第 676–693 页）在残量网络上改进计划，用割证明最优，并用 BFS 保证增广轮数；**24.3 最大二分匹配**（第 693–697 页）把「一人只能领一项任务」变成容量约束。下文用 `n = |V|`、`m = |E|` 表示原图顶点数、边数，用 F 表示最大流值。

[播放撤流动画：走 v₂ → v₃，为什么总到货反而增加？](#residual-cancellation) · [直接看录屏（MP4）](media/24-residual-cancellation.mp4)

---

## 24.1 流网络：把一张运输计划读成一个流

**输入**是有向图 `G = (V, E)`、不同的源点 s 和汇点 t，以及每条边的非负容量 `c(u,v)`。容量是速率上限，不是长度、当前载货量或必须完成的订单。原书约定无自环、无反平行边：有 `u → v` 就没有原边 `v → u`。非边的容量规定为 0。为简化分析，假设每个顶点都位于某条 s 到 t 的路径上，所以除 s 外每点至少有一条入边，`m ≥ n−1`。

**输出**是流值最大的可行流 f，即一份为每条边指定实际速率的计划，必须同时满足：

- **容量约束**：所有有序点对都满足 `0 ≤ f(u,v) ≤ c(u,v)`，特别是非边的流必为 0。
- **流守恒**：除 s、t 外，每个城市 u 的总流入等于总流出。少出的货会越堆越多，多出的货不知从何而来，两者都不是稳态。

流值 `|f| = Σᵥ f(s,v) − Σᵥ f(v,s)` 是源点**净**流出，也等于汇点净流入；两处相等是把所有中间点的守恒式加起来的结果。不能把全网各段货量相加：一箱货换三趟车仍然只到货一次。若有边进入源点，其流量必须扣除；`|f|` 这里也不是取绝对值。

![九条运输线路的流量/容量：源点发出 11 和 8，汇点收到 15 和 4](/clrs/figures/24-shipping-flow.svg)

图 1 · 原书图 24.1(b) 的可行流。`11/16` 读作「每天实际运 11 箱，最多运 16 箱」，不是除法。核对 v₂：流入 `8 + 4 = 12`，流出 `1 + 11 = 12`；核对 v₃：流入 `12 + 7 = 19`，流出 `4 + 15 = 19`。源、汇各算一次得到 `11 + 8 = 15 + 4 = 19`。可行不等于最优。

### 把现实中的网络改写成书中的输入

**两个方向都有车怎么办？** 图 1 已有 `v₂ → v₁`，容量 4。如果另租一条容量 10 的 `v₁ → v₂` 线路，就出现两条反平行**原边**。按原书图 24.2，把新线路改为 `v₁ → x → v₂`，两段容量都设为 10，保留原来的 `v₂ → v₁`。从旧网络送 k 箱，在两段上各送 k 箱；反过来，x 只有这一进一出，守恒强迫两段流量相等，合并即可。新旧可行流值完全相同。后面为**撤销旧流**出现的反方向箭头不需要这样拆。

**多厂多仓**（图 24.3）：加超源 s，向每个工厂连一条边；每个仓库向超汇 t 连一条边。若允许自由分配产量和收货量，新边容量取 ∞；原边容量有限时，取原边容量总和也足够。新边的流量就是相应工厂净发出或仓库净收到的量，故最优总量不变。若每厂必须供给指定数量、每仓必须消费指定数量，且两边总量相等，则把新边容量设为各自配额；只有最大流达到配额总和才算履约。

**限制城市本身的吞吐量**（习题 24.1-7）：把点 v 拆成 `v_in → v_out`，容量为其上限；原入边接前者，原出边从后者出发。这样每一单位过境流都必须走这条边。若每个点都拆，得到 `2n` 个点、`m+n` 条边；限制源汇时，新源取 `s_in`、新汇取 `t_out`。

---

## 24.2 Ford–Fulkerson：寻找能增加净到货量的改动

`FORD-FULKERSON-METHOD` 从零流开始，反复在残量网络中找增广路径，直到找不到。它叫**方法**，因为没有指定选哪条路。先弄清「路径」所在的是哪张图，再谈找路策略。

### 残量边记录可做的改动，而不是另一条运输线路

对原边 `u → v`，当前运 f，最多运 c。有两个独立的问题：还能增加多少？最多能撤回多少？

| 在残量网络询问 `u → v` | 容许的改动 | 残量容量 `c_f(u,v)` |
|---|---|---|
| 原图有 `u → v` | 增加这条原边的流量 | `c(u,v) − f(u,v)` |
| 原图有 `v → u` | 减少这条反向原边的流量 | `f(v,u)` |
| 两条原边都没有 | 无法直接调整 | 0 |

三行互斥，靠的是**原图**不含反平行边。残量网络 `G_f` 和原图顶点相同，但只保留 `c_f > 0` 的方向。原边空载时不能退，满载时不能加，容量为 0 的边两向都走不通；若 `0 < f < c`，同一条原边就产生**两条反平行残量边**，全网最多有 `2m` 条。实现可以保留残量为 0 的记录，但搜索不能走它们。

[沿图 1 的增广路走一遍：走 v₂ → v₃ 是撤哪条原边几箱，另外哪两条边要变？](#residual-cancellation)

<!-- clrs-demo:residual-cancellation -->

![原边 v₃ 到 v₂ 载流 4/9：残量中 v₃ 到 v₂ 可再加 5，虚线反向 v₂ 到 v₃ 可撤回 4](/clrs/figures/24-residual-cancellation.svg)

图 2 · 只放大图 1 的 `v₃ → v₂`。细实线表示沿原方向可再加 5，虚线表示沿反方向最多撤回 4。沿虚线走 4 的结果是把这条原边改为 `0/9`，**不是**另派卡车从 v₂ 运到 v₃。作为对照，图 1 的 `s → v₁` 为 `11/16`，它的正、反向残量分别为 5、11。

1. **从 19 箱出发。** 走残量路 `s → v₂ ⇢ v₃ → t`，三段分别可走 5、4、5 箱，所以最多增广 4 箱。中段虚线记的是撤回，不是原边。
2. **途中核账。** 若已增广 q 箱，三条原边 `s → v₂`、`v₃ → v₂`、`v₃ → t` 分别运 `8+q`、`4−q`、`15+q`，其余六条不变。取 `q=2`，三条运 10、2、17 箱；中间原边正向还能加 7、反向还能撤 2，源、汇的总量都是 21。
3. **撤满 4 箱。** 中间原边变为 `0/9`，正向可加 9、反向可撤 0，残量路在此断开。首尾两条原边变为 `12/13`、`19/20`，净到货 `19+4=23`。

<!-- /clrs-demo -->

### 增广：为什么一条原边少运，总量却增加？

**增广路径** p 是 `G_f` 中从 s 到 t 的简单路径。沿整条路做同样大小的改动，否则中间点就不能保持收支平衡。能同时调整的最大流量是**瓶颈** `Δ = min{c_f(u,v) : (u,v) 在 p 上}`。每条残量边都为正，所以 `Δ > 0`。

从图 1 的 19 出发，选 `s → v₂ → v₃ → t`：

| 残量路径的一步 | 走前可用 | 对应原边的实际流量变化 |
|---|---:|---|
| `s → v₂` | `13−8 = 5` | `s → v₂`：8 → 12 |
| `v₂ → v₃`（撤销） | `4` | `v₃ → v₂`：4 → 0 |
| `v₃ → t` | `20−15 = 5` | `v₃ → t`：15 → 19 |

瓶颈是 `min(5,4,5) = 4`。v₂ 多收源点 4 箱，却少收 v₃ 的 4 箱，自己的出货计划不用变；v₃ 则把不再发往 v₂ 的 4 箱改发仓库。净到货从 19 增到 23。这是原书图 24.4 的一步，**起点是给定可行流**，不是从零开始的第一轮。

更一般地（引理 24.1–24.2、推论 24.3），设 g 是残量网络中的流。对每条**原边**定义新流 `f′(u,v) = f(u,v) + g(u,v) − g(v,u)`，非边上仍为 0。可加的量不超过 `c−f`，可退的量不超过 f，故新流仍在 `[0,c]` 内。在一个顶点看净流出，减少一条入边和增加一条出边效果相同，所以新流的净流出等于 f 与 g 各自净流出之和。在中间点这是 `0+0`；在源点便有 `|f′| = |f| + |g|`。特别地，在 p 上各送 Δ、其余送 0 就构成值为 Δ 的残量流：中间点一进一出，**总流值**严格增加，而非每条原边都增加。

### 割：给「再也运不动」一张可核算的证明

s–t 割 `(S,T)` 把所有点分成不相交两组，`s ∈ S`、`t ∈ T`。与第 21 章无向图的割不同，这里方向决定记账方式：

- **跨割净流量** = 所有 S→T 原边流量之和 **减去** 所有 T→S 原边流量之和。
- **割容量** = 所有 S→T 原边**容量**之和，反方向容量既不加也不减。最小割是容量最小的 s–t 割。

图 1 取 `S = {s,v₁,v₂}`，`T = {v₃,v₄,t}`（图 24.5）。前向跨割的是 `v₁ → v₃`、`v₂ → v₄`，反向跨割的是 `v₃ → v₂`。所以净流量为 `12 + 11 − 4 = 19`，而容量为 `12 + 14 = 26`。26 只是一条上界，不能说最大值就是 26。

**为什么切在哪里都不会改变净流量？** 对 S 内每个点求「出−入」再相加。S 内部的每条边出现一正一负，相互抵消，余下的正是跨割净流量；而 S 内除 s 外各点守恒，所以和又等于 `|f|`（引理 24.4）。丢掉被减去的非负回流，再把前向流量换成容量，只会使数值变大。于是**任何可行流值 ≤ 任何割容量**（推论 24.5）。

**最大流最小割定理 24.6** 把三个条件连在一起：

1. f 已经是最大流；
2. 在 `G_f` 中从 s 到不了 t；
3. 存在一个割，容量恰等于 `|f|`。

**1 ⇒ 2**：有增广路就能增加正数 Δ，与最大矛盾。**2 ⇒ 3** 是关键构造：令 S 为残量网络中从 s 可达的所有点，t 不在 S。任何 S→T 原边必已满载，否则它还有正向残量，能把对面点纳入 S。任何 T→S 原边必为零流，否则它的反向残量也能从 S 走到 T。因此割上的净流量恰等于容量。**3 ⇒ 1**：有了同值的上界，任何可行流都不可能更大，该割同时也是最小割。

回到增广后的 23：从 s 还可以到 `v₁、v₂、v₄`，到不了 v₃、t。割向外的三条原边容量之和为 `c(v₁,v₃) + c(v₄,v₃) + c(v₄,t) = 12+7+4 = 23`；唯一反向跨割的原边 `v₃ → v₂` 现在运 0。**一份可行流和一个同值割**就足以独立检查最优性，不需要相信找路过程。

### 方法何时停？停下来为何正确？这是两个问题

```text
FORD-FULKERSON(G, s, t)
    对每条原边 (u,v)，置 f(u,v) = 0
    while 残量网络中有一条从 s 到 t 的简单路径 p
        Δ = p 上各残量容量的最小值
        for p 上的每条残量边 (u,v)
            if (u,v) 是原边
                f(u,v) = f(u,v) + Δ
            else
                f(v,u) = f(v,u) − Δ
    return f
```

循环不变式是「f 可行」，终止判据是「**正残量**下 t 不可达」，不是「源点出边都满了」。定理保证**若停则最优**，但流值严格增加本身不保证有限步终止：

| 容量与策略 | 为何会停／可能不停 |
|---|---|
| 整数容量，任意选路，从零流开始 | 当前流、残量、瓶颈都保持整数，每次至少加 1，至多成功 F 次。邻接表 BFS/DFS 找一条路需 `O(n+m)`，在书的网络假设下是 `O(m)`。常写 `O(mF)`；计入初始化和最后一次失败搜索为 `O(m(F+1))` |
| 有理容量，任意选路，精确运算 | 乘共同分母 D 后化为整数问题，次数受放大后的 `DF` 约束；这不是关于输入位数的多项式保证 |
| 含无理容量，任意选路 | 存在网络和选路序列使增广永不终止，甚至极限流值也小于 F。不能拿整数的「至少加 1」论证来用 |

图 24.7 把伪多项式代价看得很清楚：`s → u → t` 和 `s → v → t` 的四条边容量均为 `10⁶`，另有 `u → v` 容量 1。若第一轮走 `s → u → v → t`，第二轮走 `s → v → u → t` 撤销中间的 1，外围四条边各多运 1，中间边又回到零。按这个选择反复来回，需要 **2,000,000 次**增广。直接走两条两段路径，每次却能运 1,000,000，只需两次。这不是正确性差异，而是**选路规则**的差异。

### Edmonds–Karp：每次都选边数最少的增广路径

用第 20 章的 BFS 搜索 `G_f`。这里每条残量边长度都是 1，容量只决定能不能走、一次能调多少。BFS 既不最大化瓶颈，也不按运输里程找最短路。回到图 1 的九条原边，这次**从零流开始**。按代码的邻接顺序，得到以下过程（习题 24.2-3）：

| 轮次 | BFS 找到的路径 | 走前各段残量 | 本轮后流值 |
|---|---|---|---:|
| 1 | `s → v₁ → v₃ → t` | `16, 12, 20` | 12 |
| 2 | `s → v₂ → v₄ → t` | `13, 14, 4` | 16 |
| 3 | `s → v₂ → v₄ → v₃ → t` | `9, 10, 7, 8` | 23 |
| 4 | t 不可达，`S = {s,v₁,v₂,v₄}` | 无 | 23 |

这里三轮恰好没走反向边，不能因此删掉它们。与图 24.4 的结果相比，两份最优计划甚至在 `v₂ → v₁` 上分别运 0 和 1；**最大流值唯一，分配未必唯一**。

**为什么 BFS 不受容量大小摆布？** 设 `d(v)` 是当前残量网络从 s 到 v 的最少边数，不可达为 ∞。沿最短增广路径，每走一条边，层数恰加 1。

1. **距离不会下降**（引理 24.7）。增广后仍在的旧边 `x → y` 满足旧层数 `d(y) ≤ d(x)+1`。若是新出现的边 `x → y`，刚才必沿 `y → x` 增广，故旧层数 `d(y) = d(x)−1`，它也满足同一不等式。新边的两端原本都可达。沿**新**网络从 s 起的任意 k 步路径，逐边套用可得终点的**旧**距离不超过 k。所以新最短路不可能比旧最短路更短。
2. **每个方向只能反复成为瓶颈有限次**（定理 24.8）。若 `u → v` 是关键边，残量等于本轮 Δ，它会被用尽而消失。此时 `d(v)=d(u)+1`。想再出现，某轮必须沿 `v → u` 增广，那时 `d新(u)=d新(v)+1 ≥ d旧(v)+1 = d旧(u)+2`。而关键边起点在简单 s–t 路上，层数最多 `n−2`。故每个方向至多 `O(n)` 次成为关键边；总共至多 `2m` 个方向，每轮至少耗尽一个方向，合计 `O(nm)` 次增广。

每轮用邻接表 BFS 并回溯路径，在书的假设下耗时 `O(m)`，总时间 **`O(nm²)`**，不保存轨迹时工作空间 **`O(n+m)`**。这个按图规模计次的界不要求容量为整数（假设比较和加减精确、按常数时间计）；附后的整数实现不靠浮点近似判断残量。

---

## 24.3 最大二分匹配：从「运几箱」到「选哪几对」

无向二分图的顶点分为不相交的 L、R，两端分属不同侧的边表示可配对。**匹配** M 是没有公共端点的一组边；被选中边覆盖的点称为已匹配，其余是未匹配。**最大**匹配要求边数最多，不只是「不能原地再加一条」的**极大**匹配。把 L 看成机器、R 看成任务，每台机器至多领一项任务，每项也至多被领一次。

像原书图 24.8(c) 那样建立四层：加 s、t，对所有左点加 `s → u`，把候选边定向为 `u → v`，对所有右点加 `v → t`。**每条边容量都是 1**。特别是首尾两层的容量不可省，否则同一台机器或同一项任务可能被计数多次。

[播放匹配翻转：两条撤旧边通向哪个自由点？](#unit-matching) · [直接看录屏（MP4）](media/24-unit-matching.mp4)

<!-- clrs-demo:unit-matching -->

![容量全为 1 的三对三网络：中间实线 u₂ 到 v₁、u₁ 到 v₂、u₃ 到 v₃ 载流 1，虚线候选边载流 0](/clrs/figures/24-unit-matching.svg)

图 3 · 用三个左点、三个右点演示化归（自拟输入）。实线流量 1，虚线流量 0；只读**中间层**的实线，就得到三对匹配。图中特意按搭档而非编号排列顶点。

先配 `u₁–v₁、u₃–v₂`，再从自由的 u₂ 走 `s → u₂ → v₁ → u₁ → v₂ → u₃ → v₃ → t`。向左的两步撤旧，向右的三步加新；一起翻转后才得到图中的三对。

<!-- /clrs-demo -->

**匹配与整数流双向对应**（引理 24.9）。给每个配对 `(u,v)` 安排一条单位流 `s → u → v → t`。配对不重端点，因而不争用首尾边；每一对使流值增加 1。反过来，整数流在单位容量边上只能是 0 或 1。左点只有一条容量 1 的入边，守恒迫使它至多选一条出边；右点同理。因此所有载流 1 的 L→R 边构成匹配。看割 `({s} ∪ L, R ∪ {t})`，净流量恰等于选中的配对数。

**为何可以要求整数流？** 整数性定理 24.10 说：对整数容量，从零流做 Ford–Fulkerson，可得到**每条边上**都为整数的最大流。归纳链是「本轮流量整数 → 正反残量整数 → 瓶颈整数 → 下轮流量仍为整数」。不是说**所有**最优流都必须是整数；例如一台机器可做两项任务，它把 1 单位对半分也是值 1 的最优流，却不是一个配对方案。因此要从一个**整数**最大流提取匹配。两方向合起来得推论 24.11：最大匹配大小等于此网络的最大流值。

**把图 3 倒回开头看一遍。** 左点依次为 u₁、u₂、u₃，邻接顺序为 `u₁: v₁,v₂`、`u₂: v₁`、`u₃: v₂,v₃`。BFS 从零流先选 `u₁–v₁`，再选 `u₃–v₂`。此时空闲 u₂ 和空闲 v₃ 不能直接配对；只看空位会错停在 2。残量中却有

`s → u₂ → v₁ → u₁ → v₂ → u₃ → v₃ → t`。

`v₁ → u₁` 和 `v₂ → u₃` 都是撤销旧配对；翻转整条**交错路**，两条旧边换成三条新边，得到图中的 `u₂–v₁、u₁–v₂、u₃–v₃`。总数只加 1，已经等于左点数，不可能更多。

新图有 `n+2` 个顶点和 `m+n` 条边。匹配数至多 `min(|L|,|R|)`，每次增广恰加 1。书假设原二分图没有孤立点，故 `n ≤ 2m`；每次找路 `O(m)`，用 Ford–Fulkerson 即可得到 **`O(nm)`**。有孤立点时可以先花 `O(n+m)` 去掉，答案不变；直接保留时，每次应按 `O(n+m)` 计。第 25 章的 Hopcroft–Karp 会把一批最短增广路放在同一阶段处理。

---

## 可运行实现：沿残量边更新，沿原边读答案

两种语言使用相同的边顺序：`s=0，v₁=1，v₂=2，v₃=3，v₄=4，t=5`；左右两侧的匹配点则各自从 0 编号。容量为非负整数，Java 假设流值能用 `long` 表示。每次加一条无自环的原边，结成一对互相引用的残量记录；其中一边扣 Δ，**只给它的搭档**加 Δ。这样无论向前还是向后走，代码完全相同。

原边句柄的反向残量恰为该边流量。`augment` 在当前残量上工作，返回**本次新增的流量**和最后失败的 BFS 找到的源侧；预设非零流必须事先满足容量、守恒。若从最大流上再次调用，新增量为 0，不是说原来的最大流值变成了 0。只有要求轨迹时才保存各轮路径。

### Java（17 或以上）

```java
import java.util.*;

public class MaxFlow {
    static class Arc {
        final int to;
        long rem;
        Arc back;
        Arc(int to, long rem) { this.to = to; this.rem = rem; }
    }
    record Step(List<Integer> path, long delta) {}
    record Result(long added, boolean[] sourceSide) {}
    record Pair(int left, int right) {}

    final List<List<Arc>> adj = new ArrayList<>();
    MaxFlow(int n) {
        for (int v = 0; v < n; ++v) adj.add(new ArrayList<>());
    }

    Arc add(int u, int v, long capacity, long flow) {
        Arc e = new Arc(v, capacity - flow), r = new Arc(u, flow);
        e.back = r;
        r.back = e;
        adj.get(u).add(e);
        adj.get(v).add(r);
        return e;  // 这条原边的流量随时可从 e.back.rem 读出
    }

    Result augment(int s, int t, List<Step> trace) {
        int n = adj.size();
        Arc[] via = new Arc[n];
        int[] queue = new int[n];
        long added = 0;
        while (true) {
            Arrays.fill(via, null);
            int head = 0, tail = 0;
            queue[tail++] = s;
            while (head < tail && via[t] == null) {
                int u = queue[head++];
                for (Arc e : adj.get(u)) {
                    if (e.rem > 0 && e.to != s && via[e.to] == null) {
                        via[e.to] = e;  // 记边而非仅记前驱顶点
                        queue[tail++] = e.to;
                    }
                }
            }
            if (via[t] == null) {
                boolean[] side = new boolean[n];
                for (int i = 0; i < tail; ++i) side[queue[i]] = true;
                return new Result(added, side);
            }
            long delta = Long.MAX_VALUE;
            for (int v = t; v != s; v = via[v].back.to)
                delta = Math.min(delta, via[v].rem);
            List<Integer> path = trace == null ? null : new ArrayList<>();
            for (int v = t; v != s; v = via[v].back.to) {
                Arc e = via[v];
                e.rem -= delta;
                e.back.rem += delta;
                if (path != null) path.add(v);
            }
            if (path != null) {
                path.add(s);
                Collections.reverse(path);
                trace.add(new Step(path, delta));
            }
            added += delta;
        }
    }

    static List<Pair> matching(int left, int right, List<Pair> edges) {
        int s = 0, t = left + right + 1;
        MaxFlow g = new MaxFlow(t + 1);
        for (int i = 0; i < left; ++i) g.add(s, 1 + i, 1, 0);
        List<Arc> middle = new ArrayList<>();
        for (Pair p : edges)
            middle.add(g.add(1 + p.left, 1 + left + p.right, 1, 0));
        for (int j = 0; j < right; ++j) g.add(1 + left + j, t, 1, 0);
        g.augment(s, t, null);
        List<Pair> chosen = new ArrayList<>();
        int k = 0;
        for (Pair p : edges)
            if (middle.get(k++).back.rem == 1) chosen.add(p);
        return chosen;
    }

    public static void main(String[] args) {
        // u, v, 容量, 图 1 中的流量
        int[][] rows = {{0,1,16,11}, {0,2,13,8}, {1,3,12,12},
                        {2,1,4,1}, {2,4,14,11}, {3,2,9,4},
                        {4,3,7,7}, {3,5,20,15}, {4,5,4,4}};
        for (boolean warm : new boolean[]{false, true}) {
            MaxFlow g = new MaxFlow(6);
            List<Arc> original = new ArrayList<>();
            for (int[] r : rows)
                original.add(g.add(r[0], r[1], r[2], warm ? r[3] : 0));
            List<Step> steps = new ArrayList<>();
            Result result = g.augment(0, 5, steps);
            for (Step step : steps)
                System.out.println(step.path + " +" + step.delta);
            System.out.printf("total=%d, v3->v2=%d%n",
                (warm ? 19 : 0) + result.added, original.get(5).back.rem);
        }
        var edges = List.of(new Pair(0,0), new Pair(0,1), new Pair(1,0),
                            new Pair(2,1), new Pair(2,2));
        for (Pair p : matching(3, 3, edges))
            System.out.printf("(%d,%d)%n", p.left, p.right);
    }
}
```

### Python

```python
from collections import deque


class Arc:
    __slots__ = ("to", "rem", "back")

    def __init__(self, to, rem):
        self.to, self.rem = to, rem


class MaxFlow:
    def __init__(self, n):
        self.adj = [[] for _ in range(n)]

    def add(self, u, v, capacity, flow=0):
        e, r = Arc(v, capacity - flow), Arc(u, flow)
        e.back, r.back = r, e
        self.adj[u].append(e)
        self.adj[v].append(r)
        return e

    def augment(self, s, t, trace=None):
        added = 0
        while True:
            via = [None] * len(self.adj)
            q = deque([s])
            while q and via[t] is None:
                u = q.popleft()
                for e in self.adj[u]:
                    if e.rem > 0 and e.to != s and via[e.to] is None:
                        via[e.to] = e
                        q.append(e.to)
            if via[t] is None:
                return added, {v for v, e in enumerate(via) if v == s or e is not None}

            v, delta = t, via[t].rem
            while v != s:
                e = via[v]
                delta = min(delta, e.rem)
                v = e.back.to
            v = t
            path = [] if trace is not None else None
            while v != s:
                e = via[v]
                e.rem -= delta
                e.back.rem += delta
                if path is not None:
                    path.append(v)
                v = e.back.to
            if path is not None:
                path.append(s)
                path.reverse()
                trace.append((path, delta))
            added += delta


def matching(left, right, edges):
    s, t = 0, left + right + 1
    g = MaxFlow(t + 1)
    for i in range(left):
        g.add(s, 1 + i, 1)
    middle = [(i, j, g.add(1 + i, 1 + left + j, 1)) for i, j in edges]
    for j in range(right):
        g.add(1 + left + j, t, 1)
    g.augment(s, t)
    return [(i, j) for i, j, e in middle if e.back.rem == 1]


if __name__ == "__main__":
    rows = [(0,1,16,11), (0,2,13,8), (1,3,12,12),
            (2,1,4,1), (2,4,14,11), (3,2,9,4),
            (4,3,7,7), (3,5,20,15), (4,5,4,4)]
    for warm in (False, True):
        g = MaxFlow(6)
        original = [g.add(u, v, c, f if warm else 0) for u, v, c, f in rows]
        steps = []
        added, side = g.augment(0, 5, steps)
        for path, delta in steps:
            print(f"{path} +{delta}")
        print(f"total={(19 if warm else 0) + added}, v3->v2={original[5].back.rem}")
    for i, j in matching(3, 3, [(0,0), (0,1), (1,0), (2,1), (2,2)]):
        print(f"({i},{j})")
```

两段程序的输出相同。第二次建图从 19 开始，沿反向边抵消 4；末三行是图 3 配对的 0-based 编号：

```text
[0, 1, 3, 5] +12
[0, 2, 4, 5] +4
[0, 2, 4, 3, 5] +7
total=23, v3->v2=0
[0, 2, 3, 5] +4
total=23, v3->v2=0
(0,1)
(1,0)
(2,2)
```

---

## 读完再试：用反例检查建模

- **换一个割（24.2-2）**：在图 1 中取 `S = {s,v₂,v₄}`，先自己列出跨割边。净流量是 `11+1+7+4−4 = 19`；容量是 `16+4+7+4 = 31`。割变了，净流量没变。
- **找出原书图 24.6 中真正发生撤销的一轮（24.2-4）**：图 24.6(c) 走 `s → v₁ → v₂ → v₃ → t`，瓶颈 4；`v₁ → v₂` 撤销原边 `v₂ → v₁` 上的 4，`v₂ → v₃` 同时撤销原边 `v₃ → v₂` 上的 4。这与图 24.4 从给定的 19 继续增广不同。两种执行最后都有同一个容量 23 的割证书。
- **交错增广路能有多长？（24.3-3）** 去掉 s、t，剩余顶点按左、右交替，以左点开始、右点结束，故左右用到的点数相同。路径不重复顶点；若两侧分别有 p、q 个点，整条路最多 `2 min(p,q)+1` 条边。图 3 最后一轮恰好用了 7 条。
- **限制边，还是限制点？（24.1-6、24-1）** 两个孩子可在路口相遇但不能共用街段，限制的是**边**：无向街段可先建两个方向的单位边，有对向流时先成对抵消，再分解成两条不共边的路径；要符合书的原图定义时先做拆边。网格逃生则要求**点**不重用：拆每个格点，内部边容量 1；超源连每个起点，边界点连超汇，也各容量 1。最大流等于起点数才是所有人都能逃出。
- **DAG 的最小路径覆盖（24-2）**：为每点造左右各一份，把原边 `i → j` 变成候选配对 `i左–j右`。每选一对就接起两段路径，每个点至多有一个前驱、一个后继；无环保证不会接成回路。因此最少路径条数为 `n − 最大匹配数`，孤点算一条长度为 0 的路径。在有环图上最后的计数理由不再成立。
- **最大净收益（24-3）**：原书让「选中」的专家类别和工作落在 T 侧。`s → 专家` 容量是聘金，`工作 → t` 容量是收入，必要的 `专家 → 工作` 容量为 ∞（可取大于总收入的整数）。选工作却没聘必要专家就会切到大容量边；否则割价恰为「聘金 + 没接到的收入」。最大净收益 = 全部收入 − 最小割容量。
- **整数最大流的局部更新（24-4）**：一条边容量加 1，原流仍合法，任何割容量最多增加 1，所以最多再增广一次。若满载边 `u → v` 减容 1，先在残量网络中避开该边，尝试从 u 绕行到 v。绕得过就把这 1 单位改走绕行路径，原流值不变。绕不过，该边不在正流环上（环上其余边的反向本可用于绕行），可在原正流图中找一条经过它的 s–t 路，沿整条路撤回 1。此时若能保住旧值，两流之差本应提供上述绕行，故新值恰少 1。各次搜索只需 `O(n+m)`；未满载的整数边减容 1 不影响原流。
- **选路还可以怎样改？（24-5、24-6）** 容量缩放对正整数最大容量 C 从不超过 C 的最大 2 的幂 K 开始，只走残量至少 K 的边，直到找不到路再将 K 减半。上一尺度结束时可达集给出剩余差距 `O(Km)` 的割界，所以本尺度只需 `O(m)` 次成功增广；总时间 `O(m²(1+lg C))`。最宽路则每次最大化瓶颈，不是最小化边数；用「取最小沿边延伸、取最大择路」改造 Dijkstra 即可找路。剩余差距为 D 时，可把一份最优补流去环并分解成至多 m 条路径（先抵消同一原边上方向相反的改动），所以至少有一条能送 `D/m`。整数容量下，差距降到 1 以下便归零。
- **别混淆两种最小割（24-7）**：无向图的全局最小割不预先固定 s、t。Karger 随机收缩算法每次均匀选一条边收缩，保留重边、去掉自环，剩两个超点时报出中间边数。固定的最小割有至少 `2/(n(n−1))` 的概率全程未被收缩；独立重复可以提高成功概率。这是另一类问题，不是 Edmonds–Karp 找 s–t 割的步骤。

章末注记（第 702–703 页）也给出另一种思路：**推送–重标记**先允许中间点有超额流入，在带高度的残量网络中推送超额、必要时提高顶点高度，直到消除超额。它维护的是预流，不是本章每次增广前后都守恒的可行流。Dinic 的阻塞流则仍从分层的残量网络入手。

## 题型迁移：直接在二分图上走交错路

[LeetCode 1820 · 最多邀请的个数](https://leetcode.cn/problems/maximum-number-of-accepted-invitations/) 给出左右两侧的邀请矩阵，每人至多配对一次。无需创建 s、t 和所有反向记录：`owner[v]` 存右点 v 现有的搭档。一个空闲左点尝试某个右点 v，若 v 已满，就递归问 `owner[v]` 能否另找位置。成功返回时才改写搭档；这恰是在交错路上翻转已匹配／未匹配边。每次搜索单独标记看过的右点，不能跨轮沿用标记。这里是**无权匹配的 DFS 增广法**，不是带权指派问题的 Hungarian 算法。

```java
import java.util.*;

public class Invitations {
    static boolean move(int u, List<List<Integer>> adj, int[] owner, boolean[] seen) {
        for (int v : adj.get(u)) {
            if (seen[v]) continue;
            seen[v] = true;
            if (owner[v] == -1 || move(owner[v], adj, owner, seen)) {
                owner[v] = u;
                return true;
            }
        }
        return false;
    }

    static int maxInvitations(int[][] grid) {
        if (grid.length == 0) return 0;
        int[] owner = new int[grid[0].length];
        Arrays.fill(owner, -1);
        List<List<Integer>> adj = new ArrayList<>();
        for (int[] row : grid) {
            List<Integer> neighbors = new ArrayList<>();
            for (int v = 0; v < row.length; ++v)
                if (row[v] == 1) neighbors.add(v);
            adj.add(neighbors);
        }
        int count = 0;
        for (int u = 0; u < grid.length; ++u)
            if (move(u, adj, owner, new boolean[owner.length])) ++count;
        return count;
    }

    public static void main(String[] args) {
        System.out.println(maxInvitations(new int[][]{{1,1,0},{1,0,0},{0,1,1}}));
    }
}
```

```python
def max_invitations(grid):
    if not grid:
        return 0
    adj = [[v for v, allow in enumerate(row) if allow] for row in grid]
    owner = [-1] * len(grid[0])

    def move(u, seen):
        for v in adj[u]:
            if seen[v]:
                continue
            seen[v] = True
            if owner[v] == -1 or move(owner[v], seen):
                owner[v] = u
                return True
        return False

    return sum(move(u, [False] * len(owner)) for u in range(len(grid)))


if __name__ == "__main__":
    print(max_invitations([[1,1,0], [1,0,0], [0,1,1]]))
```

两段都在图 3 的输入上输出 `3`。处理每个新左点前，已处理点上的匹配是最大的；加一个左点至多让最优解增加 1，若能增加，则一定存在从这个新点出发的交错增广路（否则原先的匹配就不是最大的）。因此成功就翻转，失败也可以继续下一个左点。若有 p 行、q 列、m 个允许配对，读矩阵建表 `O(pq)`，每次搜索最多扫描 m 条候选边并清空 q 个标记，总时间 `O(pq + pm)`（非空矩阵）。题中两个样例 `[[1,1,1],[1,0,1],[0,0,1]]`、`[[1,0,1,0],[1,0,0,0],[0,0,1,1],[1,0,1,0]]` 的答案也都是 3。

- [LeetCode 785 · 判断二分图](https://leetcode.cn/problems/is-graph-bipartite/)／[886 · 可能的二分法](https://leetcode.cn/problems/possible-bipartition/)：先练清楚「能分两侧」只是二染色判定，并不求配对数。
- [LeetCode 1349 · 参加考试的最大学生数](https://leetcode.cn/problems/maximum-students-taking-exam/)：座位按列奇偶分两侧，将作弊冲突连边。可坐的互不冲突座位构成独立集；用二分图的 König 定理，最大独立集大小 = 可用座位数 − 最大匹配数。

---

## 参考资料

- Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2022). *Introduction to Algorithms* (4th ed.). MIT Press. Chapter 24: Maximum Flow, pp. 670–703.
- Ford, L. R., & Fulkerson, D. R. (1956). "Maximal flow through a network". *Canadian Journal of Mathematics*.
- Edmonds, J., & Karp, R. M. (1972). "Theoretical improvements in algorithmic efficiency for network flow problems". *J. ACM*.
