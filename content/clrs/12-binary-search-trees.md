# 第十二章：二叉搜索树（Binary Search Trees）

在一组不断变化的成绩里，既要查某个分数，又要查它的前一名或后一名。有序数组便于定位，却可能为插入一个元素而搬移一整段；哈希表便于按键查找，却不把相邻的键放在相邻位置。**二叉搜索树（BST）把顺序保存在子树之间**：一次比较就能排除一侧，改动时则重新连接节点，不搬移整段记录。但每次比较只保证排除一棵子树，不保证排除一半。

第四版第 12 章为印刷页 **312–330**：**12.1** 表示与遍历（312–315），**12.2** 查询（316–320），**12.3** 插入与删除（321–326），随后是思考题与章末注记（327–330）。本章使用第 10 章的链式二叉树；第 13 章才引入保证树高的红黑树。

## 12.1 怎样把顺序放进一棵二叉树？

树对象 `T` 只需记住入口 `T.root`。节点 `x` 除了键 `x.key` 与可能携带的记录，还保存 `x.left`、`x.right`、`x.p`，分别指向左孩子、右孩子和父节点。空树的根、根的父节点、缺少的孩子都记为 `NIL`。这些是**对象引用，不是数组下标**。若 `u.left = v` 或 `u.right = v` 且 `v ≠ NIL`，反向必须有 `v.p = u`；后继查询和删除都会用到这一点。

**BST 性质**：对每个 `x`，其**整棵左子树**的键都 `≤ x.key`，其**整棵右子树**的键都 `≥ x.key`。只比较直接孩子不够：例如根为 8，左孩子为 3，3 的右孩子为 9，两条父子边的方向都对，但 9 不属于 8 的左子树。书中的定义容许相等；键互异时，两侧才都是严格不等式。下文插入遇到相等一律向右，这是实现选择，不是 BST 定义本身。

贯穿本章：从空树依次插入 **`8, 3, 10, 1, 6, 14, 4, 7, 13, 5`**。根为 8；沿 `8 → 3 → 6 → 4 → 5` 数到 4 条边，这就是本树的高度 `h = 4`。高度按根到最深叶子的**边数**计，单节点树高为 0。

![以 8 为根的十节点 BST：查 5 的唯一搜索路径经过 8、3、6、4、5](/clrs/figures/12-search-tree.svg)

图 1｜向左走进入较小的键区间，向右走进入较大的键区间。虚线是查找 5 所走的边；图上省略 `p`，它总沿孩子边反向指回父亲。

### 中序遍历：访问根的时机决定输出顺序

```
INORDER-TREE-WALK(x)
    if x ≠ NIL
        INORDER-TREE-WALK(x.left)
        print x.key
        INORDER-TREE-WALK(x.right)
```

从 `T.root` 开始。以节点 6 为例，左子树先输出 `4, 5`，再输出 6，最后输出右子树的 7。于是以 3 为根的整段是 `1, 3, 4, 5, 6, 7`；回到根 8，接上 `8` 和右子树的 `10, 13, 14`。**正确性用归纳说明**：空段有序；左右段各自有序，左段末尾不大于根，右段开头不小于根，拼接后就是非递减序列。键相等时不会丢失节点。前序把访问根放在递归之前，后序放在两次递归之后，两者不保证有序。

**定理 12.1**：遍历 `n` 个节点花 `Θ(n)` 时间，不要求树平衡。把空指针调用也算进来：除最初那一次，每个真实节点恰好再发起两次调用，共 `2n + 1` 次，每次除递归外工作为常数。递归栈只保存当前路径，非空树占 `O(h + 1)`；输出若收集到列表，另占 `Θ(n)`。深链可以改用显式栈：不断把左链压栈，弹出栈顶并访问，再转向其右子树。

## 12.2 查询：每一步为什么只走一边？

### 搜索与极值

