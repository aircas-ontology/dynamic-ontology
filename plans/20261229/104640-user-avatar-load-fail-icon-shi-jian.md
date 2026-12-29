# 用户头像链接失败时展示无法访问图标

## 需求理解

用户管理列表和编辑弹窗里，头像 URL 访问失败时：不再显示「用户头像 / 用户头像预览」等文字，改为「无法访问」图标。无头像 URL 时仍用现在的空圆占位。不改顶栏头像，不改 `public/`，也不动当前工作区里与本次无关的行为接口修改。

## 修改范围

- `UserManagementPanel.vue` 列表用户名旁头像
- `UserManagementCreateDialog.vue` 编辑/新增头像预览
- 对应测试

## 新增、修改和删除文件

- 修改：`src/views/UserPermission/components/UserManagementPanel.vue`
- 修改：`src/views/UserPermission/components/UserManagementCreateDialog.vue`
- 修改：`tests/user-management.test.mjs`
- 删除：无

## 核心实现方式

- `<img>` 使用空 `alt`，避免失败时露出文案。
- `@error` 后隐藏图片，展示 Element Plus `Picture` 图标，并设 `aria-label="头像无法访问"`。
- 列表按失败 URL 记录，避免一行失败影响其他用户；弹窗在 URL 变化时重置失败状态。
- 无 `picture` 时仍用空底圆，不显示图标或文字。

## 新增依赖及必要性

无（沿用已有 `@element-plus/icons-vue`）。

## 验证方式

TDD：先补「失败不展示头像文案、展示无法访问图标」的测试。然后跑任务测试、`npm test`、`test:coverage`、`type-check`、`build:verify`、任务文件 format。浏览器用失效头像链接核对列表和编辑弹窗。
