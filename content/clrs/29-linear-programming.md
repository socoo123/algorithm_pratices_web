# 第 29 章：线性规划

花 3.3 万美元可以达到三个地区的竞选目标，这说明预算**够用**，却没说明有没有更便宜的方案。本章把这两个问题分开：先用**线性规划**（linear programming，LP）描述哪些选择合法、怎样比较好坏；再构造一个**对偶问题**，用另一组可核查的数证明任何合法方案都不可能更好。第四版讲的是建模与证明，不要求手算单纯形表。

## 从预算问题读出变量、约束和目标

书中的选区分城市、郊区、农村，分别有 10 万、20 万、5 万名登记选民，各区都要争取至少一半。可决定的是四种广告各花多少钱，而不是各区给多少票。令 `x₁,…,x₄` 为各广告的支出，单位是**千美元**；表中数字是多花一千美元带来的**千票净变化**，负号表示失票（原书图 29.1）。

| 广告 | 城市 | 郊区 | 农村 |
|---|---:|---:|---:|
| 僵尸末日预案 x₁ | −2 | 5 | 3 |
| 给鲨鱼装激光 x₂ | 8 | 2 | −5 |
| 飞行汽车公路 x₃ | 0 | 0 | 10 |
| 海豚投票权 x₄ | 10 | 0 | −2 |

按地区分别写下门槛，不能只要求三地总票数达标：

- 城市：`−2x₁ + 8x₂ + 10x₄ ≥ 50`；
- 郊区：`5x₁ + 2x₂ ≥ 100`；
- 农村：`3x₁ − 5x₂ + 10x₃ − 2x₄ ≥ 25`；
- 支出非负：每个 `xⱼ ≥ 0`。在这些方案中**最小化** `x₁ + x₂ + x₃ + x₄`。

试投 `(20,0,4,9)`，三地分别得到 `(50,100,82)` 千票，支出 33 千美元。这是**可行解**，不是最优性证明。农村甚至比登记人数还多：线性估计假设每一千美元总有同样的边际效果，不会自动饱和。可以另加各区得票上限 `(100,200,50)`。29.3 会给出费用为 `3100/111 ≈ 27.93` 的方案，并证明即使不加这三条上限，也没有更便宜的方案。

## 29.1 线性规划的形式与算法

**线性**指每个变量只乘给定的常数，再把各项相加。成本 `a·f` 在单价 `a` 已知、流量 `f` 待定时是线性的；若两者都待定，就不是。LP 用有限个线性等式或非严格不等式作约束，变量取实数。允许 `≤`、`≥`、`=`，不用严格不等式：例如 `max x`、`0 ≤ x < 1` 的上确界是 1，却没有点能取到 1。

### 标准型：先统一记号，再谈算法

本书约定的标准型是 **max cᵀx，满足 Ax ≤ b、x ≥ 0**。A 有 m 行 n 列：每行是一项资源限制，每列对应一种决策；b 是 m 个限额，c 是 n 个目标系数，向量不等式逐分量比较。可行域是满足**全部**约束的点集；在其中取得最好目标值的点叫最优解。最优**值**只有一个，最优**解**可能有很多。

| 原模型中的写法 | 等价改写 | 为什么不改答案 |
|---|---|---|
| 最小化 cᵀx | 最大化 −cᵀx | 最优解相同，目标值取相反数 |
| aᵀx ≥ b | −aᵀx ≤ −b | 两边同乘 −1 要反向 |
| aᵀx = b | aᵀx ≤ b 且 −aᵀx ≤ −b | 同时不大于且不小于才是等于 |
| xⱼ 可正可负 | xⱼ = u − v，u,v ≥ 0 | 每个实数都能写成两个非负数之差 |
| xⱼ ≤ 0 | 以 −u 替代 xⱼ，u ≥ 0 | 改记号而非删掉负解 |

反过来，要用等式写 `aᵀx ≤ b`，引入**松弛变量** `s = b − aᵀx ≥ 0`，即 `aᵀx + s = b`；s 是还没用掉的额度。一次引入的约束或变量数至多与原模型规模成正比。

### 先问有没有点，再问目标能不能一直改善

标准型 LP 恰有三种结局（定理 29.5）。下面三例的变量都非负：

| 结局 | 例子 | 可直接核查的理由 |
|---|---|---|
| 不可行 | 同时要求 x₁+x₂ ≤ 2、−2x₁−2x₂ ≤ −10 | 第二条要求和至少为 5，没有任何可行点 |
| 可行，目标无界 | 最大化 x₁−x₂，约束 −2x₁+x₂ ≤ −1、−x₁−2x₂ ≤ −2 | `(2+t,0)` 对所有 t ≥ 0 都可行，目标 2+t 可任意大 |
| 可行，有有限最优 | 只要求 x₁,x₂ ≥ 0，最大化 −x₁ | 整个第一象限都可行，但目标至多 0；`(0,t)` 处均达到 0 |

后两例的**可行域都无界**。判最大化问题的目标无界，需要能往**改善目标**的方向无限走，而不只是坐标可以很大。一般地，给出可行点 x 和方向 r，若 `Ar ≤ 0、r ≥ 0、cᵀr > 0`，则 `x + tr` 对所有 `t ≥ 0` 都可行，且目标无限增大。这是一份无界证书；没有起始可行点，单给 r 不够。

### 二维例子：为什么只看边界就够了？

