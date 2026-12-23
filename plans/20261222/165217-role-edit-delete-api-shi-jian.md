# 角色编辑与删除接口对接

## 需求理解

根据角色管理接口文档，将角色编辑改为 `PUT /ontology/admin/roles/{id}`，将角色删除改为 `DELETE /ontology/admin/roles/{id}`。编辑请求仅提交角色名称和权限编码，删除成功后刷新当前筛选下的角色列表。

## 修改范围

- 新增编辑、删除接口及请求响应类型。
- 将角色管理 composable 默认编辑、删除实现切换为真实接口。
- 映射六类页面权限为后台 `permissionCodes`。
- 保留当前错误状态和内置角色限制。
- 更新接口与角色管理测试。

## 文件变更

- 新增：`src/types/apis/putOntologyAdminRoleType.ts`
- 新增：`src/types/apis/deleteOntologyAdminRoleType.ts`
- 修改：`src/apis/ontologyAdminRoleApi.ts`
- 修改：`src/apis/index.ts`
- 修改：`src/types/index.ts`
- 修改：`src/views/UserPermission/composables/useRoleManagement.ts`
- 修改：`src/views/UserPermission/components/RoleManagementPanel.vue`
- 修改或新增：角色管理相关测试

## 核心实现方式

使用统一 request 封装 PUT、DELETE 请求。编辑时调用现有权限映射工具生成权限编码数组，接口返回的 RoleVO 映射回页面模型。删除成功后按当前角色类型筛选重新加载，避免列表状态与后台不一致。

## 新增依赖

无。

## 验证方式

- 运行接口和角色管理测试。
- 执行涉及文件格式检查、类型检查和 `npm run build:verify`。
- 执行 `git diff --check`。
