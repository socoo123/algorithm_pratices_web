# 第十一章：哈希表（Hash Tables）

编译器读到一个变量名，要知道它有没有声明、声明记录在哪里，并不需要知道它按字典序排第几。这样的动态集合只要求 **INSERT、SEARCH、DELETE**。能不能不沿着链表比较 n 个名字，而是直接算出该去哪里找？

本章按第四版的顺序回答：**11.1 直接寻址表**（第 273–274 页）、**11.2 哈希表与链地址法**（第 275–282 页）、**11.3 哈希函数**（第 282–293 页）、**11.4 开放定址法**（第 293–301 页）、**11.5 实际机器上的选择**（第 301–307 页）。第 308–311 页是思考题与注记。全文槽号从 **0** 开始，`T[0..m−1]` 两端都包含。散列即哈希；说「期望常数」时，要问清楚：**对什么取期望，表可以装多满，一次探测究竟花多少？**

---

## 11.1 直接寻址表：用空间换确定的时间

假设键是互异的整数，全集 `U = {0, …, m−1}`。分配 m 个槽：键 k 存在时，`T[k]` 指向它的记录（键和卫星数据）；不存在时存 `NIL`。原书图 11.1 中 `U = {0, …, 9}`，实际键集 `K = {2, 3, 5, 8}`：

| 槽号 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|---|
| T | — | — | →2 | →3 | — | →5 | — | — | →8 | — |

```
DIRECT-ADDRESS-SEARCH(T, k)   return T[k]
DIRECT-ADDRESS-INSERT(T, x)   T[x.key] = x
DIRECT-ADDRESS-DELETE(T, x)   T[x.key] = NIL
```

找 5 只读 `T[5]`；删除键为 5 的记录只清空这一格；以后再找 5 就得到 `NIL`。不需要经过别的键，所以三者都是**最坏 Θ(1)**，不包括最初分配和清空表的时间。记录也可以直接存在槽中：下标已经给出了键，但仍要能区分「空」与「值恰好为零」。若只问成员资格，甚至每个键只需一位。

代价是按**可能的键数**而非实际记录数付费：32 位无符号键共有 2³² 个，即使只存四个键，按每槽 8 字节算也要 32 GiB。免去逐格初始化不是免去地址空间：习题 11.1-4 可额外紧凑存放活键 `S[0..n−1]`，让 `T[k]` 给出候选位置 j，只有 `0 ≤ j < n` 且 `S[j] = k` 才算存在。初始化仅令 `n = 0`；删除时用末项填洞并更新其反向索引。

## 11.2 哈希表：槽位可以共享

改用函数 `h: U → {0, …, m−1}`。现在只分配 m 个槽，即使 U 大到列不出来也能建表；同一个键在同一张表中必须总算到同一处。若 `|U| > m`，至少有两个**可能的**键落到同槽（鸽巢原理），不是说当前几个键一定冲突。碰到相同槽号仍要比对实际键，不能把「哈希值相同」当成「记录相同」。

### 链地址法：同槽不覆盖，挂成一条链

`T[j]` 是一条链表的头指针，空链用 `NIL`。**不变式：每个已存元素 x 恰在 `T[h(x.key)]` 那条链中。** 不同桶互不相干，搜索只用看一个桶。三个操作直接复用第 10 章：

```
CHAINED-HASH-INSERT(T, x)   LIST-PREPEND(T[h(x.key)], x)
CHAINED-HASH-SEARCH(T, k)   return LIST-SEARCH(T[h(k)], k)
CHAINED-HASH-DELETE(T, x)   LIST-DELETE(T[h(x.key)], x)
```

设 `m = 9`、`h(k) = k mod 9`，按习题 11.2-2 依次插入 `5, 28, 19, 15, 20, 33, 12, 17, 10`。槽号依次是 `5, 1, 1, 6, 2, 6, 3, 8, 1`。跟踪槽 1：先是 `28`，头插 19 后是 `19 → 28`，最后头插 10：

![槽 1 的链头是 10，后继依次是 19、28](/clrs/figures/11-chain-head.svg)

**图 11-A｜** 箭头从链头指向后继。查找 19 比较 10、19 即成功；查找不存在的 37（也余 1）必须比较 10、19、28，走到链尾才失败。

| 槽 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|
| 链（头 → 尾） | — | 10 → 19 → 28 | 20 | 12 | — | 5 | 33 → 15 | — | 17 |

头插是**最坏 Θ(1)**，前提是已知是新元素，不必先查重。按**节点指针**删除且用双向链表时，两侧邻居均已知，也是最坏 Θ(1)；若给的是键，必须先找，若只用单链表，一般还要找前驱。文末字典的 `put` 支持更新旧键、`remove` 接受键，两者都要检查链，而不是直接享受这两个最坏常数界。

### 平均链长不是最长链长

**装载因子 `α = n/m`** 是 n 个元素在 m 个桶中的平均链长，可以超过 1。如果都进同一桶，查找最坏仍为 `Θ(n)`，与普通链表一样。空间为 `Θ(m+n)`；当 `m = Θ(n)` 才既有线性空间，又保持常数平均链长。

