# 第十章：基本数据结构（Elementary Data Structures）

把 `1, 2, 3` 依次放进三个连续的格子：接下来取出的是 `3` 还是 `1`？光看格子答不出来。**栈**把最后写入的位置当出口，**队列**把最早尚未取出的位置当出口。到了链表和树，甚至连两个对象在内存里是否相邻都不重要了；决定顺序的是它们之间的指针。

本章按第四版读：§10.1 数组、矩阵、栈和队列（第 252–258 页），§10.2 链表（第 258–264 页），§10.3 有根树（第 265–268 页）。先问**从哪里找到对象**，再问**一次操作要改哪些位置**。伪代码沿用原书的 1 起点、闭区间；Java/Python 的数组从 0 开始，换算处单独说明。

---

## 10.1 基于数组的简单数据结构

### 10.1.1 数组：一次乘加为什么就能定位元素？

设数组第一项下标为 `s`，首字节地址为 `a`，每项恰占 `b` 字节。下标 `i` 前面正好有 `i−s` 项，因此 `A[i]` 占用的**闭区间**是：

`[a + b(i−s), a + b(i−s+1) − 1]`。

例如取 `a = 1000, b = 4, s = 1`：第一项占 1000–1003，第四项前面有三项，占 1012–1015。若改成 `s = 0`，同一块内存的第四项叫 `A[3]`，地址没变。在 RAM 模型下，下标运算和一次访问各用常数时间，所以访问首项和末项都是 `Θ(1)`。

这个结论需要**连续、等宽的槽**。如果每项是一条长度不定的字符串，不能用“平均字符串长度”乘下标。常见做法是让槽里存等宽的对象引用：先用上式找到引用，再沿引用访问对象。连续的是引用，未必是字符串，更不意味着读取字符串的所有字符也只需常数时间。

### 10.1.2 矩阵：跳过几整行，还是几整列？

取原书式 (10.1) 的矩阵，行列下标从 1 起：

| | 第 1 列 | 第 2 列 | 第 3 列 |
|---|---:|---:|---:|
| 第 1 行 | 1 | 2 | 3 |
| 第 2 行 | **4** | 5 | 6 |

把 `m` 行 `n` 列存进一个数组。设行下标、列下标、一维数组下标**都从 `s` 起**。先数目标之前的元素数（偏移），再加 `s` 才是数组下标：

| 单数组的布局 | `M[i,j]` 前面有几项 | 一维下标：`s=1` | 一维下标：`s=0` |
|---|---|---|---|
| 行主序 | `(i−s)·n + (j−s)`：每跨一行跳 `n` 项 | `(i−1)·n + j` | `i·n + j` |
| 列主序 | `(j−s)·m + (i−s)`：每跨一列跳 `m` 项 | `(j−1)·m + i` | `j·m + i` |

![同一个值 4 在行主序数组排第四，在列主序数组排第二，两种布局各有六个槽](/clrs/figures/10-matrix-order.svg)

**图 10-A｜下标变，矩阵元素不变。** `M[2,1] = 4`。按行排，先跨一整行，偏移 3、一维下标 4；按列排，只越过第一列中的 1，偏移 1、下标 2。若首地址仍是 1000、每项 4 字节，两种起始地址分别是 1012 和 1004。**字节地址用偏移乘元素宽度，不是用 1 起点的下标乘。**

还有两种常见的**多数组**表示：一个含 `m` 个引用的表，每项指向一行，用 `A[i][j]` 访问；或一个含 `n` 个引用的表，每项指向一列，用 `A[j][i]` 访问。都只需常数次访问，但需要先跟随引用，不能假设两行首地址相差 `n·b`。好处是各行可以独立分配，甚至长短不一。相反，单数组布局便于连续扫描；按行主序存时，内层循环沿列下标递增就会读到相邻槽。

