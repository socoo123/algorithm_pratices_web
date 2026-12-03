# 第二十章：基本图算法（Elementary Graph Algorithms）

从同一个顶点出发，先走完身边的一圈，再向外扩张，能找到**边数最少的路径**；沿一条路尽量走到底，回头时记录谁先结束，却能判断**依赖次序和哪些顶点互相可达**。两种搜索都只需线性时间，为什么得到的证据如此不同？

按第四版印刷页阅读：**20.1 图的表示**（549–554 页）先确定「扫一遍邻居」要花多少钱；**20.2 广度优先搜索**（554–563 页）用队列找距离；**20.3 深度优先搜索**（563–572 页）用调用栈记录发现和完成；**20.4 拓扑排序**（573–576 页）与 **20.5 强连通分量**（576–581 页）各用一次完成次序，但只有前者要求输入无环。章末思考题与注记在 581–584 页。

记图为 `G = (V, E)`，以下用 `n` 表示顶点数、`m` 表示边数；`u → v` 是一条有向边，`u ⇝ v` 是一条路径（可以长为 0）。第 19 章的并查集能维护无向图的连通关系，却不能把有向边当成「合并两端」来判断互达。这里的搜索也将成为理解 Prim 和 Dijkstra 算法的起点，但那两种算法选取下一个顶点的依据并非 BFS 的层数。

---

## 20.1 图的表示：问的是查边，还是枚举邻居？

**邻接表**给每个顶点留一个表头，`Adj[u]` 只列从 `u` 一步能到达的顶点；有向图列出边，不自动补反向边。**邻接矩阵**先给顶点编号，`A[u,v] = 1` 表示这条边存在，否则为 0。原书图 20.1 是一张 5 个顶点、7 条边的无向图，编号 1–5；为方便复算，下表把每行邻居按编号升序列出（顺序不是图的一部分）。

![五个顶点的无向图，双圈顶点 2 分别连接 1、3、4、5](/clrs/figures/20-adjacency-graph.svg)

图 1｜从双圈顶点 2 出发能沿四条边走一步；因此下面第 2 行有四个邻居，也有四个 1。双圈不表示自环。

| 顶点 u | Adj[u] | A 的第 u 行（列 1、2、3、4、5） |
|---|---|---|
| 1 | 2, 5 | `0 1 0 0 1` |
| 2 | 1, 3, 4, 5 | `1 0 1 1 1` |
| 3 | 2, 4 | `0 1 0 1 0` |
| 4 | 2, 3, 5 | `0 1 1 0 1` |
| 5 | 1, 2, 4 | `1 1 0 1 0` |

无向边 `{2,5}` 在 `Adj[2]` 和 `Adj[5]` 中各贡献一项，矩阵则同时置 `A[2,5]`、`A[5,2]` 为 1。因此无向图表项总数是 `2m`（本例 14），矩阵关于主对角线对称，可以只存含对角线的上三角，但空间量级不变。有向边只贡献一个表项；有向自环 `u → u` 占一个对角元。

| 操作 | 普通邻接表（顺序扫描） | 邻接矩阵 |
|---|---|---|
| 存储 | `Θ(n+m)`，孤立点也要有表头 | `Θ(n²)`，与边数无关；无权矩阵可按位存 |
| 问 `u → v` 是否存在 | 最坏 `Θ(1 + deg⁺(u))` | `Θ(1)`，直接定位 |
| 枚举 u 的全部邻居 | `Θ(1 + deg⁺(u))` | `Θ(n)`，包括检查 0 |
| 枚举全图的边 | `Θ(n+m)` | `Θ(n²)` |

`deg⁺(u)` 是出度，无向图用度数。稀疏图且常遍历邻居，用表；图稠密，或大量问题只是「这两个顶点是否相邻」，矩阵可能更合适。用链表又不缓存长度，**连出度也要数表项**；动态数组若存长度，全体出度只需 `Θ(n)`，但算全体入度仍须扫每个表项，给终点计数。带权时表项存 `(v, w)`，矩阵存权值；若允许零权边，不能同时用 0 表示无边。顶点的 `u.d`、`u.π` 是属性，不必塞进所有相邻顶点的副本；按编号用平行数组即可。

**转置图 `Gᵀ`** 保留全部顶点，只翻转边。邻接表先建 `n` 个空表，再对每个 `v ∈ Adj[u]` 把 `u` 加进 `Adjᵀ[v]`，时间和新图空间都是 `Θ(n+m)`；矩阵则交换行列，显式构造耗时 `Θ(n²)`。翻转把「我能到谁」变成「谁能到我」，这是 20.5 的关键。

---

## 20.2 广度优先搜索：第一次发现就是最少边数

从一个已知源点 `s` 出发，BFS 最小化的是**边数**。若边权全为 1（或同一正常数），边数最少也就意味着总权重最小；任意权重则不作此保证。设真实距离 `δ(s,v)` 是所有 `s ⇝ v` 路径中最少的边数：源点为 0，不可达为 `∞`。BFS 在有向或无向图上都适用；有向图只能顺出边走。

