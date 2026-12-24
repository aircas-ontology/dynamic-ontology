# 用户管理按用户类型检索

用户名右侧增加全部用户、界面用户、openApi用户下拉，默认全部。切换、查询和回车组合检索，忽略空条件。保留命中本人置顶和原操作权限。

修改 UserManagementPanel.vue、useUserManagement.ts、getOntologyAdminUsersType.ts 和 tests/user-management.test.mjs。沿用 GET /ontology/admin/users 与 OntologyAdminUserType，按 keyword 和 userType 去重，忽略旧响应，刷新保留条件。仅新增本计划，无删除文件或新增依赖。

先验证筛选、清空、刷新和并发测试失败，再实现并执行定向与全量测试、覆盖率、类型规范、类型检查、临时构建、格式及差异检查。
