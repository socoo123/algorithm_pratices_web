# 第 32 章：字符串匹配（String Matching）

在 `T = ratatat` 中查找 `P = at`，答案是文本里的三处，而不只是「找到了」。如果明天要换一个模式，是再扫一遍文本，还是今天就给文本建索引？本章前四节研究一次扫描中**怎样避免重复比较**；第四版的 32.5 节反过来固定文本，研究**怎样把一次出现变成索引中的一项**。

原书路线：**32.1 朴素匹配**（第 960–962 页）、**32.2 Rabin–Karp**（第 962–967 页）、**32.3 有限自动机**（第 967–975 页）、**32.4 KMP**（第 975–985 页）、**32.5 后缀数组**（第 985–996 页）。模运算用到第 31 章；KMP 与 LCP 的线性界用到第 16 章的摊还分析；后缀数组的倍增构造用到第 8 章的稳定计数排序。

### 先分清位移、起点、终点

字符取自有限字母表 `Σ`。按书用从 1 起、含两端的区间：文本 `T[1..n]`、模式 `P[1..m]`。非空模式先假设 `1 ≤ m ≤ n`。**合法位移** `s` 满足 `0 ≤ s ≤ n−m` 且 `T[s+1..s+m] = P`。因此位移是模式前面有几个文本字符，而不是原书的起始下标。图 32.1 的 `abcabaabcabac` 中，`abaa` 在第 4–7 个字符，报告 `s = 3`。在从 0 起的代码里，这正是半开区间 `[3,7)`。

`Pₖ` 表示 `P` 的前 `k` 个字符，`P₀ = ε` 是空串。若 `x = wy`，`w` 是 `x` 的前缀；若 `x = yw`，`w` 是后缀；「真」前缀或后缀要求比原串短。一个匹配结束于 `i`，等价于 `P` 是已读文本 `T[1..i]` 的后缀。后文反复用到**重叠后缀引理 32.1**：两个串若都贴在同一串的右端，短串必是长串的后缀，等长则相等。

| 方法 | 预处理什么 | 查找阶段（不含预处理） |
|---|---|---|
| 朴素 | 无 | 最坏 `Θ((n−m+1)m)` |
| Rabin–Karp | 模式和首窗口指纹，`Θ(m)` | 最坏同朴素；指纹近似均匀、真匹配很少时可期望线性 |
| 有限自动机 | 模式与字母表的转移表，优化后 `O(m·字母表大小)` | 每字符一次查表，`Θ(n)` |
| KMP | 模式的前缀函数，`Θ(m)` | 现场求转移，摊还 `Θ(n)` |
| 后缀数组（SA） | **文本**的非空后缀，倍增建表 `O(n log n)` | 书中二分命中后左右验证 `O(m log n + km)`；本文双边界二分 `O(m log n + k)`，`k` 为命中数 |

## 32.1 朴素匹配：从头再比的代价

把 `P` 当成一张透明模板。枚举 `s = 0,1,…,n−m`，每次从左到右比，遇到第一处不同就停，全部相同才报告；无论成功还是失败，下一步都只移动一格。因此不会漏掉相邻窗口的重叠部分。

原书图 32.3：`T = acaabc`，`P = aab`。下表的列号从 0 起，与位移一致。

**`s=0`**：第一对 `a=a`，第二对 `c≠a`。

| 下标 | 0 | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|---|
| `T` | a | **c** | a | a | b | c |
| `P` | a | **a** | b | | | |

**`s=1`**：第一对 `c≠a`，立刻停。

| 下标 | 0 | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|---|
| `T` | a | **c** | a | a | b | c |
| `P` | | **a** | a | b | | |

**`s=2`**：三格全中。

| 下标 | 0 | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|---|
| `T` | a | c | **a** | **a** | **b** | c |
| `P` | | | **a** | **a** | **b** | |

**`s=3`**：第二对 `b≠a`。四个窗口只有 `s=2` 合法。

| 下标 | 0 | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|---|
| `T` | a | c | a | **a** | **b** | c |
| `P` | | | | **a** | **a** | b |

### 为什么每个合法位移恰好报告一次？

```
NAIVE-STRING-MATCHER(T, P, n, m)
1  for s = 0 to n - m
2      if P[1..m] == T[s+1..s+m]
3          print "Pattern occurs with shift" s
```

进入位移 `s` 时，已报告的正是小于 `s` 的所有合法位移。当前的字符比较恰好判定定义中的等式，因而保持不变式。循环在最后一个窗口 `s=n−m` **之后**结束。代价不是简单地「有两重循环」：文本 `aⁿ` 与模式 `aᵐ` 使每一个窗口真的要比 `m` 次，最坏 `Θ((n−m+1)m)`；当 `m=⌊n/2⌋` 时为二次。

为什么仍值得学这种方法？若文本与模式字符独立、均匀来自大小 `d≥2` 的字母表，能比到第 `j` 个字符就得先有 `j−1` 个相同，概率为 `1/d^(j−1)`。把到达各位置的概率相加，每个窗口期望不足 2 次比较。真正的缺陷是**同样的信息被反复使用却没有被保存**：若 `aaab` 在位移 0 匹配，第 4 个字符已知为 `b`，位移 1、2、3 都不可能成立。

---

## 32.2 Rabin–Karp：指纹不同就跳过，相同还要验证

把字母编码成 `0..d−1`，把长度固定为 `m` 的串看成 `d` 进制整数。先不取模：模式的值是 `p`，窗口 `T[s+1..s+m]` 的值是 `tₛ`。**同长**保证即使有前导零，整数相等也等价于逐字符相等。

Horner 法则 `O(m)` 算出 `p` 和 `t₀`。之后滑一格只做常数次算术：

`tₛ₊₁ = d·(tₛ − T[s+1]·d^(m−1)) + T[s+m+1]`。
先减掉最高位，再乘进制左移，再加上新的最低位。例如 `m=5`，`tₛ=31415`，新字符 `2`，最高位 `3`：

`tₛ₊₁ = 10·(31415 − 3·10000) + 2 = 14152`。

数太大时，每步只保留模素数 `q` 的余数，预先求最高位的权 `h = d^(m−1) mod q`。先减去旧首位的贡献，再乘 `d` 加入新末位，运算结果规范到 `0..q−1`；应选能在机器字内安全做模乘的参数。模不同一定非法；模相同只是候选（hit），逐字符比较失败叫**假命中**（spurious hit）。验证保证答案精确，不需要相信「碰撞概率足够小」。

### 跟踪图 32.4：两个候选，只报告一个

`T = 2359023141526739921`，`P = 31415`，`d=10`，`q=13`。`h=3`，模式指纹为 `7`。位移 6 的窗口是 `31415`；接着移到 7，用 `(10·(7−3·3)+2) mod 13 = 8` 得到 `14152` 的指纹。位移 12 的 `67399` 的余数又是 `7`，但首字符就与模式不同。全部候选按位移为 `[6,12]`，**实际报告 `[6]`**。

![两个窗口指纹都是 7，逐位核对后只返回位移 6](/clrs/figures/32-hash-hits.svg)

图 32-A：模 13 只筛候选；粗框标出假命中在验真时暴露的第一个字符。

### 滚动循环（字符已编码，下标从 1 起）

```
RABIN-KARP-MATCHER(T, P, n, m, d, q)
1  h = d^(m−1) mod q
2  p = 0
3  t₀ = 0
4  for i = 1 to m                          // preprocessing
5      p  = (d·p + P[i]) mod q
6      t₀ = (d·t₀ + T[i]) mod q
7  for s = 0 to n - m                      // matching
8      if p == tₛ
9          if P[1..m] == T[s+1..s+m]
10             print "Pattern occurs with shift" s
11     if s < n - m
12         tₛ₊₁ = (d·(tₛ − T[s+1]·h) + T[s+m+1]) mod q
```