为分析搜索，先假设**独立均匀散列**：每个不同的键独立、等概率地选择一个槽，一旦选定就固定下来，再查同一个键不重抽。这是随机预言机的理想模型，不是每次调用随机数生成器。假设计算哈希和比较键各用常数时间：

- **查找失败（定理 11.1）。** 对尚未存入的固定键 k，每个已存键与它同槽的概率都是 `1/m`。把 n 个碰撞指示量相加，期望比较 `n/m = α` 个键；加上定位桶的成本，时间为 `Θ(1+α)`。
- **查找成功（定理 11.2）。** 从 n 个已存键中等概率选目标。若选中第 i 个插入的键（i 从 1 起），挡在它前面的只能是后来插入且同槽的键。期望比较 `1+(n−i)/m` 个键。对 i 取平均得 `1+(n−1)/(2m)`，即 `1+α/2−α/(2n)`；时间仍为 `Θ(1+α)`。这不是在均匀挑桶：较长的链有更多可能被选中的目标。

于是链地址只要求 `n = O(m)` 就能得到期望常数查找。它不要求完全无冲突。反过来，独立均匀模型下 n 个不同键的**期望冲突对数**是 `n(n−1)/(2m)`；**至少一次冲突的概率**则是 `1−∏(1−i/m)`（`i = 0, …, n−1`，`n ≤ m`）。365 个槽中有 22 个键时约为 47.57%，23 个时约为 50.73%。约 `√m` 个键就值得准备处理冲突，这和「平均链仍很短」并不矛盾。

## 11.3 哈希函数：随机性从哪里来？

### 11.3.1 静态散列：先选定函数

固定函数本身没有概率，表现取决于输入分布。例如对独立均匀分布于 `[0,1)` 的实数键，`⌊mk⌋` 等概率落入 m 个槽；实际键常是有规律的整数或字符串，不一定有这个便利。

| 方法 | 怎样得到槽号 | 何时要小心 |
|---|---|---|
| 除法 | `h(k) = k mod m`，如 `100 mod 12 = 4` | `m = 2ᵖ` 只看低 p 位，对齐地址的低位恰有规律。选不太靠近 2 的幂的质数可能有帮助，但不是均匀性的证明 |
| 一般乘法 | `h(k) = ⌊m · (kA−⌊kA⌋)⌋`，`0 < A < 1` | m 可以与 A 分开选。取 `A = (√5−1)/2`、`m = 1000`，键 `61..65` 分别落在 `700, 318, 936, 554, 172` |
| 乘移（multiply-shift） | `m = 2ˡ`，选 w 位正整数 a，令 `A = a/2ʷ`。算 `r₀ = (ka) mod 2ʷ`，再取 `⌊r₀/2ʷ⁻ˡ⌋` | 保留**低字的高 l 位**，不是整个乘积的高位，也不是低 l 位。固定 a 仍没有随机保证 |

原书图 11.4 的数值例：`k = 123456`、`a = 2654435769`、`w = 32`、`l = 14`。乘积是 `76300 · 2³² + 17612864`，将后者逻辑右移 18 位得到槽 **67**。

![64 位乘积舍弃高字 76300，从低字 17612864 的高 14 位得到 67](/clrs/figures/11-multiply-shift.svg)

**图 11-B｜** 上排是两个字，下排只展开低字；粗框标出下一步保留的部分。

```java
class WordHash {
    // k、a 是 32 位位型；0 ≤ bits ≤ 32。long 能表示全部无符号结果。
    static long multiplyShift(int k, int a, int bits) {
        long low = Integer.toUnsignedLong(k * a);
        return low >>> (32 - bits);
    }
}
```

```python
def multiply_shift(k, a, bits, w=32):
    # 输入是 w 位字，0 ≤ bits ≤ w；Python 整数不会自行回绕。
    return ((k * a) & ((1 << w) - 1)) >> (w - bits)
```

### 11.3.2 随机散列：先固定键，再随机选函数

固定 h 若恰与输入规律吻合，会让一批键挤进同一槽。随机散列把选择权换到算法一边：**独立于输入键，在建表时从有限族 H 中均匀抽一个 h**，此后该表的插、查、删都用它。随机的是整张表的函数，不是每次查找的结果。

若对任意固定的不同键 `x ≠ y` 都有 `Prₕ[h(x) = h(y)] ≤ 1/m`，就称这个族为**全域（通用）散列族**。于是失败查找的期望比较数至多是 `n/m`；成功查找前的额外比较也只需相加两两碰撞的概率。**推论 11.3：** 从空的 m 槽表出发，用链地址处理任意预先固定的 s 次字典操作，其中插入次数 `n = O(m)`，总时间期望 `Θ(s)`。不要求输入键本身随机；也不是选定 h 后每次操作都保证常数，更不涵盖看过 h 的结果才故意挑下一批键的情形。

### 11.3.3 分清单个槽、碰撞与联合分布