原书图 29.2 最大化 `z = x₁+x₂`，约束为 `4x₁−x₂ ≤ 8`、`2x₁+x₂ ≤ 10`、`5x₁−2x₂ ≥ −2`、`x₁,x₂ ≥ 0`。每条不等式保留直线的一侧，取交集得到一个五边形。这个交集是**凸**的：两点都满足线性约束，它们的加权平均也满足同一约束。

![二维可行五边形；圆内数字是目标值，等值线 x₁+x₂=8 只在 (2,6) 接触五边形](/clrs/figures/29-feasible-polygon.svg)

图 1　横坐标是 x₁，纵坐标是 x₂。实线围住的是连续区域（不只允许整数点）。把目标等值线平行地从 `z=0` 推向 `z=4` 再到 `z=8`；超过虚线就再也碰不到可行域。

| 沿边界依次读顶点 | 哪两条边界相交 | z |
|---|---|---:|
| (0,0) | x₁=0，x₂=0 | 0 |
| (2,0) | 4x₁−x₂=8，x₂=0 | 2 |
| (3,4) | 4x₁−x₂=8，2x₁+x₂=10 | 7 |
| **(2,6)** | 2x₁+x₂=10，5x₁−2x₂=−2 | **8** |
| (0,1) | x₁=0，5x₁−2x₂=−2 | 1 |

最后相接的是一点，故本例最优解唯一。若目标改成 `2x₁+x₂`，连接 `(3,4)` 与 `(2,6)` 的整条边都达到 10。一般地，标准型可行且有有限最优值时，**至少有一个最优顶点**，不等于每个最优解都是顶点。高维半空间的交集叫**凸多面体**；不要把任意可行多面体都当成几何学的单纯形（三角形、四面体等）。

### 三类求解方法，保证各不相同

| 方法 | 怎么利用几何结构 | 时间与使用场景 |
|---|---|---|
| 单纯形法 | 从一个可行基出发，换入、换出变量；非退化时沿一条棱走到更好的顶点 | 某些选主元规则在精心构造的输入上要走指数步，实践中常很快 |
| 椭球法 | 用椭球包住候选区域；中心违反某条约束时，按该约束切掉一侧再缩小椭球 | Khachiyan（1979）给出首个多项式时间 LP 算法；理论意义突出 |
| 内点法 | 不必逐个访问顶点，利用约束边界构造障碍或同时缩小原、对偶间隙 | 有多项式时间算法，大规模问题上可与单纯形竞争 |

这里“多项式”针对**有理输入的二进制编码长度**，包括系数占多少位；不是保证单纯形多项式步，也不是声称强多项式。Dantzig 的单纯形法在图 1 上可以走 `0 → 2 → 7 → 8`。线性目标若还有更好的可行点，向它走一小段就能改善，因此一个真正的局部最优也是全局最优。实现中还须处理无界射线与退化：有时换了基却没换顶点，不能因某一步没有增益就停。Bland 规则在精确算术下通过固定进出基的平局次序避免循环。

这两个评价并不矛盾：Klee–Minty 的构造可让特定规则在变形的 n 维立方体上走 `2ⁿ−1` 步；Spielman–Teng 的平滑分析考察输入受到小随机扰动后，某些单纯形变体的期望表现。后者帮助解释实际表现，并没有抹掉前者的最坏例。

若规定变量必须为整数，就成了**整数线性规划**（ILP）。一般 ILP 连判可行性都是 NP 难的；LP 得到的分数解也不能随手四舍五入。例如 `max x`、`2x ≤ 1、x ≥ 0` 的实数最优是 1/2，整数最优是 0。反过来，在二分图匹配等有特殊结构的问题上，LP 确实存在整数最优解，理由是约束结构而不是“目标是线性的”。

## 29.2 把图问题写成线性规划

建模时问三件事：**变量描述谁？每条局部约束为什么必要？满足它们是否已经足够？** 用多项式时间构造出多项式编码长度的 LP，就有一个多项式时间的解法；这不表示它比 Dijkstra 或专用流算法更快。

### 最短路：为什么“最短”反而要最大化？

给定有向边权 `w(u,v)` 和端点 s、t。每个顶点一个可正可负的标号 `dᵥ`，钉住 `dₛ=0`，对每条边设 `dᵥ − dᵤ ≤ w(u,v)`，目标是 **max dₜ**。共 |V| 个变量、|E|+1 条约束。先考虑每点从 s 可达且无负环的情形。

1. 沿任意 s 到 t 的路径把边约束相加，中间标号抵消，得到 `dₜ ≤ 路径长度`。故任何可行标号的 dₜ 都不超过最短距离。
2. 把每个标号设为真实最短距离，三角不等式保证可行，而且 dₜ 恰好取到最短距离。因此要把下方的标号**向上推**。若只有边 `s→t`、权 3，模型给 `dₜ ≤ 3`；改成最小化，允许负标号时根本没有下界。
3. 只最大化 dₜ 不要求无关顶点也取到它们的最大值。例如原书图 22.2 按 `(s,t,x,y,z)` 排列，最大化 dₓ 时 `(0,3,9,5,2)` 已经最优，但 z 的真实距离是 11。若要**所有**可达顶点的距离，最大化 `Σᵥ dᵥ`：每一项都有相应真实距离作上界，且这些上界能同时达到，于是解为 `(0,3,9,5,11)`。

