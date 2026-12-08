# TCLaw 行动工作台一期评审

固定入口 https://youdangknight.github.io/tclaw-workspace/ 。

评审入口默认显示最新发布版。使用顶部版本下拉可以回看旧版原型、PRD 和研发任务，`#v=2.0` 可直达 2.0。

## 本地预览

```powershell
node scripts/serve.mjs
```

打开 http://127.0.0.1:7790/ 。左侧可操作原型，右侧可切换 PRD、研发任务，并通过批注定位原型元素。原型使用演示数据。

## 更新一个正式版本

1. 更新 `source/` 中的 PRD、原型和研发任务。
2. 确认内容后运行 `node scripts/release.mjs 2.1 YYYY-MM-DD "本次变更"`。
3. 运行 `node scripts/validate.mjs`，验证入口、批注、研发任务和旧版切换，再推送到 main。

`source/` 是编辑中的文件。`docs/versions/` 中每个版本包含发布时的 PRD、原型和研发任务快照，同版本号的快照只能创建一次。`docs/versions.js` 记录版本日期、变更说明和最新发布版。

## 固定链接

本项目经用户确认公开发布。GitHub Actions 在 main 更新时将 `docs/` 部署到 GitHub Pages。部署成功后，同事刷新固定入口查看最新版本，带 `#v=2.0` 的地址回看 2.0 基线。
