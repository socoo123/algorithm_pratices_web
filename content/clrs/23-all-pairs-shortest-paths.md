# 第二十三章：所有结点对最短路径

给定带权有向图 `G = (V, E)`，要填的是一张表：第 `i` 行、第 `j` 列是从 `i` 到 `j` 的最小路径权重 `δ(i,j)`，方向不可互换。原书用公路图册举例：城市间距离表看似是所有点对问题，但若顶点代表路口，图册只查询其中一小部分。一个确实需要考虑所有点对的量是**网络直径**：在强连通的通信网络中，以传输时间为边权，`maxᵢⱼ δ(i,j)` 就是消息沿最优路线传送时最慢的一对。若把不可达距离也计入最大值，非强连通的有向图直径为 `∞`。

记 `n = |V|`、`m = |E|`，`lg` 是以 2 为底的对数。输出距离矩阵本身就要写 `n²` 个数。把第 22 章的单源算法从每个点启动一次，已经能解这道题：

| 基线 | 时间（含初始化与写表） | 前提 |
|---|---|---|
| Dijkstra × n，线性数组取最小 | `O(n³ + nm) = O(n³)` | 非负权、简单图 |
| Dijkstra × n，二叉堆 | `O(n(n+m) lg n)`；`m = Ω(n)` 时写作 `O(nm lg n)` | 非负权 |
| Dijkstra × n，斐波那契堆 | `O(n² lg n + nm)` | 非负权 |
| Bellman–Ford × n | `O(n²(m+1))`；稠密图为 `O(n⁴)` | 允许负边，可报告负环 |

负边不等于负环。如果没有负环，能不能既不浪费前三种方法的速度，又允许负边？本章给出三种不同的思路：**23.1** 把“可走几条边”作为阶段，用矩阵乘积拼接路径；**23.2** 改为“准许哪些点作中转”，得到 Floyd–Warshall 及其布尔版本；**23.3** 不做矩阵动态规划，而是只改边权、不改最短路径，在稀疏图上重复使用 Dijkstra。

## 输入与输出：一行距离，一棵前驱树

本章（除 Johnson 外）的输入是 `n × n` **邻接矩阵** `W`，顶点编号 `1, 2, …, n`：

| `W[i,j]`（式 23.1） | 含义 |
|---|---|
| `0`，若 `i = j` | 零条边的空路径，无须自环 |
| `w(i,j)`，若 `i ≠ j` 且有边 | 负数或零都可以是真实边权 |
| `∞`，其余情况 | 没有**直接边**，不表示以后一定不可达 |

先假设没有负权环。可达对有有限最优值，不可达对的答案是 `∞`；若有平行边，建矩阵时取最小权。要把输入扩展到检测负自环，对角线须置为 `min(0, 最轻自环权)`，不能把负数覆盖成零。

**前驱矩阵** `Π`：`πᵢⱼ` 是所选 `i → j` 最短路上 `j` 的前一个顶点；`i = j` 或不可达时为 NIL。固定源点 `i`，从 `i` 可达的点及边 `(πᵢⱼ,j)` 构成一棵以 `i` 为根的最短路径树（`j ≠ i`）。有并列最优路径时要一致地选前驱，不能逐格随意凑出一个环。打印路径始终查**同一行**：

```text
PRINT-ALL-PAIRS-SHORTEST-PATH(Π, i, j)
1  if i == j
2      print i
3  elseif Π[i,j] == NIL
4      print "no path from i to j exists"
5  else PRINT-ALL-PAIRS-SHORTEST-PATH(Π, i, Π[i,j])
6      print j
```

下面贯穿三种算法的是原书图 23.1：5 个顶点、9 条边。先从图中读出 `W[1,5] = −4`、`W[5,1] = ∞`；稍后会看到后者如何变成有限距离。

![五点带权有向图，虚线负边为 1 到 5 和 4 到 3](/clrs/figures/23-weighted-graph.svg)

图 1｜箭头旁为边权，虚线标出两条负边。环 `1 → 5 → 4 → 1` 的权重是 `−4+6+2 = 4`；`3 → 2 → 4 → 3` 恰为 `0`。零权环可能产生多条同权走法，但不能把权重再降低。后面的 Johnson 势函数会给出**全图**无负环的证据。

---

## 23.1 最短路径与矩阵乘法：用边数切开路径

设 `Lᵣ[i,j]` 是从 `i` 到 `j` 用**至多** `r` 条边所能取得的最小权重；下标 `r` 是阶段，不是矩阵的行号。`L₀` 对角为 0、其余为 `∞`。放宽到 `r` 条边有两种可能：保留旧路径，或者在一条至多 `r−1` 条边的路径后面接最后一条边 `k → j`。后者的前缀不能比同预算的最优前缀差，否则替换它就能改进整条路径。反过来，每次合法拼接都给出一条预算内的路径。于是（式 23.3）：

**`Lᵣ[i,j] = minₖ (Lᵣ₋₁[i,k] + W[k,j])`。** 原本还要和 `Lᵣ₋₁[i,j]` 比较；取 `k = j` 时 `W[j,j] = 0`，这个候选已经在内。这里允许“原地不走”，不是凭空多添一条边。没有负环时，任何重复顶点之间的环都可以删掉而不增加权重，因此每个可达对至少有一条**简单**最短路径，至多 `n−1` 条边。`r ≥ n−1` 后 `Lᵣ` 不再改变（式 23.4）。

### 一次扩展就是一次 min-plus 矩阵乘

记 `C = A ⊗ B`，定义 `C[i,j] = minₖ (A[i,k] + B[k,j])`。与普通矩阵乘的行乘列相比，“乘”换成两段距离相加，“求和”换成从所有接点选最小；`∞ + x = ∞` 让断开的段永远不会胜出。`min` 的单位元为 `∞`，加法的单位元为 `0`，所以 `L₀` 正是该乘法的单位矩阵。这套运算称为 min-plus（热带半环）。下面是原书 `EXTEND-SHORTEST-PATHS`；输出必须先清为 `∞`，且不与两个输入共用存储，才能逐格保持上面的预算语义：

