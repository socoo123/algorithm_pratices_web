# 灵茶题解幻灯片

> 本文件是幻灯片的**唯一进度源**。清空会话后先读「〇、当前指针」，再读总表。slug 以总表为准，开跑前用文末脚本复核；脚本和总表不一致时，先改总表再动手。
> 最后更新：计划 A 已完成；幻灯片 0/378，播放器未开始

## 计划 A · Pages

已完成，不再改部署。

- 线上：https://socoo123.github.io/algorithm_pratices_web/
- Pages 源：GitHub Actions
- 用户已在网站顶栏保存 PAT。勾选约 2 秒后提交 `src/data/progress.json`，该提交不重建整站。
- 不把 PAT 写进仓库。

## 〇、当前指针

| 项 | 值 |
|----|-----|
| **播放器** | 未开始。下一步只做播放器，不改题解正文 |
| **步骤稿** | 0 / 378。播放器验收后再开第 1 批 |
| **下一批** | 总表第 1–25 行（5 个 agent，各 5 题） |
| 排序 | 先全部 Hard（星高在前，一期先于二期），再 Medium 五星，再 Medium 四星 |

触发词：

- 「执行幻灯片计划」→ 播放器没完成就只做播放器；完成了就只跑指针里的下一批 25 题（最后一批不足 25 就少发 agent）。跑完把对应行改成 ✅，并改指针。不要连跑下一批。
- 只说「看计划 / 进度」→ 汇报指针，不改代码。

不主动 git commit / push。

## 一、做什么

播放器只写一次，用在两处：灵茶一期 / 二期题解，以及算法导论已写章节 `/clrs/:slug`。下面 378 题再补步骤稿。算法导论不改正文，不进写稿 agent。

入选（2026-09-28 从 `src/data/banks/lingcha-1.json`、`lingcha-2.json` 现查）：

- `difficulty == "Hard"`：两期全部（60）
- `difficulty == "Medium"` 且 `stars >= 4`（318）
- Easy、Medium ★≤3、基础题库、随笔：不写步骤稿

一期 236（Hard 30 + Medium 五星 36 + Medium 四星 170），二期 142（Hard 30 + Medium 五星 16 + Medium 四星 96）。

### 播放器

按钮在灵茶题解页和 `/clrs/:slug`。基础题库和随笔没有。

- 按行首 `## ` 切页。文首到第一个 `##` 并进第一页。不多补空页。
- 有 `### 幻灯片步骤` 表时优先用它：一行一步。列固定为 `step | 画面 | 解说`。画面用 Markdown 渲染，解说单独一行。同一节多张表按出现顺序接成一条。
- 还没有步骤稿：退回「五、例子演示」里已有的 GFM 表，表头常驻，一次高亮一行。没有表就整节当一页。
- 空格播放/暂停，← → 单步（先走行再翻页），回到开头，0.5× / 1× / 2×（1× ≈ 2.5 秒一步）。底部「第 i / n 页」。Esc 回长文。`?deck=1` 刷新仍在。
- 沿用 `MarkdownArticle`。宽表横向滚动，不删列。
- 算法导论只按该章已有的 `##` 翻页；有表格就逐行。不追加 `### 幻灯片步骤`，不改 `content/clrs/**`。

允许改：`src/pages/SolutionPage.tsx`、`src/pages/ClrsArticlePage.tsx`、新建幻灯片组件与切分函数、必要样式、本文件指针。此阶段不改 `solutions/**`。

### 步骤稿

播放器验收通过之后才开第一批。一次触发只跑总表里第一个仍是 ⬜ 的连续 25 行。

一条消息里并行 5 个 `generalPurpose` Task（fresh，不要 resume）。各 5 题，清单不得重复。某组零产出就只重跑该组。

每个 agent 只追加自己的 `solutions/<bank>/<slug>.md`，不重写八章：

- 插在「五、例子演示」最后一张表现有内容之后、「## 六、」之前。
- 已有 `### 幻灯片步骤` 的文件不要再改。
- 步骤从该篇已有例子表来，一行一步，不要新编一个和正文矛盾的例子。多示例就多张表，每张表前写清是示例几。
- 解说是一句人话。画面格保持短。
- 八章标题、深色 Mermaid、无 KaTeX 都还在。不改代码块里的算法。

任务书：

```
你在 /Users/zy/ai_web_page/algorithm_pratices_web。只改下面 5 个文件，每个只在「五、例子演示」末尾、「## 六、」之前追加幻灯片步骤，不要改其它章节。

标题必须是一行：### 幻灯片步骤
接着 GFM 表，列名就是 step、画面、解说。一行一步，一步一句解说。材料用该篇已有的例子表，不要另编数据。多个示例就重复「### 幻灯片步骤」，每张表前写清是示例几。文件里已有这个标题就不要动。

不要动八章标题，不要引入 $$、\(、\Theta、\lg。不要 git，不要改别的 slug。

题目：
- solutions/lingcha-1/<slug>.md
- ...
```

主 agent 等 5 个都回来后：用脚本再数完成数，抽 2 篇看表头和步数是否对得上原文例子，确认没改「## 一、」到「## 四、」和「## 六、」之后。然后把总表这 25 行改成 ✅，指针改成 `done/378`。不主动 commit。

明确不做：代码光标动画、vim 式快照 JSON、Easy / Medium ★≤3 / 基础题库 / 随笔的步骤稿、改 `content/clrs/**`、一次触发连跑多批。

### 验收

播放器：

- `solutions/lingcha-1/jump-game-vi.md` 能翻八章，例子表能逐行走。再走总表第 1 行 Hard。
- 还没有步骤稿的灵茶题不报错，退回例子表或整页。Easy 的灵茶题也有「幻灯片」按钮。基础题库题解没有这个按钮。
- `/clrs/06-heapsort` 有「幻灯片」按钮，能按该章 `##` 翻页，Esc 回长文。章节 markdown 与改前一致。
- ← → 空格 倍速 回到开头、Esc、刷新 `?deck=1` 可用。退出后长文、Mermaid、代码块与改前一致。

每一批步骤稿：

- 本批 slug 都变成 ✅，没有重复文件。
- 抽 2 篇：`### 幻灯片步骤` 在「## 六、」之前；步数与该篇原例子表数据行一致；「## 一、」至「## 四、」未被改写。
- 浏览器打开其中一篇：幻灯片播的是步骤稿里的解说。

## 二、全部 378 题

⬜ 未写步骤稿，✅ 已有 `### 幻灯片步骤`。星是灵神难度分映射的经典度。

