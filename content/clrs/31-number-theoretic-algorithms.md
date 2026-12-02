# 第三十一章：数论算法

为什么同样是算 `7⁵⁶⁰ mod 561`，一个测试只看到余数 `1`，另一个却能肯定 561 是合数？差别不在于谁算得更准，而在于谁保留了**到达 1 之前的那个余数**。本章从带余除法出发，依次解决三个问题：怎样求逆、怎样在不同模数之间搬运计算、怎样从一串模幂中读出证据。

规模要按**位数**算。正整数 `n` 的二进制长度 `β = ⌊lg n⌋ + 1`；多个输入则看它们的总编码长度。`lg` 是以 2 为底的对数，`ln` 是自然对数。试除到 `√n` 看似没有遍历到 `n`，最坏仍要做 `Θ(2^(β/2))` 次试除。下文分开报**算术运算次数**与**位运算次数**：学校式乘法、长除法对至多 `β` 位的数一次至多用 `O(β²)` 位运算，不能把一次大整数乘法当作一个机器指令。

## 31.1 初等数论：公约数为什么是一种线性组合？

`d ∣ a` 表示存在整数 `k` 使 `a = kd`。每个整数都整除 0；原书列举一个非零数的约数时只列正约数。20 的约数是 `1, 2, 4, 5, 10, 20`，去掉 1 和自身，剩下的是非平凡约数。只有对 **大于 1 的整数**才分素数与合数：只有平凡约数的是素数，否则是合数；0、1、负数都不属于这两类。

**同余不是相等，取模才产生代表元。** 给定整数 `a` 和正整数 `n`，带余除法唯一确定 `a = qn + r`，其中 `q = ⌊a/n⌋`、`0 ≤ r < n`。例如 `−4 = (−1)·7 + 3`，故 `−4 mod 7 = 3`。`a ≡ b (mod n)` 的意思是 `n ∣ (a−b)`；它也等价于两者余数相同。`[3]₇ = [−4]₇ = [10]₇` 是整个集合 `{3 + 7k : k ∈ ℤ}`，不是整数 3。`ℤₙ` 是这 `n` 个类的集合；下文习惯用 `0,…,n−1` 代表它们。

`gcd(a,b)` 是不全为 0 的两整数最大的非负公约数。它与次序、正负号无关，`gcd(a,0) = |a|`，另约定 `gcd(0,0) = 0`。例如 24 和 30 的公约数是 `1,2,3,6`，所以 gcd 为 6。直接比较约数不是算法的重点；关键在于，任何公约数都整除每一个整系数组合 `ax + by`。

**Bézout 性质（定理 31.2）。** 在 `a,b` 不全为 0 时，所有 `ax + by` 的**最小正值**就是 gcd。为什么不是一个更大的倍数？设最小正值为 `h`。`a mod h = a − ⌊a/h⌋h` 仍是 `a,b` 的整系数组合，却在 `[0,h)` 内，只能等于 0；同理 `h ∣ b`。所以 `h` 是公约数；而 gcd 整除所有组合，当然也整除 `h`。两边合起来只可能相等。把给出 `h` 的两个系数同时乘以任一整数，就能构造 `h` 的任一整数倍；故**组合值的全体恰是 gcd 的所有整数倍**。

两个应用会贯穿全章：

- 当 `gcd(a,n) = 1` 时，可写成 `ax + ny = 1`。模 `n` 就得到 `ax ≡ 1`，所以 `x` 是 `a` 的乘法逆元。如果 `n ∣ ab`，再把同一等式乘 `b`，可推出 `n ∣ b`；**只有先核对互素，才能这样约去一个因子**。
- 若素数 `p ∣ ab` 却不整除 `a`，则 `gcd(p,a) = 1`，上一条推出 `p ∣ b`。由此可解释唯一分解的“唯一”：把两种分解左右对照，一边的素数必等于另一边的某个素数，约去再重复；存在性来自反复把合数拆成两个更小的正因数。每个大于 1 的整数都唯一写成不同素数正整数次幂的乘积（不计次序），例如 `6000 = 2⁴·3·5³`。互素不要求任一数是素数，如 8 与 15。

## 31.2 最大公约数：余数向下走，系数向上带

非负整数 `a,b` 在 `b > 0` 时满足 `gcd(a,b) = gcd(b, a mod b)`。写成 `a = qb + r` 就能双向证明：同时整除 `a,b` 就整除 `r = a−qb`，同时整除 `b,r` 也整除 `a`。所以保留的是**全部公约数**，并非碰巧保留最大值。每一步第二参数从 `b` 换成严格小于它的非负余数，终会到 0。

```text
EUCLID(a, b)                         // a,b ≥ 0
    if b == 0: return a
    return EUCLID(b, a mod b)

EXTENDED-EUCLID(a, b)
    if b == 0: return (a, 1, 0)
    (d, x′, y′) = EXTENDED-EUCLID(b, a mod b)
    return (d, y′, x′ − ⌊a/b⌋ · y′)
```

例如 `EUCLID(30,21)` 依次得到 `(21,9) → (9,3) → (3,0)`，三次递归后返回 3。普通版只需当前一对数即可迭代。扩展版多返回什么？下一层已知 `d = bx′ + (a−qb)y′`，重排就是 `d = ay′ + b(x′−qy′)`。因此 gcd 不变，系数换成 `(y′, x′−qy′)`。

以书中图 31.1 的 `99,78` 为例。**左三列从上往下读，右两列从下往上读**；每行都满足 `ax + by = 3`。

