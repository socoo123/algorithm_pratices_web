# 第十七章：扩充数据结构（Augmenting Data Structures）

要在不断插入、删除的成绩单里找第 17 名，按分数维护一棵平衡搜索树还不够：比较键能决定往哪边查一个**已知分数**，却不能告诉你左边已经占了多少**名次**。不必另造一种树。让每个节点再记一个数，查询就能一次跳过整棵子树。关键问题是：树的形状变了，维护这个数会不会比查询省下的时间还贵？

按第四版阅读：**17.1 动态顺序统计**（第 480–486 页），**17.2 如何扩充数据结构**（第 486–489 页），**17.3 区间树**（第 489–495 页）；第 496 页是思考题与章末注记。底座是第 13 章的红黑树：n 个节点时树高 `O(lg n)`，一次插入最多两次旋转，一次删除最多三次旋转。这里的时间界都是最坏情况界，除非另作说明。

---

## 17.1 动态顺序统计：把子树大小换算成名次

第 9 章从一个**无序**数组中一次选出第 i 小，能做到线性时间。本节解决的是另一个问题：集合要长期维护，既有更新，也会反复询问名次。先为每个节点多付一个字段和每次更新的维护成本，之后不必为每个问题重新扫描全表。

**顺序统计树**保留红黑树原有的键、颜色、左右孩子和父指针。新增 `x.size`，只数以 x 为根的子树里的实际节点，包括 x 自己，不包括哨兵。因此：

```
T.nil.size = 0
x.size = x.left.size + 1 + x.right.size
```

**秩从 1 开始，属于节点，不只属于键。** 秩是中序遍历实际访问到这个节点的位置。原书图 17.1 中有两个 14、两个 21；两个 14 按中序分别在第 5 和第 6 位。问「这个节点排第几」有唯一答案，问「14 排第几」则需先说明要哪一个。

### OS-SELECT：从全树的第 i 个，缩小为子树的第几个

调用 `OS-SELECT(T.root, i)`，前提是 `1 ≤ i ≤ T.root.size`。若从非根 x 开始，则 i 相对于**那棵子树**，须满足 `1 ≤ i ≤ x.size`。

```
OS-SELECT(x, i)
1  r = x.left.size + 1
2  if i == r
3      return x
4  elseif i < r
5      return OS-SELECT(x.left, i)
6  else return OS-SELECT(x.right, i − r)
```

把子树的中序序列切成「左子树、x、右子树」三段。前两段恰有 r 个节点，所以第 r 个正是 x；进左边时 i 不变，进右边时前 r 个都被跳过了，目标变成第 `i−r` 个。每次递归保留同一个目标且子树严格变小，合法的秩不会走进哨兵。

![求第 17 个节点时，只访问 26、41、30、38；节点标的是键和子树大小](/clrs/figures/17-select-path.svg)

图 17-A｜方框为 `key / size`，粗框第二行的 `i` 是进入该子树时的局部名次。虚框 `17 / 12` 折叠了整棵左子树；从 26 向右时，连同 26 一共跳过 13 项。

| 当前 x | 当前要找第 i 个 | 左边节点数 | x 在本子树的秩 r | 下一步 |
|---|---:|---:|---:|---|
| 26 | 17 | 12 | 13 | 进右子树，找第 4 个 |
| 41 | 4 | 5 | 6 | 进左子树，仍找第 4 个 |
| 30 | 4 | 1 | 2 | 进右子树，找第 2 个 |
| 38 | 2 | 1 | 2 | 返回节点 38 |

### OS-RANK：沿相反方向把局部名次还原为全树名次

现在给的不是键，而是**属于 T 的实际节点 x 的引用**。先算 x 在自己子树里的秩，再一层一层扩大统计范围。

```
OS-RANK(T, x)
1  r = x.left.size + 1
2  y = x
3  while y ≠ T.root
4      if y == y.p.right
5          r = r + y.p.left.size + 1
6      y = y.p
7  return r
```

**循环不变式**：在每次检查循环条件时，r 都是**原节点 x** 在以 **y** 为根的子树中的秩。初始 `y = x`，由定义成立。如果 y 是左孩子，父节点和右边的节点全在 x 之后，不增秩；如果 y 是右孩子，父节点及其整个左子树都在 x 之前，恰好补上 `1 + y.p.left.size`。上移后不变式仍成立。最终 `y = T.root`，统计范围就是全树。

反向走图 17-A：在 38 处从 `r = 1+1 = 2` 起步；38 是 30 的右孩子，加 `1+1` 得 4；30 是 41 的左孩子，不加；41 是 26 的右孩子，加 `12+1` 得 **17**。两种查询都只走一条路径，时间 `O(lg n)`；把 `OS-SELECT` 写成循环后，两者的额外工作空间都是 `O(1)`。

