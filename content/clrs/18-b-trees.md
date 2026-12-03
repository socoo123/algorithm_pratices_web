# 第十八章：B 树

查十亿个有序键，为什么有时只读两页就够了？在内存里，比较几个键很便宜；如果每个键都在另一个磁盘块里，沿指针找下一个键反而最贵。B 树保留了二叉搜索树的区间次序，但把许多分隔键装进**同一页**。一次读页就在许多区间中选出一个，只为选中的区间再读一页。

## 先把一次访问算清楚

以书中的机械硬盘为例，磁头要移到磁道，再等目标块转到磁头下。7200 RPM 转一圈约 8.33 ms，远长于约 50 ns 的一次内存访问；SSD 没有这两种机械等待，但也按块传输。磁盘不为一个键单独传输几个字节，通常一读就是一整块（书中举例为 512–4096 字节）。因此以下分算**块读写次数**和**页内 CPU 工作量**，而不是把读一个键和读一个块混为一谈。

把一个节点做成一页，每个内部节点有 `q` 个键就能有 `q+1` 个孩子。CLRS 图 18.3 的每页都有 1000 个键：根 1 页、第二层 1001 页、叶层 `1001²` 页，共 `1000 × (1 + 1001 + 1001²) = 1,003,003,000` 个键。根常驻内存，访问叶子也只需再读两页。**这是一个给定装载量的例子**，不是说任意十亿键的 B 树都只有这么高。

书中的磁盘模型有三个约定：

- 页不在内存时先 `DISK-READ(x)`；已在内存时再读不产生 I/O。传给子过程的节点已就绪，根不用读。
- 只有改过的页才要 `DISK-WRITE(x)`，**根改过也要写**。`ALLOCATE-NODE()` 分配新页，没有旧内容需要读。已经不用的页可以从内存中淘汰，不要求整棵树驻留。
- 本章的键可以带记录，或带指向记录的指针；分裂、借键、合并时它随键一起走。下面只写键。B+ 树的不同之处是内部页只存分隔键和孩子指针，记录全在叶页；常把相邻叶页连起来以便范围扫描。不要用 B+ 树的「内部键只是副本」来推演本章的分裂。

## 18.1 定义：先数键，再数孩子

固定一个整数**最小度数** `t ≥ 2`，从建树到最后都不变。节点 `x` 的 `x.n` 是**实际键数**，不是容量；书中键占 `key[1..x.n]`，非降序排列，`x.leaf` 表示是否为叶子。内部节点的 `x.n+1` 个孩子交错在键的两边：第一个孩子中的键不大于第一个分隔键，最后一个孩子中的键不小于最后一个分隔键，中间孩子的键介于相邻两键之间。下文实现存互异键，因此实际区间边界为严格不等。**所有叶子深度相同**，根深度为 0，叶深度就是树高 `h`（边数）。

| 节点 | 键数（含两端） | 孩子数 |
|---|---|---|
| 根是叶子 | 空树 0；非空时 `1..2t−1` | 0 |
| 根是内部节点 | `1..2t−1` | `2..2t`，恰为键数加 1 |
| 非根叶子 | `t−1..2t−1` | 0 |
| 非根内部节点 | `t−1..2t−1` | `t..2t`，恰为键数加 1 |

**满**一律指 `2t−1` 个键，叶子不例外。根例外的是**下界**，不是上界。删除过程中可以有一个只有一个孩子的临时空根，但这不是一次操作结束后的合法内部根。书中让所有节点共用同一个 `t`；习题 18.2-5 才另行讨论叶子省去孩子指针后怎样利用多出的空间。

为什么不能取 `t=1`？这样非根页也可零键，内部页可以只有一个孩子，无法靠最小分支数限制树高；分裂一个满页时还会得到两个空页。B* 树把内部页的最低装载比例提高到约三分之二，是另一个变体，不用来解释这里的 `t−1`。

`t=2` 时内部节点有 2、3 或 4 个孩子，因而叫 **2-3-4 树**。把红黑树的黑节点与它的红孩子合在一页，红节点不能连续，合并后的页就有 1–3 个键；黑高相等保证所有叶子同深。反过来，从一幅 B 树图不一定能唯一推回 `t`：CLRS 图 18.1 的根只有 `M`，所有非根页有 2 或 3 个键，故 `t=2` 和 `t=3` 都合法。查 `R` 时走 `M → [Q T X] → [R S]`，其他页无需读。