也可以让**同一块**中的元素相邻，而不是让整行相邻。例如把按行写着 1 至 16 的 `4 × 4` 矩阵划为四个 `2 × 2` 块，块间和块内都按行扫描，开头是 `1, 2, 5, 6 | 3, 4, 7, 8`，接着是 `9, 10, 13, 14 | 11, 12, 15, 16`。这仍表示同一个矩阵；变的是适合连续读取的邻域。

### 10.1.3 栈和队列：给数组约定入口和出口

**栈（LIFO）。** 数组 `S[1..n]` 有属性 `S.size = n`（容量，不是当前元素数）。不变式是：`0 ≤ S.top ≤ n`，有效元素恰为 `S[1..S.top]`。非空时 `S.top` 指向最新入栈的项；空栈令它为 0，绝不读取 `S[0]`。

```
STACK-EMPTY(S)
    return S.top == 0

PUSH(S, x)
    if S.top == S.size: error overflow
    S.top = S.top + 1
    S[S.top] = x

POP(S)
    if STACK-EMPTY(S): error underflow
    S.top = S.top - 1
    return S[S.top + 1]
```

向容量 3 的空栈依次压入 `1, 2, 3`，`top` 从 0 走到 3。这时再压入任何数，都要在**写入前**报上溢。第一次弹出让 `top` 回到 2，返回原格 `S[3] = 3`；以后弹出 `2, 1`。数组里即使还能看到旧的 3，它也已不属于栈。用对象引用实现时，可以顺手清空弹出的槽，免得保留已不用的对象。

**队列（FIFO）。** 若每次出队都把余下元素左移一格，一次可能移动 `Θ(n)` 项。环形队列不搬元素：让 `head` 指向下一项要读的槽，让 `tail` 指向下一项要写的槽，两者都沿同一方向前进，末槽之后回到首槽。

原书用 `Q[1..n]`，`Q.size = n` 是**物理槽数**，只允许放 `n−1` 个元素，至少留一格。有效区间是**环上的 `[head, tail)`**：从 `head` 读到 `tail` 之前，不包括 `tail`。初始 `head = tail = 1`。

```
NEXT(i, n)                     // 下标 1..n
    if i == n: return 1
    return i + 1

ENQUEUE(Q, x)
    t = NEXT(Q.tail, Q.size)
    if t == Q.head: error overflow
    Q[Q.tail] = x
    Q.tail = t

DEQUEUE(Q)
    if Q.head == Q.tail: error underflow
    x = Q[Q.head]
    Q.head = NEXT(Q.head, Q.size)
    return x
```

这里补入了习题 10.1-5 的检查。**空**是 `head == tail`；**满**是 `NEXT(tail, n) == head`。满时 `tail` 指向的槽虽然空着，却不能写：否则再前进一步，满和空就有了相同的表示。另一种设计是额外维护**当前元素数**，那样可以用满 `n` 格，但判空和判满必须换成检查计数，不能沿用上面的条件。

用 4 个物理槽走一圈。表里是原书的 1 起点下标，“队内顺序”指未来出队的顺序，而不是物理槽从左到右的顺序。