| # | 批 | 状态 | 题库 | slug | 题号 | 难度 | 星 | 标题 |
|---|----|------|------|------|------|------|----|------|
| 1 | 1 | ⬜ | lingcha-1 | `maximum-score-of-a-good-subarray` | 1793 | Hard | 5 | 好子数组的最大分数 |
| 2 | 1 | ⬜ | lingcha-1 | `making-a-large-island` | 827 | Hard | 5 | 最大人工岛 |
| 3 | 1 | ⬜ | lingcha-1 | `shortest-path-in-a-grid-with-obstacles-elimination` | 1293 | Hard | 5 | 网格中的最短路径 |
| 4 | 1 | ⬜ | lingcha-1 | `nth-magical-number` | 878 | Hard | 5 | 第 N 个神奇数字 |
| 5 | 1 | ⬜ | lingcha-1 | `count-substrings-that-can-be-rearranged-to-contain-a-string-ii` | 3298 | Hard | 5 | 统计重新排列后包含另一个字符串的子字符串数目 II |
| 6 | 1 | ⬜ | lingcha-1 | `minimum-number-of-increments-on-subarrays-to-form-a-target-array` | 1526 | Hard | 5 | 形成目标数组的子数组最少增加次数 |
| 7 | 1 | ⬜ | lingcha-1 | `parsing-a-boolean-expression` | 1106 | Hard | 5 | 解析布尔表达式 |
| 8 | 1 | ⬜ | lingcha-1 | `design-a-text-editor` | 2296 | Hard | 5 | 设计一个文本编辑器 |
| 9 | 1 | ⬜ | lingcha-2 | `last-substring-in-lexicographical-order` | 1163 | Hard | 5 | 按字典序排在最后的子串 |
| 10 | 1 | ⬜ | lingcha-2 | `longest-happy-prefix` | 1392 | Hard | 5 | 最长快乐前缀 |
| 11 | 1 | ⬜ | lingcha-2 | `minimum-number-of-taps-to-open-to-water-a-garden` | 1326 | Hard | 5 | 灌溉花园的最少水龙头数目 |
| 12 | 1 | ⬜ | lingcha-2 | `maximum-score-words-formed-by-letters` | 1255 | Hard | 5 | 得分最高的单词集合 |
| 13 | 1 | ⬜ | lingcha-2 | `reaching-points` | 780 | Hard | 5 | 到达终点 |
| 14 | 1 | ⬜ | lingcha-2 | `bus-routes` | 815 | Hard | 5 | 公交路线 |
| 15 | 1 | ⬜ | lingcha-2 | `number-of-paths-with-max-score` | 1301 | Hard | 5 | 最大得分的路径数目 |
| 16 | 1 | ⬜ | lingcha-2 | `number-of-ways-to-stay-in-the-same-place-after-some-steps` | 1269 | Hard | 5 | 停在原地的方案数 |
| 17 | 1 | ⬜ | lingcha-2 | `find-the-count-of-monotonic-pairs-i` | 3250 | Hard | 5 | 单调数组对的数目 I |
| 18 | 1 | ⬜ | lingcha-1 | `distinct-echo-substrings` | 1316 | Hard | 4 | 不同的循环子字符串 |
| 19 | 1 | ⬜ | lingcha-1 | `find-xor-sum-of-all-pairs-bitwise-and` | 1835 | Hard | 4 | 所有数对按位与结果的异或和 |
| 20 | 1 | ⬜ | lingcha-1 | `max-chunks-to-make-sorted-ii` | 768 | Hard | 4 | 最多能完成排序的块 II |
| 21 | 1 | ⬜ | lingcha-1 | `minimum-deletions-to-make-array-divisible` | 2344 | Hard | 4 | 使数组可以被整除的最少删除次数 |
| 22 | 1 | ⬜ | lingcha-1 | `find-in-mountain-array` | 1095 | Hard | 4 | 山脉数组中查找目标值 |
| 23 | 1 | ⬜ | lingcha-1 | `reducing-dishes` | 1402 | Hard | 4 | 做菜顺序 |
| 24 | 1 | ⬜ | lingcha-1 | `largest-multiple-of-three` | 1363 | Hard | 4 | 形成三的最大倍数 |
| 25 | 1 | ⬜ | lingcha-1 | `count-subarrays-with-score-less-than-k` | 2302 | Hard | 4 | 统计得分小于 K 的子数组数目 |
| 26 | 2 | ⬜ | lingcha-1 | `vertical-order-traversal-of-a-binary-tree` | 987 | Hard | 4 | 二叉树的垂序遍历 |
| 27 | 2 | ⬜ | lingcha-1 | `recover-a-tree-from-preorder-traversal` | 1028 | Hard | 4 | 从先序遍历还原二叉树 |
| 28 | 2 | ⬜ | lingcha-1 | `frog-position-after-t-seconds` | 1377 | Hard | 4 | T 秒后青蛙的位置 |
| 29 | 2 | ⬜ | lingcha-1 | `unique-paths-iii` | 980 | Hard | 4 | 不同路径 III |
| 30 | 2 | ⬜ | lingcha-1 | `minimum-falling-path-sum-ii` | 1289 | Hard | 4 | 下降路径最小和 II |
| 31 | 2 | ⬜ | lingcha-1 | `minimum-insertion-steps-to-make-a-string-palindrome` | 1312 | Hard | 4 | 让字符串成为回文串的最少插入次数 |
| 32 | 2 | ⬜ | lingcha-1 | `stone-game-iv` | 1510 | Hard | 4 | 石子游戏 IV |
| 33 | 2 | ⬜ | lingcha-1 | `maximum-score-of-spliced-array` | 2321 | Hard | 4 | 拼接数组的最大分数 |
| 34 | 2 | ⬜ | lingcha-1 | `max-dot-product-of-two-subsequences` | 1458 | Hard | 4 | 两个子序列的最大点积 |
| 35 | 2 | ⬜ | lingcha-1 | `sum-of-prefix-scores-of-strings` | 2416 | Hard | 4 | 字符串的前缀分数和 |
| 36 | 2 | ⬜ | lingcha-1 | `maximum-spending-after-buying-items` | 2931 | Hard | 4 | 购买物品的最大开销 |
| 37 | 2 | ⬜ | lingcha-1 | `minimum-number-of-k-consecutive-bit-flips` | 995 | Hard | 4 | K 连续位的最小翻转次数 |
| 38 | 2 | ⬜ | lingcha-2 | `create-maximum-number` | 321 | Hard | 4 | 拼接最大数 |
| 39 | 2 | ⬜ | lingcha-2 | `jump-game-v` | 1340 | Hard | 4 | 跳跃游戏 V |
| 40 | 2 | ⬜ | lingcha-2 | `find-subarray-with-bitwise-or-closest-to-k` | 3171 | Hard | 4 | 找到按位或最接近 K 的子数组 |
| 41 | 2 | ⬜ | lingcha-2 | `consecutive-numbers-sum` | 829 | Hard | 4 | 连续整数求和 |
| 42 | 2 | ⬜ | lingcha-2 | `longest-increasing-path-in-a-matrix` | 329 | Hard | 4 | 矩阵中的最长递增路径 |
| 43 | 2 | ⬜ | lingcha-2 | `find-minimum-in-rotated-sorted-array-ii` | 154 | Hard | 4 | 寻找旋转排序数组中的最小值 II |
| 44 | 2 | ⬜ | lingcha-2 | `split-array-largest-sum` | 410 | Hard | 4 | 分割数组的最大值 |
| 45 | 2 | ⬜ | lingcha-2 | `first-missing-positive` | 41 | Hard | 4 | 缺失的第一个正数 |
| 46 | 2 | ⬜ | lingcha-2 | `text-justification` | 68 | Hard | 4 | 文本左右对齐 |
| 47 | 2 | ⬜ | lingcha-2 | `remove-invalid-parentheses` | 301 | Hard | 4 | 删除无效的括号 |
| 48 | 2 | ⬜ | lingcha-2 | `lfu-cache` | 460 | Hard | 4 | LFU 缓存 |
| 49 | 2 | ⬜ | lingcha-2 | `word-ladder` | 127 | Hard | 4 | 单词接龙 |
| 50 | 2 | ⬜ | lingcha-2 | `jump-game-iv` | 1345 | Hard | 4 | 跳跃游戏 IV |
| 51 | 3 | ⬜ | lingcha-2 | `longest-valid-parentheses` | 32 | Hard | 4 | 最长有效括号 |
| 52 | 3 | ⬜ | lingcha-2 | `minimum-number-of-flips-to-convert-binary-matrix-to-zero-matrix` | 1284 | Hard | 4 | 转化为全零矩阵的最少反转次数 |
| 53 | 3 | ⬜ | lingcha-2 | `word-break-ii` | 140 | Hard | 4 | 单词拆分 II |
| 54 | 3 | ⬜ | lingcha-2 | `word-search-ii` | 212 | Hard | 4 | 单词搜索 II |
| 55 | 3 | ⬜ | lingcha-2 | `basic-calculator` | 224 | Hard | 4 | 基本计算器 |
| 56 | 3 | ⬜ | lingcha-2 | `regular-expression-matching` | 10 | Hard | 4 | 正则表达式匹配 |
| 57 | 3 | ⬜ | lingcha-2 | `wildcard-matching` | 44 | Hard | 4 | 通配符匹配 |
| 58 | 3 | ⬜ | lingcha-2 | `palindrome-partitioning-ii` | 132 | Hard | 4 | 分割回文串 II |
| 59 | 3 | ⬜ | lingcha-1 | `remove-boxes` | 546 | Hard | 2 | 移除盒子 |
| 60 | 3 | ⬜ | lingcha-1 | `maximum-points-activated-with-one-addition` | 3873 | Hard | 2 | 添加一个点后可激活的最大点数 |
| 61 | 3 | ⬜ | lingcha-1 | `substring-xor-queries` | 2564 | Medium | 5 | 子字符串异或查询 |
| 62 | 3 | ⬜ | lingcha-1 | `longest-almost-palindromic-substring` | 3844 | Medium | 5 | 最长的准回文子字符串 |
| 63 | 3 | ⬜ | lingcha-1 | `path-with-minimum-effort` | 1631 | Medium | 5 | 最小体力消耗路径 |
| 64 | 3 | ⬜ | lingcha-1 | `count-cells-in-overlapping-horizontal-and-vertical-substrings` | 3529 | Medium | 5 | 统计水平子串和垂直子串重叠格子的数目 |
| 65 | 3 | ⬜ | lingcha-1 | `shortest-subarray-with-or-at-least-k-ii` | 3097 | Medium | 5 | 或值至少为 K 的最短子数组 II |
| 66 | 3 | ⬜ | lingcha-1 | `minimum-number-of-operations-to-make-all-array-elements-equal-to-1` | 2654 | Medium | 5 | 使数组所有元素变成 1 的最少操作次数 |
| 67 | 3 | ⬜ | lingcha-1 | `snakes-and-ladders` | 909 | Medium | 5 | 蛇梯棋 |
| 68 | 3 | ⬜ | lingcha-1 | `minimum-number-of-seconds-to-make-mountain-height-zero` | 3296 | Medium | 5 | 移山所需的最少秒数 |
| 69 | 3 | ⬜ | lingcha-1 | `minimized-maximum-of-products-distributed-to-any-store` | 2064 | Medium | 5 | 分配给商店的最多商品的最小值 |
| 70 | 3 | ⬜ | lingcha-1 | `ugly-number-iii` | 1201 | Medium | 5 | 丑数 III |
| 71 | 3 | ⬜ | lingcha-1 | `implement-router` | 3508 | Medium | 5 | 设计路由器 |
| 72 | 3 | ⬜ | lingcha-1 | `two-best-non-overlapping-events` | 2054 | Medium | 5 | 两个最好的不重叠活动 |
| 73 | 3 | ⬜ | lingcha-1 | `maximize-the-profit-as-the-salesman` | 2830 | Medium | 5 | 销售利润最大化 |
| 74 | 3 | ⬜ | lingcha-1 | `zero-array-transformation-iii` | 3362 | Medium | 5 | 零数组变换 III |
| 75 | 3 | ⬜ | lingcha-1 | `fair-distribution-of-cookies` | 2305 | Medium | 5 | 公平分发饼干 |
| 76 | 4 | ⬜ | lingcha-1 | `jump-game-vii` | 1871 | Medium | 5 | 跳跃游戏 VII |
| 77 | 4 | ⬜ | lingcha-1 | `largest-sum-of-averages` | 813 | Medium | 5 | 最大平均值和的分组 |
| 78 | 4 | ⬜ | lingcha-1 | `maximum-score-after-applying-operations-on-a-tree` | 2925 | Medium | 5 | 在树上执行操作以后得到的最大分数 |
| 79 | 4 | ⬜ | lingcha-1 | `jump-game-vi` | 1696 | Medium | 5 | 跳跃游戏 VI |
| 80 | 4 | ⬜ | lingcha-1 | `pyramid-transition-matrix` | 756 | Medium | 5 | 金字塔转换矩阵 |
| 81 | 4 | ⬜ | lingcha-1 | `special-permutations` | 2741 | Medium | 5 | 特别的排列 |
| 82 | 4 | ⬜ | lingcha-1 | `best-team-with-no-conflicts` | 1626 | Medium | 5 | 无矛盾的最佳球队 |
| 83 | 4 | ⬜ | lingcha-1 | `beautiful-towers-ii` | 2866 | Medium | 5 | 美丽塔 II |
| 84 | 4 | ⬜ | lingcha-1 | `maximum-number-that-sum-of-the-prices-is-less-than-or-equal-to-k` | 3007 | Medium | 5 | 价值和小于等于 K 的最大数字 |
| 85 | 4 | ⬜ | lingcha-1 | `minimum-increments-to-equalize-leaf-paths` | 3593 | Medium | 5 | 使叶子路径成本相等的最小增量 |
| 86 | 4 | ⬜ | lingcha-1 | `find-latest-group-of-size-m` | 1562 | Medium | 5 | 查找大小为 M 的最新分组 |
| 87 | 4 | ⬜ | lingcha-1 | `furthest-building-you-can-reach` | 1642 | Medium | 5 | 可以到达的最远建筑 |
| 88 | 4 | ⬜ | lingcha-1 | `maximum-xor-of-two-numbers-in-an-array` | 421 | Medium | 5 | 数组中两个数的最大异或值 |
| 89 | 4 | ⬜ | lingcha-1 | `longest-palindromic-subsequence-after-at-most-k-operations` | 3472 | Medium | 5 | 至多 K 次操作后的最长回文子序列 |
| 90 | 4 | ⬜ | lingcha-1 | `most-stones-removed-with-same-row-or-column` | 947 | Medium | 5 | 移除最多的同行或同列石头 |
| 91 | 4 | ⬜ | lingcha-1 | `k-th-smallest-prime-fraction` | 786 | Medium | 5 | 第 K 个最小的质数分数 |
| 92 | 4 | ⬜ | lingcha-1 | `minimum-sum-after-divisible-sum-deletions` | 3654 | Medium | 5 | 删除可整除和后的最小数组和 |
| 93 | 4 | ⬜ | lingcha-1 | `count-the-number-of-substrings-with-dominant-ones` | 3234 | Medium | 5 | 统计 1 显著的字符串的数量 |
| 94 | 4 | ⬜ | lingcha-1 | `minimum-moves-to-clean-the-classroom` | 3568 | Medium | 5 | 清理教室的最少移动 |
| 95 | 4 | ⬜ | lingcha-1 | `maximum-product-of-two-integers-with-no-common-bits` | 3670 | Medium | 5 | 没有公共位的整数最大乘积 |
| 96 | 4 | ⬜ | lingcha-1 | `fruits-into-baskets-iii` | 3479 | Medium | 5 | 水果成篮 III |
| 97 | 4 | ⬜ | lingcha-2 | `min-cost-to-connect-all-points` | 1584 | Medium | 5 | 连接所有点的最小费用 |
| 98 | 4 | ⬜ | lingcha-2 | `longest-well-performing-interval` | 1124 | Medium | 5 | 表现良好的最长时间段 |
| 99 | 4 | ⬜ | lingcha-2 | `open-the-lock` | 752 | Medium | 5 | 打开转盘锁 |
| 100 | 4 | ⬜ | lingcha-2 | `cheapest-flights-within-k-stops` | 787 | Medium | 5 | K 站中转内最便宜的航班 |
| 101 | 5 | ⬜ | lingcha-2 | `largest-submatrix-with-rearrangements` | 1727 | Medium | 5 | 重新排列后的最大子矩阵 |
| 102 | 5 | ⬜ | lingcha-2 | `find-the-safest-path-in-a-grid` | 2812 | Medium | 5 | 找出最安全路径 |
| 103 | 5 | ⬜ | lingcha-2 | `disconnect-path-in-a-binary-matrix-by-at-most-one-flip` | 2556 | Medium | 5 | 二进制矩阵中翻转最多一次使路径不连通 |
| 104 | 5 | ⬜ | lingcha-2 | `grid-teleportation-traversal` | 3552 | Medium | 5 | 网格传送门旅游 |
| 105 | 5 | ⬜ | lingcha-2 | `repeated-string-match` | 686 | Medium | 5 | 重复叠加字符串匹配 |
| 106 | 5 | ⬜ | lingcha-2 | `count-beautiful-splits-in-an-array` | 3388 | Medium | 5 | 统计数组中的美丽分割 |
| 107 | 5 | ⬜ | lingcha-2 | `maximum-number-of-removable-characters` | 1898 | Medium | 5 | 可移除字符的最大数目 |
| 108 | 5 | ⬜ | lingcha-2 | `minimum-time-to-repair-cars` | 2594 | Medium | 5 | 修车的最少时间 |
| 109 | 5 | ⬜ | lingcha-2 | `maximum-value-at-a-given-index-in-a-bounded-array` | 1802 | Medium | 5 | 有界数组中指定下标处的最大值 |
| 110 | 5 | ⬜ | lingcha-2 | `minimum-absolute-sum-difference` | 1818 | Medium | 5 | 绝对差值和 |
| 111 | 5 | ⬜ | lingcha-2 | `minimum-operations-to-convert-number` | 2059 | Medium | 5 | 转化数字的最小运算数 |
| 112 | 5 | ⬜ | lingcha-2 | `find-the-city-with-the-smallest-number-of-neighbors-at-a-threshold-distance` | 1334 | Medium | 5 | 阈值距离内邻居最少的城市 |
| 113 | 5 | ⬜ | lingcha-1 | `maximum-width-ramp` | 962 | Medium | 4 | 最大宽度坡 |
| 114 | 5 | ⬜ | lingcha-1 | `number-of-matching-subsequences` | 792 | Medium | 4 | 匹配子序列的单词数 |
| 115 | 5 | ⬜ | lingcha-1 | `online-stock-span` | 901 | Medium | 4 | 股票价格跨度 |
| 116 | 5 | ⬜ | lingcha-1 | `shortest-path-in-binary-matrix` | 1091 | Medium | 4 | 二进制矩阵中的最短路径 |
| 117 | 5 | ⬜ | lingcha-1 | `koko-eating-bananas` | 875 | Medium | 4 | 爱吃香蕉的珂珂 |
| 118 | 5 | ⬜ | lingcha-1 | `remove-k-digits` | 402 | Medium | 4 | 移掉 K 位数字 |
| 119 | 5 | ⬜ | lingcha-1 | `find-the-most-competitive-subsequence` | 1673 | Medium | 4 | 找出最具竞争力的子序列 |
| 120 | 5 | ⬜ | lingcha-1 | `matchsticks-to-square` | 473 | Medium | 4 | 火柴拼正方形 |
| 121 | 5 | ⬜ | lingcha-1 | `number-of-subarrays-with-gcd-equal-to-k` | 2447 | Medium | 4 | 最大公因数等于 K 的子数组数目 |
| 122 | 5 | ⬜ | lingcha-1 | `beautiful-arrangement` | 526 | Medium | 4 | 优美的排列 |
| 123 | 5 | ⬜ | lingcha-1 | `factorial-trailing-zeroes` | 172 | Medium | 4 | 阶乘后的零 |
| 124 | 5 | ⬜ | lingcha-1 | `maximum-capacity-within-budget` | 3814 | Medium | 4 | 预算下的最大总容量 |
| 125 | 5 | ⬜ | lingcha-1 | `sum-of-digit-differences-of-all-pairs` | 3153 | Medium | 4 | 所有数对中数位不同之和 |
| 126 | 6 | ⬜ | lingcha-1 | `closest-prime-numbers-in-range` | 2523 | Medium | 4 | 范围内最接近的两个质数 |
| 127 | 6 | ⬜ | lingcha-1 | `count-bowl-subarrays` | 3676 | Medium | 4 | 碗子数组的数目 |
| 128 | 6 | ⬜ | lingcha-1 | `integer-to-roman` | 12 | Medium | 4 | 整数转罗马数字 |
| 129 | 6 | ⬜ | lingcha-1 | `longest-univalue-path` | 687 | Medium | 4 | 最长同值路径 |
| 130 | 6 | ⬜ | lingcha-1 | `minimum-height-trees` | 310 | Medium | 4 | 最小高度树 |
| 131 | 6 | ⬜ | lingcha-1 | `number-of-enclaves` | 1020 | Medium | 4 | 飞地的数量 |
| 132 | 6 | ⬜ | lingcha-1 | `search-a-2d-matrix-ii` | 240 | Medium | 4 | 搜索二维矩阵 II |
| 133 | 6 | ⬜ | lingcha-1 | `count-number-of-nice-subarrays` | 1248 | Medium | 4 | 统计「优美子数组」 |
| 134 | 6 | ⬜ | lingcha-1 | `implement-trie-prefix-tree` | 208 | Medium | 4 | 实现 Trie (前缀树) |
| 135 | 6 | ⬜ | lingcha-1 | `knight-dialer` | 935 | Medium | 4 | 骑士拨号器 |
| 136 | 6 | ⬜ | lingcha-1 | `maximum-number-of-moves-in-a-grid` | 2684 | Medium | 4 | 矩阵中移动的最大次数 |
| 137 | 6 | ⬜ | lingcha-1 | `minimum-time-to-complete-trips` | 2187 | Medium | 4 | 完成旅途的最少时间 |
| 138 | 6 | ⬜ | lingcha-1 | `most-frequent-prime` | 3044 | Medium | 4 | 出现频率最高的质数 |
| 139 | 6 | ⬜ | lingcha-1 | `evaluate-division` | 399 | Medium | 4 | 除法求值 |
| 140 | 6 | ⬜ | lingcha-1 | `letter-tile-possibilities` | 1079 | Medium | 4 | 活字印刷 |
| 141 | 6 | ⬜ | lingcha-1 | `maximum-candies-allocated-to-k-children` | 2226 | Medium | 4 | 每个小孩最多能分到多少糖果 |
| 142 | 6 | ⬜ | lingcha-1 | `nearest-exit-from-entrance-in-maze` | 1926 | Medium | 4 | 迷宫中离入口最近的出口 |
| 143 | 6 | ⬜ | lingcha-1 | `partition-string-into-substrings-with-values-at-most-k` | 2522 | Medium | 4 | 将字符串分割成值不超过 K 的子字符串 |
| 144 | 6 | ⬜ | lingcha-1 | `assign-elements-to-groups-with-constraints` | 3447 | Medium | 4 | 将元素分配给有约束条件的组 |
| 145 | 6 | ⬜ | lingcha-1 | `minimum-operations-to-make-median-of-array-equal-to-k` | 3107 | Medium | 4 | 使数组中位数等于 K 的最少操作数 |
| 146 | 6 | ⬜ | lingcha-1 | `minimum-speed-to-arrive-on-time` | 1870 | Medium | 4 | 准时到达的列车最小时速 |
| 147 | 6 | ⬜ | lingcha-1 | `number-of-closed-islands` | 1254 | Medium | 4 | 统计封闭岛屿的数目 |
| 148 | 6 | ⬜ | lingcha-1 | `number-of-dice-rolls-with-target-sum` | 1155 | Medium | 4 | 掷骰子等于目标和的方法数 |
| 149 | 6 | ⬜ | lingcha-1 | `satisfiability-of-equality-equations` | 990 | Medium | 4 | 等式方程的可满足性 |
| 150 | 6 | ⬜ | lingcha-1 | `as-far-from-land-as-possible` | 1162 | Medium | 4 | 地图分析 |
| 151 | 7 | ⬜ | lingcha-1 | `count-ways-to-group-overlapping-ranges` | 2580 | Medium | 4 | 统计将重叠区间合并成组的方案数 |
| 152 | 7 | ⬜ | lingcha-1 | `maximum-points-inside-the-square` | 3143 | Medium | 4 | 正方形中的最多点数 |
| 153 | 7 | ⬜ | lingcha-1 | `number-of-ways-to-select-buildings` | 2222 | Medium | 4 | 选择建筑的方案数 |
| 154 | 7 | ⬜ | lingcha-1 | `count-sub-islands` | 1905 | Medium | 4 | 统计子岛屿 |
| 155 | 7 | ⬜ | lingcha-1 | `largest-palindromic-number` | 2384 | Medium | 4 | 最大回文数字 |
| 156 | 7 | ⬜ | lingcha-1 | `minimum-path-cost-in-a-grid` | 2304 | Medium | 4 | 网格中的最小路径代价 |
| 157 | 7 | ⬜ | lingcha-1 | `range-frequency-queries` | 2080 | Medium | 4 | 区间内查询数字的频率 |
| 158 | 7 | ⬜ | lingcha-1 | `swap-nodes-in-pairs` | 24 | Medium | 4 | 两两交换链表中的节点 |
| 159 | 7 | ⬜ | lingcha-1 | `check-if-there-is-a-valid-path-in-a-grid` | 1391 | Medium | 4 | 检查网格中是否存在有效路径 |
| 160 | 7 | ⬜ | lingcha-1 | `construct-smallest-number-from-di-string` | 2375 | Medium | 4 | 根据模式串构造最小数字 |
| 161 | 7 | ⬜ | lingcha-1 | `length-of-the-longest-subsequence-that-sums-to-target` | 2915 | Medium | 4 | 和为目标值的最长子序列的长度 |
| 162 | 7 | ⬜ | lingcha-1 | `most-beautiful-item-for-each-query` | 2070 | Medium | 4 | 每一个查询的最大美丽值 |
| 163 | 7 | ⬜ | lingcha-1 | `rotate-list` | 61 | Medium | 4 | 旋转链表 |
| 164 | 7 | ⬜ | lingcha-1 | `advantage-shuffle` | 870 | Medium | 4 | 优势洗牌 |
| 165 | 7 | ⬜ | lingcha-1 | `capacity-to-ship-packages-within-d-days` | 1011 | Medium | 4 | 在 D 天内送达包裹的能力 |
| 166 | 7 | ⬜ | lingcha-1 | `map-of-highest-peak` | 1765 | Medium | 4 | 地图中的最高点 |
| 167 | 7 | ⬜ | lingcha-1 | `maximum-multiplication-score` | 3290 | Medium | 4 | 最高乘法得分 |
| 168 | 7 | ⬜ | lingcha-1 | `partition-list` | 86 | Medium | 4 | 分隔链表 |
| 169 | 7 | ⬜ | lingcha-1 | `count-ways-to-build-good-strings` | 2466 | Medium | 4 | 统计构造好字符串的方案数 |
| 170 | 7 | ⬜ | lingcha-1 | `linked-list-random-node` | 382 | Medium | 4 | 链表随机节点 |
| 171 | 7 | ⬜ | lingcha-1 | `maximize-score-of-numbers-in-ranges` | 3281 | Medium | 4 | 范围内整数的最大得分 |
| 172 | 7 | ⬜ | lingcha-1 | `minimum-operations-to-reduce-an-integer-to-0` | 2571 | Medium | 4 | 将整数减少到零需要的最少操作数 |
| 173 | 7 | ⬜ | lingcha-1 | `remove-duplicates-from-sorted-array-ii` | 80 | Medium | 4 | 删除有序数组中的重复项 II |
| 174 | 7 | ⬜ | lingcha-1 | `shortest-bridge` | 934 | Medium | 4 | 最短的桥 |
| 175 | 7 | ⬜ | lingcha-1 | `adjacent-increasing-subarrays-detection-ii` | 3350 | Medium | 4 | 检测相邻递增子数组 II |
| 176 | 8 | ⬜ | lingcha-1 | `design-add-and-search-words-data-structure` | 211 | Medium | 4 | 添加与搜索单词 - 数据结构设计 |
| 177 | 8 | ⬜ | lingcha-1 | `k-highest-ranked-items-within-a-price-range` | 2146 | Medium | 4 | 价格范围内最高排名的 K 样物品 |
| 178 | 8 | ⬜ | lingcha-1 | `minimum-difference-between-largest-and-smallest-value-in-three-moves` | 1509 | Medium | 4 | 三次操作后最大值与最小值的最小差 |
| 179 | 8 | ⬜ | lingcha-1 | `minimum-number-of-coins-for-fruits` | 2944 | Medium | 4 | 购买水果需要的最少金币数 |
| 180 | 8 | ⬜ | lingcha-1 | `n-ary-tree-level-order-traversal` | 429 | Medium | 4 | N 叉树的层序遍历 |
| 181 | 8 | ⬜ | lingcha-1 | `snapshot-array` | 1146 | Medium | 4 | 快照数组 |
| 182 | 8 | ⬜ | lingcha-1 | `detect-cycles-in-2d-grid` | 1559 | Medium | 4 | 二维网格图中探测环 |
| 183 | 8 | ⬜ | lingcha-1 | `expressive-words` | 809 | Medium | 4 | 情感丰富的文字 |
| 184 | 8 | ⬜ | lingcha-1 | `find-longest-special-substring-that-occurs-thrice-ii` | 2982 | Medium | 4 | 找出出现至少三次的最长特殊子字符串 II |
| 185 | 8 | ⬜ | lingcha-1 | `insert-into-a-binary-search-tree` | 701 | Medium | 4 | 二叉搜索树中的插入操作 |
| 186 | 8 | ⬜ | lingcha-1 | `maximum-number-of-operations-with-the-same-score-ii` | 3040 | Medium | 4 | 相同分数的最大操作数目 II |
| 187 | 8 | ⬜ | lingcha-1 | `minimum-operations-to-make-a-uni-value-grid` | 2033 | Medium | 4 | 获取单值网格的最小操作数 |
| 188 | 8 | ⬜ | lingcha-1 | `range-sum-query-mutable` | 307 | Medium | 4 | 区域和检索 - 数组可修改 |
| 189 | 8 | ⬜ | lingcha-1 | `find-the-integer-added-to-array-ii` | 3132 | Medium | 4 | 找出与数组相加的整数 II |
| 190 | 8 | ⬜ | lingcha-1 | `find-the-maximum-number-of-marked-indices` | 2576 | Medium | 4 | 求出最多标记下标 |
| 191 | 8 | ⬜ | lingcha-1 | `minimum-number-of-arrows-to-burst-balloons` | 452 | Medium | 4 | 用最少数量的箭引爆气球 |
| 192 | 8 | ⬜ | lingcha-1 | `my-calendar-i` | 729 | Medium | 4 | 我的日程安排表 I |
| 193 | 8 | ⬜ | lingcha-1 | `next-greater-node-in-linked-list` | 1019 | Medium | 4 | 链表中的下一个更大节点 |
| 194 | 8 | ⬜ | lingcha-1 | `sorting-three-groups` | 2826 | Medium | 4 | 将三个组排序 |
| 195 | 8 | ⬜ | lingcha-1 | `all-elements-in-two-binary-search-trees` | 1305 | Medium | 4 | 两棵二叉搜索树中的所有元素 |
| 196 | 8 | ⬜ | lingcha-1 | `extra-characters-in-a-string` | 2707 | Medium | 4 | 字符串中的额外字符 |
| 197 | 8 | ⬜ | lingcha-1 | `maximum-length-of-subarray-with-positive-product` | 1567 | Medium | 4 | 乘积为正数的最长子数组长度 |
| 198 | 8 | ⬜ | lingcha-1 | `minimum-adjacent-swaps-to-reach-the-kth-smallest-number` | 1850 | Medium | 4 | 邻位交换的最小次数 |
| 199 | 8 | ⬜ | lingcha-1 | `push-dominoes` | 838 | Medium | 4 | 推多米诺 |
| 200 | 8 | ⬜ | lingcha-1 | `design-memory-allocator` | 2502 | Medium | 4 | 设计内存分配器 |
| 201 | 9 | ⬜ | lingcha-1 | `divide-intervals-into-minimum-number-of-groups` | 2406 | Medium | 4 | 将区间分为最少组数 |
| 202 | 9 | ⬜ | lingcha-1 | `find-the-minimum-and-maximum-number-of-nodes-between-critical-points` | 2058 | Medium | 4 | 找出临界点之间的最小和最大距离 |
| 203 | 9 | ⬜ | lingcha-1 | `k-concatenation-maximum-sum` | 1191 | Medium | 4 | K 次串联后最大子数组之和 |
| 204 | 9 | ⬜ | lingcha-1 | `maximum-beauty-of-an-array-after-applying-operation` | 2779 | Medium | 4 | 数组的最大美丽值 |
| 205 | 9 | ⬜ | lingcha-1 | `insert-greatest-common-divisors-in-linked-list` | 2807 | Medium | 4 | 在链表中插入最大公约数 |
| 206 | 9 | ⬜ | lingcha-1 | `number-of-substrings-containing-all-three-characters` | 1358 | Medium | 4 | 包含所有三种字符的子字符串数目 |
| 207 | 9 | ⬜ | lingcha-1 | `number-of-ways-to-reach-a-position-after-exactly-k-steps` | 2400 | Medium | 4 | 恰好移动 k 步到达某一位置的方法数目 |
| 208 | 9 | ⬜ | lingcha-1 | `sliding-subarray-beauty` | 2653 | Medium | 4 | 滑动子数组的美丽值 |
| 209 | 9 | ⬜ | lingcha-1 | `video-stitching` | 1024 | Medium | 4 | 视频拼接 |
| 210 | 9 | ⬜ | lingcha-1 | `check-if-there-is-a-valid-partition-for-the-array` | 2369 | Medium | 4 | 检查数组是否存在有效划分 |
| 211 | 9 | ⬜ | lingcha-1 | `design-front-middle-back-queue` | 1670 | Medium | 4 | 设计前中后队列 |
| 212 | 9 | ⬜ | lingcha-1 | `double-a-number-represented-as-a-linked-list` | 2816 | Medium | 4 | 翻倍以链表形式表示的数字 |
| 213 | 9 | ⬜ | lingcha-1 | `move-pieces-to-obtain-a-string` | 2337 | Medium | 4 | 移动片段得到字符串 |
| 214 | 9 | ⬜ | lingcha-1 | `removing-minimum-number-of-magic-beans` | 2171 | Medium | 4 | 拿出最少数目的魔法豆 |
| 215 | 9 | ⬜ | lingcha-1 | `delete-nodes-from-linked-list-present-in-array` | 3217 | Medium | 4 | 从链表中移除在数组中存在的节点 |
| 216 | 9 | ⬜ | lingcha-1 | `friends-of-appropriate-ages` | 825 | Medium | 4 | 适龄的朋友 |
| 217 | 9 | ⬜ | lingcha-1 | `maximum-subarray-sum-with-one-deletion` | 1186 | Medium | 4 | 删除一次得到子数组最大和 |
| 218 | 9 | ⬜ | lingcha-1 | `minimum-array-length-after-pair-removals` | 2856 | Medium | 4 | 删除数对后的最小数组长度 |
| 219 | 9 | ⬜ | lingcha-1 | `number-of-sub-arrays-with-odd-sum` | 1524 | Medium | 4 | 和为奇数的子数组数目 |
| 220 | 9 | ⬜ | lingcha-1 | `separate-squares-i` | 3453 | Medium | 4 | 分割正方形 I |
| 221 | 9 | ⬜ | lingcha-1 | `count-number-of-bad-pairs` | 2364 | Medium | 4 | 统计坏数对的数目 |
| 222 | 9 | ⬜ | lingcha-1 | `maximize-the-number-of-target-nodes-after-connecting-trees-i` | 3372 | Medium | 4 | 连接两棵树后最大目标节点数目 I |
| 223 | 9 | ⬜ | lingcha-1 | `maximum-non-negative-product-in-a-matrix` | 1594 | Medium | 4 | 矩阵的最大非负积 |
| 224 | 9 | ⬜ | lingcha-1 | `minimum-number-of-coins-to-be-added` | 2952 | Medium | 4 | 需要添加的硬币的最小数量 |
| 225 | 9 | ⬜ | lingcha-1 | `unique-substrings-in-wraparound-string` | 467 | Medium | 4 | 环绕字符串中唯一的子字符串 |
| 226 | 10 | ⬜ | lingcha-1 | `longest-uncommon-subsequence-ii` | 522 | Medium | 4 | 最长特殊序列 II |
| 227 | 10 | ⬜ | lingcha-1 | `lowest-common-ancestor-of-deepest-leaves` | 1123 | Medium | 4 | 最深叶节点的最近公共祖先 |
| 228 | 10 | ⬜ | lingcha-1 | `maximum-difference-score-in-a-grid` | 3148 | Medium | 4 | 矩阵中的最大得分 |
| 229 | 10 | ⬜ | lingcha-1 | `minimum-number-of-operations-to-sort-a-binary-tree-by-level` | 2471 | Medium | 4 | 逐层排序二叉树所需的最少操作数目 |
| 230 | 10 | ⬜ | lingcha-1 | `count-subarrays-where-max-element-appears-at-least-k-times` | 2962 | Medium | 4 | 统计最大元素出现至少 K 次的子数组 |
| 231 | 10 | ⬜ | lingcha-1 | `identify-the-largest-outlier-in-an-array` | 3371 | Medium | 4 | 识别数组中的最大异常值 |
| 232 | 10 | ⬜ | lingcha-1 | `reorder-routes-to-make-all-paths-lead-to-the-city-zero` | 1466 | Medium | 4 | 重新规划路线 |
| 233 | 10 | ⬜ | lingcha-1 | `3sum-with-multiplicity` | 923 | Medium | 4 | 三数之和的多种可能 |
| 234 | 10 | ⬜ | lingcha-1 | `create-binary-tree-from-descriptions` | 2196 | Medium | 4 | 根据描述创建二叉树 |
| 235 | 10 | ⬜ | lingcha-1 | `query-kth-smallest-trimmed-number` | 2343 | Medium | 4 | 裁剪数字后查询第 K 小的数字 |
| 236 | 10 | ⬜ | lingcha-1 | `count-the-number-of-fair-pairs` | 2563 | Medium | 4 | 统计公平数对的数目 |
| 237 | 10 | ⬜ | lingcha-1 | `linked-list-in-binary-tree` | 1367 | Medium | 4 | 二叉树中的链表 |
| 238 | 10 | ⬜ | lingcha-1 | `minimum-remove-to-make-valid-parentheses` | 1249 | Medium | 4 | 移除无效的括号 |
| 239 | 10 | ⬜ | lingcha-1 | `eat-pizzas` | 3457 | Medium | 4 | 吃披萨 |
| 240 | 10 | ⬜ | lingcha-1 | `find-kth-largest-xor-coordinate-value` | 1738 | Medium | 4 | 找出第 K 大的异或坐标值 |
| 241 | 10 | ⬜ | lingcha-1 | `maximum-product-of-splitted-binary-tree` | 1339 | Medium | 4 | 分裂二叉树的最大乘积 |
| 242 | 10 | ⬜ | lingcha-1 | `cousins-in-binary-tree-ii` | 2641 | Medium | 4 | 二叉树的堂兄弟节点 II |
| 243 | 10 | ⬜ | lingcha-1 | `longest-continuous-subarray-with-absolute-diff-less-than-or-equal-to-limit` | 1438 | Medium | 4 | 绝对差不超过限制的最长连续子数组 |
| 244 | 10 | ⬜ | lingcha-1 | `count-submatrices-with-equal-frequency-of-x-and-y` | 3212 | Medium | 4 | 统计 X 和 Y 频数相等的子矩阵数量 |
| 245 | 10 | ⬜ | lingcha-1 | `count-valid-word-occurrences` | 3926 | Medium | 4 | 有效单词计数 |
| 246 | 10 | ⬜ | lingcha-1 | `minimum-time-to-collect-all-apples-in-a-tree` | 1443 | Medium | 4 | 收集树上所有苹果的最少时间 |
| 247 | 10 | ⬜ | lingcha-1 | `distribute-coins-in-binary-tree` | 979 | Medium | 4 | 在二叉树中分配硬币 |
| 248 | 10 | ⬜ | lingcha-1 | `minimum-discards-to-balance-inventory` | 3679 | Medium | 4 | 使库存平衡的最少丢弃次数 |
| 249 | 10 | ⬜ | lingcha-1 | `subarray-sums-divisible-by-k` | 974 | Medium | 4 | 和可被 K 整除的子数组 |
| 250 | 10 | ⬜ | lingcha-1 | `amount-of-time-for-binary-tree-to-be-infected` | 2385 | Medium | 4 | 感染二叉树需要的总时间 |
| 251 | 11 | ⬜ | lingcha-1 | `find-the-smallest-balanced-index` | 3862 | Medium | 4 | 找出最小平衡下标 |
| 252 | 11 | ⬜ | lingcha-1 | `reorganize-string` | 767 | Medium | 4 | 重构字符串 |
| 253 | 11 | ⬜ | lingcha-1 | `longest-zigzag-path-in-a-binary-tree` | 1372 | Medium | 4 | 二叉树中的最长交错路径 |
| 254 | 11 | ⬜ | lingcha-1 | `number-of-perfect-pairs` | 3649 | Medium | 4 | 完美对的数目 |
| 255 | 11 | ⬜ | lingcha-1 | `reveal-cards-in-increasing-order` | 950 | Medium | 4 | 按递增顺序显示卡牌 |
| 256 | 11 | ⬜ | lingcha-1 | `maximum-product-after-k-increments` | 2233 | Medium | 4 | K 次增加后的最大乘积 |
| 257 | 11 | ⬜ | lingcha-1 | `maximum-rows-covered-by-columns` | 2397 | Medium | 4 | 被列覆盖的最多行数 |
| 258 | 11 | ⬜ | lingcha-1 | `minimum-number-of-swaps-to-make-the-string-balanced` | 1963 | Medium | 4 | 使字符串平衡的最小交换次数 |
| 259 | 11 | ⬜ | lingcha-1 | `the-number-of-the-smallest-unoccupied-chair` | 1942 | Medium | 4 | 最小未被占据椅子的编号 |
| 260 | 11 | ⬜ | lingcha-1 | `zero-array-transformation-iv` | 3489 | Medium | 4 | 零数组变换 IV |
| 261 | 11 | ⬜ | lingcha-1 | `count-the-number-of-beautiful-subarrays` | 2588 | Medium | 4 | 统计美丽子数组数目 |
| 262 | 11 | ⬜ | lingcha-1 | `find-the-minimum-amount-of-time-to-brew-potions` | 3494 | Medium | 4 | 酿造药水需要的最少总时间 |
| 263 | 11 | ⬜ | lingcha-1 | `house-robber-v` | 3840 | Medium | 4 | 打家劫舍 V |
| 264 | 11 | ⬜ | lingcha-1 | `valid-parenthesis-string` | 678 | Medium | 4 | 有效的括号字符串 |
| 265 | 11 | ⬜ | lingcha-1 | `distant-barcodes` | 1054 | Medium | 4 | 距离相等的条形码 |
| 266 | 11 | ⬜ | lingcha-1 | `minimum-cost-path-with-alternating-directions-ii` | 3603 | Medium | 4 | 交替方向的最小路径代价 II |
| 267 | 11 | ⬜ | lingcha-1 | `lexicographically-minimum-string-after-removing-stars` | 3170 | Medium | 4 | 删除星号以后字典序最小的字符串 |
| 268 | 11 | ⬜ | lingcha-1 | `split-array-with-minimum-difference` | 3698 | Medium | 4 | 分割数组得到最小绝对差 |
| 269 | 11 | ⬜ | lingcha-1 | `longest-common-prefix-between-adjacent-strings-after-removals` | 3598 | Medium | 4 | 相邻字符串之间的最长公共前缀 |
| 270 | 11 | ⬜ | lingcha-1 | `sum-of-distances` | 2615 | Medium | 4 | 等值距离和 |
| 271 | 11 | ⬜ | lingcha-1 | `can-make-palindrome-from-substring` | 1177 | Medium | 4 | 构建回文串检测 |
| 272 | 11 | ⬜ | lingcha-1 | `inverse-coin-change` | 3592 | Medium | 4 | 硬币面值还原 |
| 273 | 11 | ⬜ | lingcha-1 | `maximum-number-of-subsequences-after-one-inserting` | 3628 | Medium | 4 | 插入一个字母的最大子序列数 |
| 274 | 11 | ⬜ | lingcha-1 | `best-time-to-buy-and-sell-stock-v` | 3573 | Medium | 4 | 买卖股票的最佳时机 V |
| 275 | 11 | ⬜ | lingcha-1 | `count-distinct-integers-after-removing-zeros` | 3747 | Medium | 4 | 统计移除零后不同整数的数目 |
| 276 | 12 | ⬜ | lingcha-1 | `largest-local-values-in-a-matrix-ii` | 3933 | Medium | 4 | 矩阵中的局部最大值 II |
| 277 | 12 | ⬜ | lingcha-1 | `count-caesar-cipher-pairs` | 3805 | Medium | 4 | 统计凯撒加密对数目 |
| 278 | 12 | ⬜ | lingcha-1 | `design-exam-scores-tracker` | 3709 | Medium | 4 | 设计考试分数记录器 |
| 279 | 12 | ⬜ | lingcha-1 | `minimum-operations-to-make-array-non-decreasing` | 3914 | Medium | 4 | 使数组非递减需要的最小累计值 |
| 280 | 12 | ⬜ | lingcha-1 | `minimum-absolute-distance-between-mirror-pairs` | 3761 | Medium | 4 | 镜像对之间最小绝对距离 |
| 281 | 12 | ⬜ | lingcha-1 | `power-grid-maintenance` | 3607 | Medium | 4 | 电网维护 |
| 282 | 12 | ⬜ | lingcha-1 | `maximum-score-after-binary-swaps` | 3781 | Medium | 4 | 二进制交换后的最大分数 |
| 283 | 12 | ⬜ | lingcha-2 | `maximum-binary-tree` | 654 | Medium | 4 | 最大二叉树 |
| 284 | 12 | ⬜ | lingcha-2 | `maximum-length-of-repeated-subarray` | 718 | Medium | 4 | 最长重复子数组 |
| 285 | 12 | ⬜ | lingcha-2 | `network-delay-time` | 743 | Medium | 4 | 网络延迟时间 |
| 286 | 12 | ⬜ | lingcha-2 | `surrounded-regions` | 130 | Medium | 4 | 被围绕的区域 |
| 287 | 12 | ⬜ | lingcha-2 | `car-fleet` | 853 | Medium | 4 | 车队 |
| 288 | 12 | ⬜ | lingcha-2 | `is-graph-bipartite` | 785 | Medium | 4 | 判断二分图 |
| 289 | 12 | ⬜ | lingcha-2 | `pacific-atlantic-water-flow` | 417 | Medium | 4 | 太平洋大西洋水流问题 |
| 290 | 12 | ⬜ | lingcha-2 | `product-of-array-except-self` | 238 | Medium | 4 | 除了自身以外数组的乘积 |
| 291 | 12 | ⬜ | lingcha-2 | `repeated-dna-sequences` | 187 | Medium | 4 | 重复的 DNA 序列 |
| 292 | 12 | ⬜ | lingcha-2 | `01-matrix` | 542 | Medium | 4 | 01 矩阵 |
| 293 | 12 | ⬜ | lingcha-2 | `insert-delete-getrandom-o1` | 380 | Medium | 4 | O(1) 时间插入、删除和获取随机元素 |
| 294 | 12 | ⬜ | lingcha-2 | `maximum-number-of-occurrences-of-a-substring` | 1297 | Medium | 4 | 子串的最大出现次数 |
| 295 | 12 | ⬜ | lingcha-2 | `minimum-cost-tree-from-leaf-values` | 1130 | Medium | 4 | 叶值的最小代价生成树 |
| 296 | 12 | ⬜ | lingcha-2 | `number-of-operations-to-make-network-connected` | 1319 | Medium | 4 | 连通网络的操作次数 |
| 297 | 12 | ⬜ | lingcha-2 | `search-a-2d-matrix` | 74 | Medium | 4 | 搜索二维矩阵 |
| 298 | 12 | ⬜ | lingcha-2 | `count-square-submatrices-with-all-ones` | 1277 | Medium | 4 | 统计全为 1 的正方形子矩阵 |
| 299 | 12 | ⬜ | lingcha-2 | `find-the-duplicate-number` | 287 | Medium | 4 | 寻找重复数 |
| 300 | 12 | ⬜ | lingcha-2 | `lexicographically-smallest-string-after-applying-operations` | 1625 | Medium | 4 | 执行操作后字典序最小的字符串 |
| 301 | 13 | ⬜ | lingcha-2 | `max-area-of-island` | 695 | Medium | 4 | 岛屿的最大面积 |
| 302 | 13 | ⬜ | lingcha-2 | `path-with-maximum-probability` | 1514 | Medium | 4 | 概率最大的路径 |
| 303 | 13 | ⬜ | lingcha-2 | `search-in-rotated-sorted-array-ii` | 81 | Medium | 4 | 搜索旋转排序数组 II |
| 304 | 13 | ⬜ | lingcha-2 | `string-to-integer-atoi` | 8 | Medium | 4 | 字符串转换整数 (atoi) |
| 305 | 13 | ⬜ | lingcha-2 | `all-nodes-distance-k-in-binary-tree` | 863 | Medium | 4 | 二叉树中所有距离为 K 的结点 |
| 306 | 13 | ⬜ | lingcha-2 | `basic-calculator-ii` | 227 | Medium | 4 | 基本计算器 II |
| 307 | 13 | ⬜ | lingcha-2 | `count-submatrices-with-all-ones` | 1504 | Medium | 4 | 统计全 1 子矩形 |
| 308 | 13 | ⬜ | lingcha-2 | `largest-merge-of-two-strings` | 1754 | Medium | 4 | 构造字典序最大的合并字符串 |
| 309 | 13 | ⬜ | lingcha-2 | `rotting-oranges` | 994 | Medium | 4 | 腐烂的橘子 |
| 310 | 13 | ⬜ | lingcha-2 | `construct-binary-tree-from-preorder-and-postorder-traversal` | 889 | Medium | 4 | 根据前序和后序遍历构造二叉树 |
| 311 | 13 | ⬜ | lingcha-2 | `form-array-by-concatenating-subarrays-of-another-array` | 1764 | Medium | 4 | 通过连接另一个数组的子数组得到一个数组 |
| 312 | 13 | ⬜ | lingcha-2 | `group-anagrams` | 49 | Medium | 4 | 字母异位词分组 |
| 313 | 13 | ⬜ | lingcha-2 | `h-index-ii` | 275 | Medium | 4 | H 指数 II |
| 314 | 13 | ⬜ | lingcha-2 | `minesweeper` | 529 | Medium | 4 | 扫雷游戏 |
| 315 | 13 | ⬜ | lingcha-2 | `task-scheduler` | 621 | Medium | 4 | 任务调度器 |
| 316 | 13 | ⬜ | lingcha-2 | `accounts-merge` | 721 | Medium | 4 | 账户合并 |
| 317 | 13 | ⬜ | lingcha-2 | `find-k-pairs-with-smallest-sums` | 373 | Medium | 4 | 查找和最小的 K 对数字 |
| 318 | 13 | ⬜ | lingcha-2 | `k-divisible-elements-subarrays` | 2261 | Medium | 4 | 含最多 K 个可整除元素的子数组 |
| 319 | 13 | ⬜ | lingcha-2 | `minimum-sideway-jumps` | 1824 | Medium | 4 | 最少侧跳次数 |
| 320 | 13 | ⬜ | lingcha-2 | `find-a-safe-walk-through-a-grid` | 3286 | Medium | 4 | 穿越网格图的安全路径 |
| 321 | 13 | ⬜ | lingcha-2 | `heaters` | 475 | Medium | 4 | 供暖器 |
| 322 | 13 | ⬜ | lingcha-2 | `shortest-string-that-contains-three-strings` | 2800 | Medium | 4 | 包含三个字符串的最短字符串 |
| 323 | 13 | ⬜ | lingcha-2 | `shortest-and-lexicographically-smallest-beautiful-string` | 2904 | Medium | 4 | 最短且字典序最小的美丽子字符串 |
| 324 | 13 | ⬜ | lingcha-2 | `single-element-in-a-sorted-array` | 540 | Medium | 4 | 有序数组中的单一元素 |
| 325 | 13 | ⬜ | lingcha-2 | `find-k-closest-elements` | 658 | Medium | 4 | 找到 K 个最接近的元素 |
| 326 | 14 | ⬜ | lingcha-2 | `shortest-uncommon-substring-in-an-array` | 3076 | Medium | 4 | 数组中的最短非公共子字符串 |
| 327 | 14 | ⬜ | lingcha-2 | `peak-index-in-a-mountain-array` | 852 | Medium | 4 | 山脉数组的峰顶索引 |
| 328 | 14 | ⬜ | lingcha-2 | `minimum-genetic-mutation` | 433 | Medium | 4 | 最小基因变化 |
| 329 | 14 | ⬜ | lingcha-2 | `range-sum-of-sorted-subarray-sums` | 1508 | Medium | 4 | 子数组和排序后的区间和 |
| 330 | 14 | ⬜ | lingcha-2 | `find-a-peak-element-ii` | 1901 | Medium | 4 | 寻找峰值 II |
| 331 | 14 | ⬜ | lingcha-2 | `find-the-lexicographically-largest-string-from-the-box-i` | 3403 | Medium | 4 | 从盒子中找出字典序最大的字符串 I |
| 332 | 14 | ⬜ | lingcha-2 | `validate-binary-tree-nodes` | 1361 | Medium | 4 | 验证二叉树 |
| 333 | 14 | ⬜ | lingcha-2 | `count-unreachable-pairs-of-nodes-in-an-undirected-graph` | 2316 | Medium | 4 | 统计无向图中无法互相到达点对数 |
| 334 | 14 | ⬜ | lingcha-2 | `lexicographically-smallest-string-after-reverse` | 3722 | Medium | 4 | 反转后字典序最小的字符串 |
| 335 | 14 | ⬜ | lingcha-2 | `get-watched-videos-by-your-friends` | 1311 | Medium | 4 | 获取你好友已观看的视频 |
| 336 | 14 | ⬜ | lingcha-2 | `count-the-number-of-houses-at-a-certain-distance-i` | 3015 | Medium | 4 | 按距离统计房屋对数目 I |
| 337 | 14 | ⬜ | lingcha-2 | `find-all-possible-recipes-from-given-supplies` | 2115 | Medium | 4 | 从给定原材料中找到所有可以做出的菜 |
| 338 | 14 | ⬜ | lingcha-2 | `minimum-score-of-a-path-between-two-cities` | 2492 | Medium | 4 | 两个城市间路径的最小分数 |
| 339 | 14 | ⬜ | lingcha-2 | `course-schedule-iv` | 1462 | Medium | 4 | 课程表 IV |
| 340 | 14 | ⬜ | lingcha-2 | `remove-methods-from-project` | 3310 | Medium | 4 | 移除可疑的方法 |
| 341 | 14 | ⬜ | lingcha-2 | `flower-planting-with-no-adjacent` | 1042 | Medium | 4 | 不邻接植花 |
| 342 | 14 | ⬜ | lingcha-2 | `interleaving-string` | 97 | Medium | 4 | 交错字符串 |
| 343 | 14 | ⬜ | lingcha-2 | `find-minimum-time-to-reach-last-room-i` | 3341 | Medium | 4 | 到达最后一个房间的最少时间 I |
| 344 | 14 | ⬜ | lingcha-2 | `increasing-triplet-subsequence` | 334 | Medium | 4 | 递增的三元子序列 |
| 345 | 14 | ⬜ | lingcha-2 | `minimum-time-to-visit-disappearing-nodes` | 3112 | Medium | 4 | 访问消失节点的最少时间 |
| 346 | 14 | ⬜ | lingcha-2 | `wiggle-subsequence` | 376 | Medium | 4 | 摆动序列 |
| 347 | 14 | ⬜ | lingcha-2 | `count-the-number-of-complete-components` | 2685 | Medium | 4 | 统计完全连通分量的数量 |
| 348 | 14 | ⬜ | lingcha-2 | `integer-replacement` | 397 | Medium | 4 | 整数替换 |
| 349 | 14 | ⬜ | lingcha-2 | `can-i-win` | 464 | Medium | 4 | 我能赢吗 |
| 350 | 14 | ⬜ | lingcha-2 | `shortest-path-with-alternating-colors` | 1129 | Medium | 4 | 颜色交替的最短路径 |
| 351 | 15 | ⬜ | lingcha-2 | `loud-and-rich` | 851 | Medium | 4 | 喧闹和富有 |
| 352 | 15 | ⬜ | lingcha-2 | `predict-the-winner` | 486 | Medium | 4 | 预测赢家 |
| 353 | 15 | ⬜ | lingcha-2 | `all-ancestors-of-a-node-in-a-directed-acyclic-graph` | 2192 | Medium | 4 | 有向无环图中一个节点的所有祖先 |
| 354 | 15 | ⬜ | lingcha-2 | `out-of-boundary-paths` | 576 | Medium | 4 | 出界的路径数 |
| 355 | 15 | ⬜ | lingcha-2 | `maximize-amount-after-two-days-of-conversions` | 3387 | Medium | 4 | 两天自由外汇交易后的最大货币数 |
| 356 | 15 | ⬜ | lingcha-2 | `shopping-offers` | 638 | Medium | 4 | 大礼包 |
| 357 | 15 | ⬜ | lingcha-2 | `number-of-longest-increasing-subsequence` | 673 | Medium | 4 | 最长递增子序列的个数 |
| 358 | 15 | ⬜ | lingcha-2 | `possible-bipartition` | 886 | Medium | 4 | 可能的二分法 |
| 359 | 15 | ⬜ | lingcha-2 | `knight-probability-in-chessboard` | 688 | Medium | 4 | 骑士在棋盘上的概率 |
| 360 | 15 | ⬜ | lingcha-2 | `minimum-number-of-operations-to-make-x-and-y-equal` | 2998 | Medium | 4 | 使 X 和 Y 相等的最少操作次数 |
| 361 | 15 | ⬜ | lingcha-2 | `partition-to-k-equal-sum-subsets` | 698 | Medium | 4 | 划分为k个相等的子集 |
| 362 | 15 | ⬜ | lingcha-2 | `minimum-ascii-delete-sum-for-two-strings` | 712 | Medium | 4 | 两个字符串的最小 ASCII 删除和 |
| 363 | 15 | ⬜ | lingcha-2 | `delete-and-earn` | 740 | Medium | 4 | 删除并获得点数 |
| 364 | 15 | ⬜ | lingcha-2 | `rotated-digits` | 788 | Medium | 4 | 旋转数字 |
| 365 | 15 | ⬜ | lingcha-2 | `domino-and-tromino-tiling` | 790 | Medium | 4 | 多米诺和托米诺平铺 |
| 366 | 15 | ⬜ | lingcha-2 | `flip-string-to-monotone-increasing` | 926 | Medium | 4 | 将字符串翻转到单调递增 |
| 367 | 15 | ⬜ | lingcha-2 | `closest-dessert-cost` | 1774 | Medium | 4 | 最接近目标价格的甜点成本 |
| 368 | 15 | ⬜ | lingcha-2 | `egg-drop-with-2-eggs-and-n-floors` | 1884 | Medium | 4 | 鸡蛋掉落-两枚鸡蛋 |
| 369 | 15 | ⬜ | lingcha-2 | `maximum-compatibility-score-sum` | 1947 | Medium | 4 | 最大兼容性评分和 |
| 370 | 15 | ⬜ | lingcha-2 | `number-of-people-aware-of-a-secret` | 2327 | Medium | 4 | 知道秘密的人数 |
| 371 | 15 | ⬜ | lingcha-2 | `the-number-of-beautiful-subsets` | 2597 | Medium | 4 | 美丽子集的数目 |
| 372 | 15 | ⬜ | lingcha-2 | `maximum-number-of-jumps-to-reach-the-last-index` | 2770 | Medium | 4 | 达到末尾下标所需的最大跳跃次数 |
| 373 | 15 | ⬜ | lingcha-2 | `minimum-moves-to-spread-stones-over-grid` | 2850 | Medium | 4 | 将石头分散到网格图的最少移动次数 |
| 374 | 15 | ⬜ | lingcha-2 | `apply-operations-to-make-two-strings-equal` | 2896 | Medium | 4 | 执行操作使两个字符串相等 |
| 375 | 15 | ⬜ | lingcha-2 | `minimum-cost-for-cutting-cake-i` | 3218 | Medium | 4 | 切蛋糕的最小总开销 I |
| 376 | 16 | ⬜ | lingcha-2 | `find-the-maximum-factor-score-of-array` | 3334 | Medium | 4 | 数组的最大因子得分 |
| 377 | 16 | ⬜ | lingcha-2 | `minimum-time-to-break-locks-i` | 3376 | Medium | 4 | 破解锁的最少时间 I |
| 378 | 16 | ⬜ | lingcha-2 | `count-number-of-ways-to-place-houses` | 2320 | Medium | 4 | 统计放置房子的方式数 |

