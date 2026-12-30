# 大语言模型的数学原理

[打开全书思维导图](https://alan200107.github.io/LLM-done-right_zh/mindmap.html)　按「篇 → 章 → 主题 → 小节 → 知识点」逐层展开，点圆形箭头收起，点 ↗ 打开原文。可以拖动画布，也可以按原问题、中英文术语或缩写搜索，复制地址分享当前节点。导图不调用 AI，下载整仓后可离线打开根目录的 `mindmap.html`。

**随手复习**　点知识点标题即可查看核心公式、直观理解和应用例子。点旁边的圆形箭头可再展开一层，单独定位其中一项。试试[点积注意力的缩放](https://alan200107.github.io/LLM-done-right_zh/mindmap.html#page-5-4)、[Adam 第一步的偏差校正](https://alan200107.github.io/LLM-done-right_zh/mindmap.html#page-9-12)或[直接看 KV 缓存的算例](https://alan200107.github.io/LLM-done-right_zh/mindmap.html#demo-page-27-18)。共 861 张卡，包含第 0 章的 113 个基础知识点。用「上一张」「下一张」在本章连续翻阅，点「查看原文摘录」可就地核对。翻卡不改变阅读进度、答题记录或复习计划。

第一次读某章，先点「主线」。例如[第 5 章的注意力主线](https://alan200107.github.io/LLM-done-right_zh/mindmap.html#page-5-2)可以往回查[线性层的反向传播](https://alan200107.github.io/LLM-done-right_zh/mindmap.html#def-10-4)，也可以往后看[在线 Softmax 怎样分块合并](https://alan200107.github.io/LLM-done-right_zh/mindmap.html#sec-27-1)。

[今日学习](https://alan200107.github.io/LLM-done-right_zh/) · [算法题库](https://alan200107.github.io/LLM-done-right_zh/#bank) · [企业实战](https://alan200107.github.io/LLM-done-right_zh/#jobs) · [模拟面试](https://alan200107.github.io/LLM-done-right_zh/#mock) · [我的复习](https://alan200107.github.io/LLM-done-right_zh/#drills)

[数学教材](https://alan200107.github.io/LLM-done-right_zh/#routes) · [概念例解](https://alan200107.github.io/LLM-done-right_zh/#questions) · [全部章节](https://alan200107.github.io/LLM-done-right_zh/#index) · [符号与记号](https://alan200107.github.io/LLM-done-right_zh/#symbols) · [课后自测](https://alan200107.github.io/LLM-done-right_zh/#quiz) · [论文索引](https://alan200107.github.io/LLM-done-right_zh/read.html#review-paperlist)

一套从概率论、信息几何与优化出发的中文 LLM 教材。正文 7 篇、28 章，另有独立的第 0 章。正文附 198 组例解、336 道自测与详解和 95 张论文定位卡。无需登录。

## 数学研究者快速路线 · 选学

[数学研究者快速路线](https://alan200107.github.io/LLM-done-right_zh/projects/fast.html) · [微型 GPT 基础](projects/tiny-gpt/) · [首错研究实操](projects/first-lab/)

[两周启动路线与跨书练习](https://alan200107.github.io/LLM-done-right_zh/projects/fast.html#two-weeks)复用现有单元。[第一天先做 20 分钟](https://alan200107.github.io/LLM-done-right_zh/projects/fast.html#entry)。以 LLM 研究为主时选 12 小时路线，Quant 可并行选练 3.5 小时，OR 按需验证某项技能。

从 20 分钟闭卷诊断开始，熟悉的基础可跳过。用 8 小时练第 5、6、7、9、11、19、23、25 章，再任选一路。A 为 3.5 小时的微型 GPT，手写因果注意力与生成。B 为 4 小时的首错研究，手写真值检查、批处理和分类训练。两项都做预计 15.5 小时。共同练习和每项实操各含 30 分钟调试。安装、补基础、超时返工与完整版项目另计。原 80 小时全书计划保持不变。

快线顶部可以单独导出 v1 JSON，在另一设备合并勾选。不会覆盖未选路线、原书笔记、书签和复习记录。没有自动云同步。

旧勾选没有题目版本。缓存错位、安全步长、偏好排名和逻辑首错这四题修正了条件或答案，曾勾选的题会显示「待重测」。关掉答案独立复核后重新勾选，即可计回完成数。其余题照常保留。快线备份的 `checked` 保留历史勾选，可选的 `confirmed` 记录这四题中已复核的题号。合并旧备份不会撤销新版确认。

### 第一次离线使用

1. 联网时[下载整个 ZIP](https://github.com/Alan200107/LLM-done-right_zh/archive/refs/heads/main.zip)，完整解压。用支持 MathML 的浏览器打开 `index.html` 阅读，或直接打开 `projects/fast.html`，选择「下载与离线实操」。正文、公式、例题、搜索和两条实操的源码都在包内。论文原文、跨书链接和 GitHub 需联网。
2. 在含 `index.html` 的目录打开终端，用编辑器修改原目录里的 `student.py`。仅下载这个文件会缺少测试和数据。用 Python 3.10+。A 和 B 的训练都需要提前准备能导入 PyTorch 的环境，CPU 即可。先跑空白版检查。

| 路线 | 在解压根目录执行 | 首次预期 |
| --- | --- | --- |
| [A · 微型 GPT](projects/tiny-gpt/README.md) | `python3 -B projects/tiny-gpt/lab.py check` | 需 PyTorch，6 项中 5 项因 TODO 报错 |
| [B · 首错定位](projects/first-lab/README.md) | `python3 -B projects/first-lab/lab.py check` | 只需标准库，4 项中 3 项因 TODO 报错 |

出现 `NotImplementedError` 表明已跑到学生代码。若缺 `proofcheck` 或 `surface`，请保留与 `first-lab` 同级的 `projects/proof-check`。若缺 `torch`，先核对同一终端的 `python3 -B -c "import torch; print(torch.__version__)"`。参考版独立存放，参考检查通过不计个人完成。

**保存进度**　直接打开文件时，浏览器可能按文件隔离存储。要长期跨页学习，建议从第一次开始就在解压根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，保持终端开启，固定使用 [本机入口](http://127.0.0.1:8000/)。此方式断网可用。线上、本机服务和直接打开的文件不保证共享进度。换入口前分别导出原书和快线的 JSON，换后分别合并。快线只合并勾选，不迁移所选路线，选「A + B」查看全部。

## 两个可复现的算法项目

[在线实验室](https://alan200107.github.io/LLM-done-right_zh/projects/index.html) · [代码与复现实验](projects/) · [个人实验报告模板](projects/REPORT.md)

1. [逻辑推导首错定位](projects/proof-check/)　用真值表为每一步找反例，比较投票、字符特征分类器与本地语言模型，查看哪一步错了却仍得到正确的最终答案。
2. [中文数学证据检索](projects/math-search/)　从 168 节精编正文找回解题证据，比较 BM25、难负例训练的线性重排和本地语言模型，排查漏召回与错排序。

两个项目独立于 80 小时精编计划。开发集试跑附逐题预测，普通电脑用 Python 标准库即可离线复算。用于作品集前请独立完成一组新对照，记录个人判断、局限与保留集结果。

## 第 0 章 · 数学基础

[数学基础](https://alan200107.github.io/LLM-done-right_zh/#chapter-0)共 20 节，可从头学，也可以随用随查。第 0 章不设时限，不计入下方的 80 小时和 28 章完成数。已读标记和解题草稿单独保存，随阅读备份导出。

- 0.1–0.4 从集合、量词、求和与计数读到指数、对数和条件概率。试算[能查出九成错误的检测器，报警后有多大概率真的出错](https://alan200107.github.io/LLM-done-right_zh/#chapter-0-4)。
- 0.5–0.8 从期望与方差读到向量、投影、矩阵、最小二乘和奇异值分解。看看[为什么权重近似误差最小，仍可能丢掉模型最需要的方向](https://alan200107.github.io/LLM-done-right_zh/#chapter-0-8)。
- 0.9–0.12 从泰勒公式读到反向传播、凸性、优化和统计检验。动手算一遍[共享权重的两条梯度路径](https://alan200107.github.io/LLM-done-right_zh/#chapter-0-10)。
- 0.13–0.16 讲停止时间、收敛方式、大数定律、集中不等式与信息量。先看[为什么几乎肯定会停，平均成本仍可能无穷大](https://alan200107.github.io/LLM-done-right_zh/#chapter-0-13)，再看[从 KL 控制事件概率的推导](https://alan200107.github.io/LLM-done-right_zh/#chapter-0-16)。
- 0.17–0.20 讲群作用、有向图、矩阵微分、紧致性和多元高斯模型。可以从[因果掩码能保留哪些对称性](https://alan200107.github.io/LLM-done-right_zh/#chapter-0-17)或[层间误差怎样放大](https://alan200107.github.io/LLM-done-right_zh/#chapter-0-19)开始。

各节都含问题、定义、分步推导、算例、易错点和自测。提示与答案可分别展开。各章导览和精编页都可以展开「本章用到的数学基础」，先查列在前面的两三节。从基础小节末尾也能跳回相关章节。较长的基础定理会说明引用条件，使用时要检查这些条件是否满足。

## 用 80 小时学完全书精编

[全书精编](https://alan200107.github.io/LLM-done-right_zh/#plan)覆盖七篇、28 章、168 节，包括原版的 8 章选读。可直接从[第 1 章](https://alan200107.github.io/LLM-done-right_zh/#unit-1)开始。按具备概率、微积分、线性代数基础估算，16 章各 150 分钟，另 12 章各 160 分钟，共 72 小时，余下 8 小时用于复习、补漏和休息。可按自己的进度连续学习。

每章先做诊断，再读一段先修推导和六节精讲。每节附原书页码，可直接跳转查看完整讲解。在「核心推导」读完条件后，试着独立写出余下三步。论文卡给出结论与适用边界。岗位训练中重点完成一道数学题和一道排错题，其他四题先判断再核对。用 30 分钟完成一次简化的企业实战，最后口述 12 道课后题的解法，做闭卷自测和面试追问。

精编快练与原版训练共用两级提示。遇到陌生概念可就地展开「回看精讲」，先核对主问题，再单独试做变式。实战记录里把模拟数据、实际复算、尚缺的证据分开写。最后可在边界测试和评审追问中选一道，例如[只改未来分数，怎样查出注意力泄漏](https://alan200107.github.io/LLM-done-right_zh/#unit-5-project)或[怎样判断四卡训练能否放行](https://alan200107.github.io/LLM-done-right_zh/#unit-26-project)。闭卷题的提示与答案分别展开。

80 小时是完成精编内容的估计。逐页精读原书、为每题写完整证明、通读论文和完整项目复现另需时间。每章的勾选、实战记录、复盘笔记和手填用时都保存在本机，可随阅读备份导出。预计余量根据已填的实际用时和其他章节的建议用时计算。

## 原版的算法岗主线

[算法岗主线](https://alan200107.github.io/LLM-done-right_zh/#routes)按先修顺序选出 20 章。章号、页码、书签和训练记录沿用原版。

| 阶段 | 章号 | 学完能做什么 |
| --- | --- | --- |
| 从文本到概率 | 1–4 | 核对截断率、损失分母和跨模型比较的单位 |
| Transformer 与训练排错 | 5–7、9 | 排查未来信息泄漏、位置错位与异常梯度 |
| 数据质量与少样本预测 | 11、12、15 | 切分客户数据，选取能区分任务的示例 |
| 微调与偏好优化 | 18–21 | 核算 LoRA 预算，判断偏好数据能支持哪些结论 |
| 生成、检索、评估与部署 | 22–25、27 | 定位问答错误，判断质量改善是否可信，核对服务延迟 |

跳章时看下一章第 2 页的衔接提示。第 7 章已介绍 [FFN 和 SwiGLU](https://alan200107.github.io/LLM-done-right_zh/read.html#c7p21)，可接着读第 9 章。其余 8 章按需选读。研究模型机制可读第 10、14、16、17 章。做专家路由、算力规划、多卡训练或压缩可读第 8、13、26、28 章。到期复习仍覆盖全书。

## 从一道算法岗位任务开始

1. 从[第一章诊断](https://alan200107.github.io/LLM-done-right_zh/#work-1-0)或任一章开始。每章三道自动判分的单选题，答错后给出解释并推荐对应练习。也可直接选题。
2. 练概念、手算、推导、反例、代码审查和实验排错。每道主问题有两级提示、分步解析、误区、变式及答案。比如在[第五章代码审查](https://alan200107.github.io/LLM-done-right_zh/#work-5-5)比较两种掩码，打开原教材后点「返回」可回到同一道题。
3. 企业实战采用模拟数据。先写下预判，再把任务复制到 Codex 等编程环境。复制内容保留题面和交付要求，验收清单与参考答案留在网页上。记录实测结果后再核验，展开每章的评审追问，比如[超时请求该怎样计入延迟达标率](https://alan200107.github.io/LLM-done-right_zh/#work-27-7)。写下决策依据，可导出含追问的 Markdown 报告。本站不运行模型，也不会将草稿发给外部服务。面试每章含三轮预设问答。开放题、项目和面试请对照解析自评。
4. 自评对应 1、3、7、30 天后的复习计划。首页「到期复习 → 查看全部」列出所有到期项目。「我的复习」可筛选错题、收藏、草稿与计划。每项保留最近 30 次自评。到期重做时，上轮文字折叠在「上次作答」中，新报告只导出本轮填写的内容和勾选。取消计划会保留当前作答和自评历史，已到期的上轮数据仍保持折叠。每栏保存最近一版，想长期保留多次实验请分别导出。
5. 未提交的诊断选择会自动保存，提交后才计分。重新打开面试时恢复当前轮次。手机看长代码时，行号标出源代码的行首，点「按原行显示」可左右滑动核对缩进。

## 如何读

- 在[课后自测](https://alan200107.github.io/LLM-done-right_zh/#quiz)、算法题库、企业实战和模拟面试中，章节筛选可选「主线 20 章」。从筛选后的自测列表进入卡片，翻到第 7 章末题后，下一题直接进入第 9 章。复习目录也可切回全书。
- 全书 336 道课后题在精编版、正文和复习卡上都能单独看提示。以[第 23 章第 7 题](https://alan200107.github.io/LLM-done-right_zh/read.html#review-q23-6)为例，先根据提示列出同一道题的两个评分之差，再打开答案核对标准误的推导。看提示不会展开答案或完成复习。
- 点每章第 2 页的导读链接直达关键推导。第 3 章起还可跳到章末检验题或核对思路。点击独立公式可展开并复制 LaTeX。
- 只有几分钟时，可以试试[同样猜对八次，为什么损失不同](https://alan200107.github.io/LLM-done-right_zh/read.html#review-e2-1)。例解附方法比较、反例和推导入口。
- 第 1、2 章有多个实验，点章节目录里的「算」可直达每个实验。例如[第 1 章第 22 页的存活曲线](https://alan200107.github.io/LLM-done-right_zh/read.html#lab1p22)可以单独分享。选中插图后按回车或空格可放大、还原。第 3 至 28 章也可边调参数边看图，例如[投机采样的互动图](https://alan200107.github.io/LLM-done-right_zh/read.html#lab22)。
- 按 `/`、`⌘ K` 或 `Ctrl K` 搜索。导览和正文可搜全书，多个关键词用空格分开。复习模式搜索当前类别。用 `←` 返回上一张，`→` 浏览下一张，翻卡不标已读。习题卡按 `A` 展开或收起答案，空格保留滚屏和激活已聚焦控件的功能。
- 从目录下方切换随系统、深色或浅色。打印整章前请选择「完整教材」。打印训练题时会保留所选答案、作答文字和已展开的内容。如需打印验收结果或解析，请先展开相应部分。
- 论文卡标出原文定位和核对范围。「部分核对」会说明实际可核实的内容。关闭 JavaScript 时可从 [静态论文列表](https://alan200107.github.io/LLM-done-right_zh/read.html#lite) 阅读各章论文卡。

## 本机阅读记录

- 在正文顶栏点「书签」收藏正在读的段落。同一页可保存多条，列表会显示页码和摘录。点击「★ 已收藏」只移除当前段落的书签。线上书签链接可直接跨设备打开。本地阅读时只复制从 `#` 开始的部分，接到[线上阅读器](https://alan200107.github.io/LLM-done-right_zh/read.html)地址末尾。
- 同一浏览器中，使用相同协议、主机与端口且允许存储的网页标签会共享书签、已读和复习记录，各自保留正在看的页面。重新打开上次的复习卡可以接着读，习题到期后会从题目开始。浏览「最近读过」时，本轮翻卡顺序保持不变。
- 位置、书签、已读、待复习和复习日期都保存在当前浏览器。例解和习题可约定 1、3、7 或 30 天后复习，到期日按本机日历计算。在「我的阅读」查看到期和未来的安排。到期习题会重新收起答案。先点「查看答案」核对推导，再点「完成复习」结清本次到期，收藏会保留。想安排下一轮时，在卡片下方选日期。未来的计划不会因提前读完而被清除。
- 换设备时，在「我的阅读 → 导入与导出」下载 JSON，在另一台设备导入。这里没有账号或后台自动同步。请勿把个人备份提交到仓库。
- 建议先导出本机备份，再选择「合并记录」。合并会取两份已读、待复习、书签的并集，同章位置和同一段落的书签保留较新的记录。计划按最后一次设置或取消的时间决定。阅读历史保留最近 120 条。选择「替换本机记录」会覆盖当前记录。

算法训练与数学阅读共用备份，保留原页码和书签。合并时，同一训练项保留最近修改的一份，含其草稿、自评、收藏和验收状态。导出的 JSON 与实战报告可能含个人作答，请妥善保管。

同时在两个标签页编辑同一道题的同一栏时，遇到版本冲突会暂停这一栏的自动保存。可先查看另一页的文本，按需复制或合并，再选「保留本页」或「载入另一页」。离开前请先处理提示。算法题的自评计划在[我的复习](https://alan200107.github.io/LLM-done-right_zh/#drills)，教材卡片的复习日期和书签在[我的阅读](https://alan200107.github.io/LLM-done-right_zh/#mine)。

## 运行与维护

精编正文在 `compact-book.json`，章号与原书一致。可通过 [第 5 章第 3 节](https://alan200107.github.io/LLM-done-right_zh/#unit-5-read-3) 和 [第 5 章核心推导](https://alan200107.github.io/LLM-done-right_zh/#unit-5-proof) 这样的地址直接定位。修改章节后请运行构建和测试。`scripts/compact-check.test.mjs` 逐章复算精编实战中的代表性数字。

第 0 章在 `foundations.json`，行内公式使用 `$...$`。新增或修改公式时，构建脚本会调用本机 Pandoc 转成 MathML，请一并提交 `assets/basics.js` 和其他生成文件。阅读和日常校验无需安装 Pandoc。

下载与本机启动见[第一次离线使用](#第一次离线使用)。

- 章节源文件是 `chapters/01.js` 至 `28.js`。每个文件用 `book.push(...)` 包裹一份多行 JSON。阅读器按需加载章节。主线与选读顺序见 `assets/common.js`。编辑入口用 `index.html`，编辑阅读器外壳用 `templates/read.html`。
- 复习卡源文件在 `map/cards/00.txt` 至 `28.txt`。每行写作 `页码|TeX 公式|直观理解|应用例子`，第 0 章首项使用「课节号-定义序号」。公式分行用全角分号，条件概率用 `\mid`。修改公式后在装有 Pandoc 的环境运行 `node build.mjs`，同步提交 `assets/review/` 和 `mindmap.html`。日常校验复用已生成的 MathML，读卡不需联网或安装公式插件。
- 导图标题和检索词在 `map/00.json` 至 `28.json`，章内主线与跨章链接在 `map/paths.json`。构建时会核对主题、小节、页码和第 0 章定义数量，并生成 `assets/map-concepts.js`。题目回链的个别修订放在 `studySections`，键为章内训练题号，值为题名和精讲小节序号。导图和「回看精讲」共用修订，检索实验仍用 `practice/` 中原先的小节编号作为弱标签。不要把实验标签视为唯一正确的知识归属。
- 改写段落时，可把旧版页面对应元素的标识保留为显式 `data-pid`（页内唯一，1 至 100 位英文字母、数字、下划线、连字符或点）。其余段落按内容识别。正文中可用 `#c章号p页码~标识` 跳到显式标记的段落。早期的数字位置书签仍可读取。
- 新训练内容在 `practice/01.json` 至 `28.json`。每章按 quiz、tasks、project、interview 组织。诊断题选项下标从 0 开始，推荐练习和原书小节序号从 1 开始。修改后运行构建并提交生成的 `assets/problems.js` 及入口版本号。地址 `#work-章号-阶段` 中 0 为诊断，1–6 为六类主问题，7 为项目，8 为面试。不要调整已上线的阶段顺序，以免错配已有记录。
- 章节数据中，第四个字段 `ps[i][3]` 为 `true` 表示扩写时新增的页面。`xref` 按原版页码记录对应的新版页码，首位是占位值 0。构建时会核对这两项。互动实验的容器使用 `div.widget`，图中的 SVG 元素不使用这个类。
- 修改资料后用 Node.js 22 或更新版本运行 `node build.mjs`，提交重新生成的 `index.html`、`read.html`、`learn/index.zh.html`、`assets/catalog.js` 和 `assets/search/*.js`。构建会为脚本和样式生成版本号。这 7 份索引只在使用搜索时加载。
- 提交前运行 `node build.mjs --check` 和 `node --test scripts/*.test.mjs`。前者检查内部跳转、题号、外链格式与生成文件一致性。外链格式检查无法判断第三方网站的网络可用性或授权情况。测试中 `scripts/practice.test.mjs` 按章复算代表性结果，修改数据或答案措辞时请同步检查。每章的 `project.review` 依次为评审追问、提示和解析。
- 运行 `python3 scripts/check.py` 可独立复算全部 28 章互动实验的初始值，追加章号可单独验算，例如 `python3 scripts/check.py 22`。只使用 Python 标准库。
- 可选的浏览器回归测试使用 Playwright。先启动上面的本地服务，安装 Playwright 及 Chromium、WebKit 后运行 `node scripts/browser-check.cjs http://127.0.0.1:8000/`。也可以把地址替换为已发布的站点根网址。测试使用独立浏览器上下文，模拟桌面、Android 和 iPhone，验证做题、跨日复习、报告以及电脑备份在手机上的恢复。环境变量 `CHROME_PATH` 可以指定 Chrome 可执行文件。
- 已有上述浏览器测试环境时，在解压根目录执行 `node scripts/fast-check.cjs --offline`，会在禁用网络的新上下文中用本地文件检查两条快线、公式、书签与两份备份的恢复。
- 运行 `node scripts/mindmap-check.cjs --offline` 检查导图的展开与收起、搜索、拖动、缩放、题干预览和进度隔离。运行 `node scripts/map-reader-check.cjs --offline` 检查从导图再次进入题目、例解及论文时的定位，以及阅读器的刷新与后退。两条命令都可以把 `--offline` 换成站点根网址。
- 在第二条命令末尾加 `--links`，可在三种浏览器环境中各抽查 35 个跳转，确认新页面中的目标标题或控件能被直接点到。
- GitHub Pages 从 main 分支根目录发布。

学习路线的组织方式参考 [AGI 大锅烩的中文学习路线](https://tianyi-zhang-02.github.io/cooking-agi/learn/index.zh.html)。数值例子为教学构造。引用论文的实验、定理和使用条款请查阅各自原文。本仓库尚未为教材正文或站点代码指定开放许可。
