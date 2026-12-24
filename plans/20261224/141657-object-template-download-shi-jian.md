# 对象导入模板下载格式

在新建对象的导入创建弹窗点击下载模板后展开 JSON、OWL 两项，选中才下载，取消不触发下载，提交时禁用。

修改 ObjectWorkspacePanel/components/OntologyObjectCreateDialog.vue 和 tests/ontology-object-create-dialog.test.mjs。将 src/assets/pages/ontologyObjectCreate/create_ontology_template.owl 重命名为 ontologyImportTemplate.owl。使用 Vite 资源地址下载本地 JSON 或 OWL，文件名为 create_ontology_template.json 或 create_ontology_template.owl。保留 JSON 资源和上传逻辑。仅新增本计划，无额外删除或新增依赖。

先写失败测试，再核对格式选择、下载文件名、资源对应关系、取消和提交状态。比较 OWL 文件改名前后的哈希，执行测试、覆盖率、类型检查、临时构建、指定文件格式及差异检查。
