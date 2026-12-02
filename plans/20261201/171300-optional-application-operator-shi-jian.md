# 应用行为关联函数算子改为非必选

## 需求理解

创建/编辑应用行为时，「关联函数算子」非必选；未选可保存，请求不传 `functionApi`。

## 修改范围

- `BehaviorFormDialog.vue`：去掉必填星号与提交拦截
- `buildApplicationCreateActionParams.ts`：允许空 functionApi
- `tests/ontology-space-behavior.test.mjs`：更新断言

## 新增依赖及必要性

无。

## 验证方式

相关测试、format:check、type-check、build:verify。
