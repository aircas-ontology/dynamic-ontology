# 用户管理置顶本人并禁止自删

按登录用户名识别本人。默认列表和搜索结果已包含本人时移至首行，其他用户保持相对顺序，未命中时不补入。本人行禁用删除，确认和提交阶段拦截自删，保留 admin 保护及其他操作。

修改 src/views/UserPermission/components/UserManagementPanel.vue、src/views/UserPermission/composables/useUserManagement.ts 和 tests/user-management.test.mjs。复用登录会话和当前列表查询结果，不改接口，不新增依赖或删除文件，仅新增本计划。

先运行失败测试，再验证列表、搜索、缺少登录信息、按钮禁用与删除拦截。执行定向及全量测试、覆盖率、类型检查、临时构建、格式和差异检查。
