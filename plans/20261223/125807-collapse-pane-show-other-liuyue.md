# 收回一侧时展开另一侧且不关闭弹窗

## 需求理解

收回本体助手时展示地球；收回地球时展示本体助手。收回操作不关闭对话框。关闭仍只用弹窗标题栏的关闭按钮。

## 修改范围

- 分栏收回逻辑：保证至少一侧展开。
- 相关状态计算与测试。
- 不改弹窗缩放、拖拽、最小化和 `public/`。

## 新增、修改和删除文件

修改：

- `src/layout/utils/resolveOntologySplitPaneState.ts`
- `src/layout/components/OntologySplitWorkspace.vue`
- `tests/resolve-ontology-split-pane-state.test.mjs`
- `tests/layout-navigation.test.mjs`

新增：本 Plan

删除：无

## 核心实现方式

1. 收回助手且地球已收起时，自动展开地球。
2. 收回地球且助手已收起时，自动展开助手。
3. 一侧展开、另一侧收回时，只收回当前侧，另一侧保持展开。
4. 两侧同时展开时，仍可收回其中一侧，形成单侧展示。
5. 去掉“两侧都收回则关闭弹窗”的行为。

## 新增依赖及必要性

无。

## 验证方式

- TDD：先改状态测试，确认失败后再改实现。
- 任务相关测试、`npm test`、`npm run test:coverage`
- `npm run type-check`、`npm run build:verify`
- 任务文件 `npm run format:check -- <文件列表>`
- 浏览器冒烟：默认助手展开时收回助手应看到地球且弹窗仍在；再收回地球应回到助手；关闭按钮仍可退出。
