# 第 21 章：最小生成树（Minimum Spanning Trees）

要把 n 个电路引脚连成一体，哪几段线值得铺？目标不是让某个引脚到其他引脚的路都最短，而是让**所有铺下的线加起来最短**。只要网络连通，一棵生成树就够用。本章要解释的是：每次只看眼前的边，为什么最后的树仍能使总成本最小？

原书先在 **21.1（第 586–591 页）**定义安全边，用割上的交换证明一次贪心选择不会堵死最优解；再在 **21.2（第 591–599 页）**给出两种找边的方法。Kruskal 借助第 19 章的并查集合并多棵树，Prim 借助第 6 章的优先队列向外扩张一棵树。它们都实现第 15 章的贪心思想，却不必返回同一组边。

---

## 21.1 生长一棵最小生成树

### 输入、目标与贯穿全章的图

给定非空、连通的无向图 `G = (V, E)`，每条边 e 有实数权重 `w(e)`，可以为零或负数。求连接全部顶点的无环边集 T，使 `w(T) = Σ w(e)`（对 T 中各边求和）最小。连通且无环即为树，所有生成树都有 `n−1` 条边，因此最小化的是**权重之和**，不是边数。下文记 `n = |V|`、`m = |E|`，`lg` 为以 2 为底的对数。若原图不连通，生成树不存在；对每个连通分量分别求 MST，得到的是**最小生成森林**。

![九个顶点、十四条带权边；八条粗实线组成一棵最小生成树](/clrs/figures/21-weighted-graph.svg)

*图 A · 原书图 21.1（第 586 页）。实线和虚线都是输入边；8 条粗实线是一棵 MST，总权重 37。尤其注意 `(g,i)=6` 也是输入边，尽管最终不会被选中。把 `(b,c)=8` 换成 `(a,h)=8` 会得到另一棵同权的树。下面的两次推演分别给出这两个答案。*

### GENERIC-MST 要保存什么承诺？

两个算法都是如下通用框架的实例：每次往边集 A 里加一条「安全边」，直到 A 成为生成树。

```
GENERIC-MST(G, w)
1  A = ∅
2  while A does not form a spanning tree
3      find an edge (u, v) that is safe for A
4      A = A ∪ {(u, v)}
5  return A
```

**循环不变量**：每轮开始时，存在**同一棵** MST 包含 A 中已选的全部边。对尚未选的边 e，若 `A ∪ {e}` 也是某棵 MST 的子集，就称 e **对 A 安全**。保证存在这样的树，不等于事先锁定一棵树、只准加它的边；下一轮证明存在的最优树可以不同。

初始化时空集包含于任何 MST。若尚未结束，取一棵包含 A 的 MST，它在 A 之外的任一条边都可补入，所以安全边一定存在。每加一条安全边，不变量按定义保持，森林 `(V,A)` 的两个分量合一：若两端本已相连，就会在见证这次选择的树中形成环。初始 n 个分量，恰好加 `n−1` 次后只剩一个；此时 A 已是生成树，不可能还是另一棵生成树的真子集。关键是：**不先求出 MST，怎样识别安全边？**

### 割性质：只比较跨过这条界线的边

四个定义：

- **割（切分，cut）** `(S, V−S)`：把顶点分成两侧，不要求等大，也不要求每侧都连通。讨论跨割轻边时，两侧均非空。
- **跨越**（cross）：边 `(u, v)` 一端在 S、另一端在 V−S。
- **尊重**（respect）：A 中没有任何边跨越该切分。
- **轻边**（light edge）：跨越边中权重最小者（可并列多条）。

**定理 21.1（切分性质）**：设 A 含于某棵 MST，切分 `(S, V-S)` 尊重 A，`(u, v)` 是跨越该切分的轻边，则 `(u, v)` 对 A 安全。

看原书图 21.2 的割：`S = {a,b,d,e}`，另一侧为 `{c,f,g,h,i}`。已经选定的 `(a,b)、(c,i)、(c,f)、(f,g)、(g,h)` 都在某一侧内部，故割尊重 A。跨割的六条边是 `(c,d)=7、(a,h)=8、(b,c)=8、(e,f)=10、(b,h)=11、(d,f)=14`；`(g,h)=1` 虽是全图最轻，却不参加这次比较。唯一跨割轻边 `(c,d)` 安全。

**交换证明（原书图 21.3）**：取一棵包含 A 的 MST T。若候选轻边 e 已在 T 中，结论成立；否则把 e 加入 T，与两端在 T 中的唯一路径组成一个环。路径从割的一侧走到另一侧，必有一条也跨割的边 f。割尊重 A，所以 **f 不在 A 中**，换掉它不会推翻已有选择。删 f、留 e，恰好把这个环打开，仍是一棵生成树 `T′`。由于 `w(e) ≤ w(f)`，有 `w(T′) = w(T) − w(f) + w(e) ≤ w(T)`。而 T 已经最优，故只能相等：`T′` 就是同时包含 A 和 e 的见证。

![双圈 a、b 在割的一侧；加入权为 8 的虚线 a–h，删去权为 8 的实线 b–c](/clrs/figures/21-cut-exchange.svg)

