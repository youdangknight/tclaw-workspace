window.PRD_WORKSPACES = [
  {
    "id": "action",
    "name": "行动工作台",
    "kind": "prototype",
    "dir": "versions",
    "files": {
      "prototype": "TCLaw-行动工作台-定稿2.0.html",
      "prd": "TCLaw-行动工作台-一期PRD-2.0.html",
      "tasks": "tasks.html"
    },
    "releases": [
      {
        "version": "2.3",
        "date": "2026-12-12",
        "summary": "二期优化：龙虾一键生成待办并回写工作台，补充移动端快捷入口和通知提醒。"
      },
      {
        "version": "2.2",
        "date": "2026-12-08",
        "summary": "加入对话完整带入任务卡片和逐条来源，保留可编辑提示词与草稿。"
      },
      {
        "version": "2.1",
        "date": "2026-12-08",
        "summary": "加入对话按固定模板预填可编辑提示词，保留原草稿并防重复追加。"
      },
      {
        "version": "2.0",
        "date": "2026-12-08",
        "summary": "以当前 PRD 与定稿 2.0 原型建立基线，同步数转灰度、首次回溯 24 小时、按工作日增量采集和最近 7 天工作记录。"
      }
    ]
  },
  {
    "id": "ai-create",
    "name": "AI创作工作台",
    "kind": "design",
    "dir": "versions/ai-create",
    "files": {
      "design": "design.png",
      "prd": "prd.html",
      "tasks": "tasks.html"
    },
    "releases": [
      {
        "version": "0.3",
        "date": "2026-12-09",
        "summary": "案例改为 4 张图像和 2 条视频。每条补齐标题、模型、比例、清晰度、原图和提示词，场景换成日常高频用法。"
      },
      {
        "version": "0.2",
        "date": "2026-12-09",
        "summary": "写明首页、悬停、案例详情和图片、视频输入规则，并给出 6 条家电案例。研发任务仍待补充。"
      },
      {
        "version": "0.1",
        "date": "2026-12-08",
        "summary": "收入设计稿（首页、案例弹窗、图片输入框、输入框状态汇总）。PRD 与研发任务待补充。"
      }
    ]
  }
];
