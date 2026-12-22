# 角色资源权限改为读、写、不读也不写三选一

## 需求理解

角色管理列表和新建角色弹窗中，六类资源权限由「读 / 写」二选一改为「读 / 写 / 不读也不写」三选一。写不自动包含读。内置角色保持现有读/写配置且不可改。自定义角色默认仍为六类都读。openApi 管理仍为读/写，不改。

## 修改范围

- 仅角色资源权限交互与类型。
- 用户管理、openApi 管理、侧栏、路由不变。
- 不改 `public/`、`html/`。
- 保留工作区中与本任务无关的已有修改。

## 新增、修改和删除文件

- 修改：`src/types/pages/userPermissionType.ts`
- 修改：`src/types/index.ts`
- 修改：`src/views/UserPermission/components/RoleManagementPanel.vue`
- 修改：`src/views/UserPermission/components/RoleCreateDialog.vue`
- 修改：`src/views/UserPermission/composables/useRoleManagement.ts`
- 修改：`src/views/UserPermission/utils/roleManagementMockStore.ts`
- 修改：`tests/role-management.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

1. 新增 `UserPermissionResourceAccessLevel = "read" | "write" | "none"`，角色 `permissions` 改用该类型；`UserPermissionAccessLevel` 仍只给 openApi 使用。
2. 列表和弹窗单选增加 `value="none"`，文案为「不读也不写」。
3. 单选值守卫同时接受 `read`、`write`、`none`。
4. 列表资源列加宽以放下三个 small 单选。
5. 内置 mock 不变；自定义默认仍全 `read`。

## 新增依赖及必要性

无

## 验证方式

先更新测试并确认因缺少第三选项而失败，再实现。随后运行 `tests/role-management.test.mjs`、`npm test`、`npm run test:coverage`、`npm run type-check`、`npm run build:verify`、`npm run check:types-conventions`，并对任务文件执行格式检查。浏览器用 admin 在弹窗和列表中切换三种权限。
