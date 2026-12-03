# 第 35 章：近似算法

一辆货车最多载重 308，货箱分别重 `104、102、201、101`。精确装法能运 307；一个只保留少量候选和的算法运了 302。少运 5 不难算，难的是：换一车完全不同的货，连最优值都不知道，还能向货主承诺什么？这正是近似算法与「通常效果不错」的启发式的区别。

[播放树游走怎样短路成环](#tsp-preorder) · [树游走录屏（MP4）](media/35-tsp-preorder.mp4)；[播放四轮装车](#trim-witness) · [装车录屏（MP4）](media/35-trim-witness.mp4)。

第 34 章讨论判定问题，例如「有没有不超过 `k` 个点的顶点覆盖？」；这里讨论相应的优化问题：「至少需要几个点，能不能给出一个覆盖？」对于这些 NP 难的优化问题，小实例可以精确搜索，有结构的特例可以精确求解。本章探索第三条路：**用多项式时间返回可行解，同时证明它离最优值有多远。**

设 `C` 是返回解的值，`OPT` 是同一实例的最优值，`ρ ≥ 1`。从**可行性**开始，就不会把方向写反：

| 目标 | 可行解在哪边 | 还需要证明什么 |
|---|---|---|
| 最小化（点数、路长、费用） | `OPT ≤ C` | `C ≤ ρ·OPT`；常找易算的下界 `B ≤ OPT`，证明 `C ≤ ρB` |
| 最大化（满足数、装载量） | `C ≤ OPT` | `OPT ≤ ρC`；常找易算的上界 `OPT ≤ B`，证明 `C ≥ B/ρ` |

目标值为正时，两种保证可统一写成 `max(C/OPT, OPT/C) ≤ ρ`。零值情形用乘法不等式，不做除法。例如没有边的图直接返回空覆盖。随机化时对**每个固定输入**取算法自身随机选择的期望，用 `E[C]` 代替 `C`，不是对输入做平均，也不是对两个值的商取期望。

**近似方案**把 `ε` 也交给用户选择，保证近似比 `1+ε`。记 `N` 为实例的**编码位长**。PTAS 要求每个固定 `ε>0` 下时间对 `N` 是多项式，允许 `N` 的指数依赖 `ε`，例如 `N^(2/ε)`。FPTAS 更强，时间同时对 `N` 和 `1/ε` 是多项式，例如 `N³/ε²`。35.5 的关键不是给 308 找了个好答案，而是证明目标数增大时，时间只需依赖它的**位数**。

## 35.1 顶点覆盖：选两端，为什么最多多付一倍？

给定无向简单图 `G=(V,E)`，顶点覆盖是点集 `C`，每条边至少有一个端点在 `C`，目标是使 `C` 的点数最少。未覆盖的边 `(u,v)` 暴露了一个不可回避的成本：最优解也得选 `u、v` 至少一个。我们不知道该选谁，就把两端都选上；关键是下一轮不能再向同一个点收费。

```text
APPROX-VERTEX-COVER(G)
    C = ∅，E′ = E
    当 E′ 非空：
        任取 E′ 中的一条边 (u,v)
        把 u、v 加入 C
        从 E′ 删除所有与 u 或 v 关联的边（包括所选边）
    返回 C
```

![原书图 35.1 的八条边；三条互不接触的粗边分别是 bc、ef 和 dg](/clrs/figures/35-matching-cover.svg)

图中按 `bc、ef、dg` 取边。第一轮删 `bc、ab、ce、cd`，第二轮删 `ef、de、df`，最后只剩 `dg`。算法选了 `{b,c,e,f,d,g}`；而 `{b,d,e}` 就能盖全图。为什么不可能只用两个点？三条粗边各要有人守，没有一个点能同时守其中两条。

一般地，记选过的边集为 `M`。它是**匹配**，因为每次都删除已选端点的所有关联边；它还是**极大匹配**，因为结束时没有任何边能在不共端点的条件下再加入。所有没选中的边也都有端点在 `C`，故 `C` 可行。任一覆盖至少选 `|M|` 个不同的点，而算法恰选 `2|M|` 个，故 `|C| = 2|M| ≤ 2·OPT`（定理 35.1）。这是**最坏上界**，不是每次都正好等于 2；本图给出了取到 2 的一次选择。

不必求**最大**匹配。四点路径 `a—b—c—d` 上，`{bc}` 已极大，`{ab,cd}` 才最大。若在边表上实现，扫到已有端点被选的边直接跳过，和物理删除等价；布尔标记使时间为 `O(|V|+|E|)`，辅助空间为 `O(|V|)`。

**Java**（顶点 `a..g` 编号 `0..6`，先给出本例选中的三条边以固定任取顺序）：

```java
import java.util.*;

public class VertexCover {
    static List<Integer> cover(int n, int[][] edges) {
        boolean[] taken = new boolean[n];
        List<Integer> result = new ArrayList<>();
        for (int[] edge : edges) {
            int u = edge[0], v = edge[1];
            if (taken[u] || taken[v]) continue;
            taken[u] = taken[v] = true;
            result.add(u); result.add(v);
        }
        return result;
    }
    public static void main(String[] args) {
        int[][] edges = {{1,2},{4,5},{3,6},{0,1},{2,4},{2,3},{3,4},{3,5}};
        System.out.println(cover(7, edges)); // [1, 2, 4, 5, 3, 6]
    }
}
```

**Python**（同一边序，直接用点名）：

```python
def vertex_cover(edges):
    taken = set()
    for u, v in edges:
        if u not in taken and v not in taken:
            taken.update((u, v))
    return taken

edges = ["bc", "ef", "dg", "ab", "ce", "cd", "de", "df"]
assert vertex_cover(edges) == set("bcdefg")
assert all(u in "bde" or v in "bde" for u, v in edges)
```

## 35.2 旅行商：同一个问题，两种完全不同的保证

输入是**完全、无向**图，每条边有非负代价，目标是从一点出发，访问其他每点恰好一次并回到起点，使总路费最小。判定版用整数代价；下面的长度论证也适用于图 35.2 那样的欧氏距离。记 `c(H)` 为一条回路的总长。

### 35.2.1 满足三角不等式：先找便宜的树，再消去重复访问

如果 `c(u,w) ≤ c(u,v)+c(v,w)`，直达不会比经 `v` 绕行更贵。能不能先构造一条允许重复访问的闭合走法，只要它足够便宜，再把重复的访问都跳过？

```text
APPROX-TSP-TOUR(G,c)
    任取根 r，用 MST-PRIM 从 r 构造最小生成树 T
    对 T 作前序遍历，按首次访问的次序列出顶点
    按这个次序访问所有点，再回到 r，返回该环 H
```

三个不等式中的条件各不相同（定理 35.2）：

1. **下界**：最优环删去一条边得到生成树，因边权非负，`c(T) ≤ OPT`。这里还没用三角不等式。
2. **闭合走法**：在树上沿每条边走下去又走回来，共走两次，得到 `c(W) = 2c(T)`。`W` 访问了全部点，但不是合法的旅行商环。
3. **短路**：保留起点、各点的首次到达和最终的回程，用直达边顶替两次保留之间的一段路。完全图保证直达边存在，反复用三角不等式保证它不更贵。最终 `H` 可行，`c(H) ≤ c(W) = 2c(T) ≤ 2·OPT`。

[播放：一段一段把绕路换成直达](#tsp-preorder) · [直接看录屏（MP4）](media/35-tsp-preorder.mp4)

<!-- clrs-demo:tsp-preorder -->

![等比例欧氏点上的最小生成树；两条虚线是最先加入的直达边 c–h、h–d，不是树边。](/clrs/figures/35-tsp-preorder.svg)

1. 从 a 沿每条树边往返，得 `a b c b h b a d e f e g e d a`。保留各点首次到达和最后的 a。
2. 把 `c b h` 换成 `c h`，把 `h b a d` 换成 `h d`；两端不变，欧氏直线不比折线长。
3. `f e g` 换 `f g`，`g e d a` 换 `g a`。只有全部短路后才得到环 `a b c h d e f g a`。

<!-- /clrs-demo -->

原图的八个格点按 `a..h` 依次为 `(1,4)、(1,2)、(0,1)、(3,4)、(4,3)、(3,2)、(5,2)、(2,0)`。图中完整走法为 `a b c b h b a d e f e g e d a`；比如 `c→b→h` 被 `c→h` 替代。短路后为 `a b c h d e f g a`，长约 **19.074**；最优环之一为 `a b c h f g e d a`，长约 **14.715**。最优环比算法环短约 23%，不是算法环长达最优的两倍。Prim 用矩阵或按需求距离的稠密图实现花 `Θ(|V|²)`，树的前序只需线性时间。

**Python**：用点下标打破距离相同的平局，只在严格变小时换父结点。计算时使用原距离，**不要用距离平方计环长**。

```python
from math import dist, inf

def tsp_tour(points):
    n = len(points)
    if not n:
        return []
    key, parent, used = [inf] * n, [-1] * n, [False] * n
    key[0] = 0
    for _ in range(n):
        u = min((i for i in range(n) if not used[i]), key=key.__getitem__)
        used[u] = True
        for v in range(n):
            if not used[v]:
                d = dist(points[u], points[v])
                if d < key[v]:
                    key[v], parent[v] = d, u
    children = [[] for _ in points]
    for v in range(1, n):
        children[parent[v]].append(v)
    stack, tour = [0], []
    while stack:
        u = stack.pop()
        tour.append(u)
        stack.extend(reversed(children[u]))
    return tour + [0]

points = [(1,4),(1,2),(0,1),(3,4),(4,3),(3,2),(5,2),(2,0)]
tour = tsp_tour(points)
assert "".join("abcdefgh"[i] for i in tour) == "abchdefga"
assert round(sum(dist(points[i], points[j]) for i, j in zip(tour, tour[1:])), 3) == 19.074
```

**Java**：同一棵树，栈中逆序压入孩子，以便小下标先出栈。返回列表显式包含最后一个起点。

```java
import java.util.*;

public class MetricTour {
    static List<Integer> tour(double[][] p) {
        int n = p.length;
        if (n == 0) return List.of();
        int[] parent = new int[n];
        double[] key = new double[n];
        Arrays.fill(key, Double.POSITIVE_INFINITY); key[0] = 0;
        boolean[] used = new boolean[n];
        for (int k = 0; k < n; k++) {
            int u = -1;
            for (int v = 0; v < n; v++)
                if (!used[v] && (u < 0 || key[v] < key[u])) u = v;
            used[u] = true;
            for (int v = 0; v < n; v++) if (!used[v]) {
                double d = Math.hypot(p[u][0] - p[v][0], p[u][1] - p[v][1]);
                if (d < key[v]) { key[v] = d; parent[v] = u; }
            }
        }
        List<List<Integer>> children = new ArrayList<>();
        for (int i = 0; i < n; i++) children.add(new ArrayList<>());
        for (int v = 1; v < n; v++) children.get(parent[v]).add(v);
        List<Integer> result = new ArrayList<>();
        Deque<Integer> stack = new ArrayDeque<>(); stack.push(0);
        while (!stack.isEmpty()) {
            int u = stack.pop(); result.add(u);
            var ch = children.get(u);
            for (int i = ch.size() - 1; i >= 0; i--) stack.push(ch.get(i));
        }
        result.add(0);
        return result;
    }
    public static void main(String[] args) {
        double[][] p = {{1,4},{1,2},{0,1},{3,4},{4,3},{3,2},{5,2},{2,0}};
        var h = tour(p);
        double cost = 0;
        for (int k = 1; k < h.size(); k++) {
            double[] a = p[h.get(k-1)], b = p[h.get(k)];
            cost += Math.hypot(a[0] - b[0], a[1] - b[1]);
        }
        System.out.printf(Locale.ROOT, "%s %.3f%n", h, cost);
        // [0, 1, 2, 7, 3, 4, 5, 6, 0] 19.074
    }
}
```

### 35.2.2 一般 TSP：用空隙归约排除常数近似

没有三角不等式，失败的不只是这套短路算法。**若 `P ≠ NP`，对任何固定常数 `ρ ≥ 1`，一般 TSP 都没有多项式时间 `ρ`-近似算法**（定理 35.3）。证明要把一个已有的判定难题变成两类**近似后仍可区分**的最优值。

从一个有 `n` 个点的无向图 `G` 的哈密顿环问题出发。假设有所说的近似算法，令 `r = ⌈ρ⌉`。在同一批点上建完全图：原边价 1，补上的非边价 `rn+1`。构图和写出权重只需多项式时间。

| 原图 | 新图中任一符合条件的环 | 假设的算法能返回什么？ |
|---|---|---|
| 有哈密顿环 | 有一条全用原边的环，`OPT=n` | 必须 `C ≤ ρn ≤ rn`，所以只能用原边 |
| 没有哈密顿环 | 每条环至少用一条补边，`OPT ≥ rn+1+(n−1) > rn` | 可行环都 `C > rn` |

检查返回值是否 `≤ rn` 就在多项式时间内判定了哈密顿环，矛盾。这种构造**允许**补边比绕行昂贵很多，不能拿来否定度量 TSP 的 2-近似。习题 35.2-6 还可把价格提高到超过 `n^c·n`，排除任一固定 `c≥0` 的 `n^c` 比，其中 `n` 是**顶点数**，不是带权实例的编码位长。

反方向也容易误判：给一般 TSP 的每条边都加一个足够大的 `M`，可以得到满足三角不等式、且有**相同最优环集合**的实例。但 `(C+nM)/(OPT+nM)` 可以很接近 1，完全不能据此推出 `C/OPT` 也很小。保持最优解的归约未必保持近似比。度量条件下还有 Christofides 的 `3/2`-近似，欧氏平面上还有 PTAS；这些是利用了额外结构的不同结果。

## 35.3 集合覆盖：每次盖得最多，为什么只多一个对数因子？

给定有限全集 `X` 和子集族 `F`，约定 `⋃F = X`。要用**最少的集合**覆盖全部元素。例如把技能作为元素，每个人能提供的技能作为一个集合，就是最小团队问题。顶点覆盖也可写成集合覆盖：以边为元素，以每个顶点的关联边为一个集合。

```text
GREEDY-SET-COVER(X,F)
    U₀ = X，C = ∅，i = 0
    当 Uᵢ 非空：
        选能使 |S ∩ Uᵢ| 最大的 S ∈ F（平局任选）
        Uᵢ₊₁ = Uᵢ − S，把 S 加入 C，i = i+1
    返回 C
```

原书图 35.3 的 12 个点按**从上到下、每行从左到右**编号 1 至 12。`S₁={1,2,3,4,5,6}`，`S₂={5,6,8,9}`，`S₃={1,4,7,10}`，`S₄={2,5,7,8,11}`，`S₅={3,6,9,12}`，`S₆={10,11}`。每次要比较**新增**的点，不是再次比较原大小：

| 本轮所选 | 新盖住的点 | 余下的点 |
|---|---|---|
| `S₁` | 1, 2, 3, 4, 5, 6 | 7, 8, 9, 10, 11, 12 |
| `S₄` | 7, 8, 11 | 9, 10, 12 |
| `S₅` | 9, 12 | 10 |
| `S₃`（与 `S₆` 同分） | 10 | 无 |

![十二个点按教材位置编号；每格右边是贪心第一次覆盖该点时所选的集合](/clrs/figures/35-set-gains.svg)

最后一个点必须再花一次选择。若从头选 `S₃、S₄、S₅`，三列就全盖住了。又没有哪个集合同时包含 `1、11、12` 中任意两个点，所以至少需要三个集合：本例贪心对最优为 `4/3`。

**定理 35.4 的衰减证明。** 设 `q=|X|`、`k=OPT`。最优的那 `k` 个集合始终能覆盖 `Uᵢ`，故至少有一个能新盖 `|Uᵢ|/k` 个点，否则加起来还不够。贪心至少这么好，于是 `|Uᵢ₊₁| ≤ |Uᵢ|(1−1/k)`，迭代得 `|Uᵢ| ≤ q(1−1/k)^i`。当 `k>1`，`1−1/k < exp(−1/k)`；取 `i=k⌈ln q⌉`（`q≥2`），有 `|Uᵢ| < q·exp(−i/k) ≤ 1`，整数只可能是 0。`k=1` 时第一轮直接盖完。故 `q≥2` 时集合数至多 `k⌈ln q⌉`，近似比是 `O(lg q)`；**不是只选 `⌈ln q⌉` 个集合**。`q=1` 选一个，`q=0` 返回空族。

每轮只要还有未覆盖的点就至少盖掉一个，也不会重选同一集合。朴素实现至多 `min(q,|F|)` 轮，每轮遍历全体集合成员；书中给出较松的 `O(q·|F|·(q+|F|))`。若要线性级实现，可为每个元素存倒排表、按剩余增益把集合分桶：一个点**首次**被盖时，才让含它的每个集合降一格，每项隶属关系只被处理一次。

**Python**（平局取输入靠前者；空全集不选，无法覆盖的输入不冒充成功）：

```python
def set_cover(universe, sets):
    remaining, chosen = set(universe), []
    while remaining:
        best, gain = None, 0
        for i, s in enumerate(sets):
            g = sum(x in remaining for x in s)
            if g > gain:
                best, gain = i, g
        if best is None:
            raise ValueError("集合族不能覆盖全集")
        remaining.difference_update(sets[best])
        chosen.append(best)
    return chosen

sets = [{1,2,3,4,5,6}, {5,6,8,9}, {1,4,7,10},
        {2,5,7,8,11}, {3,6,9,12}, {10,11}]
assert [i + 1 for i in set_cover(range(1,13), sets)] == [1, 4, 5, 3]
words = "arid dash drain heard lost nose shun slate snare thread".split()
letters = list(map(set, words))
assert [words[i] for i in set_cover(set.union(*letters), letters)] == [
    "thread", "lost", "drain", "shun"]  # 习题 35.3-1：字典序破平局
```

**Java**（点编号 `1..q`，每行是一个无重复元素的集合，返回集合编号 `1..m`）：

```java
import java.util.*;

public class SetCover {
    static List<Integer> choose(int q, int[][] sets) {
        boolean[] covered = new boolean[q + 1];
        List<Integer> picked = new ArrayList<>();
        int left = q;
        while (left > 0) {
            int best = -1, gain = 0;
            for (int i = 0; i < sets.length; i++) {
                int g = 0;
                for (int x : sets[i]) if (!covered[x]) g++;
                if (g > gain) { best = i; gain = g; }
            }
            if (best < 0) throw new IllegalArgumentException("集合族不能覆盖全集");
            picked.add(best + 1);
            for (int x : sets[best]) covered[x] = true;
            left -= gain;
        }
        return picked;
    }
    public static void main(String[] args) {
        int[][] sets = {{1,2,3,4,5,6},{5,6,8,9},{1,4,7,10},
                        {2,5,7,8,11},{3,6,9,12},{10,11}};
        System.out.println(choose(12, sets)); // [1, 4, 5, 3]
    }
}
```

## 35.4 随机化与线性规划：两种不同的证明

### MAX-3-CNF：不是承诺每次满足 7/8，而是对每个公式承诺期望

目标不是判断公式是否可满足，而是返回一个赋值，使为真的子句数尽量大。书中每个子句恰有三个**不同文字**；先假设同一子句不同时含一个变量及其否定，那么这三个文字属于不同变量。对**每个变量**独立抛一次公平硬币；同一变量在别的子句中必须复用同一个结果。

一个子句假，当且仅当这三个文字全为假，概率 `1/8`。设 `Yᵢ` 为第 `i` 个子句满足的指示变量，`Y=ΣYᵢ`。即使两个子句共享变量，期望的线性性仍给 `E[Y]=ΣE[Yᵢ]=7m/8`。因为 `OPT ≤ m`，所以 **`E[Y] ≥ (7/8)·OPT`，即 `OPT/E[Y] ≤ 8/7`**（`m>0`，定理 35.5）。求赋值及计分只需 `O(n+m)` 时间。

例：用子句 `a∨b∨c`、`¬a∨b∨c`。若 `b=c=0`，无论 `a` 取什么值，恰好满足一个；其余六种赋值满足两个。故八种赋值共满足 `2×1+6×2=14` 个子句，`E[Y]=14/8=7/4`，而 `OPT=2`。**某次只得 1** 并不违背保证。若允许互补对，该子句恒真，故一般写 `E[Y] ≥ 7m/8`；若允许三个相同文字，`a∨a∨a` 只有 `1/2` 概率满足，不能套这个定理。

两种实现都用 `1、2、3` 表示 `a、b、c`，负数表示否定，数组下标从 0 开始。随机过程只做一次赋值；穷举八种结果是为了**精确验算上述期望**，不是算法的一部分。

```python
from itertools import product
from random import Random

def score(bits, clauses):
    return sum(any(bool(bits[abs(lit)-1]) == (lit > 0) for lit in c)
               for c in clauses)

def random_3cnf(n, clauses, rng):
    bits = [rng.getrandbits(1) for _ in range(n)]
    return bits, score(bits, clauses)

clauses = [(1,2,3), (-1,2,3)]
bits, value = random_3cnf(3, clauses, Random(35))
assert value == score(bits, clauses)
assert sorted(score(a, clauses) for a in product((0,1), repeat=3)) == [1,1,2,2,2,2,2,2]
```

```java
import java.util.*;

public class Max3CNF {
    static boolean[] assignment(int n, Random rng) {
        boolean[] a = new boolean[n];
        for (int i = 0; i < n; i++) a[i] = rng.nextBoolean();
        return a;
    }
    static int score(boolean[] a, int[][] clauses) {
        int count = 0;
        for (int[] c : clauses) for (int lit : c)
            if (a[Math.abs(lit)-1] == (lit > 0)) { count++; break; }
        return count;
    }
    public static void main(String[] args) {
        int[][] c = {{1,2,3},{-1,2,3}};
        int once = score(assignment(3, new Random(35)), c);
        if (once < 1 || once > 2) throw new AssertionError();
        int total = 0;
        for (int k = 0; k < 8; k++)
            total += score(new boolean[]{(k&1)!=0,(k&2)!=0,(k&4)!=0}, c);
        System.out.println(total + "/8"); // 14/8
    }
}
```

### 最小权顶点覆盖：先买「几分之一个点」，再按一半舍入

同样要盖住每条边，现在每个顶点有**正权** `w(v)`，目标改为最小总权。单独一条边的两端权若为 `1` 和 `M`，35.1 的两端全选代价 `1+M`，最优只需 1，无常数界。匹配的边数仍约束**点数**，却不再是合用的费用证据。

令 `xᵥ` 表示买不买点 `v`。整数规划把 `Σᵥ w(v)xᵥ` 最小化，要求对每条边 `{u,v}` 有 `xᵤ+xᵥ ≥ 1`，并且 `xᵥ ∈ {0,1}`。改成 `0 ≤ xᵥ ≤ 1` 就是**线性规划松弛**：整数可行解都在更大的可行域里，故**最小值只会更低**，`zLP ≤ OPT`。第 29 章的多项式时间 LP 算法可求出最优分数解；它可能还不是一个覆盖。

```text
APPROX-MIN-WEIGHT-VC(G,w)
    解上述松弛，取一组最优 x
    返回 {v ∈ V : xᵥ ≥ 1/2}
```

定理 35.6 分两步。**可行性**：若边的两端都小于 `1/2`，就违反边约束，故舍入至少选上一端。**费用**：对每个入选的点有 `w(v) ≤ 2w(v)xᵥ`，未选点的分数费用又非负，求和得 `w(C) ≤ 2zLP ≤ 2·OPT`。这不是随机舍入，也不要求 LP 求解器交出的每一个最优解都是半整数。

![每点的权 w 和购买份额 x 是两个量；各买一半花 4，按含等号的阈值选三点花 8，整数最优花 5。](/clrs/figures/35-lp-triangle.svg)

本图取 `x(a)=x(b)=x(c)=1/2`，分数费用为 4。如何知道已经最优？分别把 `ab、bc、ca` 的边约束乘 `1、2、1` 再相加，正得 `2x(a)+3x(b)+3x(c) ≥ 4`。因此 `zLP=4`；舍入选全部三点，费用 8，整数最优取 `a,b` 或 `a,c`，费用 5。这里 `8=2zLP<2·OPT`。若错写 `>1/2`，一条边也盖不住。

**怎样实际求这个 LP？** 以下保留一种不依赖外部求解器的做法（限正整数权）。把 `v` 复制为 `vL、vR`；边 `uv` 变为 `uL→vR` 与 `vL→uR`。从源到各左点、各右点到汇的容量均取相应点权；左右之间的边容量取 `1+Σw`，比把整个左侧买下还贵。最小割不会割断大容量边，割掉的源边或汇边就给出一个二分图点覆盖 `B`：取源侧以外的左点和源侧以内的右点。反过来每个二分图覆盖也给出相同费用的割。

令 `xᵥ = (vL、vR 中入选的份数)/2`，两条复制边的覆盖约束相加可知 `x` 对原 LP 可行，费用 `w(B)/2`。为何它**最优**？从任意 LP 可行解 `y` 出发，均匀取一个 `0<r<1`，选 `yᵥ ≥ r` 的左点和 `yᵥ ≥ 1−r` 的右点；每条复制边都有一端被选，期望费用是 `2Σw(v)yᵥ`。于是最便宜的 `B` 不可能比 `2zLP` 贵，而可行的 `x` 又不可能比 `zLP` 便宜，两边正好相等。这里的随机阈值只用于证明；下面的最小割和最终舍入都**不随机**。

**Python**：在小型残量矩阵上用 BFS 找增广路；最后一次 BFS 到不了汇时，已访问点正是最小割的源侧。返回 `2x` 的整数分子，避免浮点阈值。

```python
from collections import deque

def doubled_lp(weights, edges):
    n = len(weights)
    s, t = 2*n, 2*n+1
    cap = [[0]*(t+1) for _ in range(t+1)]
    high = sum(weights) + 1
    for v, w in enumerate(weights):
        cap[s][v] = cap[n+v][t] = w
    for u, v in edges:
        cap[u][n+v] = cap[v][n+u] = high
    while True:
        pred = [-1]*(t+1)
        pred[s] = s
        queue = deque([s])
        while queue and pred[t] < 0:
            u = queue.popleft()
            for v, residual in enumerate(cap[u]):
                if residual > 0 and pred[v] < 0:
                    pred[v] = u
                    queue.append(v)
        if pred[t] < 0:
            return [int(pred[v] < 0) + int(pred[n+v] >= 0) for v in range(n)]
        add, v = high, t
        while v != s:
            u = pred[v]; add = min(add, cap[u][v]); v = u
        v = t
        while v != s:
            u = pred[v]; cap[u][v] -= add; cap[v][u] += add; v = u

weights = [2,3,3]
units = doubled_lp(weights, [(0,1),(1,2),(2,0)])
cover = [v for v, k in enumerate(units) if k >= 1]
assert units == [1,1,1] and sum(weights[v] for v in cover) == 8
assert doubled_lp([1,100], [(0,1)]) == [2,0]
```

**Java**（输入为正 `int` 权，容量及累计量用 `long`；同样只比较整数）：

```java
import java.util.*;

public class WeightedCover {
    static int[] doubledLP(int[] w, int[][] edges) {
        int n = w.length, s = 2*n, t = s+1;
        long[][] cap = new long[t+1][t+1];
        long high = 1;
        for (int v = 0; v < n; v++) {
            high += w[v]; cap[s][v] = cap[n+v][t] = w[v];
        }
        for (int[] e : edges) {
            int u = e[0], v = e[1];
            cap[u][n+v] = cap[v][n+u] = high;
        }
        int[] pred = new int[t+1], queue = new int[t+1];
        while (true) {
            Arrays.fill(pred, -1); pred[s] = s; queue[0] = s;
            int head = 0, tail = 1;
            while (head < tail && pred[t] < 0) {
                int u = queue[head++];
                for (int v = 0; v <= t; v++) if (cap[u][v] > 0 && pred[v] < 0) {
                    pred[v] = u; queue[tail++] = v;
                }
            }
            if (pred[t] < 0) {
                int[] units = new int[n];
                for (int v = 0; v < n; v++)
                    units[v] = (pred[v] < 0 ? 1 : 0) + (pred[n+v] >= 0 ? 1 : 0);
                return units;
            }
            long add = high;
            for (int v = t; v != s; v = pred[v]) add = Math.min(add, cap[pred[v]][v]);
            for (int v = t; v != s; v = pred[v]) {
                cap[pred[v]][v] -= add; cap[v][pred[v]] += add;
            }
        }
    }
    public static void main(String[] args) {
        int[] w = {2,3,3}, units = doubledLP(w, new int[][]{{0,1},{1,2},{2,0}});
        long cost = 0;
        for (int i = 0; i < w.length; i++) if (units[i] >= 1) cost += w[i];
        System.out.println(Arrays.toString(units) + " " + cost); // [1, 1, 1] 8
    }
}
```

建网后有 `2|V|+2` 个点，原始弧数为 `2|V|+2|E|`。Edmonds–Karp 的增广次数对点边数是多项式；这里为方便阅读，每次 BFS 在矩阵上花 `O(|V|²)`，不声称达到了邻接表的时间界。得到 `x` 之后，按半阈值选点只需线性时间。

## 35.5 子集和：丢弃一些和，不能丢掉对最优的保证

输入 `n` 个正整数和正目标 `t`，每件只能取一次。判定版问能否恰好得到 `t`，优化版只要求给出一个**不超过 `t` 的最大可达和**。允许空子集；近似算法也不允许超载。这里的 `n` 是物品数，不是整份输入的位长。

### 精确列表：一个数选或不选

令 `Pᵢ` 为前 `i` 件物品能组成的所有和，`P₀={0}`。不取第 `i` 件得到 `Pᵢ₋₁`，取它得到 `Pᵢ₋₁+xᵢ`，两者并起来就是 `Pᵢ`。两列都已升序，可以线性归并并去重；物品为正，已超过上限的和以后绝不会变小。

```text
EXACT-SUBSET-SUM(S,n,t)
    L₀ = [0]
    对 i = 1..n：
        Lᵢ = MERGE-LISTS(Lᵢ₋₁, Lᵢ₋₁ + xᵢ)    // 有序，去重
        从 Lᵢ 删掉所有大于 t 的和
    返回 Lₙ 的最大值
```

归纳可知每轮结束 `Lᵢ` 正好含 `Pᵢ` 中不超过 `t` 的所有值。它至多有 `min(2^i,t+1)` 项，可以随 `n` 指数增长。按值域做 `O(nt)` 时间的精确 DP 也只是**伪多项式**：把 `t` 写成二进制只需 `⌊lg t⌋+1` 位。

### TRIM：只用较小的、确实可达的和做代表

设 `0<δ<1`。从小到大扫描有序列表，记 `last` 为**最近保留**的值。若 `y ≤ (1+δ)last` 就丢弃 `y`，否则它必须成为新代表。删掉的 `y` 总有 `y/(1+δ) ≤ last ≤ y`。留小不留大至关重要：以后向两者加同一件货时，代表不会先于原值超重。

```text
TRIM(L,δ)                           // L 非空且已升序
    输出首项，令 last = 首项
    对 L 的其余各项 y 从左向右：
        如果 y > (1+δ)last：输出 y，令 last = y
    返回输出列表
```

`δ=0.1` 时，`[10,11,12,15,20,21,22,23,24,29]` 变成 `[10,12,15,20,23,29]`。`11` 由 `10` 代表；`21、22` 都由 `20` 代表（`22=20×1.1` 也删）；`23` 不能由 `20` 代表，于是保留，接下来 `24` 才能由 `23` 代表。只扫描一次，耗时 `Θ(|L|)`。

### 四轮装车：分别看归并、修剪和截断

```text
APPROX-SUBSET-SUM(S,n,t,ε)          // 0 < ε < 1
    L₀ = [0]
    对 i = 1..n：
        M = MERGE-LISTS(Lᵢ₋₁, Lᵢ₋₁ + xᵢ)
        R = TRIM(M, ε/(2n))
        Lᵢ = R 中所有 ≤ t 的项
    返回 Lₙ 的最大值
```

保持原书物品顺序 `[104,102,201,101]`，`t=308`、`ε=0.40`，每轮 `δ=0.40/(2×4)=0.05`。右列才是下一轮的输入：

| 本轮 `xᵢ` | 归并去重 `M` | 修剪后 `R` | 截断后 `Lᵢ` |
|---|---|---|---|
| 104 | `0,104` | `0,104` | `0,104` |
| 102 | `0,102,104,206` | `0,102,206` | `0,102,206` |
| 201 | `0,102,201,206,303,407` | `0,102,201,303,407` | `0,102,201,303` |
| 101 | `0,101,102,201,203,302,303,404` | `0,101,201,302,404` | `0,101,201,302` |

第二轮 `104 ≤ 102×1.05`，`104` 可删，但同一轮已经生成的 `206=104+102` 仍保留。第三轮 `206` 被 `201` 代表，`407` 则是超限才被截掉。第四轮没有 `206` 可加 `101`，可加的是 `201`。算法交付 **`302=201+101`**；精确最优是 **`307=104+102+101`**。`307/302 ≈ 1.017 < 1.40`。返回的是实际子集和，不是把一个不可能的重量四舍五入成 302。

[播放：看 206 何时退出实际列表](#trim-witness) · [直接看录屏（MP4）](media/35-trim-witness.mp4)

<!-- clrs-demo:trim-witness -->

![同一份精确装法的前缀与算法代表逐轮对照；精确列不是下一轮输入。](/clrs/figures/35-trim-witness.svg)

1. 加入 104，保留 104。下一轮先生成 `104+102=206`，才修剪 104。
2. 加入 201，归并得到 206 与 407；TRIM 留 201 代表 206，仍留 407。截断才删除超出 308 的 407。
3. 加入 101，实际生成 `201+101=302`，不生成 `206+101=307`；404 在 TRIM 后超限删除。最后取 302，不是把 307 舍入成 302。

<!-- /clrs-demo -->

### 为什么乘起来的误差不超过预算？

**不变式**：每个 `y ∈ Pᵢ` 且 `y ≤ t`，都能在 `Lᵢ` 找到实际可达的 `z`，满足 `y/(1+δ)^i ≤ z ≤ y`。初始只有 0。若精确装法不取 `xᵢ`，上轮代表已经进入归并列；若取它，设上轮对应的和是 `y′`、代表是 `z′`，归并中有 `z′+xᵢ`。由于 `xᵢ≥0`，给真值和代表同时加 `xᵢ` 不会让已有乘法误差变大：若 `z′ ≥ y′/A` 且 `A≥1`，则 `z′+xᵢ ≥ (y′+xᵢ)/A`。新一轮修剪至多再损失因子 `1+δ`。代表始终不大于 `y ≤ t`，故截断不会把它删掉。

取 `i=n`、`y=OPT`，最终最大代表 `z*` 至少一样好。因 `0<ε<1`，有 `ln(1+ε) ≥ ε/(1+ε) ≥ ε/2`，所以 `(1+ε/(2n))^n ≤ exp(ε/2) ≤ 1+ε`。合起来得到 **`OPT/(1+ε) ≤ z* ≤ OPT ≤ t`**。这也覆盖最优值为零的情况，不用除以 `z*`。

**长度才是 FPTAS 的另一半。** 单独数 0，最小正代表至少是 1；之后每相邻两个正代表的比严格大于 `1+δ`，最后一个至多为 `t`。于是 `|Lᵢ| ≤ 2 + ln(t)/ln(1+δ) = O(1+n·ln(t)/ε)`。每轮线性归并、修剪、截断；共 `O(n + n²·ln(t)/ε)` 次基本算术与比较，只存前后两轮时所需的数的个数为 `O(1+n·ln(t)/ε)`。`t=1` 时常数项不能丢。

实例位长 `N` 包含 `t` 和**每个** `xᵢ` 的二进制位数，因此 `n`、`lg t` 都受 `N` 控制。将 `ε=p/q` 精确输入，比较时用整数交叉乘法，中间数的位数还包括 `p、q` 的编码位长；加法和乘法也只需这些位长的多项式时间。这就把上述算术次数界变成**关于输入位长及 `1/ε` 的多项式时间界**（定理 35.7），而不是关于数值 `t` 的多项式界。对于要求较宽松的 `ε≥1`，直接用例如 `ε′=1/2` 即满足要求。

### 可执行的精确版与近似版

下面两份程序使用同一约定：允许 `p=0` 表示**精确模式**（没有近似时间保证）；近似模式使用 `0<p<q`。两列线性归并，重复值只取一次。因按升序产生，读到首个 `>t` 的数可立刻停止，等价于表中先修剪再截断。保留条件用 `y·Q > last·(Q+p)`，其中 `Q=2nq`；所以刚好相等时不会因浮点舍入而误留。空输入返回 0，只有 0 保留时也不做除法。

```python
from heapq import merge
from itertools import takewhile

def merge_shift(prev, x):
    last = None
    for y in merge(prev, (z+x for z in prev)):
        if y != last:
            yield y
            last = y

def trim(values, p, q):
    threshold = None
    for y in values:
        if threshold is None or y*q > threshold:
            yield y
            threshold = y*(q+p)

def subset_sum(values, t, p, q):
    if not 0 <= p < q:
        raise ValueError("要求 0 ≤ p/q < 1")
    prev = [0]
    scale = 2*len(values)*q
    for x in values:
        candidates = trim(merge_shift(prev, x), p, scale)
        prev = list(takewhile(lambda y: y <= t, candidates))
    return prev[-1]

items = [104,102,201,101]
assert list(trim([10,11,12,15,20,21,22,23,24,29], 1, 10)) == [10,12,15,20,23,29]
assert subset_sum(items, 308, 2, 5) == 302
assert subset_sum(items, 308, 0, 1) == 307
```

```java
import java.math.BigInteger;
import java.util.*;

public class SubsetSum {
    // prev 非空，升序去重且首项为 0；b 是平移列的当前项。
    static List<BigInteger> step(List<BigInteger> prev, BigInteger x, BigInteger t,
                                 BigInteger p, BigInteger q) {
        int i = 0, j = 0, m = prev.size();
        BigInteger b = x, factor = q.add(p), threshold = null;
        List<BigInteger> out = new ArrayList<>();
        while (i < m || j < m) {
            BigInteger a = i < m ? prev.get(i) : null;
            BigInteger y = a == null || (b != null && b.compareTo(a) < 0) ? b : a;
            if (y.compareTo(t) > 0) break;
            if (y.equals(a)) i++;
            if (y.equals(b)) b = ++j < m ? prev.get(j).add(x) : null;
            if (threshold == null || y.multiply(q).compareTo(threshold) > 0) {
                out.add(y); threshold = y.multiply(factor);
            }
        }
        return out;
    }
    static BigInteger solve(List<BigInteger> items, BigInteger t, BigInteger p, BigInteger q) {
        if (p.signum() < 0 || p.compareTo(q) >= 0)
            throw new IllegalArgumentException("要求 0 ≤ p/q < 1");
        BigInteger scale = q.multiply(BigInteger.valueOf(2L * items.size()));
        List<BigInteger> prev = List.of(BigInteger.ZERO);
        for (BigInteger x : items) prev = step(prev, x, t, p, scale);
        return prev.get(prev.size() - 1);
    }
    public static void main(String[] args) {
        var items = List.of(104,102,201,101).stream().map(BigInteger::valueOf).toList();
        var t = BigInteger.valueOf(308);
        System.out.println(solve(items, t, BigInteger.TWO, BigInteger.valueOf(5))); // 302
        System.out.println(solve(items, t, BigInteger.ZERO, BigInteger.ONE));       // 307
    }
}
```

书中程序返回**值**。若还要货箱清单，可给保留的代表记录「来自上轮哪个代表、这次是否取了 `xᵢ`」；修剪留的是原列表中的某一项，连同它自己的出处一起留，最后沿前驱回溯。这样要保留历史记录，不能再宣称只占两轮列表的空间。

## 练习与迁移

- **从极大到精确（35.1-4、35-4）**。树上若叶子所在的边还没盖，选其父结点：一个只选叶不选父的最优解总能把叶换成父而不变差。选父、删去已盖边，在剩余森林重复；后序一次即可线性实现。一般图上极大匹配未必最大，但它的端点盖住了每条边，最大匹配的各边又互不相接，所以其边数至多 `2|M|`。这是一个**最大化**的 2-近似。取覆盖的补集虽得到独立集，却不能沿用 2 的比值：`n−2k` 与 `n−k` 在 `k` 接近 `n/2` 时相差可以很大。
- **装箱与并行机（35-1、35-5）**。单位容量中按到达次序把物品放进第一个放得下的箱。最后不可能有两个至多半满的箱，否则较晚那箱的首件本能放进较早的箱。若总大小为 `S`，最优至少 `⌈S⌉` 箱；除至多一箱外各箱超过半满，故箱数至多 `⌈2S⌉ ≤ 2·OPT`。并行机则有两个下界：总工时除以机器数、最长单件工时。每次把新作业派给当前负载最小的机器，最后完成的作业开始时其机器负载不超过平均负载；再加本件的时间，总时长至多两个下界之和。
- **集合有价格（35-3）**。改选「费用 / 新盖点数」最小的集合。把每次费用均摊给当轮新盖的每个点。对任一最优集合 `S`，当它还剩 `j` 个未盖点，贪心给下一个点的收费至多 `w(S)/j`。累加得到 `w(S)H(|S|)`，其中 `H(d)=1+1/2+…+1/d`。再对最优覆盖求和，即得 `H(d)` 倍界（`d` 是最大集合大小）。这是带权结论；35.3 正文用的是剩余点数的衰减证明。
- **另一侧的子集和（35.5-4）**。若要的是**不小于** `t` 的最小和，直接删掉小于 `t` 的中间状态会丢掉能在后续达标的解。可改为降序修剪：让略大的可达和代表略小的和，不再截掉 `>t`，范围上界改为全部物品之和。若总和足够，最后取最小的达标代表；代表从上方逼近，误差证明同样逐轮相乘。仅仅取补集会把加性误差带过去，不自动保持乘法保证。
- **其他章末思考**。35-2 的团幂图使最大团大小变成 `ω(G)^k`：一个固定常数因子的团近似若存在，可在固定 `k` 次幂图上运行，再从坐标投影取团，因子变成 `ρ^(1/k)`。这是一条条件推论，不是团不可近似的证明。35-6 中在连通、不同正边权的图上，各点最重关联边由割性质属于最大生成树；把树定根，每个非根点的父边权不超过该点最重边权，而一条被选的最重边至多被两点计数，故选边权和至少是最优的一半。再用连接不同分量的边补成树，才是可行的生成树。35-7 的 0-1 背包按价值降序枚举强制选的首件 `j`，其余按价值密度作分数背包，舍去至多一件分数物品：损失不超过已保留的第 `j` 件价值。取所有候选最好者，至少达到整数最优的一半。

- **为何不改选度最大的点（35.1-3）？** 构造二分图，左侧六点编号 1 至 6。对每个 `i=6,5,…,1`，从 1 开始把连续的 `i` 个左点分为一组，末尾不足 `i` 个的舍去；每组新建一个右点连到这 `i` 个点。沿 `i` 递减选完所有右点是最高度启发式的一种合法破平局方式：进入第 `i` 层时，每个左点在剩余各层至多各有一条边，度数至多 `i`。一共选了 `1+1+1+2+3+6=14` 点；选左侧六点就够，且六条单点组的边互不接触，最优正是 6。这里失败的是最高度策略，不是取极大匹配两端的算法。
- **换一种方法生成度量环（35.2-3）**。把环外离环最近的点 `u` 插在环上最近点 `v` 之后，设 `v` 的原后继是 `w`。新增成本 `c(v,u)+c(u,w)−c(v,w) ≤ 2c(v,u)`。每轮选的 `vu` 又正是跨越「已访问 / 未访问」的最轻边，所有这些边组成 Prim 的一棵最小生成树；把各轮增量相加，仍得 `2c(T)`。不要把这个**对当前环选最近点**的规则换成「只找上一个点的最近邻」。
- **同一枚硬币还能说明什么（35.4-2、35.4-3）？** 对非空子句，不限制长度时至少有一个文字以 `1/2` 概率为真，故随机赋值对 MAX-CNF 有期望 2-近似。对无向无自环图，每个顶点独立抛硬币决定分到哪一侧，一条边两端异侧的概率为 `1/2`；故期望割大小为边数的一半，至少是最大割的一半。这两个推广都只对单个子句或单条边算概率，再用期望的线性性。

对照练习：[连接所有点的最小费用](https://leetcode.cn/problems/min-cost-to-connect-all-points/) 精确求的是生成树，不是旅行商环；[最小的必要团队](https://leetcode.cn/problems/smallest-sufficient-team/) 可以利用技能数小做精确状态压缩；[分割等和子集](https://leetcode.cn/problems/partition-equal-subset-sum/) 与 [最后一块石头的重量 II](https://leetcode.cn/problems/last-stone-weight-ii/) 适合比较按容量的精确 DP 和按相对误差修剪；[完成所有工作的最短时间](https://leetcode.cn/problems/find-minimum-time-to-finish-all-jobs/) 可用最长作业、平均负载给精确搜索提供下界。

读完一项近似保证，可以用三个问题复述它：**输出为什么可行？和未知最优值比较的证据是什么？去掉哪个假设，这个证据会失效？** 匹配不共端点、短路需要三角不等式、子句内变量独立、LP 边约束以及修剪保留较小实值，分别回答了本章不同问题里的这三个追问。

**出处与延伸阅读。** CLRS 第四版第 35 章，印刷页 1104–1136；其中图 35.1–35.3 给出本章前三个实例，p.1128 给出装车的四轮列表。章末注记将子集和修剪法与 Ibarra–Kim 的背包近似相联系，将加权顶点覆盖的舍入归于 Hochbaum。要进一步区分这里的确定性舍入与把 LP 变量当概率的**随机舍入**，可读 Vazirani 的 *Approximation Algorithms* 或 Williamson 与 Shmoys 的 *The Design of Approximation Algorithms*。
