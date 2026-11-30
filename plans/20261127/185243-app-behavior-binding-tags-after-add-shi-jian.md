# 已选绑定改为【添加】后标签

## 需求理解

按截图与确认选项 **2**：

- 已选绑定展示移到【添加】按钮后边（同一行横向排列）
- 去掉「当前选择参数：N个」提示与列表行「删除」文案
- 每个已选项一个 `el-tag`（`closable`），点关闭调用现有 `removeApplicationInputBindingRecord`
- **仍可多选**，可显示多个标签；不改绑定业务逻辑

## 修改范围

- UI/样式：`src/components/BehaviorParameterConfig/BehaviorApplicationInputLeaf.vue`
- 清理该组件内已无用的 binding-records 列表样式；`BehaviorParameterConfig.vue` 中若仍残留同名但未使用的样式则一并删除
- 测试断言：`tests/ontology-space-behavior.test.mjs` 中对 `binding-records-hint` / `当前选择参数` 等源码断言改为标签布局断言

## 新增、修改和删除文件

| 动作                | 路径                                          |
| ------------------- | --------------------------------------------- |
| 修改                | `BehaviorApplicationInputLeaf.vue`            |
| 修改                | `tests/ontology-space-behavior.test.mjs`      |
| 视需要修改          | `BehaviorParameterConfig.vue`（仅删无用样式） |
| 无新文件 / 无新依赖 |                                               |

## 核心实现方式

1. 将 `listApplicationInputBindingRecords(...)` 渲染移入 `.behavior-test-dialog__param-draft-actions`，与【添加】同行：`display:flex; align-items:center; gap:8px; flex-wrap:wrap`
2. 用 `el-tag` + `closable` + `@close` → `removeApplicationInputBindingRecord`；`aria-label`/`title` 表达取消选择；文案用现有 `formatApplicationInputBindingRecordLabel`
3. 删除 hint 段落与旧 list/li「删除」按钮结构
4. `formatApplicationInputBindingRecordsHint` 若仅服务该 UI，可停止在模板中调用；不强制删除 composable 导出，避免扩大无关清理

## 新增依赖及必要性

无。

## 验证方式

- 更新并跑相关 UI 源码断言测试
- `npm run format:check -- <任务文件>`
- 任务文件 `type-check` 关注点 / 必要时 `build:verify`（仅触达模板样式时以 format + 测试为主）
