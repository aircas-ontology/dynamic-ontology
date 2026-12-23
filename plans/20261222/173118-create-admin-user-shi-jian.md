# 新增用户接口对接

## 需求理解

根据权限管理接口文档，将新增用户流程接入 `POST /ontology/admin/users`。空间下拉使用 `GET /ontology/space?type=0`，角色下拉使用角色列表接口，并按界面用户或 OpenAPI 用户类型筛选，排除 `PLATFORM_ADMIN`。头像先调用现有图片缩略图上传接口，再将返回 URL 作为 `picture` 提交。

## 修改范围

- 新增用户接口和请求响应类型。
- 新增用户弹窗增加头像上传。
- 用户管理页加载接口空间和角色选项。
- 新增用户表单映射为后端 `SYSTEM_USER`、`OPENAPI_USER` 和 `spaceRoles` 契约。
- 保留用户列表及编辑删除流程现有范围。

## 文件变更

- 新增：`src/types/apis/postOntologyAdminUsersType.ts`
- 新增：`src/apis/ontologyAdminUserApi.ts`
- 新增：`src/views/UserPermission/utils/createOntologyAdminUser.ts`
- 修改：`src/apis/index.ts`
- 修改：`src/types/index.ts`
- 修改：`src/types/pages/userPermissionType.ts`
- 修改：`src/views/UserPermission/components/UserManagementCreateDialog.vue`
- 修改：`src/views/UserPermission/components/UserManagementPanel.vue`
- 修改：`src/views/UserPermission/composables/useUserManagement.ts`

## 核心实现方式

空间和角色选项在用户管理页打开时加载。角色按用户类型在弹窗中筛选，提交时将角色 id 转换为角色编码。头像复用 `/ontology/file/thumbnail` 上传接口，成功后保存返回 URL。新增成功后把接口返回用户追加到当前列表。

## 新增依赖

无。

## 验证方式

- 执行格式检查、类型检查和 `npm run build:verify`。
- 执行 `git diff --check`。
