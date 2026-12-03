# 第十四章：动态规划

长 4 英寸的钢条可以切成 8 种有序的方案，但不管先怎么切，剩下的 2 英寸都该卖同一个最优价。为什么还要反复算这 2 英寸？**动态规划**保留的是子问题的解，不是走过的每一种方案。这里的 *programming* 指用表格求解，而非编写程序。

本章的四步是一条推理链：**刻画最优解的结构 → 递归定义最优值 → 按依赖次序算出值 → 根据计算留下的选择重构一个最优解**。最优值只有一个，达到它的方案可能不止一个；只问数值时可以省掉最后一步。以下把表项的含义、可选范围和基例一起写出。除特别说明外，公式使用书中的 1 起点编号，区间两端都包含，分析按单位成本算术计。

## 14.1 钢条切割：只猜第一段卖多长

一根长 `n` 英寸的钢条必须全部出售。每一段的长度是正整数，长 `i` 的**整段售价**为 `pᵢ`，切割免费，整根不切也合法。问最大收益 `r[n]`，以及实现它的一种切法。

示例价格表（CLRS 图 14.1）：

| 长度 i | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|--------|---|---|---|---|---|---|---|---|---|----|
| 价格 pᵢ | 1 | 5 | 8 | 9 | 10 | 17 | 17 | 20 | 24 | 30 |

`n ≥ 1` 时，有 `n−1` 个内部分界点，每点选「切」或「不切」，所以有 `2^(n−1)` 种方案。按从左到右的顺序区分 `1+3` 和 `3+1`；两者虽然收入相同，切口的位置却不同。`n = 4` 时：

| 方案 | 切法 | 收益 |
|------|------|------|
| (a) | 4 | 9 |
| (b) | 1+3 | 1+8 = 9 |
| **(c)** | **2+2** | **5+5 = 10 ← 最优** |
| (d) | 3+1 | 8+1 = 9 |
| (e) | 1+1+2 | 1+1+5 = 7 |
| (f) | 1+2+1 | 1+5+1 = 7 |
| (g) | 2+1+1 | 5+1+1 = 7 |
| (h) | 1+1+1+1 | 4 |

### 从第一刀到第一个成品

若猜**第一刀的位置** `i`，两边都还可切，便要比较整售 `pₙ` 和所有 `r[i] + r[n−i]`（`1 ≤ i < n`）。两边用料不相交；若最优方案的一边还能卖得更好，替换它不会影响另一边，却能提高总收入，矛盾。这就是**最优子结构**。

换个问法：猜最左边**已经切好、整段出售**的长度 `i`。它贡献 `pᵢ` 而不是 `r[i]`，只有右侧 `n−i` 需要继续决策。每种方案恰有这样一个首段；反过来，首段接任意合法余段也是合法方案：

```text
r[n] = max{ p[i] + r[n-i] : 1 ≤ i ≤ n }，r[0] = 0
```

取 `i = n` 时读到 `r[0] = 0`，恰好是整售，不必另列分支。对长度 4，首段依次长 1、2、3、4，候选收益是 `1+8`、`5+5`、`8+1`、`9+0`，唯一最大值 10 来自 `2+2`。

### 把调用树折成子问题图

```text
CUT-ROD(p, n)
1  if n == 0
2      return 0
3  q = −∞
4  for i = 1 to n            // 左端成品的长度；i=n 时没有切口
5      q = max{q, p[i] + CUT-ROD(p, n - i)}
6  return q
```

`CUT-ROD` 确实试遍了首段，慢在把相同的余长当成不同的问题。若 `T(j)` **数调用次数**（含当前调用），`T(0)=1`，`T(j)=1+T(0)+…+T(j−1)`；两式相减得 `T(j)=2T(j−1)`，故 4 英寸触发 16 次调用，但余长只有 0 到 4 五种。叶子数 8 是方案数，不要和调用总数混淆。

![求四英寸的收益时，直接取二英寸或两次取一英寸都要查询余长二英寸的收益](/clrs/figures/14-rod-reuse.svg)

图中只画汇合到 `r[2]` 的两条依赖路径，不表示每一步都是最优选择。完整子问题图中 `j` 向所有 `0 ≤ t < j` 连边，表示「求 `j` 需要 `t`」。共有 `n+1` 个顶点、`n(n+1)/2` 条边；每条边只需查值、加价、比较一次。

**自顶向下**的 `MEMOIZED-CUT-ROD` 建一张空备忘表，再调用 `MEMOIZED-CUT-ROD-AUX`。辅助过程先查缓存；未命中才按 `CUT-ROD` 的式子展开，把结果记在本余长名下。相当于深度优先访问这张图。**自底向上**则沿图的逆拓扑序 `0,1,…,n` 走：开始处理 `j` 时，`r[0..j−1]` 已经是最优值。两法都用 `Θ(n²)` 时间、`Θ(n)` 表空间；递归版另有最深 `Θ(n)` 的栈。

### 填收益表，同时留下切法

```text
BOTTOM-UP-CUT-ROD(p, n)
1  let r[0..n] be a new array
2  r[0] = 0
3  for j = 1 to n            // 子问题规模从小到大
4      q = −∞
5      for i = 1 to j        // 首段长度
6          q = max{q, p[i] + r[j - i]}
7      r[j] = q
8  return r[n]
```

只要最大值用上面的即可；若要**输出具体切法**，多维护一张表 s[j] = 「长度 j 时的最优第一段长度」：

```text
EXTENDED-BOTTOM-UP-CUT-ROD(p, n)
    r[0] = 0
    for j = 1 to n
        r[j] = −∞
        for i = 1 to j
            if p[i] + r[j−i] > r[j]
                r[j] = p[i] + r[j−i]
                s[j] = i
    return r, s

PRINT-CUT-ROD-SOLUTION(p, n)
    r, s = EXTENDED-BOTTOM-UP-CUT-ROD(p, n)
    while n > 0
        print s[n]
        n = n − s[n]
```

按首段从小到大试，只在**严格更好**时更新。用同一张价格表得到：

| j | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|----|
| r[j] | 0 | 1 | 5 | 8 | 10 | 13 | 17 | 18 | 22 | 25 | 30 |
| s[j] | – | 1 | 2 | 3 | 2 | 2 | 6 | 1 | 2 | 3 | 10 |

`n=7` 从 `s[7]=1` 走到 `s[6]=6`，再到 0，输出 `[1,6]`；`2+2+3` 也值 18，但不覆盖已存的首段。`n=10` 输出 `[10]`。重构花的时间等于段数，最坏 `O(n)`。

### Java 与 Python：返回值与选择，不保存整份方案

接口约定 `0 ≤ n ≤ p.length`（Python 为 `len(p)`）；实现里的 `p[i−1]` 对应长 `i` 的售价。下面不把负数当作「未计算」，因此即使给定负售价、仍要求全部卖完，也不会误选空方案。本章代码可使用 Java 17 或更高版本、Python 3.9 或更高版本。

```java
import java.util.ArrayList;
import java.util.List;

public class RodCutting {
    record Plan(long[] revenue, int[] first) {}

    static Plan bottomUp(int[] p, int n) {
        long[] r = new long[n + 1];
        int[] s = new int[n + 1];
        for (int j = 1; j <= n; j++) {
            r[j] = Long.MIN_VALUE;
            for (int i = 1; i <= j; i++) {
                long value = p[i - 1] + r[j - i];
                if (value > r[j]) { r[j] = value; s[j] = i; }
            }
        }
        return new Plan(r, s);
    }

    static long memoized(int[] p, int n) {
        long[] r = new long[n + 1];
        boolean[] known = new boolean[n + 1];
        known[0] = true;
        return lookup(p, n, r, known);
    }
    private static long lookup(int[] p, int j, long[] r, boolean[] known) {
        if (known[j]) return r[j];
        long best = Long.MIN_VALUE;
        for (int i = 1; i <= j; i++)
            best = Math.max(best, p[i - 1] + lookup(p, j - i, r, known));
        known[j] = true;
        return r[j] = best;
    }

    static List<Integer> pieces(int[] s, int n) {
        List<Integer> out = new ArrayList<>();
        while (n > 0) { out.add(s[n]); n -= s[n]; }
        return out;
    }

    public static void main(String[] args) {
        int[] p = {1,5,8,9,10,17,17,20,24,30};
        Plan plan = bottomUp(p, 10);
        System.out.println(plan.revenue()[7] + " " + pieces(plan.first(), 7)); // 18 [1, 6]
    }
}
```

**Python**：

```python
from functools import cache

def bottom_up_cut_rod(p, n):
    r, s = [0] * (n + 1), [0] * (n + 1)
    for j in range(1, n + 1):
        r[j], s[j] = p[0] + r[j - 1], 1
        for i in range(2, j + 1):
            value = p[i - 1] + r[j - i]
            if value > r[j]:
                r[j], s[j] = value, i
    return r, s

def memoized_cut_rod(p, n):
    @cache
    def aux(j):
        if j == 0:
            return 0
        return max(p[i - 1] + aux(j - i) for i in range(1, j + 1))
    return aux(n)

def pieces(s, n):
    out = []
    while n:
        out.append(s[n])
        n -= s[n]
    return out

p = [1, 5, 8, 9, 10, 17, 17, 20, 24, 30]
r, s = bottom_up_cut_rod(p, 10)
assert (r[7], pieces(s, 7)) == (18, [1, 6])
```

