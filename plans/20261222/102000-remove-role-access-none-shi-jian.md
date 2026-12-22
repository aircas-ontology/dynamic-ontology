# 去掉角色权限「不读也不写」选项

## 需求理解

角色管理列表和新建角色弹窗去掉「不读也不写」，恢复为读 / 写二选一。写不自动包含读。openApi 管理仍为读/写。

## 修改范围

- 仅回退角色资源权限的第三选项及配套类型。
- 不改用户管理、openApi、侧栏、路由。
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

1. 删除 `UserPermissionResourceAccessLevel`，角色 `permissions` 改回 `UserPermissionAccessLevel`。
2. 删除 `isUserPermissionResourceAccessLevel`，单选守卫只接受 `read` / `write`。
3. 列表和弹窗去掉 `value="none"` 与「不读也不写」。
4. 列表资源列宽收回。
5. 测试去掉 `none` 断言，并确认源码与渲染结果不含第三选项。

## 新增依赖及必要性

无

## 验证方式

先更新测试并确认因仍有第三选项而失败，再实现。随后运行 `tests/role-management.test.mjs`、`npm test`、`npm run test:coverage`、`npm run type-check`、`npm run build:verify`、`npm run check:types-conventions`，并对任务文件执行格式检查。浏览器用 admin 核对列表和弹窗只有读、写。
