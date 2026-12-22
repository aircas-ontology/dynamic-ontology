# 删除用户权限的权限管理 Tab

## 需求理解

删除用户权限页的「权限管理」Tab 及全部页面内容。非 admin 不再显示侧栏「用户权限」；admin 保留「用户管理」「openApi管理」。非 admin 即使手动打开该路由，也重定向到空间管理。

## 修改范围

- 侧栏仅 admin 显示「用户权限」。
- 去掉权限管理 Tab、面板、mock 与专用类型。
- 管理员判断上提到 `@/utils`，布局不引用页面私有文件。
- 非 admin 访问用户权限路由时重定向到 `OntologySpaceManagement`。
- 不改用户管理、openApi 管理实现；不接真实接口。
- 保留工作区中与本任务无关的已有修改。

## 新增、修改和删除文件

- 新增：`src/utils/userPermissionAdmin.ts`
- 修改：`src/layout/components/NavigationMenu.vue`
- 修改：`src/router/modules/workspaceRoutes.ts`
- 修改：`src/views/UserPermission/utils/resolveUserPermissionTabs.ts`
- 修改：`src/views/UserPermission/index.vue`
- 修改：`src/types/pages/userPermissionType.ts`
- 修改：`src/types/index.ts`
- 修改：`src/mocks/userPermissionMock/userPermissionMock.ts`
- 修改：`tests/user-permission.test.mjs`
- 修改：`tests/layout-navigation.test.mjs`
- 删除：`src/views/UserPermission/components/PermissionManagementPanel.vue`
- 删除：`src/views/UserPermission/components/PermissionSpaceUserTable.vue`
- 删除：`src/views/UserPermission/components/PermissionAddUserDialog.vue`
- 删除：`src/views/UserPermission/composables/usePermissionManagement.ts`
- 删除：`src/views/UserPermission/utils/permissionManagementMockStore.ts`
- 删除：`tests/permission-management.test.mjs`
- 新增：本 Plan 文件

## 核心实现方式

1. `isUserPermissionAdmin` 仍为 trim 后精确匹配 `"admin"`。
2. Tab 列表只保留用户管理和 openApi 管理；非 admin 可见 Tab 为空。
3. 导航菜单以具名状态 `showUserPermissionMenu` 控制显隐。
4. 路由 `beforeEnter` 将非 admin 重定向到空间管理。

## 新增依赖及必要性

无

## 验证方式

先更新测试并确认失败，再实现。随后运行本次相关测试、`npm test`、`npm run test:coverage`、`npm run type-check`、`npm run build:verify`、`npm run check:types-conventions`，并对任务文件执行格式检查。浏览器分别以 admin 与非 admin 核对菜单和 Tab。