两种异常恰好不同。沿一个**负权环**求和会得到 `0 ≤ 负数`，所以若把整图的边都列入 LP，图中任何负环都会令它**不可行**，并非目标无界。只关心 s 出发的路径时，可先取从 s 可达的子图；单对问题还可剔除不能到达 t 的顶点。若全图无负环但 t 从 s **不可达**，可将所有不可达点的可行标号同时上调：没有从可达点指向该集合的边，出集合的约束只会更松，故 max dₜ **无界**。负边本身则不构成矛盾：单边 `s→t` 权 −3 时最优 dₜ 是 −3，这就是不能默认标号非负的原因。第 22.4 节的差分约束正是这类不等式。

### 最大流：流量放在边上，守恒写在点上

设 `out(v)`、`in(v)` 分别是沿实际出边、入边的流量之和。对每条边 e 建实变量 `fₑ`：容量约束 `0 ≤ fₑ ≤ cₑ`；每个非源非汇顶点 v 的守恒约束 `out(v) − in(v) = 0`；最大化 **out(s) − in(s)**。缺了守恒就能在中途凭空造流；只数出流、不扣回流，又可能高估真正运走的量。各点净流出之和恒为 0，所以源的净流出也等于汇的净流入。

原书为记号统一，给所有有序顶点对设变量，非边容量为 0，有 |V|² 个变量与 `2|V|²+|V|−2` 条约束。只为实际边设变量后，变量数 |E|，含非负约束在内共 `2|E|+|V|−2` 条。图 24.1(a) 的最大流值是 23；取源侧 `{s,v₁,v₂,v₄}`，离开它的三条边容量为 `12、7、4`，所以该割也给出上界 23。

还有一种合法的路径模型：每条简单 s 到 t 路径 P 一个非负变量 xₚ，最大化其和；对每条边限制“经过它的路径流量之和不超过容量”。流可分解为路径和不改变净流量的环，故最大值相同。但简单路径数可随图规模指数增长，**能写成 LP，不等于已经写成多项式规模 LP**。

### 最小费用流：送多少是约束，花多少才是目标

边 e 另有单位费用 aₑ，要求恰好运送 d 单位。在相同的容量与中间点守恒约束上，加入 `out(s) − in(s) = d`，改为**最小化 `Σₑ aₑ fₑ`**。若只写费用目标而不写需求，在所有费用都为正时零流会“赢”。

![从 s 到 t 运送四单位的可行流：经 x、y 各发两单位，边上标流量/容量](/clrs/figures/29-min-cost-flow.svg)

图 2　原书图 29.3 的网络，边上两数依次为**流量/容量**，不是流量/费用。x 收 2、送出 1+1；y 收 2+1、送出 3；t 共收 4。

| 边 | s→x | s→y | x→y | x→t | y→t |
|---|---:|---:|---:|---:|---:|
| 容量 | 5 | 2 | 1 | 2 | 4 |
| 单位费用 | 2 | 5 | 3 | 7 | 1 |
| 图中流量 | 2 | 2 | 1 | 1 | 3 |

总费用 `2×2 + 5×2 + 3×1 + 7×1 + 1×3 = 27`。为什么不能再便宜？网络无环，只有三类路径：`s→y→t` 和 `s→x→y→t` 每单位都花 6，分别受容量 2 和 1 限制；剩下的 `s→x→t` 每单位花 9。故 4 单位至少花 `3×6+9=27`，与图中方案恰好相等。

### 多商品流：容量合起来算，需求和守恒分开算

第 i 种货有自己的 `(sᵢ,tᵢ,dᵢ)`。一条边 e 要有 k 个非负变量 `fᵢ,ₑ`，而不是一个无法辨认货主的总数：

- **共用容量**：每条边只有一个限额 `Σᵢ fᵢ,ₑ ≤ cₑ`，不能让每种货都独占 cₑ。
- **逐货守恒**：第 i 种货在普通顶点净流出 0，在 sᵢ 净流出 dᵢ，在 tᵢ 净流出 −dᵢ（最后一条由其余等式推出）。不能用一种货补另一种的缺口。
- **只问能否运到**：目标写常数 0；可行即找到安排，无须最大化总量。若另问最小费用，再改成 `min Σₑ aₑ Σᵢ fᵢ,ₑ`。

例如两种货各需 1 单位且都必须经过同一条边，容量 1 时各自单运都可行，合运却不可行；容量 2 时可以同时各送 1。这一 LP 允许分流，规模为 `k|E|` 个流量变量与多项式条约束；若每种货必须选单一路径，就换了问题。

## 29.3 对偶：怎样证明“已经不能再好”？

### 从一张不太紧的上界出发

原书式（29.37）–（29.41）最大化 `3x₁+x₂+4x₃`，变量非负：

| 资源 | 原约束 | 乘数 |
|---|---|---|
| 1 | x₁+x₂+3x₃ ≤ 30 | y₁ |
| 2 | 2x₁+2x₂+5x₃ ≤ 24 | y₂ |
| 3 | 4x₁+x₂+2x₃ ≤ 36 | y₃ |

把前两行相加，得 `3x₁+3x₂+8x₃ ≤ 54`。因各 xⱼ 非负，新左端逐项盖过目标，所以 54 是**所有**可行 x 的上界。这里用的是乘数 `y=(1,1,0)`。换别的 y 会怎样？