```text
EXTEND-SHORTEST-PATHS(A, B, C, n)
    // C 的所有元素已初始化为 ∞
    for i = 1 to n
        for j = 1 to n
            for k = 1 to n
                C[i,j] = min(C[i,j], A[i,k] + B[k,j])
```

三层循环给出 `Θ(n³)` 时间。从 `L₀` 开始，连续乘 `n−1` 次 `W`，便得到 `SLOW-APSP` 的 `Θ(n⁴)` 算法。下列伪代码中的矩阵赋值是**值复制**；实现也可每轮交换两个独立缓冲区并重新清空输出。

```text
SLOW-APSP(W, L₀, n)
    L = L₀
    for r = 1 to n−1
        M = new n × n matrix filled with ∞
        EXTEND-SHORTEST-PATHS(L, W, M, n)
        L = M
    return L
```

### 重复平方为什么能跳过中间结果？

若两个输入分别是 `Lₐ` 与 `Lᵦ`，所得正是 `Lₐ₊ᵦ`：一条至多 `a+b` 条边的路径，在前 `min(a, 实际边数)` 条边后切开即可；反过来，拼接不会超过总预算。这也是结合律的路径解释：三段路径换括号，只是先枚举哪个接点，最终取的是同一组两接点候选的最小值。因此用 `Lᵣ ⊗ Lᵣ` 就能把预算翻倍。

![以顶点 4 为接点，两个至多两条边的最优子路径从 1 拼到 2](/clrs/figures/23-min-plus-split.svg)

图 2｜两组箭头在同一个 4 接上：`1 → 5 → 4` 花两条边，权重 `−4+6=2`；`4 → 3 → 2` 也花两条边，权重 `−5+4=−1`。拼成 `L₄[1,2]` 的候选 `2+(−1)=1`，胜过直接边的 `3`。

| 预算 `r` | `Lᵣ` 第一行（终点 1、2、3、4、5） | 从 1 出发新得到什么？ |
|---|---|---|
| 0 | `0, ∞, ∞, ∞, ∞` | 只准空路径 |
| 1 | `0, 3, 8, ∞, −4` | 恰是 `W` 的第一行 |
| 2 | `0, 3, 8, 2, −4` | 经 5 到 4 |
| 3 | `0, 3, −3, 2, −4` | 再从 4 到 3 |
| 4 | `0, 1, −3, 2, −4` | 再从 3 到 2 |

`SLOW-APSP` 逐行经历这些预算；`FASTER-APSP` 从 `r=1` 起只算 `1, 2, 4, 8, …`。进入每轮时 `L = Lᵣ`，结束时 `L = L₂ᵣ`；第一次 `r ≥ n−1` 就已覆盖所有简单路径，不必让预算**恰好**等于 `n−1`。

```text
FASTER-APSP(W, n)
    L = W
    r = 1
    while r < n−1
        M = new n × n matrix filled with ∞
        EXTEND-SHORTEST-PATHS(L, L, M, n)
        r = 2r
        L = M
    return L
```

`n ≥ 2` 时做 `⌈lg(n−1)⌉` 次乘法（`n=1` 不必乘），渐近时间 `Θ(n³ lg n)`，滚动矩阵空间 `Θ(n²)`。这不是把第 4 章的普通快速矩阵乘原封不动搬过来：运算换了，能利用的是这种乘积自己的结合律。

---

## 23.2 Floyd–Warshall：按允许的中间点分阶段

### 一轮的承诺是什么？

换一种切法，不问还有几条边，只问**允许经过哪些中间点**。记 `Dₖ[i,j]` 为中间点全部取自 `{1,…,k}` 的 `i → j` 路径的最小权重；这里限制的是中间点，两个端点可以取 `1..n` 中任意顶点。

- `k = 0`：没有中间点，只能走空路径或直接边，故 `D₀ = W`（不同于 23.1 的 `L₀`）。
- 假设第 `k` 轮开始时已有完整的 `Dₖ₋₁`。无负环，可取一条最优的简单路径。若 `k` 不是它的**中间点**，旧解仍可用；否则路径在 `k` 处只需断开一次。两段中的 `k` 都成了端点；任一段若可由只以 `{1,…,k−1}` 作中转的更短路径替换，就与原路径最优矛盾。
- **`Dₖ[i,j] = min(Dₖ₋₁[i,j], Dₖ₋₁[i,k] + Dₖ₋₁[k,j])`**（式 23.6）。两种候选都合法，并穷尽了最优解的两种情况。一轮结束，整张表都满足新约束；当 `k = n`，限制消失。

![最后放开顶点 5，从 1 到 3 比较旧距离与经 5 的两个旧段](/clrs/figures/23-floyd-pivot.svg)

图 3｜先读 `D₄` 的三格：旧值 `D₄[1,3]=−1`，经 5 则要读 `D₄[1,5]=−4` 与 `D₄[5,3]=1`。后一格已经包含路径 `5 → 4 → 3`。仅在新层写 `D₅[1,3]=min(−1,−4+1)=−3`；不是只检查是否有两条直接边。

### 三层循环与原地更新

```text
FLOYD-WARSHALL(W, n)
    D₀ = W
    for k = 1 to n
        let Dₖ be a new n × n matrix
        for i = 1 to n
            for j = 1 to n
                Dₖ[i,j] = min(Dₖ₋₁[i,j], Dₖ₋₁[i,k] + Dₖ₋₁[k,j])
    return Dₙ
```

`n` 轮、每轮 `n²` 格、每格一次加法和比较，时间 `Θ(n³)`。`k` 在最外层不是为了缓存，而是为了在读第 `k−1` 层前先完成那一层；内层的 `i,j` 可交换。反例是单向链 `1 → 4 → 3 → 2`，每条边权 1：若按 `i,j,k` 升序只扫一遍，算 `(1,2)` 时 `1 → 3` 和 `4 → 2` 都还未知，后来即使修好它们也不会再回头，留下错误的 `∞`。

若保存所有阶段要 `Θ(n³)` 空间；只需最后一张表时，习题 23.2-4 的原地版只占 `Θ(n²)`。关键不是“动态规划都能原地写”，而是本轮反复读取的只有**第 `k` 行与第 `k` 列**。无负环时 `Dₖ₋₁[k,k] = 0`，因此 `i → k → k` 不会使第 `k` 列变短，同理 `k → k → j` 不会改变第 `k` 行；其余格在本轮只写一次。