循环不变式：第 8 行执行时，`tₛ` 是当前完整窗口的模 `q` 值。首窗口由 Horner 法则初始化，第 12 行用同余运算保持不变式；最后一轮没有新字符，故必须先检查 `s<n−m`。只在第 9 行为真时报告，不会误报；相等的串一定有同一指纹，也不会漏报。

### 什么时候接近线性？

预处理 `Θ(m)`。匹配最坏仍 `Θ((n-m+1)m)`：每个位移都是真匹配（`P=a^(m)`，`T=aⁿ`），每次确认都要 `m`。

若有 `v` 个合法位移，且把非法窗口模 `q` 的结果视为近似均匀，假命中的**期望**个数是 `O(n/q)`。扫描成本加上候选验证得到 `O(n + m(v+n/q))`。取 `q≥m`、`v=O(1)` 则匹配期望 `O(n)`。这是带分布假设的分析，不是固定一个大素数就有的最坏保证。

同长多模式可以把“指纹 → 模式列表”存入表；每个窗口只查一个桶，再逐个验证该桶内的候选。不同长度按长度分组。推广到二维时，先给各行等宽窗口求指纹，再沿列滚动合并连续 `m` 行；最终命中仍须核对原矩形。

---

## 32.3 有限自动机：用一个状态概括已读文本

一台确定有限自动机由五项组成：状态集合 `Q`、起始状态、接受状态集合、字母表 `Σ`、转移函数 `δ`。从起点开始，读一个字符 `a`，就从 `q` 转到 `δ(q,a)`。把读完串 `x` 的最终状态记作 `φ(x)`，则 `φ(ε)` 是起始状态，`φ(xa)=δ(φ(x),a)`。我们要造的机器接受**所有以 `P` 结尾的串**；扫描时每读一个字符都看是否接受，而不是只看整篇文本的最终状态。

定义后缀函数 `σ(x) = max {k : Pₖ 是 x 的后缀}`。由于有空前缀，这个集合总不空。状态取 `0..m`，初态 0，唯一接受态 `m`。令 **`δ(q,a) = σ(P_q · a)`**，其中 `·` 表示拼接。例如 `P=ababaca`，状态 5 代表末尾已经有 `ababa`；新字符 `c` 延长到 6，新字符 `b` 却使末尾成为 `ababab`，能留下的最长模式前缀是 `abab`，所以到 4。

**为何可以只看状态，不保留全文？** 若 `q=σ(x)`，读 `a` 后的最长匹配长度 `r=σ(xa)` 至多是 `q+1`：从一个非空匹配去掉末字符，就得到 `x` 的匹配后缀（引理 32.2）。`P_q·a` 本身是 `xa` 的后缀，且长度为 `q+1`，所以 `xa` 末尾的这个 `r` 字符匹配必也在 `P_q·a` 末尾。反过来，后者的每个匹配也是前者的匹配。故 `σ(xa)=σ(P_q·a)`（引理 32.3）。从空文本归纳，得定理 32.4：**每一步 `φ(T[1..i]) = σ(T[1..i])`**。因此到 `m` 恰好说明在 `i` 结束一次匹配。

### 用同一模式读一遍文本（图 32.6）

完整转移表（行是已匹配的长度，列是新读入的字符；从 `q` 到 `q+1` 的「脊柱」表示沿模式继续匹配）：

| 状态 | a | b | c |
|------|---|---|---|
| 0 | 1 | 0 | 0 |
| 1 | 1 | 2 | 0 |
| 2 | 3 | 0 | 0 |
| 3 | 1 | 4 | 0 |
| 4 | 5 | 0 | 0 |
| 5 | 1 | 4 | 6 |
| 6 | 7 | 0 | 0 |
| 7 | 1 | 2 | 0 |

在 `T=abababacaba` 上跑，状态序列：

| `T[i]` | a | b | a | b | a | b | a | c | a | b | a |
|--------|---|---|---|---|---|---|---|---|---|---|---|
| 状态 | 1 | 2 | 3 | 4 | 5 | 4 | 5 | 6 | **7** | 2 | 3 |

第 9 个字符后进入状态 7，位移 `s=9-7=2`（0-indexed 起点 2）。

### 扫描与建表是两种成本

匹配本身是一行转移，时间 `Θ(n)`：

```
FINITE-AUTOMATON-MATCHER(T, δ, n, m)
1  q = 0
2  for i = 1 to n
3      q = δ(q, T[i])
4      if q == m
5          print "Pattern occurs with shift" i - m
```

原书直接按定义建表。对每个 `(q,a)`，从上界向下试到第一个成立的后缀：

```
COMPUTE-TRANSITION-FUNCTION(P, Σ, m)
    for q = 0 to m
        for a in Σ
            k = min(m, q+1)
            while Pₖ 不是 P_q · a 的后缀
                k = k−1
            δ(q,a) = k
    return δ
```

表有 `(m+1)·字母表大小` 个条目，每格最多试 `m+1` 次，每次最多比 `m` 个字符，故直接预处理为 `O(m³·字母表大小)`。下一节的 `π` 可以把建表降到 `O(m·字母表大小)`（习题 32.4-8）：

- 若 `q<m` 且 `a=P[q+1]`，则 `δ(q,a)=q+1`；
- 否则 `δ(q,a)=δ(π[q],a)`（`q=0` 时为 `0`，除非 `a=P[1]`）。

`π[q]<q`，故按状态递增填表时，引用的行已经算好。接受态也有转移：例如 `δ(7,b)=2`，并没有读完就清零。字母表巨大时整张表很占空间；KMP 省掉的正是字母表这一维。

---

## 32.4 KMP：不存整张转移表，只存模式的边界

**边界（border）**是同时为前缀和后缀的真子串，此处允许空串。前缀函数 `π[q] = max {k : k<q 且 Pₖ 是 P_q 的后缀}`，它记的是**长度**，不是下一次在文本中比较的位置。

原书图 32.9 仍用 `P=ababaca`。已匹配 `q=5` 个字符 `ababa`，下个字符不是 `c`。位移右移一格会把 `a` 对到 `b`，不可能匹配；右移两格，末尾 `aba` 与开头 `aba` 对齐；右移四格也行，但只留下 `a`。选最小的可能位移变化 `q−π[q]=5−3=2`，无需回读文本。

`P=ababaca` 的前缀函数（原书从 1 起）：

| `i` | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|-----|---|---|---|---|---|---|---|
| `P[i]` | a | b | a | b | a | c | a |
| `π[i]` | 0 | 0 | 1 | 2 | 3 | 0 | 1 |

0-indexed 实现里同一张表写成 `[0, 0, 1, 2, 3, 0, 1]`，`π[i]` 对应原书 `π[i+1]`。失配时原书写 `q=π[q]`，代码写 `q = pi[q-1]`。

迭代 `π` 能列出 **全部** 合法回退长度：`π*[5]={3,1,0}`。KMP 失配时就按这个序列从长到短试，直到下一个字符对得上，或退到 `0`。

为什么这条链不漏？任何更短的边界都与最长边界贴在同一右端，因此也是最长边界的边界；反之，边界的边界仍是原串的边界。递归剥掉最长的一个，即得到从长到短的**全部**候选（引理 32.5）。

