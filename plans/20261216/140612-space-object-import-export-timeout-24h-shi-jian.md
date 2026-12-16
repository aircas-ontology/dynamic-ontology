# 空间导出与对象导入/导出超时改为一天

## 需求理解

将空间导出、对象导出、对象导入三个接口的前端请求超时改为 24 小时（`msPerDay`）；不含接口文档导出，不改全局默认超时。

## 修改范围

上述 3 个 API 的 `timeout`，以及相关断言测试；连带收窄 ontologyManageApi 上整文件禁止 timeout 的断言。

## 新增、修改和删除文件

- 修改：`src/apis/ontologyManageApi.ts`
- 修改：`src/apis/ontologyObjectManageApi.ts`
- 修改：`tests/export-ontology-space-api.test.mjs`
- 修改：`tests/export-ontology-api.test.mjs`
- 修改：`tests/import-ontologies-api.test.mjs`
- 修改：`tests/create-ontology-space-api.test.mjs`
- 修改：`tests/delete-ontology-space-api.test.mjs`
- 修改：`tests/update-ontology-space-api.test.mjs`
- 修改：`tests/upload-ontology-thumbnail-api.test.mjs`
- 修改：`tests/ontology-relation-category-tree-api.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

在对应 `request` / `requestFull` 配置中设置 `timeout: msPerDay`。

## 新增依赖及必要性

无

## 验证方式

运行相关 API 测试；`format:check`；`build:verify`。
