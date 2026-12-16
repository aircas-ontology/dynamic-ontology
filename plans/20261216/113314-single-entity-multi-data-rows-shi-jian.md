# 单实例多数据行，去掉添加按钮

## 需求理解

应用行为测试非 main 子表入参：实例只能选 1 个；数据行可多选（手动多选，或按子表读取规则）。去掉「添加」及多实例标签；Tab「手动选择实例」改名为「手动选择实例与行」。传参格式仍按现有组装，多行对应多条绑定记录。CARTESIAN / 无需子表的 List 多实例「添加」暂不改。

## 修改范围

入参叶子 Tab 与非 main 数据行选择/绑定同步。不改出参。

## 新增、修改和删除文件

- 修改：`src/components/BehaviorParameterConfig/BehaviorApplicationInputLeaf.vue`
- 修改：`src/composables/behavior/useBehaviorParameters.ts`
- 修改：`src/types/behavior/behaviorParameterType.ts`
- 修改：`src/utils/behaviorParameters/cloneBehaviorParameterSnapshot.ts`（槽位多选字段克隆）
- 修改：`src/views/SpaceBehaviorScheduleWorkspace/utils/restoreScheduleBehaviorParameters.ts`（同实例多数据行还原）
- 修改：`tests/ontology-space-behavior.test.mjs`
- 新增：本 Plan 文件
- 删除：无

## 核心实现方式

1. Tab 文案改为「手动选择实例与行」。
2. 当 needsApplicationDataRowSelection 时不展示「添加」与多实例 tag 区。
3. 该场景实例始终单选，选中后立即同步绑定。
4. 手动 Tab 的子表数据行改为 el-select 多选；选中多行时写入多条「同实体 + 不同 dataPrimaryKey」绑定记录。
5. 规则 Tab 仍为单实例 + 规则；切入时清空已选数据行。

## 新增依赖及必要性

无

## 验证方式

补测试；格式检查；build:verify。
