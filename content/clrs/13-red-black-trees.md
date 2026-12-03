# 第十三章：红黑树（Red-Black Trees）

把 `1, 2, 3, 4, 5` 依次插入普通二叉搜索树，每次都走右边。键仍然有序，查找 5 却要走完整条链。**红黑树不要求两边一样高**；它给每个节点加一位颜色，既让树高有最坏上界，又让一次更新只需常数次旋转。难点不在记住颜色，而在每做完一次局部调整后说明：中序次序没变，各条路径上的黑节点数也对得上。

阅读路线：**13.1 红黑性质**（第 331–335 页）→ **13.2 旋转**（335–337 页）→ **13.3 插入**（338–346 页）→ **13.4 删除**（346–355 页）；思考题与章末注记在第 355–359 页。`lg` 以 2 为底。贯穿图、推演与程序的建树顺序是 `11, 2, 14, 1, 7, 15, 5, 8, 4`：先停在 8，观察高度；最后插入 4，再在同一棵树上删除。

[播放删除修复动画：看 4 如何经过两次旋转上升（图 13-D）](#rb-delete-repair) · [直接看录屏（MP4）](media/13-delete-repair.mp4)

---

## 13.1 红黑性质：限制的是哪些路径？

和第 12 章一样，内部节点存键、左右孩子和父指针。不同的是：把每个空孩子看成一片**外部叶子 NIL**。例如，只有根 11 时，它不是这里说的「叶子」；它有两个不存键的 NIL 孩子。空树的根也是 NIL。以下 n 只计存键的内部节点。

### 五条性质

一棵红黑树首先是 BST，还要满足：

1. 每个节点要么是红色，要么是黑色。
2. **根是黑色**。
3. 每个叶子（NIL 哨兵）是黑色。
4. **红节点的两个孩子必须是黑色**（即不能有两个连续的红节点）。
5. **从任一节点到其所有后代叶子的简单路径，包含相同数目的黑色节点**。

实现不必为每个空孩子分配对象：每棵树只用一个黑哨兵 `T.nil`，根的父指针、所有空孩子都指向它。数路径时仍把每个叶位分开看，**不能以为一个共享对象有一个对所有叶位都正确的父亲**。删除时会给哨兵临时写入当前叶位的父亲。

### 黑高：终点计入，起点不计

从 x 到任一后代 NIL 的路径，**不含 x，含末尾 NIL**，数出其中的黑节点，叫作 `bh(x)`。性质 5 使这个值与选哪条路径无关；起点就是 NIL 时没有下一步，`bh(T.nil) = 0`。高度 `h(x)` 则数从 x 到最远 NIL 的**边数**。按本章口径，单个黑根的 `bh` 和 `h` 都是 1；空树两者都是 0。

![以 11 为黑根，长路经 2、7、5 到 NIL，短路经 14 到 NIL；两路都恰含两个黑节点](/clrs/figures/13-black-height.svg)

*图 13-A　插入前八个键之后。B = 黑，R = 红；图里只展开两个要比较的 NIL，其余空孩子同样是黑叶。*

短路 `11 → 14B → NIL` 长 2，黑节点是 14、NIL；长路 `11 → 2R → 7B → 5R → NIL` 长 4，黑节点是 7、NIL。所以 `bh(11) = 2`，`h(11) = 4`。一般地，设 `bh(x) = k`：每条路长至少 k；不含 x 的路径以黑叶结束，每个红节点后面能配一个不同的黑节点，因此路长至多 2k。于是从**同一节点**出发的最长路不超过最短路的两倍，不要求最短路一定全黑。

### 引理 13.1：为什么是 2 lg(n+1)？

先把黑高换成内部节点数。**断言：以 x 为根的子树至少有 `2^bh(x) − 1` 个内部节点。** 对高度作归纳，而不是对黑高作归纳（红孩子的黑高可能和父亲一样）：

1. 高度 0 时 x 是 NIL，内部节点数是 `0 = 2⁰ − 1`。
2. 若 x 是内部节点，设 `bh(x) = k`。沿任一孩子 c 下降：若 c 黑，`bh(c) = k−1`；若 c 红，`bh(c) = k`。两个孩子的高度都严格比 x 小，故每侧至少有 `2^(k−1) − 1` 个内部节点。加上 x，共至少 `1 + 2·(2^(k−1) − 1) = 2^k − 1`。

再把黑高换成普通高度：根的最长路长 h，至少一半为黑，即 `bh(root) ≥ h/2`。合并得到 `n ≥ 2^bh(root) − 1 ≥ 2^(h/2) − 1`，移项取对数即 **`h ≤ 2 lg(n+1)`**。黑高 k 越大，需要两边同时给足黑节点，单靠在一边串红节点骗不过这个界。

> 推论：由于树高 O(lg n)，第 12 章的 SEARCH / MINIMUM / MAXIMUM / SUCCESSOR / PREDECESSOR 在红黑树上都是 **O(lg n)**。但 TREE-INSERT / TREE-DELETE 不能直接用——它们不维护颜色性质，需要本章的 RB-INSERT / RB-DELETE。

---

## 13.2 旋转：保持键的顺序，改变父子关系

**左旋 `LEFT-ROTATE(T, x)`** 要求右孩子 y 不是 NIL。把 y 提到 x 原来的位置，x 成为 y 的左孩子。最容易丢的是 y 原来的左子树 β：它的键介于 x 与 y 之间，只能接到 x 的右边。右旋是左旋的逆操作。

![在 2 处左旋，7 提升、2 下沉，原本在 7 左边的子树 5 换接到 2 右边](/clrs/figures/13-left-rotation.svg)

*图 13-B　截取稍后插入 4 的局部子树；1、5、8 表示整棵子树的根。左旋前后，中序中的五段都是「子树 1、键 2、子树 5、键 7、子树 8」。*

[看一次实际旋转：图 13-D 先右旋 5，再左旋 2。](#rb-delete-repair)

一般地，中序的五段都是 `α, x, β, y, γ`；节点没增删，同键的相对中序次序也没改。深度却变了：α 整体深一层，β 不变，γ 浅一层。**保持 BST 性质不等于保持红黑性质**：旋转本身不改颜色；要在特定颜色条件下配合改色，才不会让两条路径的黑数失衡。

左旋分三步：先安置 β，再接回旧父（若 x 是根则更新 `T.root`），最后把 x 挂到 y 下面。一定要在改 `x.p` 之前用完旧父指针。

```
LEFT-ROTATE(T, x)
1  y = x.right            // y 是 x 的右孩子（须非 nil）
2  x.right = y.left       // β 挂到 x 右边
3  if y.left ≠ T.nil
4      y.left.p = x
5  y.p = x.p              // y 接管 x 在父节点中的位置
6  if x.p == T.nil
7      T.root = y
8  elseif x == x.p.left
9      x.p.left = y
10 else x.p.right = y
11 y.left = x             // x 成为 y 的左孩子
12 x.p = y
```

右旋 `RIGHT-ROTATE(T, y)` 要求 y 的左孩子非 NIL，左右互换即可。旋转只改常数个指针，耗时 `O(1)`，不复制子树。第 3 行只给**非空** β 更新父指针：共享哨兵可能正替删除修复记着另一处叶位的父亲，不可顺手改写。

---

## 13.3 插入：把红红冲突压缩在一条边上

先按普通 BST 的比较规则找空位。用一个红节点 z 和它的两个黑 NIL 替换原来的一片黑 NIL：原来路径末尾贡献一个黑，现在也只贡献一个黑。若一开始就染黑，非空树中经过这个空位的路径会平白多一个黑。染红后，问题只可能出在根色或 `z—z.p` 这条边。

```
RB-INSERT(T, z)
    x = T.root; y = T.nil
    while x ≠ T.nil
        y = x
        if z.key < x.key then x = x.left else x = x.right
    z.p = y
    if y == T.nil then T.root = z
    elseif z.key < y.key then y.left = z
    else y.right = z
    z.left = T.nil; z.right = T.nil; z.color = RED
    RB-INSERT-FIXUP(T, z)
```

### 修复时，什么始终成立？

每次检测循环条件时：**z 是红的；若父亲是根，父亲是黑的；全树至多有一项违例**——要么 z 是红根，要么 z 和父亲同红，不会两者兼有。初始化由上面的替换可知。若父亲 P 红，循环才进入；这时 P 不是根，祖父 C 存在且为黑（否则树里还有另一条红红边）。

先设 P 是 C 的左孩子；叔叔 y 是 `C.right`，可能是黑色 NIL。若 P 在右，左右和旋转方向一起互换。

| 情况 | 怎么认 | 怎么动 | 为什么有效 |
|---|---|---|---|
| 1：叔红 | 不论 z 在 P 哪一侧 | P、y 变黑，C 变红；`z = C` | 经过 C 的每条路径，从「C 给一黑」变成「P 或 y 给一黑」。原冲突消失，唯一可能的新冲突在 C 与它的父亲之间 |
| 2：叔黑，折线 | z 是 P 的右孩子 | 先令 `z = P`，再左旋旧 P | 两个红节点互换上下，不改路径黑数。**现在指针 z 指旧 P**，成为左孩子，立即接情况 3 |
| 3：叔黑，直线 | z 是 P 的左孩子 | 当前的 P 变黑、C 变红，右旋 C | 新局部根是黑 P；通向各外围子树原先经黑 C，如今经黑 P，仍恰好一黑。z 的父亲已黑，循环结束 |

下面将原书的镜像分支合写；Java、Python 给出两侧的完整操作。

```
RB-INSERT-FIXUP(T, z)
1  while z.p.color == RED
2    if z.p == z.p.p.left              // z.p 是左孩子
3      y = z.p.p.right                 // y 是叔叔
4      if y.color == RED               // ── Case 1
5        z.p.color = BLACK
6        y.color = BLACK
7        z.p.p.color = RED
8        z = z.p.p                     // z 上移两层
9      else
10       if z == z.p.right             // ── Case 2
11         z = z.p
12         LEFT-ROTATE(T, z)
13       z.p.color = BLACK             // ── Case 3
14       z.p.p.color = RED
15       RIGHT-ROTATE(T, z.p.p)
16   else (同上，left/right 互换)
17 T.root.color = BLACK                // 保证根为黑（性质 2）
```

### 把三个情况连起来：原书图 13.4 的键 4

从图 13-A 出发，按 `11 → 2 → 7 → 5` 找到 5 的左空位，挂上 `4R`。在表中，z 是**当前变量**，不一定一直指向新键 4。

| 时刻 | z、父、叔 | 动作与结果 |
|---|---|---|
| 刚挂上 4 | `z=4R`，父 `5R`，叔 `8R` | 情况 1：`5B`、`8B`、`7R`。唯一可能的红红边上移成 `2R—7R` |
| 下一轮 | `z=7R`，父 `2R`，叔 `14B` | 7 在 2 右边。情况 2：`z = 2`，左旋 2，得到图 13-B 的旋后状态；子树 5（连同左孩子 4）现在在 2 的右边 |
| 同一轮 | `z=2R`，**当前父是 `7R`**，祖父 `11B` | 情况 3：**7 变黑、11 变红**，右旋 11。原属 7 的右子树 8 接到 11 左边；新根为 7 |

![修复后的根是 7B，孩子为 2R 和 11R；键 4 在 5B 的左侧](/clrs/figures/13-insert-result.svg)

*图 13-C　红黑性质恢复。验两条路径：`7 → 2R → 5B → 4R → NIL` 与 `7 → 11R → 8B → NIL` 都在根以下遇到两个黑节点，中序仍是 `1, 2, 4, 5, 7, 8, 11, 14, 15`。*

**终止与代价。** 只有情况 1 会回到循环，而且 z 每次上移两层。到红根时，父亲是黑哨兵，循环也会停；最后把根染黑只同时影响所有从根出发且计入根的路径。情况 2 必紧接情况 3，情况 3 后不会再进入循环。于是下降找空位与上行修复合计最坏 `O(lg n)`；改色可沿路径做多次，**旋转至多两次**。

---

## 13.4 删除：追踪丢掉的那一个黑

### 移植时，先认清 z、y、x

`z` 是用户要删的节点。若 z 至多有一个非 NIL 孩子，`y = z`；否则 `y = TREE-MINIMUM(z.right)` 是后继，**搬的是 y 这个节点**，它没有左孩子。`x` 是在 y 的旧位置接班的孩子，没有孩子时就是 NIL。和第 12 章的移植一样，`RB-TRANSPLANT` 只接好与旧父的边；与普通移植不同，它总是写 `v.p`：

```
RB-TRANSPLANT(T, u, v)
1  if u.p == T.nil      T.root = v
2  elseif u == u.p.left  u.p.left = v
3  else                  u.p.right = v
4  v.p = u.p            // 无条件赋值（即使 v 是 T.nil 也设，后续依赖它）
```

若搬动的是后继，就让它继承 z 的颜色，z 所在位置的颜色贡献不变。真正要问的是：**y 离开的位置原来有多黑？** 保存的是 y 改色之前的 `y-original-color`，不是 z 的颜色，也不是 y 接班后的颜色。

```
RB-DELETE(T, z)
1  y = z
2  y-original-color = y.color
3  if z.left == T.nil
4      x = z.right
5      RB-TRANSPLANT(T, z, z.right)     // 用 z 的右孩子替换 z
6  elseif z.right == T.nil
7      x = z.left
8      RB-TRANSPLANT(T, z, z.left)      // 用 z 的左孩子替换 z
9  else y = TREE-MINIMUM(z.right)       // y 是 z 的后继
10     y-original-color = y.color
11     x = y.right
12     if y ≠ z.right                   // y 在树的更深处？
13         RB-TRANSPLANT(T, y, y.right) // 用 y 的右孩子替换 y
14         y.right = z.right            // z 的右孩子变成
15         y.right.p = y                //   y 的右孩子
16     else x.p = y                     // 以防 x 是 T.nil
17     RB-TRANSPLANT(T, z, y)           // 用后继 y 替换 z
18     y.left = z.left                  // 把 z 的左孩子交给 y
19     y.left.p = y                     // （y 原本没有左孩子）
20     y.color = z.color
21 if y-original-color == BLACK         // 若 y 原为黑，性质可能被破坏
22     RB-DELETE-FIXUP(T, x)            //   修复之
```

**为什么 y 原来为红就不用修？** y 的旧位置没有丢黑；其孩子为黑，移走 y 不会把两个红节点接在一起。若 y 搬到 z 的位置，就连同 z 的颜色一起接过它在该处的角色；若 z 是根，接班后仍是黑根。若 y 原为黑，则旧位置可能少一黑，红孩子也可能成为红根，或与新父亲同红。

**`T.nil.p` 到底该写谁？** 当 z 至多有一个孩子，移植直接给 `x.p` 赋值。后继在深处时，第 13 行先用 x 替掉 y，`x.p` 留在 y **旧位置的父亲**。后继恰是 `z.right` 时，没有第 13 行；x 随 y 搬走，必须显式执行第 16 行 **`x.p = y`，即便 `x == T.nil`**。共享 NIL 不可能记住全树空位的父亲，但只需让它记住接下来修复的这一个。比较并更新根时仍以 `T.root.p == T.nil` 为准，不要求 `T.nil.p == T.nil`。

### 「额外一黑」不是第三种颜色

把消失的黑记在指针 x 上：走过**该位置**的路径临时多计一黑，其他路径（包括指向同一个哨兵的其他边）不加。把这一黑计入后，各路径的黑数重新相等。若 x 原为红，染黑即可吸收它，同时解决可能的红根或红红边；若 x 已到根，对全树同时拿掉额外黑也不影响相等性。只有 **x 为非根、实际颜色为黑** 时，才进入循环处理所谓「双黑」。

设 x 是左孩子，`P = x.p`，`w = P.right` 是兄弟。w 不会是 NIL：从 P 经普通 NIL 只有一个黑，而经带额外黑的 x 至少有两个。故即使 x 是共享 NIL，P 的两个孩子也不可能都等于 NIL，能用 `x == P.left` 辨别正在修哪边。**近侄**是 w 朝 x 的孩子 `w.left`，**远侄**是 `w.right`；x 在右边时两者反过来。

| 情况 | 怎么认 | 怎么动 | 黑数如何对齐 |
|---|---|---|---|
| 1：先换一个黑兄弟 | w 红，故 P 与 w 的孩子都黑 | w 变黑、P 变红，左旋 P，重新取 w | 原本经过黑 P 的路径如今经过提升的黑 w。x 的额外黑仍在，但新兄弟必黑，接 2、3 或 4 |
| 2：只好向上交 | w 黑，两侄都黑（可为 NIL） | w 变红，`x = P` | x 一侧去掉额外黑、w 一侧去掉自身一黑，两边各少一黑，改记在 P 上。若 P 原红，出循环染黑；否则可能再上移 |
| 3：红在近侧 | w 黑，近侄红、远侄黑 | 近侄变黑、w 变红，右旋 w，重新取 w | 黑数不变；现在黑兄弟有一个红色远侄，立即接 4 |
| 4：从远侧补齐 | w 黑，远侄红，近侄不限 | w 取 P 的旧色，P 和远侄染黑，左旋 P | 新局部根继承旧局部根的颜色；x 所在路径多经实黑 P，不再欠黑。近侄原经黑 w，现经黑 P；远侄由红变黑补上原来 w 的黑 |

```
RB-DELETE-FIXUP(T, x)
    while x ≠ T.root and x.color == BLACK
        if x == x.p.left
            w = x.p.right
            if w.color == RED                         // 情况 1
                w.color = BLACK; x.p.color = RED
                LEFT-ROTATE(T, x.p); w = x.p.right
            if w.left.color == BLACK and w.right.color == BLACK
                w.color = RED; x = x.p                // 情况 2
            else
                if w.right.color == BLACK             // 情况 3
                    w.left.color = BLACK; w.color = RED
                    RIGHT-ROTATE(T, w); w = x.p.right
                w.color = x.p.color                   // 情况 4
                x.p.color = BLACK; w.right.color = BLACK
                LEFT-ROTATE(T, x.p); x = T.root
        else 执行镜像分支：上述 left/right 与左右旋全部互换
    x.color = BLACK
```

情况 4 的 `x = T.root` 是退出标记，不是把欠黑移到根：欠黑已经消掉。只有情况 2 可让循环再走一轮；若是由情况 1 接入 2，P 已变红，**这一轮之后必停**。所以任意多轮不旋转的情况 2 之后，至多再做情况 1、3、4 各一次。找后继、指针替换和修复合计最坏 `O(lg n)`，**整次删除最多三次旋转**。

### 接图 13-C 连删五个键

先删黑叶 1。`RB-TRANSPLANT` 把 2 的左边接到 NIL，记下 `NIL.p = 2`。兄弟 5 黑，近侄 4 红、远侄 NIL 黑；不能直接用情况 4。

<!-- clrs-demo:rb-delete-repair -->

![删除 1 后，先右旋 5 使 5 成为红色远侄，再左旋 2，由黑色的 2 消化左边欠的一黑](/clrs/figures/13-delete-repair.svg)

*图 13-D　根 7 不动，只展开它的左子树。R 表示红，B 表示黑；+1 只记在 x 的位置。*

1. **A · 删去 1B。** 2R 的左孩子原是黑叶 1，右孩子是 5B。用 NIL 接替 1 后，经过这个位置的路径少了一黑；把 `+1` 记在这里。5B 的左孩子 4R 是近侄，右孩子 NIL 是黑色远侄。
2. **B · 情况 3，先造出红色远侄。** 4 染黑，5 染红，再右旋 5。2 的右孩子换成 4B，4 的右孩子是 5R。现在 5 是红色远侄，但 x 一侧没有多经过黑节点，`+1` 仍在。
3. **C · 情况 4，补回一黑。** 4 继承 2 的红色，2 和 5 染黑，再左旋 2。7 的左孩子换成 `4R(2B, 5B)`。经过原 x 位置的路径现在经过实黑 2，两侧黑数相等，才去掉 `+1`。

<!-- /clrs-demo -->

连续执行 `delete(1), delete(4), delete(7), delete(2), delete(5)`，每行的起点都是上一行的结果：

| 删谁 | 旧位置的 y 与接班的 x | 修复及结果 |
|---|---|---|
| 1B | `y=1B`，`x=NIL` 在 2 左 | 情况 3 → 4，如图 13-D。根仍为 7，左子树变成 `4R(2B, 5B)` |
| 4R | 直接后继 `y=5B`，`x=NIL` 在 **5 右** | 5 上来先取 4 的红色；显式写 `NIL.p = 5`。镜像情况 2 把兄弟 2 染红，x 上移到 5 再染黑，得到 `5B(2R, –)`。删的明明是红键 4，仍需修，因为 y 原为黑 |
| 7B | 深处后继 `y=8B`，`x=NIL` 在 **11 左** | 先移植 8，故 `NIL.p = 11`，再把 8 搬为根。兄弟 14B 的远侄 15R，情况 4 一次左旋，右子树变为 `14R(11B, 15B)` |
| 2R | `y=2R`，`x=NIL` | 红叶直接移除，5B 无内部孩子，不启动修复 |
| 5B | `y=5B`，`x=NIL` 在 8 左 | 红兄弟 14：情况 1 把 14 染黑、8 染红再左旋 8。新兄弟 11B 无红孩子，情况 2 把 11 染红、x 上移到 8；8 原红，染黑即止。最终 `14B(8B(–, 11R), 15B)` |

![同一哨兵在删 4 时指回直接后继 5，在删 7 时指回深处后继 8 的旧父 11](/clrs/figures/13-sentinel-parent.svg)

*图 13-E　两幅图分别截取「刚移植、尚未修复」的局部状态，不是同时存在两枚哨兵。向下读是空孩子，向上读就是修复要用的 `x.p`。删 4 时从 5 找兄弟 2；删 7 时从 11 找兄弟 14，而不是从新根 8 开始。*

不需要为每个 NIL 记历史：删 4 时若仍用删 1 留下的 `NIL.p = 2`，就会去错父节点找兄弟；删 7 时若又误设为新根 8，同样找错。旋转对转移的空子树不写父指针，正是为了保住修复正在用的那一个位置。

---

## 两份可运行实现：有序映射

原书 `RB-INSERT(T, z)` 接受一个新节点，相等键在下降时走右边；下面实现的是**键唯一的映射**：相等键只更新值，不动树形或颜色。删除不存在的键返回 `false` / `False`。缺键的查询在 Java 返回 `null`，在 Python 返回 `default`（缺省 `None`）。哨兵的键不参加比较，可以正常存键 0。两份主程序重放五幅图共用的九次插入、五次删除。

### Java

```java
/**
 * 单键查找、插入和删除的最坏时间为 O(lg n)。
 * 用单个哨兵 NIL 代替所有空指针；NIL 为黑。
 */
public class RedBlackTree {
    private static final boolean RED = true;
    private static final boolean BLACK = false;

    private final Node NIL;
    private Node root;

    private static class Node {
        int key; Object value; boolean color;
        Node left, right, parent;
        Node(int key, Object value, boolean color) {
            this.key = key; this.value = value; this.color = color;
        }
    }

    public RedBlackTree() {
        NIL = new Node(0, null, BLACK);
        NIL.left = NIL.right = NIL.parent = NIL;
        root = NIL;
    }

    // ---------- 公开操作 ----------
    public void insert(int key, Object value) {
        Node y = NIL, x = root;
        while (x != NIL) {                 // BST 下沉找位置
            y = x;
            if (key < x.key) x = x.left;
            else if (key > x.key) x = x.right;
            else { x.value = value; return; }   // 已存在则更新
        }
        Node z = new Node(key, value, RED);
        z.left = z.right = NIL;
        z.parent = y;
        if (y == NIL) root = z;
        else if (key < y.key) y.left = z;
        else y.right = z;
        insertFixup(z);
    }

    public boolean delete(int key) {
        Node z = find(key);
        if (z == NIL) return false;
        deleteNode(z);
        return true;
    }

    public Object get(int key) {
        Node n = find(key);
        return n == NIL ? null : n.value;
    }

    private Node find(int key) {
        Node x = root;
        while (x != NIL && key != x.key)
            x = key < x.key ? x.left : x.right;
        return x;
    }

    // ---------- 插入修复 ----------
    private void insertFixup(Node z) {
        while (z.parent.color == RED) {
            if (z.parent == z.parent.parent.left) {        // 父是左孩子
                Node y = z.parent.parent.right;            // 叔叔
                if (y.color == RED) {                      // Case 1
                    z.parent.color = BLACK;
                    y.color = BLACK;
                    z.parent.parent.color = RED;
                    z = z.parent.parent;
                } else {
                    if (z == z.parent.right) {             // Case 2
                        z = z.parent;
                        leftRotate(z);
                    }
                    z.parent.color = BLACK;                // Case 3
                    z.parent.parent.color = RED;
                    rightRotate(z.parent.parent);
                }
            } else {                                       // 父是右孩子，对称
                Node y = z.parent.parent.left;
                if (y.color == RED) {
                    z.parent.color = BLACK;
                    y.color = BLACK;
                    z.parent.parent.color = RED;
                    z = z.parent.parent;
                } else {
                    if (z == z.parent.left) {
                        z = z.parent;
                        rightRotate(z);
                    }
                    z.parent.color = BLACK;
                    z.parent.parent.color = RED;
                    leftRotate(z.parent.parent);
                }
            }
        }
        root.color = BLACK;
    }

    // ---------- 删除 ----------
    private void deleteNode(Node z) {
        Node y = z;
        boolean yOriginalColor = y.color;
        Node x;
        if (z.left == NIL) {                              // 无左子
            x = z.right;
            transplant(z, z.right);
        } else if (z.right == NIL) {                      // 无右子
            x = z.left;
            transplant(z, z.left);
        } else {                                          // 两子：后继顶替
            y = minimum(z.right);
            yOriginalColor = y.color;
            x = y.right;
            if (y != z.right) {                           // y 比 z.right 更深
                transplant(y, y.right);
                y.right = z.right;
                y.right.parent = y;
            } else {
                x.parent = y;                             // 即便 x 是 NIL 也要设
            }
            transplant(z, y);
            y.left = z.left;
            y.left.parent = y;
            y.color = z.color;
        }
        if (yOriginalColor == BLACK) deleteFixup(x);      // 删黑节点才修复
    }

    private void deleteFixup(Node x) {
        while (x != root && x.color == BLACK) {
            if (x == x.parent.left) {                     // x 是左孩子
                Node w = x.parent.right;                  // 兄弟
                if (w.color == RED) {                     // Case 1
                    w.color = BLACK;
                    x.parent.color = RED;
                    leftRotate(x.parent);
                    w = x.parent.right;
                }
                if (w.left.color == BLACK && w.right.color == BLACK) {   // Case 2
                    w.color = RED;
                    x = x.parent;
                } else {
                    if (w.right.color == BLACK) {         // Case 3
                        w.left.color = BLACK;
                        w.color = RED;
                        rightRotate(w);
                        w = x.parent.right;
                    }
                    w.color = x.parent.color;             // Case 4
                    x.parent.color = BLACK;
                    w.right.color = BLACK;
                    leftRotate(x.parent);
                    x = root;
                }
            } else {                                      // x 是右孩子，对称
                Node w = x.parent.left;
                if (w.color == RED) {
                    w.color = BLACK;
                    x.parent.color = RED;
                    rightRotate(x.parent);
                    w = x.parent.left;
                }
                if (w.right.color == BLACK && w.left.color == BLACK) {
                    w.color = RED;
                    x = x.parent;
                } else {
                    if (w.left.color == BLACK) {
                        w.right.color = BLACK;
                        w.color = RED;
                        leftRotate(w);
                        w = x.parent.left;
                    }
                    w.color = x.parent.color;
                    x.parent.color = BLACK;
                    w.left.color = BLACK;
                    rightRotate(x.parent);
                    x = root;
                }
            }
        }
        x.color = BLACK;
    }

    // ---------- 旋转与辅助 ----------
    private void leftRotate(Node x) {
        Node y = x.right;
        x.right = y.left;
        if (y.left != NIL) y.left.parent = x;
        y.parent = x.parent;
        if (x.parent == NIL) root = y;
        else if (x == x.parent.left) x.parent.left = y;
        else x.parent.right = y;
        y.left = x;
        x.parent = y;
    }

    private void rightRotate(Node y) {
        Node x = y.left;
        y.left = x.right;
        if (x.right != NIL) x.right.parent = y;
        x.parent = y.parent;
        if (y.parent == NIL) root = x;
        else if (y == y.parent.right) y.parent.right = x;
        else y.parent.left = x;
        x.right = y;
        y.parent = x;
    }

    private void transplant(Node u, Node v) {             // v 替换 u
        if (u.parent == NIL) root = v;
        else if (u == u.parent.left) u.parent.left = v;
        else u.parent.right = v;
        v.parent = u.parent;                              // 无条件（v 可能是 NIL）
    }

    private Node minimum(Node n) {
        while (n.left != NIL) n = n.left;
        return n;
    }

    public static void main(String[] args) {
        RedBlackTree t = new RedBlackTree();
        for (int k : new int[]{11, 2, 14, 1, 7, 15, 5, 8, 4}) t.insert(k, k);
        for (int k : new int[]{1, 4, 7, 2, 5}) t.delete(k);
        System.out.println(t.get(11));   // 11
        System.out.println(t.get(7));    // null
    }
}
```

### Python

```python
"""单键查找、插入、删除最坏 O(lg n)；中序遍历用 Θ(n) 时间。"""

RED, BLACK = True, False


class RedBlackTree:
    class Node:
        __slots__ = ("key", "value", "color", "left", "right", "parent")

        def __init__(self, key=None, value=None, color=BLACK):
            self.key, self.value, self.color = key, value, color

    def __init__(self):
        self.NIL = self.Node(color=BLACK)
        self.NIL.left = self.NIL.right = self.NIL.parent = self.NIL
        self.root = self.NIL

    # ---------- 公开操作 ----------
    def insert(self, key, value=None):
        y, x = self.NIL, self.root
        while x is not self.NIL:              # BST 下沉找位置
            y = x
            if key < x.key:
                x = x.left
            elif key > x.key:
                x = x.right
            else:                             # 已存在则更新
                x.value = value
                return
        z = self.Node(key, value, RED)
        z.left = z.right = self.NIL
        z.parent = y
        if y is self.NIL:
            self.root = z
        elif key < y.key:
            y.left = z
        else:
            y.right = z
        self._insert_fixup(z)

    def delete(self, key):
        z = self._find(key)
        if z is self.NIL:
            return False
        self._delete_node(z)
        return True

    def get(self, key, default=None):
        n = self._find(key)
        return default if n is self.NIL else n.value

    def _find(self, key):
        x = self.root
        while x is not self.NIL and key != x.key:
            x = x.left if key < x.key else x.right
        return x

    # ---------- 插入修复 ----------
    def _insert_fixup(self, z):
        while z.parent.color == RED:
            if z.parent is z.parent.parent.left:      # 父是左孩子
                y = z.parent.parent.right             # 叔叔
                if y.color == RED:                    # Case 1
                    z.parent.color = BLACK
                    y.color = BLACK
                    z.parent.parent.color = RED
                    z = z.parent.parent
                else:
                    if z is z.parent.right:           # Case 2
                        z = z.parent
                        self._left_rotate(z)
                    z.parent.color = BLACK            # Case 3
                    z.parent.parent.color = RED
                    self._right_rotate(z.parent.parent)
            else:                                     # 父是右孩子，对称
                y = z.parent.parent.left
                if y.color == RED:
                    z.parent.color = BLACK
                    y.color = BLACK
                    z.parent.parent.color = RED
                    z = z.parent.parent
                else:
                    if z is z.parent.left:
                        z = z.parent
                        self._right_rotate(z)
                    z.parent.color = BLACK
                    z.parent.parent.color = RED
                    self._left_rotate(z.parent.parent)
        self.root.color = BLACK

    # ---------- 删除 ----------
    def _delete_node(self, z):
        y = z
        y_original_color = y.color
        if z.left is self.NIL:                        # 无左子
            x = z.right
            self._transplant(z, z.right)
        elif z.right is self.NIL:                     # 无右子
            x = z.left
            self._transplant(z, z.left)
        else:                                         # 两子：后继顶替
            y = self._minimum(z.right)
            y_original_color = y.color
            x = y.right
            if y is not z.right:                      # y 比 z.right 更深
                self._transplant(y, y.right)
                y.right = z.right
                y.right.parent = y
            else:
                x.parent = y                          # 即便 x 是 NIL 也要设
            self._transplant(z, y)
            y.left = z.left
            y.left.parent = y
            y.color = z.color
        if y_original_color == BLACK:                 # 删黑节点才修复
            self._delete_fixup(x)

    def _delete_fixup(self, x):
        while x is not self.root and x.color == BLACK:
            if x is x.parent.left:                    # x 是左孩子
                w = x.parent.right                    # 兄弟
                if w.color == RED:                    # Case 1
                    w.color = BLACK
                    x.parent.color = RED
                    self._left_rotate(x.parent)
                    w = x.parent.right
                if w.left.color == BLACK and w.right.color == BLACK:   # Case 2
                    w.color = RED
                    x = x.parent
                else:
                    if w.right.color == BLACK:        # Case 3
                        w.left.color = BLACK
                        w.color = RED
                        self._right_rotate(w)
                        w = x.parent.right
                    w.color = x.parent.color          # Case 4
                    x.parent.color = BLACK
                    w.right.color = BLACK
                    self._left_rotate(x.parent)
                    x = self.root
            else:                                     # x 是右孩子，对称
                w = x.parent.left
                if w.color == RED:
                    w.color = BLACK
                    x.parent.color = RED
                    self._right_rotate(x.parent)
                    w = x.parent.left
                if w.right.color == BLACK and w.left.color == BLACK:
                    w.color = RED
                    x = x.parent
                else:
                    if w.left.color == BLACK:
                        w.right.color = BLACK
                        w.color = RED
                        self._left_rotate(w)
                        w = x.parent.left
                    w.color = x.parent.color
                    x.parent.color = BLACK
                    w.left.color = BLACK
                    self._right_rotate(x.parent)
                    x = self.root
        x.color = BLACK

    # ---------- 旋转与辅助 ----------
    def _left_rotate(self, x):
        y = x.right
        x.right = y.left
        if y.left is not self.NIL:
            y.left.parent = x
        y.parent = x.parent
        if x.parent is self.NIL:
            self.root = y
        elif x is x.parent.left:
            x.parent.left = y
        else:
            x.parent.right = y
        y.left = x
        x.parent = y

    def _right_rotate(self, y):
        x = y.left
        y.left = x.right
        if x.right is not self.NIL:
            x.right.parent = y
        x.parent = y.parent
        if y.parent is self.NIL:
            self.root = x
        elif y is y.parent.right:
            y.parent.right = x
        else:
            y.parent.left = x
        x.right = y
        y.parent = x

    def _transplant(self, u, v):                      # v 替换 u
        if u.parent is self.NIL:
            self.root = v
        elif u is u.parent.left:
            u.parent.left = v
        else:
            u.parent.right = v
        v.parent = u.parent                           # 无条件（v 可能是 NIL）

    def _minimum(self, n):
        while n.left is not self.NIL:
            n = n.left
        return n

    def inorder(self):
        out = []

        def walk(n):
            if n is self.NIL:
                return
            walk(n.left)
            out.append(n.key)
            walk(n.right)

        walk(self.root)
        return out


if __name__ == "__main__":
    t = RedBlackTree()
    for k in [11, 2, 14, 1, 7, 15, 5, 8, 4]:
        t.insert(k, k)
    for k in [1, 4, 7, 2, 5]:
        t.delete(k)
    print(t.inorder())   # [8, 11, 14, 15]
    print(t.get(11))     # 11
    print(t.get(7))      # None
```

Python 的 `inorder()` 另外分配 `Θ(n)` 个结果槽位，递归栈占 `O(lg n)`；单键操作是迭代的，除新节点之外只用 `O(1)` 个临时指针。五条性质只需要**逻辑上的一个颜色位**，不意味着 Java 或 Python 对象实际只增加一位内存。

---

## 用性质检查实现

只比中序序列不够：即使根是红色或某条路径少一黑，中序仍可能完全正确。可以递归返回一个数：从**当前节点也计入**到任一后代 NIL 的黑节点数。NIL 返回 1；内部节点先检查左右返回值相等，再在自身为黑时加 1。这是核对路径的计数，**不是**直接返回书中不含当前节点的 `bh(x)`。还要单独检查根和 NIL 黑、红节点无红孩子、每个内部孩子能按 `parent` 指回父亲、BST 的全局键界成立；不要要求每个空孩子的父指针都指回自己。

| 操作 | 最坏时间 | 必要条件或额外代价 |
|---|---|---|
| 查找、最小、最大、前驱、后继 | `O(lg n)` | 利用 BST 次序与高度上界，不改颜色 |
| 单次旋转 | `O(1)` | 提升的孩子须非 NIL；不复制子树 |
| 插入 / 删除 | `O(lg n)` | 旋转分别至多 2 / 3 次，改色不保证常数次 |
| 枚举闭区间内的 m 个键（习题 13.4-9） | `O(lg n + m)` | 先按 BST 定位第一个不小于下界的键，再依次取后继直到超过上界；连续访问时跨过的树边总量是 `O(lg n + m)`，不必端点都在树中 |

在 Java 里，`TreeMap` / `TreeSet` 已提供有序查找，范围可用 `subMap`，邻居可用 `floorKey` / `ceilingKey`；C++ 的 `std::map` / `std::set` 也有对数时间的单键操作，标准约束复杂度，不强制树的实现。Python 标准库没有对应的红黑树映射；若要的是有序接口，可另选 `sortedcontainers` 等库，不应因此认为底层必为红黑树。

### 习题：用反例校准直觉

| 原书题号 | 可以自己核对的结论 |
|---|---|
| 13.1-4、13.1-6 | 黑节点吸收红孩子后，每个内部节点有 2、3 或 4 个孩子，外部叶子等深。黑高 k 的树最少有 `2^k−1` 个内部节点（全黑完美树），最多有 `2^(2k)−1` 个（黑红交替的完美树） |
| 13.1-8 | 红节点不能仅有一个非 NIL 孩子：此孩子必黑，走它再到 NIL 就比直接到 NIL 的另一边多至少一黑 |
| 13.2-2 | 非空 n 节点 BST 恰有 n−1 种可做的单次旋转：每条父子边唯一决定一次提升该孩子的旋转 |
| 13.3-2、13.4-4 | 从空树插入 `41, 38, 31, 12, 19, 8` 得 `38B(19R(12B(8R, –), 31B), 41B)`。再按 `8, 12, 19, 31, 38, 41` 删除：8 是红叶；删 12 时兄弟 31 染红、父 19 吸收额外黑；删 19 时红孩子 31 染黑。删 31 使额外黑到达根；删 38 让 41 接班并染黑；删 41 后根就是黑哨兵 |
| 13.3-4 | 插入不会把 `T.nil` 染红：染红的是红父的真实祖父，改色的叔叔也只在本来为红时参与；黑哨兵不满足条件 |
| 13.4-8 | 插入再立即删除未必恢复原色。`2B(1R, 3R)` 插入 4 使 1、3 同时变黑，4 成为 3 的红色右孩子。删掉红叶 4 后，1、3 仍黑；键集恢复，颜色没有恢复 |

### 思考题与章末注记

- **13-1 持久动态集合。** 旧版本保留旧根，修改时不改旧节点，只复制搜索路径，其他子树共享。例如原书图 13.8 插入 5，只需新建 5 并复制 7、8、4 三个祖先，键 10 的子树继续共享。普通 BST 需要 `O(h+1)` 时间和新空间；若每个孩子必须有唯一的父指针，复制父节点还会迫使复制孩子，最坏要复制整树。红黑版本可用显式路径代替反向指针，只为受改色、旋转影响的节点建立副本，单次更新新空间为 `O(lg n)`。
- **13-2 红黑树的连接。** 已知 `T₁` 的所有键 ≤ x ≤ `T₂` 的所有键。若两树非空且 `bh(T₁) ≥ bh(T₂)`，沿 `T₁` 的右脊柱找到黑高等于 `bh(T₂)` 的黑节点 y（下行经过黑孩子，黑高减 1）。让红 x 替换 y，左接原 y 子树、右接 `T₂`；两个黑根的黑高相等，所以挂接不破坏路径黑数。只余可能的红根或红红边，一次插入式修复即可。另一方向对称；有空树时退化成插入极值。总时间 `O(lg n)`。
- **13-3 AVL 树。** 左右子树高差至多 1，使高 h 的最小节点数至少按斐波那契数增长，同样得到 `O(lg n)` 的高度。插入时最低失衡点用一次单旋或一次双旋即可恢复该子树原有高度，不会继续触发祖先旋转；**插入至多两次单旋**，但回查高度仍可达对数时间。AVL 删除可能沿途多处失衡，而本章红黑删除至多三旋。两者同阶，不能只凭旋转数断言某种树的查找或更新总是更快。
- **为什么第 17 章还会回来？** Bayer 称这类结构为「对称二叉 B 树」，Guibas 与 Sedgewick 引入红黑着色。Andersson 的 AA 树不允许红色左孩子；Sedgewick 与 Wayne 的左倾红黑树则把三孩子节点表示成一条红色左边。左倾版本代码可更短，却没有本章这样的常数旋转保证。顺序统计树等扩充结构要在旋转时维护附加信息，区分「对数时间」与「常数次旋转」在这里有用。其他近亲各有不同的保证：treap 同时施加 BST 次序与堆次序，伸展树靠自调整取得摊还 `O(lg n)`，跳表靠随机性取得期望 `O(lg n)`，不要把这些界与本章的**单次最坏界**混用。

### 延伸练习：什么时候需要有序映射？

- [LeetCode 729 · 我的日程安排表 I](https://leetcode.cn/problems/my-calendar-i/)：按起点存互不重叠的半开区间 `[start, end)`。新日程是否冲突，只需检查起点紧邻的前驱和后继；前一项的终点恰等于新起点不算重叠。
- [LeetCode 220 · 存在重复元素 III](https://leetcode.cn/problems/contains-duplicate-iii/)：窗口维护最近若干个键；查询第一个不小于数值下界的键，再检查它是否超过上界。无序哈希表不能直接找这个邻居。
- [LeetCode 715 · Range 模块](https://leetcode.cn/problems/range-module/)：区间增删要找到相邻范围，再合并或拆分；区分一次树查找的代价与处理多个受影响区间的总代价。