1. 为保持不等式方向，每个 yᵢ 必须非负。
2. 为使加权后的左端盖过目标，三个**列**系数要分别满足 `y₁+2y₂+4y₃ ≥ 3`、`y₁+2y₂+y₃ ≥ 1`、`3y₁+5y₂+2y₃ ≥ 4`。
3. 每组这样的 y 都给上界 `30y₁+24y₂+36y₃`。在其中寻找**最小**的上界，就是原问题（primal）的**对偶**（dual）。

也可以把 yᵢ 看成给第 i 项资源定的**单价**：每种活动消耗的资源按这些价格计费，必须足以盖过其单位收益；于是资源总价是收益上界。对偶最优乘数常称**影子价格**。若只把第 i 项资源的上限放宽 Δ，沿用原来的最优 y，新的最优收益最多增加 `Δyᵢ`；只有这组价格在新问题中仍最优时，增量才恰好等于这个数。

| | 原问题 | 对偶问题 |
|---|---|---|
| 变量 | n 个决策 x ≥ 0 | m 个约束乘数 y ≥ 0 |
| 目标 | max cᵀx | min bᵀy |
| 约束 | Ax ≤ b | Aᵀy ≥ c |

A 的一行对应一个 yᵢ，一列对应一个对偶约束；对偶再取对偶会回到原问题。若直接从非标准的最大化问题取对偶，原约束 `≤、≥、=` 分别对应乘数 `≥0、≤0、自由`；原变量 `≥0、≤0、自由` 分别对应对偶约束 `≥、≤、=`。记不住时先改标准型：例如一个自由变量拆成两项，两列恰好给出相反的不等式，合起来就是等式。

### 弱对偶与一份可以手算的最优证书

**弱对偶（引理 29.1）**：取任意**原可行** x 和**对偶可行** y，就有

**cᵀx ≤ (Aᵀy)ᵀx = yᵀ(Ax) ≤ bᵀy**。

第一步把 `c ≤ Aᵀy` 逐项乘以非负的 x；第二个不等号把 `Ax ≤ b` 逐项乘以非负的 y。原可行目标给最优值的下界，对偶可行目标给上界。如果两端相等，两边都不可能改进，因而**两者都最优**（推论 29.2）。无需知道这一对向量是从哪个求解器来的；反过来，只报告两个相等的数字而不验可行性，不是证书。

| 检查上述三变量例子 | 代入结果 | 要求 |
|---|---|---|
| x = (33/4, 0, 3/2) ≥ 0 | Ax = (51/4, 24, 36) | ≤ (30,24,36) |
| y = (0, 5/8, 7/16) ≥ 0 | Aᵀy = (3, 27/16, 4) | ≥ (3,1,4) |
| 比较目标 | cᵀx = 3×33/4 + 4×3/2；bᵀy = 24×5/8 + 36×7/16 | 都是 123/4 = 30.75 |

![同一问题的对偶可行乘数把上界压到 123/4，原可行点也达到 123/4](/clrs/figures/29-duality-certificate.svg)

图 3　原先的上界 54 并不够紧；新的非负乘数把上界压到现有可行解的值。检验上表的两组不等式和最后的等式，就完成了最优性证明。

**回到预算例。** 此时原问题是最小化，因此要找**下界**。设 B 的三行是城市、郊区、农村的广告系数，需求 `b=(50,100,25)`。令 `p=(25,46,14)/222 ≥ 0`，把三条“至少”约束分别乘权后相加。每花一千美元，四类广告的加权票数分别是 `Bᵀp=(1,1,140/222,1)`，均不超过 1。因此任何达标方案的成本都至少为 `bᵀp=(50×25+100×46+25×14)/222=3100/111`。而 `x=(2050,425,0,625)/111` 恰好赢得 `(50,100,25)` 千票，成本正是 `3100/111`。三项 p 全为正，第三种广告的加权票数严格小于 1；要达到下界，三个门槛都必须恰好够、且 x₃ 必须为 0。可见本例的最优解不会超过登记人数，但这不是任何成本最小化模型都会自动保证的事。

### 强对偶、不可行证书与互补松弛

弱对偶说**若碰上了**就最优；**强对偶（定理 29.4）**说，对于可行且目标有界的原、对偶 LP，**一定能碰上**：存在最优 x 与 y 使 `cᵀx=bᵀy`。事实上，双方各有一个可行点就已因弱对偶互相限制了目标；可行域本身不必有界。

证明的关键是 **Farkas 引理（29.3）**：对于线性不等式 `Mv ≤ g`（这里 v 可正可负），恰有一种情形成立：有解 v；或者存在 `w ≥ 0` 满足 `wᵀM=0、wᵀg<0`。后一种 w 是不可行证书：若 v 也存在，加权求和就会得到 `0 = wᵀMv ≤ wᵀg < 0`。引理的力量在于：不只有“证书推出无解”，**无解必有证书**。

用这个引理来看为什么对偶最优值 β 不会比原最优值高一点：

1. 取最优对偶值 β，在原约束上加 `cᵀx ≥ β`。若有解，弱对偶立刻夹出等号。为把所有约束都写入引理，同时保留 `Ax ≤ b`、`−x ≤ 0`、`−cᵀx ≤ −β`。
2. 假设无解，Farkas 给三组非负乘数 u、v、α，使 `Aᵀu−v=αc` 且 `bᵀu < αβ`。若 `α=0`，任取原可行 x 就有 `bᵀu ≥ uᵀAx = vᵀx ≥ 0`，与 `bᵀu<0` 冲突。
3. 若 `α>0`，则 `u/α` 是对偶可行解，因为 `Aᵀ(u/α)=c+v/α ≥ c`；但其目标 `bᵀu/α < β`，又与 β 最优冲突。因此新增约束后一定有解，等号可达。

