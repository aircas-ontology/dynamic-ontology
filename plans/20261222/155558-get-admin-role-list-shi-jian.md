# 角色管理列表接入 GET 接口

## 需求理解

角色管理页面的角色列表改为调用 `GET /ontology/admin/roles?roleType=`。不传 `roleType` 时返回 USER 与 OPENAPI 的全部角色。每个角色携带固定 12 项权限及 `selected` 状态，页面直接据此渲染六组读写开关。

## 修改范围

- 新增角色列表 GET 接口、请求参数和响应类型。
- 将角色管理 composable 的默认列表实现切换为接口请求，并映射后端角色模型。
- 移除角色列表展示对内存 mock 的默认依赖，保留现有命令流程的兼容性。
- 更新角色管理相关测试，覆盖请求参数、角色类型过滤、12 项权限映射和错误状态。

## 文件变更

- 新增：`src/types/apis/getOntologyAdminRolesType.ts`
- 修改：`src/apis/ontologyAdminRoleApi.ts`
- 修改：`src/apis/index.ts`
- 修改：`src/types/index.ts`
- 修改：`src/views/UserPermission/composables/useRoleManagement.ts`
- 修改：`src/views/UserPermission/components/RoleManagementPanel.vue`
- 修改或新增：角色管理测试文件

## 核心实现方式

使用统一 `request` 封装 GET 请求，查询参数仅在调用方提供 `roleType` 时发送。将响应中的 12 项 `permissions` 按 `sortOrder` 排序，并根据 `selected` 和资源类型、操作类型映射为页面六类资源的读写状态。列表请求失败时保持现有 loading、error、retry 状态处理。

## 新增依赖

无。

## 验证方式

- 运行角色管理相关测试和 `npm test`。
- 运行 `npm run type-check`、`npm run build:verify`。
- 对涉及文件执行格式检查。
- 执行 `git diff --check` 并核对工作区状态。