### 两种改题方式

- **按密度贪心**（14.1-2）忽略了余料。取 `p=(1,20,33,36)`、`n=4`：密度最大的是长 3 的段（每英寸 11），它留下不好卖的 1 英寸，共得 34；两个长 2 的段能卖 40。
- **带切割成本**（习题 14.1-3）：每切一刀收成本 c，则递归式改为 `r[n] = max( p[n], max{ p[i] + r[n-i] - c : 1 ≤ i < n } )`——注意「不切」那一项不减 c。

## 14.2 矩阵链乘法：猜最后一次相乘的位置

### 不换矩阵次序，只换括号

给出 `n ≥ 1` 个矩阵的尺寸 `p₀,…,pₙ`，其中 `Aᵢ` 为 `pᵢ₋₁ × pᵢ`。结合律保证括号不改变乘积，**不**允许交换矩阵。本题只规划乘法次序，并不读取矩阵元素。成本模型是普通的 `RECTANGULAR-MATRIX-MULTIPLY(A,B,C,p,q,r)`：对 `p × r` 个输出格各做 `q` 次乘加，把 `AB` 累加到 `C`，共 `pqr` 次标量乘法；若只要 `AB`，`C` 从零开始。

例：A₁(10×100)、A₂(100×5)、A₃(5×50)：

| 括号顺序 | 计算量 | 合计 |
|---------|--------|------|
| ((A₁A₂)A₃) | 10·100·5 = 5000，再 10·5·50 = 2500 | **7500** |
| (A₁(A₂A₃)) | 100·5·50 = 25000，再 10·100·50 = 50000 | **75000** |

只改括号，标量乘法数就差 10 倍。能否试遍所有括号？单个矩阵只有一种写法；`n > 1` 时最后一次乘法把链分成 `k` 个和 `n−k` 个，两边的括号任意搭配，故 `P(n) = Σ P(k)P(n−k)`（`1 ≤ k < n`）。这是第 `n−1` 个卡特兰数：4 个矩阵有 5 种，方案数最终按 `Θ(4ⁿ/n^(3/2))` 增长。

### 区间必须允许两端都移动

设 `m[i,j]` 是计算 `Aᵢ…Aⱼ` 的最小标量乘法数。任何非单矩阵的括号化总有**最后一次**乘法，形如 `(Aᵢ…Aₖ)(Aₖ₊₁…Aⱼ)`。两边乘积的尺寸固定为 `pᵢ₋₁ × pₖ` 与 `pₖ × pⱼ`，和各自内部的括号无关。因此可以用更便宜的左括号化替换原左边，而不改变右边和合并成本；若原来号称最优，就不可能有这种改进。右边同理。

**递归式**：两个子问题各算一次，再加最后相乘的 `pᵢ₋₁·pₖ·pⱼ`：

```text
m[i][j] = 0                                          （i == j）
m[i][j] = min{ m[i][k] + m[k+1][j] + p[i-1]·p[k]·p[j] : i ≤ k < j }   （i < j）
```

注意子问题必须**两端都可变**（i、j 都动）——若只允许 A₁…Aⱼ 形式，断出来的右半截 Aₖ₊₁…Aⱼ 就不在状态空间里（CLRS 14.3 的「子问题空间先简后扩」原则）。

**填表顺序**：`m[i,k]` 和 `m[k+1,j]` 都属于更短的链，因此按链长从小到大填。开始新链长时，所有更短区间都已完成，同一链长的区间不相互依赖。

```text
MATRIX-CHAIN-ORDER(p, n)              // p = ⟨p0, p1, ..., pn⟩
1  let m[1..n, 1..n], s[1..n-1, 2..n] be new tables
2  for i = 1 to n
3      m[i, i] = 0                    // 链长 1：无需乘法
4  for l = 2 to n                     // l = 链长
5      for i = 1 to n - l + 1
6          j = i + l - 1
7          m[i, j] = ∞
8          for k = i to j - 1         // 试遍所有断点
9              q = m[i, k] + m[k+1, j] + p[i-1]·p[k]·p[j]
10             if q < m[i, j]
11                 m[i, j] = q
12                 s[i, j] = k        // 记住最优断点
13 return m and s
```

**重构**：`s[i,j]` 记录最优断点，查询它便知道左右子链，递归打印括号即可：

```text
PRINT-OPTIMAL-PARENS(s, i, j)
1  if i == j
2      print "A"i
3  else print "("
4       PRINT-OPTIMAL-PARENS(s, i, s[i, j])
5       PRINT-OPTIMAL-PARENS(s, s[i, j] + 1, j)
6       print ")"
```

### 把六个矩阵排出最优次序

输入维度 p = ⟨30, 35, 15, 5, 10, 20, 25⟩（6 个矩阵：30×35、35×15、15×5、5×10、10×20、20×25）。

**m 表**（只用上三角；每条对角线 = 同一链长，按 l=2,3,… 逐对角线填写）：

| m | j=1 | j=2 | j=3 | j=4 | j=5 | j=6 |
|---|-----|-----|-----|-----|-----|-----|
| **i=1** | 0 | 15750 | 7875 | 9375 | 11875 | **15125** |
| **i=2** | | 0 | 2625 | 4375 | 7125 | 10500 |
| **i=3** | | | 0 | 750 | 2500 | 5375 |
| **i=4** | | | | 0 | 1000 | 3500 |
| **i=5** | | | | | 0 | 5000 |
| **i=6** | | | | | | 0 |

**s 表**（最优断点 k）：

| s | j=2 | j=3 | j=4 | j=5 | j=6 |
|---|-----|-----|-----|-----|-----|
| **i=1** | 1 | 1 | 3 | 3 | 3 |
| **i=2** | | 2 | 3 | 3 | 3 |
| **i=3** | | | 3 | 3 | 3 |
| **i=4** | | | | 4 | 5 |
| **i=5** | | | | | 5 |

原书演示 m[2][5] 的三选一（可以对照 m 表手动验证）：

```text
k=2: m[2][2] + m[3][5] + p1·p2·p5 = 0    + 2500 + 35·15·20 = 13000
k=3: m[2][3] + m[4][5] + p1·p3·p5 = 2625 + 1000 + 35·5·20  = 7125  ← 最优
k=4: m[2][4] + m[5][5] + p1·p4·p5 = 4375 + 0    + 35·10·20 = 11375
```

从 s 表读重构路径：s[1][6] = 3 → ((A₁A₂A₃)(A₄A₅A₆))；s[1][3] = 1 → (A₁(A₂A₃))；s[4][6] = 5 → ((A₄A₅)A₆)。最终 **`((A1(A2A3))((A4A5)A6))`**，与原书一致。

![六矩阵在 k=3 分开，最后把 30×5 和 5×25 的两个子积相乘](/clrs/figures/14-chain-split.svg)

图中两个子积分别已经花了 7875 和 3500 次乘法。根还需 `30×5×25=3750` 次，合计 `15125`，不是只挑最后一项最小的断点。共有 `n(n+1)/2` 个区间；长 `l` 有 `n−l+1` 个区间，每个试 `l−1` 个断点，总试探数为 `(n³−n)/6`，因此时间 `Θ(n³)`、空间 `Θ(n²)`。沿 `s` 重建的二叉树有 `n` 个叶、`n−1` 个内部结点，不再遍历全部断点。

### Java 与 Python：成本和断点分表存

实现约定所有维度为正，Java 的候选总成本可用 `long` 表示。把第一个乘数转成 `long`，否则可能在存入成本表之前就已发生 `int` 溢出。两份代码只使用 `m` 的上三角和 `s` 的严格上三角。

```java
public class MatrixChain {
    record Plan(long[][] cost, int[][] split) {}
    static Plan matrixChainOrder(int[] p) {
        int n = p.length - 1;
        long[][] m = new long[n + 1][n + 1];
        int[][] s = new int[n + 1][n + 1];
        for (int len = 2; len <= n; len++)
            for (int i = 1, j = len; j <= n; i++, j++) {
                for (int k = i; k < j; k++) {
                    long v = m[i][k] + m[k + 1][j] + (long)p[i - 1] * p[k] * p[j];
                    if (k == i || v < m[i][j]) { m[i][j] = v; s[i][j] = k; }
                }
            }
        return new Plan(m, s);
    }

    static String printOptimalParens(int[][] s, int i, int j) {
        StringBuilder out = new StringBuilder();
        append(s, i, j, out);
        return out.toString();
    }
    private static void append(int[][] s, int i, int j, StringBuilder out) {
        if (i == j) { out.append('A').append(i); return; }
        int k = s[i][j];
        out.append('('); append(s, i, k, out); append(s, k + 1, j, out); out.append(')');
    }
    public static void main(String[] args) {
        Plan p = matrixChainOrder(new int[]{30,35,15,5,10,20,25});
        System.out.println(p.cost()[1][6] + " " + printOptimalParens(p.split(), 1, 6));
        // 15125 ((A1(A2A3))((A4A5)A6))
    }
}
```

**Python**：

