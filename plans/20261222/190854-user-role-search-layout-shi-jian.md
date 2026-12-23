# 用户名查询与角色查询布局

## 需求理解

用户管理增加用户名查询，调用 `GET /ontology/admin/users?keyword=`。角色管理的角色类型查询框移动到工具栏左侧，新建角色按钮保留在右侧。

## 修改范围

- 扩展用户列表 composable 的查询参数和加载状态。
- 用户管理工具栏增加用户名输入框、查询按钮和回车查询。
- 角色管理工具栏调整查询框与操作按钮的左右布局。

## 文件变更

- 修改：`src/views/UserPermission/composables/useUserManagement.ts`
- 修改：`src/views/UserPermission/components/UserManagementPanel.vue`
- 修改：`src/views/UserPermission/components/RoleManagementPanel.vue`
- 修改或新增：用户管理相关测试

## 核心实现方式

列表加载方法接收可选关键词并传给用户列表接口，查询请求使用请求序号保护过期响应，清空关键词时恢复全部用户。角色类型选择器放入工具栏左侧区域，新建按钮保持右侧对齐。

## 新增依赖

无。

## 验证方式

- 执行格式检查、类型检查和 `npm run build:verify`。
- 执行 `git diff --check`。