两问题的状态也受限：原无界则对偶不可行，对偶无界则原不可行；**不可行的反面推论不成立**，双方也可能都不可行。例如 `max x`、`0x ≤ −1、x ≥ 0` 的对偶是 `min −y`、`0y ≥ 1、y ≥ 0`，两套约束各自矛盾。

**互补松弛（思考题 29-2）**来自同一条证明链。对可行 x、y，对偶间隙 `bᵀy − cᵀx = yᵀ(b−Ax) + xᵀ(Aᵀy−c)` 是两组非负乘积之和。总和为 0 当且仅当每项都为 0：`yᵢ > 0` 要求原约束 i 取等，`xⱼ > 0` 要求对偶约束 j 取等。反向的“取等就一定有正乘数”并不成立。上表第一项原资源只用了 `51/4 < 30`，故 y₁=0；第二项对偶约束有余量 `27/16−1`，故 x₂=0。检验这些条件之前仍要先验双方可行。

最大流最小割给出了直观的对照：**任何流值 ≤ 任何割容量**，找到与流等值的割就足够了。给每个顶点一个实数势 p，固定 `pₛ=1、pₜ=0`，可写出对偶 `min Σₑ cₑ zₑ`，其中 `zᵤᵥ ≥ pᵤ−pᵥ、zᵤᵥ ≥ 0`。对任意割，取源侧的点势为 1、其余为 0，离开源侧的边正好被计费。有一个对偶最优解能这样取成割，不表示每个最优解中的点势都是 0 或 1。

## 动手：两阶段单纯形与证书核验

下面是教学实现，不是第四版提供的伪代码。正文的 x₁ 对应数组下标 0。接口允许 `≤、=、≥` 行和最大化／最小化，**变量都非负**；一般最短路的自由标号需要先作变量替换。输入是小型、稠密、量级适中的数据，不把浮点容差判断当作精确证明；上面的分数证书无需任何容差。

1. 先让右端非负，必要时整行乘 −1 并交换 `≤、≥`。`≤` 行加一个松弛量；`≥` 行减一个剩余量再加一个人工变量；等式行也加人工变量。于是可以用非负右端作初始基变量值。
2. **阶段 I** 最大化“人工变量之和的负数”。人工变量非负，目标最多为 0。若最优值仍为负，原约束不可行；若到 0，所有人工变量都为 0。零值人工变量若还在基里，可用本行非零的非人工列换出；若没有这样的列，这行对真实变量只是冗余的 `0=0`。
3. **阶段 II** 禁止人工列进基，换回原目标并消去目标行的基变量系数。目标行用负检验数表示可改善，按 Bland 规则取下标最小的可进列。为保持基解非负，在正列系数中取最小的“右端/列系数”，并列选基变量下标最小的行；没有这样的行表示能一直改善，即目标无界。没有可进列才读出最优值。

设添加辅助量后一共有 N 列、m 行，一次稠密枢轴需 `O(mN)` 次算术运算，表占 `O(mN)` 空间；枢轴总数最坏可能是指数级。程序给浮点迭代设置了上限，超过上限是计算失败，不是“不存在最优解”。

### Java：求解后分别核验两边约束

