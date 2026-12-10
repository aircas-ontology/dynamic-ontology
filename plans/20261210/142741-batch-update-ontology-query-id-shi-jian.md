# batch 接口拼接 ontologyUniqueIdentifier

## 需求理解

提交关联数据源时，`PUT /ontology/property/batch` 需将 `ontologyUniqueIdentifier` 作为 query 拼到地址上。

## 修改范围

类型、API、属性面板提交、相关测试；同步旧 Api.md 查询说明。

## 新增、修改和删除文件

- 修改：`batchUpdateOntologyPropertiesType.ts`、`ontologyPropertyApi.ts`、`OntologyObjectAttributePanel/index.vue`、关联弹窗测试、`docs/20260922/1.batchUpdateOntologyPropertiesApi.md`
- 新增：本 Plan、API 测试
- 删除：无

## 核心实现方式

请求 `params: { ontologyUniqueIdentifier }`，body 仍为 `properties` 与可选 `storageGroupRelations`。

## 新增依赖及必要性

无

## 验证方式

相关测试、`format:check`、`check:types-conventions`
