# 大语言模型的数学原理

[学习路线](https://alan200107.github.io/LLM-done-right_zh/) · [从问题切入](https://alan200107.github.io/LLM-done-right_zh/#questions) · [全部章节](https://alan200107.github.io/LLM-done-right_zh/#index) · [自测题](https://alan200107.github.io/LLM-done-right_zh/#quiz)

一套从概率、信息几何与优化出发的中文 LLM 教材。全书 7 篇、28 章、168 小节，附 198 组例解、336 道习题与详解。可以直接阅读，无需登录。

## 如何读

- 想完整学习，可以沿七条路线精读，点击教材中的公式可展开并查看 LaTeX。
- 只有几分钟，可以先读[为什么同样猜对八次，概率报得不同，损失就不同](https://alan200107.github.io/LLM-done-right_zh/read.html#review-e2-1)。每个例解可返回对应推导，也可以沿反例进入相关概念。
- 想检验自己，先独立完成一道自测题，再展开推导。论文卡注明原文链接和核对范围。
- 站内搜索支持章节、概念、题目和论文。按斜杠或 ⌘ K / Ctrl K 打开搜索。

## 阅读记录

这个静态站只使用当前浏览器的本地存储。换设备时，打开「我的阅读」中的「导入与导出」，导出 JSON，再在另一端导入。导入前请先备份，静态站的导入会替换原有记录。请勿将个人备份提交到仓库。

## 运行与维护

直接打开 index.html 或在项目目录运行 `python3 -m http.server 8000` 后访问 http://localhost:8000/ 。使用支持 MathML 的现代浏览器。教材、公式、交互例题与搜索都由本仓库提供，访问外部论文需要网络。

- `index.html` 和 `learn/index.zh.html` 是两个入口，共用 `assets/guide.js` 和 `assets/style.css`。
- `read.html` 加载 `assets/reader.js` 和按章存放的 `chapters/*.js`。正文和例解在同一个章文件中，按章节和页码保留跳转关系。
- 修改章节标题、例解或索引后，运行 `node build.mjs` 重建轻量目录并检查链接。
- GitHub Pages 发布来源为 main 分支根目录，不需要安装前端依赖。

学习路线的组织方式参考 [AGI 大锅烩的中文学习路线](https://tianyi-zhang-02.github.io/cooking-agi/learn/index.zh.html)。数值例子为教学构造，论文原有的实验与定理请按各章链接查阅。
