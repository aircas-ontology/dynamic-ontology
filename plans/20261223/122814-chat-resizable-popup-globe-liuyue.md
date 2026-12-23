# 聊天按钮打开可缩放弹窗并在弹窗内展开地球

## 需求理解

点击右侧聊天按钮时，恢复原来的可拖拽、可缩放、可最小化浮动弹窗，不再打开覆盖工作区的全屏分屏。弹窗默认只展示本体助手；右侧收成地球图标，点击后在弹窗内展开地球。弹窗本身仍可缩放。

已确认：

- 聊天弹窗默认只显示本体助手。
- 弹窗右侧收起地球图标，点击后在弹窗内展开地球。
- 弹窗保持可拖拽、可缩放、可最小化。

## 修改范围

- 恢复启动器浮动弹窗壳：默认约 `90vw × 80vh`，最小 `480 × 320`，标题栏拖拽、右下角缩放、最小化、关闭。
- 弹窗内容改为左助手、右地球；打开时地球默认收起。
- 地球展开后仍在当前弹窗内左右分栏，不切换成全屏覆盖层。
- 保留 AgentScope 地址拼装、检索跳转；跳转成功后最小化弹窗并保留 iframe。
- 不改 `public/`、`html/`。

## 新增、修改和删除文件

修改：

- `src/layout/components/OntologyAssistantLauncher.vue`
- `src/layout/components/OntologySplitWorkspace.vue`
- `tests/layout-navigation.test.mjs`

新增：本 Plan

删除：无

## 核心实现方式

1. 启动按钮继续使用聊天图标，点击打开或恢复浮动弹窗。
2. 弹窗内嵌左右栏：左侧本体助手 iframe，右侧地球 iframe。
3. 默认地球收回，右侧只显示地球图标；点击后展开地球。
4. 两侧仍可收回；两侧都收回或点关闭则关闭弹窗。
5. 弹窗外壳继续负责位置、尺寸、最小化和缩放。

## 新增依赖及必要性

无。

## 验证方式

- TDD：先改 `tests/layout-navigation.test.mjs`，确认失败后再改实现。
- 任务相关测试、`npm test`、`npm run test:coverage`
- `npm run type-check`、`npm run build:verify`
- 任务文件 `npm run format:check -- <文件列表>`
- 浏览器冒烟：聊天按钮打开可缩放弹窗、默认仅助手、点地球图标展开、缩放/拖拽/最小化/关闭。
