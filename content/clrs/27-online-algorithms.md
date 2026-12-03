# 第二十七章：在线算法

电梯还没来，再等一分钟可能省下十层楼梯，也可能只是白等。在这个问题里，缺的不是算力：即使能瞬间做完任意计算，你现在也不知道电梯何时到。**在线算法**随输入到达而作决定，不能事后撤回；**离线最优**（下文也称「先知」、OPT）从一开始就知道整段输入，但遵守相同的操作规则、资源限制和计费方式。

怎样公平地比较？在**同一个**实例 `I` 上分别算在线代价 `A(I)` 和最小可行代价 `OPT(I)`。对本章的最小化问题，若所有 `I` 都满足 `A(I) ≤ c · OPT(I)`，就说 `A` 是 **`c`-competitive**；能保证的最小 `c` 是竞争比，即 `A(I)/OPT(I)` 的最坏值（分母为正，最大值不取到时取上确界）。空请求的两种代价都是 0，直接用不等式，不做除法。竞争比不是两个算法各自在不同输入上取得的最坏代价之比，也不等于平均耗时。

**对手**是构造坏输入的分析工具，不是替你求最优解的算法。对确定性策略，它知道规则，能从已经给出的请求预测下一步决策，再选一个让该决策吃亏的后续；把构造好的整段输入交给 OPT，才得到分母。随机策略还要问：对手能看见已经掷出的硬币吗？这个区别到 27.3.2 会把 `Ω(k)` 与 `O(log k)` 分开。与第 35 章近似算法一样，我们关心相对最优解损失多少；本章限制的是**可用信息**，不是离线求解的计算时间。

## 27.1 等电梯：先等，再决定是否爬

要上 `k` 层楼（`k ≥ 1`）。爬楼每层 1 分钟，坐上电梯后全程只需 1 分钟。已知电梯在整数 `m ∈ [0, B−1]` 时到，`B` 远大于 `k`，但这一次的 `m` 事先未知。先知不用中途改主意：**`OPT(m) = min(m+1, k)`**。若 `m=k−1` 两条路线一样快；`m≥k` 时先知会立刻去爬楼梯。

| 在线策略 | 在输入 `m` 上实际花的分钟数 | 最坏比值及见证 |
|---|---|---|
| 立刻爬楼 | `k` | `k`：电梯已经到了，先知只花 1 分钟 |
| 一直等 | `m+1` | `B/k`：电梯最晚才到，先知只花 `k` 分钟 |
| 等 `k` 分钟；到点时电梯已到就乘，否则爬楼 | `m≤k` 时 `m+1`；`m>k` 时 `2k` | `2`：等完 `k` 分钟还没到，再爬 `k` 分钟 |

用书中 `k=10, B=300` 把边界走一遍：第 9 分钟到，在线与先知都花 10 分钟；第 10 分钟到，在线花 11、先知花 10；第 11 分钟到，在线已经改爬，一共花 20、先知仍花 10。电梯再晚也不会让这 20 分钟变长。因此三种策略的最坏比值分别是 **10、30、2**。对冲策略保的是最坏情况，不是说每次都该等这么久。

![十层楼的两条计时带：第十分钟到站，等十分钟再乘一分钟；晚一分钟到站，等十分钟后改爬十分钟](/clrs/figures/27-elevator-cutoff.svg)

**阈值一定要取 `k` 吗？** 设 `k≥2`，在时刻 `p` 电梯已到就乘，还没到就走。对整数 `0≤p≤B−2`，在决定走楼梯的那些输入中，刚错过的 `m=p+1` 最坏：在线都花 `p+k`，而先知此时最快。竞争比为 `(p+k)/min(k,p+2)`；已搭上电梯的输入也不会超过它。到 `p=k−2` 为止分母随 `p` 增长，比值不增；再推迟只增加等待费。故可取 `p=k−2`，最坏比值 `2−2/k`（十层时是 `1.8`）。若一直等到最后可能的到站时刻，就回到「一直等」；`k=1` 时立刻爬已是最优。

**迁移：滑雪租赁（27.1-2）。** 租一天 `r` 元，购买 `b>r` 元，总天数 `d` 未知。先知花 `min(dr,b)`。令 `q=⌈b/r⌉`：前 `q−1` 天租，**如果真的去滑第 `q` 天**才买。若 `d<q`，在线与先知同价；否则此前租金 `(q−1)r<b`，连同购买费也小于 `2b`。例如每天 3 元、买断 10 元，滑 3 天只付 9 元；第 4 天再去才会把累计花费变成 19 元。这是 2 倍上界，不是每组价格都恰好达到 2。