*图 B · 在同一输入上实际做一次交换（只画所成的环）。让 `A = {(a,b)}`、`S = {a,b}`。跨割边 `(a,h)` 与 `(b,c)` 同为 8，未画的 `(b,h)` 为 11。从图 A 的树出发，加入虚线 `(a,h)`，沿环删去粗实线 `(b,c)`；已选的 `(a,b)` 保留，总重仍为 37。*

**并列时的量词很重要**：每条并列轻边都可**单独**安全地加到当前 A，不代表它们全属于每棵 MST，甚至不代表它们能一起加。例如等权三角形里已经选了 ab，割 `{a,b} | {c}` 上 ac、bc 都是轻边；加任何一条都能完成 MST，一起加却会成环。反之，若某个割的轻边**唯一**，它属于**每一棵** MST：任何遗漏它的 MST 都可换下一条严格更重的跨割边，与最优性矛盾。并列不保证整张图有多个答案，例如三角形边权 1、1、2 的 MST 仍是唯一的。

### 推论 21.2：用一整个分量作割的一侧

在「A 包含于某棵 MST」的前提下，取森林 `(V,A)` 中一个分量 C 的全部顶点作 S。A 的边不可能离开自己的分量，所以这个割自动尊重 A。在**所有从 C 连向任意其他分量的边**中取一条最轻的，按定理 21.1，它对 A 安全。只挑 C 到预先指定的另一个分量之间最轻的边，则未必够轻。

这句推论就是 21.2 节两个算法的全部依据：**Kruskal** 取「连接两棵树的全局最轻边」，**Prim** 取「连接单树与外部的最轻边」——都是它的特例。

---

## 21.2 Kruskal 与 Prim：怎样找到下一条安全边？

### Kruskal：按全图边权次序合并分量

把边按权重非降序排好，从轻到重扫。**不变量有两层**：A 仍可扩充为某棵 MST；并查集的每个集合恰好等于 `(V,A)` 的一个连通分量。用两次 `FIND-SET` 比较端点代表：相同意味着已有路径，再加会成环；不同才接边并 `UNION`。原书输入是邻接表，第 4 行把每条无向边只收集一次；下文的实现直接接收边列表，每条边一条记录。

#### 原书伪代码（第 594 页）

```
MST-KRUSKAL(G, w)
1  A = ∅
2  for each vertex v ∈ G.V
3      MAKE-SET(v)
4  create a single list of the edges in G.E
5  sort the list of edges into monotonically increasing order by weight w
6  for each edge (u, v) taken from the sorted list in order
7      if FIND-SET(u) ≠ FIND-SET(v)
8          A = A ∪ {(u, v)}
9          UNION(u, v)
10 return A
```

#### 用图 A 从头扫一遍（对照原书图 21.4）

14 条边的排序中，同权沿用文末输入次序。原书循环扫完整个列表；下表和实现收到第 8 条树边便提前停止，这是同一算法的等价终止条件。

| # | 边（权） | 决策 | 合并后的分量 / 跳过原因 |
|---|---------|------|------------------------|
| 1 | (g,h) 1 | ✓ 加入 | {g,h} |
| 2 | (c,i) 2 | ✓ 加入 | {c,i} |
| 3 | (f,g) 2 | ✓ 加入 | {f,g,h} |
| 4 | (a,b) 4 | ✓ 加入 | {a,b} |
| 5 | (c,f) 4 | ✓ 加入 | {c,f,g,h,i} |
| 6 | (g,i) 6 | 跳过 | g–f–c–i 已连通 |
| 7 | (c,d) 7 | 加入 | {c,d,f,g,h,i} |
| 8 | (h,i) 7 | 跳过 | h–g–f–c–i 已连通 |
| 9 | (a,h) 8 | 加入 | {a,b,c,d,f,g,h,i} |
| 10 | (b,c) 8 | 跳过 | b–a–h–g–f–c 已连通 |
| 11 | (d,e) 9 | 加入 | 8 条边集齐，只有一个分量 |
| 12–14 | (e,f) 10、(b,h) 11、(d,f) 14 | 不再考察 | 若照原书扫完，三条都会跳过 |

总权重 `1+2+2+4+4+7+8+9 = 37`。为什么中途会放弃比下一条树边还便宜的 `(g,i)=6`？

![Kruskal 的局部森林：g 经 f、c 已连到 i，虚线 g–i 将闭合这个环](/clrs/figures/21-kruskal-cycle.svg)

*图 C · 前五条边都已接纳时，只画第六条候选所涉及的路径。虚线两端的代表相同，跳过它不会丧失连通任何新顶点的机会。此时完整森林是 `{a,b}`、`{c,f,g,h,i}` 和孤点 d、e。*

若在两条权为 8 的边中先考察 `(b,c)`，则 `(b,c)` 被接纳而 `(a,h)` 被拒绝，所得正是图 A 粗实线的树。并列次序会改变**边集**，不会改变最优总重。

#### 为什么排序之后只检查「成不成环」就够了？

刚要接纳 `(u,v)` 时，以 u 当下所在的分量 C 为一侧。若有**更轻**的跨割边，它应当早已被考察：若当时接纳，则其两端现在同属一个分量；若当时因同树被拒，两端也不可能后来分开。两种情况都与它现在跨割矛盾。因此 `(u,v)` 是 C 的一条最轻出边，推论 21.2 保证它安全。接边并合并集合后，两层不变量同时保持。这个证明并不要求它是全图尚未使用的最轻边。

