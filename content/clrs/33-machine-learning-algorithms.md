# 第 33 章：机器学习算法（Machine-Learning Algorithms）

把数据分成几组、每天跟着专家猜一次、给带标签的数据拟合一条直线，都可以叫「学习」，但**怎样才算学得好**？把三种保证放在一起，就能看到差别：

| 第四版阅读路线（印刷页） | 在什么量上评价结果 | 能证明什么 |
|---|---|---|
| **33.1 聚类**（1005–1014） | 样本到最近中心的平方距离和 | Lloyd 停在一个不能靠两步交替更新继续改进的解；不保证全局最优或固定近似比 |
| **33.2 乘法权重**（1015–1022） | 在线预测累计错多少次 | 和同一段时间内**一个固定专家**的错次比较；确定性界和随机期望界不同 |
| **33.3 梯度下降**（1022–1038） | 函数值离最小值还有多少 | 在凸性、梯度范数上界和合适步长等前提下，平均迭代点的目标差有界 |

章首（1003–1005）区分了三种场景。监督学习用带标签的训练样本形成假设，再对新样本预测，例如判断邮件是否是垃圾邮件；无监督学习没有标签，聚类要自己从特征里发现结构；强化学习中行动会改变环境并得到反馈，本章不展开。在线学习把训练和预测交错在一起：今天揭晓的结果只能帮你改进明天的预测，不能用来改写今天的答案。

学习通常要先说清楚**假设空间**和**损失**：参数 θ 决定了候选假设，损失衡量它与已知数据的不合程度，优化方法负责寻找参数。训练误差低，不等于在新数据上一定准确，更不等于找到了因果解释。为避免过拟合，可以惩罚太复杂的假设，也可以限制参数取值的范围；本章最后会看到后者。

---

## 33.1 聚类：为什么轮流选最近中心和求均值？

给定 n 个 d 维特征向量组成的多重集 S 和正整数 k。重复的样本**按出现次数**计数；输出 k 个有编号的簇，每个样本恰好归入一个簇，允许有空簇。中心可以是空间中的任意点，不必是输入点。有了中心，就能用同一规则给新点分组。

这里的「不像」用平方欧氏距离 `δ(x,y) = ‖x−y‖² = Σⱼ(xⱼ−yⱼ)²` 衡量。单位不是无关紧要的：若一维是绩点、一维是收入，把元改写成分会让后一项平方后膨胀一万倍。实做前可按维缩放到同一范围，或对非恒定特征减均值再除以标准差；缺值可剔除或用该维中位数填补。归一化是在**选择怎样比较**，而非算法的数学前提。

### 两个分别容易的问题

设 C 是 k 个中心，aᵢ 是点 xᵢ 的簇号。把两种代价分开写，下降证明就不会混淆：

- **给定归属和中心**：`Q(a,C) = Σᵢ ‖xᵢ−c[aᵢ]‖²`。
- **只给定中心**：`f(S,C) = Σᵢ minⱼ ‖xᵢ−cⱼ‖² = minₐ Q(a,C)`（式 33.2）。k-means 求的是让这个 f **全局最小**的中心序列。

**定理 33.1（固定归属）。** 对一个非空簇 U，设 `μ = (Σₓ∈U x)/|U|`。把 `x−c` 拆成 `(x−μ)+(μ−c)` 后展开平方，交叉项消失，因为 `Σₓ∈U(x−μ)=0`。于是

`Σₓ∈U ‖x−c‖² = Σₓ∈U ‖x−μ‖² + |U|·‖c−μ‖²`。

所以该簇的唯一最佳中心是**质心** μ；离它越远，支付的额外代价恰是第二项。对空簇没有唯一最佳中心，本章随原书约定用零向量。注意：一维**绝对**距离和由中位数最小化，不是本式。

**定理 33.2（固定中心）。** 每个点独立贡献 Q 的一项，故 Q 最小**当且仅当**每个点都归入其最近中心之一。有两个中心并列最近，不等于该点进两个簇。首次分配取编号最小者；以后只要旧簇仍并列最近，就保留旧归属；若旧簇不是最近，取最近者中编号最小的。

### Lloyd 过程：何时可以宣布停止？

原书从 S 独立随机抽 k 个初始中心，让所有点暂归第一簇。下面把首次重算质心单独保证下来：例如 k=1 时第一次分配绝不会换簇，但抽到的那一个点一般**不是**全体的均值。示例实现直接传入初始中心，便于重现同一轮次。中心编号在伪代码里是 1..k，在 Java/Python 里是 0..k−1。

```
LLOYD(S, C)
    所有点尚未分配
    repeat
        对每个点，按最近中心规则选出簇号；按上述规则打破平局
        若所有簇号均与上轮相同，返回簇号和中心 C
        对每个非空簇重算质心；空簇中心置零
```

第一次分配后一定执行一次重算。从此，在轮首中心总是上次划分的质心。只要有点改簇，它到新中心就**严格**更近，固定 C 的 Q 严格下降；再更新中心，固定归属的 Q 只会更小或不变。每个划分的质心代价是确定的，故严格改进不可能重访旧划分。至多 kⁿ 种带编号的划分，因而有限步停止（按精确算术分析）。这不是多项式轮数保证。若为加速设置迭代上限或相对改进阈值，应把退出称为**提前停止**，不能宣称已经达到固定点。

### 把一次重算走完

六点 `A=(0,0), B=(1,0), C=(0,1), D=(10,10), E=(10,11), F=(11,10)`，以 A、D 为初始中心：

| 点 | 到 A 的平方距离 | 到 D 的平方距离 | 首次归属 |
|---|---:|---:|---|
| A | 0 | 200 | 左 |
| B | 1 | 181 | 左 |
| C | 1 | 181 | 左 |
| D | 200 | 0 | 右 |
| E | 221 | 1 | 右 |
| F | 221 | 1 | 右 |

两簇各贡献 `0+1+1=2`，总代价 4。左质心变为 `(1/3,1/3)`，左簇三点贡献 `2/9、5/9、5/9`，和为 `4/3`；右簇是左簇平移并交换点的次序，质心 `(31/3,31/3)`，同样贡献 `4/3`。再分配没人换簇，返回代价 `8/3`。

**停了，为什么还可能有更好的解？** 直线上的 `1,2,3,6`，k=2，从中心 `1,3` 出发：点 2 平局取左，得到 `{1,2} | {3,6}`。重算中心 `1.5,4.5` 后点 3 恰好等距，按约定仍留右；两簇代价 `0.5+4.5=5`。但把点 3 分到左边**并同时重新求质心**，会得到 `{1,2,3} | {6}`，代价只有 2。