## 27.2 维护查找链表：搬到表头值不值？

表中 `n` 个元素互异，每次请求查找一个已在表中的元素 `x`。从表头顺序查，访问第 `r` 个元素就付 `r`；查完后可以任意重排，**每次相邻交换再付 1**。目标是整段序列的查找费加交换费。链地址哈希表的一个桶就可能是一条这样的链。如果已知请求概率 `p(x)` 且表不能变，`m` 次访问的期望查找费是 `m · Σ p(x)r(x)`：把前面低频、后面高频的相邻对交换会使期望降低，所以按概率降序是静态最优。现在连将来的请求顺序都不知道，而且双方都可以动态调表。

`MOVE-TO-FRONT(L,x)`（MTF）只做两件事：调用 `LIST-SEARCH` 找到 `x`，然后让它依次跨过前面的 `r−1` 个元素。**本次代价 `r+(r−1)=2r−1`**。例如 `⟨5,3,12,4,8,9,22⟩` 中的 8 排第五，付 `5+4=9` 后得到 `⟨8,5,3,12,4,9,22⟩`。下次还查 8 就只花 1。即使实现可以改几根指针一次搬完，分析仍按跨过的位置收费。

### 同一串请求，先知怎样花钱？

原书图 27.1 让双方从 `⟨1,2,3,4,5⟩` 出发，依次查 `5,3,4,4`。下表五位数简写**查找前**的排列；每格算式是查找费加交换费。离线策略 `FORESEE` 也不能免费重排，但查完 3 后可以为了将来连续两次查 4 而提前付费。

| 请求 | MTF 查找前 | 本步 → 累计 | FORESEE 查找前 | 本步 → 累计 |
|---|---|---|---|---|
| 5 | `12345` | `5+4=9` → 9 | `12345` | `5+0=5` → 5 |
| 3 | `51234` | `4+3=7` → 16 | `12345` | `3+3=6` → 11（把 4 搬到表头） |
| 4 | `35124` | `5+4=9` → 25 | `41235` | `1+0=1` → 12 |
| 4 | `43512` | `1+0=1` → 26 | `41235` | `1+0=1` → 13 |

本例 `26/13=2`。离线最优只要求**总账**最小，不保证逐步便宜。例如从 `12345` 查 `1,5,5`，最优可以在查完 1 后花 4 把 5 搬到表头：第一步花 5，比 MTF 的 1 多，却换来两次成本为 1 的查找。

### 定理 27.1：用逆序对把两本账接起来

只看 MTF 的表，无法知道搬家是赚还是亏；要看它和先知的表**相差多少**。一对元素在两表中相对次序相反，就贡献一个逆序。比如 `53142` 与 `31245` 的 10 对元素中，逆序为 `(1,5)、(2,4)、(2,5)、(3,5)、(4,5)`，共 5 个。一次相邻交换只能改变被交换那一对的顺序，因此逆序数必定增加或减少 1。

分析一次访问：记查找前 MTF、FORESEE 中的名次为 `rM、rF`，先固定离线表，按每个元素与 `x` 的相对顺序计数：

| 类别（先看 MTF，再看 FORESEE） | 个数 | MTF 把 `x` 搬到头时 |
|---|---|---|
| BB：两表都在 `x` 之前 | `b` | 每跨过一个，**新增**一对逆序 |
| BA：仅在 MTF 表中位于 `x` 之前 | `u` | 每跨过一个，**消去**一对逆序 |
| AB：仅在离线表中位于 `x` 之前 | `v` | 不会跨过，不改变逆序 |

两边都在 `x` 之后的元素与本次无关。因此 `rM=b+u+1`、`rF=b+v+1`。原例第二次查 3，MTF 要跨过 `5,1,2`，离线表此时是 `12345`：1、2 属于 BB，5 属于 BA。这一搬净增 `2−1=1` 个逆序；之后才计入 FORESEE 自己的交换。

