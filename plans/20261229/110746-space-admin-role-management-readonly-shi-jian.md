# 空间管理员只读进入角色管理

## 需求理解

空间管理员可以打开「角色管理」，查看角色列表和「查看权限」。不能新建、不能编辑、不能删除。平台管理员仍可完整管理。普通登录用户仍不显示该 Tab。不改接口、不改 `public/`，也不动工作区里与本次无关的修改。

## 修改范围

- 用户权限页 Tab 可见性
- 角色管理面板的新建 / 编辑 / 删除入口
- 对应测试

## 新增、修改和删除文件

- 修改：`src/views/UserPermission/utils/resolveUserPermissionTabs.ts`
- 修改：`src/views/UserPermission/index.vue`
- 修改：`src/views/UserPermission/components/RoleManagementPanel.vue`
- 修改：`tests/user-permission.test.mjs`
- 修改：`tests/role-management.test.mjs`
- 删除：无

## 核心实现方式

- 角色管理 Tab：`PLATFORM_ADMIN`，或 `spacePermissions` 中存在 `SPACE_ADMIN` 时显示。
- 仅 `PLATFORM_ADMIN` 显示「新建角色」以及自定义角色的「编辑」「删除」；空间管理员只保留查询、列表和「查看权限」。
- 新建、编辑、删除的打开与提交函数对非平台管理员直接返回，避免只藏按钮。
- 列表继续走现有 `GET /ontology/admin/roles`。文档写该路径仅平台管理员可调；若空间管理员实际返回 403，需要后端放开只读，前端这次不改接口。

## 新增依赖及必要性

无。

## 验证方式

TDD：先补「空间管理员可见角色管理且无新建/编辑/删除」的测试。然后跑任务测试、`npm test`、`test:coverage`、`type-check`、`build:verify`、任务文件 format。浏览器分别用平台管理员和空间管理员核对 Tab 与只读操作。
