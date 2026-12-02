# 函数选择跨页保留勾选

## 需求理解

创建主题「选择函数」：第一页勾选后翻到第二页再回来，勾选应仍可见；跨页已选不丢失。

## 修改范围

函数列表翻页加载与表格勾选回显；补充测试。

## 新增、修改和删除文件

- 新增：`src/views/OntologySubspaceCreate/utils/mergeSubspaceCreateFunctionPageSelection.ts`
- 修改：`src/views/OntologySubspaceCreate/index.vue`
- 修改：`src/views/OntologySubspaceCreate/components/SubspaceCreateFunctionPanel.vue`
- 修改：`tests/ontology-subspace-create.test.mjs`

## 核心实现方式

1. 翻页已有成功数据时静默请求，不清空 rows、不切 loading，避免表格销毁。
2. 勾选回显用世代号延长 `isApplyingSelection`，避免延迟 `selection-change` 覆盖跨页已选。
3. 抽出跨页合并纯函数并加单测。

## 新增依赖及必要性

无

## 验证方式

- 相关单测 RED → GREEN
- `format:check`
- `build:verify`
