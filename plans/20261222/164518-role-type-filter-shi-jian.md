# 角色管理角色类型筛选

## 需求理解

角色管理列表增加“角色类型”筛选条件，支持全部、界面用户角色和 OpenAPI 用户角色。筛选时调用现有 `GET /ontology/admin/roles` 接口并传递对应 `roleType`，全部时不传参数。

## 修改范围

- 在角色管理工具栏增加角色类型选择器。
- 将筛选值传入角色列表加载函数。
- 保持现有加载、空数据、错误和重试状态。

## 文件变更

- 修改：`src/views/UserPermission/composables/useRoleManagement.ts`
- 修改：`src/views/UserPermission/components/RoleManagementPanel.vue`
- 修改或新增：角色管理相关测试

## 核心实现方式

扩展列表加载方法接收可选 `OntologyAdminRoleType`，请求接口时将 `USER` 或 `OPENAPI` 作为查询参数，清空筛选时恢复全部角色。筛选变化后重新加载列表，复用现有请求去重和过期响应保护。

## 新增依赖

无。

## 验证方式

- 运行角色管理相关测试。
- 执行涉及文件格式检查、类型检查和构建验证。
- 执行 `git diff --check`。