![同样的四个点，两个划分的质心代价分别为 5 和 2](/clrs/figures/33-lloyd-fixed-point.svg)

图 33-A　间隔表示分簇。上行满足「归最近中心、中心是质心」，下行才是全局最优。这里的「局部解」指两步分别做都不能改进。遇到并列时，固定点甚至未必是连续中心目标 f 的局部极小：在上行让左中心从 1.5 向右挪 h（`0<h<1/2`），点 3 就改归左簇，代价变为 `5−3h+3h² < 5`。

失败并非只因平局：把数据换成 `1,2,4,7`，中心从 `2,4` 出发，得到 `{1,2} | {4,7}`，新中心 `1.5,5.5`，全都严格归最近者，代价 5；而 `{1,2,4} | {7}` 的代价是 `14/3 < 5`。多次随机重启后取最小 f 通常有帮助，却没有从中推出固定近似比。章末注记提到的 `9+ε` 近似保证属于另一种算法，不属于 Lloyd。

### 复杂度、一维精确解与两个应用

一次分配要比较 nk 对 d 维向量，时间 `O(ndk)`；逐点累加并写回各簇中心为 `O((n+k)d)`，共 I 轮为 `O(Indk)`，除输入外存归属和中心需 `O(n+kd)`。重复点很多时，即使无放回地抽样本**下标**也可能抽到相同坐标；若希望最多的不同初始位置，应先按坐标去重，抽 `min(k,不同位置数)` 个不同位置，再按需重复。

一般问题即使在平面上（k 是输入的一部分）也已 NP-hard。一维却有精确 DP：排序后，按从左到右的中心划分，两个中心的分界是中点，平局一致处理，因此**存在**各簇皆为连续段的最优划分。用前缀和与平方和，半开段 `[l,r)` 的单簇代价为 `cost(l,r)=Σx²−(Σx)²/(r−l)`。令 `D[j,i]` 为前 i 点恰好分成 j 个非空段的最小代价。枚举最后一段开始位置 t：

`D[0,0]=0`；其余不可能状态为正无穷。`D[j,i]=min_{j−1 ≤ t < i}(D[j−1,t]+cost(t,i))`。

允许空簇时用 `min(k,n)` 个非空段就够：把一个段拆开不增加最优代价。加上排序，耗时 `O(n lg n + min(k,n)n²)`，滚动保存相邻两层需 `O(n)` 空间。对 `1,2,3,6` 检查三个切口，代价依次为 `26/3、5、2`，也就证明了图中的最优值。

原书图 33.1 用 48 个州首府和华盛顿特区的经纬度分四簇，初始代价 `3659.13`，第 10、11 轮同为 `1395.73`。图 33.2 则把照片的每个像素当作三维 RGB 点：k 个中心构成调色板，像素保存最近中心编号；取 k=4、16、64、256 时分别仅需 2、4、6、8 位/像素，另付调色板成本。节省空间的代价是有损：原本不同的颜色可能恢复成同一颜色。

---

## 33.2 乘法权重：预测时不能偷看答案

在 T 轮中，n 个专家先各报一位，再由学习者报一位，**此后**才揭晓结果。所有人都按同一个 0/1 错误计费。记学习者错次为 m，专家 i 错次为 mᵢ，`m* = minᵢ mᵢ`。后悔（regret）是 `m−m*`，可以为负；基准是事后选出的一个**始终不换的专家**，不是每轮事后挑那个答对的人。这里没有独立同分布、专家独立或未来和过去相似的假设。

### 从淘汰一半到只打一个折

**引理 33.3。** 若至少一个专家从不错，维护至今没错过的集合 S，跟随其中的多数票，每轮揭晓后淘汰所有报错者。每逢学习者错，至少一半候选者出局，而完美专家永不出局。故 `1 ≤ |S| ≤ n/2ᵐ`，特别地满足书中的 `m ≤ ⌈lg n⌉`。没有完美专家时，可以在集合变空后重置。每个完整阶段消耗最佳固定专家至少一次错误，至多 `⌊lg n⌋+1` 次学习者错误（含清空的一次）；最后可能还有一个没清空的阶段，至多 `⌊lg n⌋` 次。不能简单把整条序列的错次写成与 m* 成正比、没有加法项的界：即使 m*=0，学习者也可能第一轮就猜错。

更温和的办法是**不淘汰，只降低信任**。确定性的 `WEIGHTED-MAJORITY` 初始权重全为 1，折扣参数 `0 < ε ≤ 1/2`。专家即使站在少数一边也可能是正确的，处罚依据是揭晓后的真值，而不是是否和学习者站在一起。

```
WEIGHTED-MAJORITY(E, T, n, ε)
    w[1..n] = 1
    for t = 1 to T
        收到专家本轮的 q[1..n]
        up = 报 1 者的权重和；down = 报 0 者的权重和
        发布预测 p = (up ≥ down ? 1 : 0)
        揭晓本轮结果 o
        对每个 q[i] ≠ o 的专家：w[i] = (1−ε) · w[i]
```

取 ε=1/2。表中的权重和投票**都在揭晓之前**；最后一列是揭晓之后的动作：

| 轮 | 专家预测 (E₁,E₂,E₃) | 轮前权重 | up : down | 预测 / 结果 | 打折者 |
|---|---|---|---|---|---|
| 1 | (1,0,1) | (1,1,1) | 2 : 1 | 1 / 1 | E₂ |
| 2 | (1,0,0) | (1,1/2,1) | 1 : 3/2 | 0 / 0 | E₁ |
| 3 | (1,0,1) | (1/2,1/2,1) | 3/2 : 1/2 | 1 / 1 | E₂ |
| 4 | (1,0,1) | (1/2,1/4,1) | 3/2 : 1/4 | 1 / 0 | E₁、E₃ |

![第 4 轮报 1 方权重减半，报 0 方不变](/clrs/figures/33-vote-discount.svg)

图 33-B　第 4 轮报 1 方的 3/2 权重损失一半，总权重从 7/4 减至 1。末权重 `(1/4,1/4,1/2)` 正好对应专家错次 `(2,2,1)`；学习者错 1 次，后悔为 0。

### 势能证明：一次猜错要消耗多少权重？