| a | b | 商 q | x | y |
|---:|---:|---:|---:|---:|
| 99 | 78 | 1 | −11 | 14 |
| 78 | 21 | 3 | 3 | −11 |
| 21 | 15 | 1 | −2 | 3 |
| 15 | 6 | 2 | 1 | −2 |
| 6 | 3 | 2 | 0 | 1 |
| 3 | 0 | — | 1 | 0 |

最后一次回代是 `(−11, 3−1·(−11)) = (−11,14)`。验算 `99·(−11) + 78·14 = −1089 + 1092 = 3`。这是**一组**系数，不要求唯一。

**需要多少次除法？** Lamé 定理的关键是反向看：若 `a > b ≥ 1` 且做了 `k ≥ 1` 次递归调用（不计最初调用），则 `b ≥ Fₖ₊₁`、`a ≥ Fₖ₊₂`。最后一对正数至少是 `(2,1)`；每回推一层，由 `a = qb + r ≥ b + r`，最小所需输入至少按 Fibonacci 递推增长。反过来，对连续的 `(Fₖ₊₁,Fₖ)`，恰做 `k−1` 次调用（`k ≥ 2`，`F₀=0, F₁=1`）。因为 Fibonacci 数指数增长，对 `b ≥ 1` 的调用次数是 `O(1 + lg b)`；`a < b` 至多多走一次交换，`b = 0` 直接返回。

两个至多 `β` 位的参数只需 `O(β)` 次算术。粗略逐次按 `O(β²)` 收费得到 `O(β³)` 位运算；思考题 31-2 对普通 EUCLID 按每步的**实际**商长计费，可以收紧到 `O(β²)`。若把两个参数同时乘同一个正整数，整条余数链也按比例放大，商和递归次数不变。习题 31.2-5 正是借此把 `a > b ≥ 1` 时的上界 `1 + log_φ b` 改为 `1 + log_φ(b/gcd(a,b))`（此处对数的底 `φ = (1+√5)/2` 是黄金比例）。求多个数的 gcd 可两两归约；求 lcm 时若有一个数为 0 则结果为 0，否则先除后乘 `|a/gcd(a,b) · b|`。

## 31.3 模算术：加法能走遍哪些数，乘法能撤销哪些操作？

同余可以相加、相减、相乘。例如把 `a,b` 分别换成 `a+kn,b+ℓn`，新旧乘积的差仍是 `n` 的倍数。因此可以在任意中间步骤取模，也可以在同余类上定义运算而不用担心挑错代表元。除法不同：能否撤销“乘 `a`”这一步，取决于 `a`。

**群**要求运算封闭且满足结合律，有单位元，每个元素有逆元；再满足交换律就叫阿贝尔群。这里有两个有限阿贝尔群（乘法取 `n > 1`）：

| 运算 | 参加的元素 | 单位元 | 逆元 |
|---|---|---|---|
| 模 `n` 加法 | 全体 `ℤₙ`，共 `n` 个类 | 0 | `−a mod n` |
| 模 `n` 乘法 | `ℤₙ*`：`ℤₙ` 中与 `n` 互素的类 | 1 | 用扩展欧几里得求 `a⁻¹ mod n` |

为什么乘法只取这一部分？若 `ab ≡ 1 (mod n)`，则 1 是 `a,n` 的整系数组合，必有 `gcd(a,n) = 1`；充分性由 Bézout 给出。两个单位的乘积仍是单位（把各自的逆乘起来就是它的逆）。例如 `ℤ₁₅* = {1,2,4,7,8,11,13,14}`；`8·11 ≡ 13 (mod 15)`，`7·13 ≡ 1 (mod 15)`，故模 15 的 `2/7` 表示 `2·13 ≡ 11`，不是整数除法。

欧拉函数 `φ(n)` 计数 `ℤₙ*` 的大小。确定了 `n` 的不同素因数后，在 `0,…,n−1` 中排除这些素数的倍数，由容斥得到 `φ(n) = n · ∏(1−1/p)`，乘积对每个不同的素因数 `p` 只取一次。于是 `φ(p) = p−1`，`φ(pᵉ) = pᵉ⁻¹(p−1)`，`φ(45) = 45·(1−1/3)·(1−1/5) = 24`。**有公式不等于已知素因数**；代码里的试除求 `φ` 只用来核对小数。

**子群和阶。** 有限群中，非空且对群运算封闭的子集就是子群：一个元素的反复运算必重复，消去共同部分能找到单位元和逆元。元素 `a` 生成的子群写作 `⟨a⟩`。最少正 `t` 次运算回到单位元时，前 `t` 项互异，往后以 `t` 为周期，所以 `ord(a) = t = |⟨a⟩|`。不要混淆两种“反复”：在加法群 `ℤ₆` 中反复加 2 得到 `2,4,0,2,…`；在乘法群 `ℤ₇*` 中反复乘 2 得到 `2,4,1,2,…`。

Lagrange 定理说，子群的大小整除整个群的大小。直觉是把子群整体平移（乘法群中整体乘同一元素），得到的块要么完全相同、要么不交，所有块一样大且覆盖全群。因此元素的阶整除群的阶；**真子群至多占一半**。第一条在 §31.6 给出欧拉定理，第二条在 §31.8 把合数漏检的概率压到一半以下。

## 31.4 解模线性方程：一个特解，几个不同的余数？

给定 `a,b,n`，`n > 0`，求 `ax ≡ b (mod n)` 在 `[0,n)` 内的所有解。令 `d = gcd(a,n)`。若有解，`b = ax + ny`，故必有 `d ∣ b`。反过来，扩展欧几里得给出 `d = ax′ + ny′`；若 `d ∣ b`，把等式乘 `b/d`，立即得到一个特解 `x₀ = x′·(b/d) mod n`。这也说明：加法群中由 `a` 生成的子群正好是 `{0,d,2d,…,n−d}`，有 `n/d` 个**可到达的右端**。

