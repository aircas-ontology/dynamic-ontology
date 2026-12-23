# 用户管理查看权限弹窗、头像与创建时间格式

## 需求理解

- 用户管理表格去掉 apiKey、空间角色列。
- 操作列增加「查看权限」，只读弹窗展示 apiKey 与空间角色。
- 创建时间格式为 `YYYY-MM-DD HH:mm:ss`。
- 用户名列左侧展示 `picture` 头像，无图用占位圆。
- 不改新增/编辑/删除接口，不改角色管理。

## 修改范围

- 用户管理表格、只读弹窗、时间格式化、列表映射与测试。
- 不改 `public/`、`html/`。
- 保留工作区其它未提交改动。

## 新增、修改和删除文件

- 新增：`src/views/UserPermission/components/UserManagementPermissionDialog.vue`
- 修改：`UserManagementPanel.vue`、`userManagementMockStore.ts`、`useUserManagement.ts`、`createOntologyAdminUser.ts`（时间格式）
- 修改：`tests/user-management.test.mjs`、必要时 `userPermissionMock.ts`
- 新增：本 Plan 文件

## 核心实现方式

- 操作列增加查看权限按钮，当前行传入只读弹窗。
- 界面用户 apiKey 为空显示 `-`；空间角色沿用摘要格式。
- `formatUserManagementCreatedTime` 输出带秒；接口字符串按日期时间段正规化，不再 `slice(0, 16)`。
- 用户名列：28px 圆形头像 + 用户名。

## 新增依赖及必要性

无

## 验证方式

TDD 更新用户管理测试后实现。跑 `tests/user-management.test.mjs`、`npm test`、`test:coverage`、`type-check`、`build:verify`、任务文件格式检查。浏览器核对列、弹窗、时间和头像。
