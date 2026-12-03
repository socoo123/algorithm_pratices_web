# 第二十二章：单源最短路径

从纽约州的 Oceanside 开车到加利福尼亚州的 Oceanside，导航不可能把每一条不绕圈的路线列出来，再挑最短的。它可以做一件便宜得多的事：如果已经知道一条到路口 `u` 的路线，试着再走一段 `u → v`，看看能否改进到 `v` 的记录。**什么时候可以相信一条记录已经是最优的？** Bellman–Ford 靠扫描轮数回答，DAG 上靠拓扑顺序回答，Dijkstra 则靠非负边权回答。

[播放图 22-D：为什么不能一发现 x 就返回？](#dijkstra-relaxation) · [看实页录屏（MP4）](media/22-dijkstra-relaxation.mp4)

输入是带权有向图 `G = (V, E)`、实数边权 `w` 和源点 `s`。一条路线的权重是各段权重之和；权可以是里程、时间，也可以是允许为负的费用。单源问题要求从 `s` 到**每一个**顶点的最短距离，通常还要能还原路线。固定终点而非起点？反转所有边，从该终点出发即可。只问一对顶点，可以使用单源算法；若从每个顶点各做一次，就得到第 23 章研究的所有点对问题。

## 导言：上界、前驱与松弛

对某个终点 `v`，记真实最短距离为 `δ(s,v)`。先分清三种情况：

| 从 `s` 看 `v` | `δ(s,v)` | 有没有一条最短路线？ |
|---|---|---|
| 没有路线到 `v` | `+∞` | 没有；这不是算法还没算完 |
| 有路线，且没有一条路线能先绕负权环再到 `v` | 有限值，可能为负 | 有；即使有零权环，也可选一条简单路径 |
| `s` 能到某个负权环，且该环能到 `v` | `−∞` | 没有；任给一条路线，都能靠多绕几圈做得更好 |

![从 s 可经过 e、f 的负环到 g，但不能到达虚线顶点 h、i](/clrs/figures/22-negative-scope.svg)

图 22-A　圆内是从 `s` 出发的距离；每条弧只标自己的权。沿有限支 `s → a → b` 走，权重是 `3 − 4 = −1`。另一支可从 `s` 进入 `e`：去程 `e → f` 花 3，回程 `f → e` 花 −6，每圈减 3，再从 `f` 到 `g`，所以 `e、f、g` 的距离都是 `−∞`。虚线圈的 `h → i` 花 2，`i → h` 花 −3，虽也构成负环，但从 `s` 进不去，两点仍是 `+∞`。

**引理 22.1：最短路的一段还是最短路。** 假如这段能换成一段更短的，保留前后两段不动，就得到了更短的整条路线。正权环可以删掉以减轻权重，零权环可以删掉而不改变权重。因此只要最短路存在，一定**可以选**一条不重复顶点的最短路，至多含 `n − 1` 条边，`n` 是顶点数。不是说每条最短路都没有零权环。

真实值 `δ` 不会在程序里自动出现。程序维护的是**估计** `v.d` 和前驱 `v.π`；每个有限估计都来自一条实际走过的路线，所以是最小值的**上界**。初始化只知道源点到自己的空路。以下伪代码以顶点名索引；带 `to` 的循环包含两端，`NIL` 表示没有前驱。

```text
INITIALIZE-SINGLE-SOURCE(G, s)
    for each vertex v in G.V
        v.d = ∞
        v.π = NIL
    s.d = 0

RELAX(u, v, w)
    if u.d + w(u,v) < v.d
        v.d = u.d + w(u,v)
        v.π = u
```

初始化用 `Θ(n)` 时间，松弛一条已知权重的边用 `Θ(1)`。例如 `u.d = 5`，边 `u → v` 权 2：若 `v.d = 9`，则降为 7，同时把前驱改为 `u`；若原来是 6 或 7，就什么都不改。有限权加 `+∞` 仍是 `+∞`；用整数哨兵编程时，要先判断 `u` 是否已到达。**相等不改前驱**也很重要，22.5 会用一个零权环说明原因。

成功求解时，从一个可达的 `v` 不断沿 `π` 回到 `s`，逆序就是一条最短路。由源点、所有非空前驱的顶点及其前驱边组成的**前驱子图**，此时恰覆盖所有可达顶点，从根到每点的唯一树路都是最短路。不可达顶点不在树内。距离值唯一，达到它的路线和树都不一定唯一。

## 22.1 Bellman–Ford：按轮传播距离，再检查是否有可达负环

边可以为负，图也可以有环。此时不能因为某个顶点的估计暂时小就先定案。Bellman–Ford 不猜下一步走哪条边：一轮松弛所有边，允许刚更新的估计立即用于同轮后续的边。

```text
BELLMAN-FORD(G, w, s)
    INITIALIZE-SINGLE-SOURCE(G, s)
    for i = 1 to |V| − 1
        for each edge (u,v) in G.E
            RELAX(u, v, w)
    for each edge (u,v) in G.E
        if u.d + w(u,v) < v.d
            return FALSE
    return TRUE
```

**一轮到底保证了什么？** 固定一条真正的最短路 `s = v₀ → v₁ → … → vₖ`。第 1 轮必会松弛第一条边；第 2 轮必会松弛第二条边，那时第一段已最优；依此类推。第 `i` 轮结束，凡是**存在一条至多用 `i` 条边的全局最短路**的顶点都已得到真值。不是说此时的数组恰好等于「每条路线限走 `i` 条边」的答案：如果顺着 `s → a → b` 扫，两段可能同轮就传完。若无从 `s` 可达的负环，简单最短路至多用 `n − 1` 条边，所以这多轮一定够（引理 22.2）。

### 看边序怎样影响轮数

原书图 22.4 的顶点是 `s,t,x,y,z`，下列列表的顺序就是**每一轮**的扫描顺序：

| 扫描段 | 有向边（括号里是权） |
|---|---|
| 1–5 | `t→x (5)`，`t→y (8)`，`t→z (−4)`，`x→t (−2)`，`y→x (−3)` |
| 6–10 | `y→z (9)`，`z→x (7)`，`z→s (2)`，`s→t (6)`，`s→y (7)` |

| 扫完 | s | t | x | y | z | 严格改进（按出现顺序） |
|---|---:|---:|---:|---:|---:|---|
| 初始 | 0 | ∞ | ∞ | ∞ | ∞ | — |
| 第 1 轮 | 0 | 6 | ∞ | 7 | ∞ | `s→t`，`s→y` |
| 第 2 轮 | 0 | 6 | 4 | 7 | 2 | `t→x` 得 11，`t→z` 得 2，`y→x` 把 11 改成 4 |
| 第 3 轮 | 0 | 2 | 4 | 7 | 2 | `x→t`：`4 − 2 = 2` |
| 第 4 轮 | 0 | 2 | 4 | 7 | −2 | `t→z`：`2 − 4 = −2` |

![从 s 到 z 的前驱链依次经过 y、x、t，最终距离是负二](/clrs/figures/22-bellman-path.svg)

图 22-B　只画出最终前驱边，圆内是距离。正确的 7 在第 1 轮末尾才传到 `y`，之后 `y→x`、`x→t`、`t→z` 总被排在所需的前一条边之前，分别要等到下一轮。终点回溯顺序是 `z,t,x,y,s`，不是正向行走顺序。

### 为什么能检测负环，却不能把每个失败标签都解释成距离？

无可达负环时，最后一次检查前，可达点都已经最优，不可达点仍为 `+∞`。三角不等式使每条边都满足 `v.d ≤ u.d + w(u,v)`，所以返回 `TRUE`。反过来，即使存在负环，到每个可达顶点仍有一条**简单的到达路线**；走过 `n − 1` 轮后，这条路线上的点已得到有限估计（不必是最小值；推论 22.3）。如果一个**可达**负环上的每条边都通过检查，把这些不等式绕环相加，有限的 `d` 值两边正好抵消，得到 `0 ≤ 环权 < 0`，矛盾。这证明了定理 22.4 的两个方向。不可达负环上都是 `+∞`，不能这样消去，所以它也不会触发误报。

`FALSE` 是**有可达负环**的证据，不是把返回时的每个数都当 `−∞`。若要标出所有受影响点，固定第 `n − 1` 轮后的估计，找出每条仍可严格改进的边的终点，再从这些点沿出边做一次多源搜索。每个可达负环至少贡献一个这样的点，而不受影响的可达点已有有限最短路，不会被这样的边改进；搜索正好覆盖应标 `−∞` 的下游。要列出一个负环，可真的执行第 `n` 轮并记最后一次更新的顶点，沿前驱先退 `n` 步进入环，再收集到首次回到起点为止，反转得到有向环；若要在**全图**找负环，需让每个分量都可达（见 22.4）。

**实现成本。** 下文记 `m` 为边数。邻接表枚举「所有边」每轮要访问 `n` 个表头和 `m` 条边，原书给 `O(n² + nm)`；直接用边列表则是 `O(n + nm)`（`m ≥ 1` 时即 `O(nm)`），额外空间 `O(n)`。一整轮没有严格改进，就可直接成功返回，之后再扫也不会变。无可达负环时，若所有可达顶点中，最短路所需的**最少边数**最大为 `k`，则 `k` 轮足以求对，至多再用一轮确认。

## 22.2 DAG：拓扑序让每条边只需尝试一次

有向无环图可以按拓扑序排列。考虑任一条以 `v` 为终点的路线：它的倒数第二个顶点一定在 `v` 前面。因此轮到 `v` 时，所有可能的最后一条入边都已经有机会送来候选值；即使有负权边，也不可能在后面遇到一个顶点又绕回来改进它。

```text
DAG-SHORTEST-PATHS(G, w, s)
    order = topologically sort G.V
    INITIALIZE-SINGLE-SOURCE(G, s)
    for u in order
        for each v in G.Adj[u]
            RELAX(u, v, w)
```

**定理 22.5。** 对每个可达点选一条最短路，沿这条路的边在上述循环中一定按从源到目标的顺序松弛，故真值逐段传到终点；不可达点不会获得有限估计。拓扑排序 `Θ(n + m)`，其后扫描所有顶点和出边仍是 `Θ(n + m)`，额外空间 `O(n)`。要求是**输入确为 DAG**，不是「没有负环」；图中哪怕只有一个正权环，也不能给出全图的拓扑序。

原书图 22.5 的拓扑序可取 `r,s,t,x,y,z`，源点却是 `s`，不必是排第一的 `r`。按此顺序看每个顶点出队后发生什么：

| 处理谁 | 出边（终点:权） | 本步后的距离 `(r,s,t,x,y,z)` |
|---|---|---|
| 初始 | — | `(∞,0,∞,∞,∞,∞)` |
| r | `s:5, t:3` | `(∞,0,∞,∞,∞,∞)`，从 `s` 不可达 `r` |
| s | `t:2, x:6` | `(∞,0,2,6,∞,∞)` |
| t | `x:7, y:4, z:2` | `(∞,0,2,6,6,4)`，候选 `2 + 7` 没改进 `x` |
| x | `y:−1, z:1` | `(∞,0,2,6,5,4)` |
| y | `z:−2` | `(∞,0,2,6,5,3)` |
| z | 无 | `(∞,0,2,6,5,3)` |

![y 的两个前驱 t、x 分别提供 6 与 5，取 5 后再松弛 y 到 z](/clrs/figures/22-dag-dependencies.svg)

图 22-C　截取所有进入 `y` 的边及 `y` 的出边。顶点内取最终距离；虚线候选 `2 + 4 = 6` 输给 `6 − 1 = 5`。轮到 `y` 时无需再等任何入边，可以用 5 把 `z` 改成 3。

**从最短路到关键路径。** PERT 图用边表示有工期的任务，用顶点表示里程碑：只有**所有**入边任务完成才能开始后续任务。最早到达某个里程碑，反而由所有前置链中耗时**最长**的那条决定。把所有边权取反求最短路再还原符号；等价地把非源点初始化为 `−∞`、源点仍为 0，松弛时取较大值。有多个起点或终点可用零权边接一个统一开工点或完工点。关键路径给出串行依赖所强制的工期下界；若没有资源上限且能立即开工，这个下界可达。

## 22.3 Dijkstra：非负权使最小估计可以定案

BFS 按边数扩展，首次发现一个点就知道它的层数。边权不再都是 1 时，先发现的不一定最近；要按**当前从源点出发的总费用**取下一个顶点。Dijkstra 用集合 `S` 存已定案的点，用最小优先队列 `Q` 存其余点，键是 `v.d`。这一版要求所有边权**非负**，零权和并列键都允许。

```text
DIJKSTRA(G, w, s)
    INITIALIZE-SINGLE-SOURCE(G, s)
    S = ∅; Q = ∅
    for each vertex v in G.V
        INSERT(Q, v)                  // 键为 v.d
    while Q is not empty
        u = EXTRACT-MIN(Q)
        add u to S
        for each v in G.Adj[u]
            RELAX(u, v, w)
            if this relaxation decreased v.d
                DECREASE-KEY(Q, v, v.d)
```

原书图 22.6 同样取 `s,t,x,y,z`，但权与图 22.4 不同。每次取出一个最小键；所有出边列在第二栏：

| 取出（定案距离） | 出边（终点:权） | 此步后 `(s,t,x,y,z)` |
|---|---|---|
| 初始 | — | `(0,∞,∞,∞,∞)` |
| s (0) | `t:10, y:5` | `(0,10,∞,5,∞)` |
| y (5) | `t:3, x:9, z:2` | `(0,8,14,5,7)` |
| z (7) | `x:6, s:7` | `(0,8,13,5,7)` |
| t (8) | `x:1, y:2` | `(0,8,9,5,7)` |
| x (9) | `z:4` | `(0,8,9,5,7)` |

[播放图 22-D，跟着每次取出，看谁接替 x 的前驱。](#dijkstra-relaxation)

<!-- clrs-demo:dijkstra-relaxation -->
![从 y、z、t 到 x 的三个候选总费用依次为 14、13、9](/clrs/figures/22-dijkstra-candidates.svg)

图 22-D　静态图只画进入 `x` 的三条原边，边旁是权，圆内是定案距离。按 `s、y、z、t、x` 取出：`s` 没有到 `x` 的直接边，`x.d` 仍为 `∞`；`y` 给出 `5 + 9 = 14`，`x.π = y`；`z` 给出 `7 + 6 = 13`，`x.π = z`；`t` 给出 `8 + 1 = 9`，`x.π = t`。三次松弛都不是定案。直到以有效最小键取出 `x`，9 才能作为答案返回。
<!-- /clrs-demo -->

**为什么可以永久定案（定理 22.6）？** 归纳假设：`S` 内的估计全都正确；第一步取出 `s`，空路给出 0。设下一次取出 `u`。不可达时，它一直为 `∞`，已经正确。否则，在一条 `s ⇝ u` 的最短路上找到第一个 `S` 外顶点 `y`，它的前驱 `x` 在 `S` 内（`x` 可以就是 `s`，`y` 可以就是 `u`）。`x` 定案时松弛过 `x→y`，所以 `y.d = δ(s,y)`。又因为后缀 `y ⇝ u` 的总权不为负，有

`δ(s,y) ≤ δ(s,u) ≤ u.d ≤ y.d = δ(s,y)`。

中间两个不等式分别来自「估计是上界」和「`u` 是 `S` 外最小键」。首尾相等，故 `u.d = δ(s,u)`，归纳继续；全体定案后前驱子图是最短路径树（推论 22.7）。即使各点之间有零权边，证明只用了 `≤`，没有要求严格递增。

**反例：哪里用到了非负？** 设 `s→u (2)`，`s→w (3)`，`w→u (−2)`，再从 `u` 连 `u→v (1)`。从 `s` 出发，`u` 会先以 2 出队，让 `v` 得到 3；但真正最短路是 `s→w→u→v`，到 `u` 为 1、到 `v` 为 2。错误发生在提前定案 `u`：后缀 `w→u` 让距离从 3 降到 1。即使允许事后改写 `u.d`，若不重新扫描 `u` 的出边也救不回 `v`。这张图没有环，换拓扑序即可。习题 22.3-11 有个**另加条件**的例外：若负边只从 `s` 发出且图中无负环，可选不再经过 `s` 的简单最短路，第一次处理 `s` 之后，证明里的后缀仍全为非负；这不是通用接口允许任意负边的理由。

### 队列实现决定多大代价

书中每个顶点入队、出队各一次，每条边检查一次，最多 `m` 次成功降键。空间均不计输入图。

| 队列 | 取最小键 / 降键 | 总时间 | 额外空间 |
|---|---|---|---|
| 无序数组 | `O(n)` / `O(1)` | `O(n² + m)`，简单图为 `O(n²)` | `O(n)` |
| 带顶点位置索引的二叉堆 | `O(lg n)` / `O(lg n)` | `O((n + m) lg n)`；`m = Ω(n)` 时才简写为 `O(m lg n)` | `O(n)` |
| 斐波那契堆 | 摊还 `O(lg n)` / `O(1)` | `O(n lg n + m)` | `O(n)` |

`lg` 是以 2 为底的对数。稠密简单图上，数组的平方界限未必输给二叉堆。Java 的 `PriorityQueue`、Python 的 `heapq` 不提供按顶点定位降键：实际代码只把源点入堆，成功改进就插一份新条目；取出时若键不等于当前 `d` 就丢弃，不再扫边。原书版会取出距离为 `∞` 的点，这个**懒删除版**则不需要。最多插入 `m + 1` 个条目，时间 `O(n + m log(m + 2))`、额外空间 `O(n + m)`；不能把索引堆的 `O(n)` 空间照抄过来。与第 21 章 Prim 区分：Prim 比的是**接入树的一条边**，Dijkstra 比的是**从源点过来的整条路**。

## 22.4 差分约束：把不等式读成一条边

一般线性规划在 `Ax ≤ b` 下优化一个线性目标；这里不要求优化，只问是否有**任一可行解**。若矩阵每行只有一个 `1`、一个 `−1`，其余为零，这一行就是 `xⱼ − xᵢ ≤ b`。例如安装至少要等涂胶两小时：`x安装 ≥ x涂胶 + 2`，应改写成 `x涂胶 − x安装 ≤ −2`，不要把「至少」错当成「至多」。如果所有右端都是非负数，令所有变量相等就已经可行。

把每个变量画成一个顶点。**先把不等式移项：`xⱼ ≤ xᵢ + b`，于是从提供上界的 `i` 连到受到限制的 `j`，权为 `b`。** 额外增加超级源点 `v₀`，向每个变量各连一条权为 0 的边，且没有边进入 `v₀`。这样连不相通的约束分量也不会漏掉，新增的边不会制造环。

**定理 22.9 的两个方向。** 若约束图无负环，所有变量从超级源可达且距离有限，取 `xᵢ = δ(v₀,vᵢ)`。三角不等式逐边给出 `xⱼ ≤ xᵢ + b`，所以**同一个向量**同时满足所有约束。若有负环，把环上不等式的左边 `xⱼ − xᵢ` 相加，每个变量一正一负恰好抵消，得到 `0 ≤ 环权 < 0`；这时不存在任何可行解。因为超级源能到达每个环，Bellman–Ford 的成功或失败恰好对应可行或不可行。

原书系统 (22.2)–(22.9) 有 5 个变量、8 条约束。把 `x = (−5,−3,0,−1,−4)` 代回去，既能验解，也能检查边有没有画反：

| 约束 | 边（权） | 实际左边 | 约束 | 边（权） | 实际左边 |
|---|---|---:|---|---|---:|
| `x₁ − x₂ ≤ 0` | `2→1 (0)` | −2 | `x₄ − x₁ ≤ 4` | `1→4 (4)` | 4 |
| `x₁ − x₅ ≤ −1` | `5→1 (−1)` | −1 | `x₄ − x₃ ≤ −1` | `3→4 (−1)` | −1 |
| `x₂ − x₅ ≤ 1` | `5→2 (1)` | 1 | `x₅ − x₃ ≤ −3` | `3→5 (−3)` | −4 |
| `x₃ − x₁ ≤ 5` | `1→3 (5)` | 5 | `x₅ − x₄ ≤ −3` | `4→5 (−3)` | −3 |

![从超级源点经过 v₃、v₄ 到 v₅，沿最后两条分支读出 v₁、v₂ 的可行上界](/clrs/figures/22-constraint-path.svg)

图 22-E　从完整约束图中只取一棵最短路径树。虚线是超级源的零权边；其余零权源边和非树边虽未画出，仍参与计算。沿 `v₀→v₃→v₄→v₅→v₁` 得 `0 − 1 − 3 − 1 = −5`；从 `v₅` 转去 `v₂` 得 `−4 + 1 = −3`。

超级源给出的这组解分量都不大于 0；原系统却没有「必须非正」这个限制。因为同时加一个常数不改变任何差值，整体加 5 就得到 `(0,2,5,4,1)`（引理 22.8）。相反，若两条约束分别是 `x₂ − x₁ ≤ −1`、`x₁ − x₂ ≤ −1`，直接相加就是 `0 ≤ −2`，平移也不可能补救。

`n` 个变量、`m` 条约束变成 `n + 1` 个顶点、`n + m` 条边，显式建图加求解用 `O(n² + nm)` 时间、`O(n + m)` 空间。也可以**一开始令所有变量的估计为 0**（等价于先松弛全部超级源出边），然后只扫原来的 `m` 条约束边，至多 `n − 1` 轮求值，再扫描一次判负环；含初始化时间为 `O(n + nm)`。

## 22.5 为什么松弛与前驱可以相信？

下面把三个算法共用的证明串起来。前提是按 `INITIALIZE-SINGLE-SOURCE` 初始化，之后**只有严格改进的 `RELAX`** 才能改距离和前驱；仅仅给数组填上某组数字，不保证这些性质。

**1．一条边的比较（三角不等式，引理 22.10）。** 对边 `u→v`，`δ(s,v) ≤ δ(s,u) + w(u,v)`。到 `u` 有有限最短路时，接上这条边便是一条到 `v` 的候选路线；若 `u` 不可达，右边是 `+∞`；若到 `u` 的权重可任意降低，接同一条边就使到 `v` 的权重也可任意降低。因此这不是要求边权非负的「几何距离」公理。

**2．为什么不会降过头（引理 22.11、推论 22.12）？** 初始化时空路给 `s.d = 0 ≥ δ(s,s)`，其他点为 `+∞`。假设松弛前上界都成立：若 `v.d` 被改动，新的 `v.d = u.d + w(u,v) ≥ δ(s,u) + w(u,v) ≥ δ(s,v)`；其他点不动。归纳得到任意时刻 `v.d ≥ δ(s,v)`，而估计只降不升，达到真值后就永远停在那里。不可达点的真值已是 `+∞`，故其估计根本不可能变成有限值。

**3．什么时候一次就算对（引理 22.13–22.14）？** 松弛后，`v.d` 至多是「松弛前的 `u.d` 加边权」，不论程序走了更新分支还是保留分支。若 `s ⇝ u → v` 是最短路，且 `u.d` 已正确，这个候选恰是 `δ(s,u) + w(u,v) = δ(s,v)`。新值不大于它，又不小于它，所以只能相等。这叫**收敛性质**；仅知 `u.d` 正确还不够，最后一条边必须接在一条最短路上。

**4．为什么可以夹杂无关松弛（路径松弛，引理 22.15）？** 对一条有限最短路，源点的 0 已正确。归纳应用上一步：按路径顺序第一次覆盖第 `i` 条边时，只要它的前 `i − 1` 条边已按序覆盖，第 `i` 个终点就正确。上界性质保证穿插的其他操作不会毁掉这个结果。「按序」要求的是松弛序列含有所需的**子序列**，不是要求连续；Bellman–Ford 用轮次造这个子序列，DAG 用拓扑序造它。

**5．为什么前驱指针不会兜圈（引理 22.16）？** 假设没有从 `s` 可达的负环，但某次严格松弛 `u→v` 第一次在前驱子图里闭合一个环。看**更新前**的瞬间：环上每条旧前驱边 `a→b` 在设置时满足 `b.d = a.d + w(a,b)`，此后既然仍是这次设置留下的边，`b.d` 等于最后设置它时的值，而 `a.d` 只可能更小，故当前 `b.d ≥ a.d + w(a,b)`。新边则因严格改进有 `v.d > u.d + w(u,v)`。这些顶点均已得到有限标签；把不等式相加、消去距离，就会得到 `0 > 环权`。这是**可达**负环，违反假设。因此前驱无环。每个带有限标签的非源点恰有一个前驱，沿前驱退必到唯一没有前驱的有限点 `s`，于是形成以 `s` 为根的树；收敛前这棵树只覆盖已经发现的点。

**6．为什么树路还恰好最短（引理 22.17）？** 当所有估计等于真值，树中点恰是全部可达点。对任一前驱边 `a→b`，上一段给出 `b.d ≥ a.d + w(a,b)`，三角不等式在真值上又给出反向不等式，所以取等。沿 `s` 到 `v` 的树路把等式相加，中间距离抵消，边权和就是 `v.d − s.d = δ(s,v)`。这才把「一棵树」升级为「一棵最短路径树」。

回到图 22-B：未画的边 `z→s (2)` 也满足 `−2 + 2 = 0`。若**相等也改前驱**，`s.π` 就可能被改成 `z`，从而和整条链闭合成零权环。所有距离仍然正确，却已经不能靠这组指针回溯。这正是第 5 步需要严格不等号的地方。

## Java 与 Python：同一批输入，四种调用

下面两版都用顶点编号 `0..n−1`（含两端），有向边记作 `(起点, 终点, 权)`。源点须属于图。`d` 和 `pi` 同步更新；前驱 `−1` 表示没有前驱。Bellman–Ford 发现可达负环返回 `null` / `None`，不暴露尚未收敛的数组。DAG 版用 Kahn 算法把拓扑排序与松弛合在一起，对整个图检查是否有环；Dijkstra 版先检查全部边非负，再执行懒删除。约束变量的编号也从 0 起，这样实现里的超级源编号为 `n`，与书中的 `v₀` 只是命名不同。

### Java（17 及以上）

边权用 `int`，距离用 `long`；约定所有有限候选在 `long` 范围内且不等于保留的 `Long.MAX_VALUE`。从不可达点出发时不能直接对哨兵做加法。

```java
import java.util.*;

public class SSSP {
    record Edge(int u, int v, int w) {}
    record Entry(long d, int u) {}
    static final long INF = Long.MAX_VALUE;

    static class Labels {
        final long[] d;
        final int[] pi;
        Labels(int n, int s) {
            d = new long[n]; Arrays.fill(d, INF); d[s] = 0;
            pi = new int[n]; Arrays.fill(pi, -1);
        }
        boolean relax(Edge e) {
            if (d[e.u] == INF) return false;
            long via = d[e.u] + e.w;
            if (via >= d[e.v]) return false;
            d[e.v] = via; pi[e.v] = e.u;
            return true;
        }
        List<Integer> path(int v) {
            if (d[v] == INF) return List.of();
            List<Integer> route = new ArrayList<>();
            for (; v != -1; v = pi[v]) route.add(v);
            Collections.reverse(route);
            return route;
        }
    }

    static Labels bellmanFord(int n, List<Edge> edges, int s) {
        Labels a = new Labels(n, s);
        for (int i = 1; i < n; i++) {
            boolean changed = false;
            for (Edge e : edges) changed |= a.relax(e); // 每条都要调用，不可短路
            if (!changed) return a;
        }
        for (Edge e : edges)
            if (a.d[e.u] != INF && a.d[e.u] + e.w < a.d[e.v]) return null;
        return a;
    }

    static List<List<Edge>> adj(int n, List<Edge> edges) {
        List<List<Edge>> g = new ArrayList<>();
        for (int i = 0; i < n; i++) g.add(new ArrayList<>());
        for (Edge e : edges) g.get(e.u).add(e);
        return g;
    }
    static Labels dagShortest(List<List<Edge>> g, int s) {
        int n = g.size(), count = 0;
        int[] indeg = new int[n];
        for (var row : g) for (Edge e : row) indeg[e.v]++;
        var q = new ArrayDeque<Integer>();
        for (int u = 0; u < n; u++) if (indeg[u] == 0) q.add(u);
        Labels a = new Labels(n, s);
        while (!q.isEmpty()) {
            int u = q.remove(); count++;
            for (Edge e : g.get(u)) {
                a.relax(e);
                if (--indeg[e.v] == 0) q.add(e.v); // 不可达点也要移除出边
            }
        }
        if (count != n) throw new IllegalArgumentException("图中有环");
        return a;
    }
    static Labels dijkstra(List<List<Edge>> g, int s) {
        for (var row : g) for (Edge e : row)
            if (e.w < 0) throw new IllegalArgumentException("边权必须非负");
        Labels a = new Labels(g.size(), s);
        var q = new PriorityQueue<Entry>(Comparator.comparingLong(Entry::d));
        q.add(new Entry(0, s));
        while (!q.isEmpty()) {
            Entry cur = q.remove();
            if (cur.d != a.d[cur.u]) continue;
            for (Edge e : g.get(cur.u))
                if (a.relax(e)) q.add(new Entry(a.d[e.v], e.v));
        }
        return a;
    }
    static long[] constraints(int n, List<Edge> cons) {
        var edges = new ArrayList<>(cons);
        for (int v = 0; v < n; v++) edges.add(new Edge(n, v, 0));
        Labels a = bellmanFord(n + 1, edges, n);
        return a == null ? null : Arrays.copyOf(a.d, n);
    }
    static List<Edge> edges(int... triples) {
        var out = new ArrayList<Edge>();
        for (int i = 0; i < triples.length; i += 3)
            out.add(new Edge(triples[i], triples[i+1], triples[i+2]));
        return out;
    }
    public static void main(String[] args) {
        var bf = edges(1,2,5, 1,3,8, 1,4,-4, 2,1,-2, 3,2,-3,
                       3,4,9, 4,2,7, 4,0,2, 0,1,6, 0,3,7);
        var dag = edges(0,1,5, 0,2,3, 1,2,2, 1,3,6, 2,3,7,
                        2,4,4, 2,5,2, 3,4,-1, 3,5,1, 4,5,-2);
        var dij = edges(0,1,10, 0,3,5, 1,2,1, 1,3,2, 2,4,4,
                        3,1,3, 3,2,9, 3,4,2, 4,2,6, 4,0,7);
        var cons = edges(1,0,0, 4,0,-1, 4,1,1, 0,2,5,
                         0,3,4, 2,3,-1, 2,4,-3, 3,4,-3);
        Labels b = bellmanFord(5, bf, 0);
        System.out.println(Arrays.toString(b.d) + "  " + b.path(4));
        System.out.println(Arrays.toString(Arrays.stream(dagShortest(adj(6, dag), 1).d)
            .mapToObj(x -> x == INF ? "∞" : Long.toString(x)).toArray()));
        System.out.println(Arrays.toString(dijkstra(adj(5, dij), 0).d));
        System.out.println(Arrays.toString(constraints(5, cons)));
    }
}
```

### Python

用整数存有限距离、`inf` 表示不可达。边列表会被多次扫描，应传入能重复遍历的列表，而非一次性生成器。

```python
from collections import deque
from heapq import heappop, heappush
from math import inf

def labels(n, s):
    d = [inf] * n
    d[s] = 0
    return d, [-1] * n

def relax(d, pi, u, v, w):
    if d[u] == inf:
        return False
    via = d[u] + w
    if via >= d[v]:
        return False
    d[v], pi[v] = via, u
    return True

def path(result, v):
    d, pi = result
    if d[v] == inf:
        return []
    route = []
    while v != -1:
        route.append(v)
        v = pi[v]
    route.reverse()
    return route

def bellman_ford(n, edges, s):
    d, pi = labels(n, s)
    for _ in range(n - 1):
        changed = False
        for u, v, w in edges:
            if relax(d, pi, u, v, w):
                changed = True
        if not changed:
            return d, pi
    if any(d[u] != inf and d[u] + w < d[v] for u, v, w in edges):
        return None
    return d, pi

def adj(n, edges):
    g = [[] for _ in range(n)]
    for u, v, w in edges:
        g[u].append((v, w))
    return g

def dag_shortest(g, s):
    n = len(g)
    indeg = [0] * n
    for row in g:
        for v, _ in row:
            indeg[v] += 1
    q = deque(v for v in range(n) if indeg[v] == 0)
    d, pi = labels(n, s)
    count = 0
    while q:
        u = q.popleft()
        count += 1
        for v, w in g[u]:
            relax(d, pi, u, v, w)
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    if count != n:
        raise ValueError("图中有环")
    return d, pi

def dijkstra(g, s):
    if any(w < 0 for row in g for _, w in row):
        raise ValueError("边权必须非负")
    d, pi = labels(len(g), s)
    q = [(0, s)]
    while q:
        cost, u = heappop(q)
        if cost != d[u]:
            continue
        for v, w in g[u]:
            if relax(d, pi, u, v, w):
                heappush(q, (d[v], v))
    return d, pi

def constraints(n, cons):
    edges = list(cons)
    edges.extend((n, v, 0) for v in range(n))
    result = bellman_ford(n + 1, edges, n)
    return None if result is None else result[0][:n]

if __name__ == "__main__":
    bf = [(1,2,5), (1,3,8), (1,4,-4), (2,1,-2), (3,2,-3),
          (3,4,9), (4,2,7), (4,0,2), (0,1,6), (0,3,7)]
    dag = [(0,1,5), (0,2,3), (1,2,2), (1,3,6), (2,3,7),
           (2,4,4), (2,5,2), (3,4,-1), (3,5,1), (4,5,-2)]
    dij = [(0,1,10), (0,3,5), (1,2,1), (1,3,2), (2,4,4),
           (3,1,3), (3,2,9), (3,4,2), (4,2,6), (4,0,7)]
    cons = [(1,0,0), (4,0,-1), (4,1,1), (0,2,5),
            (0,3,4), (2,3,-1), (2,4,-3), (3,4,-3)]
    b = bellman_ford(5, bf, 0)
    print(b[0], path(b, 4))
    print(dag_shortest(adj(6, dag), 1)[0])
    print(dijkstra(adj(5, dij), 0)[0])
    print(constraints(5, cons))
```

**读输出。** 第一、三行的顶点序都是 `(s,t,x,y,z)`：Bellman–Ford 给 `[0,2,4,7,−2]`，到 `z` 的路线编号为 `[0,3,2,1,4]`；Dijkstra 给 `[0,8,9,5,7]`。第二行按 `(r,s,t,x,y,z)` 为 `[∞,0,2,6,5,3]`，Python 把无穷打印为 `inf`。最后一行依次是 `x₁..x₅`，即 `[−5,−3,0,−1,−4]`。两种语言的 `path` 都对不可达终点返回空列表，对源点本身返回仅含源点的列表。

## 选型与练习

选型先问能利用哪种结构：单位边权用 BFS；已知是 DAG，直接拓扑松弛（负边也行）；一般非负图用 Dijkstra；一般含负边的图用 Bellman–Ford，并区分「有可达负环」和「没有路线」。这些条件有交集时选实现代价合适的算法，不是看见负数就只能扫 `n − 1` 轮。

- **22.1-3、22.1-4、22.1-7：停机、标点、取环。** 无更新的**整轮**才准提前停止；失败时，从仍可改进边的终点**向前**搜索标出负环下游，要列环本身则沿最后更新点的前驱**向后**追。三种输出不能混用。
- **22.2-2、22.2-4：拓扑序还能做什么？** 最后一个顶点无出边，略去它的松弛没有影响。若数 DAG 中所有起终点间的路径，令 `p[v] = 1 + Σ p[u]`，求和遍历所有入边 `u→v`；`1` 是只含 `v` 的零边路径。拓扑计算后求 `Σ p[v]`，按单位成本计用 `Θ(n + m)` 时间。
- **22.3-3、22.3-7：何时可以少做一步？** 若书中队列只剩一项，其可达时最短路上前一顶点已被处理，不可达时标签本已正确；可以不处理其出边。若求路径成功概率乘积最大，边概率 `0 < p ≤ 1` 时令权为 `−lg p ≥ 0`；也可直接用最大堆比对乘积，零成功概率单独处理。
- **22.4-1、22.4-6：解与建模。** 原书六变量十约束例可取 `x = (−5,−3,0,−1,−6,−8)`。若有等式 `xᵢ = xⱼ + b`，拆成 `xᵢ − xⱼ ≤ b` 与 `xⱼ − xᵢ ≤ −b`，在相反方向各建一条边。
- **22-1 Yen 的改进。** 给无自环图的顶点编号，把边分成往大编号走和往小编号走两组。每轮先升序扫第一组，再降序扫第二组，相当于在两个 DAG 内传播。简单最短路上单调段交替，一轮可覆盖先升再降的两段（首段若下降，第一轮只覆盖这一段）。无可达负环时至多 `⌈n/2⌉` 轮，未改变渐近时间。
- **22-3 套利。** 正汇率环的乘积大于 1，等价于取权 `−lg(汇率)` 后环权小于 0；例如 `64 × 1.8 × 0.009 = 1.0368`。查全市场时让所有币种从超级源可达，而不是只查某个可能孤立的起点。
- **22-5 最小平均权环。** 假设存在环且源可到所有顶点。令 `Dₖ[v]` 为**恰好**走 `k` 条边到 `v` 的最小权重，`D₀[s]=0`，其余为 `∞`。每一层重新置 `∞`，只从上一层通过一条入边转移，不能沿用普通 Bellman–Ford 的原地记录。Karp 公式对 `Dₙ[v]` 有限的点取 `minᵥ maxₖ (Dₙ[v] − Dₖ[v])/(n − k)`，内层只取 `0 ≤ k < n` 且 `Dₖ[v]` 有限的项，时间为 `O(nm)`。

### 在线练习

1. [743 · 网络延迟时间](https://leetcode.cn/problems/network-delay-time/)：从发信点跑 Dijkstra，若有不可达点返回 `−1`，否则取最大距离。[882 · 细分图中的可到达节点](https://leetcode.cn/problems/reachable-nodes-in-subdivided-graph/) 则要把原点最短距离转成两端能伸入细分边的步数。
2. [787 · K 站中转内最便宜的航班](https://leetcode.cn/problems/cheapest-flights-within-k-stops/)：至多 `k` 次中转是至多 `k+1` 段航程。每轮从上一轮的**快照**读，写到保留了旧答案的新数组；否则顺序合适的多段航程会混到同一轮。
3. [2050 · 并行课程 III](https://leetcode.cn/problems/parallel-courses-iii/)：这里工期在**顶点**上。按拓扑序求每门课的最早完成时间：本课耗时加上所有前置课最早完成时间的最大值。
4. [1514 · 概率最大的路径](https://leetcode.cn/problems/path-with-maximum-probability/) 与 [1976 · 到达目的地的方案数](https://leetcode.cn/problems/number-of-ways-to-arrive-at-destination/)：一题把可加代价换成概率乘积，一题在**正**边权保证的距离顺序上累加等长最短路的条数。
5. [1786 · 受限路径数](https://leetcode.cn/problems/number-of-restricted-paths-from-first-to-last-node/)：从终点求距离，再沿距离严格递减的边数路线。[1368 · 网格图的最小代价](https://leetcode.cn/problems/minimum-cost-to-make-at-least-one-valid-path-in-a-grid/) 的边权只有 0/1，可以用双端队列替代堆。
6. [2699 · 修改图中的边权](https://leetcode.cn/problems/modify-graph-edge-weights/)：改变未知边后还要验证最短距离恰为目标；[1334 · 阈值距离内邻居最少的城市](https://leetcode.cn/problems/find-the-city-with-the-smallest-number-of-neighbors-at-a-threshold-distance/) 可从每个点运行一次最短路，与下一章的所有点对方法比较。

**章末注记。** 反复松弛的思想可追溯到 Ford；Bellman 与 Ford 分别提出过相应算法，Moore 也常被列为贡献者。Dijkstra 在 1959 年的论文里并没有指定优先队列；算法的贪心依据和今天常用的堆实现是两件事。原书还讨论了有界非负整数权下利用单调取键的改进，以及导航系统在路网结构上的预处理。这些优化都取决于额外的输入条件。

**原书位置：** *Introduction to Algorithms*, 4th ed.，第 22 章，印刷页 604–645；22.1–22.5 分别从第 612、616、620、626、633 页开始。