| 对从 H 均匀抽出的 h，问什么？ | 保证 |
|---|---|
| 均匀：固定一个键 k、一个槽 q | `Pr[h(k) = q] = 1/m` |
| ε-全域：固定两个不同键 x、y | `Pr[h(x) = h(y)] ≤ ε`；`ε = 1/m` 就是全域 |
| d-独立：固定 d 个互异的键与 d 个指定槽（槽可重复） | 同时得到所有指定输出的概率为 `1/mᵈ` |

2-独立蕴含全域，因为相同输出可以是 m 个槽中的任一个，概率 `m · 1/m² = 1/m`。反过来未必：若 U 正好有 m 个槽号，只有恒等映射的族从不碰撞，当然全域，但每个键的落点完全固定。**只控制碰撞对已足以分析链，不足以控制一整段连续槽都被占满的概率。** 后者在 11.5 分析线性探测时很重要。

### 11.3.4 怎样构造这样的族？

**先在质数域内打散，再压到任意 m 个槽。** 取质数 `p > m`，互异键都是 `[0,p−1]` 内的整数。独立均匀取 `a ∈ {1, …, p−1}`、`b ∈ {0, …, p−1}`，定义 `hₐ,ᵦ(k) = ((ak+b) mod p) mod m`。例如 `p = 17, m = 6, a = 3, b = 4` 时，键 8 的中间值是 `28 mod 17 = 11`，落槽 `11 mod 6 = 5`。**需要是质数的是 p，不是 m。**

为什么全域（定理 11.4）？固定不同的 x、y，模 p 后的两个结果一定不同，否则 `a(x−y) ≡ 0 (mod p)`。反过来，给出任意两个不同的余数，就能用 `(x−y)` 的模逆唯一解回 a、b。于是余数对均匀遍历所有**有序、互不相等**的对。固定第一个余数，在第二个的 `p−1` 个选择里，最多 `⌈p/m⌉−1 ≤ (p−1)/m` 个会在模 m 后与它相等；碰撞概率至多 `1/m`。

**更便宜的随机乘移。** 在全部 w 位奇数中均匀抽 a，再做 11.3.1 的乘移。该族保证碰撞概率至多 `2/m`（定理 11.5）：损失的是碰撞界的常数因子，不是运行时间的阶。切勿因为某个固定乘数在一个样例上能打散连续整数，就给那个固定函数同样的保证。

### 11.3.5 长键：不能把一整串字符当成一个机器字

一种办法是把字符当成数字，从左到右更新 `q = (Bq + c) mod m`。Horner 法只保留前缀的余数，不用构造巨大整数；固定字长实现仍要保证乘加的中间值装得下。首次处理 L 个字符需 `Θ(L)`，比较两个长键也未必是常数。可以在节点里缓存哈希值，先排除哈希不等的键，再比较可能相等的字符串。Java 的 `String.hashCode()` 就按 UTF-16 码元以 31 为基数乘加，在 32 位字上回绕；相等键必须有相同哈希值，反之不成立，键存放期间也不能改变参与哈希和相等判断的内容。

若希望对长键也有概率界，习题 11.3-6 把**固定长度** d 的向量当成模质数 p 的多项式系数，均匀选求值点 b。两不同向量之差是非零多项式，根最多 `d−1` 个，故碰撞概率至多 `(d−1)/p`；变长输入还要编码长度，不能只补零。另一种思路是把任意字节串的 SHA-256 摘要解释成整数再模 m，把一个固定长度的随机盐放在输入前可得到一族函数。这是对理想随机预言机的**工程近似**，不等于证明独立均匀。

## 11.4 开放定址法：把「一个槽号」变成「一串槽号」

元素全放在槽数组里，不再给每个节点存链指针。对固定键 k，探测 `h(k,0), …, h(k,m−1)`；这 m 项要是槽 `0..m−1` 的一个**排列**，否则明明有空槽也可能找不到。每槽最多一项，故 `α ≤ 1`，表满时已有键仍能查，但新键无法插入。以下是**无删除、键不存在才调用 INSERT** 的原书操作，两个循环都包含 `m−1`：

```
HASH-INSERT(T, k)
    for i = 0 to m−1
        q = h(k, i)
        if T[q] == NIL
            T[q] = k
            return q
    error "hash table overflow"

HASH-SEARCH(T, k)
    for i = 0 to m−1
        q = h(k, i)
        if T[q] == k
            return q
        if T[q] == NIL
            return NIL
    return NIL
```

**搜索不变式：** 查到 k 之前，沿它当初插入的同一条路径前进。如果 k 已在后面，插入时一定经过了当前槽；所以在当前槽看到从未占用的 `NIL`，就能断定 k 不在表里。遍历 m 次的限制保证满表查缺失键也会停。

### 双重散列与线性探测

双重散列取 `h(k,i) = (h₁(k) + i·h₂(k)) mod m`：起点、步长都依赖键。回到起点的最小步数是 `m/gcd(m,h₂(k))`，所以步长必须与 m **互质**。例如 `m = 10`、步长 4，从槽 1 只能走 `1 → 5 → 9 → 3 → 7 → 1`。常用两种搭配：m 为质数，步长取 `1..m−1`；或 m 为 2 的幂，步长恒奇数。**线性探测**是步长固定为 1 的特例，走到表尾折回槽 0。作为对照，另有二次探测 `h₁(k)+c₁i+c₂i²` 再模 m，系数与容量选不好也会漏槽；第四版本节分析的具体方法是双重散列和线性探测。

