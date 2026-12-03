# 第 25 章：二分图中的匹配（Matchings in Bipartite Graphs）

给助教候选人安排面试，每个时段只能约一人。若只知道谁何时有空，就该让**尽量多的人**得到面试；若双方各有愿望清单，就可能要求**没有两人想撇开安排另配**；若每种搭配都有可相加的收益，则该让**总收益最高**。三问都要配对，却不能用同一个「最优」来回答。

| 阅读路线（第 4 版印刷页） | 输入与目标 | 怎样知道做到了？ |
|---|---|---|
| 25.1 再论最大二分匹配，705–716 页 | 边表示可配，最大化边数 | 不再有增广路；Hopcroft–Karp 用 `O(E√V)` 时间（无孤立点时） |
| 25.2 稳定婚姻，716–723 页 | 双方等大，严格排列全部异侧成员，求稳定配对 | 任意未配成的一对至少有一方更喜欢现任；Gale–Shapley 用 `O(n²)` 时间 |
| 25.3 指派问题，723–739 页 | 给定方阵，每行每列各选一次，最大化所选权重之和 | 权重和达到可行标号给出的上界；匈牙利算法原书基本版 `O(n⁴)`，优化版 `O(n³)` |

第 24.3 节把面试安排化成容量为 1 的最大流，流量是配对数。本章不再显式加源、汇：已有的配对可以撤销，一次调整甚至能让多个人换时段而不挤走任何人。

---

## 25.1 再论最大二分匹配：一次找一批最短增广路

在无向二分图 `G = (L ∪ R, E)` 中，两部不相交，每条边跨两部。**匹配** `M` 是一个边集，其中任何两条边都没有公共端点。碰到匹配边的顶点叫已匹配，其余叫自由。先区分三个词：

| 名称 | 判据 | 能推出什么？ |
|---|---|---|
| 极大（maximal） | 不撤边就再也加不进一条边 | 局部条件，未必边数最多 |
| 最大（maximum cardinality） | 在所有匹配中边数最多 | 一定极大，但可能有人落单 |
| 完美（perfect） | 覆盖所有顶点 | 一定最大；两部等大是必要条件，不是充分条件 |

### 翻转一条路，为何恰好多一对？

**交错路**是匹配边与非匹配边交替的简单路径。**增广路**还要求两个端点都自由；从左侧自由点出发，沿非匹配边到右侧，如果对方已配，就沿它唯一的匹配边退回左侧，直到到达右侧自由点。首、末边自然都不在 `M` 中，但反过来只检查首、末边还不够：两端可能在路径外已配给别人。

下面沿用原书图 25.1 的图。表中列的是**全部**邻居，粗体是当前匹配 `M`；`ℓᵢ` 是左点，单元格中的数字 `j` 表示右点 `rⱼ`。

| 左点 | 右邻居 | 左点 | 右邻居 |
|---|---|---|---|
| ℓ₁ | 2、3 | ℓ₅ | 4、5、6、**7** |
| ℓ₂ | 1、**2** | ℓ₆ | 3、7 |
| ℓ₃ | 1、**3**、4、5、6 | ℓ₇ | **5**、8 |
| ℓ₄ | 2、3、7 | | |

现在有 4 对。取路径 `ℓ₆ → r₇ → ℓ₅ → r₅ → ℓ₇ → r₈`：撤掉 `ℓ₅–r₇、ℓ₇–r₅`，加入 `ℓ₆–r₇、ℓ₅–r₅、ℓ₇–r₈`。内部每个顶点都只是换了伴侣，两个端点由自由变为已配，所以新匹配有 5 对。这个操作叫取**对称差** `M ⊕ P`：只保留恰好属于两个边集之一的边。每条增广路的长度是奇数；若有 `k` 条**顶点互不相交**的增广路，一起翻转就净增 `k` 对（引理 25.1、推论 25.2）。

**若找不到增广路，会不会还有更大的匹配？** 假想有更大的匹配 `M*`，考察 `M ⊕ M*`。每点至多连一条 `M` 边和一条 `M*` 边，所以连通分量只能是孤立点、交错路径或交错偶环。环上两种边一样多；一条路径上二者至多差 1。`M*` 比 `M` 多出的每一条都需要一条「`M*` 边多 1」的路径来解释；这些路径都是 `M` 的增广路，而且彼此不交。因此**不存在增广路当且仅当匹配已经最大**（引理 25.3、推论 25.4，也称 Berge 判据）。

### Hopcroft–Karp 的一轮

逐条找路至多要成功增广 `V/2` 次，最后还要检查是否有路。Hopcroft–Karp 固定本轮开始时的 `M`，找长度**同为当前最短**的路，只选顶点互不相交的，直到再加不进一条。要求的是**极大的一组**，而非在所有选择中条数最多的一组。

```text
HOPCROFT-KARP(G)
1  M = ∅
2  repeat
3      let P = {P1, P2, ..., Pk} be a maximal set of vertex-disjoint
           shortest M-augmenting paths
4      M = M ⊕ (P1 ∪ P2 ∪ ··· ∪ Pk)
5  until P == ∅
6  return M
```

**第一步：定向。** 构造 `G_M`：非匹配边定向 `L → R`，匹配边定向 `R → L`。从自由左点到自由右点的有向简单路径，正好就是原图中从左向右看的增广路。

**第二步：多源 BFS 分层。** 所有自由左点的距离都从 0 起。若没有可达的自由右点，算法结束。否则令 `q` 为自由右点的最小距离；保留距离不超过 `q` 的顶点，并且**只保留从第 `i` 层到第 `i+1` 层的边**，得到有向无环图 `H`。不能只截掉远点而保留所有边，也不能只留一棵 BFS 树（同一点可能有多条最短来路）。在 `H` 中从第 0 层走到第 `q` 层的**自由右点**，得到的恰是所有最短增广路。

