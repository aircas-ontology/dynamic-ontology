# apiName 建议改为新建自动填充

## 需求理解

按 `docs/20261202/shijian.md` 第 14 行：

- 新建：显示名称变化并拿到建议后，直接写入/覆盖 `apiName`；用户之后仍可手改；不再依赖点选。
- 编辑且 apiName 不可改：不调用建议接口（`enabled=false`）。
- 编辑且 apiName 可改：仍可请求建议，但不自动覆盖已有 apiName，保留点选 Hint。
- 新建自动写入时：建议已写入则不再展示可点选 Hint；仅在 `truncated` 时保留截断提示。
- 显示名称再次变更时，新建态继续用最新建议覆盖 `apiName`。

## 修改范围

核心 composable + 已接入建议的表单接线；不改接口契约与 Mock。

## 新增、修改和删除文件

- 修改：`src/composables/shared/useApiNameSuggest.ts`
- 修改：各已接入表单（对象、属性、空间、子空间、资产模型、关系、函数、行为、概念模型创建）
- 修改：`tests/api-name-suggest.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

`useApiNameSuggest` 增加 `onSuggestSuccess`；新建态在回调中写入 `apiName`；编辑锁定 `enabled=false`；编辑可改保留 Hint 点选。

## 新增依赖及必要性

无

## 验证方式

- TDD 更新 `tests/api-name-suggest.test.mjs`
- 相关 `npm test`、`format:check`、`type-check`、`build:verify`