### 高度界为什么取决于最小度数？

固定高度，**尽量少装**才能得到最坏的高度上界。非空根至少 1 键；若 `h≥1`，深度 1 至少有 2 个节点，深度 `i≥1` 至少有 `2t^(i−1)` 个，每个至少 `t−1` 键。相加得到

`n ≥ 1 + 2(t−1) × (1 + t + … + t^(h−1)) = 2t^h − 1`。

所以对 `n≥1`，**定理 18.1：`h ≤ ⌊logₜ((n+1)/2)⌋`**；`h=0` 时下界就是 1。反过来，**尽量装满**时每层分支数为 `2t`，每页 `2t−1` 键，总容量为 `(2t)^(h+1) − 1`。例如 `t=3, h=2` 时，至少有 17 个键，最多 215 个键。这两种问题一问「最稀」，一问「最密」，不能拿最大容量证明高度上界。

## 18.2 基本操作：只沿选中的路径下降

### 搜索与建空树

在当前页找第一个不小于 `k` 的键。命中就返回**节点和槽位**；未命中时，这个槽位左边的孩子是唯一可能的去处。比所有键都大时，循环停在 `i=x.n+1`：没有这个键，却有这个最右孩子。若当前是叶子，直接返回 `NIL`。以下伪代码用书中从 1 开始的下标。

```text
B-TREE-SEARCH(x, k)
1  i = 1
2  while i ≤ x.n and k > x.keyᵢ
3      i = i + 1
4  if i ≤ x.n and k == x.keyᵢ
5      return (x, i)            // 找到：节点 + 下标
6  elseif x.leaf
7      return NIL               // 到达叶子，未找到
8  else DISK-READ(x.cᵢ)
9      return B-TREE-SEARCH(x.cᵢ, k)
```

![查 R：常驻根 P 不读盘；沿两条粗虚线，依次读内部页 T X 和叶页 Q R S](/clrs/figures/18-search-pages.svg)

图示用下文连续插入 `B、Q、L、F` 后的树，省略左子树的叶子。查 `R`：根 `P < R`，读右页 `[T X]`；`R < T`，读最左叶页 `[Q R S]`，命中第 2 槽。虚线表示实际路径：看过三个节点，却只需两次块读；在根命中则是零次块读。一般最多读 `h` 个块，线性扫描每页用 `O(t)` CPU。若在页内二分，页面数不变；当 `h≥1` 时每页 `O(lg t)` 次比较乘以 `O(logₜ n)` 层，换底后是 `O(lg n)`。单页树只在实际 `n` 个键上二分，同样不必扫描所有预留槽（习题 18.2-6）。

建空树不需要特殊的空指针。第一次插入可以像以后一样从根开始：

```text
B-TREE-CREATE(T)
    x = ALLOCATE-NODE()
    x.leaf = TRUE
    x.n = 0
    DISK-WRITE(x)
    T.root = x
```

在书中分配一页和设置页头各花 `O(1)` CPU；一次块写，无须块读。这不是把整页所有无效槽位逐个清零。

### 分裂：把中位键移上去，不在两页中复制它

`B-TREE-SPLIT-CHILD(x, i)` 的前提是**父页 `x` 非满、其第 `i` 个孩子 `y` 已满**，两者都在内存。`y` 有 `2t−1` 个键：原页保留 `1..t−1`，第 `t` 键上移到父页，新页接手 `t+1..2t−1`。如果是内部页，原有 `2t` 个孩子也必须按次序各分 `t` 个。

```text
B-TREE-SPLIT-CHILD(x, i)          // x 非满，x.cᵢ 是满孩子
1  y = x.cᵢ                        // 待分裂的满节点
2  z = ALLOCATE-NODE()             // z 拿走 y 的右半
3  z.leaf = y.leaf
4  z.n = t - 1
5  for j = 1 to t - 1
6      z.keyⱼ = y.keyⱼ₊ₜ           // z 获得 y 最大的 t-1 个键
7  if not y.leaf
8      for j = 1 to t
9          z.cⱼ = y.cⱼ₊ₜ           // …及对应的 t 个孩子
10 y.n = t - 1                     // y 只留左半
11 for j = x.n + 1 downto i + 1
12     x.cⱼ₊₁ = x.cⱼ               // x 的子指针右移，给 z 腾位
13 x.cᵢ₊₁ = z
14 for j = x.n downto i
15     x.keyⱼ₊₁ = x.keyⱼ           // x 的键右移
16 x.keyᵢ = y.keyₜ                 // y 的中位数键上移
17 x.n = x.n + 1
18 DISK-WRITE(y)
19 DISK-WRITE(z)
20 DISK-WRITE(x)
```