### 队列中存着哪两层？

白色表示未发现，灰色表示已发现、尚未扫完邻居，黑色表示已扫完。下面保留书中过程名，顶点是名字，不要求名字从 1 开始。

```text
BFS(G, s)
    for each vertex u in G.V
        u.color = WHITE; u.d = ∞; u.π = NIL
    s.color = GRAY; s.d = 0
    Q = an empty FIFO queue
    ENQUEUE(Q, s)
    while Q is not empty
        u = DEQUEUE(Q)
        for each v in G.Adj[u]
            if v.color == WHITE
                v.color = GRAY; v.d = u.d + 1; v.π = u
                ENQUEUE(Q, v)
        u.color = BLACK
```

每次**检查 while 条件时**，队列恰含灰点。不要把这个不变式说成「每个时刻都一样」：刚出队的 `u` 仍是灰色，扫完才变黑。发现 `v` 时立即标灰、设置距离和前驱，**不是等出队才标**，否则两个邻居可能把同一个白点送进队列两次。

原书图 20.3 有九个顶点。下面完整给出同一张无向图的邻接表，每两列是一组「顶点、邻居」，邻居按字母序；例如 `u` 与 `v` 都邻接 `y`，但谁先出队，谁才可能成为它的前驱。

| 顶点 | 邻居 | 顶点 | 邻居 | 顶点 | 邻居 |
|---|---|---|---|---|---|
| r | s, t, w | s | r, u, v | t | r, u |
| u | s, t, y | v | s, w, y | w | r, v, x, z |
| x | w, y, z | y | u, v, x | z | w, x |

| 本轮处理 u | 首次发现的顶点（距离） | 扫完整行后 Q：队头在左 |
|---|---|---|
| 初始化 | s(0) | `s` |
| s | r(1), u(1), v(1) | `r u v` |
| r | t(2), w(2) | `u v t w` |
| u | y(2) | `v t w y` |
| v | 无，w 和 y 均已发现 | `t w y` |
| t | 无 | `w y` |
| w | x(3), z(3) | `y x z` |
| y | 无，x 已发现 | `x z` |
| x | 无 | `z` |
| z | 无 | 空 |

![BFS 前驱树：s 的孩子为 r、u、v；r 发现 t、w，u 发现 y，w 发现 x、z](/clrs/figures/20-bfs-tree.svg)

图 2｜只画**首次发现**的八条边，箭头由前驱指向孩子，数字是距 `s` 的边数。比如原图有 `y—x`，却不是树边：`w` 已先发现 `x`。改变同层邻居的扫描顺序可能改变树，但不会改变距离。

### 为什么不会漏掉更短的路？

1. **已写入的距离不会太小**（引理 20.1–20.2）。任意边 `u → v` 都有 `δ(s,v) ≤ δ(s,u)+1`。每个有限的 `d[v]` 又都有实际路径作证：沿 `π` 回溯到源点，每步距离减 1。所以 `d[v] ≥ δ(s,v)`，不可达者不会凭空获得有限值。
2. **FIFO 使距离不倒退**（引理 20.3、推论 20.4）。若队头距离为 `k`，队列形如「若干 `k`，接零个或若干 `k+1`」。取走队头不破坏顺序，而这轮所有新顶点都以 `k+1` 追加。由初始队列 `[s]` 归纳，入队与出队的距离序列各自非递减。
3. **距离也不会太大**（定理 20.5）。若有算错的可达顶点，选真实距离最小的一个 `v`。在其一条最短路上，紧前点 `u` 更近，因此 `d[u] = δ(s,u)`，一定会出队。扫到 `v` 时若仍是白色，直接得到正确的 `d[u]+1`；若早已发现，它的前驱一定不晚于本轮的 `u` 被处理，给出的距离至多 `d[u]+1`。两种情况都与「太大」矛盾。

前驱子图只收 `s` 和从 `s` 可达的顶点；每个非根恰有一个前驱，沿前驱距离严格递减，不可能成环。这就是**广度优先树**（引理 20.6），树上从根到每个顶点的唯一路径是原图的**一条**最短路，不是所有最短路。例如 `z ← w ← r ← s` 倒过来得到 `s → r → w → z`，长度 3。

```text
PRINT-PATH(G, s, v)
    if v == s
        print s
    elseif v.π == NIL
        print "no path"
    else
        PRINT-PATH(G, s, v.π)
        print v
```

检查 `v == s` 要在检查空前驱之前，源点到自身的路径是 `[s]`。这里的 `π` 必须是以同一个 `s` 为源得到的前驱表。打印耗时与输出顶点数成正比；下面的实现用一次回溯加一次反转，避免递归中反复复制整条路径。