**第三步：只在这批候选路里做 DFS。** 原书从第 `q` 层的每个自由右点出发，在转置图 `Hᵀ` 中往回找。到达第 0 层即成功；某点首次发现后，本轮不再从它重复搜索。已选中的点不可再用，已搜尽却失败的分支也不可能靠删掉更多候选点变成功。因此所得集合极大。也可正向 DFS，但到最后一层时仍须检查右点是否自由，不能见到右点就收。

### 手推原书图 25.2–25.3：极大不等于最多

回到原来的 **4 对**（不是翻转五边路径之后的 5 对）。BFS 的层是：

| 层 | 顶点 | 说明 |
|----|------|------|
| 0 | `l₁, l₄, l₆` | 未匹配 `L`，BFS 多源起点 |
| 1 | `r₂, r₃, r₇` | 经非匹配边 `L → R` 到达 |
| 2 | `l₂, l₃, l₅` | 经匹配边 `R → L` 到达 |
| 3 | `r₁, r₄, r₅, r₆` | `r₅` 已匹配（只是路过层）；未匹配的 `r₁, r₄, r₆` 才是增广路终点 |

`r₅` 在第 3 层却已匹配，不能作终点；`ℓ₇、r₈` 分别在第 4、5 层，都不在 `H` 中。前面的五边路虽然能增广，却不是本轮候选。

![三条三边增广路，每行中间撤旧边，两侧加新边](/clrs/figures/25-shortest-batch.svg)

图 25-A　选中的路才画出。每行从一个自由左点走到一个自由右点，粗圈标出自由端点；虚线是要撤掉的匹配边，实线是要加入的边。三行不共用顶点，匹配数从 4 变为 7；所有左点都已配，不可能再多。

例如从 `r₁` 反向搜索时先选 `ℓ₂`，就能得到图中这三条。原书图 25.3 的顺序则先取 `ℓ₁ → r₃ → ℓ₃ → r₁`，再取 `ℓ₆ → r₇ → ℓ₅ → r₄`。第三个自由右点 `r₆` 只能回到已用的 `ℓ₃` 或 `ℓ₅`，所以两条也构成极大的一组。翻转后剩下 `ℓ₄` 未配，下一轮可以走 `ℓ₄ → r₂ → ℓ₂ → r₁ → ℓ₃ → r₆`，最短长度从 3 增至 5。

### 为什么只用 `O(√V)` 轮？

1. **成功轮之后最短增广路严格变长**（引理 25.5）。设刚选了 `k` 条长为 `q` 的路。新路若与它们顶点不交，也是旧匹配的增广路；长不可能小于 `q`，也不可能等于 `q`（否则还能再选一条）。若新路和某条旧路相交，交点在翻转后已配，因此新路必经过该点唯一的新匹配边，与旧路共用至少一条边。把新路也翻转一次，与轮初相比就多出 `k+1` 对，二者的对称差中至少有 `k+1` 条旧匹配的增广路，需要至少 `(k+1)q` 条边。共用边在对称差中抵消，边数严格小于 `kq + 新路长度`，故新路仍长于 `q`。
2. **短路用尽，剩余差距就小**（引理 25.6）。设最优匹配比当前多 `d` 对。由对称差分解，至少存在 `d` 条互不相交的增广路，每条要占 `q+1` 个或更多顶点，故 `d ≤ V/(q+1)`。至多经过 `⌈√V⌉` 个成功轮，或者已经结束，或者 `q ≥ √V`；此后差距不到 `√V`，每个成功轮至少填上一对。

一次定向、分层、DFS 加翻转合计 `O(V+E)`。书中假设无孤立点，此时 `V ≤ 2E`，总时间是 **`O(E√V)`**（定理 25.8），不是把顶点数和边数相加。若图有很多孤立点，先用 `O(V+E)` 剔除，连同预处理可写成 `O(V + E√V)`。邻接表及搜索状态合计 `O(V+E)` 空间。

---

## 25.2 稳定婚姻：稳定对谁最有利？

现在有 `n` 位提议者与 `n` 位接收者，每个人对异侧全部 `n` 人给出**严格**偏好（无并列），且都接受配对。这里要求一对一的完美匹配。按书中叫法，先让女性提议、男性接收；算法依赖角色而非性别。

**阻塞对**是未配在一起、但双方都严格偏爱彼此胜过现任的一对。稳定指**没有**阻塞对；仅有一方想换不算。它不是在求名次之和最小，也不是在说每个人都得第一志愿。

### 延迟接受：暂时留住最好的提议

女性提议版：自由女性按自己的偏好表**从高到低**依次求婚；男性接到求婚，自由就先订婚，已订婚且更喜欢新求婚者就**换掉**现任，否则拒绝。关键单调性（证明的骨架，值得记住）：

- 女性：求婚对象只会**越来越差**（按列表顺序往下走）；
- 男性：一旦订婚就永远订婚，且伴侣只会**越来越好**（只会为更喜欢的人换）。

这里的「接受」都是暂时的；失去婚约后，从上次停下的地方继续，而不是从榜首重来。实现时用队列挑自由提议者，用逆排名 `rank[m][w]` 让接收者在常数时间内比较两人。

```text
GALE-SHAPLEY(men, women, rankings)
1  assign each woman and man as free
2  while some woman w is free
3      let m be the first man on w's ranked list to whom she has not proposed
4      if m is free
5          w and m become engaged to each other (and not free)
6      elseif m ranks w higher than the woman w' he is currently engaged to
7          m breaks the engagement to w', who becomes free
8          w and m become engaged to each other (and not free)
9      else m rejects w, with w remaining free
10 return the stable matching consisting of the engaged pairs
```

### 同一组偏好：先看提议，再找阻塞对

原书第 717 页的偏好表，从左到右依次降序。代码的女性编号依次是 Wanda、Emma、Lacey、Karen；男性编号依次是 Oscar、Davis、Brent、Hank，均从 0 开始。

