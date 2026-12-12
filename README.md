# TCLaw 评审

固定入口 https://youdangknight.github.io/tclaw-workspace/ 。

评审入口默认打开行动工作台的最新发布版。顶部切换工作台后，版本下拉和变更记录只显示该工作台自己的版本。`#v=2.0` 继续直达行动工作台 2.0。`#w=ai-create` 打开 AI创作工作台，`#w=ai-create&v=0.1` 直达其 0.1。

## 本地预览

```powershell
node scripts/serve.mjs
```

打开 http://127.0.0.1:7790/ 。行动工作台左侧是可操作原型，右侧可切换 PRD、研发任务，并通过批注定位原型元素。原型使用演示数据。AI创作工作台左侧是设计稿，可放大查看。

## 工作台

- `action` 行动工作台：源文件在 `source/`，快照在 `docs/versions/<版本号>/`。已发布 2.0、2.1、2.2、2.3。2.2 是上一份定稿。2.3 是完整 PRD，二期内容写在对应章节里。
- `ai-create` AI创作工作台：源文件在 `source/ai-create/`，快照在 `docs/versions/ai-create/<版本号>/`。0.1 保留设计稿总览。0.2 起是带编号标注的 PRD。0.3 的案例是 4 张图像和 2 条视频，研发任务仍待补充。

增加工作台时，在 `scripts/workspaces.mjs` 追加一项，把 PRD、原型或设计稿和 `tasks.md` 放到对应目录，再用发布脚本归档。页面顶部的切换来自版本清单。

## 更新一个正式版本

1. 更新对应工作台 `source/` 中的文件。行动工作台仍编辑 `source/` 根目录里的 PRD、原型和 `tasks.md`。
2. 确认内容后运行 `node scripts/release.mjs --workspace <工作台> <版本号> YYYY-MM-DD "本次变更"`。省略 `--workspace` 时发布行动工作台，因此原来的 `node scripts/release.mjs 2.1 YYYY-MM-DD "本次变更"` 仍然可用。
3. 运行 `node scripts/validate.mjs`，验证入口、工作台切换、批注、研发任务和旧版链接，再推送到 main。

`source/` 是编辑中的文件。`docs/versions/` 中每个版本是发布时的快照，同一工作台的同版本号只能创建一次。`docs/versions.js` 按工作台记录版本日期、变更说明和最新发布版。

## 固定链接

本项目经用户确认公开发布。GitHub Actions 在 main 更新时将 `docs/` 部署到 GitHub Pages。部署成功后，同事刷新固定入口查看行动工作台最新版本。`#v=2.0`、`#v=2.1`、`#v=2.2` 回看行动工作台历史版本。`#v=2.3` 打开二期优化。