按**已完成的轮数**编号：`W₀=n`，第 t 轮更新完是 Wₜ。若该轮错方投票总权重为 A，则 `Wₜ = Wₜ₋₁ − εA`。学习者猜错说明 `A ≥ Wₜ₋₁/2`，所以 `Wₜ ≤ (1−ε/2)Wₜ₋₁`，不一定恰好等于；猜对时 W 也不会增加。这就是证明中那个 2 的来源。

固定任意前缀 s，暂用 m、mᵢ 表示该前缀的错次。一面是总量的上界，另一面是仍留在总量中的某个专家：

`(1−ε)^(mᵢ) ≤ Wₛ ≤ n·(1−ε/2)^m`。左边是专家 i 被打折 mᵢ 次后的权重；右边只计入学习者猜错的 m 轮。

取自然对数，用 `−z−z² ≤ ln(1−z) ≤ −z`（`0≤z≤1/2`），得到 `−(ε+ε²)mᵢ ≤ ln n − εm/2`。移项即**定理 33.4**：

`m ≤ 2(1+ε)mᵢ + 2 ln(n)/ε`，对每一个前缀、每一个专家同时成立。

全程取最佳专家即推论 33.5。它界的是**错次**，不是直接界后悔；减去 m* 后，上界仍含 `(1+2ε)m*`，不能据此声称确定性算法有次线性后悔。若预知 `m*>0` 且 `ε=√(ln(n)/m*)` 落在允许范围，则两项平衡为 `m ≤ 2m*+4√(m* ln n)`。原书举例：20 位专家、1000 轮、m*=50，取 ε=1/4，界为 `125+8 ln 20 < 149`，正确率至少 85%。每轮扫描 n 位专家，时间 `O(n)`；在线只需保留 `O(n)` 权重和本轮预测，不需存此前所有预测。

**随机版与 Hedge。** 若改为按 `wᵢ/W` 抽一名专家，直接跟随他的预测，一轮期望损失恰是报错权重占比 `q=A/W`，不再需要用多数派的一半做换算。具体地，`Wₜ/Wₜ₋₁=1−εq ≤ exp(−εq)`，求积取对数，再拿最佳专家的末权重作下界，可得 `E[m] ≤ (1+ε)m*+ln(n)/ε`（习题 33.2-4）。这是对固定的专家预测和结果序列、就学习者抽样而言的期望；若对手看到当轮抽样结果才定真值，这个论证不成立。思考题 33-2 的 Hedge 用相同抽样，但把错方权重乘 `exp(−ε)`，得到 `E[m] ≤ m*+ln(n)/ε+εT`（`0<ε<1`）。推广到有界实值损失，就按损失的大小打折；乘法权重还用于博弈与近似求解线性规划。

---

## 33.3 梯度下降：平均的是点，界的是函数值

给定可微目标函数 f，梯度 `∇f(x)=(∂f/∂x₁,…,∂f/∂x_d)`。在点 x 沿单位方向 v 的一阶变化率是内积 `⟨∇f(x),v⟩`。因此梯度非零时，欧氏单位方向中下降最快的是负梯度方向。实际一步 `x ← x−η∇f(x)` 的**距离**是 `η‖∇f(x)‖`，不总是 η。这个论证只说附近；大步可能跨过谷底，非凸时还可能停在鞍点或较差的谷。

```
GRADIENT-DESCENT(f, x⁽⁰⁾, η, T)
    sum = 零向量
    for t = 0 to T−1
        sum = sum + x⁽ᵗ⁾
        x⁽ᵗ⁺¹⁾ = x⁽ᵗ⁾ − η∇f(x⁽ᵗ⁾)
    return sum / T
```

以 `f(x)=(x−3)²/2` 为例，`f′(x)=x−3`。从 0 出发，η=1/2，T=4。误差满足 `x⁽ᵗ⁺¹⁾−3=(1−η)(x⁽ᵗ⁾−3)`，每步向谷底走剩余距离的一半：

| t | 更新前 x⁽ᵗ⁾ | 梯度 | 更新后 x⁽ᵗ⁺¹⁾ | 累加器（已计入本轮起点） |
|---|---:|---:|---:|---:|
| 0 | 0 | −3 | 1.5 | 0 |
| 1 | 1.5 | −1.5 | 2.25 | 1.5 |
| 2 | 2.25 | −0.75 | 2.625 | 3.75 |
| 3 | 2.625 | −0.375 | 2.8125 | 6.375 |

![四个更新前位置进入平均，最后的位置单列](/clrs/figures/33-gradient-average.svg)

图 33-C　返回平均点 `6.375/4=1.59375`，不是末点 `2.8125`。尤其 T=1 时，平均点就是起点。在同一函数上取 η=2 会在 0、6 之间往返；η>2 才会让离 3 的距离逐步放大。凸性本身不能替任意步长担保。

### 凸性提供了哪两座桥？

原书分析闭、可微、凸的 f，并假定最小值能够在某点 x* 取得。凸即任意两点连线上的函数值不超过端点值的线性插值：`f((1−λ)x+λy) ≤ (1−λ)f(x)+λf(y)`，`0≤λ≤1`。若 x 只是局部极小而 y 比它更低，沿 x 到 y 任走一个很小的正比例就已更低，矛盾；故凸函数的局部极小都是全局极小，不一定唯一。

1. **切平面下界（引理 33.6）。** 上式移项除以 λ，让 λ 从右趋近 0，得 `f(y) ≥ f(x)+⟨∇f(x),y−x⟩`。把 y 取作 x*，当前函数值的差就被一个与更新方向有关的内积控制住。
2. **平均点（引理 33.7）。** 从两点凸组合归纳到 T 点平均，得 `f((Σₜ x⁽ᵗ⁾)/T) ≤ (Σₜ f(x⁽ᵗ⁾))/T`。分析可以先管各轮的平均损失，再兑现为**一个可返回的点**的损失。

### 定理 33.8：把一步的平方距离展开

设 `T ≥ 1`，`R=‖x⁽⁰⁾−x*‖`。令 L 是**本次会求梯度的那 T 个点**的梯度范数上界，即对 `t=0,…,T−1` 有 `‖∇f(x⁽ᵗ⁾)‖ ≤ L`。这里没有假定梯度是 L-Lipschitz。取正的 R、L（起点已最优的情形不必更新），步长 **η = R/(L√T)**。定理保证：

**对 `x̄=(x⁽⁰⁾+⋯+x⁽ᵀ⁻¹⁾)/T`，有 `0 ≤ f(x̄)−f(x*) ≤ RL/√T`。**

