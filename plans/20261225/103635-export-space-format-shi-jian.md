# 空间导出增加文件格式

空间导出弹窗增加 JSON/OWL 文件格式单选，默认 JSON。提交 GET /ontology/space/export 时传 spaceId、exportType 和 format。每次打开重置为 INSTANCE + JSON。响应头无文件名时按 format 生成后缀，保留响应头优先。

修改 exportOntologySpaceType.ts、SpaceCommandDialogs.vue、useSpaceManagementActions.ts、resolveExportOntologySpaceFileName.ts 和 tests/export-ontology-space-api.test.mjs。复用对象导出格式类型和下载流程，无新增依赖或删除文件。

先补参数、弹窗、请求和文件名失败测试，再实施并执行定向、全量、覆盖率、类型规范、类型、构建、格式和差异检查。
