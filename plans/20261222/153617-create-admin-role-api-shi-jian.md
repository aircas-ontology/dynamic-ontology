# 对接新建角色接口并增加角色编码与不可查看

## 需求理解

- 新建角色提交 `POST /ontology/admin/roles`，请求体为 `roleCode`、`roleName`、`roleType: "USER"`、`permissionCodes`。
- 表单增加必填角色编码 `roleCode`：大写字母开头，仅大写字母、数字、下划线，总长度 2~64。
- `permissionCodes` 可为空：六类资源在读、写、不可查看中三选一。
  - 读 → 只提交对应 `*_READ`
  - 写 → 只提交对应 `*_WRITE`
  - 不可查看 → 该类不进入数组；六类都不可查看则提交 `[]`
- 新建默认全部为不可查看。
- 列表与编辑弹窗的读写开关同步增加不可查看。
- 编辑不改 `roleCode`（本次不对接 PUT/DELETE/列表 GET）。
- 空间接口允许读+写同时选，三选一 UI 无法表达同时选；写只提交写权限。
- 行为写依赖对象写与关系写：提交前前端校验；后端 400/409 的 `message` 直接展示。

## 修改范围

- 新建角色 API 类型、请求函数、Mock 路由与成功 fixture。
- 角色弹窗/表格权限选项、`roleCode`、创建提交流程。
- 不改 `public/`、`html/`。
- 不对接用户管理或其它角色接口。
- 保留工作区中无关已有修改。

## 新增、修改和删除文件

- 新增：`src/types/apis/postOntologyAdminRolesType.ts`
- 新增：`src/apis/ontologyAdminRoleApi.ts`
- 新增：`src/mockData/fixtures/ontology/admin/roles.post.json`
- 新增：`tests/post-ontology-admin-roles-api.test.mjs`
- 修改：`src/types/index.ts`、`src/apis/index.ts`、`src/mockData/routes.json`
- 修改：`src/types/pages/userPermissionType.ts`（AccessLevel 增加 `none`，角色项可选 `roleCode`）
- 修改：`src/views/UserPermission/components/RoleCreateDialog.vue`
- 修改：`src/views/UserPermission/components/RoleManagementPanel.vue`
- 修改：`src/views/UserPermission/utils/roleManagementMockStore.ts`
- 修改：`src/views/UserPermission/composables/useRoleManagement.ts`
- 修改：`tests/role-management.test.mjs`
- 新增：本 Plan 文件

## 核心实现方式

- `postOntologyAdminRolesInterface`：`method: post`，`url` 为 `DOMAIN_CONFIG.ONTOLOGYMANAGE_URL + "/ontology/admin/roles"`，`data` 含 `roleCode`、`roleName`、`roleType: "USER"`、`permissionCodes`。
- 页面将六类三选一映射为权限编码数组后调用接口；成功将返回的 `RoleVO` 映射为列表项并插入当前内存列表。
- 前端校验角色编码格式、角色名、行为写依赖；HTTP 400/409 用 `message` 提示。
- 列表仍使用现有内存数据；本次只把新建切到接口。

## 新增依赖及必要性

无

## 验证方式

- TDD：先写失败测试再实现。
- `npm test`、`npm run test:coverage`
- `npm run type-check`、`npm run build:verify`
- `npm run check:types-conventions`
- 任务文件 `npm run format:check`
- 浏览器：填写编码、选择不可查看/读/写后创建