为什么恰好是这个步长？记 `gₜ=∇f(x⁽ᵗ⁾)`，令势能 `Φₜ=‖x⁽ᵗ⁾−x*‖²/(2η)`。直接展开更新后的模平方：

`Φₜ₊₁−Φₜ = −⟨gₜ,x⁽ᵗ⁾−x*⟩ + η‖gₜ‖²/2`。

第一项由切平面下界不超过 `−(f(x⁽ᵗ⁾)−f(x*))`。因此每轮「函数值差 + 势能变化」至多 `ηL²/2`（引理 33.9）。把 T 轮相加，中间势能两两抵消，留下 `Φ₀−Φ_T ≤ R²/(2η)`；除以 T，再用平均点引理：

`f(x̄)−f(x*) ≤ R²/(2ηT) + ηL²/2`。

第一项在 η 太小时变大，第二项在 η 太大时变大。取上述步长使两项各等于 `RL/(2√T)`。在四步例子里 `R=3, L=3` 即可，故 η=1/2 正是定理步长；实际目标差 `2025/2048` 小于上界 `9/2`。这是目标差而非 `‖x̄−x*‖`，并不保证每步目标都降、末点达到同一界或轨迹收敛到唯一参数。若有可预知且与 T 无关的 R、L 上界，保证误差至多 δ，取 `T ≥ (RL/δ)²` 即可；是充分步数，不是所有输入都必须走这么久。

**光滑性是另外的条件。** β-光滑说的是任意两点的**梯度变化**满足 `‖∇f(x)−∇f(y)‖ ≤ β‖x−y‖`，而非单点梯度大小。四步例子中 β=1，在起点梯度范数却是 3，在整条实线上甚至无界。光滑性给出二次**上**界 `f(y) ≤ f(x)+⟨∇f(x),y−x⟩+(β/2)‖y−x‖²`；代入负梯度步可见，当 `0<η≤1/β` 时函数值不增。在无约束、β-光滑、凸且存在最优点的条件下，取 `η=1/β` 可对**末点**推出 `f(x⁽ᵀ⁾)−f(x*) ≤ βR²/(2T)`。这是另一组假设和返回量，不能套在定理 33.8 上。R、L 不知道时，实做也可沿方向试 `f(x−s∇f(x))`，回溯找满足充分下降的 s（线搜索）；这又是另一种选步规则。

### 约束梯度下降：为什么投影不损失迭代界？

若只许在非空闭凸集 K 内行动，应从 `x⁽⁰⁾ ∈ K` 出发。`GRADIENT-DESCENT-CONSTRAINED(f,x⁽⁰⁾,η,T,K)` 仍先累加更新前的点，但把更新拆成两步：

```
y = x⁽ᵗ⁾ − η∇f(x⁽ᵗ⁾)
x⁽ᵗ⁺¹⁾ = Π_K(y)       // K 中与 y 欧氏距离最近的点
```

闭凸性保证投影存在且唯一。令 `b=Π_K(y)`，任取 `a∈K`，线段 `b+s(a−b)`（`0≤s≤1`）都在 K 内。到 y 的平方距离在 s=0 已最小，故右导数非负，即 `⟨y−b,a−b⟩≤0`。展开 `‖y−a‖²` 得 `‖b−a‖²≤‖y−a‖²`（引理 33.10）。取 a 为**约束问题**的最优点，投影不增加相对于它的势能。原证明中的等号变成方向有利的不等号，其余照旧：定理 33.11 对同一步长、同一前 T 点平均给出 `RL/√T`，且平均点因凸性也在 K 中。相同的是**迭代界**；若投影昂贵，每步时间可能完全不同。

对于球 `K={w:‖w‖≤B}`，球内含边界的点不动，球外的点缩成 `B·w/‖w‖`，投影只需 `O(d)`。例：仍取 `f(x)=(x−3)²/2`，但 K=[−1,1]。从 0 取 η=1/2，第一步的候选 1.5 投成 1；下一步的候选 2 又投成 1。T=2 返回 `(0+1)/2=0.5`，约束最优是 1 而非 3。

### 两个应用：解方程与拟合直线

**解 `Ax=b`。** 一维中 `ax−b` 是 `ax²/2−bx` 的导数；当 `a>0`，最小值点正是方程的解。推广到 `F(x)=xᵀAx/2−bᵀx`：A **对称**时 `∇F=Ax−b`，Hessian 即 A；再要求 A 半正定才得到凸性。正定时存在唯一解；若仅半正定，还要有 `b∈range(A)` 才存在最小值，解也可能不唯一。稠密矩阵一次梯度需要 `O(d²)`；能否胜过 `Θ(d³)` 消元取决于精度、迭代数及矩阵结构。小目标差不能不加条件地当作小参数误差。

**线性回归。** m 个样本各有 d 个特征 xᵢ 和真实标签 yᵢ，例如用年龄、血压等预测疾病严重度。把截距并入 `zᵢ=(1,xᵢ)`，要调的是权重 w，**不是**训练点。预测值 `wᵀzᵢ`，残差 `eᵢ=wᵀzᵢ−yᵢ`，式 33.33 的损失 `F(w)=Σᵢeᵢ²` 用的是标签方向上的误差，不是到拟合直线的几何垂距。平方仿射函数的和是凸函数；写成矩阵，Hessian 是 `2ZᵀZ`，即使特征相关也半正定。

对 w 求导，`∇F(w)=2Σᵢeᵢ zᵢ`：每个样本先算一次残差，再用同一个残差更新 d+1 个分量，故每步 `O(md)`（d≥1）。例如六个 x 为 `0,1,2,3,4,5`，标签 `y=2+3x`，在 `(截距,斜率)=(0,0)` 处梯度为 `(-114,-390)`，而 `(2,3)` 的损失和梯度都为 0；给新点 x=6 就预测 20。第 28.3 节的直接方法解法方程 `ZᵀZw=Zᵀy`；梯度下降适合只需近似解或一次稀疏乘法很便宜的情况。相关特征可能有多组同样好的系数，权重大小也不能解释为因果效应。

**球约束正则化。** 限制 `‖w‖≤B` 可控制模型复杂度，且两个可行点间 `R≤2B`。若 `‖zᵢ‖≤M`、`|yᵢ|≤Y`，则在球内 `|eᵢ|≤BM+Y`，可取 `L=2mM(BM+Y)`。因此书中说的 `L=O(B)`、目标差 `O(B²/√T)` 把**数据规模和幅度视作常数，并考虑 B≥1**；不能对任意放大后的数据仍沿用同一常数。若将平方**和**换成均值，整个梯度和 L 都要再除以 m。