```text
FLOYD-WARSHALL′(W, n)
    D = W
    for k = 1 to n
        for i = 1 to n
            for j = 1 to n
                D[i,j] = min(D[i,j], D[i,k] + D[k,j])
    return D
```

### 同一张五点图，逐轮读距离矩阵

`k = 0`（就是 `W`，尚不允许任何中间点）：

| D⁽⁰⁾ | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|
| **1** | 0 | 3 | 8 | ∞ | −4 |
| **2** | ∞ | 0 | ∞ | 1 | 7 |
| **3** | ∞ | 4 | 0 | ∞ | ∞ |
| **4** | 2 | ∞ | −5 | 0 | ∞ |
| **5** | ∞ | ∞ | ∞ | 6 | 0 |

`k = 1`（放开 1：只有顶点 4 有边进 1，于是 4→1→2、4→1→5 打通）：

| D⁽¹⁾ | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|
| **1** | 0 | 3 | 8 | ∞ | −4 |
| **2** | ∞ | 0 | ∞ | 1 | 7 |
| **3** | ∞ | 4 | 0 | ∞ | ∞ |
| **4** | 2 | **5** | −5 | 0 | **−2** |
| **5** | ∞ | ∞ | ∞ | 6 | 0 |

`k = 2`（1 经 2 到 4，3 经 2 到 4、5；1 到 5 仍选直接负边）：

| D⁽²⁾ | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|
| **1** | 0 | 3 | 8 | **4** | −4 |
| **2** | ∞ | 0 | ∞ | 1 | 7 |
| **3** | ∞ | 4 | 0 | **5** | **11** |
| **4** | 2 | 5 | −5 | 0 | −2 |
| **5** | ∞ | ∞ | ∞ | 6 | 0 |

`k = 3`（放开 3：4→3→2 打通，`d₄₂` 从 5 降到 −1）：

| D⁽³⁾ | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|
| **1** | 0 | 3 | 8 | 4 | −4 |
| **2** | ∞ | 0 | ∞ | 1 | 7 |
| **3** | ∞ | 4 | 0 | 5 | 11 |
| **4** | 2 | **−1** | −5 | 0 | −2 |
| **5** | ∞ | ∞ | ∞ | 6 | 0 |

`k = 4`（放开枢纽 4，全网大更新：2、3、5 纷纷经 4 接入，`d₁₃` 降到 −1）：

| D⁽⁴⁾ | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|
| **1** | 0 | 3 | **−1** | 4 | −4 |
| **2** | **3** | 0 | **−4** | 1 | **−1** |
| **3** | **7** | 4 | 0 | 5 | **3** |
| **4** | 2 | −1 | −5 | 0 | −2 |
| **5** | **8** | **5** | **1** | 6 | 0 |

`k = 5`（放开 5：1 经 5→4→3 再降，收敛）：

| D⁽⁵⁾ | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|
| **1** | 0 | **1** | **−3** | **2** | −4 |
| **2** | 3 | 0 | −4 | 1 | −1 |
| **3** | 7 | 4 | 0 | 5 | 3 |
| **4** | 2 | −1 | −5 | 0 | −2 |
| **5** | 8 | 5 | 1 | 6 | 0 |

沿第一行的第三格读，序列为 `8, 8, 8, 8, −1, −3`；对照 23.1，边数预算为 3 时就能走 `1 → 5 → 4 → 3`，但 Floyd 要到第 5 轮才允许 5 中转。两种 DP 的中间矩阵不是同一种信息。

### 路径重建：改的是最后一条边，不一定指向 k

维护 `πᵢⱼ`。初始化（式 23.7）：`i ≠ j` 且有边 `i → j` 时为 `i`，其余为 NIL。**严格变短**时（式 23.8），新路径的末段是 `k → j` 的旧最短路，故令 `πᵢⱼ = πₖⱼ`，不是一律写 `k`。相等时保留旧前驱；例如 `k = j` 时经对角线得到同权候选，若也更新，就会把非空路径的前驱抹成 NIL。原书图 23.4 最终一层是：

| Π⁽⁵⁾ | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|
| **1** | NIL | 3 | 4 | 5 | 1 |
| **2** | 4 | NIL | 4 | 2 | 1 |
| **3** | 4 | 3 | NIL | 2 | 1 |
| **4** | 4 | 3 | 4 | NIL | 1 |
| **5** | 4 | 3 | 4 | 5 | NIL |

查 `1 → 3` 时，固定第 1 行：`π₁₃ = 4`，`π₁₄ = 5`，`π₁₅ = 1`。倒转回溯顺序得 `1 → 5 → 4 → 3`，权重 `−4+6−5 = −3`。

另一种存法是**后继矩阵** `next`：记录从 `i` 出发的下一站，而非到 `j` 的前驱。两者都能重建路径，但不能混用更新式：

| | 前驱矩阵 π（CLRS） | 后继矩阵 next（工程常用） |
|---|---|---|
| 含义 | `j` 的前驱 | `i` 的下一站 |
| 初值（有边 `i → j` 且 `i ≠ j`） | `i` | `j` |
| 经 `k` 严格变短时 | `pi[i][j] = pi[k][j]` | `next[i][j] = next[i][k]` |
| 重建方向 | 从 `j` 回溯到 `i` | 从 `i` 顺走到 `j` |

只有距离表也能补出前驱（习题 23.1-7）。固定源 `i`，只沿满足 `D[i,u] + w(u,v) = D[i,v]` 的原边，从 `i` 做一次 BFS，首次发现 `v` 时记下父节点。这些边上的距离差相消，所以树上的每条路径都是最短的；反过来，每条最短路的前缀也最短，故所有可达顶点都会被发现。“首次发现”避开了等长路径和零权环带来的循环前驱。用矩阵逐行扫描邻居，每个源 `O(n²)`，全部 `O(n³)`。

### 负环：对角线能证明什么？

初始对角为 0（若输入有负自环则保留它）。若某个 `D[t,t] < 0`，每次松弛都由实际路径拼接而来，因此存在负权闭合走法，它必含负权环。反过来，取任一简单负环，在编号最大的顶点 `t` 处首尾相接；其余顶点均小于 `t`，开放这些中间点后就能拼出这条负权回路或更轻的走法。于是**存在负环，当且仅当有负对角元**（习题 23.2-6）。仅需报告有无时，发现负值即可停机。