分裂不增减整棵树的键：`(t−1) + 1 + (t−1) = 2t−1`。两页正好达到非根下限，父页多一个键和一个孩子，原有子树的区间次序和深度不变。实现要先留住中位键，不能在截短数组后再从中读取。写回父、左、右三页，`O(1)` 次 I/O，搬动键和指针用 `Θ(t)` CPU。

原书图 18.5 取 `t=4`：`[P Q R S T U V]` 分为 `[P Q R]`、`[T U V]`，`S` 上移到父页原有的 `N` 与 `W` 之间；原来的八棵子树，前四棵跟左页，后四棵跟右页。下图换成贯穿本章的 `t=3` 例子，只画需要拆的叶页。

![最小度数 3：Q 在页外等待，先把满叶的第 3 键 T 提到 P 与 X 之间；分裂结束时两叶均只有两键](/clrs/figures/18-split-child.svg)

分裂本身并未插入 `Q`。先让 `T` 上移，再比较 `Q < T`，选择 `[R S]`，才得到 `[Q R S]`。父页的其他孩子均未改动。

### 插入：为什么每次都能找到一个非满父页？

**下降不变式：进入的节点非满。** 如果根满，就先分配一个临时空内部根，把原根挂作它的第一个孩子，再分裂原根。新根只含中位键，两半各有 `t−1` 键，所有叶深同时增加 1；只有根分裂会让树长高。图 18.6 的满根 `[A D F H L N P]` 就这样把 `H` 移进新根，左右分别保留 `[A D F]` 与 `[L N P]`。

```text
B-TREE-INSERT(T, k)
1  r = T.root
2  if r.n == 2t - 1               // 根满
3      s = B-TREE-SPLIT-ROOT(T)
4      B-TREE-INSERT-NONFULL(s, k)
5  else B-TREE-INSERT-NONFULL(r, k)

B-TREE-SPLIT-ROOT(T)
1  s = ALLOCATE-NODE()
2  s.leaf = FALSE
3  s.n = 0
4  s.c₁ = T.root
5  T.root = s
6  B-TREE-SPLIT-CHILD(s, 1)
7  return s
```

此后，若当前页是叶子，向右搬动比 `k` 大的键就有一个空槽；若是内部页，只检查将要进入的孩子，满则**先分后下**。父页由进入不变式保证有一个空槽接纳中位键；即使它因此变满也无妨，我们接下来要进的是非满孩子。未经过的满页不用拆。

```text
B-TREE-INSERT-NONFULL(x, k)
1  i = x.n
2  if x.leaf                              // 情况 1：叶子，直接插入
3      while i ≥ 1 and k < x.keyᵢ         // 比 k 大的键右移
4          x.keyᵢ₊₁ = x.keyᵢ
5          i = i - 1
6      x.keyᵢ₊₁ = k
7      x.n = x.n + 1
8      DISK-WRITE(x)
9  else while i ≥ 1 and k < x.keyᵢ        // 情况 2：内部节点，找下降的孩子
10         i = i - 1
11     i = i + 1
12     DISK-READ(x.cᵢ)
13     if x.cᵢ.n == 2t - 1                // 孩子是满的？先预分裂
14         B-TREE-SPLIT-CHILD(x, i)
15         if k > x.keyᵢ                  // 分裂后决定进哪一半
16             i = i + 1
17     B-TREE-INSERT-NONFULL(x.cᵢ, k)
```

分裂后若改走右孩子，不必再读一次新页，它刚在内存里建好。每层至多处理一次分裂，因而每层只需常数次块读写；叶内插入和分裂都最多搬 `O(t)` 个项目。尾递归可改为循环，所以书中的插入算法只需要常数个**正在处理的页**。

### 一组连续输入：`t=3`，从插入走到删除

一页最多 5 键，非根页至少 2 键。要从空树复现图 18.7(a)，依序插入 `A C G J K M N O P R S X Y Z T U V D E`。此时根 `[G M P X]` 下，从左到右是 `[A C D E]`、`[J K]`、`[N O]`、`[R S T U V]`、`[Y Z]`。继续插入四个键：