---

## 可运行实现：使用同一批输入

两份示例均从 0 编号：点按行、专家预测矩阵为「专家 × 轮」。Lloyd 接受指定初始中心（至少一个）；输入点非空且同维。平方距离不需开方。在线算法为便于重放接收整段输入，但第 t 轮只访问本列，先做预测再读真值；示例用普通浮点权重，极长序列应在对数域表示以避免下溢。梯度下降的平均版要求 T≥1，约束版要求可行起点；线性回归另演示固定步长取**末点**，不把它当作定理 33.8 的返回值。

### Java

```java
import java.util.Arrays;
import java.util.Random;

/**
 * CLRS 第 33 章：Lloyd k-means、加权多数、梯度下降、一维最优聚类 DP。
 * 一律 0-indexed。
 */
public class MachineLearning {

    static double dist2(double[] a, double[] b) {
        double s = 0;
        for (int i = 0; i < a.length; i++) {
            double d = a[i] - b[i];
            s += d * d;
        }
        return s;
    }

    static class KMeansResult {
        int[] assign;
        double[][] centers;
        double f;
    }

    // 未分配记为 -1；第一轮即使 k=1，也必须重算质心。
    static KMeansResult lloyd(double[][] points, double[][] initial) {
        int n = points.length, d = points[0].length, k = initial.length;
        double[][] centers = new double[k][d];
        for (int c = 0; c < k; c++)
            System.arraycopy(initial[c], 0, centers[c], 0, d);
        int[] assign = new int[n], cnt = new int[k];
        Arrays.fill(assign, -1);
        while (true) {
            boolean changed = false;
            for (int i = 0; i < n; i++) {
                int best = assign[i] < 0 ? 0 : assign[i];
                double bestD = dist2(points[i], centers[best]);
                for (int c = 0; c < k; c++) {
                    double di = dist2(points[i], centers[c]);
                    if (di < bestD) {
                        bestD = di;
                        best = c;
                    }
                }
                if (best != assign[i]) {
                    assign[i] = best;
                    changed = true;
                }
            }
            if (!changed) break;
            for (double[] row : centers) Arrays.fill(row, 0);
            Arrays.fill(cnt, 0);
            for (int i = 0; i < n; i++) {
                int c = assign[i];
                cnt[c]++;
                for (int a = 0; a < d; a++) centers[c][a] += points[i][a];
            }
            for (int c = 0; c < k; c++) {
                if (cnt[c] != 0)
                    for (int a = 0; a < d; a++) centers[c][a] /= cnt[c];
            }
        }
        KMeansResult res = new KMeansResult();
        res.assign = assign;
        res.centers = centers;
        res.f = kmeansF(points, centers);
        return res;
    }

    static double kmeansF(double[][] points, double[][] centers) {
        double f = 0;
        for (double[] x : points) {
            double best = Double.POSITIVE_INFINITY;
            for (double[] c : centers) best = Math.min(best, dist2(x, c));
            f += best;
        }
        return f;
    }

    /** 一维最优 k-means：点先排序，簇必须是连续段。O(k n^2)。 */
    static double optimal1D(double[] xs, int k) {
        int n = xs.length;
        double[] a = xs.clone();
        Arrays.sort(a);
        double[] pref = new double[n + 1];
        double[] pref2 = new double[n + 1];
        for (int i = 0; i < n; i++) {
            pref[i + 1] = pref[i] + a[i];
            pref2[i + 1] = pref2[i] + a[i] * a[i];
        }
        double[] prev = new double[n + 1], next = new double[n + 1];
        Arrays.fill(prev, Double.POSITIVE_INFINITY);
        prev[0] = 0;
        for (int j = 1; j <= Math.min(k, n); j++) {
            Arrays.fill(next, Double.POSITIVE_INFINITY);
            for (int i = j; i <= n; i++) {
                for (int t = j - 1; t < i; t++) {
                    double sum = pref[i] - pref[t];
                    double cost = pref2[i] - pref2[t] - sum * sum / (i - t);
                    next[i] = Math.min(next[i], prev[t] + cost);
                }
            }
            double[] tmp = prev; prev = next; next = tmp;
        }
        return prev[n];
    }

    static class WMResult {
        int[] preds;
        double[] weights;
        int mistakes;
    }

    static WMResult weightedMajority(int[][] expertPred, int[] outcome, double eps) {
        int n = expertPred.length, T = outcome.length;
        double[] w = new double[n];
        Arrays.fill(w, 1.0);
        int[] preds = new int[T];
        int m = 0;
        for (int t = 0; t < T; t++) {
            double up = 0, down = 0;
            for (int i = 0; i < n; i++) {
                if (expertPred[i][t] == 1) up += w[i];
                else down += w[i];
            }
            preds[t] = up >= down ? 1 : 0;
            if (preds[t] != outcome[t]) m++;
            for (int i = 0; i < n; i++) {
                if (expertPred[i][t] != outcome[t]) w[i] *= (1 - eps);
            }
        }
        WMResult r = new WMResult();
        r.preds = preds;
        r.weights = w;
        r.mistakes = m;
        return r;
    }

    /** 随机加权多数（33.2-4）：按权重抽一个专家，照抄。 */
    static int randomizedWM(int[][] expertPred, int[] outcome, double eps, Random rng) {
        int n = expertPred.length, T = outcome.length;
        double[] w = new double[n];
        Arrays.fill(w, 1.0);
        int m = 0;
        for (int t = 0; t < T; t++) {
            double z = 0;
            for (double wi : w) z += wi;
            double u = rng.nextDouble() * z, acc = 0;
            int pick = n - 1;
            for (int i = 0; i < n; i++) {
                acc += w[i];
                if (u < acc) {
                    pick = i;
                    break;
                }
            }
            if (expertPred[pick][t] != outcome[t]) m++;
            for (int i = 0; i < n; i++) {
                if (expertPred[i][t] != outcome[t]) w[i] *= (1 - eps);
            }
        }
        return m;
    }

    /** 有完美元老时的多数淘汰；S 空则重置（33.2-1）。 */
    static int majorityReset(int[][] expertPred, int[] outcome) {
        int n = expertPred.length, T = outcome.length;
        boolean[] alive = new boolean[n];
        Arrays.fill(alive, true);
        int m = 0;
        for (int t = 0; t < T; t++) {
            int c0 = 0, c1 = 0;
            for (int i = 0; i < n; i++) {
                if (!alive[i]) continue;
                if (expertPred[i][t] == 1) c1++;
                else c0++;
            }
            int p = c1 >= c0 ? 1 : 0;
            if (p != outcome[t]) m++;
            boolean any = false;
            for (int i = 0; i < n; i++) {
                if (alive[i] && expertPred[i][t] == outcome[t]) any = true;
            }
            if (!any) {
                Arrays.fill(alive, true);
            } else {
                for (int i = 0; i < n; i++) {
                    if (alive[i] && expertPred[i][t] != outcome[t]) alive[i] = false;
                }
            }
        }
        return m;
    }

    interface GradFn {
        double[] grad(double[] x);
    }

    interface ObjFn {
        double f(double[] x);
    }

    static double[] gdAvg(double[] x0, double eta, int T, GradFn g) {
        int d = x0.length;
        double[] x = x0.clone();
        double[] sum = new double[d];
        for (int t = 0; t < T; t++) {
            for (int i = 0; i < d; i++) sum[i] += x[i];
            double[] gr = g.grad(x);
            for (int i = 0; i < d; i++) x[i] -= eta * gr[i];
        }
        for (int i = 0; i < d; i++) sum[i] /= T;
        return sum;
    }

    static double[] gdLast(double[] x0, double eta, int T, GradFn g) {
        double[] x = x0.clone();
        for (int t = 0; t < T; t++) {
            double[] gr = g.grad(x);
            for (int i = 0; i < x.length; i++) x[i] -= eta * gr[i];
        }
        return x;
    }

    static void projectBall(double[] x, double radius) {
        double norm = 0;
        for (double v : x) norm = Math.hypot(norm, v);
        if (norm > radius) {
            for (int i = 0; i < x.length; i++) x[i] *= radius / norm;
        }
    }

    static double[] gdConstrainedBall(double[] x0, double eta, int T, double B, GradFn g) {
        double[] x = x0.clone(), sum = new double[x.length];  // x0 ∈ K
        for (int t = 0; t < T; t++) {
            double[] gr = g.grad(x);
            for (int j = 0; j < x.length; j++) {
                sum[j] += x[j];
                x[j] -= eta * gr[j];
            }
            projectBall(x, B);
        }
        for (int j = 0; j < x.length; j++) sum[j] /= T;
        return sum;
    }

    /** 线性回归损失 Σ(w0 + w·x - y)^2 的梯度，长度 d+1。 */
    static double[] linregGrad(double[][] X, double[] y, double[] w) {
        int m = X.length, d = X[0].length;
        double[] g = new double[d + 1];
        for (int i = 0; i < m; i++) {
            double pred = w[0];
            for (int j = 0; j < d; j++) pred += w[j + 1] * X[i][j];
            double e = pred - y[i];
            g[0] += 2 * e;
            for (int j = 0; j < d; j++) g[j + 1] += 2 * e * X[i][j];
        }
        return g;
    }

    static double[] linregFit(double[][] X, double[] y, double eta, int T) {
        double[] w0 = new double[X[0].length + 1];
        return gdLast(w0, eta, T, w -> linregGrad(X, y, w));
    }

    /** 一维 y ≈ w0 + w1 x 的精确最小二乘。 */
    static double[] linregExact(double[] xs, double[] ys) {
        int m = xs.length;
        double sx = 0, sy = 0, sxx = 0, sxy = 0;
        for (int i = 0; i < m; i++) {
            sx += xs[i];
            sy += ys[i];
            sxx += xs[i] * xs[i];
            sxy += xs[i] * ys[i];
        }
        double den = m * sxx - sx * sx;
        double w1 = den == 0 ? 0 : (m * sxy - sx * sy) / den;
        double w0 = (sy - w1 * sx) / m;
        return new double[] {w0, w1};
    }

    static double newtonRoot(double x, ObjFn f, GradFn fp, int T) {
        for (int t = 0; t < T; t++) {
            double[] point = {x};
            double value = f.f(point);
            if (value == 0) return x;
            double slope = fp.grad(point)[0];
            if (slope == 0) throw new ArithmeticException("horizontal tangent");
            x -= value / slope;
        }
        return x;
    }

    static void check(boolean cond, String msg) {
        if (!cond) throw new AssertionError(msg);
    }

    static boolean close(double a, double b, double eps) {
        return Math.abs(a - b) <= eps;
    }

    public static void main(String[] args) {
        double[][] pts = {{0,0},{1,0},{0,1},{10,10},{10,11},{11,10}};
        KMeansResult six = lloyd(pts, new double[][]{pts[0], pts[3]});
        check(Arrays.equals(six.assign, new int[]{0,0,0,1,1,1}), "six labels");
        check(close(six.f, 8.0/3, 1e-12), "six cost");
        double[][] trap = {{1},{2},{3},{6}};
        KMeansResult local = lloyd(trap, new double[][]{{1},{3}});
        check(Arrays.equals(local.assign, new int[]{0,0,1,1}) && local.f == 5, "tie");
        check(optimal1D(new double[]{1,2,3,6}, 2) == 2, "global optimum");
        check(lloyd(trap, new double[][]{{1}}).centers[0][0] == 3, "first centroid");
        KMeansResult empty = lloyd(new double[][]{{4},{4}}, new double[][]{{4},{4}});
        check(empty.centers[1][0] == 0 && empty.f == 0, "empty cluster");

        int[][] ex = {{1,1,1,1}, {0,0,0,0}, {1,0,1,1}};
        int[] o = {1,0,1,0};
        WMResult wm = weightedMajority(ex, o, 0.5);
        check(Arrays.equals(wm.preds, new int[]{1,0,1,1}), "online predictions");
        check(wm.mistakes == 1 && Arrays.equals(wm.weights, new double[]{.25,.25,.5}), "weights");

        GradFn g = x -> new double[]{x[0]-3};
        double avg = gdAvg(new double[]{0}, 0.5, 4, g)[0];
        check(avg == 1.59375 && gdLast(new double[]{0}, 0.5, 4, g)[0] == 2.8125, "avg vs last");
        check(gdAvg(new double[]{0}, 0.5, 1, g)[0] == 0, "T=1");
        check((avg-3)*(avg-3)/2 == 2025.0/2048, "objective gap");
        check(gdConstrainedBall(new double[]{0}, 0.5, 2, 1, g)[0] == 0.5, "projection");

        double[][] X = {{0},{1},{2},{3},{4},{5}};
        double[] xs = {0,1,2,3,4,5}, ys = {2,5,8,11,14,17};
        check(Arrays.equals(linregGrad(X, ys, new double[2]), new double[]{-114,-390}), "gradient");
        check(Arrays.equals(linregExact(xs, ys), new double[]{2,3}), "exact fit");
        double[] w = linregFit(X, ys, .01, 800);
        check(close(w[0]+6*w[1], 20, 1e-8), "new prediction");
        double root = newtonRoot(3.5, x -> (x[0]-3)*(x[0]-3), x -> new double[]{2*(x[0]-3)}, 4);
        check(root == 3.03125, "double root");
        System.out.println("Lloyd: 5 vs 2; WM: 1 mistake; GD average: " + avg);
    }
}
```

