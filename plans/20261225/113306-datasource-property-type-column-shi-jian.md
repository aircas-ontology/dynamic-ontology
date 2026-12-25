# 关联数据源对象字段类型列

## 需求理解

在“关联数据源”弹窗右侧对象字段列表增加“数据类型”列，展示对象属性详情接口返回的 `propertyType`，字段缺失时显示“—”。

## 修改范围

- 修改右侧对象字段表头和行内容。
- 调整对象字段列表布局以容纳新列。
- 增加源码结构测试。

## 文件变更

- 修改 `src/views/OntologyObjectAttributePanel/components/DataSourceAssociateDialog.vue`。
- 修改 `tests/data-source-associate-dialog.test.mjs`。
- 不新增依赖，不修改接口和类型，不删除文件。

## 核心实现方式

直接读取 `property.propertyType`，使用 `property.propertyType || "—"` 作为展示值。保留字段名称、API 名称、分类、连线锚点和关联操作不变。

## 验证方式

先运行新增测试确认旧实现失败，再运行数据源关联定向测试、格式检查、类型检查、构建验证和 `git diff --check`。