**一个右端有几个原像？** 两个解相减给出 `n ∣ a(x−x₀)`。先把 `a,n` 都除以 `d`，利用 `a/d` 与 `n/d` 互素，得到 `n/d ∣ (x−x₀)`；反过来，相差 `n/d` 的倍数也一定都是解。所以**每个可达右端有 `d` 个不同的解**，不要把这两个计数颠倒。

```text
MODULAR-LINEAR-EQUATION-SOLVER(a, b, n)
    (d, x′, y′) = EXTENDED-EUCLID(a, n)       // 原书取 a,n > 0
    if d ∤ b: report "no solutions"; return
    x₀ = x′ · (b/d) mod n
    for i = 0 to d−1                          // 含两端
        report (x₀ + i·(n/d)) mod n
```

解 `14x ≡ 30 (mod 100)`：`2 = 14·(−7) + 100`，先乘 `30/2 = 15`，得 `x₀ = −105 mod 100 = 95`。周期为 `100/2 = 50`，第二个余数是 `145 mod 100 = 45`；再走 50 就回到 95。验算 `14·45 = 630`、`14·95 = 1330`，都余 30。相同左端若改求余 31，`2 ∤ 31`，便没有解。

![相差 50 的 45 和 95 经乘 14 后都落到模 100 的余数 30](/clrs/figures/31-linear-period.svg)

图：输入走过 50，乘积就走过 `14·50 = 7·100`；变化在模 100 时消失。

有解时，列全解需 `O(1 + lg n + d)` 次算术，其中 `d` 是输出本身的大小。`d = 1` 时任意右端恰有一解；对 `n > 1`，令 `b = 1` 就是在求乘法逆元，`d > 1` 时它不存在。把 `a,b` 归约到 `[0,n)` 不改变解集，所以负数和零也能纳入同一公式：`0x ≡ 0` 返回全部 `n` 个类，而 `0x ≡ 1 (mod n)` 在 `n > 1` 时无解。

## 31.5 中国剩余定理：从各列余数拼回一个数

《孙子算经》的余数题是：除以 3、5、7 分别余 2、3、2。23 满足条件；全部答案为 `23 + 105k`。关键条件不是三个数**整体**的 gcd 为 1，而是模数**两两互素**。

设 `N = n₁⋯nₖ`，各 `nᵢ > 1` 两两互素。取余映射 `x ↦ (x mod n₁,…,x mod nₖ)` 把 `ℤ_N` 与各个余数组成的笛卡尔积一一对应，且可按分量做加、减、乘。正向只需取余，反向构造一组“只改一个坐标”的数：

1. `mᵢ = N/nᵢ` 含其他所有模数作为因数，所以在其他坐标为 0。
2. `mᵢ` 与 `nᵢ` 互素；取 `cᵢ = mᵢ·(mᵢ⁻¹ mod nᵢ)`，其第 `i` 个坐标变成 1，其他仍为 0。
3. 指定余数 `aᵢ` 后，`x = (Σ aᵢcᵢ) mod N` 正好命中每个坐标。这证明存在性。若两个数有同一组余数，差被每个 `nᵢ` 整除；两两互素意味着它们的乘积 `N` 也整除这个差，故模 `N` 唯一。

例：求 `x ≡ 2 (mod 5)` 且 `x ≡ 3 (mod 13)`。模数积为 65；`13·2 ≡ 1 (mod 5)`，`5·8 ≡ 1 (mod 13)`，因此 `c₁ = 26 ↔ (1,0)`、`c₂ = 40 ↔ (0,1)`。答案 `2·26 + 3·40 = 172 ≡ 42 (mod 65)`。核对 `42 mod 5 = 2`、`42 mod 13 = 3`。

![模 65 的局部坐标表：从原点向下两行、向右三列到达 42](/clrs/figures/31-crt-coordinates.svg)

图：截取书中余数表的左上角。在模 65 下向下一格加 26、向右一格加 40；格内是合并后的代表元，不是余数对的乘积。

原书定理不要求在大模数上完成所有运算：知道分解后，可以先在较短的各分量上独立计算，最后重组。**模数不互素时不能套这个逆元公式。** 对两个模数，写 `x = a₁ + n₁t`，第二个约束变成 `n₁t ≡ a₂−a₁ (mod n₂)`。由 §31.4，两余数模 `gcd(n₁,n₂)` 相同才有解；若相容，通解按 `lcm(n₁,n₂)` 重复，而非按乘积给出唯一类。例如 `x ≡ 1 (mod 4)` 且 `x ≡ 3 (mod 6)` 的解是 `9 + 12k`，模 24 有 9 和 21 两个代表；把第二个余数改成 2 就无解。

## 31.6 元素的幂：可不可以降指数，怎样快速计算？

**周期属于群里的元素。** 在 `ℤ₇*` 里，3 从零次幂开始依次得到 `1,3,2,6,4,5,1`，周期 6，跑遍所有单位；2 的序列却是 `1,2,4,1`，周期只有 3。一般地，`ordₙ(a)` 是最小的正整数 `t` 使 `aᵗ ≡ 1 (mod n)`，前提是 `gcd(a,n) = 1`。元素的阶整除 `φ(n)`，所以：

- **欧拉定理**：`n > 1` 且 `gcd(a,n) = 1` 时，`a^φ(n) ≡ 1 (mod n)`。于是已知 `φ(n)` 时，`a^(φ(n)−1)` 代表 `a` 的逆；直接用扩展欧几里得不必知道 `φ(n)`。
- **费马小定理**：对素数 `p`，`p ∤ a` 时 `a^(p−1) ≡ 1 (mod p)`；等价形式 `aᵖ ≡ a (mod p)` 对所有整数 `a` 成立，包括 `p ∣ a`。不能反过来因一个底满足等式就断言模数是素数。

