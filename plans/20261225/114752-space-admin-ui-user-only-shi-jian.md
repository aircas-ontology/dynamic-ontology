# 空间管理员仅创建界面用户

## 需求理解

空间管理员不再创建 OpenAPI 用户，用户管理列表对空间管理员隐藏“用户类型”筛选。平台管理员保留 OpenAPI 用户创建、用户类型选项和用户类型筛选。

## 修改范围

- 根据登录角色控制用户类型筛选显示。
- 根据登录角色控制新增用户弹窗中的 OpenAPI 用户选项。
- 在提交入口再次阻止非平台管理员提交 `OPENAPI_USER`。
- 增加平台管理员和空间管理员场景测试。

## 文件变更

- 修改 `src/views/UserPermission/components/UserManagementPanel.vue`。
- 修改 `src/views/UserPermission/components/UserManagementCreateDialog.vue`。
- 修改 `tests/user-management.test.mjs`。
- 不修改后端接口，不新增依赖，不删除文件。

## 核心实现方式

以登录权限中的 `role === "PLATFORM_ADMIN"` 作为唯一平台管理员判断。非平台管理员隐藏用户类型筛选，并向创建弹窗传入 `allowOpenApiUser=false`。创建弹窗仅渲染界面用户选项，提交前再次校验类型。平台管理员沿用现有两种用户类型和查询参数。

## 验证方式

先运行新增测试确认旧实现失败，再运行用户管理定向测试、格式检查、类型检查、构建验证和 `git diff --check`。