[播放查 3 的三次相邻交换](#mtf-inversions) · [直接看录屏（MP4）](media/27-mtf-inversions.mp4)

<!-- clrs-demo:mtf-inversions -->

![查 3 前后的两份表：对着未变的离线表，MTF 跨过 1、2 新增两对逆序，跨过 5 消去一对](/clrs/figures/27-mtf-inversions.svg)

固定离线表 `12345`：`51234 → 51324 → 53124 → 35124`。3 依次越过 2、1、5；前两次从同序变逆序，最后一次恢复同序，逆序数 `4 → 5 → 6 → 5`。

<!-- /clrs-demo -->

令势能 `Φ=2I`，其中 `I` 是两表间的逆序数。因子 2 恰好抵消跨过一个 BA 元素时的两笔实际费用：查找时经过它一次，搬家时再跨过它一次。若先知在本步查完后做 `t` 次交换，它至多再增加 `t` 个逆序，费用为 `cF=rF+t`。按第 16 章的势能法逐项记账：

```text
MTF 实际费用 cM = 2rM − 1 = 2b + 2u + 1
势能变化    ΔΦ ≤ 2(b − u) + 2t
摊还费用 cM + ΔΦ ≤ 4b + 1 + 2t ≤ 4(b + v + 1 + t) = 4cF
```

相加后中间势能望远镜相消。初始两表相同，`Φ₀=0`；末尾 `Φ≥0`，所以**总实际费 ≤ 总摊还费 ≤ 4 · OPT**。这才是 4-competitive：不用知道先知具体怎样交换，也能给整段序列担保。

换模型，结论也会变。习题 27.2-4 只许被访问的 `x` **免费**向前移，其他元素不能随意换位；此次只收名次费。取 `Φ=I`，MTF 的摊还费先是 `rM+b−u=2b+1`。再让先知免费把 `x` 前移：它跨过的元素此刻在 MTF 中都位于 `x` 后面，这些交换只消去逆序，不增加势能。于是本步摊还费 `≤2rF`，相同起表得到 2 倍界。反过来，**按历史频次降序**未必有常数保证：依次请求 `1` 连续 `h` 次，再 `2` 连续 `h` 次，直到 `n`。在第 `j` 段之前已有 `j−1` 个频次为 `h` 的元素；本段每次查 `j` 前它都未追平，位置至少为 `j`。查找费合计至少 `h·n(n+1)/2`。先知每段只需首次查到后把新热元素提到头，全程至多 `n(2n+h−2)`；取 `h=n`，比值随 `n` 增长。

## 27.3 在线缓存：同样的容量，能少缺失几次？

缓存从空开始，容量 `k≥1`，依次收到 `n` 个块请求。**命中**不改变驻留集合，但可以更新最近使用顺序、频次或标记；**缺失**（miss）计 1 次，如果已满就先驱逐一块，再装入请求块。在线和离线都不能预取，只有在缺失时才装入。以下有意义的最坏情形取 `n>k` 且至少有 `k` 个不同块；不同块不足 `k` 时根本不需替换。`k=1` 也没有选择：所有策略和 OPT 一样。下面用无界反例时取 `k≥2`。

第 15.4 节已经给出离线最优：每次满缓存缺失时，踢掉**下次访问最晚**的驻留块（不再访问视为无穷远）。在线算法不知道下次访问，只能用历史。衡量的是**缺失次数**，不是实现一次查询花多少 CPU 时间。

### 27.3.1 确定性策略：反例、上界与下界

| 策略 | 满时踢谁？ | 固定容量后的最坏表现 |
|---|---|---|
| LIFO | 最后装入的 | `Θ(n/k)`，随请求变长而无界 |
| LFU | 驻留期间访问次数最少的；并列踢最早装入的 | `Θ(n/k)`，旧热点可以挤掉新工作集 |
| FIFO | 最早装入的；命中不刷新排队次序 | `O(k)`，不随请求长度增长 |
| LRU | 最久没被访问的；命中也刷新次序 | `O(k)`；看的是过去，不等于离线最优 |

**LIFO 的坏输入（定理 27.2）。** 先请求 `1,2,…,k`，之后交替请求 `k+1,k,k+1,k,…`。第一次来 `k+1` 踢掉刚进的 `k`；下一次 `k` 又踢掉刚进的 `k+1`。于是从头到尾 `n` 次全缺失。先知第一次见 `k+1` 时踢掉再也不要的 1，留下这两个交替块，以后全命中，合计 `k+1` 次。比值 `n/(k+1)`；反过来任何算法至多缺失 `n` 次，先知至少为 `k` 个不同块各付一次，故同阶上界是 `O(n/k)`。LFU 也会中招：先装满 `1..k`，再把 `1..k−1` 各访问一次，使其频次为 2。此后交替的两个块每次刚装入、频次仅为 1 就被踢走。只多花 `k−1` 个预热请求，同样得到 `Θ(n/k)`。

**LRU 的时期划分（定理 27.3）。** 从第一次请求起，取含**至多 `k` 种块的最长前缀**作第一段（epoch）；遇到第 `k+1` 种块，就把那一次请求划给**下一段**，重新计数。除最后一段外每段恰有 `k` 种块，长度却不限。书中式 (27.10) 的 `k=3`，分界如下。左列一行就是一步，缓存从左到右为**最近 → 最久**：

| 时期 | 请求 | LRU 结果 | 请求后的驻留顺序 |
|---|---|---|---|
| 1 | 1 | 缺失 | `1` |
| 1 | 2 | 缺失 | `2,1` |
| 1 | 1 | 命中 | `1,2` |
| 1 | 5 | 缺失 | `5,1,2` |
| 2 | 4 | 缺失，踢 2 | `4,5,1` |
| 2 | 4 | 命中 | `4,5,1` |
| 2 | 1 | 命中 | `1,4,5` |
| 2 | 2 | 缺失，踢 5 | `2,1,4` |
| 2 | 4 | 命中 | `4,2,1` |
| 2 | 2 | 命中 | `2,4,1` |
| 3 | 3 | 缺失，踢 1 | `3,2,4` |
| 3 | 4 | 命中 | `4,3,2` |
| 3 | 5 | 缺失，踢 2 | `5,4,3` |
| 4 | 2 | 缺失，踢 3 | `2,5,4` |
| 4 | 2 | 命中 | `2,5,4` |
| 4 | 1 | 缺失，踢 4 | `1,2,5` |
| 4 | 2 | 命中 | `2,1,5` |
| 4 | 2 | 命中 | `2,1,5` |

LRU 各段分别缺失 `3,2,2,2` 次（共 9）。因为一块在本段出现后，其两次出现之间至多插入 `k−1` 种别的块，所以不会被 LRU 驱逐，本段最多缺失 `k` 次。对照 OPT：它在第 2 段首次请求 4 时踢 5 而不是 2；第 3 段保住 2，第 4 段首个 2 就**命中**。按同一分界，OPT 缺失 `3,1,2,1` 次（共 7）。「每段首请求一定让 OPT 缺失」不是证明。

怎样给 OPT 记足够的缺失？设各段首请求下标为 `s₁,…,sₚ`。空缓存的第一个请求一定缺失。再看每个**左开右闭**区间 `(sᵢ,sᵢ₊₁]`：刚处理完 `sᵢ`，该块必在缓存中；从 `sᵢ` 到下一段开头一共出现 `k+1` 种块。如果这个区间内没有再缺失，缓存不可能改变，却要同时容得下所有这些块，矛盾。这些区间互不重叠，故 `OPT≥p`，`LRU≤kp≤k·OPT`。这证明的是整段比值，不是每个时期的费用都成比例。

FIFO 也有相同上界，但不能说「一旦在本段命中就不会被踢」：命中不重排。正确的论证是若本段有 `k+1` 次缺失，这些缺失所装入的块必定各不相同，因为一次装入后要再发生 `k` 次缺失才可能被驱逐，来不及在这 `k+1` 次中第二次装入。这与本段至多 `k` 种块矛盾。

**换个更聪明的确定性策略呢（定理 27.4）？** 对手只用 `k+1` 种块。先给 `1..k` 填满，再给 `k+1`；从此你刚踢谁，它就请求谁。确定性意味着整串都可以预先模拟出来；在线代价恰好 `n`。对**同一串**，先知每次都能从 `k` 个可踢的旧块里找一个，在接下来 `k−1` 次请求中不会出现。宇宙仅 `k+1` 块，驱逐后只有这一块不在缓存；下次缺失至少隔 `k` 个下标。计入冷启动，`OPT≤k+n/k`，比值至少 `nk/(n+k²)`，当 `n≥k²` 时至少 `k/2`。所以任何确定性缓存都有 **`Ω(k)`** 下界，而 LRU、FIFO 已达到同阶上界。

若多知道后面固定的 `ℓ` 次请求呢（27.3-5）？把构造中每个请求连续重复 `ℓ+1` 遍。第一次见到该组的块、必须做驱逐决定时，向前看的 `ℓ` 项全是它自己。余下重复请求都命中，不允许借机换块或预取。对手因此仍能把刚踢的块选作下一组；OPT 也只需要按组服务，原来的缺失比不变。

### 27.3.2 随机缓存：为什么会出现调和数？

在上面的下界中，关键不是对手记住了哪些块**出现过**，而是它知道算法**踢了谁**。**遗忘型对手**（oblivious）可以知道策略、选择任意坏序列，但输入 `I` 必须独立于本次算法的随机选择。期望竞争界是：对**每个固定** `I`，都有 `E[A(I)]≤c·OPT(I)`，期望只对算法的硬币取。**非遗忘型对手**（nonoblivious）能观察已经做出的随机选择，再决定下一次请求；它仍可逐次点名刚被驱逐的块。因此两种模型不能共用一个结论。

`MARKING` 不需要像 LRU 那样排序，只为每个驻留块记一位：本时期是否访问过。**已标记的块在本时期内受到保护**。选择任意未标记块驱逐就是确定性版本（用固定的选择规则），每个时期至多缺失 `k` 次。把驱逐改成均匀随机，就得到书中的 `RANDOMIZED-MARKING`；下列伪代码把空缓存起步也写明：

```text
RANDOMIZED-MARKING(b)
    若 b 驻留：标记 b；返回命中
    若缓存已满：
        若所有驻留块都有标记：清除全部标记     // 当前请求是新时期的第一项
        从未标记的驻留块中均匀随机选一个驱逐
    装入并标记 b；返回缺失
```

清标记只发生在**满且全部已标记又遇缺失**时，恰是上一个时期出现 `k` 种块后、另一种块到来的时刻。所以随机选择不改变此前的分段。每段只用考察每种块的首次出现；分成**新块**（上一段没有；第一段全新）与**旧块**（上一段出现过）。段首的缓存恰为上一完整段的 `k` 种块。每个新块一定缺失，旧块原本驻留，但等到请求它时可能已被踢掉。

在同一条 18 项序列上，各段去重后是 `1,2,5 ｜ 4,1,2 ｜ 3,4,5 ｜ 2,1`；新块数 `rᵢ` 分别为 `3,1,2,2`。以第 2 段为例：新块 4 到时，1、2、5 各有 `1/3` 概率被踢。再查旧块 1，缺失概率 `1/3`；接着查旧块 2，概率不是 `1/3`：若先踢了 1，装回 1 时还有一半机会踢 2。因此这一段的期望是 `1+1/3+1/2=11/6` 次。

4 到时首踢的三种情况各占 `1/3`。最后一列是**给定首踢结果**，随后查 2 的条件缺失概率。

| 首踢 | 查 1 时 | 查 2 缺失 |
|---|---|---:|
| 1 | 缺失，从 2、5 中任选一块驱逐 | 1/2 |
| 2 | 命中，2 已不在 | 1 |
| 5 | 命中，2 仍在 | 0 |

按首踢概率加权：`P(查 2 缺失) = (1/3)×(1/2 + 1 + 0) = 1/2`。

**从这个分支推广（引理 27.6）。** 在 `x−1` 蓝球、1 红球和若干白球中均匀无放回抽球，白球略过，直到抽到 `m≤x` 个非白球。删去白球后，红球的位置在 `1..x` 仍然均匀，所以它被选中的概率是 `m/x`。现在看本段第 `j` 个首次访问的旧块：还有 `k−j+1` 个旧块未被点名；若已出现过 `a` 个不同的新块，就**恰有 `a` 个**这样的旧块不在缓存（空出的位置被已标记的新块占着）。这 `a` 个位置对于尚未被点名的旧块是对称的：驱逐时从未标记者均匀选择，固定序列也没透露或利用哪一块被踢。这正是抽球时忽略已处理旧块的道理。因此该请求的缺失概率是 `a/(k−j+1) ≤ rᵢ/(k−j+1)`。

**先算分子，再下界分母（定理 27.5）。** 指示变量的期望就是上述概率，不必假设各次缺失独立。第 `i` 段有 `rᵢ≥1` 个必缺失的新块、至多 `k−rᵢ` 个首次访问的旧块；最后一段不足 `k` 种只会少加几项。令 `Hₖ=1+1/2+⋯+1/k`，则

```text
E[本段缺失] ≤ rᵢ + rᵢ · (1/k + 1/(k−1) + … + 1/(rᵢ+1)) ≤ rᵢ Hₖ
```

不能要求 OPT 也为本段每个新块付费，它可能从更早的时期就留住了它。合看第 `i−1` 和 `i` 段，两段一共出现 `k+rᵢ` 种块，两段开始前最多备好 `k` 种，所以离线缺失数 `mᵢ₋₁+mᵢ≥rᵢ`。再用空缓存给出的 `m₁=r₁`，相邻两段的计数至多把每次缺失算两次，故 `2·OPT≥Σrᵢ`。合起来，**`E[MARKING] ≤ Hₖ·Σrᵢ ≤ 2Hₖ·OPT`**。由于 `Hₖ=ln k+O(1)`，期望竞争比是 `O(log k)`（`k≥2`）。这是对每个固定输入的期望保证，并不说某次随机运行一定胜过 LRU。

## 可运行例子：给相同的请求记两本账

两种语言用同一组输入。电梯函数中的 `m` 是**事后计时**的到站时刻，在线策略的参数只有预定阈值 `p`；并没有用 `m` 选择 `p`。MTF 的表内位置从 1 计费，代码里的数组下标从 0 开始。缓存容量要求为正；`access(b)` 只看当前请求，返回 `1` 表示缺失、`0` 表示命中。只有离线对照函数先倒序读完整个请求串。LFU 计数在驱逐后重置，并列时按装入先后处理。

### Java（JDK 21）

```java
import java.util.*;

public class OnlineAlgos {
    static long elevator(int m, int k, int p) {
        return m <= p ? m + 1L : (long) p + k;
    }

    static long ski(int days, int rent, int buy) {
        long q = (buy - 1L) / rent + 1;
        return days < q ? (long) days * rent : (q - 1) * rent + buy;
    }

    static long move(LinkedList<Integer> order, int x) {
        var it = order.listIterator();
        while (it.hasNext()) {
            if (it.next() != x) continue;
            int rank = it.nextIndex();       // 刚走过 rank 个元素
            if (rank > 1) { it.remove(); order.addFirst(x); }
            return 2L * rank - 1;
        }
        throw new NoSuchElementException("请求的元素不在表中");
    }

    static long inversions(int[] a, int[] b) {
        var pos = new HashMap<Integer, Integer>();
        for (int i = 0; i < b.length; i++) pos.put(b[i], i);
        long count = 0;
        for (int i = 0; i < a.length; i++)
            for (int j = i + 1; j < a.length; j++)
                if (pos.get(a[i]) > pos.get(a[j])) count++;
        return count;
    }

    enum Rule { LRU, FIFO, LIFO, LFU }

    static class Cache {
        final int k;
        final Rule rule;
        final LinkedHashMap<Integer, Long> items;

        Cache(int k, Rule rule) {
            if (k < 1) throw new IllegalArgumentException("容量须为正");
            this.k = k;
            this.rule = rule;
            items = new LinkedHashMap<>(16, 0.75f, rule == Rule.LRU);
        }

        int access(int b) {
            Long count = items.get(b);   // 只有 LRU 的 get 会刷新次序
            if (count != null) {
                if (rule == Rule.LFU) items.put(b, count + 1);
                return 0;
            }
            if (items.size() == k) {
                var victim = rule == Rule.LIFO ? items.lastEntry() : items.firstEntry();
                if (rule == Rule.LFU)
                    for (var e : items.entrySet())
                        if (e.getValue() < victim.getValue()) victim = e;
                items.remove(victim.getKey());
            }
            items.put(b, 1L);
            return 1;
        }
    }

    static class Marking {
        final int k;
        final Random rng;
        final Set<Integer> marked = new HashSet<>();
        final ArrayList<Integer> unmarked = new ArrayList<>();

        Marking(int k, Random rng) {
            if (k < 1) throw new IllegalArgumentException("容量须为正");
            this.k = k;
            this.rng = rng;
        }

        void drop(int i) {                  // 未标记池无须维持次序
            int last = unmarked.removeLast();
            if (i < unmarked.size()) unmarked.set(i, last);
        }

        int access(int b) {
            if (marked.contains(b)) return 0;
            int i = unmarked.indexOf(b);
            if (i >= 0) {
                drop(i);
                marked.add(b);
                return 0;
            }
            if (marked.size() + unmarked.size() == k) {
                if (unmarked.isEmpty()) {
                    unmarked.addAll(marked);
                    marked.clear();
                }
                drop(rng.nextInt(unmarked.size()));
            }
            marked.add(b);
            return 1;
        }
    }

    static int[] offline(int[] req, int k) {
        if (k < 1) throw new IllegalArgumentException("容量须为正");
        int n = req.length;
        int[] next = new int[n], miss = new int[n];
        var last = new HashMap<Integer, Integer>();
        for (int i = n - 1; i >= 0; i--) {
            Integer j = last.put(req[i], i);
            next[i] = j == null ? n : j;
        }
        var cache = new HashMap<Integer, Integer>();
        for (int i = 0; i < n; i++) {
            int b = req[i];
            if (!cache.containsKey(b)) {
                miss[i] = 1;
                if (cache.size() == k)
                    cache.remove(Collections.max(cache.entrySet(),
                            Map.Entry.comparingByValue()).getKey());
            }
            cache.put(b, next[i]);           // 命中也要刷新「下次访问」
        }
        return miss;
    }

    public static void main(String[] args) {
        System.out.println(elevator(10, 10, 10) + " " + elevator(11, 10, 10)); // 11 20
        System.out.println(ski(3, 3, 10) + " " + ski(4, 3, 10));              // 9 19
        var order = new LinkedList<>(List.of(1, 2, 3, 4, 5));
        long total = 0;
        for (int x : new int[]{5, 3, 4, 4}) total += move(order, x);
        System.out.println(total + " " + order);                              // 26 [4, 3, 5, 1, 2]
        int[] req = {1,2,1,5, 4,4,1,2,4,2, 3,4,5, 2,2,1,2,2};
        var lru = new Cache(3, Rule.LRU);
        int online = 0;
        for (int b : req) online += lru.access(b);
        System.out.println(online + " " + Arrays.stream(offline(req, 3)).sum()); // 9 7
    }
}
```

### Python

```python
from collections import OrderedDict
from random import Random


def elevator(m, k, p):
    return m + 1 if m <= p else p + k


def ski(days, rent, buy):
    q = (buy - 1) // rent + 1
    return days * rent if days < q else (q - 1) * rent + buy


def move(order, x):
    i = order.index(x)
    for j in range(i, 0, -1):  # 逐个交换，恰好 i 次
        order[j - 1], order[j] = order[j], order[j - 1]
    return 2 * i + 1


def inversions(a, b):
    pos = {x: i for i, x in enumerate(b)}
    return sum(pos[x] > pos[a[j]]
               for i, x in enumerate(a) for j in range(i + 1, len(a)))


class Cache:
    def __init__(self, k, rule):
        if k < 1 or rule not in ("LRU", "FIFO", "LIFO", "LFU"):
            raise ValueError("需要正容量及已知策略")
        self.k, self.rule = k, rule
        self.items = OrderedDict()

    def access(self, b):
        if b in self.items:
            if self.rule == "LRU":
                self.items.move_to_end(b)
            elif self.rule == "LFU":
                self.items[b] += 1
            return 0
        if len(self.items) == self.k:
            if self.rule == "LFU":
                # min 在多个最小值中取迭代顺序最前的，即最早装入的
                del self.items[min(self.items, key=self.items.get)]
            else:
                self.items.popitem(last=self.rule == "LIFO")
        self.items[b] = 1
        return 1


class Marking:
    def __init__(self, k, rng):
        if k < 1:
            raise ValueError("容量须为正")
        self.k, self.rng = k, rng
        self.marked, self.unmarked = set(), []

    def drop(self, i):
        last = self.unmarked.pop()
        if i < len(self.unmarked):
            self.unmarked[i] = last

    def access(self, b):
        if b in self.marked:
            return 0
        for i, resident in enumerate(self.unmarked):
            if b == resident:
                self.drop(i)
                self.marked.add(b)
                return 0
        if len(self.marked) + len(self.unmarked) == self.k:
            if not self.unmarked:
                self.unmarked.extend(self.marked)
                self.marked.clear()
            self.drop(self.rng.randrange(len(self.unmarked)))
        self.marked.add(b)
        return 1


def offline(req, k):
    if k < 1:
        raise ValueError("容量须为正")
    n = len(req)
    nxt, last = [n] * n, {}
    for i in range(n - 1, -1, -1):
        b = req[i]
        nxt[i] = last.get(b, n)
        last[b] = i
    cache = {}
    for i, b in enumerate(req):
        miss = b not in cache
        if miss and len(cache) == k:
            del cache[max(cache, key=cache.get)]
        cache[b] = nxt[i]
        yield int(miss)


if __name__ == "__main__":
    print(elevator(10, 10, 10), elevator(11, 10, 10))   # 11 20
    print(ski(3, 3, 10), ski(4, 3, 10))                 # 9 19
    order = [1, 2, 3, 4, 5]
    print(sum(move(order, x) for x in [5, 3, 4, 4]), order)  # 26 [4, 3, 5, 1, 2]
    req = [1,2,1,5, 4,4,1,2,4,2, 3,4,5, 2,2,1,2,2]
    lru = Cache(3, "LRU")
    print(sum(map(lru.access, req)), sum(offline(req, 3)))    # 9 7
    marking = Marking(1, Random(27))
    assert [marking.access(x) for x in [1, 1, 2, 1]] == [1, 0, 1, 1]
```

### 实现代价与竞争比不要混算

- `move` 按名次 `r` 查找并前移，运行时间 `O(r)`，模型对账收 `2r−1`。逆序核算函数只用于小例子，用 `O(n²)` 时间逐对比较；MTF 在运行时**不需要知道**这份势能。
- 两个有序哈希表都从「最早 → 最晚」迭代，正好与手推 LRU 表相反。LRU、FIFO、LIFO 的访问和驱逐在通常的哈希假设下均摊 `O(1)`；此处 LFU 满时扫描，最坏需看 `k` 个驻留块，并非频次桶的常数时间实现。四种策略空间都是 `O(k)`。
- `Marking` 用集合与可随机下标访问的池分别保存已标记、未标记块。每次至多扫描或迁移 `k` 个块，空间 `O(k)`；均匀抽池中一个下标就是均匀驱逐。固定种子能复现一条路径，不能代替对所有随机分支的期望证明。
- 离线对照先花 `O(n)` 时间预计算下次访问下标，`n` 表示再不出现；得到一个缺失就扫描至多 `k` 个候选决定驱逐。通常的哈希假设下总时间 `O(nk)`、额外空间 `O(n+k)`。把这份未来信息传给 LRU 或 MARKING，就不再是在线算法了。

## 章末迁移与练习

1. **翻牌配对（27.1-3）。** 有 `n` 对未知位置的牌，每轮翻两张，匹配即移走。已知一对就配掉；否则先翻未知牌，若曾见过它的配对就直接取那张，否则翻第二张未知牌。成功轮恰好 `n` 轮；每次失败都揭示两张从未见过的牌，最多再花 `n` 轮。先知也不能少于 `n` 轮，故是 2-competitive。
2. **牛径寻书（27-1）。** 书在原点未知一侧，距离 `x≥1`。交替去两侧搜 `1,2,4,8,…`，每次没找到就回原点。若在长度 `2ⁱ` 的这一趟找到，最后只走 `x`，此前往返共 `2(2ⁱ−1)`。当 `i≥2`，同侧上一次没找到说明 `2ⁱ⁻²<x`，总路程小于 `9x`；最早两趟直接满足此界。先知只花 `x`，路线不需要事先知道步道有多长。
3. **带释放时间的在线调度（27-2）。** 单机、真作业不可抢占，作业到达才知道加工时间，目标最小化平均**完成时刻**。一空闲就挑当前最短作业没有常数保证：时刻 0 只有一个长 `m²` 的作业，时刻 1 突然到 `m` 个单位作业。它们全被堵到 `m²` 后；先知可空等 1 分钟先做短作业，两者完成时刻之和分别为 `Θ(m³)` 与 `Θ(m²)`。

   如何不偷看未来而做到 2 倍？同时模拟一台**虚拟可抢占**机器，始终运行已到达作业中剩余时间最短的那个（SRPT，第 15 章思考题 15-2）；每当虚拟机完成一个作业，才让它进入真实机器的 FIFO 队列。虚拟机在线可运行，真实机器也不需要预知「最终完工顺序」。按虚拟完工顺序编号，第 `i` 个虚拟完成时刻 `Pᵢ` 之前，前 `i` 个作业的加工量之和已不超过 `Pᵢ`。到 `Pᵢ` 它们都进入过真实队列，后来的不能插队；即使它们一项都没来得及做，真实完成时刻也不超过 `Pᵢ+Σⱼ₌₁ⁱ pⱼ≤2Pᵢ`。SRPT 的总完成时刻最优，而可抢占问题是原问题的放松；求和后再除以作业数，就得到平均完成时刻的 2 倍保证。

**相关练习。** [146. LRU 缓存](https://leetcode.cn/problems/lru-cache/)要求实现指定策略的 `get/put`，要让命中也刷新顺序；[460. LFU 缓存](https://leetcode.cn/problems/lfu-cache/)要求 `O(1)` 平均时间，且同频时淘汰**最久未使用**者，不是本章 LFU 的「最早装入」。二者都考实现，不是叫你在这些策略中任选竞争比最小的一个。

**延伸阅读。** Sleator 与 Tarjan 把摊还分析用于链表更新和分页，Fiat 等人给出了随机标记算法。并非所有随时间接收输入的算法都要用竞争比评价：动态图会问修改一条边后多久能更新最小生成树或最短路；流算法则常限制工作内存并计扫描遍数。

---

## 参考资料

- Cormen, T. H., Leiserson, C. E., Rivest, R. L., & Stein, C. (2022). *Introduction to Algorithms* (4th ed.). MIT Press. Chapter 27: Online Algorithms, pp. 791–818.
- Sleator, D. D., & Tarjan, R. E. (1985). Amortized efficiency of list update and paging rules. *Communications of the ACM*.
- Fiat, A., Karp, R. M., Luby, M., McGeoch, L. A., Sleator, D. D., & Young, N. E. (1991). Competitive paging algorithms. *Journal of Algorithms*.
- Borodin, A., & El-Yaniv, R. (1998). *Online Computation and Competitive Analysis*. Cambridge University Press.
- Albers, S. (2003). Online algorithms: a survey. *Mathematical Programming*.
