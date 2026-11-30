# 分组模式去掉 LIST 内层「第 1 组」

## 需求理解

分组模式下外层已有「第 N 组」；LIST 节点下再显示「第 1 组」多余，应去掉该内层分组头，直接展示子字段。

## 修改范围

- `BehaviorApplicationParamTree.vue`：LIST 非 CARTESIAN 分支支持扁平渲染
- `BehaviorParameterConfig.vue`：GROUP 传入扁平开关
- `tests/ontology-space-behavior.test.mjs`：补充 GROUP 扁平断言

## 新增、修改和删除文件

| 动作     | 路径 |
| -------- | ---- |
| 修改     | 上表 |
| 无新依赖 |      |

## 核心实现方式

1. 为 `BehaviorApplicationParamTree` 增加 prop `flattenListGroups`（默认 `false`）。
2. LIST 且 `flattenListGroups` 为真时：不渲染「第 1 组」头，直接递归 `node.fields`。
3. GROUP 模板传入 `:flatten-list-groups="true"`。

## 新增依赖及必要性

无。

## 验证方式

- 断言 GROUP 传入 `flatten-list-groups`；树组件在该 prop 下跳过「第 1 组」头。
- `format:check`、相关 test。