**代价**：建边表花 `O(n+m)`；比较排序花 `O(m lg m)`。按秩合并且路径压缩时，n 次建集与 `O(m)` 次查找／合并的**总**时间为 `O((n+m) α(n))`，α 为反阿克曼函数。连通且 `n ≥ 2` 时 `m ≥ n−1`，故排序主导，通常写 `O(m lg m)`；简单图还有 `m ≤ n(n−1)/2`，才可据此改写为 `O(m lg n)`。若允许任意多平行边，保留 `lg m`。并查集自身占 `O(n)`，本章代码还复制并排序边列表，共需 `O(n+m)` 辅助空间。

---

### Prim：只从已经长出的那棵树向外接边

#### 树外每个顶点只需记住一种接入办法

从任意根 r 出发长**一棵树**，每步把「树到非树的最轻边」连同那个新顶点吸进树里。为快速找到这条边，给每个树外顶点 v 维护：

- `v.key` = v 连到树的**最轻边**的权重（暂无则 ∞）；
- `v.π` = 该边在树内的端点；
- 最小优先队列 Q 按 key 组织所有树外顶点。

树还空时，用 `r.key = 0` 保证首先取根 r，**不接边**；这不是假定边权非负。之后每轮 `EXTRACT-MIN` 取出 key 最小的树外顶点 u，把 `(u.π,u)` 入树。扫描新顶点 u 的邻边：仅当 v 仍在树外且 `w(u,v) < v.key` 时更新其父指针和 key。同权时保留原接法即可。这里比较的是一条边的重量，**不加** `u.key`；Dijkstra 比较的才是从源点出发的整段路径长度。

#### 原书伪代码（第 596 页）

```
MST-PRIM(G, w, r)
1  for each vertex u ∈ G.V
2      u.key = ∞
3      u.π = NIL
4  r.key = 0
5  Q = ∅
6  for each vertex u ∈ G.V
7      INSERT(Q, u)
8  while Q ≠ ∅
9      u = EXTRACT-MIN(Q)              // 把 u 加入树
10     for each vertex v in G.Adj[u]   // 更新 u 的非树邻居的 key
11         if v ∈ Q and w(u, v) < v.key
12             v.π = u
13             v.key = w(u, v)
14             DECREASE-KEY(Q, v, w(u, v))
```

**循环不变量**：令 `S = V−Q`。① 已取出的恰是 S；② 已选边恰为每个 `v ∈ S−{r}` 的父边 `(v.π,v)`，且能扩充为某棵 MST；只要 S 非空，这些边就把 S 连成以 r 为根的树；③ 根取出后，对每个 `v ∈ Q`，`key[v]` 等于从 S 到 v 的所有边的最小权重，`π[v]` 记录达到该值的端点；没有这样的边就是 `∞` 和 `NIL`。树外的父指针只是候选，并非已选边。

初始 S 和 A 均空，根是唯一人为设为 0 的例外。非首轮取最小 key，是先按树外端点取各自最小值，再在这些值中取最小；这正是跨**取出前**的割 `(S,Q)` 的轻边。连通性保证 Q 非空时，非空 S 总有一条边通出去。添加 u 后，树外顶点能多出的接法只可能来自 u，因此只扫 `Adj[u]` 就恢复了③。最后 Q 空，②中的 `n−1` 条父边已经是 MST。

#### 从 a 起步逐轮更新（对照原书图 21.5）

同 key 按顶点字母序取出。同一组 14 条边上，表中最后一列列出**取出并扫描完邻边后** Q 中全部有限的 key，括号内为父顶点；其余候选为 ∞。

| 步骤 | 取出 (key) | 加入边（权） | 取出后 Q 中的 key（π） |
|------|-----------|-------------|------------------------|
| 0 | — | — | a=0，其余 ∞ |
| 1 | a (0) | —（根） | b=4(a), h=8(a) |
| 2 | b (4) | (a,b) 4 | c=8(b), h=8(a) |
| 3 | c (8) | (b,c) 8 | i=2(c), f=4(c), d=7(c), h=8(a) |
| 4 | i (2) | (c,i) 2 | f=4(c), g=6(i), d=7(c), h=7(i) |
| 5 | f (4) | (c,f) 4 | g=2(f), d=7(c), h=7(i), e=10(f) |
| 6 | g (2) | (f,g) 2 | h=1(g), d=7(c), e=10(f) |
| 7 | h (1) | (g,h) 1 | d=7(c), e=10(f) |
| 8 | d (7) | (c,d) 7 | e=9(d) |
| 9 | e (9) | (d,e) 9 | 空，结束 |

总权重 `4+8+2+4+2+1+7+9 = 37`。步骤 3 中 c、h 的 key 同为 8，改取 h，便可得到 Kruskal 推演中含 `(a,h)` 的那棵树。**取出的 key 不必单调**：接入 c 的代价是 8，而接入下一个顶点 i 只需 2。

![双圈 i 和 f 已入树；g 可从 i 经权 6 接入，也可从 f 经权 2 接入，g–h 的权 1 尚不能接树](/clrs/figures/21-prim-frontier.svg)

*图 D · 步骤 5 刚结束，只画与下一步有关的四个顶点。i 曾把 g 的 key 设为 6；新入树的 f 把它降到 2，下一步才会确认 `(f,g)`。边 `(g,h)=1` 更轻，但此刻两端都在树外；等 g 入树，它才把 h 的 key 从 7 降到 1。*