| 插入 | 下降前的动作 | 实际写入的叶页 |
|---|---|---|
| `B` | 左端 `[A C D E]` 非满，父页不动 | `[A B C D E]` |
| `Q` | `[R S T U V]` 满，`T` 上移，根成 `[G M P T X]` | `Q < T`，左半成 `[Q R S]` |
| `L` | 满根先分裂，新根 `[P]`，下一层 `[G M]`、`[T X]`；树高由 1 到 2 | `G < L < M`，得到 `[J K L]` |
| `F` | 左端满叶 `[A B C D E]` 分裂，`C` 上移，`[G M]` 变 `[C G M]` | `F > C`，右半成 `[D E F]` |

现在根为 `[P]`，左页 `[C G M]` 的四个孩子依次为 `[A B]`、`[D E F]`、`[J K L]`、`[N O]`；右页 `[T X]` 的三个孩子为 `[Q R S]`、`[U V]`、`[Y Z]`。这正是上面搜索图以及下面删除过程的起点。

## 18.3 删除：下降之前多带一个键

插入怕孩子太满，删除怕孩子太空。**递归进入的非根节点至少有 `t` 个键**，比结构本身要求的 `t−1` 多一个：这样它可以失去一键而无需让祖先再来补救。初次处理根不受这个加强条件约束。`B-TREE-DELETE(T, k)` 把查找和删除合在一起，原书给的是下面的分类而非完整伪代码。

| 在当前页看到了什么？ | 操作与下一步 |
|---|---|
| **1. 叶页** | 找到就移去该键、收紧数组；没找到则结束。 |
| **2a. 内部页含 `k`，左孩子至少 `t` 键** | 在左子树沿最右路径取出最大键（前驱），写回 `k` 的位置。沿途仍要保证下降条件。 |
| **2b. 内部页含 `k`，左孩子仅 `t−1` 键，右孩子至少 `t` 键** | 对称地在右子树沿最左路径取出最小键（后继），写回 `k` 的位置。 |
| **2c. 内部页含 `k`，两侧孩子均只有 `t−1` 键** | 两页连同父键 `k` 合并为 `2t−1` 键，从合并页继续删 `k`，不能把下移当成已经删除。 |
| **3. 内部页不含 `k`** | 选定唯一区间；孩子若已有 `t` 键或更多便直接下降。若只有 `t−1` 键，用下面的 3a 或 3b。 |

**3a，向紧邻兄弟借键（旋转）。** 若左兄弟至少有 `t` 键，把父页中间的分隔键放到目标页最左端，用左兄弟的**最大键**填回分隔位；若是内部页，左兄弟最右孩子也移到目标页最左。向右兄弟借正好相反：父键放到目标页最右，右兄弟的**最小键**补到父页，右兄弟最左孩子移到目标页最右。为什么不直接把兄弟键塞过去？它还在原分隔键的另一侧，那样会把一段区间挂错。旋转后借出页至少 `t−1` 键，目标页恰 `t` 键，父页键数不变。

**3b，无键可借就合并。** 只有在目标页与所有紧邻兄弟都处于下限时，才选其中一个合并。相邻两页与夹在中间的父键恰好是 `(t−1)+1+(t−1) = 2t−1` 键，内部页的 `t+t` 个孩子也恰好装得下。父页少一键、一孩子，释放多余页。若与左兄弟合并，后续应进**原下标减一**的合并页，而不是继续跟已移除的指针。

上述修补不会改变叶深。如果合并掏空了**内部根**，拿它的唯一孩子当新根，所有叶深一起减 1，这是树降高的唯一情况。若删的是单个叶根的最后一键，则保留零键叶根作为空树，不能去取一个不存在的孩子。删不存在的键不会改变键集，但在确定它不在树里之前，下降路径可能已经合法地旋转、合并甚至降根。

### 接着删 `F、M、G、D、B`（原书图 18.8）

1. **`F`（1）**：从 `[P]` 走到 `[C G M]`，再到 `[D E F]`。两个非根页进入时均有 3 键，直接从叶删到 `[D E]`。
2. **`M`（2a）**：目标在内部页 `[C G M]`。左孩子 `[J K L]` 有 3 键，取出前驱 `L`，内部页变 `[C G L]`；叶页只剩 `[J K]`。
3. **`G`（2c）**：相邻的 `[D E]` 和 `[J K]` 都只有 2 键。先夹住 `G` 合成 `[D E G J K]`，再删 `G` 得 `[D E J K]`。父页变 `[C L]`，根仍是 `[P]`。
4. **`D`（3b）**：从根本该进 `[C L]`，但它和兄弟 `[T X]` 都只有 2 键。把 `P` 下移，得 `[C L P T X]`，接收原两页的六个叶孩子。进入其中的 `[D E J K]` 删到 `[E J K]`；舍去已空的旧根，树高从 2 降到 1。

