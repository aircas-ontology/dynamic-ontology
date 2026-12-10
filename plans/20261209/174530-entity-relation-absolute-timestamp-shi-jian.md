# 添加实体关系时间段改为绝对时间戳

## 需求理解

`PUT /entity/update_relation` 的 `visibilityWindows.startTime/endTime` 改为毫秒绝对时间戳（number）；弹窗展示可读时间。

## 修改范围

实体关系类型、提交组装、日期选择器、文档与测试。

## 新增、修改和删除文件

- 修改：`ontologyEntityRelationType.ts`、`useSubmitEntityRelation.ts`、`ObjectProfileAddRelationDialog.vue`、`entityUpdateRelationApi.md`、`tests/add-entity-relation.test.mjs`
- 新增：本 Plan
- 删除：无

## 核心实现方式

选择器 `value-format="x"`；提交校验有限数字且开始早于结束；类型与文档示例改为 number。

## 新增依赖及必要性

无

## 验证方式

`tests/add-entity-relation.test.mjs`、`format:check`