```python
def matrix_chain_order(p):
    n = len(p) - 1
    m = [[0] * (n + 1) for _ in range(n + 1)]
    s = [[0] * (n + 1) for _ in range(n + 1)]
    for l in range(2, n + 1):                        # 链长
        for i in range(1, n - l + 2):
            j = i + l - 1
            m[i][j] = float('inf')
            for k in range(i, j):
                q = m[i][k] + m[k + 1][j] + p[i - 1] * p[k] * p[j]
                if q < m[i][j]:
                    m[i][j], s[i][j] = q, k
    return m, s

def print_optimal_parens(s, i, j):
    out = []
    def visit(i, j):
        if i == j:
            out.append(f"A{i}")
        else:
            k = s[i][j]
            out.append("(")
            visit(i, k)
            visit(k + 1, j)
            out.append(")")
    visit(i, j)
    return "".join(out)

m, s = matrix_chain_order([30, 35, 15, 5, 10, 20, 25])
assert (m[1][6], print_optimal_parens(s, 1, 6)) == (15125, "((A1(A2A3))((A4A5)A6))")
```

## 14.3 动态规划的要素：什么时候能把子问题存起来？

### 独立是对一个选择而言，重叠是对不同计算而言

先假装有人告诉你某个最优选择，问：**它留下哪些必须求解的部分？** 再作剪贴论证：把其中一个部分替换成同状态下更好的解，整个解是否仍合法、其他成本是否原封不动？两个问题都答「是」，才能推出该部分必已最优。最后撤去这个假设，枚举所有可能选择。钢条猜首段，只剩一个余长；矩阵链猜断点，同时要两个互不挤占矩阵的子积。这叫同一次选择下子问题可以**独立**求解。

在不同选择或它们的后续步骤中，相同状态却可能再次出现。六矩阵例中，`m[3,4]` 在计算 `[2,4]`、`[1,4]`、`[3,5]`、`[3,6]` 时各会用到一次；这种**重叠**才是缓存节省时间的来源。归并排序虽然也递归，但每次处理的是不同的下标区间；保存已排序子区间不能消去同类的重复调用。斐波那契也是一个小对照：求 `F(5)` 的朴素二叉递归会计算 `F(3)` 两次；逐项从 `F(0)=0,F(1)=1` 算到 `F(5)=5` 时，只留最近两项就够了。

**反例：同一幅无权有向图，问最短路和问最长简单路径。**

![沿实线 ①②③ 从 q 经 s、t 到 r，再沿 ④ 接回 t；圈出的 t 被访问两次](/clrs/figures/14-path-independence.svg)

图中的 `q→r→t` 是从 `q` 到 `t` 的一条最长简单路径（2 条边，与 `q→s→t` 并列）。但是 `q→r` 可以换成更长的 `q→s→t→r` 吗？接回 `r→t` 后会第二次到 `t`，不是简单路径。只用端点当状态，忘了左边已经用掉哪些顶点。反之，若 `w` 在一条无权最短路上，两段各自必最短：任何严格更短的替换都会产生更短的行走；即使有环，去掉环还能缩短，仍与原来的最短性矛盾。

这不是说「不能做 DP」。例如可以把已访问集合也编码进状态以禁止重访，但 `n` 个顶点的子集有 `2ⁿ` 个。**重叠不保证多项式时间**；先数不同状态，再对每个状态加总实际转移成本。钢条的长度若有产量上限，单凭余长也不再够用；矩阵链若只记右端，不可能表示所有右子链。选状态的准则是：尽量小，但对所有后续决定都要足够。

贪心算法也用到最优子结构，区别在于它还需要一个证明：**能否在不知道子问题最优值前就安全地锁定一个选择？** 钢条的最高密度反例正是否定答案；矩阵链的每一种断点都给出一个合法方案，但要比较左右成本才知道选哪个。

### 同一递归式，为什么有指数和立方两种时间？

对矩阵链直接照公式递归的 `RECURSIVE-MATRIX-CHAIN` 不会把所有完整括号串列出来，却会重复求相同区间。精确数调用，长 1 有 `C(1)=1`，长 `t>1` 有 `C(t)=1+2Σ C(h)`（`1 ≤ h < t`）；前后相减，`C(t)=3C(t−1)=3^(t−1)`。顶层有几种切法与整棵树有多少次调用，不是一回事。

书中的 `MEMOIZED-MATRIX-CHAIN` 以 `∞` 初始化成本表，`LOOKUP-CHAIN` 命中就返回，否则才试断点。下面用缓存键 `(i,j)` 表达同一个过程；缓存属于本次维度序列，不能跨不同的 `p` 共用：

```python
from functools import cache

def memoized_matrix_chain(p):
    @cache
    def lookup(i, j):
        if i == j:
            return 0
        return min(lookup(i, k) + lookup(k + 1, j) + p[i - 1] * p[k] * p[j]
                   for k in range(i, j))
    return lookup(1, len(p) - 1)

assert memoized_matrix_chain([30, 35, 15, 5, 10, 20, 25]) == 15125
```

每个未命中的区间只展开一次；每试一个断点只发起两次子调用。即使同一表项命中很多次，这些查表也已算进断点总数。对完整矩阵链，所有区间都会被用到，两种 DP 都是 `Θ(n³)` 时间、`Θ(n²)` 表空间；递推省去调用栈，记忆化在只访问局部状态的问题中可以少算。选择表则是另一种节省：若只留 `m`，重构时每一格要重新试断点；有 `s` 就能一次取到断点。下一节的 LCS 每格只有常数个方向，情况会不同。

## 14.4 最长公共子序列：用两个前缀作状态

### 保序，不必连续

子序列由**严格递增**的下标选出，不要求连续。`ABCBDAB` 的第 2、3、5、7 个字符组成 `BCDB`。再给 `Y=BDCABA`，`BCA` 是公共子序列，却不一定最长。暴力枚举长度 `m` 的 `X` 的所有下标子集有 `2ᵐ` 种；与其记哪些位置选过，不如只问两个前缀能匹配多长。子串则要求连续，不能直接套这道题的转移。

**定理 14.1（LCS 的最优子结构）**：设两个非空串分别长 `m,n`，`Z` 是任一 LCS，长 `k`。若 `k>0`，用 `zₖ` 表示 `Z` 的末位：

| 情形 | 结论 | 直觉 |
|------|------|------|
| xₘ == yₙ | zₖ 等于它，且去掉 zₖ 后是两个短一位前缀的 LCS | 若最末匹配的值不是这个字符，便可把两端共同的字符追加上去；若前缀还能更长，接回该字符后也更长，均矛盾 |
| xₘ ≠ yₙ 且 zₖ ≠ xₘ | Z 是 Xₘ₋₁ 与 Y 的 LCS | xₘ 用不上，砍掉 |
| xₘ ≠ yₙ 且 zₖ ≠ yₙ | Z 是 X 与 Yₙ₋₁ 的 LCS | yₙ 用不上，砍掉 |

相等时**可以**配对这两个末位，不等于每一种下标匹配都必须用它们（重复字符尤其如此）。不等时 `zₖ` 至少不同于一个末尾；丢掉不用的那个不影响该解。另一方向可能也最优，必须比较。若公共子序列为空，两种删法也都合法。

### 长度表与方向表

`c[i,j]` 对应 `X` 的前 `i` 个字符和 `Y` 的前 `j` 个字符；它的下标是**前缀长度**。在从 0 起算的字符串中，两个末位是 `x[i−1]`、`y[j−1]`。以下公式仍用书中的 1 起点字符编号。

```text
c[i][j] = 0                                    （i=0 或 j=0，空前缀）
c[i][j] = c[i-1][j-1] + 1                      （x[i] == y[j]）
c[i][j] = max{ c[i-1][j], c[i][j-1] }          （不等：两种砍法取优）
```

每格只看左、上、左上，逐行从左到右可以保证三个前驱都已就绪。失配时若上、左相等，以下统一**优先向上**，以便复现同一条路径；这只是选定一个最优解，不影响长度。

```text
LCS-LENGTH(X, Y, m, n)
1  let b[1..m, 1..n] and c[0..m, 0..n] be new tables
2  for i = 1 to m:  c[i, 0] = 0
3  for j = 0 to n:  c[0, j] = 0
4  for i = 1 to m                  // 行优先填表
5      for j = 1 to n
6          if x[i] == y[j]
7              c[i, j] = c[i-1, j-1] + 1
8              b[i, j] = "↖"
9          elseif c[i-1, j] ≥ c[i, j-1]
10             c[i, j] = c[i-1, j]
11             b[i, j] = "↑"
12         else c[i, j] = c[i, j-1]
13             b[i, j] = "←"
14 return c and b
```

### 追一条真正的回溯路径

X = ⟨A, B, C, B, D, A, B⟩（行，m=7），Y = ⟨B, D, C, A, B, A⟩（列，n=6）。表格内容为 `c值+方向`：

| i \ j | 0 | 1 B | 2 D | 3 C | 4 A | 5 B | 6 A |
|-------|---|-----|-----|-----|-----|-----|-----|
| 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 1 A | 0 | 0↑ | 0↑ | 0↑ | 1↖ | 1← | 1↖ |
| 2 B | 0 | 1↖ | 1← | 1← | 1↑ | 2↖ | 2← |
| 3 C | 0 | 1↑ | 1↑ | 2↖ | 2← | 2↑ | 2↑ |
| 4 B | 0 | 1↖ | 1↑ | 2↑ | 2↑ | 3↖ | 3← |
| 5 D | 0 | 1↑ | 2↖ | 2↑ | 2↑ | 3↑ | 3↑ |
| 6 A | 0 | 1↑ | 2↑ | 2↑ | 3↖ | 3↑ | 4↖ |
| 7 B | 0 | 1↖ | 2↑ | 2↑ | 3↑ | 4↖ | 4↑ |