```java
import java.util.*;

/**
 * 两阶段单纯形 + 标准型对偶。0-indexed。
 * 约定：约束 sense[i] 为 -1(<=)、0(=)、+1(>=)。
 */
public class LinearProgramming {
    static final double EPS = 1e-9;
    static final int LE = -1, EQ = 0, GE = 1;
    static final int OPT = 0, INFEAS = 1, UNBDD = 2;

    static final class Result {
        final int status;
        final double[] x;
        final double obj;
        Result(int s, double[] x, double o) { status = s; this.x = x; obj = o; }
    }

    static Result simplex(double[] c, double[][] A, int[] sense, double[] b, boolean maximize) {
        int m = A.length, n = c.length;
        // 只保存规范化后的行方向；建表时再复制系数，不改写输入。
        int[] sn = new int[m];
        int nSlack = 0, nArt = 0;
        for (int i = 0; i < m; i++) {
            sn[i] = sense[i];
            if (b[i] < 0) {
                sn[i] = -sn[i]; // LE 和 GE 互换，EQ 不变。
            }
            if (sn[i] != EQ) nSlack++;
            if (sn[i] != LE) nArt++;
        }

        int nTot = n + nSlack + nArt;
        int width = nTot + 1;
        double[][] tab = new double[m + 1][width];
        int[] basis = new int[m];
        int slackIdx = n, artIdx = n + nSlack;
        int artificial = artIdx; // 人工列连续存放在末尾。
        for (int i = 0; i < m; i++) {
            double sign = b[i] < 0 ? -1 : 1;
            for (int j = 0; j < n; j++) tab[i][j] = sign * A[i][j];
            tab[i][nTot] = Math.abs(b[i]);
            if (sn[i] == LE) {
                tab[i][slackIdx] = 1;
                basis[i] = slackIdx++;
            } else {
                if (sn[i] == GE) tab[i][slackIdx++] = -1;
                tab[i][artIdx] = 1;
                basis[i] = artIdx++;
            }
        }
        for (int ac = artificial; ac < nTot; ac++) tab[m][ac] = 1;
        for (int i = 0; i < m; i++)
            if (basis[i] >= artificial)
                for (int j = 0; j < width; j++) tab[m][j] -= tab[i][j];

        int st = solveTableau(tab, basis, nTot);
        if (st != OPT) throw new ArithmeticException("phase I objective cannot be unbounded");
        if (tab[m][nTot] < -EPS) return new Result(INFEAS, null, Double.NaN);

        for (int i = 0; i < m; i++) {
            if (basis[i] < artificial) continue;
            for (int j = 0; j < artificial; j++) {
                if (Math.abs(tab[i][j]) > EPS) { pivot(tab, basis, i, j); break; }
            }
        }

        Arrays.fill(tab[m], 0);
        for (int j = 0; j < n; j++) tab[m][j] = maximize ? -c[j] : c[j];
        for (int i = 0; i < m; i++) {
            int bj = basis[i];
            if (bj < n && tab[m][bj] != 0) {
                double coef = tab[m][bj];
                for (int j = 0; j < width; j++) tab[m][j] -= coef * tab[i][j];
            }
        }
        st = solveTableau(tab, basis, artificial);
        if (st == UNBDD) return new Result(UNBDD, null, Double.NaN);

        double[] x = new double[n];
        for (int i = 0; i < m; i++) if (basis[i] < n) x[basis[i]] = tab[i][nTot];
        double obj = tab[m][nTot];
        if (!maximize) obj = -obj;
        return new Result(OPT, x, obj);
    }

    static int solveTableau(double[][] tab, int[] basis, int allowed) {
        int m = tab.length - 1, width = tab[0].length;
        for (int guard = 0; guard < 10000; guard++) {
            int ent = -1;
            for (int j = 0; j < allowed; j++) {
                if (tab[m][j] < -EPS) { ent = j; break; }
            }
            if (ent < 0) return OPT;
            int leave = -1;
            double bestRatio = Double.POSITIVE_INFINITY;
            int bestVar = Integer.MAX_VALUE;
            for (int i = 0; i < m; i++) {
                if (tab[i][ent] <= EPS) continue;
                double ratio = tab[i][width - 1] / tab[i][ent];
                if (ratio < bestRatio - EPS || (Math.abs(ratio - bestRatio) <= EPS && basis[i] < bestVar)) {
                    bestRatio = ratio;
                    leave = i;
                    bestVar = basis[i];
                }
            }
            if (leave < 0) return UNBDD;
            pivot(tab, basis, leave, ent);
        }
        throw new RuntimeException("iteration limit");
    }

    static void pivot(double[][] tab, int[] basis, int pr, int pc) {
        int width = tab[0].length;
        double piv = tab[pr][pc];
        for (int j = 0; j < width; j++) tab[pr][j] /= piv;
        for (int i = 0; i < tab.length; i++) {
            if (i == pr) continue;
            double fac = tab[i][pc];
            if (fac == 0) continue;
            for (int j = 0; j < width; j++) tab[i][j] -= fac * tab[pr][j];
            tab[i][pc] = 0;
        }
        basis[pr] = pc;
    }

    /** 标准型 primal max c x, A x <= b, x>=0 的对偶：min b y, A^T y >= c, y>=0 */
    static Result dualStandard(double[] c, double[][] A, double[] b) {
        int m = A.length, n = c.length;
        double[][] AT = new double[n][m];
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++) AT[j][i] = A[i][j];
        int[] sense = new int[n];
        Arrays.fill(sense, GE);
        return simplex(b, AT, sense, c, false);
    }

    // 证书检验不读取求解器的目标行，而从原数据重算 Ax、Aᵀy 和目标值。
    static boolean certifies(double[] c, double[][] A, double[] b, double[] x, double[] y) {
        double lower = 0, upper = 0;
        for (int i = 0; i < b.length; i++) {
            double used = 0;
            for (int j = 0; j < c.length; j++) used += A[i][j] * x[j];
            if (!(used <= b[i] + EPS && y[i] >= -EPS)) return false;
            upper += b[i] * y[i];
        }
        for (int j = 0; j < c.length; j++) {
            double covered = 0;
            for (int i = 0; i < b.length; i++) covered += A[i][j] * y[i];
            if (!(covered >= c[j] - EPS && x[j] >= -EPS)) return false;
            lower += c[j] * x[j];
        }
        return Math.abs(lower - upper) <= EPS;
    }

    static void require(boolean condition) {
        if (!condition) throw new AssertionError();
    }

    public static void main(String[] args) {
        Result r = simplex(new double[] {1, 1},
                new double[][] {{4, -1}, {2, 1}, {5, -2}},
                new int[] {LE, LE, GE}, new double[] {8, 10, -2}, true);
        require(r.status == OPT && Math.abs(r.x[0] - 2) <= EPS
                && Math.abs(r.x[1] - 6) <= EPS && Math.abs(r.obj - 8) <= EPS);
        double[] c = {3, 1, 4}, b = {30, 24, 36};
        double[][] A = {{1, 1, 3}, {2, 2, 5}, {4, 1, 2}};
        Result p = simplex(c, A, new int[] {LE, LE, LE}, b, true);
        Result d = dualStandard(c, A, b);
        require(p.status == OPT && d.status == OPT && certifies(c, A, b, p.x, d.x));
        require(Math.abs(p.obj - 30.75) <= EPS && Math.abs(d.obj - 30.75) <= EPS);
        System.out.printf(Locale.ROOT, "polygon %.0f; primal %.2f; dual %.2f%n", r.obj, p.obj, d.obj);
    }
}
```