### Python

```python
import math
import random

# CLRS 第 33 章：Lloyd k-means、加权多数、梯度下降、一维最优聚类 DP。
# 一律 0-indexed。


def dist2(a, b):
    return sum((x - y) ** 2 for x, y in zip(a, b))


def lloyd(points, initial):
    n, d, k = len(points), len(points[0]), len(initial)
    centers = [list(c) for c in initial]
    assign = [-1] * n
    while True:
        changed = False
        for i, x in enumerate(points):
            best = 0 if assign[i] == -1 else assign[i]
            best_d = dist2(x, centers[best])
            for c in range(k):
                di = dist2(x, centers[c])
                if di < best_d:
                    best_d = di
                    best = c
            if best != assign[i]:
                assign[i] = best
                changed = True
        if not changed:
            break
        cnt = [0] * k
        sm = [[0.0] * d for _ in range(k)]
        for i, x in enumerate(points):
            c = assign[i]
            cnt[c] += 1
            for a in range(d):
                sm[c][a] += x[a]
        for c in range(k):
            if cnt[c] == 0:
                centers[c] = [0.0] * d
            else:
                centers[c] = [sm[c][a] / cnt[c] for a in range(d)]
    f = kmeans_f(points, centers)
    return assign, centers, f


def kmeans_f(points, centers):
    s = 0.0
    for x in points:
        s += min(dist2(x, c) for c in centers)
    return s


def optimal_1d(xs, k):
    a = sorted(xs)
    n = len(a)
    pref = [0.0] * (n + 1)
    pref2 = [0.0] * (n + 1)
    for i, v in enumerate(a):
        pref[i + 1] = pref[i] + v
        pref2[i + 1] = pref2[i] + v * v
    prev = [0.0] + [math.inf] * n
    for j in range(1, min(k, n) + 1):
        nxt = [math.inf] * (n + 1)
        for i in range(j, n + 1):
            for t in range(j - 1, i):
                s = pref[i] - pref[t]
                cost = pref2[i] - pref2[t] - s * s / (i - t)
                nxt[i] = min(nxt[i], prev[t] + cost)
        prev = nxt
    return prev[n]


def weighted_majority(expert_pred, outcome, eps):
    n, T = len(expert_pred), len(outcome)
    w = [1.0] * n
    preds = [0] * T
    m = 0
    for t in range(T):
        up = sum(w[i] for i in range(n) if expert_pred[i][t] == 1)
        down = sum(w[i] for i in range(n) if expert_pred[i][t] == 0)
        preds[t] = 1 if up >= down else 0
        if preds[t] != outcome[t]:
            m += 1
        for i in range(n):
            if expert_pred[i][t] != outcome[t]:
                w[i] *= 1 - eps
    return preds, w, m


def randomized_wm(expert_pred, outcome, eps, rng):
    n, T = len(expert_pred), len(outcome)
    w = [1.0] * n
    m = 0
    for t in range(T):
        z = sum(w)
        u = rng.random() * z
        acc = 0.0
        pick = n - 1
        for i in range(n):
            acc += w[i]
            if u < acc:
                pick = i
                break
        if expert_pred[pick][t] != outcome[t]:
            m += 1
        for i in range(n):
            if expert_pred[i][t] != outcome[t]:
                w[i] *= 1 - eps
    return m


def majority_reset(expert_pred, outcome):
    n, T = len(expert_pred), len(outcome)
    alive = [True] * n
    m = 0
    for t in range(T):
        c0 = sum(1 for i in range(n) if alive[i] and expert_pred[i][t] == 0)
        c1 = sum(1 for i in range(n) if alive[i] and expert_pred[i][t] == 1)
        p = 1 if c1 >= c0 else 0
        if p != outcome[t]:
            m += 1
        if not any(alive[i] and expert_pred[i][t] == outcome[t] for i in range(n)):
            alive = [True] * n
        else:
            for i in range(n):
                if alive[i] and expert_pred[i][t] != outcome[t]:
                    alive[i] = False
    return m


def gd_avg(x0, eta, T, grad):
    x = x0[:]
    sm = [0.0] * len(x)
    for _ in range(T):
        for i in range(len(x)):
            sm[i] += x[i]
        g = grad(x)
        x = [x[i] - eta * g[i] for i in range(len(x))]
    return [v / T for v in sm]


def gd_last(x0, eta, T, grad):
    x = x0[:]
    for _ in range(T):
        g = grad(x)
        x = [x[i] - eta * g[i] for i in range(len(x))]
    return x


def project_ball(w, B):
    nrm = math.hypot(*w)
    if nrm <= B:
        return w
    s = B / nrm
    return [v * s for v in w]


def gd_constrained_ball(x0, eta, T, B, grad):
    x = x0[:]  # x0 ∈ K；不把不可行的起点偷偷纳入平均
    sm = [0.0] * len(x)
    for _ in range(T):
        for i in range(len(x)):
            sm[i] += x[i]
        g = grad(x)
        xp = [x[i] - eta * g[i] for i in range(len(x))]
        x = project_ball(xp, B)
    return [v / T for v in sm]


def linreg_grad(X, y, w):
    m, d = len(X), len(X[0])
    g = [0.0] * (d + 1)
    for i in range(m):
        pred = w[0] + sum(w[j + 1] * X[i][j] for j in range(d))
        e = pred - y[i]
        g[0] += 2 * e
        for j in range(d):
            g[j + 1] += 2 * e * X[i][j]
    return g


def linreg_fit(X, y, eta, T):
    w0 = [0.0] * (len(X[0]) + 1)
    return gd_last(w0, eta, T, lambda w: linreg_grad(X, y, w))


def linreg_exact(xs, ys):
    m = len(xs)
    sx = sum(xs)
    sy = sum(ys)
    sxx = sum(x * x for x in xs)
    sxy = sum(x * y for x, y in zip(xs, ys))
    den = m * sxx - sx * sx
    w1 = 0.0 if den == 0 else (m * sxy - sx * sy) / den
    w0 = (sy - w1 * sx) / m
    return [w0, w1]


def newton_root(x, f, fp, T):
    for _ in range(T):
        value = f(x)
        if value == 0:
            return x
        x -= value / fp(x)
    return x


def main():
    pts = [[0, 0], [1, 0], [0, 1], [10, 10], [10, 11], [11, 10]]
    labels, centers, cost = lloyd(pts, [pts[0], pts[3]])
    assert labels == [0, 0, 0, 1, 1, 1] and math.isclose(cost, 8/3)
    trap = [[1], [2], [3], [6]]
    assert lloyd(trap, [[1], [3]]) == ([0, 0, 1, 1], [[1.5], [4.5]], 5)
    assert optimal_1d([1, 2, 3, 6], 2) == 2
    assert lloyd(trap, [[1]])[1] == [[3]]
    assert lloyd([[4], [4]], [[4], [4]]) == ([0, 0], [[4], [0]], 0)

    ex = [[1,1,1,1], [0,0,0,0], [1,0,1,1]]
    assert weighted_majority(ex, [1,0,1,0], .5) == ([1,0,1,1], [.25,.25,.5], 1)
    g = lambda x: [x[0] - 3]
    avg = gd_avg([0], .5, 4, g)[0]
    assert avg == 1.59375 and gd_last([0], .5, 4, g) == [2.8125]
    assert gd_avg([0], .5, 1, g) == [0] and (avg-3)**2/2 == 2025/2048
    assert gd_constrained_ball([0], .5, 2, 1, g) == [.5]

    xs = list(range(6))
    X = [[x] for x in xs]
    ys = [2+3*x for x in xs]
    assert linreg_grad(X, ys, [0,0]) == [-114,-390]
    assert linreg_exact(xs, ys) == [2,3]
    w = linreg_fit(X, ys, .01, 800)
    assert abs(w[0] + 6*w[1] - 20) < 1e-8
    assert newton_root(3.5, lambda x: (x-3)**2, lambda x: 2*(x-3), 4) == 3.03125
    print(f"Lloyd: 5 vs 2; WM: 1 mistake; GD average: {avg}")


if __name__ == "__main__":
    main()
```