**代价**：初始化全部顶点；每个可达点只出入队一次，且只扫描可达点的邻接表。若这些表共有 `mᵣ` 个表项，实际时间为 `Θ(n+mᵣ)`，故一般写 `O(n+m)`，最坏 `Θ(n+m)`，额外空间 `O(n)`。矩阵输入若有 `r` 个可达点，要扫 `r` 行，耗时 `Θ(n+rn)`，最坏 `Θ(n²)`；源点孤立时不会去扫不连通区域的边。

---

## 20.3 深度优先搜索：把一次调用记成一对括号

BFS 的 `d` 是距离。DFS 的 `d` 是**发现时间**，`f` 是**完成时间**，不是另一种距离。每次从最新发现且还有邻居未查的顶点继续，孩子返回才恢复父亲的邻接表扫描。外层试遍所有顶点；找不到白邻居只结束当前调用，不一定结束全图搜索。因此 DFS 的前驱子图包含**全体顶点**，可能是一片森林。

```text
DFS(G)
    for each u in G.V
        u.color = WHITE; u.π = NIL
    time = 0                         // 本次 DFS 的所有树共用这个时钟
    for each u in G.V
        if u.color == WHITE
            DFS-VISIT(G, u)

DFS-VISIT(G, u)
    time = time + 1; u.d = time; u.color = GRAY
    for each v in G.Adj[u]
        if v.color == WHITE
            v.π = u
            DFS-VISIT(G, v)
    time = time + 1; u.f = time; u.color = BLACK
```

每个顶点恰有两个事件，时钟走过 `1..2n`，必有 `u.d < u.f`。灰点此时是从树根到当前顶点的一条**活动调用链**，不像 BFS 的灰点可能分布在不同分支。每个邻接表完整扫一回，时间 `Θ(n+m)`；属性和最深调用栈共 `O(n)`。若改用显式栈，栈帧要记「该顶点的下一个邻居」，所有邻居处理完**退栈时**才记 `f`；只把邻居一次性全部压栈并立刻记完成，得不到这里的括号结构。

### 同一张图，读出时间戳和四类边

原书图 20.4 是图 20.2 的有向图换名：`1,2,3,4,5,6` 对应 `u,v,w,x,y,z`。本次按 `u,v,w,x,y,z` 尝试起树，邻居固定为 `u: v,x；v: y；w: y,z；x: v；y: x；z: z`。

| 时刻 | 刚发生的事 | 为什么继续／返回 |
|---|---|---|
| 1, 2, 3, 4 | 发现 u, v, y, x | 连续沿白邻居递归 |
| 5, 6, 7, 8 | 完成 x, y, v, u | x 看见灰色 v；回到 u 后发现 x 已黑 |
| 9, 10 | 外层从 w 再起树，发现 z | w 先看见已黑的 y，再走向白色 z |
| 11, 12 | 完成 z, w | z 的自环指向它自己，此时 z 是灰色 |

![两棵 DFS 树及发现完成时间：u 1/8、v 2/7、y 3/6、x 4/5；w 9/12、z 10/11](/clrs/figures/20-dfs-forest.svg)

图 3｜框内是 `d/f`，只画树边。第一棵树的时间段 `[1,8]` 包住了三个后代的时间段；第二棵树从 9 才开始。比如从 w 确实能到 y，但 y 不可能是 w 的后代。

**括号定理（20.7）**：两个不同顶点的闭区间 `[d,f]` 只能彼此分离，或一个严格包含另一个。一旦在 `u` 的调用中进入 `v`，就必须先退完 `v` 才能退出 `u`；若 `u` 已退出才发现 `v`，两段不相交。因此 `v` 是 `u` 的真后代，当且仅当 `u.d < v.d < v.f < u.f`（推论 20.8）。原书图 20.5 还有并列子树：`(s (z (y (x x) y) (w w) z) s) (t (v v) (u u) t)`。从左到右数 1–16，`y:[3,6]` 与 `w:[7,8]` 同在 `z:[2,9]` 之内，却互不包含。

**白路径定理（20.9）**：在刚发现 `u`（给 `u.d` 赋值、尚未将 `u` 染灰）的瞬间，存在从 `u` 到 `v` 的全白路径，当且仅当 `v` 最终是 `u` 的后代（允许 `v=u`）。若站在 `u` 已变灰的下一瞬叙述，只要求路径上**除起点外**全白。一个方向看树路径即可；反向若有例外，取白路径上第一个不进子树的顶点，其前一点在子树内，扫描这条边之前或当时就会发现它，而且 `u` 还没完成，矛盾。只说「可达」不够：图 3 中从 w 到 y 的路就不是白路径。

| 探索有向边 `p → q` 时 q 的状态 | 分类与事后判据 | 上例中的边 |
|---|---|---|
| 白：这条边发现 q | **树边 T**，`π[q]=p` | u→v、v→y、y→x、w→z |
| 灰：q 在当前栈上 | **后向边 B**，`q.d ≤ p.d < p.f ≤ q.f`，含自环 | x→v、z→z |
| 黑，且 `p.d < q.d` | **前向边 F**，q 是真后代，但不是由此边发现 | u→x |
| 黑，且 `q.d < p.d` | **交叉边 C**，`q.f < p.d`，可跨兄弟子树或不同树 | w→y |