## 三、复核脚本

开工前跑一遍。`todo` 的前 25 个应与总表里第一个 ⬜ 起的 25 行一致，否则先改总表。

```bash
python3 - << 'PY'
import json
from pathlib import Path
root = Path("/Users/zy/ai_web_page/algorithm_pratices_web")
rows = []
for bid in ("lingcha-1", "lingcha-2"):
    for p in json.loads((root/f"src/data/banks/{bid}.json").read_text())["problems"]:
        if p["difficulty"] == "Hard" or (p["difficulty"] == "Medium" and p["stars"] >= 4):
            text = (root/f"solutions/{bid}/{p['slug']}.md").read_text(encoding="utf-8")
            rows.append((0 if p["difficulty"]=="Hard" else 1, -p["stars"], 0 if bid=="lingcha-1" else 1, p["order"], bid, p["slug"], p["number"], "DONE" if "### 幻灯片步骤" in text else "todo"))
rows.sort()
todo = [r for r in rows if r[-1]=="todo"]
print("selected", len(rows), "done", len(rows)-len(todo), "todo", len(todo))
chunk = todo[:25]
print("this batch", len(chunk))
for i, r in enumerate(chunk):
    print(f"{'ABCDE'[i//5]} {r[4]}/{r[5]} #{r[6]}")
PY
```