**跟原书图 11.5 算。** `m = 13`，`h₁(k) = k mod 13`，`h₂(k) = 1+(k mod 11)`，每一行接着上行插入：

| 键 | 起点 | 步长 | 依序探测（最后一个为空槽） |
|---|---|---|---|
| 79 | 1 | 3 | 1 |
| 69 | 4 | 4 | 4 |
| 72 | 7 | 7 | 7 |
| 98 | 7 | 11 | 7 → 5 |
| 50 | 11 | 7 | 11 |
| 14 | 1 | 4 | 1（79）→ 5（98）→ 9 |

此时若删除 98 并把槽 5 写成 `NIL`，再查 14 会在槽 5 错报不存在。通用办法是墓碑 `DELETED`：**查找经过它不能停；已知新键可占用它；支持更新的字典必须先确认后面没有同键。** 文末实现先记第一个墓碑，继续探测，找到旧键就原地更新，否则才用墓碑插入。删到只剩一个活键也可能留下一大片墓碑，所以仅用 `α = 活键数/m` 已不足以预测查找时间。

### 探测次数：把模型的条件写在界旁边

假设**无删除，`α < 1`，独立均匀排列散列**：每个不同键独立地、等概率选定 m! 个排列之一，同一个键则总用相同排列。注意两个层次：**是排列**保证能找遍表；**是独立均匀的排列**才支持下面的期望界。线性探测至多产生 m 个排列；双重散列的起点与步长至多给 m² 种组合。它们都不能直接套用这个理想模型的数值保证。

| 操作 | 在上述条件下的期望探测次数上界 | α = 1/2 | α = 3/4 | α = 9/10 |
|---|---|---|---|---|
| 失败查找或插入新键（定理 11.6、推论 11.7） | `1/(1−α)` | 2 | 4 | 10 |
| 成功查找（定理 11.8，还须等概率查已存键，`n > 0`） | `ln(1/(1−α))/α` | < 1.387 | < 1.849 | < 2.559 |

**失败界怎么来？** 第一次探测一定发生。若前 j 次都撞到占用槽，下一次仍撞到占用槽的条件概率是 `(n−j)/(m−j) ≤ α`，因为没有重复探测。需要第 `i+1` 次探测的概率至多 `αⁱ`；把各次探测发生的概率相加，至多 `1+α+α²+… = 1/(1−α)`。插入新键正是一次失败查找再写入找到的空槽，无需多探一次。

**成功界为什么小？** 查某个键重走它插入时的路径。第 `i+1` 个键插入前只占了 i 格，它的期望次数至多 `m/(m−i)`。对 `i = 0..n−1` 取平均得到 `(m/n) · Σ 1/j`（`j = m−n+1..m`），用从 `m−n` 到 m 的 `1/x` 积分作上界就得到表中对数。**空槽比例要与 0 保持常数距离**，才能给失败查找与插入常数上界；仅说 `n = O(m)` 没有用，满表时它照样成立。

## 11.5 实际机器上的选择：一次探测不等于一次主存访问

### 11.5.1 线性探测：聚集、缓存与无墓碑删除

线性探测有**一次聚集**：若一个空槽前面紧挨 i 个已占用槽，下一键的起点均匀时，选中这 `i+1` 个位置中任何一个都会填上它。该空槽被填的概率为 `(i+1)/m`，长段因此更容易变长。只数槽探测次数的 RAM 模型中，一般双重散列比较有利。

在分层内存里，寄存器、缓存、主存的访问代价不同；一次缓存未命中调入的不是单个槽，而是一整个块。沿用 11.4 的 13 槽示例，在两种策略下都先插 `79, 69, 72, 98, 50`，**再加一个键 2**（占槽 2），最后都插 14。假设表首与 64 字节块对齐，槽连续紧排，每槽 16 字节，则槽 0–3 在块 A，4–7 在 B，8–11 在 C：

| 策略 | 探测槽/块 | 冷块数 |
|---|---|---:|
| 线性探测 | 1/A → 2/A → 3/A | 1 |
| 双重散列 | 1/A → 5/B → 9/C | 3 |

**表 11-C｜** 两边都是三次探测。线性探测先撞 79 和 2 才写槽 3；双重散列先撞 79 和 98 才写槽 9。若这些块起初都不在缓存且本次操作期间没有被逐出，前者只需调入一个块，后者需要三个。不是所有相邻槽都一定在同块，也不能据此断言任意机器上线性探测都更快。

**定理 11.9** 给出的不是 11.4 的探测次数公式：若起点函数 `h₁` 从 **5-独立**族选取且 `α ≤ 2/3`，线性探测的查找、插入、删除都用**期望常数时间**。更一般地 `α = 1−ε` 时有 `O(1/ε²)` 的期望时间界。这里要控制长占用段，不能把仅有两键碰撞保证的全域族当成 5-独立族。