树边与前向边具有同样的严格嵌套，仅看时间戳不能区分二者，还需前驱（这里同一对顶点没有平行边）。**无向图**中同一条边只按首次探索分类：要么发现白点，要么遇到栈上的祖先，所以只有树边和后向边（定理 20.10）。沿无向树边从孩子扫回父亲不是一个新的环；不要把同一条边的两个表项当作两条有向边来判环。

---

## 20.4 拓扑排序：按完成时间降序，不能按发现顺序

有向无环图（DAG）的拓扑序把**所有顶点**排成一列，使每条边 `u → v` 都有 `u` 在 `v` 前。约束是针对边，不是要求相邻位置之间有边。有向环会要求环首严格排在自己之前，所以有环时无解。

```text
TOPOLOGICAL-SORT(G)                 // 书中前提：G 是 DAG
    L = empty list
    run DFS(G), inserting each vertex at the head of L when it finishes
    return L
```

**为什么可以倒着读完成事件？** 有向图无环当且仅当 DFS 没有后向边（引理 20.11）。若有后向边，沿祖先到当前点的树路径再走此边就闭环；反过来，取环上最先被发现的点 `v`，从它沿环到紧前点 `u` 当时有白路径，所以 `u` 在它的子树中，`u → v` 就是后向边。自环也满足这个判据。

对 DAG 的任意边 `u → v`，扫描时 `v` 不可能灰。若白，先递归做完 `v` 才回 `u`；若黑，`v` 已做完而 `u` 尚未退出。两种情况都有 `v.f < u.f`，于是降序保证每条边都向前（定理 20.12）。完成时头插，或尾部追加、末尾一次反转，都是 `Θ(n+m)`；不需要另做 `O(n log n)` 的比较排序。对任意有向图也能列出完成逆序，**但它未必是拓扑序**；面向未知输入的函数应检测后向边、拒绝环。

![穿衣 DAG：内裤先于长裤与鞋，长裤先于鞋与腰带，袜子先于鞋，衬衫先于领带与腰带，后两者先于外套；手表独立](/clrs/figures/20-clothing-dag.svg)

图 4｜原书图 20.7 的九个物件。只画实际的九条约束，虚框手表没有入边或出边；没有箭头并不一定代表可交换，还要留意间接依赖。

在图 4 中，依次从仍为白色的衬衫、手表、内裤、袜子起树；衬衫先试领带再试腰带，内裤先试长裤再试鞋，长裤先试腰带再试鞋。完成次序如下：

| 树根 | 本树中的完成事件（括号为 f） |
|---|---|
| 衬衫 | 外套(4)、领带(5)、腰带(7)、衬衫(8) |
| 手表 | 手表(10) |
| 内裤 | 鞋(14)、长裤(15)、内裤(16) |
| 袜子 | 袜子(18) |

倒过来即 **袜子、内裤、长裤、鞋、手表、衬衫、腰带、领带、外套**。例如鞋必须晚于袜子和长裤，符合；它排在手表之前，却不要求先穿鞋才能戴手表。这是**一个**拓扑序，手表单独移到开头仍合法；链式依赖则可能只有一个拓扑序。

### 另一条路：Kahn 入度法（习题 20.4-5）

把全体入度为 0 的点入队。每次输出一个 `u`，对每条 `u → v` 将 `v` 的剩余入度减 1，**刚减到 0** 才入队。不变式是：入度计数等于来自**尚未输出**顶点的边数；零入度表示所有先决条件已经满足。非空 DAG 总有零入度点，否则不断逆着入边走，有限个顶点必重复而成环。若队列已空但仍有顶点没输出，剩余图必含环，**并非剩下的每个点都在环上**：`a → b → a` 再加 `b → c`，`c` 不在环上，同样无法输出。统计一次、删除一次，时间 `Θ(n+m)`，额外空间 `Θ(n)`。

---

## 20.5 强连通分量：为什么换图，还要换起点顺序？

强连通分量（SCC）是按包含关系**极大**的互达顶点集：任意两点之间两个方向都有路径。极大不是「全图最大」；每个顶点到自身有零长路径，无需自环也能自成分量。互达是一种等价关系，SCC 把所有顶点划分成不交的组。缩每组为一个点，只保留不同组之间的有向边、合并重复边，得到**分量图**。它必是 DAG：若跨组还能绕回来，用各组内的路径串接，环上的组本应是同一组（引理 20.13）。

```text
STRONGLY-CONNECTED-COMPONENTS(G)
    run DFS on G; record vertices as they finish
    build Gᵀ; mark all vertices unvisited for this new search
    for each u in reverse of the first pass's finish order
        if u is still unvisited
            run DFS-VISIT on Gᵀ from u
            output the vertices of this new tree as one component
```

