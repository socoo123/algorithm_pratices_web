# 第十九章：不相交集合的数据结构

把十台机器接上线。每接一根线，都想知道任意两台机器之间是否已经连通。重新搜索整张图当然可行，但昨天已经连通的机器，今天只会连上更多机器，不会彼此分开。能不能把昨天的结论留下来？

**并查集**（disjoint sets，或 union-find）保存的不是路径，而是划分：每个元素恰好属于一个集合，两个集合要么相同，要么没有公共成员。链表和森林的区别在于**什么时候付出认领成员的代价**：链表在合并时逐个改成员的归属，森林只连接两个根，把找代表的工作留给查询。本章用第 16 章的摊还分析比较这两种选择。

## 19.1 三个操作：比较代表，而不是比较集合中的所有成员

每个集合选其中一个成员作**代表**。只要集合不变，两次查询必须得到同一个代表；合并后，代表可能变。代表不必是最小元素。如果应用需要报告组内最小值，可以在代表处另存一个最小值，不必牺牲合并策略来强求谁当代表。

| 操作 | 输入与承诺 |
|---|---|
| `MAKE-SET(x)` | `x` 尚未属于任何集合。创建单元素集合 `{x}`，代表就是 `x`。 |
| `FIND-SET(x)` | 给已存在的成员 `x`，返回它所在集合的代表。两个成员同集，当且仅当代表相同。 |
| `UNION(x, y)` | 书中假定 `x、y` 属于不同集合。用它们的并集取代这两个集合；参数不必是代表。 |

全章令 `n` 为 `MAKE-SET` 次数，`m` 为三种操作的总次数。书中先做 `n` 次建集，因此 `m ≥ n`；`n ≥ 1` 时，成功合并最多 `n−1` 次，因为每成功一次，集合数就少一个。实际接口常允许尝试合并已同集的元素并返回 `false`，这样的**尝试次数**不受 `n−1` 限制。

### 连通分量：处理了多少条边，就回答关于哪些边的问题

```text
CONNECTED-COMPONENTS(G)
    for each vertex v in G.V
        MAKE-SET(v)
    for each undirected edge (u, v) in G.E
        if FIND-SET(u) ≠ FIND-SET(v)
            UNION(u, v)

SAME-COMPONENT(u, v)
    return FIND-SET(u) == FIND-SET(v)
```

![十个顶点分成四个连通分量；虚线 b—c 的两端已经有路径 b—a—c](/clrs/figures/19-components.svg)

图 19-A　按下表顺序读入无向边，虚线 `b—c` 最后加入。它是图中的真边，但不需要为它合并集合。孤立点 `j` 自成分量。

| 新处理的边 | 处理后的划分（每个花括号是一个集合） | 分量数 |
|---|---|---:|
| 无 | `{a} {b} {c} {d} {e} {f} {g} {h} {i} {j}` | 10 |
| `(b,d)` | `{a} {b,d} {c} {e} {f} {g} {h} {i} {j}` | 9 |
| `(e,f)` | `{a} {b,d} {c} {e,f} {g} {h} {i} {j}` | 8 |
| `(a,c)` | `{a,c} {b,d} {e,f} {g} {h} {i} {j}` | 7 |
| `(h,i)` | `{a,c} {b,d} {e,f} {g} {h,i} {j}` | 6 |
| `(a,b)` | `{a,b,c,d} {e,f} {g} {h,i} {j}` | 5 |
| `(f,g)` | `{a,b,c,d} {e,f,g} {h,i} {j}` | 4 |
| `(b,c)` | `{a,b,c,d} {e,f,g} {h,i} {j}` | 4 |

**不变式**：处理完任意前缀后，当前集合恰好是“只含已读边”的图的连通分量。开始时每个顶点只能到自己。新边两端若同集，已有路径；若不同集，这条边恰好接通这两个分量，其他分量不变。归纳到最后一行，`SAME-COMPONENT(a,d)` 为真，`SAME-COMPONENT(a,j)` 为假。这也解释了为什么不能拿并查集还原一条实际路径：它只保证分组正确，没有保存走的是哪几条边。

若边集不变，一次 DFS 或 BFS 用邻接表在 `Θ(|V| + |E|)` 时间内就能标记分量。并查集适合**增量连通性**：边陆续加入，查询穿插其间。普通并查集不能直接撤掉一条边，因为它不知道删后是否还有别的路。第 21 章的 Kruskal 算法利用的正是“只加边”。