---

## 章末自测与延伸（1038–1041 页）

| 看起来都像「近似」 | 应当再问一句 |
|---|---|
| Lloyd 两步都做到最好 | 是固定另一半之后做到最好，还是所有中心一起的全局比例保证？ |
| 加权多数与最好专家接近 | 量的是累计错次还是加性后悔？保证是逐序列成立，还是只对抽样取期望？ |
| 平均点的目标值接近最优 | 平均的索引包含起点吗？是真的得到目标差，还是误读为末点的位置误差？ |
| 梯度「有界」 | 指各迭代点梯度范数，还是两点间梯度变化率？能否证实所用步长的前提？ |

**沿着书后习题再推一步：**

- **33.1-1 / 33.1-4。** 单个非空簇 U 取质心时，簇内平方和也等于 `Σₓ∈U Σᵧ∈U ‖x−y‖²/(2|U|)`：展开双重和，注意每一对按两个方向计数。它衡量的是同簇内的分散程度；排序后再用连续段 DP，才获得一维的全局解。
- **33.2-2 / 33.2-3。** 对数下界也可由求导验证：`ln(1−z)+z+z²` 在 `[0,1/2]` 上从 0 单调不减。若有完美专家，每轮**随机**跟随仍未出错的一位，候选者从 s 减到 s′ 后，条件错误概率是 `1−s′/s ≤ ln(s/s′)`，并不要求该轮把候选池砍半。求和相消，期望错次至多 `ln n`。
- **33.3-4 至 33.3-7。** 线性预测对参数仿射，平方损失才是要优化的二次函数。对 k-means，最近归属唯一且不变的区域内，中心 c 对应的偏梯度为 `2Σₓ∈U(c−x)`；跨等距边界时损失可能不可微，整体非凸。不能照搬凸梯度下降的全局界。
- **33-1 牛顿法。** 求根而非求最小值：切线的横截距给出 `x ← x−f(x)/f′(x)`。在单根附近、导数非零且二阶导数连续时，误差可二次收敛。重根 `f(x)=(x−3)²` 则从 3.5 起每步把误差减半，四步得 `3.03125`；若用这同一个 f 做最小化，普通 GD 取 η=1/2 反而一步到 3。
- **33-2 / 33-3。** Hedge 在 `ln n<T`、`n>1` 时可取 `ε=√(ln(n)/T)`，期望后悔至多 `2√(T ln n)`。一维也不能挽救 Lloyd 的全局最优性，图 33-A 即反例。
- **33-4 随机梯度。** 若目标是 m 个平方误差的**均值**，每轮独立均匀抽一例，`2eᵢzᵢ` 的条件期望就是当前全梯度。若目标还是平方**和**，无偏估计应乘 m。把平方距离证明对抽样取条件期望，在凸性和随机梯度二阶矩上界 `E[‖gₜ‖² | x⁽ᵗ⁾] ≤ L²` 下得到同类的 `E[f(x̄)−f(x*)] ≤ RL/√T`。

章末注记把 Lloyd–Forgy 过程与向量量化、Littlestone–Warmuth 的加权多数与 Winnow、boosting 等联系起来。梯度下降的势能证明与第 16 章摊还分析同源；更快的界需要更强的几何条件，例如强凸给一阶切平面加二次**下**界，光滑给二次**上**界，方向恰好相反。

**可迁移的练习**（不是原问题的同义替换）：

- [1478 · 安排邮筒](https://leetcode.cn/problems/allocate-mailboxes/)：同样是排序后一维分段；这里是绝对距离，段内最佳代表点改成中位数。
- [528 · 按权重随机选择](https://leetcode.cn/problems/random-pick-with-weight/)：练习把权重变成抽样分布；选出专家后还要更新权重，才是此处的在线算法。
- [69 · x 的平方根](https://leetcode.cn/problems/sqrtx/)：对照思考题 33-1，用牛顿法求根，并区分连续根与题目所需的整数下取整。

**依据**：Cormen、Leiserson、Rivest、Stein，*Introduction to Algorithms*，第 4 版，第 33 章，1003–1041 页。
