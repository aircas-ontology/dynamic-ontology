# 空间用户列表筛选

在空间用户表格左上方依次显示空间名称、空间类型和查询。按 displayName 去除查询词首尾空格后在前端忽略大小写匹配，支持回车、查询和清空，不因名称增加请求。类型改变时向 GET /ontology/permission/spaces 传 type，空间 0、主题 1、默认全部 2。切换保留名称，保护最新结果，保留用户二级列表和编辑行为。

修改 SpaceUserManagementPanel.vue、ontologyPermissionApi.ts、getOntologyPermissionSpacesType.ts、src/types/index.ts。新增本计划及 tests/managed-space-filters.test.mjs。无新增依赖或删除文件。

先运行失败测试，再实现并验证请求参数、组合筛选、空结果、重试、重复及过期请求。运行定向与全量测试、覆盖率、类型规范、类型检查、临时构建、格式和差异检查。