## 19.2 链表：查找只跳两次，合并要改谁的回指？

每个集合对象存 `head、tail`；每个成员存 `next` 和指向集合对象的 `owner`。从成员 `g` 出发，`g.owner.head` 就是代表，不必从链头搜索。新建单成员链和查找代表都是 `Θ(1)`。

书中图 19.2 的两条链是 `S₁: f → g → d` 和 `S₂: c → h → e → b`。按**朴素规则**“把第二个参数所在链接到第一个参数所在链尾”，`UNION(g,e)` 会把 `d.next` 改成 `c`，新代表是 `f`。接链只要常数时间，但 `c、h、e、b` 的 `owner` 必须全改为 `S₁`，否则它们查到的还是旧代表 `c`。一次合并的实际时间是 `Θ(1 + 被接来的链长)`。

**坏序列可以有多坏？** 建 `n` 个单元素集合，依次做 `UNION(x₂,x₁)、UNION(x₃,x₂)、…、UNION(xₙ,xₙ₋₁)`。第 `i` 次都是把已有的长链搬到刚创建的单元素后面，改 `i` 个回指。仅 `2n−1` 次操作，就改了 `1 + 2 + … + (n−1) = n(n−1)/2` 个回指，总时间 `Θ(n²)`。尾指针再快也省不掉这部分。

### 加权合并：不是把指针写得更快，而是让同一个指针少被写

在集合对象里再存 `size`。不管两个参数次序如何，总把**短链接到长链尾**；等长可任选，这里的链表代码保留第一个参数所在的链。对刚才完全相同的 `UNION(g,e)`，结果反过来了：

![长链的四个 owner 仍是 S₂；b.next 接到 f 后，只有短链 f、g、d 的 owner 由 S₁ 改为 S₂](/clrs/figures/19-list-merge.svg)

图 19-B　格内是成员及其 `owner`，格间箭头是 `next`。保留长链的集合对象 `S₂`：`b.next = f`，`tail = d`，`size = 7`；只改 `f、g、d` 三个回指。查询 `g` 原先返回 `f`，现在返回 `c`。

下面的 Python 把每个成员当作一个长期有效的句柄；调用者只持有成员，不缓存易失效的集合对象。`merge_lists` 额外返回本次改了多少个成员的 `owner`，便于和图逐格对照。

```python
class Group:
    def __init__(self, first):
        self.head = self.tail = first
        self.size = 1


class Member:
    def __init__(self, value):          # MAKE-SET
        self.value = value
        self.next = None
        self.owner = Group(self)


def list_find(x):
    return x.owner.head


def merge_lists(x, y):
    keep, move = x.owner, y.owner
    if keep is move:
        return 0
    if keep.size < move.size:
        keep, move = move, keep
    keep.tail.next = move.head
    keep.tail = move.tail
    keep.size += move.size
    node = move.head                     # 只从被移动的那条链的头出发
    while node is not None:
        node.owner = keep
        node = node.next
    return move.size


if __name__ == "__main__":
    members = {v: Member(v) for v in "fgdcheb"}
    for x, y in ["fg", "gd", "ch", "he", "eb"]:
        merge_lists(members[x], members[y])
    print(list_find(members["g"]).value)               # f
    print(merge_lists(members["g"], members["e"]))     # 3
    print(list_find(members["g"]).value)               # c
```

**定理 19.1 的计账对象是成员，不是合并次数。** 盯住某个成员 `x`。只有它在被搬的链上，它的回指才会改；若原链长 `s`，另一条至少长 `s`，新链至少长 `2s`。因此改了 `t` 次以后，所在集合至少有 `2ᵗ` 个成员；总共只有 `n` 个，故 `t ≤ ⌊lg n⌋`（`lg` 是以 2 为底的对数）。所有成员合计改 `O(n lg n)` 次，另加每个操作的常数开销，**总时间 `O(m + n lg n)`**。上面的坏序列现在每次只搬一个成员，总时间变为 `Θ(n)`。但若最后两链都长 `n/2`，那**一次**合并仍要 `Θ(n)`。

## 19.3 不相交集合森林：合并根，压缩查找路径

