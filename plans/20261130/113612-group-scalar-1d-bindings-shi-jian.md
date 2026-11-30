# 分组模式非 List 一级参数改为一维绑定

## 需求理解

GROUP 下一级非 List 去掉「添加」多绑定，每组单选；提交为一维数组。List 一级与 CARTESIAN 不变。

## 修改范围

- `useBehaviorParameters.ts`
- `BehaviorApplicationInputLeaf.vue`
- `buildApplicationTestRequestParams.ts`
- `testOntologyActionType.ts`
- `tests/ontology-space-behavior.test.mjs`

## 新增、修改和删除文件

| 动作     | 路径 |
| -------- | ---- |
| 修改     | 上表 |
| 无新依赖 |      |

## 核心实现方式

1. 一级 List 判定（树顶层 paramType）。
2. GROUP 非 List 隐藏「添加」；选择变更写入组内单条记录。
3. `buildGroupInputParamBindings` 对一维键输出 `Binding[]`。

## 新增依赖及必要性

无。

## 验证方式

- 非 List 一维、List 二维、CARTESIAN 不变；format / 相关 test。
