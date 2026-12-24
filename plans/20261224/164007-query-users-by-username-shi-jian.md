# 用户列表查询参数改名

将 GET /ontology/admin/users 的用户名请求字段从 keyword 改为 username。保留空条件省略、用户类型组合筛选、刷新及排序逻辑。

修改 getOntologyAdminUsersType.ts、useUserManagement.ts 和 tests/user-management.test.mjs，沿用现有接口和页面，仅新增本计划，无删除文件或新增依赖。

先调整请求断言并确认旧参数失败，再更新类型与请求映射。执行定向和全量测试、覆盖率、类型规范、类型检查、临时构建、格式与差异检查。