这次不为每个成员保存直达代表的回指。一个集合是一棵有根树，`x.p` 指向父结点；根的父亲是自己，根就是代表。`MAKE-SET` 创建自指的根；`FIND-SET` 顺父指针爬到根；`UNION` 要先找两个根，再让一个根指向另一个。**常数时间的是已知两个不同根后的 `LINK`，不是无条件的 `UNION`。** 随意挂根可能造出长 `n−1` 的链，查一次最底层就要走遍全树。

### 按秩合并：什么时候才值得增加高度上界？

每个结点的 `rank`（秩）初始为 0，是其子树高度的**上界**，高度按边数计。两个根的秩为 `r < s` 时，把前者挂在后者下；被接来的分支最多高 `r+1 ≤ s`，无须改秩。两个根同秩 `r` 时，才把胜出根的秩加到 `r+1`。书中的 `LINK` 在平局时选第二个根；下面的森林图和两份森林程序都用此约定。不要比较参数本身的秩，参数可能只是两个叶子。

### 路径压缩：查找可以改树形，但不能改代表

```text
MAKE-SET(x)
    x.p = x
    x.rank = 0

UNION(x, y)                         // 书中要求原属不同集合
    LINK(FIND-SET(x), FIND-SET(y))

LINK(x, y)                          // x、y 是不同的根
    if x.rank > y.rank
        y.p = x
    else
        x.p = y
        if x.rank == y.rank
            y.rank = y.rank + 1

FIND-SET(x)
    if x ≠ x.p
        x.p = FIND-SET(x.p)
    return x.p
```

递归上行时只是找根，返回时才把原路径上的结点逐一挂到根下。改指的是同一棵树中已有的祖先，不可能把两个集合混起来；根没有更换，也不会产生环。不在路径上的结点不改父指针。压缩不必、也不应重算任何秩。

回到 19.1 的边序列。先处理 `(b,d)` 和 `(a,c)`，有 `b → d`、`a → c`，两个根 `d、c` 的秩都是 1。处理 `(a,b)` 时比较的是根 `c、d`：平局让 `c → d`，`d` 的秩升到 2。反过来看 `(f,g)`：`f` 先前接收了 `e`，秩为 1，单点 `g` 秩为 0，所以 `g → f`，两个秩都不变。最后一条 `(b,c)` 查询的是 `b` 和 `c`，两者都已直接指向 `d`，**没有查过此时的 `a`**。这时才执行 `FIND-SET(a)`：

