# 子表读取规则支持 DESC

## 需求理解

「子表读取规则」中排序方向增加 DESC 可选；默认 ASC。

## 修改范围

- 类型：`testOntologyActionType.ts`、`behaviorParameterType.ts`
- 组装：`buildApplicationTestRequestParams.ts`
- 状态：`useBehaviorParameters.ts`
- UI：`BehaviorApplicationInputLeaf.vue`
- 克隆：`cloneBehaviorParameterSnapshot.ts`
- 测试：相关断言

## 新增、修改和删除文件

| 动作     | 路径 |
| -------- | ---- |
| 修改     | 上表 |
| 无新依赖 |      |

## 核心实现方式

1. `sort` 类型改为 `"ASC" | "DESC"`。
2. UI 启用下拉并增加 DESC。
3. 收集与规范化输出用户选择的 sort。

## 新增依赖及必要性

无。

## 验证方式

- DESC 可写入 listReadRules；UI 含 DESC。
- format / 相关 test。