#### 一样的选边原则，队列实现决定代价

无向邻接表总长为 `2m`，所有邻边检查加起来是 `O(m)`，而非每一轮都要扫 m 条边。原书队列每顶点只有一个条目；要得到下列堆界，须能用位标记在 `O(1)` 时间判断 `v ∈ Q`，还能用位置表／句柄直接定位堆中的 v（不能先线性查找它）。

| 实现 | EXTRACT-MIN | DECREASE-KEY | 总时间 |
|------|------------|--------------|--------|
| 带位置表的二叉堆 | n 次，各 `O(lg n)` | 至多 m 次，各 `O(lg n)` | `O((n+m) lg n)`；连通时 `O(m lg n)` |
| 带句柄的斐波那契堆 | n 次，各 `O(lg n)` 摊还 | 至多 m 次，各 `O(1)` 摊还 | `O(m + n lg n)` |
| 邻接矩阵 + 数组 | n 次，各扫 n 个顶点 | 单次修改 `O(1)`，每轮扫整行 | `O(n²)` |

二叉堆可以 `O(n)` 建好：根的 0 放堆顶，其余 ∞ 随意排。斐波那契堆的上述上界在 `m = ω(n)` 时才渐近优于二叉堆的上界；当 `m = Θ(n)` 时，两者均给出 `O(n lg n)`。稠密图也可用朴素数组，若边权由两点坐标按需计算，甚至不用存下整张矩阵。

**代码为何看起来没有 `DECREASE-KEY`？** Java `PriorityQueue` 和 Python `heapq` 不提供按顶点定位的减键。每次刷新便推入新的 `(key,顶点)`，旧条目留在堆里。它一定比新条目更重，所以旧条目被弹出时该顶点已经入树；检查 `inMST` 就能丢弃它。从根开始，只需把已有有限候选的顶点入堆，不必实际存储 `∞`。逻辑上的 Q 仍是**所有树外顶点**，不等于物理堆里的条目集。最坏有 `O(m)` 个条目、`O(m lg m)` 的堆操作总时间；在简单连通图上仍可写 `O(m lg n)`，但堆的空间不再是 `O(n)`。

---

## 同一输入的 Java 与 Python 实现

伪代码直接用顶点名，不涉及数组下标。代码中 `n ≥ 1`，顶点编号为 `0..n−1`（含两端），a…i 对应 0…8，根 r 为合法顶点。无向边 `(u,v,w)` 只输入一次，允许平行边；Prim 建双向邻接表，Kruskal 稳定排序、不改原列表。函数返回**选边顺序**，若图不连通则报告不存在生成树；单顶点返回空边集，总重 0。Java 的边权为 `int`，总重用 `long`。两份程序都用小型随机连通图比较两个算法，Python 另以穷举作为独立的最优值对照。

### Java

