# 用户编辑删除与密码重置接口对接

## 需求理解

根据权限管理接口文档，将用户编辑、删除和密码重置改为后台接口。编辑只能修改头像和空间角色，密码输入有值时额外调用密码重置接口。

## 修改范围

- 新增用户 PUT、DELETE 和密码重置接口及类型。
- 用户编辑弹窗回填头像和空间角色，增加界面用户密码输入。
- 将 composable 默认编辑、删除实现切换为真实接口。
- 编辑时将角色 ID 映射为角色编码，成功后刷新用户列表。
- 保留现有管理员限制和错误状态处理。

## 文件变更

- 新增：用户编辑、删除、密码重置请求类型文件。
- 修改：`src/apis/ontologyAdminUserApi.ts`、`src/apis/index.ts`、`src/types/index.ts`
- 修改：`src/views/UserPermission/composables/useUserManagement.ts`
- 修改：`src/views/UserPermission/components/UserManagementCreateDialog.vue`
- 修改：`src/views/UserPermission/components/UserManagementPanel.vue`
- 新增或修改：用户管理接口与流程测试

## 核心实现方式

使用用户列表项中的数字 ID 作为路径参数。编辑请求提交 `picture` 和 `spaceRoles`，密码非空时在编辑成功后调用 `/password`。删除成功后重新加载真实用户列表，接口异常信息沿用现有页面提示。

## 新增依赖

无。

## 验证方式

- 执行用户管理接口和流程测试。
- 执行格式检查、类型检查、`npm run build:verify`。
- 执行 `git diff --check`。