| 女性 | 偏好 | 男性 | 偏好 |
|------|------|------|------|
| Wanda | Brent, Hank, Oscar, Davis | Oscar | Wanda, Karen, Lacey, Emma |
| Emma | Davis, Hank, Oscar, Brent | Davis | Wanda, Lacey, Karen, Emma |
| Lacey | Brent, Davis, Hank, Oscar | Brent | Lacey, Karen, Wanda, Emma |
| Karen | Brent, Hank, Davis, Oscar | Hank | Lacey, Wanda, Emma, Karen |

自由队列初始为 `Wanda, Emma, Lacey, Karen`，被拒或被替换的人回到队尾。下表按文末实现的先入先出顺序：

| 步 | 求婚 | 结果 |
|----|------|------|
| 1 | Wanda → Brent | Brent 自由，订婚 |
| 2 | Emma → Davis | Davis 自由，订婚 |
| 3 | Lacey → Brent | Brent 更喜欢 Lacey，抛弃 Wanda |
| 4 | Karen → Brent | 被拒（Brent 留 Lacey） |
| 5 | Wanda → Hank | Hank 自由，订婚 |
| 6 | Karen → Hank | Hank 更喜欢 Wanda，拒绝 Karen |
| 7 | Karen → Davis | Davis 更喜欢 Karen，抛弃 Emma |
| 8 | Emma → Hank | 被拒（Hank 留 Wanda） |
| 9 | Emma → Oscar | Oscar 自由，订婚，全员匹配，结束 |

结果按女性编号记为 `[3, 0, 2, 1]`：Wanda–Hank、Emma–Oscar、Lacey–Brent、Karen–Davis。Karen 更想去 Brent 或 Hank，但这两人都更喜欢自己的现任。

![换配后的 Karen 与 Davis 互为阻塞对](/clrs/figures/25-blocking-pair.svg)

图 25-B　若保留其余两对，却把 Emma 换给 Davis、Karen 换给 Oscar，仍然有四对。看偏好表：Karen 更想选 Davis，Davis 也更想选 Karen。图中的虚线双箭头就是这个新方案不稳定的证据。

### 从「最终稳定」到「提议方最优」

- **会配满吗？** 每人至多提议 `n` 次，因此总数不超过 `n²`。若还有自由女性却已提议给所有男性，则所有男性都曾订婚，且订婚后不会再自由。两边一样大，所有女性也应已订婚，矛盾。
- **会有阻塞对吗？** 假设 `w` 比起现任更想选 `m`。她一定已经向 `m` 提议过，而且被他拒绝或替换过。`m` 当时就留了更喜欢的人，以后只会换得更好，所以他不想和 `w` 换配。这就证明了稳定性和稳定匹配的存在（定理 25.9）。
- **为什么每位提议者都拿到自己在所有稳定匹配中的最好伴侣？** 称一对人「可稳定配对」，若存在某个稳定匹配让他们在一起。假设某次拒绝（包括解除婚约）是第一次拒绝可稳定配对的人：`m` 拒绝 `w`，留下更喜欢的 `w′`。取一个把 `m` 配给 `w` 的稳定匹配 `S`。若 `w′` 更喜欢她在 `S` 中的伴侣，她在向 `m` 提议前就一定被这位可稳定配对的人拒过，违背「第一次」。所以 `w′` 更喜欢 `m`；而 `m` 更喜欢 `w′`，二人阻塞 `S`，也矛盾。可见每个提议者错过的更高志愿都不可能是其稳定伴侣（定理 25.11）。
- **这是谁的最优？** 严格偏好下每人最好的可稳定伴侣唯一，所以换自由队列的次序不会换结果。每个接收者同时得到他在所有稳定匹配中的**最差**伴侣：若他在另一稳定匹配中配得更差，就会与此处的伴侣一起阻塞那个匹配。交换提议方，两侧结论对调（推论 25.12–25.13）。

把接收者的偏好转为逆排名表要 `Θ(n²)` 时间和空间。之后每次提议只查一次表、动常数个队列和伴侣项；最多 `n²` 次提议，故总时间 `O(n²)`（推论 25.10）。不建逆排名表、每次临时扫描一行，会多花一个 `n` 的因子。

原书另有一例，稳定不唯一。把女性依次记为 Monica、Phoebe、Rachel，男性记为 Chandler、Joey、Ross，两边都从 0 编号。女性的偏好依次为 `012、120、201`，男性的为 `120、201、012`。按女性编号，女方提议得 `[0,1,2]`（女方全得首选），男方提议时换算回女性编号得 `[2,0,1]`（男方全得首选）。还有一个稳定匹配 `[1,2,0]`：人人得次选，但每个人的首选都把自己排在末位。单靠选择提议顺序不能得到这个中间解。

**住院医师的容量变体（25.2-3）。** 学生提议，医院 `h` 有 `rₕ` 个名额，按单个学生的严格名次留人：没满就收，满了在旧人和新人中留下最好的 `rₕ` 人。学生和名额数可以不同；只有双方可接受，学生更想去，且医院有空额或愿换掉当前某人，才是阻塞。在这种按个人名次选人的模型中，延迟接受仍给出稳定分配。

---

## 25.3 指派问题：匈牙利算法怎样证明总收益最高？

完全二分图（`|L|=|R|=n`），边 `(l, r)` 带权 `w(l, r)`（匹配 `l` 与 `r` 的收益）。目标：在**完美匹配**中找总权重最大的。枚举全部 `n!` 个完美匹配不可行，匈牙利算法用「可行标号 + 等值子图」把问题变成反复找增广路。

### 用一个可核查的上界代替枚举

给每个左、右顶点一个标号（以下记为 `l.h、r.h`）。若每条边都有 `l.h + r.h ≥ w(l,r)`，就叫**可行标号**。取每行最大值作左标号，所有右标号取 0，一开始就可行（式 25.1–25.2）；行最大值即使是负数也照取。

**等值子图** `Gₕ`：只保留取等号的边（`l.h + r.h = w(l, r)`，即「要价刚好等于收益」的边）。核心定理：

> 若 `Gₕ` 里存在完美匹配 `M*`，则 `M*` 就是分配问题的最优解。

