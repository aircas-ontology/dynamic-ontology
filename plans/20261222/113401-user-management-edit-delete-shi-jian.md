# 用户管理操作列与隐藏 admin

## 需求理解

- 用户管理表格增加操作列：编辑、删除。
- 编辑只改空间与角色，不改类型、用户名、密码、apiKey。
- 删除二次确认后从 mock 移除。
- 列表不展示 admin；admin 仍保留在 mock 中。

## 修改范围

- 用户管理列表、编辑弹窗、删除确认、mock 更新删除、列表过滤。
- 不改 `public/`、`html/`。
- 保留工作区中无关已有修改。

## 新增、修改和删除文件

- 修改：`src/views/UserPermission/utils/userManagementMockStore.ts`
- 修改：`src/views/UserPermission/composables/useUserManagement.ts`
- 修改：`src/views/UserPermission/components/UserManagementPanel.vue`
- 修改：`src/views/UserPermission/components/UserManagementCreateDialog.vue`
- 修改：`tests/user-management.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

- 列表展示过滤 `username.trim() === "admin"`。
- 操作列 `fixed="right"`；编辑复用新增弹窗，标题「编辑用户」，空间角色可增删改。
- mock 增加更新、删除；拒绝修改或删除 admin。
- 删除使用 `ElMessageBox.confirm`。

## 新增依赖及必要性

无

## 验证方式

先改测试确认失败，再实现。随后跑用户管理测试、`npm test`、`test:coverage`、`type-check`、`build:verify` 和任务文件格式检查。浏览器核对列表无 admin，非 admin 可编辑空间角色并删除。
