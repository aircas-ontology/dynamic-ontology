# 查看权限弹框展示用户身份

## 需求理解

查看权限弹框需要展示用户名。OpenAPI 用户继续展示接口返回的 `openapiKey`，界面用户不展示空的 apiKey 字段。

## 修改范围

- 在用户权限查看弹框顶部增加用户名字段。
- apiKey 仅在存在有效值时展示，并标注为 OpenAPI 用户 apiKey。
- 保持空间角色列表和现有弹框交互不变。
- 增加组件源码展示测试。

## 文件变更

- 新增本计划文件。
- 修改 `src/views/UserPermission/components/UserManagementPermissionDialog.vue`。
- 修改相关用户管理测试。

## 核心实现方式

复用用户列表模型的 `username` 和 `apiKey` 字段，在身份信息区先展示用户名，使用现有非空判断展示 apiKey。

## 新增依赖

不新增依赖。

## 验证方式

运行用户管理定向测试、格式检查和 `git diff --check`，并执行构建验证。