有负环并不代表**所有**点对都没有最短路。恰好当 `i` 能到达某个负环且能从该环到 `j` 时，重复绕环可把权重任意降低，记 `δ(i,j) = −∞`；不受影响的可达对仍有有限值，无路径仍是 `+∞`。常规 Floyd 跑完后，受影响格子里的有限负数不是答案。若要逐对标记，用完整的可达表，找某个负对角点 `t` 满足 `i → t` 与 `t → j` 均可达，再将 `(i,j)` 标为 `−∞`；不能把未定义的最短路交给前驱回溯。后面的示例只需要报告整图失败。

---

### 传递闭包：保留相同不变量，只换两种运算

不计权重，若存在从 `i` 到 `j` 的路径，就把边 `(i,j)` 放进闭包 `G*`。书中把空路径也算进来，因此对角线一开始全为真。给每条边权 1 再算最短路也行：有限的最短距离必小于 `n`。但布尔版更直接：拼接两个可达段需要“且”；旧路径与新候选只要有一个存在，故用“或”。式 23.9 就是 `Tₖ[i,j] = Tₖ₋₁[i,j] ∨ (Tₖ₋₁[i,k] ∧ Tₖ₋₁[k,j])`：

```text
TRANSITIVE-CLOSURE(G, n)
    for i = 1 to n
        for j = 1 to n
            T₀[i,j] = (i == j) ∨ ((i,j) ∈ G.E)
    for k = 1 to n
        let Tₖ be a new n × n matrix
        for i = 1 to n
            for j = 1 to n
                Tₖ[i,j] = Tₖ₋₁[i,j] ∨ (Tₖ₋₁[i,k] ∧ Tₖ₋₁[k,j])
    return Tₙ
```

时间仍为 `Θ(n³)`；逐格存布尔量不自动省一个字长，**按位打包**才只需 `Θ(n²)` 比特。还可以用一行一个位集的实现：若 `i` 能到 `k`，对第 `i` 行整体并入第 `k` 行。此时一次机器字运算能同时处理多个终点。

![传递闭包示例：2 与 3 双向相连，2 到 4，4 到 3 和 1](/clrs/figures/23-closure.svg)

图 4｜原书图 23.5 的无权图。顶点 1 没有**出**边。开放 2，新增 `3 → 4`；开放 3，新增 `4 → 2`；开放 4，2 和 3 都能到 1。最终矩阵：

| T⁽⁴⁾ | 1 | 2 | 3 | 4 |
|------|---|---|---|---|
| **1** | 1 | 0 | 0 | 0 |
| **2** | 1 | 1 | 1 | 1 |
| **3** | 1 | 1 | 1 | 1 |
| **4** | 1 | 1 | 1 | 1 |

第 `i` 行是 `i` 能到的点，第 `j` 列是谁能到 `j`。所以第 1 **行**只有对角线为 1，而第 1 **列**全为 1。若应用只问严格先修关系，长度为零不算先修，不要直接把闭包里的自达解释成“自己是自己的先修课”。

---

## 23.3 Johnson：让所有边非负，又不改变最短路径

### 关键不是每条边加同一个数

稀疏图上我们希望重复使用 Dijkstra，但负权边破坏了它的贪心依据。给所有边加同一个常数行不行？若一条候选路径有 1 条边，另一条有 5 条边，它们就收到不同总补偿，先后次序可能翻转。Johnson 要的是如下两条性质**同时**成立：

1. **最短路不变**：`p` 是 `u → v` 在 `w` 下的最短路 ⟺ 也是 `ŵ` 下的最短路；
2. **全部非负**：`ŵ(u,v) ≥ 0`，Dijkstra 才能用。

### 一个等式保路径，一个不等式保非负

给每个点一个有限实数势 `h(v)`，令 `ŵ(u,v) = w(u,v) + h(u) − h(v)`（式 23.10）。引理 23.1 说明任意路径 `p = ⟨v₀,…,vₖ⟩` 都满足：

**`ŵ(p) = w(p) + h(v₀) − h(vₖ)`。**

把各边的 `h(v前) − h(v后)` 相加，中间各点的正负项两两抵消（式 23.11）。因此同起讫的所有路径都只改变同一个常数，连并列最优关系也保留；对环而言起点就是终点，**每个环权重完全不变**。这一步对任何有限势都成立，却还不能保证每条边非负。

怎样找到合适的势？在图外添加虚拟源点 `s`，从 `s` 向**每个**原顶点连一条权为 0 的边，没有任何边进入 `s`。因此新增边既不能制造新环，也不能改变原顶点间的路径。若有负环，Bellman–Ford 从 `s` 必能到达它并报告失败；此时不可能找到让所有边非负的势，否则负环重赋权后的边权和竟会非负，与环权不变矛盾。

若无负环，取 `h(v) = δ(s,v)`：因为有零权直达边，势有限且 `h(v) ≤ 0`。先最短地走到 `u` 再走边 `(u,v)` 也是到 `v` 的一个候选，故 `h(v) ≤ h(u) + w(u,v)`。移项恰为 `ŵ(u,v) ≥ 0`。这一步才给 Dijkstra 的每次调用合法的输入。

### 算法：先在扩充图求势，再回到原图

```text
JOHNSON(G, w)
    G′ = G 加一个新顶点 s；对每个 v ∈ G.V 加入边 (s,v)，权为 0
    if BELLMAN-FORD(G′, w, s) == FALSE
        report "negative-weight cycle" and stop
    for each vertex v ∈ G′.V
        h(v) = Bellman–Ford 算出的 δ(s,v)
    for each edge (u,v) ∈ G′.E
        ŵ(u,v) = w(u,v) + h(u) − h(v)
    let D be a new n × n matrix
    for each vertex u ∈ G.V
        run DIJKSTRA(G, ŵ, u) to obtain δ̂(u,v) for all v ∈ G.V
        for each vertex v ∈ G.V
            D[u,v] = δ̂(u,v) + h(v) − h(u)    // ∞ 保持为 ∞
    return D
```