**回溯路径**（从右下角 c[7][6] = 4 出发，只有走 ↖ 才收字）。[播放：逐格回溯再反读](#lcs-traceback) · [看实页录屏（MP4）](media/14-lcs-traceback.mp4)

<!-- clrs-demo:lcs-traceback -->

![从 X=ABCBDAB、Y=BDCABA 的右下角沿粗框回溯，只有四个斜箭头收字](/clrs/figures/14-lcs-traceback.svg)

`(7,6)↑ → (6,6)↖ 收 A → (5,5)↑ → (4,5)↖ 收 B → (3,4)← → (3,3)↖ 收 C → (2,2)← → (2,1)↖ 收 B → (1,0) 停`。特别看 `(2,2)`：此处是 `B` 对 `D`，不能收字。逆序读得 `BCBA`，长度 4；`BDAB` 是另一条长度 4 的公共子序列。

<!-- /clrs-demo -->

![粗框标出 X 和 Y 的四对匹配字符，分别连读成 BCBA](/clrs/figures/14-lcs-alignment.svg)

图中 `·` 只是为对齐而留的空位，不是输入字符。所取下标在 `X` 中是 `(2,3,4,6)`，在 `Y` 中是 `(1,3,5,6)`；两边都严格递增。没有斜向移动的步骤只跳字符，不产生输出。

回溯伪代码（O(m+n)，每步至少缩一个下标）：

```text
PRINT-LCS(b, X, i, j)              // 初始调用 PRINT-LCS(b, X, m, n)
1  if i == 0 or j == 0
2      return
3  if b[i, j] == "↖"
4      PRINT-LCS(b, X, i-1, j-1)
5      print x[i]
6  elseif b[i, j] == "↑"
7      PRINT-LCS(b, X, i-1, j)
8  else PRINT-LCS(b, X, i, j-1)
```

### 要输出序列，还是只要长度？

- 要序列：不必保存 `b`。字符相同走左上，不同则比较上、左的 `c` 值，便可在 `O(m+n)` 时间重放这条路径。完整 `c` 有 `(m+1)(n+1)` 格。
- 只要长度：用较短串作列，保留一行和一个旧对角值。**从左到右**更新；改写前的 `row[j]` 是「上」，新 `row[j−1]` 是「左」，临时变量是旧「左上」。通常写作 `Θ(mn)` 时间（两串非空）、`O(min(m,n)+1)` 辅助空间。这样不能再沿历史格直接回溯。

**Java**：

```java
public class LCS {
    /** 只求长度：把短串横放，diag 是更新前的左上值。此例按 UTF-16 代码单元比较。 */
    public static int lcsLength(String x, String y) {
        if (x.length() < y.length()) return lcsLength(y, x);
        int[] row = new int[y.length() + 1];
        for (int i = 0; i < x.length(); i++) {
            int diag = 0;
            for (int j = 1; j < row.length; j++) {
                int up = row[j];
                row[j] = x.charAt(i) == y.charAt(j - 1) ? diag + 1 : Math.max(up, row[j - 1]);
                diag = up;
            }
        }
        return row[y.length()];
    }

    /** 输出一个 LCS（不用 b 表，从 c 表现推方向） */
    public static String lcs(String x, String y) {
        int m = x.length(), n = y.length();
        int[][] c = new int[m + 1][n + 1];
        for (int i = 1; i <= m; i++)
            for (int j = 1; j <= n; j++)
                if (x.charAt(i - 1) == y.charAt(j - 1)) c[i][j] = c[i - 1][j - 1] + 1;
                else c[i][j] = Math.max(c[i - 1][j], c[i][j - 1]);
        char[] out = new char[c[m][n]];
        int i = m, j = n, pos = out.length;
        while (i > 0 && j > 0) {
            if (x.charAt(i - 1) == y.charAt(j - 1)) { out[--pos] = x.charAt(i - 1); i--; j--; }
            else if (c[i - 1][j] >= c[i][j - 1]) i--;
            else j--;
        }
        return new String(out);              // 从右向左填，结果已经正序
    }
    public static void main(String[] args) {
        System.out.println(lcsLength("ABCBDAB", "BDCABA") + " " + lcs("ABCBDAB", "BDCABA"));
        // 4 BCBA
    }
}
```

**Python**（附滚动数组空间优化版）：

```python
def lcs(x, y):
    """返回 (长度, 一个LCS)。时间 Θ(mn)"""
    m, n = len(x), len(y)
    c = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if x[i - 1] == y[j - 1]:
                c[i][j] = c[i - 1][j - 1] + 1
            else:
                c[i][j] = max(c[i - 1][j], c[i][j - 1])
    i, j, out = m, n, []
    while i > 0 and j > 0:
        if x[i - 1] == y[j - 1]:
            out.append(x[i - 1]); i -= 1; j -= 1
        elif c[i - 1][j] >= c[i][j - 1]:
            i -= 1
        else:
            j -= 1
    return c[m][n], "".join(reversed(out))   # → (4, 'BCBA')

def lcs_length_rolling(x, y):
    if len(x) < len(y):
        x, y = y, x
    row = [0] * (len(y) + 1)
    for ch in x:
        diag = 0
        for j, other in enumerate(y, 1):
            up = row[j]
            row[j] = diag + 1 if ch == other else max(up, row[j - 1])
            diag = up
    return row[-1]

assert lcs("ABCBDAB", "BDCABA") == (4, "BCBA")
assert lcs_length_rolling("ABCBDAB", "BDCABA") == 4
```

## 14.5 最优二叉搜索树：查不到也要付费

### 比较的不是树高，而是平均访问结点数

用 BST 查词时，命中有序键 `k₁ < … < kₙ` 的概率分别是 `p₁,…,pₙ`。查不到的词可能小于 `k₁`、大于 `kₙ`，或严格介于相邻两键之间。这 `n+1` 个互斥区间用外部叶 `d₀,…,dₙ` 表示，概率为 `q₀,…,qₙ`，全部 `p` 和 `q` 非负且总和为 1。中序排列是 `d₀,k₁,d₁,…,kₙ,dₙ`，不能把失败概率任意挪到别的叶子。

本节按书的模型数**访问的结点**：根深度为 0，命中键 `kᵢ` 花 `depth(kᵢ)+1`；失败时最后访问的外部叶也算一次，花 `depth(dᵢ)+1`。所以期望代价是 `Σ pᵢ(depth(kᵢ)+1) + Σ qᵢ(depth(dᵢ)+1)`。若另一种模型只数和真实键的比较，失败时少一次，总期望少 `Σ qᵢ`；两种模型的最优树相同，但代价值不同。

最优 BST 不一定最低，也不一定选命中概率最大的键作根。原因在于改变一个根会让整片子树连同失败区间一起升降；单个键的概率并不反映这个总效果。

### 为什么每个候选根都加同一个 w？

BST 的中序次序决定每棵子树必须占据连续键 `kᵢ…kⱼ` 及其间隙 `dᵢ₋₁…dⱼ`。`e[i,j]` 是把这棵子树当独立树、用**原概率**计算的最小加权代价，不再除以该区间的概率和。若根是 `kᵣ`，左右区间为 `[i,r−1]`、`[r+1,j]`；取任一更便宜的同区间子树替换，都保持中序以及下沉的总概率不变，因此左右子树必须分别最优。

原来两棵子树的每个结点都多访问一层，额外代价是 `w[i,r−1] + w[r+1,j]`；访问新根自身还贡献 `pᵣ`。这三项恰好合成 `w[i,j]`，并非把已经计入的 `pᵣ` 再加一次：

```text
w[i][j] = pᵢ + … + pⱼ + qᵢ₋₁ + … + qⱼ      （概率和；递推 O(1)：w[i][j] = w[i][j-1] + pⱼ + qⱼ）
e[i][j] = min{ e[i][r-1] + e[r+1][j] + w[i][j] : i ≤ r ≤ j }
e[i][i-1] = qᵢ₋₁                              （只有虚拟键的“空”子树）
```

空区间 `j=i−1` **不是没有结点**：它只有一片 `dᵢ₋₁`，所以 `e[i,i−1]=w[i,i−1]=qᵢ₋₁`。例如单键 `k₁` 有 `w[1,1]=0.05+0.15+0.10=0.30`；`e[1,1]=0.05+0.10+0.30=0.45`，正好是命中一次与两种未命中各两次的加权和。

```text
OPTIMAL-BST(p, q, n)
1  let e[1..n+1, 0..n], w[1..n+1, 0..n], root[1..n, 1..n] be new tables
2  for i = 1 to n + 1
3      e[i, i-1] = q[i-1]
4      w[i, i-1] = q[i-1]
5  for l = 1 to n                    // 区间长度
6      for i = 1 to n - l + 1
7          j = i + l - 1
8          e[i, j] = ∞
9          w[i, j] = w[i, j-1] + p[j] + q[j]
10         for r = i to j            // 试遍所有根
11             t = e[i, r-1] + e[r+1, j] + w[i, j]
12             if t < e[i, j]
13                 e[i, j] = t
14                 root[i, j] = r
15 return e and root
```

固定区间先算一次权重，再试不同根。每个长度为 `l` 的区间试 `l` 个根，合计 `n(n+1)(n+2)/6` 次，时间 `Θ(n³)`、表空间 `Θ(n²)`。用 `w` 的递推，每个区间的权重只需一次常数工作；即使改成在枚举根**之前**逐项求和，总体仍为立方阶，并不是填 `w` 本身让算法从四次降为三次。习题 14.5-4 的进一步改进利用了最优根的单调性，而非单靠更快求概率和。

### 同时核对候选根、整棵树和未命中代价

p = ⟨0.15, 0.10, 0.05, 0.10, 0.20⟩，q = ⟨0.05, 0.10, 0.05, 0.05, 0.05, 0.10⟩。

**e 表**（e[i][j]，i 行 j 列；对角线下方是 j = i−1 的基准行）：

| e | j=0 | j=1 | j=2 | j=3 | j=4 | j=5 |
|---|-----|-----|-----|-----|-----|-----|
| **i=1** | 0.05 | 0.45 | 0.90 | 1.25 | 1.75 | **2.75** |
| **i=2** | | 0.10 | 0.40 | 0.70 | 1.20 | 2.00 |
| **i=3** | | | 0.05 | 0.25 | 0.60 | 1.30 |
| **i=4** | | | | 0.05 | 0.30 | 0.90 |
| **i=5** | | | | | 0.05 | 0.50 |
| **i=6** | | | | | | 0.10 |

对全区间 `w[1,5]=1`，根 `r=1,2,3,4,5` 的候选代价分别是 `3.05, 2.75, 2.80, 2.75, 2.85`。例如 `r=2` 读出 `e[1,1]+e[3,5]+1=0.45+1.30+1=2.75`。依序扫描并在严格更小时更新，留下较小的并列根 `k₂`；概率最大的 `k₅` 反而只能得到至少 2.85。

![圈是命中键，虚线框是未命中区间；从深度 0 的 k₂ 沿粗直边走到深度 4 的 d₂，连虚叶共访问五次](/clrs/figures/14-optimal-bst.svg)

从 `root[1,5]=2` 读出根，向左取 `[1,1]` 得 `k₁`，向右取 `[3,5]` 得 `k₅`；`k₅` 左侧 `[3,4]` 的根是 `k₄`，它又以 `k₃` 为左孩子。区间一空就输出相应的 `d`，而不是把叶子省略。譬如落在 `k₂` 与 `k₃` 之间的查询走 `k₂→k₅→k₄→k₃→d₂`，贡献 `0.05×5=0.25`。

独立从图按深度验算：真实键 `k₁…k₅` 贡献 `0.30+0.10+0.20+0.30+0.40=1.30`；外部叶 `d₀…d₅` 贡献 `0.15+0.30+0.25+0.25+0.20+0.30=1.45`，合计 **2.75**。原书图 14.9(a) 同样以 `k₂` 为根但让 `k₄` 作右孩子、`k₃,k₅` 作其孩子，较矮却需 2.80。优化平均代价不等于最小化最坏深度。

### Java 与 Python：用整数权重保留真正的并列

两份实现接收同一单位的非负**整数频数**，`p[0]=0` 仅占位，`q[0]` 是有效数据，两数组均长 `n+1`。把书例乘 100 可得整数，不用浮点误差打破并列；一般将最终加权代价除以总频数（要求正）便是期望访问数。Java 假设加权和均在 `long` 范围。只算树形不必存整张 `w`：下面保持与伪代码相同的区间长度顺序，用 `w[i]` 从 `w[i,j−1]` 滚动到 `w[i,j]`。

```java
public class OptimalBST {
    record Plan(long[][] cost, int[][] root) {}

    static Plan optimalBST(int[] p, int[] q) {
        int n = q.length - 1;
        long[][] e = new long[n + 2][n + 1];
        int[][] root = new int[n + 1][n + 1];
        long[] w = new long[n + 2];
        for (int i = 1; i <= n + 1; i++)
            e[i][i - 1] = w[i] = q[i - 1];
        for (int len = 1; len <= n; len++)
            for (int i = 1, j = len; j <= n; i++, j++) {
                w[i] += (long)p[j] + q[j];
                for (int r = i; r <= j; r++) {
                    long v = e[i][r - 1] + e[r + 1][j] + w[i];
                    if (r == i || v < e[i][j]) { e[i][j] = v; root[i][j] = r; }
                }
            }
        return new Plan(e, root);
    }

    public static void main(String[] args) {
        Plan t = optimalBST(new int[]{0,15,10,5,10,20}, new int[]{5,10,5,5,5,10});
        System.out.println(t.cost()[1][5] / 100.0 + " k" + t.root()[1][5]); // 2.75 k2
    }
}
```

**Python**：

```python
def optimal_bst(p, q):
    n = len(q) - 1
    e = [[0] * (n + 1) for _ in range(n + 2)]
    root = [[0] * (n + 1) for _ in range(n + 1)]
    w = [0] * (n + 2)
    for i in range(1, n + 2):
        e[i][i - 1] = w[i] = q[i - 1]
    for length in range(1, n + 1):
        for i in range(1, n - length + 2):
            j = i + length - 1
            w[i] += p[j] + q[j]
            for r in range(i, j + 1):
                value = e[i][r - 1] + e[r + 1][j] + w[i]
                if r == i or value < e[i][j]:
                    e[i][j], root[i][j] = value, r
    return e, root

def construct_optimal_bst(root, i, j):
    if i > j:
        return f"d{j}"  # 空区间 [j+1,j] 恰好对应 d_j
    r = root[i][j]
    return (f"k{r}", construct_optimal_bst(root, i, r - 1),
            construct_optimal_bst(root, r + 1, j))

e, root = optimal_bst([0,15,10,5,10,20], [5,10,5,5,5,10])
assert (e[1][5], root[1][5]) == (275, 2)
assert construct_optimal_bst(root, 1, 1) == ("k1", "d0", "d1")
```

## 对照：最优值写在哪里，方案从哪里读？

| 问题 | 固定哪一步 | 必须先知道什么 | 表里留下的选择 | 算值时间 |
|---|---|---|---|---|
| 钢条 | 售出左端长 `i` 的一段 | 余长 `n−i` 的最优收益 | 从 `s[n]` 开始逐段减掉首段 | `Θ(n²)` |
| 矩阵链 | 最后一次乘法的断点 `k` | 两个短链的成本；外形由端点决定 | `s[i,j]` 指向两棵括号子树 | `Θ(n³)` |
| LCS | 匹配两端，或舍去一个末位 | 左上、上、左的前缀长度 | 跟随 `b`，或从完整 `c` 和原串还原方向 | `Θ(mn)`（两串非空） |
| 最优 BST | 子树的根 `kᵣ` | 两侧的加权代价，含空子树 `q` | 读 `root[i,j]`，区间一空即落到 `d` | `Θ(n³)` |

## 章末练习与迁移

### 从同一张表读出不同信息

| 原书练习 | 自检 |
|---|---|
| 14.1-4：循环能减半吗？ | 先把整售 `pₙ` 单列。若至少有两段，一定有一段不长于 `⌊n/2⌋`，而且改变段的先后次序不改变售价；让这段排在最左，就只需在 `1 ≤ i ≤ ⌊n/2⌋` 中比较 `p[i]+r[n−i]`。朴素递归仍是指数级（`n≥4` 时至少包含规模 `n−1,n−2` 的调用），记忆化仍为 `Θ(n²)`。 |
| 14.2-1：换维度 | `p=(5,10,3,12,5,50,6)` 的最优成本是 2010，括号为 `((A1A2)((A3A4)(A5A6)))`。画树数一次：6 个叶、5 个乘法结点。 |
| 14.3-4：只看最后一乘 | `p=(8,11,7,13,4)` 若每次最小化 `p[i−1]·p[k]·p[j]`，仅挑了便宜的合并，不计子链成本；贪心得 1204，最优是 1024。 |
| 14.4-1：换成二进制串 | `10010101` 与 `010110110` 的一个 LCS 为 `100110`，长 6；把两串交换，长度不变，并列时读出的序列却可能不同。 |
| 14.5-4：少试一些根 | 可一致地选取最优根使 `root[i,j−1] ≤ root[i,j] ≤ root[i+1,j]`（`i<j`）。同长度区间的搜索范围首尾相接，所有范围长度相加为 `O(n)`，`n` 种长度共 `Θ(n²)`。这里不是说所有并列根都能随意选。 |

### 章末思考题：题意改动，到底改哪一个状态？

| 原书问题 | 尝试定义子问题 |
|---|---|
| 14-1 DAG 的最长简单路径；14-7 Viterbi | 前者沿拓扑序读终点的前驱，不会因重复顶点而失效。后者的图可以有环，却要匹配指定长度的声音序列：把「已经读了几项」也当一维，只沿匹配下一声音的边转移；求最可能路径就比较前缀概率乘边概率，另记前驱。 |
| 14-2 最长回文子序列；14-5 编辑距离 | 回文考察同一串的两个端点；编辑考察两个串各自的前缀。操作集合变动就要改变可选前驱；交换相邻字符的 `twiddle` 一次消费两边各两个字符。 |
| 14-3 双调欧氏旅行商；14-4 整齐排版 | 双调回路按横坐标排序后可看成两条从左往右的链，记录已经覆盖的前缀和两条链的端点，无需记录任意子集。排版只需枚举最后一行从哪个单词开始；放不下的行不合法，末行不收行尾空格的立方罚分。 |
| 14-6 公司晚会；14-8 接缝裁剪 | 晚会在每棵子树记根参加／不参加的最优值，若根参加，各直属孩子只能不参加。接缝在每行选一个像素，列号相对上一行最多差 1；固定末端后只比较至多三个前驱。 |
| 14-9 断字符串；14-11 库存规划 | 一刀的代价是**切之前**那段的长度，故区间要保留两个边界。库存要保留「第几个月、月末还剩多少台」，否则无法判断当月产量、超额人工费和仓储费。 |
| 14-10 投资策略；14-12 签球员 | 同样数额的年末财富，因当前投资不同，下次换项费用可能不同。签球员则按位置分组，每组可不签或只签一人；用「前几个位置、剩余预算」枚举选择，记录选择才能返回名单而不只是总 WAR。 |

章末注记中，Bellman 在 1955 年开始系统研究动态规划，1957 年出版专著。本章算法不等于问题的复杂度下界：Hu 与 Shing 给出矩阵链的 `O(n lg n)` 算法；对固定大小的字符集和 `n ≤ m`，Masek 与 Paterson 的 LCS 算法可达 `O(mn/lg n)`。不要把「填满这张表需要这么久」误解成「一切算法都需要这么久」。

### 在线练习：把四个状态迁移到新题

- 钢条的「选一段再看剩余容量」可迁移到 [322 零钱兑换](https://leetcode.cn/problems/coin-change/)；先说明是恰好凑出金额，还是不超过上限。
- 从矩阵链或最优 BST 的区间出发试 [1039 多边形三角剖分](https://leetcode.cn/problems/minimum-score-triangulation-of-polygon/) 和 [1547 切棍子的最小成本](https://leetcode.cn/problems/minimum-cost-to-cut-a-stick/)。同是枚举断点，局部代价分别是一个三角形的分数和当前整根棍长。
- 对照 [1143 最长公共子序列](https://leetcode.cn/problems/longest-common-subsequence/)、[1035 不相交的线](https://leetcode.cn/problems/uncrossed-lines/) 和 [583 两个字符串的删除操作](https://leetcode.cn/problems/delete-operation-for-two-strings/)：最后一题保留一条 LCS 即可，删除次数是 `m+n−2·LCS长度`。

以下选读保留几种常见状态及其短实现。Java 练习代码为方法片段，放入同一练习类，使用 `java.util.Arrays`；树形题使用平台的 `TreeNode(val,left,right)`。除另作说明外，Java 数值与中间结果假设可用 `int` 表示。

### 线性状态：哪些历史还会影响下一步？

[70 爬楼梯](https://leetcode.cn/problems/climbing-stairs/) 每次走 1 或 2 级，到第 `i` 级的方案数为前两项之和，`n=5` 有 8 种；[746 最小花费爬楼梯](https://leetcode.cn/problems/min-cost-climbing-stairs/) 则取两种出发方式的最小代价，`cost=[10,15,20]` 时为 15。两者都只需滚动两个数。

在斐波那契的初值 `F(0)=0,F(1)=1` 下，把「当前项、下一项」同时推进即可。若照定义递归，两棵子树会分别计算同一个 `F(i−2)`；滚动算法每项只算一次。以下比较只数算术操作；Java 的 `long` 结果限于 `0 ≤ n ≤ 92`。

```java
public long fib(int n) {
    if (n == 0) return 0;
    long prev = 0, cur = 1;
    for (int i = 1; i < n; i++) {
        long next = prev + cur;
        prev = cur; cur = next;
    }
    return cur;
}
```

```python
def fib(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a

assert fib(10) == 55
```

#### 街区里的选与不选

[198 打家劫舍](https://leetcode.cn/problems/house-robber/)：相邻两家不能同时偷。`dp[i] = max(dp[i-1], dp[i-2] + nums[i])`（不偷 i / 偷 i）。

`nums=[2,7,9,3,1]` 时，选下标 `0,2,4` 得到 `2+9+1=12`：

| i | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| nums[i] | 2 | 7 | 9 | 3 | 1 |
| dp[i] | 2 | 7 | max(7, 2+9)=**11** | max(11, 7+3)=**11** | max(11, 11+1)=**12** |

```java
public int rob(int[] nums) {
    int a = 0, b = 0;                    // a=dp[i-2], b=dp[i-1]
    for (int x : nums) {
        int c = Math.max(b, a + x);
        a = b; b = c;
    }
    return b;
}
```

```python
def rob(nums):
    a = b = 0                            # a = dp[i-2], b = dp[i-1]
    for x in nums:
        a, b = b, max(b, a + x)
    return b
```

[213 打家劫舍 II](https://leetcode.cn/problems/house-robber-ii/) 的街区成环：只有一户时直接取其金额；至少两户时拆成「不偷头」和「不偷尾」两个线性问题，取两者最大值（`[2,3,2] → 3`）。

#### 股票的冷冻期也是状态

若卖出后有一个冷冻日，每天收盘分为持股 `hold`、今天刚卖出的 `sold`、可休息的空仓 `rest`。只准从昨天的 `rest` 买入，不能从昨天的 `sold` 买入；从 `sold` 转入 `rest` 消耗了冷冻日。同一天的三个新值都要从**昨天**取数。

[121 一次交易](https://leetcode.cn/problems/best-time-to-buy-and-sell-stock/)：边扫边维护「历史最低价」（[7,1,5,3,6,4] → 5）：

```java
public int maxProfit(int[] prices) {
    int minPrice = Integer.MAX_VALUE, best = 0;
    for (int p : prices) {
        minPrice = Math.min(minPrice, p);
        best = Math.max(best, p - minPrice);
    }
    return best;
}
```

```python
def max_profit(prices):
    lo, best = float('inf'), 0
    for x in prices:
        lo = min(lo, x)
        best = max(best, x - lo)
    return best
```

[309 含冷冻期](https://leetcode.cn/problems/best-time-to-buy-and-sell-stock-with-cooldown/)：`[1,2,3,0,2]` 可在第 1 天买、第 2 天卖，第 3 天冷冻，第 4 天买、第 5 天卖，总收益 3：

```java
public int maxProfitCooldown(int[] prices) {
    if (prices.length == 0) return 0;
    int hold = -prices[0], sold = Integer.MIN_VALUE, rest = 0;
    for (int i = 1; i < prices.length; i++) {
        int p = prices[i];
        int prevSold = sold;
        sold = hold + p;                     // 今天卖出
        hold = Math.max(hold, rest - p);     // 今天买入（只能从 rest 买）
        rest = Math.max(rest, prevSold);     // 今天休息
    }
    return Math.max(sold, rest);
}
```

```python
def max_profit_cooldown(prices):
    hold, sold, rest = float('-inf'), float('-inf'), 0
    for x in prices:
        hold, sold, rest = max(hold, rest - x), hold + x, max(rest, sold)
    return max(sold, rest)
```

其余变体全是同一状态机的参数化：[122 不限次数](https://leetcode.cn/problems/best-time-to-buy-and-sell-stock-ii/)（也可贪心：累加所有上涨段——这是第 15 章的引子）、[714 含手续费](https://leetcode.cn/problems/best-time-to-buy-and-sell-stock-with-transaction-fee/)、[123](https://leetcode.cn/problems/best-time-to-buy-and-sell-stock-iii/)/[188](https://leetcode.cn/problems/best-time-to-buy-and-sell-stock-iv/) 限 k 次（加一维「已交易次数」）。

#### 网格与解码

[62 不同路径](https://leetcode.cn/problems/unique-paths/)：`dp[j] += dp[j-1]`（滚动数组），3×7 → 28；[63](https://leetcode.cn/problems/unique-paths-ii/) 加障碍（障碍格置 0）；[64 最小路径和](https://leetcode.cn/problems/minimum-path-sum/) 把 `+` 换成 `min` 加权重。[91 解码方法](https://leetcode.cn/problems/decode-ways/)：爬楼梯变体，注意 `0` 不能单独解码的边界。

### 背包：同一段能用几次？

#### 0-1 背包为什么逆序？

**问题**：n 件物品（重量 wt、价值 val），容量 W，每件**最多选一次**，求最大价值。

```text
dp[i][w] = max{ dp[i-1][w],  dp[i-1][w - wt[i]] + val[i] }
                不选第 i 件        选第 i 件
```

下表 `i` 指前 `i` 件物品，容量是「至多」而非「恰好」。`wt=[2,3,4,5]`、`val=[3,4,5,6]`、`W=5`，前两件一起装入，价值 7。容量放不下新物品时只继承上一行。

填满 `n` 行、`W+1` 列需 `O(nW)` 时间。这是**伪多项式**界：容量 `W` 是数值，输入用二进制写它只需约 `lg W` 位。压成一行节省空间，并没有改变这里的时间界。

| dp[i][w] | w=0 | w=1 | w=2 | w=3 | w=4 | w=5 |
|----------|-----|-----|-----|-----|-----|-----|
| i=0（无物品） | 0 | 0 | 0 | 0 | 0 | 0 |
| i=1（wt2 val3） | 0 | 0 | 3 | 3 | 3 | 3 |
| i=2（wt3 val4） | 0 | 0 | 3 | 4 | 4 | **7** |
| i=3（wt4 val5） | 0 | 0 | 3 | 4 | 5 | 7 |
| i=4（wt5 val6） | 0 | 0 | 3 | 4 | 5 | 7 |

**空间压缩到一维的关键**：转移要读 `dp[i-1][w-wt]`（**上一行、更小的 w**）。若用一行数组且 **w 从大到小（逆序）**遍历，则 `dp[w-wt]` 还没被本轮覆盖、仍是上一行的值——正确；若正序，`dp[w-wt]` 已是本轮新值，相当于同一件物品被选了多次（那就变成完全背包了）。

[播放：见证旧 dp[2] 在哪一步被覆盖](#knapsack-old-row) · [看实页录屏（MP4）](media/14-knapsack-old-row.mp4)

<!-- clrs-demo:knapsack-old-row -->

![倒扫到 w=4 时，格 2 仍存旧 0；正扫到同一容量，格 2 已存本轮的 3](/clrs/figures/14-knapsack-old-row.svg)

| 扫描 | 格 2 的来源 | 格 4 |
|---|---|---:|
| 倒扫 `5→4→3→2` | **旧 0**；还没写 `w=2` | `0+3=3` |
| 错序 `2→3→4` | **新 3**；已经拿过第 1 件 | `3+3=6`（重复拿） |

正确的第 1 行是 `0,0,3,3,3,3`。第 2 件重 3、值 4，倒扫首步 `w=5` 读**上一轮**留下的 `dp[2]=3`，写 `max(3,3+4)=7`。

<!-- /clrs-demo -->

```java
public int knapsack01(int W, int[] wt, int[] val) {
    int[] dp = new int[W + 1];
    for (int i = 0; i < wt.length; i++)
        for (int w = W; w >= wt[i]; w--)     // 逆序：每件只能用一次
            dp[w] = Math.max(dp[w], dp[w - wt[i]] + val[i]);
    return dp[W];
}
```

```python
def knapsack_01(W, wt, val):
    dp = [0] * (W + 1)
    for i in range(len(wt)):
        for w in range(W, wt[i] - 1, -1):    # 逆序
            dp[w] = max(dp[w], dp[w - wt[i]] + val[i])
    return dp[W]
```

**LeetCode 里的 0-1 背包**：
- [416 分割等和子集](https://leetcode.cn/problems/partition-equal-subset-sum/)：和为 sum/2 的子集是否存在 → 布尔型 0-1 背包（`dp[t] |= dp[t-x]`），[1,5,11,5] → true。
- [1049 最后一块石头的重量 II](https://leetcode.cn/problems/last-stone-weight-ii/)：分成两堆最小差 = sum − 2·（不超过 sum/2 的最大装法）。
- [494 目标和](https://leetcode.cn/problems/target-sum/)：± 号分配 → 正集和 = (sum+target)/2 的**计数**背包（[1,1,1,1,1], target=3 → 5 种）。
- [474 一和零](https://leetcode.cn/problems/ones-and-zeroes/)：二维容量（0 和 1 的数量各一维）。

```python
def find_target_sum_ways(nums, target):
    s = sum(nums)
    if (s + target) % 2 or s < abs(target):
        return 0
    pos = (s + target) // 2                  # 正数子集的和
    dp = [0] * (pos + 1)
    dp[0] = 1
    for x in nums:
        for t in range(pos, x - 1, -1):      # 逆序（0-1）
            dp[t] += dp[t - x]
    return dp[pos]
```

#### 完全背包的组合与排列

每件物品**可重复选**：一维数组 + **正序**遍历容量即可（本轮新值允许再用，正好表达「重复」）。

| 问法 | 循环顺序 | 含义 | 代表题 |
|------|---------|------|--------|
| 最大价值 / 最小数量 | 外层物品 or 外层容量均可（求 max/min） | 极值不关心顺序 | [322 零钱兑换](https://leetcode.cn/problems/coin-change/) |
| **方案数（组合）** | **外层物品**，内层容量正序 | 「1+2」与「2+1」算同一种 | [518 零钱兑换 II](https://leetcode.cn/problems/coin-change-2/) |
| **方案数（排列）** | **外层容量**，内层物品 | 「1+2」与「2+1」算两种 | [377 组合总和 IV](https://leetcode.cn/problems/combination-sum-iv/) |

```java
public int coinChange(int[] coins, int amount) {     // 最少硬币数，[1,2,5]&11 → 3
    int INF = amount + 1;
    int[] dp = new int[amount + 1];
    Arrays.fill(dp, INF);
    dp[0] = 0;
    for (int a = 1; a <= amount; a++)
        for (int c : coins)
            if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
    return dp[amount] > amount ? -1 : dp[amount];
}

public int changeCount(int amount, int[] coins) {    // 组合数，5&[1,2,5] → 4
    int[] dp = new int[amount + 1];
    dp[0] = 1;
    for (int c : coins)                              // 外层物品 → 组合
        for (int a = c; a <= amount; a++)
            dp[a] += dp[a - c];
    return dp[amount];
}
```

```python
def coin_change(coins, amount):
    dp = [amount + 1] * (amount + 1)
    dp[0] = 0
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a:
                dp[a] = min(dp[a], dp[a - c] + 1)
    return -1 if dp[amount] > amount else dp[amount]

def change_count(amount, coins):
    dp = [0] * (amount + 1)
    dp[0] = 1
    for c in coins:                      # 外层物品 → 组合数
        for a in range(c, amount + 1):
            dp[a] += dp[a - c]
    return dp[amount]
```

> **「恰好装满」vs「不超过容量」的初始化**：求极值且要求恰好装满时，除 dp[0]=0 外全初始化 ±∞（不可达标记）；「不超过」则全 0（什么都不装总合法）。

### 子序列：哪一个位置必须选？

#### 最长严格递增子序列

`dp[i]` 是**必须以 `nums[i]` 结尾**的 LIS 长度。它至少是 1；对所有 `j<i` 且 `nums[j]<nums[i]` 的位置，用 `dp[j]+1` 更新它。答案是所有 `dp[i]` 的最大值而非最后一项，这给出 `O(n²)` 算法。

`nums=[10,9,2,5,3,7,101,18]` 的结尾状态：

| i | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| nums[i] | 10 | 9 | 2 | 5 | 3 | 7 | 101 | 18 |
| dp[i] | 1 | 1 | 1 | 2 | 2 | 3 | 4 | 4 |

`O(n lg n)` 的长度算法改记 `tails[k]`：在**已读前缀**中，所有长度 `k+1` 的严格递增子序列的最小末项。任意一条长 `k+2` 的递增序列删去末项，就有长 `k+1`、末项更小的前缀，故 `tails` 严格递增。新数 `x` 替换第一个 `≥ x` 的尾值（若不存在就追加）：在它前一格的序列后确实能接上 `x`，较小尾值不会损害以后的延长机会。

| 读到 x | tails 变化 | tails |
|--------|-----------|-------|
| 10 |  append | [10] |
| 9 | 替换 10 | [9] |
| 2 | 替换 9 | [2] |
| 5 | append | [2, 5] |
| 3 | 替换 5 | [2, 3] |
| 7 | append | [2, 3, 7] |
| 101 | append | [2, 3, 7, 101] |
| 18 | 替换 101 | [2, 3, 7, 18] |

最终长度为 4。`tails` 的各格可能来自互不兼容的时刻：例如输入 `[3,5,6,2]`，最后的 `[2,5,6]` 并非原数组的子序列。要按习题 14.4-6 **输出**一条 LIS，还须记录每个尾值的下标及前驱链；下面两段只求长度。

```java
public int lengthOfLIS(int[] nums) {                 // O(n log n)
    int len = 0;
    int[] tails = new int[nums.length];
    for (int x : nums) {
        int lo = 0, hi = len;                        // 找 tails[0..len) 中第一个 >= x
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (tails[mid] < x) lo = mid + 1; else hi = mid;
        }
        tails[lo] = x;
        if (lo == len) len++;
    }
    return len;
}
```

```python
from bisect import bisect_left

def length_of_lis(nums):                             # O(n log n)
    tails = []
    for x in nums:
        i = bisect_left(tails, x)                    # 第一个 >= x
        if i == len(tails):
            tails.append(x)
        else:
            tails[i] = x
    return len(tails)
```

进阶：[354 俄罗斯套娃信封](https://leetcode.cn/problems/russian-doll-envelopes/)（宽度升序、同宽高度降序后对高度求 LIS）、[673 最长递增子序列的个数](https://leetcode.cn/problems/number-of-longest-increasing-subsequence/)。

#### 编辑距离

`dp[i,j]` 表示把 `a` 前 `i` 个字符变成 `b` 前 `j` 个的最少单位操作数。末位相同可直接继承左上格；不同时在三种操作中取较小者再加 1：

- **删除** word1 的末尾 → `dp[i-1][j]`
- **插入** word2 的末尾 → `dp[i][j-1]`
- **替换** → `dp[i-1][j-1]`

`horse → ros` 需要 3 步：`horse → rorse → rose → ros`，依次替换首字母、删除中间的 `r`、删除末尾的 `e`。

| | ε | r | o | s |
|---|---|---|---|---|
| ε | 0 | 1 | 2 | 3 |
| h | 1 | 1 | 2 | 3 |
| o | 2 | 2 | 1 | 2 |
| r | 3 | 2 | 2 | 2 |
| s | 4 | 3 | 3 | 2 |
| e | 5 | 4 | 4 | **3** |

```java
public int minDistance(String a, String b) {
    int m = a.length(), n = b.length();
    int[][] dp = new int[m + 1][n + 1];
    for (int i = 0; i <= m; i++) dp[i][0] = i;       // 全删
    for (int j = 0; j <= n; j++) dp[0][j] = j;       // 全插
    for (int i = 1; i <= m; i++)
        for (int j = 1; j <= n; j++)
            if (a.charAt(i - 1) == b.charAt(j - 1))
                dp[i][j] = dp[i - 1][j - 1];
            else
                dp[i][j] = 1 + Math.min(dp[i - 1][j - 1],
                               Math.min(dp[i - 1][j], dp[i][j - 1]));
    return dp[m][n];
}
```

```python
def min_distance(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        dp[i][0] = i
    for j in range(n + 1):
        dp[0][j] = j
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]
            else:
                dp[i][j] = 1 + min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]
```

若只准删，两边都保留一条 LCS 即可；这里允许单位成本替换，失配时不能遗漏左上格。原书思考题 14-5 另给六种带价操作；例如 `kill` 可一次删去剩余源后缀，并非普通的逐字删除。

#### 回文子序列

[516 最长回文子序列](https://leetcode.cn/problems/longest-palindromic-subsequence/) 对应思考题 14-2。单字符区间值为 1，空区间为 0，长区间若两端相等就取中间值加 2，否则去掉一端取较大者。`bbbab → bbbb`，`character → carac`。长度也等于串与反转串的 LCS 长度；但任取一条 LCS 的字符序列不保证回文，输出方案时按区间两端对称回溯更直接。

### 区间：戳气球为什么要猜最后一步？

[312 戳气球](https://leetcode.cn/problems/burst-balloons/)：戳破气球 i 得 coins[left]·coins[i]·coins[right]，左右邻居随戳破动态变化。

**正向想（先戳哪个）状态无法独立**——戳破中间的气球后，左右两段就「粘连」了，子问题不再独立。**逆向想：枚举区间 (i, j) 内最后一个被戳破的气球 k**。此时 i、j 还在（边界），左右开区间已被清空，收益 = dp[i][k] + dp[k][j] + a[i]·a[k]·a[j]，子问题天然独立：

```java
public int maxCoins(int[] nums) {
    int n = nums.length;
    int[] a = new int[n + 2];
    a[0] = a[n + 1] = 1;                             // 虚拟边界
    System.arraycopy(nums, 0, a, 1, n);
    int[][] dp = new int[n + 2][n + 2];              // dp[i][j]：开区间 (i,j) 内最大收益
    for (int len = 3; len <= n + 2; len++)           // 区间长度（含两端边界）
        for (int i = 0; i + len - 1 <= n + 1; i++) {
            int j = i + len - 1;
            for (int k = i + 1; k < j; k++)          // k = 区间内最后戳破的气球
                dp[i][j] = Math.max(dp[i][j],
                    dp[i][k] + dp[k][j] + a[i] * a[k] * a[j]);
        }
    return dp[0][n + 1];                             // [3,1,5,8] → 167
}
```

```python
def max_coins(nums):
    a = [1] + nums + [1]
    n = len(a)
    dp = [[0] * n for _ in range(n)]
    for length in range(3, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            for k in range(i + 1, j):
                dp[i][j] = max(dp[i][j],
                               dp[i][k] + dp[k][j] + a[i] * a[k] * a[j])
    return dp[0][n - 1]                              # [3,1,5,8] → 167
```

同骨架：[1039 多边形三角剖分](https://leetcode.cn/problems/minimum-score-triangulation-of-polygon/)、[546 移除盒子](https://leetcode.cn/problems/remove-boxes/)、[1000 合并石头的最低成本](https://leetcode.cn/problems/minimum-cost-to-merge-stones/)、[1547 切棍子的最小成本](https://leetcode.cn/problems/minimum-cost-to-cut-a-stick/)（= CLRS 思考题 14-9「断字符串」）。

### 树形状态：一次后序访问返回两个值

标志：在树的 DFS 里，每个节点返回「以它为根的子问题答案」的**结构体/元组**。

[337 打家劫舍 III](https://leetcode.cn/problems/house-robber-iii/) 是原书思考题 14-6 的二叉树版本。以一个结点为根，固定「不选、选」两种情况，各求子树的最优值：

```java
public int rob(TreeNode root) {
    int[] r = dfs(root);
    return Math.max(r[0], r[1]);
}
private int[] dfs(TreeNode node) {
    if (node == null) return new int[]{0, 0};        // {不抢, 抢}
    int[] l = dfs(node.left), rr = dfs(node.right);
    int notRob = Math.max(l[0], l[1]) + Math.max(rr[0], rr[1]);
    int rob = node.val + l[0] + rr[0];               // 抢本节点 ⇒ 孩子不能抢
    return new int[]{notRob, rob};
}
```

```python
def rob_tree(root):
    def dfs(node):
        if not node:
            return (0, 0)                            # (不抢, 抢)
        l, r = dfs(node.left), dfs(node.right)
        return (max(l) + max(r), node.val + l[0] + r[0])
    return max(dfs(root))
```

层序输入 `[3,2,3,null,3,null,1]`：两个叶子分别返回 `(0,3)`、`(0,1)`；中间两个结点返回 `(3,2)`、`(1,3)`；根返回 `(6,7)`。选根便不能选两个孩子，但仍可选两个孙子，合计 `3+3+1=7`。

[124 二叉树最大路径和](https://leetcode.cn/problems/binary-tree-maximum-path-sum/)：**返回值**（单边最大贡献，供父节点用）与**全局答案**（经过本点的完整路径）分离——路径不能「分叉」上行，所以返回 `val + max(左, 右)`，而答案用 `val + 左 + 右` 更新：

```python
def max_path_sum(root):
    best = float('-inf')
    def gain(node):
        nonlocal best
        if not node:
            return 0
        l = max(0, gain(node.left))                  # 负贡献直接丢弃
        r = max(0, gain(node.right))
        best = max(best, node.val + l + r)           # 完整路径：左右都要
        return node.val + max(l, r)                  # 贡献给父节点：只能选一边
    gain(root)
    return best                                      # [-10,9,20,null,null,15,7] → 42
```

### 集合状态：给旅行商记下已访问的城市

给出非空完全图的非负整数距离矩阵（对角线为 0），从 0 出发，恰好访问每座城市一次再回到 0。若只记「当前城市」，就可能重复访问；`dp[mask,i]` 同时记已访问集合以及终点 `i`。初值只允许 `dp[1,0]=0`；从可达状态向每个未访问的 `j` 延长一条边，最后才计回到 0 的费用。单城市直接返回 0。Java 用 `int` 掩码并假设 `n ≤ 20`、表能放入内存。

```java
public long tsp(int[][] dist) {
    int n = dist.length;
    long[][] dp = new long[1 << n][n];
    for (long[] row : dp) Arrays.fill(row, Long.MAX_VALUE);
    dp[1][0] = 0;                                    // 从城市 0 出发
    for (int mask = 1; mask < (1 << n); mask++)
        for (int i = 0; i < n; i++) {
            if (dp[mask][i] == Long.MAX_VALUE) continue;
            for (int j = 0; j < n; j++) {
                if ((mask & (1 << j)) != 0) continue;
                int nm = mask | (1 << j);
                dp[nm][j] = Math.min(dp[nm][j], dp[mask][i] + dist[i][j]);
            }
        }
    int full = (1 << n) - 1;
    long ans = Long.MAX_VALUE;
    for (int i = 0; i < n; i++)
        if (dp[full][i] != Long.MAX_VALUE)
            ans = Math.min(ans, dp[full][i] + dist[i][0]);
    return ans;                                      // 时间 O(n^2·2^n)，空间 O(n·2^n)
}
```

```python
def tsp(dist):
    n = len(dist)
    INF = float('inf')
    dp = [[INF] * n for _ in range(1 << n)]
    dp[1][0] = 0
    for mask in range(1, 1 << n):
        for i in range(n):
            if dp[mask][i] == INF:
                continue
            for j in range(n):
                if mask & (1 << j):
                    continue
                nm = mask | (1 << j)
                dp[nm][j] = min(dp[nm][j], dp[mask][i] + dist[i][j])
    full = (1 << n) - 1
    return min(dp[full][i] + dist[i][0] for i in range(n))
```

例如距离矩阵的三行依次为 `[0,2,9]`、`[1,0,6]`、`[3,7,0]`，两种回路代价是 `2+6+3=11` 和 `9+7+1=17`，答案为 11。时间 `O(n²·2ⁿ)`、空间 `O(n·2ⁿ)`：缓存确实消除了重复，但这里的不同状态数本身就是指数级。这正是 14.3「先数状态，再数转移」的用途。
