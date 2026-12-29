# 空间用户列表展示无权限和未绑定用户

## 需求理解

「空间用户」展开列表要显示接口返回的全部用户，包括 `permissions: []`、`roleCode: NO_PERMISSION` 的未绑定用户。不改接口、编辑禁用规则和角色弹窗。不改 `public/`，也不动工作区里与本次无关的修改。

## 修改范围

- 空间用户列表加载
- 对应测试

## 新增、修改和删除文件

- 修改：`src/views/UserPermission/components/SpaceUserManagementPanel.vue`
- 修改：`tests/space-user-role-display.test.mjs`
- 删除：无

## 核心实现方式

- `loadSpaceUsers` 不再按 `permissions.length > 0` 过滤，直接使用接口返回的用户列表。
- 角色列继续显示 `roleName`；没有角色名时仍显示「未绑定」。
- 编辑规则保持不变：当前登录用户和平台管理员仍不可编辑；未绑定的其他用户可以编辑。
- 接口返回空数组时，仍显示「暂无用户」。

## 新增依赖及必要性

无。

## 验证方式

TDD：先改测试，确认空 `permissions` 用户应出现在列表中。然后跑任务测试、`npm test`、`test:coverage`、`type-check`、`build:verify`、任务文件 format。浏览器展开空间用户列表，确认无权限用户可见。