### 五点图上的势、重赋权与距离还原

虚拟边先让各点暂为 0。`4 → 3` 给出 `h(3) = −5`，延伸到 2 给出 `h(2) = −1`；`1 → 5` 给出 `h(5) = −4`。最终按顶点 1..5 顺序，`h = (0, −1, −5, 0, −4)`（原书图 23.6(a)）。逐边代入：

| 原边 | 原权 `w` | 新权 `ŵ = w + h(u) − h(v)` |
|---|---:|---:|
| 1 → 2 | 3 | 4 |
| 1 → 3 | 8 | 13 |
| 1 → 5 | −4 | 0 |
| 2 → 4 | 1 | 0 |
| 2 → 5 | 7 | 10 |
| 3 → 2 | 4 | 0 |
| 4 → 1 | 2 | 2 |
| 4 → 3 | −5 | 0 |
| 5 → 4 | 6 | 2 |

9 条原边的**新权**全部非负，因环权不变，这也是原图无负环的证据。4 条新权为 0 的边都满足 `h(v) = h(u)+w(u,v)`，即势的不等式取等。尤其零权环 `3 → 2 → 4 → 3` 的三条边现在各为 0。

![同一路径重赋权：1 到 5 为负四变零，5 到 4 为六变二，4 到 3 为负五变零](/clrs/figures/23-johnson-path.svg)

图 5｜每个箭头上的一对数表示“原权 → 新权”。`1 → 5 → 4 → 3` 的新权为 `0+2+0=2`，直接边 `1 → 3` 的新权是 `13`。从源 1 跑 Dijkstra 得新距离行 `(0, 2, 2, 2, 0)`。还原方向与重赋权相反：`δ(1,3) = 2 + h(3) − h(1) = −3`。对每个源重复，保持不可达项为 `∞`：

| D | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| **1** | 0 | 1 | −3 | 2 | −4 |
| **2** | 3 | 0 | −4 | 1 | −1 |
| **3** | 7 | 4 | 0 | 5 | 3 |
| **4** | 2 | −1 | −5 | 0 | −2 |
| **5** | 8 | 5 | 1 | 6 | 0 |

与 Floyd 的 `D₅` 逐格一致。Dijkstra 若同时维护一棵前驱树，它也能直接用于原图：改变的是距离值，不是路径优劣。

### 把代价分开算

显式扩充图有 `n+1` 个顶点、`m+n` 条边，Bellman–Ford 耗时 `O(n(m+n))`。实现可等价地从 `h ≡ 0` 开始（虚拟源的零权边已全部松弛），此后只扫原来的 `m` 条边：无负环时最优路径除第一条虚拟边外至多用 `n−1` 条原边，故 `n−1` 轮后另扫一轮检测负环即可。没有变化可以提前停止。原边全非负时 `h ≡ 0` 本身就是答案，重赋权不改任何边。

斐波那契堆的一次 Dijkstra 需 `O(m+n lg n)`，运行 `n` 次并写出 `n²` 项，总时间 `O(nm+n² lg n)`。书中的二叉堆界在 `m = Ω(n)` 时写作 `O(nm lg n)`；一般简单图可写 `O(n(n+m) lg n)`。下例堆中允许旧条目，单源最多按成功松弛次数入堆 `m+1` 次，`lg(m+1) = O(lg n)`（简单图）。若 `m = Θ(n)`，两种堆的总界都是 `O(n² lg n)`；若 `m = Θ(n²)`，斐堆界仍是 `O(n³)`，二叉堆界则多一个对数因子。不要把两种界混用。

---

## 实现：同一输入，三条求解路线

伪代码与图用顶点 `1..n`，Java、Python 的数组下标为 `0..n−1`，展示路径时再加 1。矩阵输入遵守上述对角线约定；Java 用 `long` 存距离，保留 `Long.MAX_VALUE` 表示 `∞`，约定有限权重、距离与中间和差可用 `long` 表示且不等于该哨兵。不能用“大整数除以二”代替不可达判断：即使没有溢出，`INF + (−5) < INF` 也会伪造一条路径。

### Java：Floyd–Warshall（距离、前驱与负环）

```java
import java.util.*;

public class FloydWarshall {
    static final long INF = Long.MAX_VALUE;

    // 无负环返回距离并填好 pi；有负环返回 null，此时不要使用 pi。
    public static long[][] floydWarshall(long[][] W, int[][] pi) {
        int n = W.length;
        long[][] d = new long[n][];
        for (int i = 0; i < n; i++) {
            d[i] = W[i].clone();
            if (d[i][i] < 0) return null;           // 负自环
            for (int j = 0; j < n; j++)
                pi[i][j] = i != j && d[i][j] != INF ? i : -1;
        }
        for (int k = 0; k < n; k++) {
            for (int i = 0; i < n; i++) {
                if (d[i][k] == INF) continue;
                for (int j = 0; j < n; j++) {
                    if (d[k][j] == INF) continue;
                    long through = d[i][k] + d[k][j];
                    if (through < d[i][j]) {
                        if (i == j) return null;    // 对角初值 0，严格改善即发现负环
                        d[i][j] = through;
                        pi[i][j] = pi[k][j];
                    }
                }
            }
        }
        return d;
    }

    public static List<Integer> path(int[][] pi, int i, int j) {
        if (i != j && pi[i][j] == -1) return List.of();
        List<Integer> p = new ArrayList<>();
        for (int v = j; ; v = pi[i][v]) {
            p.add(v);
            if (v == i) break;
        }
        Collections.reverse(p);
        return p;
    }

    public static void main(String[] args) {
        long[][] W = {
            {0, 3, 8, INF, -4}, {INF, 0, INF, 1, 7},
            {INF, 4, 0, INF, INF}, {2, INF, -5, 0, INF},
            {INF, INF, INF, 6, 0}
        };
        int[][] pi = new int[5][5];
        long[][] d = floydWarshall(W, pi);
        if (d == null) {
            System.out.println("图中存在负环");
            return;
        }
        for (long[] row : d) System.out.println(Arrays.toString(row));
        var p = path(pi, 0, 2).stream().map(v -> v + 1).toList();
        System.out.println("1 → 3：" + p + "，权重 " + d[0][2]);
    }
}
```

