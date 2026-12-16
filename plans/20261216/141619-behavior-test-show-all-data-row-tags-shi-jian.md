# 行为测试数据行多选展示尽可能多的名称

## 需求理解

子表数据行多选框去掉折叠，尽量完整展示已选行名称。

## 修改范围

仅入参叶子该多选 `el-select` 的展示方式。

## 新增、修改和删除文件

- 修改：`src/components/BehaviorParameterConfig/BehaviorApplicationInputLeaf.vue`
- 修改：`tests/ontology-space-behavior.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

移除 `collapse-tags` / `collapse-tags-tooltip`，并为已选 tag 允许换行。

## 新增依赖及必要性

无

## 验证方式

相关测试；`format:check`。