若 `ordₙ(g) = φ(n)`，`g` 叫原根，乘法群是循环群。对 `n > 1`，这恰发生在 `n = 2, 4, pᵉ, 2pᵉ`，其中 `p` 为奇素数、`e ≥ 1`。有原根时，每个单位 `a` 都等于某个 `gᶻ`（模 `n`）；指数 `z` 称为离散对数，它模 `φ(n)` 唯一，因为 `gˣ ≡ gʸ` 当且仅当 `x ≡ y (mod φ(n))`。若底不是原根，周期要改成底自身的阶。多项式变换需要恰好指定阶的单位根，也是在用这一点。

**平方到 1 之前能是什么？** 对奇素数幂 `pᵉ`，`x² ≡ 1` 意味着 `pᵉ ∣ (x−1)(x+1)`。这两个因数相差 2，奇素数 `p` 不能同时整除它们；故整份 `pᵉ` 都在一边，`x ≡ 1` 或 `x ≡ −1`。若对 `n > 1` 找到别的平方根，就是合数的证据，如 `6² ≡ 1 (mod 35)` 而 6 既不是 1 也不是 34。**没找到**不说明是素数，例如 9 也是奇素数幂。

### 反复平方不要求底可逆

求 `aᵇ mod n`，`b ≥ 0`、`n > 0`。偶指数只需先算**一次**半指数再平方；奇指数先剥去一个 `a` 就回到偶数。每次乘完都取模，所以不曾写下巨大的整数 `aᵇ`。下面沿用第四版的递归方向；零次幂按 1 处理，再取模以兼容 `n = 1`。

```text
MODULAR-EXPONENTIATION(a, b, n)
    if b == 0: return 1 mod n
    if b is even:
        d = MODULAR-EXPONENTIATION(a, b/2, n)
        return d·d mod n
    d = MODULAR-EXPONENTIATION(a, b−1, n)
    return a·d mod n
```

用同一组 `a = 7, b = 560, n = 561` 走一遍。表从基例向外读（即书中图 31.4 的回程），遇到正偶指数就将上一结果平方，遇到奇指数就乘 7，每步取模。

| 指数 | 依次返回的余数 |
|---|---|
| `0 → 1 → 2 → 4 → 8` | `1 → 7 → 49 → 157 → 526` |
| `16 → 17 → 34 → 35` | `103 → 160 → 355 → 241` |
| `70 → 140 → 280 → 560` | `298 → 166 → 67 → 1` |

若 `b > 0` 有 `L` 位，需要 `L−1` 次折半和 `b` 的二进制中 1 的个数那么多次减一，合计 `L` 到 `2L−1` 次递归调用。可执行版从低位读指数：维护 `结果 · 当前底^剩余指数 ≡ 原底^原指数 (mod n)`。剩余指数为奇数就先把一个底乘入结果，再平方底、把指数整除 2；剩余指数为 0 时结果即答案。若从高位读，顺序不同：已有前缀 `h`，读到位 `v` 后要得到 `2h+v`，应**先平方结果，再按该位决定是否乘原底**。两种算法在 `β` 位输入上都只用 `O(β)` 次模乘、`O(β³)` 位运算，无需对底与模数作互素假设。

## 31.7 RSA：两个模幂为何在整个余数集合上互逆？

这里只研究书中**玩具数学模型**。消息是 `[0,n)` 中的整数，不是任意字节串。用 `P` 表示公开的变换、`S` 表示与它配对的逆变换。在加密的叙述里，用接收者的 `P` 将 `M` 变成 `C`，接收者用 `S` 还原；在签名的抽象叙述里，发送者算 `σ = S(M)`，验证者检查 `P(σ) = M`。前者关心谁能读，后者关心谁能验证，方向和目的不同。**两个变换在代数上互逆，只证明正确性，并不证明保密或签名安全。** 下面的整数运算不是实际加密或签名方案。

### 用习题 31.7-1 的小整数逐步计算

| 步骤 | 条件和算式 | 本例 |
|---|---|---|
| 选模数 | 两个不同的奇素数 `p,q`，`n = pq` | `p = 11, q = 29, n = 319` |
| 数单位 | `φ(n) = (p−1)(q−1)` | `10·28 = 280` |
| 选互逆指数 | `e > 1` 与 `φ(n)` 互素；`d` 为 `e` 模 `φ(n)` 的正逆元 | `e = 3, d = 187`，因为 `3·187 = 1 + 2·280` |
| 公开方向 | `P(M) = Mᵉ mod n` | `P(100) = 1 000 000 mod 319 = 254` |
| 逆方向 | `S(C) = Cᵈ mod n` | `S(254) = 254¹⁸⁷ mod 319 = 100` |

公钥写作 `(e,n)`、私钥写作 `(d,n)`。容易用错的地方是**求指数的逆取模 280，应用指数取模 319**。模数与被求逆的数不同，两个取模动作不能交换。

**正确性（定理 31.36）。** 两个方向的复合都是 `Mᵉᵈ mod n`。由 `ed = 1 + k(p−1)(q−1)`，先只看模 `p`：

1. 若 `p ∤ M`，费马给出 `M^(p−1) ≡ 1 (mod p)`，于是 `Mᵉᵈ ≡ M · (M^(p−1))^(k(q−1)) ≡ M (mod p)`。
2. 若 `p ∣ M`，两边都余 0，根本不必用费马。模 `q` 同样分这两种情况。
3. 两个分量都相同，由 CRT 的唯一性得到 `Mᵉᵈ ≡ M (mod pq)`，对**所有** `M ∈ ℤₙ` 成立。

