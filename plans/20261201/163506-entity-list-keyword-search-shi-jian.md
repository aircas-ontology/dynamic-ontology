# 实例列表 keyword 搜索（功能 2–5）

## 需求理解

为子空间创建、行为测试、行为树执行、调度规则中的实例选择接通 `/ontology/entity/list` 的 `keyword` 参数。

## 修改范围

- 类型与契约文档补 `keyword`
- 子空间实例面板：搜索 UI + 请求透传
- 行为参数 / 行为测试 / BehaviorParameterConfig：远程关键字
- 行为树执行实例下拉：远程关键字
- 规则条件实例下拉：远程关键字
- 相关测试与验证

## 新增、修改和删除文件

见实施 diff；新增本 Plan。

## 核心实现方式

表格场景：关键字输入 + 查询/重置，请求带 keyword 并重置到第 1 页。
下拉场景：`remote` + `remote-method`，输入作为 keyword 重新拉列表。

## 新增依赖及必要性

无。

## 验证方式

`npm test`（相关）、`test:coverage`、`type-check`、`build:verify`、`check:types-conventions`、`format:check`、`git diff --check`。
