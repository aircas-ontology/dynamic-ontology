# 对象导入支持 OWL

修改 src/views/ObjectWorkspacePanel/components/OntologyObjectCreateDialog.vue，允许在「新建对象」的「导入创建」中选择或拖入 .owl 文件，保留 JSON 支持，同步更新入口、上传说明和拖拽区提示。保留 JSON 模板、单文件限制和 POST /ontology/meta/import 原文件及空间参数。

修改 tests/import-ontologies-api.test.mjs，先验证现有选择限制，再验证两种格式和原文件提交。仅新增本计划，无删除文件和新增依赖。执行定向测试、全量测试、覆盖率、类型检查、临时构建、格式和差异检查。
