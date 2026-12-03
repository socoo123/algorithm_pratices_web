# 第三十章：多项式与快速傅里叶变换

乘 `(1 + 2x)(3 + 4x)`，要把两条不同的路汇到同一项：`1 · 4x` 和 `2x · 3` 都落在 `x¹`，所以它的系数是 `10`。换个问题：积在 `x = 1` 处的值是多少？只要把两个值相乘：`3 · 7 = 21`。同一个乘积，第一种表示要把下标相加、归并同类项，第二种表示在每个位置只乘一次。

**要让这条绕路划算，必须同时解决两个问题：取多少个点才不丢掉积？取哪些点才换得快？** 30.1 用次数回答第一个问题，30.2 用单位根、DFT 与逆 DFT 回答第二个问题；30.3 把同一棵递归树接成并行电路。信号处理中，DFT 描述离散信号在各个频率上的分量；这里把它当作一张多项式求值表来读，不需要信号处理背景。

## 30.1 表示多项式：在系数上卷积，在点值上相乘

约定从常数项向高次项排列系数，所有向量和连线下标从 **0** 起。`A(x) = a₀ + a₁x + ⋯ + aₙ₋₁xⁿ⁻¹` 的**次数**是最高非零项的下标；**次数界**是严格大于次数的任意整数。存成长度 `n` 的向量，意思是次数 **小于** `n`，不是等于 `n`。在右端补零只换向量长度，不换多项式。零多项式也能这样存，不必给它找一个最高非零项。

### 系数表示：卷积的下标从哪来？

加法逐项相加。求一个点 `x₀` 的值时，从高次系数出发，反复令 `v ← x₀v + aⱼ`，也就是第 2 章的 Horner 法则；两者都是 `Θ(n)`。原书的 `6x³ + 7x² − 10x + 9` 和 `−2x³ + 4x − 5` 相加得 `4x³ + 7x² − 6x + 4`。相乘时则不同：`aₖxᵏ · bₗxˡ` 贡献给 `x` 的 `k+l` 次项。令两个非空输入的长度为 `p、q`，则线性卷积 `c = a ⊗ b` 满足：

```text
下标范围：0 ≤ j ≤ p+q−2，共 L = p+q−1 个系数
c[j] = Σ a[k] · b[j−k]，其中 max(0, j−q+1) ≤ k ≤ min(j, p−1)
```

求和两端都包含：要同时满足 `0 ≤ k < p` 和 `0 ≤ j−k < q`。等价的双循环枚举每一对 `(k,l)`，把乘积加进 `c[k+l]`；它恰好作 `pq` 次乘法。开头的小例子给出 `c[0] = 1·3`，`c[1] = 1·4 + 2·3`，`c[2] = 2·4`，积就是 `(3,10,8)`。书中两组三次式的积则是 `(−45,86,−75,−20,44,−14,−12)`，共七格而不是八格。

### 点值表示：为什么能插回唯一的系数？

固定 `n` 个互异的点 `x₀,…,xₙ₋₁`，记录 `yₖ = A(xₖ)`。从系数出发取得这一列叫**求值**，从这一列恢复次数小于 `n` 的多项式叫**插值**。点可以换，表示不唯一；**一旦点固定，系数和点值一一对应**（定理 30.1）。写成列向量就是 `Va = y`，其中 Vandermonde 矩阵第 `k` 行是 `(1,xₖ,…,xₖⁿ⁻¹)`，行列式等于所有 `j < k` 的 `(xₖ − xⱼ)` 的乘积，互异保证它不为零。也可以从根来理解唯一性：两个候选式之差次数小于 `n` 却有 `n` 个根，只能是零多项式。

Lagrange 公式给出怎么构造这个多项式。为第 `k` 个点造一支基函数 `ℓₖ(x) = ∏_{j≠k} (x−xⱼ)/(xₖ−xⱼ)`：它在 `xₖ` 处为 `1`，在其他给定点处为 `0`，所以 `A(x) = Σₖ yₖℓₖ(x)` 恰好逐点命中。例如 `(0,1)`、`(1,3)` 给出 `1·(1−x) + 3·x = 1+2x`。朴素地做 `n` 次 Horner 需 `Θ(n²)`；插值可用一般线性方程组算法 `O(n³)`，或先展开公共乘积再逐个除去线性因子，用 Lagrange 公式 `Θ(n²)` 求系数。这些是算法的代价，不是任意点问题的下界。浮点插值还要考虑选点带来的数值稳定性。

点值表示中，只有**横坐标相同**的两个值才能相加或相乘；已知点直接查值，在新点上求值则可以先插回系数再用 Horner。加法不增大次数界，原来的 `n` 个点够用。乘法虽然也只需逐点相乘，积的次数却可能比任一输入都大。例如 `1` 与 `x²` 在 `1、−1` 上的值完全一样，仅用这两点不能区分它们。

### 先扩展，再求值：线性卷积与循环卷积

给长度 `p、q` 的输入各补**高次零**到同一长度 `N`，其中 `N ≥ L = p+q−1`。选 `N` 个不同点 → 对两边分别求值 → 在每个点把两个值相乘 → 插回 `N` 个系数 → 保留 `c[0..L−1]`。因为真正的积次数小于 `L`，插值唯一，所以得到的正是积。原书先假设 `p = q = n` 且 `n` 是 2 的幂，选 `N = 2n`；这是方便的长度，不是数学下限：积最多只有 `2n−1` 个系数。实现直接取**不小于 `L` 的最小 2 的幂**。

若选的是 `N` 次单位根，所有求值点都满足 `xᴺ = 1`。因此 `xʲ` 和 `xʲ⁺ᴺ` 取值总是相同，长度 `N` 的逆变换取回的是 `AB mod (xᴺ−1)`。下标超过末尾的系数会按模 `N` 折回来，这就是**循环卷积**。开头的小例若只取两点 `1、−1`，积的值是 `21、1`，逆变换只能给出 `(11,10)`，其中 `11 = 3+8`。这不是浮点误差；变换后再补零，丢掉的区别也回不来。

![长度 4 保留 3、10、8 和尾零，长度 2 使最高项 8 折回常数项](/clrs/figures/30-convolution-fold.svg)

图 30-A：同一个积 `3 + 10x + 8x²`。两行都从下标 0 开始；上行的尾零是工作空间，下行的 `3+8` 则是两个真实系数混到了一格。