`TREE-SEARCH(x, k)` 的问题是「**以 x 为根的子树**里是否还有 k？」若 `k < x.key`，根和右子树都不可能是答案；若 `k > x.key`，排除根和左子树；相等就返回**这个节点**，不必继续找其他同键节点。到 `NIL` 就是未命中。递归每次只有一个分支，原样改成循环就不必保存调用栈。

```
TREE-SEARCH(x, k)
    if x == NIL or k == x.key
        return x
    if k < x.key
        return TREE-SEARCH(x.left, k)
    return TREE-SEARCH(x.right, k)

ITERATIVE-TREE-SEARCH(x, k)
    while x ≠ NIL and k ≠ x.key
        if k < x.key
            x = x.left
        else x = x.right
    return x
```

图 1 中查 5 时，候选区间先缩为 `< 8`，再缩为 `(3, 8)`、`(3, 6)`、`(4, 6)`，第五个访问到的节点就是 5。查 9 则走 `8 → 10 → NIL`：10 的左侧本该容纳 `(8, 10)` 里的键，那里为空。

```
TREE-MINIMUM(x)                 // 前提：x ≠ NIL
    while x.left ≠ NIL
        x = x.left
    return x

TREE-MAXIMUM(x)                 // 前提：x ≠ NIL
    while x.right ≠ NIL
        x = x.right
    return x
```

求最小值不用比较键：有左子树就可以在那里找到一个最小键，没有左子树时当前节点就是这段中序序列的第一个。最大值对称。例树的两条路径分别是 `8 → 3 → 1` 和 `8 → 10 → 14`。注意循环检测的是**下一个孩子**，返回的是最后一个非空节点。

### 后继与前驱：下一个是「节点」，不一定是更大的键

`TREE-SUCCESSOR(x)` 是中序遍历在 `x` **之后访问的第一个节点**；`TREE-PREDECESSOR(x)` 是在它之前访问的最后一个。只有键互异时才可说「严格更大的最小键／严格更小的最大键」。两者的参数都是已在树中的非空节点，比较父子关系用的是**节点身份**，查询本身不比较键。

| 从 x 出发 | 后继 | 前驱 |
|---|---|---|
| 能进入下一段子树 | 有右孩子：在右子树一路向左 | 有左孩子：在左子树一路向右 |
| 没有那段子树 | 沿 `p` 上行，第一次从左孩子回到的父节点 | 沿 `p` 上行，第一次从右孩子回到的父节点 |
| 一直爬出根 | 已是最后一个，返回 `NIL` | 已是第一个，返回 `NIL` |

```
TREE-SUCCESSOR(x)
    if x.right ≠ NIL
        return TREE-MINIMUM(x.right)
    y = x.p
    while y ≠ NIL and x == y.right
        x = y
        y = y.p
    return y

TREE-PREDECESSOR(x)
    if x.left ≠ NIL
        return TREE-MAXIMUM(x.left)
    y = x.p
    while y ≠ NIL and x == y.left
        x = y
        y = y.p
    return y
```

以图 1 的 `successor(3)` 为例，访问 3 后还没遍历右子树，所以先到 6 再向左到 4，答案是 4 而不是 6。反过来，`successor(7)` 无法向右：7 是 6 的右孩子，回到 6 时，6 及其右子树已全部输出；6 又是 3 的右孩子，同理越过 3。直到从 3 回到 8 的左侧，8 才是**尚未访问**的祖先。前驱也可用同一棵树检查：`predecessor(8) = 7`，`predecessor(10) = 8`；`predecessor(1)` 和 `successor(14)` 都不存在。

**定理 12.2**：上述五种查询只走一条向下或向上的简单路径，时间上界通常写作 `O(h)`。按边计高，覆盖单节点写作 `O(h + 1)` 更精确。不是每次必花 `Θ(h)`：无论树多高，搜索根只访问一个节点。从最小节点开始反复取后继，遍历整树也不能简单地把单次上界乘以 `n` 就当作紧确界：同一条边向下、向上各至多走一次，总计 `Θ(n)`（习题 12.2-7）。