证明只用一次求和：任一完美匹配恰好覆盖每个顶点一次，把匹配边上的 `w ≤ l.h + r.h` 相加，就得到**这个匹配的权重 ≤ 全体标号之和**。若匹配边全在等值子图中，每条不等式都取等，它的权重便达到了所有完美匹配共有的上界（定理 25.14）。所以策略是保持匹配边取等，调整标号，直到匹配完美。这是原始–对偶方法：此时最大权完美匹配的权重等于最小可行标号和。

### 搜索不通时调标号，而不是宣告最优

```text
HUNGARIAN(G)
1  for each vertex l ∈ L
2      l.h = max{w(l, r) : r ∈ R}     // 式 (25.1)
3  for each vertex r ∈ R
4      r.h = 0                          // 式 (25.2)
5  let M be any matching in Gh (such as GREEDY-BIPARTITE-MATCHING)
6  from G, M, and h, form the equality subgraph Gh and GM,h
7  while M is not a perfect matching in Gh
8      P = FIND-AUGMENTING-PATH(GM,h)
9      M = M ⊕ P
10     update the equality subgraph Gh and GM,h
11 return M
```

`GREEDY-BIPARTITE-MATCHING` 依次看每个左点，有自由的等值邻居就配一个；它只保证极大，可用作起点，空匹配也可以。`FIND-AUGMENTING-PATH` 在**紧边**（取等号的边）中令非匹配边向右、匹配边向左，从所有自由左点做 BFS。碰到自由右点就沿前驱回溯并翻转，**不要求找一批最短路**。若队列为空但还未配满，不是原图无解，而是当前等值子图缺少出口。

设此时交错森林中两侧的已达顶点集为 `F_L、F_R`。对每条边算**松弛量** `s(l,r) = l.h + r.h − w(l,r) ≥ 0`。从森林向外跨一步，哪里最接近取等？

1. 在 `l ∈ F_L、r ∉ F_R` 的跨界边中取最小松弛量 `δ`（式 25.4）。左根非空，至少一个自由右点仍在森林外，原图又是完全的，所以有候选边。队列已搜空，没有一条这样的紧边，故 `δ > 0`。
2. 树内左点标号各**减** `δ`，树内右点标号各**加** `δ`，其他不变（式 25.5）。唯一可能变小的松弛量正是候选边上的，最多减到 0，不会破坏可行性。有至少一条新的跨界紧边可走。
3. 树内边两端一减一加，仍紧。每条匹配边的两端要么都在树内，要么都在树外：已配右点是经匹配边带其左伴侣入树的，已配左点也只能经这条边入树。因此匹配边都保住了。只有**树外左点指向树内右点**的旧紧边可能变松。保留前驱，从新出口继续，不用重新从根搜索（引理 25.15）。

### 在一个 3×3 矩阵上追踪两次调价

行是工人 `ℓ₁..ℓ₃`，列是任务 `r₁..r₃`。下表给出收益及初始标号：

| `l.h` \ `r.h` | 0 (`r₁`) | 0 (`r₂`) | 0 (`r₃`) |
|:---:|:---:|:---:|:---:|
| **9** (`l₁`) | **9** | 2 | 3 |
| **8** (`l₂`) | 1 | **8** | 6 |
| **9** (`l₃`) | **9** | 7 | 3 |

初始等值子图只有 `ℓ₁–r₁、ℓ₂–r₂、ℓ₃–r₁`。按行号先配 `ℓ₁–r₁、ℓ₂–r₂`，`ℓ₃` 想选的 `r₁` 已被占。上界是 `9+8+9 = 26`，还没有完美匹配达到它。

从唯一自由左点 `ℓ₃` 出发：