第二遍只规定**外层选根**顺序：已访问的跳过；树内仍然顺转置邻接表走。不是在 `Gᵀ` 上再排一次完成时间，也不是对有环原图求拓扑序。翻转所有边不会改变互达关系，但会翻转所有跨分量的方向。

![原书图 20.9 的八个顶点与有向边，a、b、e 成环，c 与 d、f 与 g 两两互达，h 有自环](/clrs/figures/20-scc-graph.svg)

图 5｜双向箭头表示相反的两条边，`h ↺` 表示 `h → h`。例如 `b` 能走到 `c`，从 `c` 却回不到 `b`，所以它们不能合并。

### 手算两遍：降序的是顶点 f，比较的是分量的最大 f

为复现原书图 20.9 的时钟，第一遍外层取 `c,b,a,d,e,f,g,h`。固定邻接表：`a:b；b:c,e,f；c:g,d；d:c,h；e:a,f；f:g；g:f,h；h:h`。从 `c` 先入 `g`，依次完成 `f、h、g`，再走 `d` 并完成 `d、c`；第二棵从 `b` 入 `e` 再入 `a`，完成 `a、e、b`。

| 顶点 | a | b | c | d | e | f | g | h |
|---|---|---|---|---|---|---|---|---|
| 第一遍 `d/f` | 13/14 | 11/16 | 1/10 | 8/9 | 12/15 | 3/4 | 2/7 | 5/6 |

逆读完成事件：**b, e, a, c, d, g, h, f**。第二遍在 `Gᵀ` 开始，全员重新变白：

