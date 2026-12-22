# 合并 openApi 管理到用户管理

## 需求理解

- 去掉 **openApi管理** Tab。admin 只剩 **用户管理**、**角色管理**。
- 用户列表增加 **用户类型**：界面用户 / openApi用户。
- 新增先选类型。
  - **界面用户**：用户名、密码；用户名去空格、非空、不重复。
  - **openApi用户**：不填用户名密码，提交后 mock 生成 `oak_<n>`，显示在用户名列。
- 两类都要选 **至少一个空间**，可多选；每个已选空间必须选 **一个角色**（来自角色管理列表，含内置和本会话自定义角色）。
- 密码只进内存 mock，不在列表展示。
- 不再做 openApi 的读/写切换；权限改由空间+角色表达。
- 仅前端 mock，不接真实接口。

## 修改范围

- 合并用户列表与新增表单；删除 openApi 独立页。
- 列表列：用户名、用户类型、空间角色、创建时间。
- 角色管理、侧栏、路由守卫不变。
- 不改 `public/`、`html/`。
- 保留工作区中无关已有修改。

## 新增、修改和删除文件

- 修改：`src/types/pages/userPermissionType.ts`、`src/types/index.ts`
- 修改：`src/mocks/userPermissionMock/userPermissionMock.ts`
- 修改：`src/views/UserPermission/index.vue`、`utils/resolveUserPermissionTabs.ts`
- 修改：用户管理 panel / 新增弹窗 / composable / mock store
- 修改：`tests/user-management.test.mjs`、`tests/user-permission.test.mjs`
- 删除：`OpenApiManagementPanel.vue`、`OpenApiKeyCreateDialog.vue`、`useOpenApiManagement.ts`、`openApiManagementMockStore.ts`、`tests/openapi-management.test.mjs`
- 新增：本 Plan 文件
- 角色管理文件不改

## 核心实现方式

1. 用户项增加 `userKind`、`spaceRoles`（`spaceId` + `roleId`）；界面用户另存密码仅用于 mock。
2. 页面 mock 提供 2～3 个空间选项，便于多选。
3. 新增弹窗：类型单选 → 界面用户显示用户名/密码 → 空间多选 → 每个空间一个角色下拉。
4. 校验：至少一空间；每个空间有角色；界面用户校验用户名和密码非空。
5. 初始 mock：现有三个界面用户 + 两条原 openApi 记录改成 openApi 用户，并带空间角色。

## 新增依赖及必要性

无

## 验证方式

先改测试并确认失败，再实现。随后跑用户/用户权限相关测试、`npm test`、`test:coverage`、`type-check`、`build:verify`、`check:types-conventions` 和任务文件格式检查。浏览器用 admin 核对：只剩两个 Tab、列表有类型列、新增界面用户和 openApi 用户、空间多选且每空间选角色。