[播放图 32-B：失配时，第六格的 b 要不要重读？](#kmp-fallback) · [直接看录屏（MP4）](media/32-kmp-fallback.mp4)

<!-- clrs-demo:kmp-fallback -->

![原位移的第六格 c 失配；右移两格保留 aba，继续用同一个 b](/clrs/figures/32-kmp-fallback.svg)

图 32-B 只截取当前比较附近的六格；完整输入是 `T=abababacaba`、`P=ababaca`，下标从 1 起。

1. **已读五格。** `T[1..5]=P[1..5]=ababa`，当前 `q=5`。比较 `T[6]=b` 与 `P[6]=c`，失配；这个 `b` 尚未消费。
2. **只移模式。** `q=π[5]=3`，模式右移 `5−3=2` 格。已读文本的后缀 `T[3..5]=aba` 正是模式前缀 `P[1..3]`，无需重比。文本仍停在第六格。
3. **再用这个 b。** `T[6]=P[4]=b`，这时才消费第六个字符，得到 `q=4`、已匹配 `abab`。

<!-- /clrs-demo -->

这恰好模拟上节的一次 `δ(5,b)=4`。若读到的是 `a`，则链为 `5→3→1→0`，最后用 `a` 到 1。

### 两个循环为什么长得一样？

```
KMP-MATCHER(T, P, n, m)
1  π = COMPUTE-PREFIX-FUNCTION(P, m)
2  q = 0
3  for i = 1 to n
4      while q > 0 and P[q+1] ≠ T[i]
5          q = π[q]
6      if P[q+1] == T[i]
7          q = q + 1
8      if q == m
9          print "Pattern occurs with shift" i - m
10         q = π[q]                 // 准备找下一次重叠出现

COMPUTE-PREFIX-FUNCTION(P, m)
1  let π[1..m] be a new array
2  π[1] = 0
3  k = 0
4  for q = 2 to m
5      while k > 0 and P[k+1] ≠ P[q]
6          k = π[k]
7      if P[k+1] == P[q]
8          k = k + 1
9      π[q] = k
10 return π
```

**求 `π` 时**，进入第 `q` 轮，已知前面所有 `π`，且 `k=π[q−1]`。新边界若非空，删掉最后一个字符后一定是 `P_(q−1)` 的某个真边界（引理 32.6）。因此沿旧边界链从长到短，试 `P[k+1]` 能否接上 `P[q]`；能接上的第一个给出最大 `k+1`，全失败则记 0（推论 32.7）。例如为第 6 个字符 `c` 求值时，长度依次试 3、1、0，下一个分别是 `b,b,a`，所以 `π[6]=0`。

**匹配时**，同一段回退逻辑改为接 `T[i]`，第 8 行的 `q` 就等于自动机读完此字符的状态。第 10 行不是把匹配作废：接受态没有 `P[m+1]`，应保留最长真边界 `π[m]` 来接下一字符。`aaa` 在 `aaaa` 中读到第 3 个 `a` 时报位移 0，保留两个 `a`，第 4 个 `a` 又报位移 1。若清零就漏了这个重叠匹配。

### 为什么不是每字符都花 `O(m)`？

算 `π` 是 `Θ(m)`：`k` 从 0 起，每一轮至多增加 1，总增量至多 `m−1`。`while` 里每次 `k=π[k]` 严格变小且非负，总减量不超过总增量，因此所有轮次加起来至多回退 `m−1` 次。匹配同理：每读一个文本字符最多使 `q` 增长 1，所有回退（包括命中后保留边界）都使 `q` 下降，总匹配时间 `Θ(n)`。这不表示**每个**字符只比较一次，只有自动机查表有这样的逐字符保证。

习题 32.4-6 的优化只替换**失配**时的回退：若 `π[q]≠0` 且 `P[π[q]+1]=P[q+1]`，退到 `π[q]` 后还要拿刚失配的同一字符做同一个比较，可以提前跳到 `π′[π[q]]`。完整匹配后的第 10 行仍用普通 `π[m]`，此时还不知道下一个字符。

---

## 32.5 后缀数组：预处理文本，而非模式

### 同一模式为什么在数组中连成一段？

前面四个算法都是「给定 `P`，扫 `T`」。后缀数组把 `T` 预处理成一本有序词典：每一页是 `T` 的一个后缀。模式的每次出现都是某个后缀的前缀，词典序下它们排在一起，二分就能取出整段。

`T[i..]` 表示从位置 `i` 起到末尾的后缀。**后缀数组** `SA[1..n]`：`SA[i]=j` 表示字典序第 `i` 小的后缀是 `T[j..]`。**名次数组** `rank` 是逆映射：`rank[SA[i]]=i`。**LCP 数组**：`LCP[i]` 是排在第 `i-1` 与第 `i` 的两个后缀的最长公共前缀长度；`LCP[1]=0`。

原书图 32.11，`T=ratatat`，`n=7`。同一行的 `SA[i]`、`LCP[i]` 按**排名**读，`rank[i]` 却按**文本起点**读。位移仍从 0 起，只有本表中的下标和元素位置从 1 起：

| `i` | `SA[i]` | `rank[i]` | `LCP[i]` | 后缀 `T[SA[i]..]` |
|-----|---------|-------------------|---------|------------------|
| 1 | 6 | 4 | 0 | `at` |
| 2 | 4 | 3 | 2 | `atat` |
| 3 | 2 | 7 | 4 | `atatat` |
| 4 | 1 | 2 | 0 | `ratatat` |
| 5 | 7 | 6 | 0 | `t` |
| 6 | 5 | 1 | 1 | `tat` |
| 7 | 3 | 5 | 3 | `tatat` |

比如 `rank[5]=6` 表示起点 5 的 `tat` 排第六；反查 `SA[6]=5`。换成代码的 0 基数组是 `sa=[5,3,1,0,6,4,2]`，`rank=[3,2,6,1,5,0,4]`，`lcp=[0,2,4,0,0,1,3]`。

以 `at` 开头的后缀 `at, atat, atatat` 构成一段：字典序在它们之间的串，也必须有同一个前缀，否则它会排在整段之前或之后。书中先二分找到一个，再逐项向两侧验证，耗时 `O(m log n + km)`。代码改为两次二分：只比较到 `P` 的最后一个字符；若 `P` 先用完，比较结果算 0（**不要求整个后缀等于 `P`**）；若后缀先用完，算小于。找第一个结果 `≥0` 和第一个结果 `>0` 的排名，两者之间即答案，不必逐项重新验串。

`ratatat` 查询 `at`：按代码的 0 基排名，左边界二分依次看排名 `3,1,0`，比较结果分别为「大、等、等」，停在 0。右边界二分依次看 `3,1,2`，为「大、等、等」，停在 3。扫描半开区间 `[0,3)`，**沿 SA 报告的位移依次是 `[5,3,1]`**；朴素、RK、自动机、KMP 从左到右扫，报告 `[1,3,5]`。是同一组出现，不是同一输出顺序。双边界二分加枚举为 `O(m log n + k)`；若要求按文本位置返回，再排序需至多 `O(k log k)` 时间。

### COMPUTE-SUFFIX-ARRAY：怎样用两段旧名次排一段新串？

将每个后缀暂时截到至多 `ℓ` 个字符。**轮次不变式**：`R[i]` 是起点 `i` 这段截断串的字典序等级；相等者同级，小者等级更小。空块专用等级 0，非空块等级均为正。要排至多 `2ℓ` 个字符，不复制串，只排键 **`(R[i], R[i+ℓ])`**；若右半越过文本末尾，第二键取 0。左块不同由左块定序；左块相同才轮到右块。如果左块本身已短于 `ℓ`，后缀已到末尾，不可能还有非空右块。这正是普通后缀（不是循环移位）的字典序。

下面把原书 `COMPUTE-SUFFIX-ARRAY` 和 `MAKE-RANKS` 的两步合起来写。原书直接按字符编码对排出长度 2；实现先压缩单字符名次，再对长度 2 也用与后续相同的计数排序。两种起步保留完全相同的顺序与相等关系。

```
COMPUTE-SUFFIX-ARRAY(T, n)               // 起点、排名从 1 起
    将不同字符按字典序编号为 1, 2, …；R[i] = T[i] 的编号
    SA = [1, 2, …, n]; ℓ = 1
    while ℓ < n
        每个起点 i 的键 K[i] = (R[i], 若 i+ℓ ≤ n 则 R[i+ℓ] 否则 0)
        稳定计数排序 SA：先按第二键，再按第一键
        MAKE-RANKS：按 SA 扫；首项得 1，键变大才加 1
                    新等级写到 Rnew[SA[j]]，不要覆盖仍待读的旧等级
        R = Rnew；ℓ = 2ℓ
        if 已有 n 个不同等级：break
    return SA
```

**表 32-C · `ratatat` 的倍增键。** 每行固定一个 **1 基文本起点**，列名是长度上限的变化。每格都是一对**旧等级**（左块，右块），不是两个文本起点。初始按单字母分级 `a=1, r=2, t=3`；右块为空时用哨兵 **0**，小于任何非空块。

| 起点 | 1→2 | 2→4 | 4→8 |
|---:|:---:|:---:|:---:|
| 1 | (2,1) | (2,4) | (3,5) |
| **2** | (1,3) | **(1,1)** | **(2,1)** |
| 3 | (3,1) | (4,4) | (6,4) |
| **4** | (1,3) | **(1,1)** | **(2,0)** |
| 5 | (3,1) | (4,3) | (5,0) |
| **6** | (1,3) | **(1,0)** | (1,0) |
| 7 | (3,0) | (3,0) | (4,0) |

竖着读一列：按键由小到大编号，**同键同级**。长度 2 的等级从小到大是 `{2,4,6} < {1} < {7} < {3,5}`，花括号内没有先后；例如起点 2 和 4 都得到等级 1。下一列比较右块：起点 6 的 `(1,0)` 小于 `(1,1)`，于是 `at` 单独成为第 1 级，2 和 4 的 `atat` 仍同为第 2 级。最后一列，起点 4 的 `(2,0)` 才小于起点 2 的 `(2,1)`。此时没有并列，完整后缀序为 `6,4,2,1,7,5,3`。

每轮按旧等级排键得到新块的真实次序，同键赋同级保持不变式。`ℓ≥n` 时所有后缀都已完整；即使尚未覆盖全文，只要所有等级互异，增加比较长度也不能改变顺序。首次整理字符可用比较排序 `O(n log n)`。若每轮都比较排序则总共 `O(n log² n)`；压缩后键范围 `0..n`，两趟稳定计数排序各 `Θ(n)`，最多 `⌈log₂ n⌉` 轮，**最坏 `Θ(n log n)` 时间、`Θ(n)` 辅助空间**。排序时先排低优先级的右键，再稳定地按左键分桶，才不会破坏同左键内部的次序。

### COMPUTE-LCP：按文本顺序走，按后缀排名填

有了 SA 可在线性时间内建逆表：遍历排名 `r` 写 `rank[SA[r]]=r`。因此从文本起点 `i` 一步到 `r=rank[i]`，再一步就到其**字典序前驱的起点** `j=SA[r−1]`（若 `r=1` 则无前驱）。所求的是 `LCP[r]`，不是 `LCP[i]`。若每对都从头比，在 `aaaa…` 上会反复读长公共前缀。

**复用不变量（引理 32.8）**：处理起点 `i` 时，继承的 `h` 是当前后缀与其前驱 LCP 的**下界**。设上一步两后缀 `T[j..] < T[i−1..]` 的公共前缀长为 `H>1`。删去相同首字符后 `T[j+1..] < T[i..]`，仍共享前 `H−1` 个字符。`T[j+1..]` 不一定正好是新前驱，但排在这二者之间的后缀也必须具有那段公共前缀。因此**真正的前驱至少匹配 `H−1`**。若 `H≤1`，下界 0 自动成立；若本行无前驱，继承值只能是 0。由此每行只需从 `h=max(H−1,0)` 起继续比较，直到越界或失配才得到精确值。

![ratatat 中最长公共前缀 atat 去掉首字母后，下一行可直接复用 tat](/clrs/figures/32-lcp-reuse.svg)

图 32-D：起点 2 对前驱 4 验得 `atat`，起点 3 对前驱 5 时直接从长度 3 开始。本例割去首字符后恰好仍相邻；一般情形只需上面的下界，不假定前驱身份不变。

也有严格大于下界的情形：在 `aaabaa` 中，起点 1 的前驱是起点 5 的 `aa`，LCP 为 2。割去首字后旧前驱只剩 `a`，而起点 2 的 `aabaa` 的真正前驱是 `aaabaa`，两者仍共享 `aa`。算法带入 1，再成功比较一次才得到 2；若把 `H−1` 当答案就会少算。

回到 `ratatat`，按文本起点递增填表。注意第一行写的是 `LCP[4]`，并非从 `LCP[1]` 开始顺填：

| 文本起点 `i` | `r=rank[i]` | 前驱起点 `j` | 带入的 `h` | 写入 `LCP[r]` |
|---|---|---|---|---|
| 1 | 4 | 2 | 0 | 0 |
| 2 | 3 | 4 | 0 | 4 |
| 3 | 7 | 5 | 3 | 3 |
| 4 | 2 | 6 | 2 | 2 |
| 5 | 6 | 7 | 1 | 1 |
| 6 | 1 | 无 | 0 | 0（定义值） |
| 7 | 5 | 1 | 0 | 0 |

据此可写成（1 基，`n≥1`）：

```
COMPUTE-LCP(T, SA, n)
1  for i = 1 to n
2      rank[SA[i]] = i
3  LCP[1] = 0
4  l = 0
5  for i = 1 to n
6      if rank[i] > 1
7          j = SA[rank[i] - 1]
8          while i+l ≤ n and j+l ≤ n and T[i+l] == T[j+l]
9              l = l + 1
10         LCP[rank[i]] = l
11         if l > 0
12             l = l - 1
13 return LCP
```

外层有 `n` 轮，每轮至多一次因失配或到末尾而停止的检查。成功比较每次使 `l` 加一，`l` 初始为 0，末值小于 `n`，整个过程至多做 `n` 次减一。因此加一的总次数小于 `2n`。从已有 SA 建逆表、填 LCP 的总时间是 **`Θ(n)`**。

### LCP 能回答什么？

- **最长重复子串**：任意重复子串都是至少两个后缀的公共前缀；具有同一前缀的后缀形成连续段，因此一对相邻后缀至少共享这么长的前缀。反之每个正 LCP 都见证一次重复。只需找最大值：本例 `LCP[3]=4`，取 `T[2..5]=atat`；它还出现在 `T[4..7]`，重叠也算。已有 SA、LCP 后再扫 `Θ(n)`。
- **两文本的最长公共子串**（32.5-3）：拼 `T₁#T₂`，取不属于两边的分隔符 `#`。按后缀起点标记来源，跳过分隔符起点；对来源不同的相邻后缀取最大 LCP。一个前缀区间中若两种来源都在，中间必有一次来源切换；唯一分隔符保证公共前缀不会跨过边界。若要输出所有不同的并列最长串，先得最大长度 `L>0`，再把 `LCP≥L` 的连续相邻项看成一组，跨来源的组只输出一个代表，避免重复拷贝。
- **不同非空子串的数目**：后缀贡献它的每个非空前缀，除去与前面已经重复的最前 `LCP[r]` 个。总数 `n(n+1)/2 − Σ LCP[r]`。本例为 `28−10=18`。

---

## 可运行实现：Java 与 Python

下列两份实现都返回 **0 基位移**。原书 `π[q]` 对应 `pi[q−1]`，原书 `SA[i]=j` 对应 **`sa[i−1]=j−1`**。流式方法按文本出现顺序返回，SA 查询非空模式返回前缀区间内的**后缀序**。扩展约定：模式长于文本时无匹配；空模式统一按位移 `0..n` 返回（SA 只存非空后缀，故单独补这条边界）。

代码将字符作为匹配单位：Java 用 UTF-16 代码单元，Python 用 Unicode 码点；下面的 ASCII 样例下两者一致。RK 参数 `base` 指字母表中的首个字符编码，字符值为其编码减 `base`，约定在 `0..d−1` 内；十进制用字符 `0` 作基准，不把字符 `'3'` 的编码误当数字 3。自动机表也显式给出模式使用的连续字母表，文本遇到表外字符回到 0。

### Java

```java
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

/**
 * CLRS 第 32 章：朴素匹配、Rabin-Karp、有限自动机、KMP、后缀数组 / LCP。
 * 一律 0-indexed。返回值是模式在文本中出现的起始下标（原书的 shift s）。
 */
public class StringMatching {

    static List<Integer> naive(String t, String p) {
        int n = t.length(), m = p.length();
        List<Integer> out = new ArrayList<>();
        for (int s = 0; s <= n - m; s++) {
            int j = 0;
            while (j < m && t.charAt(s + j) == p.charAt(j)) j++;
            if (j == m) out.add(s);
        }
        return out;
    }

    static List<Integer> rabinKarp(String t, String p, int d, int q, int base) {
        int n = t.length(), m = p.length();
        List<Integer> out = new ArrayList<>();
        if (m == 0) {
            for (int i = 0; i <= n; i++) out.add(i);
            return out;
        }
        if (m > n) return out;
        long h = 1;
        for (int i = 0; i < m - 1; i++) h = h * d % q;
        long pat = 0, win = 0;
        for (int i = 0; i < m; i++) {
            pat = (d * pat + (p.charAt(i) - base)) % q;
            win = (d * win + (t.charAt(i) - base)) % q;
        }
        for (int s = 0; s <= n - m; s++) {
            if (pat == win && t.regionMatches(s, p, 0, m)) out.add(s);
            if (s < n - m) {
                // 先取模再乘 d，避免把 d · 字符值 · h 一次乘进 long。
                long rest = Math.floorMod(win - (t.charAt(s) - base) * h, (long) q);
                win = (d * rest + (t.charAt(s + m) - base)) % q;
            }
        }
        return out;
    }

    /** π[i] = P[0..i] 的最长真前缀且是后缀的长度。 */
    static int[] prefixFunction(String p) {
        int m = p.length();
        int[] pi = new int[m];
        int k = 0;
        for (int q = 1; q < m; q++) {
            while (k > 0 && p.charAt(k) != p.charAt(q)) k = pi[k - 1];
            if (p.charAt(k) == p.charAt(q)) k++;
            pi[q] = k;
        }
        return pi;
    }

    static List<Integer> kmp(String t, String p) {
        int n = t.length(), m = p.length();
        List<Integer> out = new ArrayList<>();
        if (m == 0) {
            for (int i = 0; i <= n; i++) out.add(i);
            return out;
        }
        int[] pi = prefixFunction(p);
        int q = 0;
        for (int i = 0; i < n; i++) {
            while (q > 0 && p.charAt(q) != t.charAt(i)) q = pi[q - 1];
            if (p.charAt(q) == t.charAt(i)) q++;
            if (q == m) {
                out.add(i - m + 1);
                q = pi[q - 1];
            }
        }
        return out;
    }

    /**
     * δ[q][c]：已匹配 q 个字符后再读 c 转到的状态。
     * 用前缀函数 O(m|Σ|) 构造，对应习题 32.4-8，不是原书 O(m³|Σ|) 的朴素三重循环。
     */
    static int[][] computeTransition(String p, int sigma, int base) {
        int m = p.length();
        int[] pi = prefixFunction(p);
        int[][] delta = new int[m + 1][sigma];
        for (int q = 0; q <= m; q++) {
            for (int c = 0; c < sigma; c++) {
                char a = (char) (base + c);
                if (q < m && p.charAt(q) == a) delta[q][c] = q + 1;
                else if (q == 0) delta[q][c] = 0;
                else delta[q][c] = delta[pi[q - 1]][c];
            }
        }
        return delta;
    }

    static List<Integer> automatonMatch(String t, String p, int sigma, int base) {
        int n = t.length(), m = p.length();
        List<Integer> out = new ArrayList<>();
        if (m == 0) {
            for (int i = 0; i <= n; i++) out.add(i);
            return out;
        }
        int[][] delta = computeTransition(p, sigma, base);
        int q = 0;
        for (int i = 0; i < n; i++) {
            int c = t.charAt(i) - base;
            q = (c >= 0 && c < sigma) ? delta[q][c] : 0;
            if (q == m) out.add(i - m + 1);
        }
        return out;
    }

    // 数对的一个键：越过串尾是空块，专用等级 0。
    static int key(int[] rank, int i, int shift) {
        return i < rank.length - shift ? rank[i + shift] : 0;
    }

    static void countingPass(int[] src, int[] dst, int[] rank, int shift, int[] count) {
        Arrays.fill(count, 0);
        for (int i : src) count[key(rank, i, shift)]++;
        for (int k = 1; k < count.length; k++) count[k] += count[k - 1];
        for (int j = src.length - 1; j >= 0; j--) {
            int i = src[j];             // 从右向左落位，保持相同键的相对顺序
            dst[--count[key(rank, i, shift)]] = i;
        }
    }

    static int[] suffixArray(String t) {
        int n = t.length();
        int[] sa = new int[n];
        if (n < 2) return sa;
        char[] letters = t.toCharArray();
        Arrays.sort(letters);
        int classes = 0;
        for (char c : letters) {
            if (classes == 0 || letters[classes - 1] != c) letters[classes++] = c;
        }
        int[] rank = new int[n], tmp = new int[n], count = new int[n + 1];
        for (int i = 0; i < n; i++) {
            sa[i] = i;
            rank[i] = 1 + Arrays.binarySearch(letters, 0, classes, t.charAt(i));
        }
        for (int width = 1; width < n; width *= 2) {
            countingPass(sa, tmp, rank, width, count);
            countingPass(tmp, sa, rank, 0, count);
            classes = 1;
            tmp[sa[0]] = classes;
            for (int r = 1; r < n; r++) {
                int a = sa[r - 1], b = sa[r];
                if (rank[a] != rank[b] || key(rank, a, width) != key(rank, b, width)) classes++;
                tmp[b] = classes;
            }
            if (classes == n) break;
            int[] old = rank; rank = tmp; tmp = old;
        }
        return sa;
    }

    /** Kasai：给定 SA，Θ(n) 求 LCP。lcp[i] = SA[i-1] 与 SA[i] 的 LCP，lcp[0]=0。 */
    static int[] computeLcp(String t, int[] sa) {
        int n = t.length();
        int[] rank = new int[n];
        for (int i = 0; i < n; i++) rank[sa[i]] = i;
        int[] lcp = new int[n];
        int h = 0;
        for (int i = 0; i < n; i++) {
            if (rank[i] == 0) continue;
            int j = sa[rank[i] - 1];
            while (i + h < n && j + h < n && t.charAt(i + h) == t.charAt(j + h)) h++;
            lcp[rank[i]] = h;
            if (h > 0) h--;
        }
        return lcp;
    }

    static int compareSuffixToPattern(String t, int start, String p) {
        int n = t.length(), m = p.length();
        int k = 0;
        while (k < m && start + k < n) {
            char a = t.charAt(start + k), b = p.charAt(k);
            if (a != b) return a < b ? -1 : 1;
            k++;
        }
        if (k == m) return 0;
        return -1;
    }

    static List<Integer> saFind(String t, int[] sa, String p) {
        int n = t.length();
        List<Integer> out = new ArrayList<>();
        if (p.isEmpty()) {
            for (int i = 0; i <= n; i++) out.add(i);
            return out;
        }
        int lo = 0, hi = n;
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (compareSuffixToPattern(t, sa[mid], p) < 0) lo = mid + 1;
            else hi = mid;
        }
        int left = lo;
        hi = n;
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (compareSuffixToPattern(t, sa[mid], p) <= 0) lo = mid + 1;
            else hi = mid;
        }
        for (int i = left; i < lo; i++) out.add(sa[i]);
        return out;
    }

    static String longestRepeated(String t) {
        if (t.isEmpty()) return "";
        int[] sa = suffixArray(t);
        int[] lcp = computeLcp(t, sa);
        int best = 0, at = 0;
        for (int i = 1; i < lcp.length; i++) {
            if (lcp[i] > best) {
                best = lcp[i];
                at = sa[i];
            }
        }
        return t.substring(at, at + best);
    }

    static boolean cyclicRotation(String a, String b) {
        return a.length() == b.length() && kmp(a + a, b).size() > 0;
    }

    static void eqList(List<Integer> a, List<Integer> b, String msg) {
        if (!a.equals(b)) throw new AssertionError(msg + " " + a + " vs " + b);
    }

    static void eq(Object a, Object b, String msg) {
        if (!a.equals(b)) throw new AssertionError(msg + " " + a + " vs " + b);
    }

    static List<Integer> sortedCopy(List<Integer> xs) {
        List<Integer> y = new ArrayList<>(xs);
        y.sort(Integer::compareTo);
        return y;
    }

    public static void main(String[] args) {
        eqList(naive("abcabaabcabac", "abaa"), Arrays.asList(3), "fig32.1");
        eqList(kmp("abcabaabcabac", "abaa"), Arrays.asList(3), "kmp fig32.1");
        eqList(naive("acaabc", "aab"), Arrays.asList(2), "fig32.3");
        eq(Arrays.toString(prefixFunction("ababaca")), "[0, 0, 1, 2, 3, 0, 1]", "pi ababaca");
        eq(Arrays.toString(prefixFunction("ababbabbabbababbabb")),
                "[0, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 3, 4, 5, 6, 7, 8]", "32.4-1");

        eqList(rabinKarp("2359023141526739921", "31415", 10, 13, '0'),
               List.of(6), "7 mod 13: reject shift 12");
        eqList(rabinKarp("3141592653589793", "26", 10, 11, '0'),
               List.of(6), "reject 15, 59, 92");

        String rat = "ratatat";
        int[] sa = suffixArray(rat);
        eq(Arrays.toString(sa), "[5, 3, 1, 0, 6, 4, 2]", "SA ratatat");
        int[] lcp = computeLcp(rat, sa);
        eq(Arrays.toString(lcp), "[0, 2, 4, 0, 0, 1, 3]", "LCP ratatat");
        eq(longestRepeated(rat), "atat", "LRS ratatat");
        eqList(saFind(rat, sa, "at"), List.of(5, 3, 1), "suffix order");
        eqList(kmp(rat, "at"), List.of(1, 3, 5), "text order");
        eqList(kmp("aaaa", "aaa"), List.of(0, 1), "overlap");
        eqList(saFind("ab", suffixArray("ab"), ""), List.of(0, 1, 2), "empty pattern");

        int[][] delta = computeTransition("ababaca", 3, 'a');
        eq(Arrays.toString(delta[5]), "[1, 4, 6]", "delta(5)");
        eq(Arrays.toString(delta[7]), "[1, 2, 0]", "delta(7)");
        eqList(automatonMatch("abababacaba", "ababaca", 3, 'a'), Arrays.asList(2), "fa fig32.6");

        eq(cyclicRotation("braze", "zebra"), true, "32.4-7");
        eq(cyclicRotation("braze", "zebar"), false, "not rotation");

        Random rng = new Random(32);
        for (int trial = 0; trial < 400; trial++) {
            int tn = 1 + rng.nextInt(40);
            int pm = rng.nextInt(8);
            StringBuilder tb = new StringBuilder();
            StringBuilder pb = new StringBuilder();
            for (int i = 0; i < tn; i++) tb.append((char) ('a' + rng.nextInt(4)));
            for (int i = 0; i < pm; i++) pb.append((char) ('a' + rng.nextInt(4)));
            String tt = tb.toString(), pp = pb.toString();
            List<Integer> gold = naive(tt, pp);
            eqList(kmp(tt, pp), gold, "kmp " + trial);
            eqList(rabinKarp(tt, pp, 4, 5, 'a'), gold, "rk " + trial);
            eqList(automatonMatch(tt, pp, 4, 'a'), gold, "fa " + trial);
            eqList(sortedCopy(saFind(tt, suffixArray(tt), pp)), gold, "sa " + trial);
        }
        for (int trial = 0; trial < 80; trial++) {
            int tn = 1 + rng.nextInt(20);
            StringBuilder tb = new StringBuilder();
            for (int i = 0; i < tn; i++) tb.append((char) ('a' + rng.nextInt(3)));
            String tt = tb.toString();
            String lrs = longestRepeated(tt);
            if (lrs.length() >= 2) {
                eq(naive(tt, lrs).size() >= 2, true, "lrs occurs twice");
            }
        }
        System.out.println("StringMatching: all checks passed");
    }
}
```

### Python

```python
import random


def naive(t, p):
    n, m = len(t), len(p)
    return [s for s in range(n - m + 1) if t.startswith(p, s)]


def rabin_karp(t, p, d=256, q=10**9 + 7, base=0):
    n, m = len(t), len(p)
    if m == 0:
        return list(range(n + 1))
    if m > n:
        return []
    h = pow(d, m - 1, q)
    pat = win = 0
    for i in range(m):
        pat = (d * pat + ord(p[i]) - base) % q
        win = (d * win + ord(t[i]) - base) % q
    out = []
    for s in range(n - m + 1):
        if pat == win and t.startswith(p, s):
            out.append(s)
        if s < n - m:
            win = (d * (win - (ord(t[s]) - base) * h) + ord(t[s + m]) - base) % q
    return out


def prefix_function(p):
    m = len(p)
    pi = [0] * m
    k = 0
    for q in range(1, m):
        while k > 0 and p[k] != p[q]:
            k = pi[k - 1]
        if p[k] == p[q]:
            k += 1
        pi[q] = k
    return pi


def kmp(t, p):
    n, m = len(t), len(p)
    if m == 0:
        return list(range(n + 1))
    pi = prefix_function(p)
    q = 0
    out = []
    for i in range(n):
        while q > 0 and p[q] != t[i]:
            q = pi[q - 1]
        if p[q] == t[i]:
            q += 1
        if q == m:
            out.append(i - m + 1)
            q = pi[q - 1]
    return out


def compute_transition(p, sigma, base):
    m = len(p)
    pi = prefix_function(p)
    delta = [[0] * sigma for _ in range(m + 1)]
    for q in range(m + 1):
        for c in range(sigma):
            a = chr(base + c)
            if q < m and p[q] == a:
                delta[q][c] = q + 1
            elif q == 0:
                delta[q][c] = 0
            else:
                delta[q][c] = delta[pi[q - 1]][c]
    return delta


def automaton_match(t, p, sigma, base):
    n, m = len(t), len(p)
    if m == 0:
        return list(range(n + 1))
    delta = compute_transition(p, sigma, base)
    q = 0
    out = []
    for i, ch in enumerate(t):
        c = ord(ch) - base
        q = delta[q][c] if 0 <= c < sigma else 0
        if q == m:
            out.append(i - m + 1)
    return out


def counting_pass(src, dst, rank, shift, count):
    n = len(src)
    for k in range(len(count)):
        count[k] = 0
    for i in src:
        count[rank[i + shift] if i + shift < n else 0] += 1
    for k in range(1, len(count)):
        count[k] += count[k - 1]
    for i in reversed(src):             # 同一桶中，靠右的元素先占靠右的位置
        k = rank[i + shift] if i + shift < n else 0
        count[k] -= 1
        dst[count[k]] = i


def suffix_array(t):
    n = len(t)
    sa = sorted(range(n), key=t.__getitem__)
    if n < 2:
        return sa
    rank, tmp, count = [0] * n, [0] * n, [0] * (n + 1)
    classes = 1
    rank[sa[0]] = 1
    for r in range(1, n):
        classes += t[sa[r - 1]] != t[sa[r]]
        rank[sa[r]] = classes
    width = 1
    while classes < n:
        counting_pass(sa, tmp, rank, width, count)
        counting_pass(tmp, sa, rank, 0, count)
        classes = 1
        tmp[sa[0]] = 1
        for r in range(1, n):
            a, b = sa[r - 1], sa[r]
            right_a = rank[a + width] if a + width < n else 0
            right_b = rank[b + width] if b + width < n else 0
            classes += rank[a] != rank[b] or right_a != right_b
            tmp[b] = classes
        rank, tmp = tmp, rank
        width *= 2
    return sa


def compute_lcp(t, sa):
    n = len(t)
    rank = [0] * n
    for i, p in enumerate(sa):
        rank[p] = i
    lcp = [0] * n
    h = 0
    for i in range(n):
        if rank[i] == 0:
            continue
        j = sa[rank[i] - 1]
        while i + h < n and j + h < n and t[i + h] == t[j + h]:
            h += 1
        lcp[rank[i]] = h
        if h:
            h -= 1
    return lcp


def compare_suffix_to_pattern(t, start, p):
    n, m = len(t), len(p)
    k = 0
    while k < m and start + k < n:
        a, b = t[start + k], p[k]
        if a != b:
            return -1 if a < b else 1
        k += 1
    return 0 if k == m else -1


def sa_find(t, sa, p):
    n = len(t)
    if not p:
        return list(range(n + 1))
    lo, hi = 0, n
    while lo < hi:
        mid = (lo + hi) // 2
        if compare_suffix_to_pattern(t, sa[mid], p) < 0:
            lo = mid + 1
        else:
            hi = mid
    left = lo
    hi = n
    while lo < hi:
        mid = (lo + hi) // 2
        if compare_suffix_to_pattern(t, sa[mid], p) <= 0:
            lo = mid + 1
        else:
            hi = mid
    return sa[left:lo]                  # 保留后缀序，不按文本起点排序


def longest_repeated(t):
    if not t:
        return ""
    sa = suffix_array(t)
    lcp = compute_lcp(t, sa)
    best = at = 0
    for i, v in enumerate(lcp):
        if v > best:
            best, at = v, sa[i]
    return t[at : at + best]


def cyclic_rotation(a, b):
    return len(a) == len(b) and len(kmp(a + a, b)) > 0


def main():
    assert naive("abcabaabcabac", "abaa") == [3]
    assert kmp("abcabaabcabac", "abaa") == [3]
    assert naive("acaabc", "aab") == [2]
    assert prefix_function("ababaca") == [0, 0, 1, 2, 3, 0, 1]
    assert prefix_function("ababbabbabbababbabb") == [
        0, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 3, 4, 5, 6, 7, 8,
    ]

    assert rabin_karp("2359023141526739921", "31415", 10, 13, ord("0")) == [6]
    assert rabin_karp("3141592653589793", "26", 10, 11, ord("0")) == [6]

    rat = "ratatat"
    sa = suffix_array(rat)
    assert sa == [5, 3, 1, 0, 6, 4, 2]
    assert compute_lcp(rat, sa) == [0, 2, 4, 0, 0, 1, 3]
    assert longest_repeated(rat) == "atat"
    assert sa_find(rat, sa, "at") == [5, 3, 1]
    assert kmp(rat, "at") == [1, 3, 5]
    assert kmp("aaaa", "aaa") == [0, 1]
    assert sa_find("ab", suffix_array("ab"), "") == [0, 1, 2]

    delta = compute_transition("ababaca", 3, ord("a"))
    assert delta[5] == [1, 4, 6]
    assert delta[7] == [1, 2, 0]
    assert automaton_match("abababacaba", "ababaca", 3, ord("a")) == [2]
    assert cyclic_rotation("braze", "zebra")
    assert not cyclic_rotation("braze", "zebar")

    rng = random.Random(32)
    for trial in range(400):
        tt = "".join(chr(ord("a") + rng.randrange(4)) for _ in range(1 + rng.randrange(40)))
        pp = "".join(chr(ord("a") + rng.randrange(4)) for _ in range(rng.randrange(8)))
        gold = naive(tt, pp)
        assert kmp(tt, pp) == gold, trial
        assert rabin_karp(tt, pp, 4, 5, ord("a")) == gold, trial
        assert automaton_match(tt, pp, 4, ord("a")) == gold, trial
        assert sorted(sa_find(tt, suffix_array(tt), pp)) == gold, trial
    for _ in range(80):
        tt = "".join(chr(ord("a") + rng.randrange(3)) for _ in range(1 + rng.randrange(20)))
        lrs = longest_repeated(tt)
        if len(lrs) >= 2:
            assert len(naive(tt, lrs)) >= 2
    print("all tests passed")


if __name__ == "__main__":
    main()
```

---

## 查找时怎么选？

- 给定一个模式扫文本：要最坏线性且不想支付字母表成本，用 KMP；若同一模式用在许多文本上、字母表小且每字符必须只查一次表，自动机合适。定长多模式筛选适合 RK，仍要验证每个候选。
- 给定一个文本，之后模式不断变化：考虑 SA。单次从零开始建索引比直接 KMP 昂贵；**已有索引**时只访问 `O(log n)` 个后缀就可定位一个模式的区间。对重复子串与公共子串，LCP 比单纯回答「找到了吗」提供更多信息。
- `σ(P_q)=q` 总成立；`π[q]` 刻意排除整个 `P_q`，两者不能混用。`rank` 是位置到名次；`LCP` 是按名次排列的相邻值，不能把两段**任意**后缀的 LCP 直接读成某一个格子。

## 练习与迁移

### 对应题型

| 题目 | 任务 | 难度 | 考点 |
|-----|------|------|------|
| [28 · 找出字符串中第一个匹配项的下标](https://leetcode.cn/problems/find-the-index-of-the-first-occurrence-in-a-string/) | 找首次出现 | 易 | KMP 第一次命中即可返回，无须枚举其余位移 |
| [459 · 重复的子字符串](https://leetcode.cn/problems/repeated-substring-pattern/) | 判断完整周期 | 易 | `b=pi[n−1]`，须 `b>0` 且 `n mod (n−b)=0`，不是用 `b` 去除 |
| [1392 · 最长快乐前缀](https://leetcode.cn/problems/longest-happy-prefix/) | 最长真边界 | 难 | 返回长度 `pi[n−1]` 的前缀 |
| [214 · 最短回文串](https://leetcode.cn/problems/shortest-palindrome/) | 最长回文前缀 | 难 | 对原串、独有分隔符、反串的拼接求前缀函数 |
| [796 · 旋转字符串](https://leetcode.cn/problems/rotate-string/) | 循环旋转 | 易 | 等长且 `B` 出现在 `AA` 中 |
| [187 · 重复的 DNA 序列](https://leetcode.cn/problems/repeated-dna-sequences/) | 定长窗口统计 | 中 | 滚动指纹，或用每字符 2 位作无冲突编码 |
| [1044 · 最长重复子串](https://leetcode.cn/problems/longest-duplicate-substring/) | 相邻后缀 | 难 | 建 SA 后取最大 LCP；另一条路是二分长度与 RK 验真 |
| [718 · 最长重复子数组](https://leetcode.cn/problems/maximum-length-of-repeated-subarray/) | 两个序列共同片段 | 中 | 除了 DP，也可对拼接序列求跨来源的最大 LCP |
| [3008 · 找出数组中的美丽下标 II](https://leetcode.cn/problems/find-beautiful-indices-in-the-given-array-ii/) | 两个模式的全部出现 | 难 | 两次 KMP 得到按文本位置递增的命中表 |

还可把这些方法迁移到 [686 · 重复叠加字符串匹配](https://leetcode.cn/problems/repeated-string-match/)、[1698 · 字符串的不同子字符串个数](https://leetcode.cn/problems/number-of-distinct-substrings-in-a-string/)、[1923 · 最长公共子路径](https://leetcode.cn/problems/longest-common-subpath/) 和 [3036 · 匹配模式数组的子数组数目 II](https://leetcode.cn/problems/number-of-subarrays-that-match-a-pattern-ii/)。若手上是很多模式而文本只扫一次，可从 32.3-5 的双模式自动机过渡到 Aho–Corasick 多模式自动机，它与「文本固定、以后再给查询模式」的 SA 索引用途不同。

### 原书习题快问快答

- **32.1-1** `P=0001`，`T=000010001010001`。合法位移 **1, 5, 11**（0-indexed）。各位移比较次数：4, **4**, 3, 2, 1, **4**, 3, 2, 1, 2, 1, **4**。
- **32.1-2** `P` 字符互异：失配发生在模式第 `j` 位，则位移加 `max(1,j−1)`；完整匹配时加 `m`。已对齐部分除开头外都不同于 `P[1]`，所以内部不可能是新起点。不能直接加 `j`：`abc` 在 `ababc` 的位移 2 会被漏掉。每次比较的工作与向前推进的格数成正比，总 `O(n)`。
- **32.1-3** 独立均匀的 `d≥2` 元字符下，每窗口期望比较 `(1−d⁻ᵐ)/(1−1/d)` 次。求总期望只要线性相加，不要求重叠窗口相互独立。
- **32.1-4** 允许匹配任意串（包括空串）的间隙符把模式切成若干字面片段。从当前位置贪心取下一段最早完整出现，用 KMP 找到后从该段末尾之后继续。早结束只给后续留下更多空间；总扫描量线性。
- **32.2-1** `q=11`，`P=26`，`T=3141592653589793`。模式余数为 4，候选位移依次 `3,4,5,6`，窗口依次 `15,59,92,26`。前三个是假命中，只有最后一个报告位移 **6**。
- **32.2-2** 同长：模式指纹放集合，窗口 `O(1)` 查再验证。不同长：按长度分组，每组一个滚动哈希。
- **32.2-3** `n× n` 文本找 `m× m` 模式：每行滚动哈希成一行整数，再对列做一维 RK（窗口高 `m`）。
- **32.2-4** 两个二进制文件不同时，差多项式 `A−B` 在模素数 `q>1000n` 的域上非零且次数小于 `n`，最多有 `n−1` 个根。随机均匀选 `x`，指纹相等的概率小于 `n/q<1/1000`。文件相同则对所有 `x` 都相等。
- **32.3-1** `P=aabab` 的 `π=[0,1,0,1,0]`。`δ`（列 `a,b`，行 0 到 5）为 `(1,0),(2,0),(2,3),(4,0),(2,5),(1,0)`。`T=aaababaabaababaab` 的状态为 `1,2,2,3,4,5,1,2,3,4,2,3,4,5,1,2,3`。命中终点 6 与 14（1 基），报告位移 **1 和 9**。
- **32.3-3 / 32.3-4** 若模式的**每个前缀**都没有非空真边界，失配只需看输入是否为 `P[1]`，转到 1 或 0；不是只要求整个模式无真边界。又若 `x` 是 `y` 的后缀，任何与 `x` 末尾对齐的模式前缀也与 `y` 末尾对齐，所以 `σ(x)≤σ(y)`。
- **32.4-1 / 32.4-2** `P=ababbabbabbababbabb` 的 `π=[0,0,1,2,0,1,2,0,1,2,0,1,2,3,4,5,6,7,8]`。边界链最多有 `q` 个元素，因为长度严格递减到 0；由 `q` 个 `a` 组成的前缀达到此界。
- **32.4-3** 对 `P·T` 求前缀函数，要检查结束位置的**边界链中是否有长度 `m`**，并要求文本内已读至少 `m` 个字符。不能简单判断 `π≥m`：`P=ab`、`T=aba` 时，拼接 `ababa` 末位的 `π=3`，但文本末尾是 `ba`。若插入两边都没有的分隔符构成 `P#T`，最长边界就不会越过模式，直接检查 `π=m` 即可。
- **32.4-4 / 32.4-5** 匹配循环里 `q` 的增加 `≤ n`，`while` 每次减少 `q`，总 `O(n)`。势能取当前 `q`。
- **32.4-6** `π'` 跳过「下一字符必然再次失配」的状态，`while` 次数更少，最坏渐近不变。
- **32.4-7** `T` 是 `T'` 的循环旋转 `⇔` `|T|=|T'|` 且 `T` 是 `T'T'` 的子串。KMP 线性判定。`braze` 与 `zebra` 是，`zebar` 不是。
- **32.4-8** 行 0 在读到 `P[1]` 时转到 1，否则转 0。对 `q>0`，若还能沿脊柱，`δ(q,a)=q+1`；否则 `δ(q,a)=δ(π[q],a)`。按 `q` 递增填表，整个表只需 `O(m·字母表大小)` 时间。
- **32.5-2 / 32.5-3** 首字符全部不同，后缀顺序立即确定；文本全为同一字符时则可能需倍增到接近全文才能分开最长两项。两文本求所有不同的最长公共子串，按 32.5 的分组输出；总长 `n`、结果 `k` 个且每个长 `L`，用时 `O(n log n + kL)`。
- **32.5-4** 只查 SA 相邻且满足位置对称的 LCP，可能漏掉最长回文：正串与反串的镜像后缀未必相邻。例如 `T=aabcaa` 的最长回文 `aa` 长 2，用 `T@反串` 只检查满足题设对称条件的相邻对，只得到 `b`、`c`，长 1。

### 思考题与来源

- **32-1 重复因子匹配**：`ρ(x)` 是把 `x` 写成某个非空串重复 `r` 次的最大次数，`ρ*(P)` 是各非空前缀的最大重复因子。对长 `i` 的前缀，最小周期为 `d=i−π[i]`；若 `d` 整除 `i`，重复因子就是 `i/d`，否则是 1。题中的 `REPETITION-MATCHER` 令 `k=1+ρ*(P)`，失配或完整命中后推进 `max(1,⌈q/k⌉)` 格，用时 `O(ρ*(P)·n+m)`。这是利用模式结构的另一种方法，不是 KMP 的回退公式。
- **32-2 线性时间 SA（DC3）**：在 1 基位置中，先递归排 `i mod 3 ∈ {1,2}` 的采样后缀（用三个字符打包、再压缩等级），再利用 `(T[i],rank[i+1])` 排其余后缀。比较跨两类的后缀时，先比至多两个字符即可同时落到已知采样名次，故可线性归并。在书中整数排序条件下 `T(n)≤T(2n/3+O(1))+Θ(n)=Θ(n)`。
- **32-3 Burrows–Wheeler 变换**：给 `rutabaga` 附上唯一且最小的终止符（这里写 `⊥`），排序所有循环移位，取末列得到 `agtbaa⊥ur`。有终止符时旋转行的顺序与相应后缀相同，故按 SA 取每个起点的前一个字符（首位绕回末位）即可线性构造。反向时，用频数与同字符的出现序号把末列每一项稳定对应到首列的同一项；从首列以 `⊥` 开头的行出发，其末字符 `a` 是终止符前一位，再跳到对应的 `a` 行读出 `g`，如此倒推。BWT 可让相同字符靠拢，但变换本身并未压缩，还可接游程编码等压缩步骤。

串匹配与自动机的关系见 Aho–Hopcroft–Ullman。KMP 由 Knuth、Pratt 与 Morris 独立发现后合写（1977）；更早 Matiyasevich 在二元字母表、二维图灵机上有类似算法。Rabin–Karp 是 Karp 与 Rabin。Galil–Seiferas 给出线性时间、常数额外空间的确定性算法。后缀数组由 Manber–Myers（1993）提出，正文的 `O(n lg n)` 就是他们的倍增。Kasai 等人给出线性时间 LCP。思考题 32-2 基于 Kärkkäinen–Sanders–Burkhardt 的 DC3。BWT 见 Burrows–Wheeler（1994）与 Manzini 的分析。

---

## 参考资料

- Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2022). *Introduction to Algorithms* (4th ed.). MIT Press. Chapter 32: String Matching, pp. 957–1002.
- Knuth, D. E., Morris, J. H., & Pratt, V. R. (1977). Fast pattern matching in strings.
- Karp, R. M., & Rabin, M. O. (1987). Efficient randomized pattern-matching algorithms.
- Manber, U., & Myers, G. (1993). Suffix arrays: A new method for on-line string searches.
- Kasai, T., et al. (2001). Linear-time longest-common-prefix computation in suffix arrays and its applications.
- Kärkkäinen, J., Sanders, P., & Burkhardt, S. (2006). Linear work suffix array construction.
- Burrows, M., & Wheeler, D. J. (1994). A block-sorting lossless data compression algorithm.