### Java：Johnson（Bellman–Ford 与二叉堆 Dijkstra）

```java
import java.util.*;

public class Johnson {
    static final long INF = Long.MAX_VALUE;
    record Arc(int to, long weight) {}
    record Entry(int vertex, long distance) {}

    // 每条输入边为 {u,v,w}；负环返回 null，不可达保留 INF。
    public static long[][] johnson(int n, List<int[]> edges) {
        long[] h = new long[n];
        for (int pass = 1; pass < n; pass++) {
            boolean changed = false;
            for (int[] e : edges) {
                long via = h[e[0]] + e[2];
                if (via < h[e[1]]) {
                    h[e[1]] = via;
                    changed = true;
                }
            }
            if (!changed) break;
        }
        for (int[] e : edges)
            if (h[e[0]] + e[2] < h[e[1]]) return null;

        List<List<Arc>> adj = new ArrayList<>(n);
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges)
            adj.get(e[0]).add(new Arc(e[1], e[2] + h[e[0]] - h[e[1]]));

        long[][] d = new long[n][];
        for (int u = 0; u < n; u++) {
            d[u] = dijkstra(adj, u);
            for (int v = 0; v < n; v++)
                if (d[u][v] != INF) d[u][v] += h[v] - h[u];
        }
        return d;
    }

    static long[] dijkstra(List<List<Arc>> adj, int s) {
        long[] dist = new long[adj.size()];
        Arrays.fill(dist, INF);
        dist[s] = 0;
        var pq = new PriorityQueue<Entry>(Comparator.comparingLong(Entry::distance));
        pq.add(new Entry(s, 0));
        while (!pq.isEmpty()) {
            Entry cur = pq.remove();
            if (cur.distance != dist[cur.vertex]) continue;   // 忽略过期条目
            for (Arc e : adj.get(cur.vertex)) {
                long via = cur.distance + e.weight;
                if (via < dist[e.to]) {
                    dist[e.to] = via;
                    pq.add(new Entry(e.to, via));
                }
            }
        }
        return dist;
    }

    public static void main(String[] args) {
        // 同 Figure 23.1：{u, v, w}，顶点 1..5 对应下标 0..4
        List<int[]> edges = List.of(
            new int[]{0, 1, 3}, new int[]{0, 2, 8}, new int[]{0, 4, -4},
            new int[]{1, 3, 1}, new int[]{1, 4, 7}, new int[]{2, 1, 4},
            new int[]{3, 0, 2}, new int[]{3, 2, -5}, new int[]{4, 3, 6});
        long[][] d = johnson(5, edges);
        if (d == null) {
            System.out.println("图中存在负环");
            return;
        }
        for (long[] row : d) System.out.println(Arrays.toString(row));
    }
}
```

### Python：矩阵积、Floyd、传递闭包与 Johnson 对照

```python
"""第 23 章：所有结点对最短路径 —— Floyd-Warshall / Johnson / 传递闭包 / 重复平方"""
import heapq
import random

INF = float('inf')


def floyd_warshall(W):
    """无负环时返回 (dist, pi)；一旦发现负对角元则返回 None。"""
    n = len(W)
    d = [row[:] for row in W]
    pi = [[None if (i == j or W[i][j] == INF) else i for j in range(n)] for i in range(n)]
    if any(d[i][i] < 0 for i in range(n)):
        return None
    for k in range(n):                      # k 必须在最外层
        for i in range(n):
            if d[i][k] == INF:
                continue
            for j in range(n):
                if d[k][j] == INF:
                    continue
                via = d[i][k] + d[k][j]
                if via < d[i][j]:
                    if i == j:
                        return None
                    d[i][j], pi[i][j] = via, pi[k][j]
    return d, pi


def get_path(pi, i, j):
    """只接受成功返回的前驱矩阵；不可达返回 None。"""
    if i != j and pi[i][j] is None:
        return None
    p = [j]
    while p[-1] != i:
        p.append(pi[i][p[-1]])
    p.reverse()
    return p


def transitive_closure(reach):
    """逻辑版 Floyd：reach[i][j] 为真表示有边 i→j，返回传递闭包矩阵"""
    n = len(reach)
    t = [[reach[i][j] or i == j for j in range(n)] for i in range(n)]
    for k in range(n):
        for i in range(n):
            for j in range(n):
                t[i][j] = t[i][j] or (t[i][k] and t[k][j])
    return t


def johnson(n, edges):
    """edges 为 (u, v, w) 列表；返回所有点对最短路径权重矩阵，有负环返回 None"""
    # 1. Bellman-Ford 求 h(v) = δ(s,v)。h 初始全 0 ⟺ 加了虚拟源点 s
    h = [0] * n
    for _ in range(n - 1):
        changed = False
        for u, v, w in edges:
            if h[u] + w < h[v]:
                h[v] = h[u] + w
                changed = True
        if not changed:
            break
    if any(h[u] + w < h[v] for u, v, w in edges):
        return None                         # 负环
    # 2. 重设权重 w' = w + h(u) - h(v) ≥ 0
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w + h[u] - h[v]))

    # 3. 每个顶点跑一次 Dijkstra，再还原真实距离
    def dijkstra(s):
        dist = [INF] * n
        dist[s] = 0
        pq = [(0, s)]
        while pq:
            du, u = heapq.heappop(pq)
            if du > dist[u]:
                continue                    # 懒删除
            for v, w in adj[u]:
                via = du + w
                if via < dist[v]:
                    dist[v] = via
                    heapq.heappush(pq, (via, v))
        return dist

    D = []
    for u in range(n):
        du = dijkstra(u)
        for v in range(n):
            if du[v] != INF:
                du[v] += h[v] - h[u]
        D.append(du)
    return D


def extend(L, W):
    """min-plus「矩阵乘」：M[i][j] = min_k(L[i][k] + W[k][j])"""
    n = len(L)
    M = [[INF] * n for _ in range(n)]
    for i in range(n):
        for k in range(n):
            if L[i][k] == INF:
                continue
            for j in range(n):
                if W[k][j] != INF:
                    via = L[i][k] + W[k][j]
                    if via < M[i][j]:
                        M[i][j] = via
    return M


def slow_apsp(W):
    n = len(W)
    L = [[0 if i == j else INF for j in range(n)] for i in range(n)]
    for _ in range(n - 1):
        L = extend(L, W)
    return L


def square_to(W, limit):
    """从 L₁ 起反复平方，返回首个预算至少为 limit 的矩阵。"""
    L = W
    r = 1
    while r < limit:
        L = extend(L, L)
        r *= 2
    return L


def faster_apsp(W):
    """假设没有负环；n−1 条边已覆盖所有简单最短路。"""
    return square_to(W, len(W) - 1)


if __name__ == '__main__':
    # 原书 Figure 23.1 的图（顶点 1..5 对应下标 0..4）
    W = [
        [0,   3,   8, INF,  -4],
        [INF, 0, INF,   1,   7],
        [INF, 4,   0, INF, INF],
        [2, INF,  -5,   0, INF],
        [INF, INF, INF, 6,   0],
    ]
    d, pi = floyd_warshall(W)
    assert d[0] == [0, 1, -3, 2, -4]
    assert get_path(pi, 0, 2) == [0, 4, 3, 2]
    print("1 → 3：", [v + 1 for v in get_path(pi, 0, 2)], "权重", d[0][2])

    edges = [(0, 1, 3), (0, 2, 8), (0, 4, -4), (1, 3, 1), (1, 4, 7),
             (2, 1, 4), (3, 0, 2), (3, 2, -5), (4, 3, 6)]
    assert johnson(5, edges) == faster_apsp(W) == slow_apsp(W) == d

    # 传递闭包（原书 Figure 23.5 的 4 顶点图）
    reach = [[False, False, False, False],
             [False, False, True,  True],
             [False, True,  False, False],
             [True,  False, True,  False]]
    T = transitive_closure(reach)
    assert T == [[1, 0, 0, 0], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]]

    # 随机对拍：Floyd == Johnson == FASTER-APSP，且重建路径权重自洽
    rnd = random.Random(23)
    checked = 0
    for _ in range(2000):
        n = rnd.randint(2, 8)
        W = [[0 if i == j else (INF if rnd.random() < 0.4 else rnd.randint(-9, 20))
              for j in range(n)] for i in range(n)]
        edges = [(i, j, W[i][j]) for i in range(n) for j in range(n)
                 if i != j and W[i][j] < INF]
        result = floyd_warshall(W)
        if result is None:
            assert johnson(n, edges) is None
            continue
        d1, pi1 = result
        assert johnson(n, edges) == faster_apsp(W) == d1
        for i in range(n):
            for j in range(n):
                p = get_path(pi1, i, j)
                if d1[i][j] == INF:
                    assert p is None
                else:
                    assert p[0] == i and p[-1] == j
                    assert sum(W[p[t]][p[t + 1]] for t in range(len(p) - 1)) == d1[i][j]
        checked += 1
    print(f'随机对拍 {checked} 轮通过（Floyd == Johnson == FASTER-APSP，路径权重自洽）')
```