[播放第二遍 DFS：翻边后，谁能成为新根？](#transpose-search) · [直接看录屏（MP4）](media/20-transpose-search.mp4)

<!-- clrs-demo:transpose-search -->

![G 的八个顶点原位转置；双向边与自环保留，单向边反过来；第二遍按 b、e、a、c、d、g、h、f 扫描候选根](/clrs/figures/20-transpose-search.svg)

图 5b｜这是转置图 `Gᵀ`，不是分量图。首先清空八个访问位；每次只从尚未访问的候选根启动 DFS。同一棵树中的点构成一个新 SCC。

1. **从 b 收 `{b,a,e}`。** 沿转置边 `b → a → e` 发现三点。原图没有从别组进入这一组的边，所以转置后它也走不出去。外层轮到 `e、a` 时都跳过。
2. **从 c 收 `{c,d}`。** `c → b` 通到已经访问的 `b`，止步；`c → d` 才发现新点。随后跳过 `d`。
3. **从 g 收 `{g,f}`。** `g → c` 遇到已收组，`g → f` 发现新点。`f` 虽在候选根序列的末尾，却在此时就已访问。
4. **从 h 只收 `{h}`。** `h → d` 和 `h → g` 的终点已访问，`h → h` 的自环也不会发现新点。最后跳过 `f`，搜索结束。

<!-- /clrs-demo -->

![分量图中 a b e 的最大完成时间为 16，c d 为 10，f g 为 7，h 为 6；跨分量边都从大指向小](/clrs/figures/20-scc-condensation.svg)

图 6｜这是**原图**的分量图，框内数字取整组最大的第一遍 `f`。沿任意箭头数值都下降；第二遍沿反方向搜，通往别组的边只会指向更早收完的组。注意 `h.f=6` 大于 `f.f=4`，分量内各顶点在降序序列里不一定连续。

### 正确性：刚好收全一组的两个方向

设不同分量 `C → D` 间有边，`f(C)` 为 `C` 内最大的第一遍完成时间。证明 **`f(C) > f(D)`**（引理 20.14），分两种情况：

- 若先发现 C 中的点，此时 C、D 其余点都白；沿 C 内路径、跨分量边、D 内路径，从首点有白路径到达其余所有点。D 的每个点都先于首点完成。
- 若先发现 D 中的点，能走遍 D，却不能走回 C，否则两组互达。它完成时 C 仍全白，C 的完成时间只能更晚。

于是 `Gᵀ` 中的跨组边只从**较小**的最大完成时间指向**较大**的（推论 20.15）。归纳地假定第二遍此前每棵树恰收完一组：接下来最大的未访问 `f` 所在的组全白，组内仍互达，所以**一个也不漏**；它在 `Gᵀ` 中通向别组的边，只能指向最大完成时间更大的**已访问组**，所以**一个也不多**。这就是定理 20.16。第二遍的新根顺序对应原图**分量图**的一个拓扑序。两次完整 DFS、一次转置、一次线性逆读，总时间 `Θ(n+m)`，含转置图的额外空间 `Θ(n+m)`。

**顺序不能凭直觉互换（习题 20.5-3）。** 假如第二遍不转置，反而按 `f` **升序**扫描原图呢？用 `a ↔ b` 再加 `a → c`，第一遍从 `a` 开始先试 `b` 再试 `c`：`b.f=3, c.f=5, a.f=6`。错误版本先从 `b` 沿原边走 `b → a → c`，误报一组。正确版本在转置图按 `a,c,b` 扫，先收 `{a,b}`，再收 `{c}`。

---

## 可运行实现：Java 与 Python 共用编号和返回约定

邻接表的下标为 `0..n−1`，内层顺序就是扫描顺序；无向图须同时给出两个方向。BFS 的 `-1` 代表距离无穷或没有前驱；DFS 时间从 1 起，因此 `d=0` 表示白，`d≠0 且 f=0` 表示灰。完成逆序在递归返回时顺手写出，**不把「求完成逆序」与「验证 DAG」当成同一件事**。两种实现都按书使用递归 DFS；最坏 `n` 层可能超过语言调用栈，长链输入应改用保存邻接位置的显式栈，不靠提高进程递归限额保证安全。

### Java

```java
import java.util.*;

public class GraphAlgos {
    // g[u] 按给定次序枚举 u 的所有出边终点。
    static int[][] bfs(int[][] g, int s) {
        int[] d = new int[g.length], pi = new int[g.length];
        Arrays.fill(d, -1);
        Arrays.fill(pi, -1);
        Deque<Integer> q = new ArrayDeque<>();
        d[s] = 0;
        q.addLast(s);
        while (!q.isEmpty()) {
            int u = q.removeFirst();
            for (int v : g[u]) if (d[v] == -1) {
                d[v] = d[u] + 1;
                pi[v] = u;
                q.addLast(v);
            }
        }
        return new int[][] {d, pi};
    }

    static List<Integer> path(int[] pi, int s, int v) {
        List<Integer> result = new ArrayList<>();
        if (v != s && pi[v] == -1) return result;
        for (; v != -1; v = pi[v]) result.add(v);
        Collections.reverse(result);
        return result;
    }

    static class Forest {
        final int[] d, f, pi, order;
        int time, slot;
        boolean hasBackEdge;

        Forest(int[][] g) {
            int n = g.length;
            d = new int[n]; f = new int[n]; pi = new int[n]; order = new int[n];
            Arrays.fill(pi, -1);
            slot = n;
            for (int u = 0; u < n; u++) if (d[u] == 0) visit(g, u);
        }

        void visit(int[][] g, int u) {
            d[u] = ++time;
            for (int v : g[u]) {
                if (d[v] == 0) {
                    pi[v] = u;
                    visit(g, v);
                } else if (f[v] == 0) {
                    hasBackEdge = true;        // 有向图的边指向灰点
                }
            }
            f[u] = ++time;
            order[--slot] = u;                 // 最早完成的写在最右
        }
    }

    static int[] topoDfs(int[][] g) {
        Forest forest = new Forest(g);
        if (forest.hasBackEdge) throw new IllegalArgumentException("有向环");
        return forest.order;
    }

    static int[] topoKahn(int[][] g) {
        int n = g.length, used = 0;
        int[] in = new int[n], order = new int[n];
        for (int[] row : g) for (int v : row) in[v]++;
        Deque<Integer> q = new ArrayDeque<>();
        for (int u = 0; u < n; u++) if (in[u] == 0) q.addLast(u);
        while (!q.isEmpty()) {
            int u = q.removeFirst();
            order[used++] = u;
            for (int v : g[u]) if (--in[v] == 0) q.addLast(v);
        }
        if (used != n) throw new IllegalArgumentException("有向环");
        return order;
    }

    static int[][] transpose(int[][] g) {
        int n = g.length;
        int[] count = new int[n];
        for (int[] row : g) for (int v : row) count[v]++;
        int[][] gt = new int[n][];
        for (int v = 0; v < n; v++) gt[v] = new int[count[v]];
        Arrays.fill(count, 0);
        for (int u = 0; u < n; u++)
            for (int v : g[u]) gt[v][count[v]++] = u;
        return gt;
    }

    static void collect(int[][] gt, int u, boolean[] seen, List<Integer> part) {
        seen[u] = true;
        part.add(u);
        for (int v : gt[u]) if (!seen[v]) collect(gt, v, seen, part);
    }

    static List<List<Integer>> scc(int[][] g) {
        int[] order = new Forest(g).order;     // 此处允许后向边
        int[][] gt = transpose(g);
        boolean[] seen = new boolean[g.length];
        List<List<Integer>> parts = new ArrayList<>();
        for (int u : order) if (!seen[u]) {
            List<Integer> part = new ArrayList<>();
            collect(gt, u, seen, part);
            parts.add(part);
        }
        return parts;
    }

    public static void main(String[] args) {
        int[][] g = {{1, 3}, {4}, {4, 5}, {1}, {3}, {5}}; // u,v,w,x,y,z
        int[][] b = bfs(g, 2);                            // w 为源
        System.out.println(Arrays.toString(b[0]));
        System.out.println(path(b[1], 2, 1));
        Forest forest = new Forest(g);
        System.out.println(Arrays.toString(forest.d));
        System.out.println(Arrays.toString(forest.f));
        System.out.println(scc(g));
    }
}
```

### Python

```python
from collections import deque


def bfs(g, s):
    d, pi = [-1] * len(g), [-1] * len(g)
    d[s] = 0
    q = deque([s])
    while q:
        u = q.popleft()
        for v in g[u]:
            if d[v] == -1:
                d[v], pi[v] = d[u] + 1, u
                q.append(v)
    return d, pi


def path(pi, s, v):
    if v != s and pi[v] == -1:
        return []
    result = []
    while v != -1:
        result.append(v)
        v = pi[v]
    result.reverse()
    return result


def dfs(g):
    n = len(g)
    d, f, pi = [0] * n, [0] * n, [-1] * n
    finished = []
    time = 0
    has_back_edge = False

    def visit(u):
        nonlocal time, has_back_edge
        time += 1
        d[u] = time
        for v in g[u]:
            if d[v] == 0:
                pi[v] = u
                visit(v)
            elif f[v] == 0:
                has_back_edge = True
        time += 1
        f[u] = time
        finished.append(u)

    for u in range(n):
        if d[u] == 0:
            visit(u)
    finished.reverse()
    return d, f, pi, finished, has_back_edge


def topo_dfs(g):
    _, _, _, order, cyclic = dfs(g)
    if cyclic:
        raise ValueError("有向环")
    return order


def topo_kahn(g):
    in_degree = [0] * len(g)
    for row in g:
        for v in row:
            in_degree[v] += 1
    q = deque(u for u, degree in enumerate(in_degree) if degree == 0)
    order = []
    while q:
        u = q.popleft()
        order.append(u)
        for v in g[u]:
            in_degree[v] -= 1
            if in_degree[v] == 0:
                q.append(v)
    if len(order) != len(g):
        raise ValueError("有向环")
    return order


def transpose(g):
    gt = [[] for _ in g]
    for u, row in enumerate(g):
        for v in row:
            gt[v].append(u)
    return gt


def scc(g):
    _, _, _, order, _ = dfs(g)
    gt = transpose(g)
    seen = [False] * len(g)
    parts = []

    def collect(u, part):
        seen[u] = True
        part.append(u)
        for v in gt[u]:
            if not seen[v]:
                collect(v, part)

    for u in order:
        if not seen[u]:
            part = []
            collect(u, part)
            parts.append(part)
    return parts


if __name__ == "__main__":
    g = [[1, 3], [4], [4, 5], [1], [3], [5]]  # u,v,w,x,y,z
    distances, parents = bfs(g, 2)
    print(distances)
    print(path(parents, 2, 1))
    d, f, _, _, _ = dfs(g)
    print(d)
    print(f)
    print(scc(g))
```

两段程序对同一个有向图（原书图 20.2／20.4）输出：

```text
[-1, 3, 0, 2, 1, 1]
[2, 4, 3, 1]
[1, 2, 9, 4, 3, 10]
[8, 7, 12, 5, 6, 11]
[[2], [5], [0], [1, 3, 4]]
```

第一行是从 `w` 出发的 BFS，`u` 不可达，回溯到 `v` 的路径是 `w → y → x → v`。中间两行是**另起一次** DFS，按下标即字母序起树，时间对应图 3。最后一行分组为 `{w}`、`{z}`、`{u}`、`{v,x,y}`；`z` 的自环不让它与 `w` 互达。无向图 20.1 用同一份 BFS，把编号减 1 输入，从原编号 1 出发，按原编号排列的距离为 `[0,1,2,2,1]`；到原编号 3 的路径按**原编号**写作 `1 → 2 → 3`。

---

## 读完怎样选算法？

| 问题 | 应保存的证据 | 邻接表时间；额外空间 |
|---|---|---|
| 从 s 到 v 最少走几条边？ | BFS 的 `d`；要路径再保留 `π` | `O(n+m)`；`O(n)` |
| 谁在谁的递归子树里？有向图是否有环？ | DFS 的 `[d,f]`；遇灰说明后向边 | `Θ(n+m)`；`Θ(n)` |
| 给出可行依赖次序 | DAG 上完成逆序；或反复输出零入度点 | `Θ(n+m)`；`Θ(n)` |
| 谁和谁能互相到达？ | 原图记录完成顺序，转置图按逆序选根，一棵树一组 | `Θ(n+m)`；`Θ(n+m)`（含转置） |

### 原书练习与迁移

- **20.1-6：全能汇点。** 若 `A[i,j]=1`，顶点 `i` 不可能出度为 0；若 `A[i,j]=0` 且 `i≠j`，顶点 `j` 不可能接收其余每个点的边。用一个候选与每个新顶点比较，最后再验证候选的整行全 0、该列非对角全 1，`O(n)`，不必读完整个矩阵。
- **20.2-7 与思考题 20-1：BFS 分层。** 无向图中每条可达边两端距离差的绝对值至多 1，否则沿此边就能缩短较远一端的路。在简单无向图的 **BFS 树**上分类，非树边只能是交叉边。要把摔跤手按对立关系分成两阵营，可在**每个连通块**从任意一点 BFS，按距离奇偶染色；若一条边两端同色则无解。
- **20.4-1：检验拓扑序。** 图 20.8 用字母序起树、每行邻居也按字母序，完成逆序为 `p n o s m r y v x w z u q t`。检验拓扑序不要只比一份答案：先保证顶点恰各出现一次，再检查每条 `u → v` 的 `pos[u] < pos[v]`。
- **20.5-1：加边。** 不删旧路，原有互达对不可能拆开。若新边在分量图上闭合了环，可能一次合并多个分量；否则分量数不变。
- **思考题 20-2：割点与桥。** 无向图的 DFS 不仅能记发现时间，还可记录后代借非树边能回到多早的祖先。若孩子一侧无法绕回父亲或其祖先，删除父子间的树边就会切断两侧。
- **思考题 20-3：欧拉回路。** 在强连通有向图中，每点入度等于出度是欧拉回路的充要条件：出入配平使沿未用边走出的路能闭合；有剩余边就从已有回路上的顶点另起一个圈并拼入。每条边只取一次。
- **思考题 20-4：可达的最小标号。** 先缩 SCC：每组从组内最小者开始，按分量图逆拓扑序合并各后继的答案，取标号最小的那个**顶点**，仍为 `Θ(n+m)`。
- **思考题 20-5：平面图上的插入与查询。** 每点保留最新邻居，查询只读一次；插入时为每个旧邻居更新这项记录，同时从这些邻居中选出最新者给新点。单次插入可能很贵，但建图至今发生的邻居更新总数受平面图总边数 `O(n)` 的约束。

原书出处：Cormen、Leiserson、Rivest、Stein，*Introduction to Algorithms*，第 4 版，第 20 章，549–584 页。章末注记把 BFS 联系到 Moore 的迷宫寻路与 Lee 的布线；Hopcroft 与 Tarjan 强调稀疏图的邻接表及 DFS 的算法价值。这里的两遍 SCC 算法归于 Kosaraju 与 Sharir；Tarjan 的单遍 DFS 是另一种算法，不能简单删去本节的第二遍。Knuth 最早给出了线性时间的拓扑排序算法。

### 对应题型

| 练习 | 读题时先问 |
|---|---|
| [200 · 岛屿数量](https://leetcode.cn/problems/number-of-islands/)、[695 · 岛屿的最大面积](https://leetcode.cn/problems/max-area-of-island/)、[547 · 省份数量](https://leetcode.cn/problems/number-of-provinces/) | 一次从白点起搜能收完哪个无向连通块？ |
| [733 · 图像渲染](https://leetcode.cn/problems/flood-fill/)、[130 · 被围绕的区域](https://leetcode.cn/problems/surrounded-regions/)、[133 · 克隆图](https://leetcode.cn/problems/clone-graph/) | 发现时怎样标记，才能避免反复展开同一顶点？ |
| [994 · 腐烂的橘子](https://leetcode.cn/problems/rotting-oranges/)、[1091 · 二进制矩阵中的最短路径](https://leetcode.cn/problems/shortest-path-in-binary-matrix/)、[127 · 单词接龙](https://leetcode.cn/problems/word-ladder/) | 哪些是第 0 层？答案数的是边、格子还是单词？ |
| [785 · 判断二分图](https://leetcode.cn/problems/is-graph-bipartite/)、[886 · 可能的二分法](https://leetcode.cn/problems/possible-bipartition/) | 有没有尚未染色的连通块、同色的边？ |
| [207 · 课程表](https://leetcode.cn/problems/course-schedule/)、[210 · 课程表 II](https://leetcode.cn/problems/course-schedule-ii/)、[802 · 找到最终的安全状态](https://leetcode.cn/problems/find-eventual-safe-states/) | 前置关系的方向是什么？应从零入度开始，还是在转置图上剥离？ |
| [2192 · 有向无环图中一个节点的所有祖先](https://leetcode.cn/problems/all-ancestors-of-a-node-in-a-directed-acyclic-graph/)、[2050 · 并行课程 III](https://leetcode.cn/problems/parallel-courses-iii/) | 顶点就绪时，哪些前驱信息已经可用？ |
| [2360 · 图中的最长环](https://leetcode.cn/problems/longest-cycle-in-a-graph/)、[1192 · 查找集群内的关键连接](https://leetcode.cn/problems/critical-connections-in-a-network/) | 前者利用出度至多 1 的有向结构；后者问**无向桥**，不要用有向 SCC 分组代替桥判定。 |
