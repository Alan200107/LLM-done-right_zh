# 大语言模型的数学原理

[学习路线](https://alan200107.github.io/LLM-done-right_zh/) · [概念例解](https://alan200107.github.io/LLM-done-right_zh/#questions) · [全部章节](https://alan200107.github.io/LLM-done-right_zh/#index) · [符号与记号](https://alan200107.github.io/LLM-done-right_zh/#symbols) · [课后自测](https://alan200107.github.io/LLM-done-right_zh/#quiz) · [论文索引](https://alan200107.github.io/LLM-done-right_zh/read.html#review-paperlist)

一套从概率论、信息几何与优化出发的中文 LLM 教材。全书 7 篇、28 章、168 小节，附 198 组例解、336 道习题与详解和 95 张论文定位卡。无需登录。

## 如何读

- 沿学习路线精读，或在首页的「先修关系」选一章，查看它依赖哪些章节，哪些后续章节会直接用到它。点击独立公式可展开并复制 LaTeX。
- 只有几分钟时，可以试试[同样猜对八次，为什么损失不同](https://alan200107.github.io/LLM-done-right_zh/read.html#review-e2-1)。例解附方法比较、反例和推导入口。
- 第 1、2 章有多个实验，点章节目录里的「算」可直达每个实验。例如[第 1 章第 22 页的存活曲线](https://alan200107.github.io/LLM-done-right_zh/read.html#lab1p22)可以单独分享。选中插图后按回车或空格可放大、还原。第 3 至 28 章也可边调参数边看图，例如[投机采样的互动图](https://alan200107.github.io/LLM-done-right_zh/read.html#lab22)。
- 按 `/`、`⌘ K` 或 `Ctrl K` 搜索。导览和正文可搜全书，多个关键词用空格分开。复习模式搜索当前类别。用 `←` 返回上一张，`→` 浏览下一张，翻卡不标已读。习题卡按 `A` 展开或收起答案，空格保留滚屏和激活已聚焦控件的功能。
- 从目录下方切换随系统、深色或浅色。打印采用连续排版，只保留当前可见内容，打印整章前请选择「完整教材」。
- 论文卡标出原文定位和核对范围。「部分核对」会说明实际可核实的内容。关闭 JavaScript 时可从 [静态论文列表](https://alan200107.github.io/LLM-done-right_zh/read.html#lite) 阅读各章论文卡。

## 本机阅读记录

- 位置、书签、已读、待复习和复习日期都保存在当前浏览器。例解和习题可约定 1、3、7 或 30 天后复习，到期日按本机日历计算。在「我的阅读」查看到期和未来的安排。到期习题会重新收起答案。先点「查看答案」核对推导，再点「完成复习」结清本次到期，收藏会保留。想安排下一轮时，在卡片下方选日期。未来的计划不会因提前读完而被清除。
- 换设备时，在「我的阅读 → 导入与导出」下载 JSON，在另一台设备导入。这里没有账号或后台自动同步。请勿把个人备份提交到仓库。
- 建议先导出本机备份，再选择「合并记录」。合并会取两份已读、待复习、书签的并集，同章位置和同页同类书签保留较新的记录。计划按最后一次设置或取消的时间决定。阅读历史保留最近 120 条。选择「替换本机记录」会覆盖当前记录。

## 运行与维护

下载整个仓库并解压，直接打开 `index.html`，或运行 `python3 -m http.server 8000 --bind 127.0.0.1` 后访问 http://127.0.0.1:8000/ 。请使用支持 MathML 的现代浏览器。正文、公式、实验和搜索随仓库提供，外部论文需联网。

- 章节源文件是 `chapters/01.js` 至 `28.js`。每个文件用 `book.push(...)` 包裹一份多行 JSON。阅读器按需加载章节。编辑入口用 `index.html`，编辑阅读器外壳用 `templates/read.html`。可为重要段落显式设置页内唯一的 `data-pid`（1 至 100 位英文字母、数字、下划线、连字符或点），其余段落按内容识别。早期的数字位置书签仍可读取。
- 章节数据中，第四个字段 `ps[i][3]` 为 `true` 表示扩写时新增的页面。`xref` 按原版页码记录对应的新版页码，首位是占位值 0。构建时会核对这两项。互动实验的容器使用 `div.widget`，图中的 SVG 元素不使用这个类。
- 修改资料后用 Node.js 22 或更新版本运行 `node build.mjs`，提交重新生成的 `read.html`、`learn/index.zh.html`、`assets/catalog.js` 和 `assets/search/*.js`。这 7 份索引只在使用搜索时加载。
- 提交前运行 `node build.mjs --check` 和 `node --test scripts/*.test.mjs`。前者检查内部跳转、题号、外链格式与生成文件一致性。外链格式检查无法判断第三方网站的网络可用性或授权情况。
- 运行 `python3 scripts/check.py` 可独立复算全部 28 章互动实验的初始值，追加章号可单独验算，例如 `python3 scripts/check.py 22`。只使用 Python 标准库。
- GitHub Pages 从 main 分支根目录发布。

学习路线的组织方式参考 [AGI 大锅烩的中文学习路线](https://tianyi-zhang-02.github.io/cooking-agi/learn/index.zh.html)。数值例子为教学构造。引用论文的实验、定理和使用条款请查阅各自原文。本仓库尚未为教材正文或站点代码指定开放许可。