五点图的两段 Java 程序均输出上面的五行 `D`。第一段还输出 `1 → 3：[1, 5, 4, 3]，权重 -3`。Python 比较四种算法的整张表，同时检查闭包；随机小图固定种子，有负环时核对两种报告，无负环时逐对核对重建路径的权重。

## 复杂度速查与选型

以下上界按简单图、常数时间算术、**包括输出**计。闭包的比特空间只指位打包表示。

| 算法 | 时间 | 空间 | 适用场景 |
|---|---|---|---|
| Dijkstra × n（二叉堆） | `O(n(n+m) lg n)` | `O(n²)` | 权重非负 |
| Bellman–Ford × n | `O(n²(m+1))` | `O(n²)` | 作为允许负边的基线 |
| SLOW-APSP | `Θ(n⁴)` | `Θ(n²)` | 观察边数预算如何增长 |
| FASTER-APSP | `Θ(n³ lg n)` | `Θ(n²)` | 以重复平方拼接路径 |
| Floyd–Warshall | `Θ(n³)` | `Θ(n²)` 原地版 | 稠密图，中等点数，可同时维护前驱 |
| Johnson | `O(n² lg n+nm)`（斐堆）；`O(n(n+m) lg n)`（二叉堆） | `O(n²)` | 稀疏图，负边但无负环 |
| 传递闭包（逻辑版 Floyd） | `Θ(n³)` 次布尔运算 | `Θ(n²)` 个布尔值 | 只需可达性，可按位打包 |

如果只要一个源点，不必付出 `n²` 的输出成本。若只求可达性而且图很稀疏，按每个源做一次 DFS/BFS 也可行，总时间 `O(n(n+m))`。若必须返回所有**路径**，应保存前驱而不是立即枚举：仅打印一条长度为 `ℓ` 条边的路径就需 `Θ(ℓ+1)` 时间。

## 习题与延伸

### 从同一组定义作答