## 12.3 插入与删除：保持顺序，也保持父子关系

### 插入：查到的空位属于谁？

`z` 是独立的新节点，两侧孩子都为 `NIL`。让 `x` 沿搜索路径下降，再用 `y` 记住上一个非空节点。循环不变式是：**这个位置所属的子树仍可接纳 z，y 是指向这个位置的父节点**（只有根入口没有父节点）。分支同时满足此前经过的所有祖先限制；退出时用新叶替换一个空位，不改变树上的任何旧键及其相对次序。

```
TREE-INSERT(T, z)
    x = T.root
    y = NIL
    while x ≠ NIL
        y = x
        if z.key < x.key
            x = x.left
        else x = x.right
    z.p = y
    if y == NIL
        T.root = z
    elseif z.key < y.key
        y.left = z
    else y.right = z
```

例树最后插入 5 时，`x` 依次为 `8, 3, 6, 4, NIL`。此时 `y = 4`，所以写入 `4.right = 5` 和 `5.p = 4`。若第一次插入 8，则循环一次都不进，`T.root = 8` 且 `8.p = NIL`。**同样的键集不决定树形**：将图 1 的十个键改按递增顺序插入，就只有右孩子，树高由 4 变成 9。

### 删除的工具：TRANSPLANT 只改一个入口

`TRANSPLANT(T, u, v)` 的含义是让以 `v` 为根的子树**占据 u 在父节点处的位置**。原来的入口只能是 `T.root`、`u.p.left`、`u.p.right` 三者之一。若 `v` 非空，还得设置它的反向链接 `v.p`。这个过程**不碰 `v.left` 或 `v.right`**，也不替调用者修复 `v` 原处可能留下的空位。

```
TRANSPLANT(T, u, v)
    if u.p == NIL
        T.root = v
    elseif u == u.p.left
        u.p.left = v
    else u.p.right = v
    if v ≠ NIL
        v.p = u.p
```

### 删除一个节点：两个孩子时，要看后继离它多远

原书的 `TREE-DELETE(T, z)` **已经拿到了待删节点**。按孩子数思考：叶子直接摘下；只有一个孩子，让孩子连同自己的子树顶上；有两个孩子，既不能扔掉左边，也不能扔掉右边。此时选 `y = TREE-MINIMUM(z.right)`。`y` 是后继，**必无左孩子，但可能有右孩子**。移走 `y` 后，原左子树所有键都 `≤ y.key`，原右子树其余键都 `≥ y.key`，所以 `y` 可以占据 `z` 的位置。

```
TREE-DELETE(T, z)
    if z.left == NIL                         // 包括叶子
        TRANSPLANT(T, z, z.right)
    elseif z.right == NIL
        TRANSPLANT(T, z, z.left)
    else
        y = TREE-MINIMUM(z.right)
        if y ≠ z.right                       // 后继在更深处
            TRANSPLANT(T, y, y.right)
            y.right = z.right
            y.right.p = y
        TRANSPLANT(T, z, y)                   // 两个分支都需要
        y.left = z.left
        y.left.p = y
```

**情形一：后继就是直接右孩子。** 在图 1 上删根 `z = 8`。右孩子 10 没有左孩子，所以 `y = 10`。直接做 `TRANSPLANT(T, 8, 10)`：根变为 10，`10.p = NIL`。把原左子树 3 接为 `10.left`，同时令 `3.p = 10`。**原来的 `10.right = 14` 必须不动**；此处若通用地写 `y.right = z.right`，就会让 10 指向自己。

![删除根 8 的前后：直接右孩子 10 顶上，3 成为其左孩子，14 仍是其右孩子](/clrs/figures/12-direct-successor.svg)

图 2｜粗圈标出同一个节点 10。只画发生移植的局部，3 和 14 以下各自整棵子树随根保留。

**情形二：后继在右子树更深处。** 接着删 `z = 3`。3 的右孩子是 6，但后继是 `6.left = 4`，它还有一个右孩子 5。要修两个位置：旧位置缺人，目标位置要接两棵子树。

