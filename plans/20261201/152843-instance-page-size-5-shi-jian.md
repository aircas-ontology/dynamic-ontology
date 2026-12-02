# 实例分页增加 5 条/页

## 需求理解

创建主题「选择实例」分页增加「5条/页」，默认仍为 10 条/页。

## 修改范围

实例面板分页选项与对应测试。

## 新增、修改和删除文件

- 修改：`src/views/OntologySubspaceCreate/components/SubspaceCreateInstancePanel.vue`
- 修改：`tests/ontology-subspace-create.test.mjs`

## 核心实现方式

`page-sizes` 改为 `[5, 10, 20, 50]`；默认 `pageSize` 保持 10。

## 新增依赖及必要性

无

## 验证方式

- 相关单测 RED → GREEN
- `format:check`
