# 修复空间用户编辑角色回显

按用户类型加载 USER 或 OPENAPI，按编码优先、缺失时按 ID 匹配名称。无匹配显示原名称或提示，需选择有效角色才能提交。

修改 SpaceUserManagementPanel.vue，保留更新接口和当前空间刷新。新增本计划和 tests/space-user-role-display.test.mjs，无删除文件或新增依赖。

先验证两种用户、回显、无匹配和异步请求失败测试，再实施并执行定向与全量测试、覆盖率、类型、临时构建、格式及差异检查。