[播放深后继移植：先看谁补上 4 的旧位，再看 4 去哪里](#deep-successor) · [看实页录屏（MP4）](media/12-deep-successor.mp4)

<!-- clrs-demo:deep-successor -->

1. **补旧位**：`TRANSPLANT(T, 4, 5)` 写 `6.left = 5`、`5.p = 6`。这时再改 `4.right` 就不会丢掉 5。
2. **接右边**：写 `4.right = 6`、`6.p = 4`。6 仍带着 5 和 7，其左侧已不再含 4。
3. **换入口**：`TRANSPLANT(T, 3, 4)` 写 `10.left = 4`、`4.p = 10`。原记录 4 占据原 3 的位置。
4. **接左边**：写 `4.left = 1`、`1.p = 4`。另一侧也接回，树中只少了原记录 3。

![删 3 后根仍是 10；原记录 4 接 1 和 6，5 在 6 的左侧，虚线是重接的四条父子边](/clrs/figures/12-deep-successor.svg)

图 3｜中途只画孩子与父指针彼此对应的连线，不把残留的单向引用当作已接好的树枝。结束时 5 留在 6 下，根的右支仍是 14 与 13。

<!-- /clrs-demo -->

两次删除后的中序分别为 `1, 3, 4, 5, 6, 7, 10, 13, 14` 和 `1, 4, 5, 6, 7, 10, 13, 14`。检查「中序有序」还不够：错写 `5.p` 可能不影响中序，却会让前驱或后继沿错误的父链上行。这里**移的是节点，不是键**：之前拿到的节点 4 的引用仍在树内，指向原来那份记录；被删掉的是节点 3。章末注记指出，若把 4 的键和数据抄进 3 再删原来的 4，外部保存的两个引用就不再有这个保证。

**定理 12.3**：插入和删除均有 `O(h)` 时间上界（含常数项为 `O(h + 1)`）。插入沿搜索路径到底；已知 `z` 的删除中，除了找后继，其余只是常数次指针改写。已知节点的叶子／单孩子删除甚至只要 `Θ(1)`；若给的是**键**而非节点，还要先付一次搜索的成本。

## 可运行实现：对同一棵树连续做两次删除

两份代码都用引用表达 `NIL`（Java 为 `null`，Python 为 `None`）。`minimum` / `maximum` 的起点须非空；`successor` / `predecessor` 和按节点删除都接收树中现有的非空节点。`delete(key)` 是便利用法，找不到返回假，重复键只删搜索命中的**一个**节点。中序用显式栈，退化长链不依赖语言的递归深度。

### Java

```java
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;

public class BST {
    static class Node {
        final int key;
        Node left, right, p;
        Node(int key) { this.key = key; }
    }
    Node root;

    public Node search(int key) {
        Node x = root;
        while (x != null && x.key != key) x = key < x.key ? x.left : x.right;
        return x;
    }

    public Node minimum(Node x) {
        while (x.left != null) x = x.left;
        return x;
    }

    public Node maximum(Node x) {
        while (x.right != null) x = x.right;
        return x;
    }

    public Node successor(Node x) {
        if (x.right != null) return minimum(x.right);
        Node y = x.p;
        while (y != null && x == y.right) { x = y; y = y.p; }
        return y;
    }

    public Node predecessor(Node x) {
        if (x.left != null) return maximum(x.left);
        Node y = x.p;
        while (y != null && x == y.left) { x = y; y = y.p; }
        return y;
    }

    public Node insert(int key) {
        Node z = new Node(key), y = null, x = root;
        while (x != null) {
            y = x;
            x = key < x.key ? x.left : x.right;
        }
        z.p = y;
        if (y == null) root = z;
        else if (key < y.key) y.left = z;
        else y.right = z;
        return z;
    }

    private void transplant(Node u, Node v) {
        if (u.p == null) root = v;
        else if (u == u.p.left) u.p.left = v;
        else u.p.right = v;
        if (v != null) v.p = u.p;
    }

    public boolean delete(int key) {
        Node z = search(key);
        if (z == null) return false;
        deleteNode(z);
        return true;
    }

    public void deleteNode(Node z) {
        if (z.left == null) transplant(z, z.right);
        else if (z.right == null) transplant(z, z.left);
        else {
            Node y = minimum(z.right);
            if (y != z.right) {
                transplant(y, y.right);
                y.right = z.right;
                y.right.p = y;
            }
            transplant(z, y);
            y.left = z.left;
            y.left.p = y;
        }
    }

    public List<Integer> inorder() {
        List<Integer> out = new ArrayList<>();
        Deque<Node> stack = new ArrayDeque<>();
        Node x = root;
        while (x != null || !stack.isEmpty()) {
            while (x != null) {
                stack.push(x);
                x = x.left;
            }
            x = stack.pop();
            out.add(x.key);
            x = x.right;
        }
        return out;
    }

    public static void main(String[] args) {
        BST t = new BST();
        for (int k : new int[]{8, 3, 10, 1, 6, 14, 4, 7, 13, 5}) t.insert(k);
        System.out.println("中序: " + t.inorder());
        System.out.println("7 的后继: " + t.successor(t.search(7)).key);
        t.delete(8);
        System.out.println("删 8 后: " + t.inorder());
        t.delete(3);
        System.out.println("删 3 后: " + t.inorder());
    }
}
```

### Python

```python
class BST:
    class Node:
        __slots__ = ("key", "left", "right", "p")

        def __init__(self, key):
            self.key = key
            self.left = self.right = self.p = None

    def __init__(self):
        self.root = None

    def search(self, key):
        x = self.root
        while x is not None and x.key != key:
            x = x.left if key < x.key else x.right
        return x

    def minimum(self, x):
        while x.left is not None:
            x = x.left
        return x

    def maximum(self, x):
        while x.right is not None:
            x = x.right
        return x

    def successor(self, x):
        if x.right is not None:
            return self.minimum(x.right)
        y = x.p
        while y is not None and x is y.right:
            x, y = y, y.p
        return y

    def predecessor(self, x):
        if x.left is not None:
            return self.maximum(x.left)
        y = x.p
        while y is not None and x is y.left:
            x, y = y, y.p
        return y

    def insert(self, key):
        z, y, x = self.Node(key), None, self.root
        while x is not None:
            y = x
            x = x.left if key < x.key else x.right
        z.p = y
        if y is None:
            self.root = z
        elif key < y.key:
            y.left = z
        else:
            y.right = z
        return z

    def _transplant(self, u, v):
        if u.p is None:
            self.root = v
        elif u is u.p.left:
            u.p.left = v
        else:
            u.p.right = v
        if v is not None:
            v.p = u.p

    def delete(self, key):
        z = self.search(key)
        if z is None:
            return False
        self.delete_node(z)
        return True

    def delete_node(self, z):
        if z.left is None:
            self._transplant(z, z.right)
        elif z.right is None:
            self._transplant(z, z.left)
        else:
            y = self.minimum(z.right)
            if y is not z.right:
                self._transplant(y, y.right)
                y.right = z.right
                y.right.p = y
            self._transplant(z, y)
            y.left = z.left
            y.left.p = y

    def inorder(self):
        out, stack = [], []
        x = self.root
        while x is not None or stack:
            while x is not None:
                stack.append(x)
                x = x.left
            x = stack.pop()
            out.append(x.key)
            x = x.right
        return out


if __name__ == "__main__":
    t = BST()
    for k in (8, 3, 10, 1, 6, 14, 4, 7, 13, 5):
        t.insert(k)
    print("中序:", t.inorder())
    print("7 的后继:", t.successor(t.search(7)).key)
    t.delete(8)
    print("删 8 后:", t.inorder())
    t.delete(3)
    print("删 3 后:", t.inorder())
```

两种语言的输出相同：

```text
中序: [1, 3, 4, 5, 6, 7, 8, 10, 13, 14]
7 的后继: 8
删 8 后: [1, 3, 4, 5, 6, 7, 10, 13, 14]
删 3 后: [1, 4, 5, 6, 7, 10, 13, 14]
```

## 复杂度与适用边界

| 操作 | 时间 | 哪些情况说明不能一概写成对数时间？ |
|---|---|---|
| SEARCH、INSERT、MINIMUM、MAXIMUM | `O(h + 1)` | 沿单链找最深端或在链尾插入要走遍所有节点；找根或取已是极值的根只需常数时间 |
| 已知节点的 SUCCESSOR、PREDECESSOR | `O(h + 1)` | 下一节点可能就是父亲，也可能必须一路爬回根再返回 `NIL` |
| 已知节点的 DELETE | `O(h + 1)` | 两个孩子时，右子树的左链可能很长；其余情形只改常数个指针 |
| `delete(key)` | `O(h + 1)` | 加上定位待删节点的搜索，不改变渐近上界 |
| INORDER-TREE-WALK | `Θ(n)` | 不论树形，每个节点都要输出 |

这里除遍历外，迭代查询、插入和删除都只需 `O(1)` 辅助空间。`h` 是树形决定的，不是键的个数的另一个写法：高度为 `h` 的二叉树最多有 `2^(h+1) − 1` 个节点，尽量填满时 `h = Θ(lg n)`，退化成链时 `h = n − 1`。`lg` 为以 2 为底的对数。若把互异键按**均匀随机排列**插入，章首指出期望高度为 `O(lg n)`，本章不证明它；不能把期望当作对某一次插入次序的承诺。若要求每次操作都有对数级最坏保证，要维护平衡（第 13 章）。

## 习题与章末思考

- **12.1-2、12.1-5｜堆也有顺序，为何不能照搬？** 最小堆只保证父键不大于孩子，不保证左、右子树的键彼此有序。BST 已经付了「安排键的位置」的成本：若任意互异键能用比较在最坏 `o(n lg n)` 内建成 BST，再加一次线性中序遍历就打破了比较排序的下界。
- **12.2-1、12.2-4｜比较沿途所有祖先，而不是只看相邻节点。** 搜 363 的候选路径 `935, 278, 347, 621, 299, 392, 358, 363` 不可能：在 347 处向右之后，再遇到 299 就已违反下界。但路径两侧与路径上的键并不能分为「全小、中间、全大」三组。保留图 1 中的 `8, 3, 6, 4, 1, 7`，搜叶子 4 走 `8 → 3 → 6 → 4`；1 在路径左侧，7 在路径右侧，却有路径上的 `8 > 7`。
- **12.2-5、12.3-4｜什么地方可以是空？** 两孩子节点的后继是右子树最左端，故无左孩子；前驱对称，无右孩子。移植允许 `v = NIL`：可能是删除叶子，也可能是摘下深处的后继，而这个后继恰好没有右孩子。根没有父亲也不是例外，改的是 `T.root`。
- **12.3-2、12.3-3｜先建树再排序。** 仅插入互异键时，后来成功搜索某个键会走过它插入时的整条路径，再多访问新节点本身。在链上逐个插入，总比较数为 `0 + 1 + ⋯ + (n − 1)`，再中序输出，最坏 `Θ(n²)`。最好树形尽量紧凑：深度为 `d` 的一层至多有 `2^d` 个节点，全树深度之和至少为 `Ω(n lg n)`，按层构建近完全树可达到，连同遍历最好为 `Θ(n lg n)`。
- **12.3-5｜先删谁会改变形状吗？** 根 2、左孩子 1、右孩子 4，4 的左孩子为 3。先删 1 再删 2，根是 4、左孩子是 3；先删 2 再删 1，根是 3、右孩子是 4。两者键集相同，却不是同一树形。
- **没有父指针时怎么办？** 只有 `x` 时不能直接爬回祖先；若还给了根且键互异，可以从根重新搜索 `x`，每次向左时记下当前节点。如果 `x` 没有右子树，最后记下的候选就是后继，没有候选就返回 `NIL`，仍只需 `O(h + 1)` 时间。这与给定 `p` 的向上算法需要的输入不同。
- **12-1｜许多相同的键。** 本章的「等键向右」在插入 `n` 个相同键时退化为右链，总时间 `Θ(n²)`。若在每个节点交替往两侧分流，等键能分得均匀，总计 `Θ(n lg n)`；若在一个节点挂同键记录链表、每次插表头，总计 `Θ(n)`；若每逢相等独立抛一枚公平硬币选方向，期望总时间为 `Θ(n lg n)`，仍可能连续选向同侧而花 `Θ(n²)`。应先说清记录身份和查询语义，再选策略。
- **12-2｜基数树不是按整键比较的 BST。** 二进制串的每一位决定下一条边，0 向左、1 向右；标出哪些节点正好是一个串的终点。先输出当前终点，再访问 0 分支、1 分支，就能把 `1011, 10, 011, 100, 0` 排成 `0, 011, 10, 100, 1011`。前缀先于它的延长串。建树并遍历花 `Θ(L)`，这里 `L` 是所有串的总长度。
- **12-3｜平均节点深度不等于树高。** 设 `P(T)` 是所有节点深度之和。挂到根下时，左右子树内每个节点深度都加一，故 `P(T) = P(T左) + P(T右) + n − 1`。随机排列的第一个键均匀决定根的秩，左右子问题与随机快排选主元后的两边同分布，所以期望总路径长为 `O(n lg n)`，除以 `n` 得期望平均深度 `O(lg n)`。这是对所有节点取平均，不是对最深节点取最大。
- **12-4｜同样的键有几种树形？** 空树也算一种，即 `b₀ = 1`。枚举左子树大小 `k = 0, …, n − 1`，左边每种形状可配右边每种形状，故 `bₙ = Σ bₖ · bₙ₋₁₋ₖ`（在该范围求和）。这是 Catalan 数；3 个互异键有 5 种树形，不是 6 种。不同插入排列可能建成同一棵树。

## 关联练习

| 题目 | 难度 | 考点 | 用本章什么 |
|------|------|------|-----------|
| [98. 验证二叉搜索树](https://leetcode.cn/problems/validate-binary-search-tree/) | 中 | BST 性质 | 中序有序 / 上下界递归 |
| [700. 二叉搜索树中的搜索](https://leetcode.cn/problems/search-in-a-binary-search-tree/) | 简 | TREE-SEARCH | §12.2 |
| [701. 二叉搜索树中的插入操作](https://leetcode.cn/problems/insert-into-a-binary-search-tree/) | 中 | TREE-INSERT | §12.3 |
| [450. 删除二叉搜索树中的节点](https://leetcode.cn/problems/delete-node-in-a-bst/) | 中 | TREE-DELETE | §12.3 四情况 |
| [173. 二叉搜索树迭代器](https://leetcode.cn/problems/binary-search-tree-iterator/) | 中 | 中序 / 后继 | §12.2 successor |
| [108. 将有序数组转换为二叉搜索树](https://leetcode.cn/problems/convert-sorted-array-to-binary-search-tree/) | 简 | 构建平衡 BST | 取中点为根 |
| [230. 二叉搜索树中第 K 小的元素](https://leetcode.cn/problems/kth-smallest-element-in-a-bst/) | 中 | 中序遍历 | §12.1 |
| [235. 二叉搜索树的最近公共祖先](https://leetcode.cn/problems/lowest-common-ancestor-of-a-binary-search-tree/) | 中 | 两键分居两侧 | 不必搜索不可能包含答案的子树 |

做 98 时注意：题目要求**严格** BST，中序应严格递增；本章允许重复键的定义只要求非递减。做 450 时注意：题目节点没有 `p`，可以由递归调用返回更新后的子树根，并让调用方接回；不能原样照抄依赖父指针的移植代码。