不能偷换成“对每个 `M` 套一次欧拉定理”，那会丢掉非单位。例如 `M = 11` 与 319 的 gcd 是 11，但 `P(11) = 55`、`S(55) = 11` 仍成立。小例中可以核对从 0 到 318 的全部消息。对 `β` 位模数，固定常数 `e` 的公开方向只需 `O(1)` 次模乘，`O(β)` 位指数 `d` 的逆方向需 `O(β)` 次；学校式位成本分别为 `O(β²)`、`O(β³)`。素性判断、已知两个素数求乘积、给定大合数求分解是不同问题；一般整数分解未有已知的经典多项式时间算法，这不是本节互逆定理的结论。

## 31.8 素性测试：证人能定案，没找到证人不能定案

**输入与代价。** 素数定理给 `π(n) ∼ n/ln n`，其中 `π(n)` 是不大于 `n` 的素数个数。从大致相同位长的整数中均匀独立取样，素数比例约 `1/ln n`；找一个 1024 位素数约需考察 `ln(2¹⁰²⁴) ≈ 710` 个随机整数，只取奇数则约减半。这说的是**候选数的分布**。另一种随机性是下文**给定一个候选数以后**，把哪些底拿来测试。确定性试除只需尝试 2 及不大于 `⌊√n⌋` 的奇数：若 `n = uv` 且两因数都大于 1，至少一个不超过 `√n`。它能给出因数，但最坏试除次数对位长是指数级。

### 先问费马：最后一步是否为 1？

对奇数 `n > 2`，`PSEUDOPRIME(n)` 算 `2^(n−1) mod n`：若不等于 1 则报合数；若等于 1，只是通过了底 2 的测试。合数在底 `a ∈ {1,…,n−1}` 满足 `a^(n−1) ≡ 1 (mod n)`，称为**底 `a` 的伪素数**。例如 `341 = 11·31`，但 `2³⁴⁰ ≡ 1 (mod 341)`。再多换几个底并不能从根本上修补判据：**Carmichael 数**是对每个与它互素的底都通过费马测试的合数。`561 = 3·11·17` 就是一个：`2,10,16` 都整除 560，所以对任一单位 `a`，`a⁵⁶⁰` 在这三个素数模下都余 1，CRT 便给出模 561 也余 1。

### Miller–Rabin：在平方链上找证人

书中 `MILLER-RABIN` 每轮独立均匀取整数 `a ∈ [2,n−2]`（两端都含），避免两个没有信息的底 `1,n−1`。**随机核心实际用于奇数 `n ≥ 5`，轮数 `s` 必须是正整数**；`n = 3` 虽是奇素数，该抽样区间却是空的。包装函数先处理 `n < 2`（不是素数，并不称为合数）、`2,3`（素数）和其余偶数（合数），才进入随机核心。

把 `n−1 = 2ᵗu`，其中 `u` 奇、`t ≥ 1`。从 `x₀ = aᵘ mod n` 开始做 `t` 次平方，始终有 `xᵢ = a^(2ⁱu) mod n`。如果 `n` 是素数，最后一项一定是 1，且第一次到达 1 时，不可能从非 `±1` 的数平方而来。这两种不可能事件都是**可复算的合数证据**。

```text
WITNESS(a, n)                              // n ≥ 5 为奇数，2 ≤ a ≤ n−2
    写 n−1 = 2ᵗu，其中 u 为奇数
    x = MODULAR-EXPONENTIATION(a, u, n)
    for i = 1 to t:
        y = x² mod n
        if y == 1 and x != 1 and x != n−1: return TRUE
        x = y
    return x != 1

MILLER-RABIN(n, s)                         // 同上，s ≥ 1
    for j = 1 to s:
        a = RANDOM(2, n−2)
        if WITNESS(a, n): return COMPOSITE
    return PROBABLY_PRIME
```

原书最后一个返回值写作 `PRIME`，这里强调它在随机核心的含义是“可能是素数”。全链都是 1，或者末尾是 1 且最后一个非 1 的数是 `n−1`，这一轮都**没有**证人；一个合数也可能出现这两种结果。若末尾不是 1，或平方链从非平凡平方根进入 1，这一轮就找到了证人。

![对 561 从 7 的 35 次幂开始连续平方，最后从 67 而非正负 1 到达 1](/clrs/figures/31-witness-chain.svg)

图：把 §31.6 的模幂回程最后四次平方单独取出。`560 = 2⁴·35`，底 7 的序列为 `241 → 298 → 166 → 67 → 1`。费马只看末项，Miller–Rabin 却看见 `67² = 4489 = 8·561 + 1`，而 67 既不是 1 也不是 560。所以 7 是 561 的证人；相反，底 50 给 `50³⁵ mod 561 = 560`，下一项是 1，随后都是 1，本轮不能定案。

### 为什么只会错一边？概率的条件是什么？

对**每个固定的奇合数 `n`**，定理 31.39 证明在 `1,…,n−1` 中至少 `(n−1)/2` 个底是证人。先看理由：非证人的末项是 1，所以它一定可逆（`a^(n−2)` 就是逆）。若有单位不通过费马，所有通过费马的单位构成乘法封闭的**真子群**，非证人只能在里面。对 Carmichael 数这组单位太大，需用更细的平方信息：

