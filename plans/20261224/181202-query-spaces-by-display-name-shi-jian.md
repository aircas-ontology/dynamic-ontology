# 空间用户按名称和类型查询

GET /ontology/permission/spaces 使用可选 displayName 和 type。名称去除首尾空格并保留大小写，空间为 0、主题为 1，全部或空名称省略相应参数。仅展示接口返回结果。

修改 SpaceUserManagementPanel.vue、ontologyPermissionApi.ts、getOntologyPermissionSpacesType.ts 和 tests/managed-space-filters.test.mjs。查询、回车、清空、切换和重试共用请求逻辑，按组合条件去重，保留过期响应保护、二级列表及角色编辑。仅新增本计划，无新增依赖或删除文件。

先确认新契约测试失败，再实施并验证参数组合、清空、并发和重试。执行定向及全量测试、覆盖率、类型规范、类型检查、临时构建、格式和差异检查。
