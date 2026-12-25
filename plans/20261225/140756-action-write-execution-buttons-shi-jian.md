# ACTION_WRITE 执行按钮权限限制

## 需求理解

当当前用户在空间中没有 `ACTION_WRITE` 权限时，空间行为管理列表的“测试”按钮和对象行为卡片的“执行”按钮需要置灰。当没有 `FUNCTION_WRITE` 权限时，函数算子页面卡片视图和表格视图的“测试”按钮需要置灰。触发处理函数也要阻止无权限操作。空间管理员继续视为拥有对应权限，平台管理员沿用现有权限判断。

## 修改范围

- 空间行为管理列表：为“测试”按钮增加当前空间 `ACTION_WRITE` 权限判断。
- 对象行为卡片：传入当前空间的 `ACTION_WRITE` 能力并禁用“执行”按钮。
- 函数算子页面：按当前空间的 `FUNCTION_WRITE` 能力禁用卡片和表格中的“测试”按钮。
- 三个入口的打开或执行处理函数增加权限拦截。
- 增加相关源码测试，覆盖有权限和无权限场景。

## 文件变更

- 新增本计划文件。
- 修改 `src/views/SpaceBehaviorWorkspace/components/BehaviorListPanel.vue`。
- 修改 `src/views/SpaceBehaviorWorkspace/index.vue`。
- 修改 `src/views/EntityBrowsingObjectProfile/index.vue`、`src/views/EntityBrowsingObjectProfile/components/ObjectProfileEntityDetail.vue` 或其直接关联组件。
- 修改 `src/views/FunctionOperatorPanel/index.vue`。
- 修改对应 `tests/` 测试文件。
- 不删除文件，不新增依赖。

## 核心实现方式

复用 `resolveSpaceAccess(spaceId, "ACTION", loginPermissions).write` 和 `resolveSpaceAccess(spaceId, "FUNCTION", loginPermissions).write` 计算能力，保持按钮可见但在无权限时禁用。点击处理函数再次校验权限并给出明确提示，防止非按钮路径绕过界面限制。

## 新增依赖

无。

## 验证方式

- 先运行新增测试确认当前实现缺少权限限制而失败。
- 完成实现后运行 `npm test`、`npm run test:coverage`、`npm run type-check`、`npm run build:verify`。
- 对受影响文件执行格式检查。
- 执行 `git diff --check` 并检查任务相关 diff 和工作区状态。