- 在所有单位的链上取仍能出现 `−1` 的最高层 `j`（底 `−1` 在第 0 层就给出一个）。每个非证人在第 `j` 层一定是 `±1`：要么一直为 1，要么在不晚于 `j` 处到过 `−1`，下一步便是 1。
- 第 `j` 层等于 `±1` 的单位也构成子群。它不可能是全群：奇 Carmichael 数不是素数幂（若是 `pᵉ` 且 `e > 1`，原根的阶被 `p` 整除，不可能整除 `pᵉ−1`）。故可把 `n` 写成两个大于 1 的互素因子的积。选一个在第 `j` 层给 `−1` 的底，用 CRT 拼出一个单位，使它在第一分量模下等于该底，在第二分量模下等于 1；它的第 `j` 层是一负一正两个分量，不可能整体为 `±1`。这就找到了子群外的元素。

由 §31.3，两种情形下容纳所有非证人的子群都至多占单位群一半。去掉本来就不是证人的 `1,n−1` 更不会降低证人比例。于是素数必通过；固定合数有放回地**独立、均匀**抽 `s` 次底，全部漏掉证人的概率至多 `2⁻ˢ`（定理 31.40；更强分析可界到 `4⁻ˢ`）。重复同一个底 `s` 次没有这项保证。最坏 `O(sβ)` 次算术运算，`O(sβ³)` 位运算。

注意条件的方向：上界是 **`Pr[通过 | 固定合数]`**，不是 `Pr[合数 | 通过]`。假设候选只在大于 1 的数中产生，先验素数比例为 `ρ > 0`，那么通过后仍为合数的概率至多 `(1−ρ)·2⁻ˢ / (ρ + (1−ρ)·2⁻ˢ)`。没有候选分布，就不能给后一种概率。这也解释了为什么素数密度和单侧误差要分别讲。素性判定另有确定性多项式算法（AKS），不是只有靠随机才有多项式时间；两者都不要求先分解输入。

## 可运行实现：从 Bézout 系数到素性证人

两份代码使用相同的例子，普通 gcd 取非负值。扩展版本保留 `ax + by = d` 所需的符号；模数必须为正，乘法逆与 CRT 的分量模数取大于 1。解方程返回 `[0,n)` 内全部解，空间与解数成正比；CRT 仅实现两两互素、非空、等长的输入。用固定种子的伪随机源是为了复现教学计算，不用于生成密钥。

### Java（17+）

参数和模数用 `int`，乘法前先提升为 `long`；CRT 要求**模数乘积**能放入正 `int`，用带溢出检查的乘法建立乘积。这个类型范围是实现限制，不是数论定理的限制。

```java
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

public class NumberTheory {
    record Bezout(long d, long x, long y) {}

    static long gcd(int a, int b) {
        long x = Math.abs((long) a), y = Math.abs((long) b);
        while (y != 0) {
            long r = x % y;
            x = y;
            y = r;
        }
        return x;
    }

    private static Bezout nonnegative(long a, long b) {
        if (b == 0) return new Bezout(a, 1, 0);
        Bezout r = nonnegative(b, a % b);
        return new Bezout(r.d, r.y, r.x - (a / b) * r.y);
    }

    static Bezout extendedGcd(int a, int b) {
        Bezout r = nonnegative(Math.abs((long) a), Math.abs((long) b));
        return new Bezout(r.d, a < 0 ? -r.x : r.x, b < 0 ? -r.y : r.y);
    }

    static int inverse(int a, int n) {
        if (n <= 1) throw new IllegalArgumentException("modulus must exceed 1");
        Bezout r = extendedGcd(a, n);
        if (r.d != 1) throw new ArithmeticException("no inverse");
        return Math.floorMod(r.x, n);
    }

    static List<Integer> solutions(int a, int b, int n) {
        if (n <= 0) throw new IllegalArgumentException("positive modulus required");
        Bezout r = extendedGcd(a, n);
        if (b % r.d != 0) return List.of();
        long x = Math.floorMod(r.x * (b / r.d), n), step = n / r.d;
        List<Integer> out = new ArrayList<>();
        for (long i = 0; i < r.d; i++, x = (x + step) % n) out.add((int) x);
        return out;
    }

    static int crt(int[] residues, int[] mods) {
        if (mods.length == 0 || mods.length != residues.length)
            throw new IllegalArgumentException("need one residue per modulus");
        int n = 1;
        for (int m : mods) {
            if (m <= 1) throw new IllegalArgumentException("modulus must exceed 1");
            n = Math.multiplyExact(n, m);
        }
        int x = 0;
        for (int i = 0; i < mods.length; i++) {
            int m = n / mods[i];
            long c = (long) m * inverse(m, mods[i]); // 0 ≤ c < n
            x = Math.floorMod(x + residues[i] * c, n);
        }
        return x;
    }

    static int phi(int n) {
        if (n < 1) throw new IllegalArgumentException("positive n required");
        int count = n, rest = n;
        for (int p = 2; p <= rest / p; p++) {
            if (rest % p != 0) continue;
            do { rest /= p; } while (rest % p == 0);
            count -= count / p;
        }
        return rest == 1 ? count : count - count / rest;
    }

    static int modPow(int a, long b, int n) {
        if (b < 0 || n <= 0) throw new IllegalArgumentException("need b >= 0, n > 0");
        long result = 1 % n, base = Math.floorMod(a, n);
        while (b > 0) {
            if ((b & 1) != 0) result = result * base % n;
            b >>= 1;
            if (b != 0) base = base * base % n;
        }
        return (int) result;
    }

    // n−1 = 2^t · u；同一候选的所有底共用这次分解。
    private static boolean witness(int a, int n, int t, int u) {
        long x = modPow(a, u, n);
        for (int i = 0; i < t; i++) {
            long y = x * x % n;
            if (y == 1 && x != 1 && x != n - 1) return true;
            x = y;
        }
        return x != 1;
    }

    static boolean probablyPrime(int n, int s, Random rng) {
        if (s < 1) throw new IllegalArgumentException("positive round count required");
        if (n < 2) return false;
        if (n == 2 || n == 3) return true;
        if ((n & 1) == 0) return false;
        int t = Integer.numberOfTrailingZeros(n - 1), u = (n - 1) >> t;
        for (int i = 0; i < s; i++)
            if (witness(2 + rng.nextInt(n - 3), n, t, u)) return false;
        return true;
    }

    public static void main(String[] args) {
        long g = gcd(30, 21);
        List<Integer> xs = solutions(14, 30, 100);
        int x = crt(new int[]{2, 3}, new int[]{5, 13});
        assert g == 3 && extendedGcd(99, 78).equals(new Bezout(3, -11, 14));
        assert xs.equals(List.of(95, 45)) && solutions(14, 31, 100).isEmpty();
        assert x == 42 && phi(45) == 24;
        int p = 11, q = 29, n = p * q, e = 3;
        int d = inverse(e, (p - 1) * (q - 1)), c = modPow(100, e, n);
        assert d == 187 && c == 254;
        for (int m = 0; m < n; m++) assert modPow(modPow(m, e, n), d, n) == m;
        assert modPow(7, 560, 561) == 1 && witness(7, 561, 4, 35);
        assert !witness(50, 561, 4, 35) && probablyPrime(97, 8, new Random(31));
        System.out.printf("gcd=%d; x=%d,%d; CRT=%d; RSA=%d%n", g, xs.get(0), xs.get(1), x, c);
    }
}
```