[播放两次调价：哪次只扩大森林，哪次找到自由右点？](#tight-frontier) · [直接看录屏（MP4）](media/25-tight-frontier.mp4)

| 步 | `F_L` | `F_R` | 事件 |
|----|-------|-------|------|
| 1 | `{l₃}` | `∅` | BFS：`(l₃,r₁)` 是等值边，`r₁` 已匹配 ⇒ `r₁`、`l₁` 入树；`l₁` 无新等值边，队列空 |
| 2 | `{l₃, l₁}` | `{r₁}` | `δ = min = 2`（边 `(l₃,r₂)`：`9+0-7`）；`l₁.h, l₃.h` 各减 2，`r₁.h` 加 2 ⇒ `l.h=(7,8,7)`，`r.h=(2,0,0)` |
| 3 | `{l₃, l₁}` | `{r₁}` | **新边 `(l₃,r₂)` 进入**；`r₂` 已匹配 `l₂` ⇒ `r₂`、`l₂` 入树；`l₂` 无新等值边，队列又空 |
| 4 | `{l₃, l₁, l₂}` | `{r₁, r₂}` | `δ = 2`（边 `(l₂,r₃)`：`8+0-6`）；`l.h=(5,6,5)`，`r.h=(4,2,0)` |
| 5 | — | — | **新边 `(l₂,r₃)` 进入**；`r₃` 未匹配 ⇒ 增广路 `l₃ → r₂ → l₂ → r₃` |
| 6 | — | — | `M ⊕ P = {(l₁,r₁), (l₃,r₂), (l₂,r₃)}`，完美，结束 |

<!-- clrs-demo:tight-frontier -->

![第二次调价的三条候选出口及其松弛量](/clrs/figures/25-tight-frontier.svg)

图 25-C　第 3 步末，只画从树内左点到唯一树外右点 `r₃` 的三条候选边。点旁的数是标号，边旁依次是收益和松弛量。从 `ℓ₁、ℓ₃` 到 `r₃` 都差 4，只有粗实线 `ℓ₂–r₃` 差 `8+0−6 = 2`。第 4 步调 `δ = 2`，这条边恰好变紧。

第一次调价先让 `ℓ₃–r₂` 变紧，只能经旧匹配把 `ℓ₂` 纳入树。第二次调价才到自由 `r₃`；翻转 `ℓ₃ → r₂ → ℓ₂ → r₃`，保留 `ℓ₁–r₁`。两个调价步骤都不改变匹配。

<!-- /clrs-demo -->

最后权重 `9 + 7 + 6 = 22`，标号和 `(5+6+5) + (4+2+0) = 22`。前者是可行方案的收益，后者是**所有完美匹配**的上界；二者相等才是最优证书。一次对称差撤掉 `ℓ₂–r₂`，用两条紧边换回一条紧边，净增一对。原书图 25.4–25.11 的 7×7 例子以同样方式得到证书 65。

### 为什么缓存每列的松弛量能少一个 `n`？

基本版至多增广 `n` 次；找一条路的过程中，每次调价至少新发现一个右点，因此调价至多 `n` 次。若每次调价都重扫 `n²` 条边算 `δ`、重建等值子图，加上搜索，每次增广 `O(n³)`，总计 `O(n⁴)`。

思考题 25-2 对每个树外右点 `r` 缓存 `slack[r] = min{s(l,r) : l ∈ F_L}`，并记住是谁给了这个最小值。这样只须扫一遍树外列就有 `δ = min slack[r]`；调价后各树外列的 `slack` 同减 `δ`；每加入一个左点时，也只须拿**这一行**更新各列一次。等值关系即时判断，不用重建图。每次增广至多纳入 `n` 行、选 `n` 列，花 `O(n²)`，总计 **`O(n³)`**。文末实现从一个自由左根开始；若选中列的松弛量已经为 0，就直接扩展（代码里 `delta = 0`），这不是队列搜空时的正调价。

方阵输入占 `Θ(n²)` 空间。缓存版不存所有紧边，只为两侧标号、各列松弛量、当前伴侣和前驱各留一维表，输入之外的工作空间是 `O(n)`。

### 建模边界：允许不配，还是必须配满？

| 原问题 | 如何转成方阵指派 |
|---|---|
| 完全方阵，要求完美，权重可负 | 原样求解。`[−5]` 唯一的完美匹配得 −5；不允许交白卷。最小成本则把成本取负再做最大化。 |
| 完全矩形，要求较小一侧人人有份 | 给较小一侧补虚拟顶点，虚拟边权 0。恰有两侧数量之差个真顶点与虚拟点配对，最后丢掉虚拟边。 |
| 原图不完全，可留人不配，只最大化总权重 | 补成边长为两侧较大规模的方阵。**只保留真实正权边的权重**，其余格（缺边、非正权边、虚拟点）均记 0。求完美指派后，只投影回被选的真实正权边。 |
| 原图不完全，要求使用真边的完美匹配 | 缺边是**禁止**，不是收益 0。先判是否有完美匹配；若用罚值做方阵，须确保任何含禁边的方案劣于任何合法方案，并检查结果没有禁边。 |

为什么第三行成立？允许不配时，删除负权边一定不亏，删除零权边也不影响目标。原图最优解保留正权边后，剩余行列总能补成方阵上的一个排列；补上的格权重非负，故方阵最优值不会更低。反之，任意排列删去全部零格，保留的真边就是原图的一个匹配且权重不变。两边界夹住，最优值相等；**不保证在总权重并列时边数最多**。

反例：原图矩阵是 `[[5, 缺边], [−7, −4]]`。只把缺边改 0 却保留负权、强制配满，两个排列得 `5−4 = 1` 或 `0−7 = −7`，都漏掉「只选 5」的最优解。按第三行处理成 `[[5,0],[0,0]]` 才能选出 5 并丢掉占位格。也可给**两侧**都添加足够的虚拟伴侣，用零收益表示不配、保留真实负权并禁止缺边；关键是每个真顶点都有不配的选择，而不是要求负权必须输给某条原本就存在的零边。

---

## Java 与 Python：从输入到配对

25.1 和 25.3 的图与手推把两侧顶点从 1 编号；以下输入、返回的伴侣下标都从 0 开始，`−1` 表示未配。Hopcroft–Karp 实现从**空匹配**起步，正向 DFS，不显式建转置图；把 `左 → 右 → 左` 压成一跳，所以最早到达自由右点的压缩层为 `end` 时，原图最短边数为 `2·end−1`。逐轮扫描全部左点的版本在保留孤立点时用 `O((V+E)√V)` 时间；可以先剔除它们。指派代码内部用 1 起始编号，`p[0]` 是本轮自由左根，`way[j]` 指向使第 `j` 列达到最小松弛量的前驱列；列 0 只是回溯的哨兵。

### Java

```java
import java.util.*;

public class HopcroftKarp {
    // adj[u] 是左点 u 的右邻居。右点编号 0..m-1；返回各左点的伴侣。
    public static int[] match(int[][] adj, int m) {
        int n = adj.length, inf = n + 1;
        int[] left = new int[n], right = new int[m], dist = new int[n];
        int[] next = new int[n], stack = new int[n];
        Arrays.fill(left, -1);
        Arrays.fill(right, -1);
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        while (true) {
            int end = inf;
            for (int u = 0; u < n; u++) {
                dist[u] = left[u] == -1 ? 0 : inf;
                if (dist[u] == 0) queue.add(u);
            }
            while (!queue.isEmpty()) {
                int u = queue.remove();
                if (dist[u] >= end) continue;
                for (int v : adj[u]) {
                    int w = right[v];
                    if (w == -1) end = dist[u] + 1;
                    else if (dist[w] == inf) {
                        dist[w] = dist[u] + 1;
                        queue.add(w);
                    }
                }
            }
            if (end == inf) return left;
            Arrays.fill(next, 0);
            for (int root = 0; root < n; root++) {
                if (left[root] != -1) continue;
                int top = 0;
                stack[0] = root;
                while (top >= 0) {
                    int u = stack[top];
                    if (next[u] == adj[u].length) {
                        dist[u] = inf;  // 本轮已搜尽，回退
                        top--;
                        continue;
                    }
                    int v = adj[u][next[u]++], w = right[v];
                    if (w == -1 && dist[u] + 1 == end) {
                        while (top >= 0) {
                            int x = stack[top--], old = left[x];
                            left[x] = v;
                            right[v] = x;
                            dist[x] = inf;  // 整条成功路径本轮不再用
                            v = old;
                        }
                    } else if (w != -1 && dist[u] + 1 < end && dist[w] == dist[u] + 1) {
                        stack[++top] = w;
                    }
                }
            }
        }
    }
}
```

```java
import java.util.*;

/**
 * Gale-Shapley 稳定婚姻（女性提议版），O(n²)
 * womenPref[w] = 女性 w 的偏好列表（男性编号，从最喜欢到最不喜欢）
 * menPref[m]   = 男性 m 的偏好列表（女性编号）
 * 返回 husband[w] = 与女性 w 订婚的男性
 */
public class GaleShapley {

    public static int[] galeShapley(int[][] womenPref, int[][] menPref) {
        int n = womenPref.length;

        // rank[m][w] = 女性 w 在男性 m 心中的名次（0 = 最喜欢），O(1) 比较
        int[][] rank = new int[n][n];
        for (int m = 0; m < n; m++) {
            for (int i = 0; i < n; i++) {
                rank[m][menPref[m][i]] = i;
            }
        }

        int[] husband = new int[n];   // husband[w]：w 当前订婚对象，-1 = 自由
        int[] fiance = new int[n];    // fiance[m]：m 当前订婚对象
        Arrays.fill(husband, -1);
        Arrays.fill(fiance, -1);
        int[] next = new int[n];      // next[w]：w 下一位要求婚者的下标

        ArrayDeque<Integer> freeWomen = new ArrayDeque<>();
        for (int w = 0; w < n; w++) freeWomen.add(w);

        while (!freeWomen.isEmpty()) {
            int w = freeWomen.poll();
            int m = womenPref[w][next[w]++];   // 向尚未拒绝过她的首选男性求婚
            if (fiance[m] == -1) {             // m 自由：直接订婚
                husband[w] = m;
                fiance[m] = w;
            } else if (rank[m][w] < rank[m][fiance[m]]) {
                // m 更喜欢 w：抛弃现任，与 w 订婚
                int ex = fiance[m];
                fiance[m] = w;
                husband[w] = m;
                husband[ex] = -1;
                freeWomen.add(ex);             // 被抛弃者重回自由队列
            } else {
                freeWomen.add(w);              // m 拒绝 w：w 继续排队
            }
        }
        return husband;
    }
}
```

```java
import java.util.*;

/**
 * 匈牙利算法：n×n 完全二分图的最大权完美匹配，O(n³)
 * w[i][j] 是整数收益，可为负；这里约定绝对值不超过 10^9，标号、松弛量和总和用 long。
 * 内部用 1-indexed，0 号是虚拟列；输入方阵可为空。
 */
public class Hungarian {

    /** 返回 matchL：matchL[i] = 与 l_i 配对的 r 下标 */
    public static int[] hungarianMatch(long[][] w) {
        int n = w.length;
        long[] lu = new long[n + 1];   // L 侧标号（书里的 l.h）
        long[] lv = new long[n + 1];   // R 侧标号（书里的 r.h）
        int[] p = new int[n + 1];      // p[j] = 与 r_j 匹配的 l_i
        int[] way = new int[n + 1];    // 交错树的父指针，用于回溯增广路

        // 默认可行标号（式 25.1/25.2）：lu = 行最大值，lv = 0
        for (int i = 1; i <= n; i++) {
            lu[i] = w[i - 1][0];
            for (int j = 1; j < n; j++)
                lu[i] = Math.max(lu[i], w[i - 1][j]);
        }

        for (int i = 1; i <= n; i++) {
            p[0] = i;
            int j0 = 0;                       // j0 = 当前交错树的"生长点"
            long[] slack = new long[n + 1];   // slack[j] = min(lu+lv-w)，思考题 25-2 的 σ
            Arrays.fill(slack, Long.MAX_VALUE);
            boolean[] used = new boolean[n + 1];
            do {
                used[j0] = true;
                int i0 = p[j0], j1 = -1;
                long delta = Long.MAX_VALUE;
                for (int j = 1; j <= n; j++) {
                    if (!used[j]) {
                        long cur = lu[i0] + lv[j] - w[i0 - 1][j - 1];
                        if (cur < slack[j]) { slack[j] = cur; way[j] = j0; }
                        if (slack[j] < delta) { delta = slack[j]; j1 = j; }
                    }
                }
                // δ 更新（式 25.5）：树内 L 减 δ，树内 R 加 δ，其余 slack 减 δ
                for (int j = 0; j <= n; j++) {
                    if (used[j]) { lu[p[j]] -= delta; if (j != 0) lv[j] += delta; }
                    else slack[j] -= delta;
                }
                j0 = j1;
            } while (p[j0] != 0);             // j0 落到未匹配 R：找到增广路

            do {                              // 沿 way 回溯，翻转匹配状态
                p[j0] = p[way[j0]];
                j0 = way[j0];
            } while (j0 != 0);
        }

        int[] matchL = new int[n];
        for (int j = 1; j <= n; j++) matchL[p[j] - 1] = j - 1;
        return matchL;
    }

    public static long totalWeight(long[][] w, int[] matchL) {
        long sum = 0;
        for (int i = 0; i < matchL.length; i++) sum += w[i][matchL[i]];
        return sum;
    }
}
```

### Python

```python
from collections import deque


def hopcroft_karp(adj, n, m):
    """从空匹配开始，返回 (最大配对数, 各左点的右伴侣)。"""
    left, right = [-1] * n, [-1] * m
    inf = n + 1
    size = 0
    while True:
        dist = [0 if v == -1 else inf for v in left]
        queue = deque(u for u in range(n) if dist[u] == 0)
        end = inf
        while queue:
            u = queue.popleft()
            if dist[u] >= end:
                continue
            for v in adj[u]:
                w = right[v]
                if w == -1:
                    end = dist[u] + 1
                elif dist[w] == inf:
                    dist[w] = dist[u] + 1
                    queue.append(w)
        if end == inf:
            return size, left

        nxt = [0] * n                       # 每条邻接记录本轮最多尝试一次
        for root in range(n):
            if left[root] != -1:
                continue
            stack = [root]
            while stack:
                u = stack[-1]
                if nxt[u] == len(adj[u]):
                    dist[u] = inf
                    stack.pop()
                    continue
                v = adj[u][nxt[u]]
                nxt[u] += 1
                w = right[v]
                if w == -1 and dist[u] + 1 == end:
                    while stack:
                        x = stack.pop()
                        left[x], right[v], v = v, x, left[x]
                        dist[x] = inf       # 路上所有左点不再参与本轮搜索
                    size += 1
                elif w != -1 and dist[u] + 1 < end and dist[w] == dist[u] + 1:
                    stack.append(w)


def gale_shapley(women_pref, men_pref):
    """稳定婚姻（女性提议版）O(n²)，返回 husband[w] = 与 w 订婚的男性"""
    n = len(women_pref)
    rank = [[0] * n for _ in range(n)]      # rank[m][w] = w 在 m 心中的名次
    for m in range(n):
        for i, w in enumerate(men_pref[m]):
            rank[m][w] = i

    husband = [-1] * n
    fiance = [-1] * n
    nxt = [0] * n                           # w 下一位求婚对象的下标
    free_women = deque(range(n))
    while free_women:
        w = free_women.popleft()
        m = women_pref[w][nxt[w]]
        nxt[w] += 1
        if fiance[m] == -1:                 # m 自由：直接订婚
            husband[w] = m
            fiance[m] = w
        elif rank[m][w] < rank[m][fiance[m]]:
            ex = fiance[m]                  # m 更喜欢 w：抛弃现任
            fiance[m] = w
            husband[w] = m
            husband[ex] = -1
            free_women.append(ex)
        else:
            free_women.append(w)            # m 拒绝 w
    return husband


def hungarian(w):
    """最大权完美匹配 O(n³)，w[i][j] 允许任意整数；返回 (最大权重和, matchL)"""
    n = len(w)
    lu = [0] + [max(row) for row in w]      # 默认可行标号（式 25.1/25.2）
    lv = [0] * (n + 1)
    p = [0] * (n + 1)                       # p[j] = 与 r_j 匹配的 l_i（1-indexed）
    way = [0] * (n + 1)

    for i in range(1, n + 1):
        p[0] = i
        j0 = 0
        slack = [float('inf')] * (n + 1)    # slack[j] = min(lu+lv-w)，即 σ
        used = [False] * (n + 1)
        while True:
            used[j0] = True
            i0 = p[j0]
            delta, j1 = float('inf'), -1
            for j in range(1, n + 1):
                if not used[j]:
                    cur = lu[i0] + lv[j] - w[i0 - 1][j - 1]
                    if cur < slack[j]:
                        slack[j] = cur
                        way[j] = j0
                    if slack[j] < delta:
                        delta, j1 = slack[j], j
            for j in range(n + 1):          # δ 更新（式 25.5）
                if used[j]:
                    lu[p[j]] -= delta
                    if j:
                        lv[j] += delta
                else:
                    slack[j] -= delta
            j0 = j1
            if p[j0] == 0:                  # 落到未匹配 R：增广
                break
        while j0:                           # 回溯翻转匹配状态
            p[j0] = p[way[j0]]
            j0 = way[j0]

    matchL = [0] * n
    for j in range(1, n + 1):
        matchL[p[j] - 1] = j - 1
    total = sum(w[i][matchL[i]] for i in range(n))
    return total, matchL
```

若输入允许双方不配，先按 25.3 节第三种模型转换。这里 `rows` 是矩形，`None` 表示缺边，返回的坐标只指向真实正收益的格；不必根据匈牙利算法怎样打破零分并列来猜真假。

```python
def optional_weight_matching(rows):
    if not rows or not rows[0]:
        return 0, []
    m, n = len(rows), len(rows[0])
    k = max(m, n)
    square = [[0] * k for _ in range(k)]
    for i, row in enumerate(rows):
        for j, value in enumerate(row):
            if value is not None and value > 0:
                square[i][j] = value
    total, partner = hungarian(square)
    return total, [(i, j) for i, j in enumerate(partner) if square[i][j] > 0]
```

### 用正文的三组输入调用

下面的 Python 调用接在以上函数之后；Java 分别用 `HopcroftKarp.match`、`GaleShapley.galeShapley`、`Hungarian.hungarianMatch` 和 `Hungarian.totalWeight`。第一个调用按邻居编号递增、从空匹配起步；它的第一轮取 6 条单边，第二轮才给 `ℓ₆` 腾出位置。方阵指派的前两行恰好先配 `ℓ₁–r₁、ℓ₂–r₂`，第三行的两次正调价正是图 25-C 所用的过程。

```python
adj = [[1,2], [0,1], [0,2,3,4,5], [1,2,6], [3,4,5,6], [2,6], [4,7]]
assert hopcroft_karp(adj, 7, 8) == (7, [1,0,5,6,3,2,4])

women = [[2,3,0,1], [1,3,0,2], [2,1,3,0], [2,3,1,0]]
men = [[0,3,2,1], [0,2,3,1], [2,3,0,1], [2,0,1,3]]
assert gale_shapley(women, men) == [3,0,2,1]

weights = [[9,2,3], [1,8,6], [9,7,3]]
assert hungarian(weights) == (22, [0,2,1])
assert hungarian([[-5]]) == (-5, [0])  # 完美指派，没有“不配”的选项
assert optional_weight_matching([[5,None],[-7,-4]]) == (5, [(0,0)])
assert optional_weight_matching([[-5]]) == (0, [])  # 同一条负权边，现在可不选
```

---

## 从模型反推算法：习题与应用

- **必须让每个左点都有伴侣吗？** Hall 定理（25.1-5）：每个左侧子集 `A` 的邻居数都不少于 `A` 的大小，当且仅当能匹配全部左点；两侧等大时就是完美匹配。必要性来自不同左点要占不同邻居。反过来，若最大匹配留下自由左点，从它找交错路，令 `A` 为可达左点集；每个可达右邻居都已配（否则有增广路），且经匹配边一一对应于 `A` 除根外的左点。于是 `N(A)` 比 `A` 少一个，违背条件。对于 `d > 0` 的 `d`-正则二分图，按边计数两部等大，且 `d·|A| ≤ d·|N(A)|`；取出完美匹配后度数同减 1，反复可拆成 `d` 个边不交的完美匹配（25.1-6）。当 `d` 是 2 的幂且 `d ≥ 2`，也可把每个分量的欧拉回路交替分边、递归平分度数，用 `Θ(E lg d)` 完成分拆（25-1）。
- **极大的贪心结果有多差？** 对任何极大匹配 `M`，最大匹配的每条边至少碰到 `M` 的一个端点，否则还能加入。`M` 的一条边至多挡住最大匹配的两条，所以极大匹配至少有最大匹配一半的**边数**。这是 25.3-2 对初始化的保证，不是对权重的保证。
- **提议方最优等于所有人福利最优吗？** 不是。更细的性质是 25.2-4 的弱帕累托最优：即使不要求稳定，也不能让**所有**提议者都严格提高。考虑最后一位首次收到提议的接收者：他第一次接受时全员配满、算法终止，此前没有任何人向他提议。若另一个完美匹配让每个提议者都更好，那里面与他配对的人应当在算法中更早向他提过议，矛盾。若取消左右两部，改成一群人互选室友，稳定解甚至不一定存在（25.2-5）。
- **环覆盖能否只把缺失有向边补 0？** 25-3(c) 允许某些顶点不在任何环内。把每个顶点拆为出点和入点，真弧 `i → j` 对应格 `(i,j)`；为每个顶点提供权 0 的「略过自己」对角选项（已有非负自环时取较优者并记录来源），其余缺弧禁止。这样真弧组成互不共点的环；删掉虚拟自环不会切断真环。若给任意缺弧补零，删掉它们后可能只剩路径，而不是环。
- **允许半条边，会改进最优值吗？** 25-4 的分数匹配让边取 `[0,1]` 内的值，每个顶点的关联值之和不超过 1。二分图里，单位容量流网络的整数性保证最大分数匹配值仍等于最大配对数；一般图的三角形上每边取 `1/2` 可得 `1.5`，整数匹配却至多为 1。
- **已知最优指派，能反求标号吗？** 25-5：重排右点，让最优匹配落在对角线上。建弧 `i → j`，弧长 `w(i,i) − w(i,j)`。负环意味着把环上每行改派到下一列就能增加总收益，与最优矛盾。添零长超级源弧，用 Bellman–Ford 求最短距离 `d[j]`；取 `rⱼ.h = −d[j]`、`ℓᵢ.h = w(i,i) + d[i]`。三角不等式保证所有边可行，对角边逐条取等，正好给出证书。

### 实战：小图上逐个 DFS 增广

[1820 · 最多邀请的个数](https://leetcode.cn/problems/maximum-number-of-accepted-invitations/) 直接问边数。给新男孩找女孩时，若女孩已有配对，可递归询问原来的男孩能否改选；一次搜索内不要重复尝试同一女孩。对每行先建邻接表再搜索，搜索部分 `O(VE)`；下面直接扫 `n×m` 二值矩阵，最坏 `O(n²m)`，并非稀疏邻接表的 `O(VE)`。例如 `[[1,1],[1,0]]`：先配 `(0,0)`，再让男孩 0 换到女孩 1，得到两对。

```python
from typing import List

class Solution:
    def maximumInvitations(self, grid: List[List[int]]) -> int:
        n, m = len(grid), len(grid[0])
        matchR = [-1] * m                     # matchR[v] = 占用女孩 v 的男孩

        def dfs(u, seen):
            for v in range(m):
                if grid[u][v] and v not in seen:
                    seen.add(v)
                    if matchR[v] == -1 or dfs(matchR[v], seen):
                        matchR[v] = u
                        return True
            return False

        return sum(dfs(u, set()) for u in range(n))
```

### 继续练习

| 题目 | 先问自己什么？ |
|---|---|
| [785 · 判断二分图](https://leetcode.cn/problems/is-graph-bipartite/) / [886 · 可能的二分法](https://leetcode.cn/problems/possible-bipartition/) | 是要把图二染色，还是已给两部、要在其间配对？ |
| [LCP 04 · 覆盖](https://leetcode.cn/problems/broken-board-dominoes/) | 黑白格之间一张多米诺牌占一条边；为何不同牌恰对应不共端点的边？ |
| [1349 · 参加考试的最大学生数](https://leetcode.cn/problems/maximum-students-taking-exam/) | 冲突边都跨奇偶列。答案是最大独立集大小，即可用座位数减最小点覆盖数；二分图中最小点覆盖数等于最大匹配数。 |
| [1947 · 最大兼容性评分和](https://leetcode.cn/problems/maximum-compatibility-score-sum/) | 目标是总得分，不是各自的排序；小规模时也可枚举排列。 |
| [1066 · 校园自行车分配 II](https://leetcode.cn/problems/campus-bikes-ii/) / [2172 · 数组的最大与和](https://leetcode.cn/problems/maximum-and-sum-of-array/) | 前者要求配满工人、最小化距离；后者把每个容量为 2 的槽拆成两列，再解矩形指派。 |

**章末回望（第 740–743 页）。** Hopcroft 与 Karp 的算法批量增加边数，Gale 与 Shapley 的算法排除阻塞对，Kuhn 与 Munkres 的匈牙利算法用等值边给出总权重最优证书。一般无向图也能求最大匹配，但非二分图需要处理奇环，不能直接套用这里的左右分层。原始–对偶证书与第 24 章的最大流–最小割相呼应，第 29 章将从线性规划统一解释。
