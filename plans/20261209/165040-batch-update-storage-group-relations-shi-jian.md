# 关联子表外键与 storageGroupRelations 提交

## 需求理解

关联数据源弹窗为每个提交后仍绑定的子表存储分组增加外键列下拉（必选且仅 1 个）。`PUT /ontology/property/batch` 请求体改为 `{ properties, storageGroupRelations? }`；无子表时不传 `storageGroupRelations`。

## 修改范围

属性面板数据源关联链路的类型、弹窗、提交与测试。

## 新增、修改和删除文件

- 修改：`batchUpdateOntologyPropertiesType.ts`、`types/index.ts`、`ontologyPropertyApi.ts`、`DataSourceAssociateDialog.vue`、`OntologyObjectAttributePanel/index.vue`、相关测试
- 新增：本 Plan
- 删除：无

## 核心实现方式

沿用 `isMainStorageGroup` 判定子表；弹窗按草稿绑定收集子表分组并展示外键下拉；提交组装全量子表 relations。

## 新增依赖及必要性

无

## 验证方式

相关测试、format:check、type-check / build:verify
