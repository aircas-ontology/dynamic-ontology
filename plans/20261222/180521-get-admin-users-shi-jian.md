# 用户列表接口对接

## 需求理解

根据权限管理接口文档，将用户管理列表切换为 `GET /ontology/admin/users?keyword=`。接口返回的用户类型、OpenAPI Key、头像、创建时间和空间角色名称直接映射到页面，管理员用户继续隐藏。

## 修改范围

- 新增用户列表接口和响应类型。
- 将用户管理 composable 默认列表实现切换为真实接口。
- 扩展页面用户模型以保存接口用户 ID、头像和空间角色显示名称。
- 使用接口返回的空间角色名称生成列表摘要。
- 保留新增、编辑、删除流程及列表状态处理。

## 文件变更

- 新增：`src/types/apis/getOntologyAdminUsersType.ts`
- 修改：`src/apis/ontologyAdminUserApi.ts`
- 修改：`src/apis/index.ts`
- 修改：`src/types/index.ts`
- 修改：`src/types/pages/userPermissionType.ts`
- 修改：`src/views/UserPermission/composables/useUserManagement.ts`
- 修改：`src/views/UserPermission/utils/userManagementMockStore.ts`
- 修改或新增：用户管理相关测试

## 核心实现方式

列表请求支持可选 `keyword`，默认不传参数。响应按用户 ID 倒序映射为页面模型，`SYSTEM_USER` 和 `OPENAPI_USER` 分别映射为界面用户和 OpenAPI 用户。空间角色摘要优先使用接口返回的 `spaceDisplayName` 与 `roleName`。

## 新增依赖

无。

## 验证方式

- 执行用户列表接口与角色管理相关测试。
- 执行格式检查、类型检查、`npm run build:verify`。
- 执行 `git diff --check`。