## 30.2 DFT 与 FFT：选让平方自动折半的点

下文 `n` 是**一次变换的长度**（在乘法中就是上节的 `N`）。`i` 表示虚数单位。取主 `n` 次单位根 `ωₙ = exp(2πi/n)`。由 `exp(iθ) = cos θ + i sin θ`，从 `1` 出发在单位圆上**逆时针**走等角的 `n` 步，依次得到 `ωₙ⁰,…,ωₙⁿ⁻¹` 再回到 `1`。例如 `ω₈ = (1+i)/√2`，`ω₈² = i`，`ω₈⁴ = −1`，`ω₈⁶ = −i`。根相乘等于指数相加取模 `n`，故 `ωₙ⁻¹ = ωₙⁿ⁻¹`。本章遵循书中约定：**正变换用正指数；逆变换用负指数并除以 `n`**。若对照使用负指数作正向的信号处理库，须先统一约定。

| 性质 | 理由 | 用在哪里 |
|---|---|---|
| 消去（引理 30.3）：`ω_{dn}^(dk) = ωₙᵏ` | 指数里的 `d` 约去，转角没变 | `(ωₙᵏ)² = ω_{n/2}ᵏ`（`n` 偶） |
| 对径（推论 30.4，`n` 偶）：`ωₙ^(n/2) = −1` | 恰好半圈 | 第 `k+n/2` 个点是第 `k` 个点的相反数 |
| 折半（引理 30.5，`n` 偶）：`n` 个根平方只得 `n/2` 个半阶根 | 两个对径点平方相同，每个半阶根恰好出现两次 | 两个子问题各只做半长变换 |
| 求和（引理 30.6）：`Σ_{j=0}^{n−1} ωₙ^(dj)` 在 `n` 不整除 `d` 时为 `0`，整除时为 `n` | 前者公比 `r ≠ 1`，和为 `(1−rⁿ)/(1−r) = 0`；后者每项是 `1` | 逆矩阵只在对角线上留下 `1` |

### DFT 是一张有序的表，FFT 是填表的方法

`y[k] = A(ωₙᵏ) = Σ_{j=0}^{n−1} a[j] · ωₙ^(kj)`，`k = 0,…,n−1`，这就是离散傅里叶变换 `DFTₙ(a)`。直接填这张表，每个点都要看全部系数，耗时 `Θ(n²)`。快速傅里叶变换（FFT）**不改变表的点或次序**，只是复用中间结果。DFT 对任意正长度都有定义；以下基 2 的 FFT 递归要求 `n` 是 2 的幂，`1` 也算。

按**下标奇偶**而不是高低半区，把 `A` 拆成系数为 `(a₀,a₂,…)` 的 `E` 和系数为 `(a₁,a₃,…)` 的 `O`。这两个新多项式的幂都重新从 0 排起，于是 `A(x) = E(x²) + x·O(x²)`。若 `x = ωₙᵏ`，则 `x² = ω_{n/2}ᵏ`。在对径点 `−x`，偶部分不变，奇部分变号：**同一对半长求值，足够算出相隔 `n/2` 的两个输出。**

```text
FFT(a, n)                         // n = 2ᵇ；输入、输出均为自然下标序
    if n == 1: return a
    e = FFT((a[0], a[2], …, a[n−2]), n/2)
    o = FFT((a[1], a[3], …, a[n−1]), n/2)
    w = 1; root = exp(2πi/n)
    for k = 0 to n/2−1           // 含右端；每次进入时 w = rootᵏ
        t = w · o[k]
        y[k]     = e[k] + t
        y[k+n/2] = e[k] − t
        w = w · root
    return y
```

这三步 `t、和、差` 称为一次**蝴蝶运算**，`w` 叫旋转因子；只让奇路乘它，而且同一个 `t` 用两次。基例返回常数在唯一根 `1` 处的值。若两次递归都算对，由上面的恒等式，每一只蝴蝶都填对两个点，`n/2` 只恰好覆盖全表。这给出正确性归纳，也给出 `T(n) = 2T(n/2) + Θ(n) = Θ(n lg n)`：`lg n` 层，每层合计线性工作。累乘 `w` 可以省掉重复求幂，但会积累舍入误差；重复做同一长度的变换时，可考虑预先计算旋转因子表。

### 四点手算：蝴蝶产生的顺序不是输出下标顺序

习题 30.2-2 的 `a = (0,1,2,3)` 表示 `A(x) = x+2x²+3x³`。偶路 `(0,2)` 在 `1、−1` 的值为 `(2,−2)`，奇路 `(1,3)` 为 `(4,−2)`。长度 2 的主根是 `−1`，但那只蝴蝶用的是它的 **0 次幂 `1`**。

