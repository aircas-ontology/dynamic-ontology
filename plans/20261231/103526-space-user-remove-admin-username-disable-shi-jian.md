# 空间用户编辑去掉按用户名 admin 禁用

## 需求理解

空间用户页的「编辑」不再按用户名是否为 `admin` 禁用。只保留两条：当前登录用户不可编辑自己；`roleCode === "PLATFORM_ADMIN"` 的用户不可编辑。

## 修改范围

- 空间用户编辑禁用判断
- 对应测试

不改用户管理页，也不改 `isUserPermissionAdmin` 本身。保留工作区中上一轮用户管理的未提交修改。

## 新增、修改和删除文件

- 修改：`src/views/UserPermission/components/SpaceUserManagementPanel.vue`
- 修改：`tests/space-user-role-display.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

- `isSpaceUserEditDisabled` 去掉 `isUserPermissionAdmin(user.username)`。
- 面板不再引用 `isUserPermissionAdmin`。
- 打开编辑弹窗和提交角色仍走同一个禁用函数。
- 测试改为：用户名是 `admin` 但 `roleCode` 不是 `PLATFORM_ADMIN`、且不是当前登录用户时，编辑可用；当前用户和 `PLATFORM_ADMIN` 仍禁用。

## 新增依赖及必要性

无。

## 验证方式

TDD：先改测试并确认失败，再改实现。然后执行任务测试、`npm test`、`npm run test:coverage`、`npm run type-check`、`npm run build:verify`、任务文件 format。浏览器进入空间用户页，核对当前用户和平台管理员行仍禁用，普通用户行可编辑。