```java
import java.util.*;

public class MST {
    // ---------- 并查集（第 19 章）：路径压缩 + 按秩合并 ----------
    static class DSU {
        private final int[] parent, rank;

        DSU(int n) {
            parent = new int[n];
            rank = new int[n];
            for (int i = 0; i < n; i++) parent[i] = i;
        }

        int find(int x) {
            if (parent[x] != x) parent[x] = find(parent[x]); // 路径压缩
            return parent[x];
        }

        boolean union(int x, int y) {
            int px = find(x), py = find(y);
            if (px == py) return false;                      // 同树 ⇒ 成环
            if (rank[px] < rank[py]) parent[px] = py;
            else if (rank[px] > rank[py]) parent[py] = px;
            else { parent[py] = px; rank[px]++; }
            return true;
        }
    }

    // ---------- Kruskal：边列表排序 + 并查集，O(E lg E) ----------
    // 边用 int[]{u, v, w} 表示；返回 MST 的边
    static List<int[]> kruskal(int n, List<int[]> edges) {
        List<int[]> sorted = new ArrayList<>(edges);
        sorted.sort(Comparator.comparingInt(e -> e[2]));
        DSU dsu = new DSU(n);
        List<int[]> mst = new ArrayList<>();
        for (int[] e : sorted) {
            if (dsu.union(e[0], e[1])) {
                mst.add(e);
                if (mst.size() == n - 1) break;              // 集齐 |V|-1 条边提前结束
            }
        }
        if (mst.size() != n - 1) throw new IllegalArgumentException("图不连通");
        return mst;
    }

    // 邻接表 + 懒删除堆；连通图 O(m lg m)，简单图可写为 O(m lg n)。
    static List<int[]> prim(int n, List<int[]> edges, int r) {
        List<List<int[]>> adj = new ArrayList<>();           // adj[u] = {{v, w}, ...}
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(new int[]{e[1], e[2]});
            adj.get(e[1]).add(new int[]{e[0], e[2]});
        }
        int[] key = new int[n], pi = new int[n];
        boolean[] inMST = new boolean[n];
        Arrays.fill(pi, -1);
        // 对未入树的 v，pi[v] == -1 表示尚无接法，不占用任何 int 权值当作 ∞。
        // Java PriorityQueue 无高效 DECREASE-KEY ⇒ 懒删除：重复入堆，过期条目取出时跳过
        PriorityQueue<int[]> pq = new PriorityQueue<>(
                Comparator.comparingInt((int[] x) -> x[0]).thenComparingInt(x -> x[1]));
        pq.offer(new int[]{0, r});                           // {key, vertex}
        List<int[]> mst = new ArrayList<>();
        while (!pq.isEmpty()) {
            int u = pq.poll()[1];
            if (inMST[u]) continue;                          // 过期条目
            inMST[u] = true;
            if (u != r) mst.add(new int[]{pi[u], u, key[u]});
            for (int[] e : adj.get(u)) {
                int v = e[0], w = e[1];
                if (!inMST[v] && (pi[v] == -1 || w < key[v])) {
                    key[v] = w;
                    pi[v] = u;
                    pq.offer(new int[]{w, v});               // 旧条目留在堆里自然失效
                }
            }
        }
        if (mst.size() != n - 1) throw new IllegalArgumentException("图不连通");
        return mst;
    }

    static long totalWeight(List<int[]> mst) {
        long sum = 0;
        for (int[] e : mst) sum += e[2];
        return sum;
    }

    // 原书图 21.1：9 个顶点，14 条无向边。
    static List<int[]> clrsGraph() {
        return Arrays.asList(
            new int[]{0, 1, 4},  new int[]{0, 7, 8},  new int[]{1, 2, 8},
            new int[]{1, 7, 11}, new int[]{2, 3, 7},  new int[]{2, 5, 4},
            new int[]{2, 8, 2},  new int[]{3, 4, 9},  new int[]{3, 5, 14},
            new int[]{4, 5, 10}, new int[]{5, 6, 2},  new int[]{6, 7, 1},
            new int[]{6, 8, 6},  new int[]{7, 8, 7});
    }

    static void show(String algorithm, List<int[]> tree) {
        System.out.print(algorithm + ":");
        for (int[] e : tree)
            System.out.printf(" %c-%c:%d", 'a' + e[0], 'a' + e[1], e[2]);
        System.out.println(" = " + totalWeight(tree));
    }

    public static void main(String[] args) {
        int n = 9;
        List<int[]> edges = clrsGraph();

        show("Kruskal", kruskal(n, edges));
        show("Prim", prim(n, edges, 0));

        // 随机对拍：500 个随机连通图，两算法权重必须一致
        Random rnd = new Random(42);
        for (int t = 0; t < 500; t++) {
            int V = 2 + rnd.nextInt(15);
            List<int[]> g = randomConnectedGraph(V, rnd);
            long wk = totalWeight(kruskal(V, g));
            long wp = totalWeight(prim(V, g, 0));
            if (wk != wp) throw new AssertionError("不一致: " + wk + " vs " + wp);
        }
        System.out.println("随机对拍 500 轮通过（Kruskal == Prim）");
    }

    static List<int[]> randomConnectedGraph(int n, Random rnd) {
        List<int[]> edges = new ArrayList<>();
        List<Integer> perm = new ArrayList<>();
        for (int i = 0; i < n; i++) perm.add(i);
        Collections.shuffle(perm, rnd);
        for (int i = 1; i < n; i++) {                        // 先生成一棵随机树保证连通
            int v = perm.get(i), u = perm.get(rnd.nextInt(i));
            edges.add(new int[]{u, v, 1 + rnd.nextInt(100)});
        }
        for (int i = 0; i < n; i++)                          // 再随机加边（允许重边，两算法均兼容）
            for (int j = i + 1; j < n; j++)
                if (rnd.nextDouble() < 0.3)
                    edges.add(new int[]{i, j, 1 + rnd.nextInt(100)});
        return edges;
    }
}
```

### Python