### Python（3.10+）

Python 使用任意精度整数。为了不让大整数上的长余数链碰到解释器递归深度限制，扩展欧几里得改用迭代：给两行余数各带一对系数，更新余数 `r₀−q·r₁` 时，对两列系数做完全相同的行变换。

```python
from math import prod
from random import Random


def gcd(a, b):
    a, b = abs(a), abs(b)
    while b:
        a, b = b, a % b
    return a


def extended_gcd(a, b):
    r0, r1 = abs(a), abs(b)
    x0, x1, y0, y1 = 1, 0, 0, 1
    while r1:
        q, r = divmod(r0, r1)
        r0, r1 = r1, r
        x0, x1 = x1, x0 - q * x1
        y0, y1 = y1, y0 - q * y1
    return r0, x0 if a >= 0 else -x0, y0 if b >= 0 else -y0


def inverse(a, n):
    if n <= 1:
        raise ValueError("modulus must exceed 1")
    d, x, _ = extended_gcd(a, n)
    if d != 1:
        raise ValueError("no inverse")
    return x % n


def solutions(a, b, n):
    if n <= 0:
        raise ValueError("positive modulus required")
    d, x, _ = extended_gcd(a, n)
    if b % d:
        return []
    x0, step = x * (b // d) % n, n // d
    return [(x0 + i * step) % n for i in range(d)]


def crt(residues, mods):
    if not mods or len(residues) != len(mods) or any(m <= 1 for m in mods):
        raise ValueError("need one residue per modulus > 1")
    n, x = prod(mods), 0
    for a, ni in zip(residues, mods):
        m = n // ni
        x = (x + (a % ni) * m * inverse(m, ni)) % n
    return x


def phi(n):
    if n < 1:
        raise ValueError("positive n required")
    count, rest, p = n, n, 2
    while p * p <= rest:
        if rest % p == 0:
            while rest % p == 0:
                rest //= p
            count -= count // p
        p += 1
    return count if rest == 1 else count - count // rest


def mod_pow(a, b, n):
    if b < 0 or n <= 0:
        raise ValueError("need b >= 0, n > 0")
    result, base = 1 % n, a % n
    while b:
        if b & 1:
            result = result * base % n
        b >>= 1
        if b:
            base = base * base % n
    return result


def _witness(a, n, t, u):
    x = mod_pow(a, u, n)
    for _ in range(t):
        y = x * x % n
        if y == 1 and x not in (1, n - 1):
            return True
        x = y
    return x != 1


def probably_prime(n, s, rng):
    if s < 1:
        raise ValueError("positive round count required")
    if n < 2:
        return False
    if n in (2, 3):
        return True
    if n % 2 == 0:
        return False
    t, u = 0, n - 1
    while u % 2 == 0:
        t, u = t + 1, u // 2
    for _ in range(s):
        if _witness(rng.randrange(2, n - 1), n, t, u):
            return False
    return True


if __name__ == "__main__":
    g, xs = gcd(30, 21), solutions(14, 30, 100)
    x = crt([2, 3], [5, 13])
    assert g == 3 and extended_gcd(99, 78) == (3, -11, 14)
    assert xs == [95, 45] and not solutions(14, 31, 100)
    assert x == 42 and phi(45) == 24
    p, q, e = 11, 29, 3
    n, d = p * q, inverse(e, (p - 1) * (q - 1))
    c = mod_pow(100, e, n)
    assert d == 187 and c == 254
    assert all(mod_pow(mod_pow(m, e, n), d, n) == m for m in range(n))
    assert mod_pow(7, 560, 561) == 1 and _witness(7, 561, 4, 35)
    assert not _witness(50, 561, 4, 35) and probably_prime(97, 8, Random(31))
    print(f"gcd={g}; x={xs[0]},{xs[1]}; CRT={x}; RSA={c}")
```

Java 用 `java -ea NumberTheory` 开启断言，Python 不加 `-O`。两个入口的输出都是 `gcd=3; x=95,45; CRT=42; RSA=254`。随机函数的布尔值 `true/True` 表示“通过”，不可解释为得到了一个可验证的素数证明。

## 复杂度与适用条件速查

