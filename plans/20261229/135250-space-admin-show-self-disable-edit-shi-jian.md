# 空间用户列表展示自己并禁用平台管理员与自己的编辑

## 需求理解

空间管理员查看空间用户列表时，展示后端已返回的当前登录用户。平台管理员行和自己的「编辑」置灰，不能打开编辑。未绑定该空间、`permissions` 为空的用户仍不展示。不改接口、不改 `public/`，也不动工作区里与本次无关的修改。

## 修改范围

- `SpaceUserManagementPanel.vue` 的列表过滤和编辑入口
- 对应测试

## 新增、修改和删除文件

- 修改：`src/views/UserPermission/components/SpaceUserManagementPanel.vue`
- 修改：`tests/space-user-role-display.test.mjs`
- 删除：无

## 核心实现方式

- 加载空间用户时只保留有权限的用户，不再按当前用户名排除自己。
- 编辑按钮在以下情况禁用：当前登录用户自己，或平台管理员（`roleCode === "PLATFORM_ADMIN"`，或用户名为 `admin`）。
- 打开编辑弹窗和提交时同样拦截这两类用户。
- 其他成员的编辑保持可用。

## 新增依赖及必要性

无。

## 验证方式

TDD：先补「列表包含自己、自己和平台管理员不可编辑」的测试。然后跑任务测试、`npm test`、`test:coverage`、`type-check`、`build:verify`、任务文件 format。浏览器以空间管理员展开空间用户，确认自己出现，且自己和平台管理员的编辑为禁用。
