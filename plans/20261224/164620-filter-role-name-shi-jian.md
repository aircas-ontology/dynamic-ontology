# 角色名称检索

角色管理左侧增加角色名称输入和查询按钮。回车、查询、清空及类型切换组合提交 roleName、roleType，省略空值并去除名称首尾空格。增删改后保留条件，不影响其他角色下拉。

修改 RoleManagementPanel.vue、useRoleManagement.ts、getOntologyAdminRolesType.ts。复用现有接口，按两个条件去重并忽略过期响应。新增本计划和 tests/role-name-filter.test.mjs。原角色测试无法解析 @/apis，独立测试中模拟接口以验证请求及面板交互。不新增依赖或删除文件。

先验证失败测试，再运行定向与全量测试、覆盖率、类型规范、类型检查、临时构建、格式与差异检查。
