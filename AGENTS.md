# TCLaw 评审站维护

本项目以演进式 Living PRD 为默认主入口（固定链接 https://youdangknight.github.io/tclaw-workspace/ ），同时按工作台保留历史正式发布的原型、PRD、设计稿和研发任务快照。

## 1. Living PRD 主架构与扩展方式
- 左侧采用可折叠模块目录树（`#prd-dir-panel` / `#workspace-nav`）按一级菜单分组管理（当前「工作台」下含「行动工作台」「AI创作工作台」），顶栏展示面包屑路径，不加红底 `PRD` 徽章。
- 当前 Living PRD 核心文件位于 `docs/`：
  - 评审外壳：`index.html`、`review.css`、`review.js`（修改后同步递增 `index.html` 的 `?v=` 缓存参数）。
  - 行动工作台：`action-1211-demo.html` + `action-prd-data.js`（支持 `1211` 已落地版与 `1218-v0.1` 迭代版；批注仅在左侧舞台展示，右侧保持纯 PRD 方案）。
  - AI创作工作台：`ai-create-demo.html` + `ai-create-prd-data.js`（内置 15 条真实案例与 6 场景）。
- 新增模块或工作台时，在 `docs/review.js` 的 `LIVING_CONFIGS` 中登记 `group` 与数据配置，并在 `docs/index.html` 目录树对应 `<details class="dir-group">` 下新增节点。

## 2. 历史快照、发布与校验红线
- 工作台在 `scripts/workspaces.mjs` 登记；`docs/versions.js` 保持严格 JSON 格式。行动工作台历史快照（`#v=2.0`、`#v=2.1`、`#v=2.2`）和 `docs/versions/` 已有文件用于历史回看，禁止修改其正文。
- 行动工作台 PRD 与数据文件严禁出现「一期评审」「全部版本」「进行中」「已读仍待办」等已废弃口径；`docs/index.html` 必须保留 `id="workspace-nav"` 以及 `>行动工作台</button>`、`>AI创作工作台</button>` 供校验脚本核对。
- `review.js` 中点阵舞台缩放必须监听 `{ box: "border-box" }` 并以 `offsetWidth` / `offsetHeight` 计算，防止滚动条出现/消失触发 60fps 抖动循环。
- 任何原型、样式、脚本或数据改动后，必须运行 `node --check docs/review.js` 与 `node scripts/validate.mjs` 校验通过。
- 用户确认发布时，运行 `scripts/release.mjs`（指定工作台加 `--workspace <工作台>`），随后运行 `scripts/validate.mjs`，并在用户明确确认后再执行 `git commit` 与推送到 `main`。
