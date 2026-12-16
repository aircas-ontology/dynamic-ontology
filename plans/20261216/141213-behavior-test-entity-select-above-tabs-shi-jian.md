# 行为测试实例选择移到 Tab 上方

## 需求理解

非 main 子表入参：实例下拉放到「手动选择实例与行 / 按子表读取规则」Tab 上方；Tab 只切换下方内容，不改变绑定逻辑。

## 修改范围

仅 `BehaviorApplicationInputLeaf.vue` 模板结构顺序；必要时更新源码顺序断言。

## 新增、修改和删除文件

- 修改：`src/components/BehaviorParameterConfig/BehaviorApplicationInputLeaf.vue`
- 修改：`tests/ontology-space-behavior.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

有 Tab 时顺序为：共享提示 → 实例选择 → Tab →（manual：数据行；list-read-rule：规则表单）。无 Tab / 无需子表时保持原结构。

## 新增依赖及必要性

无

## 验证方式

更新/跑相关 leaf 测试；`format:check`；必要时 `build:verify`。
