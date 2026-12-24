# 空间用户角色编辑实施计划

## 需求理解

在“空间用户”页签的用户二级列表中增加编辑操作，允许管理员修改指定空间下用户的角色，并调用 `PUT /ontology/permission/spaces/{spaceId}/users/{userId}` 保存。

## 修改范围

- 增加空间用户权限更新接口的 TypeScript 参数类型和 API 方法。
- 在空间用户表格增加“操作”列和“编辑”按钮。
- 增加角色选择弹窗，使用现有角色列表接口加载 `USER` 类型角色。
- 保存成功后刷新当前空间用户列表，处理加载、提交、成功和错误状态。

## 文件范围

- 新增 `src/types/apis/putOntologyPermissionSpaceUserType.ts`。
- 修改 `src/types/index.ts`、`src/apis/ontologyPermissionApi.ts`、`src/apis/index.ts`。
- 修改 `src/views/UserPermission/components/SpaceUserManagementPanel.vue`。
- 增加或更新相关测试。

## 核心实现方式

- API 使用空间 ID 和用户 ID 作为路径参数，请求体只传 `roleCode`。
- 编辑弹窗默认回填当前角色，角色选项来自角色管理接口并限制为 `USER` 类型。
- 保存期间禁用重复提交，失败时保留弹窗内容并展示错误信息，成功后关闭弹窗并重新加载当前空间用户。

## 新增依赖

无。

## 验证方式

- 执行相关定向测试。
- 执行 `npm run format:check`、`npm run type-check`、`npm run build:verify` 和 `git diff --check`。