**删除为什么能不留墓碑？** 所有键都沿同一方向循环走。设洞在 q，后面槽 s 里的键为 k。从 k 的起点到槽 j 的探测序号是 `g(k,j) = (j−h₁(k)) mod m`。仅当 `g(k,q) < g(k,s)` 时，查找 k 会**先遇洞再遇 k**，必须把 k 搬到 q；否则留下 k，继续扫描。移动后 s 成为新洞，遇到一个空槽时后面的键都不依赖这个洞，便可停止。模距离在跨过数组末尾时仍正确，不能直接比较两个下标大小。

原书图 11.6：`m = 10`，`h₁(k) = k mod 10`，依次插 `74, 43, 93, 18, 82, 38, 92`，落点为 `4, 3, 5, 8, 2, 9, 6`。删除槽 3 的 43：74 在自己的起点 4，不动；93 从起点 3 才能走到槽 5，故从 5 搬到 3；92 起点为 2，它的路径也经过新洞 5，故从 6 搬到 5。槽 7 为空，修复结束。

[播放补洞删除：为什么 74 留下，93 和 92 却要搬？](#linear-delete) · [看实页录屏（MP4）](media/11-linear-delete.mp4)

<!-- clrs-demo:linear-delete -->

![局部槽 2 至 7 的三个状态，93 从 5 搬到 3，92 从 6 搬到 5，最终的洞在 6](/clrs/figures/11-linear-delete.svg)

**图 11-D｜** 横杠是空槽。洞在 3 时先跳过处于起点的 74；93 从槽 5 补槽 3，洞转到 5；92 从槽 6 补槽 5，洞转到 6。扫描在原本为空的槽 7 停止，槽 4 的 74 从未移动。

<!-- /clrs-demo -->

```python
def linear_probing_hash_delete(table, q):
    """整数键，起点 k % m，None 表示空；q 是待删键所在的槽。"""
    m = len(table)
    table[q] = None
    s = (q + 1) % m
    while table[s] is not None:
        k = table[s]
        if (q - k) % m < (s - k) % m:
            table[q], table[s] = k, None
            q = s
        s = (s + 1) % m
```

这是原书 `LINEAR-PROBING-HASH-DELETE(T, q)` 的单循环写法。双重散列的不同键可能用不同步长；从洞起顺着数组往后扫，不能得知哪些键的探测路径经过它，因此不能照搬这段删除法。

### 11.5.2 层次内存上的哈希函数：用寄存器里的计算换访存

如果少碰一次远处的缓存块就能省下一次慢访问，那么多做几次寄存器乘加未必贵。第四版用受 RC6 启发的 **wee** 函数说明这点。设机器字长 w 为偶数，参数 a 为随机奇数字，b 为随机字，书中建议 `r = 4` 轮。定义 `f_c(x) = swap((2x²+cx) mod 2ʷ)`，`swap` 交换一个字的高低两半。奇数 c 使每轮成为一个置换：若两输入 x、y 的二次式相等，它们的差为 `(x−y)(2(x+y)+c)`；后一因子是奇数、在模 2ʷ 下可逆，所以只能是 x = y。交换半字也可逆。

对 t 位输入，系数取 `c = a+2t`，把**长度**而不只是补零后的数值带入，而且 c 仍是奇数。短输入从 `k+b` 开始做 r 轮再模 m。多字输入从低字到高字切分，最高字不足 w 位补零；把上一字混完的状态带到下一字。下列 Python 即原书 `WEE(k, a, b, t, r, m)` 的逐字版本（加法与乘法按 w 位字解释）：

```python
def wee(k, a, b, t, r, m, w=64):
    # k 是 t 位非负输入（允许前导零）；w 为正偶数，a 为奇数，m > 0。
    mask = (1 << w) - 1
    half = w // 2
    q = b
    c = a + 2 * t
    for _ in range((t + w - 1) // w):
        q = ((k & mask) + q) & mask
        k >>= w
        for _ in range(r):
            x = (2 * q * q + c * q) & mask
            q = ((x << half) & mask) | (x >> half)
    return q % m
```

用小字长手算：`w = 8, a = 3, b = 5, r = 4, m = 13`。输入 `0x306` 的位长指定为 `t = 12`，字从低到高为 `0x06, 0x03`，`c = 27`。第一字加初值后为 11，四轮得 `177 → 214 → 165 → 145`；第二字加 145 后为 148，四轮得 `203 → 181 → 144 → 3`，故槽号是 **3**。空输入 `t = 0` 没有字，按 `WEE` 的循环直接返回 `b mod m`。

这里有两条不同的结论：一是**性能实测**，书中作者在 2019 MacBook Pro 的大表上报告，一次 wee 求值比随机探测一槽快 2–10 倍，不能当作任意机器的保证；二是**随机性假设**，书中基于单字混合近似随机预言机来讨论长输入的近似 5-独立性，并未证明这几个乘加就是严格的 5-独立族，更不是推荐拿教学函数保护秘密数据。

---

## 把两种冲突策略写成字典

以下 Java、Python 各给出链地址和双重散列两个版本。它们实现按键更新、查找和删除，不实现有序遍历。默认链表 **9 桶**，到 `n > m` 才翻倍，便于复现 11.2；开放定址初始 **13 槽**，用 `h₁ = hash mod m`、`h₂ = 1+(hash mod (m−2))`，初始时就能复现 11.4 的 1 → 5 → 9。哈希值可为负，槽号须非负。这里选确定函数来重演例子，不声称它们满足随机模型。

链表扩容时按**新**槽数分配原有节点，不用重新查重。开放定址分别记活键数 `size` 与含墓碑的非空槽数 `used`；仅占用从未使用的槽才增加 `used`。若下一次插入会把 `used` 推过 `3m/4`，活键不多（插入后至多半满）就按原容量重建以清掉墓碑，否则扩到约两倍大的质数表。更新已有键和复用墓碑都不触发扩容。这样探测必遇 `NIL`，扩容后也不会刚插几项就又要重建。这些阈值是实现策略，不是书中定理；翻倍搬迁的均摊成本也不等于每次操作的最坏成本。

### Java：链地址法

```java
/**
 * 链地址法哈希表（简化教学版）
 * 桶数组 + 单链表，头插法；默认 9 桶，超过每桶平均 1 项时扩容。
 */
public class ChainedHashMap<K, V> {

    private static class Node<K, V> {
        final K key;
        V value;
        Node<K, V> next;

        Node(K key, V value, Node<K, V> next) {
            this.key = key;
            this.value = value;
            this.next = next;
        }
    }

    private static final int INIT_CAPACITY = 9;

    private Node<K, V>[] table;
    private int size;

    @SuppressWarnings("unchecked")
    public ChainedHashMap() {
        table = (Node<K, V>[]) new Node[INIT_CAPACITY];
    }

    /** floorMod 使负的 hashCode 也得到合法槽号；键不能为 null。 */
    private int indexFor(Object key) {
        return Math.floorMod(key.hashCode(), table.length);
    }

    public V get(Object key) {
        for (Node<K, V> e = table[indexFor(key)]; e != null; e = e.next) {
            if (e.key.equals(key)) {
                return e.value;
            }
        }
        return null;
    }

    public void put(K key, V value) {
        int idx = indexFor(key);
        for (Node<K, V> e = table[idx]; e != null; e = e.next) {
            if (e.key.equals(key)) {   // 键已存在：更新
                e.value = value;
                return;
            }
        }
        table[idx] = new Node<>(key, value, table[idx]);  // 头插法
        size++;
        if (size > table.length) {
            resize();
        }
    }

    public V remove(Object key) {
        int idx = indexFor(key);
        Node<K, V> prev = null;
        for (Node<K, V> e = table[idx]; e != null; e = e.next) {
            if (e.key.equals(key)) {
                if (prev == null) {
                    table[idx] = e.next;
                } else {
                    prev.next = e.next;
                }
                size--;
                return e.value;
            }
            prev = e;
        }
        return null;
    }

    public int size() {
        return size;
    }

    @SuppressWarnings("unchecked")
    private void resize() {
        Node<K, V>[] old = table;
        table = (Node<K, V>[]) new Node[Math.multiplyExact(old.length, 2)];
        for (Node<K, V> head : old) {
            while (head != null) {
                Node<K, V> next = head.next;  // 改链之前保存旧后继
                int idx = indexFor(head.key);
                head.next = table[idx];
                table[idx] = head;
                head = next;
            }
        }
    }
}
```

### Java：开放定址法（双重散列 + 墓碑）

```java
public class OpenAddressingHashMap<K, V> {
    private static final Object DELETED = new Object();
    private Object[] keys = new Object[13], values = new Object[13];
    private int size, used;

    // 返回同键所在槽；若不存在，返回可插入的槽。null 是空槽，不接受 null 键。
    private int slot(Object key) {
        int h = key.hashCode(), m = keys.length;
        int q = Math.floorMod(h, m), step = 1 + Math.floorMod(h, m - 2);
        int firstDeleted = -1;
        while (keys[q] != null) {
            if (keys[q] == DELETED) {
                if (firstDeleted < 0) firstDeleted = q;
            } else if (keys[q].equals(key)) {
                return q;
            }
            q = (int) (((long) q + step) % m);
        }
        return firstDeleted >= 0 ? firstDeleted : q;
    }

    private boolean live(int q) {
        return keys[q] != null && keys[q] != DELETED;
    }

    @SuppressWarnings("unchecked")
    public V get(Object key) {
        int q = slot(key);
        return live(q) ? (V) values[q] : null;
    }

    public void put(K key, V value) {
        int q = slot(key);
        if (!live(q)) {
            int m = keys.length;
            if (keys[q] == null && 4L * (used + 1L) > 3L * m) {
                rebuild(size + 1 <= m / 2 ? m : nextPrime(Math.multiplyExact(2, m)));
                q = slot(key);  // 容量或探测路径已经改变
            }
            if (keys[q] == null) used++;
            size++;
            keys[q] = key;
        }
        values[q] = value;
    }

    @SuppressWarnings("unchecked")
    public V remove(Object key) {
        int q = slot(key);
        if (!live(q)) return null;
        V old = (V) values[q];
        keys[q] = DELETED;
        values[q] = null;
        size--;                 // 墓碑仍占非空槽，不减 used
        return old;
    }

    public int size() { return size; }

    private void rebuild(int capacity) {
        Object[] oldKeys = keys, oldValues = values;
        keys = new Object[capacity];
        values = new Object[capacity];
        for (int i = 0; i < oldKeys.length; i++) {
            Object k = oldKeys[i];
            if (k != null && k != DELETED) {
                int q = slot(k);
                keys[q] = k;
                values[q] = oldValues[i];
            }
        }
        used = size;
    }

    private static int nextPrime(int x) {
        while (true) {
            int d = 2;
            while ((long) d * d <= x && x % d != 0) d++;
            if ((long) d * d > x) return x;
            x++;
        }
    }
}
```

### Python：相同的链地址与开放定址操作

```python
class ChainedHashMap:
    class _Node:
        __slots__ = ("key", "value", "next")

        def __init__(self, key, value, nxt):
            self.key = key
            self.value = value
            self.next = nxt

    INIT_CAPACITY = 9

    def __init__(self):
        self._table = [None] * self.INIT_CAPACITY
        self._size = 0

    def _index(self, key):
        return hash(key) % len(self._table)

    def get(self, key, default=None):
        node = self._table[self._index(key)]
        while node is not None:
            if node.key is key or node.key == key:
                return node.value
            node = node.next
        return default

    def put(self, key, value):
        idx = self._index(key)
        node = self._table[idx]
        while node is not None:
            if node.key is key or node.key == key:  # 键已存在：更新
                node.value = value
                return
            node = node.next
        self._table[idx] = self._Node(key, value, self._table[idx])  # 头插法
        self._size += 1
        if self._size > len(self._table):
            self._resize()

    def remove(self, key):
        idx = self._index(key)
        prev, node = None, self._table[idx]
        while node is not None:
            if node.key is key or node.key == key:
                if prev is None:
                    self._table[idx] = node.next
                else:
                    prev.next = node.next
                self._size -= 1
                return node.value
            prev, node = node, node.next
        return None

    def size(self):
        return self._size

    def _resize(self):
        old = self._table
        self._table = [None] * (len(old) * 2)
        for head in old:
            while head is not None:
                nxt = head.next
                idx = self._index(head.key)
                head.next = self._table[idx]
                self._table[idx] = head
                head = nxt


class OpenAddressingHashMap:
    # 单独的哨兵让 None 也可以作为正常键。
    _EMPTY, _DELETED = object(), object()

    def __init__(self):
        self._keys = [self._EMPTY] * 13
        self._values = [None] * 13
        self._size = self._used = 0

    def _slot(self, key):
        h, m = hash(key), len(self._keys)
        q, step = h % m, 1 + h % (m - 2)
        first_deleted = None
        while self._keys[q] is not self._EMPTY:
            current = self._keys[q]
            if current is self._DELETED:
                if first_deleted is None:
                    first_deleted = q
            elif current is key or current == key:
                return q
            q = (q + step) % m
        return q if first_deleted is None else first_deleted

    def _live(self, q):
        return self._keys[q] is not self._EMPTY and self._keys[q] is not self._DELETED

    def get(self, key, default=None):
        q = self._slot(key)
        return self._values[q] if self._live(q) else default

    def put(self, key, value):
        q = self._slot(key)
        if not self._live(q):
            m = len(self._keys)
            if self._keys[q] is self._EMPTY and 4 * (self._used + 1) > 3 * m:
                self._rebuild(m if self._size + 1 <= m // 2 else self._next_prime(2 * m))
                q = self._slot(key)
            if self._keys[q] is self._EMPTY:
                self._used += 1
            self._size += 1
            self._keys[q] = key
        self._values[q] = value

    def remove(self, key):
        q = self._slot(key)
        if not self._live(q):
            return None
        old = self._values[q]
        self._keys[q], self._values[q] = self._DELETED, None
        self._size -= 1
        return old

    def size(self):
        return self._size

    def _rebuild(self, capacity):
        old_keys, old_values = self._keys, self._values
        self._keys = [self._EMPTY] * capacity
        self._values = [None] * capacity
        for k, v in zip(old_keys, old_values):
            if k is not self._EMPTY and k is not self._DELETED:
                q = self._slot(k)
                self._keys[q], self._values[q] = k, v
        self._used = self._size

    @staticmethod
    def _next_prime(x):
        while True:
            d = 2
            while d * d <= x and x % d:
                d += 1
            if d * d > x:
                return x
            x += 1
```

**试走一次更新与复用。** 在开放定址实现中依次存入 `79, 69, 72, 98, 50, 14`，初始值就用键本身。此时 `size = used = 6`。`remove(98)` 返回 98，使槽 5 成为墓碑，`size = 5, used = 6`。`put(14,140)` 跳过墓碑，在槽 9 找到旧键，只改值；再 `put(157,157)`，它也走 `1 → 5 → 9 → 0`，槽 0 真空，确定键不存在，于是复用槽 5。最后 `get(14) = 140`、`get(157) = 157`，`size = used = 6`，没有扩容。

## 怎样选：先问字典需要什么保证

| 需要解决的问题 | 选择与边界 |
|---|---|
| 小而稠密的整数全集 | 直接寻址。时间是最坏常数，空间由全集决定；若只有成员资格可用位向量 |
| 键域大、按键增删查 | 链地址。固定工作负载配全域族、`n = O(m)`，期望常数；单次碰撞链仍可能长达 n |
| 紧凑的槽数组 | 开放定址。保留足够空槽；要有可遍历全表的探测序列、正确的删除策略和墓碑清理策略 |
| 连续内存、缓存代价高 | 线性探测能利用缓存局部性。需好的起点散列和负载控制，并非只需把双重散列的步长改为 1 |
| 最小值、后继、键范围查询或最坏时间保证 | 哈希表不维护键的大小顺序；第 12 章的二叉搜索树按树高操作，第 13 章的红黑树才保证高 `O(lg n)` |

**扩容与期望不要混读。** 对只增长的表，容量翻倍时各次搬迁的元素总数是几何级数，n 次插入只摊到 `O(n)` 次搬迁。若每次重新安置的期望成本是常数，总的搬迁时间才是期望 `O(n)`，并非每一次插入都只花常数时间。真实实现也各有取舍：Java `HashMap` 以桶处理冲突，CPython `dict` 用开放定址与扰动探测，都不是对上面理想公式的直接实现。

### 原书练习与延伸

- **11.2-3、11.2-5：** 链内按键排序可使某些失败搜索早停，却让插入也得找位置；最坏仍会走完整条链。若 `|U| > (n−1)m`，任意固定 h 都存在至少 n 个键同槽。比较「平均链长」「最长链长」与「固定输入、随机选 h」。
- **11.3-3、11.3-4：** 基数为 `2ᵖ`、模数为 `2ᵖ−1` 时，每一位的权重模 m 都为 1，变位词必冲突；再用 11.3.1 的乘法例子体会取小数部分如何改变结果。
- **11.4-1、11.4-3、11.4-5：** 向 11 槽表插 `10, 22, 31, 4, 15, 28, 17, 88, 59`。线性探测的槽数组是 `[22,88,—,—,4,15,28,17,59,31,10]`；用 `h₂(k) = 1+(k mod 10)` 则是 `[22,—,59,17,4,15,28,88,—,31,10]`。解释为什么后者能探遍全表，但不能直接据此套定理 11.8。理想模型下把 α 换成 `7/8`，失败上界为 8，成功上界约 2.377。
- **思考题 11-1、11-3：** 半满以内、独立均匀排列下，单次插入的探测次数超过 p 的概率至多 `2⁻ᵖ`；对 n 次插入用联合界，可得最长探测的期望 `O(lg n)`。独立均匀链地址的 n 槽装 n 键则可从单桶二项分布出发，得最长链期望 `O(lg n / lg lg n)`。这两个上界都不是单次查找的平均长度。
- **思考题 11-2：** 静态集合可以原地排序后用二分作最坏 `O(lg n)` 查找。若改用理想开放定址，设有 `e = m−n > 0` 个空槽。在随机探测顺序中它们把 n 个占用槽隔成 `e+1` 段（含首尾两段）；各段由对称性期望长 `n/(e+1)`。失败查找扫过首段再探一个空槽。因此要让平均耗时为 `O(lg n)`，额外槽数至少要有 `Ω(n/lg n)`，取这个量级也就足够。
- **思考题 11-4：** 2-独立族的两个不同输入拥有独立标签；只观察过一个消息及其标签，对新消息猜一个模 p 标签，成功概率仍至多 `1/p`。这比「很少碰撞」要求更强。

章末注记把链地址追溯至 Luhn，开放定址追溯至 Amdahl，全域散列追溯至 Carter 与 Wegman；读者还会见到针对**预先已知的静态集合**构造的完美散列。只对这一固定集合无冲突，并不推翻整个大键域必有冲突的鸽巢原理。

### 相关题目

- [705 · 设计哈希集合](https://leetcode.cn/problems/design-hashset/) 与 [706 · 设计哈希映射](https://leetcode.cn/problems/design-hashmap/)：比较小整数全集的直接寻址与链地址做法；分别写出空间按什么计。
- [1 · 两数之和](https://leetcode.cn/problems/two-sum/)：让字典保存已见值到下标的映射，先查补数再插自己，不能把一个位置用两次。
- [242 · 有效的字母异位词](https://leetcode.cn/problems/valid-anagram/) 与 [49 · 字母异位词分组](https://leetcode.cn/problems/group-anagrams/)：小字母表可直接寻址计数；分组时用完整计数签名或排序串作键，而非只比较可能冲突的哈希值。
- [128 · 最长连续序列](https://leetcode.cn/problems/longest-consecutive-sequence/)、[380 · O(1) 时间插入、删除和获取随机元素](https://leetcode.cn/problems/insert-delete-getrandom-o1/) 与 [146 · LRU 缓存](https://leetcode.cn/problems/lru-cache/)：分别用集合识别序列起点、用字典定位数组中的元素、用字典定位双向链表节点。
