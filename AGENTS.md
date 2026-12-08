# TCLaw 评审站维护

本项目按工作台保留正式发布的原型、PRD、设计稿和研发任务快照。页面默认展示行动工作台的最新发布版，固定入口为 https://youdangknight.github.io/tclaw-workspace/ 。

- 工作台在 scripts/workspaces.mjs 登记。行动工作台继续在 source/ 根目录编辑 PRD、原型和 tasks.md；其他工作台放在 source/<工作台>/。已发布内容通过对应工作台发布，不要改动行动工作台已有快照的正文。
- 已正式发布的 docs/versions/ 文件用于历史回看。行动工作台 2.0、2.1、2.2 保持原路径，`#v=2.0` 这类链接继续可用。后续需求通过该工作台的新版本发布。
- 用户确认发布时，运行 scripts/release.mjs。省略工作台时发布行动工作台；指定工作台时运行 `node scripts/release.mjs --workspace <工作台> <版本号> YYYY-MM-DD "本次变更"`。随后运行 scripts/validate.mjs。发布日期和变更说明使用用户所在时区。
- 页面批注由 docs/review.js 和 scripts/prototype-bridge.js 对应，用于带交互原型的工作台。原型提供本地演示交互，实际生产能力以当版 PRD 和研发实现为准。
- 原型、文档或图示修改后，验证正常入口、工作台切换、批注和手机版显示。发布脚本可在项目外的临时副本中验证归档和版本切换。
- 将新版本和版本清单提交到 main，GitHub Actions 发布 docs/。检查 Pages 部署完成并验证固定链接后交付。