[播放：一只蝴蝶怎样写两个不相邻的输出？](#fft-butterfly-pair) · [直接看录屏（MP4）](media/30-fft-butterfly-pair.mp4)

| `k` | `e[k], o[k]` | `t = ω₄ᵏ o[k]` | 和写到 | 差写到 |
|---|---|---|---|---|
| 0 | `2, 4` | `4` | `y[0] = 6` | `y[2] = −2` |
| 1 | `−2, −2` | `−2i` | `y[1] = −2−2i` | `y[3] = −2+2i` |

<!-- clrs-demo:fft-butterfly-pair -->

![偶、奇两路得到 (2,−2) 和 (4,−2)；同一个 t 供和与差两用，输出槽从上到下固定为 y₀ 到 y₃](/clrs/figures/30-fft-network.svg)

图 30-B：先取偶下标 `0,2` 和奇下标 `1,3`，各做一只二点蝴蝶。接着分两次合并：

1. `k=0` 时偶路给 2，奇路乘 1 得 `t=4`。把 `2+4=6` 写到 `y₀`，把 `2−4=−2` 写到 `y₂`；其余两格还空着。
2. `k=1` 时偶路给 −2，奇路乘 `i` 得 `t=−2i`。把 `−2+t` 写到 `y₁`，把 `−2−t` 写到 `y₃`；上次的两个结果留在原格。

<!-- /clrs-demo -->

按下标读到 `(6, −2−2i, −2, −2+2i)`。直接代入 `1,i,−1,−i`，例如 `A(i) = i−2−3i = −2−2i`，可以独立检查正负号。

### 为什么换号再除以 n 就是插值？

在这批根上，Vandermonde 矩阵是 `V[k,j] = ωₙ^(kj)`。试把负指数矩阵 `W[j,k] = ωₙ^(−jk)/n` 乘回去：`(WV)[j,l] = (1/n) Σₖ ωₙ^(k(l−j))`。若 `j = l`，结果是 `n/n = 1`；若不同，`l−j` 非零且绝对值小于 `n`，求和引理让它恰好为 `0`。所以 `WV = I`，`W` 正是 `V` 的逆（定理 30.7）。

```text
正变换：y[k] =     Σⱼ a[j] · ωₙ^( kj)
逆变换：a[j] = 1/n Σₖ y[k] · ωₙ^(−kj)       // 两个和都从 0 到 n−1
```

同一个 FFT 内核换根的符号即可，**在整个未归一化的负指数变换结束后除一次 `n`**。不除会把原向量放大 `n` 倍；若每层都除以该层长度则会多除。四点例中，取回 `a[1]` 用的权重依次是 `1,−i,−1,i`，点值加权相加得 `4`，除以 `4` 得 `1`。

### 把两种表示合起来：从系数出发，也回到系数

还是乘 `(1+2x)(3+4x)`。目标长度 `L = 3`，工作长度 `N = 4`，补成 `(1,2,0,0)` 与 `(3,4,0,0)`。表中每一行代表**同一个点**：

| `k` | 点 | `A` 的值 | `B` 的值 | 积的值 `P[k]` |
|---:|---|---|---|---|
| 0 | `1` | `3` | `7` | `21` |
| 1 | `i` | `1+2i` | `3+4i` | `−5+10i` |
| 2 | `−1` | `−1` | `−1` | `1` |
| 3 | `−i` | `1−2i` | `3−4i` | `−5−10i` |

对 `P` 作负指数变换得到 `(12,40,32,0)`，除以 `4` 为 `(3,10,8,0)`；截取前三格得 `(3,10,8)`，与图 30-A 的上行一致。原书**卷积定理 30.8** 正是说：对长度同为 `n`（2 的幂）的两向量，先补到 `2n`，线性卷积等于 `IDFT₂ₙ(DFT₂ₙ(a) ⊙ DFT₂ₙ(b))` 的有效系数，`⊙` 表示对应位置相乘。补零、逐点乘和截取都是线性的；两次正变换和一次逆变换决定总时间 `Θ(N lg N)`，这就证明了定理 30.2 的快速多项式乘法界。

## 30.3 FFT 电路：为什么输入要位反转？

递归版本先分开下标再合并，天然保证偶路和奇路可用。把它接成电路时，**两台半长 FFT 并行工作，再接 `n/2` 只蝴蝶**；沿递归树展开到最小单位 `FFT₂`，就只剩连线和固定旋转因子。怎样让第一级蝴蝶拿到正确的两个输入？先按叶子的顺序接线。

以 `n = 8` 为例：第一次走左或右取决于下标最低位（偶或奇）；第二次看次低位，第三次才看最高位。可是叶子从左到右的路径编码把第一次选择当成最高位。因此输入 `a[k]` 接到 `rev(k)` 号线上，其中 `rev` **恰好反转 `lg n` 位，包括前导零**：如 `001 → 100`，即 `a[1]` 接到线 4。整列原下标依次为 `0,4,2,6,1,5,3,7`。反转两次回到自身，所以软件原地置换时只在 `k < rev(k)` 时交换，不会交换两次。这里说的是本章这种输入位反转、输出自然序的电路，不是所有 FFT 的接口都要先重排。

### 从接线公式读出每一级

第 `s` 级（`s = 1,…,lg n`），组宽 `m = 2ˢ`，共 `n/m` 组。组 `g`、组内蝴蝶 `j` 从 0 起；`0 ≤ j < m/2`。这只蝴蝶读取并写回两条线 `p = gm+j` 和 `q = p+m/2`，先取旧值 `u = a[p]`、`t = ωₘʲ · a[q]`，再写 `a[p] = u+t`、`a[q] = u−t`。两条线之间经过的其他线不参与。组内下标每次从 0 开始，旋转因子也重新从 `1` 开始。

一级结束后，每个宽 `m` 的组都是一个子问题按自然频率序排列的 `m` 点 DFT：相邻的两个 `m/2` 点子结果刚按递归公式合并。到 `m = n` 时，整个数组就是最终的 `y[0..n−1]`，**不再做一次位反转**。每级有 `(n/m) · (m/2) = n/2` 只互不抢线的蝴蝶，可以同时执行。固定接线、常数深度的复数加减乘模型下，电路深度 `Θ(lg n)`；总蝴蝶数 `(n/2) lg n`，并没有把串行工作量也降到对数。

### 八条线逐级验算（习题 30.3-1）

原输入 `a = (0,2,3,−1,4,5,7,9)`。表格**一行跟一条输出线**，后一列蝴蝶的输入一定来自前一整列，而非同列刚写的值。第三级非整数近似到四位小数。

| 线号 | 位反转后的输入 | 第 1 级，`m=2` | 第 2 级，`m=4` | 第 3 级，`m=8`：`y` |
|---:|---|---|---|---|
| 0 | `a[0] = 0` | `4` | `14` | `29` |
| 1 | `a[4] = 4` | `−4` | `−4−4i` | `0.9497−13.1924i` |
| 2 | `a[2] = 3` | `10` | `−6` | `−6−i` |
| 3 | `a[6] = 7` | `−4` | `−4+4i` | `−8.9497−5.1924i` |
| 4 | `a[1] = 2` | `7` | `15` | `−1` |
| 5 | `a[5] = 5` | `−3` | `−3−10i` | `−8.9497+5.1924i` |
| 6 | `a[3] = −1` | `8` | `−1` | `−6+i` |
| 7 | `a[7] = 9` | `−10` | `−3+10i` | `0.9497+13.1924i` |

例如第二级 `g=0,j=1` 在线 `1、3` 上计算 `−4 ± i·(−4)`。第三级 `j=2` 连接线 `2、6`，因 `ω₈² = i`，把 `−6` 和 `−1` 合成 `−6−i、−6+i`。另两条独立校验是 `y[0] = A(1) = 29`、`y[4] = A(−1) = −1`。实系数还保证 `y[n−k]` 与 `y[k]` 共轭（`1 ≤ k < n`）；共轭对一致并不能单独证明正向符号正确，所以还要在 `i` 处直接求值核对。

## 可运行实现：同一套符号，两种执行次序

Java 用不可变复数 `C`，Python 用内置 `complex`。`dft` 和 `idft` **只接受正的 2 的幂长度**，不擅自换成不同阶的 DFT；`multiply` 接受任意长度的实系数，负责补零与截取，任一输入为空时返回空序列。`fftRec/fft_rec`、`fftIter/fft_iter` 是在这个长度前提下使用的内核，逆向内核本身不做归一化。递归版便于跟公式，迭代版复用输入数组；示例逐个反转下标各花 `O(lg n)`，不会改变整体 `Θ(n lg n)` 时间。数值计数示例限于非空、非负小整数，浮点误差小于半个单位时才能用舍入恢复整数。

### Java：递归分解与原地蝴蝶

```java
import java.util.Arrays;
import java.util.Random;

/**
 * CLRS 第 30 章：递归 FFT + 迭代 FFT + 多项式乘法。0-indexed。
 * 单位根取 ω_n = exp(2πi/n)（与原书一致；信号处理常用共轭）。
 */
public class FftPoly {
    static final class C {
        final double re, im;
        C(double re, double im) { this.re = re; this.im = im; }
        static C of(double re) { return new C(re, 0); }
        static C polar(double theta) { return new C(Math.cos(theta), Math.sin(theta)); }
        C add(C o) { return new C(re + o.re, im + o.im); }
        C sub(C o) { return new C(re - o.re, im - o.im); }
        C mul(C o) { return new C(re * o.re - im * o.im, re * o.im + im * o.re); }
        C scale(double s) { return new C(re * s, im * s); }
        double abs() { return Math.hypot(re, im); }
    }

    static int nextPow2(int need) {
        if (need < 1 || need > (1 << 30))
            throw new IllegalArgumentException("工作长度超出数组下标范围");
        return need == 1 ? 1 : Integer.highestOneBit(need - 1) << 1;
    }

    static void checkLength(int n) {
        if (n < 1 || (n & (n - 1)) != 0)
            throw new IllegalArgumentException("变换长度必须是正的 2 的幂");
    }

    /** 递归 FFT。invert=false 算 DFT，true 算未除 n 的逆变换。 */
    static C[] fftRec(C[] a, boolean invert) {
        int n = a.length;
        if (n == 1) return a;
        C[] even = new C[n / 2], odd = new C[n / 2];
        for (int i = 0; i < n / 2; i++) {
            even[i] = a[2 * i];
            odd[i] = a[2 * i + 1];
        }
        C[] ye = fftRec(even, invert);
        C[] yo = fftRec(odd, invert);
        C[] y = new C[n];
        double ang = 2 * Math.PI / n * (invert ? -1 : 1);
        C wn = C.polar(ang), w = C.of(1);
        for (int k = 0; k < n / 2; k++) {
            C t = w.mul(yo[k]);
            y[k] = ye[k].add(t);
            y[k + n / 2] = ye[k].sub(t);
            w = w.mul(wn);
        }
        return y;
    }

    static int bitReverse(int k, int bits) {
        int r = 0;
        for (int i = 0; i < bits; i++) {
            r = (r << 1) | (k & 1);
            k >>= 1;
        }
        return r;
    }

    static void bitReversePermute(C[] a) {
        int n = a.length, bits = Integer.numberOfTrailingZeros(n);
        for (int i = 0; i < n; i++) {
            int j = bitReverse(i, bits);
            if (i < j) {
                C t = a[i]; a[i] = a[j]; a[j] = t;
            }
        }
    }

    /** 原地迭代 FFT：位反转 + lg n 级蝴蝶。 */
    static void fftIter(C[] a, boolean invert) {
        int n = a.length;
        bitReversePermute(a);
        for (int half = 1; half < n; half <<= 1) {
            int len = half << 1;
            double ang = 2 * Math.PI / len * (invert ? -1 : 1);
            C wn = C.polar(ang);
            for (int i = 0; i < n; i += len) {
                C w = C.of(1);
                for (int j = 0; j < len / 2; j++) {
                    C u = a[i + j];
                    C t = w.mul(a[i + j + len / 2]);
                    a[i + j] = u.add(t);
                    a[i + j + len / 2] = u.sub(t);
                    w = w.mul(wn);
                }
            }
        }
    }

    static C[] dft(double[] a, boolean iterative) {
        int n = a.length;
        checkLength(n);  // 补零会改变采样点，只由多项式乘法显式完成。
        C[] c = new C[n];
        for (int i = 0; i < n; i++) c[i] = C.of(a[i]);
        if (iterative) {
            fftIter(c, false);
            return c;
        }
        return fftRec(c, false);
    }

    static C[] idft(C[] y, boolean iterative) {
        int n = y.length;
        checkLength(n);
        if (n == 1) return y.clone();
        C[] a;
        if (iterative) {
            a = Arrays.copyOf(y, n);
            fftIter(a, true);
        } else {
            a = fftRec(y, true);
        }
        for (int i = 0; i < n; i++) a[i] = a[i].scale(1.0 / n);
        return a;
    }

    static C evalHorner(double[] a, C x) {
        C acc = C.of(0);
        for (int i = a.length - 1; i >= 0; i--)
            acc = acc.mul(x).add(C.of(a[i]));
        return acc;
    }

    /** 系数卷积，结果长度 na+nb-1。 */
    static double[] multiply(double[] a, double[] b) {
        if (a.length == 0 || b.length == 0) return new double[0];
        int need = Math.toIntExact((long) a.length + b.length - 1);
        int n = nextPow2(need);
        C[] A = new C[n], B = new C[n];
        for (int i = 0; i < n; i++) {
            A[i] = C.of(i < a.length ? a[i] : 0);
            B[i] = C.of(i < b.length ? b[i] : 0);
        }
        A = fftRec(A, false);
        B = fftRec(B, false);
        for (int i = 0; i < n; i++) A[i] = A[i].mul(B[i]);
        A = idft(A, false);
        double[] c = new double[need];
        for (int i = 0; i < need; i++) c[i] = A[i].re;
        return c;
    }

    static double[] naiveMultiply(double[] a, double[] b) {
        if (a.length == 0 || b.length == 0) return new double[0];
        double[] c = new double[Math.toIntExact((long) a.length + b.length - 1)];
        for (int i = 0; i < a.length; i++)
            for (int j = 0; j < b.length; j++)
                c[i + j] += a[i] * b[j];
        return c;
    }

    /** 笛卡尔和计数：c[s] = 写成 x+y=s 的方案数。 */
    static int[] cartesianSum(int[] A, int[] B) {
        int maxA = 0, maxB = 0;
        for (int x : A) maxA = Math.max(maxA, x);
        for (int y : B) maxB = Math.max(maxB, y);
        double[] pa = new double[maxA + 1], pb = new double[maxB + 1];
        for (int x : A) pa[x] += 1;
        for (int y : B) pb[y] += 1;
        double[] pc = multiply(pa, pb);
        int[] c = new int[pc.length];
        for (int i = 0; i < pc.length; i++) c[i] = (int) Math.round(pc[i]);
        return c;
    }

    static boolean close(C a, C b) { return a.sub(b).abs() < 1e-6; }
    static boolean closeArr(double[] a, double[] b) {
        if (a.length != b.length) return false;
        for (int i = 0; i < a.length; i++)
            if (!(Math.abs(a[i] - b[i]) < 1e-6)) return false;
        return true;
    }

    static int[] dftMod(int[] a, int p, int w) {
        int n = a.length;
        int[] y = new int[n];
        for (int k = 0; k < n; k++) {
            long acc = 0, wk = 1, step = 1;
            for (int t = 0; t < k; t++) step = step * w % p;
            for (int j = 0; j < n; j++) {
                acc = (acc + (long) a[j] * wk) % p;
                wk = wk * step % p;
            }
            y[k] = Math.floorMod(acc, p);
        }
        return y;
    }

    public static void main(String[] args) {
        C[] y4 = dft(new double[] {0, 1, 2, 3}, false);
        C[] expect4 = { C.of(6), new C(-2, -2), C.of(-2), new C(-2, 2) };
        for (int i = 0; i < 4; i++)
            if (!close(y4[i], expect4[i]))
                throw new AssertionError("30.2-2 rec " + i);
        C[] y4i = dft(new double[] {0, 1, 2, 3}, true);
        for (int i = 0; i < 4; i++)
            if (!close(y4i[i], expect4[i]))
                throw new AssertionError("30.2-2 iter " + i);

        C[] back = idft(y4, false);
        for (int i = 0; i < 4; i++)
            if (Math.abs(back[i].re - i) > 1e-6 || Math.abs(back[i].im) > 1e-6)
                throw new AssertionError("ifft");

        double[] a4 = {0, 1, 2, 3};
        C w4 = C.polar(2 * Math.PI / 4), wk = C.of(1);
        for (int k = 0; k < 4; k++) {
            if (!close(evalHorner(a4, wk), y4[k]))
                throw new AssertionError("horner vs dft " + k);
            wk = wk.mul(w4);
        }

        if (!closeArr(multiply(new double[]{1, 2}, new double[]{3, 4}),
                      new double[]{3, 10, 8})) throw new AssertionError("linear convolution");
        if (!closeArr(multiply(new double[]{-2}, new double[]{3}), new double[]{-6})
                || multiply(new double[0], new double[]{3}).length != 0)
            throw new AssertionError("boundary");

        double[] A = {-10, 1, -1, 7};
        double[] B = {3, -6, 0, 8};
        double[] expectC = {-30, 63, -9, -53, -34, -8, 56};
        if (!closeArr(multiply(A, B), expectC)) throw new AssertionError("30.1-1");
        if (!closeArr(naiveMultiply(A, B), expectC)) throw new AssertionError("naive 30.1-1");

        double[] a8 = {0, 2, 3, -1, 4, 5, 7, 9};
        C[] r8 = dft(a8, false);
        C[] i8 = dft(a8, true);
        for (int k = 0; k < 8; k++) {
            if (!close(r8[k], i8[k])) throw new AssertionError("rec vs iter n=8");
            if (!close(i8[k], evalHorner(a8, C.polar(2 * Math.PI * k / 8))))
                throw new AssertionError("wire " + k);
        }
        C[] b8 = idft(r8, true);
        for (int i = 0; i < 8; i++)
            if (Math.abs(b8[i].re - a8[i]) > 1e-6 || Math.abs(b8[i].im) > 1e-6)
                throw new AssertionError("ifft 30.3-1");

        int[] rev8 = new int[8];
        for (int i = 0; i < 8; i++) rev8[i] = bitReverse(i, 3);
        if (!Arrays.equals(rev8, new int[] {0, 4, 2, 6, 1, 5, 3, 7}))
            throw new AssertionError("bitrev");

        int[] setA = {1, 4, 5}, setB = {2, 3, 8};
        int[] cs = cartesianSum(setA, setB);
        int[] naiveCs = new int[5 + 8 + 1];
        for (int x : setA) for (int y : setB) naiveCs[x + y]++;
        for (int s = 0; s < naiveCs.length; s++)
            if (cs[s] != naiveCs[s]) throw new AssertionError("cartesian " + s);

        int[] ntt = dftMod(new int[] {0, 5, 3, 7, 7, 2, 1, 6}, 17, 9);
        if (!Arrays.equals(ntt, new int[] {14, 10, 10, 4, 8, 11, 13, 15}))
            throw new AssertionError("30-5(d) " + Arrays.toString(ntt));

        Random rng = new Random(30);
        for (int trial = 0; trial < 200; trial++) {
            int na = 1 + rng.nextInt(32), nb = 1 + rng.nextInt(32);
            double[] aa = new double[na], bb = new double[nb];
            for (int i = 0; i < na; i++) aa[i] = rng.nextInt(21) - 10;
            for (int i = 0; i < nb; i++) bb[i] = rng.nextInt(21) - 10;
            if (!closeArr(multiply(aa, bb), naiveMultiply(aa, bb)))
                throw new AssertionError("mul trial " + trial);

            int n = nextPow2(2 + rng.nextInt(16));
            double[] v = new double[n];
            for (int i = 0; i < n; i++) v[i] = rng.nextGaussian();
            C[] rec = dft(v, false);
            C[] it = dft(v, true);
            for (int i = 0; i < n; i++)
                if (!close(rec[i], it[i])) throw new AssertionError("rec/iter " + trial);
            C[] inv = idft(rec, rng.nextBoolean());
            for (int i = 0; i < n; i++)
                if (Math.abs(inv[i].re - v[i]) > 1e-6 || Math.abs(inv[i].im) > 1e-6)
                    throw new AssertionError("roundtrip " + trial);
        }
        for (int k = 0; k < y4.length; k++)
            System.out.printf(java.util.Locale.ROOT, "y[%d] = %.0f %+.0fi%n", k, y4[k].re, y4[k].im);
    }
}
```

### Python：对照递归与迭代变换

```python
import cmath
import math
import random


def next_pow2(n):
    p = 1
    while p < n:
        p <<= 1
    return p


def fft_rec(a, invert=False):
    n = len(a)
    if n == 1:
        return [a[0]]
    even = fft_rec(a[0::2], invert)
    odd = fft_rec(a[1::2], invert)
    ang = 2 * math.pi / n * (-1 if invert else 1)
    w, wn = 1 + 0j, cmath.exp(1j * ang)
    y = [0j] * n
    for k in range(n // 2):
        t = w * odd[k]
        y[k] = even[k] + t
        y[k + n // 2] = even[k] - t
        w *= wn
    return y


def bit_reverse(k, bits):
    r = 0
    for _ in range(bits):
        r = (r << 1) | (k & 1)
        k >>= 1
    return r


def bit_reverse_permute(a):
    n = len(a)
    bits = n.bit_length() - 1
    for i in range(n):
        j = bit_reverse(i, bits)
        if i < j:
            a[i], a[j] = a[j], a[i]


def fft_iter(a, invert=False):
    n = len(a)
    bit_reverse_permute(a)
    length = 2
    while length <= n:
        ang = 2 * math.pi / length * (-1 if invert else 1)
        wn = cmath.exp(1j * ang)
        for i in range(0, n, length):
            w = 1 + 0j
            half = length // 2
            for j in range(half):
                u = a[i + j]
                t = w * a[i + j + half]
                a[i + j] = u + t
                a[i + j + half] = u - t
                w *= wn
        length <<= 1


def check_length(n):
    if n < 1 or n & (n - 1):
        raise ValueError("变换长度必须是正的 2 的幂")


def dft(a, iterative=False):
    check_length(len(a))
    c = list(a)
    if iterative:
        fft_iter(c, False)
        return c
    return fft_rec(c, False)


def idft(y, iterative=False):
    n = len(y)
    check_length(n)
    if iterative:
        a = list(y)
        fft_iter(a, True)
    else:
        a = fft_rec(y, True)
    return [z / n for z in a]


def eval_horner(a, x):
    acc = 0j
    for coef in reversed(a):
        acc = acc * x + coef
    return acc


def multiply(a, b):
    if not a or not b:
        return []
    need = len(a) + len(b) - 1
    n = next_pow2(need)
    A = [complex(a[i] if i < len(a) else 0) for i in range(n)]
    B = [complex(b[i] if i < len(b) else 0) for i in range(n)]
    A = fft_rec(A, False)
    B = fft_rec(B, False)
    C = [A[i] * B[i] for i in range(n)]
    C = idft(C, False)
    return [C[i].real for i in range(need)]


def naive_multiply(a, b):
    if not a or not b:
        return []
    c = [0.0] * (len(a) + len(b) - 1)
    for i, x in enumerate(a):
        for j, y in enumerate(b):
            c[i + j] += x * y
    return c


def cartesian_sum(A, B):
    max_a, max_b = max(A), max(B)
    pa = [0.0] * (max_a + 1)
    pb = [0.0] * (max_b + 1)
    for x in A:
        pa[x] += 1
    for y in B:
        pb[y] += 1
    pc = multiply(pa, pb)
    return [int(round(v)) for v in pc]


def dft_mod(a, p, w):
    n = len(a)
    y = []
    for k in range(n):
        acc, wk, step = 0, 1, pow(w, k, p)
        for j in range(n):
            acc = (acc + a[j] * wk) % p
            wk = wk * step % p
        y.append(acc)
    return y


def close(a, b, eps=1e-6):
    return abs(a - b) < eps


def close_arr(a, b, eps=1e-6):
    return len(a) == len(b) and all(abs(x - y) < eps for x, y in zip(a, b))


def main():
    y4 = dft([0, 1, 2, 3], False)
    expect4 = [6 + 0j, -2 - 2j, -2 + 0j, -2 + 2j]
    for i in range(4):
        assert close(y4[i], expect4[i]), f"30.2-2 rec {i}"
    y4i = dft([0, 1, 2, 3], True)
    for i in range(4):
        assert close(y4i[i], expect4[i]), f"30.2-2 iter {i}"

    back = idft(y4, False)
    for i in range(4):
        assert close(back[i], i)

    a4 = [0, 1, 2, 3]
    w4, wk = cmath.exp(2j * math.pi / 4), 1 + 0j
    for k in range(4):
        assert close(eval_horner(a4, wk), y4[k])
        wk *= w4

    assert close_arr(multiply([1, 2], [3, 4]), [3, 10, 8])
    assert close_arr(multiply([-2], [3]), [-6]) and multiply([], [3]) == []

    A, B = [-10, 1, -1, 7], [3, -6, 0, 8]
    expect_c = [-30, 63, -9, -53, -34, -8, 56]
    assert close_arr(multiply(A, B), expect_c)
    assert close_arr(naive_multiply(A, B), expect_c)

    a8 = [0, 2, 3, -1, 4, 5, 7, 9]
    r8, i8 = dft(a8, False), dft(a8, True)
    for i in range(8):
        assert close(r8[i], i8[i])
        assert close(i8[i], eval_horner(a8, cmath.exp(2j * math.pi * i / 8)))
    b8 = idft(r8, True)
    for i in range(8):
        assert close(b8[i], a8[i])

    assert [bit_reverse(i, 3) for i in range(8)] == [0, 4, 2, 6, 1, 5, 3, 7]

    set_a, set_b = [1, 4, 5], [2, 3, 8]
    cs = cartesian_sum(set_a, set_b)
    naive_cs = [0] * (5 + 8 + 1)
    for x in set_a:
        for y in set_b:
            naive_cs[x + y] += 1
    assert cs[: len(naive_cs)] == naive_cs

    assert dft_mod([0, 5, 3, 7, 7, 2, 1, 6], 17, 9) == [14, 10, 10, 4, 8, 11, 13, 15]

    rng = random.Random(30)
    for trial in range(200):
        na, nb = 1 + rng.randrange(32), 1 + rng.randrange(32)
        aa = [rng.randrange(-10, 11) for _ in range(na)]
        bb = [rng.randrange(-10, 11) for _ in range(nb)]
        assert close_arr(multiply(aa, bb), naive_multiply(aa, bb)), trial

        n = next_pow2(2 + rng.randrange(16))
        v = [rng.gauss(0, 1) for _ in range(n)]
        rec, it = dft(v, False), dft(v, True)
        for i in range(n):
            assert close(rec[i], it[i])
        inv = idft(rec, rng.choice([True, False]))
        for i in range(n):
            assert close(inv[i], v[i])
    for k, z in enumerate(y4):
        print(f"y[{k}] = {z.real:.0f} {z.imag:+.0f}i")


if __name__ == "__main__":
    main()
```

两份程序最后都按自然下标序输出这个四点例（仅在打印整数样例时取整，不对变换的中间结果取整）：

```text
y[0] = 6 +0i
y[1] = -2 -2i
y[2] = -2 +0i
y[3] = -2 +2i
```

---

## 复杂度与使用边界

| 问题 | 条件与代价 |
|---|---|
| 系数加法、Horner 单点求值 | 两个长度 `n` 的向量相加，或一个长度 `n` 的向量求值，均为 `Θ(n)` |
| 朴素线性卷积 | 时间 `Θ(pq)`，结果长度 `p+q−1`；很短的输入不一定值得做三次变换 |
| 任意点求值与插值 | 逐点 Horner 与上述 Lagrange 算法均为 `Θ(n²)`；任意多点求值还能用余式树 |
| 单位根点值相乘 | 共同的 `N` 个点只需 `Θ(N)`；`N` 不够时，逐点乘仍然正确，但逆变换得到折叠的系数 |
| FFT / 逆 FFT | 时间 `Θ(N lg N)`；递归实现峰值辅助存储 `O(N)`，原地迭代内核除数组外只需常数个工作变量 |
| 并行电路 | `lg N` 级是**深度**，`(N/2) lg N` 只蝴蝶是**工作量**；不用递归栈不代表少了一层计算 |
| 整数输入 | 真正的线性卷积系数是整数，但不能假定浮点误差必小于 `0.5`。模素数的变换精确给出**模该素数**的答案；要还原整数，还需范围保证或多模数重建 |

**三个排错入口。** 输出整体放大，查是否忘记除以变换长度；奇数频率的虚部符号相反，先看求值点 `ω₄ = i`，别只做正逆往返（两边一起写反仍可往返）；低次系数无故变大，查是否把线性卷积当成了同长循环卷积。

## 习题与延伸

### 读公式，还是读算法？

- **30.1-1** `A=-10+x-x²+7x³`，`B=3-6x+8x³`。积 `-30+63x-9x²-53x³-34x⁴-8x⁵+56x⁶`。
- **30.1-2** 综合除法：设 `A(x) = (x−x₀)Q(x)+r`。`n ≥ 2` 时令 `q[n−2] = a[n−1]`，从 `j=n−3` 递减到 `0` 令 `q[j] = a[j+1] + x₀q[j+1]`，最后 `r = a[0]+x₀q[0] = A(x₀)`。常数输入直接返回常数余数。耗时 `Θ(n)`。
- **30.1-3** 反转系数得到 `A_rev(x) = xⁿ⁻¹A(1/x)`。已有 `xₖ ≠ 0` 的点值 `(xₖ,yₖ)`，就有新点值 `(1/xₖ, yₖ/xₖⁿ⁻¹)`；无需先插值。若点集对取倒数封闭，还可以排回原点序。
- **30.1-4** `n-1` 个点值可以任意补一个新点 `(x*,y*)`。不同 `y*` 给出不同的次数界 `n` 插值多项式（定理 30.1），它们在原来 `n-1` 个点上相同。所以 `n-1` 对不够。
- **30.1-5** 先 `O(n²)` 展开 `P(x)=Π(x-x_j)`；对每个 `k` 用 30.1-2 除掉 `(x-xₖ)` 得分子，分母 `P'(xₖ)`（或直接 `O(n)` 乘），再线性组合。总共 `Θ(n²)`。
- **30.1-6** 整除且 `B(xₖ)≠ 0`：逐点除给出商在这些点上的值，但点数必须 ≥ 商的次数界。除不尽时 `A/B` 不是多项式，插值那些比值会得到「过这些点的某条多项式」，不是有理函数本身。还要小心 `B(xₖ)=0`。
- **30.1-7** 把两个集合的指示向量当成系数，值域 `0..10n`，积中的 `c[s]` 数的是跨集合的有序对 `(x,y)` 满足 `x+y=s` 的次数；所有正系数的下标构成笛卡尔和。比如 `{1,4,5}` 与 `{2,3,8}` 在下标 `7` 有两项 `4+3、5+2`。因输出值域到 `20n`，总时间 `O(n lg n)`。有重复值时，输入改用频数即可。
- **30.2-1** `ωₙ^(n/2)=e^(π i)=-1=ω₂`。
- **30.2-2** 见四点蝴蝶表：结果按 `k = 0,1,2,3` 排列，而非按蝴蝶产生的次序排列。
- **30.2-3** 对 30.1-1 的系数补零到长度 8，FFT → 逐点乘 → 逆 FFT，得到同一组系数（浮点误差内）。
- **30.2-4** 复用负指数 FFT 内核，整个变换结束后再统一除以输入长度。
- **30.2-5** 三路：按下标 `mod 3` 拆成三个长度 `n/3` 的多项式。`T(n)=3T(n/3)+Θ(n)=Θ(n lg n)`。
- **30.2-6** 在环模 `m = 2^(tn/2)+1`（`n ≥ 2` 为 2 的幂）上取 `w = 2ᵗ`。`w^(n/2) ≡ −1`，且 `n` 与奇数 `m` 互素，故能除以 `n`。在环里不能随意用几何和除以非零数；对 `0 < d < n` 写 `d=2ʳu`、`u` 为奇数，以 `n/2ʳ⁺¹` 为距离在每个长度 `n/2ʳ` 的块中配对，`w^(dj)` 的两项互为相反数。求和引理成立，正逆矩阵仍互逆。
- **30.2-7** `P(x)=Π(x-z_j)`。分治：左右各一半根乘起来。多项式乘法用 FFT，`T(n)=2T(n/2)+O(n lg n)=O(n lg² n)`。
- **30.2-8** Chirp 变换求 `Σⱼ a[j] z^(kj)`。当 `z ≠ 0`，固定一个平方根 `h`，用 `2kj = k²+j²−(k−j)²` 把和写成 `h^(k²) Σⱼ (a[j] h^(j²)) h^(−(k−j)²)`。差值下标 `k−j` 可为负，先整体平移核的下标，再做一次线性卷积，时间 `O(n lg n)`。`z = 0` 时按多项式求值约定，第 0 项为系数和，其余为 `a[0]`。
- **30.3-1** 八条线逐级表给出了每只蝴蝶的输入、输出，特别是 `y[0] = 29`、`y[4] = −1`。
- **30.3-2** 线 `gm+j` 与 `gm+j+m/2`，`m=2^(s)`（组、蝴蝶均从 0 计）。
- **30.3-3** 把 `k` 看成 `b` 维比特向量，位反转 = 坐标反序，矩阵 `M` 是反对角置换：`M_i,j=1` 当且仅当 `i+j=b-1`。
- **30.3-4** 即代码里的 `bitReversePermute`：`j=rev(i)`，仅当 `i<j` 时交换。
- **30.3-5** 单一加法器恒输出零。理论精确算术下，用 `a[j]=2ʲ` 作一次探测：任一局部 DFT 中最大模长的输入超过其余输入模长之和，故健康的中间值都非零。若故障在第 `s` 级的一条输出线，误差沿以后各级分叉；每级只翻转一个更高的线号位，后代互不相撞，所以恰有 `n/2ˢ` 个最终输出异常。与正确 DFT 比较即可定级，再用逆蝴蝶撤销其后的健康级，和同级正确结果比较，唯一异常线就定位了故障。一次电路探测、`O(n lg n)` 次离线算术；这是算术模型的诊断思路，不是浮点容差测试。

### 思考题选：什么时候需要换工具？

- **30-1 分治乘法（Karatsuba）**：(a) `(ax+b)(cx+d)` 用三次乘：`(a+b)(c+d)`、`ac`、`bd`，交叉项用差还原。(b) 高半/低半切，或偶奇切，都是 `T(n)=3T(n/2)+Θ(n)=Θ(n^(lg 3))`。(c) `n` 位整数同样切半，进位另算，还是 `O(n^(lg 3))`。比 FFT 简单、常数更好，渐近更慢；实践中中等 `n` 常用它。
- **30-2 多维 FFT**：沿每个维度做一维 FFT。顺序无关（指数可交换）。总时间 `Σᵢ (n/nᵢ)· O(nᵢlg nᵢ)=O(n lg n)`，与维数 `d` 无关。图像处理的 2D FFT 就是这个。
- **30-3 一点处全体导数**：用平移变量 `u = x−x₀` 写 `A(x₀+u)=Σᵣ b[r]uʳ`，则第 `r` 阶导数在 `x₀` 的值是 `r! · b[r]`。由二项式定理，`r! b[r] = Σ_{j≥r} (a[j] j!) · x₀^(j−r)/(j−r)!`；把第一列反转，这批和就是一次线性卷积的相应下标。求全体而不是逐次求导只需 `O(n lg n)`。
- **30-4 任意多点求值**：叶子存 `x−xₖ`，向上建乘积树。把 `A` 在父乘积下的余式再对子乘积取模，得到的正是 `A` 对子乘积的余式；叶子的常数余式就是 `A(xₖ)`。用题设 `O(n lg n)` 的多项式取余代价，总时间 `O(n lg² n)`。这里不要求采样点是单位根。
- **30-5 模算术 FFT**：长度 `n` 为 2 的幂，取素数 `p=kn+1` 与生成元 `g`，则 `w=gᵏ mod p` 的阶恰为 `n`。蝶内用模加减乘，逆向用 `w⁻¹` 并乘 `n⁻¹ mod p`。给定这些参数且一个 `O(lg n)` 位字上的运算为常数时，仍是 `O(n lg n)`。书中 `p=17,n=8,g=3,w=9`，输入 `(0,5,3,7,7,2,1,6)` 输出 `(14,10,10,4,8,11,13,15)`（模 17）；代码中的直接求和用于核对这个小例，不是快速算法。

### 章末注记与推荐练习

Van Loan 的 FFT 专著、Press 等人的 *Numerical Recipes*、Oppenheim–Schafer 的信号处理教材是三条常见入口。`n` 不是 2 的幂时，混合基 / Bluestein（chirp，即 30.2-8）仍然 `O(n lg n)`。多维变换是图像处理的日常工具（Gonzalez–Woods、Pratt）。

算法常归功于 Cooley–Tukey（1960s），但 Gauss 1805 年就已经写过同样的拆分；数字计算机出现之后它才变得不可或缺。Frigo–Johnson 的 FFTW（“Fastest Fourier Transform in the West”）会先跑一个 planner，针对当前 `n` 和这台机器选分解方式，并在子问题够小时切到直线代码；任意 `n`（含大素数）都保持 `Θ(n lg n)`。非等间距采样另有近似 FFT（Ware 的综述）。

1. [190. 颠倒二进制位](https://leetcode.cn/problems/reverse-bits/)：题目固定反转 32 位；FFT 固定反转 `lg n` 位，多反转一个前导零就接错线。
2. [454. 四数相加 II](https://leetcode.cn/problems/4sum-ii/)：先数两数组的每种和出现几次，再查相反数。稀疏大值域宜用哈希；稠密小值域可把频数放入系数，负下标要先平移。
3. [1711. 大餐计数](https://leetcode.cn/problems/count-good-meals/)：同一数组与自身作计数卷积会数到自己，也会把 `(u,v)` 和 `(v,u)` 各数一次；先扣掉相同下标，再除以二，才能与题意对齐。

## 参考资料

- Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2022). *Introduction to Algorithms* (4th ed.). MIT Press. Chapter 30: Polynomials and the FFT, pp. 877–902.
- Cooley, J. W., & Tukey, J. W. (1965). An algorithm for the machine calculation of complex Fourier series.
- Van Loan, C. *Computational Frameworks for the Fast Fourier Transform*.
- Press, W. H., Teukolsky, S. A., Vetterling, W. T., & Flannery, B. P. *Numerical Recipes*.
- Oppenheim, A. V., & Schafer, R. W. *Discrete-Time Signal Processing*.
- Frigo, M., & Johnson, S. G. FFTW.
- Heideman, M. T., Johnson, D. H., & Burrus, C. S. Gauss and the history of the FFT.
