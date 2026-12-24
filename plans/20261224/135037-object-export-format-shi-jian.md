# 对象导出文件格式

在单个和批量导出的共用弹窗中，导出类型下方增加 JSON 和 OWL 单选。每次打开默认 JSON，提交时锁定。两条导出路径均向 GET `/ontology/meta/export` 显式传递 `format` 查询参数，保留现有导出类型逻辑。

修改 ObjectWorkspacePanel 下的 OntologyObjectExportDialog.vue、useObjectWorkspaceObjectActions.ts、resolveExportOntologyFileName.ts，以及 src/types/apis/exportOntologyType.ts、src/apis/ontologyObjectManageApi.ts 和 tests/export-ontology-api.test.mjs。优先使用服务端文件名，缺失时保留 ZIP 识别并按格式补扩展名。仅新增本计划，无依赖变动或文件删除。

先运行失败测试，再实现并验证默认值、格式切换与重开、单个和批量请求、重复提交、失败重试及下载命名。执行全量测试、覆盖率、类型规范、类型检查、临时构建、指定文件格式及差异检查。