### 插入、删除和旋转：谁的 size 真的变了？

**插入**分两阶段。按键寻找新叶位置时，经过的每棵子树都恰好多了这个节点，可以沿途把 `size` 加 1，新节点取 1。也可以先接好新节点，再沿父链自底向上按公式重算。第 13 章的颜色修复并不会改变节点数；真正需要额外处理的是旋转。

[播放：4 项子树换父后，谁先拿到 19？](#rotation-sizes) · [看实页录屏（MP4）](media/17-rotation-sizes.mp4)

<!-- clrs-demo:rotation-sizes -->

![在 42 处左旋，整棵子树的 19 个节点交给 93，42 的新大小为 11](/clrs/figures/17-rotation-sizes.svg)

图 17-B｜方框是 `key / size`，椭圆是折叠子树的大小。上图是旋转前，下图是写完两个摘要后；中序一直是「6 项、42、4 项、93、7 项」。

1. 接边：把 4 项子树从 `93.left` 接到 `42.right`，93 升到 42 的原位置。两个 `size` 暂时还没写。
2. 传值：`93.size = 42.size = 19`，此刻 **42 和 93 都记着 19**。
3. 重算：`42.size = 6+1+4 = 11`。93 已经拿到旧总数，不受这次覆写影响。

<!-- /clrs-demo -->

设 `x = 42`，提升它的右孩子 `y = 93`。旋转前 `y.size = 4+1+7 = 12`，`x.size = 6+1+12 = 19`。旋转后 y 接管的仍是**原来全部 19 个节点**，而 x 只剩 `6+1+4 = 11` 个。旋转边以外，没有哪个节点所管的集合改变。在标准 `LEFT-ROTATE(T, x)` 改完指针后附加：

```
y.size = x.size                         // 先保存整棵原子树的大小
x.size = x.left.size + 1 + x.right.size
```

若选择两边都按公式重算，则次序相反：**先重算降下去的 x，再重算升上来的 y**，因为 y 已经把 x 当孩子。右旋完全对称。对于 `size`，一次旋转只需 `O(1)` 额外时间，不用重算祖先。

**删除**要注意「要删的 z」和「从原位置摘走的节点」不一定是同一个。下面是一种配合 `RB-TRANSPLANT`、不必猜该给谁减 1 的实现：

| z 的情形 | 第 13 章的结构修改 | 连好最终指针后，从哪里向根重算？ |
|---|---|---|
| 至多一个非空孩子 | 用这个孩子（也可能是哨兵）替换 z | 从 z 的原父节点开始；替上来的孩子本身没丢节点 |
| 后继 y 就是 z 的右孩子 | y 接管 z 的位置及左子树 | 从 y 开始，它不再只管原先的右子树 |
| 后继 y 在右子树更深处 | 先用 y 的右孩子补 y 的旧位置，再把 y 移到 z 的位置 | 从 y 的**原父节点**开始；在最终树上，这条链先经过缺了 y 的子树，再经过新位置的 y，直达根 |

修正这些值之后，再做红黑删除修复；每次旋转仍只修两个 `size`。因此插入、删除都是一次 `O(lg n)` 的路径维护，加常数次 `O(1)` 的旋转维护，总计仍是 `O(lg n)`。这也解释了为什么不能只从被删节点 z 的原父节点开始减：深后继留下的那个洞可能在它下方。

---

## 17.2 如何扩充数据结构：先问更新，再设计查询

用顺序统计树回看设计过程，四步并不是只能单方向执行的配方。若第 3 步太贵，应回到第 2 步换一种存法。

| 步骤 | 要回答的问题 | 顺序统计树的选择 |
|---|---|---|
| 1. 选底座 | 哪些已有操作和次序值得保留？ | 红黑树维护全序，已有查找、前驱、后继及对数高度 |
| 2. 加信息 | 缺少什么，查询才不得不遍历？ | 为每个节点记子树大小；附加信息也可以是指针 |
| 3. 验维护 | 插入、删除、旋转后，哪里可能失效？ | 一条祖先链，加旋转边的两个端点 |
| 4. 写操作 | 如何用信息跳过不必访问的部分？ | `OS-SELECT` 整段跳过，`OS-RANK` 整段加回 |

为什么不直接存「我在全树排第几」？那会让求秩成为 `O(1)`，但插入一个比所有人都小的键，旧的 n 个节点就**全部**要改名次。`size` 存的是局部集合的事实，全局答案按需沿路径算；这种取舍才使更新和查询能同时快。

### 定理 17.1：什么属性能沿用红黑树的更新界？

设每个实际节点都有附加属性 f。如果 `x.f` **只依赖 x 和它的两个孩子的信息**（可以用孩子的 f），并且从这些信息**能在 `O(1)` 时间内计算**，则插入、删除都能同时维护全树的 f，而不改变 `O(lg n)` 的渐进时间。

**证明的关键是依赖方向。** 有个孩子的摘要改了，要重新计算的是它的父亲，接着可能是祖父；不必通知兄弟和后代。新叶的孩子都是哨兵，可以直接求 f。摘走节点、移接后继后，从受影响位置自底向上处理，结构更新只涉及常数条高度为 `O(lg n)` 的路径。修复阶段一次旋转直接改变两个端点的孩子关系；对**一般** f，端点重算后还可能影响祖先，每次用 `O(lg n)` 传播也够。插入最多两次旋转，删除最多三次，总界仍是 `O(lg n)`。若 f 还依赖颜色，修复时改色的路径节点及邻近节点也要从低到高更新，而不能把改色一律当作无事发生。

常数次旋转这个条件用在了哪里？假如换一种平衡树，一次更新可能转 `Θ(lg n)` 次，又在**每次**旋转后都让 f 传播 `Θ(lg n)` 层，直接照搬上述维护法就可能耗时 `Θ(lg² n)`。这并不是说别的平衡树不能扩充，而是不能不经分析就沿用这个证明。

**什么时候旋转只花 `O(1)`？** 若摘要是按子树中序把节点贡献用一个常数时间的**结合运算**合并起来，旋转只改变括号，不改变元素与顺序。新根可直接继承旧根摘要，仅需重算降下的节点，祖先连摘要都没变。`size` 是把每个节点的 1 相加，下一节的 `max` 是取所有右端点的最大值。相比之下，**子树高度**虽也能局部算出，旋转后整棵子树的高度却可能改变，故不能照抄「新根继承旧值」。定理给的是充分条件，也没有承诺每种摘要每次旋转只花常数时间。

再看相反方向：显式存**从根到节点的深度**，值依赖父亲而非孩子。在根处旋转一次，一整棵含 `Θ(n)` 个节点的子树都可能深一层或浅一层。不能用定理为这种逐节点存储保证对数时间。反之，只要直接看孩子就能计算的东西也不能立刻套定理：若合并两张长表要线性时间，就没满足常数时间条件。

---

## 17.3 区间树：为什么查一次重叠不用回头？

集合里每个元素是闭区间 `i = [i.low, i.high]`，其中 `i.low ≤ i.high`；`[26,26]` 是合法的单点。`INTERVAL-INSERT(T, x)` 插入元素，`INTERVAL-DELETE(T, x)` 按节点删除，`INTERVAL-SEARCH(T, i)` 返回**任意一个**与 i 相交的节点，找不到就返回 `T.nil`。键相同的区间不必合并。

**区间三分性**：两个非空闭区间 i、j 恰好满足下列一种情形。只比较两个左端点不够，包含和仅端点接触也都算相交。

| 情形 | 充要条件 | 以 `[22,25]` 为 i |
|---|---|---|
| j 完全在 i 左边 | `j.high < i.low` | `[8,9]` |
| i 与 j 相交 | `j.low ≤ i.high` 且 `i.low ≤ j.high` | `[15,23]`、`[25,30]` |
| j 完全在 i 右边 | `i.high < j.low` | `[26,26]` |

### 把四步法再用一次

1. **底座**：以区间的**左端点**为红黑树的键。中序遍历按左端点非降序排列，不保证右端点有序。
2. **附加信息**：`x.max` 记 x 整棵子树中最大的**右端点**。它不是 x 自身的右端点，也不是最长区间的长度。
3. **维护**：令 `T.nil.max = −∞`，则 `x.max = max(x.int.high, x.left.max, x.right.max)`。插入或移接后继后，沿上节的路径重算；删除可能让最大值**变小**，不能只取新旧值中的较大者。旋转保持整棵局部子树的区间集合，故 `y.max = x.max` 后重算 x 即可。
4. **查询**：在每个节点先检查它自己，再用**左子树**的 `max` 决定只走哪一边。

```
INTERVAL-SEARCH(T, i)
1  x = T.root
2  while x ≠ T.nil and i 与 x.int 不重叠
3      if x.left ≠ T.nil and x.left.max ≥ i.low
4          x = x.left
5      else x = x.right
6  return x
```

![查询闭区间 [22,25]：根的左 max=23≥22，向左；下一棵左子树 max=10<22，改向右，命中 [15,23]](/clrs/figures/17-interval-search.svg)

图 17-C｜按原书图 17.4，只展开实际访问的三个节点；虚框各代表一整棵未查子树，保留根区间和子树 `max`。根的右子树也有解，但左边已有候选，不必同时去查。

| 查询 | 在 `[16,21]` | 在 `[8,9]` | 在 `[15,23]` |
|---|---|---|---|
| `[22,25]` | 不相交，左 `max = 23 ≥ 22`，向左 | 不相交，左 `max = 10 < 22`，向右 | 相交，返回该节点 |
| `[11,14]` | 不相交，`23 ≥ 11`，向左 | 不相交，`10 < 11`，向右 | 不相交，左为空，向右到 `nil`，无解 |

第一问的 `[25,30]` 也符合条件，但算法不需要走第二条路径。再试 `[23,23]`：根的左 `max` **恰好等于** 23，必须走左才能找到 `[15,23]`。把第 3 行写成 `>` 会漏掉这个解。

### 定理 17.2：保留下来的子树不会丢掉所有答案

当前节点不相交时，只需保持这个不变式：**若当前子树有解，所选孩子的子树就有解**。两种分支的理由不完全对称。

- **走右**：若左子树为空，它当然没有答案；否则它的 `max < i.low`，左侧每个区间的右端点都够不到 i。舍弃左边安全。
- **走左**：左子树非空，取其中确实取得 `x.left.max` 的某个区间 j。已知 `j.high ≥ i.low`，但这**不是说 j 一定相交**。若左边已有解，选它正好；若左边无解，j 也不相交，由三分性只能是 `i.high < j.low`。而右子树的任一区间 k 都有 `j.low ≤ x.int.low ≤ k.low`，所以 `i.high < k.low`，右边同样无解。即使向左最终碰到哨兵，也不必回来再试向右。

找到重叠节点就直接返回；到哨兵时，由不变式可知整棵树无解。这就是定理 17.2。每次只下降一层，时间 `O(lg n)`，额外工作空间 `O(1)`。

---

## 可运行实现：同一套旋转，维护两种摘要

下面的 Java 和 Python 各自可以独立运行。为了不为两种树抄两套红黑修复，每个节点同时存 `size` 和 `max`，按 `low` 排序；普通键 k 作为点区间 `[k,k]` 插入即可。只需一种查询时可去掉另一个摘要。两种语言的**秩都从 1 开始**；只有孩子数组下标是 0（左）和 1（右）。`rank` 和 `delete` 接受**本树中仍存在的节点**，不是一个待查的键。

代码把镜像旋转合成 `rotate(x, up)`：`up = 1` 时提升右孩子，即左旋；`up = 0` 时提升左孩子，即右旋。`pull(x)` 按已接好的孩子重算，所以旋转末尾先 `pull(x)` 后 `pull(y)`。插入、删除中的向上重算只走受影响的一条链；黑色哨兵还为删除修复保存补位节点的父指针。

### Java

```java
public class AugmentedTree {
    static final class Node {
        final int low, high;
        int size, max;
        boolean red;
        Node p;
        final Node[] c = new Node[2];
        Node(int low, int high) {
            this.low = low; this.high = high;
            size = 1; max = high; red = true;
        }
    }
    final Node nil = new Node(0, Integer.MIN_VALUE);
    Node root = nil;
    AugmentedTree() {
        nil.size = 0; nil.red = false;
        nil.c[0] = nil.c[1] = nil.p = nil;
    }
    int side(Node x) { return x == x.p.c[1] ? 1 : 0; }
    void pull(Node x) {
        x.size = x.c[0].size + 1 + x.c[1].size;
        x.max = Math.max(x.high, Math.max(x.c[0].max, x.c[1].max));
    }
    void pullUp(Node x) { for (; x != nil; x = x.p) pull(x); }
    void replace(Node x, Node y) {
        if (x.p == nil) root = y;
        else x.p.c[side(x)] = y;
        y.p = x.p;
    }
    void rotate(Node x, int up) {
        Node y = x.c[up], middle = y.c[1 - up];
        x.c[up] = middle;
        if (middle != nil) middle.p = x;
        replace(x, y);
        y.c[1 - up] = x; x.p = y;
        pull(x); pull(y);
    }
    Node insert(int low, int high) {
        if (low > high) throw new IllegalArgumentException("empty interval");
        Node p = nil, x = root;
        while (x != nil) { p = x; x = x.c[low < x.low ? 0 : 1]; }
        Node z = new Node(low, high);
        z.c[0] = z.c[1] = nil; z.p = p;
        if (p == nil) root = z;
        else p.c[low < p.low ? 0 : 1] = z;
        pullUp(p);
        fixInsert(z);
        return z;
    }
    void fixInsert(Node z) {
        while (z.p.red) {
            Node p = z.p, g = p.p;
            int d = side(p);
            Node uncle = g.c[1 - d];
            if (uncle.red) {
                p.red = uncle.red = false;
                g.red = true; z = g;
            } else {
                if (z == p.c[1 - d]) { z = p; rotate(z, 1 - d); }
                z.p.red = false; g.red = true;
                rotate(g, d);
            }
        }
        root.red = false;
    }
    void delete(Node z) {
        Node x, start;
        boolean removedRed = z.red;
        if (z.c[0] == nil || z.c[1] == nil) {
            x = z.c[z.c[0] == nil ? 1 : 0];
            start = z.p; replace(z, x);
        } else {
            Node y = z.c[1];
            while (y.c[0] != nil) y = y.c[0];
            removedRed = y.red; x = y.c[1];
            if (y.p == z) {
                start = y; x.p = y;
            } else {
                start = y.p; replace(y, x);
                y.c[1] = z.c[1]; y.c[1].p = y;
            }
            replace(z, y); y.c[0] = z.c[0]; y.c[0].p = y;
            y.red = z.red;
        }
        pullUp(start);
        if (!removedRed) fixDelete(x);
    }
    void fixDelete(Node x) {
        while (x != root && !x.red) {
            int d = side(x);                         // 近侄在兄弟的 d 侧
            Node p = x.p, w = p.c[1 - d];
            if (w.red) {
                w.red = false; p.red = true;
                rotate(p, 1 - d); w = p.c[1 - d];
            }
            if (!w.c[0].red && !w.c[1].red) {
                w.red = true; x = p;
            } else {
                if (!w.c[1 - d].red) {
                    w.c[d].red = false; w.red = true;
                    rotate(w, d); w = p.c[1 - d];
                }
                w.red = p.red; p.red = w.c[1 - d].red = false;
                rotate(p, 1 - d); x = root;
            }
        }
        x.red = false;
    }
    Node select(int i) {
        if (i < 1 || i > root.size) throw new IndexOutOfBoundsException();
        Node x = root;
        while (true) {
            int r = x.c[0].size + 1;
            if (i == r) return x;
            if (i < r) x = x.c[0];
            else { i -= r; x = x.c[1]; }
        }
    }
    int rank(Node x) {
        int r = x.c[0].size + 1;
        while (x != root) {
            if (side(x) == 1) r += x.p.c[0].size + 1;
            x = x.p;
        }
        return r;
    }
    Node search(int low, int high) {
        if (low > high) throw new IllegalArgumentException("empty interval");
        Node x = root;
        while (x != nil && !(x.low <= high && low <= x.high))
            x = x.c[x.c[0] != nil && x.c[0].max >= low ? 0 : 1];
        return x;
    }
    public static void main(String[] args) {
        AugmentedTree a = new AugmentedTree();
        int[] keys = {26,17,41,14,21,30,47,10,16,19,21,28,38,7,12,14,20,35,39,3};
        for (int k : keys) a.insert(k, k);
        Node v = a.select(17);
        System.out.println(v.low + " " + a.rank(v));        // 38 17
        AugmentedTree b = new AugmentedTree();
        int[][] ints = {{16,21},{8,9},{25,30},{5,8},{15,23},
                        {17,19},{26,26},{0,3},{6,10},{19,20}};
        for (int[] j : ints) b.insert(j[0], j[1]);
        Node hit = b.search(22, 25);
        System.out.println(hit.low + " " + hit.high);       // 15 23
        System.out.println(b.search(11, 14) == b.nil);     // true
        b.delete(b.search(30, 30));
        System.out.println(b.root.max);                     // 26
    }
}
```

Java 的端点类型是 `int`。`Integer.MIN_VALUE` 对这个值域中的 `max` 是单位元；即使真实端点恰好等于它，是否为空也由节点身份 `x == nil` 决定，不靠数值辨认。若把哨兵最大值设成 0，只有负端点的子树就会被算错。

### Python

```python
class Node:
    def __init__(self, low, high):
        self.low, self.high = low, high
        self.size, self.max, self.red = 1, high, True
        self.p = None
        self.c = [None, None]


class AugmentedTree:
    def __init__(self):
        self.nil = self.root = n = Node(0, float("-inf"))
        n.red, n.size = False, 0
        n.p = n.c[0] = n.c[1] = n

    @staticmethod
    def side(x):
        return int(x is x.p.c[1])

    def pull(self, x):
        x.size = x.c[0].size + 1 + x.c[1].size
        x.max = max(x.high, x.c[0].max, x.c[1].max)

    def pull_up(self, x):
        while x is not self.nil:
            self.pull(x)
            x = x.p

    def replace(self, x, y):
        if x.p is self.nil:
            self.root = y
        else:
            x.p.c[self.side(x)] = y
        y.p = x.p

    def rotate(self, x, up):
        y = x.c[up]
        x.c[up] = middle = y.c[1 - up]
        if middle is not self.nil:
            middle.p = x
        self.replace(x, y)
        y.c[1 - up], x.p = x, y
        self.pull(x)
        self.pull(y)

    def insert(self, low, high):
        if low > high:
            raise ValueError("empty interval")
        p, x = self.nil, self.root
        while x is not self.nil:
            p, x = x, x.c[low >= x.low]
        z = Node(low, high)
        z.c[0] = z.c[1] = self.nil
        z.p = p
        if p is self.nil:
            self.root = z
        else:
            p.c[low >= p.low] = z
        self.pull_up(p)
        self.fix_insert(z)
        return z

    def fix_insert(self, z):
        while z.p.red:
            p, g = z.p, z.p.p
            d = self.side(p)
            uncle = g.c[1 - d]
            if uncle.red:
                p.red = uncle.red = False
                g.red, z = True, g
            else:
                if z is p.c[1 - d]:
                    z = p
                    self.rotate(z, 1 - d)
                z.p.red, g.red = False, True
                self.rotate(g, d)
        self.root.red = False

    def delete(self, z):
        removed_red = z.red
        if z.c[0] is self.nil or z.c[1] is self.nil:
            x = z.c[z.c[0] is self.nil]
            start = z.p
            self.replace(z, x)
        else:
            y = z.c[1]
            while y.c[0] is not self.nil:
                y = y.c[0]
            removed_red, x = y.red, y.c[1]
            if y.p is z:
                start = x.p = y
            else:
                start = y.p
                self.replace(y, x)
                y.c[1] = z.c[1]
                y.c[1].p = y
            self.replace(z, y)
            y.c[0] = z.c[0]
            y.c[0].p, y.red = y, z.red
        self.pull_up(start)
        if not removed_red:
            self.fix_delete(x)

    def fix_delete(self, x):
        while x is not self.root and not x.red:
            d, p = self.side(x), x.p
            w = p.c[1 - d]
            if w.red:
                w.red, p.red = False, True
                self.rotate(p, 1 - d)
                w = p.c[1 - d]
            if not w.c[0].red and not w.c[1].red:
                w.red, x = True, p
            else:
                if not w.c[1 - d].red:
                    w.c[d].red, w.red = False, True
                    self.rotate(w, d)
                    w = p.c[1 - d]
                w.red = p.red
                p.red = w.c[1 - d].red = False
                self.rotate(p, 1 - d)
                x = self.root
        x.red = False

    def select(self, i):
        if not 1 <= i <= self.root.size:
            raise IndexError(i)
        x = self.root
        while True:
            r = x.c[0].size + 1
            if i == r:
                return x
            if i < r:
                x = x.c[0]
            else:
                i, x = i - r, x.c[1]

    def rank(self, x):
        r = x.c[0].size + 1
        while x is not self.root:
            if self.side(x) == 1:
                r += x.p.c[0].size + 1
            x = x.p
        return r

    def search(self, low, high):
        if low > high:
            raise ValueError("empty interval")
        x = self.root
        while x is not self.nil and not (x.low <= high and low <= x.high):
            left, right = x.c
            x = left if left is not self.nil and left.max >= low else right
        return x


if __name__ == "__main__":
    a = AugmentedTree()
    for k in (26,17,41,14,21,30,47,10,16,19,21,28,38,7,12,14,20,35,39,3):
        a.insert(k, k)
    v = a.select(17)
    print(v.low, a.rank(v))                     # 38 17
    b = AugmentedTree()
    for lo, hi in ((16,21),(8,9),(25,30),(5,8),(15,23),
                   (17,19),(26,26),(0,3),(6,10),(19,20)):
        b.insert(lo, hi)
    hit = b.search(22, 25)
    print(hit.low, hit.high)                    # 15 23
    print(b.search(11, 14) is b.nil)            # True
    b.delete(b.search(30, 30))
    print(b.root.max)                           # 26
```

两个例子先按同一顺序插入图 17.1 的 20 个键，再用另一棵树插入图 17.4 的 10 个区间。最后查询单点 `[30,30]`，此时只有 `[25,30]` 能命中。删除这个有两个孩子的节点后，其直接后继 `[26,26]` 接管位置，原来全树唯一的右端点 30 消失，根的 `max` 从 30 降为 **26**。`size` 同步从 10 降为 9。

## 复杂度与使用边界

| 操作 | 时间 | 为什么 |
|---|---|---|
| `OS-SELECT` / `OS-RANK` | `O(lg n)` | 一条下降或上升路径，每层读常数个 `size` |
| `INTERVAL-SEARCH` | `O(lg n)` | 三分性和左端点次序保证不用回溯 |
| 插入 / 删除（含两种摘要） | `O(lg n)` | 一条祖先链，常数次旋转，每次旋转修两个端点 |
| 从根读总数、最大右端点（非空树） | `O(1)` | 答案已经存在根中 |

两个摘要每个节点只占常数空间，整树为 `Θ(n)`。查询复杂度不是靠摘要单独保证的：普通 BST 即使 `size`、`max` 全对，也可能退化成链。

- **重复键**：插入相等时向右只是建树规则。旋转可能把相等的键放到左边，中序非降序仍成立。`select(rank(x))` 返回的是 x 本身；它不等同于「按 `x.low` 搜到的第一个节点」。
- **半开区间要同时改两处**：对非空的 `[a,b)` 与 `[c,d)`，相交是 `a < d` 且 `c < b`，去左子树的条件也要改为 `left.max > a`。会议 `[8,9)` 与 `[9,10)` 能首尾衔接；闭区间版本会报告它们在 9 相交。
- **任意一个不等于全部**：`INTERVAL-SEARCH` 不承诺最小左端点，也不枚举所有重叠。只用 `max ≥ i.low` 遍历两边也不够省：当全树的左端点都大于 `i.high` 时，可能检查整树而一个都报不出。

## 习题与思考题

### 用顺序统计树做计数

- **17.1-1、17.1-2**：原书图 17.1 的第 10 个节点：在 26 处第 10 个在左边；17 的左子树有 7 个，越过这 8 个后，要在以 21 为根的子树找第 2 个；其左子树根 19 的右孩子是 **20**，即答案。反向算 35 的秩：从 1 起，35 是 38 的左孩子（不加），38 是 30 的右孩子（加 2），30 是 41 的左孩子（不加），41 是 26 的右孩子（加 13），得 **16**。
- **17.1-3 至 17.1-5**：用循环代替尾递归就是代码中的 `select`。键互异时按键求秩，可以先普通查找再 `rank`；求 x 的第 i 个后继，用 `select(rank(x)+i)`，超出 `root.size` 即不存在。
- **17.1-6 局部秩**：也可只存 `r(x) = x.left.size+1`。插入时仅给搜索路径上**向左走过**的节点加 1。删除时也只给失去左子树成员的祖先减 1；若后继 y 替换了双孩子节点 z，先处理 y 旧位置的损失，再令 y 接管 z 原来的局部秩（z 的左子树完整保留）。左旋提升右孩子 y 时，x 的左子树没变，`r(x)` 不变，而 `r(y)` 要加上 `r(x)`；逆向右旋则减去它。这里可维护的是**局部秩**，不是全树的名次。
- **17.1-7 逆序对**：从右往左处理，树里是已经看过的**后缀**。应为 `a[i]` 累加后缀中**严格小于它**的个数，而非大于它的个数。找这个数时，若 `x.key < a[i]`，左子树和 x 都满足，累加 `x.left.size+1` 并向右；否则向左。然后插入 `a[i]`。例如 `[5,2,6,1]` 从右向左的贡献为 `0,1,1,2`，共 4 对。这个严格比较对重复值也成立，时间 `O(n lg n)`。
- **17.1-8 圆内弦交叉**：以任一端点为起点，沿圆周依次编号。首次遇到一条弦时，把这个编号插入树；第二次遇到时，设它的起点节点为 x。尚未闭合且起点晚于 x 的弦，端点次序都与它交错，故贡献 `root.size − rank(x)` 对，然后删除 x。每对恰在先闭合的那条弦处计一次，端点互异时总共 `O(n lg n)`。

### 选择能在局部维护的信息

- **17.2-1、17.2-2**：树头记最小和最大节点，每个节点加中序前驱、后继指针，四种读操作都能 `O(1)` 完成。插删只须在搜索完成后接好相邻指针，旋转不改中序。要存**黑高**则可从孩子的黑高和孩子颜色计算（按第 13 章约定 `bh(nil)=0`）；修复涉及改色时也维护该值。显式深度则有前述整片子树同时变化的问题。
- **17.2-3、17.3-1**：结合运算不要求交换律，中序顺序不变就足够。用 `max` 把每个区间的右端点合起来，恰好得到左旋时 `y.max = x.max`、然后按新孩子重算 `x.max` 的常数时间做法。
- **17.3-2 最小左端点**：把检查顺序改为「能往左则先往左，否则检查当前节点，未命中才往右」。向左的条件仍是左子树非空且 `x.left.max ≥ i.low`。若 x 不相交，此选择由定理 17.2 保证安全；若 x 相交，取得左侧 `max` 的区间 j 还满足 `j.low ≤ x.int.low ≤ i.high`，故左边必有解，且左端点不晚于 x。当条件不成立时，左边无解，才轮到 x 或右边。这样无需回溯，`O(lg n)` 即可找到最靠左的解或返回哨兵。
- **17.3-3 全部相交**：按 `i.high` 在 BST 上划出「左端点 ≤ `i.high`」的前缀：沿一条边界路径检查节点，确定完全在前缀里的子树。对这样的整棵子树，`max ≥ i.low` 当且仅当里面有解；只展开达标子树，报告其中达标节点。除了边界路径，每个展开节点都通往一个实际答案，另加常数次检查空分支的开销。故时间 `O(min(n, (k+1) lg n))`；`+1` 把 k=0 的查找也算进来。
- **17.3-4、17.3-5**：若还要精确查找某个区间，可以用 `(low, high)` 的字典序作键，主序仍是 low，不妨碍重叠查询。若要最小相邻键差，则按数值为键，同时存子树最小键、最大键、最小差；合并时除了两个孩子已有的答案，只补「左最大到根、根到右最小」两条跨边界的差即可。
- **17.3-6 矩形重叠**：按 x 坐标排序矩形的左、右边，在扫线上维护活跃矩形的 y 闭区间。经过左边时先查重叠，再插入；经过右边时删除。若连边界接触也算相交，同一 x 先处理所有左边、再处理右边。命中代表 x 与 y 两个投影同时相交，因此连「一个矩形完全包含另一个」也不会漏。排序和总共 `O(n)` 次树操作合计 `O(n lg n)`。

### 章末的两个动态问题

**17-1 最大重叠点**问的不是「有无一个相交区间」，而是「在哪个点同时覆盖的区间最多」。对非空有限组闭区间，总能选一个端点作为答案：取同时覆盖某个最优点的所有区间，它们中最大的左端点仍被这些区间全部覆盖。把左端点当 `+1`、右端点当 `−1`，同坐标**先开始、后结束**，否则会漏掉只在端点相接的峰值。树上维护中序序列的和 S、最大前缀和 M 及取到 M 的坐标。合并相邻段 A、B 时，`S = S_A + S_B`，`M = max(M_A, S_A + M_B)`；同时保留胜出坐标。插删区间各改两个端点，`O(lg n)`；在非空集合上 `FIND-POM` 读根里已存的坐标，`O(1)`。

**17-2 约瑟夫排列**要求输出**整个出列顺序**，不只是最后活下来的人。固定 m 时，用循环链表每轮走 m 步，`O(nm) = O(n)`。若 m 也是输入，用顺序统计树存 `1..n`。令 `s` 是本轮开始报数者的 **0-based** 位置（初始为 0），k 是剩余人数；出列者的位置 `j = (s+m−1) mod k`，调用的是 **1-based** 的 `select(j+1)`，记录并删除这个节点。若还有人，下轮 `s = j mod (k−1)`，因为原后继已经移到刚腾出的位置。`(n,m)=(7,3)` 的出列顺序是 `3,6,2,7,5,1,4`；每轮 `O(lg n)`，共 `O(n lg n)`。

章末注记区分了不同的「区间树」：Preparata 与 Shamos 的书介绍了 Edelsbrunner、McCreight 等人的工作，其中一种针对**静态数据库**的结构能在 `O(lg n + k)` 时间报告全部 k 个相交区间。不要把这一输出敏感界直接套给本章的动态单解查询。

### 延伸练习

- [315. 计算右侧小于当前元素的个数](https://leetcode.cn/problems/count-of-smaller-numbers-after-self/)：直接练习后缀中的严格秩；[493. 翻转对](https://leetcode.cn/problems/reverse-pairs/) 把比较阈值换成两倍。
- [327. 区间和的个数](https://leetcode.cn/problems/count-of-range-sum/)：把前缀和插入有序集合，用两次秩计数之差统计落在闭区间里的元素。
- [729. 我的日程安排 I](https://leetcode.cn/problems/my-calendar-i/)：已接纳的半开区间互不重叠，普通有序表检查相邻预约就够；若允许任意重叠再查询，才需要本节的 `max` 剪枝。[732. 我的日程安排 III](https://leetcode.cn/problems/my-calendar-iii/) 更接近最大前缀和，但同坐标应按半开语义处理。
- [731. 我的日程安排 II](https://leetcode.cn/problems/my-calendar-ii/)：允许双重预约，问题变成覆盖次数能否再增加，而非有无交点。[352. 将数据流变为不相交区间](https://leetcode.cn/problems/data-stream-as-disjoint-intervals/) 和 [715. Range 模块](https://leetcode.cn/problems/range-module/) 则要维护区间的并集；合并或拆分已有段，与本章保留每个原区间不同。
