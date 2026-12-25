# ACTION_WRITE 无权限时禁用行为树执行

## 需求理解

当当前用户在空间中没有 `ACTION_WRITE` 权限时，行为树测试弹窗中的“执行”按钮保持展示但不可用，执行事件也必须被拦截。

## 修改范围

- 为 `BehaviorTreeTestDialog` 增加执行权限输入，并将权限传递给公共执行面板。
- 空间行为工作区、空间浏览行为和对象详情行为入口按当前空间权限传入 `ACTION_WRITE` 状态。
- 在按钮展示层和执行处理层同步阻止无权限执行。
- 增加源码行为测试，覆盖无权限禁用与权限传递。

## 文件变更

- 新增本计划文件。
- 修改 `src/components/BehaviorTreeTestDialog.vue`。
- 修改 `src/views/SpaceBehaviorWorkspace/index.vue`。
- 修改 `src/views/EntityBrowsingBehavior/index.vue`。
- 修改 `src/views/EntityBrowsingObjectProfile/components/ObjectProfileEntityDetail.vue`。
- 修改 `tests/ontology-space-behavior.test.mjs`。

## 核心实现方式

使用现有 `resolveSpaceAccess(spaceId, "ACTION", loginPermissions).write` 结果作为 `actionWriteAllowed`。公共执行面板通过 `disabled` 属性禁用按钮，弹窗的执行处理函数在无权限时直接返回并提示，避免绕过界面触发。

## 新增依赖

不新增依赖，复用现有权限工具和 Element Plus 控件。

## 验证方式

先运行新增定向测试确认当前实现失败，再完成实现并运行 `npm test`、`npm run test:coverage`、`npm run type-check`、`npm run build:verify`、任务文件格式检查和 `git diff --check`。