### Python：用有理数保留精确证书

这版用 Python 3.10+ 的标准库 `Fraction`，输入整数或有理数，不把浮点近似转成“精确数据”。两种语言的阶段、符号、进出基规则相同；有理数版不需容差与迭代保护，但分子、分母可能变长，不能把一次分数运算当成常数时间。

```python
from fractions import Fraction as F


def simplex(c, A, senses, b, maximize=True):
    """变量非负。返回 (状态, 原变量值, 原目标值)。"""
    n, m = len(c), len(b)
    flip = {"<=": ">=", ">=": "<=", "=": "="}
    sn = [flip[s] if bi < 0 else s for s, bi in zip(senses, b, strict=True)]
    artificial = n + sum(s != "=" for s in sn)
    width = artificial + sum(s != "<=" for s in sn) + 1  # 最后一列是右端
    tab = [[F(0)] * width for _ in range(m + 1)]
    basis = []
    slack, art = n, artificial
    for i, (row, s, bi) in enumerate(zip(A, sn, b, strict=True)):
        tab[i][:n] = [F(-v if bi < 0 else v) for v in row]
        tab[i][-1] = F(abs(bi))
        if s != "=":
            tab[i][slack] = F(1 if s == "<=" else -1)
            slack += 1
        if s == "<=":
            basis.append(slack - 1)
        else:
            tab[i][art] = F(1)
            basis.append(art)
            art += 1

    def subtract(row, factor, base):
        if factor:
            for j in range(width):
                row[j] -= factor * base[j]

    def pivot(i, j):
        p = tab[i][j]
        tab[i] = [v / p for v in tab[i]]
        for k, row in enumerate(tab):
            if k != i:
                subtract(row, row[j], tab[i])
        basis[i] = j

    def optimize(allowed):
        # 保持基列为单位列，目标行在所有基列上的系数均为零。
        for i, j in enumerate(basis):
            subtract(tab[-1], tab[-1][j], tab[i])
        while True:
            j = next((j for j in range(allowed) if tab[-1][j] < 0), None)
            if j is None:
                return True
            choice = min(((tab[i][-1] / tab[i][j], basis[i], i)
                          for i in range(m) if tab[i][j] > 0), default=None)
            if choice is None:
                return False
            pivot(choice[2], j)

    for j in range(artificial, width - 1):
        tab[-1][j] = F(1)
    if not optimize(width - 1):  # 辅助目标始终 ≤ 0
        raise ArithmeticError("phase I objective cannot be unbounded")
    if tab[-1][-1] < 0:
        return "infeasible", None, None
    for i, bj in enumerate(basis):
        if bj >= artificial:
            j = next((j for j in range(artificial) if tab[i][j]), None)
            if j is not None:
                pivot(i, j)

    tab[-1] = [F(0)] * width
    tab[-1][:n] = [F(-v if maximize else v) for v in c]
    if not optimize(artificial):
        return "unbounded", None, None
    x = [F(0)] * n
    for i, j in enumerate(basis):
        if j < n:
            x[j] = tab[i][-1]
    return "optimal", x, tab[-1][-1] if maximize else -tab[-1][-1]


def dual_standard(c, A, b):
    AT = [[row[j] for row in A] for j in range(len(c))]
    return simplex(b, AT, [">="] * len(c), c, maximize=False)


def dot(u, v):
    return sum(a * b for a, b in zip(u, v, strict=True))


def certifies(c, A, b, x, y):
    return (all(v >= 0 for v in x) and all(v >= 0 for v in y)
            and all(dot(row, x) <= bi for row, bi in zip(A, b, strict=True))
            and all(sum(row[j] * yi for row, yi in zip(A, y, strict=True)) >= cj
                    for j, cj in enumerate(c))
            and dot(c, x) == dot(b, y))


if __name__ == "__main__":
    status, x, z = simplex([1, 1], [[4, -1], [2, 1], [5, -2]],
                           ["<=", "<=", ">="], [8, 10, -2])
    assert (status, x, z) == ("optimal", [2, 6], 8)
    c, A, b = [3, 1, 4], [[1, 1, 3], [2, 2, 5], [4, 1, 2]], [30, 24, 36]
    st, x, lo = simplex(c, A, ["<="] * 3, b)
    dt, y, hi = dual_standard(c, A, b)
    assert st == dt == "optimal" and lo == hi == F(123, 4)
    assert certifies(c, A, b, x, y)
    print(f"polygon {z}; primal {lo}; dual {hi}")
```

图 1 上的运行结果是 `(2,6)`、值 8。对图 3 的同一份证书，Java 显示 `primal 30.75; dual 30.75`，Python 显示 `primal 123/4; dual 123/4`。无需换一个求解器才能核验：可直接把表中的 x、y 交给 `certifies`。若把二者都改成零向量，两边目标仍相等，但对偶可行性检查会拒绝这份伪证书。

## 章末练习：怎样把这套方法迁移出去？