[播放四槽环队：3 留在原位，哪一个端点先回绕？](#ring-queue) · [看实页录屏（MP4）](media/10-ring-queue.mp4)

<!-- clrs-demo:ring-queue -->

| 操作 | head / tail | 队内顺序 |
|---|---|---|
| 初始 | 1 / 1 | 空 |
| 入 1、2、3 | 1 / 4 | 1、2、3 |
| 出 1 | 2 / 4 | 2、3 |
| 出 2 | 3 / 4 | 3 |
| 入 4 | 3 / 1 | 3、4 |
| 入 5 | 3 / 2 | 3、4、5 |
| 出 3 | 4 / 2 | 4、5 |
| 出 4 | 1 / 2 | 5 |
| 出 5 | 2 / 2 | 空 |

入 4：先写槽 4，写端才回到 1。入 5 后再次满，不能写槽 2。出 4：先读槽 4，读端才回到 1；5 一直在原槽。

![四个物理槽依次放着 5、空位、3、4；head 在槽 3，tail 在槽 2](/clrs/figures/10-ring-queue.svg)

**图 10-B｜入 5 后，队首仍是 3。** 从 `head` 走过槽 `3 → 4 → 1`，到 `tail` 就停。横线表示不在队列中，并不要求物理内存已擦除。0 起点的实现把同一状态写成 `head = 2, tail = 1`；此时才可直接用 `(i+1) mod n` 表示后继。

<!-- /clrs-demo -->

固定容量栈和环形队列每次只动一个槽和一个端点，插入、删除、判空都是最坏 `Θ(1)`，存储均为 `Θ(n)`。若栈满时改为分配双倍数组并复制，扩容那次就不再是常数时间，只能说连续压栈**摊还** `Θ(1)`（第 16 章）。

这条出队规则也决定搜索顺序：第 20 章的广度优先搜索用队列，先发现的节点先展开；深度优先搜索用栈（或递归调用栈），总是先继续最近一次尚未完成的探索。

---

## 10.2 链表：先分清“找到节点”和“改动链接”

数组靠下标确定次序；链表靠节点中的链接确定次序。每个节点有 `key`，还可以带卫星数据。**单向/双向**说的是可沿 `next` 还是也可沿 `prev` 走；**有序/无序**说的是沿链走时键是否有序；**循环/非循环**说的是走到表尾后会不会绕回。这是三个独立的选择。以下除非另说，讨论无序双向链表。

### 无哨兵：头尾的空指针决定分支

`L.head` 指向首节点，空表取 `NIL`；非空时头的 `prev` 和尾的 `next` 都是 `NIL`。第四版区分**在表头插入** `LIST-PREPEND(L, x)` 和**在已知节点 y 之后插入** `LIST-INSERT(x, y)`，后者不需要表对象。这里的 `x` 是尚未链接的新节点。

```
LIST-SEARCH(L, k)
    x = L.head
    while x != NIL and x.key != k: x = x.next
    return x

LIST-PREPEND(L, x)
    x.next = L.head
    x.prev = NIL
    if L.head != NIL: L.head.prev = x
    L.head = x

LIST-INSERT(x, y)
    x.next = y.next
    x.prev = y
    if y.next != NIL: y.next.prev = x
    y.next = x

LIST-DELETE(L, x)
    if x.prev != NIL: x.prev.next = x.next
    else: L.head = x.next
    if x.next != NIL: x.next.prev = x.prev
```

插在 `y` 后时，先记住**原后继**，再把它的反向链接改成指向 `x`，最后改 `y.next`。若先覆盖 `y.next`，再通过它寻找原后继，找到的就是新节点自己。删除则让左右邻居互相接手；没有左邻居说明删的是头，要改 `L.head`，没有右邻居说明删的是尾，不能写 `NIL.prev`。

搜索从头开始，已越过的节点都不含 `k`，所以遇到的第一个匹配就是答案；直到 `NIL` 仍未遇到则不存在。命中首项只需 `Θ(1)`，不存在或仅在末尾命中要 `Θ(n)`。**给定节点引用**的双向删除只改常数个指针；**给定键**的删除通常先搜索，总成本最坏仍为 `Θ(n)`。

### 哨兵：让头尾也各有一个可以改写的邻居

把一个不属于数据集合的**哑节点 `L.nil`** 接在尾和头之间。它是实际对象，不是空指针 `NIL`。`L.nil.next` 就是首节点，`L.nil.prev` 就是尾节点，不再另存 `L.head`。空表里两个方向都指回哨兵自身。这样，对环内任一节点 `u`（包括哨兵），始终有 `u.next.prev == u` 且 `u.prev.next == u`。

```
LIST-INSERT′(x, y)             // 插在 y 之后，y 可以是哨兵
    x.next = y.next
    x.prev = y
    y.next.prev = x
    y.next = x

LIST-DELETE′(x)                // x 是本表中的真实节点，绝不是哨兵
    x.prev.next = x.next
    x.next.prev = x.prev

LIST-SEARCH′(L, k)
    L.nil.key = k
    x = L.nil.next
    while x.key != k: x = x.next
    if x == L.nil: return NIL
    return x
```

在哨兵后插即头插，在 `L.nil.prev` 后插即尾插。即使只有一个数据节点 `x`，删除它时上述两行也会分别设置 `nil.next = nil`、`nil.prev = nil`，自然还原空环。**少掉的是头尾分支，不是搜索成本。** 每张表多一个哨兵；若有大量很短的表，这个常数空间也值得考虑。

`LIST-SEARCH′` 又利用了哨兵的 `key`：把要找的键临时写进去，循环必定在一圈内因**键相等**而停下，循环内不必另查是否到了末尾。循环后必须检查**对象身份**：停在哨兵是假命中，应返回 `NIL`，停在真实节点才返回节点。键须按自反的相等关系比较；实现若不想保留临时键，可以在返回前清空它。不写哨兵也可以搜索，只是要在循环中同时检查 `x != L.nil`。

![唯一的 L.nil 同时连接 c 和 a；删除 b 时，c.next 改指 a，a.prev 改指 c](/clrs/figures/10-sentinel-list.svg)

**图 10-C｜上方只有一个哨兵。** 按 `a, b, c` 头插后是 `c, b, a`。虚线是删前经过 `b` 的相邻关系；粗实线是新邻接：`c.next = a`、`a.prev = c`。不必改写 `b` 的字段，也不必触碰哨兵。删后查不存在的 `z` 会越过 `c, a`，命中临时存了 `z` 的哨兵，结果仍为“不存在”。

**换成单链表会怎样？** 已知前驱，摘下它的后继只需 `Θ(1)`；删头也只要改表头。但仅给普通节点 `x` 时，无法沿着 `x.next` 倒退找到前驱，最坏需从头找 `Θ(n)`。所谓“复制后继的键再删后继”既删不了尾，也不是摘下原对象，在外部还持有节点引用时语义不同。

---

## 10.3 表示有根树：右边的指针究竟指谁？

**二叉树。** `T.root` 是根，若它为 `NIL` 则树为空。每个节点 `x` 有 `p, left, right`；根的 `p = NIL`，没有的孩子也是 `NIL`。`left` 和 `right` 都是孩子位置，只有右孩子与只有左孩子是两种不同结构。这种表示适合第 12 章的二叉搜索树，但树的表示本身并不要求键有序。

**不定分支树。** 如果每个节点最多有一个很小的常数 `k` 个孩子，可以预留 `child₁` 到 `childₖ`。若某个节点可以有很多孩子，而绝大多数是叶子，在每个节点上按最大度数预留就很浪费。左孩子右兄弟（LCRS）换一个问题：不用直接指出“我的每个孩子是谁”，只指出“我的第一个孩子是谁”和“我的下一个兄弟是谁”。

| `x` 的字段 | 指向 | 何时为空 |
|---|---|---|
| `p` | 原树中 `x` 的父节点 | `x` 是根 |
| `left-child` | `x` 的第一个孩子 | `x` 是叶子 |
| `right-sibling` | 同一父节点下紧挨 `x` 的下一个孩子 | `x` 是最右孩子，或是根 |

![R 下指 A；A 右指 B、B 右指 C；A 下指 A1，A1 右指 A2](/clrs/figures/10-left-child-right-sibling.svg)

**图 10-D｜向下换一代，向右不换父亲。** 向下是 `left-child`，向右是 `right-sibling`，为清楚起见省略 `p`。`B.p` 是 `R` 不是 `A`；`A2.p` 是 `A` 不是 `A1`。要找 `R` 的第 3 个孩子，先到 `A`，再走两次兄弟指针到 `C`。一般地，第 `i` 个孩子（若存在，从 1 数）需要 `Θ(i)`，而父节点始终只需一次读取。

```
PREORDER(x)                    // 只访问 x 为根的子树，不访问 x 的兄弟
    if x == NIL: return
    visit(x)
    c = x.left-child
    while c != NIL:
        PREORDER(c)
        c = c.right-sibling
```

在图中先访问 `R`；处理孩子 `A` 时完整访问 `A, A1, A2`，返回 `R` 的循环后才轮到 `B, C`。所以整树先序是 `R, A, A1, A2, B, C`，但单独遍历 `A` 的子树绝不能输出 `B, C`。每个非根节点恰在其唯一父节点的孩子循环里被取到一次，因此整树遍历 `Θ(n)`；每节点固定三个链接，表示占 `Θ(n)` 空间，递归栈深度为原树高度加一（高度按边数）。若用头插常数时间添加一个孩子，必须**反向插入**才能保留想要的从左到右的顺序。

**以操作选表示。** 第 6 章的堆是完全二叉树，数组下标本身就能推算亲子关系，无需为每个节点存指针；第 19 章不相交集合的森林只需沿父指针找根，不必维护孩子链。若需要第 `i` 个孩子的随机访问，LCRS 的固定字段节省了空间，却不能像孩子数组那样直接跳到第 `i` 项。

---

## 实现：同一组输入，换成 0 起点的槽

下面两版都保留**固定容量栈**与**留一格的环形队列**。`top` 用作栈的元素数，所以下一写入槽为 `a[top]`，栈顶在 `a[top−1]`；代码中的队列参数是**物理槽数**，传 4 只容纳 3 项。矩阵函数保留起点 `s`，返回该起点下的一维**下标**；假定坐标合法，Java 版的下标可用 `int` 表示。链表的 `removeNode` / `remove_node` 只接受本表中仍在链上的数据节点。

### Java

```java
import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Objects;

public class Elementary {
    static int rowIndex(int i, int j, int cols, int s) {
        return (i - s) * cols + (j - s) + s;
    }
    static int columnIndex(int i, int j, int rows, int s) {
        return (j - s) * rows + (i - s) + s;
    }

    static class ArrayStack {
        final int[] a;
        int top;
        ArrayStack(int capacity) { a = new int[capacity]; }
        boolean isEmpty() { return top == 0; }
        void push(int x) {
            if (top == a.length) throw new IllegalStateException("overflow");
            a[top++] = x;
        }
        int pop() {
            if (isEmpty()) throw new NoSuchElementException("underflow");
            return a[--top];
        }
    }

    static class RingQueue {
        final int[] a;
        int head, tail;
        RingQueue(int slots) {
            if (slots < 1) throw new IllegalArgumentException("need a spare slot");
            a = new int[slots];
        }
        int next(int i) { return i + 1 == a.length ? 0 : i + 1; }
        boolean isEmpty() { return head == tail; }
        void enqueue(int x) {
            int t = next(tail);
            if (t == head) throw new IllegalStateException("overflow");
            a[tail] = x;
            tail = t;
        }
        int dequeue() {
            if (isEmpty()) throw new NoSuchElementException("underflow");
            int x = a[head];
            head = next(head);
            return x;
        }
    }

    static class SentinelList {
        static class Node {
            String key;
            Node prev, next;
            Node(String key) { this.key = key; }
        }
        final Node nil = new Node(null);
        SentinelList() { nil.prev = nil.next = nil; }
        Node insertAfter(Node y, String key) {
            Node x = new Node(key);
            x.next = y.next;
            x.prev = y;
            y.next.prev = x;
            y.next = x;
            return x;
        }
        Node search(String key) {
            nil.key = key;
            Node x = nil.next;
            while (!Objects.equals(x.key, key)) x = x.next;
            nil.key = null;
            return x == nil ? null : x;
        }
        void removeNode(Node x) {
            x.prev.next = x.next;
            x.next.prev = x.prev;
        }
        boolean delete(String key) {
            Node x = search(key);
            if (x == null) return false;
            removeNode(x);
            return true;
        }
        List<String> values() {
            List<String> out = new ArrayList<>();
            for (Node x = nil.next; x != nil; x = x.next) out.add(x.key);
            return out;
        }
    }

    static class TreeNode {
        final String key;
        final TreeNode p;
        TreeNode leftChild, rightSibling;
        TreeNode(String key, TreeNode p) { this.key = key; this.p = p; }
        TreeNode prependChild(String key) {
            TreeNode c = new TreeNode(key, this);
            c.rightSibling = leftChild;
            leftChild = c;
            return c;
        }
    }
    static void preOrder(TreeNode x, List<String> out) {
        if (x == null) return;
        out.add(x.key);
        for (TreeNode c = x.leftChild; c != null; c = c.rightSibling) preOrder(c, out);
    }

    public static void main(String[] args) {
        System.out.printf("矩阵: %d / %d%n", rowIndex(2, 1, 3, 1), columnIndex(2, 1, 2, 1));
        ArrayStack s = new ArrayStack(3);
        RingQueue q = new RingQueue(4);
        for (int i : new int[]{1, 2, 3}) { s.push(i); q.enqueue(i); }
        System.out.printf("栈: %d %d %d%n", s.pop(), s.pop(), s.pop());
        int first = q.dequeue(), second = q.dequeue();
        q.enqueue(4); q.enqueue(5);
        System.out.printf("队列: %d %d | %d %d %d%n", first, second, q.dequeue(), q.dequeue(), q.dequeue());

        SentinelList list = new SentinelList();
        for (String k : List.of("a", "b", "c")) list.insertAfter(list.nil, k);
        list.delete("b");
        System.out.println("链表: " + String.join(" ", list.values()));

        TreeNode root = new TreeNode("R", null);
        root.prependChild("C"); root.prependChild("B");
        TreeNode a = root.prependChild("A");
        a.prependChild("A2"); a.prependChild("A1");
        List<String> out = new ArrayList<>();
        preOrder(root, out);
        System.out.println("树: " + String.join(" ", out));
    }
}
```

### Python

```python
def row_index(i, j, cols, s):
    return (i - s) * cols + (j - s) + s


def column_index(i, j, rows, s):
    return (j - s) * rows + (i - s) + s


class ArrayStack:
    def __init__(self, capacity):
        if capacity < 0:
            raise ValueError("negative capacity")
        self.a, self.top = [None] * capacity, 0

    def is_empty(self):
        return self.top == 0

    def push(self, x):
        if self.top == len(self.a):
            raise OverflowError("overflow")
        self.a[self.top] = x
        self.top += 1

    def pop(self):
        if self.is_empty():
            raise IndexError("underflow")
        self.top -= 1
        x = self.a[self.top]
        self.a[self.top] = None
        return x


class RingQueue:
    def __init__(self, slots):
        if slots < 1:
            raise ValueError("need a spare slot")
        self.a = [None] * slots
        self.head = self.tail = 0

    def is_empty(self):
        return self.head == self.tail

    def enqueue(self, x):
        t = (self.tail + 1) % len(self.a)
        if t == self.head:
            raise OverflowError("overflow")
        self.a[self.tail] = x
        self.tail = t

    def dequeue(self):
        if self.is_empty():
            raise IndexError("underflow")
        x = self.a[self.head]
        self.a[self.head] = None
        self.head = (self.head + 1) % len(self.a)
        return x


class SentinelList:
    class Node:
        def __init__(self, key):
            self.key = key

    def __init__(self):
        self.nil = self.Node(None)
        self.nil.prev = self.nil.next = self.nil

    def insert_after(self, y, key):
        x = self.Node(key)
        x.prev, x.next = y, y.next
        y.next.prev = x
        y.next = x
        return x

    def search(self, key):
        self.nil.key = key
        x = self.nil.next
        while x.key != key:
            x = x.next
        self.nil.key = None
        return None if x is self.nil else x

    def remove_node(self, x):
        x.prev.next = x.next
        x.next.prev = x.prev

    def delete(self, key):
        x = self.search(key)
        if x is None:
            return False
        self.remove_node(x)
        return True

    def values(self):
        out, x = [], self.nil.next
        while x is not self.nil:
            out.append(x.key)
            x = x.next
        return out


class TreeNode:
    def __init__(self, key, parent=None):
        self.key, self.p = key, parent
        self.left_child = self.right_sibling = None

    def prepend_child(self, key):
        c = TreeNode(key, self)
        c.right_sibling = self.left_child
        self.left_child = c
        return c


def pre_order(x, out):
    if x is None:
        return
    out.append(x.key)
    c = x.left_child
    while c is not None:
        pre_order(c, out)
        c = c.right_sibling


if __name__ == "__main__":
    print("矩阵:", row_index(2, 1, 3, 1), "/", column_index(2, 1, 2, 1))
    s, q = ArrayStack(3), RingQueue(4)
    for i in (1, 2, 3):
        s.push(i)
        q.enqueue(i)
    print("栈:", s.pop(), s.pop(), s.pop())
    first, second = q.dequeue(), q.dequeue()
    q.enqueue(4)
    q.enqueue(5)
    print("队列:", first, second, "|", q.dequeue(), q.dequeue(), q.dequeue())

    lst = SentinelList()
    for key in ("a", "b", "c"):
        lst.insert_after(lst.nil, key)
    lst.delete("b")
    print("链表:", *lst.values())

    root = TreeNode("R")
    root.prepend_child("C")
    root.prepend_child("B")
    a = root.prepend_child("A")
    a.prepend_child("A2")
    a.prepend_child("A1")
    out = []
    pre_order(root, out)
    print("树:", *out)
```

两版程序的输出相同。队列一行中，竖线前是腾出两个槽时读出的数，竖线后是写入 4、5 之后读出的数：

```text
矩阵: 4 / 2
栈: 3 2 1
队列: 1 2 | 3 4 5
链表: c a
树: R A A1 A2 B C
```

---

## 复杂度速查：时间花在定位还是修改？

| 表示与操作 | 时间 | 为什么 |
|---|---|---|
| 数组按合法下标读写；紧密矩阵按坐标访问 | `Θ(1)` | 等宽槽，常数次寻址运算 |
| 紧密数组在头部插入/删除且保留其余顺序 | 最坏 `Θ(n)` | 找位置很快，搬移元素才贵 |
| 固定容量栈压入/弹出；环形队列入队/出队 | `Θ(1)` | 已知读写槽，无需搬移 |
| 链表找第 `k` 项（从头数） | `Θ(k)` | 必须沿链接依次走 |
| 双向链表在已知位置插入、摘下已知节点 | `Θ(1)` | 只改邻居的链接；不包含找节点 |
| 无序链表按键查找或删除 | 最坏 `Θ(n)` | 即使双向且带哨兵，也可能扫描到末尾 |
| LCRS 头插孩子、找父节点；枚举 `d` 个孩子 | `Θ(1)`；`Θ(d+1)` | 左孩子/父亲可直达；枚举需走完一条兄弟链 |

## 习题与迁移

- **10.1-1、10.1-3：用布局代替搬移。** 当行列数都是至少为 2 的二次幂，整个矩阵按 `2 × 2` 个块存储，块间和块内都按行主序：把 0 起点的行、列下标各拆成“最高位 + 余位”。一维下标依次拼上“行最高位、列最高位、行余位、列余位”，前两位选块，余位选块内元素。双栈共用 `A[1..n]` 时则可从两端相向增长；两栈栈顶分别为 `t₁, t₂`，初值 `0, n+1`，仅当 `t₁+1 == t₂` 才无槽可用。
- **10.1-5 至 10.1-8：端点怎么动？** 上文已经补上队列上下溢检查。双端队列还要允许把 `head` 向后退一格再写，以及把 `tail` 向后退一格再读，仍用环形后继/前驱，四个操作都是 `Θ(1)`。两个栈模拟队列时，入队压入输入栈，只有输出栈为空才把输入栈整个倒过去；每项最多转移一次，单次出队最坏 `Θ(n)`，操作摊还 `Θ(1)`。两个队列模拟栈则可入队 `Θ(1)`，弹出时把除最后一项外的元素转至另一队列，需 `Θ(n)`。
- **10.2-1 至 10.2-5：哪些端点必须记？** 单链表实现栈只需头指针；用它实现队列，尾插头删都要常数时间，就要维护尾指针，删掉最后一个节点时一并清空。两个**不相交**集合可用带首尾指针的无序链表破坏性拼接，`UNION` 只需常数次改链。反转单链表时保留 `prev, cur, next`，先保存后继再反转 `cur.next`，一趟 `Θ(n)`、额外 `Θ(1)` 空间。
- **10.3-3 至 10.3-5：遍历需要记住什么？** 二叉树可以显式压栈，先压右孩子再压左孩子便得到先序；任意分支树可直接用上文的 LCRS 先序。若二叉树已有父指针，又要求不改树且只用常数额外空间，可记录“上一节点、当前节点”，判断是初次从父亲进入，还是从某侧子树返回，决定下一步往哪走。
- **思考题 10-1：比较链表。** 两个比较维度是**有序/无序 × 单向/双向**。有序有助于找最小值，却可能要先线性定位插入点；双向有助于删除已知节点，不会让按键定位变成随机访问。
- **思考题 10-2：用链表实现可合并堆。** 升序链表让最小值常驻头部，却需定位新键；无序链表可头插，却要扫描才能找出最小值。如果无序集合保证不相交，且保留端点，可直接拼接；若要求集合去重却不保证不相交，不能把简单拼接当作并集。
- **思考题 10-3：有序紧凑链表。** `key[1..n]` 与 `next[1..n]` 装满节点，物理下标未必按键有序，不能直接二分。紧凑性允许等概率抽到任一节点；键各异且链有序时，可以往键更大但不超过目标的位置跳，再沿 `next` 前进。比较“先抽 `t` 次，再线性扫”的过程，期望用时为 `O(t + n/t)`（`t ≥ 1`），令 `t` 取 `√n` 量级得 `O(√n)`，不是每次最坏都只走这么多步。

### 相关练习

| 题目 | 值得带走的问题 |
|---|---|
| [155. 最小栈](https://leetcode.cn/problems/min-stack/) | 每次压栈时额外保存什么，弹出后才能恢复之前的最小值？ |
| [622. 设计循环队列](https://leetcode.cn/problems/design-circular-queue/) | 对外承诺能放 `k` 项，留一格的实现该分配几格？ |
| [232. 用栈实现队列](https://leetcode.cn/problems/implement-queue-using-stacks/) / [225. 用队列实现栈](https://leetcode.cn/problems/implement-stack-using-queues/) | 哪个操作负责颠倒到达次序？ |
| [206. 反转链表](https://leetcode.cn/problems/reverse-linked-list/) | 改写 `next` 前要保住哪个节点？ |
| [146. LRU 缓存](https://leetcode.cn/problems/lru-cache/) | 链表能常数时间摘下已知节点，但谁来按键找到它？ |
| [239. 滑动窗口最大值](https://leetcode.cn/problems/sliding-window-maximum/) | 为什么要能从队首删除过期下标、从队尾删除不再有用的候选？ |
