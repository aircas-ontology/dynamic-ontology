# 对象属性写权限

当前空间缺少 OBJECT_WRITE 时保留并禁用添加、编辑、删除属性按钮。平台管理员和当前空间管理员沿用已有授权。分类树、元数据管理和关联数据源保持原样。

修改 src/views/OntologyObjectAttributePanel/index.vue 和 components/AttributePropertyTable.vue，根据路由空间标识复用 resolveSpaceAccess，将禁用状态传给属性表。修改 tests/space-permissions.test.mjs。仅新增本计划，无删除文件，无新增依赖。

先运行组件测试复现只读用户按钮未禁用，再实现并验证只读、可写、管理员及跨空间场景。执行定向测试、全量测试、覆盖率、类型检查、临时构建、指定文件格式和差异检查。
