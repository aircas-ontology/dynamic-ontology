# 角色编辑删除与去掉新增用户提示

## 需求理解

- 角色管理表格最右侧增加操作列。自定义角色显示编辑、删除；内置角色不显示操作。
- 编辑复用新建角色弹窗，标题为「编辑角色」，可改名称和六类读写；名称可与当前值相同。
- 删除经 ElMessageBox 二次确认后从 mock 列表移除。内置角色拒绝删除。若角色已被用户占用，提示「角色使用中，无法删除」。
- 编辑、删除使用 idle/submitting/success/error，防止重复提交。
- 去掉新增用户弹窗中「openApi 用户的用户名将自动生成 apiKey，无需填写。」提示。

## 修改范围

- 角色管理列表操作列、编辑弹窗、删除确认与 mock 更新删除。
- 新增用户弹窗提示文案及对应无用样式。
- 不改 `public/`、`html/`。
- 保留工作区中无关已有修改。

## 新增、修改和删除文件

- 修改：`src/views/UserPermission/utils/roleManagementMockStore.ts`
- 修改：`src/views/UserPermission/utils/userManagementMockStore.ts`
- 修改：`src/views/UserPermission/composables/useRoleManagement.ts`
- 修改：`src/views/UserPermission/components/RoleCreateDialog.vue`
- 修改：`src/views/UserPermission/components/RoleManagementPanel.vue`
- 修改：`src/views/UserPermission/components/UserManagementCreateDialog.vue`
- 修改：`tests/role-management.test.mjs`
- 修改：`tests/user-management.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

- `validateRoleManagementDisplayName` 增加可选 `excludeRoleId`，编辑时允许保留原名。
- mock 增加 `updateRoleManagementRole`、`deleteRoleManagementRole`；占用检查放在 `hasUserManagementRoleAssignment`，避免角色 store 反向依赖用户 store。
- 操作列 `fixed="right"`；自定义行用 link 主按钮「编辑」和 danger「删除」。
- `RoleCreateDialog` 接收可选 `editingRole`，打开时回填名称和权限。
- 删除使用 `ElMessageBox.confirm`；失败用 `ElMessage.error` 展示原因。

## 新增依赖及必要性

无

## 验证方式

先改测试确认失败，再实现。随后跑角色管理、用户管理测试、`npm test`、`test:coverage`、`type-check`、`build:verify` 和任务文件格式检查。浏览器核对：新增用户弹窗无提示文案；自定义角色可编辑删除，内置角色无操作。
