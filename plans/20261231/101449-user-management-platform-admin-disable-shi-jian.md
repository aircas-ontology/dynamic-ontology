# 用户管理按平台管理员角色禁用操作

## 需求理解

用户管理操作列不再按用户名 `admin` 判断是否禁用。改为检查 `/ontology/admin/users` 返回的 `data[n].spaceRoles`：只要有一项 `roleCode === "PLATFORM_ADMIN"`，该用户就是平台管理员，禁用「查看权限」「编辑」「删除」。

## 修改范围

- 用户管理操作列禁用判断
- 编辑、删除保护逻辑
- 用户管理 mock 存储保护逻辑
- 用户管理 mock 数据
- 对应测试

## 新增、修改和删除文件

- 新增：`src/views/UserPermission/utils/isPlatformAdminUser.ts`
- 修改：`src/views/UserPermission/components/UserManagementPanel.vue`
- 修改：`src/views/UserPermission/composables/useUserManagement.ts`
- 修改：`src/views/UserPermission/utils/userManagementMockStore.ts`
- 修改：`src/mocks/userPermissionMock/userPermissionMock.ts`
- 修改：`tests/user-management.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

- 新增 `isPlatformAdminUser(user)`：`user.spaceRoles` 中任一项 `roleCode === "PLATFORM_ADMIN"` 时返回 true。
- 操作列三个按钮、打开权限弹窗、编辑限制、删除限制、mock 更新和删除，全部改用该判断。
- 用户名为 `admin` 但没有 `PLATFORM_ADMIN` 时，不按平台管理员禁用。
- 用户名不是 `admin` 但拥有 `PLATFORM_ADMIN` 时，按平台管理员禁用。
- 删除仍额外禁用当前登录用户和提交中状态。
- mock 中的 `admin` 用户补上 `roleCode: "PLATFORM_ADMIN"`，以便本地 mock 与保护逻辑一致。
- 不改空间用户管理面板中仍按用户名判断的逻辑。

## 新增依赖及必要性

无。

## 验证方式

TDD：先改测试并确认因目标行为未实现而失败。然后执行任务测试、`npm test`、`npm run test:coverage`、`npm run type-check`、`npm run build:verify`、任务文件 format。浏览器进入用户管理，核对平台管理员行操作按钮禁用，以及普通用户行仍可操作。
