# 主键不再固定数据类型为 Int

## 需求理解

添加/编辑属性勾选主键后，不再强制或锁定数据类型为 Int；数据类型可自由选择。apiName 仍自动填为 id。

## 修改范围

- 属性面板 composable 与表单
- 概念模型对象属性检查器与校验
- 相关测试

## 新增、修改和删除文件

- 修改：`useAttributePropertyList.ts`、`AttributePropertyFormDialog.vue`、`OntologyConceptualModelCreate/index.vue`、`validateConceptualAttributes.ts`
- 修改：`tests/ontology-object-attribute-panel.test.mjs`、`tests/ontology-conceptual-model-create.test.mjs`
- 新增：本 Plan
- 删除：无

## 核心实现方式

去掉主键时的 `dataType = "Int"` 赋值与提交强制；数据类型选择仅在数据源锁定时禁用；概念校验仅保留主键 API 为 id。

## 新增依赖及必要性

无

## 验证方式

相关测试、format:check、type-check / build:verify