| 习题 | 推导线索 |
|---|---|
| 29.1-1、29.1-2 | 先消去等式。第一题 x₂=7−x₁，0≤x₁≤6，取 x₁=0、3、6，目标依次 21、6、−9。第二题 x₃=x₁−7≤0，取 (7,3,0)、(7,10,0)、(6,6,−1)，目标依次 35、84、53。 |
| 29.1-3 至 29.1-8 | 分别写出矛盾、不停改善的射线、以及无界可行域中的有限最优；再试等式与松弛变量的转换、目标取负、给广告模型加登记人数上限。正文的例子逐一对应。 |
| 29.2-1 至 29.2-4 | 把边表逐行翻译成约束。在图 22.2 比较 max dₓ 与 max Σᵥ dᵥ；在图 24.1 比较用全部顶点对与仅用边的两种最大流模型。 |
| 29.2-5 | 二分图每条边设 xₑ ≥ 0，每个点的关联边之和 ≤ 1，最大化 Σₑ xₑ。二分图关联矩阵全幺模，右端是整数，故最优顶点为整数；多个最优匹配的平均值仍可能是分数最优解。 |
| 29.2-6、29.2-7 | 路径变量版最大流最多有 O((n−2)!) 个简单路径变量：固定 s、t 后，选若干中间点排列。多商品流则给每种货保留一套流守恒，费用按每条边的合计流量收取。 |
| 29.3-1 至 29.3-3、29.3-5、29.3-6 | 由每区最低得票数导出预算下界；由每条约束的方向导出乘数符号；由顶点势导出割容量；再取一次对偶还原最初的模型。 |
| 29.3-4 | 最小费用流的对偶也有点势 p，但容量上限还需乘数 λₑ≥0。对 e=(u,v)，`pᵤ−pᵥ−λₑ ≤ aₑ`，最大化 `d(pₛ−pₜ)−Σₑ cₑλₑ`。有正流则该不等式紧，λₑ>0 则边饱和；若正流且未饱和，两者合起来给出 aₑ=pᵤ−pᵥ。 |
| 29.3-7、29.3-8 | 原 `max tx, rx ≤ s, x ≥ 0` 可行当且仅当 `r<0 或 s≥0`；对偶 `min sy, ry ≥ t, y ≥ 0` 可行当且仅当 `r>0 或 t≤0`。组合这两个真假值就得到双方有限最优、仅原可行（原无界）、仅对偶可行（对偶无界）、双方都不可行四种情形。 |

**再验图 2。** 在上一表的费用流对偶中，给 `(s,x,y,t)` 取点势 `(9,7,1,0)`，给两条饱和边 `s→y、x→y` 各取 λ=3，其余 λ=0。按图中五条边的表序计算 `pᵤ−pᵥ−λₑ`，依次为 `(2,5,3,7,1)`，正是单位费用。因此对偶可行，目标为 `4×(9−0)−2×3−1×3=27`，也证明了图中费用为 27 的流最优。

**思考题 29-1：会解可行性问题，如何做优化？** 用 LP 求解器判可行性，只需将目标置 0。反过来，先判原约束是否可行；若可行，再把原与对偶的可行约束放在同一个系统里，加 `cᵀx = bᵀy`。若可行性例程返回一个可行点，就直接拿到一对最优证书；若只返回是／否，此步只能判别状态，不能从一个“是”读出向量。联合系统无解而原问题可行时，由强对偶及基本定理知原目标无界。联合系统只有 n+m 个变量，不必对实数目标作无穷逼近。

**思考题 29-2 至 29-4：证书何时失效？** 互补松弛要求两边可行；Farkas 是针对实变量线性不等式的择一引理。若双方都再加整数约束、且整数问题均可行有界，最优值只保证 `IP ≤ P = D ≤ ID`：最大化端限制可行域只会变差，最小化端则只会变贵。前面的 `2x ≤ 1` 例中整数原最优 0，整数对偶 `min y, 2y ≥ 1, y ≥ 0` 最优 1，实数两端都等于 1/2。

**思考题 29-5：没有源汇也能表示最大流吗？** 最小费用环流要求每个点都守恒，最小化 `Σₑ aₑ fₑ`；若费用全正，零流唯一最优。把原网络费用设成 0，加一条从 t 返回 s 的边（必要时借一新点），容量取源的出边容量之和、单位费用 −1。回送多少就必须有多少净流先从 s 到 t，故最低费用的相反数就是最大流值。类似地，若各点从 s 可达且无负环，可把原边费用设成边权、容量设为 n−1；增加汇集点 h，从每个 v≠s 向 h 接一条容量 1、费用 −M 的边，h→s 的容量 n−1、费用 0，其中 `M > (n−1)·maxₑ |wₑ|`。向每个点各沿最短路送一份不超原边容量，每份加上回送边都可降低总费用。按路径与环分解，原图的环无负费用，各份费用又不可能低于相应最短距离减 M，所以最优时每个点都收到一份沿最短路送来的流。

**延伸练习：** [743 · 网络延迟时间](https://leetcode.cn/problems/network-delay-time/) 用实际的单源最短路算法核对距离；[1820 · 最多邀请的个数](https://leetcode.cn/problems/maximum-number-of-accepted-invitations/) 对照二分图匹配的边变量与顶点容量；[1601 · 最多可达成的换楼请求数目](https://leetcode.cn/problems/maximum-number-of-achievable-transfer-requests/) 练习把每栋楼的净变化写成守恒等式。这些题不要求手写通用 LP 求解器。

**阅读出处：** CLRS 第四版第 29 章，印刷页 850–876；椭球法、内点法、单纯形最坏例与平滑分析的历史线索见本章末注。
