# tableFieldMapping 查询参数拼写校正

## 需求理解

文档示例将查询参数由错误拼写 `ontologyUniqueIdentifer` 改为 `ontologyUniqueIdentifier`，代码与测试同步。

## 修改范围

类型、API JSDoc、属性面板调用、相关测试与 Api.md 待确认项。

## 新增、修改和删除文件

- 修改：`getOntologyTableFieldMappingType.ts`、`ontologyTableFieldMappingApi.ts`、`OntologyObjectAttributePanel/index.vue`、相关测试、`tableFieldMappingApi.md`
- 新增：本 Plan
- 删除：无

## 核心实现方式

字段名全文替换为 `ontologyUniqueIdentifier`。

## 新增依赖及必要性

无

## 验证方式

相关单测、`format:check`
