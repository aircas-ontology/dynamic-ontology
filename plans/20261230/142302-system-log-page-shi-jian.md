# 开发系统日志查询列表

## 需求理解

根据 `docs/20261229/logListApi.md` 开发系统日志功能。仅平台管理员可用。左侧新增菜单「系统日志」。页面为分页查询列表，当前只提供 `username` 查询。列表展示 `username`、`status`、`operatorRole`。用户已提供完整响应样例，并要求写入接口文档后开始实施。

## 修改范围

- 补全接口文档中的响应结构和样例
- 新增系统日志 API、类型、Mock fixture、页面、路由和菜单
- 平台管理员可见并可进入；其他人隐藏菜单，直接访问回到空间管理

## 新增、修改和删除文件

- 修改：`docs/20261229/logListApi.md`
- 新增：`src/apis/ontologyLogApi.ts`
- 修改：`src/apis/index.ts`
- 新增：`src/types/apis/getOntologyAdminOntologyLogsType.ts`
- 修改：`src/types/index.ts`
- 新增：`src/mockData/fixtures/ontology/admin/ontology-logs.get.json`
- 修改：`src/mockData/routes.json`
- 新增：`src/views/SystemLog/index.vue`
- 新增：`src/views/SystemLog/composables/useSystemLog.ts`
- 修改：`src/utils/spacePermissions.ts`
- 修改：`src/layout/components/NavigationMenu.vue`
- 修改：`src/router/modules/workspaceRoutes.ts`
- 新增：`tests/get-ontology-admin-ontology-logs-api.test.mjs`
- 新增：`tests/system-log.test.mjs`
- 修改：`tests/layout-navigation.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

契约映射：

- `GET /ontology/admin/ontology-logs` → `getOntologyAdminOntologyLogsInterface`
- query：`username`、`pageNum`、`pageSize` 及文档中的其他可选筛选参数
- 响应 `data` → `GetOntologyAdminOntologyLogsData`，`records` 元素 → `OntologyLog`
- Mock fixture 原样使用用户提供的成功响应样例

页面：

- 菜单放在「用户权限」之后，仅 `PLATFORM_ADMIN` 可见
- 路由 `/workspace/system-log`，非平台管理员重定向到空间管理
- 进入页面后按默认 `pageNum=1`、`pageSize=20` 查询
- 用户名去空白，空值不传；查询和修改每页条数回到第一页
- 列表只展示用户名、状态、操作角色
- 处理 loading、success、empty、error，忽略过期响应

## 新增依赖及必要性

无。

## 验证方式

TDD：先写失败测试。然后执行任务测试、`npm test`、`test:coverage`、`check:types-conventions`、`check:project-conventions`、`type-check`、`build:verify`、任务文件 format。浏览器分别核对平台管理员和非平台管理员的菜单、路由和列表查询。