下表的 `β` 是各输入整数位长的上界；除最后一行外，`n` 为正模数。CRT 行假设乘积模数 `N` 也至多 `β` 位。

| 问题 | 算术运算上界 | 条件或位成本 |
|---|---|---|
| 普通 / 扩展欧几里得 | `O(β)` | 普通版迭代只存常数个整数；朴素逐步估算 `O(β³)` 位，普通版摊细为 `O(β²)` 位 |
| 模逆 | 一次扩展欧几里得 | 要求 `n > 1` 且 `gcd(a,n) = 1` |
| 列全模方程解 | `O(1 + lg n + d)` | `d = gcd(a,n)`；不相容时不枚举 |
| CRT | `O(k(1 + lg N))` | `k` 次取逆足够，给出的是模 `N` 的一个代表元 |
| 模幂 | `O(1 + lg(b+1))` 次模乘 | `b ≥ 0`，`O(β³)` 位 |
| RSA 数学变换 | 固定 `e` 时 `O(1)`；至多 `β` 位的 `d` 需 `O(β)` 次模乘 | `O(β²)` / `O(β³)` 位，不含生成参数 |
| Miller–Rabin | `O(sβ)` | `O(sβ³)` 位；固定合数在独立均匀选底下误通过的概率有界 |

## 习题与延伸练习

**书中习题：把条件代回去。**

- 31.1-2、31.1-14：若素数只有有限多个，它们的积加一的任意素因数都不在表内；不要误说积加一自身必为素数。灯泡题中，第 `i` 盏被按的次数是 **`i` 的正约数个数**，不是 `⌊n/i⌋`；约数能成对，只有平方数有一个落单的平方根，最后亮的是编号为平方数的灯。
- 31.2-2、31.2-6：`EXTENDED-EUCLID(899,493) = (29,−6,11)`。连续 Fibonacci 数既能让递归特别深，又便于验系数：`8·2 + 5·(−3) = 1`。
- 31.4-1 至 31.4-3：`35x ≡ 10 (mod 50)` 恰有 `6,16,26,36,46` 五个解。特解先对 `n/d` 而非 `n` 取余也可，改变的只是枚举起点。不互素时不能直接约去系数：`6·2 ≡ 6·7 (mod 10)` 而 `2 ≢ 7 (mod 10)`。
- 31.5-1 至 31.5-3：模 5 余 4、模 11 余 5 给 `49 + 55k`；模 9、8、7 余 1、2、3 给 `10 + 504k`。若某数是单位，分量上的逆拼回后就是整体的逆，因为每一对分量相乘都等于 1。
- 31.8-1、31.8-2：奇数 `n > 1` 既非素数又非素数幂时，可在两个互素因子上分别选 `+1,−1`，CRT 拼出的就是 1 的非平凡平方根。`561` 的三个素因数给出 `lcm(2,10,16) = 80 ∣ 560`，可与正文的 Carmichael 例子相互核对。

**章末思考题。** 31-1 的二进制 gcd 用奇偶、减法和折半代替取余：两个都是偶数先同时除 2 并记住共同的 2；一奇一偶只除偶数；两个奇数不等时用较大者与较小者之差的一半替换较大者。31-2 将长除法按商的位数收费，说明整条余数链不能按最昂贵的一步重复收费。31-3 比较 Fibonacci 的朴素递归、记忆化和二阶矩阵快速幂：单位算术下分别是指数、线性、对数，而写出 `Fₙ` 本身就需要 `Θ(n)` 位，最后一个界不能直接当成位耗时。31-4 考察奇素数 `p` 模下的**非零**平方剩余：每个平方恰来自 `x` 和 `−x` 两个非零根，故有 `(p−1)/2` 个。当 `p = 4k+3` 且 `a` 是非零平方剩余时，`a^(k+1) mod p` 给出一个平方根；并非对任意模数都能这样开方。

**题型推荐。**

- [卡牌分组](https://leetcode.cn/problems/x-of-a-kind-in-a-deck-of-cards/)与[水壶问题](https://leetcode.cn/problems/water-and-jug-problem/)：前者将频次数组归约为一个 gcd；后者在容量界以外还需检查目标是否为两个容量的 gcd 的倍数。
- [超级次方](https://leetcode.cn/problems/super-pow/)：把十进制指数从高位读入，前缀 `h` 后接数字 `v` 等于 `10h+v`，所以用 `result¹⁰ · aᵛ` 更新。这样即使 `a` 不与 1337 互素也不需降幂。
- [第 N 个神奇数字](https://leetcode.cn/problems/nth-magical-number/)：二分的计数用容斥，需要 lcm 而非直接乘积；[字符串的最大公因子](https://leetcode.cn/problems/greatest-common-divisor-of-strings/)除了长度的 gcd，还需检查重复拼接是否相容。
- [计数质数](https://leetcode.cn/problems/count-primes/)：枚举区间内全部素数可用筛；它和判定单个以二进制给出的大整数是否为素数是不同任务。

## 参考资料

- Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2022). *Introduction to Algorithms* (4th ed.). MIT Press. Chapter 31: Number-Theoretic Algorithms, pp. 903–956.
- Rivest, R. L., Shamir, A., & Adleman, L. (1978). A method for obtaining digital signatures and public-key cryptosystems.
- Miller, G. L. (1976). Riemann's hypothesis and tests for primality. Rabin, M. O. (1980). Probabilistic algorithm for testing primality.
- Agrawal, M., Kayal, N., & Saxena, N. (2004). PRIMES is in P.
- Diffie, W., & Hellman, M. (1976). New directions in cryptography.
- Knuth, D. E. *The Art of Computer Programming*, Vol. 2: Seminumerical Algorithms.