```python
import heapq
import itertools
import random


class DSU:
    """并查集（第 19 章）：路径压缩 + 按秩合并"""

    def __init__(self, n):
        self.parent = list(range(n))
        self.rank = [0] * n

    def find(self, x):
        if self.parent[x] != x:
            self.parent[x] = self.find(self.parent[x])  # 路径压缩
        return self.parent[x]

    def union(self, x, y):
        px, py = self.find(x), self.find(y)
        if px == py:
            return False                                # 同树 ⇒ 成环
        if self.rank[px] < self.rank[py]:
            self.parent[px] = py
        elif self.rank[px] > self.rank[py]:
            self.parent[py] = px
        else:
            self.parent[py] = px
            self.rank[px] += 1
        return True


def kruskal(n, edges):
    """Kruskal：边列表排序 + 并查集，O(E lg E)。edges = [(u, v, w)]，返回 MST 边列表"""
    dsu = DSU(n)
    mst = []
    for u, v, w in sorted(edges, key=lambda e: e[2]):
        if dsu.union(u, v):
            mst.append((u, v, w))
            if len(mst) == n - 1:                       # 集齐 |V|-1 条边提前结束
                break
    if len(mst) != n - 1:
        raise ValueError("图不连通")
    return mst


def prim(n, edges, r=0):
    """Prim：邻接表 + 懒删除堆；连通图 O(m lg m)，简单图可写为 O(m lg n)。"""
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
        adj[v].append((u, w))
    INF = float("inf")
    key = [INF] * n
    pi = [-1] * n
    in_mst = [False] * n
    key[r] = 0
    pq = [(0, r)]                                       # (key, vertex)；heapq 无 DECREASE-KEY ⇒ 懒删除
    mst = []
    while pq:
        _, u = heapq.heappop(pq)
        if in_mst[u]:                                   # 过期条目
            continue
        in_mst[u] = True
        if u != r:
            mst.append((pi[u], u, key[u]))
        for v, w in adj[u]:
            if not in_mst[v] and w < key[v]:
                key[v] = w
                pi[v] = u
                heapq.heappush(pq, (w, v))
    if len(mst) != n - 1:
        raise ValueError("图不连通")
    return mst


# 原书图 21.1：a=0, b=1, …, i=8，每条无向边只记录一次。
CLRS = [(0, 1, 4), (0, 7, 8), (1, 2, 8), (1, 7, 11), (2, 3, 7), (2, 5, 4),
        (2, 8, 2), (3, 4, 9), (3, 5, 14), (4, 5, 10), (5, 6, 2), (6, 7, 1),
        (6, 8, 6), (7, 8, 7)]


def weight(mst):
    return sum(w for _, _, w in mst)


def brute_force(n, edges):
    """小图暴力：枚举所有 |V|-1 条边的子集，无环即生成树，取最小权重"""
    best = float("inf")
    for combo in itertools.combinations(edges, n - 1):
        dsu = DSU(n)
        if all(dsu.union(u, v) for u, v, _ in combo):
            best = min(best, sum(w for _, _, w in combo))
    return best


def show(algorithm, tree):
    entries = (f"{chr(ord('a') + u)}-{chr(ord('a') + v)}:{w}" for u, v, w in tree)
    print(f"{algorithm}:", *entries, "=", weight(tree))


if __name__ == "__main__":
    n = 9
    show("Kruskal", kruskal(n, CLRS))
    show("Prim", prim(n, CLRS))

    # 随机对拍：2000 个小图，Kruskal / Prim / 暴力枚举三者对照
    rnd = random.Random(42)
    for _ in range(2000):
        V = rnd.randint(2, 6)
        edges = []
        perm = list(range(V))
        rnd.shuffle(perm)
        for i in range(1, V):                           # 先生成一棵随机树保证连通
            edges.append((perm[rnd.randrange(i)], perm[i], rnd.randint(1, 50)))
        for i in range(V):                              # 再随机加边（允许重边，三算法均兼容）
            for j in range(i + 1, V):
                if rnd.random() < 0.35:
                    edges.append((i, j, rnd.randint(1, 50)))
        wk, wp, wb = weight(kruskal(V, edges)), weight(prim(V, edges)), brute_force(V, edges)
        assert wk == wp == wb, (wk, wp, wb)
    print("随机对拍 2000 轮通过（Kruskal == Prim == 暴力枚举）")
```

两份程序的前两行相同。比较两个 8 的取舍，而不是逐条要求两棵树相同：

```
Kruskal: g-h:1 c-i:2 f-g:2 a-b:4 c-f:4 c-d:7 a-h:8 d-e:9 = 37
Prim: a-b:4 b-c:8 c-i:2 c-f:4 f-g:2 g-h:1 c-d:7 d-e:9 = 37
```

---

## 复杂度与易混点速查

下表以非空连通图为前提，时间按最坏上界（摊还处计总成本）；辅助空间不含已有输入。若从边列表新建邻接表，就要把这份存储算进去。

| 算法 | 数据结构 | 时间 | 空间 | 备注 |
|------|---------|------|------|------|
| Kruskal | 排序 + 并查集 | `O(m lg m)` | `O(n+m)` | 本实现复制边序列；并查集自身 `O(n)` |
| Prim | 索引二叉堆 | `O(m lg n)` | `O(n)` | 输入已是邻接表，每顶点至多一个条目 |
| Prim | 重复入堆 | `O(m lg m)` | `O(n+m)` | 本实现由边列表建邻接表，堆也可能长到 `O(m)` |
| Prim | 斐波那契堆 | `O(m + n lg n)` | `O(n)` | 已有邻接表和顶点句柄 |
| Prim | 矩阵 + 数组 | `O(n²)` | `O(n)` | 已有矩阵或可 `O(1)` 查询边权；矩阵自身占 `Θ(n²)` |

若边已经按非降序给出，Kruskal 可直接扫描，省去排序项；若输入天然是稠密矩阵，则朴素 Prim 避免了把所有边转成待排序的列表。

### 容易混淆的判断

| 易混点 | 辨析 |
|-------|------|
| Kruskal 森林 vs Prim 单树 | Kruskal 的 A 始终是**森林**（多棵树并行合并）；Prim 的 A 始终是**一棵**树 |
| 轻边 vs 安全边 | 尊重 A 的割上的轻边，对可扩充的 A 安全；安全边不必是穿过它的**每个**此类割的轻边（习题 21.1-2） |
| MST 唯一吗 | 不一定（图 A：(b,c)↔(a,h)）；但**总权重唯一**，且各 MST 的边权排序列表相同（习题 21.1-8） |
| 「最小」指什么 | 生成树恒有 \|V\|−1 条边，无从最小化边数；最小的是**总权重** |
| Prim 的 key ≠ Dijkstra 的 d | key 只看接到树的一条边，可以比刚取出的 key 小，也允许负值；d 描述从源点走到该点的整条路径 |
| 切分「尊重」A | A 中**没有边跨越**该切分；不是「A 跨越切分」 |
| 斐波那契堆何时更合算 | 比较时间上界：`m = ω(n)` 时渐近更优；`m = Θ(n)` 时与二叉堆同为 `O(n lg n)` |
| 提前退出 | Kruskal 集齐 \|V\|−1 条边即可停，剩下的边不必考察 |