- **23.1-2** `wᵢᵢ=0` 为何方便：递推（23.3）里 `k=j` 的项自动涵盖「不延长路径」情形，两个 min 合并为一式。
- **23.1-3** `L₀` 对应普通矩阵乘的单位矩阵：min-plus 的对角为 0、其余为 `∞`，左右乘它都不改变原矩阵。
- **23.1-5** 单源最短路只要维护一行。起点 `s` 的位置为 0，其余为 `∞`；每次用上一轮的行向量乘 `W`。这正是**同步** Bellman–Ford：预算每次多一条边。常见原地松弛可能在一轮内传播多条边，不能要求中间值逐轮相同。
- **23.1-9** 要用重复平方判负环，预算必须覆盖 **`n` 条边**，而不只是 `n−1`。简单负环可能恰有 `n` 条边；任何负闭合走法又必含简单负环。例如三点环 `1 → 2 → 3 → 1` 权重 `0,0,−1`，原算法在预算 2 停下，对角仍全零。改为 `M = square_to(W, n)`，检查是否有 `M[i,i] < 0`。
- **23.1-10** 谓词“`Lᵣ` 有负对角元”随 `r` 单调。先检查 `r ≥ n` 的幂以判断存在性；若存在，缓存 `W, W², W⁴, …`（均为 min-plus 幂）。从 `r = 0` 的单位矩阵开始，从高位向低位试着增加预算：当前 `Lᵣ` 再乘 `W^(2ᵇ)`，仅在新预算不超过 `n` 且对角均非负时接受。最终 `r+1` 是最少边数，`O(n³ lg n)` 时间，缓存用 `O(n² lg n)` 空间。
- **23.2-4** 原地版正确性：第 `k` 轮第 `k` 行/列不变（`dₖₖ=0`），读到新旧值无差别 ⇒ 空间 `Θ(n²)`。
- **23.2-6** 负环检测：跑完查对角线 `dᵢᵢ < 0` 即可。
- **23.3-2** 加 `s` 的目的：让每个顶点都可达，任何负环都能被检出；若无负环，则所有 `h(v)` 都是有限数，且不大于 0。
- **23.3-3** 若 `w` 全非负：`h ≡ 0`（`δ(s,v) = 0`），`ŵ = w`，Johnson 退化为 Dijkstra × V。
- **23.3-4** Greenstreet 教授的错误（`ŵ = w - w*`，`w*` 为最小边权）：路径新权重 `= w(p) - |p| · w*`，**边数不同的路径扣减量不同** ⇒ 最短路可能改变。反例：路径 A 一条边权 2，路径 B 五条边各权 1；原来 A(2) < B(5)，减 `w*=1` 后 A′(1) > B′(0)，翻转。
- **23.3-5** 0 权环 ⇒ 环上每条边 `ŵ=0`：绕环求和 `Σ ŵ = Σ w = 0` 且每项 `≥ 0` ⇒ 全为 0。
- **23.3-6** Michener 教授（不加 `s`、随便选源点）的反例：`G = ({a,b}, {(a,b,-1)})`，选 `s=b` ⇒ `h(a)=∞`，`ŵ(a,b)` 无定义；强连通图里 `h` 全有限 ⇒ 改法正确。

### 两道章末思考题

- **23-1 动态图的传递闭包。** 从无边图（对角已真）开始，插入 `u → v` 后，任何新可达路径只须用新边一次，所以对原先能到 `u` 的每个 `i`，把 `v` 能到的所有 `j` 加入第 `i` 行，单次 `O(n²)`。在两个各有约 `n/2` 个点的强连通块之间加一条桥，显式闭包立即有 `Θ(n²)` 个布尔格需改。如何降低**整个序列**的代价？若 `i` 早已到 `v`，则它原来也能到 `v` 的所有后继，整行合并可以跳过。每次插入只花 `O(n)` 扫候选源；每次确实花 `O(n)` 合并，都能记账给一个新变真的 `(i,v)`。至多 `n²` 次不同边插入、至多 `n²` 次这样的合并，总计 `O(n³)`。
- **23-2 ε-稠密图。** 若 `m = Θ(n^(1+ε))`、常数 `0 < ε ≤ 1`，选 `d = Θ(n^ε)` 的 `d` 叉堆。插入和减键至多上行 `O(log_d n) = O(1/ε)` 层；取最小下行时每层要扫描 `d` 个孩子，耗时 `O(d log_d n)`。在 Dijkstra 中有 `O(n)` 次取最小、`O(m)` 次减键，合计 `O((nd+m)/ε) = O(m)`。每个源跑一次即 `O(nm)`；有负边无负环时再加 Johnson 的预处理，仍为 `O(nm)`。

### 章末注记

Lawler 把矩阵乘法式的最短路算法归于广泛流传的做法。Floyd 的算法基于 Warshall 关于布尔矩阵传递闭包的定理；Johnson 把最短路与重赋权联系起来。更统一的观点是 Aho、Hopcroft、Ullman 讨论的**闭半环**：同样的路径分解，换掉“如何拼接”和“如何汇合候选”，就分别得到距离与可达性。

`Θ(n³)` 并非一般 APSP 的已证下界。原书注记列出 Fredman 的工作与 Williams 的 `O(n³ / 2^(Ω(√lg n)))` 界，还讨论了另一条路线：若普通矩阵乘可在 `O(n^ω)` 时间内完成，无向无权图可用 Galil–Margalit 或 Seidel 的方法做到 `n^ω` 乘一个多对数因子。若边权限定为 `1..W` 的整数，Shoshan–Zwick 对无向图的界为 `O(W n^ω p(nW))`，其中 `p` 有多对数上界。权值范围与有向性都是实质条件，不能把这些结论直接套到一般有向实权图上。

### 相关练习

| 题目 | 与本章的连接 |
|---|---|
| [1334. 阈值距离内邻居最少的城市](https://leetcode.cn/problems/find-the-city-with-the-smallest-number-of-neighbors-at-a-threshold-distance/) | Floyd 后逐行统计其他城市；并列时按题意选编号较大的城市。 |
| [2976. 转换字符串的最小代价 I](https://leetcode.cn/problems/minimum-cost-to-convert-string-i/) | 26 个字母建有向图，重边先取最小；按字符对查距离。 |
| [1462. 课程表 IV](https://leetcode.cn/problems/course-schedule-iv/) | 先修关系是有方向的；区分先修与零步自达。 |
| [2192. 有向无环图中一个节点的所有祖先](https://leetcode.cn/problems/all-ancestors-of-a-node-in-a-directed-acyclic-graph/) | 从可达表的**列**读祖先，去掉自身；也可按拓扑序传播集合。 |
| [399. 除法求值](https://leetcode.cn/problems/evaluate-division/) | 拼接已知比值要相乘，反向边取倒数；不是对路径乘积求最小。 |
| [2642. 设计可以求最短路径的图类](https://leetcode.cn/problems/design-graph-with-shortest-path-calculator/) | 插入正权边 `u → v`，比较旧值与 `D[i,u]+w+D[v,j]`，一次 `O(n²)`；对应 23-1 的加权版本。 |
| [2959. 关闭分部的可行集合数目](https://leetcode.cn/problems/number-of-possible-sets-of-closing-branches/) | 每个保留子集上重新限制中间点；不能用可能经过已关闭分部的全图最短路。 |

---

## 参考资料

- Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2022). *Introduction to Algorithms* (4th ed.). MIT Press. Chapter 23: All-Pairs Shortest Paths, pp. 646–669.