[播放删 D：六个叶页没搬，树怎么矮了一层？](#b-tree-root-merge) · [看删 D 实页录屏（MP4）](media/18-root-merge.mp4)

<!-- clrs-demo:b-tree-root-merge -->

![删 D 后的六个叶页：只有第 2 叶少了 D。根指针改指 C L P T X，六叶同时少一层](/clrs/figures/18-root-merge.svg)

1. **先合并。** 左右内部页都只有两键；把 `P` 降到 `[C L]` 右端，再接上 `[T X]`，得 `[C L P T X]`。六个孩子按原次序接入；旧根暂时空着，仍指向合并页。
2. **再下降删除。** `C < D < L`，选第 2 叶 `[D E J K]`，只从这一页删 `D`，得到 `[E J K]`。另五叶内容不变。
3. **最后换根。** 让 `T.root` 指向合并页，释放旧根。少掉的是每条根叶路径开头的同一条边，不是把叶键逐个搬到上一层。

<!-- /clrs-demo -->

5. **`B`（3a）**：目标页 `[A B]` 只有 2 键，右兄弟 `[E J K]` 有 3 键。先把父键 `C` 降到 `[A B C]`，用 `E` 补父位，兄弟剩 `[J K]`。现在才真正删 `B`：`[A B C] → [A C]`，叶子仍满足两键下限。

[播放删 B：先让 C 下去，还是把 E 直接借给左叶？](#b-tree-borrow-right) · [看删 B 实页录屏（MP4）](media/18-borrow-right.mp4)

<!-- clrs-demo:b-tree-borrow-right -->

![借完但还没删 B：父页 E L P T X 左下方两叶为 A B C 和 J K，其余四叶不动](/clrs/figures/18-borrow-right.svg)

1. **借位中。** 父页首槽的 `C` 下降到第 1 叶的 `B` 之后，第 1 叶成 `[A B C]`；首槽暂空，右边第 2 叶还是 `[E J K]`。
2. **补分隔位。** 只从右叶拿最小键 `E` 升入父槽，右叶剩 `[J K]`。此时 `C < E < J`，分隔恢复，`B` 还在。
3. **再删。** 带着 3 键进入第 1 叶，删去 `B` 后剩 `[A C]`。父页仍为 `[E L P T X]`。

<!-- /clrs-demo -->

最后的六个叶子依次是 `[A C]`、`[J K]`、`[N O]`、`[Q R S]`、`[U V]`、`[Y Z]`。把父键穿插回孩子之间，中序就是 `ACEJKLNOPQRSTUVXYZ`，每个留下的键恰出现一次。

**代价。** 每下降一层只需处理当前页、一个孩子及常数个兄弟页，单次旋转或合并最多搬 `O(t)` 项。2a/2b 要把取出的极值写回内部页：记住页和槽位，找到并移除极值时直接回填，无须逐层向上修复。包含根为叶的情形，插入、删除最坏为 `O(h+1)` 次块访问、`O(t(h+1))` CPU。树高至少为 1 时，由定理 18.1 得 `O(h) = O(logₜ n)` 次 I/O、`O(th) = O(t logₜ n)` CPU。对空根和单页树，不能把 `h=0` 理解成一次写或一次比较都没有。

## 可运行实现：固定页与可变长页

书中下标从 1 开始，以下从 0 开始：`i` 是第一个不小于 `k` 的槽，落在两键之间时走 `c[i]`；当 `i` 等于键数时走最右孩子。两份代码都是**内存中的有序集合**，不模拟磁盘时钟，也不先查一遍再插。遇到重复键就结束，键集不变；下降前的分裂可能已经改变形状。Java 用定长数组贴近书中的页，Python 用列表表示页内实际占用的槽。两者都在一趟下降中取出前驱或后继。

### Java：保留有效槽位，转移孩子时清掉旧引用

```java
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class BTree {
    static final class Node {
        final int[] keys;
        final Node[] c;                // 叶页不分配孩子数组
        int n;

        Node(int t, boolean leaf) {
            keys = new int[2 * t - 1];
            c = leaf ? null : new Node[2 * t];
        }
    }

    private final int t;
    private Node root;

    public BTree(int t) {
        if (t < 2) throw new IllegalArgumentException("t >= 2");
        this.t = t;
        root = new Node(t, true);
    }

    private static int slot(Node x, int k) {
        int i = 0;
        while (i < x.n && x.keys[i] < k) i++;
        return i;
    }

    public boolean contains(int k) {
        Node x = root;
        while (true) {
            int i = slot(x, k);
            if (i < x.n && x.keys[i] == k) return true;
            if (x.c == null) return false;
            x = x.c[i];
        }
    }

    private void splitChild(Node x, int i) {
        Node y = x.c[i], z = new Node(t, y.c == null);
        int median = y.keys[t - 1];
        System.arraycopy(y.keys, t, z.keys, 0, t - 1);
        if (y.c != null) {
            System.arraycopy(y.c, t, z.c, 0, t);
            Arrays.fill(y.c, t, 2 * t, null);
        }
        y.n = z.n = t - 1;
        System.arraycopy(x.keys, i, x.keys, i + 1, x.n - i);
        System.arraycopy(x.c, i + 1, x.c, i + 2, x.n - i);
        x.keys[i] = median;
        x.c[i + 1] = z;
        x.n++;
    }

    public void insert(int k) {
        if (root.n == 2 * t - 1) {
            Node s = new Node(t, false);
            s.c[0] = root;
            root = s;
            splitChild(s, 0);
        }
        Node x = root;
        while (true) {
            int i = slot(x, k);
            if (i < x.n && x.keys[i] == k) return;
            if (x.c == null) {
                System.arraycopy(x.keys, i, x.keys, i + 1, x.n - i);
                x.keys[i] = k;
                x.n++;
                return;
            }
            if (x.c[i].n == 2 * t - 1) {
                splitChild(x, i);
                if (k == x.keys[i]) return;
                if (k > x.keys[i]) i++;
            }
            x = x.c[i];
        }
    }

    // 相邻两个下限页夹进父键，返回唯一保留下来的页。
    private Node merge(Node x, int i) {
        Node y = x.c[i], z = x.c[i + 1];
        y.keys[y.n] = x.keys[i];
        System.arraycopy(z.keys, 0, y.keys, y.n + 1, z.n);
        if (y.c != null) System.arraycopy(z.c, 0, y.c, y.n + 1, z.n + 1);
        y.n += 1 + z.n;
        System.arraycopy(x.keys, i + 1, x.keys, i, x.n - i - 1);
        System.arraycopy(x.c, i + 2, x.c, i + 1, x.n - i - 1);
        x.c[x.n--] = null;
        return y;
    }

    // 下降到 x.c[i] 前补足余量；发生左合并时，返回的不是原孩子。
    private Node prepare(Node x, int i) {
        Node y = x.c[i];
        if (y.n >= t) return y;
        if (i > 0 && x.c[i - 1].n >= t) {
            Node left = x.c[i - 1];
            System.arraycopy(y.keys, 0, y.keys, 1, y.n);
            y.keys[0] = x.keys[i - 1];
            x.keys[i - 1] = left.keys[left.n - 1];
            if (y.c != null) {
                System.arraycopy(y.c, 0, y.c, 1, y.n + 1);
                y.c[0] = left.c[left.n];
                left.c[left.n] = null;
            }
            left.n--;
            y.n++;
        } else if (i < x.n && x.c[i + 1].n >= t) {
            Node right = x.c[i + 1];
            y.keys[y.n] = x.keys[i];
            x.keys[i] = right.keys[0];
            System.arraycopy(right.keys, 1, right.keys, 0, right.n - 1);
            if (y.c != null) {
                y.c[y.n + 1] = right.c[0];
                System.arraycopy(right.c, 1, right.c, 0, right.n);
                right.c[right.n] = null;
            }
            right.n--;
            y.n++;
        } else {
            return merge(x, i > 0 ? i - 1 : i);
        }
        return y;
    }

    private static int removeAt(Node leaf, int i) {
        int k = leaf.keys[i];
        System.arraycopy(leaf.keys, i + 1, leaf.keys, i, leaf.n - i - 1);
        leaf.n--;
        return k;
    }

    private int takeExtreme(Node x, boolean max) {
        while (x.c != null) x = prepare(x, max ? x.n : 0);
        return removeAt(x, max ? x.n - 1 : 0);
    }

    public void delete(int k) {
        Node x = root;
        while (true) {
            int i = slot(x, k);
            boolean hit = i < x.n && x.keys[i] == k;
            if (x.c == null) {
                if (hit) removeAt(x, i);
                break;
            }
            if (!hit) {
                x = prepare(x, i);
            } else if (x.c[i].n >= t) {
                x.keys[i] = takeExtreme(x.c[i], true);
                break;
            } else if (x.c[i + 1].n >= t) {
                x.keys[i] = takeExtreme(x.c[i + 1], false);
                break;
            } else {
                x = merge(x, i);       // k 还在合并页内
            }
        }
        if (root.c != null && root.n == 0) root = root.c[0];
    }

    public List<Integer> inorder() {
        List<Integer> out = new ArrayList<>();
        walk(root, out);
        return out;
    }

    private static void walk(Node x, List<Integer> out) {
        for (int i = 0; i < x.n; i++) {
            if (x.c != null) walk(x.c[i], out);
            out.add(x.keys[i]);
        }
        if (x.c != null) walk(x.c[x.n], out);
    }

    public static void main(String[] args) {
        BTree tree = new BTree(3);
        for (char k : "ACGJKMNOPRSXYZTUVDEBQLF".toCharArray()) tree.insert(k);
        for (char k : "FMGDB".toCharArray()) tree.delete(k);
        StringBuilder result = new StringBuilder();
        for (int k : tree.inorder()) result.append((char) k);
        System.out.println(result);    // ACEJKLNOPQRSTUVXYZ
    }
}
```

### Python：同一组键，直接对列表中的分隔键与孩子操作

```python
from bisect import bisect_left


class BTree:
    class Node:
        def __init__(self):
            self.keys = []
            self.c = []               # 空列表即叶页

    def __init__(self, t):
        if not isinstance(t, int) or t < 2:
            raise ValueError("t must be an integer >= 2")
        self.t = t
        self.root = self.Node()

    def search(self, k):
        x = self.root
        while True:
            i = bisect_left(x.keys, k)
            if i < len(x.keys) and x.keys[i] == k:
                return x, i
            if not x.c:
                return None
            x = x.c[i]

    def _split_child(self, x, i):
        t = self.t
        y, z = x.c[i], self.Node()
        x.keys.insert(i, y.keys[t - 1])
        z.keys = y.keys[t:]
        del y.keys[t - 1:]            # 中位键只保留在父页
        if y.c:
            z.c = y.c[t:]
            del y.c[t:]
        x.c.insert(i + 1, z)

    def insert(self, k):
        full = 2 * self.t - 1
        if len(self.root.keys) == full:
            s = self.Node()
            s.c.append(self.root)
            self.root = s
            self._split_child(s, 0)
        x = self.root
        while True:
            i = bisect_left(x.keys, k)
            if i < len(x.keys) and x.keys[i] == k:
                return
            if not x.c:
                x.keys.insert(i, k)
                return
            if len(x.c[i].keys) == full:
                self._split_child(x, i)
                if k == x.keys[i]:
                    return
                if k > x.keys[i]:
                    i += 1
            x = x.c[i]

    def _merge(self, x, i):
        y, z = x.c[i], x.c.pop(i + 1)
        y.keys.append(x.keys.pop(i))
        y.keys.extend(z.keys)
        y.c.extend(z.c)
        return y

    def _prepare(self, x, i):
        y = x.c[i]
        if len(y.keys) >= self.t:
            return y
        if i > 0 and len(x.c[i - 1].keys) >= self.t:
            left = x.c[i - 1]
            y.keys.insert(0, x.keys[i - 1])
            x.keys[i - 1] = left.keys.pop()
            if left.c:
                y.c.insert(0, left.c.pop())
        elif i < len(x.keys) and len(x.c[i + 1].keys) >= self.t:
            right = x.c[i + 1]
            y.keys.append(x.keys[i])
            x.keys[i] = right.keys.pop(0)
            if right.c:
                y.c.append(right.c.pop(0))
        else:
            return self._merge(x, i - 1 if i else 0)
        return y

    def _take_extreme(self, x, largest):
        while x.c:
            x = self._prepare(x, len(x.keys) if largest else 0)
        return x.keys.pop(-1 if largest else 0)

    def delete(self, k):
        x = self.root
        while True:
            i = bisect_left(x.keys, k)
            hit = i < len(x.keys) and x.keys[i] == k
            if not x.c:
                if hit:
                    x.keys.pop(i)
                break
            if not hit:
                x = self._prepare(x, i)
            elif len(x.c[i].keys) >= self.t:
                x.keys[i] = self._take_extreme(x.c[i], True)
                break
            elif len(x.c[i + 1].keys) >= self.t:
                x.keys[i] = self._take_extreme(x.c[i + 1], False)
                break
            else:
                x = self._merge(x, i)
        if self.root.c and not self.root.keys:
            self.root = self.root.c[0]

    def inorder(self):
        def walk(x):
            for i, k in enumerate(x.keys):
                if x.c:
                    yield from walk(x.c[i])
                yield k
            if x.c:
                yield from walk(x.c[-1])
        return list(walk(self.root))


if __name__ == "__main__":
    tree = BTree(3)
    for key in "ACGJKMNOPRSXYZTUVDEBQLF":
        tree.insert(key)
    for key in "FMGDB":
        tree.delete(key)
    print("".join(tree.inorder()))    # ACEJKLNOPQRSTUVXYZ
```

两份程序都输出 `ACEJKLNOPQRSTUVXYZ`。Java 的 `n` 单独保存有效长度；Python 的 `len(keys)` 就是有效长度，`bisect_left` 只减少查找时的比较次数，列表的中间插入、删除仍要移动后面的项。上面的页 I/O 结论针对书中的外存算法，并非这两段内存程序实际做了磁盘读写。

## 自检与延伸

- **`t` 越大一定越快吗？** 固定页大小时，键、记录（或指针）、孩子指针和页头必须装得下，不是想选多大就选多大。习题 18.2-7 另设可选页大小，一页耗时 `a+bt`，忽略取整等影响，搜索约耗 `(a+bt) × ln(n)/ln(t)`。对 `t` 求导，驻点满足 `bt(ln t−1)=a`。`a=5 ms, b=10 μs` 时先统一单位，得到 `t(ln t−1)=500`；连续解约 `129.43`，比较邻近整数取 `129`。
- **平衡是否等于高度最小？** 不等于。习题 18.2-3 的 `t=2, n=15` 可以排成高度 **1** 的合法满树（根 3 键、四叶各 3 键）。但自空树只用书中插法不可能得到它：若最后能有高度 1，插第 15 键前也只能高 1；14 键时根必满（根至多 2 键则全树至多 `2+3×3=11` 键），下一次插入先分裂根。所有叶子同深并不保证页都填满。
- **能从末态继续删吗？** 习题 18.3-1 让你依次再删 `C、P、V`。删 `C` 前，`[A C]` 和 `[J K]` 要夹入父键 `E` 合并，删后为 `[A E J K]`。删内部键 `P` 时，左边 `[N O]` 不够，右边 `[Q R S]` 够，用后继 `Q` 替换。最后 `[U V]` 不能从相邻页借；若像本章代码一样优先与左兄弟合并，`[R S]`、`T`、`[U V]` 合成一页，删 `V` 后留下 `[R S T U]`，根为 `[L Q X]`。
- **把分块思想带到别处。** 思考题 18-1 的栈每页装 `m` 个字，只缓存一页时在页边界反复进出会造成抖动。用两页作缓冲、按整页换入换出，使相邻的昂贵换页之间摊开 `Ω(m)` 次便宜操作，可得每个操作摊还 `O(1/m)` 次 I/O、`O(1)` CPU。思考题 18-2 的 2-3-4 树 `join` 给定两树与居中的键，沿较高树边缘走到等高处再接合，耗时 `O(1+|h₁−h₂|)`；`split` 沿搜索路径收集左右子树再接合，逐段高度差相消，总计 `O(log n)`。

1972 年 Bayer 和 McCreight 提出 B 树，其更早的近亲是 Hopcroft 的 2-3 树。若想对照不同变体，可读 Comer 的 *The Ubiquitous B-Tree*；这里只要抓住一个区别：分隔键搬到哪里、子树就怎样重新归属，不能只把每页的键数凑对。

**相关练习：**[将数据流变为多个不相交区间](https://leetcode.cn/problems/data-stream-as-disjoint-intervals/) 可用有序映射找新区间的前驱和后继；它练习的是 B 树也能提供的有序集合操作，不要求实现磁盘索引。原书依据：*Introduction to Algorithms* 第 4 版，第 18 章，印刷页 497–519。