---

## 题型迁移与习题

### 把选边规则用到具体题目

| 题号 | 题目 | 难度 | 考点 |
|-----|------|-----|------|
| 1584 | [连接所有点的最小费用](https://leetcode.cn/problems/min-cost-to-connect-all-points/) | 中 | 曼哈顿距离隐式给出完全图，数组 Prim 不用存边 |
| 1135 | [最低成本联通所有城市](https://leetcode.cn/problems/connecting-cities-with-minimum-cost/) | 中（会员） | 先判断是否能生成一棵树 |
| 1168 | [水资源分配优化](https://leetcode.cn/problems/optimize-water-distribution-in-a-village/) | 难（会员） | 加一个虚拟源点，把「打井」也转化为选边 |
| 1489 | [找到最小生成树里的关键边和伪关键边](https://leetcode.cn/problems/find-critical-and-pseudo-critical-edges-in-minimum-spanning-tree/) | 难 | 分清属于某棵 MST 与属于每棵 MST |
| 1697 | [检查边长度限制的路径是否存在](https://leetcode.cn/problems/checking-existence-of-edge-length-limited-paths/) | 难 | 离线按阈值只合并严格小于限制的边 |
| 1631 | [最小体力消耗路径](https://leetcode.cn/problems/path-with-minimum-effort/) | 中 | 按权从小到大合并，第一次接通两端的阈值就是瓶颈值 |
| 778 | [水位上升的泳池中游泳](https://leetcode.cn/problems/swim-in-rising-water/) | 难 | 相邻格子的接通阈值是两个高度的较大者 |
| 1579 | [保证图可完全遍历](https://leetcode.cn/problems/remove-max-number-of-edges-to-keep-graph-fully-traversable/) | 难 | 迁移并查集合并操作；优先共享边，并非按权求 MST |

**瓶颈路为什么能借用 MST？** 取 MST 中 s 到 t 的路径，删去其中一条最重边，令权重为 b。这一删把 s、t 分到割的两侧。若原图另有一条 s 到 t 的路，沿途每条边都比 b 轻，那条路必有一条更轻边跨割，可换下这条树边，与 MST 最优矛盾。因此树上路径使「最重一步」尽可能轻，但它的路径**总长度**不保证最短。相同思路用于单连接聚类：删去树中最大的 `k−1` 条边，可得到 k 个簇；并列权值可能给出不同划分。

### 原书习题：用条件判断正误

- **21.1-1** 全局最小权边必属某棵 MST：它是切分 `({u}, V-{u})` 的轻边，定理 21.1 ⇒ 安全。
- **21.1-2** Sabatier 猜想（安全 ⇒ 轻）不成立。反例：三角形 w(a,b)=1、w(b,c)=2、w(a,c)=2，A = ∅，切分 `({b}, {a,c})`：(b,c) 在某棵 MST {(a,b),(b,c)} 中 ⇒ 安全，但轻边是 (a,b)=1，(b,c) 不是轻边。
- **21.1-3、4** 换成「**存在某个**割」就不同了：从 MST 中删去其中一条边 e 所得的两个分量定义了一个割，e 必是其轻边，否则可以改进这棵树。各割的轻边却不能简单求并集当作答案，等权三角形即反例。
- **21.1-5** 环上最大权边 e 可删：若 e ∈ T，删 e 得切分，环上必有另一边 e′ 跨越，w(e′) ≤ w(e)，换入不增 ⇒ 有不含 e 的 MST。
- **21.1-6** 每个非平凡割都有唯一轻边 ⇒ MST 唯一：把一棵 MST 的任一条边删掉，它就是所成割的唯一轻边，因而每棵 MST 都必须包含它。逆命题不成立：`ab=bc=1、ac=2` 时答案只有 `{ab,bc}`，但隔开 b 的割有两条轻边。
- **21.1-7** 权重全正 ⇒ 最小总权连接子图必是树（有环则删环上一边仍连通、总权更小）；允许非正权则不然：三条边权均为 −1 的三角形，最优是把三条全拿（总权 −3）。
- **21.1-8、9** 在任一权重阈值 t，Kruskal 处理完权重 ≤ t 的边后，分量恰好是原图只保留这些边所得的分量；此时已取边数固定为 `n−分量数`。结合 21.2-1，所有 MST 的边权排序序列相同。另一个交换结论是：若 MST 在某顶点子集上诱导出**连通**子树，它也是原图在同一顶点子集上的 MST；否则能用更轻的子树替换，得到更轻的整树。
- **21.1-10** T 中边 (x,y) 权减 k：对含 (x,y) 的树 T′，w′(T′) = w(T′)−k ≥ w(T)−k = w′(T)；不含的更大 ⇒ T 仍是 MST。
- **21.1-11** 非树边 `(u,v)` 降权：加它后，在新形成的环上删一条最重边（可能就是它自己）。这等于在「不使用它」和「用它替换原来路径上的最重边」之间选更便宜的方案。在原树的邻接表中用 DFS 找 u 到 v 的路径即可，耗时 `O(n)`。
- **21.2-1** 任意 MST T 都能被 Kruskal 产出：同权边中把 T 的边排在前面，交换论证可知贪心选择恰好复现 T。
- **21.2-2** 邻接矩阵朴素 Prim：取最小 key 扫数组 `O(n)`，更新扫矩阵行 `O(n)`，共 n 轮，故总计 `O(n²)`。
- **21.2-3** 比较两种堆的上界：当 `m=Θ(n)`，二者都给出 `O(n lg n)`；当 `m=Θ(n²)`，斐波那契堆给出 `O(n²)` 而二叉堆给出 `O(n² lg n)`。
- **21.2-4** 边权是 `1..W` 的整数：计数排序耗时 `O(m+W)`，还要加上并查集 `O((n+m) α(n))`。若 `W=n` 或 W 是常数，连通图的总界为 `O(m α(n))`。
- **21.2-5** Prim 的 key **不能**照搬 Dijkstra 的单调桶指针：图 A 取出 8 后立刻出现 2。若权值仅有 `1..W`，用带句柄的桶链表实现 `O(1)` 移桶，每次从头找首个非空桶花 `O(W)`，合计 `O(m+nW)`，W 为常数时是线性时间。若 `W=n`，可给非空桶的编号加整数有序集合（如 van Emde Boas 树），仅在桶变空／非空时维护其编号，取得 `O((m+n) lg lg n)` 时间，而非声称桶指针全程只扫一次。
- **21.2-6** Borden 分治（对半分点、各自求 MST、用最轻跨越边连接）**错误**。反例：4 点图 (a,b)=4、(c,d)=5、(a,c)=1、(b,d)=2，划分 {a,b}|{c,d}：子 MST 4+5 加最轻跨越边 1 = 10，而真 MST = (a,c)+(b,d)+(a,b) = 7。
- **21.2-7** 若边权独立、均匀分布于 `[0,1)`，桶排序的期望成本为 `O(m)`；加并查集后 Kruskal 的期望界为 `O(m α(n))`，优于二叉堆 Prim 的一般上界。
- **21.2-8** 增加一个顶点及其 k 条关联边：只需在「旧 MST 的 `n−1` 条边 + k 条新边」上重跑 Kruskal。为何不必翻回旧边？任一不在旧树中的旧边，其两端早有一条每步都不比它重的旧树路径；同权时先处理旧树边，便不会需要这条边。简单图 `k ≤ n`，所以这样更新是 `O(n lg n)`。

### 原书思考题：交换还能证明什么？

- **21-1 次小生成树**：连通图中 `m ≥ n`、边权互异，MST 唯一但次小树未必唯一。某棵次小树只需将 MST 的一条边换成一条非树边；对非树边 `(u,v)`，应删 u–v 树路径上最重的一条。以每个顶点为起点在树上 DFS，`O(n²)` 预存所有路径最大边；枚举 m 条边，找最小的增量。已有 MST 时共 `O(n²+m)`。
- **21-2 稀疏图的收缩（MST-REDUCE）**：一轮内只从**未标记**的顶点 u 出发，选它最轻的关联边 `(u,v)`，再标记 u 和 v。u 此前仍是孤点，此次选择安全，即使有并列也不会闭环。收缩已选森林，去掉自环、平行边只留最轻的一条并记住它对应的原边。每个收缩分量至少含两个旧顶点，点数至多减半；一轮可在 `O(m)` 完成。做 `⌈lg lg n⌉` 轮（若只剩一点则提前结束）再跑斐波那契堆 Prim，总界为 `O(m lg lg n)`，适合很稀疏的图。
- **21-3 三个「似是而非」算法**：A（按权**降序**删边，删后仍连通就删）✓ 对——Kruskal 的反向对偶；B（任意序加边，不成环就加）✗ 只是某棵生成树，权重可任意差；C（任意序加边，成环则删环上最大边）✓ 对——环性质的反复应用。
- **21-4 瓶颈生成树**：这里要把**所有点**接通，而非只关心一对顶点。每棵 MST 都使树的最大边权尽量小，但反过来未必使总权重最小。判定瓶颈值是否 ≤ b，只需保留权重 ≤ b 的边看是否连通，耗时 `O(n+m)`；再用中位数分组、收缩已连通的分量，可在线性时间内求瓶颈生成树。

### 章末注记（第 603 页）

第一种 MST 算法可追溯到 Borůvka（1926）；Kruskal 在 1956 年发表其算法，通常称作 Prim 的算法（1957）早在 1930 年已由 Jarník 提出。原书还区分了几种不同的「快」：斐波那契堆 Prim 在 `m = Ω(n lg n)` 时已是 `O(m)`；针对稀疏图，Fredman–Tarjan 得到 `O(m lg* n)`，Gabow 等人进一步改进，Chazelle 则给出不依照贪心法的 `O(m α(m,n))` 算法。King 的线性算法是**验证**给定树；Karger–Klein–Tarjan 求树的线性时间是**期望**值；Fredman–Willard 的确定性线性算法则有**整数权重和机器字模型**前提。这些结论不能互换。

---

## 参考资料

- Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2022). *Introduction to Algorithms* (4th ed.). MIT Press. Chapter 21: Minimum Spanning Trees, pp. 585–603.