[播放：跟着 a 上行，再看哪条父边重接](#path-compression) · [直接看录屏（MP4）](media/19-path-compression.mp4)

<!-- clrs-demo:path-compression -->

![查询前 a 经 c 到达 d；查询后 a 直接指向 d，b 和 c 的父指针不变](/clrs/figures/19-path-compression.svg)

图 19-C　只画 `{a,b,c,d}`。实线是查找前的父指针，虚线是返回到 `a` 时换上的新父指针；两者并非同时生效。

1. **上行不写。** 从 `a` 读出 `c`，再从 `c` 读出 `d`。这一路 `a.p` 仍是 `c`。`b` 不在调用路径上。
2. **认出根再返回。** `d.p = d`，返回代表 `d`。回到 `c` 时，`c.p` 原本就是 `d`，父边不变。
3. **只换一条父边。** 回到 `a` 才把 `a.p` 从 `c` 换成 `d`。`c` 的高度由 1 降到 0，`d` 的高度由 2 降到 1；两者的秩仍分别为 1、2。

<!-- /clrs-demo -->

**为何一次查找最多也只走对数层？** 秩为 `r` 的根第一次取得这个秩时，集合至少有 `2ʳ` 个成员：秩 0 从一个成员起步，升一级要合并两棵同秩的树，规模至少翻倍。结点一旦不再是根，其秩冻结；路径压缩可能让它现在的子树变小，却不能改变它当初升秩的事实。因此任一结点的秩不超过 `⌊lg n⌋`。沿每条非自环父边，秩严格递增；压缩跳向更高的祖先也保持这一点。高度至多 `⌊lg n⌋`，但这只是**单次最坏上界**，还没用上“同一条长路不会一直那么长”。

| 森林的策略 | 一段操作最坏要多久？ |
|---|---|
| 仅按秩 | `O(m lg n)`，可达此阶。取 `n = 2ᵏ`，反复合并等秩树构成高 `k` 的树，再对同一最深叶做 `n` 次查询；不压缩就每次都走 `k` 步。 |
| 仅路径压缩 | 书中给出的最坏界是 `Θ(n + f · (1 + log_b n))`，其中 `b = 2 + f/n`，`f` 是找根操作数（把合并展开成找根与挂根来计）。这里对数的**底**也随查询密度变化；没有秩约束时第一次查找甚至可以走完整条链。 |
| 按秩且压缩 | `m` 次操作合计 `O(m α(n))`。先用等秩合并造高 `lg n` 的树，第一次查最深叶仍可花 `Θ(lg n)`；定理说的是整段的摊还界。 |

## ★19.4 为什么摊还界里出现反阿克曼函数？

### 先看阈值，不必计算天文数字

给定非负整数 `j、k`，令 `A₀(j) = j+1`。用 `F⁽ⁱ⁾(j)` 表示把函数 `F` 连用 `i` 次，零次就是 `j`；这不是乘方。`k ≥ 1` 时，`Aₖ(j) = Aₖ₋₁⁽ʲ⁺¹⁾(j)`：从 `j` 出发，把低一层的函数反复用 `j+1` 次。因此 `A₁(j) = 2j+1`；继续迭代时每做一次 `A₁` 都使“当前值加 1”翻倍，得到 `A₂(j) = 2^(j+1) · (j+1) − 1`。

| 层数 `k` | 阈值 `Aₖ(1)` | 首次由这一层覆盖的 `n` |
|---:|---|---|
| 0 | 2 | `0..2` |
| 1 | 3 | `3` |
| 2 | 7 | `4..7` |
| 3 | `A₂(A₂(1)) = A₂(7) = 2047` | `8..2047` |
| 4 | `A₃(2047)`，远大于 `10⁸⁰` | `2048..A₄(1)` |

`α(n) = min{k : Aₖ(1) ≥ n}` 问的是：**第几层的阈值第一次盖住 `n`？** 十个顶点时答案是 3，不是 4；即使有 `10⁸⁰` 个元素也只到 4。数学上 `α` 没有固定上界，但增长极慢。教科书的渐近写法 `O(m α(n))` 针对增长的 `n`；若希望连 `α(1) = α(2) = 0` 的常数规模也逐字覆盖，可写 `O(m (1+α(n)))`。算法本身**从不计算** `A` 或 `α`。

### 势能记在哪？记在“沿父指针已经跨过多少秩门槛”上

固定整段序列的 `n`。把一次 `UNION` 展成两次 `FIND-SET`、一次 `LINK`，操作总数至多变为原来的三倍。现在分别给建集、挂根和找根计费。依第 16 章，摊还代价等于实际代价加上总势能的变化；从空森林的势能 0 起步，只要势能非负，所有摊还代价的和就足以支付所有实际工作。

设 `x` 是**非根、正秩**结点，它的秩 `r` 已冻结，父亲的秩 `p` 只能越来越大。秩差的大小不能只用一个整数的绝对差来衡量：我们要区分“跨了一层门槛”和“还在同层但向前了一步”。

- `level(x)` 取满足 `Aₖ(r) ≤ p` 的最大 `k`。第 0 层一定过得去，因为 `p ≥ r+1 = A₀(r)`。令 `t = α(n)`，那么 `p < n ≤ Aₜ(1) ≤ Aₜ(r)`，第 `t` 层一定过不去。所以 `0 ≤ level(x) < α(n)`。
- 在选定的层 `k = level(x)`，`iter(x)` 是满足 `Aₖ⁽ⁱ⁾(r) ≤ p` 的最大 `i`。至少能用一次；若能用 `r+1` 次，就已经达到下一层 `Aₖ₊₁(r)` 了。所以 `1 ≤ iter(x) ≤ r`。

对根或秩 0 结点，令势能 `φ(x) = α(n) · rank(x)`；对其余结点，令 **`φ(x) = (α(n) − level(x)) · r − iter(x)`**。总势能是各结点之和。上面两个范围保证 `0 ≤ φ(x) ≤ α(n) · r`。对于同一个非根，父秩增大，`level` 不会下降；如果层不变，`iter` 也不会下降。层内前进一步使势能至少降 1；升层时第一项至少少 `r`，即使 `iter` 重置，最多抵消 `r−1`，仍净降至少 1。这里说的是**同一结点随时间**的变化，不是假设从叶到根所见的 `level` 递增。

例如，用 8 个元素造出根秩为 3 的树。若一个秩 1 结点原来指向秩 2 的父亲，那么 `A₀(1) = 2` 够得着、`A₁(1) = 3` 还够不着，`level = 0`。一旦压缩到秩 3 的根，`level` 升到 1。两次 `iter` 都只能是 1；`α(8) = 3`，这个结点的势能恰好从 `(3−0)·1−1 = 2` 降到 `(3−1)·1−1 = 1`。

1. **`MAKE-SET`**：新根秩 0，势能增加 0，实际和摊还代价都为 `O(1)`。
2. **`LINK`**：实际只比较秩、改指针，至多加一次秩。落败根变非根，势能不增；已有非根也不会增势。只有胜出根可能因等秩合并而长一秩，最多储入 `α(n)`，故摊还 `O(α(n))`（以下略去常数规模）。
3. **`FIND-SET`**：设沿途有 `s` 个结点。先不指望三类结点付款：根、可能秩为 0 的起点，以及每个 `level` 在这条路径上**最后**出现的那个正秩非根。这样的例外最多 `α(n)+2` 个。其余结点 `x` 上方都还有同层非根 `y`；压缩到根后，`x` 的父秩至少达到 `y` 原父亲的秩。为什么这意味着进步？设旧层为 `k`、旧迭代数为 `i`。`y` 自身的秩至少是 `x` 原父亲的秩，而 `y` 原父亲至少跨过 `Aₖ(rank(y))`；故新父秩至少能容纳从 `r` 连用 `Aₖ` **`i+1` 次**。于是 `x` 要么升层，要么在原层多走一步，势能至少降 1。

这样，一次长查找虽然真的要访问 `s` 个结点，却有至少 `max(0, s−α(n)−2)` 个结点能各付一次访问费；其他结点的势能也没有增加。把势能单位统一放大为一次访问的常数成本，没付掉的只剩 `O(α(n))`。求和并把 `LINK` 还原成 `UNION`，得到**定理 19.14：先建 `n` 个单元素集合，按秩合并并做完整路径压缩，任意 `m` 次操作总时间 `O(m α(n))`**。这不是随机输入的期望值，不是单次最坏时间，也不是说每个序列都一定比线性慢。

## Java 与 Python：相同的七条边，再用同一接口筛最小生成树的边

下面的数组下标是 `[0,n)`，图 19-A 中 `a..j` 对应 `0..9`。构造器一次完成 `n` 次建集。`union` 接受任意两个合法下标：只有两个根不同才挂根、减分量数并返回真；返回假时，两次找根仍可能顺手压缩路径。这个返回值同时适合连通分量计数和 Kruskal 的环检测，调用前不必再找根。

```java
import java.util.*;

public class DisjointSet {
    private final int[] parent, rank;
    private int count;

    public DisjointSet(int n) {
        parent = new int[n];
        rank = new int[n];
        for (int i = 0; i < n; i++) parent[i] = i;
        count = n;
    }

    public int findSet(int x) {
        if (parent[x] != x) parent[x] = findSet(parent[x]);
        return parent[x];
    }

    public boolean union(int x, int y) {
        int a = findSet(x), b = findSet(y);
        if (a == b) return false;
        if (rank[a] > rank[b]) {
            parent[b] = a;
        } else {
            parent[a] = b;                 // 等秩时第二个根胜出
            if (rank[a] == rank[b]) rank[b]++;
        }
        count--;
        return true;
    }

    public boolean sameComponent(int x, int y) {
        return findSet(x) == findSet(y);
    }

    public int count() { return count; }

    public static void main(String[] args) {
        int[][] edges = {{1,3}, {4,5}, {0,2}, {7,8}, {0,1}, {5,6}, {1,2}};
        DisjointSet sets = new DisjointSet(10);
        for (int[] e : edges) sets.union(e[0], e[1]);
        Map<Integer, StringBuilder> groups = new LinkedHashMap<>();
        for (int v = 0; v < 10; v++) {
            StringBuilder group = groups.computeIfAbsent(sets.findSet(v), k -> new StringBuilder());
            if (group.length() > 0) group.append(',');
            group.append((char) ('a' + v));
        }
        System.out.println("连通分量数 = " + sets.count());
        System.out.println(String.join(" | ", groups.values()));

        int[][] weighted = {{0,1,10}, {0,2,6}, {0,3,5}, {1,3,15}, {2,3,4}};
        Arrays.sort(weighted, Comparator.comparingInt(e -> e[2]));
        DisjointSet mst = new DisjointSet(4);
        int weight = 0;
        for (int[] e : weighted) {
            if (mst.union(e[0], e[1])) weight += e[2];
            if (mst.count() == 1) break;
        }
        System.out.println("MST weight = " + weight);
    }
}
```

Python 版把书上的两趟递归改为两趟循环。第二趟务必**先存旧父亲再改指针**，否则更新 `x` 时直接跳到了根，路径中间的结点还没有压缩。

```python
class DisjointSet:
    def __init__(self, n):
        self.parent = list(range(n))
        self.rank = [0] * n
        self.count = n

    def find_set(self, x):
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while x != root:
            old_parent = self.parent[x]
            self.parent[x] = root
            x = old_parent
        return root

    def union(self, x, y):
        a, b = self.find_set(x), self.find_set(y)
        if a == b:
            return False
        if self.rank[a] > self.rank[b]:
            self.parent[b] = a
        else:
            self.parent[a] = b
            if self.rank[a] == self.rank[b]:
                self.rank[b] += 1
        self.count -= 1
        return True

    def same_component(self, x, y):
        return self.find_set(x) == self.find_set(y)


if __name__ == "__main__":
    edges = [(1,3), (4,5), (0,2), (7,8), (0,1), (5,6), (1,2)]
    sets = DisjointSet(10)
    for u, v in edges:
        sets.union(u, v)
    groups = {}
    for v in range(10):
        groups.setdefault(sets.find_set(v), []).append(chr(ord("a") + v))
    print("连通分量数 =", sets.count)
    print(" | ".join(",".join(group) for group in groups.values()))

    weighted = [(0,1,10), (0,2,6), (0,3,5), (1,3,15), (2,3,4)]
    mst, weight = DisjointSet(4), 0
    for u, v, w in sorted(weighted, key=lambda e: e[2]):
        if mst.union(u, v):
            weight += w
        if mst.count == 1:
            break
    print("MST weight =", weight)
```

两份森林程序的输出：

```text
连通分量数 = 4
a,b,c,d | e,f,g | h,i | j
MST weight = 19
```

第一行只数成功挂根的次数：`10−6 = 4`。第二行的枚举需要再扫一遍所有成员，普通 `FIND-SET` 不会返回成员列表。第三行按权重处理：收下 `(2,3,4)`、`(0,3,5)`，此时 `0、2` 已连通，跳过权 6；再收 `(0,1,10)`，四点连通，权和 `4+5+10 = 19`，无需处理权 15。排序成本另计。两种并查集表示都用 `Θ(n)` 存储；森林版递归查找另用至多 `O(lg n)` 调用栈，迭代版用 `O(1)` 辅助空间。

## 习题中的几个检验点

- **19.1-1、19.1-3（计数口径）**：十一条边 `di、fk、gi、bg、ah、ij、dk、bj、df、gj、ae` 依次到达时，`bj、df、gj` 已在同一分量内；最后为 `{a,e,h}、{b,d,f,g,i,j,k}、{c}`。一般地，`CONNECTED-COMPONENTS` 的条件判断直接调用 `FIND-SET` 恰 `2|E|` 次；若最终有 `k` 个分量，`UNION` 恰 `|V|−k` 次。这不含森林实现的每次 `UNION` **内部**另做的两次找根。
- **19.2-2、19.2-4（平局与倍增）**：链表等长时保留第一个参数所在链。16 个元素先将相邻两两合并，再将相邻的两对合并；最后做 `UNION(x₁,x₅)`、`UNION(x₁₁,x₁₃)`、`UNION(x₁,x₁₀)`。得到 `x₁ → … → x₁₆`，查询 `x₂、x₉` 都返回 `x₁`。而朴素法的坏序列若改用加权合并，`n = 100` 时只改 99 个回指，并非所有序列都需 `n lg n` 次改写。
- **19.3-2、19.3-3、19.4-2、19.4-3（高度与秩）**：两趟迭代查找见 Python；只按秩合并的重复深查询见 19.3。秩只有 `0..⌊lg n⌋` 这些取值，编码一个秩所需的位数为 `⌈lg(⌊lg n⌋+1)⌉`（随 `n` 增长为 `Θ(lg lg n)`），不是存一个父下标所需的 `Θ(lg n)` 位。

### 三道章末思考题：代表不等于业务上要返回的答案

1. **19-1 离线最小值。** 序列 `4,8,E,3,E,9,2,6,E,E,E,1,7,E,5` 中，`E` 取出当前最小值，答案依次为 `4,3,2,6,8,1`。已知全部操作时，按 `q` 次 `E` 切成 `q+1` 个插入段，最后一段是哨兵。按键从小到大扫描，键所在段之后的第一个未填 `E` 就该取走它；若查到哨兵，该键不会被取走。填好第 `j` 个槽就把其所在组与右邻组合并。为每个根另记“下一可用槽”，不要把任意选出的并查集根当槽号。书中键为 `1..n`，可以用键下标记录其插入段，不必排序；共用 `O((n+q)(1+α(q+1)))` 时间。
2. **19-2 深度确定。** `GRAFT(r,v)` 规定把**原树**的根 `r` 接为 `v` 的孩子，原树中的深度整体增加 `depth(v)+1`；但为了按秩合并，**并查集**里的根可能朝反方向挂。给非根存相对并查集父结点的深度差，给根存自身在原树的深度；沿路径把这些数（包括根的数）相加，才是答案。压缩时把跳过的差值累加，挂根时先算出新老两根各自应有的深度，再令孩子的差等于二者之差。这样无需改整棵原树，摊还界不变。这是带权并查集的思路，和 19.2 “按链长选方向”的加权合并不是一回事。
3. **19-3 Tarjan 离线最近公共祖先。** DFS 进入 `u` 时单独建集，并在根上记 `ancestor = u`。每当一个孩子的整棵子树返回，就把它并入 `u` 的组，**在合并后的根**重设 `ancestor = u`。所有孩子返回后把 `u` 标黑；对预先挂在 `u` 上的查询 `{u,v}`，若 `v` 也黑了，`FIND-SET(v).ancestor` 正是两条路径会合的那个已访问祖先。`n` 个结点、`q` 对查询，用按端点组织的查询表，总时间 `O((n+q)(1+α(n)))`。

**章末注记。** 本章证明的是单参数函数 `α(n)` 给出的上界；早期 Hopcroft–Ullman 得到 `O(m lg* n)`，Tarjan 的更精细分析则使用与 `m、n` 都有关的反阿克曼函数。Fredman–Saks 等下界结论针对规定的计算模型与**最坏操作序列的总访问量**，不是说一次操作必须访问这么多个字。某些限制了合并方式的应用还有线性总时间算法，不与这个最坏界矛盾。可对读 CLRS 第四版第 520–545 页，以及 Tarjan 1975 年发表于 *JACM* 的论文 *Efficiency of a Good But Not Linear Set Union Algorithm*。

## 用题目检验

| 练习 | 先问自己 |
|---|---|
| [547. 省份数量](https://leetcode.cn/problems/number-of-provinces/)、[200. 岛屿数量](https://leetcode.cn/problems/number-of-islands/) | 成功合并时才减计数；在网格中，谁有资格先算作一个分量？ |
| [684. 冗余连接](https://leetcode.cn/problems/redundant-connection/)、[1319. 连通网络的操作次数](https://leetcode.cn/problems/number-of-operations-to-make-network-connected/) | 哪些边不减少分量数？什么时候有足够的线连通所有分量？ |
| [721. 账户合并](https://leetcode.cn/problems/accounts-merge/)、[952. 按公因数计算最大组件大小](https://leetcode.cn/problems/largest-component-size-by-common-factor/) | 用同一邮箱或质因子找到上一次出现的成员，是否就足以合并？ |
| [990. 等式方程的可满足性](https://leetcode.cn/problems/satisfiability-of-equality-equations/)、[1202. 交换字符串中的元素](https://leetcode.cn/problems/smallest-string-with-swaps/) | 先找出所有等价类，再检查不等式或处理组内排序，为什么不能只看眼前的一对？ |
| [399. 除法求值](https://leetcode.cn/problems/evaluate-division/)、[803. 打砖块](https://leetcode.cn/problems/bricks-falling-when-hit/) | 压缩带比值的边时如何保留乘积？若只会合并，能否把已知删除操作倒过来处理？ |
| [1579. 保证图可完全遍历的最优移除边数](https://leetcode.cn/problems/remove-max-number-of-edges-to-keep-graph-fully-traversable/)、[765. 情侣牵手](https://leetcode.cn/problems/couples-holding-hands/) | 前者为何先处理共享边？后者把每对情侣看成一个点后，一个含 `k` 对的分量为何需要 `k−1` 次交换？ |
