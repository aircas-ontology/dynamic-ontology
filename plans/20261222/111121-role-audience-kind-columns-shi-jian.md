# 角色管理类型与标识列

## 需求理解

- 类型列改为 `界面用户角色` / `openApi用户角色`。
- 新增标识列：`内置` / `自定义`。
- 新建角色仍是界面用户自定义角色。
- 不改权限列和新增用户弹窗。

## 修改范围

- 角色管理列表列定义和展示文案。
- 不改 `public/`、`html/`。
- 保留工作区中无关已有修改。

## 新增、修改和删除文件

- 修改：`src/views/UserPermission/components/RoleManagementPanel.vue`
- 修改：`src/views/UserPermission/utils/roleManagementMockStore.ts`
- 修改：`tests/role-management.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

列顺序：角色名称 → 类型（audience）→ 标识（kind）→ 六类资源读写。
新建角色逻辑保持 `audience: "ui"` 且 `kind: "custom"`。

## 新增依赖及必要性

无

## 验证方式

先改测试确认失败，再实现。随后跑角色管理测试、`npm test`、`test:coverage`、`type-check`、`build:verify` 和任务文件格式检查。浏览器打开角色管理核对两列文案。
